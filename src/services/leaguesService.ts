import { Position } from '../types/career';
import { getTeamsForEra } from '../data/teams';

export type TournamentFormat = 'SINGLE_ELIM' | 'DOUBLE_ELIM' | 'ROUND_ROBIN' | 'SWISS';

export interface MemberSnapshot {
  teamId: string;
  position: Position;
  offenseRating: number;
  defenseRating: number;
  runRate: number;
  passAggression: number;
  defAggression: number;
}

export interface LeagueMember {
  accountId: string;
  handle: string;
  elo: number;
  wins: number;
  losses: number;
  points: number;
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
  playedByHome?: boolean;
  playedByAway?: boolean;
  winnerId?: string;
  settledByWindow?: boolean;
}

export interface CustomLeague {
  id: string;
  code: string;
  name: string;
  creatorId: string;
  creatorHandle: string;
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  stakedElo: number;
  maxMembers: number;
  windowHours: 24 | 48;
  currentWeek: number;
  weekWindowEndsAt: number;
  weeklyMatchups: AsyncWeeklyMatchup[];
  members: LeagueMember[];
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

    // Ensure current week has pairings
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

    // Window expired: settle unresolved matchups fairly without offline forfeit losses
    changed = true;
    const nextMembers = lg.members.map((m) => ({ ...m }));
    const settledMatchups = matchups.map((m) => {
      if (m.week !== currentWeek || m.winnerId) return m;
      if (m.awayId === 'BYE') {
        return { ...m, homeScore: 0, awayScore: 0, winnerId: m.homeId, settledByWindow: true };
      }
      // Award points ONLY if one player actually logged an async result vs opponent snapshot, otherwise clean 0-0 draw
      if (m.playedByHome && !m.playedByAway && typeof m.homeScore === 'number') {
        const won = m.homeScore >= (m.awayScore ?? 0);
        const homeMem = nextMembers.find((mm) => mm.accountId === m.homeId);
        if (homeMem) {
          if (won) {
            homeMem.wins += 1;
            homeMem.points += 3;
          } else {
            homeMem.points += 1;
          }
        }
        return {
          ...m,
          winnerId: won ? m.homeId : 'TIE',
          settledByWindow: true,
        };
      }
      const hm = nextMembers.find((mm) => mm.accountId === m.homeId);
      const aw = nextMembers.find((mm) => mm.accountId === m.awayId);
      if (hm) hm.points += 1;
      if (aw) aw.points += 1;
      return {
        ...m,
        homeScore: m.homeScore ?? 0,
        awayScore: m.awayScore ?? 0,
        winnerId: 'TIE',
        settledByWindow: true,
      };
    });

    const nextWeek = currentWeek + 1;
    const nextWeekGames = buildWeeklyLeagueMatchups(nextMembers, nextWeek);
    return {
      ...lg,
      windowHours,
      currentWeek: nextWeek,
      weekWindowEndsAt: now + windowMs,
      members: nextMembers,
      weeklyMatchups: [...settledMatchups, ...nextWeekGames].slice(-64),
    };
  });

  return { leagues: updated, changed };
}

export function recordAsyncLeagueMatchResult(
  league: CustomLeague,
  accountId: string,
  matchupId: string,
  myScore: number,
  oppScore: number
): CustomLeague {
  const nextMembers = league.members.map((m) => ({ ...m }));
  const won = myScore > oppScore;
  const tied = myScore === oppScore;

  const updatedMatchups = league.weeklyMatchups.map((m) => {
    if (m.id !== matchupId) return m;
    const isHome = m.homeId === accountId;
    const nextHomeScore = isHome ? myScore : oppScore;
    const nextAwayScore = isHome ? oppScore : myScore;
    const winnerId =
      nextHomeScore > nextAwayScore
        ? m.homeId
        : nextAwayScore > nextHomeScore
          ? m.awayId
          : 'TIE';

    const myMem = nextMembers.find((mm) => mm.accountId === accountId);
    if (myMem) {
      if (won) {
        myMem.wins += 1;
        myMem.points += 3;
      } else if (tied) {
        myMem.points += 1;
      } else {
        myMem.losses += 1;
      }
    }

    const oppId = isHome ? m.awayId : m.homeId;
    const oppMem = nextMembers.find((mm) => mm.accountId === oppId);
    if (oppMem && oppId !== 'BYE') {
      if (!won && !tied) {
        oppMem.wins += 1;
        oppMem.points += 3;
      } else if (tied) {
        oppMem.points += 1;
      } else {
        oppMem.losses += 1;
      }
    }

    return {
      ...m,
      homeScore: nextHomeScore,
      awayScore: nextAwayScore,
      playedByHome: isHome ? true : m.playedByHome,
      playedByAway: !isHome ? true : m.playedByAway,
      winnerId,
    };
  });

  const curGames = updatedMatchups.filter((m) => m.week === league.currentWeek);
  const allDone = curGames.length > 0 && curGames.every((m) => Boolean(m.winnerId));
  if (allDone && nextMembers.length >= 2) {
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
      ].slice(-64),
    };
  }

  return {
    ...league,
    members: nextMembers,
    weeklyMatchups: updatedMatchups,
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
      .map((l) => ({
        ...l,
        windowHours: (l.windowHours === 24 ? 24 : 48) as 24 | 48,
        currentWeek: l.currentWeek || 1,
        weekWindowEndsAt: l.weekWindowEndsAt || l.createdAt + 48 * 3600 * 1000,
        weeklyMatchups: Array.isArray(l.weeklyMatchups) ? l.weeklyMatchups : [],
        members: (Array.isArray(l.members) ? l.members : [])
          .filter((m) => !String(m.accountId || '').startsWith('sys_'))
          .map((m) => ({
            ...m,
            snapshot: m.snapshot || buildDefaultMemberSnapshot(),
          })),
      }))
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
  completedGames: number
): { ok: boolean; reason?: string } {
  if (completedGames < 1) {
    return {
      ok: false,
      reason: 'Complete at least 1 Career or Online match first to unlock League creation.',
    };
  }
  const owned = leagues.filter((l) => l.creatorId === accountId).length;
  if (owned >= 1) {
    return {
      ok: false,
      reason: 'Anti-Spam Limit: Max 1 active Custom League created per account.',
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
  if (joinedCount >= 3) {
    return { ok: false, reason: 'Anti-Spam Limit: Max 3 active Leagues joined per player.' };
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
  userResult?: { myScore: number; oppScore: number }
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
      if (m.playerA === userHandle) {
        m.scoreA = Math.round(userResult.myScore);
        m.scoreB = Math.round(userResult.oppScore);
      } else {
        m.scoreA = Math.round(userResult.oppScore);
        m.scoreB = Math.round(userResult.myScore);
      }
      m.winner = (m.scoreA ?? 0) >= (m.scoreB ?? 0) ? m.playerA : m.playerB;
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
