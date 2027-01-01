import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CareerSave } from '../../types/career';
import { PlayerAccount, recordOnlineEloToServer } from '../../services/accountService';
import { upsertMyRankingProfile } from '../../services/rankingsService';
import {
  clearActiveCompetitiveMatch,
  loadActiveCompetitiveMatch,
  ResumeLiveMatchState,
  saveActiveCompetitiveMatch,
} from '../../services/activeMatchStorage';
import {
  addCpuTeamToLeague,
  advanceTournamentRound,
  AsyncWeeklyMatchup,
  buildDefaultMemberSnapshot,
  buildWeeklyLeagueMatchups,
  canCreateLeague,
  canJoinLeague,
  CustomLeague,
  ensureLeagueFrontOfficeData,
  generateTournament,
  getHumanLeagueMemberCount,
  getHumanTournamentParticipantCount,
  isCpuMember,
  isCpuParticipant,
  isLeagueMatchupRanked,
  isLeagueRanked,
  isTournamentMatchRanked,
  isTournamentRanked,
  joinTournament,
  LEAGUE_FIXED_DIFFICULTY,
  LEAGUE_SIZE_OPTIONS,
  clampLeagueSize,
  LeagueMember,
  loadLeagues,
  loadTournaments,
  recordAsyncLeagueMatchResult,
  resolveExpiredLeagueWindows,
  saveLeagues,
  saveTournaments,
  TournamentEntry,
  TournamentFormat,
} from '../../services/leaguesService';
import { getTeamById, getTeamsForEra, NFL_TEAMS } from '../../data/teams';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { WireBox } from '../shared/RetroUi';
import { TeamLogo } from '../shared/TeamLogo';
import { retroAudio } from '../../audio/retroAudio';
import { LeagueFrontOfficePanel } from './LeagueFrontOfficePanel';

export interface CompetitiveExitGuard {
  label: string;
  onForfeit: () => void;
}

interface LeaguesTourneysViewProps {
  account: PlayerAccount;
  activeSave: CareerSave | null;
  onAccountUpdated?: (acc: PlayerAccount) => void;
  onCompetitiveMatchChange?: (guard: CompetitiveExitGuard | null) => void;
  onBack: () => void;
}

type EraType = 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
type LeagueSubTab = 'HUB' | 'STANDINGS' | 'SCHEDULE' | 'FRONT_OFFICE' | 'MANAGE';

function formatRemainingWindow(endsAt: number): string {
  const diffMs = Math.max(0, endsAt - Date.now());
  const totalMins = Math.floor(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs <= 0 && mins <= 0) return 'CLOSING';
  return `${hrs}H ${mins}M`;
}

function getMemberDiff(m: LeagueMember): number {
  return (m.pointsFor ?? 0) - (m.pointsAgainst ?? 0);
}

function formatDiff(val: number): string {
  return val > 0 ? `+${val}` : `${val}`;
}

function sortStandings(members: LeagueMember[]): LeagueMember[] {
  return [...members].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    const diffA = getMemberDiff(a);
    const diffB = getMemberDiff(b);
    if (diffB !== diffA) return diffB - diffA;
    return (b.pointsFor ?? 0) - (a.pointsFor ?? 0);
  });
}

function eraLabelShort(era: EraType): string {
  if (era === 'HIGH_SCHOOL') return 'HS';
  if (era === 'COLLEGE') return 'CFB';
  return 'PRO';
}

function tiebreakBadge(reason?: AsyncWeeklyMatchup['tiebreakReason']): string {
  switch (reason) {
    case 'POINT_DIFF':
      return 'BY DIFF';
    case 'POINTS_SCORED':
      return 'BY PTS';
    case 'TIE':
      return 'DRAW';
    case 'SINGLE_PLAYED':
      return '1-SIDED';
    case 'DOUBLE_NO_PLAY':
      return 'NO PLAY';
    case 'FORFEIT':
      return 'FORFEIT';
    default:
      return '';
  }
}

export const LeaguesTourneysView: React.FC<LeaguesTourneysViewProps> = ({
  account,
  activeSave,
  onAccountUpdated,
  onCompetitiveMatchChange,
  onBack,
}) => {
  const [tab, setTab] = useState<'LEAGUES' | 'TOURNEYS'>(() => {
    const saved = loadActiveCompetitiveMatch();
    return saved?.kind === 'TOURNEY' ? 'TOURNEYS' : 'LEAGUES';
  });
  const [leagues, setLeagues] = useState<CustomLeague[]>(() => loadLeagues());
  const [tourneys, setTourneys] = useState<TournamentEntry[]>(() => loadTournaments());

  const [selectedLeagueId, setSelectedLeagueId] = useState<string | null>(
    () => loadLeagues()[0]?.id ?? null
  );
  const [leagueSubTab, setLeagueSubTab] = useState<LeagueSubTab>(() =>
    loadLeagues().length > 0 ? 'HUB' : 'MANAGE'
  );

  // Shared team selection for full team control
  const [selectedEra, setSelectedEra] = useState<EraType>('NFL');
  const eraTeams = useMemo(() => getTeamsForEra(selectedEra), [selectedEra]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>(() => {
    const candidate = activeSave?.teamId || account.favoriteTeamId || NFL_TEAMS[0].id;
    return getTeamById(candidate)?.id || NFL_TEAMS[0].id;
  });

  // League creation / join state
  const [leagueName, setLeagueName] = useState('');
  const [leagueCodeInput, setLeagueCodeInput] = useState('');
  const [leagueStake, setLeagueStake] = useState(25);
  const [leagueSize, setLeagueSize] = useState<number>(16);
  const [leagueWindowHours, setLeagueWindowHours] = useState<24 | 48>(48);
  const [autoFillCpu, setAutoFillCpu] = useState(true);
  const [allowDrafts, setAllowDrafts] = useState(false);
  const [allowTrades, setAllowTrades] = useState(false);
  const [allowFreeAgency, setAllowFreeAgency] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Tournament creation / view state
  const [tourName, setTourName] = useState('Retro Bowl 16-Team Cup');
  const [tourFormat, setTourFormat] = useState<TournamentFormat>('SINGLE_ELIM');
  const [tourSize, setTourSize] = useState<number>(16);
  const [tourEra, setTourEra] = useState<EraType>('NFL');
  const [tourStake, setTourStake] = useState(50);
  const [tourEvenTeams, setTourEvenTeams] = useState<boolean>(false);
  const [tourViewMode, setTourViewMode] = useState<'BRACKET' | 'LIST'>('BRACKET');
  const [showTourCreate, setShowTourCreate] = useState<boolean>(
    () => loadTournaments().length === 0
  );
  const [activeTourId, setActiveTourId] = useState<string | null>(
    () => loadTournaments()[0]?.id ?? null
  );

  // Active live match state (auto-resumes across browser reloads to beat lag)
  const [playingTour, setPlayingTour] = useState<{
    tour: TournamentEntry;
    myTeamId: string;
    oppTeamId: string;
  } | null>(() => {
    const saved = loadActiveCompetitiveMatch();
    if (saved?.kind !== 'TOURNEY') return null;
    const tList = loadTournaments();
    const matched = tList.find((t) => t.id === saved.tourId);
    if (!matched || matched.champion) return null;
    return { tour: matched, myTeamId: saved.myTeamId, oppTeamId: saved.oppTeamId };
  });
  const [playingLeagueMatch, setPlayingLeagueMatch] = useState<{
    league: CustomLeague;
    matchup: AsyncWeeklyMatchup;
    oppTeamId: string;
    myTeamId: string;
  } | null>(() => {
    const saved = loadActiveCompetitiveMatch();
    if (saved?.kind !== 'LEAGUE') return null;
    const lList = loadLeagues();
    const matchedLeague = lList.find((l) => l.id === saved.leagueId);
    const matchedGame = matchedLeague?.weeklyMatchups.find((m) => m.id === saved.matchupId);
    if (!matchedLeague || !matchedGame || matchedGame.winnerId) return null;
    return {
      league: matchedLeague,
      matchup: matchedGame,
      myTeamId: saved.myTeamId,
      oppTeamId: saved.oppTeamId,
    };
  });
  const [liveSnapshot, setLiveSnapshot] = useState<RetroBowlSaveSnapshot | null>(() => {
    const saved = loadActiveCompetitiveMatch();
    if (saved?.kind === 'LEAGUE' || saved?.kind === 'TOURNEY') {
      return saved.snapshot;
    }
    return null;
  });
  const [resumeLiveState, setResumeLiveState] = useState<ResumeLiveMatchState | null>(() => {
    const saved = loadActiveCompetitiveMatch();
    if (saved?.kind === 'LEAGUE' || saved?.kind === 'TOURNEY') {
      return saved.liveState ?? null;
    }
    return null;
  });
  const liveScoresRef = useRef<{ my: number; opp: number }>((() => {
    const saved = loadActiveCompetitiveMatch();
    if (saved?.kind === 'LEAGUE' || saved?.kind === 'TOURNEY') {
      return { my: saved.myScore ?? 0, opp: saved.oppScore ?? 0 };
    }
    return { my: 0, opp: 0 };
  })());
  const forfeitCommittedRef = useRef(false);

  const applyRankedEloChange = useCallback(
    async (params: { won: boolean; oppElo: number; margin: number; teamId: string }) => {
      const res = await recordOnlineEloToServer({
        won: params.won,
        oppElo: params.oppElo,
        margin: params.margin,
        favoriteTeamId: params.teamId,
      });
      if (res) {
        onAccountUpdated?.(res.account);
        return res.eloDelta;
      }
      await upsertMyRankingProfile({
        uid: account.id,
        displayName: account.username,
        region: account.region ?? 'US',
        countryCode: account.countryCode ?? 'US',
        favoriteTeamId: params.teamId,
        position: 'QB',
        save: activeSave,
        onlineEloDelta: {
          won: params.won,
          oppElo: params.oppElo,
          margin: params.margin,
        },
      });
      return params.won ? 18 : -18;
    },
    [account, activeSave, onAccountUpdated]
  );

  const commitLeagueForfeit = useCallback(
    (myScore: number, oppScore: number) => {
      if (!playingLeagueMatch || forfeitCommittedRef.current) return;
      forfeitCommittedRef.current = true;
      const ranked = isLeagueMatchupRanked(playingLeagueMatch.league, playingLeagueMatch.matchup);
      const updatedLeague = recordAsyncLeagueMatchResult(
        playingLeagueMatch.league,
        account.id,
        playingLeagueMatch.matchup.id,
        myScore,
        oppScore,
        { forfeited: true }
      );
      const nextList = leagues.map((l) => (l.id === updatedLeague.id ? updatedLeague : l));
      setLeagues(nextList);
      saveLeagues(nextList);
      clearActiveCompetitiveMatch('LEAGUE');
      if (ranked) {
        const oppId =
          playingLeagueMatch.matchup.homeId === account.id
            ? playingLeagueMatch.matchup.awayId
            : playingLeagueMatch.matchup.homeId;
        const oppMem = playingLeagueMatch.league.members.find((m) => m.accountId === oppId);
        void applyRankedEloChange({
          won: false,
          oppElo: oppMem?.elo ?? 1000,
          margin: Math.max(21, oppScore),
          teamId: playingLeagueMatch.myTeamId,
        });
      }
      setNotice(
        `FORFEIT LOSS RECORDED (0-${Math.max(21, Math.round(oppScore))})${ranked ? ' · RANKED ELO LOST' : ' · UNRANKED (VS CPU)'}.`
      );
      setPlayingLeagueMatch(null);
      setLiveSnapshot(null);
      setResumeLiveState(null);
      forfeitCommittedRef.current = false;
    },
    [account.id, applyRankedEloChange, leagues, playingLeagueMatch]
  );

  const commitTourneyForfeit = useCallback(
    (myScore: number, oppScore: number) => {
      if (!playingTour || forfeitCommittedRef.current) return;
      forfeitCommittedRef.current = true;
      const curMatch = playingTour.tour.matches.find(
        (m) =>
          m.round === playingTour.tour.currentRound &&
          !m.winner &&
          (m.playerA === account.username || m.playerB === account.username)
      );
      const ranked = isTournamentMatchRanked(playingTour.tour, curMatch);
      const updated = advanceTournamentRound(playingTour.tour, account.username, {
        myScore,
        oppScore,
        forfeited: true,
      });
      const nextList = tourneys.map((t) => (t.id === updated.id ? updated : t));
      setTourneys(nextList);
      saveTournaments(nextList);
      clearActiveCompetitiveMatch('TOURNEY');
      if (ranked) {
        void applyRankedEloChange({
          won: false,
          oppElo: 1000,
          margin: Math.max(21, oppScore),
          teamId: playingTour.myTeamId,
        });
      }
      setNotice(
        `RD ${playingTour.tour.currentRound} FORFEIT LOSS (0-${Math.max(21, Math.round(oppScore))})${ranked ? ' · RANKED ELO LOST' : ' · UNRANKED (VS CPU)'}.`
      );
      setPlayingTour(null);
      setLiveSnapshot(null);
      setResumeLiveState(null);
      forfeitCommittedRef.current = false;
    },
    [account.username, applyRankedEloChange, playingTour, tourneys]
  );

  useEffect(() => {
    if (!onCompetitiveMatchChange) return;
    if (playingLeagueMatch && liveSnapshot) {
      const ranked = isLeagueMatchupRanked(playingLeagueMatch.league, playingLeagueMatch.matchup);
      onCompetitiveMatchChange({
        label: ranked
          ? 'LEAVING THIS RANKED LEAGUE GAME COUNTS AS A FORFEIT LOSS AND ELO PENALTY. RELOAD INSTEAD TO FIX LAG.'
          : 'LEAVING THIS LEAGUE GAME COUNTS AS A FORFEIT LOSS (0-21) IN STANDINGS. RELOAD INSTEAD TO FIX LAG.',
        onForfeit: () => commitLeagueForfeit(liveScoresRef.current.my, liveScoresRef.current.opp),
      });
      return () => onCompetitiveMatchChange(null);
    }
    if (playingTour && liveSnapshot) {
      const curMatch = playingTour.tour.matches.find(
        (m) =>
          m.round === playingTour.tour.currentRound &&
          !m.winner &&
          (m.playerA === account.username || m.playerB === account.username)
      );
      const ranked = isTournamentMatchRanked(playingTour.tour, curMatch);
      onCompetitiveMatchChange({
        label: ranked
          ? 'LEAVING THIS RANKED TOURNAMENT MATCH COUNTS AS A FORFEIT LOSS AND ELO PENALTY. RELOAD INSTEAD TO FIX LAG.'
          : 'LEAVING THIS TOURNAMENT MATCH COUNTS AS A FORFEIT LOSS (0-21). RELOAD INSTEAD TO FIX LAG.',
        onForfeit: () => commitTourneyForfeit(liveScoresRef.current.my, liveScoresRef.current.opp),
      });
      return () => onCompetitiveMatchChange(null);
    }
    onCompetitiveMatchChange(null);
    return undefined;
  }, [
    account.username,
    commitLeagueForfeit,
    commitTourneyForfeit,
    liveSnapshot,
    onCompetitiveMatchChange,
    playingLeagueMatch,
    playingTour,
  ]);

  const activeLeague = useMemo(
    () => leagues.find((l) => l.id === selectedLeagueId) ?? leagues[0] ?? null,
    [leagues, selectedLeagueId]
  );

  const activeTour = useMemo(
    () => tourneys.find((t) => t.id === activeTourId) ?? tourneys[0] ?? null,
    [tourneys, activeTourId]
  );

  const activeTeam = useMemo(() => {
    const t = getTeamById(selectedTeamId);
    if (t && t.era === selectedEra) return t;
    return eraTeams[0] || NFL_TEAMS[0];
  }, [selectedTeamId, selectedEra, eraTeams]);

  const tourEraTeams = useMemo(() => getTeamsForEra(tourEra), [tourEra]);
  const tourSelectedTeam = useMemo(() => {
    const t = getTeamById(selectedTeamId);
    if (t && t.era === tourEra) return t;
    return tourEraTeams[0] || NFL_TEAMS[0];
  }, [selectedTeamId, tourEra, tourEraTeams]);

  const buildMySnapshot = (era: EraType) => {
    const pool = getTeamsForEra(era);
    const chosen = getTeamById(selectedTeamId);
    const team = chosen && chosen.era === era ? chosen : pool[0] || NFL_TEAMS[0];
    return buildDefaultMemberSnapshot({
      teamId: team.id,
      position: 'QB',
      offenseRating: Math.round((team.offense || 6) * 10),
      defenseRating: Math.round((team.defense || 6) * 10),
    });
  };

  const handleCreateLeague = (e: React.FormEvent) => {
    e.preventDefault();
    const check = canCreateLeague(leagues, account.id);
    if (!check.ok) {
      retroAudio.play('error');
      setNotice((check.reason ?? 'CANNOT CREATE LEAGUE').toUpperCase());
      return;
    }
    const clean = leagueName.trim();
    if (clean.length < 3) {
      retroAudio.play('error');
      setNotice('LEAGUE NAME MUST BE 3+ CHARS.');
      return;
    }
    const safeSize = clampLeagueSize(leagueSize);
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    let created: CustomLeague = {
      id: `lg_${Date.now()}`,
      code,
      name: clean,
      creatorId: account.id,
      creatorHandle: account.username,
      era: selectedEra,
      difficulty: LEAGUE_FIXED_DIFFICULTY,
      stakedElo: leagueStake,
      maxMembers: safeSize,
      windowHours: leagueWindowHours,
      currentWeek: 1,
      weekWindowEndsAt: Date.now() + leagueWindowHours * 3600 * 1000,
      weeklyMatchups: [],
      members: [
        {
          accountId: account.id,
          handle: account.username,
          elo: account.onlineElo,
          wins: 0,
          losses: 0,
          ties: 0,
          points: 0,
          pointsFor: 0,
          pointsAgainst: 0,
          snapshot: buildMySnapshot(selectedEra),
        },
      ],
      allowDrafts,
      allowTrades,
      allowFreeAgency,
      createdAt: Date.now(),
    };
    if (autoFillCpu) {
      const cpuToAdd = Math.min(3, Math.max(0, safeSize - 1));
      for (let i = 0; i < cpuToAdd; i++) {
        created = addCpuTeamToLeague(created);
      }
    }
    created = ensureLeagueFrontOfficeData(created);
    const next = [created, ...leagues];
    setLeagues(next);
    saveLeagues(next);
    setSelectedLeagueId(created.id);
    setLeagueSubTab('HUB');
    setLeagueName('');
    setNotice(
      `CREATED "${created.name.toUpperCase()}" (${eraLabelShort(created.era)} · ${safeSize} TEAMS · HARD · ${leagueWindowHours}H) · CODE: ${code}`
    );
    retroAudio.play('success');
  };

  const handleJoinLeague = (code: string) => {
    const check = canJoinLeague(leagues, account.id);
    if (!check.ok) {
      retroAudio.play('error');
      setNotice((check.reason ?? 'LEAGUE CAP REACHED.').toUpperCase());
      return;
    }
    const target = leagues.find((l) => l.code === code.trim().toUpperCase());
    if (!target) {
      retroAudio.play('error');
      setNotice('INVITE CODE NOT FOUND.');
      return;
    }
    if (target.members.some((m) => m.accountId === account.id)) {
      setSelectedLeagueId(target.id);
      setLeagueSubTab('HUB');
      setNotice('ALREADY A MEMBER — OPENED LEAGUE HUB.');
      return;
    }
    if (target.members.length >= clampLeagueSize(target.maxMembers)) {
      retroAudio.play('error');
      setNotice(`LEAGUE IS FULL (${target.members.length}/${target.maxMembers} TEAMS).`);
      return;
    }
    const updated = leagues.map((l) => {
      if (l.id !== target.id) return l;
      const nextMembers: LeagueMember[] = [
        ...l.members,
        {
          accountId: account.id,
          handle: account.username,
          elo: account.onlineElo,
          wins: 0,
          losses: 0,
          ties: 0,
          points: 0,
          pointsFor: 0,
          pointsAgainst: 0,
          snapshot: buildMySnapshot(l.era),
        },
      ];
      const existingWeekGames = l.weeklyMatchups.filter((m) => m.week === l.currentWeek);
      const refreshedMatchups =
        existingWeekGames.length === 0 && nextMembers.length >= 2
          ? [...l.weeklyMatchups, ...buildWeeklyLeagueMatchups(nextMembers, l.currentWeek)]
          : l.weeklyMatchups;
      return {
        ...l,
        members: nextMembers,
        weeklyMatchups: refreshedMatchups,
      };
    });
    setLeagues(updated);
    saveLeagues(updated);
    setSelectedLeagueId(target.id);
    setLeagueSubTab('HUB');
    setLeagueCodeInput('');
    setNotice(`JOINED ${target.name.toUpperCase()}!`);
    retroAudio.play('success');
  };

  const handleAddCpuTeam = (league: CustomLeague) => {
    const updated = addCpuTeamToLeague(league);
    if (updated.members.length === league.members.length) {
      setNotice('LEAGUE IS FULL (MAX MEMBERS REACHED).');
      return;
    }
    const nextList = leagues.map((l) => (l.id === league.id ? updated : l));
    setLeagues(nextList);
    saveLeagues(nextList);
    const added = updated.members[updated.members.length - 1];
    setNotice(`ADDED CPU TEAM ${added.handle.toUpperCase()} TO ${league.name.toUpperCase()}.`);
    retroAudio.play('click');
  };

  const handlePlayLeagueMatch = (league: CustomLeague, matchup: AsyncWeeklyMatchup) => {
    const isHome = matchup.homeId === account.id;
    const myMember = league.members.find((m) => m.accountId === account.id);
    const oppId = isHome ? matchup.awayId : matchup.homeId;
    const oppMember = league.members.find((m) => m.accountId === oppId);
    if (!myMember || !oppMember) return;

    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: myMember.snapshot.teamId,
      teamBId: oppMember.snapshot.teamId,
      position: 'QB',
      quarterLength: 2,
      difficulty: LEAGUE_FIXED_DIFFICULTY,
      isHome,
      controlMode: 'TEAM_USER',
      playBothSides: true,
      opponentTendencies: {
        runRate: oppMember.snapshot.runRate,
        passAggression: oppMember.snapshot.passAggression,
        defAggression: oppMember.snapshot.defAggression,
      },
    });
    liveScoresRef.current = { my: 0, opp: 0 };
    setResumeLiveState(null);
    saveActiveCompetitiveMatch({
      kind: 'LEAGUE',
      leagueId: league.id,
      matchupId: matchup.id,
      myTeamId: myMember.snapshot.teamId,
      oppTeamId: oppMember.snapshot.teamId,
      isHome,
      myScore: 0,
      oppScore: 0,
      snapshot: prep.snapshot,
      savedAt: Date.now(),
    });
    setLiveSnapshot(prep.snapshot);
    setPlayingLeagueMatch({
      league,
      matchup,
      myTeamId: myMember.snapshot.teamId,
      oppTeamId: oppMember.snapshot.teamId,
    });
  };

  const handleCreateTourney = (e: React.FormEvent) => {
    e.preventDefault();
    const created = generateTournament({
      name: tourName,
      creatorHandle: account.username,
      format: tourFormat,
      size: tourSize,
      era: tourEra,
      stakedElo: tourStake,
      evenTeams: tourEvenTeams,
      fillWithClubs: true,
    });
    const next = [created, ...tourneys];
    setTourneys(next);
    saveTournaments(next);
    setActiveTourId(created.id);
    setShowTourCreate(false);
    retroAudio.play('success');
    setNotice(`${created.name.toUpperCase()} (${created.size}-TEAM BRACKET) CREATED!`);
  };

  const handlePlayBracketMatch = (tour: TournamentEntry) => {
    const pool = getTeamsForEra(tour.era);
    const chosen = getTeamById(selectedTeamId);
    const myTeam = chosen && chosen.era === tour.era ? chosen : pool[0] || NFL_TEAMS[0];
    const curUserMatch = tour.matches.find(
      (m) =>
        m.round === tour.currentRound &&
        !m.winner &&
        (m.playerA === account.username || m.playerB === account.username)
    );
    const oppTag = curUserMatch
      ? curUserMatch.playerA === account.username
        ? curUserMatch.playerB
        : curUserMatch.playerA
      : '';
    const oppShort = oppTag.replace(/\s*\(CPU\)$/i, '').trim();
    const matchedOpp =
      pool.find((t) => t.shortName.toUpperCase() === oppShort.toUpperCase()) ??
      pool.find((t) => t.id !== myTeam.id) ??
      NFL_TEAMS[1];
    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: myTeam.id,
      teamBId: matchedOpp.id,
      position: 'QB',
      quarterLength: 2,
      difficulty: LEAGUE_FIXED_DIFFICULTY,
      controlMode: 'TEAM_USER',
      playBothSides: true,
      evenTeams: Boolean(tour.evenTeams),
    });
    liveScoresRef.current = { my: 0, opp: 0 };
    setResumeLiveState(null);
    saveActiveCompetitiveMatch({
      kind: 'TOURNEY',
      tourId: tour.id,
      myTeamId: myTeam.id,
      oppTeamId: matchedOpp.id,
      myScore: 0,
      oppScore: 0,
      snapshot: prep.snapshot,
      savedAt: Date.now(),
    });
    setLiveSnapshot(prep.snapshot);
    setPlayingTour({ tour, myTeamId: myTeam.id, oppTeamId: matchedOpp.id });
  };

  // Live League Game Frame (Full Team Control)
  if (playingLeagueMatch && liveSnapshot) {
    const myTeam = getTeamById(playingLeagueMatch.myTeamId);
    const oppTeam = getTeamById(playingLeagueMatch.oppTeamId);
    const isHome = playingLeagueMatch.matchup.homeId === account.id;
    const isRankedGame = isLeagueMatchupRanked(playingLeagueMatch.league, playingLeagueMatch.matchup);
    return (
      <RetroBowlEngineFrame
        era={playingLeagueMatch.league.era}
        title={`${playingLeagueMatch.league.name} · WK ${playingLeagueMatch.league.currentWeek}`}
        eraLabel={`LEAGUE · W${playingLeagueMatch.league.currentWeek}${isRankedGame ? ' · RANKED' : ' · UNRANKED'}`}
        myTeam={myTeam}
        oppTeam={oppTeam}
        isHome={isHome}
        uniformChoice={isHome ? 'home' : 'away'}
        playerName={myTeam.shortName}
        jersey={7}
        position="QB"
        starRating={Math.min(5, Math.max(1, (myTeam.offense + myTeam.defense) / 4))}
        quarterMinutes={2}
        weatherLabel="CLEAR"
        difficultyLabel="HARD"
        quarterLengthLabel="2:00"
        controlMode="TEAM_USER"
        customField={buildDefaultFieldConfig(isHome ? myTeam : oppTeam, 'SUN')}
        preferredNetwork="AUTO"
        onChangeNetwork={() => {}}
        initialSnapshot={liveSnapshot}
        resumeLiveState={resumeLiveState ?? undefined}
        forfeitOnExit={true}
        forfeitLabel={
          isRankedGame
            ? 'LEAVING THIS RANKED LEAGUE GAME IS A FORFEIT LOSS (0-21) AND COSTS ELO. RELOAD TO FIX LAG.'
            : 'LEAVING THIS LEAGUE GAME IS A FORFEIT LOSS (0-21) IN STANDINGS. RELOAD TO FIX LAG.'
        }
        onLiveSnapshotSave={(snap, myS, oppS, liveStateSnap) => {
          liveScoresRef.current = { my: myS, opp: oppS };
          saveActiveCompetitiveMatch({
            kind: 'LEAGUE',
            leagueId: playingLeagueMatch.league.id,
            matchupId: playingLeagueMatch.matchup.id,
            myTeamId: playingLeagueMatch.myTeamId,
            oppTeamId: playingLeagueMatch.oppTeamId,
            isHome,
            myScore: myS,
            oppScore: oppS,
            snapshot: snap,
            liveState: liveStateSnap,
            savedAt: Date.now(),
          });
        }}
        onForfeit={(myS, oppS) => commitLeagueForfeit(myS, oppS)}
        onSyncCompletedMatch={(myScore, oppScore) => {
          clearActiveCompetitiveMatch('LEAGUE');
          const updatedLeague = recordAsyncLeagueMatchResult(
            playingLeagueMatch.league,
            account.id,
            playingLeagueMatch.matchup.id,
            myScore,
            oppScore
          );
          const nextList = leagues.map((l) => (l.id === updatedLeague.id ? updatedLeague : l));
          setLeagues(nextList);
          saveLeagues(nextList);
          const diff = myScore - oppScore;
          if (isRankedGame) {
            const oppId = isHome
              ? playingLeagueMatch.matchup.awayId
              : playingLeagueMatch.matchup.homeId;
            const oppMem = playingLeagueMatch.league.members.find((m) => m.accountId === oppId);
            void applyRankedEloChange({
              won: myScore > oppScore,
              oppElo: oppMem?.elo ?? 1000,
              margin: Math.abs(diff),
              teamId: playingLeagueMatch.myTeamId,
            });
          }
          setNotice(
            `WEEK ${playingLeagueMatch.league.currentWeek} SUBMITTED: ${myScore}-${oppScore} (${formatDiff(diff)} DIFF) · ${
              isRankedGame ? 'RANKED ELO ELIGIBLE' : 'UNRANKED (CPU / NEED 2+ HUMANS FOR ELO)'
            }.`
          );
          setPlayingLeagueMatch(null);
          setLiveSnapshot(null);
          setResumeLiveState(null);
        }}
        onAbort={() => {
          commitLeagueForfeit(liveScoresRef.current.my, liveScoresRef.current.opp);
        }}
      />
    );
  }

  // Live Tournament Game Frame (Full Team Control)
  if (playingTour && liveSnapshot) {
    const teamA = getTeamById(playingTour.myTeamId);
    const teamB = getTeamById(playingTour.oppTeamId);
    const curMatch = playingTour.tour.matches.find(
      (m) =>
        m.round === playingTour.tour.currentRound &&
        !m.winner &&
        (m.playerA === account.username || m.playerB === account.username)
    );
    const isRankedTourMatch = isTournamentMatchRanked(playingTour.tour, curMatch);
    return (
      <RetroBowlEngineFrame
        era={playingTour.tour.era}
        title={`${playingTour.tour.name} · RD ${playingTour.tour.currentRound}`}
        eraLabel={`TOURNEY ${playingTour.tour.format}${isRankedTourMatch ? ' · RANKED' : ' · UNRANKED'}`}
        myTeam={teamA}
        oppTeam={teamB}
        isHome={true}
        uniformChoice="home"
        playerName={teamA.shortName}
        jersey={7}
        position="QB"
        starRating={Math.min(5, Math.max(1, (teamA.offense + teamA.defense) / 4))}
        quarterMinutes={2}
        weatherLabel="CLEAR"
        difficultyLabel="HARD"
        quarterLengthLabel="2:00"
        controlMode="TEAM_USER"
        customField={buildDefaultFieldConfig(teamA, 'SUN')}
        preferredNetwork="AUTO"
        onChangeNetwork={() => {}}
        initialSnapshot={liveSnapshot}
        resumeLiveState={resumeLiveState ?? undefined}
        forfeitOnExit={true}
        forfeitLabel={
          isRankedTourMatch
            ? 'LEAVING THIS RANKED TOURNEY MATCH IS A FORFEIT LOSS (0-21) AND COSTS ELO. RELOAD TO FIX LAG.'
            : 'LEAVING THIS TOURNEY MATCH IS A FORFEIT LOSS (0-21) IN THE BRACKET. RELOAD TO FIX LAG.'
        }
        onLiveSnapshotSave={(snap, myS, oppS, liveStateSnap) => {
          liveScoresRef.current = { my: myS, opp: oppS };
          saveActiveCompetitiveMatch({
            kind: 'TOURNEY',
            tourId: playingTour.tour.id,
            myTeamId: playingTour.myTeamId,
            oppTeamId: playingTour.oppTeamId,
            myScore: myS,
            oppScore: oppS,
            snapshot: snap,
            liveState: liveStateSnap,
            savedAt: Date.now(),
          });
        }}
        onForfeit={(myS, oppS) => commitTourneyForfeit(myS, oppS)}
        onSyncCompletedMatch={(myScore, oppScore) => {
          clearActiveCompetitiveMatch('TOURNEY');
          const updated = advanceTournamentRound(playingTour.tour, account.username, {
            myScore,
            oppScore,
          });
          const nextList = tourneys.map((t) => (t.id === updated.id ? updated : t));
          setTourneys(nextList);
          saveTournaments(nextList);
          if (isRankedTourMatch) {
            void applyRankedEloChange({
              won: myScore >= oppScore,
              oppElo: 1000,
              margin: Math.abs(myScore - oppScore),
              teamId: playingTour.myTeamId,
            });
          }
          setNotice(
            `RD ${playingTour.tour.currentRound} RESULT: ${myScore}-${oppScore} · ${
              isRankedTourMatch ? 'RANKED ELO APPLIED' : 'UNRANKED (VS CPU / NO ELO)'
            }.`
          );
          setPlayingTour(null);
          setLiveSnapshot(null);
          setResumeLiveState(null);
        }}
        onAbort={() => {
          commitTourneyForfeit(liveScoresRef.current.my, liveScoresRef.current.opp);
        }}
      />
    );
  }

  // Derived active league hub helpers
  const activeStandings = activeLeague ? sortStandings(activeLeague.members) : [];
  const activeMyMember = activeLeague?.members.find((m) => m.accountId === account.id) ?? null;
  const activeMyTeamObj = activeMyMember
    ? getTeamById(activeMyMember.snapshot.teamId)
    : activeTeam;
  const activeCurGames = activeLeague
    ? activeLeague.weeklyMatchups.filter((m) => m.week === activeLeague.currentWeek)
    : [];
  const activeMyMatchup = activeCurGames.find(
    (m) => m.homeId === account.id || m.awayId === account.id
  );
  const activePastGames = activeLeague
    ? activeLeague.weeklyMatchups
        .filter((m) => m.week < activeLeague.currentWeek)
        .slice(-12)
        .reverse()
    : [];

  const mySubmittedScore = activeMyMatchup
    ? activeMyMatchup.homeId === account.id
      ? Boolean(activeMyMatchup.playedByHome)
      : Boolean(activeMyMatchup.playedByAway)
    : false;
  const mySubmittedDiff = activeMyMatchup
    ? activeMyMatchup.homeId === account.id
      ? activeMyMatchup.homeDiff ?? 0
      : activeMyMatchup.awayDiff ?? 0
    : 0;
  const oppMatchMember =
    activeLeague && activeMyMatchup && activeMyMatchup.awayId !== 'BYE'
      ? activeLeague.members.find(
          (m) =>
            m.accountId ===
            (activeMyMatchup.homeId === account.id
              ? activeMyMatchup.awayId
              : activeMyMatchup.homeId)
        ) ?? null
      : null;

  return (
    <div className="min-h-full w-full bg-[#4A325A] text-white p-3 sm:p-5 select-none">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Top Retro Bowl Style Header */}
        <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TeamLogo
              team={tab === 'TOURNEYS' ? tourSelectedTeam : activeMyTeamObj}
              size="md"
              className="shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[8px] text-[#E8C14B] tracking-wider">
                TEAM CONTROL · LEAGUES &amp; BRACKETS
              </div>
              <h1 className="text-sm sm:text-lg text-white rb-shadow mt-1 truncate">
                {tab === 'LEAGUES' ? 'LEAGUE HUB' : 'TOURNAMENT HUB'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setTab('LEAGUES');
              }}
              className={`rb-pixel-btn px-3 py-2 text-[9px] ${
                tab === 'LEAGUES' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
              }`}
            >
              LEAGUES ({leagues.length})
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setTab('TOURNEYS');
              }}
              className={`rb-pixel-btn px-3 py-2 text-[9px] ${
                tab === 'TOURNEYS' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
              }`}
            >
              TOURNEYS ({tourneys.length})
            </button>
            <button
              type="button"
              onClick={onBack}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-2 text-[9px]"
            >
              ◀ BACK
            </button>
          </div>
        </div>

        {notice && (
          <div className="bg-[#2E1A39] border-2 border-[#E8C14B] px-4 py-2 text-[9px] text-[#E8C14B] flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-white/70 hover:text-white text-[8px]"
            >
              ✕
            </button>
          </div>
        )}

        {/* ========================= ASYNC LEAGUES ========================= */}
        {tab === 'LEAGUES' ? (
          <div className="space-y-4">
            {/* Retro Bowl Style Sub-Nav Bar */}
            <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'HUB', label: 'HUB' },
                    { id: 'STANDINGS', label: 'STANDINGS' },
                    { id: 'SCHEDULE', label: 'SCHEDULE' },
                    ...(activeLeague &&
                    (activeLeague.allowDrafts ||
                      activeLeague.allowTrades ||
                      activeLeague.allowFreeAgency)
                      ? [{ id: 'FRONT_OFFICE' as LeagueSubTab, label: 'FRONT OFFICE' }]
                      : []),
                    { id: 'MANAGE', label: 'CREATE & JOIN' },
                  ] as { id: LeagueSubTab; label: string }[]
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setLeagueSubTab(st.id);
                    }}
                    className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                      leagueSubTab === st.id
                        ? 'bg-[#E8C14B] text-black'
                        : 'bg-[#4A325A] text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {leagues.length > 0 && (
                <select
                  value={activeLeague?.id ?? ''}
                  onChange={(e) => {
                    setSelectedLeagueId(e.target.value);
                    if (leagueSubTab === 'MANAGE') setLeagueSubTab('HUB');
                  }}
                  className="bg-[#2E1A39] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B] max-w-[220px] truncate"
                >
                  {leagues.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name.toUpperCase()} ({eraLabelShort(l.era)} W{l.currentWeek})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {leagueSubTab === 'MANAGE' || !activeLeague ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Create League Form */}
                <form
                  onSubmit={handleCreateLeague}
                  className="lg:col-span-6 bg-[#2E1A39] border-2 border-white p-4 sm:p-5 shadow-[3px_3px_0_#000] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#E8C14B]">CREATE LEAGUE</span>
                    <span className="text-[7px] text-[#4ADE80]">FULL TEAM CONTROL</span>
                  </div>
                  <p className="text-[8px] text-white/80 leading-relaxed">
                    BOTH TEAMS PLAY ON THEIR OWN SCHEDULE. HIGHER POINT DIFF WINS, THEN
                    POINTS SCORED.
                  </p>

                  <input
                    type="text"
                    maxLength={28}
                    placeholder="LEAGUE NAME (E.G. FRIDAY NIGHT LIGHTS)"
                    value={leagueName}
                    onChange={(e) => setLeagueName(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-3 py-2 text-[9px] text-white"
                  />

                  <div className="grid grid-cols-2 gap-2.5 min-w-0">
                    <label className="space-y-1 min-w-0">
                      <span className="text-[7px] text-white/70">ERA</span>
                      <select
                        value={selectedEra}
                        onChange={(e) => {
                          const nextEra = e.target.value as EraType;
                          setSelectedEra(nextEra);
                          const pool = getTeamsForEra(nextEra);
                          if (pool[0]) setSelectedTeamId(pool[0].id);
                        }}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-white"
                      >
                        <option value="HIGH_SCHOOL">HIGH SCHOOL</option>
                        <option value="COLLEGE">COLLEGE</option>
                        <option value="NFL">PRO (NFL)</option>
                      </select>
                    </label>
                    <label className="space-y-1 min-w-0">
                      <span className="text-[7px] text-white/70">YOUR TEAM</span>
                      <select
                        value={activeTeam.id}
                        onChange={(e) => setSelectedTeamId(e.target.value)}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-[#E8C14B] truncate"
                      >
                        {eraTeams.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <label className="space-y-1">
                      <span className="text-[7px] text-white/70">LEAGUE SIZE</span>
                      <select
                        value={leagueSize}
                        onChange={(e) => setLeagueSize(clampLeagueSize(Number(e.target.value)))}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-[#E8C14B]"
                      >
                        {LEAGUE_SIZE_OPTIONS.map((sz) => (
                          <option key={sz} value={sz}>
                            {sz} TEAMS
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[7px] text-white/70">DIFFICULTY</span>
                      <div className="w-full bg-[#4A325A] border-2 border-[#E8C14B] px-2.5 py-2 text-[8px] text-[#E8C14B] text-center">
                        HARD (LOCKED)
                      </div>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[7px] text-white/70">MATCH WINDOW</span>
                      <select
                        value={leagueWindowHours}
                        onChange={(e) =>
                          setLeagueWindowHours(Number(e.target.value) === 24 ? 24 : 48)
                        }
                        className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-white"
                      >
                        <option value={24}>24 HOURS</option>
                        <option value={48}>48 HOURS</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[7px] text-white/70">STAKED ELO</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={leagueStake}
                        onChange={(e) =>
                          setLeagueStake(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[9px] text-[#4ADE80]"
                      />
                    </label>
                  </div>

                  <label className="flex items-center justify-between gap-2 bg-[#4A325A] border-2 border-white/60 px-3 py-2 text-[8px] cursor-pointer">
                    <span>AUTO-ADD {Math.min(3, Math.max(0, leagueSize - 1))} CPU TEAMS (PLAY RIGHT AWAY)</span>
                    <input
                      type="checkbox"
                      checked={autoFillCpu}
                      onChange={(e) => setAutoFillCpu(e.target.checked)}
                    />
                  </label>
                  <div className="space-y-1.5">
                    <span className="text-[7px] text-white/70 block">
                      OPTIONAL FRONT OFFICE RULES
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="flex items-center justify-between gap-1.5 bg-[#4A325A] border border-white/50 px-2 py-1.5 text-[7px] cursor-pointer">
                        <span>DRAFTS</span>
                        <input
                          type="checkbox"
                          checked={allowDrafts}
                          onChange={(e) => setAllowDrafts(e.target.checked)}
                        />
                      </label>
                      <label className="flex items-center justify-between gap-1.5 bg-[#4A325A] border border-white/50 px-2 py-1.5 text-[7px] cursor-pointer">
                        <span>TRADES</span>
                        <input
                          type="checkbox"
                          checked={allowTrades}
                          onChange={(e) => setAllowTrades(e.target.checked)}
                        />
                      </label>
                      <label className="flex items-center justify-between gap-1.5 bg-[#4A325A] border border-white/50 px-2 py-1.5 text-[7px] cursor-pointer">
                        <span>FREE AGENCY</span>
                        <input
                          type="checkbox"
                          checked={allowFreeAgency}
                          onChange={(e) => setAllowFreeAgency(e.target.checked)}
                        />
                      </label>
                    </div>
                  </div>
                  <div className="bg-[#2E1A39] border border-[#38BDF8]/60 px-3 py-2 text-[7px] text-[#38BDF8] leading-relaxed">
                    ALL LEAGUES LOCKED TO HARD DIFFICULTY. NO SIMMING WEEKS — WEEKS ADVANCE
                    ONLY WHEN ALL GAMES FINISH OR THE WINDOW EXPIRES. CPU GAMES NEVER AWARD ELO.
                  </div>

                  <button
                    type="submit"
                    className="rb-pixel-btn w-full py-3 bg-[#39B44A] text-[#E8C14B] text-[9px]"
                  >
                    CREATE LEAGUE ▶
                  </button>
                </form>

                {/* Join & Active Leagues List */}
                <div className="lg:col-span-6 space-y-4">
                  <WireBox title="JOIN BY INVITE CODE" stageBg="#392751">
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        maxLength={8}
                        placeholder="INVITE CODE"
                        value={leagueCodeInput}
                        onChange={(e) => setLeagueCodeInput(e.target.value.toUpperCase())}
                        className="flex-1 bg-[#2E1A39] border-2 border-white px-3 py-2 text-[10px] text-white uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => handleJoinLeague(leagueCodeInput)}
                        className="rb-pixel-btn px-4 py-2 bg-[#E8C14B] text-black text-[9px]"
                      >
                        JOIN
                      </button>
                    </div>
                  </WireBox>

                  <div className="bg-[#2E1A39] border-2 border-white p-4 shadow-[3px_3px_0_#000] space-y-2.5">
                    <div className="text-[9px] text-[#E8C14B]">
                      YOUR LEAGUES ({leagues.length})
                    </div>
                    {leagues.length === 0 ? (
                      <div className="text-[8px] text-white/70 py-5 text-center leading-relaxed">
                        NO LEAGUES YET. CREATE ONE ON THE LEFT OR JOIN WITH A CODE.
                      </div>
                    ) : (
                      leagues.map((lg) => {
                        const mine = lg.members.find((m) => m.accountId === account.id);
                        const myT = mine ? getTeamById(mine.snapshot.teamId) : null;
                        return (
                          <button
                            key={lg.id}
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              setSelectedLeagueId(lg.id);
                              setLeagueSubTab('HUB');
                            }}
                            className={`w-full text-left border-2 p-2.5 flex items-center justify-between gap-2 ${
                              activeLeague?.id === lg.id
                                ? 'bg-[#4A325A] border-[#E8C14B]'
                                : 'bg-[#2E1A39] border-white/40 hover:border-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {myT && <TeamLogo team={myT} size="sm" />}
                              <div className="min-w-0">
                                <div className="text-[9px] text-[#E8C14B] truncate">
                                  {lg.name.toUpperCase()}
                                </div>
                                <div className="text-[7px] text-white/75 mt-0.5">
                                  CODE: {lg.code} · {eraLabelShort(lg.era)} · WK {lg.currentWeek} ·{' '}
                                  {lg.members.length}/{lg.maxMembers}
                                </div>
                              </div>
                            </div>
                            <span className="text-[8px] text-white tabular-nums shrink-0">
                              {mine
                                ? `${mine.wins}-${mine.losses}${mine.ties ? `-${mine.ties}` : ''}`
                                : 'OPEN'}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            ) : leagueSubTab === 'HUB' ? (
              <div className="space-y-4">
                {/* Retro Bowl Team Banner */}
                <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <TeamLogo team={activeMyTeamObj} size="lg" className="shrink-0" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] sm:text-sm text-[#E8C14B] rb-shadow truncate">
                          {activeLeague.name.toUpperCase()}
                        </span>
                        <span className="text-[7px] px-1.5 py-0.5 border border-white/60 text-white/90">
                          {eraLabelShort(activeLeague.era)}
                        </span>
                        <span className="text-[7px] px-1.5 py-0.5 border border-[#F97316] text-[#F97316]">
                          HARD
                        </span>
                        <span className="text-[7px] px-1.5 py-0.5 border border-white/50 text-white/85">
                          {activeLeague.members.length}/{activeLeague.maxMembers}
                        </span>
                        <span
                          className={`text-[7px] px-1.5 py-0.5 border ${
                            isLeagueRanked(activeLeague)
                              ? 'border-[#4ADE80] text-[#4ADE80]'
                              : 'border-[#E8C14B] text-[#E8C14B]'
                          }`}
                        >
                          {isLeagueRanked(activeLeague)
                            ? `RANKED (${getHumanLeagueMemberCount(activeLeague)} HUMANS)`
                            : 'UNRANKED · NO CPU ELO'}
                        </span>
                      </div>
                      <div className="text-[8px] text-white/85 mt-1">
                        CODE: <span className="text-[#E8C14B]">{activeLeague.code}</span> · WK{' '}
                        {activeLeague.currentWeek} · {activeLeague.windowHours}H (
                        {formatRemainingWindow(activeLeague.weekWindowEndsAt)})
                      </div>
                      {activeMyMember && (
                        <div className="text-[9px] text-[#4ADE80] mt-1 tabular-nums">
                          {activeMyTeamObj.name.toUpperCase()} · {activeMyMember.wins}-
                          {activeMyMember.losses}
                          {activeMyMember.ties ? `-${activeMyMember.ties}` : ''} · PF{' '}
                          {activeMyMember.pointsFor ?? 0} PA {activeMyMember.pointsAgainst ?? 0} ·
                          DIFF {formatDiff(getMemberDiff(activeMyMember))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Primary Action CTA */}
                  <div className="flex flex-wrap items-center gap-2">
                    {!activeMyMember ? (
                      <button
                        type="button"
                        onClick={() => handleJoinLeague(activeLeague.code)}
                        className="rb-pixel-btn px-4 py-3 bg-[#E8C14B] text-black text-[9px]"
                      >
                        JOIN LEAGUE ▶
                      </button>
                    ) : activeMyMatchup &&
                      activeMyMatchup.awayId !== 'BYE' &&
                      !activeMyMatchup.winnerId &&
                      !mySubmittedScore ? (
                      <button
                        type="button"
                        onClick={() => handlePlayLeagueMatch(activeLeague, activeMyMatchup)}
                        className="rb-pixel-btn px-5 py-3 bg-[#39B44A] text-[#E8C14B] text-[10px]"
                      >
                        PLAY WK {activeLeague.currentWeek} ▶
                      </button>
                    ) : mySubmittedScore && activeMyMatchup && !activeMyMatchup.winnerId ? (
                      <div className="bg-[#4A325A] border-2 border-[#E8C14B] px-3.5 py-2 text-[8px] text-[#E8C14B]">
                        WAITING FOR OPP (DIFF {formatDiff(mySubmittedDiff)})
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Current Matchup Card */}
                  <div className="lg:col-span-7 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
                    <div className="flex items-center justify-between border-b-2 border-white/25 pb-2">
                      <span className="text-[9px] text-[#E8C14B]">
                        WEEK {activeLeague.currentWeek} MATCHUP
                      </span>
                      <span className="text-[7px] text-[#38BDF8]">
                        RULE: POINT DIFF → PTS SCORED
                      </span>
                    </div>

                    {activeLeague.members.length < 2 ? (
                      <div className="py-6 text-center space-y-3">
                        <div className="text-[9px] text-white/80">
                          NEED AT LEAST 2 TEAMS TO START WEEK 1.
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddCpuTeam(activeLeague)}
                          className="rb-pixel-btn px-4 py-2 bg-[#E8C14B] text-black text-[8px]"
                        >
                          + ADD CPU TEAM
                        </button>
                      </div>
                    ) : activeMyMatchup && oppMatchMember ? (
                      <div className="bg-[#4A325A] border-2 border-white/60 p-4 flex items-center justify-between gap-3">
                        <div className="flex flex-col items-center gap-1.5 min-w-0 flex-1">
                          <TeamLogo team={activeMyTeamObj} size="md" />
                          <div className="text-[9px] text-[#E8C14B] truncate">
                            {activeMyTeamObj.shortName}
                          </div>
                          <div className="text-[7px] text-white/80 truncate">
                            {account.username.toUpperCase()}
                          </div>
                          <div className="text-[10px] text-white tabular-nums">
                            {mySubmittedScore
                              ? `${formatDiff(mySubmittedDiff)} DIFF`
                              : 'NOT PLAYED'}
                          </div>
                        </div>

                        <div className="text-center shrink-0">
                          <div className="text-[10px] text-[#E8C14B]">VS</div>
                          <div className="text-[7px] text-white/70 mt-1">
                            {isCpuMember(oppMatchMember)
                              ? 'VS CPU · NO ELO'
                              : isLeagueMatchupRanked(activeLeague, activeMyMatchup)
                                ? 'RANKED PVP'
                                : 'VS PLAYER'}
                          </div>
                        </div>

                        <div className="flex flex-col items-center gap-1.5 min-w-0 flex-1">
                          <TeamLogo
                            team={getTeamById(oppMatchMember.snapshot.teamId)}
                            size="md"
                          />
                          <div className="text-[9px] text-white truncate">
                            {getTeamById(oppMatchMember.snapshot.teamId).shortName}
                          </div>
                          <div className="text-[7px] text-white/80 truncate">
                            {oppMatchMember.handle.toUpperCase()}
                          </div>
                          <div className="text-[10px] text-white tabular-nums">
                            {activeMyMatchup.winnerId
                              ? `${activeMyMatchup.homeId === oppMatchMember.accountId ? activeMyMatchup.homeScore : activeMyMatchup.awayScore} PTS`
                              : oppMatchMember.isCpu
                                ? 'READY'
                                : (activeMyMatchup.homeId === oppMatchMember.accountId
                                      ? activeMyMatchup.playedByHome
                                      : activeMyMatchup.playedByAway)
                                  ? 'PLAYED'
                                  : 'PENDING'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[8px] text-white/80 py-4 text-center">
                        {activeMyMatchup?.awayId === 'BYE'
                          ? 'BYE WEEK — YOU AUTOMATICALLY ADVANCE.'
                          : 'NO OPEN MATCHUP THIS WEEK.'}
                      </div>
                    )}

                    {/* Quick Commissioner Controls */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleAddCpuTeam(activeLeague)}
                        className="rb-pixel-btn px-3 py-2 bg-[#4A325A] text-[#E8C14B] text-[8px]"
                      >
                        + ADD CPU TEAM
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const checked = resolveExpiredLeagueWindows(leagues);
                          setLeagues(checked.leagues);
                          if (checked.changed) saveLeagues(checked.leagues);
                          setNotice('LEAGUE WINDOWS CHECKED.');
                        }}
                        className="rb-pixel-btn px-3 py-2 bg-[#2E1A39] text-white text-[8px]"
                      >
                        REFRESH
                      </button>
                      <span className="text-[7px] text-white/65 ml-auto">
                        NO SIM · AUTO-ADVANCES WHEN DONE OR WINDOW ENDS
                      </span>
                    </div>
                  </div>

                  {/* Mini Standings Preview */}
                  <div className="lg:col-span-5 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-2.5">
                    <div className="flex items-center justify-between border-b-2 border-white/25 pb-2">
                      <span className="text-[9px] text-[#E8C14B]">TOP STANDINGS</span>
                      <button
                        type="button"
                        onClick={() => setLeagueSubTab('STANDINGS')}
                        className="text-[7px] text-[#38BDF8] hover:underline"
                      >
                        FULL TABLE ▶
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {activeStandings.slice(0, 6).map((m, idx) => {
                        const t = getTeamById(m.snapshot.teamId);
                        const diff = getMemberDiff(m);
                        return (
                          <div
                            key={m.accountId}
                            className={`border px-2.5 py-1.5 flex items-center justify-between gap-2 text-[8px] ${
                              m.accountId === account.id
                                ? 'bg-[#4A325A] border-[#E8C14B]'
                                : 'bg-[#2E1A39] border-white/30'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[#E8C14B] w-4 shrink-0">{idx + 1}.</span>
                              <TeamLogo team={t} size="sm" className="shrink-0" />
                              <span className="truncate text-white">
                                {m.handle.toUpperCase()}
                                {m.isCpu ? ' *' : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 tabular-nums">
                              <span className="text-white/80">
                                {m.wins}-{m.losses}
                                {m.ties ? `-${m.ties}` : ''}
                              </span>
                              <span className={diff >= 0 ? 'text-[#4ADE80]' : 'text-red-400'}>
                                {formatDiff(diff)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : leagueSubTab === 'FRONT_OFFICE' &&
              (activeLeague.allowDrafts ||
                activeLeague.allowTrades ||
                activeLeague.allowFreeAgency) ? (
              <LeagueFrontOfficePanel
                league={activeLeague}
                accountId={account.id}
                onLeagueUpdated={(updated, msg) => {
                  const nextList = leagues.map((l) => (l.id === updated.id ? updated : l));
                  setLeagues(nextList);
                  saveLeagues(nextList);
                  setNotice(msg);
                }}
              />
            ) : leagueSubTab === 'STANDINGS' ? (
              <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 overflow-x-auto">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] text-[#E8C14B]">
                    {activeLeague.name.toUpperCase()} · STANDINGS
                  </span>
                  <span className="text-[7px] text-white/70">
                    SORTED: PTS → W → DIFF → PF
                  </span>
                </div>
                <table className="w-full text-[8px] min-w-[520px]">
                  <thead>
                    <tr className="border-b-2 border-white/30 text-[#E8C14B]">
                      <th className="py-2 text-left w-8">RK</th>
                      <th className="py-2 text-left">TEAM</th>
                      <th className="py-2 text-center">W-L-T</th>
                      <th className="py-2 text-right">PF</th>
                      <th className="py-2 text-right">PA</th>
                      <th className="py-2 text-right">DIFF</th>
                      <th className="py-2 text-right">PTS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeStandings.map((m, idx) => {
                      const t = getTeamById(m.snapshot.teamId);
                      const diff = getMemberDiff(m);
                      return (
                        <tr
                          key={m.accountId}
                          className={`border-b border-white/15 ${
                            m.accountId === account.id ? 'bg-[#4A325A]' : ''
                          }`}
                        >
                          <td className="py-2 text-[#E8C14B] tabular-nums">{idx + 1}</td>
                          <td className="py-2">
                            <div className="flex items-center gap-2">
                              <TeamLogo team={t} size="sm" />
                              <div>
                                <div className="text-white">
                                  {t.name.toUpperCase()}
                                  {m.isCpu ? (
                                    <span className="text-white/50 ml-1">(CPU)</span>
                                  ) : null}
                                </div>
                                <div className="text-[7px] text-white/60">
                                  {m.handle.toUpperCase()}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2 text-center tabular-nums">
                            {m.wins}-{m.losses}-{m.ties ?? 0}
                          </td>
                          <td className="py-2 text-right tabular-nums">{m.pointsFor ?? 0}</td>
                          <td className="py-2 text-right tabular-nums">{m.pointsAgainst ?? 0}</td>
                          <td
                            className={`py-2 text-right tabular-nums ${
                              diff >= 0 ? 'text-[#4ADE80]' : 'text-red-400'
                            }`}
                          >
                            {formatDiff(diff)}
                          </td>
                          <td className="py-2 text-right text-[#E8C14B] tabular-nums">
                            {m.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              /* SCHEDULE */
              <div className="space-y-4">
                <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/25 pb-2">
                    <span className="text-[10px] text-[#E8C14B]">
                      WEEK {activeLeague.currentWeek} SCHEDULE
                    </span>
                    <span className="text-[7px] text-[#38BDF8]">
                      HARD · NO WEEK SIMMING
                    </span>
                  </div>
                  {activeCurGames.length === 0 ? (
                    <div className="text-[8px] text-white/70 py-4 text-center">
                      ADD AT LEAST 2 TEAMS TO GENERATE MATCHUPS.
                    </div>
                  ) : (
                    activeCurGames.map((m) => {
                      const isMine = m.homeId === account.id || m.awayId === account.id;
                      const hMem = activeLeague.members.find((mm) => mm.accountId === m.homeId);
                      const aMem = activeLeague.members.find((mm) => mm.accountId === m.awayId);
                      return (
                        <div
                          key={m.id}
                          className={`border-2 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[8px] ${
                            isMine
                              ? 'bg-[#4A325A] border-[#E8C14B]'
                              : 'bg-[#2E1A39] border-white/30'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {hMem && <TeamLogo team={getTeamById(hMem.snapshot.teamId)} size="sm" />}
                            <span className={m.winnerId === m.homeId ? 'text-[#4ADE80]' : 'text-white'}>
                              {m.homeHandle.toUpperCase()}
                            </span>
                            <span className="text-white/50">VS</span>
                            <span className={m.winnerId === m.awayId ? 'text-[#4ADE80]' : 'text-white'}>
                              {m.awayHandle.toUpperCase()}
                            </span>
                            {aMem && <TeamLogo team={getTeamById(aMem.snapshot.teamId)} size="sm" />}
                          </div>

                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            {m.winnerId ? (
                              <>
                                <span className="text-[#E8C14B]">
                                  {m.homeScore ?? 0}-{m.awayScore ?? 0}
                                </span>
                                {m.tiebreakReason && (
                                  <span className="px-1.5 py-0.5 border border-[#38BDF8] text-[#38BDF8] text-[7px]">
                                    {tiebreakBadge(m.tiebreakReason)}
                                  </span>
                                )}
                              </>
                            ) : isMine && m.awayId !== 'BYE' && !mySubmittedScore ? (
                              <button
                                type="button"
                                onClick={() => handlePlayLeagueMatch(activeLeague, m)}
                                className="rb-pixel-btn px-3 py-1 bg-[#39B44A] text-[#E8C14B] text-[8px]"
                              >
                                PLAY ▶
                              </button>
                            ) : (
                              <span className="text-white/60">
                                {m.playedByHome || m.playedByAway ? 'SUBMITTED' : 'OPEN'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {activePastGames.length > 0 && (
                  <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-2">
                    <div className="text-[9px] text-[#E8C14B]">RECENT RESULTS</div>
                    {activePastGames.map((m) => (
                      <div
                        key={m.id}
                        className="border border-white/25 px-3 py-1.5 flex items-center justify-between text-[8px]"
                      >
                        <span>
                          <span className="text-[#E8C14B] mr-2">W{m.week}</span>
                          <span className={m.winnerId === m.homeId ? 'text-[#4ADE80]' : 'text-white'}>
                            {m.homeHandle.toUpperCase()}
                          </span>{' '}
                          <span className="text-white/50">VS</span>{' '}
                          <span className={m.winnerId === m.awayId ? 'text-[#4ADE80]' : 'text-white'}>
                            {m.awayHandle.toUpperCase()}
                          </span>
                        </span>
                        <span className="flex items-center gap-2 tabular-nums">
                          <span className="text-[#E8C14B]">
                            {m.homeScore ?? 0}-{m.awayScore ?? 0}
                          </span>
                          {m.tiebreakReason && (
                            <span className="text-[7px] text-[#38BDF8]">
                              {tiebreakBadge(m.tiebreakReason)}
                            </span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ========================= TOURNAMENTS ========================= */
          <div className="space-y-4">
            {/* Tournament Sub-Bar */}
            <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowTourCreate(false)}
                  className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                    !showTourCreate ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
                  }`}
                >
                  ACTIVE BRACKET
                </button>
                <button
                  type="button"
                  onClick={() => setShowTourCreate(true)}
                  className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                    showTourCreate ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
                  }`}
                >
                  + NEW BRACKET
                </button>
              </div>
              {tourneys.length > 0 && (
                <select
                  value={activeTour?.id ?? ''}
                  onChange={(e) => {
                    setActiveTourId(e.target.value);
                    setShowTourCreate(false);
                  }}
                  className="bg-[#2E1A39] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B] max-w-[240px] truncate"
                >
                  {tourneys.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name.toUpperCase()} ({t.size}-TEAM)
                    </option>
                  ))}
                </select>
              )}
            </div>

            {showTourCreate || !activeTour ? (
              <form
                onSubmit={handleCreateTourney}
                className="bg-[#2E1A39] border-2 border-white p-5 shadow-[3px_3px_0_#000] max-w-2xl mx-auto space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-[#E8C14B]">CREATE TOURNAMENT BRACKET</span>
                  <span className="text-[7px] text-[#4ADE80]">FULL TEAM CONTROL</span>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-[8px] text-white/75">TOURNAMENT NAME</span>
                  <input
                    type="text"
                    maxLength={32}
                    value={tourName}
                    onChange={(e) => setTourName(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-3 py-2 text-[10px] text-white"
                  />
                </label>

                <div>
                  <span className="text-[8px] text-white/75 block mb-1.5">FORMAT</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'SINGLE_ELIM', label: 'SINGLE ELIM' },
                        { id: 'DOUBLE_ELIM', label: 'DOUBLE ELIM' },
                        { id: 'ROUND_ROBIN', label: 'ROUND-ROBIN' },
                        { id: 'SWISS', label: 'SWISS' },
                      ] as { id: TournamentFormat; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTourFormat(f.id)}
                        className={`rb-pixel-btn py-2 text-[8px] ${
                          tourFormat === f.id ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[7px] text-white/75">SIZE (2-256)</span>
                    <input
                      type="number"
                      min={2}
                      max={256}
                      value={tourSize}
                      onChange={(e) =>
                        setTourSize(Math.max(2, Math.min(256, Number(e.target.value) || 8)))
                      }
                      className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[10px] text-[#E8C14B]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[7px] text-white/75">STAKED ELO</span>
                    <input
                      type="number"
                      min={0}
                      max={250}
                      step={5}
                      value={tourStake}
                      onChange={(e) => setTourStake(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[10px] text-[#4ADE80]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[7px] text-white/75">ERA</span>
                    <select
                      value={tourEra}
                      onChange={(e) => {
                        const nextEra = e.target.value as EraType;
                        setTourEra(nextEra);
                        const pool = getTeamsForEra(nextEra);
                        if (pool[0]) setSelectedTeamId(pool[0].id);
                      }}
                      className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[9px] text-white"
                    >
                      <option value="HIGH_SCHOOL">HS</option>
                      <option value="COLLEGE">CFB</option>
                      <option value="NFL">PRO</option>
                    </select>
                  </label>
                  <label className="block space-y-1 min-w-0">
                    <span className="text-[7px] text-white/75">YOUR TEAM</span>
                    <select
                      value={tourSelectedTeam.id}
                      onChange={(e) => setSelectedTeamId(e.target.value)}
                      className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-[#E8C14B] truncate"
                    >
                      {tourEraTeams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.shortName}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="flex items-center justify-between gap-2 bg-[#4A325A] border-2 border-white/60 px-3 py-2 text-[8px] cursor-pointer">
                  <span className="text-white">EVEN TEAMS (7/7 PARITY)</span>
                  <input
                    type="checkbox"
                    checked={tourEvenTeams}
                    onChange={(e) => setTourEvenTeams(e.target.checked)}
                  />
                </label>
                <div className="bg-[#2E1A39] border border-[#38BDF8]/60 px-3 py-2 text-[7px] text-[#38BDF8] leading-relaxed">
                  ANTI-FARM RULE: CPU MATCHES NEVER AWARD ELO. 2+ HUMAN PLAYERS REQUIRED
                  FOR RANKED TOURNAMENT ELO.
                </div>

                <button
                  type="submit"
                  className="rb-pixel-btn w-full py-3 bg-[#39B44A] text-[#E8C14B] text-[9px]"
                >
                  GENERATE BRACKET ({tourSize}) ▶
                </button>
              </form>
            ) : (
              <div className="bg-[#2E1A39] border-2 border-white p-4 sm:p-5 shadow-[3px_3px_0_#000] space-y-4">
                {/* Retro Bowl Tournament Hub Banner */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/25 pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamLogo team={tourSelectedTeam} size="md" className="shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] sm:text-sm text-[#E8C14B] flex flex-wrap items-center gap-2">
                        <span className="truncate">{activeTour.name.toUpperCase()}</span>
                        {activeTour.evenTeams && (
                          <span className="px-1.5 py-0.5 bg-[#4A325A] border border-[#38BDF8] text-[#38BDF8] text-[7px]">
                            EVEN TEAMS
                          </span>
                        )}
                      </div>
                      <div className="text-[8px] text-white/80 mt-1">
                        {eraLabelShort(activeTour.era)} · {activeTour.participants.length}/
                        {activeTour.size} · {activeTour.format} · RD {activeTour.currentRound} ·{' '}
                        {isTournamentRanked(activeTour)
                          ? `${activeTour.stakedElo} ELO (${getHumanTournamentParticipantCount(activeTour)} HUMANS)`
                          : 'UNRANKED (CPU / NO ELO)'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setTourViewMode(tourViewMode === 'BRACKET' ? 'LIST' : 'BRACKET')
                      }
                      className="rb-pixel-btn px-2.5 py-2 bg-[#4A325A] text-[#38BDF8] text-[8px]"
                    >
                      {tourViewMode === 'BRACKET' ? 'LIST VIEW' : 'BRACKET VIEW'}
                    </button>
                    {!activeTour.champion ? (
                      <>
                        {!activeTour.participants.includes(account.username) && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = joinTournament(activeTour, account.username);
                              const nextList = tourneys.map((t) =>
                                t.id === updated.id ? updated : t
                              );
                              setTourneys(nextList);
                              saveTournaments(nextList);
                              setNotice(`JOINED ${activeTour.name.toUpperCase()}!`);
                            }}
                            className="rb-pixel-btn px-3 py-2 bg-[#E8C14B] text-black text-[8px]"
                          >
                            JOIN
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePlayBracketMatch(activeTour)}
                          className="rb-pixel-btn px-4 py-2 bg-[#39B44A] text-[#E8C14B] text-[9px]"
                        >
                          PLAY RD {activeTour.currentRound} ▶
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = advanceTournamentRound(activeTour, account.username);
                            const nextList = tourneys.map((t) =>
                              t.id === updated.id ? updated : t
                            );
                            setTourneys(nextList);
                            saveTournaments(nextList);
                            retroAudio.play('click');
                          }}
                          className="rb-pixel-btn px-3 py-2 bg-[#4A325A] text-white text-[8px]"
                        >
                          ADVANCE RD
                        </button>
                      </>
                    ) : (
                      <div className="px-3 py-1.5 bg-[#E8C14B] text-black border-2 border-white text-[9px]">
                        CHAMP: {activeTour.champion.toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                {tourViewMode === 'BRACKET' && activeTour.format !== 'ROUND_ROBIN' ? (
                  (() => {
                    const totalRounds = Math.max(
                      activeTour.currentRound,
                      Math.ceil(Math.log2(Math.max(2, activeTour.size)))
                    );
                    const getRoundTitle = (rd: number) => {
                      const rem = totalRounds - rd;
                      if (rem === 0) return 'CHAMPIONSHIP';
                      if (rem === 1) return 'SEMIFINALS';
                      if (rem === 2) return 'QUARTERFINALS';
                      if (rem === 3) return 'ROUND OF 16';
                      return `ROUND ${rd}`;
                    };
                    const displayStart = Math.max(1, totalRounds - 3);
                    const roundCols: number[] = [];
                    for (let r = displayStart; r <= totalRounds; r++) roundCols.push(r);

                    return (
                      <div className="overflow-x-auto pb-2">
                        <div className="flex items-stretch gap-4 min-w-[640px]">
                          {roundCols.map((rd) => {
                            const rdMatches = activeTour.matches.filter((m) => m.round === rd);
                            const expectedSlots = Math.max(1, Math.pow(2, totalRounds - rd));
                            return (
                              <div key={rd} className="flex-1 min-w-[150px] flex flex-col gap-2">
                                <div className="bg-[#4A325A] border-2 border-[#E8C14B] px-2 py-1 text-center text-[7px] text-[#E8C14B]">
                                  {getRoundTitle(rd)}
                                </div>
                                <div className="flex-1 flex flex-col justify-around gap-2">
                                  {rdMatches.length > 0
                                    ? rdMatches.slice(0, 8).map((m) => {
                                        const isUser =
                                          m.playerA === account.username ||
                                          m.playerB === account.username;
                                        return (
                                          <div
                                            key={m.id}
                                            className={`bg-[#2E1A39] border-2 p-2 space-y-1 text-[7px] ${
                                              isUser ? 'border-[#E8C14B]' : 'border-white/50'
                                            }`}
                                          >
                                            <div
                                              className={`flex justify-between gap-1 ${
                                                m.winner === m.playerA
                                                  ? 'text-[#4ADE80]'
                                                  : m.playerA === account.username
                                                    ? 'text-[#E8C14B]'
                                                    : 'text-white'
                                              }`}
                                            >
                                              <span className="truncate">
                                                {m.playerA.toUpperCase()}
                                              </span>
                                              <span className="tabular-nums">
                                                {m.scoreA ?? '-'}
                                              </span>
                                            </div>
                                            <div
                                              className={`flex justify-between gap-1 border-t border-white/15 pt-1 ${
                                                m.winner === m.playerB
                                                  ? 'text-[#4ADE80]'
                                                  : m.playerB === account.username
                                                    ? 'text-[#E8C14B]'
                                                    : 'text-white'
                                              }`}
                                            >
                                              <span className="truncate">
                                                {m.playerB.toUpperCase()}
                                              </span>
                                              <span className="tabular-nums">
                                                {m.scoreB ?? '-'}
                                              </span>
                                            </div>
                                          </div>
                                        );
                                      })
                                    : Array.from({ length: Math.min(8, expectedSlots) }).map(
                                        (_, sIdx) => (
                                          <div
                                            key={`tbd_${rd}_${sIdx}`}
                                            className="bg-[#2E1A39]/50 border border-dashed border-white/30 p-2 text-[7px] text-white/40 text-center"
                                          >
                                            TBD VS TBD
                                          </div>
                                        )
                                      )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
                    {activeTour.matches
                      .filter((m) => m.round === activeTour.currentRound || activeTour.champion)
                      .slice(0, 32)
                      .map((m) => (
                        <div
                          key={m.id}
                          className="bg-[#2E1A39] border-2 border-white/40 px-3 py-2 flex items-center justify-between text-[8px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[#E8C14B]">R{m.round}</span>
                            <span
                              className={m.winner === m.playerA ? 'text-[#4ADE80]' : 'text-white'}
                            >
                              {m.playerA.toUpperCase()}
                            </span>
                            <span className="text-white/50">VS</span>
                            <span
                              className={m.winner === m.playerB ? 'text-[#4ADE80]' : 'text-white'}
                            >
                              {m.playerB.toUpperCase()}
                            </span>
                          </div>
                          <span className="text-[#E8C14B] tabular-nums shrink-0 flex items-center gap-1.5">
                            {m.forfeitedBy && (
                              <span className="text-[7px] text-red-400 border border-red-400 px-1">
                                FF
                              </span>
                            )}
                            {m.winner ? `${m.scoreA}-${m.scoreB}` : isCpuParticipant(m.playerA) || isCpuParticipant(m.playerB) ? 'CPU' : 'OPEN'}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
