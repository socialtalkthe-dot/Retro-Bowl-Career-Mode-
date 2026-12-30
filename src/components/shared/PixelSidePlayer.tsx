import React from 'react';
import { UniformSet } from '../../types/career';

interface PixelSidePlayerProps {
  uniform: UniformSet;
  skinTone?: string;
  size?: number;
}

/**
 * Crisp side-view full-body pixel football player sprite styled in the team's uniform colors,
 * matching the Retro Bowl MY CAREER hero display beside the front pixel portrait.
 */
export const PixelSidePlayer: React.FC<PixelSidePlayerProps> = ({
  uniform,
  skinTone = '#C68642',
  size = 86,
}) => {
  const helmet = uniform.helmet || '#CBD5E1';
  const helmetLogo = uniform.logo || uniform.stripe || '#991B1B';
  const shirt = uniform.shirt || '#B91C1C';
  const sleeve = uniform.sleeve || '#FFFFFF';
  const pants = uniform.pants || '#E5E7EB';
  const stripe = uniform.stripe || helmetLogo;
  const socks = uniform.socks1 || '#FFFFFF';
  const cleats = '#1F2937';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className="pixelated shrink-0 drop-shadow-[2px_2px_0_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      {/* Turf shadow */}
      <rect x="4" y="21" width="15" height="2" fill="rgba(0,0,0,0.35)" />

      {/* Helmet */}
      <rect x="8" y="2" width="7" height="5" fill={helmet} />
      <rect x="9" y="1" width="5" height="1" fill={helmet} />
      <rect x="10" y="1" width="2" height="4" fill={helmetLogo} />
      <rect x="13" y="4" width="3" height="2" fill="#E5E7EB" />
      <rect x="12" y="4" width="1" height="2" fill={skinTone} />

      {/* Back cape / pad outline + torso */}
      <rect x="7" y="7" width="8" height="6" fill={shirt} />
      <rect x="6" y="8" width="2" height="5" fill={sleeve} />
      <rect x="14" y="8" width="2" height="4" fill={sleeve} />
      {/* Arm / skin */}
      <rect x="15" y="10" width="2" height="2" fill={skinTone} />
      {/* Jersey number bar */}
      <rect x="10" y="9" width="2" height="3" fill="#FFFFFF" />
      {/* Belt */}
      <rect x="8" y="13" width="6" height="1" fill="#0F172A" />

      {/* Pants + side stripe */}
      <rect x="8" y="14" width="6" height="4" fill={pants} />
      <rect x="10" y="14" width="1" height="4" fill={stripe} />

      {/* Legs / socks */}
      <rect x="7" y="18" width="2" height="2" fill={socks} />
      <rect x="12" y="18" width="2" height="2" fill={socks} />

      {/* Cleats */}
      <rect x="6" y="20" width="4" height="2" fill={cleats} />
      <rect x="11" y="20" width="4" height="2" fill={cleats} />
      <rect x="7" y="20" width="2" height="1" fill="#D97706" />
      <rect x="12" y="20" width="2" height="1" fill="#D97706" />
    </svg>
  );
};
