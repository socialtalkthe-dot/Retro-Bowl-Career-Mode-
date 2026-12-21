import { LeagueTeam, Position, TeamUniforms, UniformSet } from '../types/career';

export interface CustomRosterPlayer {
  id: string;
  name: string;
  position: Position;
  jersey: number;
  rating: number; // 1 - 5 (supports 0.5 steps)
  age: number;
  faceUrl?: string;
  speed?: number; // 1 - 10
  strength?: number; // 1 - 10
  skill?: number; // 1 - 10
  stamina?: number; // 1 - 10
}

export interface CustomTeamRecord {
  team: LeagueTeam;
  roster: CustomRosterPlayer[];
  createdAt: number;
}

export interface CustomLeagueMatch {
  id: string;
  week: number;
  awayTeamId: string;
  homeTeamId: string;
  played: boolean;
  awayScore?: number;
  homeScore?: number;
}

export interface CustomStandingRow {
  teamId: string;
  wins: number;
  losses: number;
  ties: number;
  pf: number;
  pa: number;
}

export interface CustomLeagueDef {
  id: string;
  name: string;
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  teamIds: string[];
  myTeamId: string;
  position: Position;
  quarterMinutes: 2 | 2.5 | 3;
  difficulty: 'Dynamic' | 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  week: number;
  totalWeeks: number;
  schedule: CustomLeagueMatch[];
  standings: Record<string, CustomStandingRow>;
  createdAt: number;
}

const CUSTOM_TEAMS_KEY = 'rb_custom_teams_builder_v1';
const CUSTOM_LEAGUES_KEY = 'rb_custom_leagues_builder_v1';

function safeHex(hex: string | undefined, fallback: string): string {
  return hex && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toUpperCase() : fallback;
}

function invertHexContrast(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#0F172A' : '#FFFFFF';
}

export function buildCustomUniforms(params: {
  helmet: string;
  shirt: string;
  pants: string;
  stripe: string;
  endzone?: string;
}): TeamUniforms {
  const helmet = safeHex(params.helmet, '#1D4ED8');
  const shirt = safeHex(params.shirt, '#1D4ED8');
  const pants = safeHex(params.pants, '#FFFFFF');
  const stripe = safeHex(params.stripe, '#E8C14B');
  const endzone = safeHex(params.endzone ?? shirt, shirt);

  const home: UniformSet = {
    helmet,
    logo: stripe,
    shirt,
    sleeve: stripe,
    pants,
    stripe,
    socks1: shirt,
    socks2: stripe,
  };
  const away: UniformSet = {
    helmet,
    logo: shirt,
    shirt: '#FFFFFF',
    sleeve: shirt,
    pants: shirt,
    stripe,
    socks1: '#FFFFFF',
    socks2: shirt,
  };
  const alt: UniformSet = {
    helmet: stripe,
    logo: invertHexContrast(stripe),
    shirt: '#111827',
    sleeve: shirt,
    pants: '#111827',
    stripe,
    socks1: shirt,
    socks2: '#FFFFFF',
  };

  return { home, away, alt, endzone };
}

export function generateDefaultCustomRoster(teamName: string): CustomRosterPlayer[] {
  const basePos: Array<{ pos: Position; jersey: number; name: string }> = [
    { pos: 'QB', jersey: 12, name: `${teamName.slice(0, 5)} Vance` },
    { pos: 'RB', jersey: 24, name: 'Derrick Brooks' },
    { pos: 'WR', jersey: 81, name: 'Jalen Carter' },
    { pos: 'WR', jersey: 11, name: 'Trey Holloway' },
    { pos: 'TE', jersey: 88, name: 'Cole Bennett' },
    { pos: 'OL', jersey: 74, name: 'Mason Trent' },
    { pos: 'DL', jersey: 99, name: 'Devon Briggs' },
    { pos: 'LB', jersey: 52, name: 'Kobe Lawson' },
    { pos: 'DB', jersey: 21, name: 'Tariq Mills' },
    { pos: 'K', jersey: 3, name: 'Evan Tucker' },
    { pos: 'P', jersey: 6, name: 'Logan Reid' },
  ];
  return basePos.map((p, idx) => ({
    id: `cr_${idx}_${p.pos}`,
    name: p.name,
    position: p.pos,
    jersey: p.jersey,
    rating: 3 + (idx % 3 === 0 ? 1 : 0),
    age: 22 + (idx % 5),
  }));
}

export function loadCustomTeamRecords(): CustomTeamRecord[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TEAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomTeamRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadCustomTeams(): LeagueTeam[] {
  return loadCustomTeamRecords().map((r) => r.team);
}

export function getCustomTeamRecordById(id: string): CustomTeamRecord | undefined {
  if (!id) return undefined;
  return loadCustomTeamRecords().find((r) => r.team.id === id);
}

export function getCustomTeamById(id: string): LeagueTeam | undefined {
  return getCustomTeamRecordById(id)?.team;
}

export function resizeImageFileToDataUrl(
  file: File,
  options: { maxSize: number; squareCrop?: boolean; format?: 'image/png' | 'image/jpeg' | 'image/webp'; quality?: number }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxSize = Math.max(32, options.maxSize || 160);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        if (options.squareCrop) {
          canvas.width = maxSize;
          canvas.height = maxSize;
          const minDim = Math.min(img.naturalWidth, img.naturalHeight);
          const sx = Math.max(0, (img.naturalWidth - minDim) / 2);
          const sy = Math.max(0, (img.naturalHeight - minDim) / 2);
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, maxSize, maxSize);
        } else {
          const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        const fmt = options.format ?? (options.squareCrop ? 'image/jpeg' : 'image/png');
        const q = typeof options.quality === 'number' ? options.quality : 0.82;
        try {
          resolve(canvas.toDataURL(fmt, q));
        } catch {
          resolve(canvas.toDataURL('image/png'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function saveCustomTeamRecords(records: CustomTeamRecord[]): boolean {
  try {
    localStorage.setItem(CUSTOM_TEAMS_KEY, JSON.stringify(records.slice(0, 64)));
    return true;
  } catch {
    return false;
  }
}

export function upsertCustomTeam(params: {
  id?: string;
  name: string;
  shortName: string;
  mascot: string;
  city: string;
  conference: string;
  division: string;
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  offense: number;
  defense: number;
  roof: 0 | 1;
  stadium: string;
  endzoneText?: string;
  helmetColor: string;
  jerseyColor: string;
  pantsColor: string;
  trimColor: string;
  endzoneColor: string;
  logoUrl?: string;
  roster?: CustomRosterPlayer[];
}): { record: CustomTeamRecord; savedToStorage: boolean } {
  const existing = loadCustomTeamRecords();
  const cleanName = params.name.trim().slice(0, 24) || 'Custom Franchise';
  const cleanShort =
    params.shortName
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4) || cleanName.slice(0, 3).toUpperCase();
  const cleanMascot = params.mascot.trim().slice(0, 18) || 'Hawks';
  const cleanCity = params.city.trim().slice(0, 22) || 'Metro';

  const id =
    params.id && params.id.startsWith('custom_team_')
      ? params.id
      : `custom_team_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const uniforms = buildCustomUniforms({
    helmet: params.helmetColor,
    shirt: params.jerseyColor,
    pants: params.pantsColor,
    stripe: params.trimColor,
    endzone: params.endzoneColor,
  });

  const offense = Math.max(2, Math.min(10, Math.round(Number(params.offense) || 7)));
  const defense = Math.max(2, Math.min(10, Math.round(Number(params.defense) || 7)));
  const prevRec = existing.find((r) => r.team.id === id);
  const resolvedLogoUrl =
    params.logoUrl !== undefined
      ? (params.logoUrl.trim() || undefined)
      : prevRec?.team.logoUrl;

  const team: LeagueTeam = {
    id,
    name: cleanName,
    shortName: cleanShort,
    mascot: cleanMascot,
    city: cleanCity,
    conference: params.conference.trim().slice(0, 18) || 'Custom',
    division: params.division.trim().slice(0, 18) || 'Division A',
    era: params.era,
    offense,
    defense,
    prestige: Math.max(1, Math.min(5, Math.round(((offense + defense) / 4) * 2) / 2)),
    roof: params.roof,
    rainfall: params.roof === 1 ? 0 : 25,
    snowfall: params.roof === 1 ? 0 : 12,
    uniforms,
    stadium: params.stadium.trim().slice(0, 28) || `${cleanName} Field`,
    endzoneText: (params.endzoneText || cleanName).trim().toUpperCase().slice(0, 16),
    logoUrl: resolvedLogoUrl,
  };

  const sanitizedRoster =
    params.roster && params.roster.length > 0
      ? params.roster.map((rp, idx) => {
          const rating = Math.max(1, Math.min(5, Math.round((Number(rp.rating) || 3) * 2) / 2));
          const defAttr = Math.max(2, Math.min(10, Math.round(rating * 1.9)));
          return {
            id: rp.id || `cr_${idx}_${rp.position}`,
            name: String(rp.name || 'Player').trim().slice(0, 22) || 'Player',
            position: rp.position,
            jersey: Math.max(0, Math.min(99, Math.round(Number(rp.jersey) || 0))),
            rating,
            age: Math.max(14, Math.min(45, Math.round(Number(rp.age) || 22))),
            faceUrl: rp.faceUrl && /^data:image\//i.test(rp.faceUrl) ? rp.faceUrl : undefined,
            speed: Math.max(1, Math.min(10, Math.round(Number(rp.speed) || defAttr))),
            strength: Math.max(1, Math.min(10, Math.round(Number(rp.strength) || defAttr))),
            skill: Math.max(1, Math.min(10, Math.round(Number(rp.skill) || defAttr))),
            stamina: Math.max(1, Math.min(10, Math.round(Number(rp.stamina) || defAttr))),
          };
        })
      : prevRec?.roster ?? generateDefaultCustomRoster(cleanName);

  const record: CustomTeamRecord = {
    team,
    roster: sanitizedRoster,
    createdAt: prevRec?.createdAt ?? Date.now(),
  };

  const next = [record, ...existing.filter((r) => r.team.id !== id)];
  const savedToStorage = saveCustomTeamRecords(next);
  return { record, savedToStorage };
}

export function deleteCustomTeam(teamId: string): CustomTeamRecord[] {
  const next = loadCustomTeamRecords().filter((r) => r.team.id !== teamId);
  saveCustomTeamRecords(next);
  return next;
}

export function loadCustomLeagues(): CustomLeagueDef[] {
  try {
    const raw = localStorage.getItem(CUSTOM_LEAGUES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomLeagueDef[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomLeagues(leagues: CustomLeagueDef[]): void {
  try {
    localStorage.setItem(CUSTOM_LEAGUES_KEY, JSON.stringify(leagues.slice(0, 24)));
  } catch {
    // Ignore quota errors
  }
}

function buildRoundRobinSchedule(teamIds: string[]): { schedule: CustomLeagueMatch[]; totalWeeks: number } {
  const list = [...teamIds];
  if (list.length % 2 === 1) {
    list.push('__BYE__');
  }
  const n = list.length;
  const rounds = Math.max(1, n - 1);
  const half = n / 2;
  const schedule: CustomLeagueMatch[] = [];

  const rot = [...list];
  for (let w = 1; w <= rounds; w++) {
    for (let i = 0; i < half; i++) {
      const a = rot[i];
      const b = rot[n - 1 - i];
      if (a === '__BYE__' || b === '__BYE__') continue;
      const flip = (w + i) % 2 === 1;
      schedule.push({
        id: `w${w}_${i}`,
        week: w,
        awayTeamId: flip ? b : a,
        homeTeamId: flip ? a : b,
        played: false,
      });
    }
    // Rotate all except rot[0]
    const last = rot.pop()!;
    rot.splice(1, 0, last);
  }

  return { schedule, totalWeeks: rounds };
}

export function createCustomLeague(params: {
  name: string;
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  teamIds: string[];
  myTeamId: string;
  position: Position;
  quarterMinutes: 2 | 2.5 | 3;
  difficulty: 'Dynamic' | 'Easy' | 'Medium' | 'Hard' | 'Extreme';
}): CustomLeagueDef {
  const uniqueTeams = Array.from(new Set(params.teamIds)).slice(0, 16);
  const myTeamId = uniqueTeams.includes(params.myTeamId) ? params.myTeamId : uniqueTeams[0];
  const { schedule, totalWeeks } = buildRoundRobinSchedule(uniqueTeams);

  const standings: Record<string, CustomStandingRow> = {};
  for (const tid of uniqueTeams) {
    standings[tid] = { teamId: tid, wins: 0, losses: 0, ties: 0, pf: 0, pa: 0 };
  }

  const created: CustomLeagueDef = {
    id: `cleague_${Date.now().toString(36)}`,
    name: params.name.trim().slice(0, 28) || 'CUSTOM LEAGUE',
    era: params.era,
    teamIds: uniqueTeams,
    myTeamId,
    position: params.position,
    quarterMinutes: params.quarterMinutes,
    difficulty: params.difficulty,
    week: 1,
    totalWeeks,
    schedule,
    standings,
    createdAt: Date.now(),
  };

  const prev = loadCustomLeagues();
  saveCustomLeagues([created, ...prev]);
  return created;
}

export function deleteCustomLeague(leagueId: string): CustomLeagueDef[] {
  const next = loadCustomLeagues().filter((l) => l.id !== leagueId);
  saveCustomLeagues(next);
  return next;
}

export function recordCustomLeagueResult(params: {
  leagueId: string;
  matchId: string;
  awayScore: number;
  homeScore: number;
  getTeamStrength: (teamId: string) => number;
}): CustomLeagueDef | null {
  const leagues = loadCustomLeagues();
  const target = leagues.find((l) => l.id === params.leagueId);
  if (!target) return null;

  const updated: CustomLeagueDef = JSON.parse(JSON.stringify(target));
  const match = updated.schedule.find((m) => m.id === params.matchId);
  if (!match || match.played) return updated;

  const applyGameToStandings = (awayId: string, homeId: string, awayPts: number, homePts: number) => {
    const aRow = updated.standings[awayId] || { teamId: awayId, wins: 0, losses: 0, ties: 0, pf: 0, pa: 0 };
    const hRow = updated.standings[homeId] || { teamId: homeId, wins: 0, losses: 0, ties: 0, pf: 0, pa: 0 };
    aRow.pf += awayPts;
    aRow.pa += homePts;
    hRow.pf += homePts;
    hRow.pa += awayPts;
    if (awayPts > homePts) {
      aRow.wins += 1;
      hRow.losses += 1;
    } else if (homePts > awayPts) {
      hRow.wins += 1;
      aRow.losses += 1;
    } else {
      aRow.ties += 1;
      hRow.ties += 1;
    }
    updated.standings[awayId] = aRow;
    updated.standings[homeId] = hRow;
  };

  match.played = true;
  match.awayScore = Math.max(0, Math.round(Number(params.awayScore) || 0));
  match.homeScore = Math.max(0, Math.round(Number(params.homeScore) || 0));
  applyGameToStandings(match.awayTeamId, match.homeTeamId, match.awayScore, match.homeScore);

  // Sim remaining games in the same week
  for (const m of updated.schedule) {
    if (m.week === match.week && !m.played) {
      const strA = params.getTeamStrength(m.awayTeamId);
      const strH = params.getTeamStrength(m.homeTeamId) + 1;
      const aPts = Math.max(3, Math.round(14 + Math.random() * 18 + (strA - strH) * 0.8));
      const hPts = Math.max(3, Math.round(14 + Math.random() * 18 + (strH - strA) * 0.8));
      m.played = true;
      m.awayScore = aPts;
      m.homeScore = hPts;
      applyGameToStandings(m.awayTeamId, m.homeTeamId, aPts, hPts);
    }
  }

  // Advance week to next unplayed user game (or next unplayed week)
  const nextUserMatch = updated.schedule.find(
    (m) => !m.played && (m.awayTeamId === updated.myTeamId || m.homeTeamId === updated.myTeamId)
  );
  if (nextUserMatch) {
    updated.week = nextUserMatch.week;
  } else {
    updated.week = Math.min(updated.totalWeeks + 1, updated.week + 1);
  }

  saveCustomLeagues(leagues.map((l) => (l.id === updated.id ? updated : l)));
  return updated;
}
