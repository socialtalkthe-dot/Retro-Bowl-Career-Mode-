import React from 'react';
import { DatingLook } from '../../types/career';

interface DatingFacePortraitProps {
  seed: string;
  look?: DatingLook;
  accentColor?: string;
  chemistry?: number;
  size?: number;
  className?: string;
}

const SKIN_PALETTE = ['#F8D5C2', '#EFC2A4', '#DDA681', '#C58A63', '#9A6342', '#70442B'];
const HAIR_PALETTE = ['#1F1512', '#3B231A', '#5C3824', '#8B5A2B', '#C29352', '#2B1B2E', '#6D2434'];
const EYE_PALETTE = ['#2A1D15', '#3B5998', '#2F6F4E', '#6B4226', '#4B3B4E'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export const DatingFacePortrait: React.FC<DatingFacePortraitProps> = ({
  seed,
  look,
  accentColor = '#F472B6',
  chemistry = 40,
  size = 64,
  className = '',
}) => {
  const h = hashString(seed || 'match');
  const styles: DatingLook['hairStyle'][] = ['WAVY', 'PONYTAIL', 'BOB', 'CURLS', 'BRAIDS', 'BUN', 'LONG'];
  const accessories: DatingLook['accessory'][] = ['NONE', 'EARRINGS', 'GLASSES', 'HEADBAND', 'NECKLACE'];

  const skin = look?.skin ?? SKIN_PALETTE[h % SKIN_PALETTE.length];
  const skinShadow = shadeHex(skin, -26);
  const hair = look?.hairColor ?? HAIR_PALETTE[(h >>> 3) % HAIR_PALETTE.length];
  const hairLight = shadeHex(hair, 24);
  const eyes = look?.eyeColor ?? EYE_PALETTE[(h >>> 5) % EYE_PALETTE.length];
  const outfit = look?.outfitColor ?? accentColor;
  const outfitShade = shadeHex(outfit, -30);
  const hairStyle = look?.hairStyle ?? styles[(h >>> 7) % styles.length];
  const accessory = look?.accessory ?? accessories[(h >>> 9) % accessories.length];
  const bgTop = shadeHex(accentColor, -95);
  const bgBot = shadeHex(accentColor, -55);
  const lipColor = shadeHex(skin, -42);

  const smileLevel =
    look?.expression === 'HAPPY' || chemistry >= 60
      ? 'HAPPY'
      : look?.expression === 'SHY' || chemistry < 25
        ? 'SUBTLE'
        : 'WARM';

  return (
    <div
      className={`shrink-0 overflow-hidden border-2 border-white/85 relative ${className}`}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(180deg, ${bgTop} 0%, ${bgBot} 100%)`,
        boxShadow: 'inset 0 0 0 2px rgba(0,0,0,0.4)',
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        style={{ imageRendering: 'pixelated', display: 'block' }}
        aria-hidden="true"
      >
        {/* Subtle pixel backdrop sparkle */}
        <rect x="2" y="3" width="1" height="1" fill="#FFFFFF" opacity="0.28" />
        <rect x="20" y="5" width="1" height="1" fill="#FFFFFF" opacity="0.24" />
        <rect x="4" y="13" width="1" height="1" fill="#FFFFFF" opacity="0.16" />

        {/* Back hair layer */}
        {(hairStyle === 'LONG' || hairStyle === 'WAVY') && (
          <>
            <rect x="5" y="6" width="14" height="12" fill={hair} />
            <rect x="4" y="9" width="2" height="10" fill={hair} />
            <rect x="18" y="9" width="2" height="10" fill={hair} />
            {hairStyle === 'WAVY' && (
              <>
                <rect x="3" y="13" width="2" height="4" fill={hair} />
                <rect x="19" y="13" width="2" height="4" fill={hair} />
                <rect x="5" y="16" width="2" height="3" fill={hairLight} opacity="0.45" />
                <rect x="17" y="16" width="2" height="3" fill={hairLight} opacity="0.45" />
              </>
            )}
          </>
        )}
        {hairStyle === 'CURLS' && (
          <>
            <rect x="4" y="5" width="16" height="11" fill={hair} />
            <rect x="3" y="7" width="18" height="8" fill={hair} />
            <rect x="5" y="4" width="4" height="2" fill={hair} />
            <rect x="10" y="3" width="4" height="2" fill={hair} />
            <rect x="15" y="4" width="4" height="2" fill={hair} />
            <rect x="4" y="13" width="3" height="3" fill={hair} />
            <rect x="17" y="13" width="3" height="3" fill={hair} />
            <rect x="6" y="5" width="2" height="1" fill={hairLight} opacity="0.55" />
            <rect x="14" y="5" width="2" height="1" fill={hairLight} opacity="0.55" />
          </>
        )}
        {hairStyle === 'BRAIDS' && (
          <>
            <rect x="5" y="5" width="14" height="7" fill={hair} />
            <rect x="4" y="7" width="2" height="13" fill={hair} />
            <rect x="6" y="13" width="1" height="7" fill={hairLight} opacity="0.5" />
            <rect x="18" y="7" width="2" height="13" fill={hair} />
            <rect x="17" y="13" width="1" height="7" fill={hairLight} opacity="0.5" />
            <rect x="4" y="18" width="2" height="1" fill={accentColor} />
            <rect x="18" y="18" width="2" height="1" fill={accentColor} />
          </>
        )}
        {hairStyle === 'BOB' && (
          <>
            <rect x="5" y="5" width="14" height="11" fill={hair} />
            <rect x="4" y="8" width="2" height="8" fill={hair} />
            <rect x="18" y="8" width="2" height="8" fill={hair} />
          </>
        )}
        {hairStyle === 'PONYTAIL' && (
          <>
            <rect x="5" y="5" width="14" height="6" fill={hair} />
            <rect x="17" y="6" width="3" height="2" fill={accentColor} />
            <rect x="19" y="7" width="2" height="7" fill={hair} />
            <rect x="18" y="12" width="2" height="3" fill={hair} />
          </>
        )}
        {hairStyle === 'BUN' && (
          <>
            <rect x="9" y="1" width="6" height="4" fill={hair} />
            <rect x="10" y="2" width="2" height="1" fill={hairLight} opacity="0.5" />
            <rect x="6" y="4" width="12" height="6" fill={hair} />
            <rect x="9" y="4" width="6" height="1" fill={accentColor} />
          </>
        )}

        {/* Outfit & Shoulders */}
        <rect x="4" y="18" width="16" height="6" fill={outfit} />
        <rect x="4" y="21" width="3" height="3" fill={outfitShade} />
        <rect x="17" y="21" width="3" height="3" fill={outfitShade} />
        <rect x="9" y="18" width="6" height="2" fill={outfitShade} />
        <rect x="10" y="18" width="4" height="2" fill={skinShadow} />

        {/* Neck */}
        <rect x="10" y="15" width="4" height="4" fill={skin} />
        <rect x="10" y="15" width="4" height="1" fill={skinShadow} />

        {/* Necklace accessory */}
        {accessory === 'NECKLACE' && (
          <>
            <rect x="9" y="18" width="6" height="1" fill="#FDE68A" />
            <rect x="11" y="19" width="2" height="1" fill="#FFFFFF" />
          </>
        )}

        {/* Ears */}
        <rect x="6" y="10" width="1" height="3" fill={skinShadow} />
        <rect x="17" y="10" width="1" height="3" fill={skinShadow} />
        {accessory === 'EARRINGS' && (
          <>
            <rect x="6" y="13" width="1" height="2" fill="#FDE68A" />
            <rect x="17" y="13" width="1" height="2" fill="#FDE68A" />
          </>
        )}

        {/* Head / Face */}
        <rect x="7" y="6" width="10" height="9" fill={skin} />
        <rect x="8" y="15" width="8" height="1" fill={skin} />
        <rect x="7" y="14" width="1" height="1" fill={skinShadow} />
        <rect x="16" y="14" width="1" height="1" fill={skinShadow} />
        {/* Warm cheeks */}
        <rect x="8" y="12" width="1" height="1" fill="#F472B6" opacity="0.35" />
        <rect x="15" y="12" width="1" height="1" fill="#F472B6" opacity="0.35" />

        {/* Top hair / bangs */}
        <rect x="6" y="4" width="12" height="3" fill={hair} />
        <rect x="7" y="6" width="3" height="2" fill={hair} />
        <rect x="14" y="6" width="3" height="1" fill={hair} />
        <rect x="8" y="4" width="5" height="1" fill={hairLight} opacity="0.55" />

        {/* Headband accessory */}
        {accessory === 'HEADBAND' && (
          <rect x="6" y="6" width="12" height="1" fill={accentColor} />
        )}

        {/* Eyebrows */}
        <rect x="8" y="9" width="2" height="1" fill={shadeHex(hair, -10)} />
        <rect x="14" y="9" width="2" height="1" fill={shadeHex(hair, -10)} />

        {/* Eyes */}
        <rect x="8" y="10" width="2" height="2" fill="#FFFFFF" />
        <rect x="9" y="10" width="1" height="2" fill={eyes} />
        <rect x="9" y="10" width="1" height="1" fill="#111111" opacity="0.5" />

        <rect x="14" y="10" width="2" height="2" fill="#FFFFFF" />
        <rect x="14" y="10" width="1" height="2" fill={eyes} />
        <rect x="14" y="10" width="1" height="1" fill="#111111" opacity="0.5" />

        {/* Glasses accessory */}
        {accessory === 'GLASSES' && (
          <>
            <rect x="7" y="10" width="4" height="2" fill="none" stroke="#1E293B" strokeWidth="0.6" />
            <rect x="13" y="10" width="4" height="2" fill="none" stroke="#1E293B" strokeWidth="0.6" />
            <rect x="11" y="10.5" width="2" height="0.7" fill="#1E293B" />
          </>
        )}

        {/* Nose */}
        <rect x="11" y="12" width="1" height="1" fill={skinShadow} />

        {/* Mouth / Smile */}
        {smileLevel === 'HAPPY' ? (
          <>
            <rect x="10" y="13" width="4" height="1" fill={lipColor} />
            <rect x="11" y="13" width="2" height="1" fill="#FFFFFF" opacity="0.8" />
            <rect x="10" y="14" width="4" height="1" fill={lipColor} opacity="0.55" />
          </>
        ) : smileLevel === 'WARM' ? (
          <>
            <rect x="10" y="13" width="4" height="1" fill={lipColor} />
            <rect x="10" y="13" width="1" height="1" fill={skinShadow} />
          </>
        ) : (
          <rect x="11" y="13" width="2" height="1" fill={lipColor} />
        )}
      </svg>
    </div>
  );
};
