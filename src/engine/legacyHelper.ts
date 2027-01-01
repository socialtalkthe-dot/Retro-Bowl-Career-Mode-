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

export function getCareerLegacyBreakdown(save: CareerSave): CareerLegacyBreakdown {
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
