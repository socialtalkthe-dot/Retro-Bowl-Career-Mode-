import { CareerSave, Position } from '../types/career';

export type RankLeague =
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'All-Pro'
  | 'Retro Legend';

export type GlobalRegion = 'US' | 'INTL';

export interface RankingProfile {
  uid: string;
  displayName: string;
  region: GlobalRegion;
  countryCode: string;
  favoriteTeamId: string;
  onlineElo: number;
  onlineWins: number;
  onlineLosses: number;
  onlineLeague: RankLeague;
  legacyScore: number;
  careerLeague: RankLeague;
  careerTitles: number;
  careerYards: number;
  careerTDs: number;
  careerGames: number;
  position: Position;
  starRating: number;
  isPublic: boolean;
}

const LOCAL_RANKINGS_KEY = 'rb_local_rankings_store_v2';


export function getEloLeague(elo: number): RankLeague {
  if (elo >= 2200) return 'Retro Legend';
  if (elo >= 1900) return 'All-Pro';
  if (elo >= 1650) return 'Diamond';
  if (elo >= 1400) return 'Platinum';
  if (elo >= 1200) return 'Gold';
  if (elo >= 1050) return 'Silver';
  return 'Bronze';
}

export function getCareerLeague(legacyScore: number): RankLeague {
  if (legacyScore >= 45000) return 'Retro Legend';
  if (legacyScore >= 28000) return 'All-Pro';
  if (legacyScore >= 15000) return 'Diamond';
  if (legacyScore >= 8000) return 'Platinum';
  if (legacyScore >= 4000) return 'Gold';
  if (legacyScore >= 1500) return 'Silver';
  return 'Bronze';
}

export function getLeagueBadgeColor(league: RankLeague): string {
  switch (league) {
    case 'Retro Legend':
      return 'bg-[#ffdd00] border-[#000000] text-[#000000]';
    case 'All-Pro':
      return 'bg-[#dc2626] border-[#000000] text-white';
    case 'Diamond':
      return 'bg-[#0284c7] border-[#000000] text-white';
    case 'Platinum':
      return 'bg-[#7e22ce] border-[#000000] text-white';
    case 'Gold':
      return 'bg-[#d97706] border-[#000000] text-white';
    case 'Silver':
      return 'bg-[#64748b] border-[#000000] text-white';
    default:
      return 'bg-[#78350f] border-[#000000] text-[#fde68a]';
  }
}

export function calculateLegacyScore(save: CareerSave | null): number {
  if (!save) return 0;
  const c = save.careerStats;
  const yards = c.passYards + c.rushYards + c.recYards;
  const tds = c.passTD + c.rushTD + c.recTD;
  const defImpact =
    c.tackles * 18 + c.sacks * 110 + c.defInt * 160 + c.tfl * 45 + c.forcedFumbles * 140;
  const kickImpact = c.fgMade * 85 + c.xpMade * 15;
  const olImpact = c.blocks * 22 + c.pancakes * 95;
  const titlesScore = save.trophies.length * 1400;
  const mvpScore = c.mvpAwards * 1200;
  const eraBonus =
    save.era === 'RETIRED' ? 3500 : save.era === 'NFL' ? 1800 : save.era === 'COLLEGE' ? 750 : 200;
  const wins = save.history.reduce((acc, h) => {
    const w = parseInt(h.record.split('-')[0] || '0', 10);
    return acc + (Number.isFinite(w) ? w : 0);
  }, 0);
  const raw =
    Math.round(yards * 0.45) +
    tds * 95 +
    defImpact +
    kickImpact +
    olImpact +
    titlesScore +
    mvpScore +
    eraBonus +
    wins * 140 +
    Math.round(save.player.starRating * 300);
  return Math.max(0, Math.min(100000, Math.round(raw)));
}

export function calculateNewElo(
  myElo: number,
  oppElo: number,
  won: boolean,
  margin: number
): number {
  const expected = 1 / (1 + Math.pow(10, (oppElo - myElo) / 400));
  const actual = won ? 1 : 0;
  const marginMult = 1 + Math.min(0.45, Math.abs(margin) * 0.02);
  const delta = Math.round(32 * marginMult * (actual - expected));
  return Math.max(100, Math.min(4000, myElo + delta));
}

function readLocalRankingsMap(): Record<string, RankingProfile> {
  try {
    const raw = localStorage.getItem(LOCAL_RANKINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, RankingProfile>;
    if (!parsed || typeof parsed !== 'object') return {};
    const cleaned: Record<string, RankingProfile> = {};
    for (const [uid, profile] of Object.entries(parsed)) {
      if (!uid.startsWith('seed_') && profile && !String(profile.uid || '').startsWith('seed_')) {
        cleaned[uid] = profile;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

export function upsertLocalRankingRecord(profile: RankingProfile) {
  try {
    const map = readLocalRankingsMap();
    map[profile.uid] = profile;
    localStorage.setItem(LOCAL_RANKINGS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

export function getAllSeededAndLocalRankings(
  regionFilter: 'ALL' | GlobalRegion = 'ALL'
): RankingProfile[] {
  const local = readLocalRankingsMap();
  return Object.values(local).filter(
    (p) => !p.uid.startsWith('seed_') && (regionFilter === 'ALL' || p.region === regionFilter)
  );
}

export async function fetchGlobalRankings(
  regionFilter: 'ALL' | GlobalRegion = 'ALL'
): Promise<RankingProfile[]> {
  return getAllSeededAndLocalRankings(regionFilter);
}

export async function fetchMyRankingProfile(uid: string): Promise<RankingProfile | null> {
  const map = readLocalRankingsMap();
  return map[uid] ?? null;
}

export async function upsertMyRankingProfile(params: {
  uid?: string;
  displayName: string;
  region: GlobalRegion;
  countryCode: string;
  save: CareerSave | null;
  onlineEloDelta?: { won: boolean; oppElo: number; margin: number };
}): Promise<RankingProfile | null> {
  const uid = params.uid || 'local_player';
  const existing = readLocalRankingsMap()[uid] ?? null;

  let onlineElo = existing?.onlineElo ?? 1000;
  let onlineWins = existing?.onlineWins ?? 0;
  let onlineLosses = existing?.onlineLosses ?? 0;

  if (params.onlineEloDelta) {
    onlineElo = calculateNewElo(
      onlineElo,
      params.onlineEloDelta.oppElo,
      params.onlineEloDelta.won,
      params.onlineEloDelta.margin
    );
    if (params.onlineEloDelta.won) onlineWins += 1;
    else onlineLosses += 1;
  }

  const save = params.save;
  const legacyFromSave = calculateLegacyScore(save);
  const legacyScore = Math.max(existing?.legacyScore ?? 0, legacyFromSave);
  const careerTitles = Math.max(existing?.careerTitles ?? 0, save?.trophies.length ?? 0);
  const careerYards = Math.max(
    existing?.careerYards ?? 0,
    save ? save.careerStats.passYards + save.careerStats.rushYards + save.careerStats.recYards : 0
  );
  const careerTDs = Math.max(
    existing?.careerTDs ?? 0,
    save ? save.careerStats.passTD + save.careerStats.rushTD + save.careerStats.recTD : 0
  );
  const careerGames = Math.max(existing?.careerGames ?? 0, save?.careerStats.games ?? 0);
  const countryCode = (params.countryCode || 'US').toUpperCase().slice(0, 4) || 'US';
  const region: GlobalRegion = countryCode === 'US' ? 'US' : params.region;

  const profile: RankingProfile = {
    uid,
    displayName: params.displayName.trim().slice(0, 40) || 'Player',
    region,
    countryCode,
    favoriteTeamId: save?.teamId || existing?.favoriteTeamId || 'nfl_kc',
    onlineElo,
    onlineWins,
    onlineLosses,
    onlineLeague: getEloLeague(onlineElo),
    legacyScore,
    careerLeague: getCareerLeague(legacyScore),
    careerTitles,
    careerYards,
    careerTDs,
    careerGames,
    position: save?.player.position || existing?.position || 'QB',
    starRating: Number((save?.player.starRating ?? existing?.starRating ?? 3.0).toFixed(1)),
    isPublic: true,
  };

  upsertLocalRankingRecord(profile);
  return profile;
}

export async function recordOnlineMatchResult(params: {
  matchId: string;
  mode: 'COOP_VS_PVP' | 'SOLO_PVP';
  homeTeamName: string;
  awayTeamName: string;
  homeScore: number;
  awayScore: number;
  participantUids: string[];
}): Promise<void> {
  try {
    const key = 'rb_online_match_history_v1';
    const existing = JSON.parse(localStorage.getItem(key) || '[]') as unknown[];
    existing.unshift({ ...params, recordedAt: Date.now() });
    localStorage.setItem(key, JSON.stringify(existing.slice(0, 50)));
  } catch {
    // Ignore quota issues
  }
}
