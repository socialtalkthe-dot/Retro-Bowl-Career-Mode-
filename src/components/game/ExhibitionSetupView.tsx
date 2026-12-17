import React, { useEffect, useMemo, useState } from 'react';
import {
  BroadcastNetwork,
  CareerSave,
  CustomFieldConfig,
  LeagueTeam,
  PlayClockSeconds,
  Position,
  QuarterMinutes,
  StatLine,
  TimeOfDayLighting,
} from '../../types/career';
import {
  COLLEGE_TEAMS,
  getTeamById,
  HIGH_SCHOOL_TEAMS,
  NFL_TEAMS,
  US_STATES,
} from '../../data/teams';
import { loadCustomTeams } from '../../services/customLeagueService';
import { getWeatherForTeam, POSITIONS } from '../../engine/careerEngine';
import {
  buildDefaultFieldConfig,
  getNetworksForEra,
  loadSavedFieldPreset,
  saveFieldPreset,
} from '../../engine/fieldDesigner';
import {
  loadGlobalRetroSettings,
  saveGlobalRetroSettings,
  toSaveDifficulty,
  toSettingsDifficulty,
} from '../../engine/globalSettings';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { getWeatherMeta } from '../../engine/weatherEngine';
import { RetroSprite } from '../shared/RetroSprite';
import { TeamLogo } from '../shared/TeamLogo';
import { ConferenceEmblem } from '../shared/ConferenceEmblem';
import { DifficultyFlag, PixelStars, WireBox } from '../shared/RetroUi';
import { RetroBowlEngineFrame } from './RetroBowlEngineFrame';
import { FieldDesignerModal } from './FieldDesignerModal';
import { retroAudio } from '../../audio/retroAudio';
import {
  ensureGuestUid,
  getOrCreateDefaultGuestHandle,
  PlayerAccount,
} from '../../services/accountService';
import { upsertMyRankingProfile } from '../../services/rankingsService';

interface ExhibitionSetupViewProps {
  account?: PlayerAccount | null;
  onAccountUpdated?: (account: PlayerAccount) => void;
  replaysMode?: 'OFF' | 'BIG_PLAYS' | 'ALL';
  onBack: () => void;
}

type EraFilter = 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
type CollegeSubFilter = 'ALL' | 'FBS' | 'FCS' | 'D2';
type ExhibitionControlMode = 'TEAM_USER' | 'HUMAN_VS_HUMAN' | 'CPU_VS_CPU';

const DIFFICULTIES: CareerSave['difficulty'][] = ['Dynamic', 'Easy', 'Medium', 'Hard', 'Extreme'];

function filterTeamPool(params: {
  era: EraFilter;
  hsState: string;
  hsClass: string;
  collegeSub: CollegeSubFilter;
  collegeConf: string;
  searchQuery: string;
  customOnly: boolean;
  customTeams: LeagueTeam[];
}): LeagueTeam[] {
  const q = params.searchQuery.trim().toLowerCase();
  const matchesQuery = (t: LeagueTeam) =>
    !q ||
    t.name.toLowerCase().includes(q) ||
    t.city.toLowerCase().includes(q) ||
    (t.state ?? '').toLowerCase().includes(q) ||
    t.division.toLowerCase().includes(q);

  const matchingCustom = params.customTeams.filter((t) => t.era === params.era && matchesQuery(t));
  if (params.customOnly && matchingCustom.length > 0) {
    return matchingCustom;
  }
  if (params.era === 'HIGH_SCHOOL') {
    const statePool =
      params.hsState === 'ALL'
        ? HIGH_SCHOOL_TEAMS
        : HIGH_SCHOOL_TEAMS.filter((t) => t.state === params.hsState);
    const filtered: LeagueTeam[] = [];
    for (let i = 0; i < statePool.length; i++) {
      const t = statePool[i];
      if (params.hsClass !== 'ALL' && t.division !== params.hsClass) continue;
      if (!matchesQuery(t)) continue;
      filtered.push(t);
      if (filtered.length >= 120) break;
    }
    return [...matchingCustom, ...filtered];
  }
  if (params.era === 'NFL') {
    return [...matchingCustom, ...NFL_TEAMS.filter(matchesQuery)];
  }
  const baseCollege = COLLEGE_TEAMS.filter((t) => {
    if (params.collegeSub !== 'ALL' && (t.subdivision ?? 'FBS') !== params.collegeSub) return false;
    if (params.collegeConf !== 'ALL' && t.conference !== params.collegeConf) return false;
    return matchesQuery(t);
  });
  return [...matchingCustom, ...baseCollege];
}

export const ExhibitionSetupView: React.FC<ExhibitionSetupViewProps> = ({
  account,
  onAccountUpdated,
  replaysMode = 'BIG_PLAYS',
  onBack,
}) => {
  const customTeams = useMemo(() => loadCustomTeams(), []);

  // Independent Away & Home filters so switching any era/tab/conference NEVER resets your already-selected team
  // and natively unlocks Cross-Mode Matchups (HS vs College, FBS vs FCS/D2, College vs NFL).
  const [awayEra, setAwayEra] = useState<EraFilter>('COLLEGE');
  const [awayHsState, setAwayHsState] = useState<string>('ALL');
  const [awayHsClass, setAwayHsClass] = useState<string>('ALL');
  const [awayQuery, setAwayQuery] = useState<string>('');
  const [awayCollegeSub, setAwayCollegeSub] = useState<CollegeSubFilter>('ALL');
  const [awayCollegeConf, setAwayCollegeConf] = useState<string>('ALL');
  const [awayCustomOnly, setAwayCustomOnly] = useState<boolean>(false);

  const [homeEra, setHomeEra] = useState<EraFilter>('COLLEGE');
  const [homeHsState, setHomeHsState] = useState<string>('ALL');
  const [homeHsClass, setHomeHsClass] = useState<string>('ALL');
  const [homeQuery, setHomeQuery] = useState<string>('');
  const [homeCollegeSub, setHomeCollegeSub] = useState<CollegeSubFilter>('ALL');
  const [homeCollegeConf, setHomeCollegeConf] = useState<string>('ALL');
  const [homeCustomOnly, setHomeCustomOnly] = useState<boolean>(false);

  const [awayId, setAwayId] = useState<string>(COLLEGE_TEAMS[0].id);
  const [homeId, setHomeId] = useState<string>(COLLEGE_TEAMS[1].id);
  const [position, setPosition] = useState<Position>('QB');
  const [uniformChoice, setUniformChoice] = useState<'home' | 'away' | 'alt'>('home');
  const [quarterMinutes, setQuarterMinutes] = useState<QuarterMinutes>(
    () => loadGlobalRetroSettings().quarterMinutes
  );
  const [playClockSeconds, setPlayClockSeconds] = useState<PlayClockSeconds>(
    () => loadGlobalRetroSettings().playClockSeconds ?? 20
  );
  const [difficulty, setDifficulty] = useState<CareerSave['difficulty']>(() =>
    toSaveDifficulty(loadGlobalRetroSettings().difficulty)
  );
  const [controlMode, setControlMode] = useState<ExhibitionControlMode>('TEAM_USER');
  const [evenTeams, setEvenTeams] = useState<boolean>(false);
  const [preferredNetwork, setPreferredNetwork] = useState<BroadcastNetwork>(
    () => loadGlobalRetroSettings().broadcastNetwork ?? 'AUTO'
  );
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayLighting>('DAY');
  const [showDesigner, setShowDesigner] = useState(false);

  const awayHsClasses = useMemo(() => {
    const src =
      awayHsState === 'ALL'
        ? HIGH_SCHOOL_TEAMS.slice(0, 400)
        : HIGH_SCHOOL_TEAMS.filter((t) => t.state === awayHsState);
    return ['ALL', ...Array.from(new Set(src.map((t) => t.division)))];
  }, [awayHsState]);

  const homeHsClasses = useMemo(() => {
    const src =
      homeHsState === 'ALL'
        ? HIGH_SCHOOL_TEAMS.slice(0, 400)
        : HIGH_SCHOOL_TEAMS.filter((t) => t.state === homeHsState);
    return ['ALL', ...Array.from(new Set(src.map((t) => t.division)))];
  }, [homeHsState]);

  const awayCollegeConferences = useMemo(() => {
    const subPool =
      awayCollegeSub === 'ALL'
        ? COLLEGE_TEAMS
        : COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === awayCollegeSub);
    return ['ALL', ...Array.from(new Set(subPool.map((t) => t.conference))).sort()];
  }, [awayCollegeSub]);

  const homeCollegeConferences = useMemo(() => {
    const subPool =
      homeCollegeSub === 'ALL'
        ? COLLEGE_TEAMS
        : COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === homeCollegeSub);
    return ['ALL', ...Array.from(new Set(subPool.map((t) => t.conference))).sort()];
  }, [homeCollegeSub]);

  const awayPool = useMemo(
    () =>
      filterTeamPool({
        era: awayEra,
        hsState: awayHsState,
        hsClass: awayHsClass,
        collegeSub: awayCollegeSub,
        collegeConf: awayCollegeConf,
        searchQuery: awayQuery,
        customOnly: awayCustomOnly,
        customTeams,
      }),
    [awayEra, awayHsState, awayHsClass, awayCollegeSub, awayCollegeConf, awayQuery, awayCustomOnly, customTeams]
  );

  const homePool = useMemo(
    () =>
      filterTeamPool({
        era: homeEra,
        hsState: homeHsState,
        hsClass: homeHsClass,
        collegeSub: homeCollegeSub,
        collegeConf: homeCollegeConf,
        searchQuery: homeQuery,
        customOnly: homeCustomOnly,
        customTeams,
      }),
    [homeEra, homeHsState, homeHsClass, homeCollegeSub, homeCollegeConf, homeQuery, homeCustomOnly, customTeams]
  );

  // Strictly keep whichever team is currently selected without resetting when browsing filters
  const awayTeam = getTeamById(awayId);
  const homeTeam = getTeamById(homeId);
  const weather = useMemo(() => getWeatherForTeam(homeTeam), [homeTeam]);
  const awayInPool = awayPool.some((t) => t.id === awayTeam.id);
  const homeInPool = homePool.some((t) => t.id === homeTeam.id);

  const [customField, setCustomField] = useState<CustomFieldConfig>(
    () => loadSavedFieldPreset(homeTeam.id) ?? buildDefaultFieldConfig(homeTeam, weather)
  );
  useEffect(() => {
    setCustomField(loadSavedFieldPreset(homeTeam.id) ?? buildDefaultFieldConfig(homeTeam, weather));
  }, [homeTeam, weather]);
  const [liveSnapshot, setLiveSnapshot] = useState<RetroBowlSaveSnapshot | null>(null);
  const [playing, setPlaying] = useState(false);
  const [lastBoxScore, setLastBoxScore] = useState<{
    myScore: number;
    oppScore: number;
    stats: StatLine;
  } | null>(null);

  const isCrossMode = awayTeam.era !== homeTeam.era || (awayTeam.subdivision ?? '') !== (homeTeam.subdivision ?? '');
  const displayAwayOff = evenTeams ? 7 : awayTeam.offense;
  const displayAwayDef = evenTeams ? 7 : awayTeam.defense;
  const displayHomeOff = evenTeams ? 7 : homeTeam.offense;
  const displayHomeDef = evenTeams ? 7 : homeTeam.defense;

  const handleSelectDifficulty = (diff: CareerSave['difficulty']) => {
    retroAudio.play('click');
    setDifficulty(diff);
    saveGlobalRetroSettings({ difficulty: toSettingsDifficulty(diff) });
  };

  const handleStart = () => {
    retroAudio.play('click');
    saveGlobalRetroSettings({
      difficulty: toSettingsDifficulty(difficulty),
      quarterMinutes,
      playClockSeconds,
    });
    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: awayTeam.id,
      teamBId: homeTeam.id,
      position,
      quarterLength: quarterMinutes,
      playClockSeconds,
      difficulty,
      isHome: false,
      uniformChoice,
      rawWeather: weather,
      timeOfDay,
      customField,
      controlMode,
      playBothSides: controlMode !== 'CPU_VS_CPU',
      evenTeams,
      replaysMode,
    });
    saveFieldPreset(homeTeam.id, customField);
    setLiveSnapshot(prep.snapshot);
    setLastBoxScore(null);
    setPlaying(true);
  };

  if (playing && liveSnapshot) {
    return (
      <RetroBowlEngineFrame
        era={homeTeam.era}
        title="EXHIBITION MATCHUP"
        eraLabel={`EXHIBITION · ${awayTeam.era} AT ${homeTeam.era}`}
        myTeam={awayTeam}
        oppTeam={homeTeam}
        isHome={false}
        uniformChoice={uniformChoice}
        controlMode={controlMode}
        playBothSides={controlMode !== 'CPU_VS_CPU'}
        replaysMode={replaysMode}
        playerName={
          controlMode === 'CPU_VS_CPU'
            ? 'CPU Coach'
            : controlMode === 'HUMAN_VS_HUMAN'
              ? 'P1 / P2 Arena'
              : 'Exhibition Star'
        }
        jersey={7}
        position={position}
        starRating={4.5}
        quarterMinutes={quarterMinutes}
        playClockSeconds={playClockSeconds}
        weatherLabel={`${getWeatherMeta(weather, homeTeam.roof === 1).label} · ${timeOfDay}`}
        difficultyLabel={difficulty.toUpperCase()}
        quarterLengthLabel={quarterMinutes === 2.5 ? '2:30' : `${quarterMinutes}:00`}
        customField={customField}
        preferredNetwork={preferredNetwork}
        onChangeNetwork={(net) => {
          setPreferredNetwork(net);
          saveGlobalRetroSettings({ broadcastNetwork: net });
        }}
        initialSnapshot={liveSnapshot}
        onSyncCompletedMatch={(myScore, oppScore, _snap, directStats) => {
          setPlaying(false);
          if (directStats) {
            setLastBoxScore({ myScore, oppScore, stats: directStats });
          }
          if (controlMode !== 'CPU_VS_CPU') {
            const totalYards =
              (directStats?.passYards ?? 0) +
              (directStats?.rushYards ?? 0) +
              (directStats?.recYards ?? 0);
            const totalTds =
              (directStats?.passTD ?? 0) +
              (directStats?.rushTD ?? 0) +
              (directStats?.recTD ?? 0);
            const actorUid = account?.id || ensureGuestUid();
            const actorName =
              account?.displayName || account?.username || getOrCreateDefaultGuestHandle();
            void upsertMyRankingProfile({
              uid: actorUid,
              displayName: actorName,
              region: account?.region ?? 'US',
              countryCode: account?.countryCode ?? 'US',
              favoriteTeamId: awayTeam.id,
              position,
              exhibitionStats: {
                yards: totalYards,
                tds: totalTds,
                games: 1,
              },
            }).then((updatedProfile) => {
              if (account && onAccountUpdated) {
                onAccountUpdated({
                  ...account,
                  favoriteTeamId: updatedProfile.favoriteTeamId,
                  legacyScore: Math.max(account.legacyScore, updatedProfile.legacyScore),
                  careerLeague: updatedProfile.careerLeague,
                  careerYards: Math.max(account.careerYards, updatedProfile.careerYards),
                  careerTDs: Math.max(account.careerTDs, updatedProfile.careerTDs),
                  careerGames: Math.max(account.careerGames, updatedProfile.careerGames),
                  position: updatedProfile.position,
                });
              }
            });
          }
        }}
        onAbort={() => setPlaying(false)}
      />
    );
  }

  return (
    <div className="min-h-full w-full bg-[#2855FF] text-white p-4 sm:p-6 flex flex-col justify-between select-none">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between border-b-2 border-white pb-3">
        <div>
          <div className="text-[9px] text-[#E8C14B]">
            EXHIBITION QUICK PLAY · CROSS-MODE READY
          </div>
          <h1 className="text-base sm:text-xl text-white rb-shadow mt-1">
            EXHIBITION MATCHUP
          </h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="rb-pixel-btn bg-[#062B66] text-white px-4 py-2 text-[10px]"
        >
          ◀ MODES
        </button>
      </div>

      <div className="max-w-5xl w-full mx-auto my-auto py-4 space-y-5">
        {lastBoxScore && (() => {
          const st = lastBoxScore.stats;
          const isTeamView = controlMode === 'CPU_VS_CPU' || controlMode === 'HUMAN_VS_HUMAN';
          const tiles = isTeamView
            ? [
                { label: 'PASSING', value: `${st.passComp}/${st.passAtt} · ${st.passYards}Y · ${st.passTD}TD` },
                { label: 'RUSHING', value: `${st.rushAtt} CAR · ${st.rushYards}Y · ${st.rushTD}TD` },
                { label: 'RECEIVING', value: `${st.receptions}/${st.targets} REC · ${st.recYards}Y · ${st.recTD}TD` },
                { label: 'DEF / ST', value: `${st.tackles} TCK · ${st.sacks} SCK · FG ${st.fgMade}/${st.fgAtt}` },
              ]
            : position === 'QB'
              ? [
                  { label: 'PASSING', value: `${st.passComp}/${st.passAtt} · ${st.passYards}Y` },
                  { label: 'PASS TD / INT', value: `${st.passTD} TD · ${st.interceptions} INT` },
                  { label: 'RUSHING', value: `${st.rushAtt} CAR · ${st.rushYards}Y · ${st.rushTD}TD` },
                  { label: 'COMP %', value: st.passAtt > 0 ? `${Math.round((st.passComp / st.passAtt) * 100)}%` : '0%' },
                ]
              : position === 'RB' || position === 'WR' || position === 'TE' || position === 'KR' || position === 'PR'
                ? [
                    { label: position === 'RB' ? 'CAR / REC' : 'REC / TGT', value: position === 'RB' ? `${st.rushAtt} / ${st.receptions}` : `${st.receptions}/${Math.max(st.targets, st.receptions)}` },
                    { label: 'SCRIMMAGE YDS', value: `${Math.round((st.rushYards || 0) + (st.recYards || 0))} YDS` },
                    { label: 'TOUCHDOWNS', value: `${Math.round((st.rushTD || 0) + (st.recTD || 0))} TD` },
                    { label: 'LONG PLAY', value: `${Math.round(st.longestPlay || 0)} YD` },
                  ]
                : position === 'OL'
                  ? [
                      { label: 'KEY BLOCKS', value: `${Math.round(st.blocks || 0)}` },
                      { label: 'PANCAKES', value: `${Math.round(st.pancakes || 0)}` },
                      { label: 'SACKS ALLOWED', value: `${Math.round(st.sacksAllowed || 0)}` },
                      { label: 'TEAM OFFENSE', value: `${Math.round((st.passYards || 0) + (st.rushYards || 0))} YDS` },
                    ]
                  : position === 'K' || position === 'P'
                    ? [
                        { label: 'FG MADE / ATT', value: `${st.fgMade}/${st.fgAtt}` },
                        { label: 'FG LONG', value: `${st.fgLong} YD` },
                        { label: 'PAT MADE / ATT', value: `${st.xpMade}/${st.xpAtt}` },
                        { label: 'PUNTS / IN 20', value: `${st.punts || 0}/${st.puntIn20 || 0}` },
                      ]
                    : [
                        { label: 'TACKLES', value: `${st.tackles} (${st.tfl} TFL)` },
                        { label: 'SACKS', value: `${st.sacks}` },
                        { label: 'DEF INT', value: `${st.defInt}` },
                        { label: 'PASS DEFL', value: `${st.passDeflections}` },
                      ];
          return (
            <WireBox
              title={`FINAL: ${awayTeam.shortName} ${lastBoxScore.myScore} - ${lastBoxScore.oppScore} ${homeTeam.shortName}`}
              stageBg="#2855FF"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
                {tiles.map((t) => (
                  <div key={t.label} className="bg-[#062B66] border border-white/60 p-2">
                    <div className="text-[7px] text-white/75">{t.label}</div>
                    <div className="text-[10px] text-[#E8C14B] mt-1 tabular-nums">{t.value}</div>
                  </div>
                ))}
              </div>
            </WireBox>
          );
        })()}

        {/* Team Pickers + Independent Cross-Mode Filters + Sprites + Star Ratings */}
        <WireBox
          title={
            isCrossMode
              ? `CROSS-MODE MATCHUP: ${awayTeam.era} AT ${homeTeam.era}`
              : 'MATCHUP PREVIEW'
          }
          stageBg="#2855FF"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start p-2">
            {/* AWAY SIDE */}
            <div className="md:col-span-5 flex flex-col items-center gap-2.5 min-w-0">
              <span className="text-[9px] text-[#E8C14B]">YOUR TEAM (AWAY)</span>

              {/* Independent Away League Filter Tabs (never reset awayId!) */}
              <div className="grid grid-cols-3 gap-1 w-full">
                {(
                  [
                    { id: 'HIGH_SCHOOL', label: 'HS' },
                    { id: 'COLLEGE', label: 'COLLEGE' },
                    { id: 'NFL', label: 'PRO' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={`away_${tab.id}`}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setAwayEra(tab.id);
                    }}
                    className={`py-1.5 border text-[7px] cursor-pointer ${
                      awayEra === tab.id
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#062B66] text-white border-white/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {awayEra === 'HIGH_SCHOOL' && (
                <div className="space-y-1.5 w-full">
                  <div className="flex flex-wrap items-center gap-1.5 w-full">
                    <select
                      value={awayHsState}
                      onChange={(e) => {
                        retroAudio.play('click');
                        setAwayHsState(e.target.value);
                        setAwayHsClass('ALL');
                      }}
                      className="flex-1 min-w-0 bg-[#062B66] border border-white px-2 py-1 text-[7px] text-white"
                    >
                      <option value="ALL">ALL 50 STATES</option>
                      {US_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st.toUpperCase()}
                        </option>
                      ))}
                    </select>
                    <select
                      value={awayHsClass}
                      onChange={(e) => {
                        retroAudio.play('click');
                        setAwayHsClass(e.target.value);
                      }}
                      className="bg-[#062B66] border border-white px-2 py-1 text-[7px] text-[#E8C14B]"
                    >
                      {awayHsClasses.map((cl) => (
                        <option key={cl} value={cl}>
                          {cl === 'ALL' ? 'CLASS: ALL' : cl.toUpperCase()}
                        </option>
                      ))}
                    </select>
                    {customTeams.some((t) => t.era === 'HIGH_SCHOOL') && (
                      <button
                        type="button"
                        onClick={() => setAwayCustomOnly((v) => !v)}
                        className={`px-2 py-1 border text-[7px] ${
                          awayCustomOnly ? 'bg-[#E8C14B] text-black border-white' : 'bg-[#062B66] text-white border-white/60'
                        }`}
                      >
                        CUSTOM
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={awayQuery}
                    onChange={(e) => setAwayQuery(e.target.value)}
                    placeholder="SEARCH SCHOOL OR CITY..."
                    className="w-full bg-[#062B66] border border-white px-2 py-1 text-[7px] text-white placeholder:text-white/50"
                  />
                </div>
              )}

              {awayEra === 'COLLEGE' && (
                <div className="flex flex-wrap items-center gap-1 w-full">
                  {(['ALL', 'FBS', 'FCS', 'D2'] as const).map((sub) => (
                    <button
                      key={`away_sub_${sub}`}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setAwayCollegeSub(sub);
                        setAwayCollegeConf('ALL');
                      }}
                      className={`px-2 py-1 border text-[7px] cursor-pointer ${
                        awayCollegeSub === sub
                          ? 'bg-[#39B44A] text-white border-white'
                          : 'bg-[#062B66] text-white border-white/60'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                  <select
                    value={awayCollegeConf}
                    onChange={(e) => {
                      retroAudio.play('click');
                      setAwayCollegeConf(e.target.value);
                    }}
                    className="flex-1 min-w-0 bg-[#062B66] border border-white px-2 py-1 text-[7px] text-[#E8C14B]"
                  >
                    {awayCollegeConferences.map((cf) => (
                      <option key={cf} value={cf}>
                        {cf === 'ALL' ? 'ALL CONF' : cf.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <ConferenceEmblem
                  conference={awayTeam.conference}
                  era={awayTeam.era}
                  subdivision={awayTeam.subdivision}
                  size={24}
                />
                <TeamLogo team={awayTeam} size="md" />
                <RetroSprite
                  name="spr_stand"
                  frame={0}
                  scale={5}
                  fieldPalette={{ uniform: awayTeam.uniforms[uniformChoice], skin: '#e0ac82' }}
                />
              </div>

              <div className="space-y-1 text-center">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[8px] text-white/85">OFF</span>
                  <PixelStars rating={Math.max(0.5, Math.min(5, displayAwayOff / 2))} color="#38BDF8" />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[8px] text-white/85">DEF</span>
                  <PixelStars rating={Math.max(0.5, Math.min(5, displayAwayDef / 2))} color="#EF4444" />
                </div>
              </div>

              <select
                value={awayTeam.id}
                onChange={(e) => {
                  retroAudio.play('click');
                  setAwayId(e.target.value);
                }}
                className="w-full max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2 text-[9px] text-white"
              >
                {!awayInPool && (
                  <option value={awayTeam.id}>
                    [SELECTED] {awayTeam.name} ({awayTeam.subdivision ? `${awayTeam.subdivision} · ` : ''}{awayTeam.conference})
                  </option>
                )}
                {awayPool.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.subdivision ? `${t.subdivision} · ` : ''}
                    {t.conference})
                  </option>
                ))}
              </select>
            </div>

            {/* CENTER VS / UNIFORM / PARITY */}
            <div className="md:col-span-2 flex flex-col items-center justify-center gap-2.5 min-w-0 md:pt-8">
              <span className="text-base text-[#E8C14B] rb-shadow">AT</span>
              <div className="grid grid-cols-3 gap-1 w-full">
                {(['home', 'away', 'alt'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setUniformChoice(k)}
                    className={`py-1.5 border-2 text-[7px] uppercase cursor-pointer ${
                      uniformChoice === k
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#062B66] text-white border-white/60'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <DifficultyFlag difficulty={difficulty.toUpperCase()} />
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setEvenTeams((v) => !v);
                }}
                className={`w-full py-1.5 px-2 border-2 text-[7px] cursor-pointer ${
                  evenTeams
                    ? 'bg-[#39B44A] text-white border-[#E8C14B]'
                    : 'bg-[#062B66] text-white border-white/60'
                }`}
              >
                EVEN TEAMS: {evenTeams ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* HOME SIDE */}
            <div className="md:col-span-5 flex flex-col items-center gap-2.5 min-w-0">
              <span className="text-[9px] text-white/85">HOME STADIUM</span>

              {/* Independent Home League Filter Tabs (never reset homeId!) */}
              <div className="grid grid-cols-3 gap-1 w-full">
                {(
                  [
                    { id: 'HIGH_SCHOOL', label: 'HS' },
                    { id: 'COLLEGE', label: 'COLLEGE' },
                    { id: 'NFL', label: 'PRO' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={`home_${tab.id}`}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setHomeEra(tab.id);
                    }}
                    className={`py-1.5 border text-[7px] cursor-pointer ${
                      homeEra === tab.id
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#062B66] text-white border-white/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {homeEra === 'HIGH_SCHOOL' && (
                <div className="space-y-1.5 w-full">
                  <div className="flex flex-wrap items-center gap-1.5 w-full">
                    <select
                      value={homeHsState}
                      onChange={(e) => {
                        retroAudio.play('click');
                        setHomeHsState(e.target.value);
                        setHomeHsClass('ALL');
                      }}
                      className="flex-1 min-w-0 bg-[#062B66] border border-white px-2 py-1 text-[7px] text-white"
                    >
                      <option value="ALL">ALL 50 STATES</option>
                      {US_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st.toUpperCase()}
                        </option>
                      ))}
                    </select>
                    <select
                      value={homeHsClass}
                      onChange={(e) => {
                        retroAudio.play('click');
                        setHomeHsClass(e.target.value);
                      }}
                      className="bg-[#062B66] border border-white px-2 py-1 text-[7px] text-[#E8C14B]"
                    >
                      {homeHsClasses.map((cl) => (
                        <option key={cl} value={cl}>
                          {cl === 'ALL' ? 'CLASS: ALL' : cl.toUpperCase()}
                        </option>
                      ))}
                    </select>
                    {customTeams.some((t) => t.era === 'HIGH_SCHOOL') && (
                      <button
                        type="button"
                        onClick={() => setHomeCustomOnly((v) => !v)}
                        className={`px-2 py-1 border text-[7px] ${
                          homeCustomOnly ? 'bg-[#E8C14B] text-black border-white' : 'bg-[#062B66] text-white border-white/60'
                        }`}
                      >
                        CUSTOM
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={homeQuery}
                    onChange={(e) => setHomeQuery(e.target.value)}
                    placeholder="SEARCH SCHOOL OR CITY..."
                    className="w-full bg-[#062B66] border border-white px-2 py-1 text-[7px] text-white placeholder:text-white/50"
                  />
                </div>
              )}

              {homeEra === 'COLLEGE' && (
                <div className="flex flex-wrap items-center gap-1 w-full">
                  {(['ALL', 'FBS', 'FCS', 'D2'] as const).map((sub) => (
                    <button
                      key={`home_sub_${sub}`}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setHomeCollegeSub(sub);
                        setHomeCollegeConf('ALL');
                      }}
                      className={`px-2 py-1 border text-[7px] cursor-pointer ${
                        homeCollegeSub === sub
                          ? 'bg-[#39B44A] text-white border-white'
                          : 'bg-[#062B66] text-white border-white/60'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                  <select
                    value={homeCollegeConf}
                    onChange={(e) => {
                      retroAudio.play('click');
                      setHomeCollegeConf(e.target.value);
                    }}
                    className="flex-1 min-w-0 bg-[#062B66] border border-white px-2 py-1 text-[7px] text-[#E8C14B]"
                  >
                    {homeCollegeConferences.map((cf) => (
                      <option key={cf} value={cf}>
                        {cf === 'ALL' ? 'ALL CONF' : cf.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <RetroSprite
                  name="spr_stand"
                  frame={0}
                  scale={5}
                  flipX
                  fieldPalette={{ uniform: homeTeam.uniforms.home, skin: '#c68642' }}
                />
                <TeamLogo team={homeTeam} size="md" />
                <ConferenceEmblem
                  conference={homeTeam.conference}
                  era={homeTeam.era}
                  subdivision={homeTeam.subdivision}
                  size={24}
                />
              </div>

              <div className="space-y-1 text-center">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[8px] text-white/85">OFF</span>
                  <PixelStars rating={Math.max(0.5, Math.min(5, displayHomeOff / 2))} color="#38BDF8" />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[8px] text-white/85">DEF</span>
                  <PixelStars rating={Math.max(0.5, Math.min(5, displayHomeDef / 2))} color="#EF4444" />
                </div>
              </div>

              <select
                value={homeTeam.id}
                onChange={(e) => {
                  retroAudio.play('click');
                  const nt = getTeamById(e.target.value);
                  setHomeId(nt.id);
                  setCustomField(buildDefaultFieldConfig(nt, 'SUN'));
                }}
                className="w-full max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2 text-[9px] text-white"
              >
                {!homeInPool && (
                  <option value={homeTeam.id}>
                    [SELECTED] {homeTeam.name} ({homeTeam.subdivision ? `${homeTeam.subdivision} · ` : ''}{homeTeam.conference})
                  </option>
                )}
                {homePool.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.subdivision ? `${t.subdivision} · ` : ''}
                    {t.conference})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </WireBox>

        {/* Control Mode + Difficulty Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <WireBox title="CONTROL MODE" stageBg="#2855FF">
            <div className="grid grid-cols-3 gap-2 pt-1">
              {(
                [
                  { id: 'TEAM_USER', label: 'HUMAN VS CPU' },
                  { id: 'HUMAN_VS_HUMAN', label: 'HUMAN VS HUMAN' },
                  { id: 'CPU_VS_CPU', label: 'CPU VS CPU' },
                ] as const
              ).map((cm) => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setControlMode(cm.id);
                  }}
                  className={`rb-pixel-btn py-2.5 text-[7px] sm:text-[8px] ${
                    controlMode === cm.id ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                  }`}
                >
                  {cm.label}
                </button>
              ))}
            </div>
          </WireBox>

          <WireBox title="DIFFICULTY" stageBg="#2855FF">
            <div className="grid grid-cols-5 gap-1.5 pt-1">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => handleSelectDifficulty(diff)}
                  className={`rb-pixel-btn py-2.5 text-[8px] uppercase ${
                    difficulty === diff ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </WireBox>
        </div>

        {/* 12 Position Lock Selector */}
        <WireBox title="POSITION LOCK (12)" stageBg="#2855FF">
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5 pt-1">
            {POSITIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setPosition(p.id);
                }}
                className={`rb-pixel-btn py-2 text-[9px] ${
                  position === p.id ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                }`}
              >
                {p.id}
              </button>
            ))}
          </div>
        </WireBox>

        {/* Quarter Length + TV Network + Field Designer + KICKOFF */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <select
              value={quarterMinutes}
              onChange={(e) => {
                const q = Number(e.target.value) as QuarterMinutes;
                setQuarterMinutes(q);
                saveGlobalRetroSettings({ quarterMinutes: q });
              }}
              className="w-full sm:w-auto max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2.5 text-[9px] text-white"
            >
              <option value={2}>2:00 QTRS</option>
              <option value={2.5}>2:30 QTRS</option>
              <option value={3}>3:00 QTRS</option>
              <option value={4}>4:00 QTRS</option>
              <option value={5}>5:00 QTRS</option>
            </select>
            <select
              value={playClockSeconds}
              onChange={(e) => {
                const pc = Number(e.target.value) as PlayClockSeconds;
                setPlayClockSeconds(pc);
                saveGlobalRetroSettings({ playClockSeconds: pc });
              }}
              className="w-full sm:w-auto max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2.5 text-[9px] text-[#E8C14B]"
            >
              <option value={20}>20S PLAY CLK</option>
              <option value={25}>25S PLAY CLK</option>
              <option value={30}>30S PLAY CLK</option>
              <option value={0}>PLAY CLK: OFF</option>
            </select>
            <select
              value={preferredNetwork}
              onChange={(e) => {
                const net = e.target.value as BroadcastNetwork;
                setPreferredNetwork(net);
                saveGlobalRetroSettings({ broadcastNetwork: net });
              }}
              className="w-full sm:w-auto max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2.5 text-[9px] text-[#E8C14B]"
            >
              {getNetworksForEra(homeTeam.era).map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <div
              title="Weather is automatically decided from home stadium climate"
              className="w-full sm:w-auto max-w-full min-w-0 truncate bg-[#041E47] border-2 border-white/70 px-3 py-2.5 text-[9px] text-white"
            >
              AUTO WX: {getWeatherMeta(weather, homeTeam.roof === 1).label}
            </div>
            <select
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value as TimeOfDayLighting)}
              aria-label="Time of Day"
              className="w-full sm:w-auto max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2.5 text-[9px] text-[#E8C14B]"
            >
              <option value="DAY">TIME: DAY</option>
              <option value="SUNSET">TIME: SUNSET</option>
              <option value="NIGHT">TIME: NIGHT</option>
            </select>
            <button
              type="button"
              onClick={() => setShowDesigner(true)}
              className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-4 py-2.5 text-[9px]"
            >
              CUSTOMIZE FIELD
            </button>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-7 py-3 text-xs"
          >
            KICKOFF ▶
          </button>
        </div>
      </div>

      {showDesigner && (
        <FieldDesignerModal
          homeTeam={homeTeam}
          initialConfig={customField}
          onSave={setCustomField}
          onClose={() => setShowDesigner(false)}
        />
      )}
    </div>
  );
};
