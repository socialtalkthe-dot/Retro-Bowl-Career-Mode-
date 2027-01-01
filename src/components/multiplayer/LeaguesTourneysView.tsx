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
  autoBalanceLeagueDivisions,
  buildDefaultMemberSnapshot,
  canCreateLeague,
  canJoinLeague,
  clampLeagueSize,
  createDefaultDivisions,
  CustomLeague,
  deleteLeagueFromFirestore,
  ensureLeagueFrontOfficeData,
  fetchLeagueByCodeFromFirestore,
  fetchMyLeaguesFromFirestore,
  fetchPublicLeaguesFromFirestore,
  generateTournament,
  getHumanLeagueMemberCount,
  getHumanTournamentParticipantCount,
  isCpuMember,
  isCpuParticipant,
  isLeagueAdmin,
  isLeagueMatchupRanked,
  isLeagueRanked,
  isTournamentMatchRanked,
  isTournamentRanked,
  joinLeagueMember,
  joinTournament,
  kickLeagueMember,
  LEAGUE_DEFAULT_DIFFICULTY,
  LEAGUE_DIFFICULTY_OPTIONS,
  LEAGUE_FIXED_DIFFICULTY,
  LEAGUE_SEASON_LENGTH_OPTIONS,
  LEAGUE_SIZE_OPTIONS,
  LeagueDifficulty,
  LeagueDivision,
  LeagueMember,
  loadLeagues,
  loadTournaments,
  mergeLeaguesByCode,
  publishOrSyncLeagueToFirestore,
  recordAsyncLeagueMatchResult,
  removeCpuFillerFromLeague,
  resolveExpiredLeagueWindows,
  saveLeagues,
  saveTournaments,
  startLeagueSeason,
  TournamentEntry,
  TournamentFormat,
  updateLeagueDivisions,
  updateLeagueSettings,
} from '../../services/leaguesService';
import { ensureFirebaseAnonymousSession } from '../../firebase';
import { getTeamById, getTeamsForEra, NFL_TEAMS } from '../../data/teams';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';
import { loadCustomTeamRecords } from '../../services/customLeagueService';
import {
  EVEN_TEAM_RATING_BUDGET,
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
type LeagueSubTab = 'HUB' | 'STANDINGS' | 'SCHEDULE' | 'FRONT_OFFICE' | 'ADMIN' | 'MANAGE';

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

  // Shared team selection for full team control (includes user custom teams)
  const [selectedEra, setSelectedEra] = useState<EraType>('NFL');
  const [customTeamRecords, setCustomTeamRecords] = useState(() => loadCustomTeamRecords());
  const customTeams = useMemo(() => customTeamRecords.map((r) => r.team), [customTeamRecords]);
  const eraTeams = useMemo(() => getTeamsForEra(selectedEra), [selectedEra]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>(() => {
    const candidate = activeSave?.teamId || account.favoriteTeamId || NFL_TEAMS[0].id;
    return getTeamById(candidate)?.id || NFL_TEAMS[0].id;
  });
  // Equal-weight rating split (OFF + DEF always equals 170)
  const [allocOffense, setAllocOffense] = useState<number>(85);
  const allocDefense = EVEN_TEAM_RATING_BUDGET - allocOffense;

  useEffect(() => {
    const refreshCustom = () => setCustomTeamRecords(loadCustomTeamRecords());
    window.addEventListener('focus', refreshCustom);
    window.addEventListener('rb_team_logos_changed', refreshCustom);
    return () => {
      window.removeEventListener('focus', refreshCustom);
      window.removeEventListener('rb_team_logos_changed', refreshCustom);
    };
  }, []);

  // League creation / join state
  const [fbUid, setFbUid] = useState<string | null>(null);
  const [publicLeagues, setPublicLeagues] = useState<CustomLeague[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(false);
  const [standingsView, setStandingsView] = useState<'OVERALL' | 'DIVISION'>('OVERALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [leagueName, setLeagueName] = useState('');
  const [leagueCodeInput, setLeagueCodeInput] = useState('');
  const [leagueStake, setLeagueStake] = useState(25);
  const [leagueSize, setLeagueSize] = useState<number>(16);
  const [leagueDifficulty, setLeagueDifficulty] = useState<LeagueDifficulty>(LEAGUE_DEFAULT_DIFFICULTY);
  const [leagueIsPublic, setLeagueIsPublic] = useState<boolean>(true);
  const [leagueSeasonLength, setLeagueSeasonLength] = useState<number>(8);
  const [leagueDivisionCount, setLeagueDivisionCount] = useState<number>(2);
  const [leagueWindowHours, setLeagueWindowHours] = useState<24 | 48>(48);
  const [autoFillCpu, setAutoFillCpu] = useState(false);
  const [allowDrafts, setAllowDrafts] = useState(false);
  const [allowTrades, setAllowTrades] = useState(false);
  const [allowFreeAgency, setAllowFreeAgency] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Admin panel draft state
  const [adminSize, setAdminSize] = useState<number>(16);
  const [adminDifficulty, setAdminDifficulty] = useState<LeagueDifficulty>('Hard');
  const [adminIsPublic, setAdminIsPublic] = useState<boolean>(true);
  const [adminSeasonLen, setAdminSeasonLen] = useState<number>(8);
  const [adminWindowHours, setAdminWindowHours] = useState<24 | 48>(48);
  const [adminStake, setAdminStake] = useState<number>(25);
  const [adminAllowDrafts, setAdminAllowDrafts] = useState(false);
  const [adminAllowTrades, setAdminAllowTrades] = useState(false);
  const [adminAllowFA, setAdminAllowFA] = useState(false);
  const [adminDivisions, setAdminDivisions] = useState<LeagueDivision[]>([]);
  const [adminMemberDivMap, setAdminMemberDivMap] = useState<Record<string, string>>({});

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
      void publishOrSyncLeagueToFirestore(updatedLeague, false);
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

  const actorIds = useMemo(
    () => [account.id, fbUid || ''].filter(Boolean),
    [account.id, fbUid]
  );

  const isMyMemberId = useCallback(
    (id: string) => id === account.id || (Boolean(fbUid) && id === fbUid),
    [account.id, fbUid]
  );

  const refreshOnlineLeagues = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const user = await ensureFirebaseAnonymousSession();
      const uid = user?.uid ?? null;
      if (uid) setFbUid(uid);
      const [pubList, myRemote] = await Promise.all([
        fetchPublicLeaguesFromFirestore(),
        uid ? fetchMyLeaguesFromFirestore(uid) : Promise.resolve([]),
      ]);
      setPublicLeagues(pubList);
      if (myRemote.length > 0) {
        setLeagues((prev) => {
          const merged = mergeLeaguesByCode(prev, myRemote);
          saveLeagues(merged);
          return merged;
        });
      }
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void refreshOnlineLeagues();
  }, [refreshOnlineLeagues]);

  const activeLeague = useMemo(
    () => leagues.find((l) => l.id === selectedLeagueId) ?? leagues[0] ?? null,
    [leagues, selectedLeagueId]
  );

  const isActiveAdmin = useMemo(
    () => Boolean(activeLeague && isLeagueAdmin(activeLeague, actorIds)),
    [activeLeague, actorIds]
  );

  useEffect(() => {
    if (!activeLeague) return;
    setAdminSize(activeLeague.maxMembers);
    setAdminDifficulty(activeLeague.difficulty);
    setAdminIsPublic(activeLeague.isPublic);
    setAdminSeasonLen(activeLeague.seasonLengthWeeks);
    setAdminWindowHours(activeLeague.windowHours);
    setAdminStake(activeLeague.stakedElo);
    setAdminAllowDrafts(Boolean(activeLeague.allowDrafts));
    setAdminAllowTrades(Boolean(activeLeague.allowTrades));
    setAdminAllowFA(Boolean(activeLeague.allowFreeAgency));
    setAdminDivisions(activeLeague.divisions.map((d) => ({ ...d })));
    const map: Record<string, string> = {};
    activeLeague.members.forEach((m) => {
      map[m.accountId] = m.divisionId || activeLeague.divisions[0]?.id || 'div_1';
    });
    setAdminMemberDivMap(map);
    setConfirmDeleteId(null);
  }, [activeLeague]);

  useEffect(() => {
    if (leagueSubTab === 'ADMIN' && !isActiveAdmin) {
      setLeagueSubTab('HUB');
    }
  }, [isActiveAdmin, leagueSubTab]);

  const persistLeagueUpdate = useCallback(
    (updated: CustomLeague, forceCreate: boolean = false) => {
      setLeagues((prev) => {
        const exists = prev.some((l) => l.id === updated.id || l.code === updated.code);
        const next = exists
          ? prev.map((l) => (l.id === updated.id || l.code === updated.code ? updated : l))
          : [updated, ...prev];
        saveLeagues(next);
        return next;
      });
      setPublicLeagues((prev) => {
        if (!updated.isPublic) return prev.filter((l) => l.code !== updated.code);
        const exists = prev.some((l) => l.code === updated.code);
        return exists
          ? prev.map((l) => (l.code === updated.code ? updated : l))
          : [updated, ...prev];
      });
      void publishOrSyncLeagueToFirestore(updated, forceCreate);
    },
    []
  );

  const activeTour = useMemo(
    () => tourneys.find((t) => t.id === activeTourId) ?? tourneys[0] ?? null,
    [tourneys, activeTourId]
  );

  const activeTeam = useMemo(() => {
    const t = getTeamById(selectedTeamId);
    if (t && (t.era === selectedEra || t.id.startsWith('custom_team_'))) return t;
    return eraTeams[0] || NFL_TEAMS[0];
  }, [selectedTeamId, selectedEra, eraTeams]);

  const tourEraTeams = useMemo(() => getTeamsForEra(tourEra), [tourEra]);
  const tourSelectedTeam = useMemo(() => {
    const t = getTeamById(selectedTeamId);
    if (t && (t.era === tourEra || t.id.startsWith('custom_team_'))) return t;
    return tourEraTeams[0] || NFL_TEAMS[0];
  }, [selectedTeamId, tourEra, tourEraTeams]);

  const buildMySnapshot = (era: EraType) => {
    const pool = getTeamsForEra(era);
    const chosen = getTeamById(selectedTeamId);
    const team =
      chosen && (chosen.era === era || chosen.id.startsWith('custom_team_'))
        ? chosen
        : pool[0] || NFL_TEAMS[0];
    return buildDefaultMemberSnapshot({
      teamId: team.id,
      position: 'QB',
      offenseRating: allocOffense,
      defenseRating: allocDefense,
    });
  };

  const handleCreateLeague = async (e: React.FormEvent) => {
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
    const user = await ensureFirebaseAnonymousSession();
    const creatorUid = user?.uid || fbUid || account.id;
    if (user?.uid) setFbUid(user.uid);
    const safeSize = clampLeagueSize(leagueSize);
    const divisions = createDefaultDivisions(safeSize, leagueDivisionCount);
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    let created: CustomLeague = {
      id: `lg_${Date.now()}`,
      code,
      name: clean,
      creatorId: creatorUid,
      creatorHandle: account.username,
      era: selectedEra,
      difficulty: leagueDifficulty,
      isPublic: leagueIsPublic,
      status: 'FILLING',
      season: 1,
      seasonLengthWeeks: leagueSeasonLength,
      evenTeams: true,
      divisions,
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
          divisionId: divisions[0]?.id,
          snapshot: buildMySnapshot(selectedEra),
        },
      ],
      memberUids: Array.from(new Set([creatorUid, account.id])),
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
    persistLeagueUpdate(created, true);
    setSelectedLeagueId(created.id);
    setLeagueSubTab('HUB');
    setLeagueName('');
    setNotice(
      `CREATED "${created.name.toUpperCase()}" (${created.isPublic ? 'PUBLIC' : 'PRIVATE'} · ${created.difficulty.toUpperCase()} · ${safeSize} TEAMS · EVEN TEAMS) · CODE: ${code}`
    );
    retroAudio.play('success');
  };

  const handleJoinLeague = async (code: string, candidate?: CustomLeague) => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      retroAudio.play('error');
      setNotice('ENTER AN INVITE CODE.');
      return;
    }
    const check = canJoinLeague(leagues, account.id);
    if (!check.ok) {
      retroAudio.play('error');
      setNotice((check.reason ?? 'LEAGUE CAP REACHED.').toUpperCase());
      return;
    }
    let target =
      candidate ||
      leagues.find((l) => l.code === cleanCode) ||
      publicLeagues.find((l) => l.code === cleanCode) ||
      null;
    if (!target) {
      target = await fetchLeagueByCodeFromFirestore(cleanCode);
    }
    if (!target) {
      retroAudio.play('error');
      setNotice('INVITE CODE NOT FOUND.');
      return;
    }
    if (target.members.some((m) => isMyMemberId(m.accountId))) {
      persistLeagueUpdate(target, false);
      setSelectedLeagueId(target.id);
      setLeagueSubTab('HUB');
      setNotice('ALREADY A MEMBER — OPENED LEAGUE HUB.');
      return;
    }
    const user = await ensureFirebaseAnonymousSession();
    const joinUid = user?.uid || fbUid || undefined;
    if (user?.uid) setFbUid(user.uid);
    const res = joinLeagueMember(
      target,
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
        snapshot: buildMySnapshot(target.era),
      },
      { authUid: joinUid }
    );
    if (!res.ok) {
      retroAudio.play('error');
      setNotice(res.reason ?? 'UNABLE TO JOIN LEAGUE.');
      return;
    }
    persistLeagueUpdate(res.league, false);
    setSelectedLeagueId(res.league.id);
    setLeagueSubTab('HUB');
    setLeagueCodeInput('');
    setNotice(
      res.league.status === 'ACTIVE'
        ? `JOINED ${res.league.name.toUpperCase()} — LEAGUE FULL, SEASON STARTED!`
        : `JOINED ${res.league.name.toUpperCase()} (FILLING STAGE)!`
    );
    retroAudio.play('success');
  };

  const handleAddCpuTeam = (league: CustomLeague) => {
    if (!isLeagueAdmin(league, actorIds)) {
      retroAudio.play('error');
      setNotice('ONLY THE LEAGUE ADMIN CAN ADD CPU FILLERS.');
      return;
    }
    if (league.status === 'ACTIVE') {
      retroAudio.play('error');
      setNotice('LOCKED DURING ACTIVE SEASON.');
      return;
    }
    const updated = addCpuTeamToLeague(league);
    if (updated.members.length === league.members.length) {
      setNotice('LEAGUE IS FULL (MAX MEMBERS REACHED).');
      return;
    }
    persistLeagueUpdate(updated, false);
    const added = updated.members[updated.members.length - 1];
    setNotice(`ADDED CPU FILLER ${added.handle.toUpperCase()} (NO ELO).`);
    retroAudio.play('click');
  };

  const handleStartSeason = (league: CustomLeague, fillWithCpu: boolean) => {
    const res = startLeagueSeason(league, actorIds, { fillWithCpu });
    if (!res.ok) {
      retroAudio.play('error');
      setNotice(res.reason ?? 'CANNOT START SEASON.');
      return;
    }
    persistLeagueUpdate(res.league, false);
    setNotice(
      `SEASON ${res.league.season} STARTED ON ${res.league.difficulty.toUpperCase()} · EVEN TEAMS!`
    );
    retroAudio.play('success');
    setLeagueSubTab('HUB');
  };

  const handleSaveAdminSettings = () => {
    if (!activeLeague) return;
    const res = updateLeagueSettings(activeLeague, actorIds, {
      maxMembers: adminSize,
      difficulty: adminDifficulty,
      isPublic: adminIsPublic,
      windowHours: adminWindowHours,
      seasonLengthWeeks: adminSeasonLen,
      stakedElo: adminStake,
      allowDrafts: adminAllowDrafts,
      allowTrades: adminAllowTrades,
      allowFreeAgency: adminAllowFA,
    });
    if (!res.ok) {
      retroAudio.play('error');
      setNotice(res.reason ?? 'CANNOT UPDATE SETTINGS.');
      return;
    }
    persistLeagueUpdate(ensureLeagueFrontOfficeData(res.league), false);
    setNotice('LEAGUE RULES & SIZE UPDATED.');
    retroAudio.play('success');
  };

  const handleSaveAdminDivisions = () => {
    if (!activeLeague) return;
    const res = updateLeagueDivisions(activeLeague, actorIds, adminDivisions, adminMemberDivMap);
    if (!res.ok) {
      retroAudio.play('error');
      setNotice(res.reason ?? 'CANNOT UPDATE DIVISIONS.');
      return;
    }
    persistLeagueUpdate(res.league, false);
    setNotice('DIVISIONS & TEAM ALIGNMENTS SAVED.');
    retroAudio.play('success');
  };

  const handleAutoBalanceDivisions = () => {
    if (!activeLeague) return;
    const res = autoBalanceLeagueDivisions(activeLeague, actorIds);
    if (!res.ok) {
      retroAudio.play('error');
      setNotice(res.reason ?? 'CANNOT BALANCE DIVISIONS.');
      return;
    }
    persistLeagueUpdate(res.league, false);
    setNotice('DIVISIONS AUTO-BALANCED.');
    retroAudio.play('click');
  };

  const handleKickMember = (targetAccountId: string, handle: string) => {
    if (!activeLeague) return;
    const res = kickLeagueMember(activeLeague, actorIds, targetAccountId);
    if (!res.ok) {
      retroAudio.play('error');
      setNotice(res.reason ?? 'CANNOT KICK MEMBER.');
      return;
    }
    persistLeagueUpdate(res.league, false);
    setNotice(`REMOVED ${handle.toUpperCase()} FROM LEAGUE.`);
    retroAudio.play('click');
  };

  const handleRemoveCpu = (cpuId: string, handle: string) => {
    if (!activeLeague) return;
    const res = removeCpuFillerFromLeague(activeLeague, actorIds, cpuId);
    if (!res.ok) {
      retroAudio.play('error');
      setNotice(res.reason ?? 'CANNOT REMOVE CPU.');
      return;
    }
    persistLeagueUpdate(res.league, false);
    setNotice(`REMOVED CPU FILLER ${handle.toUpperCase()}.`);
    retroAudio.play('click');
  };

  const handleDeleteLeague = (league: CustomLeague) => {
    if (!isLeagueAdmin(league, actorIds) || league.status === 'ACTIVE') {
      retroAudio.play('error');
      setNotice('ONLY ADMIN CAN DELETE OUTSIDE AN ACTIVE SEASON.');
      return;
    }
    const next = leagues.filter((l) => l.id !== league.id);
    setLeagues(next);
    saveLeagues(next);
    setPublicLeagues((prev) => prev.filter((l) => l.code !== league.code));
    setSelectedLeagueId(next[0]?.id ?? null);
    setLeagueSubTab('MANAGE');
    setConfirmDeleteId(null);
    void deleteLeagueFromFirestore(league.code);
    setNotice(`DELETED "${league.name.toUpperCase()}".`);
    retroAudio.play('click');
  };

  const handlePlayLeagueMatch = (league: CustomLeague, matchup: AsyncWeeklyMatchup) => {
    if (league.status !== 'ACTIVE') {
      setNotice('WAIT FOR THE SEASON TO START BEFORE PLAYING.');
      return;
    }
    const isHome = isMyMemberId(matchup.homeId);
    const myMember = league.members.find((m) => isMyMemberId(m.accountId));
    const oppId = isHome ? matchup.awayId : matchup.homeId;
    const oppMember = league.members.find((m) => m.accountId === oppId);
    if (!myMember || !oppMember) return;

    const hasFrontOffice = Boolean(
      league.allowDrafts || league.allowTrades || league.allowFreeAgency
    );
    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: myMember.snapshot.teamId,
      teamBId: oppMember.snapshot.teamId,
      position: 'QB',
      quarterLength: 2,
      difficulty: league.difficulty,
      isHome,
      controlMode: 'TEAM_USER',
      playBothSides: true,
      evenTeams: !hasFrontOffice,
      customRatingsA: {
        offense: myMember.snapshot.offenseRating,
        defense: myMember.snapshot.defenseRating,
      },
      customRatingsB: {
        offense: oppMember.snapshot.offenseRating,
        defense: oppMember.snapshot.defenseRating,
      },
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
    const myTeam =
      chosen && (chosen.era === tour.era || chosen.id.startsWith('custom_team_'))
        ? chosen
        : pool[0] || NFL_TEAMS[0];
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
      customRatingsA: { offense: allocOffense, defense: allocDefense },
      customRatingsB: tour.evenTeams ? { offense: 85, defense: 85 } : undefined,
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
        difficultyLabel={playingLeagueMatch.league.difficulty.toUpperCase()}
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
          persistLeagueUpdate(updatedLeague, false);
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
  const activeMyMember = activeLeague?.members.find((m) => isMyMemberId(m.accountId)) ?? null;
  const activeMyTeamObj = activeMyMember
    ? getTeamById(activeMyMember.snapshot.teamId)
    : activeTeam;
  const activeCurGames = activeLeague
    ? activeLeague.weeklyMatchups.filter((m) => m.week === activeLeague.currentWeek)
    : [];
  const activeMyMatchup = activeCurGames.find(
    (m) => isMyMemberId(m.homeId) || isMyMemberId(m.awayId)
  );
  const activePastGames = activeLeague
    ? activeLeague.weeklyMatchups
        .filter((m) => m.week < activeLeague.currentWeek)
        .slice(-12)
        .reverse()
    : [];

  const mySubmittedScore = activeMyMatchup
    ? isMyMemberId(activeMyMatchup.homeId)
      ? Boolean(activeMyMatchup.playedByHome)
      : Boolean(activeMyMatchup.playedByAway)
    : false;
  const mySubmittedDiff = activeMyMatchup
    ? isMyMemberId(activeMyMatchup.homeId)
      ? activeMyMatchup.homeDiff ?? 0
      : activeMyMatchup.awayDiff ?? 0
    : 0;
  const oppMatchMember =
    activeLeague && activeMyMatchup && activeMyMatchup.awayId !== 'BYE'
      ? activeLeague.members.find(
          (m) =>
            m.accountId ===
            (isMyMemberId(activeMyMatchup.homeId)
              ? activeMyMatchup.awayId
              : activeMyMatchup.homeId)
        ) ?? null
      : null;

  const discoverablePublicLeagues = publicLeagues.filter(
    (lg) =>
      lg.isPublic &&
      !lg.members.some((m) => isMyMemberId(m.accountId)) &&
      !leagues.some((local) => local.code === lg.code)
  );

  const activeHumanCount = activeLeague ? getHumanLeagueMemberCount(activeLeague) : 0;
  const activeCpuCount = activeLeague
    ? activeLeague.members.filter((m) => isCpuMember(m)).length
    : 0;
  const adminLocked = activeLeague?.status === 'ACTIVE';

  return (
    <div
      className="min-h-full w-full bg-[#4A325A] text-white p-3 sm:p-5 select-none"
      style={{ ['--rb-stage-bg' as string]: '#4A325A' }}
    >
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
                    ...(activeLeague && isActiveAdmin
                      ? [{ id: 'ADMIN' as LeagueSubTab, label: 'ADMIN' }]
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
                        : st.id === 'ADMIN'
                          ? 'bg-[#4A325A] text-[#E8C14B]'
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
                  className="bg-[#2E1A39] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B] max-w-[240px] truncate"
                >
                  {leagues.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name.toUpperCase()} ({eraLabelShort(l.era)}{' '}
                      {l.status === 'FILLING'
                        ? 'FILLING'
                        : l.status === 'OFFSEASON'
                          ? 'OFF'
                          : `W${l.currentWeek}`}
                      )
                    </option>
                  ))}
                </select>
              )}
            </div>

            {leagueSubTab === 'MANAGE' || !activeLeague ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Create League Form */}
                <form
                  onSubmit={(e) => void handleCreateLeague(e)}
                  className="lg:col-span-6 bg-[#2E1A39] border-2 border-white p-4 sm:p-5 shadow-[3px_3px_0_#000] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#E8C14B]">CREATE LEAGUE</span>
                    <span className="text-[7px] text-[#38BDF8]">EVEN TEAMS · 7/7 PARITY</span>
                  </div>
                  <p className="text-[8px] text-white/80 leading-relaxed">
                    STARTS IN A FILLING STAGE. PICK DIFFICULTY, VISIBILITY, AND DIVISIONS.
                    ALL TEAMS PLAY EVENLY AND CPU GAMES ARE FILLERS ONLY.
                  </p>

                  <input
                    type="text"
                    maxLength={28}
                    placeholder="LEAGUE NAME (E.G. FRIDAY NIGHT LIGHTS)"
                    value={leagueName}
                    onChange={(e) => setLeagueName(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-3 py-2 text-[9px] text-white"
                  />

                  {/* Public vs Private Toggle */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setLeagueIsPublic(true);
                      }}
                      className={`rb-pixel-btn py-2 text-[8px] ${
                        leagueIsPublic ? 'bg-[#39B44A] text-[#E8C14B]' : 'bg-[#4A325A] text-white/80'
                      }`}
                    >
                      PUBLIC (BROWSER)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setLeagueIsPublic(false);
                      }}
                      className={`rb-pixel-btn py-2 text-[8px] ${
                        !leagueIsPublic ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white/80'
                      }`}
                    >
                      PRIVATE (INVITE ONLY)
                    </button>
                  </div>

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
                        {customTeams.length > 0 && (
                          <optgroup label="★ YOUR CUSTOM TEAMS">
                            {customTeams.map((t) => (
                              <option key={t.id} value={t.id}>
                                ★ {t.name.toUpperCase()} ({t.era === 'HIGH_SCHOOL' ? 'HS' : t.era === 'COLLEGE' ? 'CFB' : 'NFL'})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label={`${selectedEra === 'HIGH_SCHOOL' ? 'HIGH SCHOOL' : selectedEra === 'COLLEGE' ? 'COLLEGE' : 'NFL'} TEAMS`}>
                          {eraTeams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name.toUpperCase()}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </label>
                  </div>

                  {/* Equal-Weight OFF / DEF Rating Split Allocator (170-pt Budget) */}
                  <div className="bg-[#2E1A39] border-2 border-[#E8C14B]/70 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[7px]">
                      <span className="text-[#E8C14B]">EVEN WEIGHT ALLOCATION ({EVEN_TEAM_RATING_BUDGET} PTS TOTAL)</span>
                      <span className="text-[#4ADE80] tabular-nums">
                        OFF {allocOffense} / DEF {allocDefense}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={70}
                      max={100}
                      step={5}
                      value={allocOffense}
                      onChange={(e) => setAllocOffense(Number(e.target.value))}
                      className="w-full accent-[#E8C14B]"
                    />
                    <div className="flex items-center justify-between gap-1.5 text-[6px]">
                      <button
                        type="button"
                        onClick={() => setAllocOffense(70)}
                        className="px-2 py-0.5 bg-[#4A325A] border border-white/50 text-white hover:border-[#E8C14B]"
                      >
                        DEF 70/100
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllocOffense(85)}
                        className="px-2 py-0.5 bg-[#4A325A] border border-white/50 text-[#E8C14B] hover:border-[#E8C14B]"
                      >
                        BALANCED 85/85
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllocOffense(100)}
                        className="px-2 py-0.5 bg-[#4A325A] border border-white/50 text-white hover:border-[#E8C14B]"
                      >
                        OFF 100/70
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                      <select
                        value={leagueDifficulty}
                        onChange={(e) =>
                          setLeagueDifficulty(e.target.value as LeagueDifficulty)
                        }
                        className="w-full bg-[#2E1A39] border-2 border-[#E8C14B] px-2.5 py-2 text-[8px] text-[#E8C14B]"
                      >
                        {LEAGUE_DIFFICULTY_OPTIONS.map((diff) => (
                          <option key={diff} value={diff}>
                            {diff.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[7px] text-white/70">DIVISIONS</span>
                      <select
                        value={leagueDivisionCount}
                        onChange={(e) => setLeagueDivisionCount(Number(e.target.value))}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-white"
                      >
                        <option value={1}>1 DIVISION</option>
                        <option value={2}>2 DIVISIONS</option>
                        <option value={4}>4 DIVISIONS</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[7px] text-white/70">SEASON WEEKS</span>
                      <select
                        value={leagueSeasonLength}
                        onChange={(e) => setLeagueSeasonLength(Number(e.target.value))}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-white"
                      >
                        {LEAGUE_SEASON_LENGTH_OPTIONS.map((wk) => (
                          <option key={wk} value={wk}>
                            {wk} WEEKS
                          </option>
                        ))}
                      </select>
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
                    <span>
                      PRE-ADD {Math.min(3, Math.max(0, leagueSize - 1))} CPU FILLERS (REPLACED AS
                      PLAYERS JOIN)
                    </span>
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
                    {allowDrafts || allowTrades || allowFreeAgency
                      ? `EVERY PLAYER PLAYS ON ${leagueDifficulty.toUpperCase()}. TEAMS START EVEN (85/85) AND GROW THROUGH FRONT OFFICE MOVES.`
                      : `EVERY PLAYER PLAYS ON ${leagueDifficulty.toUpperCase()} WITH EVEN TEAMS (7/7 PARITY).`}{' '}
                    ADMIN CONTROLS SIZE, DIVISIONS, RULES &amp; KICKS OUTSIDE ACTIVE SEASONS.
                  </div>

                  <button
                    type="submit"
                    className="rb-pixel-btn w-full py-3 bg-[#39B44A] text-[#E8C14B] text-[9px]"
                  >
                    CREATE LEAGUE ▶
                  </button>
                </form>

                {/* Join, Public Browser & Your Leagues List */}
                <div className="lg:col-span-6 space-y-4">
                  <WireBox title="JOIN BY INVITE CODE (PRIVATE OR PUBLIC)" stageBg="#4A325A">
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
                        onClick={() => void handleJoinLeague(leagueCodeInput)}
                        className="rb-pixel-btn px-4 py-2 bg-[#E8C14B] text-black text-[9px]"
                      >
                        JOIN
                      </button>
                    </div>
                  </WireBox>

                  {/* Public Leagues Browser */}
                  <div className="bg-[#2E1A39] border-2 border-white p-4 shadow-[3px_3px_0_#000] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] text-[#4ADE80]">
                        PUBLIC LEAGUES ({discoverablePublicLeagues.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => void refreshOnlineLeagues()}
                        className="rb-pixel-btn px-2.5 py-1 bg-[#4A325A] text-white text-[7px]"
                      >
                        {loadingPublic ? 'LOADING...' : 'REFRESH'}
                      </button>
                    </div>
                    {discoverablePublicLeagues.length === 0 ? (
                      <div className="text-[8px] text-white/70 py-3 text-center leading-relaxed">
                        {loadingPublic
                          ? 'CHECKING PUBLIC LEAGUES...'
                          : 'NO OPEN PUBLIC LEAGUES RIGHT NOW. CREATE ONE OR JOIN WITH A CODE.'}
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {discoverablePublicLeagues.map((lg) => {
                          const humans = getHumanLeagueMemberCount(lg);
                          const openSpots = Math.max(0, lg.maxMembers - humans);
                          const canJoinOpen = lg.status === 'FILLING' && openSpots > 0;
                          return (
                            <div
                              key={lg.code}
                              className="border-2 border-white/40 bg-[#4A325A]/50 p-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[9px] text-[#E8C14B] truncate">
                                    {lg.name.toUpperCase()}
                                  </span>
                                  <span className="text-[6px] px-1 py-0.5 border border-[#F97316] text-[#F97316]">
                                    {lg.difficulty.toUpperCase()}
                                  </span>
                                  <span className="text-[6px] px-1 py-0.5 border border-[#38BDF8] text-[#38BDF8]">
                                    EVEN
                                  </span>
                                </div>
                                <div className="text-[7px] text-white/80 mt-1">
                                  {eraLabelShort(lg.era)} · {lg.status} · {humans}/{lg.maxMembers}{' '}
                                  PLAYERS · {openSpots} OPEN
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!canJoinOpen}
                                onClick={() => void handleJoinLeague(lg.code, lg)}
                                className={`rb-pixel-btn px-3 py-1.5 text-[8px] shrink-0 ${
                                  canJoinOpen
                                    ? 'bg-[#39B44A] text-[#E8C14B]'
                                    : 'bg-[#2E1A39] text-white/45 cursor-not-allowed'
                                }`}
                              >
                                {canJoinOpen ? 'JOIN' : lg.status === 'FILLING' ? 'FULL' : lg.status}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="bg-[#2E1A39] border-2 border-white p-4 shadow-[3px_3px_0_#000] space-y-2.5">
                    <div className="text-[9px] text-[#E8C14B]">
                      YOUR LEAGUES ({leagues.length})
                    </div>
                    {leagues.length === 0 ? (
                      <div className="text-[8px] text-white/70 py-4 text-center leading-relaxed">
                        NO LEAGUES YET. CREATE ONE ON THE LEFT OR JOIN ONE ABOVE.
                      </div>
                    ) : (
                      leagues.map((lg) => {
                        const mine = lg.members.find((m) => isMyMemberId(m.accountId));
                        const myT = mine ? getTeamById(mine.snapshot.teamId) : null;
                        const humans = getHumanLeagueMemberCount(lg);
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
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[9px] text-[#E8C14B] truncate">
                                    {lg.name.toUpperCase()}
                                  </span>
                                  <span className="text-[6px] px-1 py-0.5 border border-white/40 text-white/80">
                                    {lg.isPublic ? 'PUBLIC' : 'PRIVATE'}
                                  </span>
                                </div>
                                <div className="text-[7px] text-white/75 mt-0.5">
                                  {eraLabelShort(lg.era)} · {lg.difficulty.toUpperCase()} ·{' '}
                                  {lg.status === 'FILLING'
                                    ? `FILLING ${humans}/${lg.maxMembers}`
                                    : lg.status === 'OFFSEASON'
                                      ? 'OFFSEASON'
                                      : `S${lg.season} WK ${lg.currentWeek}/${lg.seasonLengthWeeks}`}
                                </div>
                              </div>
                            </div>
                            <span className="text-[8px] text-white tabular-nums shrink-0">
                              {lg.status === 'FILLING'
                                ? 'WAIT'
                                : mine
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
                        <span
                          className={`text-[7px] px-1.5 py-0.5 border ${
                            activeLeague.isPublic
                              ? 'border-[#4ADE80] text-[#4ADE80]'
                              : 'border-[#E8C14B] text-[#E8C14B]'
                          }`}
                        >
                          {activeLeague.isPublic ? 'PUBLIC' : 'PRIVATE'}
                        </span>
                        <span className="text-[7px] px-1.5 py-0.5 border border-[#F97316] text-[#F97316]">
                          {activeLeague.difficulty.toUpperCase()}
                        </span>
                        <span className="text-[7px] px-1.5 py-0.5 border border-[#38BDF8] text-[#38BDF8]">
                          EVEN TEAMS
                        </span>
                        <span className="text-[7px] px-1.5 py-0.5 border border-white/50 text-white/85">
                          {activeLeague.status === 'FILLING'
                            ? 'FILLING'
                            : activeLeague.status === 'OFFSEASON'
                              ? 'OFFSEASON'
                              : `S${activeLeague.season} WK ${activeLeague.currentWeek}/${activeLeague.seasonLengthWeeks}`}
                        </span>
                        <span
                          className={`text-[7px] px-1.5 py-0.5 border ${
                            isLeagueRanked(activeLeague)
                              ? 'border-[#4ADE80] text-[#4ADE80]'
                              : 'border-[#E8C14B] text-[#E8C14B]'
                          }`}
                        >
                          {isLeagueRanked(activeLeague)
                            ? `RANKED (${activeHumanCount} HUMANS)`
                            : 'UNRANKED · NO CPU ELO'}
                        </span>
                      </div>
                      <div className="text-[8px] text-white/85 mt-1 flex flex-wrap items-center gap-2">
                        <span>
                          CODE: <span className="text-[#E8C14B]">{activeLeague.code}</span>
                        </span>
                        {(isActiveAdmin || activeMyMember) && (
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(activeLeague.code);
                              setNotice(`COPIED INVITE CODE ${activeLeague.code}.`);
                            }}
                            className="text-[7px] px-1.5 py-0.5 bg-[#4A325A] border border-white/40 text-white hover:border-white"
                          >
                            COPY
                          </button>
                        )}
                        <span>
                          · {activeHumanCount}/{activeLeague.maxMembers} PLAYERS
                          {activeCpuCount > 0 ? ` (+${activeCpuCount} CPU FILLER)` : ''}
                        </span>
                        {activeLeague.status === 'ACTIVE' && (
                          <span>
                            · {activeLeague.windowHours}H (
                            {formatRemainingWindow(activeLeague.weekWindowEndsAt)})
                          </span>
                        )}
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
                    {!activeMyMember && activeLeague.status === 'FILLING' ? (
                      <button
                        type="button"
                        onClick={() => void handleJoinLeague(activeLeague.code, activeLeague)}
                        className="rb-pixel-btn px-4 py-3 bg-[#E8C14B] text-black text-[9px]"
                      >
                        JOIN LEAGUE ▶
                      </button>
                    ) : activeLeague.status === 'ACTIVE' &&
                      activeMyMatchup &&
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
                    ) : activeLeague.status === 'ACTIVE' &&
                      mySubmittedScore &&
                      activeMyMatchup &&
                      !activeMyMatchup.winnerId ? (
                      <div className="bg-[#4A325A] border-2 border-[#E8C14B] px-3.5 py-2 text-[8px] text-[#E8C14B]">
                        WAITING FOR OPP (DIFF {formatDiff(mySubmittedDiff)})
                      </div>
                    ) : isActiveAdmin && activeLeague.status !== 'ACTIVE' ? (
                      <button
                        type="button"
                        onClick={() => setLeagueSubTab('ADMIN')}
                        className="rb-pixel-btn px-4 py-2.5 bg-[#E8C14B] text-black text-[8px]"
                      >
                        ADMIN PANEL ⚙
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Filling Stage Progress Banner */}
                {activeLeague.status === 'FILLING' && (
                  <div className="bg-[#2E1A39] border-2 border-[#38BDF8] shadow-[3px_3px_0_#000] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-[#38BDF8]">
                        FILLING STAGE — {activeHumanCount}/{activeLeague.maxMembers} PLAYERS JOINED
                      </span>
                      <span className="text-[7px] text-white/75">
                        {activeLeague.isPublic
                          ? 'LISTED IN PUBLIC BROWSER'
                          : `PRIVATE · INVITE CODE: ${activeLeague.code}`}
                      </span>
                    </div>
                    <div className="w-full h-3 bg-[#4A325A] border border-white/50">
                      <div
                        className="h-full bg-[#39B44A] transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((activeHumanCount / Math.max(1, activeLeague.maxMembers)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="text-[8px] text-white/80 leading-relaxed">
                      WINDOW TIMERS ARE PAUSED DURING FILLING.{' '}
                      {activeCpuCount > 0
                        ? `${activeCpuCount} CPU FILLER TEAM(S) WILL BE REPLACED AS PLAYERS JOIN.`
                        : 'SEASON AUTO-STARTS WHEN FULL, OR ADMIN CAN START WITH CPU FILLERS.'}
                    </div>
                    {isActiveAdmin && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleAddCpuTeam(activeLeague)}
                          className="rb-pixel-btn px-3 py-2 bg-[#4A325A] text-[#E8C14B] text-[8px]"
                        >
                          + CPU FILLER
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartSeason(activeLeague, false)}
                          className="rb-pixel-btn px-3 py-2 bg-[#39B44A] text-[#E8C14B] text-[8px]"
                        >
                          START SEASON ▶
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartSeason(activeLeague, true)}
                          className="rb-pixel-btn px-3 py-2 bg-[#E8C14B] text-black text-[8px]"
                        >
                          FILL WITH CPU &amp; START
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeagueSubTab('ADMIN')}
                          className="rb-pixel-btn px-3 py-2 bg-[#2E1A39] text-white text-[8px]"
                        >
                          ADMIN SETTINGS
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Offseason Champion Banner */}
                {activeLeague.status === 'OFFSEASON' && (
                  <div className="bg-[#2E1A39] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[10px] text-[#E8C14B]">
                        SEASON {activeLeague.season} COMPLETE — OFFSEASON
                      </div>
                      <div className="text-[8px] text-white/85 mt-1">
                        CHAMPION:{' '}
                        <span className="text-[#4ADE80]">
                          {(activeLeague.lastChampionHandle || activeStandings[0]?.handle || 'TBD').toUpperCase()}
                        </span>{' '}
                        · ADMIN CAN CHANGE SIZE, DIVISIONS, RULES &amp; KICK MEMBERS NOW.
                      </div>
                    </div>
                    {isActiveAdmin && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setLeagueSubTab('ADMIN')}
                          className="rb-pixel-btn px-3 py-2 bg-[#4A325A] text-[#E8C14B] text-[8px]"
                        >
                          MANAGE LEAGUE
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartSeason(activeLeague, false)}
                          className="rb-pixel-btn px-4 py-2 bg-[#39B44A] text-[#E8C14B] text-[8px]"
                        >
                          START SEASON {activeLeague.season + 1} ▶
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Current Matchup Card */}
                  <div className="lg:col-span-7 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
                    <div className="flex items-center justify-between border-b-2 border-white/25 pb-2">
                      <span className="text-[9px] text-[#E8C14B]">
                        {activeLeague.status === 'ACTIVE'
                          ? `WEEK ${activeLeague.currentWeek} MATCHUP`
                          : activeLeague.status === 'FILLING'
                            ? 'FILLING LOBBY'
                            : 'OFFSEASON RECAP'}
                      </span>
                      <span className="text-[7px] text-[#38BDF8]">
                        {activeLeague.difficulty.toUpperCase()} ·{' '}
                        {activeLeague.allowDrafts ||
                        activeLeague.allowTrades ||
                        activeLeague.allowFreeAgency
                          ? 'EVEN START · FO GROWTH'
                          : 'EVEN TEAMS'}{' '}
                        · POINT DIFF → PTS
                      </span>
                    </div>

                    {activeLeague.status !== 'ACTIVE' ? (
                      <div className="py-5 text-center space-y-2">
                        <div className="text-[8px] text-white/80">
                          {activeLeague.status === 'FILLING'
                            ? 'MATCHUPS GENERATE WHEN THE LEAGUE FILLS OR THE ADMIN STARTS THE SEASON.'
                            : `SEASON ${activeLeague.season} STANDINGS ARE FINAL.`}
                        </div>
                        <div className="text-[7px] text-[#E8C14B]">
                          {activeLeague.divisions.length} DIVISION(S) · {activeLeague.seasonLengthWeeks}{' '}
                          WEEK SEASON
                        </div>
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
                              ? 'CPU FILLER · NO ELO'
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

                    {/* Quick Controls */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const checked = resolveExpiredLeagueWindows(leagues);
                          setLeagues(checked.leagues);
                          if (checked.changed) saveLeagues(checked.leagues);
                          void refreshOnlineLeagues();
                          setNotice('LEAGUE SYNCED & WINDOWS CHECKED.');
                        }}
                        className="rb-pixel-btn px-3 py-2 bg-[#2E1A39] text-white text-[8px]"
                      >
                        REFRESH
                      </button>
                      <span className="text-[7px] text-white/65 ml-auto">
                        {activeLeague.status === 'ACTIVE'
                          ? 'ADMIN RULES LOCKED DURING SEASON'
                          : 'ADMIN CAN EDIT RULES OUTSIDE SEASON'}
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
                              isMyMemberId(m.accountId)
                                ? 'bg-[#4A325A] border-[#E8C14B]'
                                : 'bg-[#2E1A39] border-white/30'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[#E8C14B] w-4 shrink-0">{idx + 1}.</span>
                              <TeamLogo team={t} size="sm" className="shrink-0" />
                              <span className="truncate text-white">
                                {m.handle.toUpperCase()}
                                {isCpuMember(m) ? ' (CPU)' : ''}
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
                  persistLeagueUpdate(updated, false);
                  setNotice(msg);
                }}
              />
            ) : leagueSubTab === 'ADMIN' && isActiveAdmin ? (
              <div className="space-y-4">
                {adminLocked && (
                  <div className="bg-[#2E1A39] border-2 border-red-400 px-4 py-3 text-[8px] text-red-300 leading-relaxed">
                    LOCKED DURING ACTIVE SEASON (S{activeLeague.season} WK {activeLeague.currentWeek}/
                    {activeLeague.seasonLengthWeeks}). SIZE, DIVISIONS, RULES, CPU FILLERS &amp;
                    KICKS UNLOCK IN OFFSEASON.
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Rules & League Size */}
                  <div className="lg:col-span-6 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
                    <div className="flex items-center justify-between border-b-2 border-white/25 pb-2">
                      <span className="text-[9px] text-[#E8C14B]">RULES &amp; LEAGUE SIZE</span>
                      <span className="text-[7px] text-white/70">ADMIN ONLY</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={adminLocked}
                        onClick={() => setAdminIsPublic(true)}
                        className={`rb-pixel-btn py-2 text-[8px] ${
                          adminIsPublic ? 'bg-[#39B44A] text-[#E8C14B]' : 'bg-[#4A325A] text-white/75'
                        } ${adminLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        PUBLIC
                      </button>
                      <button
                        type="button"
                        disabled={adminLocked}
                        onClick={() => setAdminIsPublic(false)}
                        className={`rb-pixel-btn py-2 text-[8px] ${
                          !adminIsPublic ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white/75'
                        } ${adminLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        PRIVATE
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <label className="space-y-1">
                        <span className="text-[7px] text-white/70">MAX SIZE</span>
                        <select
                          disabled={adminLocked}
                          value={adminSize}
                          onChange={(e) => setAdminSize(clampLeagueSize(Number(e.target.value)))}
                          className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-[#E8C14B] disabled:opacity-50"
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
                        <select
                          disabled={adminLocked}
                          value={adminDifficulty}
                          onChange={(e) => setAdminDifficulty(e.target.value as LeagueDifficulty)}
                          className="w-full bg-[#2E1A39] border-2 border-[#E8C14B] px-2 py-2 text-[8px] text-[#E8C14B] disabled:opacity-50"
                        >
                          {LEAGUE_DIFFICULTY_OPTIONS.map((d) => (
                            <option key={d} value={d}>
                              {d.toUpperCase()}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[7px] text-white/70">WEEKS</span>
                        <select
                          disabled={adminLocked}
                          value={adminSeasonLen}
                          onChange={(e) => setAdminSeasonLen(Number(e.target.value))}
                          className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-white disabled:opacity-50"
                        >
                          {LEAGUE_SEASON_LENGTH_OPTIONS.map((wk) => (
                            <option key={wk} value={wk}>
                              {wk} WKS
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[7px] text-white/70">WINDOW</span>
                        <select
                          disabled={adminLocked}
                          value={adminWindowHours}
                          onChange={(e) =>
                            setAdminWindowHours(Number(e.target.value) === 24 ? 24 : 48)
                          }
                          className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-white disabled:opacity-50"
                        >
                          <option value={24}>24 HOURS</option>
                          <option value={48}>48 HOURS</option>
                        </select>
                      </label>
                      <label className="space-y-1 col-span-2">
                        <span className="text-[7px] text-white/70">STAKED ELO</span>
                        <input
                          disabled={adminLocked}
                          type="number"
                          min={0}
                          max={100}
                          value={adminStake}
                          onChange={(e) => setAdminStake(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[9px] text-[#4ADE80] disabled:opacity-50"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <label className="flex items-center justify-between gap-1 bg-[#4A325A] border border-white/50 px-2 py-1.5 text-[7px]">
                        <span>DRAFTS</span>
                        <input
                          disabled={adminLocked}
                          type="checkbox"
                          checked={adminAllowDrafts}
                          onChange={(e) => setAdminAllowDrafts(e.target.checked)}
                        />
                      </label>
                      <label className="flex items-center justify-between gap-1 bg-[#4A325A] border border-white/50 px-2 py-1.5 text-[7px]">
                        <span>TRADES</span>
                        <input
                          disabled={adminLocked}
                          type="checkbox"
                          checked={adminAllowTrades}
                          onChange={(e) => setAdminAllowTrades(e.target.checked)}
                        />
                      </label>
                      <label className="flex items-center justify-between gap-1 bg-[#4A325A] border border-white/50 px-2 py-1.5 text-[7px]">
                        <span>FA</span>
                        <input
                          disabled={adminLocked}
                          type="checkbox"
                          checked={adminAllowFA}
                          onChange={(e) => setAdminAllowFA(e.target.checked)}
                        />
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={adminLocked}
                      onClick={handleSaveAdminSettings}
                      className="rb-pixel-btn w-full py-2.5 bg-[#39B44A] text-[#E8C14B] text-[8px] disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      SAVE RULES &amp; SIZE
                    </button>

                    {/* Season Lifecycle & Delete */}
                    <div className="border-t-2 border-white/20 pt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={adminLocked}
                        onClick={() => handleStartSeason(activeLeague, false)}
                        className="rb-pixel-btn px-3 py-2 bg-[#E8C14B] text-black text-[8px] disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {activeLeague.status === 'OFFSEASON'
                          ? `START S${activeLeague.season + 1} ▶`
                          : 'START SEASON ▶'}
                      </button>
                      <button
                        type="button"
                        disabled={adminLocked}
                        onClick={() => handleStartSeason(activeLeague, true)}
                        className="rb-pixel-btn px-3 py-2 bg-[#4A325A] text-[#38BDF8] text-[8px] disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        FILL CPU &amp; START
                      </button>
                      {confirmDeleteId === activeLeague.id ? (
                        <>
                          <button
                            type="button"
                            disabled={adminLocked}
                            onClick={() => handleDeleteLeague(activeLeague)}
                            className="rb-pixel-btn px-3 py-2 bg-red-600 text-white text-[8px]"
                          >
                            CONFIRM DELETE
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rb-pixel-btn px-3 py-2 bg-[#2E1A39] text-white text-[8px]"
                          >
                            CANCEL
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={adminLocked}
                          onClick={() => setConfirmDeleteId(activeLeague.id)}
                          className="rb-pixel-btn px-3 py-2 bg-red-900 text-red-200 text-[8px] ml-auto disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          DELETE LEAGUE
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Division Manager */}
                  <div className="lg:col-span-6 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/25 pb-2">
                      <span className="text-[9px] text-[#E8C14B]">DIVISIONS ({adminDivisions.length}/4)</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={adminLocked || adminDivisions.length >= 4}
                          onClick={() => {
                            const nextIdx = adminDivisions.length + 1;
                            setAdminDivisions((prev) => [
                              ...prev,
                              { id: `div_${Date.now().toString(36)}`, name: `DIV ${nextIdx}` },
                            ]);
                          }}
                          className="rb-pixel-btn px-2 py-1 bg-[#4A325A] text-white text-[7px] disabled:opacity-45"
                        >
                          + DIV
                        </button>
                        <button
                          type="button"
                          disabled={adminLocked}
                          onClick={handleAutoBalanceDivisions}
                          className="rb-pixel-btn px-2 py-1 bg-[#4A325A] text-[#38BDF8] text-[7px] disabled:opacity-45"
                        >
                          AUTO-BALANCE
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {adminDivisions.map((d, idx) => (
                        <div key={d.id} className="flex items-center gap-1.5">
                          <input
                            disabled={adminLocked}
                            type="text"
                            maxLength={20}
                            value={d.name}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              setAdminDivisions((prev) =>
                                prev.map((item) => (item.id === d.id ? { ...item, name: val } : item))
                              );
                            }}
                            className="flex-1 bg-[#4A325A] border border-white/60 px-2 py-1.5 text-[8px] text-white disabled:opacity-50"
                          />
                          {adminDivisions.length > 1 && (
                            <button
                              type="button"
                              disabled={adminLocked}
                              onClick={() => {
                                const fallbackId = adminDivisions.find((_, i) => i !== idx)?.id || 'div_1';
                                setAdminDivisions((prev) => prev.filter((item) => item.id !== d.id));
                                setAdminMemberDivMap((prev) => {
                                  const next = { ...prev };
                                  Object.keys(next).forEach((k) => {
                                    if (next[k] === d.id) next[k] = fallbackId;
                                  });
                                  return next;
                                });
                              }}
                              className="rb-pixel-btn px-2 py-1.5 bg-red-900 text-red-200 text-[7px] disabled:opacity-45"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={adminLocked}
                      onClick={handleSaveAdminDivisions}
                      className="rb-pixel-btn w-full py-2 bg-[#E8C14B] text-black text-[8px] disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      SAVE DIVISIONS
                    </button>

                    {/* CPU Fillers & Member Kick Manager */}
                    <div className="border-t-2 border-white/20 pt-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[8px] text-[#E8C14B]">
                          ROSTER ({activeLeague.members.length}/{activeLeague.maxMembers})
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={adminLocked || activeLeague.members.length >= activeLeague.maxMembers}
                            onClick={() => handleAddCpuTeam(activeLeague)}
                            className="rb-pixel-btn px-2 py-1 bg-[#4A325A] text-[#E8C14B] text-[7px] disabled:opacity-45"
                          >
                            + ADD CPU
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                        {activeLeague.members.map((m) => {
                          const isCreator = m.accountId === activeLeague.creatorId || isMyMemberId(m.accountId);
                          const cpu = isCpuMember(m);
                          return (
                            <div
                              key={m.accountId}
                              className="border border-white/30 bg-[#4A325A]/50 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[7px]"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-white truncate">{m.handle.toUpperCase()}</span>
                                {m.accountId === activeLeague.creatorId || (isActiveAdmin && isMyMemberId(m.accountId)) ? (
                                  <span className="px-1 py-0.5 border border-[#E8C14B] text-[#E8C14B] text-[6px]">
                                    ADMIN
                                  </span>
                                ) : cpu ? (
                                  <span className="px-1 py-0.5 border border-[#38BDF8] text-[#38BDF8] text-[6px]">
                                    CPU FILLER
                                  </span>
                                ) : null}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <select
                                  disabled={adminLocked}
                                  value={adminMemberDivMap[m.accountId] || adminDivisions[0]?.id || ''}
                                  onChange={(e) =>
                                    setAdminMemberDivMap((prev) => ({
                                      ...prev,
                                      [m.accountId]: e.target.value,
                                    }))
                                  }
                                  className="bg-[#2E1A39] border border-white/50 px-1.5 py-1 text-[7px] text-white disabled:opacity-50"
                                >
                                  {adminDivisions.map((d) => (
                                    <option key={d.id} value={d.id}>
                                      {d.name}
                                    </option>
                                  ))}
                                </select>
                                {!isCreator && (
                                  <button
                                    type="button"
                                    disabled={adminLocked}
                                    onClick={() =>
                                      cpu
                                        ? handleRemoveCpu(m.accountId, m.handle)
                                        : handleKickMember(m.accountId, m.handle)
                                    }
                                    className="rb-pixel-btn px-2 py-1 bg-red-900 text-red-200 text-[7px] disabled:opacity-45 disabled:cursor-not-allowed"
                                  >
                                    {cpu ? 'DEL' : 'KICK'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : leagueSubTab === 'STANDINGS' ? (
              <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3 overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-[#E8C14B]">
                      {activeLeague.name.toUpperCase()} · STANDINGS
                    </span>
                    <div className="text-[7px] text-white/70 mt-0.5">
                      SORTED: PTS → W → DIFF → PF · {activeLeague.difficulty.toUpperCase()} · EVEN TEAMS
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStandingsView('OVERALL')}
                      className={`rb-pixel-btn px-2.5 py-1.5 text-[7px] ${
                        standingsView === 'OVERALL'
                          ? 'bg-[#E8C14B] text-black'
                          : 'bg-[#4A325A] text-white'
                      }`}
                    >
                      OVERALL
                    </button>
                    <button
                      type="button"
                      onClick={() => setStandingsView('DIVISION')}
                      className={`rb-pixel-btn px-2.5 py-1.5 text-[7px] ${
                        standingsView === 'DIVISION'
                          ? 'bg-[#E8C14B] text-black'
                          : 'bg-[#4A325A] text-white'
                      }`}
                    >
                      BY DIVISION
                    </button>
                  </div>
                </div>

                {standingsView === 'DIVISION' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeLeague.divisions.map((div) => {
                      const divMembers = sortStandings(
                        activeLeague.members.filter((m) => m.divisionId === div.id)
                      );
                      return (
                        <div
                          key={div.id}
                          className="border-2 border-white/40 bg-[#4A325A]/30 p-3 space-y-2"
                        >
                          <div className="text-[9px] text-[#38BDF8] border-b border-white/25 pb-1">
                            {div.name} ({divMembers.length})
                          </div>
                          {divMembers.length === 0 ? (
                            <div className="text-[7px] text-white/60 py-2">NO TEAMS ASSIGNED.</div>
                          ) : (
                            divMembers.map((m, idx) => {
                              const t = getTeamById(m.snapshot.teamId);
                              const diff = getMemberDiff(m);
                              return (
                                <div
                                  key={m.accountId}
                                  className={`flex items-center justify-between gap-2 px-2 py-1.5 text-[8px] border ${
                                    isMyMemberId(m.accountId)
                                      ? 'bg-[#4A325A] border-[#E8C14B]'
                                      : 'bg-[#2E1A39] border-white/20'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[#E8C14B] w-4">{idx + 1}.</span>
                                    <TeamLogo team={t} size="sm" />
                                    <span className="truncate">
                                      {m.handle.toUpperCase()}
                                      {isCpuMember(m) ? ' (CPU)' : ''}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                                    <span>
                                      {m.wins}-{m.losses}
                                      {m.ties ? `-${m.ties}` : ''}
                                    </span>
                                    <span className={diff >= 0 ? 'text-[#4ADE80]' : 'text-red-400'}>
                                      {formatDiff(diff)}
                                    </span>
                                    <span className="text-[#E8C14B]">{m.points}</span>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <table className="w-full text-[8px] min-w-[540px]">
                    <thead>
                      <tr className="border-b-2 border-white/30 text-[#E8C14B]">
                        <th className="py-2 text-left w-8">RK</th>
                        <th className="py-2 text-left">TEAM</th>
                        <th className="py-2 text-left">DIV</th>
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
                        const divName =
                          activeLeague.divisions.find((d) => d.id === m.divisionId)?.name || '-';
                        return (
                          <tr
                            key={m.accountId}
                            className={`border-b border-white/15 ${
                              isMyMemberId(m.accountId) ? 'bg-[#4A325A]' : ''
                            }`}
                          >
                            <td className="py-2 text-[#E8C14B] tabular-nums">{idx + 1}</td>
                            <td className="py-2">
                              <div className="flex items-center gap-2">
                                <TeamLogo team={t} size="sm" />
                                <div>
                                  <div className="text-white">
                                    {t.name.toUpperCase()}
                                    {isCpuMember(m) ? (
                                      <span className="text-[#38BDF8] ml-1 text-[6px]">
                                        CPU FILLER
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="text-[7px] text-white/60">
                                    {m.handle.toUpperCase()}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2 text-[7px] text-white/75">{divName}</td>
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
                )}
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
                      {activeLeague.difficulty.toUpperCase()} · EVEN TEAMS · NO WEEK SIMMING
                    </span>
                  </div>
                  {activeCurGames.length === 0 ? (
                    <div className="text-[8px] text-white/70 py-4 text-center">
                      {activeLeague.status === 'FILLING'
                        ? 'LEAGUE IS FILLING. MATCHUPS GENERATE WHEN THE SEASON STARTS.'
                        : 'NO SCHEDULED MATCHUPS YET.'}
                    </div>
                  ) : (
                    activeCurGames.map((m) => {
                      const isMine = isMyMemberId(m.homeId) || isMyMemberId(m.awayId);
                      const hMem = activeLeague.members.find((mm) => mm.accountId === m.homeId);
                      const aMem = activeLeague.members.find((mm) => mm.accountId === m.awayId);
                      const hasCpu = isCpuMember(hMem) || isCpuMember(aMem);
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
                            {hasCpu && (
                              <span className="px-1.5 py-0.5 border border-[#38BDF8]/60 text-[#38BDF8] text-[6px]">
                                CPU FILLER · NO ELO
                              </span>
                            )}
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
                            ) : activeLeague.status === 'ACTIVE' &&
                              isMine &&
                              m.awayId !== 'BYE' &&
                              !mySubmittedScore ? (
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
                      {customTeams.length > 0 && (
                        <optgroup label="★ CUSTOM">
                          {customTeams.map((t) => (
                            <option key={t.id} value={t.id}>
                              ★ {t.shortName}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label={tourEra === 'HIGH_SCHOOL' ? 'HS' : tourEra === 'COLLEGE' ? 'CFB' : 'PRO'}>
                        {tourEraTeams.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.shortName}
                          </option>
                        ))}
                      </optgroup>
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

                {tourEvenTeams && (
                  <div className="bg-[#2E1A39] border-2 border-[#E8C14B]/70 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[7px]">
                      <span className="text-[#E8C14B]">EVEN WEIGHT SPLIT ({EVEN_TEAM_RATING_BUDGET} PTS)</span>
                      <span className="text-[#4ADE80] tabular-nums">
                        OFF {allocOffense} / DEF {allocDefense}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={70}
                      max={100}
                      step={5}
                      value={allocOffense}
                      onChange={(e) => setAllocOffense(Number(e.target.value))}
                      className="w-full accent-[#E8C14B]"
                    />
                  </div>
                )}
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
