import {
  CareerModeRole,
  CareerSave,
  CustomDefensivePlay,
  CustomFieldConfig,
  CustomOffensivePlay,
  LeagueTeam,
  PlayClockSeconds,
  Position,
  QuarterMinutes,
  ScheduleGame,
  StatLine,
  Teammate,
  TimeOfDayLighting,
  WeatherType,
} from '../types/career';
import {
  COLLEGE_TEAMS,
  getTeamById,
  getTeamByIdForEra,
  getTeamsForEra,
  HIGH_SCHOOL_TEAMS,
  NFL_TEAMS,
  resolveNormalizedTeamLogoUrl,
  resolveTeamColors,
} from '../data/teams';
import { REAL_ROSTERS_BY_TEAM } from '../data/realRosters';
import {
  FieldEndzonePattern,
  isNeutralSiteMatchLabel,
  resolveCollegeSpecialField,
} from '../data/collegeFieldAssets';
import { getTeamPixelCrestDataUrl } from './pixelCrests';
import { emptyStats } from './careerEngine';
import { serializeOffensivePlayForEngine } from './playbookEngine';
import { DifficultyProfile, getBadgeIdsForPlayer, getDifficultyProfile } from './badges';
import { getCustomPlayersForTeam } from '../services/customLeagueService';

export const GM_SAVE_INI_KEY = 'RetroBowl.0.savedata.ini';
export const GM_CUSTOM_UNIFORMS_KEY = 'RetroBowl.0.uniforms_custom_1.txt';

export function getSplitEndzoneTexts(team: {
  name?: string;
  city?: string;
  mascot?: string;
  shortName?: string;
  endzoneText?: string;
}): { left: string; right: string } {
  const cleanName = String(team.name || '').trim();
  const cleanMascot = String(team.mascot || '').trim();
  let mainPart = '';

  if (cleanName && cleanMascot) {
    const idx = cleanName.toLowerCase().lastIndexOf(cleanMascot.toLowerCase());
    if (idx > 0) {
      mainPart = cleanName.slice(0, idx).trim();
    }
  }
  if (!mainPart && team.city) {
    mainPart = String(team.city).split(',')[0].trim();
  }
  if (!mainPart) {
    mainPart = cleanName || String(team.shortName || 'HOME');
  }

  const nickPart = cleanMascot || String(team.endzoneText || team.shortName || mainPart).trim();
  return {
    left: mainPart.toUpperCase().slice(0, 16) || 'HOME',
    right: nickPart.toUpperCase().slice(0, 16) || 'TEAM',
  };
}
export const RB_BRIDGE_CONFIG_KEY = 'rb_retro_bridge_config_v1';

export interface BridgeRosterSlot {
  firstName: string;
  lastName: string;
  gmPos: number;
  speed: number;
  strength: number;
  skill: number;
  stamina: number;
  isUser?: boolean;
}

export interface BridgeConfigPayload {
  era: string;
  myTeamId: string;
  myTeamName: string;
  myShortName: string;
  oppTeamId: string;
  oppTeamName: string;
  oppShortName: string;
  isHome: boolean;
  uniformChoice: 'home' | 'away' | 'alt';
  weatherType: 0 | 1 | 2;
  position: Position;
  gmPos: number;
  qbMode: number;
  difficulty: number;
  matchLength: number;
  quarterMinutes?: QuarterMinutes;
  playClockSeconds?: PlayClockSeconds;
  playerFirstName: string;
  playerLastName: string;
  playerJersey: number;
  playerSkinTone?: string;
  playerAttributes: {
    speed: number;
    strength: number;
    skill: number;
    stamina: number;
    footballIq: number;
    clutch: number;
  };
  starRating: number;
  customField?: CustomFieldConfig;
  awayKit?: LeagueTeam['uniforms']['home'];
  homeKit?: LeagueTeam['uniforms']['home'];
  awayEndzoneHex?: string;
  homeEndzoneHex?: string;
  awayEndzoneSecondaryHex?: string;
  homeEndzoneSecondaryHex?: string;
  awayEndzoneText?: string;
  homeEndzoneText?: string;
  awayEndzoneLeftText?: string;
  awayEndzoneRightText?: string;
  homeEndzoneLeftText?: string;
  homeEndzoneRightText?: string;
  homeConference?: string;
  awayConference?: string;
  homeSubdivision?: string;
  homeMascot?: string;
  awayMascot?: string;
  homeTurfPrimary?: string;
  homeTurfSecondary?: string;
  endzonePattern?: FieldEndzonePattern;
  isNeutralSite?: boolean;
  eventLogoUrl?: string;
  matchTitle?: string;
  awayShortName?: string;
  homeShortName?: string;
  homeLogoUrl?: string;
  awayLogoUrl?: string;
  homeHasRealLogo?: boolean;
  awayHasRealLogo?: boolean;
  musicEnabled?: boolean;
  sfxEnabled?: boolean;
  camZoom?: boolean;
  rosterSlots: BridgeRosterSlot[];
  opponentTendencies?: {
    runRate: number;
    passAggression: number;
    defAggression: number;
  };
  controlMode?: 'PLAYER_LOCK' | 'TEAM_USER' | 'HUMAN_VS_HUMAN' | 'CPU_VS_CPU';
  playBothSides?: boolean;
  manualRbControl?: boolean;
  evenTeams?: boolean;
  awayOffense?: number;
  awayDefense?: number;
  homeOffense?: number;
  homeDefense?: number;
  onFieldRules?: CareerSave['commissionerConfig'] extends infer C
    ? C extends { onFieldRules?: infer R }
      ? R
      : never
    : never;
  replaysMode?: 'OFF' | 'BIG_PLAYS' | 'ALL';
  practiceMode?: 0 | 1 | 2 | 3 | 4;
  resumeLiveState?: {
    awayScore: number;
    homeScore: number;
    quarter: number;
    clockSeconds: number;
    down: number;
    yardsToGo: number;
    scrimmage: number;
    possession: 'home' | 'away';
    driveDir: 1 | -1;
    timeoutsLeft: number;
    audiblesLeft: number;
    kicking?: number;
    playerStats?: Record<string, number>;
  };
  practiceSequence?: 'ALL' | 'PASS' | 'RUSH' | 'KICK' | 'TWO_MIN';
  activeBadges?: string[];
  awayEra?: string;
  homeEra?: string;
  difficultyProfile?: DifficultyProfile;
  onlineRole?: 'HOST' | 'GUEST';
  careerMode?: CareerModeRole;
  activeOffensivePlay?: CustomOffensivePlay;
  startInQ4GarbageTime?: boolean;
  garbageTimeClockSec?: number;
  garbageAwayScore?: number;
  garbageHomeScore?: number;
  activeDefensivePlay?: CustomDefensivePlay;
  timeOfDay?: TimeOfDayLighting;
  stadiumPulse?: number;
  duoChemistryBoost?: number;
  rawWeather?: WeatherType;
  autoLaunchMatch: boolean;
  teamsTxt: string;
  uniformsDefaultTxt: string;
  updatedAt: number;
}

export interface OnlineMatchBallState {
  x: number;
  y: number;
  z: number;
  state: number;
  holderId: number;
}

export interface OnlineMatchPlayerNode {
  id: number;
  x: number;
  y: number;
  t: 0 | 1;
  p: number;
  a: number;
  f: -1 | 1;
  h: 0 | 1;
}

export interface OnlineMatchPlayer2Input {
  dx: number;
  dy: number;
  action: boolean;
  switchBtn: boolean;
  seq: number;
  updatedMs: number;
}

export interface OnlineMatchChatMessage {
  id: string;
  senderUid?: string;
  senderName: string;
  text: string;
  ts: number;
}

export interface OnlineSyncedMatchState {
  roomId: string;
  hostUid: string;
  guestUid: string;
  teamAId: string;
  teamBId: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'EXTREME';
  evenTeams: boolean;
  quarterLength: 2 | 2.5 | 3;
  status: 'live' | 'final';
  quarter: number;
  clock: number;
  homeScore: number;
  awayScore: number;
  possession: 'away' | 'home';
  down: number;
  distance: number;
  yardLine: number;
  ballState?: OnlineMatchBallState | null;
  playerPositions?: OnlineMatchPlayerNode[];
  playOutcome?: string;
  player2Input?: OnlineMatchPlayer2Input | null;
  chatMessages?: OnlineMatchChatMessage[];
}

export interface DecodedGmRosterStats {
  lname: string;
  pos: number;
  statAttempts: number;
  statComplete: number;
  statYards: number;
  statLongest: number;
  statTouchdowns: number;
  statFumbles: number;
  statInt: number;
  statSacks: number;
  statTackles: number;
  statRushAttempts: number;
  statRushYards: number;
  statRushLongest: number;
  statRushTouchdowns: number;
  statReturnYards: number;
  statReturnLongest: number;
  statReturnTds: number;
  statReturnAttempts: number;
  seasonGames: number;
}

export interface RetroBowlSaveSnapshot {
  matchcount: number;
  week: number;
  year: number;
  fans: number;
  coachCredit: number;
  playedFixturesCount: number;
  rosterSignature: string;
  rosterEntries: DecodedGmRosterStats[];
  lastFixtureScore: { myScore: number; oppScore: number } | null;
}

export interface PositionObjective {
  id: string;
  label: string;
  target: string;
  xpBonus: number;
}

function toGmHex(hex: string | undefined, fallback = '#ffffff'): string {
  const clean = (hex || fallback).trim().replace(/^#/, '').replace(/^\$/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `$${clean.toLowerCase()}`;
  return '$ffffff';
}

function toGmTla(shortName: string | undefined, fallback = 'RBL'): string {
  const clean = (shortName || fallback)
    .toUpperCase()
    .replace(/[^A-Z0-9\.]/g, '')
    .slice(0, 3);
  return clean.length >= 2 ? clean : fallback;
}

function sanitizeTeamName(name: string): string {
  return name.replace(/[\t\r\n]/g, ' ').trim().slice(0, 22) || 'Team';
}

function buildPixelCrestDataUrl(team: LeagueTeam): string | undefined {
  const normalizedLogo = resolveNormalizedTeamLogoUrl(team);
  if (normalizedLogo && normalizedLogo.trim().length > 0) return normalizedLogo.trim();
  return getTeamPixelCrestDataUrl(team);
}

function buildLeague32Teams(
  myTeam: LeagueTeam,
  oppTeam: LeagueTeam,
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL',
  selectedState?: string,
  evenTeams?: boolean,
  allowCrossTierFiller = false,
  preservePairRatings = false
): LeagueTeam[] {
  const sourcePool =
    era === 'HIGH_SCHOOL'
      ? [
          ...getTeamsForEra('HIGH_SCHOOL', selectedState || myTeam.state),
          ...HIGH_SCHOOL_TEAMS.slice(0, 64),
        ]
      : era === 'COLLEGE'
        ? [
            ...COLLEGE_TEAMS.filter(
              (t) =>
                t.conference === myTeam.conference &&
                (t.subdivision ?? 'FBS') === (myTeam.subdivision ?? 'FBS')
            ),
            ...COLLEGE_TEAMS.filter(
              (t) => (t.subdivision ?? 'FBS') === (myTeam.subdivision ?? 'FBS')
            ),
            ...COLLEGE_TEAMS,
          ]
        : NFL_TEAMS;

  const normalizeTeam = (t: LeagueTeam): LeagueTeam =>
    evenTeams ? { ...t, ovr: 85, offense: 8, defense: 9 } : t;

  const unique: LeagueTeam[] = [preservePairRatings ? myTeam : normalizeTeam(myTeam)];
  const seen = new Set<string>([myTeam.id]);
  if (!seen.has(oppTeam.id)) {
    unique.push(preservePairRatings ? oppTeam : normalizeTeam(oppTeam));
    seen.add(oppTeam.id);
  }
  for (const t of sourcePool) {
    if (unique.length >= 32) break;
    if (!allowCrossTierFiller && t.era !== era) continue;
    if (!seen.has(t.id)) {
      unique.push(normalizeTeam(t));
      seen.add(t.id);
    }
  }
  if (allowCrossTierFiller) {
    for (const t of [...COLLEGE_TEAMS, ...NFL_TEAMS]) {
      if (unique.length >= 32) break;
      if (!seen.has(t.id)) {
        unique.push(normalizeTeam(t));
        seen.add(t.id);
      }
    }
  }
  return unique.slice(0, 32);
}

export function buildRetroBowlTeamsTxt(
  teams32: LeagueTeam[],
  myTeamChoice: 'home' | 'away' | 'alt' = 'home'
): string {
  const header =
    'uid\tname\tconference\tdivision\tcolhelmet\tcolshirt\tcolpants\tcoltertiary\ttla\toffense\tdefense\twins\tlosses\tties\troof\trainfall\tsnowfall\thelmet';
  const rows = teams32.map((t, uid) => {
    const conf = uid < 16 ? 0 : 1;
    const div = Math.floor((uid % 16) / 4);
    const u = uid === 0 ? t.uniforms[myTeamChoice] : t.uniforms.home;
    const off = Math.max(1, Math.min(10, Math.round(t.offense)));
    const def = Math.max(1, Math.min(10, Math.round(t.defense)));
    const roof = Math.max(0, Math.min(2, Math.round(t.roof ?? 0)));
    const rain = Math.max(0, Math.min(100, Math.round(t.rainfall ?? 25)));
    const snow = Math.max(0, Math.min(100, Math.round(t.snowfall ?? 0)));
    return [
      uid,
      sanitizeTeamName(t.name),
      conf,
      div,
      toGmHex(u.helmet),
      toGmHex(u.shirt),
      toGmHex(u.pants),
      toGmHex(u.stripe),
      toGmTla(t.shortName),
      off,
      def,
      0,
      0,
      0,
      roof,
      rain,
      snow,
      uid % 3 === 0 ? 1 : 0,
    ].join('\t');
  });
  return [header, ...rows, ''].join('\n');
}

export function buildRetroBowlUniformsTxt(teams32: LeagueTeam[]): string {
  const header =
    '\tname\ttla\thome_helmet\thome_logo\thome_shirt\thome_sleeve\thome_pants\thome_stripe\thome_socks1\thome_socks2\taway_helmet\taway_logo\taway_shirt\taway_sleeve\taway_pants\taway_stripe\taway_socks1\taway_socks2\talt_helmet\talt_logo\talt_shirt\talt_sleeve\talt_pants\talt_stripe\talt_socks1\talt_socks2\trush_helmet\trush_logo\trush_shirt\trush_sleeve\trush_pants\trush_stripe\trush_socks1\trush_socks2\troof\trainfall\tsnowfall\tendzone';

  const rows = teams32.map((t, uid) => {
    const h = t.uniforms.home;
    const a = t.uniforms.away;
    const al = t.uniforms.alt;
    const resolvedCol = resolveTeamColors(t);
    const ez = toGmHex(resolvedCol.endzoneColor, resolvedCol.primaryColor);
    const roof = Math.max(0, Math.min(2, Math.round(t.roof ?? 0)));
    const rain = Math.max(0, Math.min(100, Math.round(t.rainfall ?? 25)));
    const snow = Math.max(0, Math.min(100, Math.round(t.snowfall ?? 0)));

    return [
      uid,
      sanitizeTeamName(t.name),
      toGmTla(t.shortName),
      toGmHex(h.helmet),
      toGmHex(h.logo),
      toGmHex(h.shirt),
      toGmHex(h.sleeve),
      toGmHex(h.pants),
      toGmHex(h.stripe),
      toGmHex(h.socks1),
      toGmHex(h.socks2),
      toGmHex(a.helmet),
      toGmHex(a.logo),
      toGmHex(a.shirt),
      toGmHex(a.sleeve),
      toGmHex(a.pants),
      toGmHex(a.stripe),
      toGmHex(a.socks1),
      toGmHex(a.socks2),
      toGmHex(al.helmet),
      toGmHex(al.logo),
      toGmHex(al.shirt),
      toGmHex(al.sleeve),
      toGmHex(al.pants),
      toGmHex(al.stripe),
      toGmHex(al.socks1),
      toGmHex(al.socks2),
      toGmHex(al.helmet),
      toGmHex(al.logo),
      toGmHex(al.shirt),
      toGmHex(al.sleeve),
      toGmHex(al.pants),
      toGmHex(al.stripe),
      toGmHex(al.socks1),
      toGmHex(al.socks2),
      roof,
      rain,
      snow,
      ez,
    ].join('\t');
  });

  return [header, ...rows, ''].join('\n');
}

export function mapDifficultyToGm(diff: CareerSave['difficulty']): number {
  switch (diff) {
    case 'Easy':
      return 1;
    case 'Medium':
      return 2;
    case 'Hard':
      return 3;
    case 'Extreme':
      return 4;
    default:
      return 0; // Dynamic
  }
}

export function mapQuarterLengthToGm(qtr: QuarterMinutes): number {
  if (qtr === 2) return 0;
  if (qtr === 2.5 || qtr === 3) return 1;
  if (qtr === 4) return 2;
  if (qtr === 5) return 3;
  return 1;
}

export function mapPositionToGm(pos: Position): number {
  switch (pos) {
    case 'QB':
      return 1;
    case 'RB':
      return 2;
    case 'TE':
      return 3;
    case 'WR':
      return 4;
    case 'OL':
      return 5;
    case 'DL':
      return 6;
    case 'LB':
      return 7;
    case 'DB':
    case 'CB':
    case 'S':
      return 8;
    case 'K':
    case 'P':
      return 10;
    case 'KR':
    case 'PR':
      return 4;
    default:
      return 1;
  }
}

function mapWeatherToGm(weather: ScheduleGame['weather'] | undefined, isDome: boolean): 0 | 1 | 2 {
  if (isDome) return 0;
  if (weather === 'RAIN' || weather === 'STORM' || weather === 'WIND') return 1;
  if (weather === 'SNOW' || weather === 'BLIZZARD') return 2;
  return 0;
}

export function parseGmIni(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!raw) return result;
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('[')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (val.startsWith('"') && val.endsWith('"') && val.length >= 2) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

function updateGmIniKeys(rawIni: string, updates: Record<string, string | number>): string {
  const lines = rawIni ? rawIni.split(/\r?\n/) : ['[savegame]'];
  if (!lines.some((l) => l.trim().toLowerCase() === '[savegame]')) {
    lines.unshift('[savegame]');
  }
  const seen = new Set<string>();
  const out = lines.map((line) => {
    const trimmed = line.trim();
    const eq = trimmed.indexOf('=');
    if (eq <= 0) return line;
    const key = trimmed.slice(0, eq).trim();
    if (Object.prototype.hasOwnProperty.call(updates, key)) {
      seen.add(key);
      return `${key}="${updates[key]}"`;
    }
    return line;
  });
  for (const [k, v] of Object.entries(updates)) {
    if (!seen.has(k)) {
      out.push(`${k}="${v}"`);
    }
  }
  return out.join('\n');
}

export function decodeGmDsMapHex(hexStr: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!hexStr || hexStr.length < 16 || !/^[0-9a-fA-F]+$/.test(hexStr)) {
    return out;
  }
  try {
    const bytes = new Uint8Array(hexStr.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(hexStr.slice(i * 2, i * 2 + 2), 16);
    }
    const view = new DataView(bytes.buffer);
    let offset = 0;
    const magic = view.getUint32(offset, true);
    offset += 4;
    if (magic !== 403 && magic !== 402 && magic !== 401) {
      return out;
    }
    const count = view.getUint32(offset, true);
    offset += 4;
    const decoder = new TextDecoder('utf-8');

    const readValue = (): unknown => {
      if (offset + 4 > bytes.length) return undefined;
      const type = view.getUint32(offset, true);
      offset += 4;
      if (type === 0) {
        if (offset + 8 > bytes.length) return 0;
        const val = view.getFloat64(offset, true);
        offset += 8;
        return val;
      }
      if (type === 1) {
        if (offset + 4 > bytes.length) return '';
        const len = view.getUint32(offset, true);
        offset += 4;
        if (offset + len > bytes.length) return '';
        const str = decoder.decode(bytes.subarray(offset, offset + len));
        offset += len;
        return str;
      }
      if (type === 2) {
        if (offset + 4 > bytes.length) return [];
        const arrLen = view.getUint32(offset, true);
        offset += 4;
        const arr: unknown[] = [];
        for (let i = 0; i < arrLen && i < 64; i++) {
          arr.push(readValue());
        }
        return arr;
      }
      if (type === 3 || type === 10) {
        if (offset + 8 > bytes.length) return 0;
        const lo = view.getUint32(offset, true);
        const hi = view.getInt32(offset + 4, true);
        offset += 8;
        return hi * 4294967296 + lo;
      }
      if (type === 5) {
        return undefined;
      }
      if (type === 7) {
        if (offset + 4 > bytes.length) return 0;
        const val = view.getInt32(offset, true);
        offset += 4;
        return val;
      }
      if (type === 12) {
        if (offset + 8 > bytes.length) return false;
        const val = view.getFloat64(offset, true);
        offset += 8;
        return val !== 0;
      }
      return undefined;
    };

    for (let i = 0; i < count && i < 200; i++) {
      if (offset >= bytes.length) break;
      const k = readValue();
      const v = readValue();
      if (typeof k === 'string') {
        out[k] = v;
      }
    }
  } catch {
    // Ignore decode issues
  }
  return out;
}

const GM_SAVE_KEYS = [
  GM_SAVE_INI_KEY,
  'RetroBowl.0.savedata2.ini',
  'RetroBowl.0.savedata3.ini',
  'RetroBowl.0.savedata4.ini',
  'RetroBowl.0.savedata5.ini',
];

function parseSnapshotFromRawIni(raw: string): RetroBowlSaveSnapshot {
  const ini = parseGmIni(raw);
  const matchcount = Number(ini.matchcount ?? 0) || 0;
  const week = Number(ini.week ?? 1) || 1;
  const year = Number(ini.year ?? 1) || 1;
  const fans = Number(ini.fans ?? 50) || 50;
  const coachCredit = Number(ini.coach_credit ?? 0) || 0;

  const rosterCount = Math.min(12, Math.max(0, Number(ini.roster ?? 0) || 0));
  const rosterEntries: DecodedGmRosterStats[] = [];
  for (let i = 0; i < rosterCount; i++) {
    const hex = ini[`roster_${i}`];
    if (!hex) continue;
    const m = decodeGmDsMapHex(hex);
    rosterEntries.push({
      lname: String(m.lname ?? ''),
      pos: Number(m.position ?? 0) || 0,
      statAttempts: Math.round(Number(m.stat_attempts ?? 0) || 0),
      statComplete: Math.round(Number(m.stat_complete ?? 0) || 0),
      statYards: Math.round(Number(m.stat_yards ?? 0) || 0),
      statLongest: Math.round(Number(m.stat_longest ?? 0) || 0),
      statTouchdowns: Math.round(Number(m.stat_touchdowns ?? 0) || 0),
      statFumbles: Math.round(Number(m.stat_fumbles ?? 0) || 0),
      statInt: Math.round(Number(m.stat_int ?? 0) || 0),
      statSacks: Math.round(Number(m.stat_sacks ?? 0) || 0),
      statTackles: Math.round(Number(m.stat_tackles ?? 0) || 0),
      statRushAttempts: Math.round(Number(m.stat_rush_attempts ?? 0) || 0),
      statRushYards: Math.round(Number(m.stat_rush_yards ?? 0) || 0),
      statRushLongest: Math.round(Number(m.stat_rush_longest ?? 0) || 0),
      statRushTouchdowns: Math.round(Number(m.stat_rush_touchdowns ?? 0) || 0),
      statReturnYards: Math.round(Number(m.stat_return_yards ?? 0) || 0),
      statReturnLongest: Math.round(Number(m.stat_return_longest ?? 0) || 0),
      statReturnTds: Math.round(Number(m.stat_return_tds ?? 0) || 0),
      statReturnAttempts: Math.round(Number(m.stat_return_attempts ?? 0) || 0),
      seasonGames: Math.round(Number(m.season_games ?? 0) || 0),
    });
  }

  let playedFixturesCount = 0;
  let lastFixtureScore: { myScore: number; oppScore: number } | null = null;
  const schedCount = Math.min(30, Math.max(0, Number(ini.schedule ?? 0) || 0));
  const myTeamIdGm = Number(ini.myteam_id ?? 0) || 0;
  for (let i = 0; i < schedCount; i++) {
    const hex = ini[`schedule_${i}`];
    if (!hex) continue;
    const m = decodeGmDsMapHex(hex);
    const awayTeam = Number(m.away_team ?? -1);
    const homeTeam = Number(m.home_team ?? -1);
    const awayScore = Number(m.away_score ?? -1);
    const homeScore = Number(m.home_score ?? -1);
    if (
      (awayTeam === myTeamIdGm || homeTeam === myTeamIdGm) &&
      awayScore >= 0 &&
      homeScore >= 0 &&
      (awayScore > 0 || homeScore > 0)
    ) {
      playedFixturesCount++;
      lastFixtureScore =
        homeTeam === myTeamIdGm
          ? { myScore: homeScore, oppScore: awayScore }
          : { myScore: awayScore, oppScore: homeScore };
    }
  }

  const rosterSignature = rosterEntries
    .map(
      (r) =>
        `${r.lname}:${r.seasonGames}:${r.statYards}:${r.statRushYards}:${r.statTackles}:${r.statReturnYards}`
    )
    .join('|');

  return {
    matchcount,
    week,
    year,
    fans,
    coachCredit,
    playedFixturesCount,
    rosterSignature,
    rosterEntries,
    lastFixtureScore,
  };
}

export function snapshotRetroBowlSavedata(): RetroBowlSaveSnapshot {
  let best: RetroBowlSaveSnapshot | null = null;
  for (const key of GM_SAVE_KEYS) {
    let raw = '';
    try {
      raw = localStorage.getItem(key) ?? '';
    } catch {
      raw = '';
    }
    if (!raw) continue;
    const snap = parseSnapshotFromRawIni(raw);
    if (
      !best ||
      snap.matchcount > best.matchcount ||
      snap.playedFixturesCount > best.playedFixturesCount ||
      (snap.matchcount === best.matchcount && snap.rosterEntries.length > best.rosterEntries.length)
    ) {
      best = snap;
    }
  }
  return best ?? parseSnapshotFromRawIni('');
}

export type CrossTierBucket = 'NFL' | 'FBS' | 'FCS' | 'D2' | 'HS';

export function getTeamPowerTier(team: LeagueTeam): CrossTierBucket {
  if (team.era === 'NFL') return 'NFL';
  if (team.era === 'HIGH_SCHOOL') return 'HS';
  if (team.subdivision === 'D2') return 'D2';
  if (team.subdivision === 'FCS') return 'FCS';
  return 'FBS';
}

export function getTeamDisplayOvr(team: LeagueTeam): number {
  const raw = team.ovr ?? Math.round(((team.offense + team.defense) / 2) * 10);
  return Math.max(38, Math.min(99, Math.round(raw)));
}

export function getCrossTierEffectivePower(team: LeagueTeam): number {
  const ovr = getTeamDisplayOvr(team);
  const tier = getTeamPowerTier(team);
  switch (tier) {
    case 'NFL':
      return Math.max(88, Math.min(99, 88 + ((ovr - 60) / 36) * 11));
    case 'FBS':
      return Math.max(72, Math.min(88, 72 + ((ovr - 55) / 40) * 16));
    case 'FCS':
      return Math.max(64, Math.min(76, 64 + ((ovr - 50) / 45) * 12));
    case 'D2':
      return Math.max(58, Math.min(70, 58 + ((ovr - 45) / 50) * 12));
    case 'HS':
    default:
      return Math.max(40, Math.min(62, 40 + ((ovr - 38) / 58) * 22));
  }
}

export const EVEN_TEAM_RATING_BUDGET = 170;

export function normalizeBalancedRatingSplit(
  offense: number,
  defense?: number
): { offense: number; defense: number } {
  const clampedOff = Math.max(70, Math.min(100, Math.round(Number(offense) || 85)));
  // Always keep total budget at EVEN_TEAM_RATING_BUDGET (170), default 85/85
  const defFromBudget = EVEN_TEAM_RATING_BUDGET - clampedOff;
  const finalDef =
    typeof defense === 'number' && Math.round(clampedOff + defense) === EVEN_TEAM_RATING_BUDGET
      ? Math.max(70, Math.min(100, Math.round(defense)))
      : Math.max(70, Math.min(100, defFromBudget));
  return { offense: EVEN_TEAM_RATING_BUDGET - finalDef, defense: finalDef };
}

function balancedSplitToEngineStars(split: { offense: number; defense: number }): {
  offStars: number;
  defStars: number;
} {
  const offStars = Math.max(7, Math.min(10, Math.round(split.offense / 10)));
  const defStars = Math.max(7, Math.min(10, 17 - offStars));
  return { offStars, defStars };
}

function applyCrossTierTeamScaling(
  team: LeagueTeam,
  opponent: LeagueTeam,
  evenTeams: boolean,
  customRatings?: { offense: number; defense: number }
): { team: LeagueTeam; attrScale: number; effectivePower: number } {
  if (evenTeams) {
    if (customRatings) {
      const balanced = normalizeBalancedRatingSplit(customRatings.offense, customRatings.defense);
      const { offStars, defStars } = balancedSplitToEngineStars(balanced);
      return {
        team: { ...team, ovr: 85, offense: offStars, defense: defStars },
        attrScale: 1,
        effectivePower: 85,
      };
    }
    return {
      team: { ...team, ovr: 85, offense: 8, defense: 9 },
      attrScale: 1,
      effectivePower: 85,
    };
  }
  if (customRatings) {
    const rawOff = Number(customRatings.offense) || 85;
    const rawDef = Number(customRatings.defense) || 85;
    const offStars = Math.max(1, Math.min(10, Math.round(rawOff <= 10 ? rawOff : rawOff / 10)));
    const defStars = Math.max(1, Math.min(10, Math.round(rawDef <= 10 ? rawDef : rawDef / 10)));
    const ovr = Math.max(
      40,
      Math.min(
        99,
        Math.round(rawOff <= 10 && rawDef <= 10 ? 35 + ((offStars + defStars) / 2) * 6.4 : (rawOff + rawDef) / 2)
      )
    );
    team = { ...team, ovr, offense: offStars, defense: defStars };
  }
  const tierA = getTeamPowerTier(team);
  const tierB = getTeamPowerTier(opponent);
  const eff = getCrossTierEffectivePower(team);
  if (tierA === tierB) {
    return { team, attrScale: 1, effectivePower: eff };
  }

  // Cross-tier Exhibition scaling: map Effective Power (40..99) to Retro Bowl 1..10 engine ratings
  const targetEngineRating = Math.max(1, Math.min(10, (eff - 35) / 6.4));
  const rawAvg = Math.max(1, (team.offense + team.defense) / 2);
  const offBias = Math.max(-1.2, Math.min(1.2, team.offense - rawAvg));
  const defBias = Math.max(-1.2, Math.min(1.2, team.defense - rawAvg));
  const scaledOff = Math.max(1, Math.min(10, Math.round(targetEngineRating + offBias * 0.5)));
  const scaledDef = Math.max(1, Math.min(10, Math.round(targetEngineRating + defBias * 0.5)));
  const attrScale = Math.max(0.22, Math.min(1.4, targetEngineRating / rawAvg));

  return {
    team: {
      ...team,
      offense: scaledOff,
      defense: scaledDef,
    },
    attrScale,
    effectivePower: eff,
  };
}

function buildBridgeRosterSlots(params: {
  playerFirstName: string;
  playerLastName: string;
  gmPos: number;
  speed: number;
  strength: number;
  skill: number;
  stamina: number;
  teamOffense: number;
  teamDefense: number;
  teamId?: string;
  roster?: Teammate[];
  attrScale?: number;
}): BridgeRosterSlot[] {
  const scale = params.attrScale ?? 1;
  const minClamp = scale < 0.9 ? 1 : 4;
  const offBase = Math.max(minClamp, Math.min(10, Math.round(params.teamOffense || 6)));
  const defBase = Math.max(minClamp, Math.min(10, Math.round(params.teamDefense || 6)));

  const candidatePool: Array<{
    gmPos: number;
    firstName: string;
    lastName: string;
    speed: number;
    strength: number;
    skill: number;
    stamina: number;
    rating: number;
    used?: boolean;
  }> = [];

  if (params.teamId) {
    const customPlayers = getCustomPlayersForTeam(params.teamId);
    for (const cp of customPlayers) {
      const parts = String(cp.name || '').trim().split(/\s+/);
      const firstName = parts[0] || 'Player';
      const lastName = parts.slice(1).join(' ') || parts[0] || 'Star';
      const defaultAttr = Math.max(4, Math.min(10, Math.round((cp.rating || 3.5) * 2)));
      candidatePool.push({
        gmPos: mapPositionToGm(cp.position),
        firstName,
        lastName,
        speed: Math.max(1, Math.min(10, Math.round((cp.attributes?.speed ?? defaultAttr) * scale))),
        strength: Math.max(1, Math.min(10, Math.round((cp.attributes?.strength ?? defaultAttr) * scale))),
        skill: Math.max(1, Math.min(10, Math.round((cp.attributes?.skill ?? defaultAttr) * scale))),
        stamina: Math.max(1, Math.min(10, Math.round((cp.attributes?.stamina ?? 8) * scale))),
        rating: (Number(cp.rating) || 4) + 100, // Custom created players prioritize starting slot
      });
    }
  }

  if (Array.isArray(params.roster) && params.roster.length > 0) {
    for (const tm of params.roster) {
      const parts = String(tm.name || '').trim().split(/\s+/);
      const firstName = parts[0] || 'Player';
      const lastName = parts.slice(1).join(' ') || parts[0] || 'One';
      candidatePool.push({
        gmPos: mapPositionToGm(tm.position),
        firstName,
        lastName,
        speed: Math.max(1, Math.min(10, Math.round((tm.attributes?.speed ?? offBase) * scale))),
        strength: Math.max(1, Math.min(10, Math.round((tm.attributes?.strength ?? offBase) * scale))),
        skill: Math.max(1, Math.min(10, Math.round((tm.attributes?.skill ?? offBase) * scale))),
        stamina: Math.max(1, Math.min(10, Math.round((tm.attributes?.stamina ?? 7) * scale))),
        rating: Number(tm.rating) || 3,
      });
    }
  } else if (params.teamId && Array.isArray(REAL_ROSTERS_BY_TEAM[params.teamId])) {
    for (const rp of REAL_ROSTERS_BY_TEAM[params.teamId]) {
      if (rp.f === 'TBD' && rp.l === 'TBD') continue;
      candidatePool.push({
        gmPos: mapPositionToGm(rp.p as Position),
        firstName: rp.f,
        lastName: rp.l,
        speed: Math.max(1, Math.min(10, Math.round((rp.sp || offBase) * scale))),
        strength: Math.max(1, Math.min(10, Math.round((rp.st || offBase) * scale))),
        skill: Math.max(1, Math.min(10, Math.round((rp.s || offBase) * scale))),
        stamina: Math.max(1, Math.min(10, Math.round((rp.stm || 7) * scale))),
        rating: Number(rp.r) || 3,
      });
    }
  }

  // Sort best players first so starters fill the 11 active Retro Bowl slots
  candidatePool.sort((a, b) => b.rating - a.rating);

  const fallbackFirsts = ['Marcus', 'Jalen', 'Devon', 'Caleb', 'Trey', 'Malik', 'Cole', 'Darius', 'Austin', 'Brandon', 'Connor'];
  const fallbackLasts = ['Hayes', 'Brooks', 'Turner', 'Carter', 'Mitchell', 'Parker', 'Reed', 'Bennett', 'Price', 'Foster', 'Grant'];
  const seedHash = (params.teamId || params.playerLastName || 'RBL')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const slotTemplates: Array<{ gmPos: number; firstName: string; lastName: string; off: boolean }> = [
    { gmPos: 1, firstName: fallbackFirsts[(seedHash + 0) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 0) % fallbackLasts.length], off: true },
    { gmPos: 2, firstName: fallbackFirsts[(seedHash + 1) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 1) % fallbackLasts.length], off: true },
    { gmPos: 3, firstName: fallbackFirsts[(seedHash + 2) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 2) % fallbackLasts.length], off: true },
    { gmPos: 4, firstName: fallbackFirsts[(seedHash + 3) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 3) % fallbackLasts.length], off: true },
    { gmPos: 4, firstName: fallbackFirsts[(seedHash + 4) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 4) % fallbackLasts.length], off: true },
    { gmPos: 5, firstName: fallbackFirsts[(seedHash + 5) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 5) % fallbackLasts.length], off: true },
    { gmPos: 6, firstName: fallbackFirsts[(seedHash + 6) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 6) % fallbackLasts.length], off: false },
    { gmPos: 7, firstName: fallbackFirsts[(seedHash + 7) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 7) % fallbackLasts.length], off: false },
    { gmPos: 8, firstName: fallbackFirsts[(seedHash + 8) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 8) % fallbackLasts.length], off: false },
    { gmPos: 9, firstName: fallbackFirsts[(seedHash + 9) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 9) % fallbackLasts.length], off: false },
    { gmPos: 10, firstName: fallbackFirsts[(seedHash + 10) % fallbackFirsts.length], lastName: fallbackLasts[(seedHash + 10) % fallbackLasts.length], off: true },
  ];

  let replaced = false;
  return slotTemplates.map((slot) => {
    const targetMatch =
      !replaced &&
      (slot.gmPos === params.gmPos ||
        (params.gmPos === 11 && slot.gmPos === 10) ||
        (params.gmPos === 8 && slot.gmPos === 9));
    if (targetMatch) {
      replaced = true;
      return {
        firstName: params.playerFirstName || slot.firstName,
        lastName: params.playerLastName || slot.lastName,
        gmPos: params.gmPos,
        speed: Math.max(1, Math.min(10, Math.round(params.speed))),
        strength: Math.max(1, Math.min(10, Math.round(params.strength))),
        skill: Math.max(1, Math.min(10, Math.round(params.skill))),
        stamina: Math.max(1, Math.min(10, Math.round(params.stamina))),
        isUser: true,
      };
    }

    const matchCandidate = candidatePool.find(
      (c) =>
        !c.used &&
        c.firstName !== 'TBD' &&
        c.lastName !== 'TBD' &&
        (c.gmPos === slot.gmPos || (slot.gmPos === 9 && c.gmPos === 8))
    );
    if (matchCandidate) {
      matchCandidate.used = true;
      return {
        firstName: matchCandidate.firstName,
        lastName: matchCandidate.lastName,
        gmPos: slot.gmPos,
        speed: matchCandidate.speed,
        strength: matchCandidate.strength,
        skill: matchCandidate.skill,
        stamina: matchCandidate.stamina,
        isUser: false,
      };
    }

    const base = slot.off ? offBase : defBase;
    return {
      firstName: slot.firstName,
      lastName: slot.lastName,
      gmPos: slot.gmPos,
      speed: base,
      strength: base,
      skill: base,
      stamina: Math.max(5, base),
      isUser: false,
    };
  });
}

export function prepareRetroBowlCareerMatch(
  save: CareerSave,
  game: ScheduleGame,
  garbageTimeOpts?: { awayScore: number; homeScore: number; clockSeconds?: number }
): { config: BridgeConfigPayload; snapshot: RetroBowlSaveSnapshot } {
  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const myTeam = getTeamByIdForEra(save.teamId, era, save.selectedState);
  const oppTeam = getTeamByIdForEra(game.opponentId, era, myTeam.state || save.selectedState);
  const teams32 = buildLeague32Teams(myTeam, oppTeam, era, myTeam.state || save.selectedState, false, false);
  const uniformsDefaultTxt = buildRetroBowlUniformsTxt(teams32);
  const teamsTxt = buildRetroBowlTeamsTxt(teams32, save.uniformChoice);

  const qbMode = save.player.position === 'QB' ? 1 : 0;
  const gmPos = mapPositionToGm(save.player.position);
  const difficulty = mapDifficultyToGm(save.difficulty);
  const matchLength = mapQuarterLengthToGm(save.quarterLength);
  const isDome = (game.isHome ? myTeam.roof : oppTeam.roof) === 1;
  const weatherType = mapWeatherToGm(game.weather, isDome);

  const awayTeamObj = game.isHome ? oppTeam : myTeam;
  const homeTeamObj = game.isHome ? myTeam : oppTeam;
  const awayKit = game.isHome ? oppTeam.uniforms.away : myTeam.uniforms[save.uniformChoice];
  const homeKit = game.isHome ? myTeam.uniforms[save.uniformChoice] : oppTeam.uniforms.home;

  const diffProfile = getDifficultyProfile(save.difficulty);
  const unlockedSet = new Set(save.player.unlockedBadges ?? []);
  const equippedList = (save.player.equippedBadges ?? []).filter((b) => unlockedSet.has(b));
  const activeBadges =
    equippedList.length > 0
      ? equippedList
      : save.player.unlockedBadges && save.player.unlockedBadges.length > 0
        ? save.player.unlockedBadges.slice(0, 3)
        : getBadgeIdsForPlayer(
            save.player.position,
            save.player.level,
            save.player.attributes as unknown as Record<string, number>
          );

  const isNeutralSite = isNeutralSiteMatchLabel(game.playoffRoundName, Boolean(game.isPlayoff));
  const collegeTheme = homeTeamObj.era === 'COLLEGE'
    ? resolveCollegeSpecialField(homeTeamObj, isNeutralSite, game.playoffRoundName)
    : {};
  const useUserCustomField = Boolean(save.customField) && Boolean(game.isHome) && !isNeutralSite;
  const mergedCustomField: CustomFieldConfig | undefined = useUserCustomField && save.customField
    ? {
        ...save.customField,
        turfPrimary:
          save.customField.turfPrimary === '#2f8236' && collegeTheme.turfPrimary
            ? collegeTheme.turfPrimary
            : save.customField.turfPrimary,
        turfSecondary:
          save.customField.turfSecondary === '#29722f' && collegeTheme.turfSecondary
            ? collegeTheme.turfSecondary
            : save.customField.turfSecondary,
        endzoneBg:
          save.customField.endzoneBg || collegeTheme.endzoneBg || homeTeamObj.uniforms.endzone || homeKit.shirt,
      }
    : isNeutralSite
      ? {
          ...(save.customField || ({} as CustomFieldConfig)),
          turfPrimary: '#2f8236',
          turfSecondary: '#29722f',
          endzoneBg: homeTeamObj.uniforms.endzone || homeKit.shirt,
          endzoneText: (homeTeamObj.endzoneText || homeTeamObj.mascot || homeTeamObj.name).toUpperCase().slice(0, 14),
          commemorativeStamp:
            era === 'NFL'
              ? 'SUPER_BOWL'
              : era === 'COLLEGE'
                ? 'CFP'
                : 'STATE_FINALS',
        }
      : undefined;
  const awaySplitEz = getSplitEndzoneTexts(awayTeamObj);
  const homeSplitEz = getSplitEndzoneTexts(homeTeamObj);
  const awayEzWord = awaySplitEz.right;
  const homeEzWord = homeSplitEz.right;

  const config: BridgeConfigPayload = {
    era,
    myTeamId: myTeam.id,
    myTeamName: myTeam.name,
    myShortName: toGmTla(myTeam.shortName),
    oppTeamId: oppTeam.id,
    oppTeamName: oppTeam.name,
    oppShortName: toGmTla(oppTeam.shortName),
    isHome: Boolean(game.isHome),
    uniformChoice: save.uniformChoice,
    weatherType,
    position: save.player.position,
    gmPos,
    qbMode,
    difficulty: diffProfile.rbDifficultyLevel,
    matchLength,
    quarterMinutes: save.quarterLength,
    playClockSeconds: save.playClockSeconds ?? 20,
    playerFirstName: save.player.firstName,
    playerLastName: save.player.lastName,
    playerJersey: save.player.jersey,
    playerSkinTone: save.player.skinTone,
    playerAttributes: {
      speed: save.player.attributes.speed,
      strength: save.player.attributes.strength,
      skill: save.player.attributes.skill,
      stamina: save.player.attributes.stamina,
      footballIq: save.player.attributes.footballIq ?? 5,
      clutch: save.player.attributes.clutch ?? 5,
    },
    starRating: save.player.starRating,
    customField: mergedCustomField,
    awayKit,
    homeKit,
    awayEndzoneHex: resolveTeamColors(awayTeamObj).endzoneColor,
    homeEndzoneHex:
      mergedCustomField?.endzoneBg ||
      collegeTheme.endzoneBg ||
      resolveTeamColors(homeTeamObj).endzoneColor,
    awayEndzoneSecondaryHex:
      awayKit.stripe && awayKit.stripe !== resolveTeamColors(awayTeamObj).endzoneColor
        ? awayKit.stripe
        : resolveTeamColors(awayTeamObj).secondaryColor,
    homeEndzoneSecondaryHex:
      mergedCustomField?.endzoneBorderColor ||
      collegeTheme.endzoneBorderColor ||
      (homeKit.stripe && homeKit.stripe !== resolveTeamColors(homeTeamObj).endzoneColor
        ? homeKit.stripe
        : resolveTeamColors(homeTeamObj).secondaryColor),
    awayEndzoneText: awayEzWord,
    homeEndzoneText: homeEzWord,
    awayEndzoneLeftText: awaySplitEz.left,
    awayEndzoneRightText: awaySplitEz.right,
    homeEndzoneLeftText: homeSplitEz.left,
    homeEndzoneRightText: homeSplitEz.right,
    homeConference: homeTeamObj.conference,
    awayConference: awayTeamObj.conference,
    homeSubdivision: homeTeamObj.subdivision,
    homeMascot: homeTeamObj.mascot,
    awayMascot: awayTeamObj.mascot,
    homeTurfPrimary: mergedCustomField?.turfPrimary || collegeTheme.turfPrimary || '#2f8236',
    homeTurfSecondary: mergedCustomField?.turfSecondary || collegeTheme.turfSecondary || '#29722f',
    endzonePattern: collegeTheme.endzonePattern || 'SOLID',
    isNeutralSite,
    eventLogoUrl: collegeTheme.eventLogoUrl,
    matchTitle: game.playoffRoundName,
    awayShortName: toGmTla(awayTeamObj.shortName),
    homeShortName: toGmTla(homeTeamObj.shortName),
    homeLogoUrl: buildPixelCrestDataUrl(homeTeamObj),
    awayLogoUrl: buildPixelCrestDataUrl(awayTeamObj),
    homeHasRealLogo: Boolean(resolveNormalizedTeamLogoUrl(homeTeamObj)),
    awayHasRealLogo: Boolean(resolveNormalizedTeamLogoUrl(awayTeamObj)),
    musicEnabled: save.musicEnabled ?? true,
    sfxEnabled: save.sfxEnabled ?? true,
    camZoom: save.camZoom === 'NORMAL' ? false : (save.camZoom ?? true) ? true : false,
    rosterSlots: buildBridgeRosterSlots({
      playerFirstName: save.player.firstName,
      playerLastName: save.player.lastName,
      gmPos,
      speed: save.player.attributes.speed,
      strength: save.player.attributes.strength,
      skill: save.player.attributes.skill,
      stamina: save.player.attributes.stamina,
      teamOffense: myTeam.offense,
      teamDefense: myTeam.defense,
      teamId: myTeam.id,
      roster: save.roster,
    }),
    opponentTendencies: {
      runRate: Math.max(0.2, Math.min(0.65, 0.35 + (oppTeam.offense - oppTeam.defense) * 0.02)),
      passAggression: Math.max(0.25, Math.min(0.85, oppTeam.offense / 10)),
      defAggression: Math.max(0.25, Math.min(0.85, oppTeam.defense / 10)),
    },
    controlMode: (save.careerMode ?? 'PLAYER') === 'COACH' ? 'TEAM_USER' : 'PLAYER_LOCK',
    playBothSides: (save.careerMode ?? 'PLAYER') === 'COACH',
    manualRbControl: (save.careerMode ?? 'PLAYER') === 'COACH' || save.player.position === 'RB',
    evenTeams: false,
    replaysMode: save.replaysMode ?? 'BIG_PLAYS',
    practiceMode: 0,
    activeBadges,
    awayEra: awayTeamObj.era,
    homeEra: homeTeamObj.era,
    difficultyProfile: diffProfile,
    careerMode: save.careerMode ?? 'PLAYER',
    activeOffensivePlay: (() => {
      if ((save.careerMode ?? 'PLAYER') !== 'COACH') return undefined;
      const activeId = save.customPlaybook?.activeOffenseId;
      if (!activeId || activeId === 'stock_sb_slant_corner') return undefined;
      const selectedOff = save.customPlaybook?.offensive?.find((p) => p.id === activeId);
      return selectedOff ? serializeOffensivePlayForEngine(selectedOff) : undefined;
    })(),
    activeDefensivePlay:
      save.customPlaybook?.defensive?.find(
        (p) => p.id === save.customPlaybook?.activeDefenseId
      ) ?? save.customPlaybook?.defensive?.[0],
    timeOfDay: (() => {
      const pref = save.timeOfDayPreference;
      if (pref === 'DAY' || pref === 'SUNSET' || pref === 'NIGHT') return pref;
      if (game.isPlayoff) return 'NIGHT';
      if (era === 'HIGH_SCHOOL') {
        return game.week % 4 === 0 ? 'SUNSET' : 'NIGHT';
      }
      if (game.week % 3 === 0) return 'NIGHT';
      if (game.week % 2 === 0) return 'SUNSET';
      return 'DAY';
    })(),
    stadiumPulse: game.isHome
      ? 15
      : Math.max(
          25,
          Math.min(
            100,
            Math.round(
              oppTeam.defense * 6 +
                (game.isPlayoff ? 32 : oppTeam.conference === myTeam.conference ? 18 : 8)
            )
          )
        ),
    duoChemistryBoost: (() => {
      const entries = Object.values(save.duoChemistry ?? {});
      if (entries.length === 0) return 0;
      const topScore = entries.reduce((mx, e) => Math.max(mx, e.score), 0);
      if (topScore >= 85) return 0.12;
      if (topScore >= 60) return 0.08;
      if (topScore >= 35) return 0.04;
      return 0;
    })(),
    rawWeather: game.weather,
    autoLaunchMatch: true,
    startInQ4GarbageTime: Boolean(garbageTimeOpts),
    garbageTimeClockSec: garbageTimeOpts?.clockSeconds ?? 135,
    garbageAwayScore: garbageTimeOpts?.awayScore,
    garbageHomeScore: garbageTimeOpts?.homeScore,
    teamsTxt,
    uniformsDefaultTxt,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(GM_CUSTOM_UNIFORMS_KEY, uniformsDefaultTxt);
    localStorage.setItem(RB_BRIDGE_CONFIG_KEY, JSON.stringify(config));

    const existingIni = localStorage.getItem(GM_SAVE_INI_KEY) ?? '';
    // Never write qb_mode=1 into savedata.ini pre-boot because startup deletes the save if qb_mode==1.
    const patchedIni = updateGmIniKeys(existingIni, {
      qb_mode: 0,
      intro: '0',
      gamestarts: '2',
      myteam_id: '0',
      op_difficulty: difficulty,
      op_matchlength: matchLength,
      fname: save.player.firstName,
      lname: save.player.lastName,
      fname_coach: save.coaches.hc.name.split(' ')[0] || 'Coach',
      lname_coach: save.coaches.hc.name.split(' ').slice(1).join(' ') || 'Retro',
    });
    localStorage.setItem(GM_SAVE_INI_KEY, patchedIni);
  } catch {
    // Ignore storage issues
  }

  return {
    config,
    snapshot: snapshotRetroBowlSavedata(),
  };
}

export function prepareRetroBowlExhibitionMatch(params: {
  teamAId: string;
  teamBId: string;
  position: Position;
  quarterLength: QuarterMinutes;
  playClockSeconds?: PlayClockSeconds;
  difficulty?: CareerSave['difficulty'];
  isHome?: boolean;
  uniformChoice?: 'home' | 'away' | 'alt';
  weatherType?: 0 | 1 | 2;
  customField?: CustomFieldConfig;
  playerJersey?: number;
  controlMode?: 'PLAYER_LOCK' | 'TEAM_USER' | 'HUMAN_VS_HUMAN' | 'CPU_VS_CPU';
  playBothSides?: boolean;
  evenTeams?: boolean;
  customRatingsA?: { offense: number; defense: number };
  customRatingsB?: { offense: number; defense: number };
  onFieldRules?: BridgeConfigPayload['onFieldRules'];
  replaysMode?: 'OFF' | 'BIG_PLAYS' | 'ALL';
  onlineRole?: 'HOST' | 'GUEST';
  opponentTendencies?: {
    runRate: number;
    passAggression: number;
    defAggression: number;
  };
}): { config: BridgeConfigPayload; snapshot: RetroBowlSaveSnapshot } {
  const rawTeamA = getTeamById(params.teamAId);
  const rawTeamB = getTeamById(params.teamBId);
  const evenTeams = Boolean(params.evenTeams);
  const scaledA = applyCrossTierTeamScaling(rawTeamA, rawTeamB, evenTeams, params.customRatingsA);
  const scaledB = applyCrossTierTeamScaling(rawTeamB, rawTeamA, evenTeams, params.customRatingsB);
  const teamA = scaledA.team;
  const teamB = scaledB.team;
  const era = teamA.era;
  const uni = params.uniformChoice ?? 'home';
  const isHome = params.isHome ?? true;
  const preservePair = Boolean(params.customRatingsA || params.customRatingsB);
  const teams32 = buildLeague32Teams(teamA, teamB, era, undefined, evenTeams, true, preservePair);
  const uniformsDefaultTxt = buildRetroBowlUniformsTxt(teams32);
  const teamsTxt = buildRetroBowlTeamsTxt(teams32, uni);
  const gmPos = mapPositionToGm(params.position);
  const diffProfile = getDifficultyProfile(params.difficulty ?? 'Dynamic');
  const difficulty = diffProfile.rbDifficultyLevel;
  const matchLength = mapQuarterLengthToGm(params.quarterLength);

  const awayTeamObj = isHome ? teamB : teamA;
  const homeTeamObj = isHome ? teamA : teamB;
  const awayKit = isHome ? teamB.uniforms.away : teamA.uniforms[uni];
  const homeKit = isHome ? teamA.uniforms[uni] : teamB.uniforms.home;

  const isCrossTier = !evenTeams && getTeamPowerTier(rawTeamA) !== getTeamPowerTier(rawTeamB);
  const baseAttrVal = evenTeams
    ? 8
    : isCrossTier
      ? Math.max(1, Math.min(10, Math.round((teamA.offense + teamA.defense) / 2)))
      : Math.max(5, Math.min(9, Math.round(teamA.offense)));
  const playerAttrs = {
    speed: baseAttrVal,
    strength: baseAttrVal,
    skill: isCrossTier ? baseAttrVal : Math.max(6, baseAttrVal),
    stamina: isCrossTier ? Math.max(2, Math.min(10, Math.round(8 * scaledA.attrScale))) : 8,
    footballIq: isCrossTier ? Math.max(2, Math.min(10, Math.round(7 * scaledA.attrScale))) : 7,
    clutch: isCrossTier ? Math.max(2, Math.min(10, Math.round(7 * scaledA.attrScale))) : 7,
  };
  const activeBadges = getBadgeIdsForPlayer(params.position, 4, playerAttrs);

  const controlMode = params.controlMode ?? 'TEAM_USER';
  const playBothSides = params.playBothSides ?? controlMode !== 'PLAYER_LOCK';

  const exCollegeTheme = homeTeamObj.era === 'COLLEGE'
    ? resolveCollegeSpecialField(homeTeamObj, false)
    : {};
  const exCustomField: CustomFieldConfig | undefined = params.customField
    ? {
        ...params.customField,
        turfPrimary:
          params.customField.turfPrimary === '#2f8236' && exCollegeTheme.turfPrimary
            ? exCollegeTheme.turfPrimary
            : params.customField.turfPrimary,
        turfSecondary:
          params.customField.turfSecondary === '#29722f' && exCollegeTheme.turfSecondary
            ? exCollegeTheme.turfSecondary
            : params.customField.turfSecondary,
      }
    : undefined;

  const config: BridgeConfigPayload = {
    era,
    myTeamId: teamA.id,
    myTeamName: teamA.name,
    myShortName: toGmTla(teamA.shortName),
    oppTeamId: teamB.id,
    oppTeamName: teamB.name,
    oppShortName: toGmTla(teamB.shortName),
    isHome,
    uniformChoice: uni,
    weatherType: params.weatherType ?? 0,
    position: params.position,
    gmPos,
    qbMode: controlMode === 'PLAYER_LOCK' && params.position === 'QB' ? 1 : 0,
    difficulty,
    matchLength,
    quarterMinutes: params.quarterLength,
    playClockSeconds: params.playClockSeconds ?? 20,
    playerFirstName: 'Player',
    playerLastName: 'One',
    playerJersey: params.playerJersey ?? 1,
    playerSkinTone: '#e0ac82',
    playerAttributes: playerAttrs,
    starRating: 4.0,
    customField: exCustomField,
    awayKit,
    homeKit,
    awayEndzoneHex: resolveTeamColors(awayTeamObj).endzoneColor,
    homeEndzoneHex:
      exCustomField?.endzoneBg ||
      exCollegeTheme.endzoneBg ||
      resolveTeamColors(homeTeamObj).endzoneColor,
    awayEndzoneSecondaryHex:
      awayKit.stripe && awayKit.stripe !== resolveTeamColors(awayTeamObj).endzoneColor
        ? awayKit.stripe
        : resolveTeamColors(awayTeamObj).secondaryColor,
    homeEndzoneSecondaryHex:
      exCustomField?.endzoneBorderColor ||
      exCollegeTheme.endzoneBorderColor ||
      (homeKit.stripe && homeKit.stripe !== resolveTeamColors(homeTeamObj).endzoneColor
        ? homeKit.stripe
        : resolveTeamColors(homeTeamObj).secondaryColor),
    awayEndzoneText: getSplitEndzoneTexts(awayTeamObj).right,
    homeEndzoneText: getSplitEndzoneTexts(homeTeamObj).right,
    awayEndzoneLeftText: getSplitEndzoneTexts(awayTeamObj).left,
    awayEndzoneRightText: getSplitEndzoneTexts(awayTeamObj).right,
    homeEndzoneLeftText: getSplitEndzoneTexts(homeTeamObj).left,
    homeEndzoneRightText: getSplitEndzoneTexts(homeTeamObj).right,
    homeConference: homeTeamObj.conference,
    awayConference: awayTeamObj.conference,
    homeSubdivision: homeTeamObj.subdivision,
    homeMascot: homeTeamObj.mascot,
    awayMascot: awayTeamObj.mascot,
    homeTurfPrimary: exCustomField?.turfPrimary || exCollegeTheme.turfPrimary || '#2f8236',
    homeTurfSecondary: exCustomField?.turfSecondary || exCollegeTheme.turfSecondary || '#29722f',
    endzonePattern: exCollegeTheme.endzonePattern || 'SOLID',
    isNeutralSite: false,
    eventLogoUrl: exCollegeTheme.eventLogoUrl,
    awayShortName: toGmTla(awayTeamObj.shortName),
    homeShortName: toGmTla(homeTeamObj.shortName),
    homeLogoUrl: buildPixelCrestDataUrl(homeTeamObj),
    awayLogoUrl: buildPixelCrestDataUrl(awayTeamObj),
    homeHasRealLogo: Boolean(resolveNormalizedTeamLogoUrl(homeTeamObj)),
    awayHasRealLogo: Boolean(resolveNormalizedTeamLogoUrl(awayTeamObj)),
    musicEnabled: true,
    sfxEnabled: true,
    camZoom: true,
    rosterSlots: buildBridgeRosterSlots({
      playerFirstName: 'Player',
      playerLastName: 'One',
      gmPos,
      speed: playerAttrs.speed,
      strength: playerAttrs.strength,
      skill: playerAttrs.skill,
      stamina: playerAttrs.stamina,
      teamOffense: teamA.offense,
      teamDefense: teamA.defense,
      teamId: teamA.id,
      attrScale: scaledA.attrScale,
    }),
    opponentTendencies: params.opponentTendencies ?? {
      runRate: 0.38,
      passAggression: Math.max(0.22, Math.min(0.95, teamB.offense / 10)),
      defAggression: Math.max(0.22, Math.min(0.95, teamB.defense / 10)),
    },
    controlMode,
    playBothSides,
    evenTeams,
    awayOffense: Math.max(1, Math.min(10, Math.round(awayTeamObj.offense))),
    awayDefense: Math.max(1, Math.min(10, Math.round(awayTeamObj.defense))),
    homeOffense: Math.max(1, Math.min(10, Math.round(homeTeamObj.offense))),
    homeDefense: Math.max(1, Math.min(10, Math.round(homeTeamObj.defense))),
    onFieldRules: params.onFieldRules,
    replaysMode: params.replaysMode ?? 'BIG_PLAYS',
    practiceMode: 0,
    activeBadges,
    awayEra: awayTeamObj.era,
    homeEra: homeTeamObj.era,
    difficultyProfile: diffProfile,
    onlineRole: params.onlineRole,
    autoLaunchMatch: true,
    teamsTxt,
    uniformsDefaultTxt,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(GM_CUSTOM_UNIFORMS_KEY, uniformsDefaultTxt);
    localStorage.setItem(RB_BRIDGE_CONFIG_KEY, JSON.stringify(config));
    const existingIni = localStorage.getItem(GM_SAVE_INI_KEY) ?? '';
    const patchedIni = updateGmIniKeys(existingIni, {
      qb_mode: 0,
      intro: '0',
      gamestarts: '2',
      myteam_id: '0',
      op_difficulty: difficulty,
      op_matchlength: matchLength,
      fname: 'Player',
      lname: 'One',
    });
    localStorage.setItem(GM_SAVE_INI_KEY, patchedIni);
  } catch {
    // Ignore storage errors
  }

  return {
    config,
    snapshot: snapshotRetroBowlSavedata(),
  };
}

export function prepareRetroBowlPracticeDrill(params: {
  teamId: string;
  position: Position;
  drillType: 1 | 2 | 3 | 4;
  practiceSequence?: 'ALL' | 'PASS' | 'RUSH' | 'KICK' | 'TWO_MIN';
  customField?: CustomFieldConfig;
  uniformChoice?: 'home' | 'away' | 'alt';
  playerFirstName?: string;
  playerLastName?: string;
  playerJersey?: number;
  playerSkinTone?: string;
  playerAttributes?: BridgeConfigPayload['playerAttributes'];
  musicEnabled?: boolean;
  sfxEnabled?: boolean;
  camZoom?: boolean;
}): { config: BridgeConfigPayload; snapshot: RetroBowlSaveSnapshot } {
  const myTeam = getTeamById(params.teamId);
  const oppPool = getTeamsForEra(myTeam.era, myTeam.state);
  const oppTeam = oppPool.find((t) => t.id !== myTeam.id) ?? myTeam;
  const uni = params.uniformChoice ?? 'home';
  const teams32 = buildLeague32Teams(myTeam, oppTeam, myTeam.era, myTeam.state);
  const uniformsDefaultTxt = buildRetroBowlUniformsTxt(teams32);
  const teamsTxt = buildRetroBowlTeamsTxt(teams32, uni);
  const gmPos = mapPositionToGm(params.position);
  const attrs = params.playerAttributes ?? {
    speed: 7,
    strength: 7,
    skill: 7,
    stamina: 8,
    footballIq: 7,
    clutch: 7,
  };
  const myKit = myTeam.uniforms[uni];
  const oppKit = oppTeam.uniforms.away;
  const isTwoMin = params.drillType === 4 || params.practiceSequence === 'TWO_MIN';

  const config: BridgeConfigPayload = {
    era: myTeam.era,
    myTeamId: myTeam.id,
    myTeamName: myTeam.name,
    myShortName: toGmTla(myTeam.shortName),
    oppTeamId: oppTeam.id,
    oppTeamName: oppTeam.name,
    oppShortName: toGmTla(oppTeam.shortName),
    isHome: true,
    uniformChoice: uni,
    weatherType: 0,
    position: params.position,
    gmPos,
    qbMode: 0,
    difficulty: 2,
    matchLength: isTwoMin ? 0 : 1,
    quarterMinutes: isTwoMin ? 2 : undefined,
    playClockSeconds: isTwoMin ? 25 : undefined,
    playerFirstName: params.playerFirstName || 'Player',
    playerLastName: params.playerLastName || 'One',
    playerJersey: params.playerJersey ?? 1,
    playerSkinTone: params.playerSkinTone || '#f5d0b5',
    playerAttributes: attrs,
    starRating: 4.0,
    customField: params.customField,
    awayKit: oppKit,
    homeKit: myKit,
    awayEndzoneHex: resolveTeamColors(oppTeam).endzoneColor,
    homeEndzoneHex: params.customField?.endzoneBg || resolveTeamColors(myTeam).endzoneColor,
    awayEndzoneSecondaryHex: resolveTeamColors(oppTeam).secondaryColor,
    homeEndzoneSecondaryHex: params.customField?.endzoneBorderColor || resolveTeamColors(myTeam).secondaryColor,
    awayEndzoneText: getSplitEndzoneTexts(oppTeam).right,
    homeEndzoneText: getSplitEndzoneTexts(myTeam).right,
    awayEndzoneLeftText: getSplitEndzoneTexts(oppTeam).left,
    awayEndzoneRightText: getSplitEndzoneTexts(oppTeam).right,
    homeEndzoneLeftText: getSplitEndzoneTexts(myTeam).left,
    homeEndzoneRightText: getSplitEndzoneTexts(myTeam).right,
    homeConference: myTeam.conference,
    awayConference: oppTeam.conference,
    homeSubdivision: myTeam.subdivision,
    awayEra: oppTeam.era,
    homeEra: myTeam.era,
    homeTurfPrimary: params.customField?.turfPrimary || '#2f8236',
    homeTurfSecondary: params.customField?.turfSecondary || '#29722f',
    awayShortName: toGmTla(oppTeam.shortName),
    homeShortName: toGmTla(myTeam.shortName),
    homeLogoUrl: buildPixelCrestDataUrl(myTeam),
    awayLogoUrl: buildPixelCrestDataUrl(oppTeam),
    homeHasRealLogo: Boolean(resolveNormalizedTeamLogoUrl(myTeam)),
    awayHasRealLogo: Boolean(resolveNormalizedTeamLogoUrl(oppTeam)),
    musicEnabled: params.musicEnabled ?? true,
    sfxEnabled: params.sfxEnabled ?? true,
    camZoom: params.camZoom ?? true,
    rosterSlots: buildBridgeRosterSlots({
      playerFirstName: params.playerFirstName || 'Player',
      playerLastName: params.playerLastName || 'One',
      gmPos,
      speed: attrs.speed,
      strength: attrs.strength,
      skill: attrs.skill,
      stamina: attrs.stamina,
      teamOffense: myTeam.offense,
      teamDefense: myTeam.defense,
      teamId: myTeam.id,
    }),
    controlMode: 'TEAM_USER',
    playBothSides: false,
    evenTeams: false,
    replaysMode: 'OFF',
    practiceMode: params.drillType,
    practiceSequence:
      params.practiceSequence ??
      (params.drillType === 4
        ? 'TWO_MIN'
        : params.drillType === 3
          ? 'PASS'
          : params.drillType === 2
            ? 'RUSH'
            : 'KICK'),
    activeBadges: getBadgeIdsForPlayer(params.position, 4, attrs),
    difficultyProfile: getDifficultyProfile('Medium'),
    autoLaunchMatch: true,
    teamsTxt,
    uniformsDefaultTxt,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(GM_CUSTOM_UNIFORMS_KEY, uniformsDefaultTxt);
    localStorage.setItem(RB_BRIDGE_CONFIG_KEY, JSON.stringify(config));
    const existingIni = localStorage.getItem(GM_SAVE_INI_KEY) ?? '';
    const patchedIni = updateGmIniKeys(existingIni, {
      qb_mode: 0,
      intro: '0',
      gamestarts: '2',
      myteam_id: '0',
      op_difficulty: 2,
      op_matchlength: isTwoMin ? 0 : 1,
      fname: params.playerFirstName || 'Player',
      lname: params.playerLastName || 'One',
    });
    localStorage.setItem(GM_SAVE_INI_KEY, patchedIni);
  } catch {
    // Ignore storage errors
  }

  return {
    config,
    snapshot: snapshotRetroBowlSavedata(),
  };
}

export interface LiveMatchTelemetry {
  passComp?: number;
  passAtt?: number;
  passYds?: number;
  passTd?: number;
  ints?: number;
  receptions?: number;
  targets?: number;
  recYds?: number;
  recTd?: number;
  rushAtt?: number;
  rushYds?: number;
  rushTd?: number;
  tds?: number;
  tackles?: number;
  sacks?: number;
  defInts?: number;
  blocks?: number;
  fgMade?: number;
  fgAtt?: number;
  fgLong?: number;
  xpMade?: number;
  xpAtt?: number;
  punts?: number;
  puntYds?: number;
  puntIn20?: number;
  retYds?: number;
  longestPlay?: number;
  redRouteCompletions?: number;
  redRouteInts?: number;
  ejected?: boolean;
  benchedReason?: 'PERFORMANCE' | 'BLOWOUT' | null;
  skipSyntheticFallback?: boolean;
  simRestOfGame?: boolean;
  simFraction?: number;
  preSimMyScore?: number;
  preSimOppScore?: number;
}

export function buildStatLineFromTelemetry(
  telemetry: LiveMatchTelemetry | undefined,
  gmAfter?: RetroBowlSaveSnapshot,
  position?: Position
): StatLine {
  const stats = emptyStats();
  stats.games = 1;
  const t = telemetry ?? {};
  const isFrozenNoMoreStats = Boolean(
    t.skipSyntheticFallback || t.ejected || t.benchedReason
  );

  if (isFrozenNoMoreStats) {
    // Strictly keep stats earned BEFORE ejection/benching — never merge post-exit backup/sim stats
    stats.passAtt = Math.round(t.passAtt ?? 0);
    stats.passComp = Math.round(t.passComp ?? 0);
    stats.passYards = Math.round(t.passYds ?? 0);
    stats.passTD = Math.round(t.passTd ?? 0);
    stats.interceptions = Math.round(t.ints ?? 0);
    stats.receptions = Math.round(t.receptions ?? 0);
    stats.targets = Math.round(Math.max(t.targets ?? 0, stats.receptions));
    stats.recYards = Math.round(t.recYds ?? 0);
    stats.recTD = Math.round(t.recTd ?? 0);
    stats.rushAtt = Math.round(t.rushAtt ?? 0);
    stats.rushYards = Math.round(t.rushYds ?? 0);
    stats.rushTD = Math.round(t.rushTd ?? 0);
    stats.blocks = Math.round(t.blocks ?? 0);
    stats.tackles = Math.round(t.tackles ?? 0);
    stats.sacks = Math.round(t.sacks ?? 0);
    stats.defInt = Math.round(t.defInts ?? 0);
    stats.fgAtt = Math.round(t.fgAtt ?? 0);
    stats.fgMade = Math.round(t.fgMade ?? 0);
    stats.fgLong = Math.round(t.fgLong ?? 0);
    stats.xpAtt = Math.round(t.xpAtt ?? 0);
    stats.xpMade = Math.round(t.xpMade ?? 0);
    stats.punts = Math.round(t.punts ?? 0);
    stats.puntYards = Math.round(t.puntYds ?? 0);
    stats.puntIn20 = Math.round(t.puntIn20 ?? 0);
    stats.returnYards = Math.round(t.retYds ?? 0);
    stats.longestPlay = Math.round(t.longestPlay ?? 0);
    return stats;
  }

  const gmEntries = gmAfter?.rosterEntries ?? [];
  const gmQb = gmEntries.find((r) => r.pos === 1);
  const gmRb = gmEntries.find((r) => r.pos === 2);
  const gmTe = gmEntries.find((r) => r.pos === 3);
  const gmWr = gmEntries.find((r) => r.pos === 4);
  const gmOl = gmEntries.find((r) => r.pos === 5);
  const gmDef = gmEntries.filter((r) => [6, 7, 8, 9].includes(r.pos));
  const gmK = gmEntries.find((r) => r.pos === 10 || r.pos === 11);
  const gmKr = gmEntries.find((r) => r.statReturnAttempts > 0 || r.statReturnYards > 0);

  stats.passAtt = Math.round(Math.max(t.passAtt ?? 0, gmQb?.statAttempts ?? 0));
  stats.passComp = Math.round(Math.max(t.passComp ?? 0, gmQb?.statComplete ?? 0));
  stats.passYards = Math.round(Math.max(t.passYds ?? 0, gmQb?.statYards ?? 0));
  stats.passTD = Math.round(Math.max(t.passTd ?? 0, gmQb?.statTouchdowns ?? 0));
  stats.interceptions = Math.round(Math.max(t.ints ?? 0, gmQb?.statInt ?? 0));

  const recSrc = position === 'TE' ? gmTe : position === 'WR' ? gmWr : gmWr ?? gmTe;
  stats.receptions = Math.round(Math.max(t.receptions ?? 0, recSrc?.statComplete ?? 0));
  stats.targets = Math.round(
    Math.max(t.targets ?? 0, stats.receptions, recSrc?.statAttempts ?? 0)
  );
  stats.recYards = Math.round(Math.max(t.recYds ?? 0, recSrc?.statYards ?? 0));
  stats.recTD = Math.round(Math.max(t.recTd ?? 0, recSrc?.statTouchdowns ?? 0));

  const rushSrc = position === 'QB' ? gmQb : gmRb;
  stats.rushAtt = Math.round(Math.max(t.rushAtt ?? 0, rushSrc?.statRushAttempts ?? 0));
  stats.rushYards = Math.round(Math.max(t.rushYds ?? 0, rushSrc?.statRushYards ?? 0));
  stats.rushTD = Math.round(Math.max(t.rushTd ?? 0, rushSrc?.statRushTouchdowns ?? 0));
  stats.fumbles = Math.round(gmRb?.statFumbles ?? 0);

  stats.blocks = Math.round(Math.max(t.blocks ?? 0, gmOl?.statTackles ?? 0));
  const defBest = gmDef[0];
  stats.tackles = Math.round(Math.max(t.tackles ?? 0, defBest?.statTackles ?? 0));
  stats.sacks = Math.round(Math.max(t.sacks ?? 0, defBest?.statSacks ?? 0));
  stats.defInt = Math.round(Math.max(t.defInts ?? 0, defBest?.statInt ?? 0));
  stats.forcedFumbles = Math.round(defBest?.statFumbles ?? 0);

  stats.fgAtt = Math.round(Math.max(t.fgAtt ?? 0, gmK?.statAttempts ?? 0));
  stats.fgMade = Math.round(Math.max(t.fgMade ?? 0, gmK?.statComplete ?? 0));
  stats.fgLong = Math.round(Math.max(t.fgLong ?? 0, gmK?.statLongest ?? 0));
  stats.xpAtt = Math.round(Math.max(t.xpAtt ?? 0, stats.fgAtt > 0 ? t.xpAtt ?? 0 : 0));
  stats.xpMade = Math.round(Math.max(t.xpMade ?? 0, 0));

  stats.punts = Math.round(t.punts ?? 0);
  stats.puntYards = Math.round(t.puntYds ?? 0);
  stats.puntIn20 = Math.round(t.puntIn20 ?? 0);
  stats.returnYards = Math.round(Math.max(t.retYds ?? 0, gmKr?.statReturnYards ?? 0));
  stats.longestPlay = Math.round(
    Math.max(
      t.longestPlay ?? 0,
      gmQb?.statLongest ?? 0,
      gmRb?.statRushLongest ?? 0,
      gmWr?.statLongest ?? 0,
      gmTe?.statLongest ?? 0
    )
  );
  return stats;
}

export function buildPositionStatsFromMatchScore(
  save: CareerSave,
  myScore: number,
  oppScore: number,
  gmAfter?: RetroBowlSaveSnapshot,
  telemetry?: LiveMatchTelemetry
): { stats: StatLine; gameRating: number } {
  const stats = emptyStats();
  stats.games = 1;
  const pos = save.player.position;
  const skill = save.player.attributes.skill;
  const speed = save.player.attributes.speed;
  const strength = save.player.attributes.strength;
  const iq = save.player.attributes.footballIq ?? 5;
  const clutch = save.player.attributes.clutch ?? 5;
  const tel = telemetry ?? {};

  // If ejected or benched/pulled for backup mid-game, return ONLY frozen pre-exit stats (never synthesize fake yardage!)
  if (tel.skipSyntheticFallback || tel.ejected || tel.benchedReason) {
    const frozen = buildStatLineFromTelemetry(tel, undefined, pos);
    const baseRating = tel.ejected
      ? 2
      : tel.benchedReason === 'PERFORMANCE'
        ? 3
        : Math.max(4, Math.min(8, myScore > oppScore ? 7 : 5));
    return { stats: frozen, gameRating: baseRating };
  }

  // If the player played early snaps and hit "SIM REST OF GAME" while healthy & active (not benched/ejected),
  // combine their real played snap stats with proportional simulated stats for the remaining quarters.
  if (tel.simRestOfGame && (tel.simFraction ?? 0) > 0.05) {
    const frac = Math.max(0.12, Math.min(1, Number(tel.simFraction) || 0.75));
    const played = buildStatLineFromTelemetry(tel, gmAfter, pos);
    const preMy = Math.max(0, Number(tel.preSimMyScore) || 0);
    const preOpp = Math.max(0, Number(tel.preSimOppScore) || 0);
    const simMyPts = Math.max(0, myScore - preMy);
    const simOppPts = Math.max(0, oppScore - preOpp);
    const fullSim = buildPositionStatsFromMatchScore(
      save,
      simMyPts,
      simOppPts,
      undefined,
      undefined
    );
    const s = fullSim.stats;
    const scale = (val: number) => Math.max(0, Math.round((Number(val) || 0) * frac));
    const simTdsFromPts = Math.floor(simMyPts / 7);
    const merged: StatLine = {
      ...played,
      games: 1,
      passAtt: played.passAtt + scale(s.passAtt),
      passComp: played.passComp + scale(s.passComp),
      passYards: played.passYards + scale(s.passYards),
      passTD:
        pos === 'QB'
          ? played.passTD + Math.min(simTdsFromPts, Math.max(0, Math.round((s.passTD || 0) * frac)))
          : played.passTD,
      interceptions: played.interceptions + scale(s.interceptions),
      receptions: played.receptions + scale(s.receptions),
      targets: played.targets + scale(s.targets),
      recYards: played.recYards + scale(s.recYards),
      recTD:
        pos === 'WR' || pos === 'TE' || pos === 'RB'
          ? played.recTD + Math.min(simTdsFromPts, Math.round((s.recTD || 0) * frac))
          : played.recTD,
      rushAtt: played.rushAtt + scale(s.rushAtt),
      rushYards: played.rushYards + scale(s.rushYards),
      rushTD:
        pos === 'RB' || pos === 'QB'
          ? played.rushTD + Math.min(simTdsFromPts, Math.round((s.rushTD || 0) * frac))
          : played.rushTD,
      tackles: played.tackles + scale(s.tackles),
      sacks: played.sacks + scale(s.sacks),
      defInt: played.defInt + scale(s.defInt),
      blocks: played.blocks + scale(s.blocks),
      fgMade: played.fgMade + scale(s.fgMade),
      fgAtt: played.fgAtt + scale(s.fgAtt),
      fgLong: Math.max(played.fgLong, s.fgLong),
      xpMade: played.xpMade + scale(s.xpMade),
      xpAtt: played.xpAtt + scale(s.xpAtt),
      punts: (played.punts ?? 0) + scale(s.punts ?? 0),
      puntYards: (played.puntYards ?? 0) + scale(s.puntYards ?? 0),
      puntIn20: (played.puntIn20 ?? 0) + scale(s.puntIn20 ?? 0),
      returnYards: (played.returnYards ?? 0) + scale(s.returnYards ?? 0),
      longestPlay: Math.max(played.longestPlay, s.longestPlay),
    };
    if (merged.passComp > merged.passAtt) merged.passComp = merged.passAtt;
    if (merged.receptions > merged.targets) merged.targets = merged.receptions;
    const totalYds = merged.passYards + merged.rushYards + merged.recYards;
    const totalTds = merged.passTD + merged.rushTD + merged.recTD;
    const rating = Math.max(
      1,
      Math.min(
        10,
        Math.round(
          (myScore > oppScore ? 6.8 : 5.2) +
            Math.min(2.2, totalTds * 0.65) +
            Math.min(1.0, totalYds / 220) -
            merged.interceptions * 0.8
        )
      )
    );
    return { stats: merged, gameRating: rating };
  }

  // Match Retro Bowl's actual position IDs (1=QB, 2=RB, 3=TE, 4=WR, 5=OL, 6=DL, 7=LB, 8/9=DB, 10=K, 11=P)
  const gmEntries = gmAfter?.rosterEntries ?? [];
  const gmQb = gmEntries.find((r) => r.pos === 1);
  const gmRb = gmEntries.find((r) => r.pos === 2);
  const gmTe = gmEntries.find((r) => r.pos === 3);
  const gmWr = gmEntries.find((r) => r.pos === 4);
  const gmOl = gmEntries.find((r) => r.pos === 5);
  const gmDef = gmEntries.filter((r) => [6, 7, 8, 9].includes(r.pos));
  const gmK = gmEntries.find((r) => r.pos === 10 || r.pos === 11);
  const gmKr = gmEntries.find((r) => r.statReturnAttempts > 0 || r.statReturnYards > 0);

  const estimatedTds = Math.max(1, Math.floor(myScore / 7));

  if (pos === 'QB') {
    const hasLiveQb =
      (tel.passAtt ?? 0) > 0 ||
      (tel.passYds ?? 0) > 0 ||
      (tel.rushAtt ?? 0) > 0 ||
      Boolean(gmQb && (gmQb.statYards > 0 || gmQb.statAttempts > 0 || gmQb.statRushAttempts > 0));
    if (hasLiveQb) {
      stats.passAtt = Math.round(Math.max(tel.passAtt ?? 0, gmQb?.statAttempts ?? 0));
      stats.passComp = Math.round(Math.max(tel.passComp ?? 0, gmQb?.statComplete ?? 0));
      stats.passYards = Math.round(Math.max(tel.passYds ?? 0, gmQb?.statYards ?? 0));
      stats.passTD = Math.round(Math.max(tel.passTd ?? 0, gmQb?.statTouchdowns ?? 0));
      stats.interceptions = Math.round(Math.max(tel.ints ?? 0, gmQb?.statInt ?? 0));
      stats.rushAtt = Math.round(Math.max(tel.rushAtt ?? 0, gmQb?.statRushAttempts ?? 0));
      stats.rushYards = Math.round(Math.max(tel.rushYds ?? 0, gmQb?.statRushYards ?? 0));
      stats.rushTD = Math.round(Math.max(tel.rushTd ?? 0, gmQb?.statRushTouchdowns ?? 0));
      stats.longestPlay = Math.round(
        Math.max(tel.longestPlay ?? 0, gmQb?.statLongest ?? 0, gmQb?.statRushLongest ?? 0)
      );
    } else {
      const tds = Math.max(1, Math.round(estimatedTds * 0.72));
      stats.passAtt = Math.round(22 + skill * 1.4);
      stats.passComp = Math.round(stats.passAtt * (0.58 + skill * 0.025));
      stats.passYards = Math.round(Math.max(110, myScore * 9 + skill * 10 + Math.random() * 65));
      stats.passTD = tds;
      stats.rushAtt = Math.round(3 + speed * 0.5);
      stats.rushYards = Math.round(12 + speed * 5);
      stats.longestPlay = Math.round(24 + speed * 3);
    }
  } else if (pos === 'RB') {
    const hasLiveRb =
      (tel.rushAtt ?? 0) > 0 ||
      (tel.rushYds ?? 0) > 0 ||
      (tel.receptions ?? 0) > 0 ||
      Boolean(gmRb && (gmRb.statRushYards > 0 || gmRb.statYards > 0 || gmRb.statRushAttempts > 0));
    if (hasLiveRb) {
      stats.rushAtt = Math.round(Math.max(tel.rushAtt ?? 0, gmRb?.statRushAttempts || gmRb?.statAttempts || 0));
      stats.rushYards = Math.round(Math.max(tel.rushYds ?? 0, gmRb?.statRushYards || gmRb?.statYards || 0));
      stats.rushTD = Math.round(Math.max(tel.rushTd ?? 0, gmRb?.statRushTouchdowns || gmRb?.statTouchdowns || 0));
      stats.receptions = Math.round(Math.max(tel.receptions ?? 0, gmRb?.statComplete ?? 0));
      stats.targets = Math.round(Math.max(tel.targets ?? 0, stats.receptions));
      stats.recYards = Math.round(Math.max(tel.recYds ?? 0, 0));
      stats.recTD = Math.round(Math.max(tel.recTd ?? 0, 0));
      stats.fumbles = Math.round(gmRb?.statFumbles ?? 0);
      stats.longestPlay = Math.round(
        Math.max(tel.longestPlay ?? 0, gmRb?.statRushLongest ?? 0, gmRb?.statLongest ?? 0)
      );
    } else {
      stats.rushAtt = Math.round(15 + save.player.attributes.stamina * 1.1);
      stats.rushYards = Math.round(Math.max(55, myScore * 4 + speed * 8 + strength * 4));
      stats.rushTD = Math.max(0, Math.floor(estimatedTds * 0.55));
      stats.receptions = 2 + Math.floor(skill / 3);
      stats.targets = stats.receptions + 1;
      stats.recYards = Math.round(stats.receptions * (7 + speed * 0.7));
      stats.longestPlay = Math.round(18 + speed * 4);
    }
  } else if (pos === 'WR' || pos === 'TE') {
    const src = pos === 'WR' ? gmWr : gmTe;
    const hasLiveRec =
      (tel.receptions ?? 0) > 0 ||
      (tel.targets ?? 0) > 0 ||
      (tel.recYds ?? 0) > 0 ||
      Boolean(src && (src.statYards > 0 || src.statComplete > 0 || src.statAttempts > 0));
    if (hasLiveRec) {
      stats.receptions = Math.round(Math.max(tel.receptions ?? 0, src?.statComplete ?? 0));
      stats.targets = Math.round(Math.max(tel.targets ?? 0, stats.receptions, src?.statAttempts ?? 0));
      stats.recYards = Math.round(Math.max(tel.recYds ?? 0, src?.statYards ?? 0));
      stats.recTD = Math.round(Math.max(tel.recTd ?? 0, src?.statTouchdowns ?? 0));
      stats.longestPlay = Math.round(Math.max(tel.longestPlay ?? 0, src?.statLongest ?? 0));
      if (pos === 'TE') {
        stats.blocks = Math.round(Math.max(tel.blocks ?? 0, 2));
      }
    } else {
      stats.receptions = (pos === 'WR' ? 5 : 4) + Math.floor(skill * 0.5);
      stats.targets = stats.receptions + 2;
      stats.recYards = Math.round(stats.receptions * (12 + speed * 1.1) + myScore * 1.5);
      stats.recTD = Math.max(0, Math.round(estimatedTds * 0.45));
      stats.longestPlay = Math.round(22 + speed * 3);
      if (pos === 'TE') stats.blocks = Math.round(6 + strength);
    }
  } else if (pos === 'OL') {
    stats.blocks = Math.round(Math.max(tel.blocks ?? 0, (gmOl?.statTackles ?? 0) > 0 ? gmOl!.statTackles : 14 + strength + iq));
    stats.pancakes = Math.max(1, Math.floor((strength + skill) / 3));
    stats.sacksAllowed = oppScore > myScore + 14 ? 1 : 0;
  } else if (pos === 'DL' || pos === 'LB' || pos === 'DB' || pos === 'CB' || pos === 'S') {
    const picked = gmDef[0];
    const hasLiveDef = (tel.tackles ?? 0) > 0 || (tel.sacks ?? 0) > 0 || (tel.defInts ?? 0) > 0 || Boolean(picked && picked.statTackles > 0);
    if (hasLiveDef) {
      stats.tackles = Math.round(Math.max(tel.tackles ?? 0, picked?.statTackles ?? 0));
      stats.sacks = Math.round(Math.max(tel.sacks ?? 0, picked?.statSacks ?? 0));
      stats.defInt = Math.round(Math.max(tel.defInts ?? 0, picked?.statInt ?? 0));
      stats.forcedFumbles = Math.round(picked?.statFumbles ?? 0);
      stats.tfl = Math.max(1, Math.floor(stats.tackles / 4));
      stats.passDeflections = pos === 'DB' || pos === 'CB' || pos === 'S' ? 2 : 1;
    } else {
      stats.tackles = (pos === 'LB' ? 7 : 5) + Math.floor((strength + iq) * 0.5);
      stats.tfl = pos === 'DL' || pos === 'LB' ? 1 + Math.floor(skill / 4) : 1;
      stats.sacks = pos === 'DL' ? 1 + (skill >= 7 ? 1 : 0) : pos === 'LB' && Math.random() < 0.5 ? 1 : 0;
      stats.defInt = (pos === 'DB' || pos === 'CB' || pos === 'S') && Math.random() < 0.45 + clutch * 0.03 ? 1 : 0;
      stats.passDeflections = pos === 'DB' || pos === 'CB' || pos === 'S' ? 2 : 1;
    }
  } else if (pos === 'K' || pos === 'P') {
    const hasLiveKick =
      (tel.fgAtt ?? 0) > 0 ||
      (tel.xpAtt ?? 0) > 0 ||
      (tel.punts ?? 0) > 0 ||
      Boolean(gmK && (gmK.statAttempts > 0 || gmK.statComplete > 0));
    if (hasLiveKick) {
      stats.fgAtt = Math.round(Math.max(tel.fgAtt ?? 0, gmK?.statAttempts ?? 0));
      stats.fgMade = Math.round(Math.max(tel.fgMade ?? 0, gmK?.statComplete ?? 0));
      stats.fgLong = Math.round(Math.max(tel.fgLong ?? 0, gmK?.statLongest ?? 0));
      stats.xpAtt = Math.round(Math.max(tel.xpAtt ?? 0, Math.floor(myScore / 7)));
      stats.xpMade = Math.round(Math.max(tel.xpMade ?? 0, Math.min(stats.xpAtt, Math.floor(myScore / 7))));
      stats.punts = Math.round(tel.punts ?? 0);
      stats.puntYards = Math.round(tel.puntYds ?? 0);
      stats.puntIn20 = Math.round(tel.puntIn20 ?? 0);
    } else {
      stats.fgAtt = pos === 'K' ? 2 + (myScore >= 17 ? 1 : 0) : 0;
      stats.fgMade = pos === 'K' ? Math.max(1, stats.fgAtt - (skill < 6 ? 1 : 0)) : 0;
      stats.fgLong = pos === 'K' ? Math.round(38 + skill * 2) : 0;
      stats.xpMade = Math.floor(myScore / 7);
      stats.xpAtt = stats.xpMade;
      if (pos === 'P') {
        stats.tackles = 1;
        stats.longestPlay = Math.round(44 + strength * 2);
      }
    }
  } else if (pos === 'KR' || pos === 'PR') {
    const hasLiveRet = (tel.retYds ?? 0) > 0 || Boolean(gmKr && gmKr.statReturnYards > 0);
    if (hasLiveRet) {
      stats.returnYards = Math.round(Math.max(tel.retYds ?? 0, gmKr?.statReturnYards ?? 0));
      stats.recYards = stats.returnYards;
      stats.receptions = Math.round(gmKr?.statReturnAttempts || 3);
      stats.recTD = Math.round(gmKr?.statReturnTds ?? 0);
      stats.longestPlay = Math.round(Math.max(tel.longestPlay ?? 0, gmKr?.statReturnLongest ?? 0));
    } else {
      stats.receptions = 3 + Math.floor(oppScore / 14);
      stats.targets = stats.receptions;
      stats.recYards = Math.round(stats.receptions * (20 + speed * 2));
      stats.returnYards = stats.recYards;
      stats.recTD = speed >= 8 && Math.random() < 0.25 + clutch * 0.02 ? 1 : 0;
      stats.longestPlay = Math.round(32 + speed * 4);
    }
  }

  const diff = myScore - oppScore;
  const ratingRaw =
    6.2 +
    (diff > 0 ? Math.min(2.4, diff * 0.12) : Math.max(-2.0, diff * 0.08)) +
    (clutch >= 7 && diff > 0 && diff <= 7 ? 0.9 : 0);
  const gameRating = Math.max(3, Math.min(10, Math.round(ratingRaw)));

  return { stats, gameRating };
}

export function extractMatchResultIfDetected(
  save: CareerSave,
  before: RetroBowlSaveSnapshot
): {
  detected: boolean;
  myScore: number;
  oppScore: number;
  stats: StatLine;
  gameRating: number;
} {
  const after = snapshotRetroBowlSavedata();
  const countIncreased = after.matchcount > before.matchcount;
  const fixtureAdded = after.playedFixturesCount > before.playedFixturesCount;
  const rosterMoved = after.rosterSignature !== before.rosterSignature && after.rosterEntries.length > 0;

  if (!countIncreased && !fixtureAdded && !rosterMoved) {
    return {
      detected: false,
      myScore: 0,
      oppScore: 0,
      stats: emptyStats(),
      gameRating: 7,
    };
  }

  const myScore = after.lastFixtureScore?.myScore ?? 24;
  const oppScore = after.lastFixtureScore?.oppScore ?? 17;
  const built = buildPositionStatsFromMatchScore(save, myScore, oppScore, after);
  return {
    detected: true,
    myScore,
    oppScore,
    stats: built.stats,
    gameRating: built.gameRating,
  };
}

export function getPositionObjectives(position: Position, era: string): PositionObjective[] {
  switch (position) {
    case 'QB':
      return [
        { id: 'qb_yds', label: 'Aerial Yardage', target: '220+ Pass Yds', xpBonus: 45 },
        { id: 'qb_tds', label: 'Red Zone Strike', target: '2+ Total TDs', xpBonus: 55 },
        { id: 'qb_clean', label: 'Protect The Rock', target: '0 Interceptions', xpBonus: 40 },
      ];
    case 'RB':
      return [
        { id: 'rb_yds', label: 'Ground & Pound', target: '85+ Rush Yds', xpBonus: 50 },
        { id: 'rb_td', label: 'Paydirt Punch', target: '1+ Rush TD', xpBonus: 45 },
        { id: 'rb_sec', label: 'Ball Security', target: '0 Fumbles', xpBonus: 35 },
      ];
    case 'WR':
    case 'TE':
      return [
        { id: 'rec_yds', label: 'Route Dominance', target: '80+ Rec Yds', xpBonus: 50 },
        { id: 'rec_catches', label: 'Chain Mover', target: '5+ Receptions', xpBonus: 40 },
        { id: 'rec_td', label: 'Endzone Fade', target: '1+ Rec TD', xpBonus: 50 },
      ];
    case 'OL':
      return [
        { id: 'ol_clean', label: 'Brick Wall', target: '0 Sacks Allowed', xpBonus: 55 },
        { id: 'ol_pancake', label: 'Road Grader', target: '2+ Pancake Blocks', xpBonus: 50 },
        { id: 'ol_team', label: 'Offense Rolling', target: '21+ Team Points', xpBonus: 40 },
      ];
    case 'DL':
    case 'LB':
      return [
        { id: 'def_tck', label: 'Tackle Machine', target: '6+ Tackles', xpBonus: 45 },
        { id: 'def_sack', label: 'Backfield Wreck', target: '1+ Sack / TFL', xpBonus: 55 },
        { id: 'def_hold', label: 'Lockdown Unit', target: 'Hold Opp <= 20 Pts', xpBonus: 50 },
      ];
    case 'DB':
    case 'CB':
    case 'S':
      return [
        { id: 'db_pd', label: 'No Fly Zone', target: '2+ Pass Deflections', xpBonus: 45 },
        { id: 'db_int', label: 'Ball Hawk', target: '1+ Interception', xpBonus: 65 },
        { id: 'db_tck', label: 'Open-Field Stop', target: '4+ Solo Tackles', xpBonus: 35 },
      ];
    case 'K':
      return [
        { id: 'k_fg', label: 'Ice In Veins', target: '2+ FG Made', xpBonus: 50 },
        { id: 'k_pat', label: 'Automatic', target: '100% PAT Accuracy', xpBonus: 40 },
        { id: 'k_long', label: 'Big Boot', target: '45+ Yd Field Goal', xpBonus: 55 },
      ];
    case 'P':
      return [
        { id: 'p_avg', label: 'Flip Field', target: '45+ Yd Punt Long', xpBonus: 50 },
        { id: 'p_pin', label: 'Coffin Corner', target: 'Pin Inside 20', xpBonus: 55 },
        { id: 'p_hold', label: 'Defense Aided', target: 'Win Field Position', xpBonus: 35 },
      ];
    case 'KR':
    case 'PR':
      return [
        { id: 'kr_yds', label: 'Electric Spark', target: '90+ Return Yds', xpBonus: 50 },
        { id: 'kr_big', label: 'Breakaway Burst', target: '35+ Yd Return', xpBonus: 50 },
        { id: 'kr_td', label: 'House Call', target: `Score ${position} TD (${era})`, xpBonus: 75 },
      ];
    default:
      return [];
  }
}
