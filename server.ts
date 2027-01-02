import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';

type Position = 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'CB' | 'S' | 'K';
type TeamSide = 'MY' | 'OPP';
type MemberSide = TeamSide | 'SPECTATOR';
type RoomMode = 'SOLO' | 'COOP';
type MatchPrefMode = 'ANY' | 'COOP' | 'SOLO';
type RoomStatus = 'LOBBY' | 'LIVE' | 'FINAL';
type WeatherType = 'SUN' | 'RAIN' | 'SNOW' | 'WIND' | 'STORM' | 'FOG' | 'BLIZZARD';

const VALID_POSITIONS = new Set<Position>(['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K']);
const VALID_WEATHERS = new Set<WeatherType>(['SUN', 'RAIN', 'SNOW', 'WIND', 'STORM', 'FOG', 'BLIZZARD']);
const QUICKMATCH_TEAMS = ['nfl_kc', 'nfl_phi', 'nfl_buf', 'nfl_sf', 'nfl_bal', 'nfl_det', 'nfl_cin', 'nfl_dal', 'nfl_min', 'nfl_mia', 'nfl_gb', 'nfl_hou'];

interface RoomMember {
  clientId: string;
  uid?: string;
  name: string;
  elo: number;
  side: MemberSide;
  position?: Position;
}

interface RoomChatMessage {
  id: string;
  senderName: string;
  side: MemberSide;
  position?: Position;
  text: string;
  ts: number;
  isSystem?: boolean;
}

interface RoomRecord {
  code: string;
  name: string;
  isPublic: boolean;
  matchmakingOpen: boolean;
  mode: RoomMode;
  status: RoomStatus;
  quarterLength: 2 | 2.5 | 3;
  teamAId: string;
  teamBId: string;
  evenTeams?: boolean;
  difficulty?: string;
  player1Ready?: boolean;
  player2Ready?: boolean;
  countdownEndsAt?: number;
  weather: WeatherType;
  hostClientId: string;
  quarter: number;
  clockSec: number;
  myScore: number;
  oppScore: number;
  possession: TeamSide;
  ballYard: number;
  down: number;
  yardsToGo: number;
  playSeed: number;
  latestPlay: string;
  members: RoomMember[];
  chat: RoomChatMessage[];
  createdAt: number;
}

interface ClientSocketMeta {
  ws?: WebSocket;
  clientId: string;
  uid?: string;
  name: string;
  elo: number;
  teamId: string;
  roomCode: string | null;
  isAlive: boolean;
  lastSeenAt: number;
}

interface MatchmakingEntry {
  clientId: string;
  preferredMode: MatchPrefMode;
  preferredPosition?: Position;
  queuedAt: number;
}

interface StoredAccount {
  id: string;
  username: string;
  usernameLower: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  region: 'US' | 'INTL';
  countryCode: string;
  favoriteTeamId: string;
  onlineElo: number;
  onlineWins: number;
  onlineLosses: number;
  legacyScore: number;
  careerTitles: number;
  careerYards: number;
  careerTDs: number;
  careerGames: number;
  position: Position;
  starRating: number;
  saves: unknown[];
  createdAt: number;
  updatedAt: number;
}

interface AccountStoreFile {
  tokenSecret: string;
  accounts: StoredAccount[];
}

const DATA_DIR = path.resolve('data');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');

function loadAccountStore(): AccountStoreFile {
  try {
    if (fs.existsSync(ACCOUNTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8')) as AccountStoreFile;
      if (parsed && Array.isArray(parsed.accounts) && typeof parsed.tokenSecret === 'string') {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh store
  }
  return {
    tokenSecret: crypto.randomBytes(32).toString('hex'),
    accounts: [],
  };
}

const accountStore: AccountStoreFile = loadAccountStore();

function persistAccountStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${ACCOUNTS_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(accountStore, null, 2), 'utf8');
    fs.renameSync(tmp, ACCOUNTS_FILE);
  } catch (err) {
    console.error('Failed to persist accounts:', err);
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function signAccountToken(accountId: string): string {
  const payload = Buffer.from(JSON.stringify({ id: accountId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', accountStore.tokenSecret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAccountToken(token: string | undefined): StoredAccount | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.', 2);
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', accountStore.tokenSecret).update(payload).digest('base64url');
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { id?: string };
    if (!decoded.id) return null;
    return accountStore.accounts.find((acc) => acc.id === decoded.id) ?? null;
  } catch {
    return null;
  }
}

function getLeagueFromElo(elo: number): string {
  if (elo >= 2200) return 'Retro Legend';
  if (elo >= 1900) return 'All-Pro';
  if (elo >= 1650) return 'Diamond';
  if (elo >= 1400) return 'Platinum';
  if (elo >= 1200) return 'Gold';
  if (elo >= 1050) return 'Silver';
  return 'Bronze';
}

function getLeagueFromLegacy(legacy: number): string {
  if (legacy >= 45000) return 'Retro Legend';
  if (legacy >= 28000) return 'All-Pro';
  if (legacy >= 15000) return 'Diamond';
  if (legacy >= 8000) return 'Platinum';
  if (legacy >= 4000) return 'Gold';
  if (legacy >= 1500) return 'Silver';
  return 'Bronze';
}

function computeSaveLegacyStats(saves: unknown[]): {
  legacyScore: number;
  careerTitles: number;
  careerYards: number;
  careerTDs: number;
  careerGames: number;
  position: Position;
  starRating: number;
  favoriteTeamId: string;
} {
  let bestLegacy = 0;
  let bestTitles = 0;
  let bestYards = 0;
  let bestTDs = 0;
  let bestGames = 0;
  let bestPos: Position = 'QB';
  let bestStars = 3.0;
  let bestTeam = 'nfl_kc';

  for (const raw of saves) {
    if (!raw || typeof raw !== 'object') continue;
    const s = raw as Record<string, unknown>;
    const c = (s.careerStats && typeof s.careerStats === 'object' ? s.careerStats : {}) as Record<string, unknown>;
    const p = (s.player && typeof s.player === 'object' ? s.player : {}) as Record<string, unknown>;
    const trophies = Array.isArray(s.trophies) ? s.trophies.length : 0;
    const history = Array.isArray(s.history) ? s.history : [];

    const passYards = Number(c.passYards) || 0;
    const rushYards = Number(c.rushYards) || 0;
    const recYards = Number(c.recYards) || 0;
    const passTD = Number(c.passTD) || 0;
    const rushTD = Number(c.rushTD) || 0;
    const recTD = Number(c.recTD) || 0;
    const tackles = Number(c.tackles) || 0;
    const sacks = Number(c.sacks) || 0;
    const defInt = Number(c.defInt) || 0;
    const tfl = Number(c.tfl) || 0;
    const forcedFumbles = Number(c.forcedFumbles) || 0;
    const fgMade = Number(c.fgMade) || 0;
    const xpMade = Number(c.xpMade) || 0;
    const blocks = Number(c.blocks) || 0;
    const pancakes = Number(c.pancakes) || 0;
    const mvpAwards = Number(c.mvpAwards) || 0;
    const games = Number(c.games) || 0;
    const starRating = Math.max(1, Math.min(5, Number(p.starRating) || 3.0));

    const yards = passYards + rushYards + recYards;
    const tds = passTD + rushTD + recTD;
    const defImpact = tackles * 18 + sacks * 110 + defInt * 160 + tfl * 45 + forcedFumbles * 140;
    const kickImpact = fgMade * 85 + xpMade * 15;
    const olImpact = blocks * 22 + pancakes * 95;
    const eraBonus =
      s.era === 'RETIRED' ? 3500 : s.era === 'NFL' ? 1800 : s.era === 'COLLEGE' ? 750 : 200;
    const wins = history.reduce((acc: number, item: unknown) => {
      const recStr = item && typeof item === 'object' && typeof (item as { record?: string }).record === 'string'
        ? (item as { record: string }).record
        : '0-0';
      const w = parseInt(recStr.split('-')[0] || '0', 10);
      return acc + (Number.isFinite(w) ? w : 0);
    }, 0);

    let legacy = 0;
    if (s.careerMode === 'COMMISSIONER') {
      const cfg = (s.commissionerConfig && typeof s.commissionerConfig === 'object'
        ? s.commissionerConfig
        : {}) as Record<string, unknown>;
      const chCount = history.length;
      const seasonsGov = Math.max(chCount, Math.max(0, (Number(s.seasonNumber) || 1) - 1));
      const props = Array.isArray(cfg.ruleProposals) ? cfg.ruleProposals : [];
      const decs = Array.isArray(cfg.commishDecisions) ? cfg.commishDecisions : [];
      const watched = Number(cfg.gamesWatchedLive) || 0;
      const reffed = Number(cfg.gamesReffed) || 0;
      const revM = Number(cfg.leagueRevenueM) || 0;
      const approval = Math.max(10, Math.min(100, Number(cfg.approvalRating) || 75));
      const commPts =
        chCount * 700 +
        seasonsGov * 350 +
        props.length * 160 +
        decs.filter((d) => d && typeof d === 'object' && (d as { resolved?: boolean }).resolved).length * 165 +
        watched * 95 +
        reffed * 145 +
        Math.min(1800, Math.round(revM * 0.08));
      legacy = Math.max(0, Math.min(100000, Math.round(commPts * (0.75 + (approval / 100) * 0.45) * 2)));
    } else {
      legacy = Math.max(
        0,
        Math.min(
          100000,
          Math.round(
            yards * 0.45 +
              tds * 95 +
              defImpact +
              kickImpact +
              olImpact +
              trophies * 1400 +
              mvpAwards * 1200 +
              eraBonus +
              wins * 140 +
              starRating * 300
          )
        )
      );
    }

    if (legacy >= bestLegacy) {
      bestLegacy = legacy;
      bestTitles = trophies;
      bestYards = Math.round(yards);
      bestTDs = Math.round(tds);
      bestGames = s.careerMode === 'COMMISSIONER'
        ? Math.round(history.length * 17 + (Number(s.week) || 1))
        : Math.round(games);
      if (typeof p.position === 'string' && VALID_POSITIONS.has(p.position as Position)) {
        bestPos = p.position as Position;
      }
      bestStars = Number(starRating.toFixed(1));
      if (typeof s.teamId === 'string' && s.teamId.trim()) {
        bestTeam = s.teamId.slice(0, 48);
      }
    }
  }

  return {
    legacyScore: bestLegacy,
    careerTitles: bestTitles,
    careerYards: bestYards,
    careerTDs: bestTDs,
    careerGames: bestGames,
    position: bestPos,
    starRating: bestStars,
    favoriteTeamId: bestTeam,
  };
}

function toPublicAccount(acc: StoredAccount) {
  return {
    id: acc.id,
    username: acc.username,
    displayName: acc.displayName,
    region: acc.region,
    countryCode: acc.countryCode,
    favoriteTeamId: acc.favoriteTeamId,
    onlineElo: acc.onlineElo,
    onlineWins: acc.onlineWins,
    onlineLosses: acc.onlineLosses,
    onlineLeague: getLeagueFromElo(acc.onlineElo),
    legacyScore: acc.legacyScore,
    careerLeague: getLeagueFromLegacy(acc.legacyScore),
    careerTitles: acc.careerTitles,
    careerYards: acc.careerYards,
    careerTDs: acc.careerTDs,
    careerGames: acc.careerGames,
    position: acc.position,
    starRating: acc.starRating,
    saves: acc.saves,
  };
}

const rooms = new Map<string, RoomRecord>();
const clients = new Map<string, ClientSocketMeta>();
const matchmakingQueue = new Map<string, MatchmakingEntry>();

function sanitizeName(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim().slice(0, 24) : '';
  return s.length > 0 ? s : 'Player';
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function pushSystemChat(room: RoomRecord, text: string) {
  room.chat.push({
    id: crypto.randomUUID(),
    senderName: 'ROOM',
    side: 'SPECTATOR',
    text: text.slice(0, 240),
    ts: Date.now(),
    isSystem: true,
  });
  if (room.chat.length > 80) {
    room.chat.splice(0, room.chat.length - 80);
  }
}

function sendJson(ws: WebSocket | undefined, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function isClientActive(m: ClientSocketMeta | undefined, now = Date.now()): boolean {
  if (!m) return false;
  if (m.ws) return m.ws.readyState === WebSocket.OPEN;
  return now - m.lastSeenAt < 45000;
}

function getPublicRoomSummaries() {
  const list: Array<{
    code: string;
    name: string;
    mode: RoomMode;
    matchmakingOpen: boolean;
    status: RoomStatus;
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
  }> = [];

  for (const r of rooms.values()) {
    if (!r.isPublic) continue;
    list.push({
      code: r.code,
      name: r.name,
      mode: r.mode,
      matchmakingOpen: r.matchmakingOpen,
      status: r.status,
      quarterLength: r.quarterLength,
      teamAId: r.teamAId,
      teamBId: r.teamBId,
      evenTeams: Boolean(r.evenTeams),
      weather: r.weather,
      teamACount: r.members.filter((m) => m.side === 'MY').length,
      teamBCount: r.members.filter((m) => m.side === 'OPP').length,
      spectatorCount: r.members.filter((m) => m.side === 'SPECTATOR').length,
      myScore: r.myScore,
      oppScore: r.oppScore,
      quarter: r.quarter,
    });
  }
  return list.sort((a, b) => (a.status === 'LOBBY' ? -1 : 1) - (b.status === 'LOBBY' ? -1 : 1));
}

function getGlobalPresenceList() {
  const players: Array<{
    clientId: string;
    uid: string;
    name: string;
    elo: number;
    teamId: string;
    status: 'ONLINE' | 'SEARCHING' | 'IN_LOBBY' | 'LIVE';
    roomCode: string | null;
  }> = [];

  const now = Date.now();
  for (const m of clients.values()) {
    if (!isClientActive(m, now)) continue;
    let status: 'ONLINE' | 'SEARCHING' | 'IN_LOBBY' | 'LIVE' = 'ONLINE';
    if (matchmakingQueue.has(m.clientId)) {
      status = 'SEARCHING';
    } else if (m.roomCode) {
      const r = rooms.get(m.roomCode);
      status = r?.status === 'LIVE' ? 'LIVE' : 'IN_LOBBY';
    }
    players.push({
      clientId: m.clientId,
      uid: m.uid || m.clientId,
      name: m.name,
      elo: m.elo,
      teamId: m.teamId || 'nfl_kc',
      status,
      roomCode: m.roomCode,
    });
  }

  return players;
}

function broadcastPresence() {
  const players = getGlobalPresenceList();
  const payload = {
    type: 'presence:update',
    onlineCount: players.length,
    players,
  };
  for (const meta of clients.values()) {
    sendJson(meta.ws, payload);
  }
}

function broadcastRoomState(room: RoomRecord) {
  const payload = { type: 'room:state', room };
  for (const m of room.members) {
    const meta = clients.get(m.clientId);
    if (meta) sendJson(meta.ws, payload);
  }
}

function broadcastPublicRoomsList() {
  const payload = { type: 'rooms:list', rooms: getPublicRoomSummaries() };
  for (const meta of clients.values()) {
    sendJson(meta.ws, payload);
  }
}

function pickAvailablePosition(room: RoomRecord, side: TeamSide, preferred?: Position): Position | null {
  const taken = new Set(room.members.filter((m) => m.side === side && m.position).map((m) => m.position!));
  if (preferred && VALID_POSITIONS.has(preferred) && !taken.has(preferred)) {
    return preferred;
  }
  const order: Position[] = ['QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'CB', 'S', 'OL'];
  for (const p of order) {
    if (!taken.has(p)) return p;
  }
  return null;
}

function removeClientFromCurrentRoom(meta: ClientSocketMeta) {
  if (!meta.roomCode) return;
  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  const prevMember = room.members.find((m) => m.clientId === meta.clientId);
  room.members = room.members.filter((m) => m.clientId !== meta.clientId);

  if (room.members.length === 0) {
    rooms.delete(room.code);
    broadcastPublicRoomsList();
    return;
  }

  if (prevMember) {
    pushSystemChat(room, `${prevMember.name} left the locker room.`);
  }

  if (room.hostClientId === meta.clientId) {
    const nextHost =
      room.members.find((m) => m.side === 'MY') ??
      room.members.find((m) => m.side === 'OPP') ??
      room.members[0];
    room.hostClientId = nextHost.clientId;
    pushSystemChat(room, `${nextHost.name} is now match host.`);
  }

  broadcastRoomState(room);
  broadcastPublicRoomsList();
  broadcastPresence();
}

function removeFromMatchmakingQueue(clientId: string) {
  if (matchmakingQueue.delete(clientId)) {
    const queueSize = matchmakingQueue.size;
    for (const entry of matchmakingQueue.values()) {
      const m = clients.get(entry.clientId);
      if (m) sendJson(m.ws, { type: 'matchmake:searching', queueSize });
    }
    broadcastPresence();
  }
}

function isModeCompatible(roomMode: RoomMode, pref: MatchPrefMode): boolean {
  if (pref === 'ANY') return true;
  return roomMode === pref;
}

function findBalancedTeamSide(room: RoomRecord): TeamSide | null {
  const maxPer = room.mode === 'SOLO' ? 1 : 5;
  const countMy = room.members.filter((m) => m.side === 'MY').length;
  const countOpp = room.members.filter((m) => m.side === 'OPP').length;
  if (countMy >= maxPer && countOpp >= maxPer) return null;
  if (countOpp < countMy && countOpp < maxPer) return 'OPP';
  if (countMy < countOpp && countMy < maxPer) return 'MY';
  if (countMy === countOpp) return countMy > 0 && countOpp < maxPer ? 'OPP' : 'MY';
  return countMy < maxPer ? 'MY' : 'OPP';
}

function pickRandomMatchupTeams(): [string, string] {
  const i = Math.floor(Math.random() * QUICKMATCH_TEAMS.length);
  let j = Math.floor(Math.random() * QUICKMATCH_TEAMS.length);
  if (j === i) j = (i + 1) % QUICKMATCH_TEAMS.length;
  return [QUICKMATCH_TEAMS[i], QUICKMATCH_TEAMS[j]];
}

function upsertHttpClientMeta(body: Record<string, unknown>): ClientSocketMeta {
  const rawCid = typeof body.clientId === 'string' && body.clientId.trim() ? body.clientId.trim().slice(0, 64) : '';
  let meta = rawCid ? clients.get(rawCid) : undefined;
  const now = Date.now();
  if (!meta) {
    const clientId = rawCid || crypto.randomUUID();
    meta = {
      clientId,
      name: 'Player',
      elo: 1000,
      teamId: 'nfl_kc',
      roomCode: null,
      isAlive: true,
      lastSeenAt: now,
    };
    clients.set(clientId, meta);
  }
  meta.lastSeenAt = now;
  meta.isAlive = true;
  if (typeof body.playerName === 'string') meta.name = sanitizeName(body.playerName);
  else if (typeof body.name === 'string') meta.name = sanitizeName(body.name);
  if (typeof body.uid === 'string' && body.uid.length > 0) meta.uid = body.uid.slice(0, 128);
  if (typeof body.elo === 'number' && Number.isFinite(body.elo)) meta.elo = Math.round(body.elo);
  if (typeof body.teamId === 'string' && body.teamId.trim()) meta.teamId = body.teamId.trim().slice(0, 48);
  return meta;
}

function handleRoomCreateAction(meta: ClientSocketMeta, msg: Record<string, unknown>): RoomRecord {
  removeFromMatchmakingQueue(meta.clientId);
  removeClientFromCurrentRoom(meta);
  if (typeof msg.playerName === 'string') {
    meta.name = sanitizeName(msg.playerName);
  } else if (typeof msg.name === 'string') {
    meta.name = sanitizeName(msg.name);
  }
  if (typeof msg.uid === 'string' && msg.uid.length > 0) meta.uid = msg.uid.slice(0, 128);
  if (typeof msg.elo === 'number' && Number.isFinite(msg.elo)) meta.elo = Math.round(msg.elo);

  const code = generateRoomCode();
  const mode: RoomMode = msg.mode === 'SOLO' ? 'SOLO' : 'COOP';
  const qtrRaw = msg.quarterLength;
  const quarterLength: 2 | 2.5 | 3 = qtrRaw === 2 ? 2 : qtrRaw === 3 ? 3 : 2.5;
  const weatherRaw = typeof msg.weather === 'string' && VALID_WEATHERS.has(msg.weather as WeatherType)
    ? (msg.weather as WeatherType)
    : 'SUN';
  const posRaw = typeof msg.position === 'string' && VALID_POSITIONS.has(msg.position as Position)
    ? (msg.position as Position)
    : 'QB';
  const isPublic = msg.isPublic !== false;
  const matchmakingOpen =
    typeof msg.matchmakingOpen === 'boolean'
      ? msg.matchmakingOpen && isPublic
      : isPublic && mode === 'COOP';

  const room: RoomRecord = {
    code,
    name: (typeof msg.roomName === 'string' && msg.roomName.trim() ? msg.roomName.trim() : `${meta.name}'s Room`).slice(0, 36),
    isPublic,
    matchmakingOpen,
    mode,
    status: 'LOBBY',
    quarterLength,
    teamAId: typeof msg.teamAId === 'string' && msg.teamAId.trim() ? msg.teamAId.slice(0, 48) : 'nfl_kc',
    teamBId: typeof msg.teamBId === 'string' && msg.teamBId.trim() ? msg.teamBId.slice(0, 48) : 'nfl_phi',
    evenTeams: Boolean(msg.evenTeams),
    weather: weatherRaw,
    hostClientId: meta.clientId,
    quarter: 1,
    clockSec: Math.round(quarterLength * 60),
    myScore: 0,
    oppScore: 0,
    possession: 'MY',
    ballYard: 25,
    down: 1,
    yardsToGo: 10,
    playSeed: 1,
    latestPlay: 'Lobby open. Pick your positions!',
    members: [
      {
        clientId: meta.clientId,
        uid: meta.uid,
        name: meta.name,
        elo: meta.elo,
        side: 'MY',
        position: posRaw,
      },
    ],
    chat: [],
    createdAt: Date.now(),
  };

  pushSystemChat(room, `${meta.name} opened ${mode === 'COOP' ? '5v5 Co-Op' : '1v1 Solo'} room (${code}).`);
  rooms.set(code, room);
  meta.roomCode = code;
  broadcastRoomState(room);
  broadcastPublicRoomsList();
  broadcastPresence();
  return room;
}

function handleMatchmakeFindAction(
  meta: ClientSocketMeta,
  msg: Record<string, unknown>
): { matched: boolean; code?: string; room?: RoomRecord; queueSize: number } {
  removeFromMatchmakingQueue(meta.clientId);
  removeClientFromCurrentRoom(meta);

  if (typeof msg.playerName === 'string') meta.name = sanitizeName(msg.playerName);
  if (typeof msg.uid === 'string' && msg.uid.length > 0) meta.uid = msg.uid.slice(0, 128);
  if (typeof msg.elo === 'number' && Number.isFinite(msg.elo)) meta.elo = Math.round(msg.elo);

  const prefMode: MatchPrefMode =
    msg.preferredMode === 'SOLO' ? 'SOLO' : msg.preferredMode === 'COOP' ? 'COOP' : 'ANY';
  const prefPos =
    typeof msg.preferredPosition === 'string' && VALID_POSITIONS.has(msg.preferredPosition as Position)
      ? (msg.preferredPosition as Position)
      : undefined;

  const candidateRooms = Array.from(rooms.values())
    .filter(
      (r) =>
        r.status === 'LOBBY' &&
        r.matchmakingOpen &&
        isModeCompatible(r.mode, prefMode) &&
        findBalancedTeamSide(r) !== null &&
        r.members.some(
          (m) =>
            m.clientId !== meta.clientId &&
            (!meta.uid || !m.uid || m.uid !== meta.uid)
        ) &&
        !r.members.some(
          (m) =>
            m.clientId === meta.clientId ||
            (Boolean(meta.uid) && Boolean(m.uid) && m.uid === meta.uid)
        )
    )
    .sort((a, b) => a.createdAt - b.createdAt);

  for (const openRoom of candidateRooms) {
    const targetSide = findBalancedTeamSide(openRoom);
    if (!targetSide) continue;
    const assignedPos = pickAvailablePosition(openRoom, targetSide, prefPos);
    if (!assignedPos) continue;

    openRoom.members.push({
      clientId: meta.clientId,
      uid: meta.uid,
      name: meta.name,
      elo: meta.elo,
      side: targetSide,
      position: assignedPos,
    });
    meta.roomCode = openRoom.code;

    pushSystemChat(
      openRoom,
      `${meta.name} joined via Find a Player (${targetSide === 'MY' ? 'Home' : 'Away'} ${assignedPos}).`
    );
    sendJson(meta.ws, { type: 'matchmake:matched', code: openRoom.code });
    broadcastRoomState(openRoom);
    broadcastPublicRoomsList();
    broadcastPresence();
    return { matched: true, code: openRoom.code, room: openRoom, queueSize: matchmakingQueue.size };
  }

  let matchedEntry: MatchmakingEntry | null = null;
  const now = Date.now();
  for (const entry of matchmakingQueue.values()) {
    if (entry.clientId === meta.clientId) continue;
    const otherMeta = clients.get(entry.clientId);
    if (!isClientActive(otherMeta, now)) {
      matchmakingQueue.delete(entry.clientId);
      continue;
    }
    if (meta.uid && otherMeta!.uid && meta.uid === otherMeta!.uid) {
      continue;
    }
    const compatible =
      entry.preferredMode === 'ANY' ||
      prefMode === 'ANY' ||
      entry.preferredMode === prefMode;
    if (compatible) {
      matchedEntry = entry;
      break;
    }
  }

  if (matchedEntry) {
    matchmakingQueue.delete(matchedEntry.clientId);
    const p1 = clients.get(matchedEntry.clientId)!;
    const p2 = meta;
    const roomMode: RoomMode =
      matchedEntry.preferredMode === 'SOLO' && prefMode === 'SOLO' ? 'SOLO' : 'COOP';
    const code = generateRoomCode();
    const [teamAId, teamBId] = pickRandomMatchupTeams();
    const pos1 = matchedEntry.preferredPosition && VALID_POSITIONS.has(matchedEntry.preferredPosition)
      ? matchedEntry.preferredPosition
      : 'QB';
    const pos2 = prefPos ?? 'QB';

    const newRoom: RoomRecord = {
      code,
      name: roomMode === 'COOP' ? `Quick Match ${code}` : `1v1 Match ${code}`,
      isPublic: true,
      matchmakingOpen: roomMode === 'COOP',
      mode: roomMode,
      status: 'LOBBY',
      quarterLength: 2.5,
      teamAId,
      teamBId,
      weather: 'SUN',
      hostClientId: p1.clientId,
      quarter: 1,
      clockSec: 150,
      myScore: 0,
      oppScore: 0,
      possession: 'MY',
      ballYard: 25,
      down: 1,
      yardsToGo: 10,
      playSeed: 1,
      latestPlay: 'Players matched! Lock positions and kick off.',
      members: [
        {
          clientId: p1.clientId,
          uid: p1.uid,
          name: p1.name,
          elo: p1.elo,
          side: 'MY',
          position: pos1,
        },
        {
          clientId: p2.clientId,
          uid: p2.uid,
          name: p2.name,
          elo: p2.elo,
          side: 'OPP',
          position: pos2,
        },
      ],
      chat: [],
      createdAt: Date.now(),
    };

    pushSystemChat(
      newRoom,
      roomMode === 'COOP'
        ? `Match found: ${p1.name} vs ${p2.name}. More players finding a match can join this room up to 5v5!`
        : `1v1 Match found: ${p1.name} vs ${p2.name}.`
    );
    rooms.set(code, newRoom);
    p1.roomCode = code;
    p2.roomCode = code;

    sendJson(p1.ws, { type: 'matchmake:matched', code });
    sendJson(p2.ws, { type: 'matchmake:matched', code });
    broadcastRoomState(newRoom);
    broadcastPublicRoomsList();
    broadcastPresence();

    for (const rem of matchmakingQueue.values()) {
      const m = clients.get(rem.clientId);
      if (m) sendJson(m.ws, { type: 'matchmake:searching', queueSize: matchmakingQueue.size });
    }
    return { matched: true, code, room: newRoom, queueSize: matchmakingQueue.size };
  }

  matchmakingQueue.set(meta.clientId, {
    clientId: meta.clientId,
    preferredMode: prefMode,
    preferredPosition: prefPos,
    queuedAt: Date.now(),
  });
  broadcastPresence();
  for (const rem of matchmakingQueue.values()) {
    const m = clients.get(rem.clientId);
    if (m) sendJson(m.ws, { type: 'matchmake:searching', queueSize: matchmakingQueue.size });
  }
  return { matched: false, queueSize: matchmakingQueue.size };
}

function handleRoomJoinAction(
  meta: ClientSocketMeta,
  msg: Record<string, unknown>
): { room?: RoomRecord; error?: string } {
  removeFromMatchmakingQueue(meta.clientId);
  const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
  const room = rooms.get(code);
  if (!room) {
    return { error: `Room "${code}" not found.` };
  }
  if (typeof msg.playerName === 'string') meta.name = sanitizeName(msg.playerName);
  if (typeof msg.uid === 'string' && msg.uid.length > 0) meta.uid = msg.uid.slice(0, 128);
  if (typeof msg.elo === 'number' && Number.isFinite(msg.elo)) meta.elo = Math.round(msg.elo);

  removeClientFromCurrentRoom(meta);

  const maxPerTeam = room.mode === 'SOLO' ? 1 : 5;
  const requestedSide: MemberSide =
    msg.side === 'OPP' ? 'OPP' : msg.side === 'SPECTATOR' ? 'SPECTATOR' : 'MY';
  let finalSide: MemberSide = requestedSide;

  const countMy = room.members.filter((m) => m.side === 'MY').length;
  const countOpp = room.members.filter((m) => m.side === 'OPP').length;

  if (finalSide !== 'SPECTATOR') {
    if (finalSide === 'MY' && countMy >= maxPerTeam) {
      finalSide = countOpp < maxPerTeam ? 'OPP' : 'SPECTATOR';
    } else if (finalSide === 'OPP' && countOpp >= maxPerTeam) {
      finalSide = countMy < maxPerTeam ? 'MY' : 'SPECTATOR';
    }
  }

  let assignedPos: Position | undefined = undefined;
  if (finalSide === 'MY' || finalSide === 'OPP') {
    const preferred = typeof msg.position === 'string' ? (msg.position as Position) : undefined;
    const openPos = pickAvailablePosition(room, finalSide, preferred);
    if (!openPos) {
      finalSide = 'SPECTATOR';
    } else {
      assignedPos = openPos;
    }
  }

  room.members.push({
    clientId: meta.clientId,
    uid: meta.uid,
    name: meta.name,
    elo: meta.elo,
    side: finalSide,
    position: assignedPos,
  });
  meta.roomCode = room.code;

  pushSystemChat(
    room,
    finalSide === 'SPECTATOR'
      ? `${meta.name} joined as Spectator.`
      : `${meta.name} locked ${finalSide === 'MY' ? 'HOME' : 'AWAY'} ${assignedPos}.`
  );
  broadcastRoomState(room);
  broadcastPublicRoomsList();
  broadcastPresence();
  return { room };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      rooms: rooms.size,
      clients: clients.size,
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getPublicRoomSummaries() });
  });

  // --- Account Auth & Persistent Progress Routes (No Firebase Required) ---
  app.post('/api/auth/register', (req, res) => {
    const rawUser = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rawCountry = typeof req.body?.countryCode === 'string' ? req.body.countryCode.trim().toUpperCase().slice(0, 4) : 'US';
    const countryCode = /^[A-Z]{2,4}$/.test(rawCountry) ? rawCountry : 'US';

    if (rawUser.length < 3 || rawUser.length > 22 || !/^[a-zA-Z0-9_ -]+$/.test(rawUser)) {
      res.status(400).json({ error: 'Username must be 3-22 characters (letters, numbers, spaces, _ or -).' });
      return;
    }
    if (password.length < 4 || password.length > 64) {
      res.status(400).json({ error: 'Password must be at least 4 characters.' });
      return;
    }
    const lower = rawUser.toLowerCase();
    if (accountStore.accounts.some((a) => a.usernameLower === lower)) {
      res.status(409).json({ error: 'That username is already taken. Try another or sign in.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    const now = Date.now();
    const acc: StoredAccount = {
      id: crypto.randomUUID(),
      username: rawUser,
      usernameLower: lower,
      displayName: rawUser,
      passwordSalt: salt,
      passwordHash: hash,
      region: countryCode === 'US' ? 'US' : 'INTL',
      countryCode,
      favoriteTeamId: 'nfl_kc',
      onlineElo: 1000,
      onlineWins: 0,
      onlineLosses: 0,
      legacyScore: 0,
      careerTitles: 0,
      careerYards: 0,
      careerTDs: 0,
      careerGames: 0,
      position: 'QB',
      starRating: 3.0,
      saves: [],
      createdAt: now,
      updatedAt: now,
    };

    accountStore.accounts.push(acc);
    persistAccountStore();
    const token = signAccountToken(acc.id);
    res.json({ token, account: toPublicAccount(acc) });
  });

  app.post('/api/auth/login', (req, res) => {
    const rawUser = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const acc = accountStore.accounts.find((a) => a.usernameLower === rawUser);
    if (!acc) {
      res.status(401).json({ error: 'Incorrect username or password.' });
      return;
    }
    const attempt = hashPassword(password, acc.passwordSalt);
    const aBuf = Buffer.from(attempt, 'hex');
    const bBuf = Buffer.from(acc.passwordHash, 'hex');
    if (aBuf.length !== bBuf.length || !crypto.timingSafeEqual(aBuf, bBuf)) {
      res.status(401).json({ error: 'Incorrect username or password.' });
      return;
    }
    const token = signAccountToken(acc.id);
    res.json({ token, account: toPublicAccount(acc) });
  });

  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const acc = verifyAccountToken(token);
    if (!acc) {
      res.status(401).json({ error: 'Session expired or invalid.' });
      return;
    }
    res.json({ account: toPublicAccount(acc) });
  });

  app.put('/api/account/saves', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const acc = verifyAccountToken(token);
    if (!acc) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
    const saves = Array.isArray(req.body?.saves) ? req.body.saves.slice(0, 12) : [];
    acc.saves = saves;
    const derived = computeSaveLegacyStats(saves);
    acc.legacyScore = Math.max(acc.legacyScore, derived.legacyScore);
    acc.careerTitles = Math.max(acc.careerTitles, derived.careerTitles);
    acc.careerYards = Math.max(acc.careerYards, derived.careerYards);
    acc.careerTDs = Math.max(acc.careerTDs, derived.careerTDs);
    acc.careerGames = Math.max(acc.careerGames, derived.careerGames);
    if (saves.length > 0) {
      acc.position = derived.position;
      acc.starRating = derived.starRating;
      acc.favoriteTeamId = derived.favoriteTeamId;
    }
    acc.updatedAt = Date.now();
    persistAccountStore();
    res.json({ account: toPublicAccount(acc) });
  });

  app.put('/api/account/profile', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const acc = verifyAccountToken(token);
    if (!acc) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
    if (typeof req.body?.displayName === 'string' && req.body.displayName.trim()) {
      acc.displayName = req.body.displayName.trim().slice(0, 32);
    }
    if (typeof req.body?.countryCode === 'string') {
      const code = req.body.countryCode.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
      if (code.length >= 2) {
        acc.countryCode = code;
        acc.region = code === 'US' ? 'US' : 'INTL';
      }
    }
    if (req.body?.region === 'US' || req.body?.region === 'INTL') {
      acc.region = acc.countryCode === 'US' ? 'US' : req.body.region;
    }
    acc.updatedAt = Date.now();
    persistAccountStore();
    res.json({ account: toPublicAccount(acc) });
  });

  app.post('/api/account/elo', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const acc = verifyAccountToken(token);
    if (!acc) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
    const won = Boolean(req.body?.won);
    const oppElo = Math.max(100, Math.min(4000, Number(req.body?.oppElo) || 1000));
    const margin = Number(req.body?.margin) || 0;
    const expected = 1 / (1 + Math.pow(10, (oppElo - acc.onlineElo) / 400));
    const marginMult = 1 + Math.min(0.45, Math.abs(margin) * 0.02);
    const delta = Math.round(32 * marginMult * ((won ? 1 : 0) - expected));
    acc.onlineElo = Math.max(100, Math.min(4000, acc.onlineElo + delta));
    if (won) acc.onlineWins += 1;
    else acc.onlineLosses += 1;
    if (typeof req.body?.favoriteTeamId === 'string' && req.body.favoriteTeamId.trim()) {
      acc.favoriteTeamId = req.body.favoriteTeamId.trim().slice(0, 48);
    }
    acc.updatedAt = Date.now();
    persistAccountStore();
    res.json({ account: toPublicAccount(acc), eloDelta: delta });
  });

  app.get('/api/rankings', (req, res) => {
    const reg = req.query.region === 'US' ? 'US' : req.query.region === 'INTL' ? 'INTL' : 'ALL';
    const profiles = accountStore.accounts
      .filter((a) => reg === 'ALL' || a.region === reg)
      .map((a) => ({
        uid: a.id,
        displayName: a.displayName,
        region: a.region,
        countryCode: a.countryCode,
        favoriteTeamId: a.favoriteTeamId,
        onlineElo: a.onlineElo,
        onlineWins: a.onlineWins,
        onlineLosses: a.onlineLosses,
        onlineLeague: getLeagueFromElo(a.onlineElo),
        legacyScore: a.legacyScore,
        careerLeague: getLeagueFromLegacy(a.legacyScore),
        careerTitles: a.careerTitles,
        careerYards: a.careerYards,
        careerTDs: a.careerTDs,
        careerGames: a.careerGames,
        position: a.position,
        starRating: a.starRating,
        isPublic: true,
      }));
    res.json({ profiles });
  });

  // --- Unified HTTP Fallback Routes for Online Arena (resilient behind proxies) ---
  app.post('/api/online/heartbeat', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const players = getGlobalPresenceList();
    const activeRoom = meta.roomCode ? rooms.get(meta.roomCode) ?? null : null;
    res.json({
      ok: true,
      clientId: meta.clientId,
      onlineCount: players.length,
      players,
      rooms: getPublicRoomSummaries(),
      activeRoom,
    });
  });

  app.get('/api/online/state', (req, res) => {
    const cid = typeof req.query.clientId === 'string' ? req.query.clientId.trim() : '';
    const meta = cid ? clients.get(cid) : undefined;
    if (meta && !meta.ws) {
      meta.lastSeenAt = Date.now();
    }
    const players = getGlobalPresenceList();
    const activeRoom = meta?.roomCode ? rooms.get(meta.roomCode) ?? null : null;
    res.json({
      onlineCount: players.length,
      players,
      rooms: getPublicRoomSummaries(),
      activeRoom,
    });
  });

  app.post('/api/online/rooms/create', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const room = handleRoomCreateAction(meta, body);
    res.json({ ok: true, clientId: meta.clientId, room, rooms: getPublicRoomSummaries() });
  });

  app.post('/api/online/rooms/join', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const result = handleRoomJoinAction(meta, body);
    if (result.error) {
      res.status(404).json({ error: result.error });
      return;
    }
    res.json({ ok: true, clientId: meta.clientId, room: result.room, rooms: getPublicRoomSummaries() });
  });

  app.post('/api/online/rooms/leave', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    removeClientFromCurrentRoom(meta);
    broadcastPresence();
    res.json({ ok: true, clientId: meta.clientId, rooms: getPublicRoomSummaries() });
  });

  app.post('/api/online/rooms/select-slot', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const room = meta.roomCode ? rooms.get(meta.roomCode) : undefined;
    const member = room?.members.find((m) => m.clientId === meta.clientId);
    if (!room || !member) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    if (room.status === 'LIVE') {
      res.status(400).json({ error: 'Cannot switch team/position mid-game.' });
      return;
    }
    const nextSide: MemberSide = body.side === 'OPP' ? 'OPP' : body.side === 'SPECTATOR' ? 'SPECTATOR' : 'MY';
    const maxPerTeam = room.mode === 'SOLO' ? 1 : 5;
    if (nextSide === 'SPECTATOR') {
      member.side = 'SPECTATOR';
      member.position = undefined;
    } else {
      const teamMembers = room.members.filter((m) => m.side === nextSide && m.clientId !== meta.clientId);
      if (teamMembers.length >= maxPerTeam) {
        res.status(400).json({ error: `${nextSide === 'MY' ? 'Home' : 'Away'} team already full.` });
        return;
      }
      const reqPos = typeof body.position === 'string' && VALID_POSITIONS.has(body.position as Position)
        ? (body.position as Position)
        : undefined;
      if (reqPos && teamMembers.some((m) => m.position === reqPos)) {
        res.status(400).json({ error: `Position ${reqPos} already locked.` });
        return;
      }
      const chosen = reqPos ?? pickAvailablePosition(room, nextSide);
      if (!chosen) {
        res.status(400).json({ error: 'No open positions remaining on that team.' });
        return;
      }
      member.side = nextSide;
      member.position = chosen;
    }
    broadcastRoomState(room);
    broadcastPublicRoomsList();
    res.json({ ok: true, room });
  });

  app.post('/api/online/rooms/start', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const room = meta.roomCode ? rooms.get(meta.roomCode) : undefined;
    if (!room || room.hostClientId !== meta.clientId) {
      res.status(403).json({ error: 'Only host can start match.' });
      return;
    }
    room.status = 'LIVE';
    room.matchmakingOpen = false;
    room.quarter = 1;
    room.clockSec = Math.round(room.quarterLength * 60);
    room.myScore = 0;
    room.oppScore = 0;
    room.possession = 'MY';
    room.ballYard = 25;
    room.down = 1;
    room.yardsToGo = 10;
    room.playSeed = 1;
    room.latestPlay = 'KICKOFF! Match is underway.';
    pushSystemChat(room, 'Match started! Good luck to both teams.');
    broadcastRoomState(room);
    broadcastPublicRoomsList();
    res.json({ ok: true, room });
  });

  app.post('/api/online/rooms/rematch', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const room = meta.roomCode ? rooms.get(meta.roomCode) : undefined;
    if (!room || room.hostClientId !== meta.clientId) {
      res.status(403).json({ error: 'Only host can reset rematch.' });
      return;
    }
    room.status = 'LOBBY';
    room.quarter = 1;
    room.clockSec = Math.round(room.quarterLength * 60);
    room.myScore = 0;
    room.oppScore = 0;
    room.possession = 'MY';
    room.ballYard = 25;
    room.down = 1;
    room.yardsToGo = 10;
    room.playSeed += 1;
    room.latestPlay = 'Rematch lobby open — adjust positions or start!';
    pushSystemChat(room, 'Host opened Rematch lobby.');
    broadcastRoomState(room);
    broadcastPublicRoomsList();
    res.json({ ok: true, room });
  });

  app.post('/api/online/rooms/chat', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const room = meta.roomCode ? rooms.get(meta.roomCode) : undefined;
    const member = room?.members.find((m) => m.clientId === meta.clientId);
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 240) : '';
    if (!room || !member || !text) {
      res.status(400).json({ error: 'Invalid chat message.' });
      return;
    }
    const chatMsg: RoomChatMessage = {
      id: crypto.randomUUID(),
      senderName: member.name,
      side: member.side,
      position: member.position,
      text,
      ts: Date.now(),
    };
    room.chat.push(chatMsg);
    if (room.chat.length > 80) room.chat.splice(0, room.chat.length - 80);
    for (const m of room.members) {
      const target = clients.get(m.clientId);
      if (target) sendJson(target.ws, { type: 'room:chat', message: chatMsg });
    }
    res.json({ ok: true, message: chatMsg, room });
  });

  app.post('/api/online/rooms/outcome', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const room = meta.roomCode ? rooms.get(meta.roomCode) : undefined;
    if (!room || room.hostClientId !== meta.clientId || room.status !== 'LIVE') {
      res.status(400).json({ error: 'Unable to record match outcome.' });
      return;
    }
    room.myScore = Math.max(0, Math.min(200, Number(body.myScore ?? room.myScore)));
    room.oppScore = Math.max(0, Math.min(200, Number(body.oppScore ?? room.oppScore)));
    if (typeof body.latestPlay === 'string' && body.latestPlay.trim()) {
      room.latestPlay = body.latestPlay.trim().slice(0, 180);
    }
    if (body.isGameOver) {
      room.status = 'FINAL';
      pushSystemChat(room, `FINAL: HOME ${room.myScore} — AWAY ${room.oppScore}.`);
    }
    room.playSeed += 1;
    broadcastRoomState(room);
    if (room.status === 'FINAL') broadcastPublicRoomsList();
    res.json({ ok: true, room });
  });

  app.post('/api/online/matchmake/find', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    const out = handleMatchmakeFindAction(meta, body);
    res.json({
      ok: true,
      clientId: meta.clientId,
      matched: out.matched,
      code: out.code ?? null,
      room: out.room ?? null,
      queueSize: out.queueSize,
    });
  });

  app.post('/api/online/matchmake/cancel', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const meta = upsertHttpClientMeta(body);
    removeFromMatchmakingQueue(meta.clientId);
    res.json({ ok: true });
  });

  app.post('/api/commissioner/parse-rule', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawRuleText = typeof body.ruleText === 'string' ? body.ruleText.trim().slice(0, 500) : '';
    const titleInput = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const descInput = typeof body.description === 'string' ? body.description.trim().slice(0, 400) : '';
    const title = titleInput || (rawRuleText ? rawRuleText.slice(0, 56) : '');
    const description = descInput || rawRuleText;
    const categoryHint = typeof body.category === 'string' ? body.category.trim().slice(0, 24) : '';
    const era = typeof body.era === 'string' ? body.era.trim().slice(0, 20) : 'NFL';

    if (!title && !description) {
      res.status(400).json({ error: 'Provide a rule title or description to interpret.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const responseSchema = {
        type: 'object',
        properties: {
          ruleTitle: { type: 'string' },
          interpretedSummary: { type: 'string' },
          category: {
            type: 'string',
            enum: ['KICKOFF', 'PLAYOFFS', 'DRAFT', 'STRENGTH', 'FRONT_OFFICE', 'SCORING', 'CUSTOM'],
          },
          engineNote: { type: 'string' },
          // On-field rule overrides (omit if not applicable)
          forceDown: { type: 'integer' },
          forceYardsToGo: { type: 'integer' },
          maxDowns: { type: 'integer' },
          retryOnFail: { type: 'boolean' },
          noTurnovers: { type: 'boolean' },
          noPunts: { type: 'boolean' },
          noFieldGoals: { type: 'boolean' },
          noSacks: { type: 'boolean' },
          alwaysGoForTwo: { type: 'boolean' },
          playStyleBan: { type: 'string', enum: ['NONE', 'NO_PASS', 'NO_RUSH'] },
          redZoneStart: { type: 'boolean' },
          offenseDelta: { type: 'integer' },
          defenseDelta: { type: 'integer' },
          mercyRuleDiff: { type: 'integer' },
          pointsPerTd: { type: 'integer' },
          pointsPerFg: { type: 'integer' },
          startingYardLine: { type: 'integer' },
          summaryLabels: { type: 'array', items: { type: 'string' } },
          // League config overrides (omit if not applicable)
          playoffTeams: { type: 'integer' },
          playoffReseedEnabled: { type: 'boolean' },
          playoffByeEnabled: { type: 'boolean' },
          salaryCapEnabled: { type: 'boolean' },
          transferPortalEnabled: { type: 'boolean' },
          touchbackYardLine: { type: 'integer' },
          kickoffFormat: { type: 'string', enum: ['DYNAMIC', 'CLASSIC', 'FAIR_CATCH'] },
          extraPointRule: { type: 'string', enum: ['STANDARD', 'LONG_XP', 'MUST_GO_FOR_2'] },
          scoringBoostPct: { type: 'integer' },
          upsetChaosLevel: { type: 'string', enum: ['LOW', 'NORMAL', 'CHAOS'] },
          teamStrengthDriftPct: { type: 'integer' },
          frontOfficeInfluencePct: { type: 'integer' },
          draftRounds: { type: 'integer' },
          draftOrderMode: { type: 'string', enum: ['WORST_FIRST', 'LOTTERY', 'SNAKE', 'RANDOM'] },
          draftPickTradingEnabled: { type: 'boolean' },
          draftTalentVariance: { type: 'string', enum: ['BALANCED', 'BOOM_BUST', 'LOADED'] },
          lotteryWeightingMode: { type: 'string', enum: ['NBA_FLAT', 'STEEP_BOTTOM', 'BALANCED', 'CUSTOM'] },
          overtimeMode: { type: 'string', enum: ['NFL', 'COLLEGE', 'SHOOTOUT'] },
          injuryRate: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH'] },
          weatherRate: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH'] },
          // Save overrides (omit if not applicable)
          quarterLength: { type: 'number' },
          playClockSeconds: { type: 'integer' },
          // Strategy adaptation plan (always include)
          favorsStyle: { type: 'string', enum: ['PASS', 'RUN', 'DEFENSE', 'BALANCED', 'AGGRESSIVE'] },
          strategySummary: { type: 'string' },
          contenderMove: { type: 'string' },
          rebuilderMove: { type: 'string' },
          offenseShift: { type: 'integer' },
          defenseShift: { type: 'integer' },
          coachAdjustments: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'ruleTitle',
          'interpretedSummary',
          'category',
          'engineNote',
          'summaryLabels',
          'favorsStyle',
          'strategySummary',
          'contenderMove',
          'rebuilderMove',
          'offenseShift',
          'defenseShift',
          'coachAdjustments',
        ],
      };

      const runOnce = () =>
        Promise.race([
          ai.interactions.create({
            model: 'gemini-3.5-flash-lite',
            store: false,
            generation_config: {
              thinking_level: 'minimal',
            },
            system_instruction:
              'Translate a Retro Bowl football commissioner rule change into flat JSON parameters and a team strategy plan. Omit optional rule fields that do not apply to the rule. Examples: "every play is 4th & 6 and short is a turnover on downs" -> forceDown=4, forceYardsToGo=6, retryOnFail=false, noPunts=true, favorsStyle="AGGRESSIVE". Only set retryOnFail=true if the rule explicitly says to retry/restart the down instead of turning over on downs. "CFL 3 downs" -> maxDowns=3, favorsStyle="PASS". "no forward pass / run only" -> playStyleBan="NO_PASS", favorsStyle="RUN". "no interceptions / no turnovers" -> noTurnovers=true, favorsStyle="PASS". "TDs worth 10 pts" -> pointsPerTd=10, favorsStyle="AGGRESSIVE". "red zone every drive" -> redZoneStart=true, startingYardLine=80. "expand playoffs" -> playoffTeams=16. "no salary cap" -> salaryCapEnabled=false. "ban field goals" -> noFieldGoals=true, alwaysGoForTwo=true. Keep summaryLabels concise uppercase tags and each strategy sentence short and complete (under 140 chars). offenseShift and defenseShift are integers from -2 to 2.',
            input: `ERA: ${era}\nCATEGORY HINT: ${categoryHint || 'AUTO'}\nRULE TITLE: ${title}\nRULE DESCRIPTION: ${description}\nRAW INPUT: ${rawRuleText || `${title} — ${description}`}`,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: responseSchema,
            },
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('AI rule translator timed out.')), 4500)
          ),
        ]);

      let interaction;
      try {
        interaction = await runOnce();
      } catch {
        interaction = await runOnce();
      }

      const rawText = (interaction.output_text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI rule interpreter returned an empty response.' });
        return;
      }

      const clipSentence = (val: unknown, maxLen: number, fallback: string): string => {
        if (typeof val !== 'string' || !val.trim()) return fallback;
        const s = val.trim();
        if (s.length <= maxLen) return s;
        const cut = s.slice(0, maxLen);
        const lastSpace = cut.lastIndexOf(' ');
        return (lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\s]+$/, '') + '…';
      };

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const cleanOfr: Record<string, unknown> = {};
      const labels: string[] = Array.isArray(parsed.summaryLabels)
        ? parsed.summaryLabels
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((s) => s.trim().toUpperCase())
            .slice(0, 6)
        : [];

      const clampInt = (val: unknown, min: number, max: number): number | undefined => {
        if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
        return Math.max(min, Math.min(max, Math.round(val)));
      };

      const fd = clampInt(parsed.forceDown, 1, 4);
      if (fd !== undefined) cleanOfr.forceDown = fd;
      const ytg = clampInt(parsed.forceYardsToGo, 1, 35);
      if (ytg !== undefined) cleanOfr.forceYardsToGo = ytg;
      const md = clampInt(parsed.maxDowns, 1, 6);
      if (md !== undefined) cleanOfr.maxDowns = md;
      if (parsed.retryOnFail === true) {
        cleanOfr.retryOnFail = true;
      } else if (
        parsed.retryOnFail === false &&
        (fd !== undefined || md !== undefined || /(?:turnover|to)\s+on\s+downs?|short|retry|4th|downs?/i.test(`${title} ${description} ${rawRuleText || ''}`))
      ) {
        cleanOfr.retryOnFail = false;
      }
      if (parsed.noTurnovers === true) cleanOfr.noTurnovers = true;
      if (parsed.noPunts === true) cleanOfr.noPunts = true;
      if (parsed.noFieldGoals === true) cleanOfr.noFieldGoals = true;
      if (parsed.noSacks === true) cleanOfr.noSacks = true;
      if (parsed.alwaysGoForTwo === true) cleanOfr.alwaysGoForTwo = true;
      if (parsed.playStyleBan === 'NO_PASS' || parsed.playStyleBan === 'NO_RUSH') {
        cleanOfr.playStyleBan = parsed.playStyleBan;
      }
      if (parsed.redZoneStart === true) cleanOfr.redZoneStart = true;
      const offD = clampInt(parsed.offenseDelta, -4, 4);
      if (offD !== undefined && offD !== 0) cleanOfr.offenseDelta = offD;
      const defD = clampInt(parsed.defenseDelta, -4, 4);
      if (defD !== undefined && defD !== 0) cleanOfr.defenseDelta = defD;
      const mercy = clampInt(parsed.mercyRuleDiff, 7, 56);
      if (mercy !== undefined) cleanOfr.mercyRuleDiff = mercy;
      const tdP = clampInt(parsed.pointsPerTd, 3, 20);
      if (tdP !== undefined) cleanOfr.pointsPerTd = tdP;
      const fgP = clampInt(parsed.pointsPerFg, 1, 15);
      if (fgP !== undefined) cleanOfr.pointsPerFg = fgP;
      const startYd = clampInt(parsed.startingYardLine, 10, 80);
      if (startYd !== undefined) {
        cleanOfr.startingYardLine = cleanOfr.redZoneStart === true && startYd <= 25 ? 80 : startYd;
      } else if (cleanOfr.redZoneStart === true) {
        cleanOfr.startingYardLine = 80;
      }
      if (labels.length > 0) cleanOfr.summaryLabels = labels;

      const cleanCfg: Record<string, unknown> = {};
      const po = clampInt(parsed.playoffTeams, 4, 16);
      if (po !== undefined) cleanCfg.playoffTeams = po;
      if (typeof parsed.playoffReseedEnabled === 'boolean') cleanCfg.playoffReseedEnabled = parsed.playoffReseedEnabled;
      if (typeof parsed.playoffByeEnabled === 'boolean') cleanCfg.playoffByeEnabled = parsed.playoffByeEnabled;
      if (typeof parsed.salaryCapEnabled === 'boolean') cleanCfg.salaryCapEnabled = parsed.salaryCapEnabled;
      if (typeof parsed.transferPortalEnabled === 'boolean') cleanCfg.transferPortalEnabled = parsed.transferPortalEnabled;
      const tb = clampInt(parsed.touchbackYardLine, 20, 35);
      if (tb !== undefined) {
        cleanCfg.touchbackYardLine = [20, 25, 30, 35].reduce((a, b) => (Math.abs(b - tb) < Math.abs(a - tb) ? b : a));
      }
      if (parsed.kickoffFormat === 'DYNAMIC' || parsed.kickoffFormat === 'CLASSIC' || parsed.kickoffFormat === 'FAIR_CATCH') {
        cleanCfg.kickoffFormat = parsed.kickoffFormat;
      }
      if (parsed.extraPointRule === 'STANDARD' || parsed.extraPointRule === 'LONG_XP' || parsed.extraPointRule === 'MUST_GO_FOR_2') {
        cleanCfg.extraPointRule = parsed.extraPointRule;
      }
      const boost = clampInt(parsed.scoringBoostPct, -30, 50);
      if (boost !== undefined) cleanCfg.scoringBoostPct = boost;
      if (parsed.upsetChaosLevel === 'LOW' || parsed.upsetChaosLevel === 'NORMAL' || parsed.upsetChaosLevel === 'CHAOS') {
        cleanCfg.upsetChaosLevel = parsed.upsetChaosLevel;
      }
      const drift = clampInt(parsed.teamStrengthDriftPct, 0, 30);
      if (drift !== undefined) cleanCfg.teamStrengthDriftPct = drift;
      const fo = clampInt(parsed.frontOfficeInfluencePct, 0, 150);
      if (fo !== undefined) cleanCfg.frontOfficeInfluencePct = fo;
      const dr = clampInt(parsed.draftRounds, 1, 7);
      if (dr !== undefined) cleanCfg.draftRounds = [1, 3, 5, 7].reduce((a, b) => (Math.abs(b - dr) < Math.abs(a - dr) ? b : a));
      if (parsed.draftOrderMode === 'WORST_FIRST' || parsed.draftOrderMode === 'LOTTERY' || parsed.draftOrderMode === 'SNAKE' || parsed.draftOrderMode === 'RANDOM') {
        cleanCfg.draftOrderMode = parsed.draftOrderMode;
      }
      if (typeof parsed.draftPickTradingEnabled === 'boolean') cleanCfg.draftPickTradingEnabled = parsed.draftPickTradingEnabled;
      if (parsed.draftTalentVariance === 'BALANCED' || parsed.draftTalentVariance === 'BOOM_BUST' || parsed.draftTalentVariance === 'LOADED') {
        cleanCfg.draftTalentVariance = parsed.draftTalentVariance;
      }
      if (parsed.lotteryWeightingMode === 'NBA_FLAT' || parsed.lotteryWeightingMode === 'STEEP_BOTTOM' || parsed.lotteryWeightingMode === 'BALANCED' || parsed.lotteryWeightingMode === 'CUSTOM') {
        cleanCfg.lotteryWeightingMode = parsed.lotteryWeightingMode;
      }
      if (parsed.overtimeMode === 'NFL' || parsed.overtimeMode === 'COLLEGE' || parsed.overtimeMode === 'SHOOTOUT') {
        cleanCfg.overtimeMode = parsed.overtimeMode;
      }
      if (parsed.injuryRate === 'LOW' || parsed.injuryRate === 'NORMAL' || parsed.injuryRate === 'HIGH') {
        cleanCfg.injuryRate = parsed.injuryRate;
      }
      if (parsed.weatherRate === 'LOW' || parsed.weatherRate === 'NORMAL' || parsed.weatherRate === 'HIGH') {
        cleanCfg.weatherRate = parsed.weatherRate;
      }
      if (Object.keys(cleanOfr).length > 0) {
        cleanCfg.onFieldRules = cleanOfr;
      }

      const cleanSave: Record<string, unknown> = {};
      if (typeof parsed.quarterLength === 'number' && [2, 2.5, 3].includes(parsed.quarterLength)) {
        cleanSave.quarterLength = parsed.quarterLength;
      }
      const pc = clampInt(parsed.playClockSeconds, 0, 30);
      if (pc !== undefined && [0, 20, 25, 30].includes(pc)) {
        cleanSave.playClockSeconds = pc;
      }

      const validCats = new Set(['KICKOFF', 'PLAYOFFS', 'DRAFT', 'STRENGTH', 'FRONT_OFFICE', 'SCORING', 'CUSTOM']);
      const category = typeof parsed.category === 'string' && validCats.has(parsed.category) ? parsed.category : 'CUSTOM';

      const validStyles = new Set(['PASS', 'RUN', 'DEFENSE', 'BALANCED', 'AGGRESSIVE']);
      const favorsStyle =
        typeof parsed.favorsStyle === 'string' && validStyles.has(parsed.favorsStyle)
          ? parsed.favorsStyle
          : 'BALANCED';
      const cleanCoachAdj = Array.isArray(parsed.coachAdjustments)
        ? parsed.coachAdjustments
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((s) => clipSentence(s, 160, ''))
            .filter(Boolean)
            .slice(0, 5)
        : [];
      const strategyPlan = {
        summary: clipSentence(
          parsed.strategySummary,
          260,
          'Staffs are revising playbooks and personnel usage around the new rule.'
        ),
        favorsStyle,
        contenderMove: clipSentence(
          parsed.contenderMove,
          180,
          'Leaning into veteran execution and matchup advantages.'
        ),
        rebuilderMove: clipSentence(
          parsed.rebuilderMove,
          180,
          'Taking calculated risks to exploit rule variance.'
        ),
        offenseShift: clampInt(parsed.offenseShift, -2, 2) ?? 0,
        defenseShift: clampInt(parsed.defenseShift, -2, 2) ?? 0,
        coachAdjustments: cleanCoachAdj,
      };

      const ruleTitle =
        typeof parsed.ruleTitle === 'string' && parsed.ruleTitle.trim()
          ? parsed.ruleTitle.trim().toUpperCase().slice(0, 56)
          : title.toUpperCase().slice(0, 56);

      res.json({
        ok: true,
        ruleTitle,
        interpretedSummary:
          typeof parsed.interpretedSummary === 'string' && parsed.interpretedSummary.trim()
            ? parsed.interpretedSummary.trim()
            : 'Rule translated for league engine.',
        engineNote: typeof parsed.engineNote === 'string' ? parsed.engineNote.trim() : '',
        category,
        onFieldRules: cleanOfr,
        configPatch: cleanCfg,
        savePatch: cleanSave,
        strategyPlan,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI rule interpreter failed.';
      res.status(502).json({ error: msg });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api')) {
      const msg = err instanceof Error ? err.message : 'Internal server error.';
      res.status(500).json({ error: msg });
      return;
    }
    next(err);
  });

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  httpServer.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (ws) => {
      const clientId = crypto.randomUUID();
      const meta: ClientSocketMeta = {
        ws,
        clientId,
        name: 'Player',
        elo: 1000,
        teamId: 'nfl_kc',
        roomCode: null,
        isAlive: true,
        lastSeenAt: Date.now(),
      };
      clients.set(clientId, meta);

      const initialPlayers = getGlobalPresenceList();
      sendJson(ws, {
        type: 'welcome',
        clientId,
        rooms: getPublicRoomSummaries(),
        onlineCount: initialPlayers.length,
        players: initialPlayers,
      });
      broadcastPresence();

      ws.on('pong', () => {
        meta.isAlive = true;
        meta.lastSeenAt = Date.now();
      });

      ws.on('message', (raw) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(raw.toString()) as Record<string, unknown>;
        } catch {
          return;
        }

        meta.lastSeenAt = Date.now();
        meta.isAlive = true;

        const type = msg.type;
        if (typeof type !== 'string') return;

        if (type === 'ping') {
          sendJson(ws, { type: 'pong', ts: Date.now() });
          return;
        }

        if (type === 'hello') {
          meta.name = sanitizeName(msg.name);
          if (typeof msg.uid === 'string' && msg.uid.length > 0) meta.uid = msg.uid.slice(0, 128);
          if (typeof msg.elo === 'number' && Number.isFinite(msg.elo)) meta.elo = Math.round(msg.elo);
          if (typeof msg.teamId === 'string' && msg.teamId.trim()) meta.teamId = msg.teamId.trim().slice(0, 48);
          const playersNow = getGlobalPresenceList();
          sendJson(ws, {
            type: 'welcome',
            clientId: meta.clientId,
            rooms: getPublicRoomSummaries(),
            onlineCount: playersNow.length,
            players: playersNow,
          });
          broadcastPresence();
          return;
        }

        if (type === 'presence:sync') {
          const playersNow = getGlobalPresenceList();
          sendJson(ws, {
            type: 'presence:update',
            onlineCount: playersNow.length,
            players: playersNow,
          });
          return;
        }

        if (type === 'rooms:list') {
          sendJson(ws, { type: 'rooms:list', rooms: getPublicRoomSummaries() });
          return;
        }

        if (type === 'room:create') {
          handleRoomCreateAction(meta, msg);
          return;
        }

        if (type === 'matchmake:cancel') {
          removeFromMatchmakingQueue(meta.clientId);
          sendJson(ws, { type: 'matchmake:cancelled' });
          return;
        }

        if (type === 'matchmake:find') {
          const out = handleMatchmakeFindAction(meta, msg);
          if (!out.matched) {
            sendJson(ws, { type: 'matchmake:searching', queueSize: out.queueSize });
          }
          return;
        }

        if (type === 'room:join') {
          const resJoin = handleRoomJoinAction(meta, msg);
          if (resJoin.error) {
            sendJson(ws, { type: 'room:error', error: resJoin.error });
          }
          return;
        }

      if (type === 'room:leave') {
        removeClientFromCurrentRoom(meta);
        sendJson(ws, { type: 'room:left' });
        broadcastPresence();
        return;
      }

      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room) {
        meta.roomCode = null;
        return;
      }
      const member = room.members.find((m) => m.clientId === meta.clientId);
      if (!member) return;

      if (type === 'room:select_slot') {
        if (room.status === 'LIVE') {
          sendJson(ws, { type: 'room:error', error: 'Cannot switch team/position mid-game.' });
          return;
        }
        const nextSide: MemberSide =
          msg.side === 'OPP' ? 'OPP' : msg.side === 'SPECTATOR' ? 'SPECTATOR' : 'MY';
        const maxPerTeam = room.mode === 'SOLO' ? 1 : 5;

        if (nextSide === 'SPECTATOR') {
          member.side = 'SPECTATOR';
          member.position = undefined;
        } else {
          const teamMembers = room.members.filter((m) => m.side === nextSide && m.clientId !== meta.clientId);
          if (teamMembers.length >= maxPerTeam) {
            sendJson(ws, {
              type: 'room:error',
              error: `${nextSide === 'MY' ? 'Home' : 'Away'} team already has max ${maxPerTeam} player(s).`,
            });
            return;
          }
          const reqPos = typeof msg.position === 'string' && VALID_POSITIONS.has(msg.position as Position)
            ? (msg.position as Position)
            : undefined;
          const takenByOther = reqPos && teamMembers.some((m) => m.position === reqPos);
          if (takenByOther) {
            sendJson(ws, {
              type: 'room:error',
              error: `Position ${reqPos} is already locked by another teammate.`,
            });
            return;
          }
          const chosen = reqPos ?? pickAvailablePosition(room, nextSide);
          if (!chosen) {
            sendJson(ws, { type: 'room:error', error: 'No open positions remaining on that team.' });
            return;
          }
          member.side = nextSide;
          member.position = chosen;
        }

        if (room.hostClientId === meta.clientId) {
          if (typeof msg.teamAId === 'string' && msg.teamAId.trim()) room.teamAId = msg.teamAId.slice(0, 48);
          if (typeof msg.teamBId === 'string' && msg.teamBId.trim()) room.teamBId = msg.teamBId.slice(0, 48);
          if (typeof msg.weather === 'string' && VALID_WEATHERS.has(msg.weather as WeatherType)) {
            room.weather = msg.weather as WeatherType;
          }
          if (msg.quarterLength === 2 || msg.quarterLength === 2.5 || msg.quarterLength === 3) {
            room.quarterLength = msg.quarterLength;
            room.clockSec = Math.round(msg.quarterLength * 60);
          }
        }

        broadcastRoomState(room);
        broadcastPublicRoomsList();
        return;
      }

      if (type === 'room:config' && room.hostClientId === meta.clientId && room.status === 'LOBBY') {
        if (typeof msg.teamAId === 'string' && msg.teamAId.trim()) room.teamAId = msg.teamAId.slice(0, 48);
        if (typeof msg.teamBId === 'string' && msg.teamBId.trim()) room.teamBId = msg.teamBId.slice(0, 48);
        if (typeof msg.weather === 'string' && VALID_WEATHERS.has(msg.weather as WeatherType)) {
          room.weather = msg.weather as WeatherType;
        }
        if (msg.quarterLength === 2 || msg.quarterLength === 2.5 || msg.quarterLength === 3) {
          room.quarterLength = msg.quarterLength;
          room.clockSec = Math.round(msg.quarterLength * 60);
        }
        if (typeof msg.matchmakingOpen === 'boolean') {
          room.matchmakingOpen = msg.matchmakingOpen && room.isPublic;
        }
        if (typeof msg.evenTeams === 'boolean') {
          room.evenTeams = msg.evenTeams;
        }
        broadcastRoomState(room);
        broadcastPublicRoomsList();
        return;
      }

      if (type === 'room:chat') {
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 240) : '';
        if (!text) return;
        const chatMsg: RoomChatMessage = {
          id: crypto.randomUUID(),
          senderName: member.name,
          side: member.side,
          position: member.position,
          text,
          ts: Date.now(),
        };
        room.chat.push(chatMsg);
        if (room.chat.length > 80) room.chat.splice(0, room.chat.length - 80);
        for (const m of room.members) {
          const target = clients.get(m.clientId);
          if (target) sendJson(target.ws, { type: 'room:chat', message: chatMsg });
        }
        return;
      }

      if (type === 'room:lobby_patch' && room.status === 'LOBBY') {
        const patch = (msg.patch && typeof msg.patch === 'object'
          ? msg.patch
          : msg) as Record<string, unknown>;
        const isHost = room.hostClientId === meta.clientId;
        const isSettingChange =
          typeof patch.difficulty === 'string' || typeof patch.evenTeams === 'boolean';

        if (isHost && typeof patch.difficulty === 'string' && patch.difficulty.trim()) {
          room.difficulty = patch.difficulty.trim().slice(0, 16);
        }
        if (isHost && typeof patch.evenTeams === 'boolean') {
          room.evenTeams = patch.evenTeams;
        }
        if (typeof patch.hostTeam === 'string' && patch.hostTeam.trim() && isHost) {
          room.teamAId = patch.hostTeam.trim().slice(0, 48);
        }
        if (typeof patch.guestTeam === 'string' && patch.guestTeam.trim()) {
          room.teamBId = patch.guestTeam.trim().slice(0, 48);
        }
        if (isSettingChange) {
          room.player1Ready = false;
          room.player2Ready = false;
          room.countdownEndsAt = 0;
        } else {
          if (typeof patch.player1Ready === 'boolean') room.player1Ready = patch.player1Ready;
          if (typeof patch.player2Ready === 'boolean') room.player2Ready = patch.player2Ready;
          if (typeof patch.countdownEndsAt === 'number' && Number.isFinite(patch.countdownEndsAt)) {
            room.countdownEndsAt = Math.max(0, Math.round(patch.countdownEndsAt));
          } else if (room.player1Ready && room.player2Ready && room.members.length >= 2) {
            if (!room.countdownEndsAt || room.countdownEndsAt <= Date.now()) {
              room.countdownEndsAt = Date.now() + 3100;
            }
          } else {
            room.countdownEndsAt = 0;
          }
        }
        broadcastRoomState(room);
        broadcastPublicRoomsList();
        return;
      }

      if (type === 'room:start') {
        if (room.hostClientId !== meta.clientId) return;
        room.status = 'LIVE';
        room.matchmakingOpen = false;
        room.countdownEndsAt = 0;
        room.quarter = 1;
        room.clockSec = Math.round(room.quarterLength * 60);
        room.myScore = 0;
        room.oppScore = 0;
        room.possession = 'MY';
        room.ballYard = 25;
        room.down = 1;
        room.yardsToGo = 10;
        room.playSeed = 1;
        room.latestPlay = 'KICKOFF! Match is underway.';
        pushSystemChat(room, 'Match started! Good luck to both teams.');
        broadcastRoomState(room);
        broadcastPublicRoomsList();
        return;
      }

      if (type === 'room:rematch') {
        if (room.hostClientId !== meta.clientId) return;
        room.status = 'LOBBY';
        room.quarter = 1;
        room.clockSec = Math.round(room.quarterLength * 60);
        room.myScore = 0;
        room.oppScore = 0;
        room.possession = 'MY';
        room.ballYard = 25;
        room.down = 1;
        room.yardsToGo = 10;
        room.playSeed += 1;
        room.latestPlay = 'Rematch lobby open — adjust positions or start!';
        pushSystemChat(room, 'Host opened Rematch lobby.');
        broadcastRoomState(room);
        broadcastPublicRoomsList();
        return;
      }

      if (type === 'room:play_outcome') {
        if (room.hostClientId !== meta.clientId || room.status !== 'LIVE') return;
        if (typeof msg.playSeed === 'number' && msg.playSeed !== room.playSeed) return;

        room.myScore = Math.max(0, Math.min(200, Number(msg.myScore ?? room.myScore)));
        room.oppScore = Math.max(0, Math.min(200, Number(msg.oppScore ?? room.oppScore)));
        room.possession = msg.possession === 'OPP' ? 'OPP' : 'MY';
        room.ballYard = Math.max(1, Math.min(99, Number(msg.ballYard ?? room.ballYard)));
        room.down = Math.max(1, Math.min(4, Number(msg.down ?? room.down)));
        room.yardsToGo = Math.max(1, Math.min(99, Number(msg.yardsToGo ?? room.yardsToGo)));
        room.quarter = Math.max(1, Math.min(5, Number(msg.quarter ?? room.quarter)));
        room.clockSec = Math.max(0, Math.min(300, Number(msg.clockSec ?? room.clockSec)));
        if (typeof msg.latestPlay === 'string' && msg.latestPlay.trim()) {
          room.latestPlay = msg.latestPlay.trim().slice(0, 180);
        }
        if (msg.isGameOver) {
          room.status = 'FINAL';
          pushSystemChat(room, `FINAL: HOME ${room.myScore} — AWAY ${room.oppScore}.`);
        }
        room.playSeed += 1;
        broadcastRoomState(room);
        if (room.status === 'FINAL') broadcastPublicRoomsList();
        return;
      }

      if (type === 'game:snapshot') {
        if (room.hostClientId !== meta.clientId || room.status !== 'LIVE') return;
        const payload = { type: 'game:snapshot', snapshot: msg.snapshot };
        for (const m of room.members) {
          if (m.clientId === meta.clientId) continue;
          const target = clients.get(m.clientId);
          if (target) sendJson(target.ws, payload);
        }
        return;
      }

      if (type === 'game:input') {
        if (room.status !== 'LIVE' || (member.side !== 'MY' && member.side !== 'OPP') || !member.position) return;
        const expectedSlotKey = `${member.side}:${member.position}`;
        if (msg.slotKey !== expectedSlotKey) return;
        const host = clients.get(room.hostClientId);
        if (host) {
          sendJson(host.ws, {
            type: 'game:input',
            slotKey: expectedSlotKey,
            mx: Number(msg.mx) || 0,
            my: Number(msg.my) || 0,
          });
        }
        return;
      }

      if (type === 'game:action') {
        if (room.status !== 'LIVE' || (member.side !== 'MY' && member.side !== 'OPP') || !member.position) return;
        const expectedSlotKey = `${member.side}:${member.position}`;
        const action = msg.action as Record<string, unknown> | undefined;
        if (!action || action.slotKey !== expectedSlotKey) return;
        const host = clients.get(room.hostClientId);
        if (host) {
          sendJson(host.ws, {
            type: 'game:action',
            action,
          });
        }
        return;
      }

      if (type === 'match:state') {
        if (room.hostClientId !== meta.clientId) return;
        if (!msg.state || typeof msg.state !== 'object') return;
        const payload = { type: 'match:state', state: msg.state };
        for (const m of room.members) {
          if (m.clientId === meta.clientId) continue;
          const target = clients.get(m.clientId);
          if (target) sendJson(target.ws, payload);
        }
        return;
      }

      if (type === 'match:p2_input') {
        if (room.hostClientId === meta.clientId) return;
        if (!msg.input || typeof msg.input !== 'object') return;
        const host = clients.get(room.hostClientId);
        if (host) {
          sendJson(host.ws, {
            type: 'match:p2_input',
            input: msg.input,
          });
        }
        return;
      }

      if (type === 'match:chat') {
        if (!msg.message || typeof msg.message !== 'object') return;
        const payload = { type: 'match:chat', message: msg.message };
        for (const m of room.members) {
          if (m.clientId === meta.clientId) continue;
          const target = clients.get(m.clientId);
          if (target) sendJson(target.ws, payload);
        }
        return;
      }
    });

    ws.on('close', () => {
      removeFromMatchmakingQueue(meta.clientId);
      removeClientFromCurrentRoom(meta);
      clients.delete(meta.clientId);
      broadcastPresence();
    });
  });

  // Clean up disconnected WebSocket & stale HTTP fallback clients
  setInterval(() => {
    let changed = false;
    const now = Date.now();
    for (const [id, meta] of clients.entries()) {
      if (!meta.ws) {
        if (now - meta.lastSeenAt > 45000) {
          removeFromMatchmakingQueue(meta.clientId);
          removeClientFromCurrentRoom(meta);
          clients.delete(id);
          changed = true;
        }
        continue;
      }
      if (!meta.isAlive) {
        meta.ws.terminate();
        removeFromMatchmakingQueue(meta.clientId);
        removeClientFromCurrentRoom(meta);
        clients.delete(id);
        changed = true;
        continue;
      }
      meta.isAlive = false;
      if (meta.ws.readyState === WebSocket.OPEN) {
        meta.ws.ping();
      }
    }
    if (changed) broadcastPresence();
  }, 15000);

  // Serve Retro Bowl iframe engine assets directly before Vite/SPA fallback
  app.use('/retrobowl', express.static(path.resolve('public/retrobowl')));

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: {
          server: httpServer,
          path: '/__vite_ws',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Retro Bowl Career + Multiplayer server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
