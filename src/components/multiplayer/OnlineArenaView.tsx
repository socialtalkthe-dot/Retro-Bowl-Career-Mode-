import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  ensureFirebaseAnonymousSession,
  handleFirestoreError,
  hasFirebaseConfig,
  OperationType,
} from '../../firebase';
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
  recordOnlineMatchToFirestore,
  sanitizeFirestoreId,
  toFirestoreActorUid,
  upsertMyRankingProfile,
} from '../../services/rankingsService';
import {
  ensureGuestUid,
  getOrCreateDefaultGuestHandle,
  PlayerAccount,
  recordOnlineEloToServer,
} from '../../services/accountService';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelPlayArrow, RetroSectionTitle } from '../shared/RetroUi';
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
  lastSeenMs?: number;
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
    (activeSave ? `${activeSave.player.firstName} ${activeSave.player.lastName}` : getOrCreateDefaultGuestHandle());
  const myElo = account?.onlineElo ?? 1000;
  const myUid = account?.id || '';

  const [playerName, setPlayerName] = useState(defaultName);
  const resolvedPlayerName = playerName.trim() || defaultName || getOrCreateDefaultGuestHandle();
  const [selectedFormat, setSelectedFormat] = useState<TeamSizeFormat>('1v1');
  const [lockedPos, setLockedPos] = useState<Position>(() => {
    const pos = activeSave?.player.position ?? 'QB';
    return ALL_ARENA_POSITIONS.includes(pos) ? pos : 'QB';
  });
  const [teamAId, setTeamAId] = useState<string>(activeSave?.teamId || 'nfl_kc');
  const [teamBId, setTeamBId] = useState<string>('nfl_phi');
  const [teamAEraTab, setTeamAEraTab] = useState<ArenaEraTab>('ALL');
  const [teamBEraTab, setTeamBEraTab] = useState<ArenaEraTab>('ALL');
  const [teamASearch, setTeamASearch] = useState<string>('');
  const [teamBSearch, setTeamBSearch] = useState<string>('');
  const [evenTeams, setEvenTeams] = useState<boolean>(false);
  const [quarterLength, setQuarterLength] = useState<2 | 2.5 | 3>(2.5);
  const [isPrivateRoom, setIsPrivateRoom] = useState(false);
  const [roomNameInput, setRoomNameInput] = useState('RETRO BOWL ARENA');
  const [joinCodeInput, setJoinCodeInput] = useState('');

  const [wsConnected, setWsConnected] = useState(false);
  const [httpConnected, setHttpConnected] = useState(false);
  const [fbConnected, setFbConnected] = useState(false);
  const [serverClientId, setServerClientId] = useState<string | null>(null);
  const [httpClientId, setHttpClientId] = useState<string | null>(null);
  const [fbAuthUser, setFbAuthUser] = useState<User | null>(() => auth?.currentUser ?? null);
  const [onlinePlayers, setOnlinePlayers] = useState<GlobalOnlinePlayer[]>([]);
  const [fbPlayers, setFbPlayers] = useState<GlobalOnlinePlayer[]>([]);
  const [publicRooms, setPublicRooms] = useState<ServerRoomSummary[]>([]);
  const [fbRooms, setFbRooms] = useState<ServerRoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<ServerRoomRecord | null>(null);

  const [isSearching, setIsSearching] = useState(false);
  const [queueSize, setQueueSize] = useState(0);
  const [noOpponentModal, setNoOpponentModal] = useState(false);
  const [liveSnapshot, setLiveSnapshot] = useState<RetroBowlSaveSnapshot | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [eloBanner, setEloBanner] = useState<string | null>(null);

  const [fbChatMessages, setFbChatMessages] = useState<ServerRoomChatMessage[]>([]);
  const [fbGuestTeamId, setFbGuestTeamId] = useState<string>('');
  const [lobbyErrorMsg, setLobbyErrorMsg] = useState<string | null>(null);
  const [fbRulesMissing, setFbRulesMissing] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const searchTimeoutRef = useRef<number | null>(null);
  const httpClientIdRef = useRef<string | null>(null);
  const liveSnapshotRef = useRef<RetroBowlSaveSnapshot | null>(null);
  liveSnapshotRef.current = liveSnapshot;
  const activeRoomRef = useRef<ServerRoomRecord | null>(null);
  activeRoomRef.current = activeRoom;
  const manualNameEditedRef = useRef(false);

  const [fallbackGuestUid] = useState(() => ensureGuestUid());

  useEffect(() => {
    if (!manualNameEditedRef.current && account?.displayName) {
      setPlayerName(account.displayName);
    }
  }, [account?.id, account?.displayName]);

  const activeClientId = serverClientId || httpClientId;

  const fbActiveUid = useMemo(() => {
    if (!hasFirebaseConfig || !db) return null;
    if (fbAuthUser?.uid) {
      return sanitizeFirestoreId(fbAuthUser.uid);
    }
    return null;
  }, [fbAuthUser]);

  const isDistinctMember = useCallback(
    (m: { clientId: string; uid?: string }) => {
      if (!m) return false;
      if (serverClientId && m.clientId === serverClientId) return false;
      if (httpClientId && m.clientId === httpClientId) return false;
      if (myUid && m.uid && m.uid === myUid) return false;
      if (fbActiveUid && m.uid && m.uid === fbActiveUid) return false;
      if (fbActiveUid && m.clientId === `fb_${fbActiveUid}`) return false;
      return true;
    },
    [fbActiveUid, httpClientId, myUid, serverClientId]
  );

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const launchLiveRoomMatch = useCallback(
    (room: ServerRoomRecord) => {
      if (room.status !== 'LIVE' || liveSnapshotRef.current) return;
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
    },
    [lockedPos, replaysMode]
  );

  const postOnlineApi = useCallback(
    async <T extends Record<string, unknown>>(
      path: string,
      body: Record<string, unknown> = {}
    ): Promise<T | null> => {
      try {
        const res = await fetch(path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: httpClientIdRef.current || serverClientId || undefined,
            playerName: resolvedPlayerName,
            name: resolvedPlayerName,
            uid: myUid || undefined,
            elo: myElo,
            teamId: teamAId,
            ...body,
          }),
        });
        const data = (await res.json().catch(() => null)) as T | null;
        if (data && typeof data === 'object') {
          if (typeof data.clientId === 'string' && data.clientId) {
            httpClientIdRef.current = data.clientId;
            setHttpClientId(data.clientId);
          }
          if (res.ok) setHttpConnected(true);
        }
        return data;
      } catch {
        setHttpConnected(false);
        return null;
      }
    },
    [myElo, myUid, resolvedPlayerName, serverClientId, teamAId]
  );

  const refreshHttpOnlineState = useCallback(async () => {
    try {
      const cid = httpClientIdRef.current;
      const url = cid
        ? `/api/online/state?clientId=${encodeURIComponent(cid)}`
        : '/api/online/state';
      const res = await fetch(url);
      if (!res.ok) return;
      const data = (await res.json()) as {
        players?: GlobalOnlinePlayer[];
        rooms?: ServerRoomSummary[];
        activeRoom?: ServerRoomRecord | null;
      };
      setHttpConnected(true);
      if (Array.isArray(data.players)) setOnlinePlayers(data.players);
      if (Array.isArray(data.rooms)) setPublicRooms(data.rooms);
      if (data.activeRoom !== undefined) {
        if (data.activeRoom) {
          setActiveRoom(data.activeRoom);
          launchLiveRoomMatch(data.activeRoom);
        } else {
          setActiveRoom((prev) => (prev?.hostClientId.startsWith('fb_') ? prev : null));
        }
      }
    } catch {
      // Ignore transient HTTP poll errors
    }
  }, [launchLiveRoomMatch]);

  useEffect(() => {
    let closedByUnmount = false;
    let reconnectTimer: number | null = null;
    let keepaliveTimer: number | null = null;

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
            name: resolvedPlayerName,
            uid: myUid || undefined,
            elo: myElo,
            teamId: teamAId,
          })
        );
        if (keepaliveTimer) window.clearInterval(keepaliveTimer);
        keepaliveTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 15000);
      };

      ws.onmessage = (event) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(event.data || '{}')) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = data.type;
        if (type === 'pong') return;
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
            launchLiveRoomMatch(room);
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
        if (keepaliveTimer) {
          window.clearInterval(keepaliveTimer);
          keepaliveTimer = null;
        }
        if (!closedByUnmount) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();
    return () => {
      closedByUnmount = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (keepaliveTimer) window.clearInterval(keepaliveTimer);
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

  // Always maintain an HTTP fallback heartbeat & poll whenever WebSocket is unavailable
  useEffect(() => {
    if (wsConnected) return;
    let cancelled = false;
    const syncHttp = async () => {
      const res = await postOnlineApi<{
        players?: GlobalOnlinePlayer[];
        rooms?: ServerRoomSummary[];
        activeRoom?: ServerRoomRecord | null;
      }>('/api/online/heartbeat');
      if (cancelled || !res) return;
      if (Array.isArray(res.players)) setOnlinePlayers(res.players);
      if (Array.isArray(res.rooms)) setPublicRooms(res.rooms);
      if (res.activeRoom !== undefined) {
        if (res.activeRoom) {
          setActiveRoom(res.activeRoom);
          launchLiveRoomMatch(res.activeRoom);
        } else {
          setActiveRoom((prev) => (prev?.hostClientId.startsWith('fb_') ? prev : null));
        }
      }
    };
    void syncHttp();
    const id = window.setInterval(() => {
      void syncHttp();
    }, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [wsConnected, postOnlineApi, launchLiveRoomMatch]);

  // Re-announce handle/team when player updates profile or switches teams
  useEffect(() => {
    if (!wsConnected) return;
    sendWs({
      type: 'hello',
      name: resolvedPlayerName,
      uid: myUid || undefined,
      elo: myElo,
      teamId: teamAId,
    });
  }, [wsConnected, resolvedPlayerName, myUid, myElo, teamAId, sendWs]);

  // Subscribe reactively to Firebase Auth state and ensure anonymous guest sign-in when needed
  useEffect(() => {
    if (!auth) return;
    void ensureFirebaseAnonymousSession();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbAuthUser(user);
      if (!user) {
        void ensureFirebaseAnonymousSession();
      }
    });
    return () => unsub();
  }, []);

  // Firebase Firestore live presence heartbeat (4s interval)
  useEffect(() => {
    if (!db || !fbActiveUid || fbRulesMissing) {
      setFbConnected(false);
      return;
    }

    let stopped = false;
    let heartbeat = 0;

    const writePresence = async () => {
      if (stopped) return;
      try {
        const status: GlobalOnlinePlayer['status'] = liveSnapshot
          ? 'LIVE'
          : activeRoom
            ? 'IN_LOBBY'
            : isSearching
              ? 'SEARCHING'
              : 'ONLINE';
        await setDoc(doc(db!, 'onlinePresence', fbActiveUid), {
          uid: fbActiveUid,
          displayName: resolvedPlayerName.slice(0, 40),
          elo: Math.max(100, Math.min(4000, Math.round(myElo))),
          teamId: teamAId.slice(0, 64),
          status,
          roomCode: (activeRoom?.code || '').slice(0, 16),
          lastSeenMs: Date.now(),
          updatedAt: serverTimestamp(),
        });
        setFbConnected(true);
        setFbRulesMissing(false);
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        if (msg.includes('permission') || msg.includes('insufficient')) {
          stopped = true;
          if (heartbeat) window.clearInterval(heartbeat);
          setFbConnected(false);
          setFbRulesMissing(true);
        }
        try {
          handleFirestoreError(err, OperationType.WRITE, `onlinePresence/${fbActiveUid}`);
        } catch {
          // Non-fatal fallback
        }
      }
    };

    void writePresence();
    heartbeat = window.setInterval(() => {
      void writePresence();
    }, 4000);

    return () => {
      stopped = true;
      window.clearInterval(heartbeat);
    };
  }, [fbActiveUid, fbRulesMissing, resolvedPlayerName, myElo, teamAId, activeRoom?.code, isSearching, liveSnapshot]);

  const refreshFirebaseDirectory = useCallback(async () => {
    if (!db || !fbActiveUid) return;
    const now = Date.now();
    try {
      const [presSnap, lobbiesSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'onlinePresence'),
            where('lastSeenMs', '>=', 0),
            orderBy('lastSeenMs', 'desc'),
            limit(100)
          )
        ),
        getDocs(query(collection(db, 'lobbies'), where('isPublic', '==', true), limit(50))),
      ]);
      const nextPlayers: GlobalOnlinePlayer[] = [];
      presSnap.forEach((docSnap) => {
        const d = docSnap.data() as {
          uid?: string;
          displayName?: string;
          elo?: number;
          teamId?: string;
          status?: GlobalOnlinePlayer['status'];
          roomCode?: string;
          lastSeenMs?: number;
        };
        if (!d.uid) return;
        if (typeof d.lastSeenMs !== 'number' || now - d.lastSeenMs > 15000) {
          return;
        }
        nextPlayers.push({
          clientId: `fb_${d.uid}`,
          uid: d.uid,
          name: d.displayName || getOrCreateDefaultGuestHandle(),
          elo: Number(d.elo) || 1000,
          teamId: d.teamId || 'nfl_kc',
          status: d.status || 'ONLINE',
          roomCode: d.roomCode || null,
          lastSeenMs: d.lastSeenMs,
        });
      });
      setFbPlayers(nextPlayers);

      const nextRooms: ServerRoomSummary[] = [];
      lobbiesSnap.forEach((docSnap) => {
        const d = docSnap.data() as {
          roomId?: string;
          roomCode?: string;
          name?: string;
          mode?: 'SOLO' | 'COOP';
          status?: 'waiting' | 'ready' | 'live' | 'final';
          quarterLength?: number;
          hostTeam?: string;
          guestTeam?: string;
          evenTeams?: boolean;
          guestUid?: string;
          playerCount?: number;
          homeScore?: number;
          awayScore?: number;
          updatedAt?: { toMillis?: () => number };
        };
        const code = d.roomCode || d.roomId;
        if (!code || d.status === 'final') return;
        const updatedMs = d.updatedAt?.toMillis?.() ?? now;
        if ((d.status === 'waiting' || d.status === 'ready') && now - updatedMs > 600000) return;
        const qLen: 2 | 2.5 | 3 =
          d.quarterLength === 2 ? 2 : d.quarterLength === 3 ? 3 : 2.5;
        const mappedStatus: ServerRoomSummary['status'] =
          d.status === 'live' ? 'LIVE' : 'LOBBY';
        nextRooms.push({
          code,
          name: d.name || 'RETRO ARENA',
          mode: d.mode === 'COOP' ? 'COOP' : 'SOLO',
          matchmakingOpen: true,
          status: mappedStatus,
          quarterLength: qLen,
          teamAId: d.hostTeam || 'nfl_kc',
          teamBId: d.guestTeam || 'nfl_phi',
          evenTeams: Boolean(d.evenTeams),
          weather: 'SUN',
          teamACount: 1,
          teamBCount: d.guestUid || (d.playerCount ?? 1) >= 2 ? 1 : 0,
          spectatorCount: 0,
          myScore: Number(d.homeScore) || 0,
          oppScore: Number(d.awayScore) || 0,
          quarter: 1,
        });
      });
      setFbRooms(nextRooms);
      setFbConnected(true);
    } catch {
      // Ignore manual refresh fallback error
    }
  }, [fbActiveUid]);

  // Real-time Firebase Firestore subscriptions & 15s automatic stale-player cleanup
  useEffect(() => {
    if (!db || !fbActiveUid) {
      setFbConnected(false);
      setFbPlayers([]);
      setFbRooms([]);
      return;
    }

    const unsubPresence = onSnapshot(
      query(
        collection(db, 'onlinePresence'),
        where('lastSeenMs', '>=', 0),
        orderBy('lastSeenMs', 'desc'),
        limit(100)
      ),
      (snap) => {
        const now = Date.now();
        const next: GlobalOnlinePlayer[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as {
            uid?: string;
            displayName?: string;
            elo?: number;
            teamId?: string;
            status?: GlobalOnlinePlayer['status'];
            roomCode?: string;
            lastSeenMs?: number;
          };
          if (!d.uid) return;
          if (typeof d.lastSeenMs !== 'number' || now - d.lastSeenMs > 15000) {
            return;
          }
          next.push({
            clientId: `fb_${d.uid}`,
            uid: d.uid,
            name: d.displayName || getOrCreateDefaultGuestHandle(),
            elo: Number(d.elo) || 1000,
            teamId: d.teamId || 'nfl_kc',
            status: d.status || 'ONLINE',
            roomCode: d.roomCode || null,
            lastSeenMs: d.lastSeenMs,
          });
        });
        setFbPlayers(next);
        setFbConnected(true);
        setFbRulesMissing(false);
      },
      (err) => {
        setFbConnected(false);
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        if (msg.includes('permission') || msg.includes('insufficient')) {
          setFbRulesMissing(true);
        }
        try {
          handleFirestoreError(err, OperationType.LIST, 'onlinePresence');
        } catch {
          // Non-fatal fallback
        }
      }
    );

    const staleSweep = window.setInterval(() => {
      const cutoff = Date.now() - 15000;
      setFbPlayers((prev) => {
        const fresh = prev.filter((p) => (p.lastSeenMs ?? 0) >= cutoff);
        return fresh.length === prev.length ? prev : fresh;
      });
    }, 3000);

    const unsubLobbies = onSnapshot(
      query(collection(db, 'lobbies'), where('isPublic', '==', true), limit(50)),
      (snap) => {
        const now = Date.now();
        const next: ServerRoomSummary[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as {
            roomId?: string;
            roomCode?: string;
            name?: string;
            mode?: 'SOLO' | 'COOP';
            status?: 'waiting' | 'ready' | 'live' | 'final';
            quarterLength?: number;
            hostTeam?: string;
            guestTeam?: string;
            evenTeams?: boolean;
            guestUid?: string;
            playerCount?: number;
            homeScore?: number;
            awayScore?: number;
            updatedAt?: { toMillis?: () => number };
          };
          const code = d.roomCode || d.roomId;
          if (!code || d.status === 'final') return;
          const updatedMs = d.updatedAt?.toMillis?.() ?? now;
          if ((d.status === 'waiting' || d.status === 'ready') && now - updatedMs > 600000) return;
          const qLen: 2 | 2.5 | 3 =
            d.quarterLength === 2 ? 2 : d.quarterLength === 3 ? 3 : 2.5;
          const mappedStatus: ServerRoomSummary['status'] =
            d.status === 'live' ? 'LIVE' : 'LOBBY';
          next.push({
            code,
            name: d.name || 'RETRO ARENA',
            mode: d.mode === 'COOP' ? 'COOP' : 'SOLO',
            matchmakingOpen: true,
            status: mappedStatus,
            quarterLength: qLen,
            teamAId: d.hostTeam || 'nfl_kc',
            teamBId: d.guestTeam || 'nfl_phi',
            evenTeams: Boolean(d.evenTeams),
            weather: 'SUN',
            teamACount: 1,
            teamBCount: d.guestUid || (d.playerCount ?? 1) >= 2 ? 1 : 0,
            spectatorCount: 0,
            myScore: Number(d.homeScore) || 0,
            oppScore: Number(d.awayScore) || 0,
            quarter: 1,
          });
        });
        setFbRooms(next);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'lobbies');
        } catch {
          // Non-fatal fallback
        }
      }
    );

    return () => {
      window.clearInterval(staleSweep);
      unsubPresence();
      unsubLobbies();
    };
  }, [fbActiveUid]);

  // Clean up Firebase presence & hosted room when leaving Arena view or closing tab
  useEffect(() => {
    if (!db || !fbActiveUid) return;
    const cleanupSelf = () => {
      void deleteDoc(doc(db!, 'onlinePresence', fbActiveUid)).catch(() => {});
      const currRoom = activeRoomRef.current;
      if (currRoom?.code && currRoom.hostClientId === `fb_${fbActiveUid}`) {
        void deleteDoc(doc(db!, 'lobbies', currRoom.code)).catch(() => {});
      }
    };
    window.addEventListener('pagehide', cleanupSelf);
    window.addEventListener('beforeunload', cleanupSelf);
    return () => {
      window.removeEventListener('pagehide', cleanupSelf);
      window.removeEventListener('beforeunload', cleanupSelf);
      cleanupSelf();
    };
  }, [fbActiveUid]);

  // Real-time Firestore listeners on active lobby (`lobbies/{roomId}`) & live match (`matches/{roomId}`)
  useEffect(() => {
    if (!db || !fbActiveUid || !activeRoom?.code) {
      setFbChatMessages([]);
      setFbGuestTeamId('');
      return;
    }
    const roomId = activeRoom.code.replace(/[^A-Z0-9_-]/g, '');
    if (!roomId) return;

    const unsubLobby = onSnapshot(
      doc(db, 'lobbies', roomId),
      (snap) => {
        if (!snap.exists()) {
          setActiveRoom((prev) =>
            prev && prev.code === roomId && prev.hostClientId.startsWith('fb_') ? null : prev
          );
          return;
        }
        const d = snap.data() as {
          roomId: string;
          roomCode: string;
          name: string;
          hostUid: string;
          hostName: string;
          hostElo: number;
          hostTeam: string;
          guestUid: string;
          guestName: string;
          guestElo: number;
          guestTeam: string;
          status: 'waiting' | 'ready' | 'live' | 'final';
          playerCount: number;
          isPublic: boolean;
          mode: 'SOLO' | 'COOP';
          quarterLength: number;
          evenTeams: boolean;
          homeScore: number;
          awayScore: number;
          messages?: Array<{
            id?: string;
            senderUid?: string;
            senderName?: string;
            side?: MemberSide;
            text?: string;
            ts?: number;
          }>;
        };
        setFbGuestTeamId(d.guestUid ? d.guestTeam || '' : '');
        const fbMembers: ServerRoomMember[] = [
          {
            clientId: `fb_${d.hostUid}`,
            uid: d.hostUid,
            name: d.hostName || 'Host',
            elo: Number(d.hostElo) || 1000,
            side: 'MY',
            position: lockedPos,
          },
        ];
        if (d.guestUid) {
          fbMembers.push({
            clientId: `fb_${d.guestUid}`,
            uid: d.guestUid,
            name: d.guestName || 'Player 2',
            elo: Number(d.guestElo) || 1000,
            side: 'OPP',
            position: lockedPos,
          });
        }
        if (Array.isArray(d.messages)) {
          const parsedMsgs: ServerRoomChatMessage[] = d.messages
            .filter(
              (m): m is NonNullable<typeof m> =>
                Boolean(m && typeof m.text === 'string' && m.text.trim())
            )
            .map((m, idx) => ({
              id: typeof m.id === 'string' && m.id ? m.id : `fb_msg_${idx}_${m.ts ?? 0}`,
              senderName:
                typeof m.senderName === 'string' && m.senderName ? m.senderName : 'PLAYER',
              side: (m.senderUid === d.hostUid ? 'MY' : 'OPP') as MemberSide,
              text: String(m.text),
              ts: typeof m.ts === 'number' ? m.ts : idx,
            }))
            .sort((a, b) => a.ts - b.ts);
          setFbChatMessages(parsedMsgs);
        } else {
          setFbChatMessages([]);
        }
        const qLen: 2 | 2.5 | 3 =
          d.quarterLength === 2 ? 2 : d.quarterLength === 3 ? 3 : 2.5;
        const mappedStatus: ServerRoomRecord['status'] =
          d.status === 'live' ? 'LIVE' : d.status === 'final' ? 'FINAL' : 'LOBBY';

        setActiveRoom((prev) => {
          if (!prev || prev.code !== (d.roomCode || d.roomId)) return prev;
          const usesFbRoster =
            prev.hostClientId.startsWith('fb_') ||
            prev.hostClientId === 'remote_host' ||
            prev.members.every((m) => m.clientId.startsWith('fb_'));
          return {
            ...prev,
            status: mappedStatus,
            teamAId: d.hostTeam || prev.teamAId,
            teamBId: d.guestTeam || prev.teamBId,
            evenTeams: Boolean(d.evenTeams),
            quarterLength: qLen,
            myScore: Number(d.homeScore) || 0,
            oppScore: Number(d.awayScore) || 0,
            hostClientId: usesFbRoster ? `fb_${d.hostUid}` : prev.hostClientId,
            members:
              usesFbRoster || Boolean(d.guestUid) || fbMembers.length > prev.members.length
                ? fbMembers
                : prev.members,
          };
        });

        if (d.status === 'live' && !liveSnapshotRef.current) {
          launchLiveRoomMatch({
            code: d.roomCode || d.roomId,
            name: d.name || 'RETRO BOWL ARENA',
            isPublic: Boolean(d.isPublic),
            matchmakingOpen: Boolean(d.isPublic),
            mode: d.mode === 'COOP' ? 'COOP' : 'SOLO',
            status: 'LIVE',
            quarterLength: qLen,
            teamAId: d.hostTeam || 'nfl_kc',
            teamBId: d.guestTeam || 'nfl_phi',
            evenTeams: Boolean(d.evenTeams),
            weather: 'SUN',
            hostClientId: `fb_${d.hostUid}`,
            myScore: Number(d.homeScore) || 0,
            oppScore: Number(d.awayScore) || 0,
            playSeed: Date.now(),
            latestPlay: 'MATCH LIVE ON GLOBAL SERVER',
            members: fbMembers,
            chat: [],
          });
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `lobbies/${roomId}`);
        } catch {
          // Non-fatal fallback
        }
      }
    );

    const unsubMatch = onSnapshot(
      doc(db, 'matches', roomId),
      (snap) => {
        if (!snap.exists()) return;
        const m = snap.data() as {
          roomId: string;
          hostUid: string;
          guestUid: string;
          teamAId: string;
          teamBId: string;
          mode: 'SOLO' | 'COOP';
          quarterLength: number;
          evenTeams: boolean;
          status: 'live' | 'final';
          homeScore: number;
          awayScore: number;
        };
        if (m.status === 'live' && !liveSnapshotRef.current) {
          const qLen: 2 | 2.5 | 3 =
            m.quarterLength === 2 ? 2 : m.quarterLength === 3 ? 3 : 2.5;
          setActiveRoom((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'LIVE',
                  teamAId: m.teamAId || prev.teamAId,
                  teamBId: m.teamBId || prev.teamBId,
                  myScore: Number(m.homeScore) || 0,
                  oppScore: Number(m.awayScore) || 0,
                }
              : prev
          );
          launchLiveRoomMatch({
            code: roomId,
            name: activeRoomRef.current?.name || 'RETRO BOWL ARENA',
            isPublic: true,
            matchmakingOpen: true,
            mode: m.mode === 'COOP' ? 'COOP' : 'SOLO',
            status: 'LIVE',
            quarterLength: qLen,
            teamAId: m.teamAId || 'nfl_kc',
            teamBId: m.teamBId || 'nfl_phi',
            evenTeams: Boolean(m.evenTeams),
            weather: 'SUN',
            hostClientId: `fb_${m.hostUid}`,
            myScore: Number(m.homeScore) || 0,
            oppScore: Number(m.awayScore) || 0,
            playSeed: Date.now(),
            latestPlay: 'MATCH LIVE ON GLOBAL SERVER',
            members: activeRoomRef.current?.members || [],
            chat: [],
          });
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `matches/${roomId}`);
        } catch {
          // Non-fatal fallback
        }
      }
    );

    return () => {
      unsubLobby();
      unsubMatch();
    };
  }, [fbActiveUid, activeRoom?.code, lockedPos, launchLiveRoomMatch]);

  const mergedOnlinePlayers = useMemo(() => {
    const map = new Map<string, GlobalOnlinePlayer>();
    for (const p of onlinePlayers) map.set(p.uid || p.clientId, p);
    for (const fp of fbPlayers) {
      if (!map.has(fp.uid)) map.set(fp.uid, fp);
    }
    return Array.from(map.values());
  }, [onlinePlayers, fbPlayers]);

  const mergedPublicRooms = useMemo(() => {
    const map = new Map<string, ServerRoomSummary>();
    for (const r of publicRooms) map.set(r.code, r);
    for (const fr of fbRooms) {
      if (!map.has(fr.code)) map.set(fr.code, fr);
    }
    return Array.from(map.values());
  }, [publicRooms, fbRooms]);

  const isServerConnected = wsConnected || httpConnected || fbConnected;

  const distinctOnlinePlayers = useMemo(
    () => mergedOnlinePlayers.filter((p) => isDistinctMember(p)),
    [mergedOnlinePlayers, isDistinctMember]
  );

  const createHostedRoom = (privateFlag: boolean, title?: string) => {
    setEloBanner(null);
    setNoOpponentModal(false);
    setLobbyErrorMsg(null);
    const cleanTitle = (title || roomNameInput).trim().slice(0, 48) || `${selectedFormat} ARENA`;
    const oppTeam = teamBId === teamAId ? 'nfl_dal' : teamBId;

    // Canonical Firebase Lobby path so Host & Guest always share the exact same `lobbies/{roomId}` doc
    if (db && fbActiveUid) {
      const fbCode = Math.random()
        .toString(36)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6)
        .padEnd(6, 'X');
      const lobbyPayload: ServerRoomRecord = {
        code: fbCode,
        name: cleanTitle,
        isPublic: !privateFlag,
        matchmakingOpen: !privateFlag,
        mode: selectedFormat === '1v1' ? 'SOLO' : 'COOP',
        status: 'LOBBY',
        quarterLength,
        teamAId,
        teamBId: oppTeam,
        evenTeams,
        weather: 'SUN',
        hostClientId: `fb_${fbActiveUid}`,
        myScore: 0,
        oppScore: 0,
        playSeed: Date.now(),
        latestPlay: 'LOBBY OPENED ON GLOBAL SERVER',
        members: [
          {
            clientId: `fb_${fbActiveUid}`,
            uid: fbActiveUid,
            name: resolvedPlayerName,
            elo: myElo,
            side: 'MY',
            position: lockedPos,
          },
        ],
        chat: [
          {
            id: 'sys_fb_open',
            senderName: 'SERVER',
            side: 'MY',
            text: `GLOBAL ROOM ${fbCode} READY. SHARE CODE TO BATTLE.`,
            ts: Date.now(),
            isSystem: true,
          },
        ],
      };
      setFbChatMessages([]);
      setFbGuestTeamId('');
      setActiveRoom(lobbyPayload);
      void setDoc(doc(db, 'lobbies', fbCode), {
        roomId: fbCode,
        roomCode: fbCode,
        name: cleanTitle,
        hostUid: fbActiveUid,
        hostName: resolvedPlayerName.slice(0, 40),
        hostElo: Math.max(100, Math.min(4000, Math.round(myElo))),
        hostTeam: teamAId.slice(0, 64),
        guestUid: '',
        guestName: '',
        guestElo: 1000,
        guestTeam: oppTeam.slice(0, 64),
        status: 'waiting',
        playerCount: 1,
        isPublic: !privateFlag,
        mode: selectedFormat === '1v1' ? 'SOLO' : 'COOP',
        quarterLength,
        evenTeams,
        homeScore: 0,
        awayScore: 0,
        messages: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
        .then(() => {
          setLobbyErrorMsg(null);
        })
        .catch((err) => {
          setLobbyErrorMsg('FIREBASE LOBBY SYNC ERROR — RETRYING...');
          try {
            handleFirestoreError(err, OperationType.WRITE, `lobbies/${fbCode}`);
          } catch {
            // Non-fatal fallback
          }
        });
      return;
    }

    const createPayload = {
      playerName: resolvedPlayerName,
      uid: myUid || undefined,
      elo: myElo,
      mode: selectedFormat === '1v1' ? 'SOLO' : 'COOP',
      isPublic: !privateFlag,
      matchmakingOpen: !privateFlag,
      quarterLength,
      teamAId,
      teamBId: oppTeam,
      evenTeams,
      weather: 'SUN',
      position: lockedPos,
      roomName: cleanTitle,
    };
    const sent = sendWs({
      type: 'room:create',
      ...createPayload,
    });
    if (!sent) {
      void postOnlineApi<{ room?: ServerRoomRecord; rooms?: ServerRoomSummary[] }>(
        '/api/online/rooms/create',
        createPayload
      ).then((res) => {
        if (res?.room) setActiveRoom(res.room);
        if (Array.isArray(res?.rooms)) setPublicRooms(res.rooms);
      });
    }
  };

  const handleJoinRoom = useCallback(
    (targetCode: string) => {
      const clean = targetCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!clean) return;
      setEloBanner(null);
      setLobbyErrorMsg(null);

      if (db && fbActiveUid) {
        void (async () => {
          try {
            const roomRef = doc(db, 'lobbies', clean);
            const snap = await getDoc(roomRef);
            if (!snap.exists()) {
              setEloBanner(`ROOM ${clean} NOT FOUND.`);
              return;
            }
            const d = snap.data() as {
              roomId: string;
              roomCode: string;
              name: string;
              hostUid: string;
              hostName: string;
              hostElo: number;
              hostTeam: string;
              guestUid: string;
              guestName: string;
              guestElo: number;
              guestTeam: string;
              isPublic: boolean;
              mode: 'SOLO' | 'COOP';
              status: 'waiting' | 'ready' | 'live' | 'final';
              quarterLength: number;
              evenTeams: boolean;
              homeScore: number;
              awayScore: number;
              messages?: Array<{
                id?: string;
                senderUid?: string;
                senderName?: string;
                side?: MemberSide;
                text?: string;
                ts?: number;
              }>;
            };
            if (d.status === 'live' || d.status === 'final') {
              setEloBanner('ROOM MATCH ALREADY IN PROGRESS OR FINISHED.');
              return;
            }
            if (d.guestUid && d.guestUid !== fbActiveUid) {
              setEloBanner('ROOM IS ALREADY FULL.');
              return;
            }
            const chosenGuestTeam =
              teamAId && teamAId !== d.hostTeam ? teamAId : d.guestTeam || 'nfl_phi';
            if (d.hostUid !== fbActiveUid && d.guestUid !== fbActiveUid) {
              await updateDoc(roomRef, {
                guestUid: fbActiveUid,
                guestName: resolvedPlayerName.slice(0, 40),
                guestElo: Math.max(100, Math.min(4000, Math.round(myElo))),
                guestTeam: chosenGuestTeam.slice(0, 64),
                status: 'ready',
                playerCount: 2,
                updatedAt: serverTimestamp(),
              });
            }
            const qLen: 2 | 2.5 | 3 =
              d.quarterLength === 2 ? 2 : d.quarterLength === 3 ? 3 : 2.5;
            setFbGuestTeamId(chosenGuestTeam);
            setActiveRoom({
              code: clean,
              name: d.name || 'RETRO BOWL ARENA',
              isPublic: Boolean(d.isPublic),
              matchmakingOpen: Boolean(d.isPublic),
              mode: d.mode === 'COOP' ? 'COOP' : 'SOLO',
              status: 'LOBBY',
              quarterLength: qLen,
              teamAId: d.hostTeam || 'nfl_kc',
              teamBId: chosenGuestTeam,
              evenTeams: Boolean(d.evenTeams),
              weather: 'SUN',
              hostClientId: `fb_${d.hostUid}`,
              myScore: Number(d.homeScore) || 0,
              oppScore: Number(d.awayScore) || 0,
              playSeed: Date.now(),
              latestPlay: 'JOINED GLOBAL ROOM',
              members: [
                {
                  clientId: `fb_${d.hostUid}`,
                  uid: d.hostUid,
                  name: d.hostName || 'Host',
                  elo: Number(d.hostElo) || 1000,
                  side: 'MY',
                  position: lockedPos,
                },
                ...(d.hostUid !== fbActiveUid
                  ? [
                      {
                        clientId: `fb_${fbActiveUid}`,
                        uid: fbActiveUid,
                        name: resolvedPlayerName,
                        elo: myElo,
                        side: 'OPP' as const,
                        position: lockedPos,
                      },
                    ]
                  : []),
              ],
              chat: [
                {
                  id: 'sys_fb_join',
                  senderName: 'SERVER',
                  side: 'MY',
                  text: `JOINED ROOM ${clean}. READY FOR KICKOFF.`,
                  ts: Date.now(),
                  isSystem: true,
                },
              ],
            });
          } catch (err) {
            setLobbyErrorMsg('UNABLE TO JOIN LOBBY — CHECK ROOM CODE.');
            try {
              handleFirestoreError(err, OperationType.WRITE, `lobbies/${clean}`);
            } catch {
              // Non-fatal fallback
            }
          }
        })();
        return;
      }

      const joinPayload = {
        code: clean,
        playerName: resolvedPlayerName,
        uid: myUid || undefined,
        elo: myElo,
        side: 'OPP',
        position: lockedPos,
      };
      const sent = sendWs({
        type: 'room:join',
        ...joinPayload,
      });
      if (!sent) {
        void postOnlineApi<{ room?: ServerRoomRecord; rooms?: ServerRoomSummary[]; error?: string }>(
          '/api/online/rooms/join',
          joinPayload
        ).then((res) => {
          if (res?.room) {
            setActiveRoom(res.room);
            launchLiveRoomMatch(res.room);
          } else if (res?.error) {
            setEloBanner(res.error.toUpperCase());
          }
          if (Array.isArray(res?.rooms)) setPublicRooms(res.rooms);
        });
      }
    },
    [fbActiveUid, launchLiveRoomMatch, lockedPos, myElo, myUid, postOnlineApi, resolvedPlayerName, sendWs, teamAId]
  );

  // Auto-join open Firebase room immediately if matchmaking search detects one
  useEffect(() => {
    if (!isSearching || !db || !fbActiveUid || activeRoom) return;
    const joinableFbRoom = fbRooms.find((r) => r.status === 'LOBBY' && r.teamBCount === 0);
    if (joinableFbRoom) {
      if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
      setIsSearching(false);
      handleJoinRoom(joinableFbRoom.code);
    }
  }, [isSearching, fbRooms, fbActiveUid, activeRoom, handleJoinRoom]);

  const handleQuickMatchmake = async () => {
    setEloBanner(null);
    setNoOpponentModal(false);

    // Check Firebase open lobbies immediately when WS/HTTP are unavailable
    if (db && fbActiveUid && !wsConnected) {
      try {
        const snap = await getDocs(
          query(collection(db, 'lobbies'), where('isPublic', '==', true), limit(50))
        );
        const now = Date.now();
        let openCode: string | null = null;
        snap.forEach((docSnap) => {
          if (openCode) return;
          const d = docSnap.data() as {
            roomCode?: string;
            roomId?: string;
            hostUid?: string;
            guestUid?: string;
            status?: string;
            updatedAt?: { toMillis?: () => number };
          };
          const updatedMs = d.updatedAt?.toMillis?.() ?? now;
          const code = d.roomCode || d.roomId;
          if (
            code &&
            d.status === 'waiting' &&
            !d.guestUid &&
            d.hostUid !== fbActiveUid &&
            now - updatedMs <= 600000
          ) {
            openCode = code;
          }
        });
        if (openCode) {
          handleJoinRoom(openCode);
          return;
        }
      } catch {
        // Continue to search queue fallback
      }
    }

    setIsSearching(true);
    const findPayload = {
      playerName: resolvedPlayerName,
      uid: myUid || undefined,
      elo: myElo,
      preferredMode: selectedFormat === '1v1' ? 'SOLO' : 'COOP',
      preferredPosition: lockedPos,
    };
    const sent = sendWs({
      type: 'matchmake:find',
      ...findPayload,
    });
    if (!sent) {
      void postOnlineApi<{
        matched?: boolean;
        room?: ServerRoomRecord | null;
        queueSize?: number;
      }>('/api/online/matchmake/find', findPayload).then((res) => {
        if (res?.matched && res.room) {
          if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
          setIsSearching(false);
          setActiveRoom(res.room);
        } else if (typeof res?.queueSize === 'number') {
          setQueueSize(res.queueSize);
        }
      });
    }
    if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
    const waitMs = wsConnected || httpConnected ? 6500 : 3500;
    searchTimeoutRef.current = window.setTimeout(() => {
      const joinableFbRoom = fbRooms.find((r) => r.status === 'LOBBY' && r.teamBCount === 0);
      if (joinableFbRoom && db && fbActiveUid) {
        setIsSearching(false);
        handleJoinRoom(joinableFbRoom.code);
        return;
      }
      setIsSearching((searching) => {
        if (searching) {
          if (!sendWs({ type: 'matchmake:cancel' })) {
            void postOnlineApi('/api/online/matchmake/cancel');
          }
          setNoOpponentModal(true);
        }
        return false;
      });
    }, waitMs);
  };

  const handleCancelSearch = () => {
    if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
    setIsSearching(false);
    if (!sendWs({ type: 'matchmake:cancel' })) {
      void postOnlineApi('/api/online/matchmake/cancel');
    }
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    createHostedRoom(isPrivateRoom, roomNameInput);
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
    if (!sendWs({ type: 'room:start' })) {
      void postOnlineApi<{ room?: ServerRoomRecord }>('/api/online/rooms/start').then((res) => {
        if (res?.room) setActiveRoom(res.room);
      });
    }
    if (db && fbActiveUid && activeRoom.code) {
      const oppMember = distinctOpponents[0];
      void setDoc(doc(db, 'matches', activeRoom.code), {
        roomId: activeRoom.code,
        hostUid: fbActiveUid,
        guestUid: (oppMember?.uid || '').slice(0, 128),
        teamAId: activeRoom.teamAId.slice(0, 64),
        teamBId: activeRoom.teamBId.slice(0, 64),
        mode: activeRoom.mode,
        quarterLength: activeRoom.quarterLength,
        evenTeams: Boolean(activeRoom.evenTeams),
        status: 'live',
        homeScore: 0,
        awayScore: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      void updateDoc(doc(db, 'lobbies', activeRoom.code), {
        status: 'live',
        homeScore: 0,
        awayScore: 0,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setActiveRoom((prev) => (prev ? { ...prev, status: 'LIVE' } : prev));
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
    } else if (account || fbActiveUid) {
      const updatedRank = await upsertMyRankingProfile({
        uid: account?.id || fbActiveUid || fallbackGuestUid,
        displayName: resolvedPlayerName,
        region: account?.region ?? 'US',
        countryCode: account?.countryCode ?? 'US',
        favoriteTeamId: activeRoom.teamAId,
        position: lockedPos,
        save: activeSave,
        onlineEloDelta: { won, oppElo, margin },
      });
      setEloBanner(
        `${won ? 'VICTORY' : 'FINAL'} (${myScore}-${oppScore}) · NOW ${updatedRank.onlineElo} ELO (${updatedRank.onlineLeague})`
      );
    }

    const tA = getTeamById(activeRoom.teamAId);
    const tB = getTeamById(activeRoom.teamBId);
    void recordOnlineMatchToFirestore({
      mode: activeRoom.mode === 'COOP' ? 'COOP_VS_PVP' : 'SOLO_PVP',
      homeTeamName: tA.name,
      awayTeamName: tB.name,
      homeScore: myScore,
      awayScore: oppScore,
      hostUid: fbActiveUid || myUid || undefined,
      participantUids: activeRoom.members
        .map((m) => m.uid)
        .filter((u): u is string => Boolean(u)),
    });

    const isRoomHost =
      activeRoom.hostClientId === serverClientId ||
      activeRoom.hostClientId === httpClientId ||
      (fbActiveUid !== null && activeRoom.hostClientId === `fb_${fbActiveUid}`);
    if (db && fbActiveUid && activeRoom.code && isRoomHost) {
      const clampedHome = Math.max(0, Math.min(200, Math.round(myScore)));
      const clampedAway = Math.max(0, Math.min(200, Math.round(oppScore)));
      void updateDoc(doc(db, 'lobbies', activeRoom.code), {
        status: 'final',
        homeScore: clampedHome,
        awayScore: clampedAway,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      void updateDoc(doc(db, 'matches', activeRoom.code), {
        status: 'final',
        homeScore: clampedHome,
        awayScore: clampedAway,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    const outcomePayload = {
      playSeed: activeRoom.playSeed,
      myScore,
      oppScore,
      isGameOver: true,
      latestPlay: `FINAL: ${tA.shortName} ${myScore} - ${oppScore} ${tB.shortName}`,
    };
    if (!sendWs({ type: 'room:play_outcome', ...outcomePayload })) {
      void postOnlineApi('/api/online/rooms/outcome', outcomePayload);
    }
    setLiveSnapshot(null);
  };

  const sendLobbyChatMessage = useCallback(
    (rawText: string) => {
      if (!activeRoom || !rawText.trim()) return;
      const text = rawText.trim().slice(0, 200);
      if (db && fbActiveUid && activeRoom.code) {
        const roomId = activeRoom.code.replace(/[^A-Z0-9_-]/g, '');
        if (roomId) {
          const isRoomHost = activeRoom.hostClientId === `fb_${fbActiveUid}`;
          const msgPayload = {
            id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            senderUid: fbActiveUid,
            senderName: resolvedPlayerName.slice(0, 40),
            side: (isRoomHost ? 'MY' : 'OPP') as MemberSide,
            text,
            ts: Date.now(),
          };
          void updateDoc(doc(db, 'lobbies', roomId), {
            messages: arrayUnion(msgPayload),
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            setLobbyErrorMsg('CHAT SYNC ERROR — RETRYING...');
            try {
              handleFirestoreError(err, OperationType.UPDATE, `lobbies/${roomId}`);
            } catch {
              // Non-fatal fallback
            }
          });
        }
        return;
      }
      const sent = sendWs({ type: 'room:chat', text });
      if (!sent) {
        void postOnlineApi<{ room?: ServerRoomRecord }>('/api/online/rooms/chat', { text }).then(
          (res) => {
            if (res?.room) {
              setActiveRoom(res.room);
            } else {
              const me = activeRoom.members.find((m) => !isDistinctMember(m));
              const localMsg: ServerRoomChatMessage = {
                id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                senderName: resolvedPlayerName,
                side: me?.side || 'MY',
                position: lockedPos,
                text,
                ts: Date.now(),
              };
              setActiveRoom((prev) =>
                prev ? { ...prev, chat: [...prev.chat, localMsg].slice(-80) } : prev
              );
            }
          }
        );
      }
    },
    [activeRoom, fbActiveUid, isDistinctMember, lockedPos, postOnlineApi, resolvedPlayerName, sendWs]
  );

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendLobbyChatMessage(chatInput);
    setChatInput('');
  };

  const handleLeaveRoom = () => {
    if (db && fbActiveUid && activeRoom?.code) {
      const isRoomHost =
        activeRoom.hostClientId === serverClientId ||
        activeRoom.hostClientId === httpClientId ||
        activeRoom.hostClientId === `fb_${fbActiveUid}`;
      if (isRoomHost) {
        void deleteDoc(doc(db, 'lobbies', activeRoom.code)).catch(() => {});
      } else {
        void updateDoc(doc(db, 'lobbies', activeRoom.code), {
          guestUid: '',
          guestName: '',
          guestElo: 1000,
          guestTeam: activeRoom.teamBId.slice(0, 64),
          status: 'waiting',
          playerCount: 1,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
    if (!sendWs({ type: 'room:leave' })) {
      void postOnlineApi('/api/online/rooms/leave');
    }
    setActiveRoom(null);
    setLiveSnapshot(null);
    setFbChatMessages([]);
  };

  if (activeRoom && activeRoom.status === 'LIVE' && liveSnapshot) {
    const teamA = getTeamById(activeRoom.teamAId);
    const teamB = getTeamById(activeRoom.teamBId);
    const isRoomHost =
      activeRoom.hostClientId === serverClientId ||
      activeRoom.hostClientId === httpClientId ||
      (fbActiveUid !== null && activeRoom.hostClientId === `fb_${fbActiveUid}`);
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
        playerName={resolvedPlayerName}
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
        onLiveScoreChange={(myScore, oppScore) => {
          if (db && fbActiveUid && activeRoom.code && isRoomHost) {
            const hScore = Math.max(0, Math.min(200, Math.round(myScore)));
            const aScore = Math.max(0, Math.min(200, Math.round(oppScore)));
            void updateDoc(doc(db, 'lobbies', activeRoom.code), {
              homeScore: hScore,
              awayScore: aScore,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
            void updateDoc(doc(db, 'matches', activeRoom.code), {
              homeScore: hScore,
              awayScore: aScore,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }}
        onSyncCompletedMatch={(myScore, oppScore) => void handleSyncOnlineMatch(myScore, oppScore)}
        onAbort={() => {
          handleLeaveRoom();
        }}
      />
    );
  }

  const noOpponentDialog = noOpponentModal && (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rb-wire-box bg-[#2855FF] max-w-md w-full p-5 space-y-4">
        <div className="text-[11px] text-[#E8C14B] leading-relaxed text-center">
          WAITING FOR ANOTHER GLOBAL PLAYER
        </div>
        <p className="text-[8px] text-white leading-relaxed text-center">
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
              className="rb-pixel-btn bg-[#39B44A] text-white py-2.5 text-[9px]"
            >
              CAREER / EXHIBITION
            </button>
          )}
          <button
            type="button"
            onClick={() => setNoOpponentModal(false)}
            className="rb-pixel-btn bg-[#C82323] text-white py-2 text-[8px]"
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
    const isHost =
      activeRoom.hostClientId === serverClientId ||
      activeRoom.hostClientId === httpClientId ||
      (fbActiveUid !== null && activeRoom.hostClientId === `fb_${fbActiveUid}`);

    return (
      <div className="max-w-[1160px] mx-auto px-4 py-6 space-y-5" style={{ ['--rb-stage-bg' as string]: '#2855FF' }}>
        {noOpponentDialog}

        {eloBanner && (
          <div className="rb-wire-box p-3 text-[9px] text-[#E8C14B]">
            {eloBanner}
          </div>
        )}

        <div className="rb-wire-box p-4 flex flex-wrap items-center justify-between gap-4">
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
              <span className={copied ? 'text-[#39B44A]' : 'text-[#E8C14B]'}>{copied ? 'OK' : '#'}</span>
              CODE: {activeRoom.code}
            </button>
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="rb-pixel-btn bg-[#C82323] text-white px-3 py-2 text-[8px]"
            >
              X LEAVE ROOM
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rb-wire-box p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white pb-2">
              <span className="text-[9px] text-[#E8C14B]">
                SQUAD LINEUPS ({mergedOnlinePlayers.length} GLOBAL PLAYERS ONLINE)
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[8px] text-white">POS:</span>
                <select
                  value={lockedPos}
                  onChange={(e) => {
                    const p = e.target.value as Position;
                    setLockedPos(p);
                    const meMember = activeRoom.members.find((m) => !isDistinctMember(m));
                    const slotPayload = {
                      side: meMember?.side || 'MY',
                      position: p,
                    };
                    if (!sendWs({ type: 'room:select_slot', ...slotPayload })) {
                      void postOnlineApi<{ room?: ServerRoomRecord }>(
                        '/api/online/rooms/select-slot',
                        slotPayload
                      ).then((res) => {
                        if (res?.room) {
                          setActiveRoom(res.room);
                        } else {
                          setActiveRoom((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  members: prev.members.map((m) =>
                                    !isDistinctMember(m) ? { ...m, position: p } : m
                                  ),
                                }
                              : prev
                          );
                        }
                      });
                    }
                  }}
                  className="bg-[#062B66] border-2 border-white px-2 py-1 text-[9px] text-[#E8C14B]"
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
              <div className="bg-[#062B66] border-2 border-white p-3 space-y-2">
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
                      {m.name} {!isDistinctMember(m) ? '(YOU)' : ''}
                    </span>
                    <span className="text-[#39B44A]">
                      {m.position || 'QB'} · {m.elo}
                    </span>
                  </div>
                ))}
              </div>

              <div className="bg-[#062B66] border-2 border-white p-3 space-y-2">
                <div className="text-[8px] text-[#FF4040] flex items-center gap-2">
                  <TeamLogo team={teamB} size="xs" />
                  <span>AWAY ({oppSideMembers.length})</span>
                </div>
                {oppSideMembers.length === 0 ? (
                  <div className="text-[8px] text-white/80 leading-relaxed py-2">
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
                        {m.name} {!isDistinctMember(m) ? '(YOU)' : ''}
                      </span>
                      <span className="text-[#E8C14B]">
                        {m.position || 'QB'} · {m.elo}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {lobbyErrorMsg && (
              <div className="bg-[#C82323] border-2 border-white px-3 py-2 text-[8px] text-white">
                {lobbyErrorMsg}
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                disabled={!hasLiveOpponent || !isHost}
                onClick={handleLaunchRoomMatch}
                className={`rb-pixel-btn w-full py-3 px-5 text-[10px] flex items-center justify-center gap-2 ${
                  hasLiveOpponent && isHost
                    ? 'bg-[#E8C14B] text-black'
                    : 'bg-[#404040] text-white/60 cursor-not-allowed'
                }`}
                style={hasLiveOpponent && isHost ? { textShadow: 'none' } : undefined}
              >
                <PixelPlayArrow color={hasLiveOpponent && isHost ? '#000000' : '#94A3B8'} />
                {!hasLiveOpponent
                  ? 'WAITING FOR LIVE OPPONENT TO JOIN'
                  : isHost
                    ? 'LAUNCH MATCH ▸'
                    : 'WAITING FOR HOST TO LAUNCH'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rb-wire-box p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between border-b-2 border-white pb-2">
              <span className="text-[9px] text-[#E8C14B]">LOBBY CHAT</span>
              <span className="text-[7px] text-[#4ADE80]">
                {fbGuestTeamId ? `${getTeamById(fbGuestTeamId).shortName} READY` : hasLiveOpponent ? '2/2 CONNECTED' : '1/2 WAITING'}
              </span>
            </div>
            <div className="bg-[#062B66] border-2 border-white p-3 h-44 overflow-y-auto space-y-2 text-[8px] leading-relaxed">
              {[...activeRoom.chat, ...fbChatMessages]
                .filter((msg, idx, arr) => arr.findIndex((x) => x.id === msg.id) === idx)
                .sort((a, b) => a.ts - b.ts)
                .map((c) => (
                  <div key={c.id} className={c.isSystem ? 'text-[#E8C14B]' : 'text-white'}>
                    <span className="text-[#E8C14B]">{c.senderName}: </span>
                    <span>{c.text}</span>
                  </div>
                ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['HS, College, or NFL?', 'Ready!', '1v1 Exhibition?', 'GG!'].map((presetMsg) => (
                <button
                  key={presetMsg}
                  type="button"
                  onClick={() => sendLobbyChatMessage(presetMsg)}
                  className="bg-[#062B66] hover:bg-[#2855FF] border border-white/80 px-2 py-1 text-[7px] text-[#E8C14B] cursor-pointer"
                >
                  {presetMsg}
                </button>
              ))}
            </div>
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="SEND HUDDLE MSG..."
                className="flex-1 bg-[#062B66] border-2 border-white px-3 py-2 text-[8px] text-white focus:outline-none"
              />
              <button
                type="submit"
                className="rb-pixel-btn bg-[#E8C14B] text-black px-3 py-2 text-[8px]"
                style={{ textShadow: 'none' }}
              >
                SEND
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 py-6 space-y-6" style={{ ['--rb-stage-bg' as string]: '#2855FF' }}>
      {noOpponentDialog}

      {eloBanner && (
        <div className="rb-wire-box p-3 text-[9px] text-[#E8C14B]">
          {eloBanner}
        </div>
      )}

      {fbRulesMissing && (
        <div className="rb-wire-box bg-[#C82323] p-3 text-[8px] text-white leading-relaxed">
          FIREBASE PERMISSION DENIED ON RETRO-BOWL-CAREER — PUBLISH FIRESTORE.RULES IN FIREBASE CONSOLE → FIRESTORE DATABASE → RULES TO ENABLE GLOBAL CLOUD LOBBIES.
        </div>
      )}

      <div className="rb-wire-box p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <RetroSectionTitle title="ONLINE ARENA · 1V1 TO 5V5" />
          <p className="text-[8px] text-white/90 mt-1 leading-relaxed">
            CONNECTED TO GLOBAL MULTIPLAYER SERVER — MATCH AGAINST LIVE PLAYERS WORLDWIDE.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-3 py-1.5 border-2 text-[8px] ${
              isServerConnected
                ? 'bg-[#062B66] border-[#39B44A] text-[#39B44A]'
                : 'bg-[#C82323] border-white text-white'
            }`}
          >
            {isServerConnected
              ? `${mergedOnlinePlayers.length} ONLINE ${fbConnected ? 'FIREBASE+GLOBAL' : 'GLOBAL'} (${distinctOnlinePlayers.length} OTHERS)`
              : 'CONNECTING SERVER...'}
          </span>
          <span className={`px-3 py-1.5 border-2 text-[8px] ${getLeagueBadgeColor(getEloLeague(myElo))}`}>
            {myElo} ELO · {getEloLeague(myElo)}
          </span>
          <button
            type="button"
            onClick={onOpenRankings}
            className="rb-pixel-btn bg-[#E8C14B] text-black px-3.5 py-2 text-[8px]"
          >
            LEADERBOARDS
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rb-wire-box p-4 space-y-4">
          <div className="text-[9px] text-[#E8C14B] border-b-2 border-white pb-2">
            MATCHMAKING &amp; HOST
          </div>

          <div className="space-y-1.5">
            <label className="block text-[8px] text-white/90">HANDLE</label>
            <input
              type="text"
              maxLength={22}
              value={playerName}
              onChange={(e) => {
                manualNameEditedRef.current = true;
                setPlayerName(e.target.value);
              }}
              className="w-full bg-[#062B66] border-2 border-white px-3 py-2 text-[9px] text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[8px] text-white/90">FORMAT (1V1 – 5V5)</label>
            <div className="grid grid-cols-5 gap-1.5">
              {(['1v1', '2v2', '3v3', '4v4', '5v5'] as TeamSizeFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setSelectedFormat(fmt)}
                  className={`py-2 text-[8px] border-2 border-white ${
                    selectedFormat === fmt
                      ? 'bg-[#E8C14B] text-black'
                      : 'bg-[#062B66] text-white'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 min-w-0">
            <label className="space-y-1 min-w-0">
              <span className="block text-[8px] text-white/90">POSITION</span>
              <select
                value={lockedPos}
                onChange={(e) => setLockedPos(e.target.value as Position)}
                className="w-full bg-[#062B66] border-2 border-white px-2 py-2 text-[9px] text-[#E8C14B]"
              >
                {ALL_ARENA_POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 min-w-0">
              <span className="block text-[8px] text-white/90">QUARTERS</span>
              <select
                value={quarterLength}
                onChange={(e) => setQuarterLength(Number(e.target.value) as 2 | 2.5 | 3)}
                className="w-full bg-[#062B66] border-2 border-white px-2 py-2 text-[9px] text-white"
              >
                <option value={2}>2:00</option>
                <option value={2.5}>2:30</option>
                <option value={3}>3:00</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <span className="block text-[8px] text-white/90">YOUR TEAM</span>
              <div className="flex flex-wrap gap-1">
                {(['ALL', 'NFL', 'FBS', 'FCS', 'D2', 'HS'] as ArenaEraTab[]).map((tab) => (
                  <button
                    key={`a_${tab}`}
                    type="button"
                    onClick={() => setTeamAEraTab(tab)}
                    className={`px-1.5 py-0.5 border text-[6px] cursor-pointer ${
                      teamAEraTab === tab
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#062B66] text-white border-white/50'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={teamASearch}
                onChange={(e) => setTeamASearch(e.target.value)}
                placeholder="SEARCH TEAM OR CITY..."
                className="w-full bg-[#062B66] border border-white/70 px-2 py-1 text-[7px] text-white placeholder:text-white/50"
              />
              <select
                value={teamAId}
                onChange={(e) => setTeamAId(e.target.value)}
                className="w-full bg-[#062B66] border-2 border-white px-2 py-2 text-[8px] text-white"
              >
                {(() => {
                  const selA = getTeamById(teamAId);
                  const qA = teamASearch.trim().toLowerCase();
                  const baseA =
                    teamAEraTab === 'NFL'
                      ? NFL_TEAMS
                      : teamAEraTab === 'HS'
                        ? HIGH_SCHOOL_TEAMS
                        : teamAEraTab === 'FBS' || teamAEraTab === 'FCS' || teamAEraTab === 'D2'
                          ? COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === teamAEraTab)
                          : [...NFL_TEAMS, ...COLLEGE_TEAMS, ...HIGH_SCHOOL_TEAMS];
                  const listA: typeof baseA = [];
                  for (let i = 0; i < baseA.length; i++) {
                    const t = baseA[i];
                    if (qA && !t.name.toLowerCase().includes(qA) && !t.city.toLowerCase().includes(qA)) continue;
                    listA.push(t);
                    if (listA.length >= 120) break;
                  }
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
              <span className="block text-[8px] text-white/90">OPPONENT</span>
              <div className="flex flex-wrap gap-1">
                {(['ALL', 'NFL', 'FBS', 'FCS', 'D2', 'HS'] as ArenaEraTab[]).map((tab) => (
                  <button
                    key={`b_${tab}`}
                    type="button"
                    onClick={() => setTeamBEraTab(tab)}
                    className={`px-1.5 py-0.5 border text-[6px] cursor-pointer ${
                      teamBEraTab === tab
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#062B66] text-white border-white/50'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={teamBSearch}
                onChange={(e) => setTeamBSearch(e.target.value)}
                placeholder="SEARCH TEAM OR CITY..."
                className="w-full bg-[#062B66] border border-white/70 px-2 py-1 text-[7px] text-white placeholder:text-white/50"
              />
              <select
                value={teamBId}
                onChange={(e) => setTeamBId(e.target.value)}
                className="w-full bg-[#062B66] border-2 border-white px-2 py-2 text-[8px] text-white"
              >
                {(() => {
                  const selB = getTeamById(teamBId);
                  const qB = teamBSearch.trim().toLowerCase();
                  const baseB =
                    teamBEraTab === 'NFL'
                      ? NFL_TEAMS
                      : teamBEraTab === 'HS'
                        ? HIGH_SCHOOL_TEAMS
                        : teamBEraTab === 'FBS' || teamBEraTab === 'FCS' || teamBEraTab === 'D2'
                          ? COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === teamBEraTab)
                          : [...NFL_TEAMS, ...COLLEGE_TEAMS, ...HIGH_SCHOOL_TEAMS];
                  const listB: typeof baseB = [];
                  for (let i = 0; i < baseB.length; i++) {
                    const t = baseB[i];
                    if (qB && !t.name.toLowerCase().includes(qB) && !t.city.toLowerCase().includes(qB)) continue;
                    listB.push(t);
                    if (listB.length >= 120) break;
                  }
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
              disabled={!isServerConnected}
              onClick={handleQuickMatchmake}
              className="rb-pixel-btn bg-[#39B44A] text-white w-full py-3 text-[9px] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <PixelPlayArrow color="#E8C14B" />
              QUICK MATCH ({selectedFormat})
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCancelSearch}
              className="rb-pixel-btn bg-[#C82323] text-white w-full py-3 text-[9px] flex items-center justify-center gap-2"
            >
              X SEARCHING GLOBAL QUEUE ({queueSize}) · CANCEL
            </button>
          )}

          <form onSubmit={handleCreateRoom} className="border-t-2 border-white pt-4 space-y-3">
            <div className="text-[8px] text-[#E8C14B]">HOST CUSTOM ROOM</div>
            <input
              type="text"
              value={roomNameInput}
              onChange={(e) => setRoomNameInput(e.target.value)}
              placeholder="ROOM TITLE..."
              className="w-full bg-[#062B66] border-2 border-white px-3 py-2 text-[8px] text-white"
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
              disabled={!isServerConnected}
              className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[9px] disabled:opacity-50"
            >
              + CREATE {selectedFormat} ROOM
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {/* Global Online Players Real-Time Directory */}
          <div className="rb-wire-box p-4 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-white pb-2">
              <span className="text-[9px] text-[#E8C14B]">
                GLOBAL ONLINE PLAYERS ({mergedOnlinePlayers.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!sendWs({ type: 'presence:sync' })) {
                    void refreshHttpOnlineState();
                  }
                  void refreshFirebaseDirectory();
                }}
                className="rb-pixel-btn px-2.5 py-1 bg-[#2855FF] text-[7px] text-white"
              >
                REFRESH
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {mergedOnlinePlayers.length === 0 ? (
                <div className="bg-[#062B66] border-2 border-white p-4 text-center text-[8px] text-white/80">
                  CONNECTING TO GLOBAL PRESENCE SERVER...
                </div>
              ) : (
                mergedOnlinePlayers.map((p) => {
                  const pTeam = getTeamById(p.teamId);
                  const isMe = !isDistinctMember(p);
                  return (
                    <div
                      key={p.clientId}
                      className={`bg-[#062B66] border-2 p-2.5 flex items-center justify-between gap-2 ${
                        isMe ? 'border-[#E8C14B]' : 'border-white'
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
                          className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1 text-[7px] shrink-0"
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
          <div className="rb-wire-box p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white pb-2">
              <span className="text-[9px] text-[#E8C14B]">
                OPEN GLOBAL ROOMS ({mergedPublicRooms.length})
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  className="w-28 bg-[#062B66] border-2 border-white px-2.5 py-1.5 text-[8px] text-white uppercase"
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
              {mergedPublicRooms.length === 0 ? (
                <div className="bg-[#062B66] border-2 border-white p-6 text-center text-[9px] text-white/85 leading-relaxed">
                  NO OPEN GLOBAL ROOMS RIGHT NOW — HIT QUICK MATCH OR CREATE A ROOM.
                </div>
              ) : (
                mergedPublicRooms.map((r) => {
                  const tA = getTeamById(r.teamAId);
                  const tB = getTeamById(r.teamBId);
                  const liveCount = r.teamACount + r.teamBCount;
                  return (
                    <div
                      key={r.code}
                      className="bg-[#062B66] border-2 border-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-[#E8C14B] text-black px-2 py-0.5 text-[8px] border border-white">
                            {r.mode}
                          </span>
                          <span className="text-[9px] text-white">{r.name}</span>
                        </div>
                        <div className="text-[8px] text-white/85 mt-2 flex items-center gap-1.5 flex-wrap">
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
                        className="rb-pixel-btn bg-[#39B44A] text-white px-3.5 py-2 text-[8px] flex items-center gap-1.5"
                      >
                        <PixelPlayArrow color="#E8C14B" />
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
