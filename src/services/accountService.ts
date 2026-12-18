import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  doc,
  type DocumentData,
  getDoc,
  type QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { CareerSave, Position } from '../types/career';
import {
  calculateLegacyScore,
  calculateNewElo,
  fetchFirestoreRankings,
  fetchFirestoreRankingsPage,
  fetchMyRankingFromFirestore,
  getAllSeededAndLocalRankings,
  getCareerLeague,
  getEloLeague,
  GlobalRegion,
  LeaderboardSortKey,
  RankingsPageResult,
  RankLeague,
  RankingProfile,
  sanitizeFirestoreId,
  upsertLocalRankingRecord,
  upsertRankingToFirestore,
} from './rankingsService';

const TOKEN_STORAGE_KEY = 'rb_account_session_token_v1';
const ACCOUNTS_DB_KEY = 'rb_local_accounts_db_v2';
const FB_ACCOUNT_CACHE_PREFIX = 'rb_fb_account_cache_v1_';
const SYNC_CHANNEL_NAME = 'rb_career_sync_v1';
const GUEST_TOKEN_KEY = 'guest_local';
const GUEST_HANDLE_STORAGE_KEY = 'rb_guest_handle_v1';

export function getOrCreateDefaultGuestHandle(): string {
  try {
    const existing = localStorage.getItem(GUEST_HANDLE_STORAGE_KEY)?.trim();
    const upper = existing?.toUpperCase() || '';
    if (existing && upper !== 'GUEST' && upper !== 'PLAYER') {
      return existing.slice(0, 22);
    }
    const generated = `Guest${1000 + Math.floor(Math.random() * 9000)}`;
    localStorage.setItem(GUEST_HANDLE_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `Guest${1000 + Math.floor(Math.random() * 9000)}`;
  }
}

interface SafeJsonResult<T> {
  isJson: boolean;
  ok: boolean;
  status: number;
  data: T | null;
}

async function safeReadApiJson<T>(res: Response): Promise<SafeJsonResult<T>> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const text = await res.text();
  const trimmed = text.trim();
  const looksJson =
    contentType.includes('application/json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');
  if (!looksJson) {
    return { isJson: false, ok: res.ok, status: res.status, data: null };
  }
  try {
    const data = JSON.parse(trimmed) as T;
    return { isJson: true, ok: res.ok, status: res.status, data };
  } catch {
    return { isJson: false, ok: res.ok, status: res.status, data: null };
  }
}

export interface PlayerAccount {
  id: string;
  username: string;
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
  saves: CareerSave[];
  authProvider?: 'GOOGLE' | 'LOCAL';
}

interface StoredAccountRecord {
  account: PlayerAccount;
  passwordHash: string;
  updatedAt: number;
}

function hashPasswordSync(password: string, salt: string): string {
  const raw = `${salt}::${password}::rb_retro_career`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
}

function readAccountsDb(): Record<string, StoredAccountRecord> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_DB_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredAccountRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAccountsDb(dbMap: Record<string, StoredAccountRecord>) {
  try {
    localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(dbMap));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ type: 'ACCOUNTS_UPDATED', ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore storage quota issues
  }
}

function readFbAccountCache(uid: string): PlayerAccount | null {
  try {
    const raw = localStorage.getItem(`${FB_ACCOUNT_CACHE_PREFIX}${uid}`);
    return raw ? (JSON.parse(raw) as PlayerAccount) : null;
  } catch {
    return null;
  }
}

function writeFbAccountCache(account: PlayerAccount) {
  try {
    localStorage.setItem(`${FB_ACCOUNT_CACHE_PREFIX}${account.id}`, JSON.stringify(account));
  } catch {
    // Ignore storage quota issues
  }
}

function normalizeUsernameKey(username: string): string {
  return username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
}

function syncAccountToLeaderboard(acc: PlayerAccount, pushRemote = false) {
  const profile: RankingProfile = {
    uid: acc.id,
    displayName: acc.displayName || acc.username,
    region: acc.region,
    countryCode: acc.countryCode,
    favoriteTeamId: acc.favoriteTeamId,
    onlineElo: acc.onlineElo,
    onlineWins: acc.onlineWins,
    onlineLosses: acc.onlineLosses,
    onlineLeague: acc.onlineLeague,
    legacyScore: acc.legacyScore,
    careerLeague: acc.careerLeague,
    careerTitles: acc.careerTitles,
    careerYards: acc.careerYards,
    careerTDs: acc.careerTDs,
    careerGames: acc.careerGames,
    position: acc.position,
    starRating: acc.starRating,
    isPublic: true,
  };
  upsertLocalRankingRecord(profile);
  if (pushRemote) {
    void upsertRankingToFirestore(profile);
  }
}

export function getStoredAccountToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAccountToken(token: string) {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota issues
  }
}

export function clearStoredAccountToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
  if (auth?.currentUser) {
    void signOut(auth).catch(() => {});
  }
}

async function waitForFirebaseUser(): Promise<User | null> {
  const currentAuth = auth;
  if (!currentAuth) return null;
  if (currentAuth.currentUser) return currentAuth.currentUser;
  return new Promise<User | null>((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        unsubscribe();
        resolve(currentAuth.currentUser ?? null);
      }
    }, 1500);
    const unsubscribe = onAuthStateChanged(currentAuth, (user) => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        unsubscribe();
        resolve(user);
      }
    });
  });
}

async function upsertPrivateProfileInFirestore(user: User, preferredRegion: GlobalRegion) {
  if (!db || !user.emailVerified) return;
  const safeUid = sanitizeFirestoreId(user.uid);
  const ref = doc(db, 'users', safeUid, 'private', 'profile');
  const email = (user.email || `${safeUid}@retrobowl.app`).slice(0, 120);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        email,
        preferredRegion,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: safeUid,
        email,
        preferredRegion,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, `users/${safeUid}/private/profile`);
    } catch {
      // Non-fatal fallback
    }
  }
}

async function hydrateFirebaseAccount(user: User): Promise<PlayerAccount> {
  const safeUid = sanitizeFirestoreId(user.uid);
  const cached = readFbAccountCache(safeUid);
  const remoteRanking = await fetchMyRankingFromFirestore(safeUid);

  const fallbackName =
    cached?.displayName ||
    remoteRanking?.displayName ||
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    getOrCreateDefaultGuestHandle();

  const account: PlayerAccount = {
    id: safeUid,
    username: fallbackName.slice(0, 22),
    displayName: fallbackName.slice(0, 40),
    region: remoteRanking?.region ?? cached?.region ?? 'US',
    countryCode: remoteRanking?.countryCode ?? cached?.countryCode ?? 'US',
    favoriteTeamId: remoteRanking?.favoriteTeamId ?? cached?.favoriteTeamId ?? 'nfl_kc',
    onlineElo: remoteRanking?.onlineElo ?? cached?.onlineElo ?? 1000,
    onlineWins: remoteRanking?.onlineWins ?? cached?.onlineWins ?? 0,
    onlineLosses: remoteRanking?.onlineLosses ?? cached?.onlineLosses ?? 0,
    onlineLeague: remoteRanking?.onlineLeague ?? cached?.onlineLeague ?? 'Bronze',
    legacyScore: Math.max(remoteRanking?.legacyScore ?? 0, cached?.legacyScore ?? 0),
    careerLeague: getCareerLeague(
      Math.max(remoteRanking?.legacyScore ?? 0, cached?.legacyScore ?? 0)
    ),
    careerTitles: Math.max(remoteRanking?.careerTitles ?? 0, cached?.careerTitles ?? 0),
    careerYards: Math.max(remoteRanking?.careerYards ?? 0, cached?.careerYards ?? 0),
    careerTDs: Math.max(remoteRanking?.careerTDs ?? 0, cached?.careerTDs ?? 0),
    careerGames: Math.max(remoteRanking?.careerGames ?? 0, cached?.careerGames ?? 0),
    position: remoteRanking?.position ?? cached?.position ?? 'QB',
    starRating: remoteRanking?.starRating ?? cached?.starRating ?? 3.0,
    saves: cached?.saves ?? [],
    authProvider: 'GOOGLE',
  };

  writeFbAccountCache(account);
  syncAccountToLeaderboard(account, true);
  void upsertPrivateProfileInFirestore(user, account.region);
  return account;
}

export function ensureGuestUid(): string {
  const stableGuestId = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    const existingGuestId = localStorage.getItem('rb_guest_uid_v1');
    if (existingGuestId && existingGuestId.startsWith('guest_')) {
      return existingGuestId;
    }
    localStorage.setItem('rb_guest_uid_v1', stableGuestId);
  } catch {
    // Ignore storage restriction
  }
  return stableGuestId;
}

export function createOrLoadGuestAccount(customHandle?: string): PlayerAccount {
  const localDb = readAccountsDb();
  const existing = localDb[GUEST_TOKEN_KEY];
  const rawCustom = customHandle?.trim().slice(0, 22) || '';
  const upperCustom = rawCustom.toUpperCase();
  const resolvedCustom =
    rawCustom && upperCustom !== 'GUEST' && upperCustom !== 'PLAYER' ? rawCustom : '';

  if (resolvedCustom) {
    try {
      localStorage.setItem(GUEST_HANDLE_STORAGE_KEY, resolvedCustom);
    } catch {
      // Ignore storage quota issues
    }
  }

  if (existing) {
    const upperExisting = (existing.account.username || '').trim().toUpperCase();
    const existingIsLegacyGuest =
      !upperExisting || upperExisting === 'GUEST' || upperExisting === 'PLAYER';
    const nextHandle =
      resolvedCustom ||
      (existingIsLegacyGuest
        ? getOrCreateDefaultGuestHandle()
        : existing.account.username);
    const nextId = existing.account.id.startsWith('guest_')
      ? existing.account.id
      : ensureGuestUid();
    const changed =
      nextHandle !== existing.account.username ||
      nextHandle !== existing.account.displayName ||
      nextId !== existing.account.id;
    const updatedAcc: PlayerAccount = changed
      ? {
          ...existing.account,
          id: nextId,
          username: nextHandle,
          displayName: nextHandle,
        }
      : existing.account;

    if (changed) {
      localDb[GUEST_TOKEN_KEY] = {
        ...existing,
        account: updatedAcc,
        updatedAt: Date.now(),
      };
      writeAccountsDb(localDb);
    }
    setStoredAccountToken(GUEST_TOKEN_KEY);
    syncAccountToLeaderboard(updatedAcc, true);
    return updatedAcc;
  }

  const stableGuestId = ensureGuestUid();
  const handle = resolvedCustom || getOrCreateDefaultGuestHandle();
  const account: PlayerAccount = {
    id: stableGuestId,
    username: handle,
    displayName: handle,
    region: 'US',
    countryCode: 'US',
    favoriteTeamId: 'nfl_kc',
    onlineElo: 1000,
    onlineWins: 0,
    onlineLosses: 0,
    onlineLeague: getEloLeague(1000),
    legacyScore: 0,
    careerLeague: 'Bronze',
    careerTitles: 0,
    careerYards: 0,
    careerTDs: 0,
    careerGames: 0,
    position: 'QB',
    starRating: 2.5,
    saves: [],
    authProvider: 'LOCAL',
  };

  localDb[GUEST_TOKEN_KEY] = {
    account,
    passwordHash: 'guest',
    updatedAt: Date.now(),
  };
  writeAccountsDb(localDb);
  setStoredAccountToken(GUEST_TOKEN_KEY);
  syncAccountToLeaderboard(account, true);
  return account;
}

export async function registerAccount(params: {
  username: string;
  password: string;
  countryCode?: string;
}): Promise<PlayerAccount> {
  const cleanUser = params.username.trim().slice(0, 22);
  const cc = (params.countryCode || 'US').toUpperCase().slice(0, 4) || 'US';

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUser, password: params.password, countryCode: cc }),
    });
    const parsed = await safeReadApiJson<{ token?: string; account?: PlayerAccount; error?: string }>(res);
    if (parsed.isJson && parsed.data) {
      if (!parsed.ok) {
        throw new Error(parsed.data.error || 'Unable to create account.');
      }
      if (parsed.data.token && parsed.data.account) {
        setStoredAccountToken(parsed.data.token);
        syncAccountToLeaderboard(parsed.data.account, true);
        return parsed.data.account;
      }
    }
  } catch (err) {
    if (
      err instanceof Error &&
      !(err instanceof SyntaxError) &&
      !err.message.toLowerCase().includes('fetch') &&
      !err.message.toLowerCase().includes('json') &&
      !err.message.toLowerCase().includes('network')
    ) {
      throw err;
    }
  }

  const key = normalizeUsernameKey(cleanUser);
  if (key.length < 3) {
    throw new Error('Username must contain at least 3 letters or numbers.');
  }
  if (params.password.length < 4) {
    throw new Error('Password must be at least 4 characters.');
  }

  const localDb = readAccountsDb();
  if (localDb[key]) {
    throw new Error('Username already exists. Sign in or pick another.');
  }

  const region: GlobalRegion = cc === 'US' ? 'US' : 'INTL';
  const id = `acc_${key}_${Date.now().toString(36)}`;

  const account: PlayerAccount = {
    id,
    username: cleanUser,
    displayName: cleanUser,
    region,
    countryCode: cc,
    favoriteTeamId: 'nfl_kc',
    onlineElo: 1000,
    onlineWins: 0,
    onlineLosses: 0,
    onlineLeague: getEloLeague(1000),
    legacyScore: 0,
    careerLeague: 'Bronze',
    careerTitles: 0,
    careerYards: 0,
    careerTDs: 0,
    careerGames: 0,
    position: 'QB',
    starRating: 2.5,
    saves: [],
    authProvider: 'LOCAL',
  };

  localDb[key] = {
    account,
    passwordHash: hashPasswordSync(params.password, key),
    updatedAt: Date.now(),
  };
  writeAccountsDb(localDb);
  setStoredAccountToken(key);
  syncAccountToLeaderboard(account, true);
  return account;
}

export async function loginAccount(params: {
  username: string;
  password: string;
}): Promise<PlayerAccount> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: params.username.trim(), password: params.password }),
    });
    const parsed = await safeReadApiJson<{ token?: string; account?: PlayerAccount; error?: string }>(res);
    if (parsed.isJson && parsed.data) {
      if (!parsed.ok) {
        const localFallback = readAccountsDb()[normalizeUsernameKey(params.username)];
        if (localFallback && localFallback.passwordHash === hashPasswordSync(params.password, normalizeUsernameKey(params.username))) {
          setStoredAccountToken(normalizeUsernameKey(params.username));
          syncAccountToLeaderboard(localFallback.account, true);
          return localFallback.account;
        }
        throw new Error(parsed.data.error || 'Incorrect username or password.');
      }
      if (parsed.data.token && parsed.data.account) {
        setStoredAccountToken(parsed.data.token);
        syncAccountToLeaderboard(parsed.data.account, true);
        return parsed.data.account;
      }
    }
  } catch (err) {
    if (
      err instanceof Error &&
      !(err instanceof SyntaxError) &&
      !err.message.toLowerCase().includes('fetch') &&
      !err.message.toLowerCase().includes('json') &&
      !err.message.toLowerCase().includes('network')
    ) {
      throw err;
    }
  }

  const key = normalizeUsernameKey(params.username);
  const localDb = readAccountsDb();
  const record = localDb[key];
  if (!record) {
    throw new Error('Account not found. Create a new account first.');
  }
  const check = hashPasswordSync(params.password, key);
  if (record.passwordHash !== check) {
    throw new Error('Incorrect password.');
  }
  setStoredAccountToken(key);
  syncAccountToLeaderboard(record.account, true);
  return record.account;
}

export async function fetchCurrentAccount(): Promise<PlayerAccount | null> {
  const token = getStoredAccountToken();
  if (!token) {
    const fbUser = await waitForFirebaseUser();
    if (fbUser) {
      setStoredAccountToken(`fb:${sanitizeFirestoreId(fbUser.uid)}`);
      return hydrateFirebaseAccount(fbUser);
    }
    return null;
  }

  if (token.startsWith('fb:')) {
    const fbUser = await waitForFirebaseUser();
    if (fbUser) {
      return hydrateFirebaseAccount(fbUser);
    }
    const uid = token.slice(3);
    return readFbAccountCache(uid);
  }

  if (token.includes('.')) {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const parsed = await safeReadApiJson<{ account?: PlayerAccount }>(res);
      if (parsed.isJson && parsed.ok && parsed.data?.account) {
        syncAccountToLeaderboard(parsed.data.account, true);
        return parsed.data.account;
      } else if (res.status === 401 && parsed.isJson) {
        clearStoredAccountToken();
        return null;
      }
    } catch {
      // Network error: ignore fallback for JWT
    }
    return null;
  }

  const localDb = readAccountsDb();
  const record = localDb[token];
  if (!record) return null;
  let loadedAccount = record.account;
  const upperLoaded = (loadedAccount.username || '').trim().toUpperCase();
  if (
    token === GUEST_TOKEN_KEY &&
    (!upperLoaded || upperLoaded === 'GUEST' || upperLoaded === 'PLAYER')
  ) {
    const upgradedHandle = getOrCreateDefaultGuestHandle();
    loadedAccount = {
      ...loadedAccount,
      id: loadedAccount.id.startsWith('guest_') ? loadedAccount.id : ensureGuestUid(),
      username: upgradedHandle,
      displayName: upgradedHandle,
    };
    localDb[token] = { ...record, account: loadedAccount, updatedAt: Date.now() };
    writeAccountsDb(localDb);
  }
  syncAccountToLeaderboard(loadedAccount, true);
  return loadedAccount;
}

function mergeSavesIntoAccount(base: PlayerAccount, saves: CareerSave[]): PlayerAccount {
  const topSave = saves[0] ?? null;
  const bestLegacy = saves.reduce(
    (max, s) => Math.max(max, calculateLegacyScore(s)),
    base.legacyScore
  );
  const totalTitles = saves.reduce(
    (max, s) => Math.max(max, s.trophies.length),
    base.careerTitles
  );
  const bestYards = topSave
    ? Math.max(
        base.careerYards,
        topSave.careerStats.passYards + topSave.careerStats.rushYards + topSave.careerStats.recYards
      )
    : base.careerYards;
  const bestTDs = topSave
    ? Math.max(
        base.careerTDs,
        topSave.careerStats.passTD + topSave.careerStats.rushTD + topSave.careerStats.recTD
      )
    : base.careerTDs;

  return {
    ...base,
    saves,
    favoriteTeamId: topSave?.teamId ?? base.favoriteTeamId,
    position: topSave?.player.position ?? base.position,
    starRating: topSave?.player.starRating ?? base.starRating,
    legacyScore: bestLegacy,
    careerLeague: getCareerLeague(bestLegacy),
    careerTitles: totalTitles,
    careerYards: bestYards,
    careerTDs: bestTDs,
    careerGames: topSave ? Math.max(base.careerGames, topSave.careerStats.games) : base.careerGames,
  };
}

export async function syncSavesToServer(saves: CareerSave[]): Promise<PlayerAccount | null> {
  const token = getStoredAccountToken();
  if (!token) return null;

  if (token.startsWith('fb:')) {
    const uid = token.slice(3);
    const current = readFbAccountCache(uid);
    if (!current) return null;
    const updated = mergeSavesIntoAccount(current, saves);
    writeFbAccountCache(updated);
    syncAccountToLeaderboard(updated, true);
    return updated;
  }

  if (token.includes('.')) {
    try {
      const res = await fetch('/api/account/saves', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ saves }),
      });
      const parsed = await safeReadApiJson<{ account?: PlayerAccount }>(res);
      if (parsed.isJson && parsed.ok && parsed.data?.account) {
        syncAccountToLeaderboard(parsed.data.account, true);
        return parsed.data.account;
      }
    } catch {
      // Ignore network sync retry
    }
    return null;
  }

  const localDb = readAccountsDb();
  const record = localDb[token];
  if (!record) return null;

  const updated = mergeSavesIntoAccount(record.account, saves);
  localDb[token] = {
    ...record,
    account: updated,
    updatedAt: Date.now(),
  };
  writeAccountsDb(localDb);
  syncAccountToLeaderboard(updated, true);
  return updated;
}

export async function updateServerAccountProfile(params: {
  displayName?: string;
  countryCode?: string;
  region?: GlobalRegion;
}): Promise<PlayerAccount | null> {
  const token = getStoredAccountToken();
  if (!token) return null;

  if (token.startsWith('fb:')) {
    const uid = token.slice(3);
    const current = readFbAccountCache(uid);
    if (!current) return null;
    const nextCc = params.countryCode
      ? params.countryCode.toUpperCase().slice(0, 4)
      : current.countryCode;
    const nextRegion: GlobalRegion =
      nextCc === 'US' ? 'US' : params.region ?? current.region;
    const updated: PlayerAccount = {
      ...current,
      displayName: params.displayName?.trim().slice(0, 40) || current.displayName,
      countryCode: nextCc,
      region: nextRegion,
    };
    writeFbAccountCache(updated);
    syncAccountToLeaderboard(updated, true);
    if (auth?.currentUser) {
      void upsertPrivateProfileInFirestore(auth.currentUser, nextRegion);
    }
    return updated;
  }

  if (token.includes('.')) {
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(params),
      });
      const parsed = await safeReadApiJson<{ account?: PlayerAccount }>(res);
      if (parsed.isJson && parsed.ok && parsed.data?.account) {
        syncAccountToLeaderboard(parsed.data.account, true);
        return parsed.data.account;
      }
    } catch {
      // Ignore network error
    }
    return null;
  }

  const localDb = readAccountsDb();
  const record = localDb[token];
  if (!record) return null;

  const nextCc = params.countryCode
    ? params.countryCode.toUpperCase().slice(0, 4)
    : record.account.countryCode;
  const nextRegion: GlobalRegion =
    nextCc === 'US' ? 'US' : params.region ?? record.account.region;

  const updated: PlayerAccount = {
    ...record.account,
    displayName: params.displayName?.trim().slice(0, 40) || record.account.displayName,
    countryCode: nextCc,
    region: nextRegion,
  };
  localDb[token] = { ...record, account: updated, updatedAt: Date.now() };
  writeAccountsDb(localDb);
  syncAccountToLeaderboard(updated, true);
  return updated;
}

export async function recordOnlineEloToServer(params: {
  won: boolean;
  oppElo: number;
  margin: number;
  favoriteTeamId?: string;
}): Promise<{ account: PlayerAccount; eloDelta: number } | null> {
  const token = getStoredAccountToken();
  if (!token) return null;

  if (token.startsWith('fb:')) {
    const uid = token.slice(3);
    const current = readFbAccountCache(uid);
    if (!current) return null;
    const prevElo = current.onlineElo;
    const nextElo = calculateNewElo(prevElo, params.oppElo, params.won, params.margin);
    const updated: PlayerAccount = {
      ...current,
      onlineElo: nextElo,
      onlineWins: current.onlineWins + (params.won ? 1 : 0),
      onlineLosses: current.onlineLosses + (params.won ? 0 : 1),
      onlineLeague: getEloLeague(nextElo),
      favoriteTeamId: params.favoriteTeamId ?? current.favoriteTeamId,
    };
    writeFbAccountCache(updated);
    syncAccountToLeaderboard(updated, true);
    return { account: updated, eloDelta: nextElo - prevElo };
  }

  if (token.includes('.')) {
    try {
      const res = await fetch('/api/account/elo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(params),
      });
      const parsed = await safeReadApiJson<{ account?: PlayerAccount; eloDelta?: number }>(res);
      if (parsed.isJson && parsed.ok && parsed.data?.account) {
        syncAccountToLeaderboard(parsed.data.account, true);
        return { account: parsed.data.account, eloDelta: parsed.data.eloDelta ?? 0 };
      }
    } catch {
      // Ignore network error
    }
    return null;
  }

  const localDb = readAccountsDb();
  const record = localDb[token];
  if (!record) return null;

  const prevElo = record.account.onlineElo;
  const nextElo = calculateNewElo(prevElo, params.oppElo, params.won, params.margin);
  const updated: PlayerAccount = {
    ...record.account,
    onlineElo: nextElo,
    onlineWins: record.account.onlineWins + (params.won ? 1 : 0),
    onlineLosses: record.account.onlineLosses + (params.won ? 0 : 1),
    onlineLeague: getEloLeague(nextElo),
    favoriteTeamId: params.favoriteTeamId ?? record.account.favoriteTeamId,
  };

  localDb[token] = { ...record, account: updated, updatedAt: Date.now() };
  writeAccountsDb(localDb);
  syncAccountToLeaderboard(updated, true);
  return { account: updated, eloDelta: nextElo - prevElo };
}

export async function fetchServerRankingsPage(params: {
  region?: 'ALL' | GlobalRegion;
  board?: LeaderboardSortKey;
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  forceFallbackQuery?: boolean;
  myUidHint?: string | null;
}): Promise<RankingsPageResult> {
  const region = params.region ?? 'ALL';
  const board = params.board ?? 'ELO';
  const isFirstPage = !params.cursor;

  const [fbRes, apiRes] = await Promise.allSettled([
    fetchFirestoreRankingsPage(params),
    isFirstPage
      ? (async () => {
          const res = await fetch(`/api/rankings?region=${encodeURIComponent(region)}`);
          const parsed = await safeReadApiJson<{ profiles?: RankingProfile[] }>(res);
          return parsed.isJson && parsed.ok && Array.isArray(parsed.data?.profiles)
            ? parsed.data.profiles
            : [];
        })()
      : Promise.resolve([] as RankingProfile[]),
  ]);

  const byId = new Map<string, RankingProfile>();
  let nextCursor: QueryDocumentSnapshot<DocumentData> | null = null;
  let hasMore = false;
  let usedFallback = Boolean(params.forceFallbackQuery);

  if (fbRes.status === 'fulfilled') {
    for (const p of fbRes.value.profiles) {
      byId.set(p.uid, p);
    }
    nextCursor = fbRes.value.nextCursor;
    hasMore = fbRes.value.hasMore;
    usedFallback = fbRes.value.usedFallback;
  } else if (isFirstPage) {
    for (const p of getAllSeededAndLocalRankings(region)) {
      byId.set(p.uid, p);
    }
  }

  if (apiRes.status === 'fulfilled') {
    for (const p of apiRes.value) {
      if (!byId.has(p.uid)) {
        byId.set(p.uid, p);
      }
    }
  }

  const rawList = Array.from(byId.values());
  const filtered = region === 'ALL' ? rawList : rawList.filter((p) => p.region === region);
  filtered.sort((a, b) =>
    board === 'LEGACY'
      ? (Number(b.legacyScore) || 0) - (Number(a.legacyScore) || 0)
      : (Number(b.onlineElo) || 0) - (Number(a.onlineElo) || 0)
  );

  return {
    profiles: filtered,
    nextCursor,
    hasMore,
    usedFallback,
  };
}

export async function fetchServerRankings(
  region: 'ALL' | GlobalRegion = 'ALL',
  myUidHint?: string | null
): Promise<RankingProfile[]> {
  const [fbRes, apiRes] = await Promise.allSettled([
    fetchFirestoreRankings(region, myUidHint),
    (async () => {
      const res = await fetch(`/api/rankings?region=${encodeURIComponent(region)}`);
      const parsed = await safeReadApiJson<{ profiles?: RankingProfile[] }>(res);
      return parsed.isJson && parsed.ok && Array.isArray(parsed.data?.profiles)
        ? parsed.data.profiles
        : [];
    })(),
  ]);

  const byId = new Map<string, RankingProfile>();
  const fbOk = fbRes.status === 'fulfilled' && Array.isArray(fbRes.value);
  if (fbOk) {
    for (const p of fbRes.value) {
      byId.set(p.uid, p);
    }
  } else {
    for (const p of getAllSeededAndLocalRankings(region)) {
      byId.set(p.uid, p);
    }
  }

  if (apiRes.status === 'fulfilled') {
    for (const p of apiRes.value) {
      if (!byId.has(p.uid)) {
        byId.set(p.uid, p);
      }
    }
  }

  const list = Array.from(byId.values()).sort(
    (a, b) => (Number(b.onlineElo) || 0) - (Number(a.onlineElo) || 0)
  );
  return region === 'ALL' ? list : list.filter((p) => p.region === region);
}

export function exportAccountBackupJson(account: PlayerAccount, saves: CareerSave[]): string {
  return JSON.stringify(
    {
      version: 2,
      exportedAt: new Date().toISOString(),
      account: { ...account, saves },
      saves,
    },
    null,
    2
  );
}

export function importAccountBackupJson(jsonText: string): {
  saves: CareerSave[];
  importedCount: number;
} {
  const parsed = JSON.parse(jsonText) as {
    saves?: CareerSave[];
    account?: { saves?: CareerSave[] };
  };
  const candidateSaves = Array.isArray(parsed.saves)
    ? parsed.saves
    : Array.isArray(parsed.account?.saves)
      ? parsed.account.saves
      : [];
  const validSaves = candidateSaves.filter(
    (s) => s && typeof s.id === 'string' && s.player && typeof s.teamId === 'string'
  );
  if (validSaves.length === 0) {
    throw new Error('Backup file does not contain valid Retro Bowl career saves.');
  }
  return { saves: validSaves, importedCount: validSaves.length };
}
