import { CareerEra, CareerHistoryEntry, CareerSave, LeagueTeam, StatLine } from '../types/career';
import { getTeamByIdForEra } from '../data/teams';

export interface LegacyTrophySlot {
  id: string;
  eraTag: string;
  label: string;
  detail: string;
  earned: boolean;
}

export interface LegacyEraNode {
  era: Exclude<CareerEra, 'RETIRED'>;
  label: string;
  reached: boolean;
  isCurrent: boolean;
  stats: StatLine;
  currentTeam: LeagueTeam | null;
  entries: Array<{ entry: CareerHistoryEntry; team: LeagueTeam }>;
}

export interface CareerLegacyBreakdown {
  legacyScore: number;
  hofPct: number;
  hofVerdict: string;
  simMultiplier: number;
  difficultyMultiplier: number;
  lifeBonus: number;
  trophyCase: LegacyTrophySlot[];
  eraTimeline: LegacyEraNode[];
}

export function getLegacySimMultiplier(save: CareerSave | null | undefined): number {
  if (!save) return 1;
  const totalGames = Math.max(0, Number(save.careerStats?.games) || 0);
  const simGames = Math.max(0, Math.min(totalGames, Number(save.simulatedGames) || 0));
  if (totalGames <= 0 || simGames <= 0) return 1;
  const playedRatio = (totalGames - simGames) / totalGames;
  // 100% played = 1.0x, 50% simmed = 0.7x, 100% simmed = 0.4x
  return Math.max(0.4, Math.min(1, Number((0.4 + playedRatio * 0.6).toFixed(3))));
}

export function getLegacyDifficultyMultiplier(save: CareerSave | null | undefined): number {
  switch (save?.difficulty) {
    case 'Easy':
      return 0.85;
    case 'Hard':
      return 1.2;
    case 'Extreme':
      return 1.4;
    case 'Dynamic':
    case 'Medium':
    default:
      return 1.0;
  }
}

export function getLegacyLifeBonus(save: CareerSave | null | undefined): number {
  if (!save) return 0;
  const p = save.player;
  const rel = p?.relationships;
  const avgRel = rel
    ? ((Number(rel.coach) || 0) +
        (Number(rel.teammates) || 0) +
        (Number(rel.fans) || 0) +
        (Number(rel.agent) || 0) +
        (Number(rel.gpa) || 0)) /
      5
    : 50;
  const relBonus = avgRel >= 80 ? 80 : avgRel >= 65 ? 40 : avgRel >= 50 ? 15 : 0;
  const moraleVal = Number(p?.morale) || 0;
  const moraleBonus = moraleVal >= 85 ? 25 : moraleVal >= 70 ? 10 : 0;
  const gpaVal = Number(rel?.gpa) || 0;
  const gpaBonus = gpaVal >= 85 ? 30 : gpaVal >= 70 ? 15 : 0;
  const achBonus = Math.min(360, (save.achievements?.length || 0) * 18);
  const itemBonus = Math.min(240, (p?.ownedItemIds?.length || 0) * 12);
  const nilBonus = Math.min(150, (p?.contract?.nilDeals?.length || 0) * 25);
  return Math.round(relBonus + moraleBonus + gpaBonus + achBonus + itemBonus + nilBonus);
}

export interface CommissionerLegacySummary {
  legacyScore: number;
  hofPct: number;
  hofVerdict: string;
  approvalRating: number;
  seasonsGoverned: number;
  championsCrowned: number;
  rulesPassed: number;
  rulesForced: number;
  decisionsResolved: number;
  gamesWatchedLive: number;
  gamesReffed: number;
  draftsRun: number;
  lotteriesRun: number;
  tradesHandled: number;
  fasSigned: number;
  totalRevenueM: number;
  trophyCase: LegacyTrophySlot[];
}

export function getCommissionerLegacySummary(save: CareerSave): CommissionerLegacySummary {
  const cfg = save.commissionerConfig;
  const seasonsGoverned = Math.max(0, (save.seasonNumber || 1) - 1 + (save.history?.length ? 0 : 0));
  const championsCrowned = (save.history || []).length;
  const proposals = cfg?.ruleProposals ?? [];
  const rulesPassed = proposals.filter((p) => p.status === 'PASSED').length;
  const rulesForced = proposals.filter((p) => p.status === 'FORCED').length;
  const decisionsResolved = (cfg?.commishDecisions ?? []).filter((d) => d.resolved).length;
  const gamesWatchedLive = Math.max(
    cfg?.gamesWatchedLive ?? 0,
    (cfg?.completedFixturesHistory ?? []).filter((f) => f.watchedLive).length
  );
  const gamesReffed = cfg?.gamesReffed ?? 0;
  const draftsRun = cfg?.draftState?.draftExecuted ? Math.max(1, seasonsGoverned) : seasonsGoverned;
  const lotteriesRun = cfg?.draftState?.ranLottery ? 1 : 0;
  const tradesHandled = (cfg?.tradeQueue ?? []).filter((t) => t.status !== 'PENDING').length;
  const fasSigned = (cfg?.freeAgentPool ?? []).filter((f) => Boolean(f.signedByTeamId)).length;
  const totalRevenueM = Math.round(cfg?.leagueRevenueM ?? 0);
  const approvalRating = Math.max(10, Math.min(100, Math.round(cfg?.approvalRating ?? 75)));
  const tvCount = cfg?.tvPartners?.length ?? 0;

  const rawPoints =
    championsCrowned * 700 +
    seasonsGoverned * 350 +
    rulesPassed * 180 +
    rulesForced * 110 +
    decisionsResolved * 165 +
    gamesWatchedLive * 95 +
    gamesReffed * 145 +
    draftsRun * 220 +
    lotteriesRun * 140 +
    tradesHandled * 90 +
    fasSigned * 45 +
    Math.min(1800, Math.round(totalRevenueM * 0.08)) +
    tvCount * 75 +
    Math.max(0, (save.week || 1) - 1) * 30;

  const approvalMult = 0.75 + (approvalRating / 100) * 0.45; // 0.80x .. 1.20x
  const legacyScore = Math.max(0, Math.round(rawPoints * approvalMult));
  const hofPct = Math.max(0, Math.min(100, Math.round((legacyScore / 5000) * 100)));

  const hofVerdict =
    hofPct >= 90
      ? 'PETE ROZELLE TITAN'
      : hofPct >= 70
        ? 'HALL OF FAME COMMISH'
        : hofPct >= 45
          ? 'MODERN ARCHITECT'
          : hofPct >= 20
            ? 'OWNER FAVORITE'
            : 'ROOKIE COMMISH';

  const trophyCase: LegacyTrophySlot[] = [
    {
      id: 'comm_inaugural',
      eraTag: 'YEAR 1',
      label: 'LEAGUE STEWARD',
      detail: 'Complete Season 1 & Crown Champion',
      earned: championsCrowned >= 1,
    },
    {
      id: 'comm_gavel',
      eraTag: 'RULES',
      label: 'IRON GAVEL',
      detail: 'Pass or Enact 5+ Rule Changes',
      earned: rulesPassed + rulesForced >= 5,
    },
    {
      id: 'comm_mogul',
      eraTag: 'MEDIA',
      label: 'BROADCAST MOGUL',
      detail: 'Bank $2,500M+ in League Revenue',
      earned: totalRevenueM >= 2500,
    },
    {
      id: 'comm_zebra',
      eraTag: 'ON-FIELD',
      label: 'CHIEF REFEREE',
      detail: 'Officiate or Watch 3+ Live Broadcasts',
      earned: gamesWatchedLive >= 3 || gamesReffed >= 2,
    },
    {
      id: 'comm_mediator',
      eraTag: 'WIRE',
      label: 'TRUTH ARBITER',
      detail: 'Resolve 4+ League Wire Rulings',
      earned: decisionsResolved >= 4,
    },
    {
      id: 'comm_dynasty',
      eraTag: 'LEGACY',
      label: 'CANTON COMMISH',
      detail: 'Crown 3+ Champions / 75%+ HOF',
      earned: championsCrowned >= 3 || hofPct >= 75,
    },
  ];

  return {
    legacyScore,
    hofPct,
    hofVerdict,
    approvalRating,
    seasonsGoverned: Math.max(championsCrowned, save.seasonNumber - 1),
    championsCrowned,
    rulesPassed,
    rulesForced,
    decisionsResolved,
    gamesWatchedLive,
    gamesReffed,
    draftsRun,
    lotteriesRun,
    tradesHandled,
    fasSigned,
    totalRevenueM,
    trophyCase,
  };
}

export function getCareerLegacyBreakdown(save: CareerSave): CareerLegacyBreakdown {
  if (save.careerMode === 'COMMISSIONER') {
    const comm = getCommissionerLegacySummary(save);
    const eraKey: Exclude<CareerEra, 'RETIRED'> =
      save.era === 'RETIRED' ? 'NFL' : save.era;
    const entries = (save.history || []).map((entry) => ({
      entry,
      team: getTeamByIdForEra(entry.teamId || save.teamId, eraKey, save.selectedState),
    }));
    const eraLabels: Record<Exclude<CareerEra, 'RETIRED'>, string> = {
      HIGH_SCHOOL: 'HIGH SCHOOL',
      COLLEGE: 'COLLEGE',
      NFL: 'PRO NFL',
    };
    return {
      legacyScore: comm.legacyScore,
      hofPct: comm.hofPct,
      hofVerdict: comm.hofVerdict,
      simMultiplier: 1,
      difficultyMultiplier: getLegacyDifficultyMultiplier(save),
      lifeBonus: Math.round(comm.approvalRating * 2),
      trophyCase: comm.trophyCase,
      eraTimeline: [
        {
          era: eraKey,
          label: `${eraLabels[eraKey]} COMMISH`,
          reached: true,
          isCurrent: true,
          stats: save.careerStats,
          currentTeam: getTeamByIdForEra(save.teamId, eraKey, save.selectedState),
          entries,
        },
      ],
    };
  }

  const st = save.careerStats;
  const totalYds = Math.round((st.passYards || 0) + (st.rushYards || 0) + (st.recYards || 0));
  const totalTds = Math.round((st.passTD || 0) + (st.rushTD || 0) + (st.recTD || 0));
  const totalDef = Math.round((st.tackles || 0) + (st.sacks || 0) * 6 + (st.defInt || 0) * 12);
  const totalFg = Math.round((st.fgMade || 0) * 10 + (st.xpMade || 0) * 2);
  const rings = save.trophies.length;
  const mvps = Math.round(Number(st.mvpAwards) || 0);
  const games = Math.round(Number(st.games) || 0);

  const simMultiplier = getLegacySimMultiplier(save);
  const difficultyMultiplier = getLegacyDifficultyMultiplier(save);
  const lifeBonus = getLegacyLifeBonus(save);
  const baseScore =
    rings * 450 +
    mvps * 350 +
    totalTds * 18 +
    totalYds * 0.14 +
    totalDef * 1.4 +
    totalFg +
    games * 12 +
    (save.player.level || 1) * 35;
  const legacyScore = Math.round(baseScore * simMultiplier * difficultyMultiplier + lifeBonus);

  const hofPct = Math.max(0, Math.min(100, Math.round((legacyScore / 5000) * 100)));
  const hofVerdict =
    hofPct >= 90
      ? 'FIRST-BALLOT LEGEND'
      : hofPct >= 70
        ? 'HALL OF FAME LOCK'
        : hofPct >= 45
          ? 'PRO BOWL CALIBER'
          : hofPct >= 20
            ? 'RISING CONTENDER'
            : 'ROOKIE RESUME';

  const trophiesUpper = save.trophies.map((t) => t.toUpperCase());
  const hasHsChamp = trophiesUpper.some((t) => t.includes('STATE') || t.includes('HIGH SCHOOL'));
  const hasConfChamp = trophiesUpper.some((t) => t.includes('CONFERENCE') || t.includes('BOWL'));
  const hasNatty = trophiesUpper.some((t) => t.includes('NATIONAL') || t.includes('CFP') || t.includes('D2'));
  const hasRetroBowl = trophiesUpper.some((t) => t.includes('RETRO BOWL') || t.includes('SUPER BOWL'));

  const trophyCase: LegacyTrophySlot[] = [
    {
      id: 'hs_state',
      eraTag: 'HIGH SCHOOL',
      label: 'STATE CHAMPION',
      detail: 'Win HS State Title',
      earned: hasHsChamp,
    },
    {
      id: 'cfb_conf',
      eraTag: 'COLLEGE',
      label: 'CONF / BOWL CHAMP',
      detail: 'Win College Title or Bowl',
      earned: hasConfChamp || hasNatty,
    },
    {
      id: 'cfb_natty',
      eraTag: 'COLLEGE',
      label: 'NATIONAL CHAMP',
      detail: 'Win National Championship',
      earned: hasNatty,
    },
    {
      id: 'nfl_ring',
      eraTag: 'PRO NFL',
      label: 'RETRO BOWL CHAMP',
      detail: `${rings} Total Rings`,
      earned: hasRetroBowl || (save.era === 'NFL' && rings > 0),
    },
  ];

  const eraOrder: Array<Exclude<CareerEra, 'RETIRED'>> = ['HIGH_SCHOOL', 'COLLEGE', 'NFL'];
  const eraLabels: Record<Exclude<CareerEra, 'RETIRED'>, string> = {
    HIGH_SCHOOL: 'HIGH SCHOOL',
    COLLEGE: 'COLLEGE',
    NFL: 'PRO NFL',
  };
  const currentOrderIdx =
    save.era === 'RETIRED' ? 3 : eraOrder.indexOf(save.era);

  const eraTimeline: LegacyEraNode[] = eraOrder.map((era, idx) => {
    const entries = (save.history || [])
      .filter((h) => h.era === era)
      .map((entry) => ({
        entry,
        team: getTeamByIdForEra(entry.teamId || save.teamId, era, save.selectedState),
      }));
    const isCurrent = save.era === era;
    const reached = isCurrent || idx < currentOrderIdx || entries.length > 0;
    const stats = save.careerByEra[era];
    const currentTeam = isCurrent ? getTeamByIdForEra(save.teamId, save.era, save.selectedState) : null;
    return {
      era,
      label: eraLabels[era],
      reached,
      isCurrent,
      stats,
      currentTeam,
      entries,
    };
  });

  return {
    legacyScore,
    hofPct,
    hofVerdict,
    simMultiplier,
    difficultyMultiplier,
    lifeBonus,
    trophyCase,
    eraTimeline,
  };
}
