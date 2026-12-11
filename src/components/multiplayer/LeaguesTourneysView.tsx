import React, { useMemo, useState } from 'react';
import { CareerSave, Position } from '../../types/career';
import { PlayerAccount } from '../../services/accountService';
import {
  advanceTournamentRound,
  AsyncWeeklyMatchup,
  buildDefaultMemberSnapshot,
  buildWeeklyLeagueMatchups,
  canCreateLeague,
  canJoinLeague,
  CustomLeague,
  generateTournament,
  joinTournament,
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
import { retroAudio } from '../../audio/retroAudio';

interface LeaguesTourneysViewProps {
  account: PlayerAccount;
  activeSave: CareerSave | null;
  onBack: () => void;
}

function formatRemainingWindow(endsAt: number): string {
  const diffMs = Math.max(0, endsAt - Date.now());
  const totalMins = Math.floor(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs <= 0 && mins <= 0) return 'CLOSING';
  return `${hrs}H ${mins}M`;
}

export const LeaguesTourneysView: React.FC<LeaguesTourneysViewProps> = ({
  account,
  activeSave,
  onBack,
}) => {
  const [tab, setTab] = useState<'LEAGUES' | 'TOURNEYS'>('LEAGUES');
  const [leagues, setLeagues] = useState<CustomLeague[]>(() => loadLeagues());
  const [tourneys, setTourneys] = useState<TournamentEntry[]>(() => loadTournaments());

  const [leagueName, setLeagueName] = useState('');
  const [leagueCodeInput, setLeagueCodeInput] = useState('');
  const [leagueStake, setLeagueStake] = useState(25);
  const [leagueWindowHours, setLeagueWindowHours] = useState<24 | 48>(48);
  const [notice, setNotice] = useState<string | null>(null);

  const [tourName, setTourName] = useState('Retro Bowl 16-Team Cup');
  const [tourFormat, setTourFormat] = useState<TournamentFormat>('SINGLE_ELIM');
  const [tourSize, setTourSize] = useState<number>(16);
  const [tourEra, setTourEra] = useState<'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'>('NFL');
  const [tourStake, setTourStake] = useState(50);
  const [tourEvenTeams, setTourEvenTeams] = useState<boolean>(false);
  const [tourViewMode, setTourViewMode] = useState<'BRACKET' | 'LIST'>('BRACKET');
  const [activeTourId, setActiveTourId] = useState<string | null>(
    () => loadTournaments()[0]?.id ?? null
  );

  const [playingTour, setPlayingTour] = useState<{
    tour: TournamentEntry;
    myTeamId: string;
    oppTeamId: string;
  } | null>(null);
  const [playingLeagueMatch, setPlayingLeagueMatch] = useState<{
    league: CustomLeague;
    matchup: AsyncWeeklyMatchup;
    oppTeamId: string;
    myTeamId: string;
  } | null>(null);
  const [liveSnapshot, setLiveSnapshot] = useState<RetroBowlSaveSnapshot | null>(null);
  const [playPos, setPlayPos] = useState<Position>(activeSave?.player.position ?? 'QB');

  const completedGamesCount =
    account.onlineWins + account.onlineLosses + (activeSave?.careerStats.games ?? 0);

  const activeTour = useMemo(
    () => tourneys.find((t) => t.id === activeTourId) ?? tourneys[0] ?? null,
    [tourneys, activeTourId]
  );

  const buildMySnapshot = () => {
    const teamId = activeSave?.teamId || account.favoriteTeamId || 'nfl_kc';
    const team = getTeamById(teamId);
    return buildDefaultMemberSnapshot({
      teamId,
      position: playPos,
      offenseRating: Math.round((team.offense || 6) * 10),
      defenseRating: Math.round((team.defense || 6) * 10),
    });
  };

  const handleCreateLeague = (e: React.FormEvent) => {
    e.preventDefault();
    const check = canCreateLeague(leagues, account.id, completedGamesCount);
    if (!check.ok) {
      retroAudio.play('error');
      setNotice((check.reason ?? 'CANNOT CREATE LEAGUE').toUpperCase());
      return;
    }
    const clean = leagueName.trim();
    if (clean.length < 3) {
      setNotice('LEAGUE NAME MUST BE 3+ CHARS.');
      return;
    }
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const created: CustomLeague = {
      id: `lg_${Date.now()}`,
      code,
      name: clean,
      creatorId: account.id,
      creatorHandle: account.username,
      era: tourEra,
      stakedElo: leagueStake,
      maxMembers: 16,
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
          points: 0,
          snapshot: buildMySnapshot(),
        },
      ],
      createdAt: Date.now(),
    };
    const next = [created, ...leagues];
    setLeagues(next);
    saveLeagues(next);
    setLeagueName('');
    setNotice(`CREATED "${created.name.toUpperCase()}" (${leagueWindowHours}H) · CODE: ${code}`);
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
      setNotice('INVITE CODE NOT FOUND.');
      return;
    }
    if (target.members.some((m) => m.accountId === account.id)) {
      setNotice('ALREADY A MEMBER OF THIS LEAGUE.');
      return;
    }
    const updated = leagues.map((l) => {
      if (l.id !== target.id) return l;
      const nextMembers = [
        ...l.members,
        {
          accountId: account.id,
          handle: account.username,
          elo: account.onlineElo,
          wins: 0,
          losses: 0,
          points: 0,
          snapshot: buildMySnapshot(),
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
    setNotice(`JOINED ${target.name.toUpperCase()}!`);
    retroAudio.play('success');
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
      position: myMember.snapshot.position || playPos,
      quarterLength: 2,
      opponentTendencies: {
        runRate: oppMember.snapshot.runRate,
        passAggression: oppMember.snapshot.passAggression,
        defAggression: oppMember.snapshot.defAggression,
      },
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
    retroAudio.play('success');
    setNotice(`${created.name.toUpperCase()} (${created.size}-TEAM BRACKET) CREATED!`);
  };

  const handlePlayBracketMatch = (tour: TournamentEntry) => {
    const pool = getTeamsForEra(tour.era);
    const myTeam = getTeamById(activeSave?.teamId || account.favoriteTeamId || pool[0]?.id || NFL_TEAMS[0].id);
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
      position: playPos,
      quarterLength: 2,
      evenTeams: Boolean(tour.evenTeams),
    });
    setLiveSnapshot(prep.snapshot);
    setPlayingTour({ tour, myTeamId: myTeam.id, oppTeamId: matchedOpp.id });
  };

  if (playingLeagueMatch && liveSnapshot) {
    const myTeam = getTeamById(playingLeagueMatch.myTeamId);
    const oppTeam = getTeamById(playingLeagueMatch.oppTeamId);
    const isHome = playingLeagueMatch.matchup.homeId === account.id;
    return (
      <RetroBowlEngineFrame
        era={playingLeagueMatch.league.era}
        title={`${playingLeagueMatch.league.name} · WK ${playingLeagueMatch.league.currentWeek}`}
        eraLabel={`ASYNC LEAGUE · W${playingLeagueMatch.league.currentWeek}`}
        myTeam={myTeam}
        oppTeam={oppTeam}
        isHome={isHome}
        uniformChoice={isHome ? 'home' : 'away'}
        playerName={account.username}
        jersey={activeSave?.player.jersey ?? 7}
        position={playPos}
        starRating={activeSave?.player.starRating ?? 4.0}
        quarterMinutes={2}
        weatherLabel="CLEAR"
        difficultyLabel="COMPETITIVE"
        quarterLengthLabel="2:00"
        customField={buildDefaultFieldConfig(isHome ? myTeam : oppTeam, 'SUN')}
        preferredNetwork="AUTO"
        onChangeNetwork={() => {}}
        initialSnapshot={liveSnapshot}
        onSyncCompletedMatch={(myScore, oppScore) => {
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
          setNotice(
            `WEEK ${playingLeagueMatch.league.currentWeek} RECORDED (${myScore}-${oppScore}).`
          );
          setPlayingLeagueMatch(null);
          setLiveSnapshot(null);
        }}
        onAbort={() => {
          setPlayingLeagueMatch(null);
          setLiveSnapshot(null);
        }}
      />
    );
  }

  if (playingTour && liveSnapshot) {
    const teamA = getTeamById(playingTour.myTeamId);
    const teamB = getTeamById(playingTour.oppTeamId);
    return (
      <RetroBowlEngineFrame
        era={playingTour.tour.era}
        title={`${playingTour.tour.name} · RD ${playingTour.tour.currentRound}`}
        eraLabel={`TOURNEY ${playingTour.tour.format}`}
        myTeam={teamA}
        oppTeam={teamB}
        isHome={true}
        uniformChoice="home"
        playerName={account.username}
        jersey={activeSave?.player.jersey ?? 7}
        position={playPos}
        starRating={activeSave?.player.starRating ?? 4.0}
        quarterMinutes={2}
        weatherLabel="CLEAR"
        difficultyLabel="HARD"
        quarterLengthLabel="2:00"
        customField={buildDefaultFieldConfig(teamA, 'SUN')}
        preferredNetwork="AUTO"
        onChangeNetwork={() => {}}
        initialSnapshot={liveSnapshot}
        onSyncCompletedMatch={(myScore, oppScore) => {
          const updated = advanceTournamentRound(playingTour.tour, account.username, {
            myScore,
            oppScore,
          });
          const nextList = tourneys.map((t) => (t.id === updated.id ? updated : t));
          setTourneys(nextList);
          saveTournaments(nextList);
          setPlayingTour(null);
          setLiveSnapshot(null);
        }}
        onAbort={() => {
          setPlayingTour(null);
          setLiveSnapshot(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#2C68FF] text-white p-4 sm:p-6 select-none">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="bg-[#05326E] border-2 border-white shadow-[-3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[9px] text-[#D2D20A]">ASYNC LEAGUES &amp; BRACKETS</div>
            <h1 className="text-sm sm:text-lg text-white rb-shadow mt-1.5">
              LEAGUES &amp; TOURNEYS (2-256)
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setTab('LEAGUES');
              }}
              className={`rb-pixel-btn px-3.5 py-2 text-[9px] ${
                tab === 'LEAGUES' ? 'bg-[#D2D20A] text-black' : 'bg-[#05326E] text-white'
              }`}
            >
              ASYNC LEAGUES
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setTab('TOURNEYS');
              }}
              className={`rb-pixel-btn px-3.5 py-2 text-[9px] ${
                tab === 'TOURNEYS' ? 'bg-[#D2D20A] text-black' : 'bg-[#05326E] text-white'
              }`}
            >
              TOURNAMENTS
            </button>
            <button
              type="button"
              onClick={onBack}
              className="rb-pixel-btn bg-[#05326E] text-white px-3.5 py-2 text-[9px]"
            >
              ◀ BACK
            </button>
          </div>
        </div>

        {notice && (
          <div className="bg-[#05326E] border-2 border-[#D2D20A] px-4 py-2.5 text-[9px] text-[#D2D20A]">
            {notice}
          </div>
        )}

        {tab === 'TOURNEYS' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleCreateTourney}
              className="lg:col-span-5 bg-[#05326E] border-2 border-white p-5 shadow-[-3px_3px_0_#000] space-y-4"
            >
              <div className="text-[10px] text-[#D2D20A]">CREATE BRACKET</div>
              <label className="block space-y-1.5">
                <span className="text-[8px] text-white/75">TOURNAMENT NAME</span>
                <input
                  type="text"
                  maxLength={32}
                  value={tourName}
                  onChange={(e) => setTourName(e.target.value)}
                  className="w-full bg-[#05326E] border-2 border-white px-3 py-2 text-[10px] text-white"
                />
              </label>

              <div>
                <span className="text-[8px] text-white/75 block mb-1.5">FORMAT</span>
                <div className="grid grid-cols-2 gap-1.5">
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
                        tourFormat === f.id ? 'bg-[#D2D20A] text-black' : 'bg-[#05326E] text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[8px] text-white/75">SIZE (2-256)</span>
                  <input
                    type="number"
                    min={2}
                    max={256}
                    value={tourSize}
                    onChange={(e) =>
                      setTourSize(Math.max(2, Math.min(256, Number(e.target.value) || 8)))
                    }
                    className="w-full bg-[#05326E] border-2 border-white px-3 py-2 text-[10px] text-[#D2D20A]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[8px] text-white/75">STAKED ELO</span>
                  <input
                    type="number"
                    min={0}
                    max={250}
                    step={5}
                    value={tourStake}
                    onChange={(e) => setTourStake(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-[#05326E] border-2 border-white px-3 py-2 text-[10px] text-[#4ADE80]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 min-w-0">
                <select
                  value={tourEra}
                  onChange={(e) => setTourEra(e.target.value as 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL')}
                  className="w-full max-w-full min-w-0 truncate bg-[#05326E] border-2 border-white px-2.5 py-2 text-[9px] text-white"
                >
                  <option value="HIGH_SCHOOL">HIGH SCHOOL</option>
                  <option value="COLLEGE">COLLEGE</option>
                  <option value="NFL">PRO</option>
                </select>
                <select
                  value={playPos}
                  onChange={(e) => setPlayPos(e.target.value as Position)}
                  className="w-full max-w-full min-w-0 truncate bg-[#05326E] border-2 border-white px-2.5 py-2 text-[9px] text-[#D2D20A]"
                >
                  {(
                    ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P', 'KR', 'PR'] as Position[]
                  ).map((p) => (
                    <option key={p} value={p}>
                      POS: {p}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center justify-between gap-2 bg-[#05326E] border-2 border-white px-3 py-2 text-[8px] cursor-pointer">
                <span className="text-white">EVEN TEAMS (7/7 PARITY)</span>
                <input
                  type="checkbox"
                  checked={tourEvenTeams}
                  onChange={(e) => setTourEvenTeams(e.target.checked)}
                />
              </label>

              <button
                type="submit"
                className="rb-pixel-btn w-full py-3 bg-[#39B44A] text-[#D2D20A] text-[9px]"
              >
                GENERATE BRACKET ({tourSize}) ▶
              </button>
            </form>

            <div className="lg:col-span-7 bg-[#05326E] border-2 border-white p-5 shadow-[-3px_3px_0_#000] space-y-4">
              {!activeTour ? (
                <div className="text-center py-12 text-[9px] text-white/75 leading-relaxed">
                  CREATE A TOURNAMENT BRACKET ON THE LEFT!
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/25 pb-3">
                    <div>
                      <div className="text-[10px] text-[#D2D20A] flex items-center gap-2">
                        <span>{activeTour.name.toUpperCase()}</span>
                        {activeTour.evenTeams && (
                          <span className="px-1.5 py-0.5 bg-[#05326E] border border-[#38BDF8] text-[#38BDF8] text-[7px]">
                            EVEN TEAMS
                          </span>
                        )}
                      </div>
                      <div className="text-[8px] text-white/80 mt-1">
                        {activeTour.participants.length}/{activeTour.size} · {activeTour.format} · RD{' '}
                        {activeTour.currentRound} · {activeTour.stakedElo} ELO
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTourViewMode(tourViewMode === 'BRACKET' ? 'LIST' : 'BRACKET')}
                        className="rb-pixel-btn px-2.5 py-2 bg-[#05326E] text-[#38BDF8] text-[8px]"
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
                              className="rb-pixel-btn px-3 py-2 bg-[#D2D20A] text-black text-[8px]"
                            >
                              JOIN
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handlePlayBracketMatch(activeTour)}
                            className="rb-pixel-btn px-3 py-2 bg-[#39B44A] text-[#D2D20A] text-[8px]"
                          >
                            PLAY MATCH ▶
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
                            className="rb-pixel-btn px-3 py-2 bg-[#2C68FF] text-white text-[8px]"
                          >
                            ADVANCE RD
                          </button>
                        </>
                      ) : (
                        <div className="px-3 py-1.5 bg-[#D2D20A] text-black border-2 border-white text-[9px]">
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
                                  <div className="bg-[#05326E] border-2 border-[#D2D20A] px-2 py-1 text-center text-[7px] text-[#D2D20A]">
                                    {getRoundTitle(rd)}
                                  </div>
                                  <div className="flex-1 flex flex-col justify-around gap-2">
                                    {rdMatches.length > 0
                                      ? rdMatches.slice(0, 8).map((m) => {
                                          const isUser =
                                            m.playerA === account.username || m.playerB === account.username;
                                          return (
                                            <div
                                              key={m.id}
                                              className={`bg-[#05326E] border-2 p-2 space-y-1 text-[7px] ${
                                                isUser ? 'border-[#D2D20A]' : 'border-white/50'
                                              }`}
                                            >
                                              <div
                                                className={`flex justify-between gap-1 ${
                                                  m.winner === m.playerA
                                                    ? 'text-[#4ADE80]'
                                                    : m.playerA === account.username
                                                      ? 'text-[#D2D20A]'
                                                      : 'text-white'
                                                }`}
                                              >
                                                <span className="truncate">{m.playerA.toUpperCase()}</span>
                                                <span className="tabular-nums">{m.scoreA ?? '-'}</span>
                                              </div>
                                              <div
                                                className={`flex justify-between gap-1 border-t border-white/15 pt-1 ${
                                                  m.winner === m.playerB
                                                    ? 'text-[#4ADE80]'
                                                    : m.playerB === account.username
                                                      ? 'text-[#D2D20A]'
                                                      : 'text-white'
                                                }`}
                                              >
                                                <span className="truncate">{m.playerB.toUpperCase()}</span>
                                                <span className="tabular-nums">{m.scoreB ?? '-'}</span>
                                              </div>
                                            </div>
                                          );
                                        })
                                      : Array.from({ length: Math.min(8, expectedSlots) }).map((_, sIdx) => (
                                          <div
                                            key={`tbd_${rd}_${sIdx}`}
                                            className="bg-[#05326E]/50 border border-dashed border-white/30 p-2 text-[7px] text-white/40 text-center"
                                          >
                                            TBD VS TBD
                                          </div>
                                        ))}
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
                            className="bg-[#05326E] border-2 border-white/40 px-3 py-2 flex items-center justify-between text-[8px]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[#D2D20A]">R{m.round}</span>
                              <span
                                className={
                                  m.winner === m.playerA ? 'text-[#4ADE80]' : 'text-white'
                                }
                              >
                                {m.playerA.toUpperCase()}
                              </span>
                              <span className="text-white/50">VS</span>
                              <span
                                className={
                                  m.winner === m.playerB ? 'text-[#4ADE80]' : 'text-white'
                                }
                              >
                                {m.playerB.toUpperCase()}
                              </span>
                            </div>
                            <span className="text-[#D2D20A] tabular-nums shrink-0">
                              {m.winner ? `${m.scoreA}-${m.scoreB}` : 'OPEN'}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-4">
              <form
                onSubmit={handleCreateLeague}
                className="bg-[#05326E] border-2 border-white p-5 shadow-[-3px_3px_0_#000] space-y-3"
              >
                <div className="text-[10px] text-[#D2D20A]">HOST ASYNC WEEKLY LEAGUE</div>
                <p className="text-[8px] text-white/80 leading-relaxed">
                  24H OR 48H MATCH WINDOWS. NO OFFLINE FORFEITS. MAX 1 CREATED / 3 JOINED.
                </p>
                <input
                  type="text"
                  maxLength={28}
                  placeholder="LEAGUE NAME..."
                  value={leagueName}
                  onChange={(e) => setLeagueName(e.target.value)}
                  className="w-full bg-[#05326E] border-2 border-white px-3 py-2 text-[9px] text-white"
                />
                <div className="grid grid-cols-2 gap-2 min-w-0">
                  <select
                    value={leagueWindowHours}
                    onChange={(e) => setLeagueWindowHours(Number(e.target.value) === 24 ? 24 : 48)}
                    className="w-full max-w-full min-w-0 truncate bg-[#05326E] border-2 border-white px-2.5 py-2 text-[8px] text-white"
                  >
                    <option value={24}>24H WINDOW</option>
                    <option value={48}>48H WINDOW</option>
                  </select>
                  <select
                    value={playPos}
                    onChange={(e) => setPlayPos(e.target.value as Position)}
                    className="w-full max-w-full min-w-0 truncate bg-[#05326E] border-2 border-white px-2.5 py-2 text-[8px] text-[#D2D20A]"
                  >
                    {(
                      ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P', 'KR', 'PR'] as Position[]
                    ).map((p) => (
                      <option key={p} value={p}>
                        POS: {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={leagueStake}
                    onChange={(e) => setLeagueStake(Math.max(0, Number(e.target.value) || 0))}
                    className="w-24 bg-[#05326E] border-2 border-white px-3 py-2 text-[9px] text-[#D2D20A]"
                    title="Staked ELO per match"
                  />
                  <button
                    type="submit"
                    className="rb-pixel-btn flex-1 py-2.5 bg-[#39B44A] text-white text-[9px]"
                  >
                    CREATE LEAGUE
                  </button>
                </div>
              </form>

              <WireBox title="JOIN BY INVITE CODE" stageBg="#2C68FF">
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    maxLength={8}
                    placeholder="INVITE CODE"
                    value={leagueCodeInput}
                    onChange={(e) => setLeagueCodeInput(e.target.value.toUpperCase())}
                    className="flex-1 bg-[#05326E] border-2 border-white px-3 py-2 text-[10px] text-white uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => handleJoinLeague(leagueCodeInput)}
                    className="rb-pixel-btn px-4 py-2 bg-[#D2D20A] text-black text-[9px]"
                  >
                    JOIN
                  </button>
                </div>
              </WireBox>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {leagues.length === 0 ? (
                <div className="bg-[#05326E] border-2 border-white p-8 text-center text-[9px] text-white/80 leading-relaxed">
                  NO ACTIVE CUSTOM LEAGUES YET — CREATE ONE OR ENTER AN INVITE CODE!
                </div>
              ) : (
                leagues.map((lg) => {
                  const myCurMatchup = lg.weeklyMatchups.find(
                    (m) =>
                      m.week === lg.currentWeek &&
                      !m.winnerId &&
                      (m.homeId === account.id || m.awayId === account.id)
                  );
                  const isMember = lg.members.some((m) => m.accountId === account.id);
                  return (
                    <div
                      key={lg.id}
                      className="bg-[#05326E] border-2 border-white p-4 shadow-[-3px_3px_0_#000] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/25 pb-2">
                        <div>
                          <div className="text-[10px] text-[#D2D20A]">{lg.name.toUpperCase()}</div>
                          <div className="text-[8px] text-white/80 mt-1">
                            CODE: {lg.code} · WK {lg.currentWeek} · {lg.windowHours}H (
                            {formatRemainingWindow(lg.weekWindowEndsAt)}) · {lg.members.length}/
                            {lg.maxMembers}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {myCurMatchup && myCurMatchup.awayId !== 'BYE' && (
                            <button
                              type="button"
                              onClick={() => handlePlayLeagueMatch(lg, myCurMatchup)}
                              className="rb-pixel-btn px-3 py-1.5 bg-[#39B44A] text-[#D2D20A] text-[8px]"
                            >
                              PLAY WK {lg.currentWeek} ▶
                            </button>
                          )}
                          {!isMember && (
                            <button
                              type="button"
                              onClick={() => handleJoinLeague(lg.code)}
                              className="rb-pixel-btn px-3 py-1.5 bg-[#D2D20A] text-black text-[8px]"
                            >
                              JOIN
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const checked = resolveExpiredLeagueWindows(leagues);
                              setLeagues(checked.leagues);
                              if (checked.changed) saveLeagues(checked.leagues);
                            }}
                            className="rb-pixel-btn px-2.5 py-1.5 bg-[#05326E] text-white text-[8px]"
                          >
                            REFRESH
                          </button>
                        </div>
                      </div>

                      {lg.weeklyMatchups.filter((m) => m.week === lg.currentWeek).length > 0 && (
                        <div className="bg-[#05326E] border-2 border-white/30 p-2.5 space-y-1.5">
                          <div className="text-[8px] text-[#D2D20A]">
                            WK {lg.currentWeek} SCHEDULE
                          </div>
                          {lg.weeklyMatchups
                            .filter((m) => m.week === lg.currentWeek)
                            .map((m) => (
                              <div
                                key={m.id}
                                className="flex items-center justify-between text-[8px]"
                              >
                                <span className="text-white">
                                  {m.homeHandle.toUpperCase()}{' '}
                                  <span className="text-white/50">VS</span>{' '}
                                  {m.awayHandle.toUpperCase()}
                                </span>
                                <span className="text-[#D2D20A] tabular-nums">
                                  {m.winnerId
                                    ? `${m.homeScore ?? 0}-${m.awayScore ?? 0}`
                                    : 'OPEN'}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {[...lg.members]
                          .sort((a, b) => b.points - a.points || b.wins - a.wins)
                          .map((m) => (
                            <div
                              key={m.accountId}
                              className="bg-[#05326E] border border-white/30 px-2.5 py-1.5 flex items-center justify-between text-[8px]"
                            >
                              <span className="text-white truncate">
                                {m.handle.toUpperCase()} ({getTeamById(m.snapshot.teamId).shortName} ·{' '}
                                {m.snapshot.position})
                              </span>
                              <span className="text-[#D2D20A] tabular-nums shrink-0">
                                {m.wins}-{m.losses} ({m.points}P)
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
