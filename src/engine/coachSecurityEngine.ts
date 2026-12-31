import { CareerSave } from '../types/career';
import { getTeamByIdForEra } from '../data/teams';
import { sortStandingsRows } from './careerEngine';

export type AdGoalTier = 'REBUILD' | 'COMPETE' | 'CONTEND' | 'TITLE_OR_BUST';

export interface AdSeasonGoalItem {
  id: string;
  label: string;
  status: string;
  tone: 'GOOD' | 'WARN' | 'BAD' | 'NEUTRAL';
}

export interface PastCoachSeasonRecord {
  seasonNumber: number;
  teamName: string;
  record: string;
  finish: string;
  verdict: string;
  tone: 'GOOD' | 'WARN' | 'BAD';
}

export interface JobSecurityReport {
  bossTitle: string; // 'AD' | 'OWNER' | 'PRINCIPAL'
  teamName: string;
  shortName: string;
  eraYear: number;
  securityPct: number;
  statusLabel: string;
  statusColor: string;
  trendLabel: '▲ RISING' | '▼ FALLING' | '— STEADY';
  trendColor: string;
  wins: number;
  losses: number;
  ties: number;
  gamesPlayed: number;
  totalGames: number;
  expectedWins: number;
  expectedLosses: number;
  goalTier: AdGoalTier;
  confRank: number;
  confTotal: number;
  goals: AdSeasonGoalItem[];
  pastSeasons: PastCoachSeasonRecord[];
}

export function computeExpectedWins(save: CareerSave): { expectedWins: number; expectedLosses: number; goalTier: AdGoalTier } {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const totalGames = Math.max(8, (save.schedule || []).filter((g) => !g.isPlayoff).length || (safeEra === 'NFL' ? 17 : safeEra === 'COLLEGE' ? 12 : 10));
  const ovr = (Number(team.offense || 6) + Number(team.defense || 6)) / 2;
  const prestige = Number(team.prestige || 6);
  const strength = Math.max(0.25, Math.min(0.9, (ovr * 0.55 + prestige * 0.45) / 10.5));
  const expectedWins = Math.max(
    safeEra === 'NFL' ? 5 : 4,
    Math.min(totalGames - 1, Math.round(totalGames * strength))
  );
  const expectedLosses = Math.max(0, totalGames - expectedWins);
  const winRatio = expectedWins / Math.max(1, totalGames);
  const goalTier: AdGoalTier =
    winRatio >= 0.76 ? 'TITLE_OR_BUST' : winRatio >= 0.62 ? 'CONTEND' : winRatio >= 0.48 ? 'COMPETE' : 'REBUILD';
  return { expectedWins, expectedLosses, goalTier };
}

export function buildJobSecurityReport(save: CareerSave): JobSecurityReport {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const bossTitle = safeEra === 'NFL' ? 'OWNER' : safeEra === 'HIGH_SCHOOL' ? 'PRINCIPAL' : 'AD';
  const myRow = save.standings?.[save.teamId] ?? { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 };
  const wins = Number(myRow.wins) || 0;
  const losses = Number(myRow.losses) || 0;
  const ties = Number(myRow.ties) || 0;
  const gamesPlayed = wins + losses + ties;
  const totalGames = Math.max(gamesPlayed, (save.schedule || []).filter((g) => !g.isPlayoff).length || (safeEra === 'NFL' ? 17 : safeEra === 'COLLEGE' ? 12 : 10));
  const remaining = Math.max(0, totalGames - gamesPlayed);

  const { expectedWins, expectedLosses, goalTier } = computeExpectedWins(save);
  const securityPct = Math.max(0, Math.min(100, Math.round(Number(save.coachSecurity ?? 78) || 78)));
  const prevSec = typeof save.coachSecurityPrev === 'number' ? Math.round(save.coachSecurityPrev) : securityPct;
  const delta = securityPct - prevSec;

  const statusLabel =
    securityPct >= 82
      ? 'SAFE'
      : securityPct >= 60
        ? 'STABLE'
        : securityPct >= 40
          ? 'WARM SEAT'
          : securityPct >= 22
            ? 'HOT SEAT'
            : 'CRITICAL';
  const statusColor =
    securityPct >= 82
      ? '#4ADE80'
      : securityPct >= 60
        ? '#7CE8A8'
        : securityPct >= 40
          ? '#FACC15'
          : securityPct >= 22
            ? '#FB923C'
            : '#EF4444';

  let trendLabel: '▲ RISING' | '▼ FALLING' | '— STEADY' = '— STEADY';
  let trendColor = '#CBD5E1';
  if (delta > 0) {
    trendLabel = '▲ RISING';
    trendColor = '#4ADE80';
  } else if (delta < 0) {
    trendLabel = '▼ FALLING';
    trendColor = '#F87171';
  } else if (gamesPlayed > 0) {
    const lastPlayed = [...(save.schedule || [])].reverse().find((g) => g.played);
    if (lastPlayed) {
      const lastWon = (lastPlayed.playerTeamScore ?? 0) > (lastPlayed.opponentScore ?? 0);
      trendLabel = lastWon ? '▲ RISING' : '▼ FALLING';
      trendColor = lastWon ? '#4ADE80' : '#F87171';
    }
  }

  // Conference / Division rank
  const allRows = Object.values(save.standings || {});
  const sameConf = allRows.filter((r) => {
    const t = getTeamByIdForEra(r.teamId, safeEra, save.selectedState);
    if (safeEra === 'NFL') return t.conference === team.conference && t.division === team.division;
    return t.conference === team.conference;
  });
  const sortedConf = sortStandingsRows(sameConf.length >= 2 ? sameConf : allRows);
  const confIdx = sortedConf.findIndex((r) => r.teamId === save.teamId);
  const confRank = confIdx >= 0 ? confIdx + 1 : 1;
  const confTotal = Math.max(1, sortedConf.length);

  // Goal 1: Win target
  const winTarget = Math.max(4, expectedWins - (goalTier === 'TITLE_OR_BUST' ? 1 : 1));
  const projectedWins = gamesPlayed > 0 ? Math.round((wins / gamesPlayed) * totalGames) : expectedWins;
  const winGoalStatus: AdSeasonGoalItem =
    wins >= winTarget
      ? { id: 'wins', label: `WIN ${winTarget}+ GAMES`, status: 'MET', tone: 'GOOD' }
      : wins + remaining < winTarget
        ? { id: 'wins', label: `WIN ${winTarget}+ GAMES`, status: 'MISSED', tone: 'BAD' }
        : gamesPlayed === 0
          ? { id: 'wins', label: `WIN ${winTarget}+ GAMES`, status: 'PRESEASON', tone: 'NEUTRAL' }
          : projectedWins >= winTarget
            ? { id: 'wins', label: `WIN ${winTarget}+ GAMES`, status: 'ON TRACK', tone: 'GOOD' }
            : { id: 'wins', label: `WIN ${winTarget}+ GAMES`, status: 'BEHIND', tone: 'BAD' };

  // Goal 2: Conference / Division standing
  const targetRank = safeEra === 'NFL' ? 2 : goalTier === 'TITLE_OR_BUST' || goalTier === 'CONTEND' ? 2 : 4;
  const rankLabel =
    safeEra === 'NFL'
      ? `TOP ${targetRank} IN ${team.division.toUpperCase()}`
      : `TOP ${targetRank} IN CONFERENCE`;
  const rankStatus: AdSeasonGoalItem =
    gamesPlayed === 0
      ? { id: 'rank', label: rankLabel, status: 'PRESEASON', tone: 'NEUTRAL' }
      : confRank <= targetRank
        ? { id: 'rank', label: rankLabel, status: `#${confRank} IN STANDINGS`, tone: 'GOOD' }
        : confRank <= targetRank + 2
          ? { id: 'rank', label: rankLabel, status: `#${confRank} · CHASING`, tone: 'WARN' }
          : { id: 'rank', label: rankLabel, status: `OUTSIDE TOP ${Math.max(4, targetRank + 2)}`, tone: 'BAD' };

  // Goal 3: Postseason / Bowl / Playoff
  const postLabel =
    safeEra === 'NFL'
      ? goalTier === 'TITLE_OR_BUST'
        ? 'WIN A PLAYOFF GAME'
        : 'MAKE THE PLAYOFFS'
      : safeEra === 'COLLEGE'
        ? goalTier === 'TITLE_OR_BUST'
          ? 'REACH CFP SEMIFINAL'
          : 'WIN A BOWL GAME'
        : 'MAKE STATE PLAYOFFS';
  const playedPost = (save.schedule || []).some((g) => g.isPlayoff && g.played);
  const wonPost = (save.schedule || []).some(
    (g) => g.isPlayoff && g.played && (g.playerTeamScore ?? 0) > (g.opponentScore ?? 0)
  );
  const postStatus: AdSeasonGoalItem = wonPost
    ? { id: 'post', label: postLabel, status: 'MET', tone: 'GOOD' }
    : playedPost
      ? { id: 'post', label: postLabel, status: 'FELL SHORT', tone: 'BAD' }
      : save.phase === 'PLAYOFFS'
        ? { id: 'post', label: postLabel, status: 'IN PROGRESS', tone: 'WARN' }
        : { id: 'post', label: postLabel, status: 'POSTSEASON', tone: 'NEUTRAL' };

  const pastSeasons: PastCoachSeasonRecord[] = (save.history || [])
    .slice()
    .reverse()
    .map((h) => {
      const fin = (h.finish || '').toUpperCase();
      const [rw, rl] = (h.record || '0-0').split('-').map((n) => parseInt(n, 10) || 0);
      const isChamp = fin.includes('CHAMP') || fin.includes('BOWL WIN') || fin.includes('SUPER');
      const good = isChamp || rw >= rl + 2;
      const bad = rl > rw + 1;
      return {
        seasonNumber: h.seasonNumber ?? h.season ?? 1,
        teamName: h.teamName,
        record: h.record,
        finish: h.finish,
        verdict: isChamp ? 'EXTENDED' : good ? 'PLEASED' : bad ? 'DISAPPOINTED' : 'MET EXPECT.',
        tone: good ? 'GOOD' : bad ? 'BAD' : 'WARN',
      };
    });

  return {
    bossTitle,
    teamName: team.name,
    shortName: team.shortName,
    eraYear: Math.max(1, Number(save.eraYear) || 1),
    securityPct,
    statusLabel,
    statusColor,
    trendLabel,
    trendColor,
    wins,
    losses,
    ties,
    gamesPlayed,
    totalGames,
    expectedWins,
    expectedLosses,
    goalTier,
    confRank,
    confTotal,
    goals: [winGoalStatus, rankStatus, postStatus],
    pastSeasons,
  };
}

/** Builds a clean post-game News popup payload (like the user's screenshot) with around-the-nation upset or final score. */
export function buildPostGameNewsPopup(
  save: CareerSave,
  lastMyScore: number,
  lastOppScore: number,
  oppTeamId: string
): NonNullable<CareerSave['pendingNewsPopup']> {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const myTeam = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const oppTeam = getTeamByIdForEra(oppTeamId, safeEra, save.selectedState);
  const s1 = Math.round(lastMyScore);
  const s2 = Math.round(lastOppScore);
  const won = s1 > s2;
  const myStr = (Number(myTeam.offense || 6) + Number(myTeam.defense || 6)) / 2;
  const oppStr = (Number(oppTeam.offense || 6) + Number(oppTeam.defense || 6)) / 2;
  const isUpset = (won && oppStr - myStr >= 1.2) || (!won && myStr - oppStr >= 1.2);
  const isBlowout = Math.abs(s1 - s2) >= 21;

  const category = isUpset
    ? safeEra === 'NFL'
      ? 'AROUND THE LEAGUE'
      : 'AROUND THE NATION'
    : won
      ? 'FINAL SCORE'
      : 'POSTGAME WIRE';

  const headline = isUpset
    ? won
      ? `${myTeam.shortName} stuns ${oppTeam.shortName}, ${s1}-${s2}.`
      : `${oppTeam.shortName} stuns ${myTeam.shortName}, ${s2}-${s1}.`
    : isBlowout
      ? won
        ? `${myTeam.shortName} dominates ${oppTeam.shortName}, ${s1}-${s2}.`
        : `${oppTeam.shortName} rolls past ${myTeam.shortName}, ${s2}-${s1}.`
      : won
        ? `${myTeam.shortName} tops ${oppTeam.shortName}, ${s1}-${s2}.`
        : `${oppTeam.shortName} edges ${myTeam.shortName}, ${s2}-${s1}.`;

  // Also pull 2 league news scores if present
  const otherScores: Array<{ away: string; awayScore: number; home: string; homeScore: number; upset?: boolean }> = [];
  const allTeamIds = Object.keys(save.standings || {}).filter((id) => id !== save.teamId && id !== oppTeamId);
  if (allTeamIds.length >= 4) {
    const seed = (save.week || 1) * 31 + (save.seasonNumber || 1) * 17;
    for (let i = 0; i < 2; i++) {
      const aId = allTeamIds[(seed + i * 7) % allTeamIds.length];
      const hId = allTeamIds[(seed + i * 7 + 3) % allTeamIds.length];
      if (!aId || !hId || aId === hId) continue;
      const aT = getTeamByIdForEra(aId, safeEra, save.selectedState);
      const hT = getTeamByIdForEra(hId, safeEra, save.selectedState);
      const aSc = 13 + ((seed + i * 11) % 24);
      const hSc = 14 + ((seed + i * 13 + 5) % 26);
      const aOvr = (aT.offense + aT.defense) / 2;
      const hOvr = (hT.offense + hT.defense) / 2;
      otherScores.push({
        away: aT.shortName,
        awayScore: aSc,
        home: hT.shortName,
        homeScore: hSc,
        upset: (aSc > hSc && hOvr - aOvr >= 1.5) || (hSc > aSc && aOvr - hOvr >= 1.5),
      });
    }
  }

  return {
    id: `news_pop_${save.seasonNumber}_${save.week}_${Date.now()}`,
    category,
    headline,
    subline: save.newsFeed?.[0]?.headline,
    moreHint: 'More in League > NEWS.',
    week: save.week,
    scores: otherScores,
  };
}
