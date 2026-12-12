import { LeagueTeam, TeamUniforms } from '../types/career';
import { HS_PACKED_DATA, HS_STATE_ASSOC } from './highSchoolsData';

export function makeHsUniforms(primary: string, secondary: string, helmet: string): TeamUniforms {
  return {
    home: {
      helmet,
      logo: secondary,
      shirt: primary,
      sleeve: secondary,
      pants: '#ffffff',
      stripe: secondary,
      socks1: primary,
      socks2: secondary,
    },
    away: {
      helmet,
      logo: primary,
      shirt: '#f8fafc',
      sleeve: primary,
      pants: '#ffffff',
      stripe: primary,
      socks1: '#f8fafc',
      socks2: primary,
    },
    alt: {
      helmet: primary,
      logo: secondary,
      shirt: secondary === '#ffffff' ? '#0f172a' : secondary,
      sleeve: primary,
      pants: primary,
      stripe: '#ffffff',
      socks1: primary,
      socks2: '#ffffff',
    },
    endzone: primary,
  };
}

export const CODE_TO_STATE: Record<string, string> = {
  AL: 'Alabama',
  AK: 'Alaska',
  AZ: 'Arizona',
  AR: 'Arkansas',
  CA: 'California',
  CO: 'Colorado',
  CT: 'Connecticut',
  DE: 'Delaware',
  DC: 'District of Columbia',
  FL: 'Florida',
  GA: 'Georgia',
  HI: 'Hawaii',
  ID: 'Idaho',
  IL: 'Illinois',
  IN: 'Indiana',
  IA: 'Iowa',
  KS: 'Kansas',
  KY: 'Kentucky',
  LA: 'Louisiana',
  ME: 'Maine',
  MD: 'Maryland',
  MA: 'Massachusetts',
  MI: 'Michigan',
  MN: 'Minnesota',
  MS: 'Mississippi',
  MO: 'Missouri',
  MT: 'Montana',
  NE: 'Nebraska',
  NV: 'Nevada',
  NH: 'New Hampshire',
  NJ: 'New Jersey',
  NM: 'New Mexico',
  NY: 'New York',
  NC: 'North Carolina',
  ND: 'North Dakota',
  OH: 'Ohio',
  OK: 'Oklahoma',
  OR: 'Oregon',
  PA: 'Pennsylvania',
  RI: 'Rhode Island',
  SC: 'South Carolina',
  SD: 'South Dakota',
  TN: 'Tennessee',
  TX: 'Texas',
  UT: 'Utah',
  VT: 'Vermont',
  VA: 'Virginia',
  WA: 'Washington',
  WV: 'West Virginia',
  WI: 'Wisconsin',
  WY: 'Wyoming',
  AS: 'American Samoa',
  GU: 'Guam',
  MP: 'Northern Mariana Islands',
  PR: 'Puerto Rico',
  VI: 'U.S. Virgin Islands',
};

export const STATE_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(CODE_TO_STATE).map(([code, name]) => [name, code])
);

export const US_STATES: string[] = [
  'Alabama',
  'Alaska',
  'Arizona',
  'Arkansas',
  'California',
  'Colorado',
  'Connecticut',
  'Delaware',
  'District of Columbia',
  'Florida',
  'Georgia',
  'Hawaii',
  'Idaho',
  'Illinois',
  'Indiana',
  'Iowa',
  'Kansas',
  'Kentucky',
  'Louisiana',
  'Maine',
  'Maryland',
  'Massachusetts',
  'Michigan',
  'Minnesota',
  'Mississippi',
  'Missouri',
  'Montana',
  'Nebraska',
  'Nevada',
  'New Hampshire',
  'New Jersey',
  'New Mexico',
  'New York',
  'North Carolina',
  'North Dakota',
  'Ohio',
  'Oklahoma',
  'Oregon',
  'Pennsylvania',
  'Rhode Island',
  'South Carolina',
  'South Dakota',
  'Tennessee',
  'Texas',
  'Utah',
  'Vermont',
  'Virginia',
  'Washington',
  'West Virginia',
  'Wisconsin',
  'Wyoming',
  'American Samoa',
  'Guam',
  'Northern Mariana Islands',
  'Puerto Rico',
  'U.S. Virgin Islands',
];

const COLD_STATES = new Set([
  'Alaska', 'Colorado', 'Connecticut', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Maine',
  'Massachusetts', 'Michigan', 'Minnesota', 'Montana', 'Nebraska', 'New Hampshire',
  'New Jersey', 'New York', 'North Dakota', 'Ohio', 'Pennsylvania', 'Rhode Island',
  'South Dakota', 'Utah', 'Vermont', 'Wisconsin', 'Wyoming',
]);

export const HS_BY_STATE_MAP = new Map<string, LeagueTeam[]>();
export const HS_LEGACY_ID_MAP = new Map<string, LeagueTeam>();

function buildHighSchoolTeams(): LeagueTeam[] {
  const lines = HS_PACKED_DATA.split('\n');
  const teams: LeagueTeam[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const parts = line.split('|');
    if (parts.length < 12) continue;

    const [
      stateCode,
      name,
      city,
      division,
      mascot,
      shortName,
      primary,
      secondary,
      helmet,
      offStr,
      defStr,
      ovrStr,
    ] = parts;

    const state = CODE_TO_STATE[stateCode] || stateCode;
    const assoc = HS_STATE_ASSOC[stateCode] || 'Varsity';
    const offense = Number(offStr) || 6;
    const defense = Number(defStr) || 6;
    const ovr = Number(ovrStr) || Math.round(((offense + defense) / 2) * 10);

    const baseSlug = `${state}_${name}`.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    let id = `hs_${baseSlug}`;
    if (usedIds.has(id)) {
      const citySlug = city.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      id = `hs_${baseSlug}_${citySlug || i}`;
      if (usedIds.has(id)) {
        id = `hs_${baseSlug}_${i}`;
      }
    }
    usedIds.add(id);

    const shortClean = name
      .replace(/\b(Senior|Sr\.?|Junior\/Senior|Jr\/Sr|High School|High|H\.?S\.?|School)\b/gi, '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

    const team: LeagueTeam = {
      id,
      name,
      shortName: shortName || 'HS',
      mascot,
      city,
      state,
      stateCode,
      conference: `${stateCode} · ${assoc}`,
      division,
      era: 'HIGH_SCHOOL',
      offense,
      defense,
      ovr,
      prestige: Math.min(5, Math.max(1, Math.round(ovr / 19))),
      roof: 0,
      rainfall:
        state === 'Washington' || state === 'Oregon' || state === 'Hawaii'
          ? 48
          : state === 'Arizona' || state === 'Nevada' || state === 'New Mexico'
            ? 8
            : 28,
      snowfall: COLD_STATES.has(state) ? 35 : 0,
      uniforms: makeHsUniforms(primary, secondary, helmet),
      stadium: `${name.replace(/\s+High School$/i, '')} Field`,
    };

    teams.push(team);

    // Index by full state name AND 2-letter code for O(1) lookup
    let stateArr = HS_BY_STATE_MAP.get(state);
    if (!stateArr) {
      stateArr = [];
      HS_BY_STATE_MAP.set(state, stateArr);
      HS_BY_STATE_MAP.set(stateCode, stateArr);
    }
    stateArr.push(team);

    if (shortClean) {
      const legacyId = `hs_${state.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${shortClean}`;
      if (!HS_LEGACY_ID_MAP.has(legacyId)) {
        HS_LEGACY_ID_MAP.set(legacyId, team);
      }
    }
  }

  // Wire rivalId within each state (adjacent team in same division or state list)
  for (const state of US_STATES) {
    const arr = HS_BY_STATE_MAP.get(state);
    if (!arr || arr.length < 2) continue;
    for (let i = 0; i < arr.length; i++) {
      arr[i].rivalId = arr[(i + 1) % arr.length].id;
    }
  }

  return teams;
}

export const HIGH_SCHOOL_TEAMS: LeagueTeam[] = buildHighSchoolTeams();

export function getHighSchoolsByState(state?: string): LeagueTeam[] {
  if (!state || state === 'ALL') return HIGH_SCHOOL_TEAMS;
  return HS_BY_STATE_MAP.get(state) ?? HS_BY_STATE_MAP.get(STATE_TO_CODE[state] || '') ?? [];
}
