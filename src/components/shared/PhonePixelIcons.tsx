import React from 'react';

/** Shared chunky pixel-art SVG icons matching the Retro Bowl MY CAREER & PHONE screenshots */

export const FreeActionBlocks: React.FC<{
  free: number;
  max?: number;
  filledColor?: string;
  emptyColor?: string;
}> = ({ free, max = 7, filledColor = '#E8C14B', emptyColor = 'rgba(255,255,255,0.28)' }) => (
  <div className="flex items-center gap-1.5 shrink-0">
    <span className="text-xs sm:text-sm text-white rb-shadow tabular-nums tracking-wider mr-1">
      {free} FREE
    </span>
    <div className="flex items-center gap-1" aria-label={`${free} of ${max} free actions remaining`}>
      {Array.from({ length: max }).map((_, idx) => (
        <span
          key={idx}
          className="inline-block w-3 h-3 sm:w-3.5 sm:h-3.5 border border-black/40"
          style={{
            backgroundColor: idx < free ? filledColor : emptyColor,
            boxShadow: idx < free ? 'inset 0 2px 0 rgba(255,255,255,0.35)' : undefined,
          }}
        />
      ))}
    </div>
  </div>
);

export const PixelBackArrow: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="4" y="2" width="2" height="2" fill={color} />
    <rect x="2" y="4" width="2" height="2" fill={color} />
    <rect x="0" y="5" width="11" height="2" fill={color} />
    <rect x="2" y="6" width="2" height="2" fill={color} />
    <rect x="4" y="8" width="2" height="2" fill={color} />
  </svg>
);

export const PixelWrench: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="9" y="1" width="4" height="2" fill={color} />
    <rect x="8" y="2" width="2" height="3" fill={color} />
    <rect x="11" y="3" width="3" height="2" fill={color} />
    <rect x="9" y="4" width="4" height="2" fill={color} />
    <rect x="7" y="5" width="3" height="2" fill={color} />
    <rect x="6" y="6" width="3" height="2" fill={color} />
    <rect x="5" y="7" width="3" height="2" fill={color} />
    <rect x="4" y="8" width="3" height="2" fill={color} />
    <rect x="3" y="9" width="3" height="2" fill={color} />
    <rect x="2" y="10" width="3" height="3" fill={color} />
    <rect x="1" y="11" width="3" height="3" fill={color} />
    <rect x="2" y="12" width="1" height="1" fill="#000000" opacity="0.45" />
  </svg>
);

export const PixelPencilIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="8" y="1" width="3" height="2" fill={color} />
    <rect x="7" y="2" width="3" height="2" fill={color} />
    <rect x="5" y="4" width="3" height="2" fill={color} />
    <rect x="4" y="5" width="3" height="2" fill={color} />
    <rect x="2" y="7" width="3" height="2" fill={color} />
    <rect x="1" y="8" width="2" height="3" fill={color} />
    <rect x="6" y="3" width="1" height="1" fill="#000000" opacity="0.25" />
    <rect x="1" y="10" width="1" height="1" fill="#000000" opacity="0.4" />
  </svg>
);

export const PixelPersonIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="4" y="1" width="4" height="4" fill={color} />
    <rect x="3" y="2" width="6" height="2" fill={color} />
    <rect x="5" y="5" width="2" height="1" fill={color} />
    <rect x="2" y="6" width="8" height="2" fill={color} />
    <rect x="3" y="8" width="6" height="3" fill={color} />
  </svg>
);

export const PixelHelmetIcon: React.FC<{ size?: number; color?: string; stripe?: string }> = ({
  size = 24,
  color = '#FFFFFF',
  stripe,
}) => (
  <svg width={size} height={size} viewBox="0 0 14 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="3" y="1" width="7" height="2" fill={color} />
    <rect x="2" y="2" width="9" height="5" fill={color} />
    <rect x="2" y="7" width="6" height="3" fill={color} />
    {stripe && <rect x="5" y="1" width="2" height="5" fill={stripe} />}
    <rect x="8" y="6" width="5" height="1" fill={color} />
    <rect x="9" y="8" width="4" height="1" fill={color} />
    <rect x="12" y="6" width="1" height="3" fill={color} />
    <rect x="8" y="5" width="3" height="2" fill="rgba(0,0,0,0.55)" />
  </svg>
);

export const PixelFootballIcon: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 14 10" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="3" y="1" width="8" height="8" fill="#000000" />
    <rect x="1" y="3" width="12" height="4" fill="#000000" />
    <rect x="3" y="2" width="8" height="6" fill="#9A3412" />
    <rect x="2" y="3" width="10" height="4" fill="#C2410C" />
    <rect x="5" y="4" width="4" height="1" fill="#FFFFFF" />
    <rect x="5" y="3" width="1" height="3" fill="#FFFFFF" />
    <rect x="8" y="3" width="1" height="3" fill="#FFFFFF" />
  </svg>
);

export const PixelConeIcon: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="5" y="1" width="2" height="3" fill="#EF4444" />
    <rect x="4" y="4" width="4" height="2" fill="#FFFFFF" />
    <rect x="3" y="6" width="6" height="3" fill="#EF4444" />
    <rect x="1" y="9" width="10" height="2" fill="#DC2626" />
    <rect x="1" y="10" width="10" height="1" fill="#7F1D1D" />
  </svg>
);

export const PixelTrophyIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="3" y="1" width="6" height="5" fill={color} />
    <rect x="1" y="2" width="2" height="2" fill={color} />
    <rect x="9" y="2" width="2" height="2" fill={color} />
    <rect x="4" y="6" width="4" height="2" fill={color} />
    <rect x="5" y="8" width="2" height="2" fill={color} />
    <rect x="3" y="10" width="6" height="2" fill={color} />
  </svg>
);

export const PixelPhoneHandIcon: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 12 14" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="4" y="0" width="3" height="6" fill="#000000" />
    <rect x="5" y="1" width="1" height="4" fill="#F97316" />
    <rect x="2" y="4" width="8" height="9" fill="#000000" />
    <rect x="3" y="5" width="6" height="7" fill="#EA580C" />
    <rect x="4" y="5" width="3" height="3" fill="#FDBA74" />
    <rect x="5" y="7" width="1" height="4" fill="#FFFFFF" />
    <rect x="3" y="11" width="6" height="1" fill="#FDE68A" />
  </svg>
);

export const PixelCartIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 14 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="0" y="1" width="3" height="2" fill={color} />
    <rect x="2" y="2" width="2" height="6" fill={color} />
    <rect x="3" y="3" width="9" height="1" fill={color} />
    <rect x="3" y="5" width="8" height="1" fill={color} />
    <rect x="4" y="7" width="7" height="1" fill={color} />
    <rect x="11" y="3" width="1" height="4" fill={color} />
    <rect x="4" y="9" width="2" height="2" fill={color} />
    <rect x="9" y="9" width="2" height="2" fill={color} />
  </svg>
);

export const PixelMedalIcon: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 12 14" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="3" y="0" width="2" height="5" fill="#16A34A" />
    <rect x="7" y="0" width="2" height="5" fill="#16A34A" />
    <rect x="5" y="0" width="2" height="5" fill="#FFFFFF" />
    <rect x="3" y="5" width="6" height="6" fill="#000000" />
    <rect x="4" y="6" width="4" height="4" fill="#FACC15" />
    <rect x="5" y="7" width="2" height="2" fill="#FEF08A" />
  </svg>
);

export const PixelBannerIcon: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 12 14" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="2" y="1" width="8" height="11" fill="#4ADE80" />
    <rect x="3" y="2" width="6" height="7" fill="#FFFFFF" />
    <rect x="4" y="10" width="4" height="2" fill="rgba(0,0,0,0.65)" />
    <rect x="5" y="9" width="2" height="1" fill="rgba(0,0,0,0.65)" />
  </svg>
);

export const PixelCheckIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="1" y="6" width="2" height="2" fill={color} />
    <rect x="3" y="8" width="2" height="2" fill={color} />
    <rect x="5" y="6" width="2" height="2" fill={color} />
    <rect x="7" y="4" width="2" height="2" fill={color} />
    <rect x="9" y="2" width="2" height="2" fill={color} />
  </svg>
);

export const PixelHeartIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#EF4444',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="2" y="2" width="3" height="2" fill="#000000" />
    <rect x="7" y="2" width="3" height="2" fill="#000000" />
    <rect x="1" y="3" width="10" height="4" fill="#000000" />
    <rect x="2" y="7" width="8" height="2" fill="#000000" />
    <rect x="4" y="9" width="4" height="1" fill="#000000" />
    <rect x="5" y="10" width="2" height="1" fill="#000000" />
    <rect x="2" y="3" width="3" height="3" fill={color} />
    <rect x="7" y="3" width="3" height="3" fill={color} />
    <rect x="3" y="4" width="6" height="3" fill={color} />
    <rect x="4" y="7" width="4" height="2" fill={color} />
    <rect x="5" y="9" width="2" height="1" fill={color} />
  </svg>
);

export const PixelHouseIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="5" y="1" width="2" height="2" fill={color} />
    <rect x="3" y="3" width="6" height="2" fill={color} />
    <rect x="1" y="5" width="10" height="1" fill={color} />
    <rect x="2" y="6" width="8" height="5" fill={color} />
    <rect x="5" y="8" width="2" height="3" fill="#000000" opacity="0.35" />
  </svg>
);

export const PixelInfoIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="1" y="1" width="10" height="10" fill={color} />
    <rect x="2" y="2" width="8" height="8" fill="#4B5563" />
    <rect x="5" y="3" width="2" height="1" fill={color} />
    <rect x="5" y="5" width="2" height="4" fill={color} />
  </svg>
);

export const PixelStarBadgeIcon: React.FC<{ size?: number; fill?: string }> = ({
  size = 24,
  fill = '#FFFFFF',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <polygon
      points="6,0 7.6,4 12,4.3 8.6,7.1 9.7,11.5 6,9.1 2.3,11.5 3.4,7.1 0,4.3 4.4,4"
      fill={fill}
      stroke="#000000"
      strokeWidth="1"
    />
  </svg>
);

export const PixelSmileyIcon: React.FC<{ size?: number; bg?: string }> = ({
  size = 24,
  bg = '#FACC15',
}) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="1" y="1" width="10" height="10" fill="#000000" />
    <rect x="2" y="2" width="8" height="8" fill={bg} />
    <rect x="3" y="4" width="2" height="2" fill="#000000" />
    <rect x="7" y="4" width="2" height="2" fill="#000000" />
    <rect x="3" y="7" width="1" height="1" fill="#000000" />
    <rect x="4" y="8" width="4" height="1" fill="#000000" />
    <rect x="8" y="7" width="1" height="1" fill="#000000" />
  </svg>
);

export const PixelMedCrossIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="1" y="1" width="10" height="10" fill="#000000" />
    <rect x="2" y="2" width="8" height="8" fill="#FFFFFF" />
    <rect x="5" y="3" width="2" height="6" fill="#DC2626" />
    <rect x="3" y="5" width="6" height="2" fill="#DC2626" />
  </svg>
);

export const PixelFaceIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="2" y="1" width="8" height="10" fill="#000000" />
    <rect x="3" y="2" width="6" height="8" fill="#FBBF24" />
    <rect x="4" y="4" width="1" height="1" fill="#000000" />
    <rect x="7" y="4" width="1" height="1" fill="#000000" />
    <rect x="4" y="7" width="4" height="1" fill="#000000" />
  </svg>
);
