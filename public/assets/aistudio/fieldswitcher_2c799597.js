/* Retro Bowl College field switcher — team, bowl, championship and neutral fields.
 * Reads html5game/v2/lookup.csv (tab separated).
 * Normal team rows: 32 / team name / file.png
 * Competition rows: bowl:6002 / championship name / file.png
 * Rivalries: rivalry:141:142 and rivalry:61:64 use their own atlas (style 2).
 * Generic neutral row: neutral / Neutral Site / _basic.png
 * Team colors are exclusively lookup.csv columns "color" and "color2".
 * No legacy helmet/shirt columns are read or required.
 * All files live in html5game/fields/ and must match the atlas size.
 */
(async () => {
  if (window.__RBCFieldSwitcherLoaded) {
    console.warn('[Field] Switcher is already installed.');
    return;
  }
  window.__RBCFieldSwitcherLoaded = true;


  // Export the debug command immediately, BEFORE lookup.csv and GameMaker's
  // GPU texture are ready. Early console calls wait until initialization.
  const bootstrap = { phase: 'loading', error: null, impl: null, resolve: null };
  bootstrap.ready = new Promise(resolve => { bootstrap.resolve = resolve; });
  window.__RBCFieldBootstrap = bootstrap;
  window.RBC27FieldStatus = () => ({
    phase: bootstrap.phase,
    error: bootstrap.error,
    version: 'pregame-compose-20261116'
  });
  window.forceBowlField = async (...args) => {
    if (bootstrap.phase === 'loading') {
      console.info('[Field] Loading field switcher; queued bowl preview until the game texture is ready.');
    }
    const ready = await bootstrap.ready;
    if (!ready || !bootstrap.impl) {
      console.error('[Field] Cannot preview bowl: field switcher did not initialize.',
        bootstrap.error || '');
      return false;
    }
    return bootstrap.impl(...args);
  };


  const ROOT = '/html5game/fields/';
  const LOOKUP = '/html5game/v2/lookup.csv?v=d2-siac-fields-20261116';
  const OVERLAY_ROOT = ROOT + 'overlays/';
  const MUSIC_CITY_OVERLAY = 'musiccityendzones.png';
  const ROSE_BOWL_OVERLAY = 'rosebowlsidelines.png';
  const CFP_LOGO_OVERLAY = 'cfp.png';
  const CFP_QUARTER_FINAL_OVERLAY = 'qfinal.png';
  const CFP_SEMIFINAL_OVERLAYS = ['semifinal.png', 'sfinal.png'];
  const BOWL_ENDZONE_X_OFFSET = 1;
  const CFP_BADGE_LENGTH = 16;
  const CFP_BADGE_WIDTH = 24;
  const ENDZONE_ROOT = ROOT + 'endzones/';
  const HIGH_SCHOOL_ATLAS = 'Generic_HighSchool.png';
  const CFP_NATIONAL_TITLES = new Set(['1000', '2000', '3000']);
  // Both FCS postseason showcases reuse the original stitched team-field
  // endzones, regardless of whether the engine marks the fixture as neutral.
  const FCS_STITCHED_BOWLS = new Set(['4000', '4001']);
  const ROSE_BOWL_CIDS = new Set(['1001', '2001', '3001']);
  // "cat" values qf and sf from v2/Competitions_CO.txt. The rotating
  // CFP host bowls differ in each of the three years.
  const CFP_QUARTER_FINAL_CIDS = new Set([
    '1001', '1002', '1004', '1006',
    '2001', '2003', '2005', '2006',
    '3001', '3002', '3003', '3005'
  ]);
  const CFP_SEMIFINAL_CIDS = new Set([
    '1003', '1005', '2002', '2004', '3004', '3006'
  ]);
  const CONFERENCE_LEADER_FIELD_CIDS = new Set([
    '6000', // AAC
    '6004', // CUSA
    '6006', // MWC
    '6007', // PAC-12
    '6009', // Sun Belt
    '7000', // SWAC
    '7100', // CIAA
    '7101', // PSAC
    '7102', // SIAC
    '7103'  // Conference Carolinas
  ]);
  const MAC_CHAMPIONSHIP_CID = '6005';
  // The six New Year's Six CFP venues in each tournament year.
  const CFP_NY6_BOWLS = new Set([
    '1001', '1002', '1003', '1004', '1005', '1006',
    '2001', '2002', '2003', '2004', '2005', '2006',
    '3001', '3002', '3003', '3004', '3005', '3006'
  ]);


  // Pixel bounds are inclusive (100px wide x 169px high).
  // Source: first regular field on each team's own 2048x2048 atlas.
  const LEFT_ENDZONE = { x: 52, y: 277, w: 100, h: 169 };
  const RIGHT_ENDZONE = { x: 1153, y: 277, w: 100, h: 169 };
  // Regular team-field variants (the paste positions used by the batch tool).
  const FIELD_ROWS = [244, 725, 966, 1207, 1689];
  const FIRST_FIELD_ROW = 244;
  // The championship/bowl field occupies a SEPARATE atlas region.
  const CHAMPIONSHIP_ENDZONE_Y = 1481; // spans y=1481..1649
  // This row starts 33px before the championship end zone, just like row 244.
  const CHAMPIONSHIP_FIELD_ROW = CHAMPIONSHIP_ENDZONE_Y - (LEFT_ENDZONE.y - FIRST_FIELD_ROW);
  const OVERLAY_FIELD_ROWS = [...FIELD_ROWS, CHAMPIONSHIP_FIELD_ROW];
  const FIELD_TILE_WIDTH = 1300;
  const FIELD_TILE_HEIGHT = 237;


  let resource, gl, texture;
  let activeKey = null;
  let pendingContext = null;
  let lastMatch = null;
  let latestRequest = 0;
  const cachedImages = new Map();
  const loadingImages = new Map();
  const methods = ['log', 'info', 'debug', 'warn'];
  const originals = {};
  const startupConsoleMessages = [];
  let handleConsoleMessage = null;
  for (const method of methods) {
    originals[method] = console[method];
    console[method] = function (...args) {
      originals[method].apply(this, args);
      // Buffer only actual matchup signals, not arbitrary verbose logs.
      // Slow startup can otherwise fill the old 500-message buffer first.
      const message = args.filter(arg => typeof arg === 'string').join(' ');
      if (!/\[Field\] Match CID:|\[Field\] Bowl CID:|Team\s+\d+\s*@\s*Team\s+\d+/i.test(message)) return;
      if (handleConsoleMessage) {
        handleConsoleMessage(args);
      } else {
        startupConsoleMessages.push(args.slice());
        if (startupConsoleMessages.length > 96) startupConsoleMessages.shift();
      }
    };
  }


  // Each decoded 2048x2048 field atlas can occupy ~16 MB of RAM.
  // Bound the LRU cache so a long dynasty does not retain every opponent's atlas.
  // Each 2048x2048 decoded atlas is ~16 MB, before GPU copies. Retaining five
  // backgrounds on phones causes memory pressure after switching matchups.
  // Keep just the active/next field on mobile; desktop retains its 5-slot LRU.
  const mobileMemoryBudget =
    /Android|iPhone|iPad|iPod/i.test(window.navigator?.userAgent || '') ||
    (/Macintosh/i.test(window.navigator?.userAgent || '') &&
      (window.navigator?.maxTouchPoints || 0) > 1);
  const MAX_CACHED_FIELD_ATLASES = mobileMemoryBudget ? 1 : 3;
  function isPostseasonVenue(cid) {
    const n = Number(cid);
    return (n >= 1000 && n <= 4001) || (n >= 5000 && n <= 7000) || n === 4100;
  }


  // Demo field assets are fetched only as encrypted RBCPK002 archives.
  // The client key deters casual saving; it is not a DRM or access-control secret.
  const demoFieldKey = crypto.subtle.importKey('raw', Uint8Array.from(atob("DeAt9KhgiGGNLllNaVXBKlEVEcJBAWcbA7bn8JHWNGA="), c => c.charCodeAt(0)), {name:'AES-GCM'}, false, ['decrypt']);
  const demoFieldPacks = {"1.png":{"path":"packs/48dd44f93254f8160927c789fb0a385287b8d6af01b7ce049bec8741845f5b50.rbcpack","bytes":1175951,"mime":"image/png"},"10.png":{"path":"packs/80c70bae97226db55c5b107618f7c8c2e1b031f9f170021a6a44f2171ce1e2ca.rbcpack","bytes":2071556,"mime":"image/png"},"100.png":{"path":"packs/d48b5f724361b696e5e9c5aec8759935f6c9ff4d751182c5c3b5d7aa64b8556e.rbcpack","bytes":1201990,"mime":"image/png"},"101.png":{"path":"packs/a5884169e907c6fb9a9b1b7115939945409a78abfa28839389462044c9d0a911.rbcpack","bytes":1183287,"mime":"image/png"},"102.png":{"path":"packs/dac0c0e91cd8818a5a4eb154afb2e7d9d01dab866d8f1c77a9889b38098b76e0.rbcpack","bytes":1194084,"mime":"image/png"},"103.png":{"path":"packs/a691b6a31a55e0836aec86c13f857a5c403eedaf93037b0972ce923dd59ab0c9.rbcpack","bytes":1212289,"mime":"image/png"},"104.png":{"path":"packs/fecba24777aa8dd2bdb11d6256184ab1bc1c0de650abdaa613f9884c9879c69f.rbcpack","bytes":1192360,"mime":"image/png"},"105.png":{"path":"packs/8e3130d9fdeb4ab465c96965bf850aa75bb238ac4685fb7e4cf67002f25dc22b.rbcpack","bytes":1168751,"mime":"image/png"},"106.png":{"path":"packs/08b823eaf963b56d7d065f4846a3aab4335ffa170d7b21ad9ed65bc7ab30d4f6.rbcpack","bytes":1193889,"mime":"image/png"},"107.png":{"path":"packs/21d937921332ca7496ce007acc10efbf9a7c441f938f819e60ec92eba79762df.rbcpack","bytes":1198215,"mime":"image/png"},"108.png":{"path":"packs/8ed7cb59236e2890e5860ec927303cafee563d9b41ca1803b39af08136da555b.rbcpack","bytes":1176021,"mime":"image/png"},"109.png":{"path":"packs/9547d7928e7f037e4f4892f0eede3c51a99b9a305962f9bc6e842f231f28fd45.rbcpack","bytes":1223908,"mime":"image/png"},"11.png":{"path":"packs/7326cb6465cb35566c7f2295073cdbe6667e79026f476c6fe884f36c22d0ce8f.rbcpack","bytes":1116454,"mime":"image/png"},"110.png":{"path":"packs/b0c932dcd9ba083b17d61a81d0a766186b910dca2ac5e0af9e91545f4666e309.rbcpack","bytes":1197550,"mime":"image/png"},"111.png":{"path":"packs/81f56212a7ee734042d2cd01e6bd644940b2c34c1171b6965ece5dd228ad7299.rbcpack","bytes":1164579,"mime":"image/png"},"112.png":{"path":"packs/51c8d05f1f9f6c1d07b37c9aa7b5b4cf9c688a10190ac956369d3024565d2892.rbcpack","bytes":1202590,"mime":"image/png"},"113.png":{"path":"packs/3fd92a9e10fb58ae49f7c208a1238687a55e3a9da2af0035bcc3e692810e1e0c.rbcpack","bytes":1175762,"mime":"image/png"},"114.png":{"path":"packs/93cb118e2e7099002192254201a3126ef621a3cf7ecf82d2930b6fbb4da00811.rbcpack","bytes":1173979,"mime":"image/png"},"115.png":{"path":"packs/da3e56b2884edb1a5c7b7cfa30bdaa5f8e99e9ce239a75b0cf4010fa259d2d3d.rbcpack","bytes":1161382,"mime":"image/png"},"116.png":{"path":"packs/8ba331c00494b5043395c1a95f268a9515366899d87845eba3c333447c5508b7.rbcpack","bytes":1184952,"mime":"image/png"},"117.png":{"path":"packs/f73cf903f71e05a74f63216c86d59682f479f83eec9004355d983586417e594d.rbcpack","bytes":1184074,"mime":"image/png"},"118.png":{"path":"packs/c2f6e79ec64f5ccf7cdb5ce4d07499ab43f441d5fb3ee8e39060ca9fed695849.rbcpack","bytes":1169606,"mime":"image/png"},"119.png":{"path":"packs/e3330d8585208755354ce5cda98c281bd74ec1f5f9010ce01a6fc7505e8e6f25.rbcpack","bytes":1171705,"mime":"image/png"},"12.png":{"path":"packs/dd9e2799d63bd1fd491733bdc6466421fea4ca4c5b3376d39f5ac2b793327461.rbcpack","bytes":1071645,"mime":"image/png"},"120.png":{"path":"packs/af72b7cd87fc4ea7ef7ab36e852dfb3e7c43b9b8afa2490fc1b878429c72063f.rbcpack","bytes":1201207,"mime":"image/png"},"121.png":{"path":"packs/43ce41b8f132a1518447a167d3f77bfd4a95c668323d80a49b846bc9e3cbb709.rbcpack","bytes":1210424,"mime":"image/png"},"122.png":{"path":"packs/07c11b313bac0d759ba8e9c3fc3bf86eec40b87e0df8dc28d8ea6942a82a5711.rbcpack","bytes":1180081,"mime":"image/png"},"123.png":{"path":"packs/f834369a6df896e76184199f30ebbf9849d7208017f21a338170c2277277fc6d.rbcpack","bytes":1174846,"mime":"image/png"},"124.png":{"path":"packs/ced797db30e7993ba562b480fff54be0360449b86fae366f9f7ab90801a11e28.rbcpack","bytes":1193960,"mime":"image/png"},"125.png":{"path":"packs/88a615156f462ed213ad897b92a875a50b1f191c36d5ded4465af3dff68863d5.rbcpack","bytes":1189276,"mime":"image/png"},"126.png":{"path":"packs/55ff0349d190eacd921f00ce0ecf251f34f7564a24698a865cc1afa832802780.rbcpack","bytes":1175179,"mime":"image/png"},"127.png":{"path":"packs/c85eddd5064b47c0b3a66c68f630ce480a680c86b2febc367961d541cbe14784.rbcpack","bytes":1209996,"mime":"image/png"},"128.png":{"path":"packs/e3e7e9ad3c160e86fb2ae2ceb488d1d534193833252b045a54e88acb01dd4bec.rbcpack","bytes":1188141,"mime":"image/png"},"129.png":{"path":"packs/f984245bfe4231c78927176265581a4710e31aac15e9be30255f0d9ad3023446.rbcpack","bytes":1177795,"mime":"image/png"},"13.png":{"path":"packs/f70d1af2807801bf18f59605c99511e4453c1c6c724b5e9594ff3fcc2683de60.rbcpack","bytes":1103138,"mime":"image/png"},"130.png":{"path":"packs/f47e2ff3cb56714c25ed204ae699c3dd20cc552a5436023d1f61d20ce6d31bb1.rbcpack","bytes":1179714,"mime":"image/png"},"131.png":{"path":"packs/94e174a75a54e37f5a751f8406b0893bb29bcdf1db7bc56ca8742df07aed1613.rbcpack","bytes":1180406,"mime":"image/png"},"132.png":{"path":"packs/6f2cd5329df10ca0264c3771b12d98dac8c7179e987017b384aaf1f0b2f91bf4.rbcpack","bytes":1164582,"mime":"image/png"},"133.png":{"path":"packs/ab50f619da64ecc21730006c64d540f0a17db35c97704976d383b67a9f5513be.rbcpack","bytes":1199164,"mime":"image/png"},"134.png":{"path":"packs/ccfcf225cbd6709ec8195f6df75250dbec83b49b440f55eab0b1bfe7c32fe2d2.rbcpack","bytes":1169187,"mime":"image/png"},"135.png":{"path":"packs/41d5ace8c47fe7d1ebe4528ce96b06d208b7a9f9516c0af80cc16c98bad29aef.rbcpack","bytes":1171773,"mime":"image/png"},"136.png":{"path":"packs/002db65e480ffd2d758a465ac5b268fa748390c2cb2175f514ba0e383a047377.rbcpack","bytes":1170690,"mime":"image/png"},"137.png":{"path":"packs/20027e01af785b58625aa972693078339717d119841cfb3b71575125da7c4d46.rbcpack","bytes":1195311,"mime":"image/png"},"138.png":{"path":"packs/3d523fd9cc1ee83f243993075cea6d62f872d03d2f5c18142830deb888b4c4d1.rbcpack","bytes":1187998,"mime":"image/png"},"139.png":{"path":"packs/25a5191f3f49c73ad5eaf2281aff1ad6c6a4d6df70e48d13745f5314d91d0932.rbcpack","bytes":974507,"mime":"image/png"},"14.png":{"path":"packs/a92d8500971b04592d2f4490476a5e3c68fae42a43f13d4250a68a7614657fcb.rbcpack","bytes":1107721,"mime":"image/png"},"140.png":{"path":"packs/5ab74ba3399b269343fb3f7147629cc23ef8f770b07e930997421b533204d9d2.rbcpack","bytes":1227786,"mime":"image/png"},"141.png":{"path":"packs/1d53b66a446c05eda933bbbf52971d9bc0cf834b735d38fa236a8d5571addb98.rbcpack","bytes":1177169,"mime":"image/png"},"142.png":{"path":"packs/4d9e0a41bf3d49161bce00bc39ed27173463ea13ec5f1ef5edc11b7f0d7e0557.rbcpack","bytes":1226841,"mime":"image/png"},"143.png":{"path":"packs/8e5eeaea6842566f00d094c42a58fe06be145392155b5da78e3150c74e74143b.rbcpack","bytes":1233310,"mime":"image/png"},"144.png":{"path":"packs/2fdd3937418a1c918d3fba8215e25420e06ee844358b3f3ba8fdc76e0a55950f.rbcpack","bytes":1167489,"mime":"image/png"},"145.png":{"path":"packs/c0ca4606b15b4a6cc745f0b99b0791d90db41976f998dc62c99658b0ed87d581.rbcpack","bytes":1166271,"mime":"image/png"},"146.png":{"path":"packs/0c5b7c77f33429c70468140e056aeaa76e29a8d2cdb457e79ce4c0d307b6d425.rbcpack","bytes":1194995,"mime":"image/png"},"147.png":{"path":"packs/0e481c94294437095bbbf7672c8c82ce99fdad286223dba16ebd7a51aadf223e.rbcpack","bytes":1173705,"mime":"image/png"},"148.png":{"path":"packs/353535a711e67e4a3330eb4ed1f9403c03d08624038286b103e335a3392a4f33.rbcpack","bytes":1177994,"mime":"image/png"},"149.png":{"path":"packs/a361b80a51f50e7a00e8aecf1db8c7854f55a07e0ffa57d28e38614b24962b56.rbcpack","bytes":1166746,"mime":"image/png"},"15.png":{"path":"packs/3515a7368d9c29b296d76ad66a7a9806dc592415347299360cd6f814ef97cb09.rbcpack","bytes":1044677,"mime":"image/png"},"150.png":{"path":"packs/ee0e2a56d18e5450b82bd35cb7fe498bb3887fcb27cf965fc91c9f4028c70a84.rbcpack","bytes":1182756,"mime":"image/png"},"151.png":{"path":"packs/eec5abd2b154473e830d5b4fbd84e266f0bbf4fe9157d7ebc34e8c40fb340ac1.rbcpack","bytes":1238404,"mime":"image/png"},"152.png":{"path":"packs/a28d4604035bd622037ca3977232fba669e8abb4c4d01ce8cecd276de03eb163.rbcpack","bytes":1172932,"mime":"image/png"},"153.png":{"path":"packs/ac7f338c7448fc25ec413bb5463f25e18723b7b5b1a9ba49ab2e9b43d8b75f72.rbcpack","bytes":1200835,"mime":"image/png"},"154.png":{"path":"packs/c1a7edd83d98a72dbe9d13c49091e64e6bc79f4ee20363857237646aa6979379.rbcpack","bytes":1168916,"mime":"image/png"},"155.png":{"path":"packs/4fa755f75fbfce6acfa99d204fc27c8721134702fbeec6e807a981af82e441c1.rbcpack","bytes":1179929,"mime":"image/png"},"156.png":{"path":"packs/bcb08d282257245bf6ca42b3eb7be6be2bfb91c2b3395422ff53f9263672b6dd.rbcpack","bytes":1197950,"mime":"image/png"},"157.png":{"path":"packs/a1042bde458c8b4030f09778e667a52524c1e030b94ca7d2b14c415165c24c1d.rbcpack","bytes":1198953,"mime":"image/png"},"158.png":{"path":"packs/e9febaff79ccf33dc885efbbfe3c9971f359aadeccaef6bc7e97a7a0e25260a6.rbcpack","bytes":1207635,"mime":"image/png"},"159.png":{"path":"packs/563841a8d4e5bf784e7fa1111dacc463773e824ca310017aa07dbcc18438b1d4.rbcpack","bytes":1178732,"mime":"image/png"},"16.png":{"path":"packs/89e71a5c5e14f552af6b7984049f687f0d1dba6bd9652eeafb6ce88c36a5c796.rbcpack","bytes":1108040,"mime":"image/png"},"160.png":{"path":"packs/40740eb1d3667ca7b9b035af746d00023c9a4cf6ac45c006f1a4425ffe32e773.rbcpack","bytes":1169428,"mime":"image/png"},"161.png":{"path":"packs/ac26c3e013369741532d232fa0e055a94dd56840bf81b5f7b611beadf3506eff.rbcpack","bytes":1170973,"mime":"image/png"},"162.png":{"path":"packs/b392d6adbd68dd6fe049c6dcfd66348c610ca1a7c6a943e22690131ac0739e81.rbcpack","bytes":1190983,"mime":"image/png"},"163.png":{"path":"packs/6becb246ab81b4c5942ce96bd0638d209251fda3e743753d6454e87c5539c71e.rbcpack","bytes":1177911,"mime":"image/png"},"164.png":{"path":"packs/949a04b868514eec2133ab6f5d5f5424992233468a0fc8b15a2fe6915ee023b8.rbcpack","bytes":1107779,"mime":"image/png"},"165.png":{"path":"packs/2f1d5484548f85f02fca754af675cb37b007477f39c9274286ae7621a88d6943.rbcpack","bytes":1048903,"mime":"image/png"},"166.png":{"path":"packs/3d08850806f2ace9e6738e97d590e08a49c2d449aedc7967d29a5125f950c306.rbcpack","bytes":1091881,"mime":"image/png"},"167.png":{"path":"packs/6ed71d7a8a23947ff3fdc0b6f1bd330c70718d7245d0d3e8b0f0664dc59e1836.rbcpack","bytes":1093106,"mime":"image/png"},"168.png":{"path":"packs/a5c44c537b73647fe17ab1080942a638a06aaefed26db980e63aa1dfbc839691.rbcpack","bytes":1070267,"mime":"image/png"},"169.png":{"path":"packs/aa8949efa123065f45beb31794fd1a4f6b07280f647f2c82e7b04bc7abc7a547.rbcpack","bytes":1078987,"mime":"image/png"},"17.png":{"path":"packs/1eac1917969e523b4e98054485da5cb142afdb352a28c652c00a91e404e87cb4.rbcpack","bytes":1046290,"mime":"image/png"},"170.png":{"path":"packs/21a9838201edde12958cde24ed866524810765de4df30f8c62aa5ab53143412a.rbcpack","bytes":1062851,"mime":"image/png"},"171.png":{"path":"packs/66326e41ed36053f63b93f16ecada36cb2b8ede384e5511fa56293587012053d.rbcpack","bytes":1054789,"mime":"image/png"},"172.png":{"path":"packs/091eca475a56e31a958a402b766126113fe3793fa7dc9e7a984e65c485ddcd2e.rbcpack","bytes":1020362,"mime":"image/png"},"173.png":{"path":"packs/e0bf87c2bcc353d784ac218195e9844e429db490a6357484f697fe2b921b7cc8.rbcpack","bytes":1075969,"mime":"image/png"},"174.png":{"path":"packs/c9b730a41938f9778aa077521cc99d848ddac5eb8a21a0eab9c68b3ecc3dad11.rbcpack","bytes":1088513,"mime":"image/png"},"175.png":{"path":"packs/300c4f7158753c6ccff218f0ebd74e93cfa6a5f63b9e890109e05c78bae000fd.rbcpack","bytes":1049954,"mime":"image/png"},"176.png":{"path":"packs/5a76506db8b50c7285bbe6bf1f512f830faffd5381edcedd0022c220434b8ff0.rbcpack","bytes":1059855,"mime":"image/png"},"177.png":{"path":"packs/05529328b6eb726837cf15367871633fb23278d4a333f449347446de675e2071.rbcpack","bytes":1066829,"mime":"image/png"},"178.png":{"path":"packs/1925607f759537608dd2ee67eaf08a84afca9a77fed737b223978b454480071b.rbcpack","bytes":1028935,"mime":"image/png"},"179.png":{"path":"packs/45a6b567fb4153e6a7c7e9557484dc0e67d16974a6a8b3ee3d2cc545849f2a0a.rbcpack","bytes":1072901,"mime":"image/png"},"18.png":{"path":"packs/8938417e0ab9cc70d259b526303e19bd6eb0786f7412413d31bcf29bceaabf11.rbcpack","bytes":1077969,"mime":"image/png"},"180.png":{"path":"packs/d4b20ef81b182875fef53d5ae7f1934477fa5293007dfa5fe3bb71fd6fbffdf8.rbcpack","bytes":1099053,"mime":"image/png"},"181.png":{"path":"packs/4481dcff3880abdf4e1428ba04fefa7de3f9e4aced75aa5c230833eb2e0f9c8f.rbcpack","bytes":1072584,"mime":"image/png"},"182.png":{"path":"packs/2cc5eaaabe417314b829a6d4fdeb698065eea14032e6c9bdf58535c266e9039f.rbcpack","bytes":1048811,"mime":"image/png"},"183.png":{"path":"packs/a11477e3108345aa523486362159c9e87d101d9842b08944b308af13ce5962ec.rbcpack","bytes":1085325,"mime":"image/png"},"184.png":{"path":"packs/1878bb68de8608131a60324e038a261bac70931d53f32d19423a48ef4fd4728d.rbcpack","bytes":1061120,"mime":"image/png"},"185.png":{"path":"packs/b17c1b49fe847cea2f00eb3662fb011b0000385510c992786a87160d13619c6c.rbcpack","bytes":1056839,"mime":"image/png"},"186.png":{"path":"packs/a40605c000bfe8d9eb98666e275ca4b6ea748694704f20fb363ca2bc3be2753f.rbcpack","bytes":1091628,"mime":"image/png"},"187.png":{"path":"packs/47700857283a3f047e0436b4f3051b8328726789f54147f02379da9846828963.rbcpack","bytes":1030385,"mime":"image/png"},"188.png":{"path":"packs/c613de3133c11e07a8df9c7b7dd4977c5c7ec92de331e68246f2414a051ccbd9.rbcpack","bytes":1087535,"mime":"image/png"},"189.png":{"path":"packs/c24d5bd350476b006c6879271b46d01f081297f2aaff99e1debb56a73691ba09.rbcpack","bytes":1066762,"mime":"image/png"},"19.png":{"path":"packs/8b77dbdf4239987592ff2e99ac591403a278e82168ad7b5cef1a5cab5b12241b.rbcpack","bytes":1085513,"mime":"image/png"},"190.png":{"path":"packs/aca448fa9261a0d88d492425dcb5a49f93861a365fcdcbd538d6e634b72aa77f.rbcpack","bytes":994178,"mime":"image/png"},"191.png":{"path":"packs/c2a7ae27705ea29189796578de574332f3e3fb5c54be9936ba96a14b11b4b61b.rbcpack","bytes":1016987,"mime":"image/png"},"192.png":{"path":"packs/af592d7adf39613bc6d555ae4b9c9343656592782918133143baaf0b0215c722.rbcpack","bytes":1079876,"mime":"image/png"},"193.png":{"path":"packs/e55192d9f44f4a6b1ac421b7f222c29c64a25aff096a926d2f1daf4431682f7f.rbcpack","bytes":979621,"mime":"image/png"},"194.png":{"path":"packs/f1d55b6086f117ef4423117b72ee9012f86dc35b421da01f8eee1d7ff5b7644e.rbcpack","bytes":996186,"mime":"image/png"},"195.png":{"path":"packs/adf12af809f4bcf4d628404acc792b11ee521c8e959cd4452a4c34e3d425e853.rbcpack","bytes":1099547,"mime":"image/png"},"196.png":{"path":"packs/e291df19526d0859eaccd0a3615bc0feeb7f747d5fbff98bdf97f804bf4eab1c.rbcpack","bytes":948001,"mime":"image/png"},"197.png":{"path":"packs/38a0aeeea116d3c9ede4ac1f72b73927d67f73459069ff2668b3610195c75edf.rbcpack","bytes":1030499,"mime":"image/png"},"198.png":{"path":"packs/1fd42bc2cefe39b18d5d2ab2da65f844d26f3045eec7343cf4573be49589efcf.rbcpack","bytes":1055536,"mime":"image/png"},"199.png":{"path":"packs/afbfeeb0d188014c45fb6cd388753f42627af954cd8ff779931dca008a0ee9b4.rbcpack","bytes":1035404,"mime":"image/png"},"2.png":{"path":"packs/5f662f1fe5fcc775b6bc86e7a4ef54ec845d682f40b83bd46da4b0543de99858.rbcpack","bytes":1077352,"mime":"image/png"},"20.png":{"path":"packs/57fbd7151cb2e3a15525ddc705025f642975db1316c572c4a3cd7976829a7047.rbcpack","bytes":1071294,"mime":"image/png"},"200.png":{"path":"packs/d4bc80b5782dde62b4f3ad734d9bb2377c40219e977a38136faa5057a98d2678.rbcpack","bytes":1086305,"mime":"image/png"},"201.png":{"path":"packs/63428eacaf4e788a5cfe26f35c0e5f94eeba34e1030cd1ba036aaf36da2c3940.rbcpack","bytes":1075767,"mime":"image/png"},"202.png":{"path":"packs/748415703ae8d266a6c42a4023a7226e12d61e1ef795db3d2e3779a234dbd309.rbcpack","bytes":1000682,"mime":"image/png"},"203.png":{"path":"packs/98509089d2ea833508aa4eb132b8a425500f2ff992067c11a714b8d6000a22ab.rbcpack","bytes":901737,"mime":"image/png"},"204.png":{"path":"packs/a37391b609eb3343510cf728bde331fe5e5baad2431b6188c19e4a625583c29a.rbcpack","bytes":1052971,"mime":"image/png"},"205.png":{"path":"packs/cc1b3efe6450f538e9f94648003c0f50cbed7df116126206e018130ae6892fde.rbcpack","bytes":1093289,"mime":"image/png"},"206.png":{"path":"packs/dfecf91d86f1b166f2e2cca4f263303e88bc6a9964492ea691c1030cfd5bae7f.rbcpack","bytes":1187076,"mime":"image/png"},"207.png":{"path":"packs/f0b0d0680cda749958ef8170ec4b8f29840e85bb3f66f4fad5dd37f2273b4bd7.rbcpack","bytes":1093555,"mime":"image/png"},"208.png":{"path":"packs/c037e373ae4d9c678da700c72c76176551e8bee85418aeb84068f5a5e802318c.rbcpack","bytes":1084387,"mime":"image/png"},"209.png":{"path":"packs/227bc606a64465835e0adaa6ae0045d6f13839726fd5327c85290a6f2ff68f1f.rbcpack","bytes":1075481,"mime":"image/png"},"21.png":{"path":"packs/d9e3577b2c4d06c9df4f2ab60b15b59d5a9c0b1ad8dd6e0f14cef2dbe727fef4.rbcpack","bytes":1054474,"mime":"image/png"},"210.png":{"path":"packs/ddba07b73309c0ffa5165ed2be06f81d8d3716987188ca4fa4ee04358a46da09.rbcpack","bytes":1088287,"mime":"image/png"},"211.png":{"path":"packs/4ca83efbe49c2abd807d7056defc63b1dd12a8ce5d5e4349dfa596325b0bf890.rbcpack","bytes":1079465,"mime":"image/png"},"212.png":{"path":"packs/d8a1f64d01f89e3df60b556f88d61f7b70fcc05f57cea1a5b199dbb308e0d8d4.rbcpack","bytes":1040483,"mime":"image/png"},"213.png":{"path":"packs/97200e3aa77699a42738de436cf407ee92591a3ef38621ed9ceb39e4bf5d033a.rbcpack","bytes":1078342,"mime":"image/png"},"214.png":{"path":"packs/a1296f9e743de42d37e1d945d923c3bacb5a3b0b12a5d047b88eba7c9cdd950d.rbcpack","bytes":1058260,"mime":"image/png"},"215.png":{"path":"packs/63d75cbf7ac478287dda26989354bdb50ca7d2a3df6521df0dc4cd5e3a3585a7.rbcpack","bytes":1113751,"mime":"image/png"},"216.png":{"path":"packs/116458ba17df449be07a097e3f4ebb993e05a65a62689d0cd70024ac5d38d979.rbcpack","bytes":1057512,"mime":"image/png"},"217.png":{"path":"packs/baafeb966bae5fbd979dfd6b165345530ee9f0f0105727e78a04e30effba1225.rbcpack","bytes":1155738,"mime":"image/png"},"218.png":{"path":"packs/a01a69f3bb9da89ba5b6da9b05cc44f5a7763ccf86e23be66f81a44d1f2e4e92.rbcpack","bytes":1130999,"mime":"image/png"},"219.png":{"path":"packs/1b7c76cd245868cfdf6fe3486f665bf7e382882349f186e7b7494781230e21eb.rbcpack","bytes":1062718,"mime":"image/png"},"22.png":{"path":"packs/30c9b4db6a0ddcd80c9095bff1648ce14adf97d99ef2ce6f3d64f22fa59aa57d.rbcpack","bytes":1055362,"mime":"image/png"},"220.png":{"path":"packs/f3870dd4bbfaceca295bbbd081ef081c1a74c4e4a08da0e6a02ac5f5579a67f8.rbcpack","bytes":1233757,"mime":"image/png"},"221.png":{"path":"packs/2e7366836884bf49cfff89d3e8468e05eda111bdb1944421e65dadf8934b8ddf.rbcpack","bytes":1088349,"mime":"image/png"},"222.png":{"path":"packs/00e384b2e75751225fd3137a591113860b282ad986345bcdf9332fd5dabf6380.rbcpack","bytes":1079945,"mime":"image/png"},"223.png":{"path":"packs/8b585e2e600d3fb201b9f2dabd94470343cfd7f72ad10c236be90fb15e7a90cc.rbcpack","bytes":1153090,"mime":"image/png"},"224.png":{"path":"packs/305a387cd677f4c0ba05bc5dd26d6f8425706c88b4027d811533f45d51247334.rbcpack","bytes":1092164,"mime":"image/png"},"225.png":{"path":"packs/9647142cf090a20c2d4af82769ea40ad1e784b649571315e3f75d6721ef542ee.rbcpack","bytes":1089298,"mime":"image/png"},"226.png":{"path":"packs/95373236785a5bed50a6a77daf950957313e635a9930a2bf56245677afc15315.rbcpack","bytes":1094320,"mime":"image/png"},"227.png":{"path":"packs/293b8a73037039017bc5244e6c8aea217fe3fb664f3f97f950b086a0d6bdeda1.rbcpack","bytes":1041335,"mime":"image/png"},"228.png":{"path":"packs/f69880ae75e40dc5a2c979fe0e57702efe6bce32689588848587c3d3c02c4ed0.rbcpack","bytes":1048661,"mime":"image/png"},"229.png":{"path":"packs/a696e4ce7990bf60cf44506345109e9bd3dd8a73c36ef26f274b2c02c0cfac21.rbcpack","bytes":1072522,"mime":"image/png"},"23.png":{"path":"packs/e60f438cf850a1da63f28c047a4d0e1f578d947cf57ad43e4196be2b4a07403e.rbcpack","bytes":1033423,"mime":"image/png"},"230.png":{"path":"packs/91c80e9a274ce500cbd69107659df80c2852ae7ffe5e71f6eb602ca12290117e.rbcpack","bytes":1769268,"mime":"image/png"},"231.png":{"path":"packs/226ed97af6a536825a6a125591c1dc4cd7b8e074c68fb75a461e833eb1d678fa.rbcpack","bytes":1223529,"mime":"image/png"},"232.png":{"path":"packs/35dfc427290c7f311bb9c445778a24b00fe4889584c9c57ba3a0143a389c2ef7.rbcpack","bytes":1080846,"mime":"image/png"},"233.png":{"path":"packs/d145a3dd994743f74d2cbac1f49030d9917c0d12176cb99703745271d38fe339.rbcpack","bytes":1094421,"mime":"image/png"},"234.png":{"path":"packs/c83421dc64c36929c50b71a941064940a364b1979c54cb2af832751f2fecfa73.rbcpack","bytes":1067891,"mime":"image/png"},"235.png":{"path":"packs/aed423eaa0765e26c16c940adfe57e63f1ac39c413d546f7875b66cd869559e1.rbcpack","bytes":1100038,"mime":"image/png"},"236.png":{"path":"packs/d79d4313b8ad4d5583b6dcfefa2fe31aec60994db47f61cfea6a9b4eb526333a.rbcpack","bytes":1087971,"mime":"image/png"},"237.png":{"path":"packs/b47a97614030d5c268d094f6c04de00bdc24cd4113cd4b4c6d9ee66364b47dde.rbcpack","bytes":1571831,"mime":"image/png"},"238.png":{"path":"packs/3f47551cb8809754391baa689430bf273956348d9329a1a1ede9ce264628906d.rbcpack","bytes":1074223,"mime":"image/png"},"239.png":{"path":"packs/c39ce20f2dcb9a491a5594007fefb3baaa44d079fa9daefec58d43d7b49a4d9e.rbcpack","bytes":1086788,"mime":"image/png"},"24.png":{"path":"packs/238cd8568b5f11e3483ec79fa1fd8337ff5cc218d55f3bc13e4bdbc62f044e37.rbcpack","bytes":1065271,"mime":"image/png"},"240.png":{"path":"packs/93c99bf1c713fd7cf45fe0858cecfdaaef9e88274d488de88b462789a988f6b2.rbcpack","bytes":1952700,"mime":"image/png"},"241.png":{"path":"packs/f8eddd4046a350a7954688d088f074794a1532d9802aae7f0fdd4da7f691b2dc.rbcpack","bytes":1041063,"mime":"image/png"},"242.png":{"path":"packs/d4ea71c8cb4282056c664eb1bf6dc5e6256c5856a8157309610640dd9829181f.rbcpack","bytes":1077208,"mime":"image/png"},"243.png":{"path":"packs/0a9f96f3d0a6c5b073af1dabba1805db46c3a76867a900d52e20ad52a18fafba.rbcpack","bytes":1176722,"mime":"image/png"},"244.png":{"path":"packs/c534c4ce11b7846f6cb12f8f6e221ffc263d13857853edad839e523a38e93d26.rbcpack","bytes":1552767,"mime":"image/png"},"245.png":{"path":"packs/ea633558da9ae4f6295fbdca679a5c2efae23d956b190ba80e89e3b06bd8db25.rbcpack","bytes":846061,"mime":"image/png"},"246.png":{"path":"packs/17f40558d8f9dbf49e456dee5a5b8357d18b72e18d3acdb10d6578007ced0952.rbcpack","bytes":2072051,"mime":"image/png"},"247.png":{"path":"packs/843360ef4b47c38ae66b74e421b5ac459fe6b9b95152f2865c7acdd6c9376379.rbcpack","bytes":1007456,"mime":"image/png"},"248.png":{"path":"packs/81ab7189ae35937016d264729234b2e39465fb300a3f00c2e978332f93560264.rbcpack","bytes":1050371,"mime":"image/png"},"249.png":{"path":"packs/72952a7de60546824f692eb26554ae111265e82e456c6f17ab4c53623e4eabfa.rbcpack","bytes":1044231,"mime":"image/png"},"25.png":{"path":"packs/71cd440135e49548645073696ffb56d8a3df8ae4a4723b5370e0fb1fa36599f3.rbcpack","bytes":1052679,"mime":"image/png"},"250.png":{"path":"packs/c721c28f6b6c2ca7a80b004fab27c72f907b74ddad9cb0d200495ea5c88b1d7e.rbcpack","bytes":1028403,"mime":"image/png"},"251.png":{"path":"packs/f256674401ec65b1cbe8464df6de5d626eae03da0aef7d65903104e356036bc5.rbcpack","bytes":1099736,"mime":"image/png"},"252.png":{"path":"packs/e31bc5d195ce6dfa52256b1dcba8685bd89243fdc862b3be68e9b2985477525b.rbcpack","bytes":1031185,"mime":"image/png"},"253.png":{"path":"packs/f584a2e76b2f89cd4e8327a4ec6c0ab16a210fa604bb6fd68aa51db53e3aef1d.rbcpack","bytes":1145864,"mime":"image/png"},"254.png":{"path":"packs/61e7f3f2a0a4444891a018bd3ff284412d4d255c39c27c6ca0567d3b58c93cac.rbcpack","bytes":1050196,"mime":"image/png"},"255.png":{"path":"packs/7417fb8b3131d7c4fea67e4759c489261e633cc1073cf4247328bf6fb4a5fddd.rbcpack","bytes":1193864,"mime":"image/png"},"256.png":{"path":"packs/fe8d6214b97aeb0187f7dcc1d0e868f3e90ad6ea67035cd679e74f6793e4a7eb.rbcpack","bytes":1061216,"mime":"image/png"},"257.png":{"path":"packs/d27636645cbd9e8306f3ca09591048080d187a23a92e4c8b24f686848dc5bb4f.rbcpack","bytes":1048254,"mime":"image/png"},"258.png":{"path":"packs/53888c153216452cf0730076c7118dac612a810c018dfe7e81677254c6b3a30c.rbcpack","bytes":1241140,"mime":"image/png"},"259.png":{"path":"packs/9b12ee0175115b31d8743d6566e657be67c85f29c98a5eae6ea39bb2a9d11fc2.rbcpack","bytes":1062119,"mime":"image/png"},"26.png":{"path":"packs/1f07171c50641be73eea0e21a720f05bac2febc887e24327ad698c7c1ee16f23.rbcpack","bytes":1057468,"mime":"image/png"},"260.png":{"path":"packs/d35b7ae0263d475ee95ec9be051bc937eca73f4a7ef109ffc5a9e0bc01ecadac.rbcpack","bytes":1073556,"mime":"image/png"},"261.png":{"path":"packs/229f9627e32151d05301a8a8b5f200967cca6cf2accebccd6c01cec63286b1dc.rbcpack","bytes":1012613,"mime":"image/png"},"262.png":{"path":"packs/502567d6e372be3a1dafc8c2ed91c0e74dc4355fdac3bd86aa5e907e0e305152.rbcpack","bytes":1048426,"mime":"image/png"},"263.png":{"path":"packs/787b3c9a942bc5771c19097b8421406ac642b4a4980281facff7d4108e562d25.rbcpack","bytes":1047330,"mime":"image/png"},"264.png":{"path":"packs/8f57e86ce9cc506fe305ad997ba0addb3df00194d3ee8448e7961797b12fcd67.rbcpack","bytes":1080339,"mime":"image/png"},"265.png":{"path":"packs/f774bf1937b47e7208fb6a4eb838070b06246bca9b69a3a87eba7a91eed57dfb.rbcpack","bytes":1064736,"mime":"image/png"},"266.png":{"path":"packs/6d005f7fdb7495ee3ca6a5b653a6f12dec0e71fcae110da8eb98bc7270a9ec4f.rbcpack","bytes":1082342,"mime":"image/png"},"267.png":{"path":"packs/2a9a92b32a44c51133b6f5851a1e27fc998f30a450c534ea3e9b74497005ed86.rbcpack","bytes":1004252,"mime":"image/png"},"27.png":{"path":"packs/c075d66d3184c0fe4504252bc015f9bb7300546b20bf02e4caed413c0f66e452.rbcpack","bytes":851491,"mime":"image/png"},"28.png":{"path":"packs/86b0cab3b426ae76a838a3e50e58aac4aa5b910535925f9225f46b0831cfa238.rbcpack","bytes":1005714,"mime":"image/png"},"29.png":{"path":"packs/bf79423e2d045acb3bbba818723efd54b97b019581e41113a9e8e7517bf6b85b.rbcpack","bytes":1171800,"mime":"image/png"},"3.png":{"path":"packs/04cb2f3f38e32417c2aac0dcc147525743f0bfe763a8f51ee575ca933ae868b9.rbcpack","bytes":1113957,"mime":"image/png"},"30.png":{"path":"packs/7cd32439bfc5425c60cbb650ad049bf24394be2439df4e08ca0fadb8b17613f7.rbcpack","bytes":1062627,"mime":"image/png"},"31.png":{"path":"packs/9ad95d99aad4a64d1d6ad7fc1b9cfbd03b927d53eee72ad6585cb73d1a008a95.rbcpack","bytes":1133971,"mime":"image/png"},"32.png":{"path":"packs/423114fd1f42abb26626c7a6ae063dfa01f7d9b562592fb4579db9b844ca89f6.rbcpack","bytes":1041503,"mime":"image/png"},"33.png":{"path":"packs/4f7387ef179ea06560981e6361ae367348428d78f8faae0e086018d354c9eaaf.rbcpack","bytes":1055238,"mime":"image/png"},"34.png":{"path":"packs/0f251897deaa701244a5a0e63e3cd02d598a63ae28a14aab66b8df2c1b84f65f.rbcpack","bytes":1062710,"mime":"image/png"},"35.png":{"path":"packs/da297fa6415b93796533790f487ecef3afd59073031dfaa65a8b6f93d7e84a64.rbcpack","bytes":1053189,"mime":"image/png"},"36.png":{"path":"packs/b7472157f90883bfc508a588e8c97e1d2154e32e81c44b157bc4b32ca7b9558e.rbcpack","bytes":1132843,"mime":"image/png"},"37.png":{"path":"packs/bb7e472ea4912ac007d08c0f8fe8a6a6a5afc98645c101958590c03c6d2404a1.rbcpack","bytes":1046419,"mime":"image/png"},"38.png":{"path":"packs/2f98af302d8eb1b145a48846cb192deb16473a2d0d71b4ca1cdbb9208d2c688c.rbcpack","bytes":1085387,"mime":"image/png"},"39.png":{"path":"packs/e42c3c472774b86e74bc187e4e740fff8a5535022c831a6cb6cf77b7afee4582.rbcpack","bytes":1116618,"mime":"image/png"},"4.png":{"path":"packs/87fd2aaaac2e0e0a4b34b849d263b02fd25f7cbe91704705cd82ad11ffdb2a30.rbcpack","bytes":1028194,"mime":"image/png"},"40.png":{"path":"packs/112f9b4f109dbfb4950ff2f9e455a0d4b8d789e0b349eaf7069a34dc0bb73960.rbcpack","bytes":1142339,"mime":"image/png"},"41.png":{"path":"packs/b3b6ab42ff41173007d9a3c176dc4932c74a1743456321841e9e9fdd9906937d.rbcpack","bytes":1129395,"mime":"image/png"},"42.png":{"path":"packs/4d72d7bf2b25213794ed79b3cd0129ea08c9e83d057082a221722ed4fa34db22.rbcpack","bytes":1062093,"mime":"image/png"},"43.png":{"path":"packs/75ebaedb0e55338460d54dfa5fe2d76c1cd9f5856dead42a884b9ee32d960fcc.rbcpack","bytes":1902374,"mime":"image/png"},"44.png":{"path":"packs/2769f90681476556101ec14bec8db96d9667cc1f0f138d6205c73183dbff6e4e.rbcpack","bytes":1100387,"mime":"image/png"},"45.png":{"path":"packs/54744c401c521f519e5ba75da6758c337891f0b02596fb4bd11f93459f27f507.rbcpack","bytes":1095262,"mime":"image/png"},"46.png":{"path":"packs/9e349085819531c5f01c2170f077347c606f25ad91b8b5f5fe202846a9b92542.rbcpack","bytes":1112780,"mime":"image/png"},"47.png":{"path":"packs/deb6e1e4fab520d88dcf7413af4c057e5b371379e9989c440e9aa7d265b12225.rbcpack","bytes":1035814,"mime":"image/png"},"48.png":{"path":"packs/c803b424bbdd088f347b2b784c6fc5c30577027325479017febb8808c9204665.rbcpack","bytes":1088253,"mime":"image/png"},"49.png":{"path":"packs/708b4f1df68e70a1fd3e223fad2e737da196a35ed43711a4412810f2ebf686bf.rbcpack","bytes":1090980,"mime":"image/png"},"5.png":{"path":"packs/e545723e6b11c0a374a741dad43d178a6966422d9d247e79801036da1f86b987.rbcpack","bytes":1181448,"mime":"image/png"},"50.png":{"path":"packs/5086a677f33d067a8184801b9a7494389011411755ea4a5ffb211f7f16994de2.rbcpack","bytes":1226759,"mime":"image/png"},"51.png":{"path":"packs/ddf41295e469155937c5cd3b94dfb3d9fb5fc0b4252f3fd4f08532abde02622b.rbcpack","bytes":1023579,"mime":"image/png"},"52.png":{"path":"packs/36dad7d9392e4ebd83de635707ea1a4aa6e4a808b24b388a987e493dc16ee509.rbcpack","bytes":1015495,"mime":"image/png"},"53.png":{"path":"packs/477a8edb7c21c32c6a920a15b5302d2932953c69e681853e3b122a89315428e1.rbcpack","bytes":1025713,"mime":"image/png"},"54.png":{"path":"packs/78e24ee0787c50bad0d4a661b9fef7532bb8c931dd1c78f043389442745c5c28.rbcpack","bytes":1072739,"mime":"image/png"},"55.png":{"path":"packs/a23a91e19a4113bad775676bb99e1204a562d7fadd0f718ae7ae1f68e97a9ec5.rbcpack","bytes":1076008,"mime":"image/png"},"56.png":{"path":"packs/7f5f0f050e2e720ffab75c4ab7b6d7876aecce4c7c836834bee3640c4bd4c53c.rbcpack","bytes":1077472,"mime":"image/png"},"57.png":{"path":"packs/4723551a5b8c7ec43b5cc573599f618c8a7d572adf4b1a7144d43220a0cd3044.rbcpack","bytes":1103246,"mime":"image/png"},"58.png":{"path":"packs/d3d41e324d06ca57b850293b63c29351563d344caadd1381d9ce768d985dfb3c.rbcpack","bytes":1002481,"mime":"image/png"},"59.png":{"path":"packs/7a4f755ab5591fa26f72d8c04da0288040b9c0b6eaec707ae0a0263135150faf.rbcpack","bytes":1037289,"mime":"image/png"},"6.png":{"path":"packs/e4949ca3539b83023338d356d9f445db9057776b5f6ad70c85692c1380aa8ad2.rbcpack","bytes":1065396,"mime":"image/png"},"60.png":{"path":"packs/c8b603757c59efa5c9e3652652410919f8d41301d3cb05efb6c4330a72928b8a.rbcpack","bytes":1021165,"mime":"image/png"},"61.png":{"path":"packs/e0cd5551149aec3a69464f7888d4ff8572acac95fb56109cf11ed8b928fdf8d2.rbcpack","bytes":1058843,"mime":"image/png"},"62.png":{"path":"packs/078c24f1e3991aafd0ebbc1811bf7a114e6edca9c03530e630f70b38da076840.rbcpack","bytes":1030284,"mime":"image/png"},"63.png":{"path":"packs/e7db088da51be6bf3da13668dbdaea50828b75101993c54065a5ba28995bd914.rbcpack","bytes":1081755,"mime":"image/png"},"64.png":{"path":"packs/09a2c777fd0288e6692e48b91cbbf5ea6ad77fb97446d96cb679e5d8a96829b1.rbcpack","bytes":1181326,"mime":"image/png"},"65.png":{"path":"packs/0f68a8b835e9b6cc84c64c0ab3722337144d71dce0a8ea8e5290d47dd1cb7bd0.rbcpack","bytes":1221378,"mime":"image/png"},"66.png":{"path":"packs/503ec5655291040076abaccad4bedc2e364a31037fd856f695a1c984f143441d.rbcpack","bytes":1185542,"mime":"image/png"},"67.png":{"path":"packs/6e8c54dd93789f352f417ec00d3f2436cea01332463f1ccc86064cb4aad9b60f.rbcpack","bytes":1169465,"mime":"image/png"},"68.png":{"path":"packs/4b54f5760862fc06b187b17055428580229c0fd0b845d0f423dc67b217e25331.rbcpack","bytes":1162589,"mime":"image/png"},"68venture.png":{"path":"packs/1d6217291b8452362c0fbfea7b4fc3537727ad489563107c68e8ca3894560706.rbcpack","bytes":1250912,"mime":"image/png"},"69.png":{"path":"packs/de97f6631768b40db14ea8fdd52b97969b0716932f5408d7e9b9e5b3a94a84e8.rbcpack","bytes":1184964,"mime":"image/png"},"7.png":{"path":"packs/8f9214c2460f9adf9a7683175006f92c50e573ea6718e480e12904e23d42033a.rbcpack","bytes":1095137,"mime":"image/png"},"70.png":{"path":"packs/0826f8d760b33ad51c71d31c0edb35ac4acfcc607c1334f4b414a6b0557b085f.rbcpack","bytes":1197476,"mime":"image/png"},"71.png":{"path":"packs/86c850ba82ded7e9eefc411a2ea2630e844b77373b5dd4b2ae8943bee326ebf8.rbcpack","bytes":1165759,"mime":"image/png"},"72.png":{"path":"packs/c413e3dc8d77d54010b1afc3934ddb5f0630c901d634db514a3c01516a595ea1.rbcpack","bytes":1297100,"mime":"image/png"},"73.png":{"path":"packs/663fe83631d17c66039f3df83b4862124a533fa56dcd95ccd64774511f431814.rbcpack","bytes":1161604,"mime":"image/png"},"74.png":{"path":"packs/e07bbfe738d87da635f9c69b3ae7a0381cec59eb404f0113dd97afae7b13769c.rbcpack","bytes":1213211,"mime":"image/png"},"75.png":{"path":"packs/bacac122b205bf5b8a08234196e5d32f9a43910b357bb360ce552aed933a68a2.rbcpack","bytes":1190910,"mime":"image/png"},"76.png":{"path":"packs/cdcec78a7a80296bb21c4d2ebd8e622d658b2b52b88f5f59a2996835d85e2c17.rbcpack","bytes":1179611,"mime":"image/png"},"77.png":{"path":"packs/11103334d629fbfc79df0ded319429987fc25d69b8343b3f9415f6ebc3f2ba03.rbcpack","bytes":1180749,"mime":"image/png"},"78.png":{"path":"packs/5e1035519c2725367aeaeebd8149607985d75b14639a4ce223dbee452e230096.rbcpack","bytes":1169110,"mime":"image/png"},"79.png":{"path":"packs/dcca8e3fc81805381b1361a3384561761773ff2b9991fc72ff1562227bac8c6b.rbcpack","bytes":1220422,"mime":"image/png"},"8.png":{"path":"packs/7327e7ad0fdc8e670d68dba7e3e8ebff06936e45f7a65407d3d90b352203b3bf.rbcpack","bytes":1063870,"mime":"image/png"},"80.png":{"path":"packs/1a8eee88b2ef523864365b8238755c5aad56f8667dde113ad8773fa16cc7538e.rbcpack","bytes":1164901,"mime":"image/png"},"81.png":{"path":"packs/cb94984a9c5dad327f555e57e8acba7e44588036246e5ab28b3ea7bdf13d46fb.rbcpack","bytes":1208524,"mime":"image/png"},"82.png":{"path":"packs/e10bd5bceef37b2649501ca4cd70f49e161445077a2a74a8c605fbc9ec4c077b.rbcpack","bytes":1216060,"mime":"image/png"},"83.png":{"path":"packs/336293b897ea76acb737a576b379b944521c9f8cef8bb6a6ef070827778d4bce.rbcpack","bytes":1176614,"mime":"image/png"},"84.png":{"path":"packs/f630e1344d4dead2b4d51a19c64dc72103ad852ffe7d3cd7289a3d9d43d6f9f5.rbcpack","bytes":917718,"mime":"image/png"},"85.png":{"path":"packs/93f49ef3430d17289f69e6678764c41c91ad0d885e6f1b3d2a94b55f4cb9e29e.rbcpack","bytes":1176395,"mime":"image/png"},"86.png":{"path":"packs/247539c4a826c792a3870f8e7387e7e0ceb5f987b9297b216995d641fa557a8f.rbcpack","bytes":1167193,"mime":"image/png"},"87.png":{"path":"packs/a1a087416fbc1eb845a2ec7701a0212cde67e05df0632ec816a42b02cb793e04.rbcpack","bytes":1194618,"mime":"image/png"},"88.png":{"path":"packs/25a003f673865c6599d24acda46ad62f34b512069e097a3e61058346e250807a.rbcpack","bytes":1179142,"mime":"image/png"},"89.png":{"path":"packs/a6e97aba708ace2d03a6eb8d98f034aea4efa49174f84c83bc4caafd4fafb880.rbcpack","bytes":1176088,"mime":"image/png"},"9.png":{"path":"packs/9cbee62372498e16ef65fd1060ec57326dad87b8cec24dbc290ae233a540c53a.rbcpack","bytes":1059326,"mime":"image/png"},"90.png":{"path":"packs/a1f41d333762ed691b28e15be8a67882ca948fa9e17a7e373f0810041b6ef245.rbcpack","bytes":1200205,"mime":"image/png"},"91.png":{"path":"packs/1aa4ba6dad7d6f8fb6a2707f9e300895be72ea57b099b2545f3e2fa3bd9f29d9.rbcpack","bytes":1183554,"mime":"image/png"},"92.png":{"path":"packs/da4ff37232155d66b7fc90eca466250b7b72fe82b72c80be01aad49d25730f8d.rbcpack","bytes":1202342,"mime":"image/png"},"93.png":{"path":"packs/d609a161efec041333a41319511747c1dad01330fc356eb7a3718e682dca793b.rbcpack","bytes":1199729,"mime":"image/png"},"94.png":{"path":"packs/557b7dfdcb6266b7e96fd76ea6dc25f9824e8506ee2d7752041b7fce949ebf1d.rbcpack","bytes":1177631,"mime":"image/png"},"95.png":{"path":"packs/c2a85778ca6dca0b0e294c1bb72cc2c0d5f0d8739608e37ef43d43473e158c06.rbcpack","bytes":1180155,"mime":"image/png"},"96.png":{"path":"packs/93841dcc7a065ab48b6710f9765334045034542c77db7e2d77fc131d7989e58f.rbcpack","bytes":1175230,"mime":"image/png"},"97.png":{"path":"packs/8daa6acdb4608cb57087e2538c4d2746a37bf9e2eab0b9d7dd07d02fd5452e72.rbcpack","bytes":1543077,"mime":"image/png"},"98.png":{"path":"packs/34798e58aa20d56d4662330d3242bfdcc7e2bff83c6fcbbfcca18230a88c579b.rbcpack","bytes":1194904,"mime":"image/png"},"99.png":{"path":"packs/79083ef897606fca3c19427071c48fe8933624b845ac126254fc136c4d92129f.rbcpack","bytes":1204308,"mime":"image/png"},"Generic_HighSchool.png":{"path":"packs/b2f0d0e3f48863e8539a7f07ed91095fa3cfe52a87ec1b4dd87cacded48ed9c7.rbcpack","bytes":1044138,"mime":"image/png"},"_basic.png":{"path":"packs/4fc080b57ea9bcc6eb9b5aa31f41988b86ab856bf00dedee7fe04be8e4b6e787.rbcpack","bytes":1155089,"mime":"image/png"},"acc.png":{"path":"packs/9baf974d20bb6879cdd8faf6f2a562fc934fc95eac3214512c800bb848ce985f.rbcpack","bytes":1263289,"mime":"image/png"},"alamobowl.png":{"path":"packs/0342a50c903fb9807125b15527a1ae0f6cf362992d1103a7fd78ed9faeaafba8.rbcpack","bytes":1255639,"mime":"image/png"},"arizonabowl.png":{"path":"packs/e39b16f5841579e1a0da2e64cf26d10188f983dafebb1127bc702c0fd2ff82fd.rbcpack","bytes":1262039,"mime":"image/png"},"armed.png":{"path":"packs/c8c05af9cf8ce2c2f84bfc1f8c27ed63cec89121be964eebea6bc55f5647c4bd.rbcpack","bytes":1254876,"mime":"image/png"},"bahamas.png":{"path":"packs/2680367d5128977a89642ddfce32f80ed069205e1d45168e6e339b3bf5f47690.rbcpack","bytes":1260747,"mime":"image/png"},"big12.png":{"path":"packs/140b64b84bc4bc72a54e3346ba3ee5b1493d17bdb4db708a27f9a8b76c67d772.rbcpack","bytes":1218352,"mime":"image/png"},"bigten.png":{"path":"packs/982d1b0c8234e28c6a5e23a4d2bf8859e114c005bbaa29de68537b0956012af3.rbcpack","bytes":1258113,"mime":"image/png"},"birmingham.png":{"path":"packs/1549979753a66d277c37c727a433e99a61bd15be67b5c5c30d02c4ce3ad4c16b.rbcpack","bytes":1256434,"mime":"image/png"},"bocaraton.png":{"path":"packs/cfa762d9b885a58e584507fd16e28626198343f74ce95a1211ee66dc56e6404d.rbcpack","bytes":1263201,"mime":"image/png"},"cactus.png":{"path":"packs/52abc0a87c72746e4d1e47fd40bc9a3a9aea56646627e587d1ede1d96bfd69a9.rbcpack","bytes":1255258,"mime":"image/png"},"celebration.png":{"path":"packs/949bcb397566104613e21cf8ad83b53e8a9d82a9dd43030107f4369f0f9af410.rbcpack","bytes":1274313,"mime":"image/png"},"citrusbowl.png":{"path":"packs/5479eede32b10652f632579013c32129617cfffabe097db238090036475e9146.rbcpack","bytes":1259982,"mime":"image/png"},"cotton.png":{"path":"packs/d22930375389514402d43db3ee71fa942485f0b399f904da0dee76b20c5b98da.rbcpack","bytes":1264219,"mime":"image/png"},"curebowl.png":{"path":"packs/9a60cbedab69bda49e28652ab89037a03766461d454ac40b42dc8d174387fba4.rbcpack","bytes":1268912,"mime":"image/png"},"d2/UT_permian_basin.png":{"path":"packs/95ac0c99c2578afec309d29a1108dc9a6033d9813221bcf43bb215b36c4df40b.rbcpack","bytes":1141141,"mime":"image/png"},"d2/Wayne state.Png":{"path":"packs/fd8e984e6d7a78c87e7f84c8f65a887bf893dc88a163fac5b936ebc7ecc39a2f.rbcpack","bytes":1405495,"mime":"image/png"},"d2/barton.png":{"path":"packs/f1130eab9f5950a09ee35b284aa06a5ece1b9abfac08a676fa23d9599bda01ee.rbcpack","bytes":1125257,"mime":"image/png"},"d2/bluefield_state.png":{"path":"packs/0ec4cede6024186dbebf3f3576ead610fe202ede587e4b4aff5140d5cf037436.rbcpack","bytes":1029917,"mime":"image/png"},"d2/bowie_state.png":{"path":"packs/13d80b5adf6efdd3f39cbbaa5f4118442b1e44764f6e3e6cd711f2a539fdc3b9.rbcpack","bytes":1101335,"mime":"image/png"},"d2/bradshaw_field.png":{"path":"packs/dfc61eefce0b384b819c77a66c6bb4fc8115044398fb6e90ac24c351dcfc70ff.rbcpack","bytes":1099911,"mime":"image/png"},"d2/calvin.png":{"path":"packs/df16d5e8ffe143dd5a3cde7cec9020e384bc559d5a79ea6a67bf7b1a646f1a2b.rbcpack","bytes":1158244,"mime":"image/png"},"d2/chowan.png":{"path":"packs/5f8b1a585f7f77ddd750aa042ab1c1c3d42f78cc5f0ac7640a220ef4111eb563.rbcpack","bytes":1667728,"mime":"image/png"},"d2/elizabeth_city_state.png":{"path":"packs/74ece88b1d16d0967957dbc7a77c6497da2c9d32f2cbde89db3de1c12aaa4ac6.rbcpack","bytes":1052776,"mime":"image/png"},"d2/erskine.png":{"path":"packs/80324c658d4106153a30733233237895af2184c50b815e6924f613204a734d18.rbcpack","bytes":1453404,"mime":"image/png"},"d2/fayetteville_state.png":{"path":"packs/505806c54e280c6489c03b336a8befc031fcb20c737a95a6315462ac11d3cc4d.rbcpack","bytes":997507,"mime":"image/png"},"d2/ferrum.png":{"path":"packs/503128d6c8977d952069f4d0682b6e3abbfc5efe61a5cfcac90c7a153099d9ee.rbcpack","bytes":1188660,"mime":"image/png"},"d2/field_adamsstate.png":{"path":"packs/eb9ebe26e7438751db2ecdcc5f849f509839b8bc7b798d747c1f0c9a3b99206d.rbcpack","bytes":1176063,"mime":"image/png"},"d2/field_aic.png":{"path":"packs/8f8999eeee611b60270cf1e2d5c356367216d2ae9baa2603826f32f3d9eb2e9d.rbcpack","bytes":1187584,"mime":"image/png"},"d2/field_albanystate.png":{"path":"packs/f2b16c6c42f4a9ccc62a5e59ebbcbb013a2a95526ab3e54a40381d12a6e02981.rbcpack","bytes":1215995,"mime":"image/png"},"d2/field_allen.png":{"path":"packs/3fee69a89debdfe15c66e6d2c4cd7a8f24b0a7db2ad7520bc119931c4470166c.rbcpack","bytes":1256981,"mime":"image/png"},"d2/field_anderson.png":{"path":"packs/9f2623aa4642f35f75b750b6b372976ffce7260068b4074445e245fb46bb6afd.rbcpack","bytes":1231901,"mime":"image/png"},"d2/field_angelostate (2).png":{"path":"packs/efbd5c11598acf25ade840a141bd04a111bb8e17b48c2a97254acc3680c19fbe.rbcpack","bytes":1119452,"mime":"image/png"},"d2/field_arkansasmonticello.png":{"path":"packs/75a2f9f2a28ef528dc6fd780609920012a22e942bdf10175c33e65c667aac093.rbcpack","bytes":1560514,"mime":"image/png"},"d2/field_arkansastech.png":{"path":"packs/1125e083eb544595a9ba179bf41ec3c13e27dbbe60a37ab5610f75facc5b68aa.rbcpack","bytes":1519394,"mime":"image/png"},"d2/field_ashland.png":{"path":"packs/4b20842f4a20f1e3158a9221da90b7f7024175f68c00b988c6d68832117c3645.rbcpack","bytes":1342254,"mime":"image/png"},"d2/field_assumption.png":{"path":"packs/d8ab448d2ceab6ef560f6440236dce6f8d802ad2b96c76f8f8d4d4e5bd4cc73b.rbcpack","bytes":1155141,"mime":"image/png"},"d2/field_augustana.png":{"path":"packs/76004f6719a759567b23af0183a09fdf8af1e0bc33f02b92b66d59eaf14c7364.rbcpack","bytes":1132074,"mime":"image/png"},"d2/field_bemidjistate.png":{"path":"packs/5d874b640d20afeb0031c530114ea5c8554f8ed43f0612fa7e664ebb80c2dd50.rbcpack","bytes":1189172,"mime":"image/png"},"d2/field_benedict.png":{"path":"packs/89dd44b527a72d4bb5e0c3188137de2872b1fb397ad37f51fa1a28ceb68a473e.rbcpack","bytes":1230496,"mime":"image/png"},"d2/field_bentley.png":{"path":"packs/718574cc62f513d712d087d01758c8e99153958c45993ad74098897bc549d8d0.rbcpack","bytes":1167758,"mime":"image/png"},"d2/field_blackhills.png":{"path":"packs/14fcf689222f7101d1abc2d05041c07942a64dfa642c7e9211515e8622135a8f.rbcpack","bytes":1153540,"mime":"image/png"},"d2/field_bloomsburg.png":{"path":"packs/fc8a9da8166390c780296acf7ec9fcdb6a40eeb380815256a8e0d4529d4e2623.rbcpack","bytes":1140771,"mime":"image/png"},"d2/field_california.png":{"path":"packs/bbb237a0bc42052a898b4d811c3a9b53e40ab2c9d110bf10526517d8dc2fca84.rbcpack","bytes":1162210,"mime":"image/png"},"d2/field_carsonnewman.png":{"path":"packs/5ad3d45f3ab463fb45f59ece680a0fb11d6f53a1a9df5cf16d188eb52043a150.rbcpack","bytes":1154249,"mime":"image/png"},"d2/field_catawba.png":{"path":"packs/81243e167739e77834e71f4e12a0e51ba13cfa8a132f304ac9db2a96228db698.rbcpack","bytes":1180141,"mime":"image/png"},"d2/field_centralmissouri.png":{"path":"packs/bd952d5cf0d3fd3316df4ec4162ecf720a39c640f1798c8987a64d3a40ea5ecd.rbcpack","bytes":1129562,"mime":"image/png"},"d2/field_centraloklahoma.png":{"path":"packs/600816628000a0f182eb1332b8aea83cb1aad142f641b8602649e84827323fdd.rbcpack","bytes":1388100,"mime":"image/png"},"d2/field_centralstate.png":{"path":"packs/b3abb5a8ae0429fe4ba3fdf449f10933d706c278bb549fe152d9190c7b524265.rbcpack","bytes":1201799,"mime":"image/png"},"d2/field_centralwashington.png":{"path":"packs/315041646fad717acb0a6ab607fcdcf87d89642eb0f39b7d887e260397d46ad8.rbcpack","bytes":1183884,"mime":"image/png"},"d2/field_chadronstate.png":{"path":"packs/55f73bc50bd4e515b64cde5535c6c7b7441264b46bae25204727dd5c8a9ecff5.rbcpack","bytes":1163442,"mime":"image/png"},"d2/field_charleston.png":{"path":"packs/00e7d27d312029eda28b3fbe0fc8951befdf96122fe6f256c96e926eb4be8948.rbcpack","bytes":1190028,"mime":"image/png"},"d2/field_clarion.png":{"path":"packs/fb5b6c453eabe8fd3f2efdcda04feb2e4639ac665dc65f28c30ae7671f940f44.rbcpack","bytes":1227186,"mime":"image/png"},"d2/field_clarkatlanta.png":{"path":"packs/5139b5ac9a96ae115190f56106303c0e7b9974c019a60fa1136fd3ddacbf8120.rbcpack","bytes":1236095,"mime":"image/png"},"d2/field_coloradomesa.png":{"path":"packs/12aa0baacb5344cc169467629805df2c4989dc563daed594d0ca8b6fb3ac75e4.rbcpack","bytes":1152665,"mime":"image/png"},"d2/field_concord.png":{"path":"packs/6f9ab538b5017084fdb75083d9be59e05b55b46b5b5b1b4e4db1eec6b4a29e89.rbcpack","bytes":1129656,"mime":"image/png"},"d2/field_concordiastpaul.png":{"path":"packs/b091f6528cffd1a3c3fe7812c56a7d95b33705c483f94d5867f34bac455deade.rbcpack","bytes":1166856,"mime":"image/png"},"d2/field_csupueblo.png":{"path":"packs/67ac273fabef531b12e45dd7ccd490d105cd7cd6df6d3825eee2e2f5e52c2cc1.rbcpack","bytes":1107315,"mime":"image/png"},"d2/field_davenport.png":{"path":"packs/1325b53552b42f4e52318e14c09c1ea75473d18d26f86f0fc06f059462d93b27.rbcpack","bytes":1520793,"mime":"image/png"},"d2/field_deltastate.png":{"path":"packs/5a2a9980b7bb3b79c2ef25e6720139a9fad11ed4e4e2c15487d48720d445a689.rbcpack","bytes":1182306,"mime":"image/png"},"d2/field_eastcentral.png":{"path":"packs/da6b6f1273b3a5d35e9f56d3b9d952b4be8c7d8e97a171e8d2be692de58d0306.rbcpack","bytes":1639983,"mime":"image/png"},"d2/field_easternnewmexico.png":{"path":"packs/2761ae252cc8e0d3acfaba0d2b00db4449ad93ea2a9652a115a21e186d1eae64.rbcpack","bytes":1167225,"mime":"image/png"},"d2/field_eaststroudsburg.png":{"path":"packs/3e8201528ae23ee99674f63fe7d2c5185b758da87600ee3377b598f84fa27054.rbcpack","bytes":1186051,"mime":"image/png"},"d2/field_edinboro.png":{"path":"packs/e6a653043c15a6cf8c4470fc65ba094a27b92b1147d758f5155530e7564dc9fa.rbcpack","bytes":1239255,"mime":"image/png"},"d2/field_edwardwaters.png":{"path":"packs/2d7910d1bd56cfa65e66db13a0641e51254e2529996850d40ea55d330ad557d7.rbcpack","bytes":1280686,"mime":"image/png"},"d2/field_emoryhenry.png":{"path":"packs/82b220f96d71a79c0fa5dcbcebff594a5ab3f59933b0e42c0747251524239456.rbcpack","bytes":1216529,"mime":"image/png"},"d2/field_emporiastate.png":{"path":"packs/4175b49eecb34feb2361b661582a69d4d3ebfb32936f50b5a0e7d5b86650f4f7.rbcpack","bytes":1148779,"mime":"image/png"},"d2/field_fairmont.png":{"path":"packs/5b7ff8e7f4038b70554635a241f5cc5d3605cabcbbb74d04b1d2f3997cec1fc3.rbcpack","bytes":1185327,"mime":"image/png"},"d2/field_ferrisstate.png":{"path":"packs/a9a2e9d9993e1aaf938dbce9c99e4c9851e4fc06b7ed11f77fc81eb8d762e01d.rbcpack","bytes":1147596,"mime":"image/png"},"d2/field_findlay.png":{"path":"packs/7d7be79d6cdbd56c4a6865aab4eadedb8a3bac569908297adec133b5657e1c85.rbcpack","bytes":1067861,"mime":"image/png"},"d2/field_forthays.png":{"path":"packs/439eea2ad9f704d0704a51f9742e7bf3228cf83b69595cbac1a122e1d81135f1.rbcpack","bytes":1134349,"mime":"image/png"},"d2/field_fortlewis.png":{"path":"packs/9472916a4d2113875c083240e6c5b5a2a05f8a0d69bc4df850592d54c7ba0185.rbcpack","bytes":1189628,"mime":"image/png"},"d2/field_fortvalleystate.png":{"path":"packs/50a802be650b155c552b76ea41cfa28bba47932ea84135b64cfb4c1b2a729787.rbcpack","bytes":1211012,"mime":"image/png"},"d2/field_franklinpierce.png":{"path":"packs/f9a2fd9e97dba2a04f01f9018a02519fbc36574162f6b03bda6cf1b12b0bbc2b.rbcpack","bytes":1172665,"mime":"image/png"},"d2/field_frostburg.png":{"path":"packs/b8a373ac0a8eeb5f8622311ff0e5b14946a4e3b5671f7ddd46e2da205d1f3ce5.rbcpack","bytes":1190555,"mime":"image/png"},"d2/field_gannon.png":{"path":"packs/51c42dd626919bf5462a8f04c0d53c1e4e21d62a3f870ff684383dac1f350046.rbcpack","bytes":1297530,"mime":"image/png"},"d2/field_glenville.png":{"path":"packs/c4c41c3bb1a30f77fc6dea7bf1e74ade8dcb9c94047ba373551e78804e79d613.rbcpack","bytes":1170003,"mime":"image/png"},"d2/field_grandvalley.png":{"path":"packs/39f19fcb2d83f4a9fac416a82ad80f18af7fe49faa6d2fcf8b78689b742db65f.rbcpack","bytes":1102830,"mime":"image/png"},"d2/field_harding.png":{"path":"packs/69bfb86bd17bdd01f25d5184402c30a56d0d54dd59844715722f2886b2e1599f.rbcpack","bytes":1456665,"mime":"image/png"},"d2/field_harvey.png":{"path":"packs/5c1f35dab364b4490debb30ef50ac535498a0d335b233da7ea6ece7af065cef4.rbcpack","bytes":1370178,"mime":"image/png"},"d2/field_henderson.png":{"path":"packs/6b2e2490c532d90be32277a580e9dfe4b9f9d9130c281c7b50976f2ae048f6ed.rbcpack","bytes":1181442,"mime":"image/png"},"d2/field_hillsdale.png":{"path":"packs/d253e75d38a3330804daa90c600a1164de5b40b7ab9c98c4b7e7fdc18f1cb272.rbcpack","bytes":1068436,"mime":"image/png"},"d2/field_iup.png":{"path":"packs/b91c9137930e0876577b77122e7c02ca48ad90833959fb62845acf40830afecf.rbcpack","bytes":1142322,"mime":"image/png"},"d2/field_jamestown.png":{"path":"packs/c379bf7a933bc32914f4a788023ef148261b41d32423ce5055b8f07844fa7711.rbcpack","bytes":1153670,"mime":"image/png"},"d2/field_jewell.png":{"path":"packs/32aaab30e05c2d229fc8cb12e5cdef933e50169f042c7a7b1b3fefd1d7e9d81a.rbcpack","bytes":1145800,"mime":"image/png"},"d2/field_kentuckystate.png":{"path":"packs/4b23796167413fac5afc61544a78964326ab71838d6db934a37353078e3a7d75.rbcpack","bytes":1202219,"mime":"image/png"},"d2/field_kentuckywesleyan.png":{"path":"packs/96c0153ff6b6e89d6189f74f01ef7485effa7515291616cfe0c32a892e536f04.rbcpack","bytes":1460670,"mime":"image/png"},"d2/field_kutztown.png":{"path":"packs/630694c0979647a2b198c5135d2c467eb19c938e9ccce181d658256c5b1b7019.rbcpack","bytes":1165331,"mime":"image/png"},"d2/field_lackawanna.png":{"path":"packs/adc4699aa5470d38f9bfd6813e13e1cbb2fe3781e17e2dfc5b0a44b61afbd123.rbcpack","bytes":1184584,"mime":"image/png"},"d2/field_lane.png":{"path":"packs/cd354c056dce16f08cfd569fad7928fd75cc2d80e8f71b523cb31418589bbe18.rbcpack","bytes":1249550,"mime":"image/png"},"d2/field_lenoirrhyne.png":{"path":"packs/f014108f590264f0d90d950a0e93c93e184b97cd07007e4c0117147672ed78fe.rbcpack","bytes":1173127,"mime":"image/png"},"d2/field_lincoln.png":{"path":"packs/d66ae7645d63f6db00fe3c866b1b4ac271a4df2121baac30f14face66ae7193a.rbcpack","bytes":1231740,"mime":"image/png"},"d2/field_lockhaven.png":{"path":"packs/c6180735d1ccdee064233ead45036b43ba2fc029ad47d415fcc03048859da90c.rbcpack","bytes":1147897,"mime":"image/png"},"d2/field_marshill.png":{"path":"packs/53ecd6a8163946653b00db796af0ba81041a07b2ef0c2ff26b9a08ebbfc7e638.rbcpack","bytes":1242085,"mime":"image/png"},"d2/field_mckendree.png":{"path":"packs/536794e2478c693573a48873ef410f3e6ea3e8ba031ceba9c0f89c42f5452b1c.rbcpack","bytes":1176485,"mime":"image/png"},"d2/field_michigantech.png":{"path":"packs/01d0d5f940ca031183f50d2eff3bea74f71f0083bc8c6e51b934b806efebc946.rbcpack","bytes":1348230,"mime":"image/png"},"d2/field_midland.png":{"path":"packs/c657d63507e464e85c386f544832f19f9f5a623be921bb17dc38577b7436b207.rbcpack","bytes":1142734,"mime":"image/png"},"d2/field_midwesternstate.png":{"path":"packs/995c0c99727e0985c60b42e44f36dfb7cfdf3c7bc9409fc1937b8170a2693804.rbcpack","bytes":1143028,"mime":"image/png"},"d2/field_miles.png":{"path":"packs/c9eb233cf77d75feb9c79f9d6e07f62148918ec127c541ea4e354cba85f8c4f3.rbcpack","bytes":1243773,"mime":"image/png"},"d2/field_millersville.png":{"path":"packs/c5a7eae84042249a2dfc46dc05bbf6efe4798d49317bfe774072e87f5ea1678d.rbcpack","bytes":1140729,"mime":"image/png"},"d2/field_mines.png":{"path":"packs/002928289130acdabfc30b176d4097b9d527fb13089e415de40851cf8d862a0c.rbcpack","bytes":1161878,"mime":"image/png"},"d2/field_minnesotaduluth.png":{"path":"packs/c3023cc7f6357fb273d81e28ec66cb3c5da6bf19c63a4b5c7b9b4b2acf7590f1.rbcpack","bytes":1185535,"mime":"image/png"},"d2/field_minnesotastate.png":{"path":"packs/9fb633d78158f47f1d9f616901ca8ba43787dd5f4719da29e9f2625542b5cd27.rbcpack","bytes":1182131,"mime":"image/png"},"d2/field_minotstate.png":{"path":"packs/52389a9c2f3f955a46ef9891a02d3a98d7b7a6ee41ad2fbd19623e6d62d2d9a4.rbcpack","bytes":1156776,"mime":"image/png"},"d2/field_missourisouthern.png":{"path":"packs/5b785f7125bf5eadc6aebac0fa0c7ff91697ab8ad8203fff6ed0be112026d144.rbcpack","bytes":1137371,"mime":"image/png"},"d2/field_missourist.png":{"path":"packs/bacd2a51b2c94aa6b73817f7a996df081024ae217c17374bd1107222a1f5187a.rbcpack","bytes":1165778,"mime":"image/png"},"d2/field_missouriwestern.png":{"path":"packs/daf2b0fb97e1a152c187900e0cc236e587e77405fc97d3aea8f2a2b429e89733.rbcpack","bytes":1110619,"mime":"image/png"},"d2/field_morehouse.png":{"path":"packs/9374170b2b74a9002f4ff707dd6a98c02927bbc0bd75ad3cf5cee966f2698608.rbcpack","bytes":1217435,"mime":"image/png"},"d2/field_msumoorhead.png":{"path":"packs/812231c72045588559c83a300a7a0ef9eadc85591da24934d9ecedb6d4873206.rbcpack","bytes":1160586,"mime":"image/png"},"d2/field_nebraskakearney.png":{"path":"packs/dd7f2a6cfec230cd5818f92a1b94b0ac8489ec5133122144848dc2c5123f9ad5.rbcpack","bytes":1128184,"mime":"image/png"},"d2/field_newberry.png":{"path":"packs/84ef1ef845b6cb16b7a39aa07cee64d1c4042d07470d6b1a8f94b621349c2114.rbcpack","bytes":1173682,"mime":"image/png"},"d2/field_nmhighlands.png":{"path":"packs/c0abddff7375c2c162a9c3b6960b2a5fb0231adb3807bb1e7b19ab1854ca6a8a.rbcpack","bytes":1106528,"mime":"image/png"},"d2/field_northernmichigan.png":{"path":"packs/0738ccf93c4de5ddec4a94ec3def2dfb0c7561070a781ed13c91dae1ec5b3c6d.rbcpack","bytes":1487200,"mime":"image/png"},"d2/field_northernstate.png":{"path":"packs/4a2ce722795591dae613a4f8ad7bb539d80121ed5dcf671465875bbf385c6d5a.rbcpack","bytes":1176265,"mime":"image/png"},"d2/field_northwesternok.png":{"path":"packs/8f3553905dfbbca81830cedb03bba3a199bfc282d2662907151d690e438567c6.rbcpack","bytes":1144497,"mime":"image/png"},"d2/field_northwestmissouri.png":{"path":"packs/e6e09f555ea131f2fccb1fe312c03f237bfdd2d4a190671482f21e1ddc66b8ad.rbcpack","bytes":1373804,"mime":"image/png"},"d2/field_northwood.png":{"path":"packs/7072672f01eaabbd7a3d53d515ad2bb25aed7b1171613f8e7ced9e1eb1dcae07.rbcpack","bytes":1079281,"mime":"image/png"},"d2/field_ohiodominican.png":{"path":"packs/3aed7d32bc0fcee2ce1f6b60e75be02b89e33c214c9116fd1f9fd4aef0ce3ac7.rbcpack","bytes":1491953,"mime":"image/png"},"d2/field_oklahomabaptist.png":{"path":"packs/bb797d784a56e6df95024c62de59fbf23295c2b900238337b655465350ffe224.rbcpack","bytes":1648666,"mime":"image/png"},"d2/field_ouachita.png":{"path":"packs/11da616978fabc751a5fcc49254ec44da661be633c1743f73aa48aafca987c3c.rbcpack","bytes":1576221,"mime":"image/png"},"d2/field_pace.png":{"path":"packs/057e191c7a561845dca08fc1aae75a819bac7a005f7cc56df8e440915f327b12.rbcpack","bytes":1194361,"mime":"image/png"},"d2/field_pittsburgstate.png":{"path":"packs/768e178d42716cbd64e0797895986b77cd122115c2c8011b0265206b698059a3.rbcpack","bytes":1696579,"mime":"image/png"},"d2/field_post.png":{"path":"packs/f347da49e863b95320a0c42c1d69b7f1b14742a48cf20deaa2cdb579f20e49fb.rbcpack","bytes":1147893,"mime":"image/png"},"d2/field_quincy.png":{"path":"packs/9f2046399bc38b37c0125e497684d73d11a5d2038c3ff954119d44124d96d6b4.rbcpack","bytes":1169233,"mime":"image/png"},"d2/field_roosevelt_lakers.png":{"path":"packs/a2c376e5e6a1dc76c82fa8a8417b31f4c5c946ce3117671ebe6a62cb55f00c9e.rbcpack","bytes":1390341,"mime":"image/png"},"d2/field_saintanselm.png":{"path":"packs/4633f5688ac0051809d3a91b706bcc2bcad9ce6826f032555bad277e449b9038.rbcpack","bytes":1178702,"mime":"image/png"},"d2/field_savannahstate.png":{"path":"packs/10f88f74361fe940946022b646f4e9a6488038b687ba7d00cd516c83d049359f.rbcpack","bytes":1218742,"mime":"image/png"},"d2/field_sdmines.png":{"path":"packs/64c7c18ba59d02b4d303219e549ff72f838d6b44a856dc561d06112b82fe073c.rbcpack","bytes":1164474,"mime":"image/png"},"d2/field_setonhill.png":{"path":"packs/09a150b37a15c4c0e5393ae9d6ab11e6b40ec75d8a98b9c15577f3ef727601e8.rbcpack","bytes":1203640,"mime":"image/png"},"d2/field_shepherd.png":{"path":"packs/267c200dba45d61a6bfd1cd4442fe4bc3037f4248b598423c173db1293d65f1d.rbcpack","bytes":1154837,"mime":"image/png"},"d2/field_shippensburg.png":{"path":"packs/9f96baabba9732a42a3c69eb8a86fbaf5335d4b99585b97cace8747ab1d8626f.rbcpack","bytes":1144303,"mime":"image/png"},"d2/field_siouxfalls.png":{"path":"packs/33960d448105c568569959f7373e2272f86b3856eef667b332c937fddfc46894.rbcpack","bytes":1133300,"mime":"image/png"},"d2/field_slipperyrock.png":{"path":"packs/c1dc3fc10ca6d3f18d8b0d87f16b3ff1b717681862f18af0dc2e6623074a2961.rbcpack","bytes":1186140,"mime":"image/png"},"d2/field_southeastern.png":{"path":"packs/ff3d79e215265f9eab64c5015ae67180f93c0b6a0ebb77fd0edc922578288be6.rbcpack","bytes":1435997,"mime":"image/png"},"d2/field_southernarkansas.png":{"path":"packs/a3e42ed24327fea2887383e104b28043df2706d0e9269dfb96b851ee248ac552.rbcpack","bytes":1578503,"mime":"image/png"},"d2/field_southernct.png":{"path":"packs/13cae57415197e2598fd687c05ac8c09f77b947c4ebad6749b388cb6608817a6.rbcpack","bytes":1181410,"mime":"image/png"},"d2/field_southernnazarene.png":{"path":"packs/4181966b0091cc1355696c7a0c54a2a585eef1c3caf400a016f077920315f54e.rbcpack","bytes":1182952,"mime":"image/png"},"d2/field_southwestbaptist.png":{"path":"packs/6fdce6a3a00e4026e5281e66b5f1d5052cbcf56a6e7bd67fde69ddb32c70ffe5.rbcpack","bytes":1154923,"mime":"image/png"},"d2/field_sulross.png":{"path":"packs/cfe2958b2790d50f598839c2b174344243977d4c083bf0661a630dbb8a44375d.rbcpack","bytes":1140602,"mime":"image/png"},"d2/field_svsu.png":{"path":"packs/4a3b605d13d739c48f43d68e0895805b0c35bdc9075b48c8df6d6c98af834518.rbcpack","bytes":1135462,"mime":"image/png"},"d2/field_swmnstate.png":{"path":"packs/4a30b081b4a6cbfab6b24b9c861ca0211b9cb7ce3bd05a4381007c14d0ecbc68.rbcpack","bytes":1134648,"mime":"image/png"},"d2/field_swosu.png":{"path":"packs/5103339d0e1be09864300bba6ff6dd0d97f6e96bd77b38837a4fb1f17ed91861.rbcpack","bytes":1137383,"mime":"image/png"},"d2/field_tamuk.png":{"path":"packs/8c3b5ecc6e707c72ebc09e91695b7e0af03c48f2baf610c7c40895ce5ffbd366.rbcpack","bytes":1181590,"mime":"image/png"},"d2/field_thomasmore.png":{"path":"packs/14eeff7ab0c45a88f11ae993b7f6288deda410ec374fe9a6af76725e31cfeac4.rbcpack","bytes":1162253,"mime":"image/png"},"d2/field_tiffin.png":{"path":"packs/0f99284d213ac4e610706f6cfe0d411565a2eedda9953ec99dbe5e2c8f1a8616.rbcpack","bytes":1083394,"mime":"image/png"},"d2/field_truman.png":{"path":"packs/0f7ef5ed03de4757171fab44e30e81c38a45bd8404d7282a38675992bfebe19a.rbcpack","bytes":1160095,"mime":"image/png"},"d2/field_tusculum.png":{"path":"packs/11f21aee384b63fdc7668bd8adeff380967120555c069c3af1eed4beff5d9ac4.rbcpack","bytes":1219241,"mime":"image/png"},"d2/field_tuskegee.png":{"path":"packs/ddff0fd5ca5daf74937e26d80c51698692906016cb3eedf463423f568cae126f.rbcpack","bytes":1241319,"mime":"image/png"},"d2/field_uindy.png":{"path":"packs/16805fab42bc98e379cc2e1adb3bb6722a324889822da470ccfedfccb0bddeb9.rbcpack","bytes":1144549,"mime":"image/png"},"d2/field_umary.png":{"path":"packs/cd38f1e1cbee2a3032bff7877aaaeec8f23e166f41d98d244c85cd815292f028.rbcpack","bytes":1143791,"mime":"image/png"},"d2/field_upperiowa.png":{"path":"packs/f7a0934e6634199aef4ec68dc9dcc7c82e668b5a57fe70d65e7fd31e4e1229c4.rbcpack","bytes":1150952,"mime":"image/png"},"d2/field_uvawise.png":{"path":"packs/b14444ebe2b96ff21ecfead831f801d6e1766b953fc3f4d3ecf1c7dc7ec8e1b7.rbcpack","bytes":1165915,"mime":"image/png"},"d2/field_valdosta.png":{"path":"packs/868ff667833c9c32520a295ff6125878414adba318018f1cbf380d556f157e22.rbcpack","bytes":1139879,"mime":"image/png"},"d2/field_walsh.png":{"path":"packs/00423c47049abd93162ab2edbf6441e9f965a4f4b4d52dbb5143a4472cbf3662.rbcpack","bytes":1151320,"mime":"image/png"},"d2/field_washburn.png":{"path":"packs/21fc7425e46ab6ffd442bc9c163a61f940803c286632378edd905c74dc4eff6c.rbcpack","bytes":1162030,"mime":"image/png"},"d2/field_waynestate.png":{"path":"packs/b4403b85646071b33335e803068882b9d7d4dff2a1c6c82a2b0aeccdb2f14c67.rbcpack","bytes":1149762,"mime":"image/png"},"d2/field_westalabama.png":{"path":"packs/387714f85c8d4e6f4b6f1f4d3b2f08625d472cdb2bba8f0c1f3d55e39a11d6eb.rbcpack","bytes":1400374,"mime":"image/png"},"d2/field_westchester.png":{"path":"packs/26ed9bfd918d08d344f9942dcf3a8376bd63a120f0053ea0f9e32c5ed32ffb0d.rbcpack","bytes":1139737,"mime":"image/png"},"d2/field_westerncolorado.png":{"path":"packs/fc5db0ac77154b7fe560bdc097a0e885b76caa9efc1781513a152b5dacd0d49a.rbcpack","bytes":1180278,"mime":"image/png"},"d2/field_westernnewmexico.png":{"path":"packs/1ffea8a8b4e1ca31247954eb9bcd0978bce4932ad06a4208425ea59ffca07ed4.rbcpack","bytes":1198249,"mime":"image/png"},"d2/field_westernoregon.png":{"path":"packs/8d10db5a253c6ddbd711ba0ce56e51cdec84e6df7127c937ab48682f90d047b8.rbcpack","bytes":1160607,"mime":"image/png"},"d2/field_westliberty.png":{"path":"packs/05c9331a9db694d782cbbf414eab834cf6b02f0693f0bbd05112f25669adec65.rbcpack","bytes":1114768,"mime":"image/png"},"d2/field_wheeling.png":{"path":"packs/3010d168326e5dae814baed3a0554af5551a1b85c3659ff042203f8c3c9986fb.rbcpack","bytes":1155281,"mime":"image/png"},"d2/field_wingate.png":{"path":"packs/3f95ddc06f0cf7d81c1be9db4ff3ecc3b95a8ad5133bd6a4b62b79e663276ad3.rbcpack","bytes":1183499,"mime":"image/png"},"d2/field_winonastate.png":{"path":"packs/9dfce73cafb3f9cba4037402d9b69c5bbe8c08ec7a47adcaeebbe541c7e4d0f2.rbcpack","bytes":1168894,"mime":"image/png"},"d2/field_wvstate.png":{"path":"packs/a0a5d0f3ffc18fb851c202fdbbf9d044d0bb8353a91afed846e58f07d9d99ab9.rbcpack","bytes":1173404,"mime":"image/png"},"d2/field_wvwesleyan.png":{"path":"packs/7efef38547a4948a09e53138e4c73aa04fd336b615c30e1b1c5a77671ff0b0f6.rbcpack","bytes":1150834,"mime":"image/png"},"d2/johnson_c_smith.png":{"path":"packs/8b186e27927c3c39c05f461ea4913e6799b22cb7fcb5466047aa13bd89c6f4b7.rbcpack","bytes":1122779,"mime":"image/png"},"d2/lincoln.png":{"path":"packs/6452e11dfecbebc928574cbe01f7d6be783ea97997467c9e0b6711bd46f0fe4d.rbcpack","bytes":1111842,"mime":"image/png"},"d2/livingstone.png":{"path":"packs/283b5d6a72885450a84f7301349ecdada41ee1d86f378359cdc74202be772193.rbcpack","bytes":1217710,"mime":"image/png"},"d2/north_greenville.png":{"path":"packs/bf1fea70684109b823910da960e53b1aa175ae4aab5550dd85ddac9e965cd71c.rbcpack","bytes":1109409,"mime":"image/png"},"d2/northeastern_state.png":{"path":"packs/f6be1bb3778a9ab4c6a9af42d0a2ad0289013ed86f9fee508cc0b5c518149d8f.rbcpack","bytes":1078171,"mime":"image/png"},"d2/shorter.png":{"path":"packs/9eb43b16201c6950a8c182b2434f19d9c77d6f128a0cc2970800ffb07a95fc6f.rbcpack","bytes":1607169,"mime":"image/png"},"d2/unc_pembroke.png":{"path":"packs/12ccd70d8e8ecb03a7c788481727f975a38aa0673736d665c5c3236c3fceae4b.rbcpack","bytes":1126263,"mime":"image/png"},"d2/virginia_state.png":{"path":"packs/04b3fa3e80bee6410a8cae9d5ab8a810a9dffd24b8b0cc99847b577646481c54.rbcpack","bytes":1114605,"mime":"image/png"},"d2/virginia_union.png":{"path":"packs/bb2055328592762e8198b5339619e4f3b6c7c19d5dda6d64cd746c4adaf1a2c1.rbcpack","bytes":1115925,"mime":"image/png"},"d2/west_texas_am.png":{"path":"packs/e912132e58186c8418ffae86e1c4dcad14637ee98abe8eaa37c5789f7accb758.rbcpack","bytes":901772,"mime":"image/png"},"d2/winston_salem_state.png":{"path":"packs/70b2970e4d39f4f4a77bafdb835c0857c321affe014f12225e31ca7caa134077.rbcpack","bytes":1055465,"mime":"image/png"},"duke.png":{"path":"packs/06498dfac2a052c47782d464ac672a6664a29604f2ea5656255adc141c0296e5.rbcpack","bytes":1253954,"mime":"image/png"},"endzones/AFA_ez_bowl.png":{"path":"packs/d8ad350ac88a6a687cb9f6eb15a8e11a7837a1c2d9711aeb022161b82fdc2b9d.rbcpack","bytes":1635,"mime":"image/png"},"endzones/AKR_ez_bowl.png":{"path":"packs/2232f4227f8ef3eb7e19fbeffcc748c1e317720f9d3eda2203a8b01edcc41bd1.rbcpack","bytes":1652,"mime":"image/png"},"endzones/ALA_ez_bowl.png":{"path":"packs/3d482df7821393fe2ce406d332eb1918f10c490dd3fb1a0dd5d28efcbe7147e0.rbcpack","bytes":1779,"mime":"image/png"},"endzones/APP_ez_bowl.png":{"path":"packs/01e30c044d509f1a96b291960f39466892ee0668acc6ee35f48333a695dbc838.rbcpack","bytes":1336,"mime":"image/png"},"endzones/ARIZ_ez_bowl.png":{"path":"packs/cc02b4d3e5946b251ce46bb0d64de0bfd6ee254176de961734f11bf977a786c1.rbcpack","bytes":1615,"mime":"image/png"},"endzones/ARK_ez_bowl.png":{"path":"packs/7542790c30edc02045bf947def5c388b154a93cc64f9fbf5b697879a41489b5f.rbcpack","bytes":1769,"mime":"image/png"},"endzones/ARMY_ez_bowl.png":{"path":"packs/976e1f956b9f84e1da0bad722bd0490820e000d0549f59f2a17044e398ba74e2.rbcpack","bytes":1008,"mime":"image/png"},"endzones/ARST_ez_bowl.png":{"path":"packs/9afd7f07ab4cc84a0eea79db263dcdfc7bae21b8c3687fb93870d19e56f4508a.rbcpack","bytes":1896,"mime":"image/png"},"endzones/ASU_ez_bowl.png":{"path":"packs/0bfa6f181c5580ec67b119d6f2939369506d8ebfc83dd14009725a9da433b489.rbcpack","bytes":2010,"mime":"image/png"},"endzones/AUB_ez_bowl.png":{"path":"packs/2da986a71200be05aefb8d784f9f4b96f1488cc53f7b2303d136f2a6acd83581.rbcpack","bytes":1626,"mime":"image/png"},"endzones/BALL_ez_bowl.png":{"path":"packs/30e2f300ddcb3bc172a728bd169a8ec46c52a321f5c2c617c16599333b9932f2.rbcpack","bytes":1728,"mime":"image/png"},"endzones/BAY_ez_bowl.png":{"path":"packs/45280ffc175903d20571f3207ba70ac1238acc10b91f4856c54d8fc4c1ef4309.rbcpack","bytes":1375,"mime":"image/png"},"endzones/BC_ez_bowl.png":{"path":"packs/c07281614c21d8ddd3a2d23139822a47a938782b7a12d46dfd21687279e8ed7c.rbcpack","bytes":1862,"mime":"image/png"},"endzones/BGSU_ez_bowl.png":{"path":"packs/b77ed39f3b3067edff22e95cef50ae341505414c4c578e653de058a5e123ee54.rbcpack","bytes":1493,"mime":"image/png"},"endzones/BSU_ez_bowl.png":{"path":"packs/6211405eed532262eaee97f2d8af2b7663326979b649a420159b09b5817a746c.rbcpack","bytes":2140,"mime":"image/png"},"endzones/BUFF_ez_bowl.png":{"path":"packs/b160fd62f7f6b435f523c93fa4b47ccdf24fc25a8ea165c5c1ac993f592b450e.rbcpack","bytes":1489,"mime":"image/png"},"endzones/BYU_ez_bowl.png":{"path":"packs/5eaa5153995f1ffb531766c980f5a806ef7fc87bbda5c77a8e9c70946a109097.rbcpack","bytes":932,"mime":"image/png"},"endzones/CAL_ez_bowl.png":{"path":"packs/b0af35a79207d552c7b088f451869900b6d7f1213d9c81253b84ab7e3a4d8548.rbcpack","bytes":1302,"mime":"image/png"},"endzones/CCAR_ez_bowl.png":{"path":"packs/e4cb8c24e428b07edb5a27dce955a89834320b89cbade116f70065858e5bb2a8.rbcpack","bytes":1917,"mime":"image/png"},"endzones/CHAR_ez_bowl.png":{"path":"packs/4135ef088db0749e65492e0d1902daa7e9c263b2afadf7df76621b2d245e09a1.rbcpack","bytes":1601,"mime":"image/png"},"endzones/CIN_ez_bowl.png":{"path":"packs/b536290f075045e3d08fd56811be7fc17748f5280cd2f9b56087ff0ed6fbf29a.rbcpack","bytes":1438,"mime":"image/png"},"endzones/CLEM_ez_bowl.png":{"path":"packs/85732a17ce1e1df4afefb0a0fe2aaa3ee029a5cdae9e22904ab34ac2c1c3c017.rbcpack","bytes":1059,"mime":"image/png"},"endzones/CMU_ez_bowl.png":{"path":"packs/897c991bdf08e7d2402a86c317c00cd4779f2206c3897d40515e8d3ea0044e8c.rbcpack","bytes":1573,"mime":"image/png"},"endzones/COLO_ez_bowl.png":{"path":"packs/454e09a8d888e21d4a9391b0f29949235eee69008dd70a3900e189783615f89c.rbcpack","bytes":1023,"mime":"image/png"},"endzones/CONN_ez_bowl.png":{"path":"packs/aec6daf953ab842616af35c4d6db62f8995422037acaf3b83703db18a6b01f97.rbcpack","bytes":1853,"mime":"image/png"},"endzones/CSU_ez_bowl.png":{"path":"packs/30c2f4e720972702033df08e50f442fbf518451a94e29ffa6aa6cd6900135099.rbcpack","bytes":2492,"mime":"image/png"},"endzones/DEL_ez_bowl.png":{"path":"packs/eadf039fe8b881b5567e031c323b91ea6c5e9fa537fb606292025785d807d1b0.rbcpack","bytes":1472,"mime":"image/png"},"endzones/DUKE_ez_bowl.png":{"path":"packs/7bee8364aa249e0b5c32cc143ad33a5aff1dc3be0e1999c1fb686f82f3c0386f.rbcpack","bytes":904,"mime":"image/png"},"endzones/ECU_ez_bowl.png":{"path":"packs/d0883256b10bc3e64cd8f52af2598ffc9d10095025ae59dfcbee5e724edd1d24.rbcpack","bytes":2065,"mime":"image/png"},"endzones/EMU_ez_bowl.png":{"path":"packs/83713f6dfede5fdbe3cccbdb3d53d5e77c6a8fcd69ec5419daa387027b48c0b1.rbcpack","bytes":1445,"mime":"image/png"},"endzones/FAU_ez_bowl.png":{"path":"packs/89d7336e1810c1c61d4cb846892c01d273ebd7f0f0941c7e69a343d4238e1dfd.rbcpack","bytes":1554,"mime":"image/png"},"endzones/FIU_ez_bowl.png":{"path":"packs/48b009e3cb8ab5fb297126c4775d82bc0b42340524f3c4408652c2c84e759d3b.rbcpack","bytes":1508,"mime":"image/png"},"endzones/FLA_ez_bowl.png":{"path":"packs/8b8f34c06dc2b4f2f9eb9587adef97537d1a348f2fcb11e3c01617820ce17d22.rbcpack","bytes":1217,"mime":"image/png"},"endzones/FRES_ez_bowl.png":{"path":"packs/49eb930fb92778a2c613af56906bb119709c59c3b77dc2ae2e078a090cceb479.rbcpack","bytes":1794,"mime":"image/png"},"endzones/FSU_ez_bowl.png":{"path":"packs/e7b20368e257fd064ddeb954f720fdff917918f23885682c432c44d98f40e394.rbcpack","bytes":2470,"mime":"image/png"},"endzones/GASO_ez_bowl.png":{"path":"packs/ae935992b6cb892e94de61d6d1620f0a91d200d28c63e58247cfae58b691996c.rbcpack","bytes":1115,"mime":"image/png"},"endzones/GSU_ez_bowl.png":{"path":"packs/f6e1d0e4c71bff4be32c9071cceb46e27d404476d1b0fbbe48813e6538782d9a.rbcpack","bytes":1897,"mime":"image/png"},"endzones/GT_ez_bowl.png":{"path":"packs/741c31d00594f7de70c5e1980e6ee952fd8197029683134e69b450c18068db38.rbcpack","bytes":1690,"mime":"image/png"},"endzones/HAW_ez_bowl.png":{"path":"packs/98e4186777003db8af4bdd945a3599f4ef924ad5cc3957d3156b11cfd41fc6e9.rbcpack","bytes":1800,"mime":"image/png"},"endzones/HOU_ez_bowl.png":{"path":"packs/c7a6ed4b53fb1bbdefebb8aba22f127ec62f1e578c12448556216dc1db43a4ed.rbcpack","bytes":1510,"mime":"image/png"},"endzones/ILL_ez_bowl.png":{"path":"packs/523132f813d95ee766c13826817420e04a309bdf3f2b0fc611b319833030b511.rbcpack","bytes":1573,"mime":"image/png"},"endzones/IND_ez_bowl.png":{"path":"packs/5678725a5faa726034488ea2f715a9b001238532505b4fc4449e67df65921597.rbcpack","bytes":1488,"mime":"image/png"},"endzones/IOWA_ez_bowl.png":{"path":"packs/2c30c4393996d4b149cadcfd0526dbbdd43259e0b78f56422b79c05974a43c0f.rbcpack","bytes":1007,"mime":"image/png"},"endzones/ISU_ez_bowl.png":{"path":"packs/0c1beb0e4c1e3b5b95fda9984d00dc764e659e349cdfc29aa9e2ab4fbacd7486.rbcpack","bytes":1968,"mime":"image/png"},"endzones/JMU_ez_bowl.png":{"path":"packs/c661272a90778c964dca356955054992f8498dd2d18451255f3fb8b831f0cbfb.rbcpack","bytes":2427,"mime":"image/png"},"endzones/JVST_ez_bowl.png":{"path":"packs/a0bb9e541d17f66bf13e2ce1dc62c024c7b8572ecc7a9d5de7a56550d0dfac79.rbcpack","bytes":2229,"mime":"image/png"},"endzones/KENN_ez_bowl.png":{"path":"packs/3cdb95876ff5fb05d00d50b9288544ac853db42ac18d4e19c057f35d3255c5e4.rbcpack","bytes":1256,"mime":"image/png"},"endzones/KENT_ez_bowl.png":{"path":"packs/40db0808e0a63581261c287e6d677b50b9b1bf2ab227b82ee4a20292a6e7453f.rbcpack","bytes":1776,"mime":"image/png"},"endzones/KSU_ez_bowl.png":{"path":"packs/17d623bda350a81852546c4c914873805d47c6055e6573840dd6310f0b3a5171.rbcpack","bytes":1466,"mime":"image/png"},"endzones/KU_ez_bowl.png":{"path":"packs/6a9afe87a5899fa73673c40a078ac04c8f8adf4ebd2043de09c9b0d75af7d0fb.rbcpack","bytes":1074,"mime":"image/png"},"endzones/LIB_ez_bowl.png":{"path":"packs/06b5f42481bd4948bb9869a51ec3746390996f618daf8ab3ce0efc387d137ba7.rbcpack","bytes":1373,"mime":"image/png"},"endzones/LOU_ez_bowl.png":{"path":"packs/490c9af435d0e1dcc9b6cfc45804d33c3141d2b312fabb48ea0cbe242c023306.rbcpack","bytes":1495,"mime":"image/png"},"endzones/LSU_ez_bowl.png":{"path":"packs/8376d8feb8a6cc8dfc683795f1be13a9d467e98c8f41a31700ba5a7267c54752.rbcpack","bytes":751,"mime":"image/png"},"endzones/LT_ez_bowl.png":{"path":"packs/7853ec9e774861d0f2eef22f7398b03f1e6fa383ea60566da4fb4020f6bbaa5f.rbcpack","bytes":978,"mime":"image/png"},"endzones/MEM_ez_bowl.png":{"path":"packs/a48c46c4fa55f8f7d1ed9ebf4a0a5c3bdb7076b4f75b1489a44616da740f288c.rbcpack","bytes":930,"mime":"image/png"},"endzones/MIAOH_ez_bowl.png":{"path":"packs/e548bb4b3d373930142eb2576953376e06a3608376289279cc52aa48f681a634.rbcpack","bytes":1591,"mime":"image/png"},"endzones/MIA_ez_bowl.png":{"path":"packs/17d91269f7211d5b2dd7fbbe701fe00dd45bb1f65e6f4434ce42d0c80c1835cd.rbcpack","bytes":1162,"mime":"image/png"},"endzones/MICH_ez_bowl.png":{"path":"packs/bd5629b023ce2d87f7c0260df03a90a86250a6b3dc77d36d08d00b3698e43410.rbcpack","bytes":1496,"mime":"image/png"},"endzones/MINN_ez_bowl.png":{"path":"packs/6b7e17bd91104cad563fa4b28188a13fdb9de05d7d0df6bcedb2ecf3752b1a9d.rbcpack","bytes":1234,"mime":"image/png"},"endzones/MISS_ez_bowl.png":{"path":"packs/acb147b809fc6d294ae363de458a5c856c15ef9e3395f883fd13aca8c42ceb2e.rbcpack","bytes":1504,"mime":"image/png"},"endzones/MIZZ_ez_bowl.png":{"path":"packs/396a298a7339f4b804d75c123275d5a0a9e4cab1562ebe62bf5965941c07dce9.rbcpack","bytes":1373,"mime":"image/png"},"endzones/MOST_ez_bowl.png":{"path":"packs/1b07a00e7dc022d30c8386809e01044163f275b7d1df83f986c352a0d9dc2e38.rbcpack","bytes":1241,"mime":"image/png"},"endzones/MRSH_ez_bowl.png":{"path":"packs/21990ef6d0c397fe6a057c14d0eabe482121ba028a8c91e90f9c50b44b40de18.rbcpack","bytes":1625,"mime":"image/png"},"endzones/MSST_ez_bowl.png":{"path":"packs/8b2df93a379879f4d12f2dc83845369eafc93a0273975dd8ea3488935329c842.rbcpack","bytes":1752,"mime":"image/png"},"endzones/MSU_ez_bowl.png":{"path":"packs/29af0552722b080319a103386e8d2aadf2c63dba98456cbb5eb67fecea97e0a5.rbcpack","bytes":1865,"mime":"image/png"},"endzones/MTSU_ez_bowl.png":{"path":"packs/75e1b498d117d0359182cdbaac5de1d739d0de88d15dde56288203c9e3b6508d.rbcpack","bytes":1570,"mime":"image/png"},"endzones/NAVY_ez_bowl.png":{"path":"packs/e5e882e379dedbb19c5756b2ea5f5d308d65a6d67b611f470fe3e984719dae56.rbcpack","bytes":965,"mime":"image/png"},"endzones/NCST_ez_bowl.png":{"path":"packs/9c11922c0c92051ece523a160627bc1c2a79883b3056d58800c5bdcd839a65a0.rbcpack","bytes":1008,"mime":"image/png"},"endzones/NDSU_ez_bowl.png":{"path":"packs/05dc03d6115784bb9a1b9b11e04112d02a242c40334f1a9df508d6ce68c5abe8.rbcpack","bytes":1246,"mime":"image/png"},"endzones/ND_ez_bowl.png":{"path":"packs/1d47470c38ad1f8a773a54619170cad667500b1e2d1d99779c82c043f19b6420.rbcpack","bytes":1638,"mime":"image/png"},"endzones/NEB_ez_bowl.png":{"path":"packs/509bd5835646c23c0b80d8a8ee277146b317263ab2c5824b49aa2a3cfd6a10ed.rbcpack","bytes":1531,"mime":"image/png"},"endzones/NEV_ez_bowl.png":{"path":"packs/9c00404efc037c01a34be687f763871b2c33adf63ff365d41b0a4f4cf32d1f11.rbcpack","bytes":1646,"mime":"image/png"},"endzones/NIU_ez_bowl.png":{"path":"packs/c4f1ff8a4294393bb10b875409c85cb6d59b39046064c4eb32b37b284eec7ec7.rbcpack","bytes":1008,"mime":"image/png"},"endzones/NMSU_ez_bowl.png":{"path":"packs/592feb1e53a2024cba290ee410ddd1ebe418aeb00cbc26ffbd3d63de536306f9.rbcpack","bytes":1823,"mime":"image/png"},"endzones/NW_ez_bowl.png":{"path":"packs/9139bec7e89dc99a684ba60d7edaac639d57c70de380c1b5248ca54044dc9044.rbcpack","bytes":1583,"mime":"image/png"},"endzones/ODU_ez_bowl.png":{"path":"packs/b1e84c15d6011f250b8ba25a57f6334b3fa4c46f7e31495f4aebe1ad360e2731.rbcpack","bytes":1783,"mime":"image/png"},"endzones/OHIO_ez_bowl.png":{"path":"packs/1cf3a922f276df4e91cb7e9d145a5bf4d57bed4827ee09d3ebd3b06318e8d84c.rbcpack","bytes":817,"mime":"image/png"},"endzones/OKST_ez_bowl.png":{"path":"packs/c7db418eac3cedd1ca65701276dffbfdaf41783cf9cbaa233aca0980ff11d818.rbcpack","bytes":1623,"mime":"image/png"},"endzones/ORE_ez_bowl.png":{"path":"packs/44524620a0b7c1876353be8934480d988c0501a8dd6ccaea68dbdfe9fac37f82.rbcpack","bytes":1602,"mime":"image/png"},"endzones/ORST_ez_bowl.png":{"path":"packs/c71a4df89f7117691c0e2eeb5b71d1c1ed549600a05854e7b24cbf23320a76f9.rbcpack","bytes":1720,"mime":"image/png"},"endzones/OSU_ez_bowl.png":{"path":"packs/1ff71048745cd802d3ad3f655aeb20392afbe981a398dfcb333e41df47877789.rbcpack","bytes":893,"mime":"image/png"},"endzones/OU_ez_bowl.png":{"path":"packs/3100cbb22d3488f3b7e77602f12683a789e929cd179265465d2b89ae78d5fb23.rbcpack","bytes":1533,"mime":"image/png"},"endzones/PITT_ez_bowl.png":{"path":"packs/287a9bd1321a6aae86b847bb577656417f860c9352414f3f768482bdc4e34222.rbcpack","bytes":775,"mime":"image/png"},"endzones/PSU_ez_bowl.png":{"path":"packs/07ff8aade175f813392a63209ac19e2396744058b0000058ea6f3adb5baf44a9.rbcpack","bytes":1708,"mime":"image/png"},"endzones/PUR_ez_bowl.png":{"path":"packs/5efb1dcf1dbe990cfef269ba3d1b42baae451bddcf3c4951a79ce28937ea6475.rbcpack","bytes":771,"mime":"image/png"},"endzones/RICE_ez_bowl.png":{"path":"packs/a45d7082bfa407ce927f502bcd2040644cfeeba3dff84bd9f4002191011df2d7.rbcpack","bytes":965,"mime":"image/png"},"endzones/RUTG_ez_bowl.png":{"path":"packs/beec7bf9afaa0ff9359998fa0e1160b2ce478e00812fd6c197de162ff3373bde.rbcpack","bytes":1669,"mime":"image/png"},"endzones/SAC_ez_bowl.png":{"path":"packs/017392e77e4e63b88af338159019bd7f5ece2893fe105979f67ebadd977ab580.rbcpack","bytes":1458,"mime":"image/png"},"endzones/SC_ez_bowl.png":{"path":"packs/aa9b7858d6bb8c23b97a765c6972c55f8bec190a6b19cd5fa26bada748bd3cc0.rbcpack","bytes":1136,"mime":"image/png"},"endzones/SDSU_ez_bowl.png":{"path":"packs/92629c276d6a29401c26df6dfe47cdbc893c21dd17bbfca2bc13d9272e3789e8.rbcpack","bytes":1833,"mime":"image/png"},"endzones/SHSU_ez_bowl.png":{"path":"packs/cd4c6bae9d16b018e91cd2455d9c635a9fa438f5e187dd123216d7be88f9d0a2.rbcpack","bytes":1879,"mime":"image/png"},"endzones/SJSU_ez_bowl.png":{"path":"packs/c7cf0e7e51184a204f74f04f9887ad1de4c95d5e68345a037174ea035612278d.rbcpack","bytes":1583,"mime":"image/png"},"endzones/SMU_ez_bowl.png":{"path":"packs/ad135f3eb31ceb46771c64d13cd88e2cad5c423225e2394d1da4cfabe1035c69.rbcpack","bytes":1100,"mime":"image/png"},"endzones/STAN_ez_bowl.png":{"path":"packs/693f0800e625593ec370cc8e26ddf7295466a338497d42cf3a55618fe23d4b00.rbcpack","bytes":1315,"mime":"image/png"},"endzones/SYR_ez_bowl.png":{"path":"packs/3f773eb1ab0d94182ce818a6213e94eaea8b12c0d28e4abb92262da1f8c7a27d.rbcpack","bytes":1270,"mime":"image/png"},"endzones/TAMU_ez_bowl.png":{"path":"packs/f366c5a7724ce2e111d89743dcbaa554fe525a69f9b6ef4d3abe20ef831877b4.rbcpack","bytes":1313,"mime":"image/png"},"endzones/TCU_ez_bowl.png":{"path":"packs/087e1ab68e7840e9dd1c4acc38cdd8e2a98c76846a1020bba68342a543ba173d.rbcpack","bytes":1608,"mime":"image/png"},"endzones/TEM_ez_bowl.png":{"path":"packs/441a4be8b117f29dcf0e19aa61e5a4224c1e93974458510d20041274ae3d7a3b.rbcpack","bytes":1545,"mime":"image/png"},"endzones/TENN_ez_bowl.png":{"path":"packs/429efc757ecfda1b077a92ae4a8f79fd5ff77b1acbb30c00d7e664f5891864ab.rbcpack","bytes":1258,"mime":"image/png"},"endzones/TEX_ez_bowl.png":{"path":"packs/e9fd5045aeca3f418b7bb1d010e17d8c729d5fc79e3d044681b76a9e704e67b5.rbcpack","bytes":867,"mime":"image/png"},"endzones/TLSA_ez_bowl.png":{"path":"packs/7bfb0218fb706949862d25889c1cd20d79a93d8f00fea6ddbe57f4dd81465c8e.rbcpack","bytes":1512,"mime":"image/png"},"endzones/TOL_ez_bowl.png":{"path":"packs/2a4949f8ae89e931b58a916b296c5200eecc9c2b2ae50878251e9b0e9be287b5.rbcpack","bytes":1121,"mime":"image/png"},"endzones/TROY_ez_bowl.png":{"path":"packs/216d51963353ea920ac37a5bf13cb9b9654645c195ded16c1b1b408f48c0544c.rbcpack","bytes":907,"mime":"image/png"},"endzones/TTU_ez_bowl.png":{"path":"packs/e78118681b3add9f201c50cb95b064057adeab3b7e0a8c20bb68d40f44f0c8f1.rbcpack","bytes":1723,"mime":"image/png"},"endzones/TULN_ez_bowl.png":{"path":"packs/f985cbe3e68a8c611824c4644ab64935b5397e31a4781bbb375dcd33671b89c8.rbcpack","bytes":872,"mime":"image/png"},"endzones/TXST_ez_bowl.png":{"path":"packs/f6e3b75a0d022d1d1b9f753b38a102d2d5efe9a1b4ee4f204ae8d589658fd2dd.rbcpack","bytes":1683,"mime":"image/png"},"endzones/UAB_ez_bowl.png":{"path":"packs/f7bdd120b0ada7f31c0ac869347195ef3d84970f5276f8159d80f1b70407d5b8.rbcpack","bytes":973,"mime":"image/png"},"endzones/UCF_ez_bowl.png":{"path":"packs/d15ebde91e4c3f3ba9781cc46f069b4fa3bbbf8e3a47f5806b5fbde2cae98f1e.rbcpack","bytes":1155,"mime":"image/png"},"endzones/UCLA_ez_bowl.png":{"path":"packs/f4ea15079daae9041267145c7a6d9cb2c1789073bad96bb11053c13836e8185a.rbcpack","bytes":1148,"mime":"image/png"},"endzones/UGA_ez_bowl.png":{"path":"packs/f69d999d7b3c7ba4201ba44fbe93289e2c72738adb6fa238c3838f1ac65ffd32.rbcpack","bytes":1109,"mime":"image/png"},"endzones/UK_ez_bowl.png":{"path":"packs/6c592a8e9355a5b353858e7d94869b429554428e752f38f0be5e377b37822807.rbcpack","bytes":1133,"mime":"image/png"},"endzones/ULL_ez_bowl.png":{"path":"packs/8b260d8847364618e6bbba72db8ffa07a8cb0ee05500bb569d03ce709905a96b.rbcpack","bytes":1375,"mime":"image/png"},"endzones/ULM_ez_bowl.png":{"path":"packs/81617a463d7a830819950389f05020ac542d47c4ee4350ff8168ce4576660f72.rbcpack","bytes":1821,"mime":"image/png"},"endzones/UMASS_ez_bowl.png":{"path":"packs/d0911ceff26e8c04fc7fc7b27877a04ed5c11eee36778b9de7b8b43491085d84.rbcpack","bytes":1817,"mime":"image/png"},"endzones/UMD_ez_bowl.png":{"path":"packs/dfe80a692ed12bb5a93844597017762bbe0e43577a073494beba3a96ab66b111.rbcpack","bytes":1063,"mime":"image/png"},"endzones/UNC_ez_bowl.png":{"path":"packs/fbb7bb8faef434ddb80056d5ae66a03e7c1cdda95f6b64b6e91a582aa9509969.rbcpack","bytes":1249,"mime":"image/png"},"endzones/UNLV_ez_bowl.png":{"path":"packs/259609435a295ea1486eb41043221ce58b18148e481e6ad57e06c75d4f236bbe.rbcpack","bytes":1489,"mime":"image/png"},"endzones/UNM_ez_bowl.png":{"path":"packs/35b12c53a9f1caf93ae4061c5621cc55181471f1a268d534d649519cf3691c8d.rbcpack","bytes":1748,"mime":"image/png"},"endzones/UNT_ez_bowl.png":{"path":"packs/717adf543239eae32aeac7995f0ec5983dc894a61213c3f67f5ab51bf9549b7b.rbcpack","bytes":1889,"mime":"image/png"},"endzones/USA_ez_bowl.png":{"path":"packs/c2b9436823f903e371d70e717099fa015b30bdf9be8acf7aa156565adc38cd41.rbcpack","bytes":2051,"mime":"image/png"},"endzones/USC_ez_bowl.png":{"path":"packs/e1d6c96a70b8f17783011f1b3fb078c2f9370527689e6c9311c69ae0e6b200ac.rbcpack","bytes":749,"mime":"image/png"},"endzones/USF_ez_bowl.png":{"path":"packs/86282196c7ab85c5cef27dc08ce4c24d564631edf15d2274557d9630f1faf85c.rbcpack","bytes":1251,"mime":"image/png"},"endzones/USM_ez_bowl.png":{"path":"packs/7d749af4e8758e3d5f9825e2578f29feb83c9ba2cc821ffd9f76af93a0cae4fa.rbcpack","bytes":1601,"mime":"image/png"},"endzones/USU_ez_bowl.png":{"path":"packs/3cb4e92541bc5486e6110a4804caa2ed4c2147569bfddfcf91c921ef5c2ae9bb.rbcpack","bytes":1675,"mime":"image/png"},"endzones/UTAH_ez_bowl.png":{"path":"packs/34ae95e3979694b75217c7c28e84dfaab147380e80332b2c02ab1c8605569d86.rbcpack","bytes":897,"mime":"image/png"},"endzones/UTEP_ez_bowl.png":{"path":"packs/4007b5af7255c7dd8aad177fdfc3bad71c9de44339831245e0d52924f28ffed0.rbcpack","bytes":1090,"mime":"image/png"},"endzones/UTSA_ez_bowl.png":{"path":"packs/981ede9dac6a307b85288e8880b6b39c66be01d5af8ba4851ec696414cdde7d8.rbcpack","bytes":1095,"mime":"image/png"},"endzones/UVA_ez_bowl.png":{"path":"packs/7744fc8c367fbea5745870a8c47f3d948eeea6b38a7237066261a7dd21b76711.rbcpack","bytes":1585,"mime":"image/png"},"endzones/VAN_ez_bowl.png":{"path":"packs/b1c90aada0f82a064523e12354b0cb6d833282ad1bceab5be773cfe3b315c9aa.rbcpack","bytes":1532,"mime":"image/png"},"endzones/VT_ez_bowl.png":{"path":"packs/f661c2e2a4b34d478100a7370e6f99266ee6f8457377643d1929a947f27ffad2.rbcpack","bytes":1894,"mime":"image/png"},"endzones/WAKE_ez_bowl.png":{"path":"packs/4dfc7a790b8092991b6c9289f3745ab8d928816419485c1899cc481e51d5fc7a.rbcpack","bytes":1809,"mime":"image/png"},"endzones/WASH_ez_bowl.png":{"path":"packs/dd1b04b8333c7572b4e357980da85cd40d5c01e462b50c8bf1d94211fb33c635.rbcpack","bytes":2441,"mime":"image/png"},"endzones/WIS_ez_bowl.png":{"path":"packs/968da628d6cb9c9b236c386b59adaea213afef2772f35d495232b7df4b0dccad.rbcpack","bytes":1518,"mime":"image/png"},"endzones/WKU_ez_bowl.png":{"path":"packs/f728cc464d6c92ab2c6cc29b52b0a837961f9dfae2f9a5e47864cb0de4d3ddd6.rbcpack","bytes":777,"mime":"image/png"},"endzones/WMU_ez_bowl.png":{"path":"packs/bd8b8b3d417d38712be565ff4a3c68892709e9953d42c77befc74e0f364200b4.rbcpack","bytes":1909,"mime":"image/png"},"endzones/WSU_ez_bowl.png":{"path":"packs/bfcd8d7b2eb20c4becbbeb0e42ac6ab04c04186ba0b408611fdcb06e4ef3154f.rbcpack","bytes":2037,"mime":"image/png"},"endzones/WVU_ez_bowl.png":{"path":"packs/c73ae0e6faab146d8830ab4e0016fed9fcf3ae57699ea32d720b1aee47f343cb.rbcpack","bytes":2466,"mime":"image/png"},"endzones/WYO_ez_bowl.png":{"path":"packs/c83a995bb5777048dcd1f484036b982c0bb3062f5dd7283ede10590c17b0f56a.rbcpack","bytes":1069,"mime":"image/png"},"endzones/endzones.png":{"path":"packs/9e777bda138681019e6e7a18c2231813b976241f54b2affd7804765ff572da91.rbcpack","bytes":3005,"mime":"image/png"},"fenway.png":{"path":"packs/ef64d5140d71c59fb8c9a7ebcb052a86d84c1018debda2d1fa81790a50f3d9f1.rbcpack","bytes":1253944,"mime":"image/png"},"fiesta.png":{"path":"packs/834a3ad7a084436d25d0d432e8e2196cc04787eba049ac83d77a08c992408874.rbcpack","bytes":1267056,"mime":"image/png"},"first.png":{"path":"packs/e58153b72c34b87072f6523f6aebb14c6a42ee6a630e3fd86452ee0d15f11307.rbcpack","bytes":1272765,"mime":"image/png"},"florida_georgia.png":{"path":"packs/45bd600e023ea61be2f510405ceddb770e6419c5928ace622b6736a48e31fb65.rbcpack","bytes":1221111,"mime":"image/png"},"frisco.png":{"path":"packs/fb0eed873c3e4dc8670d3c28d82722069df5da9ed5b30f52ac76b92c068181a4.rbcpack","bytes":1256405,"mime":"image/png"},"gasparilla.png":{"path":"packs/9eed58f27d3eab11011b5284f638f8bf6d65a638e6fdad4e80f7e9903bd18255.rbcpack","bytes":1270220,"mime":"image/png"},"gatorbowl.png":{"path":"packs/5a223b46de2642945e304cf381c0f1ffa113961545d42cfeb036738fc0eba524.rbcpack","bytes":1263518,"mime":"image/png"},"hawaii.png":{"path":"packs/a339899434ad21d968cfbc2da55afa88613e985b78135f863923bca29f0860e8.rbcpack","bytes":1252900,"mime":"image/png"},"holidaybowl.png":{"path":"packs/b8dfd76ed1a19306d4472edb883550815401caad8b6689f9b5690062aff35903.rbcpack","bytes":1264131,"mime":"image/png"},"independence.png":{"path":"packs/0fd2badd81d4ce193c5439b1c50ec3d1eca5d98387c088b57675984ce7f868c6.rbcpack","bytes":1263747,"mime":"image/png"},"labowl.png":{"path":"packs/abbcad76b03394f360c964fe54d932bc05ed7b9809a9f6e1b0ed9534e310122e.rbcpack","bytes":1266505,"mime":"image/png"},"lasvegas.png":{"path":"packs/422a80e35987d8ab926e0e7ab987839cb39937c49f4931436d0ac91a8f8b0aa3.rbcpack","bytes":1262700,"mime":"image/png"},"lending.png":{"path":"packs/6d6740b87e6a5d8b2eac7362d9dfb3f75b0c1fe9536efe23ec6a3e9322fcca65.rbcpack","bytes":1272611,"mime":"image/png"},"liberty.png":{"path":"packs/2fdc35b10b099c0afffbb3d4125c4f88d1e44eb8db8150d4527d2cbb5d622fb2.rbcpack","bytes":1255989,"mime":"image/png"},"mac.png":{"path":"packs/e311f331d13ac81f7da6d98c0d830b569898b6aaeed2ae4b22b8c6f0424dc8b7.rbcpack","bytes":1218494,"mime":"image/png"},"military.png":{"path":"packs/d634e40db2549237cfb8771be470604fae208dc970c3a9addbb481276ae0ae94.rbcpack","bytes":1252631,"mime":"image/png"},"musiccity.png":{"path":"packs/401f57f49525fb18703a60f69ff84d9f26dcbbfd2636c4cc18c4a172c6bbf4bc.rbcpack","bytes":1208068,"mime":"image/png"},"myrtle.png":{"path":"packs/952aa116377010819739580a7a1cb131c88dbae2ef9d2e209b872ac06215bd4a.rbcpack","bytes":1253448,"mime":"image/png"},"natty.png":{"path":"packs/8545653a6067921a50e285bfbbb08cfcc156bbcc05de68df225520ac23041080.rbcpack","bytes":1231670,"mime":"image/png"},"newmexico.png":{"path":"packs/45df58cb0d8e1cc0c3da65ba91616aba51d54bc321024a379690bda7c41345c7.rbcpack","bytes":1243398,"mime":"image/png"},"neworlean.png":{"path":"packs/2b67104511e43d7e9a92304bc10978b5aeee7ef0fcf2fbc8d8c8c7ce69f13899.rbcpack","bytes":1253867,"mime":"image/png"},"oklahoma_texas.png":{"path":"packs/d923f7503e434cafc26034df03c000ce7de868866657ca06318bd6da58d30b45.rbcpack","bytes":1232820,"mime":"image/png"},"orange.png":{"path":"packs/8306611fa379d965cd33edfd3519dbefdd64c96fa23ba0fa5b463175c8e7978a.rbcpack","bytes":1267431,"mime":"image/png"},"overlays/cfp.png":{"path":"packs/8c3a5972691bea6881b9620eebc889bb190c3cd9eed1930f0c03451e675caaec.rbcpack","bytes":573,"mime":"image/png"},"overlays/musiccityendzones.png":{"path":"packs/f114ed94a77cc60b153171143f86c2a3de9c8b6eebaf847084bbcbb0b50e925e.rbcpack","bytes":3173,"mime":"image/png"},"overlays/rosebowlsidelines.png":{"path":"packs/fc75a0ffedcf93e9df72fe82246330e0a79cfd65ed5dd8c035456e3ef9060257.rbcpack","bytes":2315,"mime":"image/png"},"peach.png":{"path":"packs/d17676d2e5aa05fc8ce23185bd5cd7563525710af1155cacb79c423296863f48.rbcpack","bytes":1268216,"mime":"image/png"},"pinstripe.png":{"path":"packs/f611b05d6ed067c7a30e2dd8c8c01fb80589772695c4c653f8e2b8e9189261e7.rbcpack","bytes":1281318,"mime":"image/png"},"ponsettia.png":{"path":"packs/8567f40ab153c1b8a839f2970a79e724e6df5397e51000a4c2dfab43d8c1a57c.rbcpack","bytes":1251905,"mime":"image/png"},"poptart.png":{"path":"packs/84c1e2e60562405b863d23e93221310e885d6dcfd38bead60fbb8957557eb860.rbcpack","bytes":1243235,"mime":"image/png"},"potatobowl.png":{"path":"packs/529b9a1a3ab4278a5ddce793ac5cfec8cb5844c13d9646f3be4d4bad52c6bc9f.rbcpack","bytes":1237241,"mime":"image/png"},"quicklane.png":{"path":"packs/8f38130701e008a6da3e1a12e928b4cc6fc0b7a37afa70c3a3e2ea8f51102bb1.rbcpack","bytes":1269857,"mime":"image/png"},"reliaquest.png":{"path":"packs/5be5f654584d6e96d73e37df92c5c1dc508f54c9d9679520297d0b8bb9b757c4.rbcpack","bytes":1262110,"mime":"image/png"},"rico.png":{"path":"packs/589e6c811f96c224854b050f8d69ff92e8bc7940b1256a9726389498f64e162e.rbcpack","bytes":1261171,"mime":"image/png"},"rosebowl.png":{"path":"packs/96895f8bce84981334ad3637582a5f0332d1a55d7a93b25ec7f06d0f5a78d4f2.rbcpack","bytes":1211210,"mime":"image/png"},"sec.png":{"path":"packs/3b6bd92aea474dfdef6aa9e9cfce279322446410dee0253f3390fec3225ddd27.rbcpack","bytes":1259545,"mime":"image/png"},"sugar.png":{"path":"packs/ff8ebeded18515b34f29795bc0a58d1755b44ade25e19ce358326590b998c621.rbcpack","bytes":1258430,"mime":"image/png"},"texasbowl.png":{"path":"packs/6ca24b660ee05c4dc18589a69b99706fb9949f537814bd843f9adfbe64258782.rbcpack","bytes":1260740,"mime":"image/png"},"tony.png":{"path":"packs/17612a25f68a6d367019782a1c1ff40405ff20c4f3fde93b664a32b647cf443f.rbcpack","bytes":1262767,"mime":"image/png"},"veteransbowl.png":{"path":"packs/097e3a855132f95f6d469694f5cd0845edf8b4b0bdaaea8ee8cee2532388ede4.rbcpack","bytes":1269199,"mime":"image/png"}};
  async function decodeDemoField(url, retry = false) {
    const pathname = new URL(url, window.location.href).pathname;
    if (!pathname.startsWith(ROOT)) throw new Error('Invalid demo field URL');
    const file = decodeURIComponent(pathname.slice(ROOT.length));
    if (!Object.prototype.hasOwnProperty.call(demoFieldPacks, file)) throw new Error('Missing field pack: ' + file);
    const pack = demoFieldPacks[file];
    const response = await fetch(ROOT + pack.path, {cache: retry ? 'reload' : 'default'});
    if (!response.ok) throw new Error('Field pack unavailable: ' + file);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length !== pack.bytes || bytes.length < 36 ||
        new TextDecoder().decode(bytes.subarray(0,8)) !== 'RBCPK002')
      throw new Error('Invalid field pack: ' + file);
    const imageBytes = await crypto.subtle.decrypt({
      name:'AES-GCM', iv:bytes.subarray(8,20), additionalData:new TextEncoder().encode(file), tagLength:128
    }, await demoFieldKey, bytes.subarray(20));
    return new Blob([imageBytes], {type:pack.mime});
  }
  async function loadPackedFieldImage(image, url, retry = false) {
    const blob = await decodeDemoField(url, retry);
    const objectURL = URL.createObjectURL(blob);
    try {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('Packed field image decode failed: ' + url));
        image.src = objectURL;
        if (image.complete) {
          if (image.naturalWidth) resolve();
          else reject(new Error('Packed field image decode failed: ' + url));
        }
      });
      if (typeof image.decode === 'function') {
        try { await image.decode(); }
        catch (error) { if (!image.naturalWidth) throw error; }
      }
    } finally {
      image.onload = image.onerror = null;
      URL.revokeObjectURL(objectURL);
    }
  }
  function imageUrl(file) {
    // D2 textures live under fields/d2/. Keep all other atlas paths at root
    // and reject arbitrary directories or traversal segments.
    const parts = (typeof file === 'string' ? file : '').split('/');
    if (!file || parts.length > 2 ||
        (parts.length === 2 && parts[0] !== 'd2') ||
        parts.some(part => !part || part === '.' || part === '..' || part.includes('\\'))) {
      throw new Error('Invalid field filename: ' + file);
    }
    return ROOT + parts.map(encodeURIComponent).join('/');
  }


  // Start each request without a fixed time limit: slow mobile downloads
  // must not be mistaken for a missing asset. Retry transient network failures.
  async function downloadFieldAtlas(file) {
    const url = imageUrl(file);
    let lastError;
    for (let attempt = 0; attempt < 2; attempt++) {
      const image = new Image();
      try {
        await loadPackedFieldImage(image, url, attempt !== 0);
        // Pre-game requests may finish before GameMaker creates its GPU atlas.
        // Field replacements are 2048-square; validate without blocking on GL.
        const expectedWidth = resource?._C_1 || 2048;
        const expectedHeight = resource?._D_1 || 2048;
        if (image.naturalWidth !== expectedWidth ||
            image.naturalHeight !== expectedHeight)
          throw new Error(file + ' must be ' + expectedWidth + 'x' + expectedHeight);
        return image;
      } catch (error) {
        lastError = error;
        if (attempt === 0) console.warn('[Field] Retrying asset ' + file, error);
      }
    }
    throw lastError;
  }


  // Pending downloads are separate from decoded LRU images. Evicting a
  // pending Promise used to restart the same 2048px download on a later call.
  function fetchAtlas(file) {
    if (cachedImages.has(file)) {
      const image = cachedImages.get(file);
      cachedImages.delete(file);
      cachedImages.set(file, image);
      return Promise.resolve(image);
    }
    if (loadingImages.has(file)) return loadingImages.get(file);
    const loading = downloadFieldAtlas(file).then(image => {
      if (loadingImages.get(file) === loading) loadingImages.delete(file);
      cachedImages.delete(file);
      cachedImages.set(file, image);
      while (cachedImages.size > MAX_CACHED_FIELD_ATLASES)
        cachedImages.delete(cachedImages.keys().next().value);
      return image;
    }, error => {
      if (loadingImages.get(file) === loading) loadingImages.delete(file);
      throw error;
    });
    loadingImages.set(file, loading);
    return loading;
  }


  // An overlay is a 1300x237 transparent image, not a 2048x2048 atlas.
  let musicCityOverlayPromise;
  function fetchMusicCityOverlay() {
    if (!musicCityOverlayPromise) {
      musicCityOverlayPromise = (async () => {
        const image = new Image();
        const url = OVERLAY_ROOT + encodeURIComponent(MUSIC_CITY_OVERLAY);
        await loadPackedFieldImage(image, url);
        if (image.naturalWidth !== 1300 || image.naturalHeight !== 237) {
          throw new Error('Music City overlay must be 1300x237 pixels');
        }
        return image;
      })().catch(error => {
        musicCityOverlayPromise = null;
        throw error;
      });
    }
    return musicCityOverlayPromise;
  }


  // Lazy-load small bowl assets, independently of the expensive 2048px atlas cache.
  const bowlImages = new Map();
  const MAX_BOWL_IMAGES = mobileMemoryBudget ? 6 : 12;
  function loadBowlImage(url, expectedWidth, expectedHeight) {
    if (!bowlImages.has(url)) {
      const promise = (async () => {
        const image = new Image();
        await loadPackedFieldImage(image, url);
        if (expectedWidth && image.naturalWidth !== expectedWidth ||
            expectedHeight && image.naturalHeight !== expectedHeight) {
          throw new Error('Unexpected image dimensions: ' + url);
        }
        return image;
      })().catch(error => {
        bowlImages.delete(url);
        throw error;
      });
      bowlImages.set(url, promise);
    }
    const promise = bowlImages.get(url);
    bowlImages.delete(url);
    bowlImages.set(url, promise);
    while (bowlImages.size > MAX_BOWL_IMAGES) {
      bowlImages.delete(bowlImages.keys().next().value);
    }
    return promise;
  }
  function loadBowlOverlay(name, width, height) {
    return loadBowlImage(OVERLAY_ROOT + encodeURIComponent(name), width, height);
  }


  // The runner can replace its atlas/GL context during long loading
  // transitions. Never upload into a stale GPU texture handle.
  function refreshGpuAtlas() {
    const nextResource = typeof _F4 !== 'undefined' ? _F4?.[2]?._N8 : undefined;
    const canvas = document.querySelector('canvas');
    const nextGl = canvas && (canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl'));
    const nextTexture = nextResource?._ck1;
    if (!nextResource?.Image || !nextResource._C_1 || !nextResource._D_1 ||
        !nextGl || !nextTexture || !nextGl.isTexture(nextTexture)) return false;
    resource = nextResource;
    gl = nextGl;
    texture = nextTexture;
    return true;
  }


  // Only change the pixels. Preserve GameMaker's WebGL state.
  function uploadAtlas(source) {
    if (!refreshGpuAtlas())
      throw new Error('GameMaker field texture unavailable during upload');
    const binding = gl.getParameter(gl.TEXTURE_BINDING_2D);
    const flip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
    const premultiply = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
    const alignment = gl.getParameter(gl.UNPACK_ALIGNMENT);
    try {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
      const error = gl.getError();
      if (error !== gl.NO_ERROR) throw new Error('WebGL error ' + error);
      if (mobileMemoryBudget) cachedImages.clear();
    } finally {
      gl.bindTexture(gl.TEXTURE_2D, binding);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, alignment);
    }
  }


  // Load TSV mapping before GameMaker texture becomes available.
  const response = await fetch(LOOKUP);
  if (!response.ok) throw new Error('[Field] Could not load ' + LOOKUP);
  const lines = (await response.text()).replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const headers = lines.shift().split('\t').map(s => s.trim().toLowerCase());
  const uidCol = headers.indexOf('uid');
  const fileCol = headers.indexOf('file');
  if (uidCol < 0 || fileCol < 0) throw new Error('[Field] lookup.csv needs uid and file columns');
  const styleCol = headers.indexOf('style');
  const endzoneCol = headers.indexOf('endzone');
  const colorCol = headers.indexOf('color');
  const color2Col = headers.indexOf('color2');
  if (colorCol < 0 || color2Col < 0) {
    throw new Error('[Field] lookup.csv needs color and color2 columns');
  }
  const rows = new Map(lines.map(line => line.split('\t'))
    .filter(row => row[uidCol]?.trim())
    .map(row => [row[uidCol].trim(), row]));
  const files = new Map(Array.from(rows, ([uid, row]) => [uid, row[fileCol]?.trim()])
    .filter(([, file]) => Boolean(file)));
  // Prewarm the artwork actually needed by this fixture. Regular home
  // matches use one atlas, while bowls warm the venue and their much smaller
  // endzone/round overlays instead of two unrelated 2048px team atlases.
  // All requests share the same bounded caches used during live play.
  let lastPregameSignature = '';
  let lastPregamePromise = Promise.resolve([]);
  let original = null, atlasWidth = 0, atlasHeight = 0;
  let preparedAtlas = null;
  let compositionBuffer = null;
  let previewBuffer = null;
  window.RBC27PreloadMatchArt = function (awayUid, homeUid, context) {
    const away = String(awayUid ?? '').trim();
    const home = String(homeUid ?? '').trim();
    if (!/^\d+$/.test(away) || !/^\d+$/.test(home)) return Promise.resolve([]);
    const hs = window.RBC27HighSchools?.fieldTeam(home);
    if (hs && window.RBC27HighSchoolFields) {
      const key = 'hs-prewarm|' + window.RBC27HighSchoolFields.signature(hs);
      if (lastPregameSignature === key) return lastPregamePromise;
      lastPregameSignature = key;
      preparedAtlas = null;
      releaseCompositionBuffers();
      lastPregamePromise = Promise.allSettled([fetchAtlas(HIGH_SCHOOL_ATLAS),
        window.RBC27HighSchoolFields.ready()]).then(results => results.map(r =>
          r.status === 'fulfilled' ? {status:'fulfilled'} : {status:'rejected',reason:String(r.reason)}));
      return lastPregamePromise;
    }
    const cid = context?.cid == null ? '' : String(context.cid);
    const category = context?.category || '';
    const neutral = Boolean(context?.neutral);
    const rivalryPair = [Number(away), Number(home)].sort((a, b) => a - b);
    const rivalry = 'rivalry:' + rivalryPair.join(':');
    const rivalryKey = !cid && files.has(rivalry) ? rivalry : null;
    const isFcsStitched = FCS_STITCHED_BOWLS.has(cid);
    const hostedTitle = CONFERENCE_LEADER_FIELD_CIDS.has(cid);
    const isConferenceField = hostedTitle || cid === MAC_CHAMPIONSHIP_CID;
    const isVenue = neutral || category === 'cc' || isPostseasonVenue(cid) || Boolean(rivalryKey) ||
      isFcsStitched || isConferenceField;
    const venue = cid && isVenue && files.has('bowl:' + cid) ?
      'bowl:' + cid : rivalryKey;
    const style = isFcsStitched ? 1 : venue ? lookupStyle(venue) : 1;
    const leader = hostedTitle &&
      typeof window.RBC27ConferenceTitleTopSeedUid === 'function' ?
      window.RBC27ConferenceTitleTopSeedUid(away, home) : null;
    const seedFile = leader != null ? files.get(String(leader)) : null;
    const baseFile = hostedTitle ? (seedFile || files.get(home)) :
      (venue && files.get(venue)) ||
      (isVenue && files.get('neutral')) || files.get(home);
    const isFbsBowl = cid && ((Number(cid) >= 1000 && Number(cid) < 4000) ||
      (Number(cid) >= 5000 && Number(cid) < 6000));
    const key = [away, home, cid, category, neutral, venue || '',
      seedFile || ''].join('|');
    if (key === lastPregameSignature) return lastPregamePromise;
    lastPregameSignature = key;
    preparedAtlas = null;
    releaseCompositionBuffers();
    const names = [baseFile];
    // Only stitched venues require the home/away 2048px atlas endzones.
    if (isVenue && !isConferenceField && style !== 2 && style !== 3 &&
        !isFbsBowl) names.push(files.get(home), files.get(away));
    const unique = Array.from(new Set(names.filter(Boolean)));
    const tasks = unique.map(file => fetchAtlas(file));
    const extras = new Map();
    function preloadExtra(name, promise) {
      extras.set(name, tasks.length);
      tasks.push(promise);
    }
    if (isVenue && isFbsBowl && (style === 1 || style === 4)) {
      if (ROSE_BOWL_CIDS.has(cid))
        preloadExtra('rose', loadBowlOverlay(ROSE_BOWL_OVERLAY, 1300, 237));
      if (CFP_NY6_BOWLS.has(cid) || CFP_NATIONAL_TITLES.has(cid))
        preloadExtra('cfp', loadBowlOverlay(CFP_LOGO_OVERLAY, 30, 40));
      if (CFP_QUARTER_FINAL_CIDS.has(cid) || CFP_SEMIFINAL_CIDS.has(cid))
        preloadExtra('round', loadCfpRoundOverlay(cid));
      preloadExtra('homeEndzone', fetchTeamBowlEndzone(home, 'home'));
      preloadExtra('awayEndzone', fetchTeamBowlEndzone(away, 'away'));
    } else if (isVenue && style === 3) {
      preloadExtra('musicCity', fetchMusicCityOverlay());
    }
    lastPregamePromise = Promise.allSettled(tasks).then(results => {
      const ready = results.filter(result => result.status === 'fulfilled').length;
      console.info('[Field] Pregame art ready', ready, '/', tasks.length,
        'for', away, '@', home);
      // Build complex fields on the uniform screen, not on the kickoff frame.
      // All three source atlases are still available in these settled results,
      // even when the mobile 2-entry LRU has already evicted one.
      if (!mobileMemoryBudget && key === lastPregameSignature && original &&
          isVenue && !isConferenceField && style !== 2 &&
          results.length && results.every(result => result.status === 'fulfilled')) {
        const images = new Map(unique.map((file, index) => [file, results[index].value]));
        const base = images.get(baseFile);
        const extra = name => extras.has(name) ? results[extras.get(name)].value : null;
        try {
          let prepared = null;
          if (style === 3) {
            prepared = createMusicCityAtlas(base, extra('musicCity'), home, away);
          } else if (isFbsBowl && (style === 1 || style === 4)) {
            const nationalTitle = CFP_NATIONAL_TITLES.has(cid);
            const showCfpLogo = nationalTitle || CFP_NY6_BOWLS.has(cid);
            prepared = createBowlAtlas(base, extra('rose'), extra('round'),
              extra('homeEndzone'), extra('awayEndzone'), extra('cfp'),
              home, away, nationalTitle, showCfpLogo);
          } else if (!isFbsBowl) {
            prepared = createNeutralAtlas(base,
              images.get(files.get(home)) || null,
              images.get(files.get(away)) || null);
          }
          if (prepared) {
            const fieldUid = hostedTitle ?
              (leader != null && files.has(String(leader)) ? String(leader) : home) : null;
            const backgroundKey = fieldUid ||
              (venue && files.has(venue) ? venue :
                isVenue && files.has('neutral') ? 'neutral' : home);
            const signature = [away, home, cid, isVenue, backgroundKey, style,
              'normal'].join('|');
            if (key === lastPregameSignature && activeKey !== signature)
              preparedAtlas = { signature, canvas: prepared };
          }
        } catch (error) {
          console.warn('[Field] Pregame composition deferred to match load:', error);
        }
      }
      // Returning full allSettled results pinned up to three 16 MB images
      // for the entire uniform-screen lifetime. Expose only light statuses.
      return results.map(result => result.status === 'fulfilled' ?
        { status: 'fulfilled' } :
        { status: 'rejected', reason: String(result.reason) });
    });
    return lastPregamePromise;
  };
  window.RBC27FieldPreloadStatus = () => ({
    matchup: lastPregameSignature, cached: cachedImages.size,
    loading: loadingImages.size,
    prepared: preparedAtlas?.signature || null, active: activeKey
  });
  // Hold online loading screens until the correct native stadium texture
  // has actually completed its GPU upload, not just its image download.
  window.RBC27FieldMatchReady = (awayUid,homeUid) => {
    const away=String(awayUid),home=String(homeUid);
    return !!lastMatch && String(lastMatch.away)===away &&
      String(lastMatch.home)===home &&
      String(activeKey||"").startsWith(away+"|"+home+"|") &&
      String(activeKey).endsWith("|normal");
  };
  // Exhibition normally announces the teams through the GameMaker console.
  // Online's H/H initialization can omit that announcement: explicitly apply
  // the known matchup once the real match room is live instead of waiting
  // indefinitely for a log line that never arrives.
  window.RBC27EnsureOnlineMatchField = async (awayUid,homeUid) => {
    const away=String(awayUid),home=String(homeUid);
    if (!/^\d+$/.test(away) || !/^\d+$/.test(home) ||
        !files.has(away) || !files.has(home)) {
      throw new Error('[Field] Online match has invalid team field mapping '+away+' @ '+home);
    }
    if(window.RBC27FieldMatchReady(away,home))return true;
    // Keep a matching native log's context; H/H league games use a regular
    // host stadium when the engine did not announce any neutral-site CID.
    const context=lastMatch && String(lastMatch.away)===away &&
      String(lastMatch.home)===home ? lastMatch.context : null;
    lastMatch={away,home,context,retries:0};
    const request=++latestRequest;
    await applyMatch(away,home,context,request);
    return window.RBC27FieldMatchReady(away,home);
  };




  // Empty style retains legacy neutral behavior (style 1). Style 2 skips
  // all endzone replacement; 3 uses Music City masks; 4 currently equals 1.
  function lookupStyle(key) {
    const value = styleCol >= 0 ? rows.get(key)?.[styleCol]?.trim() : '';
    return /^[1-4]$/.test(value || '') ? Number(value) : 1;
  }


  function parseColor(value) {
    const code = (value || '').trim().replace(/^[$#]/, '');
    return /^[a-f0-9]{6}$/i.test(code) ? '#' + code.toUpperCase() : null;
  }


  // Team-specific colors for special overlays: color = magenta mask,
  // color2 = green mask. These are always read from lookup.csv.
  function teamColors(uid) {
    const row = rows.get(uid);
    const primary = row ? parseColor(row[colorCol]) : null;
    const secondary = row ? parseColor(row[color2Col]) : null;
    if (!primary || !secondary) {
      console.warn('[Field] Missing color/color2 for UID ' + uid +
        '; using white for missing values.');
    }
    return { primary: primary || '#FFFFFF', secondary: secondary || '#FFFFFF' };
  }


  function bowlEndzoneName(uid) {
    const value = endzoneCol >= 0 ? rows.get(uid)?.[endzoneCol]?.trim() : '';
    return /^[A-Z0-9]+_ez_bowl\.png$/.test(value || '') ? value : null;
  }


  async function fetchTeamBowlEndzone(uid, role) {
    const file = bowlEndzoneName(uid);
    if (!file) {
      console.warn('[Field] No bowl endzone asset for ' + role + ' UID ' + uid);
      return null;
    }
    try {
      return await loadBowlImage(ENDZONE_ROOT + encodeURIComponent(file), null, 40);
    } catch (error) {
      console.warn('[Field] Failed bowl endzone ' + file + ':', error);
      return null;
    }
  }


  // Keep matchup messages buffered throughout slow GameMaker boot. A
  // 30-second deadline previously disabled all field changes permanently.
  let nextProgressLog = Date.now() + 30000;
  while (!refreshGpuAtlas()) {
    if (Date.now() >= nextProgressLog) {
      originals.info.call(console, '[Field] Still waiting for GameMaker atlas; field switching remains queued.');
      nextProgressLog = Date.now() + 30000;
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  console.log('[Field] GameMaker field texture is ready.');


  // GameMaker keeps the decoded atlas Image for the whole session, and
  // texSubImage2D only changes the GPU copy. Draw from that Image instead of
  // holding a second 2048x2048 canvas copy (~16 MB on phones).
  original = resource.Image;
  atlasWidth = resource._C_1;
  atlasHeight = resource._D_1;


  // A single reusable composition canvas avoids allocating a new 16 MB
  // backing store (and later garbage-collecting it) on each field change.
  // The preview has its own canvas so drawing a preview never overwrites
  // the source atlas while it is being copied.
  function releaseCompositionBuffers() {
    if (preparedAtlas) return;
    if (compositionBuffer) {
      compositionBuffer.width = compositionBuffer.height = 1;
      compositionBuffer = null;
    }
    if (previewBuffer) {
      previewBuffer.width = previewBuffer.height = 1;
      previewBuffer = null;
    }
  }
  function reusableAtlas(preview = false) {
    // Every new composition reuses the pixels, invalidating any earlier
    // pregame result that pointed at this buffer.
    if (!preview) preparedAtlas = null;
    let canvas = preview ? previewBuffer : compositionBuffer;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = atlasWidth;
      canvas.height = atlasHeight;
      if (preview) previewBuffer = canvas;
      else compositionBuffer = canvas;
    }
    return canvas;
  }
  function resetAtlas(canvas, background) {
    const ctx = canvas.getContext('2d');
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 'copy' replaces transparent pixels as well, preventing old masks and
    // art from surviving into the new field's transparent regions.
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(background, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    return ctx;
  }


  // The home team supplies the LEFT slot and the away team the RIGHT slot.
  // Keep source and destination rows aligned for the five team-field variants.
  // Separately copy the REGULAR field artwork to the bowl/championship slot:
  // that slot is located at y=1481 rather than within the five regular rows.
  function overlayEndzone(targetCtx, sourceImage, rect) {
    for (const row of FIELD_ROWS) {
      const y = rect.y + row - FIRST_FIELD_ROW;
      targetCtx.drawImage(
        sourceImage, rect.x, y, rect.w, rect.h,
        rect.x, y, rect.w, rect.h
      );
    }


    // Source: x=52/1153, y=277..445 on the team's normal field.
    // Destination: same x, y=1481..1649 on the neutral championship field.
    targetCtx.drawImage(
      sourceImage, rect.x, rect.y, rect.w, rect.h,
      rect.x, CHAMPIONSHIP_ENDZONE_Y, rect.w, rect.h
    );
  }


  function createNeutralAtlas(background, homeImage, awayImage) {
    const composed = reusableAtlas();
    const ctx = resetAtlas(composed, background);
    if (homeImage) overlayEndzone(ctx, homeImage, LEFT_ENDZONE);
    if (awayImage) overlayEndzone(ctx, awayImage, RIGHT_ENDZONE);
    return composed;
  }


  // Recolor exact magenta with lookup color and exact green with lookup color2.
  // The left half belongs to the
  // home team, the right half to the away team. All other pixels stay clear.
  function createMusicCityAtlas(background, overlayImage, homeUid, awayUid) {
    const composed = reusableAtlas();
    const ctx = resetAtlas(composed, background);


    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = overlayImage.naturalWidth;
    maskCanvas.height = overlayImage.naturalHeight;
    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    maskCtx.drawImage(overlayImage, 0, 0);
    const pixels = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
    const home = teamColors(homeUid);
    const away = teamColors(awayUid);
    function rgb(hex) {
      return [parseInt(hex.slice(1, 3), 16),
              parseInt(hex.slice(3, 5), 16),
              parseInt(hex.slice(5, 7), 16)];
    }
    const palettes = [
      { pink: rgb(home.primary), green: rgb(home.secondary) },
      { pink: rgb(away.primary), green: rgb(away.secondary) }
    ];
    const data = pixels.data;
    for (let y = 0; y < maskCanvas.height; y++) {
      for (let x = 0; x < maskCanvas.width; x++) {
        const i = (y * maskCanvas.width + x) * 4;
        if (!data[i + 3]) continue;
        const pink = data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 255;
        const green = data[i] === 0 && data[i + 1] === 255 && data[i + 2] === 0;
        if (!pink && !green) continue;
        const color = palettes[x < maskCanvas.width / 2 ? 0 : 1][pink ? 'pink' : 'green'];
        data[i] = color[0];
        data[i + 1] = color[1];
        data[i + 2] = color[2];
      }
    }
    maskCtx.putImageData(pixels, 0, 0);
    // Keep all atlas field variants coherent, including the separate bowl
    // field at y=1448 whose endzones start at y=1481.
    for (const y of OVERLAY_FIELD_ROWS) ctx.drawImage(maskCanvas, 0, y);
    return composed;
  }


  // New bowl overlays have opaque green #17C823 for HOME and magenta #BA07AA
  // for AWAY. Unlike Music City these are NOT secondary team colors.
  function colorizeBowlMask(image, homeUid, awayUid) {
    const tile = document.createElement('canvas');
    tile.width = image.naturalWidth;
    tile.height = image.naturalHeight;
    const context = tile.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, tile.width, tile.height);
    const home = teamColors(homeUid).primary;
    const away = teamColors(awayUid).primary;
    const rgb = hex => [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
    const homeRgb = rgb(home);
    const awayRgb = rgb(away);
    for (let i = 0; i < pixels.data.length; i += 4) {
      if (pixels.data[i + 3] === 0) continue;
      const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2];
      const target = r === 23 && g === 200 && b === 35 ? homeRgb :
        r === 186 && g === 7 && b === 170 ? awayRgb : null;
      if (!target) continue;
      pixels.data[i] = target[0];
      pixels.data[i + 1] = target[1];
      pixels.data[i + 2] = target[2];
      pixels.data[i + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
    return tile;
  }




  // Shrink long team lettering without discarding whole source columns.
  // High-quality sampling retains thin borders; snap back to the original
  // opaque palette to avoid translucent/blurred intermediate colors.
  const bowlLogoRasterCache = new WeakMap();
  function rasterizeBowlLogo(image, targetLength, targetWidth, direction) {
    const length = Math.max(1, Math.round(targetLength));
    const width = Math.max(1, Math.round(targetWidth));
    const cacheKey = length + ':' + width + ':' + direction;
    let imageCache = bowlLogoRasterCache.get(image);
    if (!imageCache) {
      imageCache = new Map();
      bowlLogoRasterCache.set(image, imageCache);
    }
    if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);


    const sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = image.naturalWidth;
    sourceCanvas.height = image.naturalHeight;
    const originalCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    originalCtx.imageSmoothingEnabled = false;
    originalCtx.drawImage(image, 0, 0);
    const sourcePixels = originalCtx.getImageData(
      0, 0, sourceCanvas.width, sourceCanvas.height).data;
    const palette = new Map();
    for (let i = 0; i < sourcePixels.length; i += 4) {
      if (sourcePixels[i + 3] < 16) continue;
      const color = (sourcePixels[i] << 16) |
        (sourcePixels[i + 1] << 8) | sourcePixels[i + 2];
      if (!palette.has(color)) palette.set(color, [
        sourcePixels[i], sourcePixels[i + 1], sourcePixels[i + 2]
      ]);
    }
    const colors = [...palette.values()];


    // Resize before rotating. This also keeps the lettering around 40px
    // across the endzone instead of reducing it to a skinny 12-16px strip.
    const reduced = document.createElement('canvas');
    reduced.width = length;
    reduced.height = width;
    const reducedCtx = reduced.getContext('2d', { willReadFrequently: true });
    reducedCtx.imageSmoothingEnabled = true;
    reducedCtx.imageSmoothingQuality = 'high';
    reducedCtx.drawImage(image, 0, 0, length, width);
    const reducedPixels = reducedCtx.getImageData(0, 0, length, width);
    const pixels = reducedPixels.data;
    for (let p = 0; p < pixels.length; p += 4) {
      if (pixels[p + 3] < 24 || colors.length === 0) {
        pixels[p + 3] = 0;
        continue;
      }
      let chosen = colors[0];
      let nearest = Infinity;
      for (const rgb of colors) {
        const dr = pixels[p] - rgb[0];
        const dg = pixels[p + 1] - rgb[1];
        const db = pixels[p + 2] - rgb[2];
        const distance = dr * dr + dg * dg + db * db;
        if (distance < nearest) {
          nearest = distance;
          chosen = rgb;
        }
      }
      pixels[p] = chosen[0];
      pixels[p + 1] = chosen[1];
      pixels[p + 2] = chosen[2];
      pixels[p + 3] = 255;
    }


    // Rotate by addressing pixels directly, not by a fractional canvas
    // transform that can remove another outline column.
    const rotated = document.createElement('canvas');
    rotated.width = width;
    rotated.height = length;
    const rotatedCtx = rotated.getContext('2d', { willReadFrequently: true });
    const rotatedPixels = rotatedCtx.getImageData(0, 0, width, length);
    for (let x = 0; x < length; ++x) {
      for (let y = 0; y < width; ++y) {
        const from = (y * length + x) * 4;
        const rx = direction > 0 ? width - 1 - y : y;
        const ry = direction > 0 ? x : length - 1 - x;
        const to = (ry * width + rx) * 4;
        for (let channel = 0; channel < 4; ++channel) {
          rotatedPixels.data[to + channel] = pixels[from + channel];
        }
      }
    }
    rotatedCtx.putImageData(rotatedPixels, 0, 0);
    imageCache.set(cacheKey, rotated);
    return rotated;
  }


  function stampBowlEndzone(ctx, rect, image, cfpLogo, showCfpLogo, direction) {
    const edge = 3;
    const gap = 4;
    const cfpLength = showCfpLogo && cfpLogo ? CFP_BADGE_LENGTH : 0;
    const teamLength = image ? Math.max(1, rect.h - 2 * edge -
      cfpLength - (cfpLength ? gap : 0)) : 0;
    const total = teamLength + cfpLength + (image && cfpLength ? gap : 0);
    let y = Math.round(rect.y + (rect.h - total) / 2);
    const centerX = rect.x + Math.floor(rect.w / 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    if (image) {
      const logo = rasterizeBowlLogo(image, teamLength,
        Math.min(image.naturalHeight, rect.w - 2 * edge), direction);
      ctx.drawImage(logo, Math.round(centerX - logo.width / 2), y);
      y += teamLength + (cfpLength ? gap : 0);
    }
    if (cfpLength) {
      const badge = rasterizeBowlLogo(cfpLogo, cfpLength,
        Math.min(CFP_BADGE_WIDTH, rect.w - 2 * edge), direction);
      ctx.drawImage(badge, Math.round(centerX - badge.width / 2), y);
    }
    ctx.restore();
  }




  // FBS bowl field atlases now contain the home/away placeholder colors
  // DIRECTLY in their own endzone pixels, so each venue retains its native
  // endzone outline instead of receiving a fixed-size mask.
  // Only visit the six field tile regions; leave unrelated atlas sprites alone.
  function recolorBowlFieldPixels(ctx, homeUid, awayUid, blackEndzones = false) {
    const primaryRgb = hex => [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
    // The CFP title uses the SAME exact-mask recolor as other FBS bowls,
    // but maps both team placeholders to black. Preserve the atlas art,
    // markings and venue-specific endzone shapes around those pixels.
    const homeRgb = blackEndzones ? [0, 0, 0] : primaryRgb(teamColors(homeUid).primary);
    const awayRgb = blackEndzones ? [0, 0, 0] : primaryRgb(teamColors(awayUid).primary);
    for (const fieldRow of OVERLAY_FIELD_ROWS) {
      const tile = ctx.getImageData(0, fieldRow, FIELD_TILE_WIDTH, FIELD_TILE_HEIGHT);
      const pixels = tile.data;
      let changed = false;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] === 0) continue;
        const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
        const color = r === 23 && g === 200 && b === 35 ? homeRgb :
          r === 186 && g === 7 && b === 170 ? awayRgb : null;
        if (!color) continue;
        pixels[i] = color[0];
        pixels[i + 1] = color[1];
        pixels[i + 2] = color[2];
        changed = true;
      }
      if (changed) ctx.putImageData(tile, 0, fieldRow);
    }
  }




  // The CFP's separate quarterfinal/semifinal artwork is painted into the
  // atlas, not rendered as a screen overlay. Missing optional art does not
  // replace the venue with a fallback or hide the normal team endzones.
  async function loadCfpRoundOverlay(cid) {
    const key = String(cid);
    const names = CFP_QUARTER_FINAL_CIDS.has(key) ?
      [CFP_QUARTER_FINAL_OVERLAY] :
      CFP_SEMIFINAL_CIDS.has(key) ? CFP_SEMIFINAL_OVERLAYS : [];
    for (const name of names) {
      let image;
      try {
        image = await loadBowlOverlay(name);
      } catch (error) {
        continue;
      }
      const tile = image.naturalWidth === FIELD_TILE_WIDTH &&
        image.naturalHeight === FIELD_TILE_HEIGHT;
      const atlas = image.naturalWidth === atlasWidth &&
        image.naturalHeight === atlasHeight;
      if (!tile && !atlas) {
        console.warn('[Field] CFP round overlay ' + name +
          ' must be 1300x237 (field tile) or ' +
          atlasWidth + 'x' + atlasHeight + ' (full atlas)');
        return null;
      }
      return image;
    }
    if (names.length) console.warn('[Field] No CFP round overlay for CID ' + cid +
      '; add html5game/fields/overlays/' + names[0]);
    return null;
  }


  function createBowlAtlas(background, roseImage, roundImage, homeImage,
                           awayImage, cfpImage, homeUid, awayUid, isNationalTitle,
                           showCfpLogo) {
    const composed = reusableAtlas();
    const ctx = resetAtlas(composed, background);
    ctx.imageSmoothingEnabled = false;
    // Recolor only the colored placeholder pixels already in the venue atlas.
    // For CFP title games both placeholders become black, preserving the
    // original endzone geometry instead of painting a rectangular block.
    recolorBowlFieldPixels(ctx, homeUid, awayUid, isNationalTitle);
    const rose = roseImage ? colorizeBowlMask(roseImage, homeUid, awayUid) : null;
    const roundIsAtlas = Boolean(roundImage && roundImage.naturalWidth === atlasWidth &&
      roundImage.naturalHeight === atlasHeight);
    if (roundIsAtlas) ctx.drawImage(roundImage, 0, 0);
    for (const fieldRow of OVERLAY_FIELD_ROWS) {
      if (rose) ctx.drawImage(rose, BOWL_ENDZONE_X_OFFSET, fieldRow);
      if (roundImage && !roundIsAtlas) ctx.drawImage(roundImage, 0, fieldRow);
      for (const [rect, image, direction] of [
        [LEFT_ENDZONE, homeImage, -1], [RIGHT_ENDZONE, awayImage, 1]
      ]) {
        const actual = {
          x: rect.x + BOWL_ENDZONE_X_OFFSET,
          y: rect.y + fieldRow - FIRST_FIELD_ROW,
          w: rect.w, h: rect.h
        };
        stampBowlEndzone(ctx, actual, image, cfpImage, showCfpLogo, direction);
      }
    }
    return composed;
  }


  // Preview the bowl slot (normally not visible during a regular season game)
  // in every regular field slot. Only used by the console testing command.
  function makeBowlPreviewAtlas(source) {
    const preview = reusableAtlas(true);
    const ctx = resetAtlas(preview, source);
    ctx.imageSmoothingEnabled = false;
    for (const row of FIELD_ROWS) {
      ctx.drawImage(source,
        0, CHAMPIONSHIP_FIELD_ROW, FIELD_TILE_WIDTH, FIELD_TILE_HEIGHT,
        0, row, FIELD_TILE_WIDTH, FIELD_TILE_HEIGHT);
    }
    return preview;
  }


  async function loadMapped(file, key, request) {
    try {
      const img = await fetchAtlas(file);
      if (request !== latestRequest) return null;
      uploadAtlas(img);
      activeKey = key;
      console.log(`[Field] ${key} → ${file}`);
      return true;
    } catch (error) {
      console.error(`[Field] Failed to load ${file}`, error);
      return false;
    }
  }


  async function applyMatch(awayUid, homeUid, context, request) {
    // High schools share a single packed base atlas; the home school's
    // two endzones and midfield lettering are generated once per matchup.
    if (window.RBC27HighSchools && window.RBC27HighSchools.active()) {
      const team = window.RBC27HighSchools.fieldTeam(homeUid);
      const art = window.RBC27HighSchoolFields;
      const key = String(awayUid)+'|'+String(homeUid)+'|hs|'+(team && art?art.signature(team):'generic')+'|normal';
      if (activeKey === key) return;
      preparedAtlas = null;
      try {
        if (!team || !art) throw new Error('High school team or field module unavailable');
        const [base] = await Promise.all([fetchAtlas(HIGH_SCHOOL_ATLAS),art.ready()]);
        if (request !== latestRequest) return;
        const composed = reusableAtlas();
        const ctx = resetAtlas(composed,base);
        // Bowl-style geometry, preserving the existing surrounding atlas art.
        art.decorate(ctx,team,{left:LEFT_ENDZONE,right:RIGHT_ENDZONE,
          firstRow:FIRST_FIELD_ROW,bowlRow:CHAMPIONSHIP_FIELD_ROW,rows:OVERLAY_FIELD_ROWS});
        uploadAtlas(composed);
        activeKey = key;
        console.info('[Field] Generated high school field for '+team.name);
      } catch (error) {
        if (request !== latestRequest) return;
        console.warn('[Field] High school field generation failed; using generic field',error);
        const loaded = await loadMapped(HIGH_SCHOOL_ATLAS,key+'|fallback',request);
        if (loaded === false && request === latestRequest && original) {
          uploadAtlas(original);activeKey=key+'|fallback';
        }
      } finally {
        if (request === latestRequest) releaseCompositionBuffers();
      }
      return;
    }
    const cid = context?.cid || null;
    const category = context?.category || '';
    const neutral = Boolean(context?.neutral);
    const previewBowl = Boolean(context?.previewBowl);
    const displayAtlas = source => previewBowl ? makeBowlPreviewAtlas(source) : source;


    // Regular-season neutral-site rivalry overrides, regardless of home/away
    // order. A real bowl/championship CID takes priority over rivalry artwork.
    const rivalryPair = [Number(awayUid), Number(homeUid)].sort((a, b) => a - b);
    const possibleRivalryKey = `rivalry:${rivalryPair[0]}:${rivalryPair[1]}`;
    // Exhibition stadium pick (exhibition-stadium.js): another school's field,
    // with its own endzones, or with both teams' endzones as a neutral site.
    const pickedVenue = !cid && !neutral && typeof window.RBC27ExhibitionVenue === 'function' ?
      window.RBC27ExhibitionVenue() : null;
    const venueKey = pickedVenue && files.has(String(pickedVenue.uid)) ? String(pickedVenue.uid) : null;
    const rivalryKey = !venueKey && !cid && files.has(possibleRivalryKey) ? possibleRivalryKey : null;


    const isFcsStitchedBowl = FCS_STITCHED_BOWLS.has(String(cid));
    const isSeededConferenceTitle = CONFERENCE_LEADER_FIELD_CIDS.has(String(cid));
    const isMacChampionship = String(cid) === MAC_CHAMPIONSHIP_CID;
    const useUnalteredConferenceField = isSeededConferenceTitle || isMacChampionship;
    const isVenueGame = neutral || category === 'cc' || isPostseasonVenue(cid) || Boolean(rivalryKey) ||
      isFcsStitchedBowl || useUnalteredConferenceField || Boolean(venueKey && pickedVenue.neutral);
    const competitionKey = cid && isVenueGame ? `bowl:${cid}` : null;
    const preferredKey = competitionKey || rivalryKey;
    const style = isFcsStitchedBowl ? 1 : preferredKey ? lookupStyle(preferredKey) : 1;
    const specificFile = preferredKey ? files.get(preferredKey) : null;
    // Conference championship teams are not always shown in seed order.
    // Look up the top team from live league standings when available.
    const standingsLeader = isSeededConferenceTitle &&
      typeof window.RBC27ConferenceTitleTopSeedUid === 'function' ?
      window.RBC27ConferenceTitleTopSeedUid(awayUid, homeUid) : null;
    const fieldUid = isSeededConferenceTitle ?
      (standingsLeader != null && files.has(String(standingsLeader)) ?
        String(standingsLeader) : String(homeUid)) : null;
    const backgroundKey = venueKey || fieldUid ||
      (specificFile ? preferredKey :
        isVenueGame && files.has('neutral') ? 'neutral' : homeUid);
    const signature = [awayUid, homeUid, cid || '', isVenueGame, backgroundKey, style,
      previewBowl ? 'preview' : 'normal'].join('|');
    if (signature === activeKey) return;


    // The uniform screen may already have built the exact venue atlas.
    // One GPU upload replaces three downloads and a CPU recolor/stitch pass.
    if (!previewBowl && preparedAtlas?.signature === signature) {
      try {
        uploadAtlas(preparedAtlas.canvas);
        preparedAtlas = null;
        releaseCompositionBuffers();
        activeKey = signature;
        console.info('[Field] Applied precomposed pregame field for', awayUid, '@', homeUid);
        return;
      } catch (error) {
        console.warn('[Field] Pregame atlas upload deferred; retrying normal path:', error);
      }
    }


    preparedAtlas = null;
    try {
      let background;
      let usedKey = null;
      let usedFile = null;
      // A missing or broken specific venue texture must not break the match.
      // For neutral games, prefer the shared neutral background over the
      // home-team field, so both custom endzones remain at a neutral venue.
      const candidates = [venueKey, fieldUid, preferredKey, isVenueGame ? 'neutral' : null, homeUid]
        .filter((key, i, list) => key && files.has(key) && list.indexOf(key) === i);
      for (const key of candidates) {
        const file = files.get(key);
        try {
          background = await fetchAtlas(file);
          usedKey = key;
          usedFile = file;
          break;
        } catch (error) {
          console.warn(`[Field] Venue texture ${key} (${file}) unavailable; trying next option.`, error);
        }
      }
      if (!background) {
        background = original;
        usedKey = 'original';
        usedFile = 'original GameMaker atlas';
      }
      if (request !== latestRequest) return;


      if (!isVenueGame) {
        uploadAtlas(displayAtlas(background));
        activeKey = signature;
        console.log(`[Field] Home field ${homeUid} → ${usedFile}`);
        return;
      }


      if (useUnalteredConferenceField) {
        // MAC's built-in endzones and the six top-seed-hosted conference
        // championship fields stay completely untouched: no team endzone
        // sprites, copying, overlays or recoloring.
        uploadAtlas(displayAtlas(background));
        activeKey = signature;
        console.log('[Field] Conference title ' + cid + ': field ' + usedFile +
          (isSeededConferenceTitle ? ' (standings #1 team ' + fieldUid + ')' :
            ' (MAC championship artwork)') + ', no endzone overlays');
        return;
      }


      if (style === 2) {
        // Venue artwork already contains the complete end zones.
        uploadAtlas(displayAtlas(background));
        activeKey = signature;
        console.log(`[Field] Venue ${preferredKey || 'neutral'}: ${usedFile}, style 2 (unmodified endzones)`);
        return;
      }


      if (style === 3) {
        try {
          const overlay = await fetchMusicCityOverlay();
          if (request !== latestRequest) return;
          const composed = createMusicCityAtlas(background, overlay, homeUid, awayUid);
          uploadAtlas(displayAtlas(composed));
          activeKey = signature;
          console.log(`[Field] Venue CID ${cid || 'none'}: ${usedFile}, style 3 (Music City team-color overlay), home ${homeUid}, away ${awayUid}`);
        } catch (error) {
          if (request !== latestRequest) return;
          console.error('[Field] Music City overlay unavailable, showing original venue texture:', error);
          uploadAtlas(displayAtlas(background));
          activeKey = signature;
        }
        return;
      }


      // All FBS bowls use their dedicated 40px artwork, not stitched atlases.
      // CFP NY6 venues show both logos with team-colored endzones; only the
      // CFP national title game uses black endzones.
      // FCS Championship 4000 and Celebration Bowl 4001 both stay on the
      // original stitched-team-atlas system below.
      const bowlNumber = Number(cid);
      const isFbsBowl = cid && ((bowlNumber >= 1000 && bowlNumber < 4000) ||
        (bowlNumber >= 5000 && bowlNumber < 6000));
      if (isFbsBowl && (style === 1 || style === 4)) {
        const nationalTitle = CFP_NATIONAL_TITLES.has(String(cid));
        const isRose = ROSE_BOWL_CIDS.has(String(cid));
        const showCfpLogo = nationalTitle || CFP_NY6_BOWLS.has(String(cid));
        try {
          const [roseImage, roundImage, cfpImage, homeImage, awayImage] = await Promise.all([
            isRose ? loadBowlOverlay(ROSE_BOWL_OVERLAY, 1300, 237) : Promise.resolve(null),
            loadCfpRoundOverlay(cid),
            showCfpLogo ? loadBowlOverlay(CFP_LOGO_OVERLAY, 30, 40) : Promise.resolve(null),
            fetchTeamBowlEndzone(homeUid, 'home'),
            fetchTeamBowlEndzone(awayUid, 'away')
          ]);
          if (request !== latestRequest) return;
          const composed = createBowlAtlas(background, roseImage, roundImage, homeImage,
            awayImage, cfpImage, homeUid, awayUid, nationalTitle, showCfpLogo);
          uploadAtlas(displayAtlas(composed));
          activeKey = signature;
          console.log('[Field] FBS bowl CID ' + cid + ': ' + usedFile +
            ', team endzone assets, ' + (nationalTitle ? 'black CFP national title' :
              isRose ? 'Rose Bowl sideline overlay and field recolor' : 'field texture recolored directly') +
            (roundImage ? ', CFP round overlay baked in' : ''));
        } catch (error) {
          if (request !== latestRequest) return;
          console.error('[Field] FBS bowl artwork unavailable; showing venue background:', error);
          uploadAtlas(displayAtlas(background));
          activeKey = signature;
        }
        return;
      }


      // FCS championship / Celebration Bowl and other neutral-site games
      // retain the original copy-from-team-field compositor.
      const loadEndzone = async (uid, role) => {
        const teamFile = files.get(uid);
        if (!teamFile) {
          console.warn(`[Field] No ${role} team texture for UID ${uid}; leaving base endzone.`);
          return null;
        }
        try {
          return await fetchAtlas(teamFile);
        } catch (error) {
          console.warn(`[Field] ${role} endzone unavailable for UID ${uid}:`, error);
          return null;
        }
      };
      const [homeImage, awayImage] = await Promise.all([
        loadEndzone(homeUid, 'home'), loadEndzone(awayUid, 'away')
      ]);
      if (request !== latestRequest) return;


      const composed = createNeutralAtlas(background, homeImage, awayImage);
      uploadAtlas(displayAtlas(composed));
      activeKey = signature;
      console.log(`[Field] Neutral CID ${cid || 'none'}: ${usedKey} (${usedFile}), ` +
        `home endzone UID ${homeUid} (${homeImage ? files.get(homeUid) : 'unavailable'}), ` +
        `away endzone UID ${awayUid} (${awayImage ? files.get(awayUid) : 'unavailable'}), ` +
        `style ${style}, championship endzones at y=${CHAMPIONSHIP_ENDZONE_Y}`);
    } catch (error) {
      if (request !== latestRequest) return;
      console.error('[Field] Match atlas failed; scheduling recovery.', error);
      activeKey = null;
      // Preserve the intended field if WebGL temporarily disappears or an
      // asset upload is interrupted. A newer matchup cancels this retry.
      if (lastMatch) {
        const current = lastMatch;
        current.retries++;
        // Do not give up after three failures: slow devices can temporarily
        // lose their WebGL atlas during scene transitions. Only the latest
        // matchup may retry, and back off to avoid hammering bad assets.
        const retryDelay = Math.min(15000, 1200 * Math.min(current.retries, 10));
        setTimeout(() => {
          if (request !== latestRequest || lastMatch !== current) return;
          const next = ++latestRequest;
          void applyMatch(current.away,current.home,current.context,next);
        }, retryDelay);
      }
    } finally {
      // GPU upload copies the pixels synchronously; no full-size scratch
      // canvases need to survive the match. Never clear a newer prewarm.
      if (request === latestRequest) releaseCompositionBuffers();
    }
  }


  // Process messages captured before GameMaker finished initializing.
  handleConsoleMessage = function (args) {
    const message = args.filter(arg => typeof arg === 'string').join(' ');
    const matchContext = message.match(/\[Field\] Match CID:\s*(\d+|none);\s*Neutral:\s*(true|false);\s*Category:\s*([^\s;]*)/i);
    if (matchContext) {
      pendingContext = {
        cid: matchContext[1].toLowerCase() === 'none' ? null : matchContext[1],
        neutral: matchContext[2].toLowerCase() === 'true',
        category: matchContext[3].toLowerCase()
      };
      return;
    }
    const oldBowl = message.match(/\[Field\] Bowl CID:\s*(\d+|none)\b/i);
    if (oldBowl) {
      if (!pendingContext) pendingContext = {
        cid: oldBowl[1].toLowerCase() === 'none' ? null : oldBowl[1],
        neutral: oldBowl[1].toLowerCase() !== 'none',
        category: 'b'
      };
      return;
    }
    const match = message.match(/Team\s+(\d+)\s*@\s*Team\s+(\d+)/i);
    if (!match) return;
    const context = pendingContext;
    pendingContext = null;
    lastMatch = {away:match[1],home:match[2],context:context,retries:0};
    const request = ++latestRequest;
    void applyMatch(match[1], match[2], context, request);
  };
  for (const args of startupConsoleMessages) handleConsoleMessage(args);
  startupConsoleMessages.length = 0;


  // In any live regular-season game, force a bowl preview in the visible
  // field sprite without advancing the schedule or changing game state.
  // Example: await window.forceBowlField(1000, 141, 142)
  // Arguments are bowl CID, away team UID, home team UID.
  bootstrap.impl = async (cid, awayUid, homeUid) => {
    const id = String(cid ?? '').trim();
    const away = String(awayUid ?? '').trim();
    const home = String(homeUid ?? '').trim();
    if (!/^\d+$/.test(id) || !rows.has('bowl:' + id) ||
        !/^\d+$/.test(away) || !/^\d+$/.test(home) ||
        !rows.has(away) || !rows.has(home)) {
      console.error('[Field] Invalid bowl/team IDs; example: forceBowlField(1000, 141, 142)');
      return false;
    }
    pendingContext = null;
    const context = { cid: id, neutral: true, category: 'b', previewBowl: true };
    lastMatch = {away:away,home:home,context:context,retries:0};
    const request = ++latestRequest;
    await applyMatch(away, home,context,request);
    const success = request === latestRequest && Boolean(activeKey?.endsWith('|preview'));
    if (success) console.info('[Field] Bowl preview active for CID ' + id +
      '. Restore with restoreOriginalFieldAtlas().');
    return success;
  };


  window.restoreOriginalFieldAtlas = () => {
    ++latestRequest;
    pendingContext = null;
    lastMatch = null;
    activeKey = null;
    preparedAtlas = null;
    lastPregameSignature = '';
    releaseCompositionBuffers();
    cachedImages.clear();
    bowlImages.clear();
    uploadAtlas(original);
    console.log('[Field] Original atlas restored');
  };


  // A context restoration or runner atlas recreation invalidates earlier
  // pixel uploads. Check sparsely (not each frame) and reapply only on change.
  setInterval(() => {
    if (!lastMatch) return;
    const oldTexture = texture, oldGl = gl;
    if (!refreshGpuAtlas()) return;
    if (texture !== oldTexture || gl !== oldGl) {
      const current = lastMatch;
      current.retries = 0;
      activeKey = null;
      const request = ++latestRequest;
      void applyMatch(current.away,current.home,current.context,request);
    }
  }, 2000);


  bootstrap.phase = 'ready';
  bootstrap.resolve(true);
  console.log(`[Field] Watching matchup messages; ${files.size} file mappings loaded.`);
})().catch(error => {
  const state = window.__RBCFieldBootstrap;
  if (state) {
    state.phase = 'error';
    state.error = error instanceof Error ? error.message : String(error);
    state.resolve(false);
  }
  // A failed initialization must not permanently block a corrected reload.
  window.__RBCFieldSwitcherLoaded = false;
  console.error('[Field] Field switcher initialization failed:', error);
});