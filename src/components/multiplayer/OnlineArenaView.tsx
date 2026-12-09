import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  MessageSquare,
  Plus,
  Search,
  Send,
  Shield,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { CareerSave, Position, WeatherType } from '../../types/career';
import { COLLEGE_TEAMS, HIGH_SCHOOL_TEAMS, NFL_TEAMS, getTeamById } from '../../data/teams';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { loadGlobalRetroSettings, toSaveDifficulty } from '../../engine/globalSettings';
import {
  getEloLeague,
  getLeagueBadgeColor,
  upsertMyRankingProfile,
} from '../../services/rankingsService';
import { PlayerAccount, recordOnlineEloToServer } from '../../services/accountService';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { TeamLogo } from '../shared/TeamLogo';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';

type ArenaEraTab = 'ALL' | 'NFL' | 'FBS' | 'FCS' | 'D2' | 'HS';

type TeamSide = 'MY' | 'OPP';
type MemberSide = TeamSide | 'SPECTATOR';
type TeamSizeFormat = '1v1' | '2v2' | '3v3' | '4v4' | '5v5';

interface GlobalOnlinePlayer {
  clientId: string;
  uid: string;
  name: string;
  elo: number;
  teamId: string;
  status: 'ONLINE' | 'SEARCHING' | 'IN_LOBBY' | 'LIVE';
  roomCode: string | null;
}

interface ServerRoomMember {
  clientId: string;
  uid?: string;
  name: string;
  elo: number;
  side: MemberSide;
  position?: Position;
}

interface ServerRoomChatMessage {
  id: string;
  senderName: string;
  side: MemberSide;
  position?: Position;
  text: string;
  ts: number;
  isSystem?: boolean;
}

interface ServerRoomRecord {
  code: string;
  name: string;
  isPublic: boolean;
  matchmakingOpen: boolean;
  mode: 'SOLO' | 'COOP';
  status: 'LOBBY' | 'LIVE' | 'FINAL';
  quarterLength: 2 | 2.5 | 3;
  teamAId: string;
  teamBId: string;
  evenTeams?: boolean;
  weather: WeatherType;
  hostClientId: string;
  myScore: number;
  oppScore: number;
  playSeed: number;
  latestPlay: string;
  members: ServerRoomMember[];
  chat: ServerRoomChatMessage[];
}

interface ServerRoomSummary {
  code: string;
  name: string;
  mode: 'SOLO' | 'COOP';
  matchmakingOpen: boolean;
  status: 'LOBBY' | 'LIVE' | 'FINAL';
  quarterLength: 2 | 2.5 | 3;
  teamAId: string;
  teamBId: string;
  evenTeams?: boolean;
  weather: WeatherType;
  teamACount: number;
  teamBCount: number;
  spectatorCount: number;
  myScore: number;
  oppScore: number;
  quarter: number;
}

interface OnlineArenaViewProps {
  activeSave: CareerSave | null;
  account?: PlayerAccount | null;
  replaysMode?: 'OFF' | 'BIG_PLAYS' | 'ALL';
  onAccountUpdated?: (account: PlayerAccount) => void;
  onOpenRankings: () => void;
  onGoCareerOrExhibition?: () => void;
}

const ALL_ARENA_POSITIONS: Position[] = [
  'QB',
  'RB',
  'WR',
  'TE',
  'OL',
  'DL',
  'LB',
  'CB',
  'S',
  'K',
];

export const OnlineArenaView: React.FC<OnlineArenaViewProps> = ({
  activeSave,
  account,
  replaysMode = 'BIG_PLAYS',
  onAccountUpdated,
  onOpenRankings,
  onGoCareerOrExhibition,
}) => {
  const defaultName =
    account?.displayName ||
    account?.username ||
    (activeSave ? `${activeSave.player.firstName} ${activeSave.player.lastName}` : 'Player');
  const myElo = account?.onlineElo ?? 1000;
  const myUid = account?.id || '';

  const [playerName, setPlayerName] = useState(defaultName);
  const [selectedFormat, setSelectedFormat] = useState<TeamSizeFormat>('1v1');
  const [lockedPos, setLockedPos] = useState<Position>(() => {
    const pos = activeSave?.player.position ?? 'QB';
    return ALL_ARENA_POSITIONS.includes(pos) ? pos : 'QB';
  });
  const [teamAId, setTeamAId] = useState<string>(activeSave?.teamId || 'nfl_kc');
  const [teamBId, setTeamBId] = useState<string>('nfl_phi');
  const [teamAEraTab, setTeamAEraTab] = useState<ArenaEraTab>('ALL');
  const [teamBEraTab, setTeamBEraTab] = useState<ArenaEraTab>('ALL');
  const [evenTeams, setEvenTeams] = useState<boolean>(false);
  const [quarterLength, setQuarterLength] = useState<2 | 2.5 | 3>(2.5);
  const [isPrivateRoom, setIsPrivateRoom] = useState(false);
  const [roomNameInput, setRoomNameInput] = useState('RETRO BOWL ARENA');
  const [joinCodeInput, setJoinCodeInput] = useState('');

  const [wsConnected, setWsConnected] = useState(false);
  const [serverClientId, setServerClientId] = useState<string | null>(null);
  const [onlinePlayers, setOnlinePlayers] = useState<GlobalOnlinePlayer[]>([]);
  const [publicRooms, setPublicRooms] = useState<ServerRoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<ServerRoomRecord | null>(null);

  const [isSearching, setIsSearching] = useState(false);
  const [queueSize, setQueueSize] = useState(0);
  const [noOpponentModal, setNoOpponentModal] = useState(false);
  const [liveSnapshot, setLiveSnapshot] = useState<RetroBowlSaveSnapshot | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [eloBanner, setEloBanner] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const searchTimeoutRef = useRef<number | null>(null);

  const isDistinctMember = useCallback(
    (m: { clientId: string; uid?: string }) => {
      if (!m) return false;
      if (serverClientId && m.clientId === serverClientId) return false;
      if (myUid && m.uid && m.uid === myUid) return false;
      return true;
    },
    [myUid, serverClientId]
  );

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    let closedByUnmount = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (closedByUnmount) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            type: 'hello',
            name: playerName.trim() || 'Player',
            uid: myUid || undefined,
            elo: myElo,
            teamId: teamAId,
          })
        );
      };

      ws.onmessage = (event) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(event.data || '{}')) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = data.type;
        if (type === 'welcome') {
          if (typeof data.clientId === 'string') setServerClientId(data.clientId);
          if (Array.isArray(data.rooms)) setPublicRooms(data.rooms as ServerRoomSummary[]);
          if (Array.isArray(data.players)) setOnlinePlayers(data.players as GlobalOnlinePlayer[]);
        } else if (type === 'presence:update') {
          if (Array.isArray(data.players)) setOnlinePlayers(data.players as GlobalOnlinePlayer[]);
        } else if (type === 'rooms:list') {
          if (Array.isArray(data.rooms)) setPublicRooms(data.rooms as ServerRoomSummary[]);
        } else if (type === 'room:state') {
          const room = data.room as ServerRoomRecord | undefined;
          if (room) {
            setActiveRoom(room);
            if (room.status === 'LIVE' && !liveSnapshot) {
              const globalDiff = toSaveDifficulty(loadGlobalRetroSettings().difficulty);
              const prep = prepareRetroBowlExhibitionMatch({
                teamAId: room.teamAId,
                teamBId: room.teamBId,
                position: lockedPos,
                quarterLength: room.quarterLength,
                difficulty: globalDiff,
                controlMode: 'TEAM_USER',
                playBothSides: true,
                evenTeams: Boolean(room.evenTeams),
                replaysMode,
              });
              setLiveSnapshot(prep.snapshot);
            }
          }
        } else if (type === 'room:chat' && data.message) {
          const msg = data.message as ServerRoomChatMessage;
          setActiveRoom((prev) =>
            prev ? { ...prev, chat: [...prev.chat, msg].slice(-80) } : prev
          );
        } else if (type === 'room:left') {
          setActiveRoom(null);
          setLiveSnapshot(null);
        } else if (type === 'room:error' && typeof data.error === 'string') {
          setEloBanner(data.error.toUpperCase());
        } else if (type === 'matchmake:searching') {
          setIsSearching(true);
          setQueueSize(typeof data.queueSize === 'number' ? data.queueSize : 1);
        } else if (type === 'matchmake:matched') {
          if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
          setIsSearching(false);
          setNoOpponentModal(false);
        } else if (type === 'matchmake:cancelled') {
          if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
          setIsSearching(false);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByUnmount) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();
    return () => {
      closedByUnmount = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
      try {
        wsRef.current?.close();
      } catch {
        // Ignore close
      }
    };
    // Connect once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-announce handle/team when player updates profile or switches teams
  useEffect(() => {
    if (!wsConnected) return;
    sendWs({
      type: 'hello',
      name: playerName.trim() || 'Player',
      uid: myUid || undefined,
      elo: myElo,
      teamId: teamAId,
    });
  }, [wsConnected, playerName, myUid, myElo, teamAId, sendWs]);

  const distinctOnlinePlayers = useMemo(
    () => onlinePlayers.filter((p) => isDistinctMember(p)),
    [onlinePlayers, isDistinctMember]
  );

  const createHostedRoom = (privateFlag: boolean, title?: string) => {
    setEloBanner(null);
    setNoOpponentModal(false);
    sendWs({
      type: 'room:create',
      playerName: playerName.trim() || 'Player',
      uid: myUid || undefined,
      elo: myElo,
      mode: selectedFormat === '1v1' ? 'SOLO' : 'COOP',
      isPublic: !privateFlag,
      matchmakingOpen: !privateFlag,
      quarterLength,
      teamAId,
      teamBId: teamBId === teamAId ? 'nfl_dal' : teamBId,
      evenTeams,
      weather: 'SUN',
      position: lockedPos,
      roomName: (title || roomNameInput).trim() || `${selectedFormat} ARENA`,
    });
  };

  const handleQuickMatchmake = () => {
    setEloBanner(null);
    setNoOpponentModal(false);
    setIsSearching(true);
    sendWs({
      type: 'matchmake:find',
      playerName: playerName.trim() || 'Player',
      uid: myUid || undefined,
      elo: myElo,
      preferredMode: selectedFormat === '1v1' ? 'SOLO' : 'COOP',
      preferredPosition: lockedPos,
    });
    if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = window.setTimeout(() => {
      setIsSearching((searching) => {
        if (searching) {
          sendWs({ type: 'matchmake:cancel' });
          setNoOpponentModal(true);
        }
        return false;
      });
    }, 6500);
  };

  const handleCancelSearch = () => {
    if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
    setIsSearching(false);
    sendWs({ type: 'matchmake:cancel' });
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    createHostedRoom(isPrivateRoom, roomNameInput);
  };

  const handleJoinRoom = (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) return;
    setEloBanner(null);
    sendWs({
      type: 'room:join',
      code: clean,
      playerName: playerName.trim() || 'Player',
      uid: myUid || undefined,
      elo: myElo,
      side: 'OPP',
      position: lockedPos,
    });
  };

  const handleLaunchRoomMatch = () => {
    if (!activeRoom) return;
    const distinctOpponents = activeRoom.members.filter((m) => isDistinctMember(m));
    if (distinctOpponents.length === 0) {
      setNoOpponentModal(true);
      return;
    }
    const globalDiff = toSaveDifficulty(loadGlobalRetroSettings().difficulty);
    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: activeRoom.teamAId,
      teamBId: activeRoom.teamBId,
      position: lockedPos,
      quarterLength: activeRoom.quarterLength,
      difficulty: globalDiff,
      controlMode: 'TEAM_USER',
      playBothSides: true,
      evenTeams: Boolean(activeRoom.evenTeams),
      replaysMode,
    });
    sendWs({ type: 'room:start' });
    setLiveSnapshot(prep.snapshot);
  };

  const handleSyncOnlineMatch = async (myScore: number, oppScore: number) => {
    if (!activeRoom) return;
    const oppMembers = activeRoom.members.filter((m) => m.side === 'OPP');
    const oppElo =
      oppMembers.length > 0
        ? Math.round(oppMembers.reduce((s, m) => s + m.elo, 0) / oppMembers.length)
        : 1050;
    const won = myScore > oppScore;
    const margin = Math.abs(myScore - oppScore);

    const res = await recordOnlineEloToServer({
      won,
      oppElo,
      margin,
      favoriteTeamId: activeRoom.teamAId,
    });
    if (res) {
      onAccountUpdated?.(res.account);
      setEloBanner(
        `${won ? 'VICTORY' : 'FINAL'} (${myScore}-${oppScore}) · ELO ${res.eloDelta >= 0 ? '+' : ''}${res.eloDelta} (NOW ${res.account.onlineElo} · ${res.account.onlineLeague})`
      );
    } else if (account) {
      await upsertMyRankingProfile({
        uid: account.id,
        displayName: account.displayName,
        region: account.region,
        countryCode: account.countryCode,
        save: activeSave,
        onlineEloDelta: { won, oppElo, margin },
      });
    }

    sendWs({
      type: 'room:play_outcome',
      playSeed: activeRoom.playSeed,
      myScore,
      oppScore,
      isGameOver: true,
      latestPlay: `FINAL: ${getTeamById(activeRoom.teamAId).shortName} ${myScore} - ${oppScore} ${getTeamById(activeRoom.teamBId).shortName}`,
    });
    setLiveSnapshot(null);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !chatInput.trim()) return;
    sendWs({ type: 'room:chat', text: chatInput.trim().slice(0, 200) });
    setChatInput('');
  };

  const handleLeaveRoom = () => {
    sendWs({ type: 'room:leave' });
    setActiveRoom(null);
    setLiveSnapshot(null);
  };

  if (activeRoom && activeRoom.status === 'LIVE' && liveSnapshot) {
    const teamA = getTeamById(activeRoom.teamAId);
    const teamB = getTeamById(activeRoom.teamBId);
    return (
      <RetroBowlEngineFrame
        era={teamA.era}
        title={`ONLINE ARENA (${activeRoom.code})`}
        eraLabel={`ONLINE ${activeRoom.mode}`}
        myTeam={teamA}
        oppTeam={teamB}
        isHome={true}
        uniformChoice="home"
        playBothSides={true}
        replaysMode={replaysMode}
        playerName={playerName}
        jersey={activeSave?.player.jersey ?? 7}
        position={lockedPos}
        starRating={activeSave?.player.starRating ?? 3.5}
        quarterMinutes={activeRoom.quarterLength}
        weatherLabel={activeRoom.weather}
        difficultyLabel="COMPETITIVE"
        quarterLengthLabel={
          activeRoom.quarterLength === 2.5 ? '2:30' : `${activeRoom.quarterLength}:00`
        }
        customField={buildDefaultFieldConfig(teamA, activeRoom.weather)}
        preferredNetwork="AUTO"
        onChangeNetwork={() => {}}
        initialSnapshot={liveSnapshot}
        onSyncCompletedMatch={(myScore, oppScore) => void handleSyncOnlineMatch(myScore, oppScore)}
        onAbort={() => {
          sendWs({ type: 'room:rematch' });
          setLiveSnapshot(null);
        }}
      />
    );
  }

  const noOpponentDialog = noOpponentModal && (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="rb-wire-box bg-[#062B66] max-w-md w-full p-5 space-y-4">
        <div className="text-[11px] text-[#E8C14B] leading-relaxed text-center">
          WAITING FOR ANOTHER GLOBAL PLAYER
        </div>
        <p className="text-[8px] text-white/80 leading-relaxed text-center">
          NO OTHER DISTINCT LIVE PLAYER WAS FOUND IN QUEUE RIGHT NOW ({distinctOnlinePlayers.length} OTHER ONLINE). HOST AN OPEN LOBBY FOR OTHERS TO JOIN OR PLAY CAREER / EXHIBITION!
        </p>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={handleQuickMatchmake}
            className="rb-pixel-btn bg-[#E8C14B] text-black py-2.5 text-[9px]"
          >
            SCAN AGAIN
          </button>
          <button
            type="button"
            onClick={() => createHostedRoom(false, `${selectedFormat} OPEN LOBBY`)}
            className="rb-pixel-btn bg-[#2855FF] text-white py-2.5 text-[9px]"
          >
            HOST OPEN LOBBY
          </button>
          {onGoCareerOrExhibition && (
            <button
              type="button"
              onClick={() => {
                setNoOpponentModal(false);
                onGoCareerOrExhibition();
              }}
              className="rb-pixel-btn bg-[#16A34A] text-white py-2.5 text-[9px]"
            >
              CAREER / EXHIBITION
            </button>
          )}
          <button
            type="button"
            onClick={() => setNoOpponentModal(false)}
            className="rb-pixel-btn bg-[#0B1E3D] text-white py-2 text-[8px]"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );

  if (activeRoom) {
    const teamA = getTeamById(activeRoom.teamAId);
    const teamB = getTeamById(activeRoom.teamBId);
    const mySideMembers = activeRoom.members.filter((m) => m.side === 'MY');
    const oppSideMembers = activeRoom.members.filter((m) => m.side === 'OPP');
    const hasLiveOpponent = activeRoom.members.some((m) => isDistinctMember(m));
    const isHost = activeRoom.hostClientId === serverClientId;

    return (
      <div className="max-w-[1160px] mx-auto px-4 py-6 space-y-5">
        {noOpponentDialog}

        {eloBanner && (
          <div className="rb-wire-box bg-[#062B66] p-3 text-[9px] text-[#4ade80]">
            {eloBanner}
          </div>
        )}

        <div className="rb-wire-box bg-[#062B66] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TeamLogo team={teamA} size="sm" />
            <TeamLogo team={teamB} size="sm" />
            <div>
              <div className="text-[9px] text-[#E8C14B]">
                GLOBAL ONLINE LOBBY · {activeRoom.mode} · {teamA.shortName} VS {teamB.shortName}
                {activeRoom.evenTeams ? ' · EVEN TEAMS (7/7)' : ''}
              </div>
              <h1 className="text-xs sm:text-sm text-white mt-1">{activeRoom.name}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(activeRoom.code).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-2 text-[8px] flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#4ade80]" /> : <Copy className="w-3.5 h-3.5" />}
              CODE: {activeRoom.code}
            </button>
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="rb-pixel-btn bg-[#DC2626] text-white px-3 py-2 text-[8px] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              LEAVE ROOM
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rb-wire-box bg-[#062B66] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white pb-2">
              <span className="text-[9px] text-[#E8C14B]">
                SQUAD LINEUPS ({onlinePlayers.length} GLOBAL PLAYERS ONLINE)
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[8px] text-white">POS:</span>
                <select
                  value={lockedPos}
                  onChange={(e) => {
                    const p = e.target.value as Position;
                    setLockedPos(p);
                    const meMember = activeRoom.members.find((m) => m.clientId === serverClientId);
                    sendWs({
                      type: 'room:select_slot',
                      side: meMember?.side || 'MY',
                      position: p,
                    });
                  }}
                  className="bg-[#0B1E3D] border-2 border-white px-2 py-1 text-[9px] text-[#E8C14B]"
                >
                  {ALL_ARENA_POSITIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#0B1E3D] border-2 border-white p-3 space-y-2">
                <div className="text-[8px] text-[#E8C14B] flex items-center gap-2">
                  <TeamLogo team={teamA} size="xs" />
                  <span>HOME ({mySideMembers.length})</span>
                </div>
                {mySideMembers.map((m) => (
                  <div
                    key={m.clientId}
                    className="flex items-center justify-between text-[8px] border-b border-white/20 pb-1"
                  >
                    <span className="text-white truncate">
                      {m.name} {m.clientId === serverClientId ? '(YOU)' : ''}
                    </span>
                    <span className="text-[#4ade80]">
                      {m.position || 'QB'} · {m.elo}
                    </span>
                  </div>
                ))}
              </div>

              <div className="bg-[#0B1E3D] border-2 border-white p-3 space-y-2">
                <div className="text-[8px] text-[#F87171] flex items-center gap-2">
                  <TeamLogo team={teamB} size="xs" />
                  <span>AWAY ({oppSideMembers.length})</span>
                </div>
                {oppSideMembers.length === 0 ? (
                  <div className="text-[8px] text-white/75 leading-relaxed py-2">
                    WAITING FOR LIVE OPPONENT... SHARE CODE{' '}
                    <span className="text-[#E8C14B]">{activeRoom.code}</span>
                  </div>
                ) : (
                  oppSideMembers.map((m) => (
                    <div
                      key={m.clientId}
                      className="flex items-center justify-between text-[8px] border-b border-white/20 pb-1"
                    >
                      <span className="text-white truncate">
                        {m.name} {m.clientId === serverClientId ? '(YOU)' : ''}
                      </span>
                      <span className="text-[#E8C14B]">
                        {m.position || 'QB'} · {m.elo}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={!hasLiveOpponent || !isHost}
                onClick={handleLaunchRoomMatch}
                className={`rb-pixel-btn w-full py-3 px-5 text-[10px] flex items-center justify-center gap-2 ${
                  hasLiveOpponent && isHost
                    ? 'bg-[#16A34A] text-white'
                    : 'bg-[#1E293B] text-white/45 cursor-not-allowed'
                }`}
              >
                <Swords className="w-4 h-4" />
                {!hasLiveOpponent
                  ? 'WAITING FOR LIVE OPPONENT TO JOIN'
                  : isHost
                    ? 'LAUNCH MATCH IN RETRO BOWL'
                    : 'WAITING FOR HOST TO LAUNCH'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rb-wire-box bg-[#062B66] p-4 flex flex-col justify-between gap-3">
            <div className="text-[9px] text-[#E8C14B] border-b-2 border-white pb-2 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              LOBBY COMMS
            </div>
            <div className="bg-[#0B1E3D] border-2 border-white p-3 h-52 overflow-y-auto space-y-2 text-[8px] leading-relaxed">
              {activeRoom.chat.map((c) => (
                <div key={c.id} className={c.isSystem ? 'text-[#E8C14B]' : 'text-white'}>
                  <span>{c.senderName}: </span>
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="SEND HUDDLE MSG..."
                className="flex-1 bg-[#0B1E3D] border-2 border-white px-3 py-2 text-[8px] text-white focus:outline-none"
              />
              <button type="submit" className="rb-pixel-btn bg-[#E8C14B] text-black px-3 py-2">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 py-6 space-y-6">
      {noOpponentDialog}

      {eloBanner && (
        <div className="rb-wire-box bg-[#062B66] p-3 text-[9px] text-[#4ade80]">
          {eloBanner}
        </div>
      )}

      <div className="rb-wire-box bg-[#062B66] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] text-[#E8C14B] flex items-center gap-2">
            <Swords className="w-4 h-4" />
            GLOBAL ONLINE ARENA · 1V1 TO 5V5 RANKED
          </div>
          <p className="text-[8px] text-white/85 mt-2 leading-relaxed">
            CONNECTED TO GLOBAL MULTIPLAYER SERVER — MATCH AGAINST OTHER LIVE PLAYERS WORLDWIDE.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-3 py-1.5 border-2 text-[8px] flex items-center gap-1.5 ${
              wsConnected
                ? 'bg-[#041D48] border-[#4ade80] text-[#4ade80]'
                : 'bg-[#7F1D1D] border-white text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            {wsConnected
              ? `${onlinePlayers.length} ONLINE GLOBAL (${distinctOnlinePlayers.length} OTHERS)`
              : 'CONNECTING SERVER...'}
          </span>
          <span className={`px-3 py-1.5 border-2 text-[8px] ${getLeagueBadgeColor(getEloLeague(myElo))}`}>
            {myElo} ELO · {getEloLeague(myElo)}
          </span>
          <button
            type="button"
            onClick={onOpenRankings}
            className="rb-pixel-btn bg-[#E8C14B] text-black px-3.5 py-2 text-[8px] flex items-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5" />
            LEADERBOARDS
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rb-wire-box bg-[#062B66] p-4 space-y-4">
          <div className="text-[9px] text-[#E8C14B] border-b-2 border-white pb-2">
            MATCHMAKING &amp; HOST
          </div>

          <div className="space-y-1.5">
            <label className="block text-[8px] text-white/80">HANDLE</label>
            <input
              type="text"
              maxLength={22}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full bg-[#0B1E3D] border-2 border-white px-3 py-2 text-[9px] text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[8px] text-white/80">FORMAT (1V1 – 5V5)</label>
            <div className="grid grid-cols-5 gap-1.5">
              {(['1v1', '2v2', '3v3', '4v4', '5v5'] as TeamSizeFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setSelectedFormat(fmt)}
                  className={`py-2 text-[8px] border-2 border-white ${
                    selectedFormat === fmt
                      ? 'bg-[#E8C14B] text-black'
                      : 'bg-[#0B1E3D] text-white'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 min-w-0">
            <label className="space-y-1 min-w-0">
              <span className="block text-[8px] text-white/80">POSITION</span>
              <select
                value={lockedPos}
                onChange={(e) => setLockedPos(e.target.value as Position)}
                className="w-full bg-[#0B1E3D] border-2 border-white px-2 py-2 text-[9px] text-[#E8C14B]"
              >
                {ALL_ARENA_POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 min-w-0">
              <span className="block text-[8px] text-white/80">QUARTERS</span>
              <select
                value={quarterLength}
                onChange={(e) => setQuarterLength(Number(e.target.value) as 2 | 2.5 | 3)}
                className="w-full bg-[#0B1E3D] border-2 border-white px-2 py-2 text-[9px] text-white"
              >
                <option value={2}>2:00</option>
                <option value={2.5}>2:30</option>
                <option value={3}>3:00</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <span className="block text-[8px] text-white/80">YOUR TEAM</span>
              <div className="flex flex-wrap gap-1">
                {(['ALL', 'NFL', 'FBS', 'FCS', 'D2', 'HS'] as ArenaEraTab[]).map((tab) => (
                  <button
                    key={`a_${tab}`}
                    type="button"
                    onClick={() => setTeamAEraTab(tab)}
                    className={`px-1.5 py-0.5 border text-[6px] cursor-pointer ${
                      teamAEraTab === tab
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#0B1E3D] text-white border-white/50'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <select
                value={teamAId}
                onChange={(e) => setTeamAId(e.target.value)}
                className="w-full bg-[#0B1E3D] border-2 border-white px-2 py-2 text-[8px] text-white"
              >
                {(() => {
                  const selA = getTeamById(teamAId);
                  const listA =
                    teamAEraTab === 'NFL'
                      ? NFL_TEAMS
                      : teamAEraTab === 'HS'
                        ? HIGH_SCHOOL_TEAMS
                        : teamAEraTab === 'FBS' || teamAEraTab === 'FCS' || teamAEraTab === 'D2'
                          ? COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === teamAEraTab)
                          : [...NFL_TEAMS, ...COLLEGE_TEAMS, ...HIGH_SCHOOL_TEAMS];
                  const inListA = listA.some((t) => t.id === selA.id);
                  return (
                    <>
                      {!inListA && (
                        <option value={selA.id}>
                          [SELECTED] {selA.name} ({selA.era})
                        </option>
                      )}
                      {listA.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.subdivision ? `${t.subdivision} · ` : ''}
                          {t.conference})
                        </option>
                      ))}
                    </>
                  );
                })()}
              </select>
            </div>

            <div className="space-y-1.5 min-w-0">
              <span className="block text-[8px] text-white/80">OPPONENT</span>
              <div className="flex flex-wrap gap-1">
                {(['ALL', 'NFL', 'FBS', 'FCS', 'D2', 'HS'] as ArenaEraTab[]).map((tab) => (
                  <button
                    key={`b_${tab}`}
                    type="button"
                    onClick={() => setTeamBEraTab(tab)}
                    className={`px-1.5 py-0.5 border text-[6px] cursor-pointer ${
                      teamBEraTab === tab
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#0B1E3D] text-white border-white/50'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <select
                value={teamBId}
                onChange={(e) => setTeamBId(e.target.value)}
                className="w-full bg-[#0B1E3D] border-2 border-white px-2 py-2 text-[8px] text-white"
              >
                {(() => {
                  const selB = getTeamById(teamBId);
                  const listB =
                    teamBEraTab === 'NFL'
                      ? NFL_TEAMS
                      : teamBEraTab === 'HS'
                        ? HIGH_SCHOOL_TEAMS
                        : teamBEraTab === 'FBS' || teamBEraTab === 'FCS' || teamBEraTab === 'D2'
                          ? COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === teamBEraTab)
                          : [...NFL_TEAMS, ...COLLEGE_TEAMS, ...HIGH_SCHOOL_TEAMS];
                  const inListB = listB.some((t) => t.id === selB.id);
                  return (
                    <>
                      {!inListB && (
                        <option value={selB.id}>
                          [SELECTED] {selB.name} ({selB.era})
                        </option>
                      )}
                      {listB.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.subdivision ? `${t.subdivision} · ` : ''}
                          {t.conference})
                        </option>
                      ))}
                    </>
                  );
                })()}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-[8px] text-[#E8C14B] cursor-pointer">
            <input
              type="checkbox"
              checked={evenTeams}
              onChange={(e) => setEvenTeams(e.target.checked)}
            />
            EVEN TEAMS (7/7 PARITY FOR CROSS-LEAGUE MATCHUPS)
          </label>

          {!isSearching ? (
            <button
              type="button"
              disabled={!wsConnected}
              onClick={handleQuickMatchmake}
              className="rb-pixel-btn bg-[#16A34A] text-white w-full py-3 text-[9px] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Search className="w-4 h-4" />
              QUICK MATCH ({selectedFormat})
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCancelSearch}
              className="rb-pixel-btn bg-[#B45309] text-[#E8C14B] w-full py-3 text-[9px] flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" />
              SEARCHING GLOBAL QUEUE ({queueSize}) · CLICK TO CANCEL
            </button>
          )}

          <form onSubmit={handleCreateRoom} className="border-t-2 border-white pt-4 space-y-3">
            <div className="text-[8px] text-[#E8C14B]">HOST CUSTOM ROOM</div>
            <input
              type="text"
              value={roomNameInput}
              onChange={(e) => setRoomNameInput(e.target.value)}
              placeholder="ROOM TITLE..."
              className="w-full bg-[#0B1E3D] border-2 border-white px-3 py-2 text-[8px] text-white"
            />
            <label className="flex items-center gap-2 text-[8px] text-white cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivateRoom}
                onChange={(e) => setIsPrivateRoom(e.target.checked)}
              />
              PRIVATE (CODE REQUIRED)
            </label>
            <button
              type="submit"
              disabled={!wsConnected}
              className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[9px] flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              CREATE {selectedFormat} ROOM
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {/* Global Online Players Real-Time Directory */}
          <div className="rb-wire-box bg-[#062B66] p-4 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-white pb-2">
              <span className="text-[9px] text-[#E8C14B] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                GLOBAL ONLINE PLAYERS ({onlinePlayers.length})
              </span>
              <button
                type="button"
                onClick={() => sendWs({ type: 'presence:sync' })}
                className="px-2 py-1 bg-[#0B1E3D] border border-white text-[7px] text-white cursor-pointer"
              >
                REFRESH
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {onlinePlayers.length === 0 ? (
                <div className="bg-[#0B1E3D] border-2 border-white p-4 text-center text-[8px] text-white/75">
                  CONNECTING TO GLOBAL PRESENCE SERVER...
                </div>
              ) : (
                onlinePlayers.map((p) => {
                  const pTeam = getTeamById(p.teamId);
                  const isMe = !isDistinctMember(p);
                  return (
                    <div
                      key={p.clientId}
                      className={`bg-[#0B1E3D] border-2 p-2.5 flex items-center justify-between gap-2 ${
                        isMe ? 'border-[#E8C14B]' : 'border-white/70'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamLogo team={pTeam} size="xs" />
                        <div className="min-w-0">
                          <div className="text-[8px] text-white truncate">
                            {p.name.toUpperCase()} {isMe ? '(YOU)' : ''}
                          </div>
                          <div className="text-[7px] text-[#E8C14B]">
                            {p.elo} ELO · {p.status.replace('_', ' ')}
                          </div>
                        </div>
                      </div>
                      {!isMe && p.roomCode && p.status === 'IN_LOBBY' && (
                        <button
                          type="button"
                          onClick={() => handleJoinRoom(p.roomCode!)}
                          className="rb-pixel-btn bg-[#16A34A] text-white px-2.5 py-1 text-[7px] shrink-0"
                        >
                          JOIN {p.roomCode}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Public Global Rooms */}
          <div className="rb-wire-box bg-[#062B66] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white pb-2">
              <span className="text-[9px] text-[#E8C14B] flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" />
                OPEN GLOBAL ROOMS ({publicRooms.length})
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  className="w-28 bg-[#0B1E3D] border-2 border-white px-2.5 py-1.5 text-[8px] text-white uppercase"
                />
                <button
                  type="button"
                  onClick={() => handleJoinRoom(joinCodeInput)}
                  className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-1.5 text-[8px]"
                >
                  JOIN
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {publicRooms.length === 0 ? (
                <div className="bg-[#0B1E3D] border-2 border-white p-6 text-center text-[9px] text-white/80 leading-relaxed">
                  NO OPEN GLOBAL ROOMS RIGHT NOW — HIT QUICK MATCH OR CREATE A ROOM.
                </div>
              ) : (
                publicRooms.map((r) => {
                  const tA = getTeamById(r.teamAId);
                  const tB = getTeamById(r.teamBId);
                  const liveCount = r.teamACount + r.teamBCount;
                  return (
                    <div
                      key={r.code}
                      className="bg-[#0B1E3D] border-2 border-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-[#E8C14B] text-black px-2 py-0.5 text-[8px] border border-white">
                            {r.mode}
                          </span>
                          <span className="text-[9px] text-white">{r.name}</span>
                        </div>
                        <div className="text-[8px] text-white/80 mt-2 flex items-center gap-1.5 flex-wrap">
                          <TeamLogo team={tA} size="xs" />
                          <span>
                            {tA.shortName} VS {tB.shortName}
                          </span>
                          <TeamLogo team={tB} size="xs" />
                          <span>
                            · CODE: <span className="text-[#E8C14B]">{r.code}</span> · {liveCount} LIVE · {r.status}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleJoinRoom(r.code)}
                        className="rb-pixel-btn bg-[#16A34A] text-white px-3.5 py-2 text-[8px] flex items-center gap-1.5"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        ENTER LOBBY
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
