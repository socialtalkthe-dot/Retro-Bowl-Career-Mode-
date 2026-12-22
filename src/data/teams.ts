import { LeagueTeam } from '../types/career';
import {
  getHighSchoolsByState,
  HIGH_SCHOOL_TEAMS,
  HS_LEGACY_ID_MAP,
  makeHsUniforms,
  US_STATES,
} from './highSchools';
import { NFL_2026_TEAMS } from './nfl2026Data';
import { REAL_COLLEGE_TEAMS } from './collegeRealData';
import { getRealRivalryName, REAL_RIVALRIES } from './rivalriesReal';
import { getCustomTeamById, loadCustomTeams } from '../services/customLeagueService';
import {
  isWhiteOrWashedGray,
  NFL_LOGO_ABBRS,
  normalizeHexColor,
  resolveNormalizedTeamLogoUrl,
  resolveTeamColors,
} from './teamAssetLogos';

export {
  HIGH_SCHOOL_TEAMS,
  US_STATES,
  getRealRivalryName,
  REAL_RIVALRIES,
  resolveTeamColors,
  resolveNormalizedTeamLogoUrl,
};

export function resolveNflLogoUrl(team: Pick<LeagueTeam, 'id' | 'shortName' | 'era' | 'logoUrl'>): string | undefined {
  return resolveNormalizedTeamLogoUrl(team);
}

export function formatDivisionTitle(conference: string, division: string): string {
  const conf = (conference || '').trim().toUpperCase();
  const div = (division || '').trim().toUpperCase();
  if (!conf) return div;
  if (!div) return conf;
  if (div === conf || div.startsWith(`${conf} `)) return div;
  return `${conf} ${div}`;
}

function hydrateTeamAssetsAndColors(team: LeagueTeam): LeagueTeam {
  const { primaryColor, endzoneColor } = resolveTeamColors(team);
  const logoUrl = resolveNormalizedTeamLogoUrl(team) || team.logoUrl;
  const homeShirt = normalizeHexColor(team.uniforms?.home?.shirt);
  const awayShirt = normalizeHexColor(team.uniforms?.away?.shirt);
  const needsHomeColorSwap =
    Boolean(homeShirt && isWhiteOrWashedGray(homeShirt)) &&
    (!awayShirt || isWhiteOrWashedGray(awayShirt));
  const currentEndzone = normalizeHexColor(team.uniforms?.endzone);
  const needsEndzoneFix = !currentEndzone || isWhiteOrWashedGray(currentEndzone);

  if (!needsHomeColorSwap && !needsEndzoneFix && logoUrl === team.logoUrl) {
    return team;
  }

  return {
    ...team,
    logoUrl,
    uniforms: {
      ...team.uniforms,
      home: needsHomeColorSwap
        ? { ...team.uniforms.home, shirt: primaryColor }
        : team.uniforms.home,
      endzone: needsEndzoneFix ? endzoneColor : team.uniforms.endzone,
    },
  };
}

export const COLLEGE_TEAMS: LeagueTeam[] = REAL_COLLEGE_TEAMS.map(hydrateTeamAssetsAndColors);
export const NFL_TEAMS: LeagueTeam[] = NFL_2026_TEAMS.map((t) => {
  const logoUrl = resolveNflLogoUrl(t);
  return hydrateTeamAssetsAndColors(logoUrl ? { ...t, logoUrl } : t);
});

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
    ovr: 80,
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

export function isKnownTeamId(id: string): boolean {
  if (!id) return false;
  if (getCustomTeamById(id)) return true;
  if (getCustomHighSchools().some((t) => t.id === id)) return true;
  if (TEAM_BY_ID_MAP.has(id)) return true;
  if (HS_LEGACY_ID_MAP.has(id)) return true;
  const clean = id.trim();
  const stripped = clean.replace(/^nfl_/i, '').replace(/\./g, '').toUpperCase();
  return Boolean(
    TEAM_BY_ID_MAP.get(`nfl_${stripped.toLowerCase()}`) ||
      TEAM_BY_SHORT_MAP.get(stripped) ||
      (stripped === 'WSH' && TEAM_BY_ID_MAP.has('nfl_was')) ||
      (stripped === 'LA' && TEAM_BY_ID_MAP.has('nfl_lar')) ||
      (stripped === 'JAC' && TEAM_BY_ID_MAP.has('nfl_jax'))
  );
}

export function getTeamById(id: string): LeagueTeam {
  if (!id) return NFL_TEAMS[0];
  const customBuilt = getCustomTeamById(id);
  if (customBuilt) return customBuilt;
  const custom = getCustomHighSchools().find((t) => t.id === id);
  if (custom) return custom;

  const exact = TEAM_BY_ID_MAP.get(id);
  if (exact) return exact;

  const legacyHs = HS_LEGACY_ID_MAP.get(id);
  if (legacyHs) return legacyHs;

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

export function getTeamByIdForEra(
  id: string,
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL' | 'RETIRED',
  state?: string
): LeagueTeam {
  if (era === 'RETIRED') return getTeamById(id);
  if (id && isKnownTeamId(id)) {
    const resolved = getTeamById(id);
    if (resolved.era === era) return resolved;
  }
  if (era === 'HIGH_SCHOOL') {
    const statePool = getHighSchoolsByState(state);
    return statePool[0] ?? HIGH_SCHOOL_TEAMS[0];
  }
  if (era === 'COLLEGE') {
    return COLLEGE_TEAMS[0];
  }
  return NFL_TEAMS[0];
}

export function getTeamsForEra(era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL', state?: string): LeagueTeam[] {
  const dedupe = (list: LeagueTeam[]): LeagueTeam[] => {
    const seen = new Set<string>();
    const out: LeagueTeam[] = [];
    for (const t of list) {
      if (!t || !t.id || seen.has(t.id)) continue;
      seen.add(t.id);
      out.push(t);
    }
    return out;
  };
  const customBuilder = loadCustomTeams().filter((t) => t.era === era);
  if (era === 'HIGH_SCHOOL') {
    const customHs = getCustomHighSchools().filter((t) => t.era === 'HIGH_SCHOOL');
    const filteredCustomHs = state && state !== 'ALL' ? customHs.filter((t) => t.state === state) : customHs;
    const filteredBuilderHs =
      state && state !== 'ALL'
        ? customBuilder.filter((t) => !t.state || t.state === state)
        : customBuilder;
    const base = getHighSchoolsByState(state).filter((t) => t.era === 'HIGH_SCHOOL');
    return dedupe([...filteredBuilderHs, ...filteredCustomHs, ...base]);
  }
  if (era === 'COLLEGE') {
    return dedupe([...customBuilder, ...COLLEGE_TEAMS.filter((t) => t.era === 'COLLEGE')]);
  }
  return dedupe([...customBuilder, ...NFL_TEAMS.filter((t) => t.era === 'NFL')]);
}
