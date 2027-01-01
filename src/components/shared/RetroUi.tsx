import React from 'react';
import { CareerSave } from '../../types/career';
import { getTeamByIdForEra } from '../../data/teams';

/**
 * Ensures any school primary color has high contrast under crisp white wireframe borders.
 * Very light colors (white/yellow/cream) darken safely so white borders & white pixel text stay legible.
 */
function ensureLegibleStageHex(hex: string | undefined, fallback = '#2855FF'): string {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex.trim())) return fallback;
  const clean = hex.trim().slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (luma <= 0.48) return `#${clean.toUpperCase()}`;
  const scale = 0.42 / Math.max(0.1, luma);
  const dr = Math.max(12, Math.round(r * scale));
  const dg = Math.max(10, Math.round(g * scale));
  const db = Math.max(14, Math.round(b * scale));
  return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`.toUpperCase();
}

export function getStageBgColor(
  save: CareerSave | null,
  viewMode: string,
  careerTab?: string
): string {
  if (viewMode === 'ONLINE') return '#2855FF';
  if (['EXHIBITION', 'LEAGUES', 'CUSTOM', 'RANKINGS'].includes(viewMode)) return '#4A325A';
  if (viewMode === 'OPTIONS') return '#392751';
  if (!save) return '#24142E';
  if (careerTab === 'PHONE') return '#3A2347';
  if (save.careerMode === 'COMMISSIONER') return '#24142E';
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  return ensureLegibleStageHex(team.uniforms?.home?.shirt || team.uniforms?.endzone, '#392751');
}

interface WireBoxProps {
  title?: React.ReactNode;
  centerLabel?: React.ReactNode;
  rightLabel?: React.ReactNode;
  stageBg?: string;
  className?: string;
  children: React.ReactNode;
}

export const WireBox: React.FC<WireBoxProps> = ({
  title,
  centerLabel,
  rightLabel,
  stageBg,
  className = '',
  children,
}) => {
  const bg = stageBg || 'var(--rb-stage-bg, #392751)';
  return (
    <div className={`rb-wire-box bg-transparent pt-5 pb-3.5 px-3.5 sm:px-5 ${className}`}>
      {(title || centerLabel || rightLabel) && (
        <div
          className={`absolute -top-3 left-3 right-3 z-10 flex items-center gap-2 pointer-events-none ${
            !title && !rightLabel && centerLabel ? 'justify-center' : 'justify-between'
          }`}
        >
          {title ? (
            <span
              className="px-2 text-[11px] sm:text-xs text-white uppercase tracking-wider rb-shadow"
              style={{ backgroundColor: bg }}
            >
              {title}
            </span>
          ) : !centerLabel || rightLabel ? (
            <span />
          ) : null}
          {centerLabel ? (
            <span
              className="px-2.5 text-[11px] sm:text-xs text-white uppercase tracking-wider rb-shadow"
              style={{ backgroundColor: bg }}
            >
              {centerLabel}
            </span>
          ) : null}
          {rightLabel ? (
            <span
              className="px-2 text-[11px] sm:text-xs text-white uppercase tracking-wider rb-shadow"
              style={{ backgroundColor: bg }}
            >
              {rightLabel}
            </span>
          ) : null}
        </div>
      )}
      {children}
    </div>
  );
};

/** Clean white pixel home house icon matching reference bottom-left navigation */
export const PixelHomeIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = '#FFFFFF',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 12 12"
    shapeRendering="crispEdges"
    className="inline-block shrink-0"
    aria-hidden="true"
  >
    <rect x="5" y="1" width="2" height="1" fill={color} />
    <rect x="4" y="2" width="4" height="1" fill={color} />
    <rect x="3" y="3" width="6" height="1" fill={color} />
    <rect x="2" y="4" width="8" height="1" fill={color} />
    <rect x="1" y="5" width="10" height="1" fill={color} />
    <rect x="2" y="6" width="8" height="5" fill={color} />
    <rect x="5" y="8" width="2" height="3" fill="#000000" />
  </svg>
);

/** Exact Retro Bowl header line with pixel stars flanking centered uppercase title */
export const RetroSectionTitle: React.FC<{ title: React.ReactNode; className?: string }> = ({
  title,
  className = '',
}) => (
  <div className={`text-center text-base sm:text-xl text-white tracking-wider rb-shadow ${className}`}>
    <span className="text-[#E11D48]">*</span>
    <span className="text-white">*</span>
    <span className="text-[#60A5FA]">*</span>
    <span className="mx-3">{title}</span>
    <span className="text-[#60A5FA]">*</span>
    <span className="text-white">*</span>
    <span className="text-[#E11D48]">*</span>
  </div>
);

/** Crisp pixel continue arrow sprite matching spr_continue_icon */
export const PixelPlayArrow: React.FC<{ color?: string; size?: number }> = ({
  color = '#E8C14B',
  size = 12,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 8 10"
    shapeRendering="crispEdges"
    className="inline-block shrink-0"
    aria-hidden="true"
  >
    <rect x="0" y="0" width="2" height="10" fill={color} />
    <rect x="2" y="1" width="2" height="8" fill={color} />
    <rect x="4" y="2" width="2" height="6" fill={color} />
    <rect x="6" y="4" width="2" height="2" fill={color} />
  </svg>
);

export const PixelTrashIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 12 14"
    shapeRendering="crispEdges"
    className="inline-block shrink-0"
    aria-hidden="true"
  >
    <rect x="4" y="0" width="4" height="2" fill="#FFFFFF" />
    <rect x="1" y="2" width="10" height="2" fill="#FFFFFF" />
    <rect x="2" y="4" width="8" height="9" fill="#FFFFFF" />
    <rect x="4" y="5" width="1" height="6" fill="#000000" />
    <rect x="7" y="5" width="1" height="6" fill="#000000" />
  </svg>
);

export const PixelStars: React.FC<{ rating: number; max?: number; color?: string; size?: number }> = ({
  rating,
  max = 5,
  color = '#E8C14B',
  size = 13,
}) => {
  const safe = Number.isFinite(rating) ? Math.max(0, Math.min(max, rating)) : 2;
  const full = Math.floor(safe);
  const half = safe - full >= 0.35;

  return (
    <span className="inline-flex items-center gap-0.5 align-middle" aria-label={`${safe} stars`}>
      {Array.from({ length: max }).map((_, idx) => {
        const isFull = idx < full;
        const isHalf = idx === full && half;
        return (
          <svg
            key={idx}
            width={size}
            height={size}
            viewBox="0 0 12 12"
            shapeRendering="crispEdges"
            className="inline-block shrink-0"
          >
            {isFull ? (
              <polygon
                points="6,0 7,4 11,4 8,7 9,11 6,9 3,11 4,7 1,4 5,4"
                fill={color}
                stroke="#000"
                strokeWidth="0.8"
              />
            ) : isHalf ? (
              <>
                <polygon
                  points="6,0 7,4 11,4 8,7 9,11 6,9 3,11 4,7 1,4 5,4"
                  fill="#000000"
                  stroke="#000"
                  strokeWidth="0.8"
                />
                <polygon points="6,0 6,9 3,11 4,7 1,4 5,4" fill={color} />
              </>
            ) : (
              <polygon
                points="6,0 7,4 11,4 8,7 9,11 6,9 3,11 4,7 1,4 5,4"
                fill="#111827"
                stroke="#000"
                strokeWidth="0.6"
              />
            )}
          </svg>
        );
      })}
    </span>
  );
};

/** Authentic Retro Bowl solid attribute bar inside black frame with crisp white potential tick mark */
export const TrackBar: React.FC<{
  value: number;
  max?: number;
  cap?: number;
  fillHex?: string;
  heightClass?: string;
  segmented?: boolean;
}> = ({
  value,
  max = 10,
  cap = 10,
  fillHex = '#E8C14B',
  heightClass = 'h-5',
  segmented = true,
}) => {
  const segments = Math.max(1, Math.min(10, max));
  const safeVal = Math.max(0, Math.min(segments, Math.round(value || 0)));
  const safeCap = Math.max(safeVal, Math.min(segments, Math.round(cap ?? segments)));
  const fillPct = (safeVal / segments) * 100;
  const capPct = (safeCap / segments) * 100;

  return (
    <div
      className={`relative w-full ${heightClass} ${
        segmented ? 'bg-[#061224] border-2 border-black' : 'bg-black border-4 border-black'
      } overflow-hidden`}
    >
      {/* Potential ceiling band */}
      {segmented && (
        <div
          className="absolute inset-y-0 left-0 bg-[#0A2D6E]"
          style={{ width: `${capPct}%` }}
        />
      )}
      {/* Active solid gold/status bar */}
      <div
        className="absolute inset-y-0 left-0 transition-all duration-150"
        style={{
          width: `${fillPct}%`,
          backgroundColor: fillHex,
          boxShadow: segmented
            ? 'inset 0 2px 0 rgba(255,255,255,0.35), inset 0 -2px 0 rgba(0,0,0,0.25)'
            : 'inset 0 -3px 0 rgba(0,0,0,0.2)',
        }}
      />
      {/* Crisp subtle vertical segment notches */}
      {segmented && (
        <div className="absolute inset-0 grid grid-cols-10 pointer-events-none">
          {Array.from({ length: segments }).map((_, idx) => (
            <div
              key={idx}
              className="h-full border-r border-black/35 last:border-r-0"
            />
          ))}
        </div>
      )}
      {/* Potential ceiling vertical white tick */}
      {segmented && safeCap < segments && (
        <div
          className="absolute inset-y-0 w-[2px] bg-white z-10 pointer-events-none"
          style={{ left: `calc(${capPct}% - 1px)` }}
        />
      )}
    </div>
  );
};

export const PixelFoamFinger: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 12 12"
    shapeRendering="crispEdges"
    className="inline-block shrink-0"
    aria-hidden="true"
  >
    <rect x="4" y="0" width="3" height="5" fill="#000000" />
    <rect x="5" y="1" width="1" height="4" fill="#F59E0B" />
    <rect x="2" y="4" width="8" height="7" fill="#000000" />
    <rect x="3" y="5" width="6" height="5" fill="#EA580C" />
    <rect x="4" y="5" width="3" height="2" fill="#F59E0B" />
    <rect x="5" y="6" width="1" height="3" fill="#FFFFFF" />
    <rect x="3" y="10" width="6" height="1" fill="#FDE68A" />
  </svg>
);

export const MoraleFace: React.FC<{ morale: number; size?: number }> = ({ morale, size = 18 }) => {
  const val = Number.isFinite(morale) ? morale : 70;
  const bg = val >= 78 ? '#E8C14B' : val >= 55 ? '#F97316' : val >= 35 ? '#38BDF8' : '#EF4444';
  const mood = val >= 75 ? 'happy' : val >= 50 ? 'flat' : 'sad';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="inline-block shrink-0 border-2 border-black"
      style={{ backgroundColor: bg }}
    >
      <rect x="2" y="3" width="2" height="2" fill="#000" />
      <rect x="8" y="3" width="2" height="2" fill="#000" />
      {mood === 'happy' && (
        <>
          <rect x="2" y="7" width="1" height="1" fill="#000" />
          <rect x="3" y="8" width="6" height="1" fill="#000" />
          <rect x="9" y="7" width="1" height="1" fill="#000" />
        </>
      )}
      {mood === 'flat' && <rect x="3" y="8" width="6" height="1" fill="#000" />}
      {mood === 'sad' && (
        <>
          <rect x="2" y="9" width="1" height="1" fill="#000" />
          <rect x="3" y="8" width="6" height="1" fill="#000" />
          <rect x="9" y="9" width="1" height="1" fill="#000" />
        </>
      )}
    </svg>
  );
};

export const DifficultyFlag: React.FC<{ difficulty?: string }> = ({ difficulty = 'MEDIUM' }) => {
  return (
    <div className="inline-flex items-center gap-2 border-2 border-white bg-[#4A325A] px-3 py-1.5 text-[11px] text-white shadow-[3px_3px_0_#000]">
      <span className="inline-block w-3 h-3 bg-[#E8C14B] border border-black" />
      <span>{difficulty}</span>
    </div>
  );
};
