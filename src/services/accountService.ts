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

  const cc = (params.countryCode || 'US').toUpperCase().slice(0, 4) || 'US';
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
  const key = getStoredAccountToken();
  if (!key) return null;
  const db = readAccountsDb();
  const record = db[key];
  if (!record) return null;
  return record.account;
}

export async function syncSavesToServer(saves: CareerSave[]): Promise<PlayerAccount | null> {
  const key = getStoredAccountToken();
  if (!key) return null;
  const db = readAccountsDb();
  const record = db[key];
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

  db[key] = {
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
  const key = getStoredAccountToken();
  if (!key) return null;
  const db = readAccountsDb();
  const record = db[key];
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
  db[key] = { ...record, account: updated, updatedAt: Date.now() };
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
  const key = getStoredAccountToken();
  if (!key) return null;
  const db = readAccountsDb();
  const record = db[key];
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

  db[key] = { ...record, account: updated, updatedAt: Date.now() };
  writeAccountsDb(db);
  syncAccountToLeaderboard(updated);
  return { account: updated, eloDelta: nextElo - prevElo };
}

export async function fetchServerRankings(
  region: 'ALL' | GlobalRegion = 'ALL'
): Promise<RankingProfile[]> {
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
