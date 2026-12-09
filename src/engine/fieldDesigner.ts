import {
  BroadcastNetwork,
  CareerEra,
  CustomFieldConfig,
  LeagueTeam,
  WeatherType,
} from '../types/career';
import { getCollegeFieldPreset } from '../data/collegeFieldPresets';

const CUSTOM_FIELD_STORAGE_KEY = 'rb_custom_field_presets_v1';

export const CONFERENCE_BADGE_OPTIONS = [
  'AUTO',
  'SEC',
  'B1G',
  'ACC',
  'BIG 12',
  'SBC',
  'CUSA',
  'MW',
  'MAC',
  'PAC',
  'FCS',
  'AFC',
  'NFC',
  'HS STATE',
];

export const SPONSOR_PRESETS = [
  'ORIGIN BANK FIELD',
  'MEMORIAL STADIUM',
  'RETRO BOWL ARENA',
  'CHAMPIONS TURF',
  'VARSITY STADIUM',
  'GRIDIRON PARK',
];

export function getConferenceShort(conference: string, era: CareerEra): string {
  const up = conference.toUpperCase();
  if (up.includes('SEC')) return 'SEC';
  if (up.includes('BIG TEN') || up.includes('B1G')) return 'B1G';
  if (up.includes('BIG 12')) return 'XII';
  if (up.includes('ACC')) return 'ACC';
  if (up.includes('SUN BELT')) return 'SBC';
  if (up.includes('C-USA') || up.includes('CONFERENCE USA')) return 'CUSA';
  if (up.includes('MOUNTAIN WEST')) return 'MW';
  if (up.includes('PAC')) return 'PAC';
  if (up.includes('MAC')) return 'MAC';
  if (up.includes('AMERICAN') || up.includes('AAC')) return 'AAC';
  if (up.includes('AFC')) return 'AFC';
  if (up.includes('NFC')) return 'NFC';
  if (era === 'HIGH_SCHOOL') return 'HS';
  if (era === 'COLLEGE') return 'CFB';
  return 'PRO';
}

export function buildDefaultFieldConfig(
  homeTeam: LeagueTeam,
  weather: WeatherType = 'SUN'
): CustomFieldConfig {
  const isNight =
    homeTeam.era === 'HIGH_SCHOOL' && weather !== 'RAIN' && weather !== 'SNOW'
      ? false
      : false;
  const atmosphere: CustomFieldConfig['atmosphere'] =
    weather === 'RAIN' || weather === 'STORM'
      ? 'RAIN'
      : weather === 'SNOW' || weather === 'BLIZZARD'
        ? 'SNOW'
        : weather === 'FOG'
          ? 'FOG'
          : isNight
            ? 'FRIDAY_NIGHT'
            : 'DAY';

  const confBadge = getConferenceShort(homeTeam.conference, homeTeam.era);
  const stadiumLabel = homeTeam.stadium
    ? homeTeam.stadium.toUpperCase().slice(0, 22)
    : `${homeTeam.city.toUpperCase()} FIELD`;
  const preset = getCollegeFieldPreset(homeTeam);

  return {
    surface: preset?.surface ?? (homeTeam.roof === 1 || homeTeam.era === 'NFL' ? 'TURF' : 'GRASS'),
    mowedStripes: preset?.mowedStripes ?? true,
    turfPrimary: preset?.turfPrimary ?? '#2f8236',
    turfSecondary: preset?.turfSecondary ?? '#29722f',
    endzoneBg: preset?.endzoneBg ?? (homeTeam.uniforms.endzone || homeTeam.uniforms.home.shirt),
    endzoneTextColor: preset?.endzoneTextColor ?? '#ffffff',
    endzoneBorderColor: preset?.endzoneBorderColor ?? (homeTeam.uniforms.home.stripe || '#ffdd00'),
    endzoneText: (preset?.endzoneText || homeTeam.endzoneText || homeTeam.name).toUpperCase().slice(0, 14),
    midfieldType: 'TEAM_LOGO',
    midfieldText: homeTeam.shortName,
    sponsorText: stadiumLabel,
    conferenceBadge: confBadge,
    commemorativeStamp: homeTeam.era === 'COLLEGE' ? 'AMERICA_250' : 'NONE',
    atmosphere,
  };
}

export function loadSavedFieldPreset(teamId: string): CustomFieldConfig | null {
  try {
    const raw = localStorage.getItem(CUSTOM_FIELD_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, CustomFieldConfig>;
    return map[teamId] ?? null;
  } catch {
    return null;
  }
}

export function saveFieldPreset(teamId: string, config: CustomFieldConfig): void {
  try {
    const raw = localStorage.getItem(CUSTOM_FIELD_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, CustomFieldConfig>) : {};
    map[teamId] = config;
    localStorage.setItem(CUSTOM_FIELD_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage issues
  }
}

export function resolveBroadcastNetwork(
  preferred: BroadcastNetwork | undefined,
  era: CareerEra,
  conference?: string,
  isPlayoff?: boolean
): Exclude<BroadcastNetwork, 'AUTO'> {
  if (preferred && preferred !== 'AUTO') return preferred;
  if (era === 'HIGH_SCHOOL') return 'NFHS';
  if (era === 'COLLEGE') {
    if (isPlayoff) return 'ESPN';
    const c = (conference || '').toUpperCase();
    if (c.includes('BIG TEN') || c.includes('BIG 12') || c.includes('MOUNTAIN')) {
      return 'FOX_CFB';
    }
    if (c.includes('ACC') || c.includes('PAC') || c.includes('C-USA')) {
      return 'THE_CW';
    }
    return 'ESPN';
  }
  if (isPlayoff) return 'CBS';
  return 'FOX_NFL';
}

export function getNetworksForEra(era: CareerEra): { id: BroadcastNetwork; label: string }[] {
  if (era === 'HIGH_SCHOOL') {
    return [
      { id: 'AUTO', label: 'AUTO (NFHS)' },
      { id: 'NFHS', label: 'NFHS NETWORK 2026' },
      { id: 'ESPN', label: 'ESPN HIGH SCHOOL' },
    ];
  }
  if (era === 'COLLEGE') {
    return [
      { id: 'AUTO', label: 'AUTO NETWORK' },
      { id: 'ESPN', label: 'ESPN CFB 2026' },
      { id: 'FOX_CFB', label: 'FOX CFB 2026' },
      { id: 'THE_CW', label: 'THE CW CFB 2026' },
      { id: 'CBS', label: 'CBS CFB 2026' },
    ];
  }
  return [
    { id: 'AUTO', label: 'AUTO NETWORK' },
    { id: 'FOX_NFL', label: 'FOX NFL 2026' },
    { id: 'CBS', label: 'CBS NFL 2026' },
    { id: 'NBC_SNF', label: 'NBC SNF 2026' },
    { id: 'ESPN', label: 'ESPN MNF 2026' },
  ];
}
