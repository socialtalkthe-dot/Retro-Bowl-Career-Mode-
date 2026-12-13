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
  trophyCase: LegacyTrophySlot[];
  eraTimeline: LegacyEraNode[];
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

  const legacyScore = Math.round(
    rings * 450 +
      mvps * 350 +
      totalTds * 18 +
      totalYds * 0.14 +
      totalDef * 1.4 +
      totalFg +
      games * 12 +
      (save.player.level || 1) * 35
  );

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
    trophyCase,
    eraTimeline,
  };
}
