import React, { useMemo, useState } from 'react';
import {
  BroadcastNetwork,
  CareerSave,
  CfpBracketSize,
  CommissionerFixture,
  CommissionerPlayoffMatchup,
  CommissionerRuleCategory,
  CommissionerRuleProposal,
  PlayClockSeconds,
} from '../../types/career';
import {
  COLLEGE_TEAMS,
  formatDivisionTitle,
  getTeamById,
  getTeamByIdForEra,
  getTeamsForEra,
  NFL_TEAMS,
} from '../../data/teams';
import { REAL_ROSTERS_BY_TEAM } from '../../data/realRosters';
import {
  advanceCommissionerPlayoffRound,
  advanceCommissionerWeek,
  applyRandomTeamStrengthDrift,
  buildCommissionerPlayoffBracket,
  forceCommissionerGameOutcome,
  forceCommissionerRule,
  generateCommissionerBoxScore,
  generateCommissionerWeekFixtures,
  recordCommissionerLiveGame,
  recordCommissionerPlayoffMatchResult,
  resetCommissionerTeamStrengths,
  simCommissionerFullSeason,
  simCommissionerWeeks,
  startNextCommissionerSeason,
  updateCommissionerRules,
  voteOnCommissionerRule,
} from '../../engine/careerEngine';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelPortrait } from '../shared/PixelPortrait';
import { WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface CommissionerHubViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onOpenOptions: () => void;
  onSaveAndExit: () => void;
  onOpenSaveSlots: () => void;
}

type CommTab = 'WATCH_GAMES' | 'PLAYOFFS' | 'STANDINGS_STATS' | 'LEAGUE_MEETINGS';

const RULE_PRESETS: Array<{
  category: CommissionerRuleCategory;
  title: string;
  description: string;
  configPatch?: Partial<NonNullable<CareerSave['commissionerConfig']>>;
  savePatch?: Partial<CareerSave>;
}> = [
  {
    category: 'KICKOFF',
    title: 'MOVE TOUCHBACK TO 35-YARD LINE',
    description: 'Incentivizes live returns and raises starting field position.',
    configPatch: { touchbackYardLine: 35, kickoffFormat: 'DYNAMIC' },
  },
  {
    category: 'PLAYOFFS',
    title: 'EXPAND PLAYOFFS TO 16 TEAMS',
    description: 'Adds extra postseason spots with no first-round byes.',
    configPatch: { playoffTeams: 16, playoffByeEnabled: false },
  },
  {
    category: 'DRAFT',
    title: 'ADOPT WEIGHTED DRAFT LOTTERY',
    description: 'Replaces pure worst-first order to curb tanking.',
    configPatch: { draftOrderMode: 'LOTTERY' },
  },
  {
    category: 'SCORING',
    title: 'ABOLISH KICKED EXTRA POINTS',
    description: 'Teams must go for 2 after every touchdown.',
    configPatch: { extraPointRule: 'MUST_GO_FOR_2' },
  },
  {
    category: 'STRENGTH',
    title: 'HIGH PARITY OFFSEASON DRIFT',
    description: 'Raises semi-random offseason team strength shifts to 20%.',
    configPatch: { teamStrengthDriftPct: 20 },
  },
];

export const CommissionerHubView: React.FC<CommissionerHubViewProps> = ({
  save,
  onUpdateSave,
  onOpenOptions,
  onSaveAndExit,
  onOpenSaveSlots,
}) => {
  const [commTab, setCommTab] = useState<CommTab>('WATCH_GAMES');
  const [standingsSearch, setStandingsSearch] = useState('');
  const [selectedConfFilter, setSelectedConfFilter] = useState<string>('ALL');
  const [statLeaderFilter, setStatLeaderFilter] = useState<'PASS' | 'RUSH' | 'REC' | 'DEF'>('PASS');
  const [selectedBoxScoreFix, setSelectedBoxScoreFix] = useState<CommissionerFixture | null>(null);
  const [forceTargetFix, setForceTargetFix] = useState<CommissionerFixture | null>(null);
  const [forceTargetPlayoff, setForceTargetPlayoff] = useState<CommissionerPlayoffMatchup | null>(null);
  const [forceAwayPts, setForceAwayPts] = useState<number>(24);
  const [forceHomePts, setForceHomePts] = useState<number>(27);
  const [liveWatch, setLiveWatch] = useState<{
    fixture: CommissionerFixture;
    snapshot: RetroBowlSaveSnapshot;
    playoffMatchId?: string;
  } | null>(null);
  const [preferredNetwork, setPreferredNetwork] = useState<BroadcastNetwork>(
    save.preferredNetwork || 'ESPN'
  );
  // Bring Up New Rule state
  const [propCategory, setPropCategory] = useState<CommissionerRuleCategory>('KICKOFF');
  const [propTitle, setPropTitle] = useState('');
  const [propDesc, setPropDesc] = useState('');
  const [propPendingConfig, setPropPendingConfig] = useState<Partial<NonNullable<CareerSave['commissionerConfig']>> | undefined>(undefined);
  const [propPendingSave, setPropPendingSave] = useState<Partial<CareerSave> | undefined>(undefined);
  const [lastVoteBanner, setLastVoteBanner] = useState<CommissionerRuleProposal | null>(null);
  const [expandedProposalId, setExpandedProposalId] = useState<string | null>(null);

  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const cfg = save.commissionerConfig ?? {
    injuryRate: 'NORMAL' as const,
    weatherRate: 'NORMAL' as const,
    capMultiplier: 1.0,
    overtimeMode: era === 'COLLEGE' ? ('COLLEGE' as const) : ('NFL' as const),
    pointSpreadsEnabled: era !== 'HIGH_SCHOOL',
    salaryCapEnabled: true,
    transferPortalEnabled: era === 'COLLEGE',
    scoringBoostPct: 0,
    upsetChaosLevel: 'NORMAL' as const,
    teamOvrOverrides: {},
    playerStats: {},
    completedFixturesHistory: [],
    rulesLog: [],
  };
  const overrides = cfg.teamOvrOverrides ?? {};
  const fixtures = save.commissionerFixtures ?? [];
  const completedHistory = cfg.completedFixturesHistory ?? [];
  const anchorTeam = getTeamByIdForEra(save.teamId, era, save.selectedState);

  const eraTeamsPool = useMemo(() => {
    if (era === 'NFL') return NFL_TEAMS;
    if (era === 'COLLEGE') return COLLEGE_TEAMS;
    return getTeamsForEra('HIGH_SCHOOL', save.selectedState);
  }, [era, save.selectedState]);

  const conferences = useMemo(() => {
    const list = Array.from(new Set(eraTeamsPool.map((t) => t.conference))).filter(Boolean);
    return ['ALL', ...list.slice(0, 14)];
  }, [eraTeamsPool]);

  const standingsList = useMemo(() => {
    const q = standingsSearch.trim().toLowerCase();
    return eraTeamsPool
      .filter((t) => {
        if (selectedConfFilter !== 'ALL' && t.conference !== selectedConfFilter) return false;
        if (q && !t.name.toLowerCase().includes(q) && !t.shortName.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .map((t) => {
        const row = save.standings?.[t.id] ?? {
          teamId: t.id,
          wins: 0,
          losses: 0,
          ties: 0,
          pointsFor: 0,
          pointsAgainst: 0,
        };
        const effOff = overrides[t.id]?.offense ?? t.offense;
        const effDef = overrides[t.id]?.defense ?? t.defense;
        return {
          team: t,
          row,
          effOff,
          effDef,
          ovr: Math.round(((effOff + effDef) / 2) * 10) / 10,
        };
      })
      .sort((a, b) => {
        if (b.row.wins !== a.row.wins) return b.row.wins - a.row.wins;
        const diffA = a.row.pointsFor - a.row.pointsAgainst;
        const diffB = b.row.pointsFor - b.row.pointsAgainst;
        if (diffB !== diffA) return diffB - diffA;
        return b.ovr - a.ovr;
      });
  }, [eraTeamsPool, standingsSearch, selectedConfFilter, save.standings, overrides]);

  // Live League Stat Leaders accumulated from REAL game box scores & player database names
  const leagueStatLeaders = useMemo(() => {
    const statMap = cfg.playerStats ?? {};
    const allStats = Object.values(statMap);

    if (allStats.length > 0) {
      const sorted = [...allStats]
        .filter((p) => {
          if (statLeaderFilter === 'PASS') return p.passAtt > 0;
          if (statLeaderFilter === 'RUSH') return p.rushAtt > 0;
          if (statLeaderFilter === 'REC') return p.rec > 0;
          return p.tackles > 0 || p.sacks > 0 || p.defInt > 0;
        })
        .sort((a, b) => {
          if (statLeaderFilter === 'PASS') return b.passYds - a.passYds;
          if (statLeaderFilter === 'RUSH') return b.rushYds - a.rushYds;
          if (statLeaderFilter === 'REC') return b.recYds - a.recYds;
          return b.tackles + b.sacks * 5 + b.defInt * 8 - (a.tackles + a.sacks * 5 + a.defInt * 8);
        })
        .slice(0, 24);

      return sorted.map((p, idx) => ({
        rank: idx + 1,
        playerName: p.name,
        pos: p.position,
        team: getTeamByIdForEra(p.teamId, era, save.selectedState),
        games: p.games,
        summary:
          statLeaderFilter === 'PASS'
            ? `${p.passYds.toLocaleString()} YDS · ${p.passTd} TD · ${p.passInt} INT`
            : statLeaderFilter === 'RUSH'
              ? `${p.rushYds.toLocaleString()} YDS · ${p.rushTd} TD · ${p.rushAtt} CAR`
              : statLeaderFilter === 'REC'
                ? `${p.recYds.toLocaleString()} YDS · ${p.recTd} TD · ${p.rec} REC`
                : `${p.tackles} TKL · ${p.sacks} SCK · ${p.defInt} INT`,
      }));
    }

    // Empty pre-kickoff fallback showing top database stars at 0 stats until games happen
    const posTarget =
      statLeaderFilter === 'PASS' ? 'QB' : statLeaderFilter === 'RUSH' ? 'RB' : statLeaderFilter === 'REC' ? 'WR' : 'LB';
    return standingsList.slice(0, 14).map((entry, idx) => {
      const realRoster = REAL_ROSTERS_BY_TEAM[entry.team.id] ?? [];
      const star = realRoster.find((p) => p.p === posTarget && p.f !== 'TBD') ?? realRoster[0];
      return {
        rank: idx + 1,
        playerName: star ? `${star.f} ${star.l}` : `${entry.team.shortName} ${posTarget}1`,
        pos: posTarget,
        team: entry.team,
        games: 0,
        summary: '0 YDS · 0 TD (PLAY OR SIM)',
      };
    });
  }, [cfg.playerStats, statLeaderFilter, era, save.selectedState, standingsList]);

  const openFixtureBoxScore = (fix: CommissionerFixture) => {
    retroAudio.play('click');
    if (fix.boxScore) {
      setSelectedBoxScoreFix(fix);
      return;
    }
    const awayT = getTeamByIdForEra(fix.awayTeamId, era, save.selectedState);
    const homeT = getTeamByIdForEra(fix.homeTeamId, era, save.selectedState);
    const synth = generateCommissionerBoxScore(
      awayT,
      homeT,
      fix.awayScore ?? 0,
      fix.homeScore ?? 0,
      cfg.scoringBoostPct ?? 0
    );
    setSelectedBoxScoreFix({ ...fix, boxScore: synth });
  };

  const handleLaunchWatchGame = (fixture: CommissionerFixture, playoffMatchId?: string) => {
    retroAudio.play('click');
    const homeTeam = getTeamByIdForEra(fixture.homeTeamId, era, save.selectedState);
    const awayTeam = getTeamByIdForEra(fixture.awayTeamId, era, save.selectedState);
    const customField = buildDefaultFieldConfig(homeTeam, 'SUN');
    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: homeTeam.id,
      teamBId: awayTeam.id,
      position: 'QB',
      quarterLength: save.quarterLength,
      playClockSeconds: save.playClockSeconds ?? 25,
      difficulty: save.difficulty,
      isHome: true,
      uniformChoice: 'home',
      controlMode: 'CPU_VS_CPU',
      playBothSides: false,
      customField,
    });
    if (fixture.network) {
      setPreferredNetwork(fixture.network);
    }
    setLiveWatch({
      fixture,
      snapshot: prep.snapshot,
      playoffMatchId,
    });
  };

  if (liveWatch) {
    const homeTeam = getTeamByIdForEra(liveWatch.fixture.homeTeamId, era, save.selectedState);
    const awayTeam = getTeamByIdForEra(liveWatch.fixture.awayTeamId, era, save.selectedState);
    const homeRow = save.standings?.[homeTeam.id];
    const awayRow = save.standings?.[awayTeam.id];
    const customField = buildDefaultFieldConfig(homeTeam, 'SUN');
    return (
      <RetroBowlEngineFrame
        era={era}
        title="COMMISSIONER BROADCAST"
        eraLabel={`COMMISSIONER WATCH · WK ${save.week}`}
        myTeam={homeTeam}
        oppTeam={awayTeam}
        awayRecord={awayRow ? `${awayRow.wins}-${awayRow.losses}` : '0-0'}
        homeRecord={homeRow ? `${homeRow.wins}-${homeRow.losses}` : '0-0'}
        isHome
        uniformChoice="home"
        controlMode="CPU_VS_CPU"
        playBothSides={false}
        playerName={`${save.player.firstName} ${save.player.lastName}`}
        jersey={0}
        position="QB"
        starRating={5}
        quarterMinutes={save.quarterLength}
        playClockSeconds={save.playClockSeconds ?? 25}
        weatherLabel={customField.atmosphere}
        difficultyLabel={save.difficulty.toUpperCase()}
        quarterLengthLabel={
          save.quarterLength === 2 ? '2:00' : save.quarterLength === 3 ? '3:00' : '2:30'
        }
        customField={customField}
        preferredNetwork={preferredNetwork}
        onChangeNetwork={setPreferredNetwork}
        week={save.week}
        initialSnapshot={liveWatch.snapshot}
        initialSidelineWatch
        onSyncCompletedMatch={(homePts, awayPts) => {
          const updated = liveWatch.playoffMatchId
            ? recordCommissionerPlayoffMatchResult(save, liveWatch.playoffMatchId, awayPts, homePts)
            : recordCommissionerLiveGame(save, liveWatch.fixture.id, awayPts, homePts);
          onUpdateSave(updated);
          setLiveWatch(null);
        }}
        onAbort={() => setLiveWatch(null)}
      />
    );
  }

  const handleRuleVote = (
    ruleTitle: string,
    ruleSummary: string,
    savePatch: Partial<CareerSave>,
    configPatch?: Partial<NonNullable<CareerSave['commissionerConfig']>>
  ) => {
    retroAudio.play('success');
    onUpdateSave(
      updateCommissionerRules(save, {
        savePatch,
        configPatch,
        ruleTitle,
        ruleSummary,
      })
    );
  };

  const adjustTeamStrength = (teamId: string, dOff: number, dDef: number) => {
    retroAudio.play('click');
    const t = getTeamByIdForEra(teamId, era, save.selectedState);
    const curOff = overrides[teamId]?.offense ?? t.offense;
    const curDef = overrides[teamId]?.defense ?? t.defense;
    const nextOff = Math.max(2, Math.min(10, curOff + dOff));
    const nextDef = Math.max(2, Math.min(10, curDef + dDef));
    onUpdateSave(
      updateCommissionerRules(save, {
        configPatch: {
          teamOvrOverrides: {
            ...overrides,
            [teamId]: { offense: nextOff, defense: nextDef },
          },
        },
        ruleTitle: `COMPETITION COMMITTEE: ${t.shortName} RATINGS`,
        ruleSummary: `Adjusted ${t.name} to OFF ${nextOff} / DEF ${nextDef}.`,
      })
    );
  };

  return (
    <div
      className="min-h-full w-full bg-[#24142E] text-white p-4 sm:p-6 flex flex-col gap-5 select-none"
      style={{ ['--rb-stage-bg' as string]: '#392751' }}
    >
      {/* Top Commissioner Header */}
      <div className="max-w-[1180px] w-full mx-auto bg-[#392751] border-4 border-[#9E84B3] p-4 shadow-[0_6px_0_#140A1A] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <PixelPortrait
            skinTone={save.player.skinTone}
            hairColor={save.player.hairColor}
            faceStyle={save.player.faceStyle}
            jerseyColor={anchorTeam.uniforms.home.shirt}
            sleeveColor={anchorTeam.uniforms.home.sleeve}
            helmetColor={anchorTeam.uniforms.home.helmet}
            isCoach
            size={56}
          />
          <div className="min-w-0">
            <div className="text-[9px] text-[#38BDF8] tracking-wider">
              COMMISSIONER OFFICE · {era.replace('_', ' ')}
            </div>
            <h1 className="text-sm sm:text-xl text-white rb-shadow truncate">
              {save.player.firstName.toUpperCase()} {save.player.lastName.toUpperCase()}
            </h1>
            <div className="text-[8px] text-[#E8C14B] mt-0.5 tabular-nums">
              SEASON {save.seasonNumber} · WEEK {save.week}/{save.totalWeeks} · OVERTIME: {cfg.overtimeMode}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenOptions}
            className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-2 text-[9px]"
          >
            OPTIONS
          </button>
          <button
            type="button"
            onClick={onOpenSaveSlots}
            className="rb-pixel-btn bg-[#2E1A39] text-[#E8C14B] px-3 py-2 text-[9px]"
          >
            SAVES
          </button>
          <button
            type="button"
            onClick={onSaveAndExit}
            className="rb-pixel-btn bg-[#C82323] text-white px-3 py-2 text-[9px]"
          >
            ◀ EXIT
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="max-w-[1180px] w-full mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'WATCH_GAMES', label: 'WATCH GAMES' },
              {
                id: 'PLAYOFFS',
                label: cfg.playoffBracket ? 'PLAYOFFS ★' : 'PLAYOFFS',
              },
              { id: 'STANDINGS_STATS', label: 'STANDINGS & STATS' },
              { id: 'LEAGUE_MEETINGS', label: 'LEAGUE MEETINGS' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setCommTab(t.id);
              }}
              className={`rb-pixel-btn px-4 py-2 text-[9px] ${
                commTab === t.id
                  ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                  : t.id === 'PLAYOFFS' && cfg.playoffBracket
                    ? 'bg-[#7C3AED] text-white'
                    : 'bg-[#2E1A39] text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cfg.playoffBracket ? (
            cfg.playoffBracket.completed ? (
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('starrating');
                  onUpdateSave(startNextCommissionerSeason(save));
                  setCommTab('WATCH_GAMES');
                }}
                className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-5 py-2 text-[9px] rb-no-text-shadow"
              >
                START SEASON {save.seasonNumber + 1} ▶
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('success');
                  onUpdateSave(advanceCommissionerPlayoffRound(save));
                  setCommTab('PLAYOFFS');
                }}
                className="rb-pixel-btn bg-[#7C3AED] text-white px-5 py-2 text-[9px]"
              >
                SIM PLAYOFF ROUND ▶
              </button>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('success');
                  onUpdateSave(simCommissionerWeeks(save, 4));
                }}
                className="rb-pixel-btn bg-[#2855FF] text-white px-3.5 py-2 text-[8px]"
              >
                SIM 4 WKS
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('starrating');
                  onUpdateSave(simCommissionerFullSeason(save));
                  setCommTab('PLAYOFFS');
                }}
                className="rb-pixel-btn bg-[#7C3AED] text-white px-3.5 py-2 text-[8px]"
              >
                SIM TO PLAYOFFS
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('success');
                  const next = advanceCommissionerWeek(save);
                  onUpdateSave(next);
                  if (next.commissionerConfig?.playoffBracket) {
                    setCommTab('PLAYOFFS');
                  }
                }}
                className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-5 py-2 text-[9px] rb-no-text-shadow"
              >
                {save.week < save.totalWeeks ? `SIM TO WK ${save.week + 1} ▶` : 'ENTER PLAYOFFS ▶'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* TAB 1: WATCH LIVE LEAGUE GAMES */}
      {commTab === 'WATCH_GAMES' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8">
            <WireBox
              title={`WEEK ${save.week} LEAGUE SLATE (${fixtures.length} MATCHUPS)`}
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/20">
                <span className="text-[8px] text-white/80">
                  SELECT ANY GAME TO WATCH LIVE BROADCAST (CPU VS CPU) OR SIM THE WEEK
                </span>
                {fixtures.every((f) => !f.played) && (
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      onUpdateSave({
                        ...save,
                        commissionerFixtures: generateCommissionerWeekFixtures(save, save.week),
                      });
                    }}
                    className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1 text-[7px]"
                  >
                    SHUFFLE SLATE
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {fixtures.map((fix) => {
                  const away = getTeamByIdForEra(fix.awayTeamId, era, save.selectedState);
                  const home = getTeamByIdForEra(fix.homeTeamId, era, save.selectedState);
                  const aRow = save.standings?.[away.id];
                  const hRow = save.standings?.[home.id];
                  return (
                    <div
                      key={fix.id}
                      className={`border-2 p-2.5 space-y-2 ${
                        fix.played
                          ? 'bg-[#1F1228] border-white/35'
                          : 'bg-[#392751] border-white shadow-[3px_3px_0_#000]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[7px]">
                        <span className="text-[#38BDF8]">{fix.network || 'ESPN'} BROADCAST</span>
                        <span className={fix.played ? 'text-[#4ADE80]' : 'text-[#E8C14B]'}>
                          {fix.played ? 'FINAL' : `WK ${fix.week} · READY`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[8px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <TeamLogo team={away} size="xs" />
                          <span className="truncate">{away.name.toUpperCase()}</span>
                          <span className="text-white/60 text-[7px] shrink-0">
                            ({aRow?.wins ?? 0}-{aRow?.losses ?? 0})
                          </span>
                        </div>
                        <span className="text-[#E8C14B] font-bold tabular-nums shrink-0">
                          {fix.played ? fix.awayScore : '@'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[8px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <TeamLogo team={home} size="xs" />
                          <span className="truncate">{home.name.toUpperCase()}</span>
                          <span className="text-white/60 text-[7px] shrink-0">
                            ({hRow?.wins ?? 0}-{hRow?.losses ?? 0})
                          </span>
                        </div>
                        <span className="text-[#E8C14B] font-bold tabular-nums shrink-0">
                          {fix.played ? fix.homeScore : ''}
                        </span>
                      </div>
                      {fix.played ? (
                        <button
                          type="button"
                          onClick={() => openFixtureBoxScore(fix)}
                          className="rb-pixel-btn bg-[#2855FF] text-white w-full py-1.5 text-[8px]"
                        >
                          VIEW BOX SCORE
                        </button>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLaunchWatchGame(fix)}
                            className="col-span-2 rb-pixel-btn bg-[#39B44A] text-white py-1.5 text-[8px]"
                          >
                            WATCH LIVE ▶
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              setForceAwayPts(21);
                              setForceHomePts(24);
                              setForceTargetFix(fix);
                            }}
                            className="rb-pixel-btn bg-[#E8C14B] text-black py-1.5 text-[7px] rb-no-text-shadow"
                          >
                            FORCE
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-4 space-y-4">
            {completedHistory.length > 0 && (
              <WireBox
                title={`RECENT FINALS (${completedHistory.length})`}
                stageBg="#392751"
                className="bg-[#2E1A39]/90 space-y-1.5 max-h-60 overflow-y-auto"
              >
                <div className="text-[7px] text-[#38BDF8] mb-1">CLICK ANY GAME FOR BOX SCORE</div>
                {completedHistory.slice(0, 14).map((histFix) => {
                  const away = getTeamByIdForEra(histFix.awayTeamId, era, save.selectedState);
                  const home = getTeamByIdForEra(histFix.homeTeamId, era, save.selectedState);
                  return (
                    <button
                      key={`hist_${histFix.id}`}
                      type="button"
                      onClick={() => openFixtureBoxScore(histFix)}
                      className="w-full text-left border border-white/25 bg-[#1D0F26] hover:border-[#E8C14B] px-2 py-1.5 flex items-center justify-between gap-2 text-[7px] cursor-pointer"
                    >
                      <span className="text-white/60 shrink-0">W{histFix.week}</span>
                      <span className="truncate flex-1">
                        {away.shortName} <b className="text-[#E8C14B]">{histFix.awayScore}</b> @ {home.shortName} <b className="text-[#E8C14B]">{histFix.homeScore}</b>
                      </span>
                      <span className="text-[#38BDF8] shrink-0">BOX</span>
                    </button>
                  );
                })}
              </WireBox>
            )}

            <WireBox
              title="LEAGUE WIRE & NEWS"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-2.5"
            >
              {(save.newsFeed ?? []).slice(0, 6).map((item) => (
                <div key={item.id} className="border-b border-white/20 pb-2 last:border-b-0">
                  <div className="text-[8px] text-[#E8C14B]">
                    WK {item.week} · {item.headline.toUpperCase()}
                  </div>
                  <div className="text-[8px] text-white/80 mt-0.5 leading-relaxed normal-case">
                    {item.body}
                  </div>
                </div>
              ))}
            </WireBox>

            <WireBox
              title="CHAMPIONSHIP HISTORY"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-2"
            >
              {(save.history ?? []).length === 0 ? (
                <div className="text-[8px] text-white/70">
                  COMPLETE SEASON {save.seasonNumber} TO CROWN YOUR FIRST LEAGUE CHAMPION.
                </div>
              ) : (
                save.history.map((h) => (
                  <div key={`ch_${h.seasonNumber}`} className="text-[8px] flex justify-between gap-2">
                    <span className="text-[#E8C14B]">S{h.seasonNumber}</span>
                    <span className="truncate">{h.teamName.toUpperCase()}</span>
                    <span className="tabular-nums text-white/75">
                      {h.wins}-{h.losses}
                    </span>
                  </div>
                ))
              )}
            </WireBox>
          </div>
        </div>
      )}

      {/* TAB 2: PLAYOFFS BRACKET (NFL / CFP / HIGH SCHOOL) */}
      {commTab === 'PLAYOFFS' && (() => {
        const bracket = cfg.playoffBracket;
        const projectedSize =
          cfg.playoffTeams ?? (era === 'COLLEGE' ? save.cfpPlayoffTeams ?? 12 : era === 'NFL' ? 14 : 8);
        const projectedSeeds = standingsList.slice(0, projectedSize);
        const champTeam = bracket?.championTeamId
          ? getTeamByIdForEra(bracket.championTeamId, bracket.era, save.selectedState)
          : null;
        return (
          <div className="max-w-[1180px] w-full mx-auto space-y-4">
            <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] text-[#E8C14B]">
                  {era === 'NFL'
                    ? 'NFL PLAYOFFS & RETRO BOWL BRACKET'
                    : era === 'COLLEGE'
                      ? 'COLLEGE FOOTBALL PLAYOFF (CFP) BRACKET'
                      : 'STATE PLAYOFF BRACKET'}
                </div>
                <div className="text-[8px] text-white/80 mt-1">
                  FIELD: {bracket?.size ?? projectedSize} TEAMS · RE-SEED:{' '}
                  {cfg.playoffReseedEnabled !== false ? 'ON' : 'OFF'} · BYES:{' '}
                  {cfg.playoffByeEnabled !== false ? 'ON' : 'OFF'} · OT: {cfg.overtimeMode}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {!bracket ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('starrating');
                        onUpdateSave(simCommissionerFullSeason(save));
                      }}
                      className="rb-pixel-btn bg-[#2855FF] text-white px-3.5 py-2 text-[8px]"
                    >
                      SIM REGULAR SEASON
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('success');
                        const built = buildCommissionerPlayoffBracket(save);
                        onUpdateSave({
                          ...save,
                          commissionerConfig: { ...cfg, playoffBracket: built },
                        });
                      }}
                      className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-4 py-2 text-[8px] rb-no-text-shadow"
                    >
                      START PLAYOFFS NOW ▶
                    </button>
                  </>
                ) : bracket.completed ? (
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('starrating');
                      onUpdateSave(startNextCommissionerSeason(save));
                      setCommTab('WATCH_GAMES');
                    }}
                    className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-4 py-2 text-[9px] rb-no-text-shadow"
                  >
                    START SEASON {save.seasonNumber + 1} ▶
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('success');
                        onUpdateSave(advanceCommissionerPlayoffRound(save));
                      }}
                      className="rb-pixel-btn bg-[#7C3AED] text-white px-3.5 py-2 text-[8px]"
                    >
                      SIM ROUND ▶
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('starrating');
                        let curr = save;
                        for (let i = 0; i < 6; i++) {
                          if (curr.commissionerConfig?.playoffBracket?.completed) break;
                          curr = advanceCommissionerPlayoffRound(curr);
                        }
                        onUpdateSave(curr);
                      }}
                      className="rb-pixel-btn bg-[#E8C14B] text-[#0B1E46] px-3.5 py-2 text-[8px] rb-no-text-shadow"
                    >
                      SIM TO CHAMPION
                    </button>
                  </>
                )}
              </div>
            </div>

            {champTeam && bracket?.completed && (
              <div className="bg-[#183123] border-4 border-[#E8C14B] p-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_6px_0_#000]">
                <div className="flex items-center gap-3">
                  <TeamLogo team={champTeam} size="lg" />
                  <div>
                    <div className="text-[8px] text-[#4ADE80]">
                      SEASON {bracket.season} {era === 'NFL' ? 'RETRO BOWL' : era === 'COLLEGE' ? 'NATIONAL' : 'STATE'} CHAMPION
                    </div>
                    <div className="text-sm sm:text-lg text-[#E8C14B] rb-shadow">
                      {champTeam.name.toUpperCase()}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('starrating');
                    onUpdateSave(startNextCommissionerSeason(save));
                    setCommTab('WATCH_GAMES');
                  }}
                  className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-5 py-2.5 text-[9px] rb-no-text-shadow"
                >
                  OFFSEASON DRIFT &amp; SEASON {save.seasonNumber + 1} ▶
                </button>
              </div>
            )}

            {!bracket ? (
              <WireBox
                title={`PROJECTED PLAYOFF PICTURE (${projectedSeeds.length} SEEDS)`}
                stageBg="#392751"
                className="bg-[#2E1A39]/90 space-y-2.5"
              >
                <div className="text-[8px] text-white/80">
                  FINISH WEEK {save.totalWeeks} OR CLICK &quot;START PLAYOFFS NOW&quot; TO LOCK THE BRACKET.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {projectedSeeds.map((entry, idx) => (
                    <div
                      key={entry.team.id}
                      className="border-2 border-white/35 bg-[#1D0F26] px-2.5 py-2 flex items-center justify-between gap-2 text-[8px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[#E8C14B] w-5 shrink-0">#{idx + 1}</span>
                        <TeamLogo team={entry.team} size="xs" />
                        <span className="truncate">{entry.team.shortName}</span>
                      </div>
                      <span className="text-[#4ADE80] tabular-nums shrink-0">
                        {entry.row.wins}-{entry.row.losses}
                      </span>
                    </div>
                  ))}
                </div>
              </WireBox>
            ) : (
              <div className="overflow-x-auto pb-2">
                <div className="flex gap-4 min-w-[780px] items-stretch">
                  {bracket.roundNames.map((rName, rIdx) => {
                    const roundNum = rIdx + 1;
                    const rMatches = bracket.matchups.filter((m) => m.round === roundNum);
                    return (
                      <div
                        key={rName}
                        className="flex-1 min-w-[210px] bg-[#2E1A39] border-2 border-white/60 p-3 space-y-2.5 flex flex-col"
                      >
                        <div className="text-[8px] text-[#E8C14B] border-b border-white/25 pb-1.5 flex justify-between">
                          <span>{rName}</span>
                          {roundNum === bracket.currentRound && !bracket.completed && (
                            <span className="text-[#4ADE80]">LIVE</span>
                          )}
                        </div>
                        {rMatches.length === 0 ? (
                          <div className="text-[7px] text-white/45 py-6 text-center">TBD</div>
                        ) : (
                          rMatches.map((m) => {
                            const hTeam = getTeamByIdForEra(m.homeTeamId, bracket.era, save.selectedState);
                            const aTeam =
                              m.awayTeamId !== 'BYE'
                                ? getTeamByIdForEra(m.awayTeamId, bracket.era, save.selectedState)
                                : null;
                            return (
                              <div
                                key={m.id}
                                className={`border-2 p-2 space-y-1.5 text-[7px] ${
                                  m.played
                                    ? 'bg-[#1A0E24] border-white/30'
                                    : 'bg-[#392751] border-[#E8C14B]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <div className="flex items-center gap-1 min-w-0">
                                    <span className="text-white/60">#{m.homeSeed}</span>
                                    <TeamLogo team={hTeam} size="xs" />
                                    <span
                                      className={`truncate ${
                                        m.winnerTeamId === hTeam.id ? 'text-[#4ADE80]' : 'text-white'
                                      }`}
                                    >
                                      {hTeam.shortName}
                                    </span>
                                  </div>
                                  <span className="text-[#E8C14B] tabular-nums">
                                    {m.isBye ? 'BYE' : m.played ? m.homeScore : ''}
                                  </span>
                                </div>

                                {!m.isBye && aTeam && (
                                  <div className="flex items-center justify-between gap-1">
                                    <div className="flex items-center gap-1 min-w-0">
                                      <span className="text-white/60">#{m.awaySeed}</span>
                                      <TeamLogo team={aTeam} size="xs" />
                                      <span
                                        className={`truncate ${
                                          m.winnerTeamId === aTeam.id ? 'text-[#4ADE80]' : 'text-white'
                                        }`}
                                      >
                                        {aTeam.shortName}
                                      </span>
                                    </div>
                                    <span className="text-[#E8C14B] tabular-nums">
                                      {m.played ? m.awayScore : ''}
                                    </span>
                                  </div>
                                )}

                                {!m.isBye && !m.played && aTeam && (
                                  <div className="grid grid-cols-3 gap-1 pt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleLaunchWatchGame(
                                          {
                                            id: m.id,
                                            week: save.week,
                                            awayTeamId: m.awayTeamId,
                                            homeTeamId: m.homeTeamId,
                                            played: false,
                                            network: m.network || 'ESPN',
                                          },
                                          m.id
                                        )
                                      }
                                      className="col-span-2 rb-pixel-btn bg-[#39B44A] text-white py-1 text-[6px]"
                                    >
                                      WATCH ▶
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        retroAudio.play('click');
                                        setForceTargetPlayoff(m);
                                        setForceTargetFix(null);
                                        setForceAwayPts(21);
                                        setForceHomePts(24);
                                      }}
                                      className="rb-pixel-btn bg-[#E8C14B] text-black py-1 text-[6px] rb-no-text-shadow"
                                    >
                                      FORCE
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB 3: STANDINGS, STAT LEADERS & RATING CONTROLS */}
      {commTab === 'STANDINGS_STATS' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <WireBox
              title="LEAGUE STANDINGS & TEAM OVERRIDE"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="SEARCH TEAM..."
                  value={standingsSearch}
                  onChange={(e) => setStandingsSearch(e.target.value)}
                  className="flex-1 min-w-[140px] bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-white"
                />
                <select
                  value={selectedConfFilter}
                  onChange={(e) => setSelectedConfFilter(e.target.value)}
                  className="bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B]"
                >
                  {conferences.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
                <div className="grid grid-cols-12 text-[7px] text-[#E8C14B] pb-1 border-b border-white/25">
                  <span className="col-span-5">RK · TEAM</span>
                  <span className="col-span-2 text-center">W-L</span>
                  <span className="col-span-2 text-center">PF/PA</span>
                  <span className="col-span-3 text-right">OFF / DEF</span>
                </div>
                {standingsList.slice(0, 60).map((entry, idx) => (
                  <div
                    key={entry.team.id}
                    className="grid grid-cols-12 items-center text-[8px] py-1 border-b border-white/10"
                  >
                    <div className="col-span-5 flex items-center gap-1.5 min-w-0">
                      <span className="w-5 text-white/65 tabular-nums">{idx + 1}</span>
                      <TeamLogo team={entry.team} size="xs" />
                      <div className="min-w-0">
                        <div className="truncate text-white">{entry.team.name.toUpperCase()}</div>
                        <div className="text-[6px] text-white/55 truncate">
                          {era === 'NFL'
                            ? formatDivisionTitle(entry.team.conference, entry.team.division)
                            : entry.team.conference}
                        </div>
                      </div>
                    </div>
                    <div className="col-span-2 text-center tabular-nums text-[#E8C14B]">
                      {entry.row.wins}-{entry.row.losses}
                    </div>
                    <div className="col-span-2 text-center tabular-nums text-white/80 text-[7px]">
                      {entry.row.pointsFor}/{entry.row.pointsAgainst}
                    </div>
                    <div className="col-span-3 flex items-center justify-end gap-1 tabular-nums text-[7px]">
                      <button
                        type="button"
                        onClick={() => adjustTeamStrength(entry.team.id, -1, 0)}
                        className="px-1 border border-white/40 bg-[#1D0F26] cursor-pointer"
                        title="Lower Offense"
                      >
                        -
                      </button>
                      <span className="text-[#38BDF8] w-4 text-center">{entry.effOff}</span>
                      <button
                        type="button"
                        onClick={() => adjustTeamStrength(entry.team.id, 1, 0)}
                        className="px-1 border border-white/40 bg-[#1D0F26] cursor-pointer"
                        title="Boost Offense"
                      >
                        +
                      </button>
                      <span className="text-white/40">/</span>
                      <button
                        type="button"
                        onClick={() => adjustTeamStrength(entry.team.id, 0, -1)}
                        className="px-1 border border-white/40 bg-[#1D0F26] cursor-pointer"
                        title="Lower Defense"
                      >
                        -
                      </button>
                      <span className="text-[#F87171] w-4 text-center">{entry.effDef}</span>
                      <button
                        type="button"
                        onClick={() => adjustTeamStrength(entry.team.id, 0, 1)}
                        className="px-1 border border-white/40 bg-[#1D0F26] cursor-pointer"
                        title="Boost Defense"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-5">
            <WireBox
              title="LIVE STAT LEADERS (REAL PLAYERS)"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'PASS', label: 'PASS' },
                    { id: 'RUSH', label: 'RUSH' },
                    { id: 'REC', label: 'REC' },
                    { id: 'DEF', label: 'DEF' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatLeaderFilter(st.id)}
                    className={`rb-pixel-btn py-1.5 text-[8px] ${
                      statLeaderFilter === st.id
                        ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                        : 'bg-[#1D0F26] text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 max-h-[55vh] overflow-y-auto pr-1">
                {leagueStatLeaders.map((ld) => (
                  <div
                    key={`${ld.team.id}_${ld.playerName}_${ld.rank}`}
                    className="flex items-center justify-between gap-2 text-[8px] py-1 border-b border-white/15"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-4 text-[#E8C14B] tabular-nums">{ld.rank}.</span>
                      <TeamLogo team={ld.team} size="xs" />
                      <div className="min-w-0">
                        <div className="text-white truncate">{ld.playerName.toUpperCase()}</div>
                        <div className="text-[6px] text-white/60">
                          {ld.team.shortName} · {ld.pos} · {ld.games}G
                        </div>
                      </div>
                    </div>
                    <span className="tabular-nums text-[#4ADE80] text-[7px] shrink-0 text-right">
                      {ld.summary}
                    </span>
                  </div>
                ))}
              </div>
            </WireBox>
          </div>
        </div>
      )}

      {/* TAB 3: LEAGUE MEETINGS & RULE VOTING */}
      {commTab === 'LEAGUE_MEETINGS' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <WireBox
              title="OWNER & COMMISSIONER LEAGUE MEETINGS"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-4"
            >
              <div className="text-[8px] text-[#E8C14B] leading-relaxed">
                PASS RULE CHANGES BELOW. ALL VOTES APPLY IMMEDIATELY TO LEAGUE GAMES, STANDINGS &amp; PLAYOFFS.
              </div>

              {/* Quarter Length */}
              <div className="space-y-1.5 border-b border-white/20 pb-3">
                <div className="text-[8px] text-white">QUARTER LENGTH RULE</div>
                <div className="grid grid-cols-3 gap-2">
                  {([2, 2.5, 3] as const).map((ql) => (
                    <button
                      key={ql}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          `QUARTER LENGTH SET TO ${ql === 2 ? '2:00' : ql === 3 ? '3:00' : '2:30'}`,
                          `All live broadcast games updated to ${ql} minute quarters.`,
                          { quarterLength: ql }
                        )
                      }
                      className={`rb-pixel-btn py-2 text-[8px] ${
                        save.quarterLength === ql
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {ql === 2 ? '2:00' : ql === 3 ? '3:00' : '2:30'} QTRS
                    </button>
                  ))}
                </div>
              </div>

              {/* Play Clock */}
              <div className="space-y-1.5 border-b border-white/20 pb-3">
                <div className="text-[8px] text-white">PLAY CLOCK TEMPO</div>
                <div className="grid grid-cols-4 gap-2">
                  {([20, 25, 30, 0] as PlayClockSeconds[]).map((pc) => (
                    <button
                      key={pc}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          pc === 0 ? 'NO PLAY CLOCK ADOPTED' : `${pc}-SECOND PLAY CLOCK`,
                          pc === 0
                            ? 'League abolished the play clock for fast-break pacing.'
                            : `Snap clock standardized to ${pc} seconds.`,
                          { playClockSeconds: pc }
                        )
                      }
                      className={`rb-pixel-btn py-2 text-[8px] ${
                        (save.playClockSeconds ?? 25) === pc
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {pc === 0 ? 'OFF' : `${pc}S`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Playoff Rules (ALL ERAS) */}
              <div className="space-y-2 border-b border-white/20 pb-3">
                <div className="text-[8px] text-white">
                  {era === 'COLLEGE' ? 'CFP PLAYOFF BRACKET & RULES' : 'PLAYOFF BRACKET & RULES'}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {([4, 6, 8, 12, 14, 16] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          `${sz}-TEAM PLAYOFF BRACKET PASSED`,
                          `Postseason bracket updated to ${sz} qualifying teams.`,
                          era === 'COLLEGE' && ([4, 8, 12] as number[]).includes(sz)
                            ? { cfpPlayoffTeams: sz as CfpBracketSize }
                            : {},
                          { playoffTeams: sz }
                        )
                      }
                      className={`rb-pixel-btn py-2 text-[7px] ${
                        (cfg.playoffTeams ?? (era === 'NFL' ? 14 : era === 'COLLEGE' ? 12 : 8)) === sz
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {sz} TMS
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleRuleVote(
                        `PLAYOFF RE-SEEDING ${cfg.playoffReseedEnabled === false ? 'ON' : 'OFF'}`,
                        `Bracket re-seeding each round toggled.`,
                        {},
                        { playoffReseedEnabled: cfg.playoffReseedEnabled === false }
                      )
                    }
                    className={`rb-pixel-btn py-1.5 text-[7px] ${
                      cfg.playoffReseedEnabled !== false
                        ? 'bg-[#39B44A] text-white'
                        : 'bg-[#1D0F26] text-white'
                    }`}
                  >
                    RE-SEED ROUNDS: {cfg.playoffReseedEnabled !== false ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleRuleVote(
                        `FIRST-ROUND BYES ${cfg.playoffByeEnabled === false ? 'ON' : 'OFF'}`,
                        `Top seed first-round byes toggled for 6/12/14-team brackets.`,
                        {},
                        { playoffByeEnabled: cfg.playoffByeEnabled === false }
                      )
                    }
                    className={`rb-pixel-btn py-1.5 text-[7px] ${
                      cfg.playoffByeEnabled !== false
                        ? 'bg-[#39B44A] text-white'
                        : 'bg-[#1D0F26] text-white'
                    }`}
                  >
                    TOP-SEED BYES: {cfg.playoffByeEnabled !== false ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Kickoff, Touchback & Extra Point Rules */}
              <div className="space-y-2 border-b border-white/20 pb-3">
                <div className="text-[8px] text-white">KICKOFF, TOUCHBACK &amp; PAT RULES</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <span className="text-[7px] text-white/70">TOUCHBACK YARD LINE</span>
                    <div className="grid grid-cols-4 gap-1">
                      {([20, 25, 30, 35] as const).map((yd) => (
                        <button
                          key={yd}
                          type="button"
                          onClick={() =>
                            handleRuleVote(
                              `TOUCHBACK AT ${yd}-YD LINE`,
                              `Starting field position after kickoff touchbacks set to the ${yd}.`,
                              {},
                              { touchbackYardLine: yd }
                            )
                          }
                          className={`rb-pixel-btn py-1.5 text-[7px] ${
                            (cfg.touchbackYardLine ?? 25) === yd
                              ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                              : 'bg-[#1D0F26] text-white'
                          }`}
                        >
                          {yd}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[7px] text-white/70">KICKOFF FORMAT</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['DYNAMIC', 'CLASSIC', 'FAIR_CATCH'] as const).map((kf) => (
                        <button
                          key={kf}
                          type="button"
                          onClick={() =>
                            handleRuleVote(
                              `KICKOFF: ${kf.replace('_', ' ')}`,
                              `Special teams kickoff format set to ${kf.replace('_', ' ')}.`,
                              {},
                              { kickoffFormat: kf }
                            )
                          }
                          className={`rb-pixel-btn py-1.5 text-[6px] ${
                            (cfg.kickoffFormat ?? 'CLASSIC') === kf
                              ? 'bg-[#38BDF8] text-[#0B1E46] rb-no-text-shadow'
                              : 'bg-[#1D0F26] text-white'
                          }`}
                        >
                          {kf.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="space-y-1 pt-1">
                  <span className="text-[7px] text-white/70">EXTRA POINT (PAT) RULE</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([
                      { id: 'STANDARD', label: 'STANDARD XP' },
                      { id: 'LONG_XP', label: 'LONG XP' },
                      { id: 'MUST_GO_FOR_2', label: 'MUST GO FOR 2' },
                    ] as const).map((xp) => (
                      <button
                        key={xp.id}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `PAT RULE: ${xp.label}`,
                            `Post-TD conversion format updated to ${xp.label}.`,
                            {},
                            { extraPointRule: xp.id }
                          )
                        }
                        className={`rb-pixel-btn py-1.5 text-[7px] ${
                          (cfg.extraPointRule ?? 'STANDARD') === xp.id
                            ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {xp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Draft Rules */}
              <div className="space-y-2 border-b border-white/20 pb-3">
                <div className="text-[8px] text-white">DRAFT &amp; PROSPECT RULES</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {([1, 3, 5, 7] as const).map((rd) => (
                    <button
                      key={rd}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          `${rd}-ROUND DRAFT`,
                          `Annual draft length set to ${rd} rounds.`,
                          {},
                          { draftRounds: rd }
                        )
                      }
                      className={`rb-pixel-btn py-1.5 text-[7px] ${
                        (cfg.draftRounds ?? 7) === rd
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {rd} RDS
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {([
                    { id: 'WORST_FIRST', label: 'WORST 1ST' },
                    { id: 'LOTTERY', label: 'LOTTERY' },
                    { id: 'SNAKE', label: 'SNAKE' },
                    { id: 'RANDOM', label: 'RANDOM' },
                  ] as const).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          `DRAFT ORDER: ${mode.label}`,
                          `Draft pick assignment set to ${mode.label}.`,
                          {},
                          { draftOrderMode: mode.id }
                        )
                      }
                      className={`rb-pixel-btn py-1.5 text-[7px] ${
                        (cfg.draftOrderMode ?? 'WORST_FIRST') === mode.id
                          ? 'bg-[#38BDF8] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleRuleVote(
                        `PICK TRADING ${cfg.draftPickTradingEnabled === false ? 'ENABLED' : 'LOCKED'}`,
                        `Future draft pick trading toggled.`,
                        {},
                        { draftPickTradingEnabled: cfg.draftPickTradingEnabled === false }
                      )
                    }
                    className={`rb-pixel-btn py-1.5 text-[7px] ${
                      cfg.draftPickTradingEnabled !== false
                        ? 'bg-[#39B44A] text-white'
                        : 'bg-[#1D0F26] text-white'
                    }`}
                  >
                    PICK TRADING: {cfg.draftPickTradingEnabled !== false ? 'ON' : 'OFF'}
                  </button>
                  <select
                    value={cfg.draftTalentVariance ?? 'BALANCED'}
                    onChange={(e) => {
                      const val = e.target.value as 'BALANCED' | 'BOOM_BUST' | 'LOADED';
                      handleRuleVote(
                        `DRAFT CLASS: ${val.replace('_', ' ')}`,
                        `Incoming prospect talent profile tuned to ${val.replace('_', ' ')}.`,
                        {},
                        { draftTalentVariance: val }
                      );
                    }}
                    className="bg-[#1D0F26] border-2 border-white px-2 py-1 text-[7px] text-[#E8C14B]"
                  >
                    <option value="BALANCED">CLASS: BALANCED</option>
                    <option value="BOOM_BUST">CLASS: BOOM/BUST</option>
                    <option value="LOADED">CLASS: LOADED</option>
                  </select>
                </div>
              </div>

              {/* Team Strength Drift & Front Office Influence */}
              <div className="space-y-2.5 border-b border-white/20 pb-3">
                <div className="text-[8px] text-[#38BDF8]">
                  TEAM STRENGTH DRIFT &amp; FRONT OFFICE INFLUENCE
                </div>
                <label className="block space-y-1 text-[8px]">
                  <div className="flex justify-between">
                    <span className="text-white">SEMI-RANDOM STRENGTH DRIFT</span>
                    <span className="text-[#E8C14B] tabular-nums">
                      {cfg.teamStrengthDriftPct ?? 10}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    step={5}
                    value={cfg.teamStrengthDriftPct ?? 10}
                    onChange={(e) =>
                      onUpdateSave(
                        updateCommissionerRules(save, {
                          configPatch: { teamStrengthDriftPct: Number(e.target.value) },
                          ruleTitle: `STRENGTH DRIFT SET TO ${e.target.value}%`,
                          ruleSummary: `Teams shift organically between seasons.`,
                        })
                      )
                    }
                    className="w-full accent-[#E8C14B] cursor-pointer"
                  />
                </label>
                <label className="block space-y-1 text-[8px]">
                  <div className="flex justify-between">
                    <span className="text-white">FRONT OFFICE INFLUENCE</span>
                    <span className="text-[#4ADE80] tabular-nums">
                      {cfg.frontOfficeInfluencePct ?? 100}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={150}
                    step={10}
                    value={cfg.frontOfficeInfluencePct ?? 100}
                    onChange={(e) =>
                      onUpdateSave(
                        updateCommissionerRules(save, {
                          configPatch: { frontOfficeInfluencePct: Number(e.target.value) },
                          ruleTitle: `FRONT OFFICE INFLUENCE: ${e.target.value}%`,
                          ruleSummary: `Scales how heavily roster/FO ratings decide simulated games.`,
                        })
                      )
                    }
                    className="w-full accent-[#4ADE80] cursor-pointer"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('success');
                      onUpdateSave(applyRandomTeamStrengthDrift(save));
                    }}
                    className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-1.5 text-[7px]"
                  >
                    DRIFT TEAM STRENGTHS NOW
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      onUpdateSave(resetCommissionerTeamStrengths(save));
                    }}
                    className="rb-pixel-btn bg-[#4A325A] text-white px-3 py-1.5 text-[7px]"
                  >
                    RESET RATINGS
                  </button>
                </div>
              </div>

              {/* Overtime Format & Point Spreads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-white/20 pb-3">
                <div className="space-y-1.5">
                  <div className="text-[8px] text-white">OVERTIME FORMAT</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['NFL', 'COLLEGE', 'SHOOTOUT'] as const).map((ot) => (
                      <button
                        key={ot}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `${ot} OVERTIME FORMAT`,
                            `League adopted ${ot === 'SHOOTOUT' ? 'wild shootout OT (+7/+6 bursts)' : ot === 'COLLEGE' ? 'college alternating shootout' : 'NFL guaranteed possession'} OT rules.`,
                            {},
                            { overtimeMode: ot }
                          )
                        }
                        className={`rb-pixel-btn py-2 text-[7px] ${
                          cfg.overtimeMode === ot
                            ? 'bg-[#38BDF8] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {ot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[8px] text-white">POINT SPREADS &amp; ODDS</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([true, false] as const).map((enabled) => (
                      <button
                        key={String(enabled)}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `POINT SPREADS ${enabled ? 'ENABLED' : 'DISABLED'}`,
                            enabled
                              ? 'Matchup pregame spreads enabled on broadcast cards.'
                              : 'Pregame point spreads hidden league-wide.',
                            { useMaxPrepsSpreads: enabled },
                            { pointSpreadsEnabled: enabled }
                          )
                        }
                        className={`rb-pixel-btn py-2 text-[8px] ${
                          cfg.pointSpreadsEnabled === enabled
                            ? 'bg-[#39B44A] text-white'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Weather & Injury Frequency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-white/20 pb-3">
                <div className="space-y-1.5">
                  <div className="text-[8px] text-white">WEATHER FREQUENCY</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['LOW', 'NORMAL', 'HIGH'] as const).map((wr) => (
                      <button
                        key={wr}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `WEATHER RATE: ${wr}`,
                            `Stadium weather volatility tuned to ${wr}.`,
                            { weatherEnabled: wr !== 'LOW' },
                            { weatherRate: wr }
                          )
                        }
                        className={`rb-pixel-btn py-1.5 text-[7px] ${
                          cfg.weatherRate === wr
                            ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {wr}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[8px] text-white">INJURY / SAFETY PROTOCOL</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['LOW', 'NORMAL', 'HIGH'] as const).map((ir) => (
                      <button
                        key={ir}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `INJURY RATE: ${ir}`,
                            `Player health & targeting enforcement set to ${ir}.`,
                            {},
                            { injuryRate: ir }
                          )
                        }
                        className={`rb-pixel-btn py-1.5 text-[7px] ${
                          cfg.injuryRate === ir
                            ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {ir}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cap / NIL Scaling */}
              <div className="space-y-1.5 border-b border-white/20 pb-3">
                <div className="text-[8px] text-white">
                  {era === 'NFL' ? 'SALARY CAP MULTIPLIER' : era === 'COLLEGE' ? 'NIL BUDGET MULTIPLIER' : 'PROGRAM BUDGET'}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[0.85, 1.0, 1.25, 1.5].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          `FINANCE CAP SET TO ${mult}X`,
                          `Approved ${mult}x league-wide spending cap scale.`,
                          {},
                          { capMultiplier: mult }
                        )
                      }
                      className={`rb-pixel-btn py-2 text-[8px] ${
                        cfg.capMultiplier === mult
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {mult}X
                    </button>
                  ))}
                </div>
              </div>

              {/* Sandbox Experiment Controls: Scoring Boost, Upset Chaos, Salary Cap / Portal */}
              <div className="space-y-3 pt-1">
                <div className="text-[8px] text-[#38BDF8]">SANDBOX EXPERIMENT SLIDERS</div>

                <label className="block space-y-1 text-[8px]">
                  <div className="flex justify-between">
                    <span className="text-white">OFFENSIVE SCORING BOOST</span>
                    <span className="text-[#E8C14B] tabular-nums">
                      {(cfg.scoringBoostPct ?? 0) >= 0 ? `+${cfg.scoringBoostPct ?? 0}%` : `${cfg.scoringBoostPct}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={50}
                    step={5}
                    value={cfg.scoringBoostPct ?? 0}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      onUpdateSave(
                        updateCommissionerRules(save, {
                          configPatch: { scoringBoostPct: v },
                          ruleTitle: `SCORING BOOST ${v >= 0 ? `+${v}%` : `${v}%`}`,
                          ruleSummary: `All simulated scores and box score yardage tuned by ${v >= 0 ? `+${v}%` : `${v}%`}.`,
                        })
                      );
                    }}
                    className="w-full accent-[#E8C14B] cursor-pointer"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="text-[8px] text-white">UPSET / PARITY CHAOS</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['LOW', 'NORMAL', 'CHAOS'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() =>
                            handleRuleVote(
                              `PARITY LEVEL: ${lvl}`,
                              lvl === 'CHAOS'
                                ? 'Wild upsets activated — anyone can beat anyone.'
                                : `League parity variance set to ${lvl}.`,
                              {},
                              { upsetChaosLevel: lvl }
                            )
                          }
                          className={`rb-pixel-btn py-1.5 text-[7px] ${
                            (cfg.upsetChaosLevel ?? 'NORMAL') === lvl
                              ? 'bg-[#C82323] text-white'
                              : 'bg-[#1D0F26] text-white'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[8px] text-white">
                      {era === 'COLLEGE' ? 'TRANSFER PORTAL' : 'HARD SALARY CAP'}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([true, false] as const).map((on) => (
                        <button
                          key={String(on)}
                          type="button"
                          onClick={() =>
                            handleRuleVote(
                              era === 'COLLEGE'
                                ? `TRANSFER PORTAL ${on ? 'OPEN' : 'FROZEN'}`
                                : `SALARY CAP ${on ? 'ENABLED' : 'ABOLISHED'}`,
                              era === 'COLLEGE'
                                ? `College transfer portal rules ${on ? 'active' : 'disabled'}.`
                                : on
                                  ? 'Salary cap parity enforced across franchises.'
                                  : 'No salary cap — powerhouse teams dominate wider.',
                              {},
                              era === 'COLLEGE' ? { transferPortalEnabled: on } : { salaryCapEnabled: on }
                            )
                          }
                          className={`rb-pixel-btn py-1.5 text-[7px] ${
                            (era === 'COLLEGE'
                              ? (cfg.transferPortalEnabled ?? true)
                              : (cfg.salaryCapEnabled ?? true)) === on
                              ? 'bg-[#39B44A] text-white'
                              : 'bg-[#1D0F26] text-white'
                          }`}
                        >
                          {on ? 'ON' : 'OFF'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Bring Up New Rule Proposal Box */}
            <WireBox
              title="BRING UP NEW RULE (VOTE OR FORCE)"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="text-[7px] text-white/80">
                PICK A PRESET OR TYPE ANY CUSTOM RULE. HOLD A REALISTIC TEAM-BY-TEAM VOTE OR FORCE BY DECREE.
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RULE_PRESETS.map((p) => (
                  <button
                    key={p.title}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setPropCategory(p.category);
                      setPropTitle(p.title);
                      setPropDesc(p.description);
                      setPropPendingConfig(p.configPatch);
                      setPropPendingSave(p.savePatch);
                    }}
                    className="px-2 py-1 border border-[#38BDF8]/60 bg-[#1D0F26] text-[#38BDF8] text-[6px] hover:border-[#E8C14B]"
                  >
                    {p.title.slice(0, 22)}
                  </button>
                ))}
              </div>
              <select
                value={propCategory}
                onChange={(e) => setPropCategory(e.target.value as CommissionerRuleCategory)}
                className="w-full bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B]"
              >
                <option value="KICKOFF">CATEGORY: KICKOFF / TOUCHBACK</option>
                <option value="PLAYOFFS">CATEGORY: PLAYOFFS</option>
                <option value="DRAFT">CATEGORY: DRAFT</option>
                <option value="STRENGTH">CATEGORY: TEAM STRENGTH / PARITY</option>
                <option value="FRONT_OFFICE">CATEGORY: FRONT OFFICE / CAP</option>
                <option value="SCORING">CATEGORY: SCORING / PAT</option>
                <option value="CUSTOM">CATEGORY: CUSTOM RULE</option>
              </select>
              <input
                type="text"
                maxLength={56}
                placeholder="RULE TITLE (E.G. 4TH DOWN OVERTIME)"
                value={propTitle}
                onChange={(e) => {
                  setPropTitle(e.target.value);
                  setPropPendingConfig(undefined);
                  setPropPendingSave(undefined);
                }}
                className="w-full bg-[#1D0F26] border-2 border-white px-2.5 py-2 text-[8px] text-white"
              />
              <textarea
                rows={2}
                maxLength={180}
                placeholder="DESCRIPTION OF HOW THIS RULE AFFECTS THE LEAGUE..."
                value={propDesc}
                onChange={(e) => setPropDesc(e.target.value)}
                className="w-full bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-white resize-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!propTitle.trim()}
                  onClick={() => {
                    const res = voteOnCommissionerRule(save, {
                      category: propCategory,
                      title: propTitle,
                      description: propDesc,
                      configPatch: propPendingConfig,
                      savePatch: propPendingSave,
                    });
                    onUpdateSave(res.save);
                    setLastVoteBanner(res.proposal);
                    setExpandedProposalId(res.proposal.id);
                    retroAudio.play(res.proposal.status === 'PASSED' ? 'success' : 'error');
                    setPropTitle('');
                    setPropDesc('');
                    setPropPendingConfig(undefined);
                    setPropPendingSave(undefined);
                  }}
                  className="rb-pixel-btn bg-[#2855FF] text-white py-2 text-[8px] disabled:opacity-45"
                >
                  HOLD OWNER VOTE
                </button>
                <button
                  type="button"
                  disabled={!propTitle.trim()}
                  onClick={() => {
                    const res = forceCommissionerRule(save, {
                      category: propCategory,
                      title: propTitle,
                      description: propDesc,
                      configPatch: propPendingConfig,
                      savePatch: propPendingSave,
                    });
                    onUpdateSave(res.save);
                    setLastVoteBanner(res.proposal);
                    retroAudio.play('success');
                    setPropTitle('');
                    setPropDesc('');
                    setPropPendingConfig(undefined);
                    setPropPendingSave(undefined);
                  }}
                  className="rb-pixel-btn bg-[#C82323] text-white py-2 text-[8px] disabled:opacity-45"
                >
                  FORCE RULE
                </button>
              </div>
              {lastVoteBanner && (
                <div
                  className={`border-2 p-2 text-[7px] ${
                    lastVoteBanner.status === 'REJECTED'
                      ? 'border-red-400 bg-[#2E131B] text-red-200'
                      : 'border-[#4ADE80] bg-[#122B1E] text-[#4ADE80]'
                  }`}
                >
                  {lastVoteBanner.status}: {lastVoteBanner.title} ({lastVoteBanner.yesVotes}-
                  {lastVoteBanner.noVotes}
                  {!lastVoteBanner.forced ? `, NEED ${lastVoteBanner.requiredVotes}` : ' · DECREE'})
                </div>
              )}
            </WireBox>

            {/* Rule Vote Ballots History */}
            {(cfg.ruleProposals ?? []).length > 0 && (
              <WireBox
                title="RECENT PROPOSALS & OWNER BALLOTS"
                stageBg="#392751"
                className="bg-[#2E1A39]/90 space-y-2 max-h-64 overflow-y-auto"
              >
                {(cfg.ruleProposals ?? []).map((pr) => (
                  <div key={pr.id} className="border-2 border-white/25 bg-[#1D0F26] p-2 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[7px]">
                      <span
                        className={
                          pr.status === 'PASSED'
                            ? 'text-[#4ADE80]'
                            : pr.status === 'FORCED'
                              ? 'text-[#E8C14B]'
                              : 'text-red-400'
                        }
                      >
                        {pr.status} · {pr.title}
                      </span>
                      <span className="tabular-nums text-white/75 shrink-0">
                        {pr.yesVotes}-{pr.noVotes}
                      </span>
                    </div>
                    {pr.ballots.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProposalId(expandedProposalId === pr.id ? null : pr.id)
                        }
                        className="text-[6px] text-[#38BDF8] hover:underline"
                      >
                        {expandedProposalId === pr.id ? 'HIDE BALLOTS ▲' : 'VIEW OWNER BALLOTS ▼'}
                      </button>
                    )}
                    {expandedProposalId === pr.id && pr.ballots.length > 0 && (
                      <div className="grid grid-cols-2 gap-1 pt-1 max-h-36 overflow-y-auto">
                        {pr.ballots.map((b) => (
                          <div
                            key={`${pr.id}_${b.teamId}`}
                            className="text-[6px] flex justify-between border border-white/15 px-1.5 py-0.5"
                            title={b.reason}
                          >
                            <span className="truncate">{b.teamShortName}</span>
                            <span className={b.vote === 'YES' ? 'text-[#4ADE80]' : 'text-red-400'}>
                              {b.vote}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </WireBox>
            )}

            <WireBox
              title="MEETING MINUTES & PASSED RULES"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-2.5 max-h-[50vh] overflow-y-auto"
            >
              {(cfg.rulesLog ?? []).map((r) => (
                <div key={r.id} className="border-2 border-white/25 bg-[#1D0F26] p-2.5 space-y-1">
                  <div className="text-[8px] text-[#E8C14B]">
                    S{r.season} WK {r.week} · {r.title}
                  </div>
                  <div className="text-[8px] text-white/85 normal-case leading-relaxed">
                    {r.summary}
                  </div>
                </div>
              ))}
            </WireBox>
          </div>
        </div>
      )}
      {/* BOX SCORE MODAL */}
      {selectedBoxScoreFix && selectedBoxScoreFix.boxScore && (() => {
        const bs = selectedBoxScoreFix.boxScore!;
        const awayT = getTeamByIdForEra(selectedBoxScoreFix.awayTeamId, era, save.selectedState);
        const homeT = getTeamByIdForEra(selectedBoxScoreFix.homeTeamId, era, save.selectedState);
        return (
          <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-2 sm:p-4 select-none">
            <div className="w-full max-w-4xl max-h-[90vh] bg-[#24132E] border-4 border-[#E8C14B] shadow-[0_10px_0_#000] flex flex-col overflow-hidden">
              <div className="bg-[#180C20] border-b-2 border-[#715586] px-4 py-3 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-3">
                  <TeamLogo team={awayT} size="xs" />
                  <span className="text-xs sm:text-sm text-[#E8C14B] rb-shadow">
                    {awayT.shortName} {selectedBoxScoreFix.awayScore} — {homeT.shortName} {selectedBoxScoreFix.homeScore}
                  </span>
                  <TeamLogo team={homeT} size="xs" />
                  <span className="text-[7px] text-[#4ADE80]">WK {selectedBoxScoreFix.week} FINAL</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBoxScoreFix(null)}
                  className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1.5 text-[8px]"
                >
                  CLOSE
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-4">
                {/* Linescore */}
                <div className="border-2 border-white/40 bg-[#1A0E24] p-2.5 overflow-x-auto">
                  <table className="w-full text-[8px] tabular-nums">
                    <thead>
                      <tr className="text-[#E8C14B] border-b border-white/20">
                        <th className="text-left py-1">TEAM</th>
                        <th className="text-center py-1">Q1</th>
                        <th className="text-center py-1">Q2</th>
                        <th className="text-center py-1">Q3</th>
                        <th className="text-center py-1">Q4</th>
                        <th className="text-center py-1">TOT</th>
                        <th className="text-center py-1">YDS</th>
                        <th className="text-center py-1">TO</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-white/10">
                        <td className="py-1.5 flex items-center gap-1.5"><TeamLogo team={awayT} size="xs" />{awayT.name.toUpperCase()}</td>
                        {bs.awayQuarters.map((q, i) => <td key={i} className="text-center">{q}</td>)}
                        <td className="text-center text-[#E8C14B] font-bold">{selectedBoxScoreFix.awayScore}</td>
                        <td className="text-center text-[#38BDF8]">{bs.awayTotalYds}</td>
                        <td className="text-center text-[#F87171]">{bs.awayTurnovers}</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 flex items-center gap-1.5"><TeamLogo team={homeT} size="xs" />{homeT.name.toUpperCase()}</td>
                        {bs.homeQuarters.map((q, i) => <td key={i} className="text-center">{q}</td>)}
                        <td className="text-center text-[#E8C14B] font-bold">{selectedBoxScoreFix.homeScore}</td>
                        <td className="text-center text-[#38BDF8]">{bs.homeTotalYds}</td>
                        <td className="text-center text-[#F87171]">{bs.homeTurnovers}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* MVP Banner */}
                <div className="border-2 border-[#4ADE80] bg-[#10261A] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[8px]">
                  <span className="text-[#4ADE80]">PLAYER OF THE GAME: <b className="text-white">{bs.mvpName.toUpperCase()}</b></span>
                  <span className="text-[#E8C14B] tabular-nums">{bs.mvpLine}</span>
                </div>

                {/* Team Box Lines */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {([
                    { team: awayT, players: bs.awayPlayers },
                    { team: homeT, players: bs.homePlayers },
                  ]).map(({ team, players }) => (
                    <div key={team.id} className="border-2 border-white/30 bg-[#1D0F26] p-2.5 space-y-1.5">
                      <div className="flex items-center gap-2 text-[8px] text-[#E8C14B] border-b border-white/20 pb-1">
                        <TeamLogo team={team} size="xs" />
                        <span>{team.name.toUpperCase()} STATS</span>
                      </div>
                      {players.map((p) => (
                        <div key={p.id} className="flex items-center justify-between gap-2 text-[7px] py-0.5 border-b border-white/10 last:border-b-0">
                          <span className="text-white truncate">
                            <b className="text-[#38BDF8] mr-1">{p.position}</b>
                            {p.name.toUpperCase()}
                          </span>
                          <span className="text-[#4ADE80] tabular-nums shrink-0 text-right">
                            {p.position === 'QB'
                              ? `${p.passComp}/${p.passAtt} ${p.passYds}Y ${p.passTd}TD ${p.passInt}I`
                              : p.position === 'RB'
                                ? `${p.rushAtt}C ${p.rushYds}Y ${p.rushTd}TD`
                                : p.position === 'WR' || p.position === 'TE'
                                  ? `${p.rec}R ${p.recYds}Y ${p.recTd}TD`
                                  : `${p.tackles || 0}T ${p.sacks || 0}S ${p.defInt || 0}I`}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Scoring Log */}
                <div className="border-2 border-white/25 bg-[#1A0E24] p-2.5 space-y-1">
                  <div className="text-[8px] text-[#E8C14B] pb-1 border-b border-white/15">SCORING LOG</div>
                  {bs.scoringLog.map((line, i) => (
                    <div key={i} className="text-[7px] text-white/85 normal-case leading-relaxed">
                      • {line}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* FORCE SCORE MODAL (REGULAR SEASON OR PLAYOFFS) */}
      {(forceTargetFix || forceTargetPlayoff) && (() => {
        const awayId = forceTargetPlayoff ? forceTargetPlayoff.awayTeamId : forceTargetFix!.awayTeamId;
        const homeId = forceTargetPlayoff ? forceTargetPlayoff.homeTeamId : forceTargetFix!.homeTeamId;
        const awayT = getTeamByIdForEra(awayId, era, save.selectedState);
        const homeT = getTeamByIdForEra(homeId, era, save.selectedState);
        return (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 select-none">
            <div className="w-full max-w-md bg-[#24132E] border-4 border-[#E8C14B] p-4 space-y-4 shadow-[0_8px_0_#000]">
              <div className="text-xs text-[#E8C14B] rb-shadow">
                {forceTargetPlayoff ? 'PLAYOFF RULING: SET SCORE' : 'COMMISSIONER RULING: SET SCORE'}
              </div>
              <div className="grid grid-cols-2 gap-3 text-[8px]">
                <label className="space-y-1 block">
                  <div className="flex items-center gap-1.5"><TeamLogo team={awayT} size="xs" /><span>{awayT.shortName}</span></div>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={forceAwayPts}
                    onChange={(e) => setForceAwayPts(Number(e.target.value))}
                    className="w-full bg-[#1D0F26] border-2 border-white px-2 py-2 text-center text-sm text-[#E8C14B]"
                  />
                </label>
                <label className="space-y-1 block">
                  <div className="flex items-center gap-1.5"><TeamLogo team={homeT} size="xs" /><span>{homeT.shortName}</span></div>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={forceHomePts}
                    onChange={(e) => setForceHomePts(Number(e.target.value))}
                    className="w-full bg-[#1D0F26] border-2 border-white px-2 py-2 text-center text-sm text-[#E8C14B]"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForceTargetFix(null);
                    setForceTargetPlayoff(null);
                  }}
                  className="rb-pixel-btn bg-[#4A325A] text-white px-4 py-2 text-[8px]"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('success');
                    if (forceTargetPlayoff) {
                      onUpdateSave(
                        recordCommissionerPlayoffMatchResult(
                          save,
                          forceTargetPlayoff.id,
                          forceAwayPts,
                          forceHomePts
                        )
                      );
                    } else if (forceTargetFix) {
                      onUpdateSave(
                        forceCommissionerGameOutcome(save, forceTargetFix.id, forceAwayPts, forceHomePts)
                      );
                    }
                    setForceTargetFix(null);
                    setForceTargetPlayoff(null);
                  }}
                  className="rb-pixel-btn bg-[#39B44A] text-white px-4 py-2 text-[8px]"
                >
                  FINALIZE &amp; UPDATE STATS
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
