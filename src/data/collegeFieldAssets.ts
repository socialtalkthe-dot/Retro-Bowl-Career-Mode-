import { LeagueTeam } from '../types/career';

export type FieldEndzonePattern = 'SOLID' | 'CHECKERBOARD' | 'DIAGONAL' | 'MARYLAND_FLAG';

export interface SpecialCollegeFieldTheme {
  turfPrimary?: string;
  turfSecondary?: string;
  endzonePattern?: FieldEndzonePattern;
  endzoneBg?: string;
  endzoneBorderColor?: string;
  endzoneTextColor?: string;
  sponsorText?: string;
  eventLogoUrl?: string;
}

const COLLEGE_SPECIAL_FIELDS: Record<string, SpecialCollegeFieldTheme> = {
  // Iconic Non-Green Turfs (from lookup_v_d2-siac-fields-20261116_2498cb57.csv)
  col_bsu: {
    turfPrimary: '#0033a0',
    turfSecondary: '#002885',
    endzonePattern: 'SOLID',
    endzoneBg: '#0033a0',
    endzoneBorderColor: '#d64309',
    sponsorText: 'THE BLUE TURF',
  },
  col_ccu: {
    turfPrimary: '#007c92',
    turfSecondary: '#00677a',
    endzonePattern: 'SOLID',
    endzoneBg: '#007c92',
    endzoneBorderColor: '#a27752',
    sponsorText: 'SURF TURF',
  },
  col_ewu: {
    turfPrimary: '#a10022',
    turfSecondary: '#86001c',
    endzonePattern: 'SOLID',
    endzoneBg: '#a10022',
    endzoneBorderColor: '#ffffff',
    sponsorText: 'THE INFERNO',
  },
  col_uca: {
    turfPrimary: '#5f646d',
    turfSecondary: '#4f2d7f',
    endzonePattern: 'SOLID',
    endzoneBg: '#4f2d7f',
    endzoneBorderColor: '#ffffff',
    sponsorText: 'THE STRIPES',
  },
  // Iconic Endzone Patterns
  col_md: {
    endzonePattern: 'MARYLAND_FLAG',
    endzoneBg: '#111827',
    endzoneBorderColor: '#ffd520',
    endzoneTextColor: '#ffffff',
  },
  col_tenn: {
    endzonePattern: 'CHECKERBOARD',
    endzoneBg: '#ff8200',
    endzoneBorderColor: '#ffffff',
    endzoneTextColor: '#ffffff',
  },
  col_fla: {
    endzonePattern: 'DIAGONAL',
    endzoneBg: '#0021a5',
    endzoneBorderColor: '#fa4616',
    endzoneTextColor: '#ffffff',
  },
  col_osu: {
    endzonePattern: 'DIAGONAL',
    endzoneBg: '#bb0000',
    endzoneBorderColor: '#666666',
    endzoneTextColor: '#ffffff',
  },
  col_ku: {
    endzonePattern: 'DIAGONAL',
    endzoneBg: '#0051ba',
    endzoneBorderColor: '#e8000d',
    endzoneTextColor: '#ffffff',
  },
  col_colo: {
    endzonePattern: 'SOLID',
    endzoneBg: '#000000',
    endzoneBorderColor: '#cfb87c',
    endzoneTextColor: '#cfb87c',
  },
};

export function resolveNeutralSiteEventLogo(label?: string, era?: string): string | undefined {
  const up = (label || '').toUpperCase();
  if (up.includes('SEC') && (up.includes('CHAMP') || up.includes('TITLE'))) {
    return '/assets/aistudio/SEC_Championship_Game_fb9b0b7e.png';
  }
  if (up.includes("DUKE'S MAYO") || up.includes('MAYO BOWL')) {
    return '/assets/aistudio/Duke_8471c1a5.png';
  }
  if (up.includes('LIBERTY BOWL')) {
    return '/assets/aistudio/Liberty_f4b3ceb1.png';
  }
  if (up.includes('HAWAII BOWL')) {
    return '/assets/aistudio/Hawaii_e24b8a59.png';
  }
  if (up.includes('NEW MEXICO BOWL')) {
    return '/assets/aistudio/New_Mexico_2004729b.png';
  }
  if (era === 'NFL' && (up.includes('SUPER') || up.includes('RETRO BOWL'))) {
    return undefined;
  }
  return undefined;
}

export function isNeutralSiteMatchLabel(label?: string, isBowl?: boolean): boolean {
  if (isBowl) return true;
  const up = (label || '').toUpperCase();
  return (
    up.includes('BOWL') ||
    up.includes('CFP') ||
    up.includes('NATIONAL') ||
    up.includes('STATE FINAL') ||
    up.includes('STATE CHAMP') ||
    up.includes('CHAMPIONSHIP') ||
    up.includes('SEMIFINAL') ||
    up.includes('RED RIVER') ||
    up.includes('WORLD\'S LARGEST')
  );
}

export function resolveCollegeSpecialField(
  homeTeam: LeagueTeam,
  isNeutralSite: boolean,
  matchLabel?: string
): SpecialCollegeFieldTheme {
  const byId = COLLEGE_SPECIAL_FIELDS[homeTeam.id];
  const byName = !byId
    ? homeTeam.name.toLowerCase().includes('boise state')
      ? COLLEGE_SPECIAL_FIELDS.col_bsu
      : homeTeam.name.toLowerCase().includes('coastal carolina')
        ? COLLEGE_SPECIAL_FIELDS.col_ccu
        : homeTeam.name.toLowerCase().includes('eastern washington')
          ? COLLEGE_SPECIAL_FIELDS.col_ewu
          : homeTeam.name.toLowerCase().includes('central arkansas')
            ? COLLEGE_SPECIAL_FIELDS.col_uca
            : homeTeam.name.toLowerCase().includes('maryland')
              ? COLLEGE_SPECIAL_FIELDS.col_md
              : homeTeam.name.toLowerCase().includes('tennessee')
                ? COLLEGE_SPECIAL_FIELDS.col_tenn
                : undefined
    : byId;

  const eventLogoUrl = isNeutralSite ? resolveNeutralSiteEventLogo(matchLabel, homeTeam.era) : undefined;
  if (isNeutralSite) {
    // Bowl / Neutral Championship games always use classic green stadium turf + split endzones
    return {
      turfPrimary: '#2f8236',
      turfSecondary: '#29722f',
      endzonePattern: 'SOLID',
      eventLogoUrl,
    };
  }
  return {
    ...(byName || {}),
    eventLogoUrl,
  };
}
