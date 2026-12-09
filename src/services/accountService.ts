import { CareerSave, Position } from '../types/career';
import {
  calculateLegacyScore,
  calculateNewElo,
  getCareerLeague,
  getEloLeague,
  GlobalRegion,
  RankLeague,
  RankingProfile,
  upsertLocalRankingRecord,
  getAllSeededAndLocalRankings,
} from './rankingsService';

const TOKEN_STORAGE_KEY = 'rb_account_session_token_v1';
const ACCOUNTS_DB_KEY = 'rb_local_accounts_db_v2';
const SYNC_CHANNEL_NAME = 'rb_career_sync_v1';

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

function writeAccountsDb(db: Record<string, StoredAccountRecord>) {
  try {
    localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(db));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ type: 'ACCOUNTS_UPDATED', ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore storage quota issues
  }
}

function normalizeUsernameKey(username: string): string {
  return username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
}

function syncAccountToLeaderboard(acc: PlayerAccount) {
  upsertLocalRankingRecord({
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
  });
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
        syncAccountToLeaderboard(parsed.data.account);
        return parsed.data.account;
      }
    }
  } catch (err) {
    // Re-throw genuine validation errors from API JSON responses, otherwise fall back cleanly to local store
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

  const db = readAccountsDb();
  if (db[key]) {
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
  };

  db[key] = {
    account,
    passwordHash: hashPasswordSync(params.password, key),
    updatedAt: Date.now(),
  };
  writeAccountsDb(db);
  setStoredAccountToken(key);
  syncAccountToLeaderboard(account);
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
        // Also check if an account exists in local fallback store before rejecting
        const localFallback = readAccountsDb()[normalizeUsernameKey(params.username)];
        if (localFallback && localFallback.passwordHash === hashPasswordSync(params.password, normalizeUsernameKey(params.username))) {
          setStoredAccountToken(normalizeUsernameKey(params.username));
          syncAccountToLeaderboard(localFallback.account);
          return localFallback.account;
        }
        throw new Error(parsed.data.error || 'Incorrect username or password.');
      }
      if (parsed.data.token && parsed.data.account) {
        setStoredAccountToken(parsed.data.token);
        syncAccountToLeaderboard(parsed.data.account);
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
  const db = readAccountsDb();
  const record = db[key];
  if (!record) {
    throw new Error('Account not found. Create a new account first.');
  }
  const check = hashPasswordSync(params.password, key);
  if (record.passwordHash !== check) {
    throw new Error('Incorrect password.');
  }
  setStoredAccountToken(key);
  syncAccountToLeaderboard(record.account);
  return record.account;
}

export async function fetchCurrentAccount(): Promise<PlayerAccount | null> {
  const token = getStoredAccountToken();
  if (!token) return null;

  if (token.includes('.')) {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const parsed = await safeReadApiJson<{ account?: PlayerAccount }>(res);
      if (parsed.isJson && parsed.ok && parsed.data?.account) {
        syncAccountToLeaderboard(parsed.data.account);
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

  const db = readAccountsDb();
  const record = db[token];
  if (!record) return null;
  return record.account;
}

export async function syncSavesToServer(saves: CareerSave[]): Promise<PlayerAccount | null> {
  const token = getStoredAccountToken();
  if (!token) return null;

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
        syncAccountToLeaderboard(parsed.data.account);
        return parsed.data.account;
      }
    } catch {
      // Ignore network sync retry
    }
    return null;
  }

  const db = readAccountsDb();
  const record = db[token];
  if (!record) return null;

  const topSave = saves[0] ?? null;
  const bestLegacy = saves.reduce(
    (max, s) => Math.max(max, calculateLegacyScore(s)),
    record.account.legacyScore
  );
  const totalTitles = saves.reduce(
    (max, s) => Math.max(max, s.trophies.length),
    record.account.careerTitles
  );
  const bestYards = topSave
    ? Math.max(
        record.account.careerYards,
        topSave.careerStats.passYards + topSave.careerStats.rushYards + topSave.careerStats.recYards
      )
    : record.account.careerYards;
  const bestTDs = topSave
    ? Math.max(
        record.account.careerTDs,
        topSave.careerStats.passTD + topSave.careerStats.rushTD + topSave.careerStats.recTD
      )
    : record.account.careerTDs;

  const updated: PlayerAccount = {
    ...record.account,
    saves,
    favoriteTeamId: topSave?.teamId ?? record.account.favoriteTeamId,
    position: topSave?.player.position ?? record.account.position,
    starRating: topSave?.player.starRating ?? record.account.starRating,
    legacyScore: bestLegacy,
    careerLeague: getCareerLeague(bestLegacy),
    careerTitles: totalTitles,
    careerYards: bestYards,
    careerTDs: bestTDs,
    careerGames: topSave
      ? Math.max(record.account.careerGames, topSave.careerStats.games)
      : record.account.careerGames,
  };

  db[token] = {
    ...record,
    account: updated,
    updatedAt: Date.now(),
  };
  writeAccountsDb(db);
  syncAccountToLeaderboard(updated);
  return updated;
}

export async function updateServerAccountProfile(params: {
  displayName?: string;
  countryCode?: string;
  region?: GlobalRegion;
}): Promise<PlayerAccount | null> {
  const token = getStoredAccountToken();
  if (!token) return null;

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
        syncAccountToLeaderboard(parsed.data.account);
        return parsed.data.account;
      }
    } catch {
      // Ignore network error
    }
    return null;
  }

  const db = readAccountsDb();
  const record = db[token];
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
  db[token] = { ...record, account: updated, updatedAt: Date.now() };
  writeAccountsDb(db);
  syncAccountToLeaderboard(updated);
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
        syncAccountToLeaderboard(parsed.data.account);
        return { account: parsed.data.account, eloDelta: parsed.data.eloDelta ?? 0 };
      }
    } catch {
      // Ignore network error
    }
    return null;
  }

  const db = readAccountsDb();
  const record = db[token];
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

  db[token] = { ...record, account: updated, updatedAt: Date.now() };
  writeAccountsDb(db);
  syncAccountToLeaderboard(updated);
  return { account: updated, eloDelta: nextElo - prevElo };
}

export async function fetchServerRankings(
  region: 'ALL' | GlobalRegion = 'ALL'
): Promise<RankingProfile[]> {
  try {
    const res = await fetch(`/api/rankings?region=${encodeURIComponent(region)}`);
    const parsed = await safeReadApiJson<{ profiles?: RankingProfile[] }>(res);
    if (parsed.isJson && parsed.ok && Array.isArray(parsed.data?.profiles) && parsed.data.profiles.length > 0) {
      const local = await getAllSeededAndLocalRankings(region);
      const byId = new Map<string, RankingProfile>();
      for (const p of local) byId.set(p.uid, p);
      for (const p of parsed.data.profiles) byId.set(p.uid, p);
      return Array.from(byId.values());
    }
  } catch {
    // Fallback to local
  }
  return getAllSeededAndLocalRankings(region);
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
