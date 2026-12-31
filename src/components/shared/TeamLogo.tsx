import React, { useEffect, useState } from 'react';
import { LeagueTeam } from '../../types/career';
import { resolveNormalizedTeamLogoUrl, resolveTeamColors } from '../../data/teams';
import { getTeamPixelCrestDataUrl } from '../../engine/pixelCrests';

interface TeamLogoProps {
  team: LeagueTeam;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  pxSize?: number;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TeamLogoProps['size']>, string> = {
  xs: 'w-5 h-5 text-[7px]',
  sm: 'w-7 h-7 text-[8px]',
  md: 'w-10 h-10 text-[9px]',
  lg: 'w-14 h-14 text-[11px]',
  xl: 'w-20 h-20 text-xs',
};

function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65 ? '#0f172a' : '#ffffff';
}

export const TeamLogo: React.FC<TeamLogoProps> = ({ team, size = 'md', pxSize, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [logoRev, setLogoRev] = useState(0);

  useEffect(() => {
    const onChanged = () => setLogoRev((r) => r + 1);
    window.addEventListener('rb_team_logos_changed', onChanged);
    return () => window.removeEventListener('rb_team_logos_changed', onChanged);
  }, []);

  const primaryLogoUrl = resolveNormalizedTeamLogoUrl(team);
  const resolvedLogoUrl = primaryLogoUrl || getTeamPixelCrestDataUrl(team);

  useEffect(() => {
    setImgFailed(false);
  }, [team.id, resolvedLogoUrl, logoRev]);

  const sizeCls = pxSize ? '' : SIZE_CLASSES[size];
  const dimStyle = pxSize ? { width: `${pxSize}px`, height: `${pxSize}px` } : undefined;

  if (resolvedLogoUrl && !imgFailed) {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 aspect-square select-none ${sizeCls} ${className}`}
        style={dimStyle}
        title={team.name}
      >
        <img
          src={resolvedLogoUrl}
          alt={team.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-contain ${
            pxSize ? 'drop-shadow-[1px_1px_0_rgba(0,0,0,0.85)]' : 'pixelated drop-shadow-[2px_2px_0_rgba(0,0,0,0.85)]'
          }`}
        />
      </div>
    );
  }

  const { primaryColor: bg, secondaryColor: border } = resolveTeamColors(team);
  const textColor = getContrastTextColor(bg);
  const label = (team.shortName || team.name.slice(0, 3)).replace(/\./g, '').slice(0, 4).toUpperCase();

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none leading-none ${
        pxSize ? 'border border-white/75 font-bold' : 'border-2 shadow-[2px_2px_0_#000] font-pixel'
      } ${sizeCls} ${className}`}
      style={{
        ...dimStyle,
        backgroundColor: bg,
        borderColor: border === bg ? '#ffffff' : border,
        color: textColor,
        fontSize: pxSize ? `${Math.max(8, Math.round(pxSize * 0.36))}px` : undefined,
      }}
      title={team.name}
    >
      <span className="tracking-tighter">{label}</span>
    </div>
  );
};
