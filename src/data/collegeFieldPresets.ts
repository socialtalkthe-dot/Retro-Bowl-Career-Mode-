import { CustomFieldConfig, LeagueTeam } from '../types/career';
import { resolveTeamColors } from './teamAssetLogos';

export function getCollegeFieldPreset(team: LeagueTeam): Partial<CustomFieldConfig> | null {
  if (!team || team.era !== 'COLLEGE') return null;

  const { endzoneColor, secondaryColor } = resolveTeamColors(team);
  const endzoneBg = endzoneColor || '#14532d';
  const borderColor = secondaryColor || '#ffffff';
  const idLower = team.id.toLowerCase();
  const nameUpper = team.name.toUpperCase();

  // Signature colored turfs (Boise State, Eastern Washington, Coastal Carolina, Central Arkansas, etc.)
  if (idLower.includes('boise') || nameUpper.includes('BOISE STATE')) {
    return {
      surface: 'TURF',
      mowedStripes: false,
      turfPrimary: '#0033a0',
      turfSecondary: '#00277a',
      endzoneBg,
      endzoneTextColor: '#ffffff',
      endzoneBorderColor: '#d64309',
      endzoneText: 'BOISE STATE',
    };
  }
  if (idLower.includes('coastal') || nameUpper.includes('COASTAL CAROLINA')) {
    return {
      surface: 'TURF',
      mowedStripes: true,
      turfPrimary: '#006f71',
      turfSecondary: '#005b5d',
      endzoneBg,
      endzoneTextColor: '#ffffff',
      endzoneBorderColor: '#a27752',
      endzoneText: 'COASTAL',
    };
  }
  if (idLower.includes('eastern washington') || idLower.includes('ewu')) {
    return {
      surface: 'TURF',
      mowedStripes: false,
      turfPrimary: '#a10022',
      turfSecondary: '#86001b',
      endzoneBg,
      endzoneTextColor: '#ffffff',
      endzoneBorderColor: '#ffffff',
      endzoneText: 'EASTERN',
    };
  }

  if (idLower === 'col_uconn' || (nameUpper.includes('UCONN') && nameUpper.includes('HUSKIES'))) {
    return {
      surface: 'TURF',
      mowedStripes: true,
      turfPrimary: '#2f8236',
      turfSecondary: '#29722f',
      endzoneBg: '#000e2f',
      endzoneTextColor: '#ffffff',
      endzoneBorderColor: '#e4002b',
      endzoneText: 'UCONN',
    };
  }
  if (idLower === 'col_nd' || nameUpper.includes('NOTRE DAME')) {
    return {
      surface: 'TURF',
      mowedStripes: true,
      turfPrimary: '#2f8236',
      turfSecondary: '#29722f',
      endzoneBg: '#0c2340',
      endzoneTextColor: '#ffffff',
      endzoneBorderColor: '#ae9142',
      endzoneText: 'NOTRE DAME',
    };
  }

  return {
    surface: team.roof === 1 ? 'TURF' : 'GRASS',
    mowedStripes: true,
    turfPrimary: '#2f8236',
    turfSecondary: '#29722f',
    endzoneBg,
    endzoneTextColor: '#ffffff',
    endzoneBorderColor: borderColor,
    endzoneText: (team.endzoneText || team.shortName || team.name).toUpperCase().slice(0, 14),
  };
}
