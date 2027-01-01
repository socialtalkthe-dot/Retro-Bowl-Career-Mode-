import { RetroBowlSaveSnapshot } from '../engine/retroBowlBridge';

export type PersistedAppMode =
  | 'CAREER'
  | 'ONLINE'
  | 'EXHIBITION'
  | 'LEAGUES'
  | 'CUSTOM'
  | 'RANKINGS';

export interface ResumeLiveMatchState {
  awayScore: number;
  homeScore: number;
  quarter: number;
  clockSeconds: number;
  down: number;
  yardsToGo: number;
  scrimmage: number;
  possession: 'home' | 'away';
  driveDir: 1 | -1;
  timeoutsLeft: number;
  audiblesLeft: number;
  kicking?: number;
  playerStats?: Record<string, number>;
}

export interface ActiveLeagueMatchRecord {
  kind: 'LEAGUE';
  leagueId: string;
  matchupId: string;
  myTeamId: string;
  oppTeamId: string;
  isHome: boolean;
  myScore: number;
  oppScore: number;
  snapshot: RetroBowlSaveSnapshot;
  liveState?: ResumeLiveMatchState;
  savedAt: number;
}

export interface ActiveTourneyMatchRecord {
  kind: 'TOURNEY';
  tourId: string;
  myTeamId: string;
  oppTeamId: string;
  myScore: number;
  oppScore: number;
  snapshot: RetroBowlSaveSnapshot;
  liveState?: ResumeLiveMatchState;
  savedAt: number;
}

export interface ActiveOnlineMatchRecord {
  kind: 'ONLINE';
  roomCode: string;
  roomPayload: Record<string, unknown>;
  myScore: number;
  oppScore: number;
  snapshot: RetroBowlSaveSnapshot;
  liveState?: ResumeLiveMatchState;
  savedAt: number;
}

export type ActiveCompetitiveMatchRecord =
  | ActiveLeagueMatchRecord
  | ActiveTourneyMatchRecord
  | ActiveOnlineMatchRecord;

const ACTIVE_COMP_MATCH_KEY = 'rb_active_comp_match_v1';
const LAST_APP_MODE_KEY = 'rb_last_app_mode_v1';
const MAX_RESUME_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

export function saveActiveCompetitiveMatch(record: ActiveCompetitiveMatchRecord): void {
  try {
    localStorage.setItem(
      ACTIVE_COMP_MATCH_KEY,
      JSON.stringify({ ...record, savedAt: Date.now() })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function loadActiveCompetitiveMatch(): ActiveCompetitiveMatchRecord | null {
  try {
    const raw = localStorage.getItem(ACTIVE_COMP_MATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveCompetitiveMatchRecord;
    if (!parsed || typeof parsed !== 'object' || !parsed.kind || !parsed.snapshot) {
      return null;
    }
    if (typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt > MAX_RESUME_AGE_MS) {
      localStorage.removeItem(ACTIVE_COMP_MATCH_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveCompetitiveMatch(expectedKind?: ActiveCompetitiveMatchRecord['kind']): void {
  try {
    if (expectedKind) {
      const curr = loadActiveCompetitiveMatch();
      if (curr && curr.kind !== expectedKind) return;
    }
    localStorage.removeItem(ACTIVE_COMP_MATCH_KEY);
  } catch {
    // ignore
  }
}

export function saveLastAppMode(mode: PersistedAppMode): void {
  try {
    localStorage.setItem(LAST_APP_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function loadLastAppMode(): PersistedAppMode | null {
  try {
    const raw = localStorage.getItem(LAST_APP_MODE_KEY);
    if (
      raw === 'CAREER' ||
      raw === 'ONLINE' ||
      raw === 'EXHIBITION' ||
      raw === 'LEAGUES' ||
      raw === 'CUSTOM' ||
      raw === 'RANKINGS'
    ) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}
