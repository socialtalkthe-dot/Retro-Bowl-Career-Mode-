import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, ensureFirebaseAnonymousSession, handleFirestoreError, OperationType } from '../firebase';
import { Position } from '../types/career';
import { getTeamsForEra } from '../data/teams';

export type TournamentFormat = 'SINGLE_ELIM' | 'DOUBLE_ELIM' | 'ROUND_ROBIN' | 'SWISS';
export type LeagueDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Extreme';
export type LeagueStatus = 'FILLING' | 'ACTIVE' | 'OFFSEASON';

export interface LeagueDivision {
  id: string;
  name: string;
}

export const LEAGUE_DIFFICULTY_OPTIONS: LeagueDifficulty[] = ['Easy', 'Medium', 'Hard', 'Extreme'];
export const LEAGUE_DEFAULT_DIFFICULTY: LeagueDifficulty = 'Hard';
export const LEAGUE_SEASON_LENGTH_OPTIONS = [4, 6, 8, 10, 12, 14, 17] as const;

export interface MemberSnapshot {
  teamId: string;
  position: Position;
  offenseRating: number;
  defenseRating: number;
  runRate: number;
  passAggression: number;
  defAggression: number;
}

export type LeaguePlayerPos = 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'DB' | 'K';

export interface LeagueRosterPlayer {
  id: string;
  name: string;
  pos: LeaguePlayerPos;
  ovr: number;
  age: number;
  salary: number; // in $M
  side: 'OFF' | 'DEF';
}

export interface LeagueTradeOffer {
  id: string;
  fromAccountId: string;
  fromHandle: string;
  toAccountId: string;
  toHandle: string;
  offerPlayerId: string;
  offerPlayerName: string;
  offerPlayerPos: LeaguePlayerPos;
  offerPlayerOvr: number;
  wantPlayerId: string;
  wantPlayerName: string;
  wantPlayerPos: LeaguePlayerPos;
  wantPlayerOvr: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  createdAt: number;
}

export interface LeagueDraftState {
  active: boolean;
  completed: boolean;
  currentPickIndex: number;
  orderAccountIds: string[];
  prospects: LeagueRosterPlayer[];
  picks: Array<{
    pickNumber: number;
    accountId: string;
    handle: string;
    player: LeagueRosterPlayer;
  }>;
}

export interface LeagueMember {
  accountId: string;
  handle: string;
  elo: number;
  wins: number;
  losses: number;
  ties?: number;
  points: number;
  pointsFor?: number;
  pointsAgainst?: number;
  isCpu?: boolean;
  divisionId?: string;
  capSpace?: number;
  roster?: LeagueRosterPlayer[];
  snapshot: MemberSnapshot;
}

export interface AsyncWeeklyMatchup {
  id: string;
  week: number;
  homeId: string;
  awayId: string;
  homeHandle: string;
  awayHandle: string;
  homeScore?: number;
  awayScore?: number;
  homePtsFor?: number;
  homePtsAgainst?: number;
  homeDiff?: number;
  awayPtsFor?: number;
  awayPtsAgainst?: number;
  awayDiff?: number;
  playedByHome?: boolean;
  playedByAway?: boolean;
  winnerId?: string;
  tiebreakReason?: 'POINT_DIFF' | 'POINTS_SCORED' | 'TIE' | 'SINGLE_PLAYED' | 'DOUBLE_NO_PLAY' | 'FORFEIT';
  forfeitedBy?: string;
  settledByWindow?: boolean;
}

export const LEAGUE_FIXED_DIFFICULTY = 'Hard' as const;
export const LEAGUE_SIZE_OPTIONS = [4, 6, 8, 10, 12, 16, 20, 24, 32] as const;

export function clampLeagueSize(size?: number): number {
  const n = Math.round(Number(size) || 16);
  return Math.max(4, Math.min(32, n));
}

export function normalizeLeagueDifficulty(diff?: string | null): LeagueDifficulty {
  const lower = String(diff || '').trim().toLowerCase();
  if (lower === 'easy') return 'Easy';
  if (lower === 'medium') return 'Medium';
  if (lower === 'extreme') return 'Extreme';
  return 'Hard';
}

export function createDefaultDivisions(maxMembers: number, requestedCount?: number): LeagueDivision[] {
  const count = requestedCount
    ? Math.max(1, Math.min(4, Math.round(requestedCount)))
    : maxMembers >= 16
      ? 4
      : maxMembers >= 6
        ? 2
        : 1;
  const presets = ['NORTH', 'SOUTH', 'EAST', 'WEST'];
  return presets.slice(0, count).map((name, i) => ({
    id: `div_${i + 1}`,
    name,
  }));
}

export function assignMemberDivisionsBalanced(
  members: LeagueMember[],
  divisions: LeagueDivision[]
): LeagueMember[] {
  if (!divisions.length) return members;
  return members.map((m, idx) => ({
    ...m,
    divisionId: divisions[idx % divisions.length].id,
  }));
}

export interface CustomLeague {
  id: string;
  code: string;
  name: string;
  creatorId: string;
  creatorHandle: string;
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  difficulty: LeagueDifficulty;
  isPublic: boolean;
  status: LeagueStatus;
  season: number;
  seasonLengthWeeks: number;
  evenTeams: boolean;
  divisions: LeagueDivision[];
  stakedElo: number;
  maxMembers: number;
  windowHours: 24 | 48;
  currentWeek: number;
  weekWindowEndsAt: number;
  weeklyMatchups: AsyncWeeklyMatchup[];
  members: LeagueMember[];
  memberUids?: string[];
  allowDrafts?: boolean;
  allowTrades?: boolean;
  allowFreeAgency?: boolean;
  freeAgents?: LeagueRosterPlayer[];
  tradeOffers?: LeagueTradeOffer[];
  draft?: LeagueDraftState;
  lastChampionHandle?: string;
  createdAt: number;
}

export interface TournamentMatch {
  id: string;
  round: number;
  bracket: 'WINNERS' | 'LOSERS' | 'GROUP';
  playerA: string;
  playerB: string;
  scoreA?: number;
  scoreB?: number;
  winner?: string;
  forfeitedBy?: string;
}

export interface TournamentEntry {
  id: string;
  name: string;
  creatorHandle: string;
  format: TournamentFormat;
  size: number;
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  stakedElo: number;
  evenTeams?: boolean;
  participants: string[];
  matches: TournamentMatch[];
  currentRound: number;
  champion?: string;
  createdAt: number;
}

const LEAGUES_KEY = 'rb_leagues_store_v1';
const TOURNEYS_KEY = 'rb_tourneys_store_v1';

export function buildDefaultMemberSnapshot(params?: {
  teamId?: string;
  position?: Position;
  offenseRating?: number;
  defenseRating?: number;
}): MemberSnapshot {
  return {
    teamId: params?.teamId || 'nfl_kc',
    position: params?.position || 'QB',
    offenseRating: Math.round(params?.offenseRating ?? 78),
    defenseRating: Math.round(params?.defenseRating ?? 76),
    runRate: 0.42,
    passAggression: 0.65,
    defAggression: 0.55,
  };
}

export function isCpuMember(m?: Pick<LeagueMember, 'accountId' | 'isCpu'> | null): boolean {
  if (!m) return true;
  return Boolean(m.isCpu || String(m.accountId || '').startsWith('cpu_') || m.accountId === 'BYE');
}

export function getHumanLeagueMemberCount(league: CustomLeague): number {
  return league.members.filter((m) => !isCpuMember(m)).length;
}

export function isLeagueRanked(league: CustomLeague): boolean {
  return (league.stakedElo ?? 0) > 0 && getHumanLeagueMemberCount(league) >= 2;
}

export function isLeagueMatchupRanked(
  league: CustomLeague,
  matchup: AsyncWeeklyMatchup
): boolean {
  if (!isLeagueRanked(league)) return false;
  if (matchup.awayId === 'BYE' || matchup.homeId === 'BYE') return false;
  const hm = league.members.find((m) => m.accountId === matchup.homeId);
  const aw = league.members.find((m) => m.accountId === matchup.awayId);
  return !isCpuMember(hm) && !isCpuMember(aw);
}

export function isCpuParticipant(handle?: string | null): boolean {
  if (!handle) return true;
  const trimmed = handle.trim();
  return trimmed === 'BYE' || /\(CPU\)$/i.test(trimmed);
}

export function getHumanTournamentParticipantCount(tour: TournamentEntry): number {
  return tour.participants.filter((p) => !isCpuParticipant(p)).length;
}

export function isTournamentRanked(tour: TournamentEntry): boolean {
  return (tour.stakedElo ?? 0) > 0 && getHumanTournamentParticipantCount(tour) >= 2;
}

export function isTournamentMatchRanked(
  tour: TournamentEntry,
  match?: TournamentMatch | null
): boolean {
  if (!match || !isTournamentRanked(tour)) return false;
  return !isCpuParticipant(match.playerA) && !isCpuParticipant(match.playerB);
}

export function buildWeeklyLeagueMatchups(
  members: LeagueMember[],
  week: number
): AsyncWeeklyMatchup[] {
  if (members.length < 2) return [];
  // Rotate roster circle by week so pairings change every week asynchronously
  const pool = [...members];
  const fixed = pool[0];
  const rotating = pool.slice(1);
  if (rotating.length > 0) {
    const shift = (week - 1) % rotating.length;
    for (let i = 0; i < shift; i++) {
      const last = rotating.pop();
      if (last) rotating.unshift(last);
    }
  }
  const ordered = [fixed, ...rotating];
  const matchups: AsyncWeeklyMatchup[] = [];

  for (let i = 0; i + 1 < ordered.length; i += 2) {
    const home = ordered[i];
    const away = ordered[i + 1];
    matchups.push({
      id: `w${week}_${home.accountId}_vs_${away.accountId}`,
      week,
      homeId: home.accountId,
      awayId: away.accountId,
      homeHandle: home.handle,
      awayHandle: away.handle,
    });
  }

  if (ordered.length % 2 === 1) {
    const byeMember = ordered[ordered.length - 1];
    matchups.push({
      id: `w${week}_${byeMember.accountId}_bye`,
      week,
      homeId: byeMember.accountId,
      awayId: 'BYE',
      homeHandle: byeMember.handle,
      awayHandle: 'BYE',
      homeScore: 0,
      awayScore: 0,
      playedByHome: true,
      playedByAway: true,
      winnerId: byeMember.accountId,
    });
  }

  return matchups;
}

function applyOutcomeToMembers(
  nextMembers: LeagueMember[],
  homeId: string,
  awayId: string,
  homeScore: number,
  awayScore: number,
  winnerId: string
): void {
  const hm = nextMembers.find((mm) => mm.accountId === homeId);
  const aw = nextMembers.find((mm) => mm.accountId === awayId);
  if (hm) {
    hm.pointsFor = (hm.pointsFor ?? 0) + homeScore;
    hm.pointsAgainst = (hm.pointsAgainst ?? 0) + awayScore;
    if (winnerId === homeId) {
      hm.wins += 1;
      hm.points += 3;
    } else if (winnerId === 'TIE') {
      hm.ties = (hm.ties ?? 0) + 1;
      hm.points += 1;
    } else {
      hm.losses += 1;
    }
  }
  if (aw && awayId !== 'BYE') {
    aw.pointsFor = (aw.pointsFor ?? 0) + awayScore;
    aw.pointsAgainst = (aw.pointsAgainst ?? 0) + homeScore;
    if (winnerId === awayId) {
      aw.wins += 1;
      aw.points += 3;
    } else if (winnerId === 'TIE') {
      aw.ties = (aw.ties ?? 0) + 1;
      aw.points += 1;
    } else {
      aw.losses += 1;
    }
  }
}

function settleMatchupByAsyncRules(
  m: AsyncWeeklyMatchup,
  nextMembers: LeagueMember[],
  forceSettle: boolean,
  settledByWindow: boolean
): AsyncWeeklyMatchup {
  if (m.winnerId) return m;
  if (m.awayId === 'BYE') {
    return { ...m, homeScore: 0, awayScore: 0, winnerId: m.homeId, settledByWindow };
  }

  const hPlayed = Boolean(m.playedByHome);
  const aPlayed = Boolean(m.playedByAway);

  // Both players finished their games -> Higher Point Differential wins, then Higher Points Scored
  if (hPlayed && aPlayed) {
    const hFor = m.homePtsFor ?? m.homeScore ?? 0;
    const hAg = m.homePtsAgainst ?? 0;
    const hDiff = typeof m.homeDiff === 'number' ? m.homeDiff : hFor - hAg;

    const aFor = m.awayPtsFor ?? m.awayScore ?? 0;
    const aAg = m.awayPtsAgainst ?? 0;
    const aDiff = typeof m.awayDiff === 'number' ? m.awayDiff : aFor - aAg;

    let winnerId = 'TIE';
    let tiebreakReason: AsyncWeeklyMatchup['tiebreakReason'] = 'TIE';
    if (hDiff > aDiff) {
      winnerId = m.homeId;
      tiebreakReason = 'POINT_DIFF';
    } else if (aDiff > hDiff) {
      winnerId = m.awayId;
      tiebreakReason = 'POINT_DIFF';
    } else if (hFor > aFor) {
      winnerId = m.homeId;
      tiebreakReason = 'POINTS_SCORED';
    } else if (aFor > hFor) {
      winnerId = m.awayId;
      tiebreakReason = 'POINTS_SCORED';
    }

    applyOutcomeToMembers(nextMembers, m.homeId, m.awayId, hFor, aFor, winnerId);
    return {
      ...m,
      homeScore: hFor,
      awayScore: aFor,
      winnerId,
      tiebreakReason,
      settledByWindow,
    };
  }

  if (!forceSettle) return m;

  // Window expired or manual advance with only one side played: no offline forfeit losses
  if (hPlayed && !aPlayed) {
    const hFor = m.homePtsFor ?? m.homeScore ?? 0;
    const hAg = m.homePtsAgainst ?? 0;
    const hDiff = typeof m.homeDiff === 'number' ? m.homeDiff : hFor - hAg;
    const winnerId = hDiff >= 0 ? m.homeId : 'TIE';
    applyOutcomeToMembers(nextMembers, m.homeId, m.awayId, hFor, hAg, winnerId);
    return {
      ...m,
      homeScore: hFor,
      awayScore: hAg,
      winnerId,
      tiebreakReason: 'SINGLE_PLAYED',
      settledByWindow,
    };
  }
  if (!hPlayed && aPlayed) {
    const aFor = m.awayPtsFor ?? m.awayScore ?? 0;
    const aAg = m.awayPtsAgainst ?? 0;
    const aDiff = typeof m.awayDiff === 'number' ? m.awayDiff : aFor - aAg;
    const winnerId = aDiff >= 0 ? m.awayId : 'TIE';
    applyOutcomeToMembers(nextMembers, m.homeId, m.awayId, aAg, aFor, winnerId);
    return {
      ...m,
      homeScore: aAg,
      awayScore: aFor,
      winnerId,
      tiebreakReason: 'SINGLE_PLAYED',
      settledByWindow,
    };
  }

  // Neither played -> simulate CPU vs CPU or record clean 0-0 draw for human vs human
  const hmMem = nextMembers.find((mm) => mm.accountId === m.homeId);
  const awMem = nextMembers.find((mm) => mm.accountId === m.awayId);
  if (hmMem?.isCpu && awMem?.isCpu) {
    const sH = 14 + Math.floor(Math.random() * 24);
    const sA = 14 + Math.floor(Math.random() * 24);
    const winnerId = sH > sA ? m.homeId : sA > sH ? m.awayId : 'TIE';
    applyOutcomeToMembers(nextMembers, m.homeId, m.awayId, sH, sA, winnerId);
    return {
      ...m,
      homeScore: sH,
      awayScore: sA,
      homePtsFor: sH,
      homePtsAgainst: sA,
      homeDiff: sH - sA,
      awayPtsFor: sA,
      awayPtsAgainst: sH,
      awayDiff: sA - sH,
      playedByHome: true,
      playedByAway: true,
      winnerId,
      tiebreakReason: sH === sA ? 'TIE' : 'POINT_DIFF',
      settledByWindow,
    };
  }

  applyOutcomeToMembers(nextMembers, m.homeId, m.awayId, 0, 0, 'TIE');
  return {
    ...m,
    homeScore: 0,
    awayScore: 0,
    winnerId: 'TIE',
    tiebreakReason: 'DOUBLE_NO_PLAY',
    settledByWindow,
  };
}

function computeSeasonChampion(members: LeagueMember[]): string | undefined {
  if (!members.length) return undefined;
  const sorted = [...members].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    const diffA = (a.pointsFor ?? 0) - (a.pointsAgainst ?? 0);
    const diffB = (b.pointsFor ?? 0) - (b.pointsAgainst ?? 0);
    if (diffB !== diffA) return diffB - diffA;
    return (b.pointsFor ?? 0) - (a.pointsFor ?? 0);
  });
  return sorted[0]?.handle;
}

function advanceWeekIfAllDone(
  league: CustomLeague,
  nextMembers: LeagueMember[],
  updatedMatchups: AsyncWeeklyMatchup[]
): CustomLeague {
  if (league.status !== 'ACTIVE') {
    return { ...league, members: nextMembers, weeklyMatchups: updatedMatchups };
  }
  const curGames = updatedMatchups.filter((m) => m.week === league.currentWeek);
  const allDone = curGames.length > 0 && curGames.every((m) => Boolean(m.winnerId));
  if (allDone && nextMembers.length >= 2) {
    const seasonLen = Math.max(4, Math.min(17, league.seasonLengthWeeks || 8));
    if (league.currentWeek >= seasonLen) {
      return {
        ...league,
        status: 'OFFSEASON',
        lastChampionHandle: computeSeasonChampion(nextMembers),
        members: nextMembers,
        weeklyMatchups: updatedMatchups.slice(-128),
      };
    }
    const nextWeek = league.currentWeek + 1;
    const windowMs = (league.windowHours === 24 ? 24 : 48) * 3600 * 1000;
    return {
      ...league,
      currentWeek: nextWeek,
      weekWindowEndsAt: Date.now() + windowMs,
      members: nextMembers,
      weeklyMatchups: [
        ...updatedMatchups,
        ...buildWeeklyLeagueMatchups(nextMembers, nextWeek),
      ].slice(-128),
    };
  }
  return {
    ...league,
    members: nextMembers,
    weeklyMatchups: updatedMatchups,
  };
}

export function resolveExpiredLeagueWindows(
  leagues: CustomLeague[],
  now: number = Date.now()
): { leagues: CustomLeague[]; changed: boolean } {
  let changed = false;
  const updated = leagues.map((lg) => {
    const windowHours: 24 | 48 = lg.windowHours === 24 ? 24 : 48;
    const windowMs = windowHours * 3600 * 1000;
    const currentWeek = lg.currentWeek || 1;
    const endsAt = lg.weekWindowEndsAt || lg.createdAt + windowMs;

    // Never auto-advance or expire windows while league is in FILLING or OFFSEASON
    if (lg.status !== 'ACTIVE') {
      return lg;
    }

    if (lg.members.length < 2) {
      if (!lg.weekWindowEndsAt || !lg.weeklyMatchups) {
        changed = true;
        return {
          ...lg,
          windowHours,
          currentWeek,
          weekWindowEndsAt: now + windowMs,
          weeklyMatchups: [],
        };
      }
      return lg;
    }

    let matchups = Array.isArray(lg.weeklyMatchups) ? [...lg.weeklyMatchups] : [];
    const curWeekGames = matchups.filter((m) => m.week === currentWeek);
    if (curWeekGames.length === 0) {
      changed = true;
      matchups = [...matchups, ...buildWeeklyLeagueMatchups(lg.members, currentWeek)];
    }

    if (now <= endsAt) {
      return {
        ...lg,
        windowHours,
        currentWeek,
        weekWindowEndsAt: endsAt,
        weeklyMatchups: matchups,
      };
    }

    changed = true;
    const nextMembers = lg.members.map((m) => ({ ...m }));
    const settledMatchups = matchups.map((m) =>
      m.week === currentWeek ? settleMatchupByAsyncRules(m, nextMembers, true, true) : m
    );

    const seasonLen = Math.max(4, Math.min(17, lg.seasonLengthWeeks || 8));
    if (currentWeek >= seasonLen) {
      return {
        ...lg,
        status: 'OFFSEASON' as LeagueStatus,
        lastChampionHandle: computeSeasonChampion(nextMembers),
        windowHours,
        members: nextMembers,
        weeklyMatchups: settledMatchups.slice(-128),
      };
    }

    const nextWeek = currentWeek + 1;
    const nextWeekGames = buildWeeklyLeagueMatchups(nextMembers, nextWeek);
    return {
      ...lg,
      windowHours,
      currentWeek: nextWeek,
      weekWindowEndsAt: now + windowMs,
      members: nextMembers,
      weeklyMatchups: [...settledMatchups, ...nextWeekGames].slice(-128),
    };
  });

  return { leagues: updated, changed };
}

export function settleCurrentLeagueWeek(league: CustomLeague): CustomLeague {
  if (league.status !== 'ACTIVE' || league.members.length < 2) return league;
  const nextMembers = league.members.map((m) => ({ ...m }));
  const settledMatchups = league.weeklyMatchups.map((m) =>
    m.week === league.currentWeek ? settleMatchupByAsyncRules(m, nextMembers, true, false) : m
  );
  return advanceWeekIfAllDone(league, nextMembers, settledMatchups);
}

export function addCpuTeamToLeague(league: CustomLeague): CustomLeague {
  if (league.status === 'ACTIVE') return league;
  if (league.members.length >= league.maxMembers) return league;
  const pool = getTeamsForEra(league.era);
  const usedTeamIds = new Set(league.members.map((m) => m.snapshot.teamId));
  const pick = pool.find((t) => !usedTeamIds.has(t.id)) ?? pool[league.members.length % pool.length];
  if (!pick) return league;
  const divisions =
    Array.isArray(league.divisions) && league.divisions.length > 0
      ? league.divisions
      : createDefaultDivisions(league.maxMembers);
  const nextDiv = divisions[league.members.length % divisions.length];
  const cpuMember: LeagueMember = {
    accountId: `cpu_${pick.id}_${Date.now().toString(36).slice(-4)}_${league.members.length}`,
    handle: pick.shortName,
    elo: 1000,
    wins: 0,
    losses: 0,
    ties: 0,
    points: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    isCpu: true,
    divisionId: nextDiv?.id,
    snapshot: buildDefaultMemberSnapshot({
      teamId: pick.id,
      position: 'QB',
      offenseRating: 85,
      defenseRating: 85,
    }),
  };
  const nextMembers = [...league.members, cpuMember];
  return {
    ...league,
    divisions,
    members: nextMembers,
    weeklyMatchups: [],
  };
}

export function recordAsyncLeagueMatchResult(
  league: CustomLeague,
  accountId: string,
  matchupId: string,
  myScore: number,
  oppScore: number,
  options?: { forfeited?: boolean }
): CustomLeague {
  const nextMembers = league.members.map((m) => ({ ...m }));
  const safeMy = Math.max(0, Math.round(myScore));
  const safeOpp = Math.max(0, Math.round(oppScore));
  const myDiff = safeMy - safeOpp;
  const isForfeit = Boolean(options?.forfeited);

  const updatedMatchups = league.weeklyMatchups.map((m) => {
    if (m.id !== matchupId) return m;
    const isHome = m.homeId === accountId;
    const oppId = isHome ? m.awayId : m.homeId;
    const oppMember = nextMembers.find((mm) => mm.accountId === oppId);
    const oppIsCpu = Boolean(oppMember?.isCpu || oppId.startsWith('cpu_'));

    if (isForfeit) {
      const forfeitWinScore = Math.max(21, safeOpp);
      const forfeitLoseScore = 0;
      const homeScore = isHome ? forfeitLoseScore : forfeitWinScore;
      const awayScore = isHome ? forfeitWinScore : forfeitLoseScore;
      const winnerId = oppId !== 'BYE' ? oppId : m.homeId;
      applyOutcomeToMembers(nextMembers, m.homeId, m.awayId, homeScore, awayScore, winnerId);
      return {
        ...m,
        homeScore,
        awayScore,
        homePtsFor: homeScore,
        homePtsAgainst: awayScore,
        homeDiff: homeScore - awayScore,
        awayPtsFor: awayScore,
        awayPtsAgainst: homeScore,
        awayDiff: awayScore - homeScore,
        playedByHome: true,
        playedByAway: true,
        winnerId,
        tiebreakReason: 'FORFEIT' as const,
        forfeitedBy: accountId,
      };
    }

    let nextM: AsyncWeeklyMatchup = {
      ...m,
      ...(isHome
        ? {
            homePtsFor: safeMy,
            homePtsAgainst: safeOpp,
            homeDiff: myDiff,
            playedByHome: true,
          }
        : {
            awayPtsFor: safeMy,
            awayPtsAgainst: safeOpp,
            awayDiff: myDiff,
            playedByAway: true,
          }),
    };

    if (oppIsCpu) {
      // Simulate the CPU team's own async score and compare Point Diff -> Points Scored
      const cpuFor = 10 + Math.floor(Math.random() * 25);
      const cpuAg = 10 + Math.floor(Math.random() * 25);
      nextM = {
        ...nextM,
        ...(isHome
          ? {
              awayPtsFor: cpuFor,
              awayPtsAgainst: cpuAg,
              awayDiff: cpuFor - cpuAg,
              playedByAway: true,
            }
          : {
              homePtsFor: cpuFor,
              homePtsAgainst: cpuAg,
              homeDiff: cpuFor - cpuAg,
              playedByHome: true,
            }),
      };
    }

    // Settle immediately if both sides played (human vs human once 2nd finishes, or human vs CPU)
    if (nextM.playedByHome && nextM.playedByAway) {
      return settleMatchupByAsyncRules(nextM, nextMembers, false, false);
    }

    // Otherwise store submitted score and wait for opponent (preview own score)
    return {
      ...nextM,
      homeScore: isHome ? safeMy : nextM.homeScore,
      awayScore: !isHome ? safeMy : nextM.awayScore,
    };
  });

  // Also settle any CPU vs CPU matchups when the user completes their own week game
  const finalMatchups = updatedMatchups.map((m) => {
    if (m.week !== league.currentWeek || m.winnerId) return m;
    const hm = nextMembers.find((mm) => mm.accountId === m.homeId);
    const aw = nextMembers.find((mm) => mm.accountId === m.awayId);
    if ((hm?.isCpu || m.homeId.startsWith('cpu_')) && (aw?.isCpu || m.awayId.startsWith('cpu_'))) {
      return settleMatchupByAsyncRules(m, nextMembers, true, false);
    }
    return m;
  });

  return advanceWeekIfAllDone(league, nextMembers, finalMatchups);
}

export function normalizeLeague(l: CustomLeague): CustomLeague {
  const maxMembers = clampLeagueSize(l.maxMembers);
  const divisions =
    Array.isArray(l.divisions) && l.divisions.length > 0
      ? l.divisions.slice(0, 4).map((d, i) => ({
          id: String(d.id || `div_${i + 1}`),
          name: String(d.name || `DIV ${i + 1}`).trim().slice(0, 20).toUpperCase(),
        }))
      : createDefaultDivisions(maxMembers);
  const validDivIds = new Set(divisions.map((d) => d.id));
  const members = (Array.isArray(l.members) ? l.members : [])
    .filter((m) => !String(m.accountId || '').startsWith('sys_'))
    .map((m, idx) => ({
      ...m,
      divisionId:
        m.divisionId && validDivIds.has(m.divisionId)
          ? m.divisionId
          : divisions[idx % divisions.length].id,
      snapshot: m.snapshot || buildDefaultMemberSnapshot(),
    }));
  const humanUids = Array.from(
    new Set(
      [l.creatorId, ...members.filter((m) => !isCpuMember(m)).map((m) => m.accountId)].filter(
        Boolean
      )
    )
  );
  const status: LeagueStatus =
    l.status === 'FILLING' || l.status === 'ACTIVE' || l.status === 'OFFSEASON'
      ? l.status
      : Array.isArray(l.weeklyMatchups) && l.weeklyMatchups.length > 0
        ? 'ACTIVE'
        : 'FILLING';
  return {
    ...l,
    difficulty: normalizeLeagueDifficulty(l.difficulty),
    isPublic: typeof l.isPublic === 'boolean' ? l.isPublic : true,
    status,
    season: Math.max(1, Math.round(Number(l.season) || 1)),
    seasonLengthWeeks: Math.max(4, Math.min(17, Math.round(Number(l.seasonLengthWeeks) || 8))),
    evenTeams: true,
    divisions,
    maxMembers,
    windowHours: (l.windowHours === 24 ? 24 : 48) as 24 | 48,
    currentWeek: l.currentWeek || 1,
    weekWindowEndsAt: l.weekWindowEndsAt || l.createdAt + 48 * 3600 * 1000,
    weeklyMatchups: Array.isArray(l.weeklyMatchups) ? l.weeklyMatchups : [],
    members,
    memberUids: humanUids,
  };
}

export function loadLeagues(): CustomLeague[] {
  try {
    const raw = localStorage.getItem(LEAGUES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomLeague[];
    if (!Array.isArray(parsed)) return [];

    // Strip any legacy starter bot leagues or sys_ members
    const cleaned = parsed
      .filter((l) => l && l.id !== 'lg_starter_1' && l.creatorId !== 'sys_commish')
      .map((l) => normalizeLeague(l))
      .filter((l) => l.members.length > 0);

    const resolved = resolveExpiredLeagueWindows(cleaned);
    if (resolved.changed || cleaned.length !== parsed.length) {
      saveLeagues(resolved.leagues);
    }
    return resolved.leagues;
  } catch {
    return [];
  }
}

export function saveLeagues(list: CustomLeague[]): void {
  try {
    localStorage.setItem(LEAGUES_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function canCreateLeague(
  leagues: CustomLeague[],
  accountId: string,
  _completedGames?: number
): { ok: boolean; reason?: string } {
  const owned = leagues.filter((l) => l.creatorId === accountId).length;
  if (owned >= 5) {
    return {
      ok: false,
      reason: 'Limit reached: Max 5 active Custom Leagues created per account.',
    };
  }
  return { ok: true };
}

export function canJoinLeague(
  leagues: CustomLeague[],
  accountId: string
): { ok: boolean; reason?: string } {
  const joinedCount = leagues.filter((l) =>
    l.members.some((m) => m.accountId === accountId)
  ).length;
  if (joinedCount >= 10) {
    return { ok: false, reason: 'Limit reached: Max 10 active Leagues joined per player.' };
  }
  return { ok: true };
}

export function loadTournaments(): TournamentEntry[] {
  try {
    const raw = localStorage.getItem(TOURNEYS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TournamentEntry[];
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveTournaments(list: TournamentEntry[]): void {
  try {
    localStorage.setItem(TOURNEYS_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore
  }
}

function buildRoundOneMatches(
  participants: string[],
  size: number,
  format: TournamentFormat
): TournamentMatch[] {
  const padded = [...participants];
  while (padded.length < size) {
    padded.push('BYE');
  }
  const matches: TournamentMatch[] = [];
  if (format === 'ROUND_ROBIN') {
    const realPool = participants.slice(0, Math.min(16, participants.length));
    let mId = 1;
    for (let i = 0; i < realPool.length; i++) {
      for (let j = i + 1; j < realPool.length; j++) {
        matches.push({
          id: `m_${mId++}`,
          round: 1,
          bracket: 'GROUP',
          playerA: realPool[i],
          playerB: realPool[j],
        });
      }
    }
    return matches;
  }

  const pairCount = Math.floor(padded.length / 2);
  for (let i = 0; i < pairCount; i++) {
    const pA = padded[i * 2];
    const pB = padded[i * 2 + 1];
    if (pA === 'BYE' && pB === 'BYE') continue;
    const isBye = pB === 'BYE' || pA === 'BYE';
    const realPlayer = pA !== 'BYE' ? pA : pB;
    matches.push({
      id: `r1_m${i + 1}`,
      round: 1,
      bracket: 'WINNERS',
      playerA: pA,
      playerB: pB,
      ...(isBye
        ? {
            scoreA: 0,
            scoreB: 0,
            winner: realPlayer,
          }
        : {}),
    });
  }
  if (padded.length % 2 === 1 && padded[padded.length - 1] !== 'BYE') {
    const last = padded[padded.length - 1];
    matches.push({
      id: 'r1_bye',
      round: 1,
      bracket: 'WINNERS',
      playerA: last,
      playerB: 'BYE',
      scoreA: 0,
      scoreB: 0,
      winner: last,
    });
  }
  return matches;
}

export function generateTournament(params: {
  name: string;
  creatorHandle: string;
  format: TournamentFormat;
  size: number;
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  stakedElo: number;
  evenTeams?: boolean;
  fillWithClubs?: boolean;
}): TournamentEntry {
  const count = Math.max(2, Math.min(256, Math.round(params.size)));
  const participants: string[] = [params.creatorHandle];
  if (params.fillWithClubs !== false) {
    const pool = getTeamsForEra(params.era);
    for (let i = 0; i < pool.length && participants.length < count; i++) {
      const tag = `${pool[i].shortName} (CPU)`;
      if (!participants.includes(tag)) participants.push(tag);
    }
    let idx = 1;
    while (participants.length < count) {
      participants.push(`CLUB #${idx++} (CPU)`);
    }
  }
  const matches = buildRoundOneMatches(participants, count, params.format);

  return {
    id: `tour_${Date.now()}`,
    name: params.name.trim() || `${count}-Team Championship`,
    creatorHandle: params.creatorHandle,
    format: params.format,
    size: count,
    era: params.era,
    stakedElo: params.stakedElo,
    evenTeams: Boolean(params.evenTeams),
    participants,
    matches,
    currentRound: 1,
    createdAt: Date.now(),
  };
}

export function joinTournament(
  tour: TournamentEntry,
  playerHandle: string
): TournamentEntry {
  if (tour.participants.includes(playerHandle)) {
    return tour;
  }
  let participants = [...tour.participants];
  const cpuIdx = participants.findIndex((p) => p.endsWith('(CPU)'));
  if (cpuIdx >= 0) {
    participants[cpuIdx] = playerHandle;
  } else if (participants.length < tour.size) {
    participants.push(playerHandle);
  } else {
    return tour;
  }
  return {
    ...tour,
    participants,
    matches:
      tour.currentRound === 1
        ? buildRoundOneMatches(participants, tour.size, tour.format)
        : tour.matches,
  };
}

export function advanceTournamentRound(
  tour: TournamentEntry,
  userHandle: string,
  userResult?: { myScore: number; oppScore: number; forfeited?: boolean }
): TournamentEntry {
  const next: TournamentEntry = JSON.parse(JSON.stringify(tour));
  const curMatches = next.matches.filter((m) => m.round === next.currentRound);

  for (const m of curMatches) {
    if (m.winner) continue;
    if (m.playerB === 'BYE' || m.playerA === 'BYE') {
      const adv = m.playerA !== 'BYE' ? m.playerA : m.playerB;
      m.scoreA = 0;
      m.scoreB = 0;
      m.winner = adv;
      continue;
    }
    const isUserMatch = m.playerA === userHandle || m.playerB === userHandle;
    if (isUserMatch && userResult) {
      if (userResult.forfeited) {
        const oppWinScore = Math.max(21, Math.round(userResult.oppScore));
        if (m.playerA === userHandle) {
          m.scoreA = 0;
          m.scoreB = oppWinScore;
          m.winner = m.playerB;
        } else {
          m.scoreA = oppWinScore;
          m.scoreB = 0;
          m.winner = m.playerA;
        }
        m.forfeitedBy = userHandle;
      } else {
        if (m.playerA === userHandle) {
          m.scoreA = Math.round(userResult.myScore);
          m.scoreB = Math.round(userResult.oppScore);
        } else {
          m.scoreA = Math.round(userResult.oppScore);
          m.scoreB = Math.round(userResult.myScore);
        }
        m.winner = (m.scoreA ?? 0) >= (m.scoreB ?? 0) ? m.playerA : m.playerB;
      }
    } else if (!isUserMatch) {
      // Simulate bracket CPU vs CPU pairings cleanly so the visual bracket progresses round by round
      const sA = 14 + Math.floor(Math.random() * 21);
      let sB = 14 + Math.floor(Math.random() * 21);
      if (sA === sB) sB += 3;
      m.scoreA = sA;
      m.scoreB = sB;
      m.winner = sA >= sB ? m.playerA : m.playerB;
    }
  }

  const remainingUnfinished = curMatches.filter((m) => !m.winner);
  if (remainingUnfinished.length > 0 && !userResult) {
    return next;
  }

  if (next.format === 'ROUND_ROBIN') {
    const allFinished = next.matches.every((m) => Boolean(m.winner));
    if (allFinished && next.matches.length > 0) {
      const counts = new Map<string, number>();
      for (const m of next.matches) {
        if (m.winner && m.winner !== 'BYE') {
          counts.set(m.winner, (counts.get(m.winner) ?? 0) + 1);
        }
      }
      const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
      next.champion = sorted[0]?.[0] ?? next.participants[0];
    }
    return next;
  }

  const winners = curMatches
    .map((m) => m.winner)
    .filter((w): w is string => Boolean(w && w !== 'BYE'));
  if (winners.length <= 1) {
    if (next.participants.length <= 1 && !userResult) {
      return next;
    }
    next.champion = winners[0] ?? userHandle;
    return next;
  }

  const nextRound = next.currentRound + 1;
  next.currentRound = nextRound;
  for (let i = 0; i < Math.floor(winners.length / 2); i++) {
    next.matches.push({
      id: `r${nextRound}_m${i + 1}`,
      round: nextRound,
      bracket: 'WINNERS',
      playerA: winners[i * 2],
      playerB: winners[i * 2 + 1],
    });
  }
  if (winners.length % 2 === 1) {
    next.matches.push({
      id: `r${nextRound}_bye`,
      round: nextRound,
      bracket: 'WINNERS',
      playerA: winners[winners.length - 1],
      playerB: 'BYE',
      scoreA: 0,
      scoreB: 0,
      winner: winners[winners.length - 1],
    });
  }

  return next;
}

export function getDefaultLeaguePos(): Position {
  return 'QB';
}

const FO_FIRST_NAMES = [
  'Jalen', 'Marcus', 'Caleb', 'Devon', 'Trey', 'Malik', 'Cole', 'Brock',
  'Amari', 'Darius', 'Nolan', 'Kyler', 'Jordan', 'Zion', 'Bryce', 'Aiden',
  'Cade', 'Jayden', 'Drake', 'Xavier', 'Micah', 'Tyreek', 'Garrett', 'Devin',
];
const FO_LAST_NAMES = [
  'Carter', 'Brooks', 'Reed', 'Hayes', 'Grant', 'Ford', 'Sanders', 'Cole',
  'Bishop', 'Foster', 'Walker', 'Bennett', 'Price', 'Perry', 'Barnes', 'Ross',
  'Howard', 'Jenkins', 'Bryant', 'Hunter', 'Woods', 'Powell', 'Tucker', 'Mason',
];
const FO_POSITIONS: Array<{ pos: LeaguePlayerPos; side: 'OFF' | 'DEF' }> = [
  { pos: 'QB', side: 'OFF' },
  { pos: 'RB', side: 'OFF' },
  { pos: 'WR', side: 'OFF' },
  { pos: 'TE', side: 'OFF' },
  { pos: 'OL', side: 'OFF' },
  { pos: 'DL', side: 'DEF' },
  { pos: 'LB', side: 'DEF' },
  { pos: 'DB', side: 'DEF' },
  { pos: 'K', side: 'OFF' },
];

function seededHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function makePlayerSalary(ovr: number, isDraftRookie: boolean): number {
  if (isDraftRookie) {
    return Math.max(1, Math.round((ovr - 62) * 0.25));
  }
  return Math.max(2, Math.round((ovr - 58) * 0.48));
}

export function generateLeagueMemberRoster(
  seedKey: string,
  offenseRating: number = 78,
  defenseRating: number = 76
): LeagueRosterPlayer[] {
  const baseSeed = seededHash(seedKey);
  const core: Array<{ pos: LeaguePlayerPos; side: 'OFF' | 'DEF' }> = [
    { pos: 'QB', side: 'OFF' },
    { pos: 'RB', side: 'OFF' },
    { pos: 'WR', side: 'OFF' },
    { pos: 'TE', side: 'OFF' },
    { pos: 'DL', side: 'DEF' },
    { pos: 'DB', side: 'DEF' },
  ];
  return core.map((slot, idx) => {
    const h = seededHash(`${seedKey}_${slot.pos}_${idx}`);
    const fn = FO_FIRST_NAMES[(baseSeed + h + idx * 3) % FO_FIRST_NAMES.length];
    const ln = FO_LAST_NAMES[(baseSeed + h * 2 + idx * 7) % FO_LAST_NAMES.length];
    const baseOvr = slot.side === 'OFF' ? offenseRating : defenseRating;
    const jitter = (h % 13) - 6;
    const ovr = Math.max(62, Math.min(96, Math.round(baseOvr + jitter)));
    const age = 22 + (h % 7);
    return {
      id: `lp_${seedKey.slice(-6)}_${slot.pos}_${idx}_${(h % 999).toString(36)}`,
      name: `${fn[0]}. ${ln}`,
      pos: slot.pos,
      ovr,
      age,
      salary: makePlayerSalary(ovr, false),
      side: slot.side,
    };
  });
}

export function generateLeaguePool(
  seedKey: string,
  count: number,
  tier: 'DRAFT' | 'FA'
): LeagueRosterPlayer[] {
  const out: LeagueRosterPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const h = seededHash(`${seedKey}_${tier}_${i}`);
    const slot = FO_POSITIONS[(h + i) % FO_POSITIONS.length];
    const fn = FO_FIRST_NAMES[(h + i * 5) % FO_FIRST_NAMES.length];
    const ln = FO_LAST_NAMES[(h * 3 + i * 11) % FO_LAST_NAMES.length];
    const ovr =
      tier === 'DRAFT'
        ? Math.max(68, Math.min(94, 72 + (h % 21)))
        : Math.max(66, Math.min(91, 68 + (h % 22)));
    const age = tier === 'DRAFT' ? 21 + (h % 3) : 25 + (h % 6);
    out.push({
      id: `${tier.toLowerCase()}_${i}_${(h % 99999).toString(36)}`,
      name: `${fn[0]}. ${ln}`,
      pos: slot.pos,
      ovr,
      age,
      salary: makePlayerSalary(ovr, tier === 'DRAFT'),
      side: slot.side,
    });
  }
  return out.sort((a, b) => b.ovr - a.ovr);
}

export function ensureLeagueFrontOfficeData(league: CustomLeague): CustomLeague {
  const needsRo = league.allowDrafts || league.allowTrades || league.allowFreeAgency;
  if (!needsRo) return league;
  let changed = false;
  const members = league.members.map((m) => {
    if (Array.isArray(m.roster) && m.roster.length > 0 && typeof m.capSpace === 'number') {
      return m;
    }
    changed = true;
    return {
      ...m,
      capSpace: typeof m.capSpace === 'number' ? m.capSpace : 25,
      roster:
        Array.isArray(m.roster) && m.roster.length > 0
          ? m.roster
          : generateLeagueMemberRoster(
              `${league.id}_${m.accountId}`,
              m.snapshot.offenseRating,
              m.snapshot.defenseRating
            ),
    };
  });
  const freeAgents =
    league.allowFreeAgency && (!Array.isArray(league.freeAgents) || league.freeAgents.length === 0)
      ? ((changed = true), generateLeaguePool(`${league.id}_w${league.currentWeek}`, 14, 'FA'))
      : league.freeAgents;
  const tradeOffers = Array.isArray(league.tradeOffers) ? league.tradeOffers : [];
  if (!changed && Array.isArray(league.tradeOffers)) return league;
  return { ...league, members, freeAgents, tradeOffers };
}

function recalcMemberRatings(m: LeagueMember): LeagueMember {
  const roster = m.roster ?? [];
  if (roster.length === 0) return m;
  const off = roster.filter((p) => p.side === 'OFF');
  const def = roster.filter((p) => p.side === 'DEF');
  const avgOff =
    off.length > 0
      ? Math.round(off.reduce((s, p) => s + p.ovr, 0) / off.length)
      : m.snapshot.offenseRating;
  const avgDef =
    def.length > 0
      ? Math.round(def.reduce((s, p) => s + p.ovr, 0) / def.length)
      : m.snapshot.defenseRating;
  return {
    ...m,
    snapshot: {
      ...m.snapshot,
      offenseRating: Math.max(55, Math.min(99, avgOff)),
      defenseRating: Math.max(55, Math.min(99, avgDef)),
    },
  };
}

function autoAdvanceCpuDraftPicks(league: CustomLeague): CustomLeague {
  if (!league.draft || !league.draft.active || league.draft.completed) return league;
  const draft: LeagueDraftState = {
    ...league.draft,
    prospects: [...league.draft.prospects],
    picks: [...league.draft.picks],
  };
  let members: LeagueMember[] = league.members.map((m) => ({
    ...m,
    roster: [...(m.roster ?? [])],
  }));

  while (
    draft.currentPickIndex < draft.orderAccountIds.length &&
    draft.prospects.length > 0
  ) {
    const pickerId = draft.orderAccountIds[draft.currentPickIndex];
    const picker = members.find((m) => m.accountId === pickerId);
    if (!picker || !isCpuMember(picker)) break;
    const chosen = draft.prospects.shift()!;
    draft.picks.push({
      pickNumber: draft.currentPickIndex + 1,
      accountId: picker.accountId,
      handle: picker.handle,
      player: chosen,
    });
    members = members.map((m) =>
      m.accountId === picker.accountId
        ? recalcMemberRatings({ ...m, roster: [...(m.roster ?? []), chosen] })
        : m
    );
    draft.currentPickIndex += 1;
  }

  if (draft.currentPickIndex >= draft.orderAccountIds.length || draft.prospects.length === 0) {
    draft.active = false;
    draft.completed = true;
  }

  return { ...league, members, draft };
}

export function startLeagueDraft(league: CustomLeague): CustomLeague {
  const ready = ensureLeagueFrontOfficeData(league);
  if (ready.members.length < 2) return ready;
  // 2-round snake draft
  const round1 = ready.members.map((m) => m.accountId);
  const round2 = [...round1].reverse();
  const orderAccountIds = [...round1, ...round2];
  const prospectCount = Math.max(orderAccountIds.length + 4, 14);
  const prospects = generateLeaguePool(`${ready.id}_d${Date.now()}`, prospectCount, 'DRAFT');
  const withDraft: CustomLeague = {
    ...ready,
    draft: {
      active: true,
      completed: false,
      currentPickIndex: 0,
      orderAccountIds,
      prospects,
      picks: [],
    },
  };
  return autoAdvanceCpuDraftPicks(withDraft);
}

export function makeLeagueDraftPick(
  league: CustomLeague,
  accountId: string,
  prospectId: string
): { league: CustomLeague; ok: boolean; reason?: string } {
  const ready = ensureLeagueFrontOfficeData(league);
  const draft = ready.draft;
  if (!draft || !draft.active || draft.completed) {
    return { league: ready, ok: false, reason: 'NO ACTIVE DRAFT.' };
  }
  const onClockId = draft.orderAccountIds[draft.currentPickIndex];
  if (onClockId !== accountId) {
    return { league: ready, ok: false, reason: 'NOT YOUR TURN ON THE CLOCK.' };
  }
  const pIdx = draft.prospects.findIndex((p) => p.id === prospectId);
  if (pIdx < 0) {
    return { league: ready, ok: false, reason: 'PROSPECT UNAVAILABLE.' };
  }
  const chosen = draft.prospects[pIdx];
  const picker = ready.members.find((m) => m.accountId === accountId);
  const nextProspects = draft.prospects.filter((p) => p.id !== prospectId);
  const nextMembers = ready.members.map((m) =>
    m.accountId === accountId
      ? recalcMemberRatings({ ...m, roster: [...(m.roster ?? []), chosen] })
      : m
  );
  const nextDraft: LeagueDraftState = {
    ...draft,
    currentPickIndex: draft.currentPickIndex + 1,
    prospects: nextProspects,
    picks: [
      ...draft.picks,
      {
        pickNumber: draft.currentPickIndex + 1,
        accountId,
        handle: picker?.handle ?? 'PLAYER',
        player: chosen,
      },
    ],
  };
  const progressed = autoAdvanceCpuDraftPicks({
    ...ready,
    members: nextMembers,
    draft: nextDraft,
  });
  return { league: progressed, ok: true };
}

export function signLeagueFreeAgent(
  league: CustomLeague,
  accountId: string,
  agentId: string
): { league: CustomLeague; ok: boolean; reason?: string } {
  const ready = ensureLeagueFrontOfficeData(league);
  if (!ready.allowFreeAgency) {
    return { league: ready, ok: false, reason: 'FREE AGENCY DISABLED.' };
  }
  const member = ready.members.find((m) => m.accountId === accountId);
  const fa = (ready.freeAgents ?? []).find((p) => p.id === agentId);
  if (!member || !fa) return { league: ready, ok: false, reason: 'PLAYER NOT FOUND.' };
  const cap = member.capSpace ?? 25;
  if (cap < fa.salary) {
    return {
      league: ready,
      ok: false,
      reason: `NEED $${fa.salary}M CAP SPACE (HAVE $${cap}M).`,
    };
  }
  const nextMembers = ready.members.map((m) =>
    m.accountId === accountId
      ? recalcMemberRatings({
          ...m,
          capSpace: cap - fa.salary,
          roster: [...(m.roster ?? []), fa],
        })
      : m
  );
  return {
    league: {
      ...ready,
      members: nextMembers,
      freeAgents: (ready.freeAgents ?? []).filter((p) => p.id !== agentId),
    },
    ok: true,
  };
}

export function cutLeagueRosterPlayer(
  league: CustomLeague,
  accountId: string,
  playerId: string
): { league: CustomLeague; ok: boolean; reason?: string } {
  const ready = ensureLeagueFrontOfficeData(league);
  const member = ready.members.find((m) => m.accountId === accountId);
  const roster = member?.roster ?? [];
  if (!member) return { league: ready, ok: false, reason: 'MEMBER NOT FOUND.' };
  if (roster.length <= 2) {
    return { league: ready, ok: false, reason: 'MUST KEEP AT LEAST 2 PLAYERS.' };
  }
  const cut = roster.find((p) => p.id === playerId);
  if (!cut) return { league: ready, ok: false, reason: 'PLAYER NOT FOUND.' };
  const nextMembers = ready.members.map((m) =>
    m.accountId === accountId
      ? recalcMemberRatings({
          ...m,
          capSpace: (m.capSpace ?? 25) + cut.salary,
          roster: (m.roster ?? []).filter((p) => p.id !== playerId),
        })
      : m
  );
  return {
    league: {
      ...ready,
      members: nextMembers,
      freeAgents: [cut, ...(ready.freeAgents ?? [])].slice(0, 30),
    },
    ok: true,
  };
}

function swapLeaguePlayers(
  members: LeagueMember[],
  offer: LeagueTradeOffer
): LeagueMember[] {
  const fromMem = members.find((m) => m.accountId === offer.fromAccountId);
  const toMem = members.find((m) => m.accountId === offer.toAccountId);
  const fromPl = fromMem?.roster?.find((p) => p.id === offer.offerPlayerId);
  const toPl = toMem?.roster?.find((p) => p.id === offer.wantPlayerId);
  if (!fromMem || !toMem || !fromPl || !toPl) return members;
  return members.map((m) => {
    if (m.accountId === fromMem.accountId) {
      return recalcMemberRatings({
        ...m,
        roster: [...(m.roster ?? []).filter((p) => p.id !== fromPl.id), toPl],
      });
    }
    if (m.accountId === toMem.accountId) {
      return recalcMemberRatings({
        ...m,
        roster: [...(m.roster ?? []).filter((p) => p.id !== toPl.id), fromPl],
      });
    }
    return m;
  });
}

export function proposeLeagueTrade(
  league: CustomLeague,
  fromAccountId: string,
  toAccountId: string,
  offerPlayerId: string,
  wantPlayerId: string
): { league: CustomLeague; ok: boolean; status?: 'PENDING' | 'ACCEPTED' | 'DECLINED'; reason?: string } {
  const ready = ensureLeagueFrontOfficeData(league);
  if (!ready.allowTrades) {
    return { league: ready, ok: false, reason: 'TRADES DISABLED IN THIS LEAGUE.' };
  }
  const fromMem = ready.members.find((m) => m.accountId === fromAccountId);
  const toMem = ready.members.find((m) => m.accountId === toAccountId);
  const fromPl = fromMem?.roster?.find((p) => p.id === offerPlayerId);
  const toPl = toMem?.roster?.find((p) => p.id === wantPlayerId);
  if (!fromMem || !toMem || !fromPl || !toPl) {
    return { league: ready, ok: false, reason: 'SELECT VALID PLAYERS TO TRADE.' };
  }
  const offer: LeagueTradeOffer = {
    id: `tr_${Date.now().toString(36)}`,
    fromAccountId,
    fromHandle: fromMem.handle,
    toAccountId,
    toHandle: toMem.handle,
    offerPlayerId: fromPl.id,
    offerPlayerName: fromPl.name,
    offerPlayerPos: fromPl.pos,
    offerPlayerOvr: fromPl.ovr,
    wantPlayerId: toPl.id,
    wantPlayerName: toPl.name,
    wantPlayerPos: toPl.pos,
    wantPlayerOvr: toPl.ovr,
    status: 'PENDING',
    createdAt: Date.now(),
  };

  if (isCpuMember(toMem)) {
    const accepted = fromPl.ovr >= toPl.ovr - 4;
    offer.status = accepted ? 'ACCEPTED' : 'DECLINED';
    const nextMembers = accepted ? swapLeaguePlayers(ready.members, offer) : ready.members;
    return {
      league: {
        ...ready,
        members: nextMembers,
        tradeOffers: [offer, ...(ready.tradeOffers ?? [])].slice(0, 30),
      },
      ok: true,
      status: offer.status,
    };
  }

  return {
    league: {
      ...ready,
      tradeOffers: [offer, ...(ready.tradeOffers ?? [])].slice(0, 30),
    },
    ok: true,
    status: 'PENDING',
  };
}

export function respondToLeagueTrade(
  league: CustomLeague,
  tradeId: string,
  actorAccountId: string,
  accept: boolean
): CustomLeague {
  const ready = ensureLeagueFrontOfficeData(league);
  const offer = (ready.tradeOffers ?? []).find((t) => t.id === tradeId);
  if (!offer || offer.status !== 'PENDING' || offer.toAccountId !== actorAccountId) {
    return ready;
  }
  const nextMembers = accept ? swapLeaguePlayers(ready.members, offer) : ready.members;
  const nextOffers = (ready.tradeOffers ?? []).map((t) =>
    t.id === tradeId ? { ...t, status: (accept ? 'ACCEPTED' : 'DECLINED') as LeagueTradeOffer['status'] } : t
  );
  return { ...ready, members: nextMembers, tradeOffers: nextOffers };
}

function normalizeActorIds(actorIds: string | string[]): string[] {
  const arr = Array.isArray(actorIds) ? actorIds : [actorIds];
  return Array.from(new Set(arr.map((s) => String(s || '').trim()).filter(Boolean)));
}

export function isLeagueAdmin(league: CustomLeague, actorIds: string | string[]): boolean {
  const ids = normalizeActorIds(actorIds);
  if (!ids.length) return false;
  return ids.includes(league.creatorId);
}

export function canAdminModifyLeagueStructure(
  league: CustomLeague,
  actorIds: string | string[]
): { ok: boolean; reason?: string } {
  if (!isLeagueAdmin(league, actorIds)) {
    return { ok: false, reason: 'ONLY THE LEAGUE ADMIN CAN DO THAT.' };
  }
  if (league.status === 'ACTIVE') {
    return {
      ok: false,
      reason: 'LOCKED DURING ACTIVE SEASON. AVAILABLE IN FILLING OR OFFSEASON.',
    };
  }
  return { ok: true };
}

export function getMemberUidsFromLeague(league: CustomLeague, extraUid?: string): string[] {
  return Array.from(
    new Set(
      [
        league.creatorId,
        ...(Array.isArray(league.memberUids) ? league.memberUids : []),
        ...league.members.filter((m) => !isCpuMember(m)).map((m) => m.accountId),
        extraUid || '',
      ]
        .map((s) => String(s || '').trim())
        .filter((s) => s.length > 0 && !s.startsWith('cpu_') && s !== 'BYE')
    )
  ).slice(0, 64);
}

export function joinLeagueMember(
  league: CustomLeague,
  member: LeagueMember,
  opts?: { authUid?: string }
): { league: CustomLeague; ok: boolean; reason?: string } {
  const normalized = normalizeLeague(league);
  const alreadyIn = normalized.members.some(
    (m) => m.accountId === member.accountId || (opts?.authUid && m.accountId === opts.authUid)
  );
  if (alreadyIn) {
    return { league: normalized, ok: false, reason: 'YOU ARE ALREADY IN THIS LEAGUE.' };
  }
  if (normalized.status !== 'FILLING') {
    return {
      league: normalized,
      ok: false,
      reason:
        normalized.status === 'ACTIVE'
          ? 'LEAGUE SEASON IS ALREADY IN PROGRESS.'
          : 'LEAGUE IS IN OFFSEASON. WAIT FOR ADMIN TO REOPEN OR START.',
    };
  }

  let nextMembers = [...normalized.members];
  if (nextMembers.length >= normalized.maxMembers) {
    const cpuIdx = nextMembers.findIndex((m) => isCpuMember(m));
    if (cpuIdx < 0) {
      return { league: normalized, ok: false, reason: 'LEAGUE IS FULL.' };
    }
    const replacedDivId = nextMembers[cpuIdx].divisionId || normalized.divisions[0]?.id;
    nextMembers[cpuIdx] = {
      ...member,
      isCpu: false,
      divisionId: replacedDivId,
      snapshot: {
        ...member.snapshot,
        offenseRating: 85,
        defenseRating: 85,
      },
    };
  } else {
    const divisions = normalized.divisions.length
      ? normalized.divisions
      : createDefaultDivisions(normalized.maxMembers);
    const divCounts = new Map<string, number>();
    divisions.forEach((d) => divCounts.set(d.id, 0));
    nextMembers.forEach((m) => {
      if (m.divisionId && divCounts.has(m.divisionId)) {
        divCounts.set(m.divisionId, (divCounts.get(m.divisionId) ?? 0) + 1);
      }
    });
    const bestDiv =
      [...divisions].sort((a, b) => (divCounts.get(a.id) ?? 0) - (divCounts.get(b.id) ?? 0))[0] ||
      divisions[0];
    nextMembers.push({
      ...member,
      isCpu: false,
      divisionId: bestDiv?.id,
      snapshot: {
        ...member.snapshot,
        offenseRating: 85,
        defenseRating: 85,
      },
    });
  }

  const humanCount = nextMembers.filter((m) => !isCpuMember(m)).length;
  const allFilledWithHumans = humanCount >= normalized.maxMembers;
  const nextMemberUids = getMemberUidsFromLeague(
    { ...normalized, members: nextMembers },
    opts?.authUid
  );

  if (allFilledWithHumans) {
    const windowMs = (normalized.windowHours === 24 ? 24 : 48) * 3600 * 1000;
    return {
      league: {
        ...normalized,
        evenTeams: true,
        status: 'ACTIVE',
        currentWeek: 1,
        weekWindowEndsAt: Date.now() + windowMs,
        members: nextMembers,
        memberUids: nextMemberUids,
        weeklyMatchups: buildWeeklyLeagueMatchups(nextMembers, 1),
      },
      ok: true,
    };
  }

  return {
    league: {
      ...normalized,
      evenTeams: true,
      members: nextMembers,
      memberUids: nextMemberUids,
      weeklyMatchups: [],
    },
    ok: true,
  };
}

export function startLeagueSeason(
  league: CustomLeague,
  actorIds: string | string[],
  opts?: { fillWithCpu?: boolean }
): { league: CustomLeague; ok: boolean; reason?: string } {
  const gate = canAdminModifyLeagueStructure(league, actorIds);
  if (!gate.ok) return { league, ok: false, reason: gate.reason };

  let next: CustomLeague = normalizeLeague(league);
  if (opts?.fillWithCpu) {
    let guard = 0;
    while (next.members.length < next.maxMembers && guard < 36) {
      guard += 1;
      const before = next.members.length;
      next = addCpuTeamToLeague(next);
      if (next.members.length === before) break;
    }
  }

  if (next.members.length < 2) {
    return {
      league: next,
      ok: false,
      reason: 'NEED AT LEAST 2 TEAMS (ADD CPU FILLERS OR WAIT FOR PLAYERS).',
    };
  }

  const hasFo = Boolean(next.allowDrafts || next.allowTrades || next.allowFreeAgency);
  const isNextSeason = next.status === 'OFFSEASON';
  const resetMembers: LeagueMember[] = next.members.map((m) => {
    const keepGrownRatings = hasFo && Array.isArray(m.roster) && m.roster.length > 0;
    const rawOff = Math.round(Number(m.snapshot.offenseRating) || 85);
    const rawDef = Math.round(Number(m.snapshot.defenseRating) || 85);
    const isBalancedSplit =
      rawOff >= 70 && rawOff <= 100 && rawDef >= 70 && rawDef <= 100 && rawOff + rawDef === 170;
    return {
      ...m,
      wins: isNextSeason ? 0 : m.wins,
      losses: isNextSeason ? 0 : m.losses,
      ties: isNextSeason ? 0 : m.ties ?? 0,
      points: isNextSeason ? 0 : m.points,
      pointsFor: isNextSeason ? 0 : m.pointsFor ?? 0,
      pointsAgainst: isNextSeason ? 0 : m.pointsAgainst ?? 0,
      snapshot: {
        ...m.snapshot,
        offenseRating: keepGrownRatings ? rawOff : isBalancedSplit ? rawOff : 85,
        defenseRating: keepGrownRatings ? rawDef : isBalancedSplit ? rawDef : 85,
      },
    };
  });

  const windowMs = (next.windowHours === 24 ? 24 : 48) * 3600 * 1000;
  return {
    league: {
      ...next,
      evenTeams: true,
      status: 'ACTIVE',
      season: isNextSeason ? (next.season || 1) + 1 : next.season || 1,
      currentWeek: 1,
      weekWindowEndsAt: Date.now() + windowMs,
      members: resetMembers,
      memberUids: getMemberUidsFromLeague({ ...next, members: resetMembers }),
      weeklyMatchups: buildWeeklyLeagueMatchups(resetMembers, 1),
    },
    ok: true,
  };
}

export function updateLeagueSettings(
  league: CustomLeague,
  actorIds: string | string[],
  patch: Partial<{
    maxMembers: number;
    difficulty: LeagueDifficulty;
    isPublic: boolean;
    windowHours: 24 | 48;
    seasonLengthWeeks: number;
    stakedElo: number;
    allowDrafts: boolean;
    allowTrades: boolean;
    allowFreeAgency: boolean;
  }>
): { league: CustomLeague; ok: boolean; reason?: string } {
  const gate = canAdminModifyLeagueStructure(league, actorIds);
  if (!gate.ok) return { league, ok: false, reason: gate.reason };

  const normalized = normalizeLeague(league);
  const humanCount = getHumanLeagueMemberCount(normalized);
  const requestedMax =
    patch.maxMembers !== undefined ? clampLeagueSize(patch.maxMembers) : normalized.maxMembers;

  if (requestedMax < humanCount) {
    return {
      league: normalized,
      ok: false,
      reason: `CANNOT SET SIZE BELOW ${humanCount} ACTIVE PLAYERS. KICK PLAYERS FIRST.`,
    };
  }

  let nextMembers = [...normalized.members];
  if (nextMembers.length > requestedMax) {
    // Trim CPU fillers first from the end
    while (nextMembers.length > requestedMax) {
      let removeIdx = -1;
      for (let i = nextMembers.length - 1; i >= 0; i--) {
        if (isCpuMember(nextMembers[i])) {
          removeIdx = i;
          break;
        }
      }
      if (removeIdx < 0) break;
      nextMembers.splice(removeIdx, 1);
    }
  }

  const nextSeasonLen =
    patch.seasonLengthWeeks !== undefined
      ? Math.max(4, Math.min(17, Math.round(Number(patch.seasonLengthWeeks) || 8)))
      : normalized.seasonLengthWeeks;
  const nextWindow: 24 | 48 =
    patch.windowHours === 24 || patch.windowHours === 48
      ? patch.windowHours
      : normalized.windowHours;
  const nextDifficulty =
    patch.difficulty !== undefined
      ? normalizeLeagueDifficulty(patch.difficulty)
      : normalized.difficulty;
  const nextStaked =
    patch.stakedElo !== undefined
      ? Math.max(0, Math.min(100, Math.round(Number(patch.stakedElo) || 0)))
      : normalized.stakedElo;

  return {
    league: {
      ...normalized,
      maxMembers: requestedMax,
      difficulty: nextDifficulty,
      isPublic: typeof patch.isPublic === 'boolean' ? patch.isPublic : normalized.isPublic,
      windowHours: nextWindow,
      seasonLengthWeeks: nextSeasonLen,
      stakedElo: nextStaked,
      evenTeams: true,
      allowDrafts:
        typeof patch.allowDrafts === 'boolean' ? patch.allowDrafts : normalized.allowDrafts,
      allowTrades:
        typeof patch.allowTrades === 'boolean' ? patch.allowTrades : normalized.allowTrades,
      allowFreeAgency:
        typeof patch.allowFreeAgency === 'boolean'
          ? patch.allowFreeAgency
          : normalized.allowFreeAgency,
      members: nextMembers,
      memberUids: getMemberUidsFromLeague({ ...normalized, members: nextMembers }),
    },
    ok: true,
  };
}

export function kickLeagueMember(
  league: CustomLeague,
  actorIds: string | string[],
  targetAccountId: string
): { league: CustomLeague; ok: boolean; reason?: string } {
  const gate = canAdminModifyLeagueStructure(league, actorIds);
  if (!gate.ok) return { league, ok: false, reason: gate.reason };
  if (targetAccountId === league.creatorId) {
    return { league, ok: false, reason: 'CANNOT KICK THE LEAGUE ADMIN.' };
  }
  const normalized = normalizeLeague(league);
  const exists = normalized.members.some((m) => m.accountId === targetAccountId);
  if (!exists) {
    return { league: normalized, ok: false, reason: 'MEMBER NOT FOUND.' };
  }
  const nextMembers = normalized.members.filter((m) => m.accountId !== targetAccountId);
  return {
    league: {
      ...normalized,
      members: nextMembers,
      memberUids: getMemberUidsFromLeague({ ...normalized, members: nextMembers }),
      weeklyMatchups: normalized.status === 'ACTIVE' ? normalized.weeklyMatchups : [],
    },
    ok: true,
  };
}

export function removeCpuFillerFromLeague(
  league: CustomLeague,
  actorIds: string | string[],
  cpuAccountId: string
): { league: CustomLeague; ok: boolean; reason?: string } {
  const gate = canAdminModifyLeagueStructure(league, actorIds);
  if (!gate.ok) return { league, ok: false, reason: gate.reason };
  const target = league.members.find((m) => m.accountId === cpuAccountId);
  if (!target || !isCpuMember(target)) {
    return { league, ok: false, reason: 'CPU FILLER NOT FOUND.' };
  }
  return kickLeagueMember(league, actorIds, cpuAccountId);
}

export function updateLeagueDivisions(
  league: CustomLeague,
  actorIds: string | string[],
  divisions: LeagueDivision[],
  memberDivisionMap?: Record<string, string>
): { league: CustomLeague; ok: boolean; reason?: string } {
  const gate = canAdminModifyLeagueStructure(league, actorIds);
  if (!gate.ok) return { league, ok: false, reason: gate.reason };

  const cleanedDivisions = divisions
    .slice(0, 4)
    .map((d, i) => ({
      id: String(d.id || `div_${i + 1}`)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 24),
      name:
        String(d.name || `DIV ${i + 1}`)
          .trim()
          .slice(0, 20)
          .toUpperCase() || `DIV ${i + 1}`,
    }));
  if (cleanedDivisions.length === 0) {
    return { league, ok: false, reason: 'LEAGUE NEEDS AT LEAST 1 DIVISION.' };
  }
  const validIds = new Set(cleanedDivisions.map((d) => d.id));
  const fallbackId = cleanedDivisions[0].id;
  const nextMembers = league.members.map((m, idx) => {
    const requested = memberDivisionMap?.[m.accountId] ?? m.divisionId;
    const divId =
      requested && validIds.has(requested)
        ? requested
        : cleanedDivisions[idx % cleanedDivisions.length]?.id || fallbackId;
    return { ...m, divisionId: divId };
  });
  return {
    league: {
      ...league,
      divisions: cleanedDivisions,
      members: nextMembers,
    },
    ok: true,
  };
}

export function autoBalanceLeagueDivisions(
  league: CustomLeague,
  actorIds: string | string[]
): { league: CustomLeague; ok: boolean; reason?: string } {
  const gate = canAdminModifyLeagueStructure(league, actorIds);
  if (!gate.ok) return { league, ok: false, reason: gate.reason };
  const divisions =
    Array.isArray(league.divisions) && league.divisions.length > 0
      ? league.divisions
      : createDefaultDivisions(league.maxMembers);
  return {
    league: {
      ...league,
      divisions,
      members: assignMemberDivisionsBalanced(league.members, divisions),
    },
    ok: true,
  };
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function toValidLeagueCode(code: string): string {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
}

function fromFirestoreLeagueDoc(raw: Record<string, unknown>, fallbackCode: string): CustomLeague {
  const createdAtMs =
    typeof raw.createdAtMs === 'number'
      ? raw.createdAtMs
      : typeof raw.createdAt === 'number'
        ? raw.createdAt
        : Date.now();
  return normalizeLeague({
    ...(raw as unknown as CustomLeague),
    id: String(raw.id || `lg_${fallbackCode}`),
    code: toValidLeagueCode(String(raw.code || fallbackCode)),
    createdAt: createdAtMs,
  });
}

function buildFirestoreLeaguePayload(league: CustomLeague, isCreate: boolean): Record<string, unknown> {
  const normalized = normalizeLeague(league);
  const code = toValidLeagueCode(normalized.code);
  const memberUids = getMemberUidsFromLeague(normalized);
  const payload = stripUndefinedDeep({
    id: String(normalized.id || `lg_${code}`).slice(0, 80),
    code,
    name: String(normalized.name || 'CUSTOM LEAGUE').trim().slice(0, 48),
    creatorId: String(normalized.creatorId),
    creatorHandle: String(normalized.creatorHandle || 'COMMISSIONER').trim().slice(0, 32),
    era: normalized.era,
    difficulty: normalized.difficulty,
    isPublic: Boolean(normalized.isPublic),
    status: normalized.status,
    season: Math.max(1, Math.round(normalized.season || 1)),
    seasonLengthWeeks: Math.max(4, Math.min(17, Math.round(normalized.seasonLengthWeeks || 8))),
    evenTeams: true,
    divisions: normalized.divisions.slice(0, 4),
    stakedElo: Math.max(0, Math.min(100, Math.round(normalized.stakedElo || 0))),
    maxMembers: clampLeagueSize(normalized.maxMembers),
    windowHours: normalized.windowHours === 24 ? 24 : 48,
    currentWeek: Math.max(1, Math.round(normalized.currentWeek || 1)),
    weekWindowEndsAt: Number(normalized.weekWindowEndsAt || Date.now() + 48 * 3600 * 1000),
    weeklyMatchups: (normalized.weeklyMatchups || []).slice(-128),
    members: (normalized.members || []).slice(0, 32),
    memberUids,
    allowDrafts: Boolean(normalized.allowDrafts),
    allowTrades: Boolean(normalized.allowTrades),
    allowFreeAgency: Boolean(normalized.allowFreeAgency),
    freeAgents: (normalized.freeAgents || []).slice(0, 30),
    tradeOffers: (normalized.tradeOffers || []).slice(0, 30),
    ...(normalized.draft ? { draft: normalized.draft } : {}),
    ...(normalized.lastChampionHandle ? { lastChampionHandle: normalized.lastChampionHandle.slice(0, 32) } : {}),
    createdAtMs: Number(normalized.createdAt || Date.now()),
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  });
  return payload;
}

export async function publishOrSyncLeagueToFirestore(
  league: CustomLeague,
  forceCreate: boolean = false
): Promise<{ ok: boolean; error?: string }> {
  const code = toValidLeagueCode(league.code);
  if (code.length < 4 || code.length > 32) {
    return { ok: false, error: 'INVALID LEAGUE CODE.' };
  }
  const path = `leagues/${code}`;
  try {
    const user = await ensureFirebaseAnonymousSession();
    if (!user || !db) return { ok: false, error: 'UNAVAILABLE' };
    const ref = doc(db, 'leagues', code);
    if (forceCreate) {
      const createLeague: CustomLeague = {
        ...league,
        code,
        creatorId: user.uid,
        memberUids: getMemberUidsFromLeague({ ...league, creatorId: user.uid }, user.uid),
      };
      await setDoc(ref, buildFirestoreLeaguePayload(createLeague, true));
      return { ok: true };
    }
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      const createLeague: CustomLeague = {
        ...league,
        code,
        creatorId: user.uid,
        memberUids: getMemberUidsFromLeague({ ...league, creatorId: user.uid }, user.uid),
      };
      await setDoc(ref, buildFirestoreLeaguePayload(createLeague, true));
      return { ok: true };
    }
    const payload = buildFirestoreLeaguePayload(league, false);
    // Keep immutable creatorId and createdAt intact on update
    delete payload.creatorId;
    delete payload.createdAt;
    await updateDoc(ref, payload);
    return { ok: true };
  } catch (err) {
    if (auth?.currentUser) {
      handleFirestoreError(err, forceCreate ? OperationType.CREATE : OperationType.UPDATE, path);
    }
    return { ok: false, error: err instanceof Error ? err.message : 'SYNC FAILED' };
  }
}

export async function fetchPublicLeaguesFromFirestore(): Promise<CustomLeague[]> {
  try {
    const user = await ensureFirebaseAnonymousSession();
    if (!user || !db) return [];
    const q = query(collection(db, 'leagues'), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => fromFirestoreLeagueDoc(d.data() as Record<string, unknown>, d.id));
  } catch {
    return [];
  }
}

export async function fetchMyLeaguesFromFirestore(uid?: string): Promise<CustomLeague[]> {
  try {
    const user = await ensureFirebaseAnonymousSession();
    const targetUid = uid || user?.uid;
    if (!targetUid || !db) return [];
    const q = query(
      collection(db, 'leagues'),
      where('memberUids', 'array-contains', targetUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => fromFirestoreLeagueDoc(d.data() as Record<string, unknown>, d.id));
  } catch {
    return [];
  }
}

export async function fetchLeagueByCodeFromFirestore(code: string): Promise<CustomLeague | null> {
  const cleanCode = toValidLeagueCode(code);
  if (cleanCode.length < 4 || cleanCode.length > 32) return null;
  try {
    const user = await ensureFirebaseAnonymousSession();
    if (!user || !db) return null;
    const snap = await getDoc(doc(db, 'leagues', cleanCode));
    if (!snap.exists()) return null;
    return fromFirestoreLeagueDoc(snap.data() as Record<string, unknown>, cleanCode);
  } catch {
    return null;
  }
}

export async function deleteLeagueFromFirestore(code: string): Promise<boolean> {
  const cleanCode = toValidLeagueCode(code);
  if (cleanCode.length < 4 || cleanCode.length > 32) return false;
  try {
    const user = await ensureFirebaseAnonymousSession();
    if (!user || !db) return false;
    await deleteDoc(doc(db, 'leagues', cleanCode));
    return true;
  } catch {
    return false;
  }
}

export function mergeLeaguesByCode(
  local: CustomLeague[],
  remote: CustomLeague[]
): CustomLeague[] {
  const byCode = new Map<string, CustomLeague>();
  for (const lg of local) {
    byCode.set(toValidLeagueCode(lg.code), normalizeLeague(lg));
  }
  for (const lg of remote) {
    const key = toValidLeagueCode(lg.code);
    byCode.set(key, normalizeLeague(lg));
  }
  return Array.from(byCode.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

