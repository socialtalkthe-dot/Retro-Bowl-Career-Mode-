import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  X,
} from 'lucide-react';
import { CareerSave, Position, WeatherType } from '../../types/career';
import { COLLEGE_TEAMS, NFL_TEAMS, getTeamById } from '../../data/teams';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import {
  getEloLeague,
  getLeagueBadgeColor,
  upsertMyRankingProfile,
} from '../../services/rankingsService';
import { PlayerAccount, recordOnlineEloToServer } from '../../services/accountService';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { TeamLogo } from '../shared/TeamLogo';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';

type TeamSide = 'MY' | 'OPP';
type TeamSizeFormat = '1v1' | '2v2' | '3v3' | '4v4' | '5v5' | '7v7' | '11v11';

interface ArenaParticipant {
  id: string;
  clientId: string;
  name: string;
  elo: number;
  side: TeamSide;
  position: Position;
}

interface ArenaChatMessage {
  id: string;
  sender: string;
  text: string;
  ts: number;
  isSystem?: boolean;
}

interface ArenaRoom {
  code: string;
  name: string;
  format: TeamSizeFormat;
  isPrivate: boolean;
  status: 'LOBBY' | 'LIVE' | 'FINAL';
  teamAId: string;
  teamBId: string;
  weather: WeatherType;
  quarterLength: 2 | 2.5 | 3;
  myScore: number;
  oppScore: number;
  members: ArenaParticipant[];
  chat: ArenaChatMessage[];
  updatedAt: number;
}

interface OnlineArenaViewProps {
  activeSave: CareerSave | null;
  account?: PlayerAccount | null;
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
  'DB',
  'K',
  'P',
  'KR',
  'PR',
];

const ARENA_ROOMS_STORAGE_KEY = 'rb_online_arena_rooms_v1';
const ARENA_CHANNEL_NAME = 'rb_online_arena_channel_v1';
const CLIENT_SESSION_KEY = 'rb_arena_client_id_v1';

function getSessionClientId(): string {
  try {
    let cid = sessionStorage.getItem(CLIENT_SESSION_KEY);
    if (!cid) {
      cid = `tab_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
      sessionStorage.setItem(CLIENT_SESSION_KEY, cid);
    }
    return cid;
  } catch {
    return `tab_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function isDistinctMember(a: ArenaParticipant, myId: string, myClientId: string): boolean {
  if (!a) return false;
  if (a.clientId && a.clientId === myClientId) return false;
  if (myId && myId !== 'me' && a.id === myId) return false;
  if (!a.clientId && a.id === myId) return false;
  return true;
}

function readRoomsFromStorage(): ArenaRoom[] {
  try {
    const raw = localStorage.getItem(ARENA_ROOMS_STORAGE_KEY);
    if (!raw) return [];
    type LegacyMember = ArenaParticipant & { isBot?: boolean };
    type LegacyRoom = Omit<ArenaRoom, 'members'> & { members?: LegacyMember[] };
    const parsed = JSON.parse(raw) as LegacyRoom[];
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    const cleaned: ArenaRoom[] = [];
    for (const room of parsed) {
      if (!room || room.code === 'RBL1V1' || room.code === 'SQUAD5') continue;
      // Purge stale rooms older than 45 minutes so ghost lobbies never linger
      if (room.updatedAt && now - room.updatedAt > 45 * 60 * 1000) continue;
      const seenClients = new Set<string>();
      const realMembers = (Array.isArray(room.members) ? room.members : [])
        .filter(
          (m: LegacyMember) =>
            !m.isBot &&
            !String(m.id || '').startsWith('bot_') &&
            !String(m.id || '').startsWith('peer_')
        )
        .map(({ id, clientId, name, elo, side, position }) => ({
          id,
          clientId: clientId || id,
          name,
          elo,
          side,
          position,
        }))
        .filter((m) => {
          const key = `${m.clientId}::${m.id}`;
          if (seenClients.has(key)) return false;
          seenClients.add(key);
          return true;
        });
      if (realMembers.length === 0) continue;
      cleaned.push({ ...room, members: realMembers });
    }
    return cleaned;
  } catch {
    return [];
  }
}

function writeRoomsToStorage(rooms: ArenaRoom[]) {
  try {
    localStorage.setItem(ARENA_ROOMS_STORAGE_KEY, JSON.stringify(rooms.slice(0, 16)));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(ARENA_CHANNEL_NAME);
      ch.postMessage({ type: 'ROOMS_SYNC', ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore storage issues
  }
}

export const OnlineArenaView: React.FC<OnlineArenaViewProps> = ({
  activeSave,
  account,
  onAccountUpdated,
  onOpenRankings,
  onGoCareerOrExhibition,
}) => {
  const defaultName =
    account?.displayName ||
    account?.username ||
    (activeSave ? `${activeSave.player.firstName} ${activeSave.player.lastName}` : 'Player');
  const myElo = account?.onlineElo ?? 1000;
  const myId = account?.id || 'me';
  const [myClientId] = useState<string>(() => getSessionClientId());

  const [playerName, setPlayerName] = useState(defaultName);
  const [selectedFormat, setSelectedFormat] = useState<TeamSizeFormat>('1v1');
  const [lockedPos, setLockedPos] = useState<Position>(activeSave?.player.position ?? 'QB');
  const [teamAId, setTeamAId] = useState<string>(activeSave?.teamId || 'nfl_kc');
  const [teamBId, setTeamBId] = useState<string>('nfl_phi');
  const [quarterLength, setQuarterLength] = useState<2 | 2.5 | 3>(2.5);
  const [isPrivateRoom, setIsPrivateRoom] = useState(false);
  const [roomNameInput, setRoomNameInput] = useState('RETRO BOWL ARENA');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [noOpponentModal, setNoOpponentModal] = useState(false);

  const [rooms, setRooms] = useState<ArenaRoom[]>(() => {
    const cleaned = readRoomsFromStorage();
    writeRoomsToStorage(cleaned);
    return cleaned;
  });

  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [liveSnapshot, setLiveSnapshot] = useState<RetroBowlSaveSnapshot | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [eloBanner, setEloBanner] = useState<string | null>(null);
  const searchTimerRef = useRef<number | null>(null);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.code === activeRoomCode) ?? null,
    [rooms, activeRoomCode]
  );

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(ARENA_CHANNEL_NAME);
    ch.onmessage = () => {
      setRooms(readRoomsFromStorage());
    };
    return () => ch.close();
  }, []);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    };
  }, []);

  const persistRoomUpdate = (nextRoom: ArenaRoom) => {
    setRooms((prev) => {
      const idx = prev.findIndex((r) => r.code === nextRoom.code);
      const nextList =
        idx >= 0
          ? prev.map((r) => (r.code === nextRoom.code ? nextRoom : r))
          : [nextRoom, ...prev];
      writeRoomsToStorage(nextList);
      return nextList;
    });
  };

  const perSideLimit = (fmt: TeamSizeFormat) => Number(fmt.split('v')[0]) || 1;

  const createHostedRoom = (privateFlag: boolean, title?: string) => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const members: ArenaParticipant[] = [
      {
        id: myId,
        clientId: myClientId,
        name: playerName.trim() || 'Player',
        elo: myElo,
        side: 'MY',
        position: lockedPos,
      },
    ];
    const newRoom: ArenaRoom = {
      code,
      name: (title || roomNameInput).trim() || `${selectedFormat} ARENA`,
      format: selectedFormat,
      isPrivate: privateFlag,
      status: 'LOBBY',
      teamAId,
      teamBId: teamBId === teamAId ? 'nfl_dal' : teamBId,
      weather: 'SUN',
      quarterLength,
      myScore: 0,
      oppScore: 0,
      members,
      chat: [
        {
          id: `sys_${Date.now()}`,
          sender: 'ARENA',
          text: `ROOM ${code} CREATED (${selectedFormat} · LOCK: ${lockedPos}). WAITING FOR LIVE OPPONENT.`,
          ts: Date.now(),
          isSystem: true,
        },
      ],
      updatedAt: Date.now(),
    };
    persistRoomUpdate(newRoom);
    setActiveRoomCode(code);
    setNoOpponentModal(false);
  };

  const handleQuickMatchmake = () => {
    setIsSearching(true);
    setNoOpponentModal(false);
    setEloBanner(null);
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    searchTimerRef.current = window.setTimeout(() => {
      const freshRooms = readRoomsFromStorage();
      setRooms(freshRooms);

      // Strict distinct live player check: opponent room must contain a different user AND different browser clientId!
      const existingOpen = freshRooms.find(
        (r) =>
          !r.isPrivate &&
          r.status === 'LOBBY' &&
          r.format === selectedFormat &&
          r.members.some((m) => isDistinctMember(m, myId, myClientId)) &&
          !r.members.some((m) => m.clientId === myClientId || (myId !== 'me' && m.id === myId))
      );

      if (existingOpen) {
        const oppCount = existingOpen.members.filter((m) => m.side === 'OPP').length;
        const limit = perSideLimit(existingOpen.format);
        const side: TeamSide = oppCount < limit ? 'OPP' : 'MY';
        const joined: ArenaRoom = {
          ...existingOpen,
          members: [
            ...existingOpen.members,
            {
              id: myId,
              clientId: myClientId,
              name: playerName.trim() || 'Player',
              elo: myElo,
              side,
              position: lockedPos,
            },
          ],
          chat: [
            ...existingOpen.chat,
            {
              id: `sys_${Date.now()}`,
              sender: 'MATCHMAKER',
              text: `${(playerName.trim() || 'Player').toUpperCase()} JOINED ${side === 'OPP' ? 'AWAY' : 'HOME'} (${lockedPos}).`,
              ts: Date.now(),
              isSystem: true,
            },
          ],
          updatedAt: Date.now(),
        };
        persistRoomUpdate(joined);
        setActiveRoomCode(joined.code);
        setIsSearching(false);
        return;
      }

      // No distinct live player found — block ghost/self match and show clear retro dialog!
      setIsSearching(false);
      setNoOpponentModal(true);
    }, 550);
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    createHostedRoom(isPrivateRoom, roomNameInput);
  };

  const handleJoinRoom = (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    const freshRooms = readRoomsFromStorage();
    const found = freshRooms.find((r) => r.code === clean);
    if (!found) {
      setEloBanner(`ROOM "${clean}" NOT FOUND. CHECK CODE OR HOST A ROOM.`);
      return;
    }

    const alreadySameSession = found.members.some(
      (m) => m.clientId === myClientId || (myId !== 'me' && m.id === myId)
    );
    if (alreadySameSession) {
      setActiveRoomCode(found.code);
      return;
    }

    const oppCount = found.members.filter((m) => m.side === 'OPP').length;
    const limit = perSideLimit(found.format);
    const side: TeamSide = oppCount < limit ? 'OPP' : 'MY';
    const updated: ArenaRoom = {
      ...found,
      members: [
        ...found.members,
        {
          id: myId,
          clientId: myClientId,
          name: playerName.trim() || 'Player',
          elo: myElo,
          side,
          position: lockedPos,
        },
      ],
      chat: [
        ...found.chat,
        {
          id: `join_${Date.now()}`,
          sender: 'ARENA',
          text: `${playerName.toUpperCase()} JOINED AT ${lockedPos}.`,
          ts: Date.now(),
          isSystem: true,
        },
      ],
      updatedAt: Date.now(),
    };
    persistRoomUpdate(updated);
    setActiveRoomCode(found.code);
  };

  const handleLaunchRoomMatch = () => {
    if (!activeRoom) return;
    const distinctOpponents = activeRoom.members.filter((m) =>
      isDistinctMember(m, myId, myClientId)
    );
    if (distinctOpponents.length === 0) {
      setNoOpponentModal(true);
      return;
    }
    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: activeRoom.teamAId,
      teamBId: activeRoom.teamBId,
      position: lockedPos,
      quarterLength: activeRoom.quarterLength,
    });
    persistRoomUpdate({
      ...activeRoom,
      status: 'LIVE',
      updatedAt: Date.now(),
    });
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

    persistRoomUpdate({
      ...activeRoom,
      status: 'FINAL',
      myScore,
      oppScore,
      chat: [
        ...activeRoom.chat,
        {
          id: `fin_${Date.now()}`,
          sender: 'ARENA',
          text: `FINAL: ${getTeamById(activeRoom.teamAId).shortName} ${myScore} - ${oppScore} ${getTeamById(activeRoom.teamBId).shortName}`,
          ts: Date.now(),
          isSystem: true,
        },
      ],
      updatedAt: Date.now(),
    });
    setLiveSnapshot(null);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !chatInput.trim()) return;
    const msg: ArenaChatMessage = {
      id: `chat_${Date.now()}`,
      sender: playerName,
      text: chatInput.trim().slice(0, 140),
      ts: Date.now(),
    };
    persistRoomUpdate({
      ...activeRoom,
      chat: [...activeRoom.chat, msg].slice(-40),
      updatedAt: Date.now(),
    });
    setChatInput('');
  };

  const handleLeaveRoom = () => {
    if (activeRoom) {
      const remaining = activeRoom.members.filter(
        (m) => !(m.clientId === myClientId && m.id === myId)
      );
      if (remaining.length === 0) {
        const nextList = rooms.filter((r) => r.code !== activeRoom.code);
        setRooms(nextList);
        writeRoomsToStorage(nextList);
      } else {
        persistRoomUpdate({
          ...activeRoom,
          members: remaining,
          updatedAt: Date.now(),
        });
      }
    }
    setActiveRoomCode(null);
  };

  if (activeRoom && activeRoom.status === 'LIVE' && liveSnapshot) {
    const teamA = getTeamById(activeRoom.teamAId);
    const teamB = getTeamById(activeRoom.teamBId);
    return (
      <RetroBowlEngineFrame
        era={teamA.era}
        title={`ONLINE ARENA · ${activeRoom.format} (${activeRoom.code})`}
        eraLabel={`ONLINE ${activeRoom.format}`}
        myTeam={teamA}
        oppTeam={teamB}
        isHome={true}
        uniformChoice="home"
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
          persistRoomUpdate({ ...activeRoom, status: 'LOBBY' });
          setLiveSnapshot(null);
        }}
      />
    );
  }

  const noOpponentDialog = noOpponentModal && (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="rb-wire-box bg-[#062B66] max-w-md w-full p-5 space-y-4">
        <div className="text-[11px] text-[#E8C14B] leading-relaxed text-center">
          NO LIVE OPPONENTS FOUND - TRY AGAIN OR PLAY CAREER / EXHIBITION
        </div>
        <p className="text-[8px] text-white/80 leading-relaxed text-center">
          ONLINE ARENA ONLY MATCHES AGAINST DISTINCT LIVE PLAYERS IN ANOTHER SESSION. SOLO OR GHOST MATCHES ARE BLOCKED.
        </p>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={handleQuickMatchmake}
            className="rb-pixel-btn bg-[#E8C14B] text-black py-2.5 text-[9px]"
          >
            TRY AGAIN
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
    const hasLiveOpponent = activeRoom.members.some((m) =>
      isDistinctMember(m, myId, myClientId)
    );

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
                ONLINE ARENA LOBBY · {activeRoom.format} · {teamA.shortName} VS {teamB.shortName}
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
                SQUAD LINEUPS ({activeRoom.format})
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[8px] text-white">POS:</span>
                <select
                  value={lockedPos}
                  onChange={(e) => {
                    const p = e.target.value as Position;
                    setLockedPos(p);
                    persistRoomUpdate({
                      ...activeRoom,
                      members: activeRoom.members.map((m) =>
                        m.clientId === myClientId ? { ...m, position: p } : m
                      ),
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
                  <span>HOME ({mySideMembers.length}/{perSideLimit(activeRoom.format)})</span>
                </div>
                {mySideMembers.map((m) => (
                  <div
                    key={`${m.clientId}_${m.id}`}
                    className="flex items-center justify-between text-[8px] border-b border-white/20 pb-1"
                  >
                    <span className="text-white truncate">{m.name}</span>
                    <span className="text-[#4ade80]">
                      {m.position} · {m.elo}
                    </span>
                  </div>
                ))}
              </div>

              <div className="bg-[#0B1E3D] border-2 border-white p-3 space-y-2">
                <div className="text-[8px] text-[#F87171] flex items-center gap-2">
                  <TeamLogo team={teamB} size="xs" />
                  <span>AWAY ({oppSideMembers.length}/{perSideLimit(activeRoom.format)})</span>
                </div>
                {oppSideMembers.length === 0 ? (
                  <div className="text-[8px] text-white/75 leading-relaxed py-2">
                    WAITING FOR LIVE OPPONENT... SHARE CODE{' '}
                    <span className="text-[#E8C14B]">{activeRoom.code}</span>
                  </div>
                ) : (
                  oppSideMembers.map((m) => (
                    <div
                      key={`${m.clientId}_${m.id}`}
                      className="flex items-center justify-between text-[8px] border-b border-white/20 pb-1"
                    >
                      <span className="text-white truncate">{m.name}</span>
                      <span className="text-[#E8C14B]">
                        {m.position} · {m.elo}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={!hasLiveOpponent}
                onClick={handleLaunchRoomMatch}
                className={`rb-pixel-btn w-full py-3 px-5 text-[10px] flex items-center justify-center gap-2 ${
                  hasLiveOpponent
                    ? 'bg-[#16A34A] text-white'
                    : 'bg-[#1E293B] text-white/45 cursor-not-allowed'
                }`}
              >
                <Swords className="w-4 h-4" />
                {hasLiveOpponent
                  ? 'LAUNCH MATCH IN RETRO BOWL'
                  : 'WAITING FOR LIVE OPPONENT TO JOIN'}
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
                  <span>{c.sender}: </span>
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

  const publicRooms = rooms.filter((r) => !r.isPrivate);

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
            ONLINE ARENA · 1V1 TO 11V11 RANKED
          </div>
          <p className="text-[8px] text-white/85 mt-2 leading-relaxed">
            MATCH STRICTLY AGAINST OTHER LIVE ONLINE PLAYERS OR HOST A PRIVATE ROOM CODE.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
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
            <label className="block text-[8px] text-white/80">FORMAT (1V1 – 11V11)</label>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {(['1v1', '2v2', '3v3', '4v4', '5v5', '7v7', '11v11'] as TeamSizeFormat[]).map((fmt) => (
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

          <div className="grid grid-cols-2 gap-3 min-w-0">
            <label className="space-y-1 min-w-0">
              <span className="block text-[8px] text-white/80">YOUR TEAM</span>
              <select
                value={teamAId}
                onChange={(e) => setTeamAId(e.target.value)}
                className="w-full bg-[#0B1E3D] border-2 border-white px-2 py-2 text-[8px] text-white"
              >
                <optgroup label="NFL (32)">
                  {NFL_TEAMS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="NCAA COLLEGE">
                  {COLLEGE_TEAMS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>

            <label className="space-y-1 min-w-0">
              <span className="block text-[8px] text-white/80">OPPONENT</span>
              <select
                value={teamBId}
                onChange={(e) => setTeamBId(e.target.value)}
                className="w-full bg-[#0B1E3D] border-2 border-white px-2 py-2 text-[8px] text-white"
              >
                <optgroup label="NFL (32)">
                  {NFL_TEAMS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="NCAA COLLEGE">
                  {COLLEGE_TEAMS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
          </div>

          <button
            type="button"
            disabled={isSearching}
            onClick={handleQuickMatchmake}
            className="rb-pixel-btn bg-[#16A34A] text-white w-full py-3 text-[9px] flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            {isSearching ? 'SCANNING...' : `QUICK MATCH (${selectedFormat})`}
          </button>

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
              className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[9px] flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              CREATE {selectedFormat} ROOM
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 rb-wire-box bg-[#062B66] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white pb-2">
            <span className="text-[9px] text-[#E8C14B] flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5" />
              OPEN LIVE ROOMS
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
              <div className="bg-[#0B1E3D] border-2 border-white p-8 text-center text-[9px] text-white/80 leading-relaxed">
                NO OPEN LIVE ROOMS FOUND — HOST A ROOM OR SHARE YOUR CODE WITH A LIVE OPPONENT.
              </div>
            ) : (
              publicRooms.map((r) => {
                const tA = getTeamById(r.teamAId);
                const tB = getTeamById(r.teamBId);
                return (
                  <div
                    key={r.code}
                    className="bg-[#0B1E3D] border-2 border-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-[#E8C14B] text-black px-2 py-0.5 text-[8px] border border-white">
                          {r.format}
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
                          · CODE: <span className="text-[#E8C14B]">{r.code}</span> · {r.members.length} LIVE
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
  );
};
