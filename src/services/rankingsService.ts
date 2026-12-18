import {
  collection,
  doc,
  type DocumentData,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  type QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  ensureFirebaseAnonymousSession,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { CareerSave, Position } from '../types/career';

export type GlobalRegion = 'US' | 'INTL';

export type RankLeague =
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'All-Pro'
  | 'Retro Legend';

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
  isPublic?: boolean;
}

const RANKINGS_STORAGE_KEY = 'rb_local_rankings_store_v1';

const VALID_POSITIONS = new Set<Position>([
  'QB',
  'RB',
  'WR',
  'TE',
  'OL',
  'DL',
  'LB',
  'DB',
  'CB',
  'S',
  'K',
  'P',
  'KR',
  'PR',
]);

export function sanitizeFirestoreId(raw: string): string {
  const clean = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  return clean || 'player_anon';
}

export function toFirestoreActorUid(rawUid: string): string {
  const clean = String(rawUid || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 124);
  if (!clean) return '';
  if (clean.startsWith('guest_') || clean.startsWith('acc_')) {
    return clean.length >= 6 ? clean : `${clean}_user`;
  }
  return `acc_${clean}`;
}

export function resolveFirestoreActorUid(rawUid: string): string {
  const user = auth?.currentUser;
  if (user && user.uid) {
    return sanitizeFirestoreId(user.uid);
  }
  const clean = String(rawUid || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  if (!clean) return '';
  if (clean.startsWith('guest_') || clean.startsWith('acc_') || clean.length > 20) {
    return clean;
  }
  return `guest_${clean}`;
}

function clampInt(val: unknown, min: number, max: number, fallback = min): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeCountryCode(code?: string): string {
  const c = String(code || 'US')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);
  return c.length >= 2 ? c : 'US';
}

function sanitizeRankingPayload(profile: RankingProfile, uid: string) {
  const countryCode = normalizeCountryCode(profile.countryCode);
  const region: GlobalRegion = countryCode === 'US' ? 'US' : profile.region === 'US' ? 'US' : 'INTL';
  const onlineElo = clampInt(profile.onlineElo, 100, 4000, 1000);
  const legacyScore = clampInt(profile.legacyScore, 0, 100000, 0);
  const position: Position = VALID_POSITIONS.has(profile.position) ? profile.position : 'QB';
  const starRating = Math.max(
    1.0,
    Math.min(5.0, Math.round((Number(profile.starRating) || 3.0) * 10) / 10)
  );
  return {
    uid,
    displayName: (String(profile.displayName || 'Player').trim() || 'Player').slice(0, 40),
    region,
    countryCode,
    favoriteTeamId: String(profile.favoriteTeamId || 'nfl_kc').slice(0, 64) || 'nfl_kc',
    onlineElo,
    onlineWins: clampInt(profile.onlineWins, 0, 100000, 0),
    onlineLosses: clampInt(profile.onlineLosses, 0, 100000, 0),
    onlineLeague: getEloLeague(onlineElo),
    legacyScore,
    careerLeague: getCareerLeague(legacyScore),
    careerTitles: clampInt(profile.careerTitles, 0, 100, 0),
    careerYards: clampInt(profile.careerYards, 0, 500000, 0),
    careerTDs: clampInt(profile.careerTDs, 0, 5000, 0),
    careerGames: clampInt(profile.careerGames, 0, 1000, 0),
    position,
    starRating,
    isPublic: true,
  };
}

export function getEloLeague(elo: number): RankLeague {
  if (elo >= 2200) return 'Retro Legend';
  if (elo >= 1900) return 'All-Pro';
  if (elo >= 1650) return 'Diamond';
  if (elo >= 1400) return 'Platinum';
  if (elo >= 1200) return 'Gold';
  if (elo >= 1050) return 'Silver';
  return 'Bronze';
}

export function getCareerLeague(legacy: number): RankLeague {
  if (legacy >= 45000) return 'Retro Legend';
  if (legacy >= 28000) return 'All-Pro';
  if (legacy >= 15000) return 'Diamond';
  if (legacy >= 8000) return 'Platinum';
  if (legacy >= 4000) return 'Gold';
  if (legacy >= 1500) return 'Silver';
  return 'Bronze';
}

export function getLeagueBadgeColor(league: RankLeague): string {
  switch (league) {
    case 'Retro Legend':
      return 'bg-[#E8C14B] text-black border-white';
    case 'All-Pro':
      return 'bg-[#DC2626] text-white border-[#E8C14B]';
    case 'Diamond':
      return 'bg-[#0EA5E9] text-white border-white';
    case 'Platinum':
      return 'bg-[#64748B] text-white border-white';
    case 'Gold':
      return 'bg-[#CA8A04] text-black border-white';
    case 'Silver':
      return 'bg-[#94A3B8] text-black border-white';
    case 'Bronze':
    default:
      return 'bg-[#78350F] text-[#FDE68A] border-[#D97706]';
  }
}

export function calculateNewElo(
  myElo: number,
  oppElo: number,
  won: boolean,
  margin = 0
): number {
  const safeMy = Math.max(100, Math.min(4000, Number(myElo) || 1000));
  const safeOpp = Math.max(100, Math.min(4000, Number(oppElo) || 1000));
  const expected = 1 / (1 + Math.pow(10, (safeOpp - safeMy) / 400));
  const marginMult = 1 + Math.min(0.45, Math.abs(Number(margin) || 0) * 0.02);
  const delta = Math.round(32 * marginMult * ((won ? 1 : 0) - expected));
  return Math.max(100, Math.min(4000, safeMy + delta));
}

export function calculateLegacyScore(save: CareerSave | null | undefined): number {
  if (!save) return 0;
  const c = save.careerStats;
  const yards = (Number(c.passYards) || 0) + (Number(c.rushYards) || 0) + (Number(c.recYards) || 0);
  const tds = (Number(c.passTD) || 0) + (Number(c.rushTD) || 0) + (Number(c.recTD) || 0);
  const defImpact =
    (Number(c.tackles) || 0) * 18 +
    (Number(c.sacks) || 0) * 110 +
    (Number(c.defInt) || 0) * 160 +
    (Number(c.tfl) || 0) * 45 +
    (Number(c.forcedFumbles) || 0) * 140;
  const kickImpact = (Number(c.fgMade) || 0) * 85 + (Number(c.xpMade) || 0) * 15;
  const olImpact = (Number(c.blocks) || 0) * 22 + (Number(c.pancakes) || 0) * 95;
  const titles = save.trophies?.length || 0;
  const mvpAwards = Number(c.mvpAwards) || 0;
  const eraBonus =
    save.era === 'RETIRED'
      ? 3500
      : save.era === 'NFL'
        ? 1800
        : save.era === 'COLLEGE'
          ? 750
          : 200;
  const wins = (save.history || []).reduce((acc, h) => {
    const w = parseInt(String(h.record || '0-0').split('-')[0] || '0', 10);
    return acc + (Number.isFinite(w) ? w : 0);
  }, 0);
  const starRating = Math.max(1, Math.min(5, Number(save.player?.starRating) || 3));

  return Math.max(
    0,
    Math.min(
      100000,
      Math.round(
        yards * 0.45 +
          tds * 95 +
          defImpact +
          kickImpact +
          olImpact +
          titles * 1400 +
          mvpAwards * 1200 +
          eraBonus +
          wins * 140 +
          starRating * 300
      )
    )
  );
}

function readLocalRankings(): RankingProfile[] {
  try {
    const raw = localStorage.getItem(RANKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RankingProfile[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalRankings(list: RankingProfile[]): void {
  try {
    localStorage.setItem(RANKINGS_STORAGE_KEY, JSON.stringify(list.slice(0, 2000)));
  } catch {
    // Ignore storage issues
  }
}

export function upsertLocalRankingRecord(
  profile: RankingProfile,
  staleAliasUid?: string
): void {
  const existing = readLocalRankings();
  const next = [
    profile,
    ...existing.filter(
      (p) => p.uid !== profile.uid && (!staleAliasUid || p.uid !== staleAliasUid)
    ),
  ];
  writeLocalRankings(next);
}

export function getAllSeededAndLocalRankings(
  region: 'ALL' | GlobalRegion = 'ALL'
): RankingProfile[] {
  const all = readLocalRankings();
  if (region === 'ALL') return all;
  return all.filter((p) => p.region === region);
}

export async function upsertRankingToFirestore(profile: RankingProfile): Promise<void> {
  if (!db) return;
  const user = (await ensureFirebaseAnonymousSession()) ?? auth?.currentUser ?? null;
  if (!user || !user.uid) return;
  const safeUid = sanitizeFirestoreId(user.uid);
  if (!safeUid) return;
  if (
    user.emailVerified &&
    profile.uid &&
    !profile.uid.startsWith('guest_') &&
    profile.uid !== user.uid &&
    profile.uid !== safeUid
  ) {
    return;
  }

  const docRef = doc(db, 'rankings', safeUid);
  const payload = sanitizeRankingPayload(profile, safeUid);
  const staleAlias =
    profile.uid && profile.uid !== safeUid && profile.uid.startsWith('guest_')
      ? profile.uid
      : undefined;
  upsertLocalRankingRecord(payload, staleAlias);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const { uid: _uid, ...mutableFields } = payload;
      await updateDoc(docRef, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, `rankings/${safeUid}`);
    } catch {
      // Logged structured FirestoreErrorInfo without breaking local fallback
    }
  }
}

export async function fetchMyRankingFromFirestore(uid: string): Promise<RankingProfile | null> {
  if (!db) return null;
  const user = (await ensureFirebaseAnonymousSession()) ?? auth?.currentUser ?? null;
  const safeUid = user?.uid
    ? sanitizeFirestoreId(user.uid)
    : sanitizeFirestoreId(uid);
  if (!safeUid || safeUid.startsWith('guest_')) return null;
  try {
    const snap = await getDoc(doc(db, 'rankings', safeUid));
    if (!snap.exists()) return null;
    const data = snap.data() as RankingProfile;
    upsertLocalRankingRecord(data);
    return data;
  } catch {
    return null;
  }
}

export type LeaderboardSortKey = 'ELO' | 'LEGACY';

export interface RankingsPageResult {
  profiles: RankingProfile[];
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  usedFallback: boolean;
}

export async function fetchFirestoreRankingsPage(params: {
  region?: 'ALL' | GlobalRegion;
  board?: LeaderboardSortKey;
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  forceFallbackQuery?: boolean;
  myUidHint?: string | null;
}): Promise<RankingsPageResult> {
  const region = params.region ?? 'ALL';
  const board = params.board ?? 'ELO';
  const safeLimit = Math.max(1, Math.min(100, Math.round(params.pageSize ?? 100)));
  const orderField = board === 'LEGACY' ? 'legacyScore' : 'onlineElo';

  if (!db) {
    return {
      profiles: params.cursor ? [] : getAllSeededAndLocalRankings(region),
      nextCursor: null,
      hasMore: false,
      usedFallback: true,
    };
  }
  await ensureFirebaseAnonymousSession().catch(() => null);
  try {
    let snap;
    let usedFallback = Boolean(params.forceFallbackQuery);
    if (!usedFallback) {
      try {
        const orderedQ = params.cursor
          ? query(
              collection(db, 'rankings'),
              where('isPublic', '==', true),
              orderBy(orderField, 'desc'),
              startAfter(params.cursor),
              limit(safeLimit)
            )
          : query(
              collection(db, 'rankings'),
              where('isPublic', '==', true),
              orderBy(orderField, 'desc'),
              limit(safeLimit)
            );
        snap = await getDocs(orderedQ);
      } catch {
        usedFallback = true;
      }
    }
    if (!snap) {
      const fallbackQ = params.cursor
        ? query(
            collection(db, 'rankings'),
            where('isPublic', '==', true),
            startAfter(params.cursor),
            limit(safeLimit)
          )
        : query(
            collection(db, 'rankings'),
            where('isPublic', '==', true),
            limit(safeLimit)
          );
      snap = await getDocs(fallbackQ);
    }

    const remote: RankingProfile[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as RankingProfile;
      if (data && data.uid) {
        remote.push(data);
      }
    });

    const nextCursor =
      snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    const hasMore = snap.docs.length === safeLimit;

    if (region === 'ALL') {
      const existingLocal = readLocalRankings();
      const remoteIds = new Set(remote.map((r) => r.uid));
      const mergedLocal = [
        ...remote,
        ...existingLocal.filter((p) => !remoteIds.has(p.uid)),
      ];
      const myActorUid = params.myUidHint ? resolveFirestoreActorUid(params.myUidHint) : '';
      const myLocal =
        !params.cursor && myActorUid
          ? existingLocal.find((p) => p.uid === myActorUid || p.uid === params.myUidHint)
          : undefined;
      writeLocalRankings(mergedLocal);

      const pageRows =
        myLocal && !remoteIds.has(myLocal.uid) ? [...remote, myLocal] : remote;
      pageRows.sort((a, b) =>
        board === 'LEGACY'
          ? (Number(b.legacyScore) || 0) - (Number(a.legacyScore) || 0)
          : (Number(b.onlineElo) || 0) - (Number(a.onlineElo) || 0)
      );
      return { profiles: pageRows, nextCursor, hasMore, usedFallback };
    }

    for (const r of remote) {
      upsertLocalRankingRecord(r);
    }
    const filtered = remote.filter((p) => p.region === region);
    filtered.sort((a, b) =>
      board === 'LEGACY'
        ? (Number(b.legacyScore) || 0) - (Number(a.legacyScore) || 0)
        : (Number(b.onlineElo) || 0) - (Number(a.onlineElo) || 0)
    );
    return { profiles: filtered, nextCursor, hasMore, usedFallback };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, 'rankings');
    } catch {
      // Fallback safely to cached rankings
    }
    return {
      profiles: params.cursor ? [] : getAllSeededAndLocalRankings(region),
      nextCursor: null,
      hasMore: false,
      usedFallback: true,
    };
  }
}

export async function fetchFirestoreRankings(
  region: 'ALL' | GlobalRegion = 'ALL',
  myUidHint?: string | null
): Promise<RankingProfile[]> {
  const page = await fetchFirestoreRankingsPage({
    region,
    board: 'ELO',
    pageSize: 100,
    myUidHint,
  });
  return page.profiles;
}

export async function recordOnlineMatchToFirestore(params: {
  mode: 'SOLO_PVP' | 'COOP_VS_PVP';
  homeTeamName: string;
  awayTeamName: string;
  homeScore: number;
  awayScore: number;
  participantUids?: string[];
  hostUid?: string;
}): Promise<void> {
  if (!db) return;
  const user = (await ensureFirebaseAnonymousSession()) ?? auth?.currentUser ?? null;
  if (!user || !user.uid) return;
  const safeUid = sanitizeFirestoreId(user.uid);
  if (!safeUid) return;

  const matchId = sanitizeFirestoreId(`m_${Date.now()}_${safeUid.slice(0, 12)}`);
  const normalizedParticipants = (params.participantUids || []).map((u) =>
    sanitizeFirestoreId(u)
  );
  const participants = Array.from(
    new Set([safeUid, ...normalizedParticipants.filter(Boolean)])
  ).slice(0, 10);

  try {
    await setDoc(doc(db, 'onlineMatches', matchId), {
      matchId,
      hostUid: safeUid,
      mode: params.mode,
      homeTeamName: (params.homeTeamName || 'HOME').trim().slice(0, 48) || 'HOME',
      awayTeamName: (params.awayTeamName || 'AWAY').trim().slice(0, 48) || 'AWAY',
      homeScore: clampInt(params.homeScore, 0, 200, 0),
      awayScore: clampInt(params.awayScore, 0, 200, 0),
      participantUids: participants,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, `onlineMatches/${matchId}`);
    } catch {
      // Non-fatal log
    }
  }
}

export async function upsertMyRankingProfile(params: {
  uid: string;
  displayName: string;
  region: GlobalRegion;
  countryCode: string;
  favoriteTeamId?: string;
  position?: Position;
  save?: CareerSave | null;
  exhibitionStats?: {
    yards: number;
    tds: number;
    games?: number;
  };
  onlineEloDelta?: {
    won: boolean;
    oppElo: number;
    margin: number;
  };
}): Promise<RankingProfile> {
  const user = (await ensureFirebaseAnonymousSession()) ?? auth?.currentUser ?? null;
  const safeUid = user?.uid
    ? sanitizeFirestoreId(user.uid)
    : resolveFirestoreActorUid(params.uid) || params.uid;
  const localExisting = readLocalRankings().find(
    (p) => p.uid === safeUid || p.uid === params.uid
  );
  const remoteExisting = user?.uid ? await fetchMyRankingFromFirestore(safeUid) : null;
  const existing = remoteExisting ?? localExisting;

  const prevElo = existing?.onlineElo ?? 1000;
  const nextElo = params.onlineEloDelta
    ? calculateNewElo(
        prevElo,
        params.onlineEloDelta.oppElo,
        params.onlineEloDelta.won,
        params.onlineEloDelta.margin
      )
    : prevElo;
  const exhLegacy = params.exhibitionStats
    ? Math.round(
        Math.max(0, params.exhibitionStats.yards) * 0.45 +
          Math.max(0, params.exhibitionStats.tds) * 95
      )
    : 0;
  const legacy = Math.max(
    existing?.legacyScore ?? 0,
    calculateLegacyScore(params.save),
    (existing?.legacyScore ?? 0) + (params.exhibitionStats ? Math.round(exhLegacy * 0.5) : 0)
  );
  const saveYds = params.save
    ? params.save.careerStats.passYards +
      params.save.careerStats.rushYards +
      params.save.careerStats.recYards
    : 0;
  const saveTds = params.save
    ? params.save.careerStats.passTD +
      params.save.careerStats.rushTD +
      params.save.careerStats.recTD
    : 0;

  const profile: RankingProfile = {
    uid: safeUid,
    displayName: params.displayName,
    region: params.region,
    countryCode: params.countryCode,
    favoriteTeamId:
      params.save?.teamId ?? params.favoriteTeamId ?? existing?.favoriteTeamId ?? 'nfl_kc',
    onlineElo: nextElo,
    onlineWins:
      (existing?.onlineWins ?? 0) + (params.onlineEloDelta?.won ? 1 : 0),
    onlineLosses:
      (existing?.onlineLosses ?? 0) +
      (params.onlineEloDelta && !params.onlineEloDelta.won ? 1 : 0),
    onlineLeague: getEloLeague(nextElo),
    legacyScore: legacy,
    careerLeague: getCareerLeague(legacy),
    careerTitles: Math.max(
      existing?.careerTitles ?? 0,
      params.save?.trophies.length ?? 0
    ),
    careerYards: Math.max(
      existing?.careerYards ?? 0,
      saveYds,
      (existing?.careerYards ?? 0) + Math.max(0, Math.round(params.exhibitionStats?.yards ?? 0))
    ),
    careerTDs: Math.max(
      existing?.careerTDs ?? 0,
      saveTds,
      (existing?.careerTDs ?? 0) + Math.max(0, Math.round(params.exhibitionStats?.tds ?? 0))
    ),
    careerGames: Math.max(
      existing?.careerGames ?? 0,
      params.save?.careerStats.games ?? 0,
      (existing?.careerGames ?? 0) + Math.max(0, Math.round(params.exhibitionStats?.games ?? 0))
    ),
    position:
      params.save?.player.position ?? params.position ?? existing?.position ?? 'QB',
    starRating: params.save?.player.starRating ?? existing?.starRating ?? 3.0,
    isPublic: true,
  };
  upsertLocalRankingRecord(profile);
  await upsertRankingToFirestore(profile);
  return profile;
}
