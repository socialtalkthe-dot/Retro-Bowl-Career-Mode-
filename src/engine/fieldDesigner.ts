import {
  BroadcastNetwork,
  CareerEra,
  CustomFieldConfig,
  LeagueTeam,
  WeatherType,
} from '../types/career';
import { getCollegeFieldPreset } from '../data/collegeFieldPresets';
import { resolveNormalizedTeamLogoUrl } from '../data/teams';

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
    mowedStripes: preset?.mowedStripes ?? false,
    turfPrimary: preset?.turfPrimary ?? '#2f8236',
    turfSecondary: preset?.turfSecondary ?? '#29722f',
    endzoneBg: preset?.endzoneBg ?? (homeTeam.uniforms.endzone || homeTeam.uniforms.home.shirt),
    endzoneTextColor: preset?.endzoneTextColor ?? '#ffffff',
    endzoneBorderColor: preset?.endzoneBorderColor ?? (homeTeam.uniforms.home.stripe || '#ffdd00'),
    endzoneText: (preset?.endzoneText || homeTeam.endzoneText || homeTeam.name).toUpperCase().slice(0, 14),
    midfieldType:
      homeTeam.era === 'HIGH_SCHOOL' && !resolveNormalizedTeamLogoUrl(homeTeam)
        ? 'LETTER'
        : 'TEAM_LOGO',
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
    const map = JSON.parse(raw) as Record<string, CustomFieldConfig & { _stripesV2?: boolean }>;
    const found = map[teamId];
    if (!found) return null;
    if (!found._stripesV2 && found.mowedStripes) {
      return { ...found, mowedStripes: false };
    }
    return found;
  } catch {
    return null;
  }
}

export function saveFieldPreset(teamId: string, config: CustomFieldConfig): void {
  try {
    const raw = localStorage.getItem(CUSTOM_FIELD_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, CustomFieldConfig & { _stripesV2?: boolean }>) : {};
    map[teamId] = { ...config, _stripesV2: true };
    localStorage.setItem(CUSTOM_FIELD_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage issues
  }
}

export type ResolvedBroadcastNetwork =
  | 'FOX_CFB'
  | 'FOX_NFL'
  | 'ESPN'
  | 'ABC'
  | 'ESPN_MNF'
  | 'CBS'
  | 'NBC'
  | 'NBC_SNF'
  | 'THE_CW'
  | 'NFHS';

export interface BroadcastResolutionContext {
  isPlayoff?: boolean;
  playoffRoundName?: string;
  awayConference?: string;
  awayTeamId?: string;
  homeTeamId?: string;
  awayName?: string;
  homeName?: string;
  week?: number;
  timeslot?: 'AFTERNOON' | 'SNF' | 'MNF';
  globalOverride?: BroadcastNetwork;
}

export const ALL_BROADCAST_NETWORKS: { id: BroadcastNetwork; label: string }[] = [
  { id: 'AUTO', label: 'AUTO (BY MATCH)' },
  { id: 'FOX_CFB', label: 'FOX CFB' },
  { id: 'FOX_NFL', label: 'FOX NFL' },
  { id: 'ESPN', label: 'ESPN CFB' },
  { id: 'ABC', label: 'ABC CFB' },
  { id: 'ESPN_MNF', label: 'ESPN / ABC MNF' },
  { id: 'CBS', label: 'CBS NFL' },
  { id: 'NBC', label: 'NBC COLLEGE' },
  { id: 'NBC_SNF', label: 'NBC SNF' },
  { id: 'THE_CW', label: 'THE CW CFB' },
  { id: 'NFHS', label: 'NFHS NETWORK' },
];

function normalizeBroadcastChoice(net: BroadcastNetwork | undefined): ResolvedBroadcastNetwork | null {
  if (!net || net === 'AUTO') return null;
  if (net === 'MAXPREPS') return 'NFHS';
  if (net === 'FOX') return 'FOX_CFB';
  if (net === 'PRIME') return 'NBC_SNF';
  return net;
}

function stableHash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function resolveBroadcastNetwork(
  preferred: BroadcastNetwork | undefined,
  era: CareerEra,
  conference?: string,
  context?: boolean | BroadcastResolutionContext
): ResolvedBroadcastNetwork {
  const ctx: BroadcastResolutionContext =
    typeof context === 'boolean' ? { isPlayoff: context } : (context ?? {});

  const direct = normalizeBroadcastChoice(preferred);
  if (direct) return direct;

  const globalPick = normalizeBroadcastChoice(ctx.globalOverride);
  if (globalPick) return globalPick;

  if (era === 'HIGH_SCHOOL') {
    return 'NFHS';
  }

  if (era === 'COLLEGE') {
    const homeConf = (conference || '').toUpperCase();
    const awayConf = (ctx.awayConference || '').toUpperCase();
    const homeInfo = `${ctx.homeTeamId || ''} ${ctx.homeName || ''}`.toUpperCase();
    const awayInfo = `${ctx.awayTeamId || ''} ${ctx.awayName || ''}`.toUpperCase();
    const roundInfo = (ctx.playoffRoundName || '').toUpperCase();
    const isBowlOrCfp =
      Boolean(ctx.isPlayoff) ||
      roundInfo.includes('CFP') ||
      roundInfo.includes('BOWL') ||
      roundInfo.includes('CHAMPIONSHIP') ||
      roundInfo.includes('SEMIFINAL') ||
      roundInfo.includes('QUARTERFINAL');

    if (isBowlOrCfp) {
      if (roundInfo.includes('BOWL') && !roundInfo.includes('ROSE') && !roundInfo.includes('SUGAR')) {
        return 'ABC';
      }
      const h = (ctx.week ?? 0) + stableHash(`${ctx.homeTeamId || ''}_${ctx.awayTeamId || ''}`);
      return h % 3 === 0 ? 'ABC' : 'ESPN';
    }

    // Big Ten / Notre Dame matchups -> NBC College
    if (
      homeConf.includes('BIG TEN') ||
      homeConf.includes('B1G') ||
      awayConf.includes('BIG TEN') ||
      awayConf.includes('B1G') ||
      homeInfo.includes('NOTRE DAME') ||
      awayInfo.includes('NOTRE DAME')
    ) {
      return 'NBC';
    }

    // ACC / Pac-12 matchups -> The CW College
    if (
      homeConf.includes('ACC') ||
      homeConf.includes('PAC') ||
      awayConf.includes('ACC') ||
      awayConf.includes('PAC')
    ) {
      return 'THE_CW';
    }

    // Big 12 / Mountain West -> FOX College (or ABC/ESPN rotation on Big 12)
    if (homeConf.includes('BIG 12') || homeConf.includes('MOUNTAIN') || homeConf === 'MW') {
      const slot = ((ctx.week ?? 1) + stableHash(ctx.homeTeamId || homeConf)) % 3;
      if (slot === 0) return 'FOX_CFB';
      if (slot === 1) return 'ESPN';
      return 'ABC';
    }

    // SEC / CFP / Bowl / others -> ESPN, ABC, or FOX College
    if (homeConf.includes('SEC')) {
      const slot = ((ctx.week ?? 1) + stableHash(ctx.homeTeamId || homeConf)) % 2;
      return slot === 0 ? 'ABC' : 'ESPN';
    }

    return 'ESPN';
  }

  // PRO / NFL
  const homeConf = (conference || '').toUpperCase();
  const roundInfo = (ctx.playoffRoundName || '').toUpperCase();
  if (ctx.timeslot === 'MNF') return 'ESPN_MNF';
  if (ctx.timeslot === 'SNF') return 'NBC_SNF';

  if (ctx.isPlayoff || roundInfo) {
    if (roundInfo.includes('SUPER BOWL') || roundInfo.includes('CHAMPIONSHIP')) {
      return homeConf.includes('AFC') ? 'CBS' : 'FOX_NFL';
    }
    const h = (ctx.week ?? 1) + stableHash(ctx.homeTeamId || '');
    if (h % 4 === 0) return 'NBC_SNF';
    if (h % 4 === 1) return 'ESPN_MNF';
    return homeConf.includes('AFC') ? 'CBS' : 'FOX_NFL';
  }

  if (typeof ctx.week === 'number' && ctx.week > 0) {
    const slot = (ctx.week + stableHash(`${ctx.homeTeamId || ''}_${ctx.awayTeamId || ''}`)) % 7;
    if (slot === 0) return 'NBC_SNF';
    if (slot === 1) return 'ESPN_MNF';
  }

  if (homeConf.includes('AFC')) {
    return 'CBS';
  }
  return 'FOX_NFL';
}

export function getNetworksForEra(era: CareerEra): { id: BroadcastNetwork; label: string }[] {
  if (era === 'HIGH_SCHOOL') {
    return [
      { id: 'AUTO', label: 'AUTO (NFHS)' },
      { id: 'NFHS', label: 'NFHS NETWORK' },
      { id: 'ESPN', label: 'ESPN CFB' },
      { id: 'ABC', label: 'ABC CFB' },
      { id: 'FOX_CFB', label: 'FOX CFB' },
      { id: 'NBC', label: 'NBC COLLEGE' },
      { id: 'THE_CW', label: 'THE CW CFB' },
      { id: 'CBS', label: 'CBS NFL' },
      { id: 'FOX_NFL', label: 'FOX NFL' },
      { id: 'NBC_SNF', label: 'NBC SNF' },
      { id: 'ESPN_MNF', label: 'ESPN / ABC MNF' },
    ];
  }
  if (era === 'COLLEGE') {
    return [
      { id: 'AUTO', label: 'AUTO NETWORK' },
      { id: 'ESPN', label: 'ESPN COLLEGE' },
      { id: 'ABC', label: 'ABC COLLEGE' },
      { id: 'FOX_CFB', label: 'FOX COLLEGE' },
      { id: 'NBC', label: 'NBC COLLEGE' },
      { id: 'THE_CW', label: 'THE CW COLLEGE' },
      { id: 'CBS', label: 'CBS NFL' },
      { id: 'FOX_NFL', label: 'FOX NFL' },
      { id: 'NBC_SNF', label: 'NBC SNF' },
      { id: 'ESPN_MNF', label: 'ESPN / ABC MNF' },
      { id: 'NFHS', label: 'NFHS NETWORK' },
    ];
  }
  return [
    { id: 'AUTO', label: 'AUTO NETWORK' },
    { id: 'FOX_NFL', label: 'FOX NFL' },
    { id: 'CBS', label: 'CBS NFL' },
    { id: 'NBC_SNF', label: 'NBC SNF' },
    { id: 'ESPN_MNF', label: 'ESPN / ABC MNF' },
    { id: 'FOX_CFB', label: 'FOX COLLEGE' },
    { id: 'ESPN', label: 'ESPN COLLEGE' },
    { id: 'ABC', label: 'ABC COLLEGE' },
    { id: 'NBC', label: 'NBC COLLEGE' },
    { id: 'THE_CW', label: 'THE CW COLLEGE' },
    { id: 'NFHS', label: 'NFHS NETWORK' },
  ];
}
