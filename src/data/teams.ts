import { LeagueTeam } from '../types/career';
import { HIGH_SCHOOL_TEAMS, makeHsUniforms, US_STATES } from './highSchools';
import { NFL_2026_TEAMS } from './nfl2026Data';
import { REAL_COLLEGE_TEAMS } from './collegeRealData';
import { getRealRivalryName, REAL_RIVALRIES } from './rivalriesReal';

export { HIGH_SCHOOL_TEAMS, US_STATES, getRealRivalryName, REAL_RIVALRIES };

export const COLLEGE_TEAMS: LeagueTeam[] = REAL_COLLEGE_TEAMS;
export const NFL_TEAMS: LeagueTeam[] = NFL_2026_TEAMS;

const CUSTOM_HS_STORAGE_KEY = 'rb_custom_high_schools_v1';

export function getCustomHighSchools(): LeagueTeam[] {
  try {
    const raw = localStorage.getItem(CUSTOM_HS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LeagueTeam[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addCustomHighSchool(params: {
  name: string;
  mascot: string;
  city: string;
  state: string;
  primaryColor: string;
  secondaryColor: string;
  division?: string;
}): LeagueTeam {
  const cleanName = params.name.trim().slice(0, 28) || 'Central';
  const cleanMascot = params.mascot.trim().slice(0, 20) || 'Eagles';
  const cleanCity = params.city.trim().slice(0, 28) || 'Hometown';
  const primary = /^#[0-9a-fA-F]{6}$/.test(params.primaryColor) ? params.primaryColor : '#1d4ed8';
  const secondary = /^#[0-9a-fA-F]{6}$/.test(params.secondaryColor) ? params.secondaryColor : '#ffffff';
  const slug = `${params.state}_${cleanName}_${Date.now().toString(36)}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
  const initials = cleanName
    .split(/[\s-]+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 3);

  const created: LeagueTeam = {
    id: `hs_custom_${slug}`,
    name: `${cleanName} ${cleanMascot}`,
    shortName: initials.length >= 2 ? initials : cleanName.slice(0, 3).toUpperCase(),
    mascot: cleanMascot,
    city: cleanCity,
    state: params.state,
    conference: `${params.state} State`,
    division: params.division?.trim() || 'Custom Varsity',
    era: 'HIGH_SCHOOL',
    offense: 8,
    defense: 8,
    prestige: 4,
    roof: 0,
    rainfall: 28,
    snowfall: 10,
    uniforms: makeHsUniforms(primary, secondary, primary),
    stadium: `${cleanName} Stadium`,
  };

  try {
    const existing = getCustomHighSchools();
    localStorage.setItem(CUSTOM_HS_STORAGE_KEY, JSON.stringify([created, ...existing].slice(0, 80)));
  } catch {
    // Ignore storage issues
  }
  return created;
}

export const ALL_TEAMS: LeagueTeam[] = [...HIGH_SCHOOL_TEAMS, ...COLLEGE_TEAMS, ...NFL_TEAMS];

const TEAM_BY_ID_MAP = new Map<string, LeagueTeam>();
const TEAM_BY_SHORT_MAP = new Map<string, LeagueTeam>();

for (const t of ALL_TEAMS) {
  TEAM_BY_ID_MAP.set(t.id, t);
  const normShort = t.shortName.replace(/\./g, '').toUpperCase();
  if (t.era === 'NFL') {
    TEAM_BY_SHORT_MAP.set(normShort, t);
  }
}

export function getTeamById(id: string): LeagueTeam {
  if (!id) return NFL_TEAMS[0];
  const custom = getCustomHighSchools().find((t) => t.id === id);
  if (custom) return custom;

  const exact = TEAM_BY_ID_MAP.get(id);
  if (exact) return exact;

  // Resolve short NFL IDs / dotted TLAs ('kc', 'phi', 'N.E', 'S.F', 'nfl_wsh', etc.)
  const clean = id.trim();
  const stripped = clean.replace(/^nfl_/i, '').replace(/\./g, '').toUpperCase();
  const nflAlias =
    TEAM_BY_ID_MAP.get(`nfl_${stripped.toLowerCase()}`) ||
    TEAM_BY_SHORT_MAP.get(stripped) ||
    (stripped === 'WSH' ? TEAM_BY_ID_MAP.get('nfl_was') : undefined) ||
    (stripped === 'LA' ? TEAM_BY_ID_MAP.get('nfl_lar') : undefined) ||
    (stripped === 'JAC' ? TEAM_BY_ID_MAP.get('nfl_jax') : undefined);
  if (nflAlias) return nflAlias;

  return NFL_TEAMS[0];
}

export function getTeamsForEra(era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL', state?: string): LeagueTeam[] {
  if (era === 'HIGH_SCHOOL') {
    const merged = [...getCustomHighSchools(), ...HIGH_SCHOOL_TEAMS];
    if (state) {
      return merged.filter((t) => t.state === state);
    }
    return merged;
  }
  if (era === 'COLLEGE') return COLLEGE_TEAMS;
  return NFL_TEAMS;
}
