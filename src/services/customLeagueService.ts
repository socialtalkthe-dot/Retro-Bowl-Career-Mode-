import { CareerSave, LeagueTeam, PlayerAttributes, Position, TeamUniforms, UniformSet } from '../types/career';

export interface CustomRosterPlayer {
  id: string;
  name: string;
  position: Position;
  jersey: number;
  rating: number; // 1 - 5
  age: number;
  skinTone?: string;
  hairColor?: string;
  faceStyle?: number;
  attributes?: PlayerAttributes;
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
export const CUSTOM_TEAM_LOGOS_KEY = 'rb_custom_team_logos_v1';
const CUSTOM_TEAM_PLAYERS_KEY = 'rb_custom_team_players_v1';
const CAREER_SAVES_KEY = 'rb_career_mode_saves_v1';

export function loadCustomTeamLogos(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CUSTOM_TEAM_LOGOS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getCustomTeamLogo(teamId: string): string | undefined {
  if (!teamId) return undefined;
  const val = loadCustomTeamLogos()[teamId];
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : undefined;
}

export function setCustomTeamLogo(teamId: string, logoUrl: string | null | undefined): void {
  if (!teamId) return;
  try {
    const map = loadCustomTeamLogos();
    const clean = typeof logoUrl === 'string' ? logoUrl.trim() : '';
    if (clean) {
      map[teamId] = clean;
    } else {
      delete map[teamId];
    }
    localStorage.setItem(CUSTOM_TEAM_LOGOS_KEY, JSON.stringify(map));

    // Sync onto matching custom team record if applicable
    if (teamId.startsWith('custom_team_')) {
      const records = loadCustomTeamRecords();
      const idx = records.findIndex((r) => r.team.id === teamId);
      if (idx >= 0) {
        records[idx] = {
          ...records[idx],
          team: { ...records[idx].team, logoUrl: clean || undefined },
        };
        saveCustomTeamRecords(records);
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('rb_team_logos_changed', { detail: { teamId } }));
    }
  } catch {
    // Ignore storage errors
  }
}

export function resizeImageFileToLogoDataUrl(file: File, maxDim = 224): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid or unsupported image format.'));
      img.onload = () => {
        try {
          const longest = Math.max(img.naturalWidth || 1, img.naturalHeight || 1);
          const scale = longest > maxDim ? maxDim / longest : 1;
          const w = Math.max(16, Math.round((img.naturalWidth || maxDim) * scale));
          const h = Math.max(16, Math.round((img.naturalHeight || maxDim) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(src);
            return;
          }
          ctx.clearRect(0, 0, w, h);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(src);
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function loadCustomInsertedPlayersMap(): Record<string, CustomRosterPlayer[]> {
  try {
    const raw = localStorage.getItem(CUSTOM_TEAM_PLAYERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CustomRosterPlayer[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getCustomPlayersForTeam(teamId: string): CustomRosterPlayer[] {
  if (!teamId) return [];
  const rec = loadCustomTeamRecords().find((r) => r.team.id === teamId);
  const extra = loadCustomInsertedPlayersMap()[teamId] ?? [];
  if (rec) {
    const byId = new Map<string, CustomRosterPlayer>();
    for (const p of extra) byId.set(p.id, p);
    for (const p of rec.roster) {
      if (!byId.has(p.id)) byId.set(p.id, p);
    }
    return Array.from(byId.values());
  }
  return Array.isArray(extra) ? extra : [];
}

export function insertCustomPlayerOntoTeam(teamId: string, player: CustomRosterPlayer): void {
  if (!teamId) return;
  const records = loadCustomTeamRecords();
  const customIdx = records.findIndex((r) => r.team.id === teamId);
  if (customIdx >= 0) {
    const prevRoster = records[customIdx].roster ?? [];
    records[customIdx] = {
      ...records[customIdx],
      roster: [player, ...prevRoster.filter((p) => p.id !== player.id)],
    };
    saveCustomTeamRecords(records);
  }
  try {
    const map = loadCustomInsertedPlayersMap();
    const prev = Array.isArray(map[teamId]) ? map[teamId] : [];
    map[teamId] = [player, ...prev.filter((p) => p.id !== player.id)].slice(0, 24);
    localStorage.setItem(CUSTOM_TEAM_PLAYERS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage issues
  }
}

export function removeCustomPlayerFromTeam(teamId: string, playerId: string): void {
  if (!teamId) return;
  const records = loadCustomTeamRecords();
  const customIdx = records.findIndex((r) => r.team.id === teamId);
  if (customIdx >= 0) {
    records[customIdx] = {
      ...records[customIdx],
      roster: (records[customIdx].roster ?? []).filter((p) => p.id !== playerId),
    };
    saveCustomTeamRecords(records);
  }
  try {
    const map = loadCustomInsertedPlayersMap();
    if (Array.isArray(map[teamId])) {
      map[teamId] = map[teamId].filter((p) => p.id !== playerId);
      if (map[teamId].length === 0) delete map[teamId];
      localStorage.setItem(CUSTOM_TEAM_PLAYERS_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage issues
  }
}

export function listCareerSavesSummary(): Array<{
  id: string;
  label: string;
  teamId: string;
  era: string;
}> {
  try {
    const raw = localStorage.getItem(CAREER_SAVES_KEY);
    if (!raw) return [];
    const saves = JSON.parse(raw) as CareerSave[];
    if (!Array.isArray(saves)) return [];
    return saves.map((s) => ({
      id: s.id,
      label:
        s.careerMode === 'COACH'
          ? `COACH ${s.coaches?.hc?.name || s.player.lastName} · ${s.teamId.toUpperCase()}`
          : s.careerMode === 'COMMISSIONER'
            ? `COMMISH ${s.player.firstName} ${s.player.lastName} · ${s.era}`
            : `${s.player.firstName} ${s.player.lastName} (${s.player.position})`,
      teamId: s.teamId,
      era: s.era,
    }));
  } catch {
    return [];
  }
}

export function insertCustomPlayerIntoCareerSave(
  saveId: string,
  player: CustomRosterPlayer
): { ok: boolean; teamName?: string } {
  try {
    const raw = localStorage.getItem(CAREER_SAVES_KEY);
    if (!raw) return { ok: false };
    const saves = JSON.parse(raw) as CareerSave[];
    const idx = Array.isArray(saves) ? saves.findIndex((s) => s.id === saveId) : -1;
    if (idx < 0) return { ok: false };

    const target = saves[idx];
    const attrs: PlayerAttributes = player.attributes ?? {
      speed: Math.min(10, Math.max(4, Math.round(player.rating * 1.8))),
      strength: Math.min(10, Math.max(4, Math.round(player.rating * 1.7))),
      skill: Math.min(10, Math.max(4, Math.round(player.rating * 1.9))),
      stamina: 8,
      footballIq: Math.min(10, Math.max(4, Math.round(player.rating * 1.8))),
      clutch: Math.min(10, Math.max(4, Math.round(player.rating * 1.8))),
    };
    const newTeammate = {
      id: player.id,
      name: player.name,
      position: player.position,
      jersey: player.jersey,
      rating: player.rating,
      potential: Math.min(5, Math.max(player.rating, 4.0)),
      age: player.age,
      morale: 92,
      condition: 98,
      archetype: 'Playmaker' as const,
      skinTone: player.skinTone || '#e0ac82',
      hairColor: player.hairColor || '#18181b',
      faceStyle: player.faceStyle ?? 2,
      attributes: attrs,
      relationship: 80,
      isStarter: true,
      chemistryScore: 75,
      contractYears: target.era === 'NFL' ? 3 : 2,
      salaryM: target.era === 'NFL' ? Number((player.rating * 4.5).toFixed(1)) : 0,
      draftRound: 1,
      stats: { yards: 0, tds: 0, tackles: 0 },
    };

    const nextRoster = [
      newTeammate,
      ...(target.roster ?? []).filter((r) => r.id !== player.id),
    ];
    saves[idx] = {
      ...target,
      roster: nextRoster,
      updatedAt: Date.now(),
    };
    localStorage.setItem(CAREER_SAVES_KEY, JSON.stringify(saves));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('rb_career_saves_updated', { detail: { saveId } }));
    }
    return { ok: true, teamName: target.teamId };
  } catch {
    return { ok: false };
  }
}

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

export function getCustomTeamById(id: string): LeagueTeam | undefined {
  if (!id) return undefined;
  return loadCustomTeamRecords().find((r) => r.team.id === id)?.team;
}

export function saveCustomTeamRecords(records: CustomTeamRecord[]): void {
  try {
    localStorage.setItem(CUSTOM_TEAMS_KEY, JSON.stringify(records.slice(0, 64)));
  } catch {
    // Ignore quota errors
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
}): CustomTeamRecord {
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
      ? params.logoUrl.trim() || undefined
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

  const record: CustomTeamRecord = {
    team,
    roster: params.roster && params.roster.length > 0 ? params.roster : prevRec?.roster ?? generateDefaultCustomRoster(cleanName),
    createdAt: prevRec?.createdAt ?? Date.now(),
  };

  const next = [record, ...existing.filter((r) => r.team.id !== id)];
  saveCustomTeamRecords(next);
  if (params.logoUrl !== undefined) {
    setCustomTeamLogo(id, resolvedLogoUrl || null);
  }
  return record;
}

export function deleteCustomTeam(teamId: string): CustomTeamRecord[] {
  const next = loadCustomTeamRecords().filter((r) => r.team.id !== teamId);
  saveCustomTeamRecords(next);
  setCustomTeamLogo(teamId, null);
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
