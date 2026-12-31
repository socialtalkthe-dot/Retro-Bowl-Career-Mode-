import { LeagueTeam } from '../types/career';

export const NFL_LOGO_ABBRS = new Set([
  'ari', 'atl', 'bal', 'buf', 'car', 'chi', 'cin', 'cle',
  'dal', 'den', 'det', 'gb', 'hou', 'ind', 'jax', 'kc',
  'lv', 'lac', 'lar', 'mia', 'min', 'ne', 'no', 'nyg',
  'nyj', 'phi', 'pit', 'sf', 'sea', 'tb', 'ten', 'was',
]);

// Complete list of team logo assets in public/assets/aistudio/
export const AISTUDIO_TEAM_LOGO_FILES: readonly string[] = [
  'Air_Force_Logo_9c1551d8.png',
  'Akron_3360f38d.png',
  'Alabama_8a13d14f.png',
  'Alabama_A_26M_a43b91aa.png',
  'Alabama_State_e6795ebe.png',
  'Alcorn_State_415bdcbc.png',
  'App_State_bc37510c.png',
  'Arizona_9b0329d4.png',
  'Arizona_State_a5f29028.png',
  'Arkansas_79985c95.png',
  'Arkansas_Pine_Bluff_aa9ebcef.png',
  'Arkansas_State_Red_Wolves_fc173174.png',
  'Army_c694431e.png',
  'Auburn_69da637e.png',
  'Austin_Paey_e8f83e4b.png',
  'BYU_98f0e943.png',
  'Ball_State_Logo_e39d4c3d.png',
  'Baylor_6a0b6570.png',
  'Bethune_Cookman_BCU_c15442f7.png',
  'Boise_State_c6f13d63.png',
  'Boston_College_ba2e9413.png',
  'Bowling_Green_59a440cb.png',
  'Brown_c99ae235.png',
  'Bryant_Bulldogs_logo.svg_93f3b146.webp',
  'Bucknell_d730010a.png',
  'Buffalo_ebd2a45e.png',
  'Butler_ef875261.png',
  'Cal_8e5ba8a1.png',
  'Cal_Poly_Mustangs_f1361a2d.png',
  'Campbell_Camels_50479fd4.png',
  'Central_Connecticut_d318fc75.png',
  'Central_Michigan_Logo_0f572de5.png',
  'Charleston_Southern_13bcaba9.png',
  'Charlotte_2202312a.png',
  'Chatanooga_976655e9.png',
  'Chicago_State_Cougars_logo.svg_b9aa1e4d.webp',
  'Cincinatti_Bearcats-1_3c7f514a.png',
  'Citadel_dd1b5d05.png',
  'Clemson_4b5f95b9.png',
  'Coastal_Carolina_1dda7f82.png',
  'Colgate_686b044e.png',
  'Colorado_4df7dffa.jpg',
  'Colorado_Buffaloes_248cde1d.png',
  'Colorado_State_Logo_6b861e0a.png',
  'Columbia_6e0c4937.png',
  'Cornell_a443fa23.png',
  'Dartmouth_6be3dfc7.png',
  'Davidson_bc9ffa13.png',
  'Dayton_fb845dbf.png',
  'Delaware_Fighting_Hens_24deeb18.png',
  'Delaware_State_Hornets_b452c007.png',
  'Drake_805ddc36.png',
  'Duke_8471c1a5.png',
  'Duquesne_cb72e613.png',
  'ECU_a141359f.png',
  'East_Tennessee_State_Buccaneers_233e0a0d.png',
  'Eastern_Illinois_c8ed28c0.png',
  'Eastern_Kentucky_f1f1266c.png',
  'Eastern_Michigan_Logo_82abf1e7.png',
  'Eastern_Washington_749d7c3f.png',
  'Elon_2883faea.png',
  'FAMU_192f0221.png',
  'FAU_696946ca.png',
  'FIU_482051bb.png',
  'Florida_Gators_70790b99.png',
  'Florida_State_4f67cac9.png',
  'Fordham_Rams_F_Logo_6f211ac9.png',
  'Fresno_State_92c69900.png',
  'Furman_0da9e96c.png',
  'Gardner_Web_7ba2b799.png',
  'Georgetown_Hoyas_8a6dd0c3.png',
  'Georgia_2bfa5c45.png',
  'Georgia_Southern_ee79e5e7.png',
  'Georgia_State_ca90e7ce.png',
  'Georgia_Tech_3c2fe43e.png',
  'Grambling_c677c5fd.png',
  'Hampton_Pirates_3a249ddf.png',
  'Harvard_04674a5d.png',
  'Hawaii_e24b8a59.png',
  'Holy_Cross_9adbc374.png',
  'Houston_9e17d149.png',
  'Houston_Christian_Huskies_e43046b5.png',
  'Howard_Bison_3532830e.png',
  'Idaho_State_f11ec25e.png',
  'Idaho_Vandals_f97d7f44.png',
  'Illinois_State_bcf74033.png',
  'Illinois_fa7ee19d.png',
  'Incarnate_Word_Cardinals_f12e8802.png',
  'Indiana_3e634170.png',
  'Iowa_6bbeccef.png',
  'Iowas_State_9021d673.png',
  'JMU_4401b796.png',
  'JSU_babf0b55.png',
  'Jackson_State_University_JSU_acae9291.png',
  'Kansas_8f5a4bce.png',
  'Kansas_State_990bb7da.png',
  'Kennesaw_State_Owls_logo.svg_7767dce0.webp',
  'Kent_State_0fb0a88f.png',
  'Kentucky_UK_10503951.png',
  'LA_Tech_150611e7.png',
  'LIU_Sharks_9e400f94.png',
  'LSU_bde87264.png',
  'Lafayette_ad6e06db.png',
  'Lamar_848e7bca.png',
  'Lehigh_932495b7.png',
  'Liberty_f4b3ceb1.png',
  'Louisiana_Monroe_9fa44041.png',
  'Louisiana_Ragin_Cajuns_0fb79e36.png',
  'Lousville_dac2b58b.png',
  'MN_954fc35e.png',
  'MT_Logo_4c451427.png',
  'Maine_Black_Bears_8317892f.png',
  'Marist_Red_Foxes_8fd70f32.png',
  'Marshall_7af71ee6.png',
  'Maryland_a696e590.png',
  'Mcneese_State_Cowboys_74aa355f.png',
  'Memphis_Logo_69449d1f.png',
  'Mercer_Bears_e3206b92.png',
  'Mercyhurst_logo_from_NCAA.svg_96b2533d.webp',
  'Merrimack_Warriors_6dc769f8.png',
  'Miami_Florida_8ef280d0.png',
  'Miami_Ohio_f360c83c.png',
  'Michigan_State_29a1e1da.png',
  'Michigan_c6bcbd2c.png',
  'Minnesota_679c8e0c.png',
  'Mississippi_881d4106.png',
  'Mississippi_Valley_State_Delta_Devils_7bb17b41.png',
  'Missouri_State_Bears_1cc56a88.png',
  'Missouri_ec3dc72f.png',
  'Monmouth_3396225c.png',
  'Montana_Grizzlies_d76bfe04.png',
  'Montana_State_8928c385.png',
  'Morehead_State_Eagles_e7483ca7.png',
  'Morgan_State_Bears_ccd3e79b.png',
  'Murray_State_eb89bdf0.png',
  'NC_State_1ace1cbc.png',
  'NIU_d6b48d08.png',
  'Navy_5ae61a0e.png',
  'Nebraska_1067aab0.png',
  'Nebraska_48440bad.jpg',
  'Nevada_Logo_8cf07e2c.png',
  'New_Hampshire_Wildcats_5e8b10fa.png',
  'New_Mexico_2004729b.png',
  'New_Mexico_State_5115b578.png',
  'Nicholls_e1373420.png',
  'Norfolk_Sate_Spartans_dd5ca4cf.png',
  'North_Alabama_36e99a24.png',
  'North_Carolina_32e1f2bd.png',
  'North_Carolina_A_26T_dd008f0a.png',
  'North_Carolina_Central_Eagles_19faa9c7.png',
  'North_Dakota_Fighting_Hawks_74b4d065.png',
  'North_Dakota_State_University_NDSU_9b2cf3d7.png',
  'North_Western_612ea8e5.png',
  'Northern_Arizona_Lumberjacks_87382094.png',
  'Northern_Colorado_Bears_fd4d5c2e.png',
  'Northern_Iowa_0cd2aab3.png',
  'Northern_Texas_910e2fd1.png',
  'Northwestern_State_Demons_54fd77cd.png',
  'Notre_Dame_a414f86d.png',
  'Ohio_Bobcats_bb46fcb2.png',
  'Ohio_State_Dark_Background_230abe3f.png',
  'Oklahoma_State_4930f7f8.png',
  'Oklahoma_c4e12003.png',
  'Old_Dominion_e74b1536.png',
  'Ole_Miss_d53dc84c.png',
  'Oregon_State_62850cff.png',
  'Oregon_dae4ab73.png',
  'Penn_5654bb16.png',
  'Penn_State_5feb6e3c.png',
  'Pitt_df6a8346.png',
  'Portland_State_Vikings_69bb404f.png',
  'Praire_View_A_26M_b2b34592.png',
  'Presbyterian_Blue_Hose_0d636ab5.png',
  'Princeton_d221f581.png',
  'Purdue_f1f8d039.png',
  'Rhode_Island_Rams_3b2d311c.png',
  'Rice_9d291a29.png',
  'Rutgers_14e0b1dd.png',
  'SMU_8ee2fcb7.png',
  'Sacramento_State_Hornets_d97fe168.png',
  'Sacred_Heart_SHU_da1a35c1.png',
  'Saint_Francis_Red_Flashes_85691e85.png',
  'Sam_Houston_Logo_4c424190.png',
  'Samford_5fa786de.png',
  'San_Diego_Logo_06e5644b.png',
  'San_Diego_Toreros_8ebec8c0.png',
  'Souith_Carolina_State_Bulldogs_222d1d9d.png',
  'South_Alabama_4abec7be.png',
  'South_Carolina_8e108228.png',
  'South_Dakota_Jack_Rabbits_8873d94d.png',
  'South_Dakota_d6ec52f2.png',
  'Southeast_Missouri_Redhawks_cf953a9d.png',
  'Southeastern_Louisiana_Lions_1febe2d0.png',
  'Southern_Illinois_Salukis_b57e22f1.png',
  'Southern_Jaguars_63f9768e.png',
  'Southern_Miss_5a4393fb.png',
  'Southern_Utah_Thunderbirds_ab36c99d.png',
  'St._Thomas_Tommies_primary_logo__1__1_73cbbaec.png',
  'Stanford_a63fa72e.png',
  'Stephen_F_Autin_5a855a6b.png',
  'Stetson_Hatters_5fae705f.png',
  'Stonehill_Skyhawks_edecd8ab.png',
  'Stony_Brook_Seawolves_9c9f4463.png',
  'Syracuse_2e03cef0.png',
  'TCU_9ebb3986.png',
  'Tarleton_State_Texans_d2e6f726.png',
  'Temple_7b63bc67.png',
  'Tennessee_State_University_2908bf72.png',
  'Tennessee_Tech_Golden_Eagles_277987a9.png',
  'Tennessee_ce18433a.png',
  'Texas_70cc26f8.png',
  'Texas_A_26M_Commerce_Lions_a014697a.png',
  'Texas_A_26M_cb23d987.png',
  'Texas_Southern_Tigers_a5694e8b.png',
  'Texas_Tech_e70ae6d3.png',
  'Toledo_Icon_b02297d7.png',
  'Towson_Tigers_88463fec.png',
  'Troy_23b36a76.png',
  'Tulane_Logo_e3708889.png',
  'Tulsa_9061e806.png',
  'UAB_a61d4999.png',
  'UAlbany_Great_Danes_d77c57d7.png',
  'UCF_2f6eb186.png',
  'UCLA_d9d97b6f.png',
  'UCONN_3e23ee6f.png',
  'UC_Davis_Aggies_63c879cb.png',
  'UMASS_fe20c312.png',
  'UNLV_ccc7361e.png',
  'USC_24a26463.png',
  'USF_Bulls_5bcf6702.png',
  'UTEP_Logo_3458a2ca.png',
  'UTSA_Logo_659b8196.png',
  'UT_Martin_Skyhawks_414b5628.png',
  'University_Central_Arkansas_b88222a1.png',
  'Utah_8a50743e.png',
  'Utah_State_3c5d7a47.png',
  'Utah_Tech_2c1950a8.png',
  'VMI_Keydets_cecc8856.png',
  'Valpo_dc60ed9b.png',
  'Vanderbilt_314c3b86.png',
  'Villanova_53fdbe47.png',
  'Virginia_Tech_041caf62.png',
  'Virginia_f423b2e9.png',
  'Wagner_Seahawks_94d890e3.png',
  'Wake_Forest_33947f2b.png',
  'Washington_495759cc.png',
  'Washington_State_a59d7d15.png',
  'Weber_State_Wildcats_3f84efad.png',
  'West_Florida_Argonauts_primary_logo.svg_e2dd9626.webp',
  'West_Georgia_Wolves_a35167cf.png',
  'West_Virginia_5c0aee82.png',
  'Western_Carolina_Catamounts_386df16e.png',
  'Western_Illinois_Leathernecks_fa371ad4.png',
  'Western_Kentucky_Hilltopers_94f5a38c.png',
  'Western_Michigan_b9634299.png',
  'William_and_Mary_22af696f.png',
  'Wisconsin_e6b92ce7.png',
  'Wofford_28afa2fc.png',
  'Wyoming_e495b588.png',
  'Yale_3aea37e1.png',
  'Youngstown_State_Penguins_logo.svg_3af75bb5.webp',
  'abilene_christian_b0c8fce0.png',
  'lindenwood_lions_logo_secondary_2010_sportslogosnet-2783_a993dc2f.png',
  'robert_morris_colonials_logo_secondary_20064792_fada7975.png',
  'sanjose_87ccb63a.png',
  'texasst_27f128cd.png',
];

export function normalizeTeamAssetKey(raw: string): string {
  return String(raw || '')
    .replace(/_26/g, 'and')
    .replace(/&/g, 'and')
    .toLowerCase()
    .replace(/\.svg|\.png|\.webp|\.jpg|\.jpeg/g, '')
    .replace(/university|college/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const ASSET_BY_NORMALIZED_KEY = new Map<string, string>();

for (const file of AISTUDIO_TEAM_LOGO_FILES) {
  const url = `/assets/aistudio/${file}`;
  // Strip trailing 8-hex hash & extension, plus noise words like _Logo, _primary_logo, _Dark_Background
  const stem = file.replace(/_[0-9a-f]{8}\.[^.]+$/i, '');
  const cleanedStem = stem
    .replace(/_Dark_Background/gi, '')
    .replace(/_primary_logo.*$/gi, '')
    .replace(/_logo_from_NCAA.*$/gi, '')
    .replace(/_logo_secondary.*$/gi, '')
    .replace(/_Logo(_[A-Za-z0-9]+)?$/gi, '')
    .replace(/_Icon$/gi, '');

  const keys = [normalizeTeamAssetKey(stem), normalizeTeamAssetKey(cleanedStem)];
  for (const k of keys) {
    if (!k) continue;
    // Prefer non-dark-background / PNG variants when duplicate keys collide
    const existing = ASSET_BY_NORMALIZED_KEY.get(k);
    if (!existing || /Dark_Background|\.jpg$/i.test(existing)) {
      ASSET_BY_NORMALIZED_KEY.set(k, url);
    }
  }
}

// Explicit normalized aliases for punctuation, spelling variants, abbreviations, and disambiguation
const COLLEGE_NORMALIZED_ALIASES: Record<string, string> = {
  ohiostate: '/assets/aistudio/Ohio_State_Dark_Background_230abe3f.png',
  ohiostatebuckeyes: '/assets/aistudio/Ohio_State_Dark_Background_230abe3f.png',
  miami: '/assets/aistudio/Miami_Florida_8ef280d0.png',
  miamifl: '/assets/aistudio/Miami_Florida_8ef280d0.png',
  miamiflorida: '/assets/aistudio/Miami_Florida_8ef280d0.png',
  miamihurricanes: '/assets/aistudio/Miami_Florida_8ef280d0.png',
  miamioh: '/assets/aistudio/Miami_Ohio_f360c83c.png',
  miamiohio: '/assets/aistudio/Miami_Ohio_f360c83c.png',
  miamiredhawks: '/assets/aistudio/Miami_Ohio_f360c83c.png',
  texasam: '/assets/aistudio/Texas_A_26M_cb23d987.png',
  texasamaggies: '/assets/aistudio/Texas_A_26M_cb23d987.png',
  texasandm: '/assets/aistudio/Texas_A_26M_cb23d987.png',
  texasandmaggies: '/assets/aistudio/Texas_A_26M_cb23d987.png',
  texasamcommerce: '/assets/aistudio/Texas_A_26M_Commerce_Lions_a014697a.png',
  texasandmcommerce: '/assets/aistudio/Texas_A_26M_Commerce_Lions_a014697a.png',
  easttexasam: '/assets/aistudio/Texas_A_26M_Commerce_Lions_a014697a.png',
  easttexasandm: '/assets/aistudio/Texas_A_26M_Commerce_Lions_a014697a.png',
  louisville: '/assets/aistudio/Lousville_dac2b58b.png',
  louisvillecardinals: '/assets/aistudio/Lousville_dac2b58b.png',
  cincinnati: '/assets/aistudio/Cincinatti_Bearcats-1_3c7f514a.png',
  cincinnatibearcats: '/assets/aistudio/Cincinatti_Bearcats-1_3c7f514a.png',
  northwestern: '/assets/aistudio/North_Western_612ea8e5.png',
  northwesternwildcats: '/assets/aistudio/North_Western_612ea8e5.png',
  iowastate: '/assets/aistudio/Iowas_State_9021d673.png',
  iowastatecyclones: '/assets/aistudio/Iowas_State_9021d673.png',
  austinpeay: '/assets/aistudio/Austin_Paey_e8f83e4b.png',
  chattanooga: '/assets/aistudio/Chatanooga_976655e9.png',
  gardnerwebb: '/assets/aistudio/Gardner_Web_7ba2b799.png',
  norfolkstate: '/assets/aistudio/Norfolk_Sate_Spartans_dd5ca4cf.png',
  prairieviewam: '/assets/aistudio/Praire_View_A_26M_b2b34592.png',
  prairieviewandm: '/assets/aistudio/Praire_View_A_26M_b2b34592.png',
  southcarolinastate: '/assets/aistudio/Souith_Carolina_State_Bulldogs_222d1d9d.png',
  stephenfaustin: '/assets/aistudio/Stephen_F_Autin_5a855a6b.png',
  sanjosestate: '/assets/aistudio/sanjose_87ccb63a.png',
  sjsu: '/assets/aistudio/sanjose_87ccb63a.png',
  texasstate: '/assets/aistudio/texasst_27f128cd.png',
  txst: '/assets/aistudio/texasst_27f128cd.png',
  jacksonvillestate: '/assets/aistudio/JSU_babf0b55.png',
  jaxstate: '/assets/aistudio/JSU_babf0b55.png',
  jvst: '/assets/aistudio/JSU_babf0b55.png',
  northtexas: '/assets/aistudio/Northern_Texas_910e2fd1.png',
  unt: '/assets/aistudio/Northern_Texas_910e2fd1.png',
  eastcarolina: '/assets/aistudio/ECU_a141359f.png',
  ecu: '/assets/aistudio/ECU_a141359f.png',
  california: '/assets/aistudio/Cal_8e5ba8a1.png',
  cal: '/assets/aistudio/Cal_8e5ba8a1.png',
  connecticut: '/assets/aistudio/UCONN_3e23ee6f.png',
  uconn: '/assets/aistudio/UCONN_3e23ee6f.png',
  massachusetts: '/assets/aistudio/UMASS_fe20c312.png',
  umass: '/assets/aistudio/UMASS_fe20c312.png',
  pittsburgh: '/assets/aistudio/Pitt_df6a8346.png',
  pitt: '/assets/aistudio/Pitt_df6a8346.png',
  mississippi: '/assets/aistudio/Ole_Miss_d53dc84c.png',
  olemiss: '/assets/aistudio/Ole_Miss_d53dc84c.png',
  louisiana: '/assets/aistudio/Louisiana_Ragin_Cajuns_0fb79e36.png',
  ull: '/assets/aistudio/Louisiana_Ragin_Cajuns_0fb79e36.png',
  ulm: '/assets/aistudio/Louisiana_Monroe_9fa44041.png',
  louisianamonroe: '/assets/aistudio/Louisiana_Monroe_9fa44041.png',
  ulmonroe: '/assets/aistudio/Louisiana_Monroe_9fa44041.png',
  appalachianstate: '/assets/aistudio/App_State_bc37510c.png',
  appstate: '/assets/aistudio/App_State_bc37510c.png',
  jamesmadison: '/assets/aistudio/JMU_4401b796.png',
  jmu: '/assets/aistudio/JMU_4401b796.png',
  floridaatlantic: '/assets/aistudio/FAU_696946ca.png',
  fau: '/assets/aistudio/FAU_696946ca.png',
  floridainternational: '/assets/aistudio/FIU_482051bb.png',
  fiu: '/assets/aistudio/FIU_482051bb.png',
  northernillinois: '/assets/aistudio/NIU_d6b48d08.png',
  niu: '/assets/aistudio/NIU_d6b48d08.png',
  middleton: '/assets/aistudio/MT_Logo_4c451427.png',
  middletennessee: '/assets/aistudio/MT_Logo_4c451427.png',
  mtsu: '/assets/aistudio/MT_Logo_4c451427.png',
  southflorida: '/assets/aistudio/USF_Bulls_5bcf6702.png',
  usf: '/assets/aistudio/USF_Bulls_5bcf6702.png',
  centralflorida: '/assets/aistudio/UCF_2f6eb186.png',
  ucf: '/assets/aistudio/UCF_2f6eb186.png',
  louisianatech: '/assets/aistudio/LA_Tech_150611e7.png',
  latech: '/assets/aistudio/LA_Tech_150611e7.png',
  southernmethodist: '/assets/aistudio/SMU_8ee2fcb7.png',
  smu: '/assets/aistudio/SMU_8ee2fcb7.png',
  brighamyoung: '/assets/aistudio/BYU_98f0e943.png',
  byu: '/assets/aistudio/BYU_98f0e943.png',
  texaschristian: '/assets/aistudio/TCU_9ebb3986.png',
  tcu: '/assets/aistudio/TCU_9ebb3986.png',
  floridaam: '/assets/aistudio/FAMU_192f0221.png',
  floridaandm: '/assets/aistudio/FAMU_192f0221.png',
  famu: '/assets/aistudio/FAMU_192f0221.png',
  northcarolinaat: '/assets/aistudio/North_Carolina_A_26T_dd008f0a.png',
  northcarolinaandt: '/assets/aistudio/North_Carolina_A_26T_dd008f0a.png',
  ncat: '/assets/aistudio/North_Carolina_A_26T_dd008f0a.png',
  alabamaam: '/assets/aistudio/Alabama_A_26M_a43b91aa.png',
  alabamaandm: '/assets/aistudio/Alabama_A_26M_a43b91aa.png',
  albany: '/assets/aistudio/UAlbany_Great_Danes_d77c57d7.png',
  ualbany: '/assets/aistudio/UAlbany_Great_Danes_d77c57d7.png',
  valparaiso: '/assets/aistudio/Valpo_dc60ed9b.png',
  valpo: '/assets/aistudio/Valpo_dc60ed9b.png',
  centralarkansas: '/assets/aistudio/University_Central_Arkansas_b88222a1.png',
  uca: '/assets/aistudio/University_Central_Arkansas_b88222a1.png',
  northdakotastate: '/assets/aistudio/North_Dakota_State_University_NDSU_9b2cf3d7.png',
  ndsu: '/assets/aistudio/North_Dakota_State_University_NDSU_9b2cf3d7.png',
  southdakotastate: '/assets/aistudio/South_Dakota_Jack_Rabbits_8873d94d.png',
  sdsu: '/assets/aistudio/San_Diego_Logo_06e5644b.png',
  sandiegostate: '/assets/aistudio/San_Diego_Logo_06e5644b.png',
  stthomas: '/assets/aistudio/St._Thomas_Tommies_primary_logo__1__1_73cbbaec.png',
  westernkentucky: '/assets/aistudio/Western_Kentucky_Hilltopers_94f5a38c.png',
  wku: '/assets/aistudio/Western_Kentucky_Hilltopers_94f5a38c.png',
  mississippivalleystate: '/assets/aistudio/Mississippi_Valley_State_Delta_Devils_7bb17b41.png',
  mvsu: '/assets/aistudio/Mississippi_Valley_State_Delta_Devils_7bb17b41.png',
  northernarizona: '/assets/aistudio/Northern_Arizona_Lumberjacks_87382094.png',
  northernarizonalumberjacks: '/assets/aistudio/Northern_Arizona_Lumberjacks_87382094.png',
  nau: '/assets/aistudio/Northern_Arizona_Lumberjacks_87382094.png',
  northerncolorado: '/assets/aistudio/Northern_Colorado_Bears_fd4d5c2e.png',
  northerncoloradobears: '/assets/aistudio/Northern_Colorado_Bears_fd4d5c2e.png',
  unco: '/assets/aistudio/Northern_Colorado_Bears_fd4d5c2e.png',
  northerniowa: '/assets/aistudio/Northern_Iowa_0cd2aab3.png',
  northerniowapanthers: '/assets/aistudio/Northern_Iowa_0cd2aab3.png',
  uni: '/assets/aistudio/Northern_Iowa_0cd2aab3.png',
  semo: '/assets/aistudio/Southeast_Missouri_Redhawks_cf953a9d.png',
  southeastmissouri: '/assets/aistudio/Southeast_Missouri_Redhawks_cf953a9d.png',
  southeastmissouristate: '/assets/aistudio/Southeast_Missouri_Redhawks_cf953a9d.png',
  lindenwood: '/assets/aistudio/lindenwood_lions_logo_secondary_2010_sportslogosnet-2783_a993dc2f.png',
  lindenwoodlions: '/assets/aistudio/lindenwood_lions_logo_secondary_2010_sportslogosnet-2783_a993dc2f.png',
  robertmorris: '/assets/aistudio/robert_morris_colonials_logo_secondary_20064792_fada7975.png',
  robertmorriscolonials: '/assets/aistudio/robert_morris_colonials_logo_secondary_20064792_fada7975.png',
  texasrio: '/assets/aistudio/Houston_9e17d149.png',
  texasamcorpus: '/assets/aistudio/Texas_A_26M_cb23d987.png',
};

for (const [k, v] of Object.entries(COLLEGE_NORMALIZED_ALIASES)) {
  ASSET_BY_NORMALIZED_KEY.set(k, v);
}

function readCustomLogoOverride(teamId?: string): string | undefined {
  if (!teamId || typeof localStorage === 'undefined') return undefined;
  try {
    const raw = localStorage.getItem('rb_custom_team_logos_v1');
    if (!raw) return undefined;
    const map = JSON.parse(raw) as Record<string, string>;
    const v = map?.[teamId];
    return typeof v === 'string' && v.trim().length > 0 ? v.trim() : undefined;
  } catch {
    return undefined;
  }
}

export function resolveNormalizedTeamLogoUrl(
  team: Partial<LeagueTeam> & { id?: string; name?: string; shortName?: string; mascot?: string; era?: string; logoUrl?: string; endzoneText?: string }
): string | undefined {
  if (!team) return undefined;

  const customOverride = readCustomLogoOverride(team.id);
  if (customOverride) return customOverride;

  if (team.logoUrl && team.logoUrl.trim().length > 0) {
    return team.logoUrl.trim();
  }

  if (team.era === 'NFL') {
    const fromId = (team.id || '').replace(/^nfl_/i, '').toLowerCase();
    if (NFL_LOGO_ABBRS.has(fromId)) return `/assets/nfl/${fromId}.png`;
    const fromShort = (team.shortName || '').replace(/\./g, '').toLowerCase();
    const alias = fromShort === 'wsh' ? 'was' : fromShort === 'la' ? 'lar' : fromShort === 'jac' ? 'jax' : fromShort;
    if (NFL_LOGO_ABBRS.has(alias)) return `/assets/nfl/${alias}.png`;
  }

  if (team.era === 'HIGH_SCHOOL') return undefined;

  // Build normalized candidate keys (full name, name minus mascot, endzoneText, shortName, id)
  const rawName = (team.name || '').trim();
  const rawMascot = (team.mascot || '').trim();
  const nameWithoutMascot =
    rawMascot && rawName.toLowerCase().endsWith(rawMascot.toLowerCase())
      ? rawName.slice(0, rawName.length - rawMascot.length).trim()
      : rawName;

  const candidates = [
    rawName,
    nameWithoutMascot,
    team.endzoneText || '',
    team.shortName || '',
    (team.id || '').replace(/^col_/i, ''),
  ];

  for (const c of candidates) {
    const key = normalizeTeamAssetKey(c);
    if (!key) continue;
    const exact = ASSET_BY_NORMALIZED_KEY.get(key);
    if (exact) return exact;
  }

  // Fallback fuzzy prefix/contains lookup for multi-word school names
  const schoolKey = normalizeTeamAssetKey(nameWithoutMascot || rawName);
  if (schoolKey.length >= 4) {
    for (const [assetKey, url] of ASSET_BY_NORMALIZED_KEY.entries()) {
      if (assetKey.length >= 4 && (assetKey === schoolKey || assetKey.startsWith(schoolKey))) {
        return url;
      }
    }
  }

  return undefined;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = String(hex || '').replace('#', '').replace(/^\$/, '').trim();
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

export function normalizeHexColor(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const clean = raw.trim().replace(/^\$/, '#');
  if (/^#[0-9a-f]{6}$/i.test(clean)) return clean.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(clean)) {
    const h = clean.slice(1);
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toLowerCase();
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) return `#${clean.toLowerCase()}`;
  return undefined;
}

export function getHexLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0;
  return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
}

export function isWhiteOrWashedGray(hex: string): boolean {
  const rgb = parseHexRgb(hex);
  if (!rgb) return true;
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const sat = max === 0 ? 0 : (max - min) / max;
  // Reject pure/near white (>0.72 lum) and washed-out light/medium grays (sat < 0.14 && lum > 0.34)
  if (lum > 0.72) return true;
  if (sat < 0.14 && lum > 0.34) return true;
  return false;
}

export function resolveTeamColors(team: unknown): {
  primaryColor: string;
  secondaryColor: string;
  endzoneColor: string;
} {
  const t = (team || {}) as Record<string, any>;
  const u = t.uniforms || {};
  const home = u.home || {};
  const alt = u.alt || {};
  const colorsArr = Array.isArray(t.colors) ? t.colors : [];

  const rawCandidates = [
    t.primaryColor,
    t.primary,
    colorsArr[0],
    home.shirt,
    u.endzone,
    alt.shirt,
    home.helmet,
    home.sleeve,
    home.stripe,
    alt.helmet,
  ]
    .map(normalizeHexColor)
    .filter((c): c is string => Boolean(c));

  const chromaticPrimary = rawCandidates.find((c) => !isWhiteOrWashedGray(c) && c !== '#000000');
  const darkPrimary = rawCandidates.find((c) => !isWhiteOrWashedGray(c));
  const primaryColor = chromaticPrimary || darkPrimary || rawCandidates[0] || '#1d4ed8';

  const secondaryCandidates = [
    t.secondaryColor,
    t.secondary,
    colorsArr[1],
    home.stripe,
    home.helmet,
    home.sleeve,
    home.logo,
    alt.stripe,
    alt.helmet,
    '#ffffff',
    '#facc15',
  ]
    .map(normalizeHexColor)
    .filter((c): c is string => Boolean(c));

  const secondaryColor =
    secondaryCandidates.find((c) => c !== primaryColor) ||
    (primaryColor === '#ffffff' ? '#0f172a' : '#ffffff');

  const endzoneRaw = normalizeHexColor(u.endzone);
  const endzoneColor =
    endzoneRaw && !isWhiteOrWashedGray(endzoneRaw) ? endzoneRaw : primaryColor;

  return { primaryColor, secondaryColor, endzoneColor };
}
