import { ALL_TEAMS, getTeamById } from '../data/teams';
import { CareerHistoryEntry, CareerSave, LeagueTeam, StatLine } from '../types/career';
import { getPlayerLegacyScore } from './careerEngine';

export interface TrophyCaseSlot {
  id: string;
  label: string;
  eraTag: string;
  earned: boolean;
  detail: string;
}

export interface LegacyEraSummary {
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  label: string;
  reached: boolean;
  isCurrent: boolean;
  stats: StatLine;
  entries: Array<{
    entry: CareerHistoryEntry;
    team: LeagueTeam;
  }>;
  currentTeam: LeagueTeam | null;
}

export interface CareerLegacyBreakdown {
  legacyScore: number;
  hofPct: number;
  hofVerdict: string;
  trophyCase: TrophyCaseSlot[];
  eraTimeline: LegacyEraSummary[];
}

export function resolveHistoryTeam(entry: CareerHistoryEntry, fallbackTeamId: string): LeagueTeam {
  if (entry.teamId) return getTeamById(entry.teamId);
  const cleanName = (entry.teamName || '').trim().toLowerCase();
  const byName = ALL_TEAMS.find((t) => t.name.toLowerCase() === cleanName);
  if (byName) return byName;
  return getTeamById(fallbackTeamId);
}

export function getCareerLegacyBreakdown(save: CareerSave): CareerLegacyBreakdown {
  const legacyScore = getPlayerLegacyScore(save);
  const trophies = save.trophies ?? [];
  const history = save.history ?? [];
  const mvpAwards = Math.round(Number(save.careerStats.mvpAwards) || 0);

  const scorePart = Math.min(52, Math.round((legacyScore / 2600) * 52));
  const trophyPart = Math.min(28, trophies.length * 9);
  const mvpPart = Math.min(12, mvpAwards * 6);
  const eraPart =
    save.era === 'NFL' || save.era === 'RETIRED'
      ? 12
      : save.era === 'COLLEGE'
        ? 6
        : 2;
  const hofPct = Math.max(0, Math.min(100, scorePart + trophyPart + mvpPart + eraPart));

  const hofVerdict =
    hofPct >= 85
      ? 'FIRST-BALLOT LOCK'
      : hofPct >= 60
        ? 'HALL OF FAME FINALIST'
        : hofPct >= 30
          ? 'RISING LEGEND'
          : 'EARLY CHAPTER';

  const hasStateChamp = trophies.some((t) => /state/i.test(t));
  const hasFiveStar = (save.player.recruitingStars ?? 0) >= 5;
  const hasAllAmerican =
    history.some((h) => h.awards.some((a) => /all-american/i.test(a))) ||
    trophies.some((t) => /cfp|bowl|national|fcs|d2/i.test(t));
  const hasHeisman =
    history.some(
      (h) =>
        h.era === 'COLLEGE' &&
        h.awards.some((a) => /trophy|heisman|all-american/i.test(a))
    ) ||
    (save.era === 'COLLEGE' && mvpAwards >= 1);
  const hasFirstRound = Boolean(save.draftInfo && save.draftInfo.round === 1);
  const hasLeagueMvp =
    history.some((h) => h.awards.some((a) => /mvp|all-pro/i.test(a))) ||
    ((save.era === 'NFL' || save.era === 'RETIRED') && mvpAwards >= 1);
  const hasRetroBowl = trophies.some((t) => /retro bowl/i.test(t));

  const trophyCase: TrophyCaseSlot[] = [
    {
      id: 'state_champ',
      label: 'STATE CHAMP',
      eraTag: 'HS',
      earned: hasStateChamp,
      detail: hasStateChamp ? 'STATE TITLE WON' : 'WIN STATE FINALS',
    },
    {
      id: 'five_star',
      label: '5-STAR RECRUIT',
      eraTag: 'HS',
      earned: hasFiveStar,
      detail: `${save.player.recruitingStars}★ PROSPECT`,
    },
    {
      id: 'all_american',
      label: 'ALL-AMERICAN',
      eraTag: 'COL',
      earned: hasAllAmerican,
      detail: hasAllAmerican ? 'CFP / ALL-AMERICAN' : 'DOMINATE COLLEGE',
    },
    {
      id: 'heisman',
      label: 'HEISMAN WINNER',
      eraTag: 'COL',
      earned: hasHeisman,
      detail: hasHeisman ? 'COLLEGE POY HONOR' : 'WIN COL POY / MVP',
    },
    {
      id: 'first_round',
      label: '1ST RD DRAFT PICK',
      eraTag: 'NFL',
      earned: hasFirstRound,
      detail: save.draftInfo
        ? `RD ${save.draftInfo.round} · PK ${save.draftInfo.pick}`
        : 'ENTER NFL DRAFT',
    },
    {
      id: 'league_mvp',
      label: 'LEAGUE MVP',
      eraTag: 'NFL',
      earned: hasLeagueMvp,
      detail: `${mvpAwards} CAREER MVP`,
    },
    {
      id: 'retro_bowl',
      label: 'RETRO BOWL CHAMP',
      eraTag: 'NFL',
      earned: hasRetroBowl,
      detail: hasRetroBowl ? 'CHAMPIONSHIP RING' : 'WIN RETRO BOWL',
    },
  ];

  const myTeam = getTeamById(save.teamId);
  const erasOrder: Array<{ era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'; label: string }> = [
    { era: 'HIGH_SCHOOL', label: 'HIGH SCHOOL' },
    { era: 'COLLEGE', label: 'COLLEGE' },
    { era: 'NFL', label: 'PRO / NFL' },
  ];

  const eraTimeline: LegacyEraSummary[] = erasOrder.map(({ era, label }) => {
    const entries = history
      .filter((h) => h.era === era)
      .map((entry) => ({
        entry,
        team: resolveHistoryTeam(entry, save.teamId),
      }));
    const stats = save.careerByEra[era];
    const isCurrent = save.era === era;
    const reached =
      isCurrent ||
      entries.length > 0 ||
      (stats?.games ?? 0) > 0 ||
      (era === 'HIGH_SCHOOL' && (save.era === 'COLLEGE' || save.era === 'NFL' || save.era === 'RETIRED')) ||
      (era === 'COLLEGE' && (save.era === 'NFL' || save.era === 'RETIRED'));
    return {
      era,
      label,
      reached,
      isCurrent,
      stats,
      entries,
      currentTeam: isCurrent ? myTeam : null,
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
