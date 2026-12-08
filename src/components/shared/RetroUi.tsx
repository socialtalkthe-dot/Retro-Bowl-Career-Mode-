import React from 'react';
import { CareerSave } from '../../types/career';
import { getTeamById } from '../../data/teams';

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
  if (luma <= 0.54) return `#${clean.toUpperCase()}`;
  const scale = 0.45 / Math.max(0.1, luma);
  const dr = Math.max(10, Math.round(r * scale));
  const dg = Math.max(10, Math.round(g * scale));
  const db = Math.max(18, Math.round(b * scale));
  return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`.toUpperCase();
}

export function getStageBgColor(save: CareerSave | null, viewMode: string): string {
  if (!save) return '#2855FF';
  const royalTabs = ['EXHIBITION', 'ONLINE', 'LEAGUES', 'RANKINGS', 'OPTIONS', 'CUSTOM'];
  if (royalTabs.includes(viewMode)) return '#2855FF';
  if (save.era === 'NFL') return '#2855FF';
  const team = getTeamById(save.teamId);
  return ensureLegibleStageHex(team.uniforms?.home?.shirt || team.uniforms?.endzone, '#7A0019');
}

interface WireBoxProps {
  title?: React.ReactNode;
  rightLabel?: React.ReactNode;
  stageBg?: string;
  className?: string;
  children: React.ReactNode;
}

export const WireBox: React.FC<WireBoxProps> = ({
  title,
  rightLabel,
  stageBg,
  className = '',
  children,
}) => {
  const bg = stageBg || 'var(--rb-stage-bg, #2855FF)';
  return (
    <div className={`rb-wire-box pt-4 pb-3 px-3 sm:px-4 ${className}`}>
      {(title || rightLabel) && (
        <div
          className="absolute -top-2.5 left-3 right-3 flex items-center justify-between pointer-events-none"
        >
          {title ? (
            <span
              className="px-2 text-[9px] sm:text-[10px] text-white uppercase tracking-wider"
              style={{ backgroundColor: bg }}
            >
              {title}
            </span>
          ) : (
            <span />
          )}
          {rightLabel ? (
            <span
              className="px-2 text-[9px] sm:text-[10px] text-white uppercase tracking-wider"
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

export const PixelStars: React.FC<{ rating: number; max?: number; color?: string }> = ({
  rating,
  max = 5,
  color = '#E8C14B',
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
            width="13"
            height="13"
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

export const TrackBar: React.FC<{
  value: number;
  max?: number;
  cap?: number;
  fillHex?: string;
  heightClass?: string;
}> = ({ value, max = 10, cap = 10, fillHex = '#E8C14B', heightClass = 'h-5' }) => {
  const safeVal = Math.max(0, Math.min(max, Math.round(value || 0)));
  const safeCap = Math.max(safeVal, Math.min(max, Math.round(cap || max)));
  const fillPct = (safeVal / max) * 100;
  const capPct = (safeCap / max) * 100;

  return (
    <div className={`relative w-full ${heightClass} bg-black border-2 border-black overflow-hidden`}>
      {/* Potential / Cap outline marker */}
      {safeCap < max && (
        <div
          className="absolute inset-y-0 left-0 border-r-2 border-[#E8C14B]/70 pointer-events-none"
          style={{ width: `${capPct}%` }}
        />
      )}
      <div
        className="h-full transition-all duration-150"
        style={{ width: `${fillPct}%`, backgroundColor: fillHex }}
      />
      {/* Step notches */}
      <div className="absolute inset-0 grid grid-cols-10 pointer-events-none">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="border-r border-black/25 last:border-r-0" />
        ))}
      </div>
    </div>
  );
};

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
    <div className="inline-flex items-center gap-1.5 border-2 border-white bg-[#062B66] px-2 py-1 text-[8px] text-white">
      <span className="inline-block w-2.5 h-2.5 bg-[#E8C14B] border border-black" />
      <span>{difficulty}</span>
    </div>
  );
};
