import React, { useMemo, useState } from 'react';
import {
  BroadcastNetwork,
  CareerSave,
  CfpBracketSize,
  CommissionerFixture,
  CommissionerPlayoffMatchup,
  CommissionerRuleCategory,
  CommissionerRuleProposal,
  CommissionerRuleStrategyPlan,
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
  actOnCommissionerTrade,
  advanceCommissionerPlayoffRound,
  advanceCommissionerWeek,
  applyRandomTeamStrengthDrift,
  buildCommissionerPlayoffBracket,
  calcCommissionerMediaDealM,
  clearCommissionerOnFieldRules,
  COMMISH_TIMESLOTS_BY_ERA,
  ensureCommissionerRosters,
  enterCommissionerOffseason,
  forceCommissionerGameOutcome,
  forceCommissionerRule,
  formatNetworkLabel,
  generateCommissionerBoxScore,
  generateCommissionerFreeAgents,
  generateCommissionerTradeRumors,
  generateCommissionerWeekChatter,
  generateCommissionerWeekFixtures,
  getCommissionerActiveTvPartners,
  getCommissionerConferenceSeeding,
  getCommissionerDraftLotteryPreview,
  getCommissionerNetworksForEra,
  getCommissionerSlotForNetwork,
  parseCommissionerRuleEffect,
  proposeCustomCommissionerTrade,
  recordCommissionerLiveGame,
  recordCommissionerPlayoffMatchResult,
  repealCommissionerRule,
  resetCommissionerRulesToDefault,
  resetCommissionerTeamStrengths,
  resolveCommissionerDecision,
  runCommissionerDraft,
  runCommissionerDraftLottery,
  sanitizeCommissionerFixtureNetwork,
  setCommissionerLotteryWeightingMode,
  setCommissionerTeamLotteryOdds,
  signCommissionerFreeAgent,
  simCommissionerFreeAgencyWave,
  simCommissionerFullSeason,
  simCommissionerSingleGame,
  simCommissionerSinglePlayoffMatch,
  simCommissionerWeeks,
  sortCommissionerFixturesByTime,
  startNextCommissionerSeason,
  toggleCommissionerTvPartner,
  updateCommissionerFixtureSchedule,
  updateCommissionerRules,
  voteOnCommissionerRule,
} from '../../engine/careerEngine';
import { getCommissionerLegacySummary } from '../../engine/legacyHelper';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { GamecastModal } from '../game/GamecastModal';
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

type CommTab =
  | 'WATCH_GAMES'
  | 'PLAYOFFS'
  | 'TRANSACTIONS'
  | 'WIRE_DECISIONS'
  | 'STANDINGS_STATS'
  | 'ROSTERS'
  | 'LEAGUE_MEETINGS'
  | 'LEGACY';

const RULE_PRESETS: Array<{
  category: CommissionerRuleCategory;
  title: string;
  description: string;
  configPatch?: Partial<NonNullable<CareerSave['commissionerConfig']>>;
  savePatch?: Partial<CareerSave>;
}> = [
  {
    category: 'CUSTOM',
    title: 'EVERY PLAY IS 4TH & 6 — SHORT IS TURNOVER ON DOWNS',
    description: 'Every snap is 4th & 6 with no punts. Come up short and it is a turnover on downs.',
    configPatch: {
      onFieldRules: {
        forceDown: 4,
        forceYardsToGo: 6,
        retryOnFail: false,
        noPunts: true,
        summaryLabels: ['EVERY PLAY 4TH & 6', 'TURNOVER ON DOWNS', 'NO PUNTS'],
      },
    },
  },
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
  const [standingsViewMode, setStandingsViewMode] = useState<
    'DIVISION' | 'CONFERENCE' | 'WILD_CARD' | 'LEAGUE'
  >(() => (save.era === 'COLLEGE' || save.era === 'HIGH_SCHOOL' ? 'CONFERENCE' : 'DIVISION'));
  const [statLeaderFilter, setStatLeaderFilter] = useState<'PASS' | 'RUSH' | 'REC' | 'DEF'>('PASS');
  const [rosterSubTab, setRosterSubTab] = useState<'ROSTERS' | 'INJURIES' | 'PROGRESSION' | 'RETIREMENTS'>('ROSTERS');
  const [rosterTeamId, setRosterTeamId] = useState<string>(save.teamId);
  const [progFilter, setProgFilter] = useState<'ALL' | 'BREAKOUT' | 'BUST' | 'DECLINE'>('ALL');
  const [selectedBoxScoreFix, setSelectedBoxScoreFix] = useState<CommissionerFixture | null>(null);
  const [forceTargetFix, setForceTargetFix] = useState<CommissionerFixture | null>(null);
  const [forceTargetPlayoff, setForceTargetPlayoff] = useState<CommissionerPlayoffMatchup | null>(null);
  const [forceAwayPts, setForceAwayPts] = useState<number>(24);
  const [forceHomePts, setForceHomePts] = useState<number>(27);
  const [liveWatch, setLiveWatch] = useState<{
    fixture: CommissionerFixture;
    snapshot: RetroBowlSaveSnapshot;
    playoffMatchId?: string;
    openRef?: boolean;
  } | null>(null);
  const [gamecastTarget, setGamecastTarget] = useState<{
    fixture: CommissionerFixture;
    playoffMatchId?: string;
  } | null>(null);
  const [lastSimFinalBanner, setLastSimFinalBanner] = useState<{
    fixture: CommissionerFixture;
    headline: string;
  } | null>(null);
  const [flexFix, setFlexFix] = useState<CommissionerFixture | null>(null);
  const [preferredNetwork, setPreferredNetwork] = useState<BroadcastNetwork>(
    save.preferredNetwork || 'ESPN'
  );
  // Bring Up New Rule state
  const [propCategory, setPropCategory] = useState<CommissionerRuleCategory>('KICKOFF');
  const [propTitle, setPropTitle] = useState('');
  const [propDesc, setPropDesc] = useState('');
  const [propPendingConfig, setPropPendingConfig] = useState<Partial<NonNullable<CareerSave['commissionerConfig']>> | undefined>(undefined);
  const [propPendingSave, setPropPendingSave] = useState<Partial<CareerSave> | undefined>(undefined);
  const [aiRuleLoading, setAiRuleLoading] = useState(false);
  const [aiRuleStatus, setAiRuleStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [faTargetTeams, setFaTargetTeams] = useState<Record<string, string>>({});
  const [customTradeTeamA, setCustomTradeTeamA] = useState<string>('');
  const [customTradeTeamB, setCustomTradeTeamB] = useState<string>('');
  const [customTradeGivesA, setCustomTradeGivesA] = useState<string>('STAR WR + 3RD RD PICK');
  const [customTradeGivesB, setCustomTradeGivesB] = useState<string>('1ST RD PICK');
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
  const fixtures = useMemo(
    () => sortCommissionerFixturesByTime(save.commissionerFixtures ?? [], era),
    [save.commissionerFixtures, era]
  );
  const completedHistory = cfg.completedFixturesHistory ?? [];
  const legacySummary = useMemo(() => getCommissionerLegacySummary(save), [save]);
  const draftPreview = useMemo(() => getCommissionerDraftLotteryPreview(save), [save]);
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
      cfg.scoringBoostPct ?? 0,
      {
        away: overrides[fix.awayTeamId],
        home: overrides[fix.homeTeamId],
      }
    );
    setSelectedBoxScoreFix({ ...fix, boxScore: synth });
  };

  const handleLaunchWatchGame = (
    fixture: CommissionerFixture,
    playoffMatchId?: string,
    openRef = false
  ) => {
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
      playBothSides: true,
      customField,
      customRatingsA: overrides[homeTeam.id],
      customRatingsB: overrides[awayTeam.id],
      onFieldRules: cfg.onFieldRules,
    });
    if (fixture.network) {
      setPreferredNetwork(fixture.network);
    }
    setGamecastTarget(null);
    setLiveWatch({
      fixture,
      snapshot: prep.snapshot,
      playoffMatchId,
      openRef,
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
        playBothSides={true}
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
        initialSidelineWatch={false}
        refModeEnabled={true}
        initialRefOpen={Boolean(liveWatch.openRef)}
        activeDecreeLabel={
          cfg.onFieldRules?.forceDown
            ? `${cfg.onFieldRules.forceDown}TH & ${cfg.onFieldRules.forceYardsToGo ?? 10}${cfg.onFieldRules.retryOnFail ? ' · RETRY' : ''}`
            : cfg.onFieldRules?.maxDowns
              ? `${cfg.onFieldRules.maxDowns} DOWNS ONLY`
              : cfg.onFieldRules?.playStyleBan === 'NO_PASS'
                ? 'RUN ONLY'
                : cfg.onFieldRules?.playStyleBan === 'NO_RUSH'
                  ? 'PASS ONLY'
                  : cfg.onFieldRules?.noTurnovers
                    ? 'NO TURNOVERS'
                    : cfg.onFieldRules?.mercyRuleDiff
                      ? `MERCY ${cfg.onFieldRules.mercyRuleDiff}+`
                      : cfg.onFieldRules?.noPunts
                        ? 'NO PUNTS'
                        : undefined
        }
        onSyncCompletedMatch={(homePts, awayPts) => {
          const updated = liveWatch.playoffMatchId
            ? recordCommissionerPlayoffMatchResult(save, liveWatch.playoffMatchId, awayPts, homePts, {
                wasReffed: Boolean(liveWatch.openRef),
              })
            : recordCommissionerLiveGame(save, liveWatch.fixture.id, awayPts, homePts, {
                wasReffed: Boolean(liveWatch.openRef),
              });
          onUpdateSave(updated);
          if (!liveWatch.playoffMatchId) {
            const finalized = (updated.commissionerFixtures ?? []).find(
              (f) => f.id === liveWatch.fixture.id
            );
            if (finalized) {
              setLastSimFinalBanner({
                fixture: finalized,
                headline: `FINAL: ${awayTeam.shortName} ${awayPts}, ${homeTeam.shortName} ${homePts} (STATS UPDATED)`,
              });
            }
          }
          setLiveWatch(null);
        }}
        onAbort={() => setLiveWatch(null)}
      />
    );
  }

  const handleAiTranslateRule = async (): Promise<{
    ok: boolean;
    configPatch?: Partial<NonNullable<CareerSave['commissionerConfig']>>;
    savePatch?: Partial<CareerSave>;
    category?: CommissionerRuleCategory;
    ruleTitle?: string;
    engineNote?: string;
    strategyPlan?: CommissionerRuleStrategyPlan;
  }> => {
    const rawTitle = propTitle.trim();
    const rawDesc = propDesc.trim();
    const text = [rawTitle, rawDesc].filter(Boolean).join(' — ');
    if (!text) return { ok: false };
    setAiRuleLoading(true);
    setAiRuleStatus(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const resp = await fetch('/api/commissioner/parse-rule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          title: rawTitle,
          description: rawDesc,
          ruleText: text,
          category: propCategory,
          era,
        }),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok) {
        setAiRuleStatus({
          kind: 'err',
          text: data?.error || `AI RULE TRANSLATOR UNAVAILABLE (${resp.status}).`,
        });
        return { ok: false };
      }
      const nextConfig: Partial<NonNullable<CareerSave['commissionerConfig']>> = {
        ...(data.configPatch ?? {}),
      };
      if (data.onFieldRules && Object.keys(data.onFieldRules).length > 0) {
        nextConfig.onFieldRules = {
          ...(propPendingConfig?.onFieldRules ?? {}),
          ...data.onFieldRules,
        };
      }
      const resolvedConfig = Object.keys(nextConfig).length > 0 ? nextConfig : undefined;
      const resolvedSave =
        data.savePatch && Object.keys(data.savePatch).length > 0 ? data.savePatch : undefined;
      const resolvedTitle = data.ruleTitle ? String(data.ruleTitle).slice(0, 56) : undefined;
      const resolvedNote = data.engineNote ? String(data.engineNote).slice(0, 180) : undefined;
      const resolvedCat =
        typeof data.category === 'string'
          ? (data.category as CommissionerRuleCategory)
          : propCategory;
      const resolvedPlan =
        data.strategyPlan && typeof data.strategyPlan === 'object'
          ? (data.strategyPlan as CommissionerRuleStrategyPlan)
          : undefined;

      return {
        ok: true,
        configPatch: resolvedConfig,
        savePatch: resolvedSave,
        category: resolvedCat,
        ruleTitle: resolvedTitle,
        engineNote: resolvedNote,
        strategyPlan: resolvedPlan,
      };
    } catch (err) {
      const timedOut = err instanceof Error && err.name === 'AbortError';
      setAiRuleStatus({
        kind: 'err',
        text: timedOut
          ? 'AI RULE TRANSLATOR TIMED OUT. APPLIED BUILT-IN RULE PARSER INSTEAD.'
          : 'COULD NOT REACH AI RULE TRANSLATOR. APPLIED BUILT-IN RULE PARSER INSTEAD.',
      });
      return { ok: false };
    } finally {
      window.clearTimeout(timeoutId);
      setAiRuleLoading(false);
    }
  };

  const handleSubmitRuleProposal = async (mode: 'VOTE' | 'FORCE') => {
    const rawTitle = propTitle.trim();
    const rawDesc = propDesc.trim();
    if (!rawTitle && !rawDesc) return;

    let finalConfig = propPendingConfig;
    let finalSave = propPendingSave;
    let finalCat = propCategory;
    let finalTitle = rawTitle || rawDesc.slice(0, 56);
    let finalDesc = rawDesc;
    let finalStrategyPlan: CommissionerRuleStrategyPlan | undefined;

    const alreadyMapped =
      Boolean(finalConfig && Object.keys(finalConfig).length > 0) ||
      Boolean(finalSave && Object.keys(finalSave).length > 0);

    let translationFailed = false;
    try {
      if (!alreadyMapped) {
        const translated = await handleAiTranslateRule();
        if (translated.ok) {
          finalConfig = translated.configPatch;
          finalSave = translated.savePatch;
          finalStrategyPlan = translated.strategyPlan;
          if (translated.category) finalCat = translated.category;
          if (!rawTitle && translated.ruleTitle) finalTitle = translated.ruleTitle;
          if (!rawDesc && translated.engineNote) finalDesc = translated.engineNote;
        } else {
          translationFailed = true;
        }
      }

      const res =
        mode === 'VOTE'
          ? voteOnCommissionerRule(save, {
              category: finalCat,
              title: finalTitle,
              description: finalDesc,
              configPatch: finalConfig,
              savePatch: finalSave,
              strategyPlan: finalStrategyPlan,
            })
          : forceCommissionerRule(save, {
              category: finalCat,
              title: finalTitle,
              description: finalDesc,
              configPatch: finalConfig,
              savePatch: finalSave,
              strategyPlan: finalStrategyPlan,
            });

      onUpdateSave(res.save);
      setLastVoteBanner(res.proposal);
      if (mode === 'VOTE') {
        setExpandedProposalId(res.proposal.id);
        retroAudio.play(res.proposal.status === 'PASSED' ? 'success' : 'error');
      } else {
        retroAudio.play('success');
      }
      setPropTitle('');
      setPropDesc('');
      setPropPendingConfig(undefined);
      setPropPendingSave(undefined);
      if (!translationFailed) {
        setAiRuleStatus(null);
      }
    } catch {
      setAiRuleStatus({
        kind: 'err',
        text: 'FAILED TO SUBMIT RULE PROPOSAL. PLEASE TRY AGAIN.',
      });
    } finally {
      setAiRuleLoading(false);
    }
  };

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
      style={{ ['--rb-stage-bg' as string]: '#24142E' }}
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
            <div className="text-[8px] text-[#E8C14B] mt-0.5 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>SEASON {save.seasonNumber} · WEEK {save.week}/{save.totalWeeks}</span>
              <span>· TV DEAL: ${calcCommissionerMediaDealM(save).toLocaleString()}M/YR</span>
              <span>· OT: {cfg.overtimeMode}</span>
              <span className="text-[#4ADE80]">· LEGACY: {legacySummary.legacyScore.toLocaleString()}</span>
              <span className={legacySummary.approvalRating >= 65 ? 'text-[#38BDF8]' : 'text-[#F87171]'}>
                · APPROVAL: {legacySummary.approvalRating}%
              </span>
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
              {
                id: 'TRANSACTIONS',
                label:
                  cfg.seasonPhase === 'OFFSEASON' && !cfg.draftState?.draftExecuted
                    ? 'DRAFT STAGE ★'
                    : (cfg.tradeQueue ?? []).filter((tr) => tr.status === 'PENDING').length > 0
                      ? `DRAFT · FA · TRADES (${(cfg.tradeQueue ?? []).filter((tr) => tr.status === 'PENDING').length})`
                      : 'DRAFT · FA · TRADES',
              },
              {
                id: 'WIRE_DECISIONS',
                label:
                  (cfg.commishDecisions ?? []).filter((d) => !d.resolved).length > 0
                    ? `WIRE (${(cfg.commishDecisions ?? []).filter((d) => !d.resolved).length})`
                    : 'WIRE & RULINGS',
              },
              { id: 'STANDINGS_STATS', label: 'STANDINGS & STATS' },
              { id: 'ROSTERS', label: 'ROSTERS' },
              { id: 'LEAGUE_MEETINGS', label: 'LEAGUE MEETINGS' },
              { id: 'LEGACY', label: 'LEGACY & HOF' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setCommTab(t.id);
              }}
              className={`rb-pixel-btn px-3.5 py-2 text-[8px] sm:text-[9px] ${
                commTab === t.id
                  ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                  : t.id === 'TRANSACTIONS' && cfg.seasonPhase === 'OFFSEASON' && !cfg.draftState?.draftExecuted
                    ? 'bg-[#39B44A] text-[#E8C14B] rb-no-text-shadow'
                    : t.id === 'PLAYOFFS' && cfg.playoffBracket && cfg.seasonPhase !== 'OFFSEASON'
                      ? 'bg-[#7C3AED] text-white'
                      : t.id === 'TRANSACTIONS'
                        ? 'bg-[#0369A1] text-white'
                        : t.id === 'WIRE_DECISIONS' &&
                            (cfg.commishDecisions ?? []).some((d) => !d.resolved)
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-[#2E1A39] text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cfg.seasonPhase === 'OFFSEASON' ? (
            cfg.draftState?.draftExecuted ? (
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('starrating');
                  onUpdateSave(startNextCommissionerSeason(save));
                  setCommTab('WATCH_GAMES');
                }}
                className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-5 py-2 text-[9px] rb-no-text-shadow"
              >
                KICKOFF SEASON {save.seasonNumber + 1} ▶
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (commTab === 'TRANSACTIONS') {
                    retroAudio.play('success');
                    onUpdateSave(runCommissionerDraft(save));
                  } else {
                    retroAudio.play('click');
                    setCommTab('TRANSACTIONS');
                  }
                }}
                className="rb-pixel-btn bg-[#E8C14B] text-[#0B1E46] px-5 py-2 text-[9px] rb-no-text-shadow"
              >
                {commTab === 'TRANSACTIONS' ? 'RUN SEASON DRAFT ▶' : 'GO TO DRAFT STAGE ▶'}
              </button>
            )
          ) : cfg.playoffBracket ? (
            cfg.playoffBracket.completed ? (
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('starrating');
                  onUpdateSave(enterCommissionerOffseason(save));
                  setCommTab('TRANSACTIONS');
                }}
                className="rb-pixel-btn bg-[#E8C14B] text-[#0B1E46] px-5 py-2 text-[9px] rb-no-text-shadow"
              >
                OFFSEASON &amp; DRAFT ▶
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

      {/* OFFSEASON & DRAFT STAGE TRACKER BAR */}
      {cfg.seasonPhase === 'OFFSEASON' && (
        <div className="max-w-[1180px] w-full mx-auto mb-4 px-3 py-2.5 bg-[#1B1024]/95 border-2 border-[#E8C14B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rb-pixel-font text-[8px] sm:text-[9px] text-[#E8C14B] mr-1">
              S{save.seasonNumber} OFFSEASON:
            </span>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setCommTab('ROSTERS');
                setRosterSubTab('PROGRESSION');
              }}
              className="rb-pixel-btn bg-[#166534] text-[#D1FAE5] px-2.5 py-1.5 text-[7px] sm:text-[8px]"
            >
              1. RETIRE &amp; PROGRESSION ✓
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setCommTab('TRANSACTIONS');
              }}
              className={`rb-pixel-btn px-2.5 py-1.5 text-[7px] sm:text-[8px] ${
                commTab === 'TRANSACTIONS' ? 'bg-[#0369A1] text-white' : 'bg-[#2E1A39] text-[#E2E8F0]'
              }`}
            >
              2. FREE AGENCY
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setCommTab('TRANSACTIONS');
              }}
              className={`rb-pixel-btn px-2.5 py-1.5 text-[7px] sm:text-[8px] ${
                cfg.draftState?.draftExecuted
                  ? 'bg-[#166534] text-[#D1FAE5]'
                  : 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
              }`}
            >
              {cfg.draftState?.draftExecuted ? '3. DRAFT ✓' : '3. DRAFT (PENDING)'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              retroAudio.play('starrating');
              onUpdateSave(startNextCommissionerSeason(save));
              setCommTab('WATCH_GAMES');
            }}
            className={`rb-pixel-btn px-3.5 py-1.5 text-[7px] sm:text-[8px] ${
              cfg.draftState?.draftExecuted
                ? 'bg-[#39B44A] text-[#E8C14B] rb-no-text-shadow'
                : 'bg-[#2E1A39] text-[#CBD5E1]'
            }`}
          >
            {cfg.draftState?.draftExecuted
              ? `4. KICKOFF SEASON ${save.seasonNumber + 1} ▶`
              : `SKIP TO SEASON ${save.seasonNumber + 1} ▶`}
          </button>
        </div>
      )}

      {/* TAB 1: WATCH LIVE LEAGUE GAMES */}
      {commTab === 'WATCH_GAMES' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8">
            <WireBox
              title={`WEEK ${save.week} LEAGUE SLATE (${fixtures.length} MATCHUPS)`}
              stageBg="#24142E"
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

              {lastSimFinalBanner && (
                <div className="border-2 border-[#4ADE80] bg-[#10261A] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[8px]">
                  <span className="text-[#4ADE80] font-bold">
                    {lastSimFinalBanner.headline}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openFixtureBoxScore(lastSimFinalBanner.fixture)}
                      className="rb-pixel-btn bg-[#2855FF] text-white px-2.5 py-1 text-[7px]"
                    >
                      BOX SCORE
                    </button>
                    <button
                      type="button"
                      onClick={() => setLastSimFinalBanner(null)}
                      className="px-2 py-1 border border-white/40 text-white/80 text-[6px]"
                    >
                      OK
                    </button>
                  </div>
                </div>
              )}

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
                          ? 'bg-[#1F1228] border-[#4ADE80]/60'
                          : 'bg-[#392751] border-white shadow-[3px_3px_0_#000]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[7px]">
                        <button
                          type="button"
                          onClick={() => {
                            if (!fix.played) {
                              retroAudio.play('click');
                              setFlexFix(fix);
                            }
                          }}
                          className={`text-left truncate ${!fix.played ? 'hover:text-[#E8C14B] cursor-pointer' : ''}`}
                          title={!fix.played ? 'Click to flex TV partner & kickoff time' : ''}
                        >
                          <span className="text-[#38BDF8]">
                            {formatNetworkLabel(sanitizeCommissionerFixtureNetwork(fix.network, era))}
                          </span>
                          <span className="text-white/75 ml-1">
                            · {fix.kickoffTime ?? getCommissionerSlotForNetwork(era, sanitizeCommissionerFixtureNetwork(fix.network, era)).kickoffTime}
                          </span>
                          {!fix.played && <span className="text-[#E8C14B] ml-1">[FLEX]</span>}
                        </button>
                        <span className={`shrink-0 ${fix.played ? 'text-[#4ADE80] font-bold' : 'text-[#E8C14B]'}`}>
                          {fix.played ? 'FINAL ✓' : `WK ${fix.week}`}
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
                          FINAL · VIEW BOX SCORE
                        </button>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="grid grid-cols-3 gap-1">
                            <button
                              type="button"
                              onClick={() => handleLaunchWatchGame(fix, undefined, false)}
                              className="rb-pixel-btn bg-[#39B44A] text-white py-1.5 text-[7px]"
                            >
                              WATCH ▶
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                retroAudio.play('click');
                                setGamecastTarget({ fixture: fix });
                              }}
                              className="rb-pixel-btn bg-[#2855FF] text-white py-1.5 text-[7px]"
                            >
                              GAMECAST
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLaunchWatchGame(fix, undefined, true)}
                              className="rb-pixel-btn bg-[#F59E0B] text-[#0B1E46] py-1.5 text-[7px] rb-no-text-shadow"
                            >
                              REF ▶
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const res = simCommissionerSingleGame(save, fix.id);
                                onUpdateSave(res.save);
                                if (res.fixture) {
                                  retroAudio.play('success');
                                  setLastSimFinalBanner({
                                    fixture: res.fixture,
                                    headline: `FINAL: ${away.shortName} ${res.fixture.awayScore} — ${home.shortName} ${res.fixture.homeScore}`,
                                  });
                                }
                              }}
                              className="rb-pixel-btn bg-[#7C3AED] text-white py-1 text-[7px]"
                            >
                              SIM FINAL
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                retroAudio.play('click');
                                setForceAwayPts(21);
                                setForceHomePts(24);
                                setForceTargetFix(fix);
                              }}
                              className="rb-pixel-btn bg-[#E8C14B] text-black py-1 text-[7px] rb-no-text-shadow"
                            >
                              FORCE
                            </button>
                          </div>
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
                stageBg="#24142E"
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
              stageBg="#24142E"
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
              stageBg="#24142E"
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
        const perConfSeeds = era === 'NFL' ? Math.max(1, Math.floor(projectedSize / 2)) : projectedSize;
        const seedingByConf = getCommissionerConferenceSeeding(save, perConfSeeds);
        const getEntryRow = (teamId: string) =>
          save.standings?.[teamId] ?? { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 };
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
                  cfg.seasonPhase === 'OFFSEASON' ? (
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setCommTab('TRANSACTIONS');
                      }}
                      className="rb-pixel-btn bg-[#E8C14B] text-[#0B1E46] px-4 py-2 text-[9px] rb-no-text-shadow"
                    >
                      {cfg.draftState?.draftExecuted ? 'VIEW DRAFT RESULTS ▶' : 'GO TO DRAFT STAGE ▶'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('starrating');
                        onUpdateSave(enterCommissionerOffseason(save));
                        setCommTab('TRANSACTIONS');
                      }}
                      className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-4 py-2 text-[9px] rb-no-text-shadow"
                    >
                      ENTER OFFSEASON &amp; DRAFT ▶
                    </button>
                  )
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
                    if (cfg.seasonPhase === 'OFFSEASON') {
                      setCommTab('TRANSACTIONS');
                    } else {
                      onUpdateSave(enterCommissionerOffseason(save));
                      setCommTab('TRANSACTIONS');
                    }
                  }}
                  className="rb-pixel-btn bg-[#E8C14B] text-[#0B1E46] px-5 py-2.5 text-[9px] rb-no-text-shadow"
                >
                  {cfg.seasonPhase === 'OFFSEASON'
                    ? cfg.draftState?.draftExecuted
                      ? 'VIEW OFFSEASON & DRAFT ▶'
                      : 'GO TO DRAFT STAGE ▶'
                    : 'ENTER OFFSEASON & DRAFT ▶'}
                </button>
              </div>
            )}

            {!bracket ? (
              <WireBox
                title={
                  era === 'NFL'
                    ? `PROJECTED PLAYOFF PICTURE (AFC & NFC · ${projectedSize} SEEDS)`
                    : `PROJECTED PLAYOFF PICTURE (${projectedSize} SEEDS)`
                }
                stageBg="#24142E"
                className="bg-[#2E1A39]/90 space-y-3"
              >
                <div className="text-[8px] text-white/80">
                  FINISH WEEK {save.totalWeeks} OR CLICK &quot;START PLAYOFFS NOW&quot; TO LOCK THE BRACKET.
                </div>
                {era === 'NFL' ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {(['AFC', 'NFC'] as const).map((confKey) => {
                      const confData = seedingByConf[confKey];
                      if (!confData) return null;
                      const accent = confKey === 'AFC' ? '#38BDF8' : '#F87171';
                      const headerBg = confKey === 'AFC' ? 'bg-[#122645] border-[#38BDF8]' : 'bg-[#3B1822] border-[#F87171]';
                      return (
                        <div key={confKey} className="space-y-2">
                          <div
                            className={`border-2 ${headerBg} px-3 py-1.5 flex items-center justify-between text-[9px]`}
                          >
                            <span style={{ color: accent }}>{confKey} PLAYOFF PICTURE</span>
                            <span className="text-[7px] text-white/75">
                              {confData.allSeeds.length} SEEDS
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[7px] text-[#E8C14B] px-1">
                              DIVISION LEADERS (#1–#{confData.divWinners.length})
                            </div>
                            {confData.divWinners.map((entry) => {
                              const r = getEntryRow(entry.team.id);
                              return (
                                <div
                                  key={entry.team.id}
                                  className="border-2 border-[#E8C14B]/55 bg-[#1D0F26] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[8px]"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[#E8C14B] w-5 shrink-0">#{entry.seed}</span>
                                    <TeamLogo team={entry.team} size="xs" />
                                    <div className="min-w-0">
                                      <div className="truncate text-white">
                                        {entry.team.name.toUpperCase()}
                                      </div>
                                      <div className="text-[6px] text-[#E8C14B]/80 truncate">
                                        {formatDivisionTitle(entry.team.conference, entry.divisionLabel)}
                                        {entry.seed === 1 && cfg.playoffByeEnabled !== false ? ' · BYE' : ''}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[#4ADE80] tabular-nums shrink-0">
                                    {r.wins}-{r.losses}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          {confData.wildCards.length > 0 && (
                            <div className="space-y-1 pt-1">
                              <div className="text-[7px] text-[#38BDF8] px-1">
                                WILD CARD (#{confData.divWinners.length + 1}–#{confData.allSeeds.length})
                              </div>
                              {confData.wildCards.map((entry) => {
                                const r = getEntryRow(entry.team.id);
                                return (
                                  <div
                                    key={entry.team.id}
                                    className="border-2 border-white/30 bg-[#1D0F26] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[8px]"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="text-[#38BDF8] w-5 shrink-0">#{entry.seed}</span>
                                      <TeamLogo team={entry.team} size="xs" />
                                      <div className="min-w-0">
                                        <div className="truncate text-white">
                                          {entry.team.name.toUpperCase()}
                                        </div>
                                        <div className="text-[6px] text-white/60 truncate">
                                          {formatDivisionTitle(entry.team.conference, entry.divisionLabel)} · WC
                                        </div>
                                      </div>
                                    </div>
                                    <span className="text-[#4ADE80] tabular-nums shrink-0">
                                      {r.wins}-{r.losses}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          {confData.inTheHunt.length > 0 && (
                            <div className="space-y-1 pt-1 border-t border-dashed border-white/25">
                              <div className="text-[6px] text-white/55 px-1">IN THE HUNT</div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                                {confData.inTheHunt.slice(0, 4).map((entry) => {
                                  const r = getEntryRow(entry.team.id);
                                  return (
                                    <div
                                      key={entry.team.id}
                                      className="border border-white/20 bg-[#170C1F] px-2 py-1 flex items-center justify-between gap-1 text-[7px] text-white/75"
                                    >
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="text-white/45 w-4 shrink-0">#{entry.seed}</span>
                                        <TeamLogo team={entry.team} size="xs" />
                                        <span className="truncate">{entry.team.shortName}</span>
                                      </div>
                                      <span className="tabular-nums shrink-0">
                                        {r.wins}-{r.losses}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (() => {
                  const overall = seedingByConf.OVERALL;
                  if (!overall) return null;
                  return (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="text-[7px] text-[#E8C14B]">
                          CONFERENCE CHAMPIONS / AUTO-BIDS (#1–#{overall.divWinners.length})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                          {overall.divWinners.map((entry) => {
                            const r = getEntryRow(entry.team.id);
                            return (
                              <div
                                key={entry.team.id}
                                className="border-2 border-[#E8C14B]/55 bg-[#1D0F26] px-2.5 py-2 flex items-center justify-between gap-2 text-[8px]"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[#E8C14B] w-5 shrink-0">#{entry.seed}</span>
                                  <TeamLogo team={entry.team} size="xs" />
                                  <div className="min-w-0">
                                    <div className="truncate">{entry.team.shortName}</div>
                                    <div className="text-[6px] text-[#E8C14B]/75 truncate">
                                      {entry.divisionLabel} CHAMP
                                    </div>
                                  </div>
                                </div>
                                <span className="text-[#4ADE80] tabular-nums shrink-0">
                                  {r.wins}-{r.losses}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      {overall.wildCards.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-[7px] text-[#38BDF8]">
                            AT-LARGE BIDS (#{overall.divWinners.length + 1}–#{overall.allSeeds.length})
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                            {overall.wildCards.map((entry) => {
                              const r = getEntryRow(entry.team.id);
                              return (
                                <div
                                  key={entry.team.id}
                                  className="border-2 border-white/30 bg-[#1D0F26] px-2.5 py-2 flex items-center justify-between gap-2 text-[8px]"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[#38BDF8] w-5 shrink-0">#{entry.seed}</span>
                                    <TeamLogo team={entry.team} size="xs" />
                                    <div className="min-w-0">
                                      <div className="truncate">{entry.team.shortName}</div>
                                      <div className="text-[6px] text-white/60 truncate">
                                        {entry.divisionLabel} · AT-LARGE
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[#4ADE80] tabular-nums shrink-0">
                                    {r.wins}-{r.losses}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </WireBox>
            ) : (
              <div className="overflow-x-auto pb-2">
                <div className="flex gap-4 min-w-[780px] items-stretch">
                  {bracket.roundNames.map((rName, rIdx) => {
                    const roundNum = rIdx + 1;
                    const confRank = (c?: string) =>
                      c === 'AFC' ? 0 : c === 'NFC' ? 1 : c === 'RETRO BOWL' ? 2 : 3;
                    const rMatches = bracket.matchups
                      .filter((m) => m.round === roundNum)
                      .sort((a, b) => confRank(a.conference) - confRank(b.conference));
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
                          rMatches.map((m, mIdx) => {
                            const hTeam = getTeamByIdForEra(m.homeTeamId, bracket.era, save.selectedState);
                            const aTeam =
                              m.awayTeamId !== 'BYE'
                                ? getTeamByIdForEra(m.awayTeamId, bracket.era, save.selectedState)
                                : null;
                            const showConfHeader =
                              m.conference &&
                              (mIdx === 0 || rMatches[mIdx - 1]?.conference !== m.conference);
                            const confBadgeStyle =
                              m.conference === 'AFC'
                                ? 'bg-[#122645] border-[#38BDF8] text-[#38BDF8]'
                                : m.conference === 'NFC'
                                  ? 'bg-[#3B1822] border-[#F87171] text-[#F87171]'
                                  : m.conference === 'RETRO BOWL'
                                    ? 'bg-[#3A2E0F] border-[#E8C14B] text-[#E8C14B]'
                                    : 'bg-[#1D0F26] border-white/30 text-white/75';
                            return (
                              <React.Fragment key={m.id}>
                                {showConfHeader && (
                                  <div
                                    className={`text-[6px] px-1.5 py-0.5 border ${confBadgeStyle} flex items-center justify-between ${
                                      mIdx > 0 ? 'mt-2' : ''
                                    }`}
                                  >
                                    <span>
                                      {m.conference === 'RETRO BOWL'
                                        ? 'AFC VS NFC · RETRO BOWL'
                                        : `${m.conference} BRACKET`}
                                    </span>
                                  </div>
                                )}
                                <div
                                  className={`border-2 p-2 space-y-1.5 text-[7px] ${
                                    m.played
                                      ? 'bg-[#1A0E24] border-white/30'
                                      : m.conference === 'RETRO BOWL'
                                        ? 'bg-[#3A2E0F]/80 border-[#E8C14B]'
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
                                  <div className="space-y-1 pt-1">
                                    <div className="grid grid-cols-2 gap-1">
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
                                            m.id,
                                            false
                                          )
                                        }
                                        className="rb-pixel-btn bg-[#39B44A] text-white py-1 text-[6px]"
                                      >
                                        WATCH ▶
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          retroAudio.play('click');
                                          setGamecastTarget({
                                            fixture: {
                                              id: m.id,
                                              week: save.week,
                                              awayTeamId: m.awayTeamId,
                                              homeTeamId: m.homeTeamId,
                                              played: false,
                                              network: m.network || 'ESPN',
                                            },
                                            playoffMatchId: m.id,
                                          });
                                        }}
                                        className="rb-pixel-btn bg-[#2855FF] text-white py-1 text-[6px]"
                                      >
                                        CAST
                                      </button>
                                    </div>
                                    <div className="grid grid-cols-3 gap-1">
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
                                            m.id,
                                            true
                                          )
                                        }
                                        className="rb-pixel-btn bg-[#F59E0B] text-black py-1 text-[6px] rb-no-text-shadow"
                                      >
                                        REF
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const res = simCommissionerSinglePlayoffMatch(save, m.id);
                                          onUpdateSave(res.save);
                                          retroAudio.play('success');
                                        }}
                                        className="rb-pixel-btn bg-[#7C3AED] text-white py-1 text-[6px]"
                                      >
                                        SIM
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
                                  </div>
                                )}
                                {!m.isBye && m.played && (
                                  <div className="text-[6px] text-[#4ADE80] text-center border-t border-white/15 pt-1">
                                    FINAL ✓
                                  </div>
                                )}
                                </div>
                              </React.Fragment>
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

      {/* TAB 2B: TEAM CHATTER MONITOR (READ-ONLY) & COMMISSIONER DECISIONS */}
      {commTab === 'WIRE_DECISIONS' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6">
            <WireBox
              title="TEAM CHATTER MONITOR (READ-ONLY)"
              stageBg="#24142E"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 pb-2">
                <span className="text-[7px] text-red-300 border border-red-400/60 bg-[#2E131B] px-2 py-0.5">
                  MONITOR ONLY · COMMISSIONER CANNOT POST
                </span>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    const fresh = generateCommissionerWeekChatter(save);
                    onUpdateSave({
                      ...save,
                      commissionerConfig: {
                        ...cfg,
                        teamChatter: [...fresh, ...(cfg.teamChatter ?? [])].slice(0, 40),
                      },
                    });
                  }}
                  className="rb-pixel-btn bg-[#2855FF] text-white px-2.5 py-1 text-[7px]"
                >
                  REFRESH WIRE
                </button>
              </div>
              <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
                {(cfg.teamChatter ?? []).length === 0 ? (
                  <div className="text-[8px] text-white/70 py-4 text-center">
                    NO INTERCEPTED CHATTER YET. CLICK &quot;REFRESH WIRE&quot; OR ADVANCE A WEEK.
                  </div>
                ) : (
                  (cfg.teamChatter ?? []).map((item) => {
                    const tm = getTeamByIdForEra(item.teamId, era, save.selectedState);
                    return (
                      <div key={item.id} className="border-2 border-white/20 bg-[#1D0F26] p-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[7px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <TeamLogo team={tm} size="xs" />
                            <span className="text-[#E8C14B] truncate">{item.speaker}</span>
                          </div>
                          <span className="text-[#38BDF8] shrink-0">
                            {item.role} · W{item.week}
                          </span>
                        </div>
                        <div className="text-[8px] text-white/90 normal-case leading-relaxed">
                          &ldquo;{item.text}&rdquo;
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-6">
            <WireBox
              title="COMMISSIONER DECISIONS INBOX"
              stageBg="#24142E"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="text-[7px] text-white/75 border-b border-white/20 pb-2">
                ISSUE RULINGS ON SIDELINE INCIDENTS, TRADE TAMPERING, &amp; INTEGRITY CASES. RULINGS IMMEDIATELY UPDATE TEAM RATINGS &amp; LEAGUE WIRE.
              </div>
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {(cfg.commishDecisions ?? []).length === 0 ? (
                  <div className="text-[8px] text-white/70 py-4 text-center">
                    NO ACTIVE CASES ON YOUR DESK. SIM A WEEK TO RECEIVE NEW OWNER &amp; PLAYER CASES.
                  </div>
                ) : (
                  (cfg.commishDecisions ?? []).map((d) => {
                    const tm = getTeamByIdForEra(d.teamId, era, save.selectedState);
                    return (
                      <div
                        key={d.id}
                        className={`border-2 p-3 space-y-2 ${
                          d.resolved
                            ? 'bg-[#17111F] border-white/25 opacity-85'
                            : 'bg-[#2A1B3A] border-[#E8C14B]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamLogo team={tm} size="xs" />
                            <span className="text-[8px] text-[#E8C14B] truncate">{d.title}</span>
                          </div>
                          <span className="text-[6px] text-[#38BDF8] shrink-0">
                            S{d.season} W{d.week}
                          </span>
                        </div>
                        <div className="text-[8px] text-white/85 normal-case leading-relaxed">
                          {d.summary}
                        </div>
                        {d.resolved ? (
                          <div className="text-[7px] text-[#4ADE80] border border-[#4ADE80]/50 bg-[#10261A] px-2 py-1">
                            RULED: {d.resolutionText}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {d.options.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  retroAudio.play('success');
                                  onUpdateSave(resolveCommissionerDecision(save, d.id, opt.id));
                                }}
                                className="rb-pixel-btn bg-[#2855FF] hover:bg-[#3B6AFF] text-white px-2.5 py-1.5 text-[7px]"
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </WireBox>
          </div>
        </div>
      )}

      {/* TAB 3: STANDINGS, STAT LEADERS & RATING CONTROLS */}
      {commTab === 'STANDINGS_STATS' && (() => {
        const renderStandingRow = (
          entry: (typeof standingsList)[number],
          rankLabel: string,
          subLabel: string,
          badgeColor?: string
        ) => (
          <div
            key={entry.team.id}
            className="grid grid-cols-12 items-center text-[8px] py-1 border-b border-white/10"
          >
            <div className="col-span-5 flex items-center gap-1.5 min-w-0">
              <span
                className="w-7 shrink-0 tabular-nums text-[7px]"
                style={{ color: badgeColor ?? 'rgba(255,255,255,0.65)' }}
              >
                {rankLabel}
              </span>
              <TeamLogo team={entry.team} size="xs" />
              <div className="min-w-0">
                <div className="truncate text-white">{entry.team.name.toUpperCase()}</div>
                <div className="text-[6px] text-white/55 truncate">{subLabel}</div>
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
        );

        const entryById = new Map(standingsList.map((e) => [e.team.id, e]));
        const fallbackEntryForTeam = (team: (typeof eraTeamsPool)[number]) => {
          const existing = entryById.get(team.id);
          if (existing) return existing;
          const row = save.standings?.[team.id] ?? {
            teamId: team.id,
            wins: 0,
            losses: 0,
            ties: 0,
            pointsFor: 0,
            pointsAgainst: 0,
          };
          const effOff = overrides[team.id]?.offense ?? team.offense;
          const effDef = overrides[team.id]?.defense ?? team.defense;
          return {
            team,
            row,
            effOff,
            effDef,
            ovr: Math.round(((effOff + effDef) / 2) * 10) / 10,
          };
        };

        const divOrder = [
          'AFC East',
          'AFC North',
          'AFC South',
          'AFC West',
          'NFC East',
          'NFC North',
          'NFC South',
          'NFC West',
        ];
        const ordSuffix = (n: number) =>
          n === 1 ? '1ST' : n === 2 ? '2ND' : n === 3 ? '3RD' : `${n}TH`;

        const projectedFieldSize =
          cfg.playoffTeams ?? (era === 'COLLEGE' ? save.cfpPlayoffTeams ?? 12 : era === 'NFL' ? 14 : 8);
        const perConfSeeds =
          era === 'NFL' ? Math.max(1, Math.floor(projectedFieldSize / 2)) : projectedFieldSize;
        const wcSeeding =
          standingsViewMode === 'WILD_CARD'
            ? getCommissionerConferenceSeeding(save, perConfSeeds)
            : null;
        const searchQ = standingsSearch.trim().toLowerCase();
        const matchesSearch = (t: (typeof eraTeamsPool)[number]) =>
          !searchQ ||
          t.name.toLowerCase().includes(searchQ) ||
          t.shortName.toLowerCase().includes(searchQ);

        return (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <WireBox
              title="LEAGUE STANDINGS & TEAM OVERRIDE"
              stageBg="#24142E"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'DIVISION', label: 'DIVISION' },
                    { id: 'CONFERENCE', label: 'CONFERENCE' },
                    { id: 'WILD_CARD', label: 'WILD CARD' },
                    { id: 'LEAGUE', label: 'LEAGUE' },
                  ] as const
                ).map((vm) => (
                  <button
                    key={vm.id}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setStandingsViewMode(vm.id);
                    }}
                    className={`rb-pixel-btn py-1.5 text-[7px] ${
                      standingsViewMode === vm.id
                        ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                        : 'bg-[#1D0F26] text-white'
                    }`}
                  >
                    {vm.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="SEARCH TEAM..."
                  value={standingsSearch}
                  onChange={(e) => setStandingsSearch(e.target.value)}
                  className="flex-1 min-w-[140px] bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-white"
                />
                {standingsViewMode !== 'WILD_CARD' && (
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
                )}
              </div>

              <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
                <div className="grid grid-cols-12 text-[7px] text-[#E8C14B] pb-1 border-b border-white/25 sticky top-0 bg-[#24142E] z-10">
                  <span className="col-span-5">
                    {standingsViewMode === 'WILD_CARD' ? 'SEED · TEAM' : 'RK · TEAM'}
                  </span>
                  <span className="col-span-2 text-center">W-L</span>
                  <span className="col-span-2 text-center">PF/PA</span>
                  <span className="col-span-3 text-right">OFF / DEF</span>
                </div>

                {standingsViewMode === 'DIVISION' && (() => {
                  const groups = new Map<string, (typeof standingsList)>();
                  for (const entry of standingsList) {
                    const key =
                      era === 'NFL'
                        ? formatDivisionTitle(entry.team.conference, entry.team.division)
                        : entry.team.conference || 'INDEPENDENT';
                    const arr = groups.get(key) ?? [];
                    arr.push(entry);
                    groups.set(key, arr);
                  }
                  const sortedKeys = Array.from(groups.keys()).sort((a, b) => {
                    if (era === 'NFL') {
                      const ia = divOrder.indexOf(a);
                      const ib = divOrder.indexOf(b);
                      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
                    }
                    return a.localeCompare(b);
                  });
                  return sortedKeys.map((divKey) => {
                    const isAfc = divKey.startsWith('AFC');
                    const isNfc = divKey.startsWith('NFC');
                    const headerClass = isAfc
                      ? 'bg-[#122645] border-[#38BDF8] text-[#38BDF8]'
                      : isNfc
                        ? 'bg-[#3B1822] border-[#F87171] text-[#F87171]'
                        : 'bg-[#1D0F26] border-[#E8C14B]/60 text-[#E8C14B]';
                    const entries = groups.get(divKey) ?? [];
                    return (
                      <div key={divKey} className="space-y-1">
                        <div className={`border-l-4 px-2 py-1 text-[7px] flex justify-between ${headerClass}`}>
                          <span>{divKey.toUpperCase()}</span>
                          <span className="text-white/60">{entries.length} TEAMS</span>
                        </div>
                        {entries.map((entry, idx) =>
                          renderStandingRow(
                            entry,
                            ordSuffix(idx + 1),
                            idx === 0 ? `${divKey} LEADER` : divKey,
                            idx === 0 ? '#E8C14B' : undefined
                          )
                        )}
                      </div>
                    );
                  });
                })()}

                {standingsViewMode === 'CONFERENCE' && (() => {
                  const groups = new Map<string, (typeof standingsList)>();
                  for (const entry of standingsList) {
                    const key = entry.team.conference || 'INDEPENDENT';
                    const arr = groups.get(key) ?? [];
                    arr.push(entry);
                    groups.set(key, arr);
                  }
                  const sortedKeys = Array.from(groups.keys()).sort((a, b) => {
                    if (era === 'NFL') {
                      const order = ['AFC', 'NFC'];
                      return (order.indexOf(a) === -1 ? 99 : order.indexOf(a)) - (order.indexOf(b) === -1 ? 99 : order.indexOf(b));
                    }
                    return a.localeCompare(b);
                  });
                  return sortedKeys.map((confKey) => {
                    const headerClass =
                      confKey === 'AFC'
                        ? 'bg-[#122645] border-[#38BDF8] text-[#38BDF8]'
                        : confKey === 'NFC'
                          ? 'bg-[#3B1822] border-[#F87171] text-[#F87171]'
                          : 'bg-[#1D0F26] border-[#E8C14B]/60 text-[#E8C14B]';
                    const entries = groups.get(confKey) ?? [];
                    return (
                      <div key={confKey} className="space-y-1">
                        <div className={`border-l-4 px-2 py-1 text-[7px] flex justify-between ${headerClass}`}>
                          <span>{confKey.toUpperCase()} CONFERENCE</span>
                          <span className="text-white/60">{entries.length} TEAMS</span>
                        </div>
                        {entries.map((entry, idx) =>
                          renderStandingRow(
                            entry,
                            `${idx + 1}`,
                            era === 'NFL'
                              ? formatDivisionTitle(entry.team.conference, entry.team.division)
                              : entry.team.conference,
                            idx < (era === 'NFL' ? perConfSeeds : 5) ? '#4ADE80' : undefined
                          )
                        )}
                      </div>
                    );
                  });
                })()}

                {standingsViewMode === 'WILD_CARD' && wcSeeding && (
                  <div className="space-y-4">
                    {(era === 'NFL' ? (['AFC', 'NFC'] as const) : (['OVERALL'] as const)).map(
                      (confKey) => {
                        const data = wcSeeding[confKey];
                        if (!data) return null;
                        const headerClass =
                          confKey === 'AFC'
                            ? 'bg-[#122645] border-[#38BDF8] text-[#38BDF8]'
                            : confKey === 'NFC'
                              ? 'bg-[#3B1822] border-[#F87171] text-[#F87171]'
                              : 'bg-[#1D0F26] border-[#E8C14B] text-[#E8C14B]';
                        const divWinners = data.divWinners.filter((e) => matchesSearch(e.team));
                        const wildCards = data.wildCards.filter((e) => matchesSearch(e.team));
                        const inTheHunt = data.inTheHunt.filter((e) => matchesSearch(e.team));
                        return (
                          <div key={confKey} className="space-y-1.5">
                            <div className={`border-l-4 px-2 py-1 text-[8px] flex justify-between ${headerClass}`}>
                              <span>
                                {era === 'NFL'
                                  ? `${confKey} PLAYOFF SEEDING`
                                  : 'PLAYOFF & AT-LARGE PICTURE'}
                              </span>
                              <span className="text-white/65 text-[6px]">
                                TOP {data.allSeeds.length} IN
                              </span>
                            </div>

                            <div className="text-[6px] text-[#E8C14B] px-1 pt-0.5">
                              {era === 'NFL'
                                ? `DIVISION LEADERS (#1–#${data.divWinners.length})`
                                : `CONFERENCE AUTO-BIDS (#1–#${data.divWinners.length})`}
                            </div>
                            {divWinners.map((se) =>
                              renderStandingRow(
                                fallbackEntryForTeam(se.team),
                                `#${se.seed}`,
                                `${
                                  era === 'NFL'
                                    ? formatDivisionTitle(se.team.conference, se.divisionLabel)
                                    : se.divisionLabel
                                }${se.seed === 1 && cfg.playoffByeEnabled !== false ? ' · BYE' : ' · DIV'}`,
                                '#E8C14B'
                              )
                            )}

                            {wildCards.length > 0 && (
                              <>
                                <div className="text-[6px] text-[#38BDF8] px-1 pt-1">
                                  {era === 'NFL'
                                    ? `WILD CARD (#${data.divWinners.length + 1}–#${data.allSeeds.length})`
                                    : `AT-LARGE (#${data.divWinners.length + 1}–#${data.allSeeds.length})`}
                                </div>
                                {wildCards.map((se) =>
                                  renderStandingRow(
                                    fallbackEntryForTeam(se.team),
                                    `#${se.seed}`,
                                    `${
                                      era === 'NFL'
                                        ? formatDivisionTitle(se.team.conference, se.divisionLabel)
                                        : se.divisionLabel
                                    } · ${era === 'NFL' ? 'WC' : 'AL'}`,
                                    '#38BDF8'
                                  )
                                )}
                              </>
                            )}

                            {inTheHunt.length > 0 && (
                              <>
                                <div className="border-t-2 border-dashed border-[#F87171]/60 mt-2 pt-1 text-[6px] text-[#F87171] px-1 flex justify-between">
                                  <span>— PLAYOFF CUTOFF —</span>
                                  <span>{era === 'NFL' ? 'IN THE HUNT' : 'ON THE BUBBLE'}</span>
                                </div>
                                {inTheHunt.slice(0, era === 'NFL' ? 12 : 16).map((se) =>
                                  renderStandingRow(
                                    fallbackEntryForTeam(se.team),
                                    `#${se.seed}`,
                                    era === 'NFL'
                                      ? formatDivisionTitle(se.team.conference, se.divisionLabel)
                                      : se.divisionLabel,
                                    'rgba(255,255,255,0.45)'
                                  )
                                )}
                              </>
                            )}
                          </div>
                        );
                      }
                    )}
                  </div>
                )}

                {standingsViewMode === 'LEAGUE' &&
                  standingsList.slice(0, 60).map((entry, idx) =>
                    renderStandingRow(
                      entry,
                      `${idx + 1}`,
                      era === 'NFL'
                        ? formatDivisionTitle(entry.team.conference, entry.team.division)
                        : entry.team.conference
                    )
                  )}
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-5">
            <WireBox
              title="LIVE STAT LEADERS (REAL PLAYERS)"
              stageBg="#24142E"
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
        );
      })()}

      {/* TAB 3B: ROSTERS, INJURIES, PROGRESSION/BUSTS & RETIREMENTS */}
      {commTab === 'ROSTERS' && (() => {
        const rosters = ensureCommissionerRosters(save);
        const effInjPct =
          typeof cfg.injuryRatePct === 'number'
            ? cfg.injuryRatePct
            : cfg.injuryRate === 'LOW'
              ? 50
              : cfg.injuryRate === 'HIGH'
                ? 165
                : 100;
        const selectedTeam = eraTeamsPool.find((t) => t.id === rosterTeamId) ?? eraTeamsPool[0];
        const teamRoster = selectedTeam ? rosters[selectedTeam.id] ?? [] : [];
        const activeInjuries = Object.entries(rosters).flatMap(([tid, list]) =>
          list
            .filter((p) => (p.injuredWeeks ?? 0) > 0)
            .map((p) => ({
              team: getTeamByIdForEra(tid, era, save.selectedState),
              player: p,
            }))
        ).sort((a, b) => (b.player.injuredWeeks ?? 0) - (a.player.injuredWeeks ?? 0));
        const injuryLog = cfg.injuryLog ?? [];
        const retiredLog = cfg.retiredPlayersLog ?? [];
        const progList = (cfg.progressionReport ?? []).filter((e) =>
          progFilter === 'ALL' ? true : e.tag === progFilter
        );

        const posLabel = (p: string) => {
          const u = p.toUpperCase();
          if (['QB', 'RB', 'WR', 'TE', 'OL'].includes(u)) return 'OFF';
          if (['DL', 'LB', 'DB'].includes(u)) return 'DEF';
          return 'ST';
        };
        const startersSeen = new Map<string, number>();
        const starterMax = (pos: string) => (pos === 'WR' || pos === 'OL' || pos === 'DL' || pos === 'LB' || pos === 'DB' ? 2 : 1);

        const renderTagBadge = (tag?: string) => {
          if (!tag || tag === 'STEADY') return null;
          const cls =
            tag === 'BREAKOUT'
              ? 'bg-[#14532D] border-[#4ADE80] text-[#4ADE80]'
              : tag === 'RISING'
                ? 'bg-[#0C4A6E] border-[#38BDF8] text-[#38BDF8]'
                : tag === 'BUST'
                  ? 'bg-[#7F1D1D] border-[#F87171] text-[#FCA5A5]'
                  : 'bg-[#451A03] border-[#F59E0B] text-[#FCD34D]';
          return (
            <span className={`px-1 py-0.5 text-[5px] border ${cls} shrink-0`}>{tag}</span>
          );
        };

        return (
          <div className="max-w-[1180px] w-full mx-auto space-y-4">
            <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 flex-1 min-w-[260px]">
                {(
                  [
                    { id: 'ROSTERS', label: 'TEAM ROSTERS' },
                    { id: 'INJURIES', label: `INJURIES (${activeInjuries.length})` },
                    { id: 'PROGRESSION', label: 'PROGRESSION & BUSTS' },
                    { id: 'RETIREMENTS', label: `RETIRED (${retiredLog.length})` },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setRosterSubTab(st.id);
                    }}
                    className={`rb-pixel-btn py-2 px-2 text-[7px] ${
                      rosterSubTab === st.id
                        ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                        : 'bg-[#1D0F26] text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="text-[7px] text-white/75 shrink-0">
                INJURY RATE: <b className="text-[#E8C14B]">{effInjPct}%</b>
              </div>
            </div>

            {rosterSubTab === 'ROSTERS' && selectedTeam && (
              <WireBox
                title={`${selectedTeam.name.toUpperCase()} DEPTH CHART & ROSTER`}
                stageBg="#24142E"
                className="bg-[#2E1A39]/90 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <TeamLogo team={selectedTeam} size="sm" />
                    <select
                      value={selectedTeam.id}
                      onChange={(e) => {
                        retroAudio.play('click');
                        setRosterTeamId(e.target.value);
                      }}
                      className="bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B]"
                    >
                      {eraTeamsPool.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name.toUpperCase()} ({t.shortName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="text-[7px] text-white/75">
                    {teamRoster.length} PLAYERS · SORTED BY HEALTHY STARTERS FIRST
                  </div>
                </div>

                {(['OFF', 'DEF', 'ST'] as const).map((unit) => {
                  const unitPlayers = teamRoster.filter((p) => posLabel(p.position) === unit);
                  if (unitPlayers.length === 0) return null;
                  return (
                    <div key={unit} className="space-y-1">
                      <div className="text-[7px] text-[#E8C14B] border-b border-white/25 pb-1">
                        {unit === 'OFF' ? 'OFFENSE' : unit === 'DEF' ? 'DEFENSE' : 'SPECIAL TEAMS'}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                        {unitPlayers.map((p) => {
                          const isInj = (p.injuredWeeks ?? 0) > 0;
                          const seen = startersSeen.get(p.position) ?? 0;
                          const isStarter = !isInj && seen < starterMax(p.position);
                          if (!isInj) startersSeen.set(p.position, seen + 1);
                          return (
                            <div
                              key={p.id}
                              className={`border px-2.5 py-1.5 flex items-center justify-between gap-2 text-[7px] ${
                                isInj
                                  ? 'bg-[#3B1219] border-[#F87171]/60'
                                  : isStarter
                                    ? 'bg-[#1D0F26] border-[#E8C14B]/45'
                                    : 'bg-[#160B1E] border-white/15 text-white/80'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[#38BDF8] w-6 shrink-0 font-bold">{p.position}</span>
                                <span className="text-white/45 w-5 shrink-0 tabular-nums">#{p.jersey}</span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    <span className="truncate text-white font-bold">{p.name}</span>
                                    {isInj && (
                                      <span className="px-1 py-0.5 text-[5px] bg-[#991B1B] border border-[#FCA5A5] text-white shrink-0">
                                        INJ {p.injuredWeeks}W
                                      </span>
                                    )}
                                    {!isInj && isStarter && (
                                      <span className="px-1 py-0.5 text-[5px] bg-[#3A2E0F] border border-[#E8C14B] text-[#E8C14B] shrink-0">
                                        START
                                      </span>
                                    )}
                                    {!isInj && !isStarter && (
                                      <span className="px-1 py-0.5 text-[5px] bg-[#1F2937] border border-white/25 text-white/60 shrink-0">
                                        BKUP
                                      </span>
                                    )}
                                    {p.isRookie && (
                                      <span className="px-1 py-0.5 text-[5px] bg-[#1E3A8A] border border-[#93C5FD] text-[#93C5FD] shrink-0">
                                        R{p.draftRound ? ` · RD${p.draftRound}` : ''}
                                      </span>
                                    )}
                                    {renderTagBadge(p.devTag)}
                                  </div>
                                  <div className="text-[6px] text-white/55">
                                    AGE {p.age} · POT {p.potential.toFixed(1)}★
                                    {isInj && p.injuryLabel ? ` · ${p.injuryLabel}` : ''}
                                    {typeof p.lastDelta === 'number' && p.lastDelta !== 0
                                      ? ` · ${p.lastDelta > 0 ? '+' : ''}${p.lastDelta.toFixed(1)}`
                                      : ''}
                                  </div>
                                </div>
                              </div>
                              <span className="text-[#4ADE80] tabular-nums shrink-0 font-bold">
                                {p.rating.toFixed(1)}★
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </WireBox>
            )}

            {rosterSubTab === 'INJURIES' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-7">
                  <WireBox
                    title={`ACTIVE INJURY REPORT (${activeInjuries.length} SIDELINED)`}
                    stageBg="#24142E"
                    className="bg-[#2E1A39]/90 space-y-3"
                  >
                    <label className="block space-y-1 text-[8px] border-b border-white/20 pb-3">
                      <div className="flex justify-between">
                        <span className="text-white">INJURY FREQUENCY SLIDER</span>
                        <span className="text-[#E8C14B] tabular-nums">
                          {effInjPct}% ({effInjPct === 0 ? 'OFF' : effInjPct <= 60 ? 'LOW' : effInjPct <= 125 ? 'REALISTIC' : 'HIGH'})
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        step={5}
                        value={effInjPct}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onUpdateSave({
                            ...save,
                            commissionerConfig: {
                              ...cfg,
                              injuryRatePct: val,
                              injuryRate: val <= 60 ? 'LOW' : val >= 140 ? 'HIGH' : 'NORMAL',
                            },
                          });
                        }}
                        className="w-full accent-[#E8C14B] cursor-pointer"
                      />
                    </label>
                    <div className="space-y-1.5 max-h-[52vh] overflow-y-auto pr-1">
                      {activeInjuries.length === 0 ? (
                        <div className="text-[8px] text-white/60 py-6 text-center">
                          NO ACTIVE INJURIES. ADVANCE A WEEK WITH INJURY RATE &gt; 0% TO SEE LIVE REPORTS.
                        </div>
                      ) : (
                        activeInjuries.map(({ team, player }) => (
                          <div
                            key={`${team.id}_${player.id}`}
                            className="border border-[#F87171]/45 bg-[#2A1018] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[7px]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamLogo team={team} size="xs" />
                              <div className="min-w-0">
                                <div className="truncate text-white">
                                  <b className="text-[#38BDF8]">{player.position}</b> {player.name} ({player.rating.toFixed(1)}★)
                                </div>
                                <div className="text-[6px] text-[#FCA5A5]">
                                  {team.shortName} · {player.injuryLabel ?? 'INJURED'}
                                </div>
                              </div>
                            </div>
                            <span className="text-[#E8C14B] tabular-nums shrink-0 font-bold">
                              OUT {player.injuredWeeks}W
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </WireBox>
                </div>
                <div className="lg:col-span-5">
                  <WireBox
                    title="RECENT INJURY WIRE & BACKUPS"
                    stageBg="#24142E"
                    className="bg-[#2E1A39]/90 space-y-1.5 max-h-[60vh] overflow-y-auto"
                  >
                    {injuryLog.length === 0 ? (
                      <div className="text-[8px] text-white/60 py-6 text-center">
                        NO INJURIES LOGGED YET THIS SEASON.
                      </div>
                    ) : (
                      injuryLog.map((ev) => {
                        const t = getTeamByIdForEra(ev.teamId, era, save.selectedState);
                        return (
                          <div key={ev.id} className="border border-white/15 bg-[#1D0F26] p-2 text-[7px] space-y-0.5">
                            <div className="flex justify-between text-[#E8C14B]">
                              <span>S{ev.season} WK {ev.week} · {t.shortName}</span>
                              <span>{ev.weeksOut}W</span>
                            </div>
                            <div className="text-white">
                              {ev.position} {ev.playerName} — <span className="text-[#FCA5A5]">{ev.injuryLabel}</span>
                            </div>
                            {ev.backupName && (
                              <div className="text-[6px] text-[#4ADE80]">
                                NEXT MAN UP: {ev.backupName}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </WireBox>
                </div>
              </div>
            )}

            {rosterSubTab === 'PROGRESSION' && (
              <WireBox
                title="OFFSEASON PROGRESSION, BREAKOUTS & BUSTS"
                stageBg="#24142E"
                className="bg-[#2E1A39]/90 space-y-3"
              >
                <div className="grid grid-cols-4 gap-1.5 max-w-md">
                  {(['ALL', 'BREAKOUT', 'BUST', 'DECLINE'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setProgFilter(f)}
                      className={`rb-pixel-btn py-1.5 text-[7px] ${
                        progFilter === f
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-[58vh] overflow-y-auto pr-1">
                  {progList.length === 0 ? (
                    <div className="col-span-full text-[8px] text-white/65 py-8 text-center">
                      {cfg.progressionReport?.length
                        ? 'NO PLAYERS MATCH THIS FILTER.'
                        : 'COMPLETE SEASON 1 AND ADVANCE TO THE NEXT SEASON TO SEE BREAKOUTS, BUSTS, AND DECLINES.'}
                    </div>
                  ) : (
                    progList.map((pr) => {
                      const t = getTeamByIdForEra(pr.teamId, era, save.selectedState);
                      return (
                        <div
                          key={pr.id}
                          className="border border-white/20 bg-[#1D0F26] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[7px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamLogo team={t} size="xs" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span className="truncate text-white font-bold">{pr.playerName}</span>
                                {renderTagBadge(pr.tag)}
                                {pr.isRookie && (
                                  <span className="px-1 py-0.5 text-[5px] bg-[#1E3A8A] border border-[#93C5FD] text-[#93C5FD]">
                                    EX-ROOKIE
                                  </span>
                                )}
                              </div>
                              <div className="text-[6px] text-white/55">
                                {t.shortName} · {pr.position} · AGE {pr.age} · S{pr.season}
                              </div>
                            </div>
                          </div>
                          <div className="text-right tabular-nums shrink-0">
                            <div className="text-white/80">
                              {pr.oldRating.toFixed(1)} → <b className="text-[#E8C14B]">{pr.newRating.toFixed(1)}★</b>
                            </div>
                            <div className={pr.delta >= 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'}>
                              {pr.delta >= 0 ? '+' : ''}{pr.delta.toFixed(1)}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </WireBox>
            )}

            {rosterSubTab === 'RETIREMENTS' && (
              <WireBox
                title={`LEAGUE RETIREMENTS (${retiredLog.length})`}
                stageBg="#24142E"
                className="bg-[#2E1A39]/90 space-y-2"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[60vh] overflow-y-auto pr-1">
                  {retiredLog.length === 0 ? (
                    <div className="col-span-full text-[8px] text-white/65 py-8 text-center">
                      NO RETIREMENTS YET. VETERANS BEGIN RETIRING WHEN YOU ADVANCE TO THE NEXT SEASON.
                    </div>
                  ) : (
                    retiredLog.map((ret) => {
                      const t = getTeamByIdForEra(ret.teamId, era, save.selectedState);
                      return (
                        <div
                          key={ret.id}
                          className="border border-white/25 bg-[#1D0F26] px-2.5 py-2 flex items-center justify-between gap-2 text-[7px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamLogo team={t} size="xs" />
                            <div className="min-w-0">
                              <div className="truncate text-white font-bold">{ret.playerName}</div>
                              <div className="text-[6px] text-white/60">
                                {t.shortName} · {ret.position} · AGE {ret.age} · AFTER S{ret.season}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[#E8C14B] tabular-nums">{ret.finalRating.toFixed(1)}★</div>
                            <div
                              className={`text-[5px] ${
                                ret.peakNote === 'HOF TRACK' ? 'text-[#4ADE80]' : 'text-white/55'
                              }`}
                            >
                              {ret.peakNote}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </WireBox>
            )}
          </div>
        );
      })()}

      {/* TAB 3: LEAGUE MEETINGS & RULE VOTING */}
      {commTab === 'LEAGUE_MEETINGS' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            {/* Bring Up New Rule Proposal Box (Top of Screen) */}
            <WireBox
              title="BRING UP NEW RULE"
              stageBg="#24142E"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="text-[7px] text-white/80">
                PICK A PRESET OR TYPE ANY CUSTOM RULE. WHEN A VOTE PASSES OR YOU FORCE IT, AI AUTOMATICALLY UPDATES THE ENGINE AND TEAMS ADJUST THEIR STRATEGIES.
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
                      setAiRuleStatus(null);
                    }}
                    className="px-2 py-1 border border-[#38BDF8]/60 bg-[#1D0F26] text-[#38BDF8] text-[6px] hover:border-[#E8C14B]"
                  >
                    {p.title.slice(0, 22)}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <select
                  value={propCategory}
                  onChange={(e) => setPropCategory(e.target.value as CommissionerRuleCategory)}
                  className="sm:col-span-4 bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B]"
                >
                  <option value="KICKOFF">KICKOFF / TOUCHBACK</option>
                  <option value="PLAYOFFS">PLAYOFFS</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="STRENGTH">STRENGTH / PARITY</option>
                  <option value="FRONT_OFFICE">FRONT OFFICE / CAP</option>
                  <option value="SCORING">SCORING / PAT</option>
                  <option value="CUSTOM">CUSTOM RULE</option>
                </select>
                <input
                  type="text"
                  maxLength={56}
                  placeholder="RULE TITLE (E.G. 3 DOWNS ONLY OR 8PT TOUCHDOWNS)"
                  value={propTitle}
                  onChange={(e) => {
                    setPropTitle(e.target.value);
                    setPropPendingConfig(undefined);
                    setPropPendingSave(undefined);
                    setAiRuleStatus(null);
                  }}
                  className="sm:col-span-8 bg-[#1D0F26] border-2 border-white px-2.5 py-2 text-[8px] text-white"
                />
              </div>
              <textarea
                rows={2}
                maxLength={180}
                placeholder="DESCRIBE ANY RULE IN PLAIN ENGLISH FOR THE ENGINE..."
                value={propDesc}
                onChange={(e) => {
                  setPropDesc(e.target.value);
                  setPropPendingConfig(undefined);
                  setPropPendingSave(undefined);
                  setAiRuleStatus(null);
                }}
                className="w-full bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-white resize-none"
              />
              {aiRuleStatus && (
                <div
                  className={`border px-2 py-1.5 text-[6px] leading-relaxed ${
                    aiRuleStatus.kind === 'ok'
                      ? 'border-[#4ADE80]/70 bg-[#122B1E] text-[#4ADE80]'
                      : 'border-red-400/70 bg-[#2E131B] text-red-200'
                  }`}
                >
                  {aiRuleStatus.text}
                </div>
              )}
              {(propTitle.trim().length > 0 || propDesc.trim().length > 0) && (() => {
                const hasPreset =
                  (propPendingConfig && Object.keys(propPendingConfig).length > 0) ||
                  (propPendingSave && Object.keys(propPendingSave).length > 0);
                const parsed = hasPreset
                  ? {
                      hasRealEffect: true,
                      summary: `ENGINE MAPPED: ${[
                        ...(propPendingConfig?.onFieldRules?.summaryLabels ?? []),
                        ...Object.keys(propPendingConfig ?? {}).filter((k) => k !== 'onFieldRules'),
                        ...Object.keys(propPendingSave ?? {}),
                      ]
                        .join(' · ')
                        .toUpperCase() || 'ACTIVE RULE'}`,
                    }
                  : parseCommissionerRuleEffect(
                      propTitle || propDesc,
                      propDesc,
                      propCategory
                    );
                return (
                  <div
                    className={`border px-2 py-1 text-[6px] ${
                      parsed.hasRealEffect
                        ? 'border-[#4ADE80]/60 bg-[#122B1E] text-[#4ADE80]'
                        : 'border-[#38BDF8]/60 bg-[#0F1E33] text-[#38BDF8]'
                    }`}
                  >
                    {parsed.hasRealEffect
                      ? parsed.summary
                      : 'AUTO-AI TRANSLATION WILL RUN ON SUBMIT TO MAP THIS RULE TO THE ENGINE'}
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={aiRuleLoading || (!propTitle.trim() && !propDesc.trim())}
                  onClick={() => void handleSubmitRuleProposal('VOTE')}
                  className="rb-pixel-btn bg-[#2855FF] text-white py-2.5 text-[8px] disabled:opacity-45"
                >
                  {aiRuleLoading ? 'VOTING + AI...' : 'HOLD OWNER VOTE'}
                </button>
                <button
                  type="button"
                  disabled={aiRuleLoading || (!propTitle.trim() && !propDesc.trim())}
                  onClick={() => void handleSubmitRuleProposal('FORCE')}
                  className="rb-pixel-btn bg-[#C82323] text-white py-2.5 text-[8px] disabled:opacity-45"
                >
                  {aiRuleLoading ? 'FORCING + AI...' : 'FORCE RULE'}
                </button>
              </div>
              {lastVoteBanner && (
                <div
                  className={`border-2 p-2 text-[7px] space-y-1 ${
                    lastVoteBanner.status === 'REJECTED'
                      ? 'border-red-400 bg-[#2E131B] text-red-200'
                      : 'border-[#4ADE80] bg-[#122B1E] text-[#4ADE80]'
                  }`}
                >
                  <div>
                    {lastVoteBanner.status}: {lastVoteBanner.title} ({lastVoteBanner.yesVotes}-
                    {lastVoteBanner.noVotes}
                    {!lastVoteBanner.forced ? `, NEED ${lastVoteBanner.requiredVotes}` : ' · DECREE'})
                  </div>
                  {lastVoteBanner.strategyPlan && lastVoteBanner.status !== 'REJECTED' && (
                    <div className="text-[6px] text-[#E8C14B] leading-relaxed">
                      AI TEAM ADAPTATION ({lastVoteBanner.strategyPlan.favorsStyle}):{' '}
                      {lastVoteBanner.strategyPlan.summary}
                    </div>
                  )}
                </div>
              )}
            </WireBox>

            {/* TV Partners & Media Revenue Box */}
            <WireBox
              title="TV PARTNERS, TIMESLOTS & MEDIA REVENUE"
              stageBg="#24142E"
              className="bg-[#182238]/95 border-[#38BDF8] space-y-3"
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[8px]">
                <div className="bg-[#0F172A] border border-white/25 p-2">
                  <div className="text-[6px] text-white/60">ANNUAL TV DEAL</div>
                  <div className="text-sm text-[#4ADE80] tabular-nums">
                    ${calcCommissionerMediaDealM(save).toLocaleString()}M
                  </div>
                </div>
                <div className="bg-[#0F172A] border border-white/25 p-2">
                  <div className="text-[6px] text-white/60">BANKED REVENUE</div>
                  <div className="text-sm text-[#E8C14B] tabular-nums">
                    ${Math.round(cfg.leagueRevenueM ?? 0).toLocaleString()}M
                  </div>
                </div>
                <div className="bg-[#0F172A] border border-white/25 p-2 col-span-2 sm:col-span-1">
                  <div className="text-[6px] text-white/60">ERA PARTNERS</div>
                  <div className="text-sm text-[#38BDF8] tabular-nums">
                    {getCommissionerActiveTvPartners(save).length} / {getCommissionerNetworksForEra(era).length}
                  </div>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[7px] text-white/80">
                  SIGN / DROP {era.replace('_', ' ')} BROADCAST PARTNERS (ONLY REAL {era.replace('_', ' ')} NETWORKS):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {getCommissionerNetworksForEra(era).map((net) => {
                    const active = getCommissionerActiveTvPartners(save).includes(net);
                    return (
                      <button
                        key={net}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          onUpdateSave(toggleCommissionerTvPartner(save, net));
                        }}
                        className={`rb-pixel-btn px-2.5 py-1.5 text-[7px] ${
                          active
                            ? 'bg-[#38BDF8] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#111827] text-white/55'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {formatNetworkLabel(net)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <label className="block space-y-1 text-[8px]">
                <div className="flex justify-between">
                  <span className="text-white">MEDIA RIGHTS MULTIPLIER</span>
                  <span className="text-[#E8C14B] tabular-nums">
                    {(cfg.tvDealMultiplier ?? 1).toFixed(2)}X
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.5}
                  step={0.05}
                  value={cfg.tvDealMultiplier ?? 1}
                  onChange={(e) => {
                    const mult = Number(e.target.value);
                    onUpdateSave(
                      updateCommissionerRules(save, {
                        configPatch: { tvDealMultiplier: mult },
                        ruleTitle: `TV RIGHTS ESCALATOR: ${mult.toFixed(2)}X`,
                        ruleSummary: `Broadcast revenue multiplier set to ${mult.toFixed(2)}x.`,
                      })
                    );
                  }}
                  className="w-full accent-[#38BDF8] cursor-pointer"
                />
              </label>
            </WireBox>

            <WireBox
              title="OWNER & COMMISSIONER LEAGUE MEETINGS"
              stageBg="#24142E"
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
                  {(() => {
                    const effInj =
                      typeof cfg.injuryRatePct === 'number'
                        ? cfg.injuryRatePct
                        : cfg.injuryRate === 'LOW'
                          ? 50
                          : cfg.injuryRate === 'HIGH'
                            ? 165
                            : 100;
                    return (
                      <label className="block space-y-1 text-[8px]">
                        <div className="flex justify-between">
                          <span className="text-white">INJURY FREQUENCY</span>
                          <span className="text-[#E8C14B] tabular-nums">
                            {effInj}% ({effInj === 0 ? 'OFF' : effInj <= 60 ? 'LOW' : effInj <= 125 ? 'REAL' : 'HIGH'})
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={200}
                          step={5}
                          value={effInj}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onUpdateSave({
                              ...save,
                              commissionerConfig: {
                                ...cfg,
                                injuryRatePct: val,
                                injuryRate: val <= 60 ? 'LOW' : val >= 140 ? 'HIGH' : 'NORMAL',
                              },
                            });
                          }}
                          className="w-full accent-[#E8C14B] cursor-pointer"
                        />
                      </label>
                    );
                  })()}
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
            {/* Active On-Field Rules Banner */}
            {cfg.onFieldRules &&
              (cfg.onFieldRules.forceDown ||
                cfg.onFieldRules.maxDowns ||
                cfg.onFieldRules.retryOnFail ||
                cfg.onFieldRules.noPunts ||
                cfg.onFieldRules.noFieldGoals ||
                cfg.onFieldRules.noTurnovers ||
                cfg.onFieldRules.noSacks ||
                cfg.onFieldRules.playStyleBan ||
                cfg.onFieldRules.redZoneStart ||
                cfg.onFieldRules.offenseDelta ||
                cfg.onFieldRules.defenseDelta ||
                cfg.onFieldRules.mercyRuleDiff ||
                cfg.onFieldRules.alwaysGoForTwo ||
                cfg.onFieldRules.pointsPerTd ||
                cfg.onFieldRules.pointsPerFg ||
                cfg.onFieldRules.startingYardLine) && (
                <WireBox
                  title="ACTIVE ON-FIELD RULES (LIVE + GAMECAST)"
                  stageBg="#24142E"
                  className="bg-[#122B1E] border-[#4ADE80] space-y-2"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {(cfg.onFieldRules.summaryLabels && cfg.onFieldRules.summaryLabels.length > 0
                      ? cfg.onFieldRules.summaryLabels
                      : [
                          cfg.onFieldRules.forceDown
                            ? `EVERY PLAY ${cfg.onFieldRules.forceDown}TH & ${cfg.onFieldRules.forceYardsToGo ?? 10}`
                            : null,
                          cfg.onFieldRules.maxDowns ? `${cfg.onFieldRules.maxDowns} DOWNS MAX` : null,
                          cfg.onFieldRules.retryOnFail ? 'RETRY ON FAIL' : null,
                          cfg.onFieldRules.noPunts ? 'NO PUNTS' : null,
                          cfg.onFieldRules.noFieldGoals ? 'NO FGs' : null,
                          cfg.onFieldRules.noTurnovers ? 'NO TURNOVERS' : null,
                          cfg.onFieldRules.noSacks ? 'NO SACKS' : null,
                          cfg.onFieldRules.playStyleBan === 'NO_PASS' ? 'RUN ONLY (NO PASS)' : null,
                          cfg.onFieldRules.playStyleBan === 'NO_RUSH' ? 'PASS ONLY (NO RUN)' : null,
                          cfg.onFieldRules.redZoneStart ? 'RED ZONE DRIVES' : null,
                          cfg.onFieldRules.pointsPerTd ? `${cfg.onFieldRules.pointsPerTd}PT TD` : null,
                          cfg.onFieldRules.pointsPerFg ? `${cfg.onFieldRules.pointsPerFg}PT FG` : null,
                          cfg.onFieldRules.mercyRuleDiff
                            ? `MERCY ${cfg.onFieldRules.mercyRuleDiff}+`
                            : null,
                          cfg.onFieldRules.startingYardLine
                            ? `START YD ${cfg.onFieldRules.startingYardLine}`
                            : null,
                          cfg.onFieldRules.offenseDelta
                            ? `OFF ${cfg.onFieldRules.offenseDelta > 0 ? '+' : ''}${cfg.onFieldRules.offenseDelta}`
                            : null,
                          cfg.onFieldRules.defenseDelta
                            ? `DEF ${cfg.onFieldRules.defenseDelta > 0 ? '+' : ''}${cfg.onFieldRules.defenseDelta}`
                            : null,
                        ].filter(Boolean)
                    ).map((lbl) => (
                      <span
                        key={String(lbl)}
                        className="px-2 py-1 bg-[#1A422D] border border-[#4ADE80] text-[#4ADE80] text-[7px]"
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      onUpdateSave(clearCommissionerOnFieldRules(save));
                    }}
                    className="rb-pixel-btn bg-[#7F1D1D] text-white w-full py-1.5 text-[7px]"
                  >
                    CLEAR ON-FIELD RULES
                  </button>
                </WireBox>
              )}

            {/* AI Team Strategy Adaptations */}
            {Object.keys(cfg.teamStrategies ?? {}).length > 0 && (
              <WireBox
                title="AI TEAM RULE ADAPTATIONS"
                stageBg="#24142E"
                className="bg-[#182238]/95 border-[#38BDF8] space-y-2.5"
              >
                {(cfg.activeRuleStrategies ?? []).slice(0, 2).map((plan, idx) => (
                  <div
                    key={`${plan.ruleTitle || 'plan'}_${idx}`}
                    className="border border-[#38BDF8]/50 bg-[#0F172A] p-2 space-y-1 text-[6px]"
                  >
                    <div className="flex items-center justify-between gap-2 text-[#E8C14B]">
                      <span>{plan.ruleTitle || 'ACTIVE RULE'}</span>
                      <span className="text-[#38BDF8]">{plan.favorsStyle}</span>
                    </div>
                    <div className="text-white/85 leading-relaxed">{plan.summary}</div>
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5 text-[6px]">
                      <div className="bg-[#1E293B] p-1 border border-white/10">
                        <span className="text-[#4ADE80]">CONTENDERS:</span> {plan.contenderMove}
                      </div>
                      <div className="bg-[#1E293B] p-1 border border-white/10">
                        <span className="text-[#F472B6]">REBUILDERS:</span> {plan.rebuilderMove}
                      </div>
                    </div>
                  </div>
                ))}
                <div className="max-h-48 overflow-y-auto space-y-1 pr-0.5">
                  {Object.values(cfg.teamStrategies ?? {})
                    .slice(0, 12)
                    .map((st) => {
                      const t = getTeamByIdForEra(st.teamId, era, save.selectedState);
                      return (
                        <div
                          key={st.teamId}
                          className="border border-white/15 bg-[#0F172A]/85 px-2 py-1.5 flex items-center justify-between gap-2 text-[6px]"
                        >
                          <div className="min-w-0">
                            <div className="text-white flex items-center gap-1.5">
                              <span>{t.shortName}</span>
                              <span className="px-1 py-0.5 bg-[#1E3A5F] text-[#38BDF8] text-[5px]">
                                {st.stance.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <div className="text-white/65 truncate">{st.summary}</div>
                          </div>
                          <div className="shrink-0 tabular-nums text-[6px] text-right">
                            <div className={st.offAdj >= 0 ? 'text-[#4ADE80]' : 'text-red-300'}>
                              OFF {st.offAdj >= 0 ? `+${st.offAdj}` : st.offAdj}
                            </div>
                            <div className={st.defAdj >= 0 ? 'text-[#38BDF8]' : 'text-red-300'}>
                              DEF {st.defAdj >= 0 ? `+${st.defAdj}` : st.defAdj}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </WireBox>
            )}

            {/* Rule Vote Ballots History */}
            {(cfg.ruleProposals ?? []).length > 0 && (
              <WireBox
                title="RECENT PROPOSALS & OWNER BALLOTS"
                stageBg="#24142E"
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
                              : pr.status === 'REPEALED'
                                ? 'text-white/50 line-through'
                                : 'text-red-400'
                        }
                      >
                        {pr.status} · {pr.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="tabular-nums text-white/75">
                          {pr.yesVotes}-{pr.noVotes}
                        </span>
                        {(pr.status === 'PASSED' || pr.status === 'FORCED') && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = repealCommissionerRule(save, pr.id);
                              if (res.repealed) {
                                onUpdateSave(res.save);
                                setLastVoteBanner(res.repealed);
                                retroAudio.play('click');
                              }
                            }}
                            className="px-1.5 py-0.5 bg-[#7F1D1D] border border-red-400 text-white text-[6px] hover:bg-[#991B1B]"
                          >
                            REPEAL
                          </button>
                        )}
                      </div>
                    </div>
                    {pr.appliedEffectSummary && (
                      <div className="text-[6px] text-[#38BDF8]">
                        {pr.appliedEffectSummary}
                      </div>
                    )}
                    {pr.status === 'REPEALED' && (
                      <div className="text-[6px] text-white/50">
                        UNDONE S{pr.repealedAtSeason ?? pr.season} WK {pr.repealedAtWeek ?? pr.week}
                      </div>
                    )}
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
              stageBg="#24142E"
              className="bg-[#2E1A39]/90 space-y-2.5 max-h-[50vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => {
                  const next = resetCommissionerRulesToDefault(save);
                  onUpdateSave(next);
                  setLastVoteBanner(null);
                  retroAudio.play('click');
                }}
                className="rb-pixel-btn w-full py-1.5 bg-[#4A325A] border-white/70 text-[#E8C14B] text-[7px] hover:bg-[#5E3F72]"
              >
                UNDO / RESET ALL RULES TO DEFAULT
              </button>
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

      {/* TAB 4: DRAFT, LOTTERY ODDS, FREE AGENCY & TRADES */}
      {commTab === 'TRANSACTIONS' && (() => {
        const faPool =
          cfg.freeAgentPool && cfg.freeAgentPool.length > 0
            ? cfg.freeAgentPool
            : generateCommissionerFreeAgents(save);
        const unsignedFas = faPool.filter((f) => !f.signedByTeamId);
        const signedFas = faPool.filter((f) => Boolean(f.signedByTeamId));
        const tradeList = cfg.tradeQueue ?? [];
        const teamAId = customTradeTeamA || eraTeamsPool[0]?.id || '';
        const teamBId = customTradeTeamB || eraTeamsPool[1]?.id || eraTeamsPool[0]?.id || '';
        const draftState = cfg.draftState;

        return (
          <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: DRAFT LOTTERY ODDS & DRAFT BOARD */}
            <div className="lg:col-span-6 space-y-4">
              <WireBox
                title={
                  cfg.draftOrderMode === 'LOTTERY'
                    ? 'DRAFT LOTTERY & ODDS EDITOR'
                    : 'SEASON DRAFT CONTROL'
                }
                stageBg="#24142E"
                className="bg-[#2E1A39]/90 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[7px] text-white/80">
                  <span>
                    ORDER: <b className="text-[#E8C14B]">{cfg.draftOrderMode ?? 'WORST_FIRST'}</b> · ROUNDS:{' '}
                    <b className="text-[#38BDF8]">{cfg.draftRounds ?? 7}</b> · CLASS:{' '}
                    <b className="text-[#4ADE80]">{cfg.draftTalentVariance ?? 'BALANCED'}</b>
                  </span>
                  <span>
                    PICK TRADING: {cfg.draftPickTradingEnabled !== false ? 'ON' : 'LOCKED'}
                  </span>
                </div>

                {cfg.draftOrderMode === 'LOTTERY' && (
                  <>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'BALANCED', label: 'BALANCED' },
                          { id: 'STEEP_BOTTOM', label: 'STEEP' },
                          { id: 'NBA_FLAT', label: 'FLAT 14%' },
                          { id: 'CUSTOM', label: 'CUSTOM' },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            onUpdateSave(setCommissionerLotteryWeightingMode(save, preset.id));
                          }}
                          className={`rb-pixel-btn py-1.5 text-[6px] ${
                            (cfg.lotteryWeightingMode ?? 'BALANCED') === preset.id
                              ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                              : 'bg-[#1D0F26] text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                      {draftPreview.lotteryTeams.map((lt) => (
                        <div
                          key={lt.team.id}
                          className="border border-white/20 bg-[#1D0F26] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[7px]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-white/60 w-4">#{lt.seedRank}</span>
                            <TeamLogo team={lt.team} size="xs" />
                            <span className="truncate">{lt.team.shortName}</span>
                            <span className="text-white/55 text-[6px] tabular-nums">
                              ({lt.wins}-{lt.losses})
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                retroAudio.play('click');
                                onUpdateSave(setCommissionerTeamLotteryOdds(save, lt.team.id, lt.weight - 2));
                              }}
                              className="px-1.5 py-0.5 border border-white/40 bg-[#2E1A39] text-white"
                            >
                              -
                            </button>
                            <input
                              type="range"
                              min={1}
                              max={60}
                              value={lt.weight}
                              onChange={(e) =>
                                onUpdateSave(
                                  setCommissionerTeamLotteryOdds(save, lt.team.id, Number(e.target.value))
                                )
                              }
                              className="w-16 accent-[#E8C14B] cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                retroAudio.play('click');
                                onUpdateSave(setCommissionerTeamLotteryOdds(save, lt.team.id, lt.weight + 2));
                              }}
                              className="px-1.5 py-0.5 border border-white/40 bg-[#2E1A39] text-white"
                            >
                              +
                            </button>
                            <span className="w-12 text-right text-[#E8C14B] tabular-nums font-bold">
                              {lt.oddsPct.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <div className={cfg.draftOrderMode === 'LOTTERY' ? 'grid grid-cols-2 gap-2 pt-1' : 'pt-1'}>
                  {cfg.draftOrderMode === 'LOTTERY' && (
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('starrating');
                        onUpdateSave(runCommissionerDraftLottery(save));
                      }}
                      className="rb-pixel-btn bg-[#2855FF] text-white py-2 text-[7px]"
                    >
                      RUN DRAFT LOTTERY ▶
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('success');
                      onUpdateSave(runCommissionerDraft(save));
                    }}
                    className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] py-2 text-[7px] w-full rb-no-text-shadow"
                  >
                    RUN SEASON DRAFT ▶
                  </button>
                </div>

                {cfg.draftOrderMode === 'LOTTERY' && draftState?.ranLottery && draftState.lotteryOrderTeamIds.length > 0 && (
                  <div className="border border-[#38BDF8]/60 bg-[#0F1E33] p-2 space-y-1 text-[7px]">
                    <div className="text-[#38BDF8] font-bold">
                      S{draftState.season} LOCKED LOTTERY ORDER (TOP 6):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {draftState.lotteryOrderTeamIds.slice(0, 6).map((tid, idx) => {
                        const t = getTeamByIdForEra(tid, era, save.selectedState);
                        return (
                          <span
                            key={tid}
                            className="px-1.5 py-0.5 bg-[#1D0F26] border border-white/25 text-white"
                          >
                            #{idx + 1} {t.shortName}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </WireBox>

              <WireBox
                title={
                  draftState?.draftExecuted
                    ? `S${draftState.season} DRAFT RESULTS (${draftState.picks.length} PICKS)`
                    : 'PROJECTED ROUND 1 DRAFT ORDER'
                }
                stageBg="#24142E"
                className="bg-[#2E1A39]/90 space-y-1.5 max-h-72 overflow-y-auto"
              >
                {draftState?.draftExecuted && draftState.picks.length > 0
                  ? draftState.picks.slice(0, 48).map((pk) => {
                      const t = getTeamByIdForEra(pk.teamId, era, save.selectedState);
                      return (
                        <div
                          key={`pk_${pk.pickNumber}`}
                          className="border border-white/20 bg-[#1D0F26] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[7px]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[#E8C14B] w-8 shrink-0">
                              R{pk.round}#{pk.pickNumber}
                            </span>
                            <TeamLogo team={t} size="xs" />
                            <span className="truncate text-white">
                              {t.shortName}: <b className="text-[#38BDF8]">{pk.position}</b> {pk.playerName}
                            </span>
                          </div>
                          <span className="text-[#4ADE80] tabular-nums shrink-0">
                            {pk.starRating}★
                          </span>
                        </div>
                      );
                    })
                  : draftPreview.fullDraftOrder.map((slot) => (
                      <div
                        key={`ord_${slot.pick}_${slot.team.id}`}
                        className="border border-white/15 bg-[#1D0F26] px-2.5 py-1 flex items-center justify-between gap-2 text-[7px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[#E8C14B] w-6">#{slot.pick}</span>
                          <TeamLogo team={slot.team} size="xs" />
                          <span className="truncate">{slot.team.name.toUpperCase()}</span>
                        </div>
                        <span className="text-white/70 tabular-nums shrink-0">
                          {slot.wins}-{slot.losses}
                          {cfg.draftOrderMode === 'LOTTERY' && slot.isLottery ? ' · LOT' : ''}
                        </span>
                      </div>
                    ))}
              </WireBox>
            </div>

            {/* RIGHT: FREE AGENCY / TRANSFER PORTAL + TRADE DESK */}
            <div className="lg:col-span-6 space-y-4">
              <WireBox
                title={
                  era === 'COLLEGE'
                    ? `TRANSFER PORTAL (${unsignedFas.length} OPEN)`
                    : `FREE AGENCY POOL (${unsignedFas.length} AVAILABLE)`
                }
                stageBg="#24142E"
                className="bg-[#2E1A39]/90 space-y-2.5"
              >
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('success');
                      onUpdateSave(simCommissionerFreeAgencyWave(save));
                    }}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-3 py-1.5 text-[7px]"
                  >
                    SIM FA WAVE (TOP 4) ▶
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      onUpdateSave({
                        ...save,
                        commissionerConfig: {
                          ...cfg,
                          freeAgentPool: generateCommissionerFreeAgents(save),
                        },
                      });
                    }}
                    className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-1.5 text-[7px]"
                  >
                    REFRESH POOL
                  </button>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {faPool.slice(0, 14).map((fa) => {
                    const selectedTeam =
                      faTargetTeams[fa.id] || fa.bestFitTeamId || eraTeamsPool[0]?.id || save.teamId;
                    const signedTeam = fa.signedByTeamId
                      ? getTeamByIdForEra(fa.signedByTeamId, era, save.selectedState)
                      : null;
                    return (
                      <div
                        key={fa.id}
                        className="border border-white/20 bg-[#1D0F26] px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[7px]"
                      >
                        <div className="min-w-0">
                          <div className="text-white truncate">
                            <b className="text-[#38BDF8] mr-1">{fa.position}</b>
                            {fa.name.toUpperCase()} · <span className="text-[#E8C14B]">{fa.starRating}★</span>
                          </div>
                          <div className="text-[6px] text-white/60">
                            AGE {fa.age}
                            {era !== 'HIGH_SCHOOL' ? ` · ASKING $${fa.askingSalaryM}M` : ''}
                          </div>
                        </div>

                        {signedTeam ? (
                          <span className="text-[#4ADE80] border border-[#4ADE80]/50 px-2 py-0.5 text-[6px]">
                            SIGNED: {signedTeam.shortName}
                          </span>
                        ) : (
                          <div className="flex items-center gap-1 shrink-0">
                            <select
                              value={selectedTeam}
                              onChange={(e) =>
                                setFaTargetTeams((prev) => ({
                                  ...prev,
                                  [fa.id]: e.target.value,
                                }))
                              }
                              className="bg-[#120919] border border-white/40 px-1.5 py-1 text-[6px] text-[#E8C14B]"
                            >
                              {eraTeamsPool.slice(0, 36).map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.shortName}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                retroAudio.play('success');
                                const seeded =
                                  cfg.freeAgentPool && cfg.freeAgentPool.length > 0
                                    ? save
                                    : {
                                        ...save,
                                        commissionerConfig: { ...cfg, freeAgentPool: faPool },
                                      };
                                onUpdateSave(signCommissionerFreeAgent(seeded, fa.id, selectedTeam));
                              }}
                              className="rb-pixel-btn bg-[#E8C14B] text-[#0B1E46] px-2 py-1 text-[6px] rb-no-text-shadow"
                            >
                              SIGN ▶
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {signedFas.length > 0 && (
                  <div className="text-[6px] text-[#4ADE80]">
                    {signedFas.length} SIGNINGS COMPLETED THIS WINDOW
                  </div>
                )}
              </WireBox>

              <WireBox
                title="LEAGUE TRADE DESK (APPROVE / VETO / FORCE)"
                stageBg="#24142E"
                className="bg-[#2E1A39]/90 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      onUpdateSave(generateCommissionerTradeRumors(save, 3));
                    }}
                    className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-1.5 text-[7px]"
                  >
                    FIND TRADE RUMORS ▶
                  </button>
                  <span className="text-[6px] text-white/70">
                    PENDING: {tradeList.filter((t) => t.status === 'PENDING').length}
                  </span>
                </div>

                {/* Custom Trade Builder */}
                <div className="border border-white/25 bg-[#190D22] p-2.5 space-y-2 text-[7px]">
                  <div className="text-[#E8C14B]">PROPOSE / FORCE CUSTOM TRADE</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={teamAId}
                      onChange={(e) => setCustomTradeTeamA(e.target.value)}
                      className="bg-[#120919] border border-white/40 px-1.5 py-1 text-[7px] text-white"
                    >
                      {eraTeamsPool.slice(0, 36).map((t) => (
                        <option key={`ta_${t.id}`} value={t.id}>
                          {t.shortName}
                        </option>
                      ))}
                    </select>
                    <select
                      value={teamBId}
                      onChange={(e) => setCustomTradeTeamB(e.target.value)}
                      className="bg-[#120919] border border-white/40 px-1.5 py-1 text-[7px] text-white"
                    >
                      {eraTeamsPool.slice(0, 36).map((t) => (
                        <option key={`tb_${t.id}`} value={t.id}>
                          {t.shortName}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={customTradeGivesA}
                      onChange={(e) => setCustomTradeGivesA(e.target.value)}
                      placeholder="TEAM A SENDS"
                      className="bg-[#120919] border border-white/30 px-2 py-1 text-[6px] text-[#38BDF8]"
                    />
                    <input
                      type="text"
                      value={customTradeGivesB}
                      onChange={(e) => setCustomTradeGivesB(e.target.value)}
                      placeholder="TEAM B SENDS"
                      className="bg-[#120919] border border-white/30 px-2 py-1 text-[6px] text-[#4ADE80]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!teamAId || !teamBId || teamAId === teamBId}
                    onClick={() => {
                      retroAudio.play('success');
                      onUpdateSave(
                        proposeCustomCommissionerTrade(save, {
                          teamAId,
                          teamBId,
                          teamAGives: customTradeGivesA,
                          teamBGives: customTradeGivesB,
                          autoApprove: true,
                        })
                      );
                    }}
                    className="rb-pixel-btn bg-[#E8C14B] text-[#0B1E46] w-full py-1.5 text-[7px] rb-no-text-shadow disabled:opacity-45"
                  >
                    EXECUTE COMMISSIONER TRADE ▶
                  </button>
                </div>

                {/* Trade Rumors Queue */}
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {tradeList.length === 0 ? (
                    <div className="text-[7px] text-white/65 text-center py-3">
                      NO ACTIVE TRADES. CLICK &quot;FIND TRADE RUMORS&quot; ABOVE.
                    </div>
                  ) : (
                    tradeList.map((tr) => {
                      const tA = getTeamByIdForEra(tr.teamAId, era, save.selectedState);
                      const tB = getTeamByIdForEra(tr.teamBId, era, save.selectedState);
                      return (
                        <div
                          key={tr.id}
                          className="border border-white/25 bg-[#1D0F26] p-2 space-y-1.5 text-[7px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#E8C14B]">
                              {tA.shortName} ↔ {tB.shortName}
                            </span>
                            <span
                              className={
                                tr.status === 'APPROVED'
                                  ? 'text-[#4ADE80]'
                                  : tr.status === 'VETOED'
                                    ? 'text-red-400'
                                    : 'text-[#38BDF8]'
                              }
                            >
                              {tr.status}
                            </span>
                          </div>
                          <div className="text-[6px] text-white/85">
                            {tA.shortName} SENDS: <b className="text-[#38BDF8]">{tr.teamAGives}</b> ·{' '}
                            {tB.shortName} SENDS: <b className="text-[#4ADE80]">{tr.teamBGives}</b>
                          </div>
                          {tr.status === 'PENDING' && (
                            <div className="grid grid-cols-3 gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  retroAudio.play('success');
                                  onUpdateSave(actOnCommissionerTrade(save, tr.id, 'APPROVE'));
                                }}
                                className="rb-pixel-btn bg-[#39B44A] text-white py-1 text-[6px]"
                              >
                                APPROVE
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  retroAudio.play('error');
                                  onUpdateSave(actOnCommissionerTrade(save, tr.id, 'VETO'));
                                }}
                                className="rb-pixel-btn bg-[#C82323] text-white py-1 text-[6px]"
                              >
                                VETO
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  retroAudio.play('click');
                                  onUpdateSave(actOnCommissionerTrade(save, tr.id, 'FORCE_BLOCKBUSTER'));
                                }}
                                className="rb-pixel-btn bg-[#7C3AED] text-white py-1 text-[6px]"
                              >
                                FORCE DEAL
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </WireBox>
            </div>
          </div>
        );
      })()}

      {/* TAB 5: COMMISSIONER LEGACY & HOF */}
      {commTab === 'LEGACY' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-4">
            <WireBox
              title="COMMISSIONER HALL OF FAME RESUME"
              stageBg="#24142E"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="bg-[#1B0F24] border-2 border-[#E8C14B] p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[7px] text-[#38BDF8]">COMMISSIONER LEGACY SCORE</div>
                  <div className="text-2xl text-[#E8C14B] rb-shadow tabular-nums">
                    {legacySummary.legacyScore.toLocaleString()}
                  </div>
                  <div className="text-[8px] text-[#4ADE80] mt-0.5">{legacySummary.hofVerdict}</div>
                </div>
                <div className="text-right">
                  <div className="text-[7px] text-white/65">HOF TRACK</div>
                  <div className="text-xl text-white tabular-nums">{legacySummary.hofPct}%</div>
                </div>
              </div>

              <div className="space-y-1 text-[7px]">
                <div className="flex justify-between">
                  <span className="text-white/80">CANTON COMMISSIONER PROGRESS</span>
                  <span className="text-[#E8C14B] tabular-nums">{legacySummary.hofPct}%</span>
                </div>
                <div className="w-full h-3 bg-[#120918] border border-white/40 overflow-hidden">
                  <div
                    className="h-full bg-[#E8C14B]"
                    style={{ width: `${legacySummary.hofPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1 text-[7px]">
                <div className="flex justify-between">
                  <span className="text-white/80">OWNER &amp; FAN APPROVAL RATING</span>
                  <span className="text-[#38BDF8] tabular-nums">{legacySummary.approvalRating}%</span>
                </div>
                <div className="w-full h-3 bg-[#120918] border border-white/40 overflow-hidden">
                  <div
                    className={`h-full ${
                      legacySummary.approvalRating >= 65
                        ? 'bg-[#39B44A]'
                        : legacySummary.approvalRating >= 40
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#EF4444]'
                    }`}
                    style={{ width: `${legacySummary.approvalRating}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[7px]">
                {[
                  { label: 'SEASONS GOVERNED', val: legacySummary.seasonsGoverned },
                  { label: 'CHAMPIONS CROWNED', val: legacySummary.championsCrowned },
                  { label: 'RULES PASSED / FORCED', val: `${legacySummary.rulesPassed} / ${legacySummary.rulesForced}` },
                  { label: 'WIRE CASES RULED', val: legacySummary.decisionsResolved },
                  { label: 'LIVE WATCHED / REFFED', val: `${legacySummary.gamesWatchedLive} / ${legacySummary.gamesReffed}` },
                  { label: 'DRAFTS / LOTTERIES', val: `${legacySummary.draftsRun} / ${legacySummary.lotteriesRun}` },
                  { label: 'TRADES / FA SIGNED', val: `${legacySummary.tradesHandled} / ${legacySummary.fasSigned}` },
                  { label: 'BANKED REVENUE', val: `$${legacySummary.totalRevenueM.toLocaleString()}M` },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="border border-white/20 bg-[#1D0F26] px-2.5 py-2"
                  >
                    <div className="text-[6px] text-white/60">{stat.label}</div>
                    <div className="text-[9px] text-[#E8C14B] tabular-nums mt-0.5">{stat.val}</div>
                  </div>
                ))}
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <WireBox
              title="COMMISSIONER MILESTONE PLAQUES"
              stageBg="#24142E"
              className="bg-[#2E1A39]/90"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {legacySummary.trophyCase.map((tr) => (
                  <div
                    key={tr.id}
                    className={`border-2 p-3 space-y-1 ${
                      tr.earned
                        ? 'bg-[#122B1E] border-[#E8C14B]'
                        : 'bg-[#1A0E24] border-white/25 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[6px]">
                      <span className="text-[#38BDF8]">{tr.eraTag}</span>
                      <span className={tr.earned ? 'text-[#4ADE80]' : 'text-white/50'}>
                        {tr.earned ? 'EARNED ★' : 'LOCKED'}
                      </span>
                    </div>
                    <div className="text-[9px] text-[#E8C14B]">{tr.label}</div>
                    <div className="text-[7px] text-white/80 normal-case">{tr.detail}</div>
                  </div>
                ))}
              </div>
            </WireBox>

            <WireBox
              title="SEASON CHAMPION VAULT"
              stageBg="#24142E"
              className="bg-[#2E1A39]/90 space-y-2"
            >
              {(save.history ?? []).length === 0 ? (
                <div className="text-[8px] text-white/70 py-3">
                  FINISH SEASON {save.seasonNumber} PLAYOFFS TO RECORD YOUR FIRST CHAMPIONSHIP ERA IN THE VAULT.
                </div>
              ) : (
                (save.history ?? []).map((h) => {
                  const t = getTeamByIdForEra(h.teamId || save.teamId, era, save.selectedState);
                  return (
                    <div
                      key={`leg_hist_${h.seasonNumber}`}
                      className="border border-white/25 bg-[#1D0F26] px-3 py-2 flex items-center justify-between gap-2 text-[8px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[#E8C14B] shrink-0">S{h.seasonNumber}</span>
                        <TeamLogo team={t} size="xs" />
                        <span className="truncate">{h.teamName.toUpperCase()}</span>
                      </div>
                      <span className="text-[#4ADE80] tabular-nums shrink-0">
                        {h.wins ?? 0}-{h.losses ?? 0} · {(h.awards?.[0] || h.finish || 'CHAMPION').toUpperCase()}
                      </span>
                    </div>
                  );
                })
              )}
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
      {/* INTERACTIVE LIVE GAMECAST MODAL */}
      {gamecastTarget && (() => {
        const homeT = getTeamByIdForEra(gamecastTarget.fixture.homeTeamId, era, save.selectedState);
        const awayT = getTeamByIdForEra(gamecastTarget.fixture.awayTeamId, era, save.selectedState);
        const safeNet = sanitizeCommissionerFixtureNetwork(gamecastTarget.fixture.network, era);
        return (
          <GamecastModal
            mode="COMMISSIONER"
            homeTeam={homeT}
            awayTeam={awayT}
            homeRatings={overrides[homeT.id]}
            awayRatings={overrides[awayT.id]}
            quarterMinutes={save.quarterLength}
            weekLabel={
              gamecastTarget.playoffMatchId
                ? 'PLAYOFFS'
                : `WEEK ${save.week}${gamecastTarget.fixture.kickoffTime ? ` · ${gamecastTarget.fixture.kickoffTime}` : ''}`
            }
            onFieldRules={cfg.onFieldRules}
            scoringBoostPct={cfg.scoringBoostPct ?? 0}
            networkLabel={formatNetworkLabel(safeNet)}
            chatterItems={cfg.teamChatter ?? []}
            onClose={() => setGamecastTarget(null)}
            onJumpIn={(opts) =>
              handleLaunchWatchGame(
                { ...gamecastTarget.fixture, network: safeNet },
                gamecastTarget.playoffMatchId,
                Boolean(opts?.openRef)
              )
            }
            onSaveFinal={(awayPts, homePts) => {
              const updated = gamecastTarget.playoffMatchId
                ? recordCommissionerPlayoffMatchResult(
                    save,
                    gamecastTarget.playoffMatchId,
                    awayPts,
                    homePts
                  )
                : forceCommissionerGameOutcome(save, gamecastTarget.fixture.id, awayPts, homePts);
              onUpdateSave(updated);
              const savedFix = gamecastTarget.playoffMatchId
                ? null
                : (updated.commissionerFixtures ?? []).find((f) => f.id === gamecastTarget.fixture.id) ?? null;
              if (savedFix) {
                setLastSimFinalBanner({
                  fixture: savedFix,
                  headline: `FINAL: ${awayT.shortName} ${awayPts} — ${homeT.shortName} ${homePts}`,
                });
              }
            }}
          />
        );
      })()}

      {/* FLEX TV PARTNER & KICKOFF TIME MODAL */}
      {flexFix && (() => {
        const awayT = getTeamByIdForEra(flexFix.awayTeamId, era, save.selectedState);
        const homeT = getTeamByIdForEra(flexFix.homeTeamId, era, save.selectedState);
        const curNet = sanitizeCommissionerFixtureNetwork(flexFix.network, era);
        const slots = COMMISH_TIMESLOTS_BY_ERA[era];
        return (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 select-none">
            <div className="w-full max-w-md bg-[#1B1330] border-4 border-[#38BDF8] p-4 space-y-4 shadow-[0_8px_0_#000]">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10px] text-[#38BDF8]">FLEX SCHEDULE &amp; TV PARTNER</div>
                <button
                  type="button"
                  onClick={() => setFlexFix(null)}
                  className="rb-pixel-btn bg-[#4A325A] text-white px-2 py-1 text-[7px]"
                >
                  CLOSE
                </button>
              </div>
              <div className="text-[8px] text-[#E8C14B]">
                {awayT.name.toUpperCase()} @ {homeT.name.toUpperCase()} (WK {flexFix.week})
              </div>
              <div className="space-y-1.5">
                <div className="text-[7px] text-white/75">SELECT KICKOFF WINDOW &amp; TIME:</div>
                <div className="grid grid-cols-1 gap-1.5">
                  {slots.map((slot) => {
                    const selected = flexFix.kickoffTime === slot.kickoffTime;
                    return (
                      <button
                        key={slot.kickoffTime}
                        type="button"
                        onClick={() => {
                          retroAudio.play('success');
                          const nextNet = getCommissionerActiveTvPartners(save).includes(slot.defaultNetwork)
                            ? slot.defaultNetwork
                            : curNet;
                          const updated = updateCommissionerFixtureSchedule(
                            save,
                            flexFix.id,
                            nextNet,
                            slot.kickoffTime,
                            slot.windowLabel
                          );
                          onUpdateSave(updated);
                          const refreshed = (updated.commissionerFixtures ?? []).find((f) => f.id === flexFix.id) ?? null;
                          setFlexFix(refreshed);
                        }}
                        className={`rb-pixel-btn px-3 py-2 text-[7px] flex items-center justify-between ${
                          selected
                            ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#120C21] text-white'
                        }`}
                      >
                        <span>{slot.windowLabel} · {slot.kickoffTime}</span>
                        <span>{formatNetworkLabel(slot.defaultNetwork)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-[7px] text-white/75">
                  TV PARTNER (AUTO-MATCHES TIME — PICK A DIFFERENT WINDOW ABOVE TO OVERRIDE):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {getCommissionerNetworksForEra(era).map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        const matchedSlot = getCommissionerSlotForNetwork(era, net);
                        const updated = updateCommissionerFixtureSchedule(
                          save,
                          flexFix.id,
                          net,
                          matchedSlot.kickoffTime,
                          matchedSlot.windowLabel
                        );
                        onUpdateSave(updated);
                        const refreshed = (updated.commissionerFixtures ?? []).find((f) => f.id === flexFix.id) ?? null;
                        setFlexFix(refreshed);
                      }}
                      className={`rb-pixel-btn px-2.5 py-1.5 text-[7px] ${
                        curNet === net
                          ? 'bg-[#38BDF8] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#120C21] text-white'
                      }`}
                    >
                      {formatNetworkLabel(net)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
