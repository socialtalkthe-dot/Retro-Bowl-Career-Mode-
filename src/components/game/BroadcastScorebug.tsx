import React, { useEffect, useState } from 'react';
import { BroadcastNetwork, CareerEra, LeagueTeam } from '../../types/career';
import {
  getNetworksForEra,
  resolveBroadcastNetwork,
  ResolvedBroadcastNetwork,
} from '../../engine/fieldDesigner';
import { loadGlobalRetroSettings } from '../../engine/globalSettings';
import { TeamLogo } from '../shared/TeamLogo';
import { resolveTeamColors } from '../../data/teamAssetLogos';

export interface ScorebugData {
  awayTeam: LeagueTeam;
  homeTeam: LeagueTeam;
  awayScore: number;
  homeScore: number;
  awayRank?: number | null;
  homeRank?: number | null;
  awayRecord?: string;
  homeRecord?: string;
  quarter: number;
  clockSeconds: number;
  playClockSeconds?: number;
  playClockEnabled?: boolean;
  down: number;
  yardsToGo: number;
  ballOnLabel?: string; // e.g. "OWN 25", "OPP 38"
  possession: 'away' | 'home';
  awayTimeouts?: number;
  homeTimeouts?: number;
  era: CareerEra;
  week?: number;
  isPlayoff?: boolean;
  playoffRoundName?: string;
  timeslot?: 'AFTERNOON' | 'SNF' | 'MNF';
  tickerText?: string;
}

interface BroadcastScorebugProps {
  data: ScorebugData;
  preferredNetwork: BroadcastNetwork;
  onChangeNetwork: (net: BroadcastNetwork) => void;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [Number.isFinite(r) ? r : 15, Number.isFinite(g) ? g : 23, Number.isFinite(b) ? b : 42];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [Number.isFinite(r) ? r : 15, Number.isFinite(g) ? g : 23, Number.isFinite(b) ? b : 42];
  }
  return [15, 23, 42];
}

function getRelativeLuminance(hex: string): number {
  const [r8, g8, b8] = parseHexRgb(hex);
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r8) + 0.7152 * toLinear(g8) + 0.0722 * toLinear(b8);
}

function isLightHex(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.40;
}

function safeSolidTeamColor(team: LeagueTeam): string {
  const { primaryColor, secondaryColor } = resolveTeamColors(team);
  if (!isLightHex(primaryColor)) return primaryColor;
  if (!isLightHex(secondaryColor)) return secondaryColor;
  return '#1E293B';
}

function teamGlowRgba(hex: string, alpha = 0.55): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function fmtQtr(q: number): string {
  if (q <= 1) return '1ST';
  if (q === 2) return '2ND';
  if (q === 3) return '3RD';
  if (q === 4) return '4TH';
  return 'OT';
}

function fmtDownDist(down: number, toGo: number): string {
  const safeDown = Math.max(1, Math.min(4, Math.round(down || 1)));
  const ord = safeDown === 1 ? '1ST' : safeDown === 2 ? '2ND' : safeDown === 3 ? '3RD' : '4TH';
  const roundedGo = Math.max(0, Math.round(toGo));
  return `${ord} & ${roundedGo <= 0 ? 'GOAL' : roundedGo}`;
}

function TimeoutBars({
  count = 3,
  activeColor = '#FACC15',
  inactiveColor = 'rgba(255,255,255,0.22)',
  barWidth = 10,
  barHeight = 2.5,
  gap = 3,
  pill = false,
}: {
  count?: number;
  activeColor?: string;
  inactiveColor?: string;
  barWidth?: number;
  barHeight?: number;
  gap?: number;
  pill?: boolean;
}) {
  const clamped = Math.max(0, Math.min(3, Math.round(count)));
  return (
    <div className="flex items-center" style={{ gap: `${gap}px` }}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{
            width: `${barWidth}px`,
            height: `${barHeight}px`,
            backgroundColor: i < clamped ? activeColor : inactiveColor,
            borderRadius: pill ? '9999px' : '1px',
            display: 'inline-block',
          }}
        />
      ))}
    </div>
  );
}

/* Crisp SVG Indicators & Network Logos (ZERO Emojis) */
function PossessionTriangle({
  dir,
  color = '#FACC15',
  size = 7,
}: {
  dir: 'left' | 'right';
  color?: string;
  size?: number;
}) {
  return (
    <svg width={size} height={size + 2} viewBox="0 0 8 10" className="shrink-0" aria-hidden="true">
      {dir === 'left' ? (
        <polygon points="7,1 1,5 7,9" fill={color} />
      ) : (
        <polygon points="1,1 7,5 1,9" fill={color} />
      )}
    </svg>
  );
}

function FootballIcon({ color = '#FACC15', size = 10 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.7} viewBox="0 0 20 14" className="shrink-0" aria-hidden="true">
      <ellipse cx="10" cy="7" rx="9" ry="5.5" fill={color} />
      <line x1="6" y1="7" x2="14" y2="7" stroke="#0F172A" strokeWidth="1.4" />
      <line x1="8" y1="5" x2="8" y2="9" stroke="#0F172A" strokeWidth="1.2" />
      <line x1="10" y1="5" x2="10" y2="9" stroke="#0F172A" strokeWidth="1.2" />
      <line x1="12" y1="5" x2="12" y2="9" stroke="#0F172A" strokeWidth="1.2" />
    </svg>
  );
}

function CbsEyeLogo() {
  return (
    <svg width="20" height="14" viewBox="0 0 24 16" className="shrink-0" aria-hidden="true">
      <path
        d="M1.5 8C4.8 3.2 8.4 1.5 12 1.5C15.6 1.5 19.2 3.2 22.5 8C19.2 12.8 15.6 14.5 12 14.5C8.4 14.5 4.8 12.8 1.5 8Z"
        fill="#FFFFFF"
      />
      <circle cx="12" cy="8" r="3.9" fill="#0F172A" />
    </svg>
  );
}

function NbcPeacockLogo({ width = 22 }: { width?: number }) {
  const height = Math.round(width * 0.68);
  return (
    <svg width={width} height={height} viewBox="0 0 36 24" className="shrink-0" aria-hidden="true">
      <ellipse cx="7.2" cy="15.5" rx="3" ry="6.2" transform="rotate(-48 7.2 15.5)" fill="#FACC15" />
      <ellipse cx="11.2" cy="11.2" rx="2.9" ry="6.6" transform="rotate(-28 11.2 11.2)" fill="#F97316" />
      <ellipse cx="15.4" cy="9" rx="2.8" ry="6.8" transform="rotate(-10 15.4 9)" fill="#EF4444" />
      <ellipse cx="20.6" cy="9" rx="2.8" ry="6.8" transform="rotate(10 20.6 9)" fill="#A855F7" />
      <ellipse cx="24.8" cy="11.2" rx="2.9" ry="6.6" transform="rotate(28 24.8 11.2)" fill="#2563EB" />
      <ellipse cx="28.8" cy="15.5" rx="3" ry="6.2" transform="rotate(48 28.8 15.5)" fill="#16A34A" />
      <path d="M18 14.2L16.5 22H19.5L18 14.2Z" fill="#FFFFFF" />
      <circle cx="18" cy="13.8" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}

function AbcCircleLogo() {
  return (
    <div
      className="w-[26px] h-[26px] flex items-center justify-center bg-black border border-white/80 shrink-0"
      style={{ borderRadius: '9999px' }}
    >
      <span
        style={{
          fontFamily: "'Work Sans', sans-serif",
          fontWeight: 800,
          fontSize: '10px',
          letterSpacing: '-0.5px',
          color: '#FFFFFF',
          lineHeight: 1,
          textTransform: 'lowercase',
        }}
      >
        abc
      </span>
    </div>
  );
}

function EspnWordmark({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={Math.round(size * 3.3)}
      height={size}
      viewBox="0 0 66 20"
      className="shrink-0"
      aria-hidden="true"
    >
      <g transform="skewX(-14)">
        <text
          x="5"
          y="15.5"
          fill="#EF4444"
          fontFamily="'Barlow Condensed', sans-serif"
          fontWeight="800"
          fontSize="16"
          letterSpacing="0.8"
        >
          ESPN
        </text>
        <rect x="4" y="6.8" width="58" height="1.6" fill="#090B0E" />
      </g>
    </svg>
  );
}

const FONT_STACKS: Record<ResolvedBroadcastNetwork, React.CSSProperties> = {
  FOX_CFB: {
    fontFamily: "'FOX Custom', 'Teko', 'Barlow Condensed', sans-serif",
    fontWeight: 700,
    fontStyle: 'italic',
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
  FOX_NFL: {
    fontFamily: "'FOX Custom', 'Archivo Black', 'Work Sans', sans-serif",
    fontWeight: 800,
    fontStyle: 'normal',
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
  ESPN: {
    fontFamily: "'ESPN Ignite', 'Barlow Condensed', sans-serif",
    fontWeight: 700,
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
  ABC: {
    fontFamily: "'ESPN Ignite', 'Work Sans', sans-serif",
    fontWeight: 700,
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
  ESPN_MNF: {
    fontFamily: "'ESPN Ignite', 'Barlow Condensed', sans-serif",
    fontWeight: 800,
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
  CBS: {
    fontFamily: "'All-Pro Sans', 'FF DIN', 'Barlow', sans-serif",
    fontWeight: 800,
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
  NBC: {
    fontFamily: "'Ringside', 'Sky Text', 'Work Sans', sans-serif",
    fontWeight: 700,
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
  NBC_SNF: {
    fontFamily: "'Ringside', 'Work Sans', sans-serif",
    fontWeight: 800,
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
  THE_CW: {
    fontFamily: "'Rajdhani', 'Barlow Condensed', sans-serif",
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    fontVariantNumeric: 'tabular-nums',
  },
  NFHS: {
    fontFamily: "'Barlow Condensed', 'Work Sans', sans-serif",
    fontWeight: 700,
    textTransform: 'uppercase',
    fontVariantNumeric: 'tabular-nums',
  },
};

export const BroadcastScorebug: React.FC<BroadcastScorebugProps> = ({
  data,
  preferredNetwork,
  onChangeNetwork,
}) => {
  const [globalOverride, setGlobalOverride] = useState<BroadcastNetwork>(
    () => loadGlobalRetroSettings().broadcastNetwork ?? 'AUTO'
  );

  useEffect(() => {
    const onSettingsChanged = (e: Event) => {
      const next = (e as CustomEvent<{ broadcastNetwork?: BroadcastNetwork }>).detail;
      if (next && next.broadcastNetwork !== undefined) {
        setGlobalOverride(next.broadcastNetwork);
      }
    };
    window.addEventListener('rb_retro_settings_changed', onSettingsChanged);
    return () => window.removeEventListener('rb_retro_settings_changed', onSettingsChanged);
  }, []);

  const activeNet = resolveBroadcastNetwork(preferredNetwork, data.era, data.homeTeam.conference, {
    isPlayoff: data.isPlayoff,
    playoffRoundName: data.playoffRoundName,
    awayConference: data.awayTeam.conference,
    awayTeamId: data.awayTeam.id,
    homeTeamId: data.homeTeam.id,
    awayName: data.awayTeam.name,
    homeName: data.homeTeam.name,
    week: data.week,
    timeslot: data.timeslot,
    globalOverride,
  });

  const availableNets = getNetworksForEra(data.era);
  const cycleNetwork = () => {
    const ids = availableNets.map((n) => n.id);
    const curIdx = ids.indexOf(preferredNetwork);
    const activeIdx = curIdx >= 0 ? curIdx : ids.indexOf(activeNet);
    const next = ids[(activeIdx + 1) % ids.length] ?? 'AUTO';
    onChangeNetwork(next);
  };

  const awayColor = safeSolidTeamColor(data.awayTeam);
  const homeColor = safeSolidTeamColor(data.homeTeam);
  const awayRawPrimary = data.awayTeam.uniforms.home.shirt || awayColor;
  const homeRawPrimary = data.homeTeam.uniforms.home.shirt || homeColor;

  const awayScore = Math.round(data.awayScore || 0);
  const homeScore = Math.round(data.homeScore || 0);
  const clockStr = fmtClock(data.clockSeconds);
  const qtrStr = fmtQtr(data.quarter);
  const ddStr = fmtDownDist(data.down, data.yardsToGo);
  const safeDown = Math.max(1, Math.min(4, Math.round(data.down || 1)));
  const playClkEnabled = data.playClockEnabled !== false && data.playClockSeconds !== 0;
  const playClkVal = Math.max(0, Math.min(40, Math.round(data.playClockSeconds ?? 20)));
  const playClk = playClkEnabled ? String(playClkVal).padStart(2, '0') : 'OFF';
  const playClkLabel = playClkEnabled ? `:${playClk}` : 'OFF';
  const playClkLow = playClkEnabled && playClkVal <= 5;
  const spotStr = data.ballOnLabel || '';

  return (
    <div
      className="rb-broadcast-bug flex items-center justify-center select-none pointer-events-auto max-w-full"
      style={FONT_STACKS[activeNet]}
    >
      {/* 1. FOX COLLEGE FOOTBALL — Solid Metallic Obsidian & Chrome Trapezoid (NO TRANSLUCENCY) */}
      {activeNet === 'FOX_CFB' && (
        <div className="flex items-stretch h-[40px] text-white">
          {/* Main Metallic Obsidian Chassis with 16deg outward end-caps & 2px chrome border */}
          <div
            className="flex items-stretch h-full bg-[#0D0F13] border-2 border-[#C8CDD6] shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
            style={{ transform: 'skewX(-16deg)' }}
          >
            {/* Away Solid PrimaryColor Trapezoid */}
            <div
              className="flex items-center gap-2 px-3 h-full border-r-2 border-[#C8CDD6]"
              style={{ backgroundColor: awayColor }}
            >
              <div className="flex items-center gap-1.5" style={{ transform: 'skewX(16deg)' }}>
                <TeamLogo team={data.awayTeam} pxSize={22} />
                <div className="flex flex-col leading-none">
                  <div className="flex items-baseline gap-1">
                    {data.awayRank ? (
                      <span className="text-[11px] font-bold text-white/85">{data.awayRank}</span>
                    ) : null}
                    <span className="text-[17px] leading-[15px] font-bold tracking-wide text-white">
                      {data.awayTeam.shortName}
                    </span>
                  </div>
                  <div className="mt-[3px]">
                    <TimeoutBars count={data.awayTimeouts ?? 3} activeColor="#FACC15" barWidth={10} barHeight={2} />
                  </div>
                </div>
              </div>
            </div>

            {/* Away Dark Charcoal Score Pod */}
            <div className="flex items-center justify-center gap-1 px-2.5 bg-[#181B22] min-w-[44px] border-r-2 border-[#C8CDD6]">
              <div className="flex items-center gap-1" style={{ transform: 'skewX(16deg)' }}>
                {data.possession === 'away' && <PossessionTriangle dir="right" color="#FACC15" size={7} />}
                <span className="text-[24px] leading-none font-bold text-white tracking-tight">
                  {awayScore}
                </span>
              </div>
            </div>

            {/* Center Chrome FOX Shield w/ Dual 16deg Silver Divider Blades */}
            <button
              type="button"
              onClick={cycleNetwork}
              title="Click to cycle broadcast bug"
              className="px-3 h-full flex items-center justify-center bg-gradient-to-b from-[#303540] via-[#151922] to-[#0D0F13] border-r-2 border-[#C8CDD6] cursor-pointer hover:brightness-110"
            >
              <span
                className="text-[16px] leading-none font-bold tracking-wider text-[#F1F5F9]"
                style={{ transform: 'skewX(16deg)' }}
              >
                FOX
              </span>
            </button>

            {/* Home Dark Charcoal Score Pod */}
            <div className="flex items-center justify-center gap-1 px-2.5 bg-[#181B22] min-w-[44px] border-r-2 border-[#C8CDD6]">
              <div className="flex items-center gap-1" style={{ transform: 'skewX(16deg)' }}>
                <span className="text-[24px] leading-none font-bold text-white tracking-tight">
                  {homeScore}
                </span>
                {data.possession === 'home' && <PossessionTriangle dir="left" color="#FACC15" size={7} />}
              </div>
            </div>

            {/* Home Solid PrimaryColor Trapezoid */}
            <div
              className="flex items-center gap-2 px-3 h-full"
              style={{ backgroundColor: homeColor }}
            >
              <div className="flex items-center gap-1.5" style={{ transform: 'skewX(16deg)' }}>
                <div className="flex flex-col items-end leading-none">
                  <div className="flex items-baseline gap-1">
                    {data.homeRank ? (
                      <span className="text-[11px] font-bold text-white/85">{data.homeRank}</span>
                    ) : null}
                    <span className="text-[17px] leading-[15px] font-bold tracking-wide text-white">
                      {data.homeTeam.shortName}
                    </span>
                  </div>
                  <div className="mt-[3px]">
                    <TimeoutBars count={data.homeTimeouts ?? 3} activeColor="#FACC15" barWidth={10} barHeight={2} />
                  </div>
                </div>
                <TeamLogo team={data.homeTeam} pxSize={22} />
              </div>
            </div>
          </div>

          {/* Attached Right Situation Wing */}
          <div
            className="flex items-stretch h-full ml-1.5 bg-[#0D0F13] border-2 border-[#C8CDD6] shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
            style={{ transform: 'skewX(-16deg)' }}
          >
            <div className="flex items-center gap-2 px-2.5 bg-[#0D0F13] border-r-2 border-[#C8CDD6]">
              <div className="flex items-baseline gap-1.5" style={{ transform: 'skewX(16deg)' }}>
                <span className="text-[13px] leading-none text-[#C8CDD6]">{qtrStr}</span>
                <span className="text-[16px] leading-none text-white">{clockStr}</span>
              </div>
            </div>
            <div className="flex items-center px-2.5 bg-[#FACC15] text-[#090B0E] border-r-2 border-[#C8CDD6]">
              <span
                className="text-[16px] leading-none font-bold tracking-tight"
                style={{ transform: 'skewX(16deg)' }}
              >
                {ddStr}
              </span>
            </div>
            <div className="hidden sm:flex items-center px-2 bg-[#181B22] text-[#C8CDD6]">
              <span
                className={`text-[12px] leading-none whitespace-nowrap ${playClkLow ? 'text-[#EF4444]' : ''}`}
                style={{ transform: 'skewX(16deg)' }}
              >
                {spotStr ? `${spotStr} | ` : ''}{playClkLabel}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 2. FOX NFL — Modern Minimalist Smoked-Glass & Logo-First */}
      {activeNet === 'FOX_NFL' && (
        <div
          className="flex items-center h-[40px] px-3 gap-2.5 text-white border-y shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
          style={{
            backgroundColor: 'rgba(10, 12, 16, 0.85)',
            backdropFilter: 'blur(6px)',
            borderColor: 'rgba(255, 255, 255, 0.3)',
            borderRadius: '4px',
          }}
        >
          {/* Away Glow + 24x24 Logo + ABBR + 3 Timeout Bars */}
          <div className="flex items-center gap-2">
            <div
              className="flex items-center justify-center p-0.5"
              style={{
                background: `radial-gradient(circle, ${teamGlowRgba(awayRawPrimary, 0.72)} 0%, rgba(10,12,16,0) 72%)`,
                borderRadius: '9999px',
              }}
            >
              <TeamLogo team={data.awayTeam} pxSize={24} />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[13px] tracking-wide text-white font-extrabold">
                {data.awayTeam.shortName}
              </span>
              <div className="mt-1">
                <TimeoutBars
                  count={data.awayTimeouts ?? 3}
                  activeColor="#FACC15"
                  inactiveColor="rgba(255,255,255,0.22)"
                  barWidth={9}
                  barHeight={2}
                  pill
                />
              </div>
            </div>
          </div>

          {/* Away Score + Possession Arrow */}
          <div className="flex items-center gap-1 min-w-[34px] justify-end">
            {data.possession === 'away' && <PossessionTriangle dir="right" color="#FACC15" size={7} />}
            <span className="text-[20px] leading-none text-white">{awayScore}</span>
          </div>

          {/* Clean White FOX Wordmark */}
          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="px-2 py-0.5 border-x border-white/20 text-[13px] tracking-widest text-white hover:text-[#FACC15] cursor-pointer leading-none"
          >
            FOX
          </button>

          {/* Home Score + Possession Arrow */}
          <div className="flex items-center gap-1 min-w-[34px] justify-start">
            <span className="text-[20px] leading-none text-white">{homeScore}</span>
            {data.possession === 'home' && <PossessionTriangle dir="left" color="#FACC15" size={7} />}
          </div>

          {/* Home Glow + 24x24 Logo + ABBR + 3 Timeout Bars */}
          <div className="flex items-center gap-2">
            <div className="flex flex-col items-end leading-none">
              <span className="text-[13px] tracking-wide text-white font-extrabold">
                {data.homeTeam.shortName}
              </span>
              <div className="mt-1">
                <TimeoutBars
                  count={data.homeTimeouts ?? 3}
                  activeColor="#FACC15"
                  inactiveColor="rgba(255,255,255,0.22)"
                  barWidth={9}
                  barHeight={2}
                  pill
                />
              </div>
            </div>
            <div
              className="flex items-center justify-center p-0.5"
              style={{
                background: `radial-gradient(circle, ${teamGlowRgba(homeRawPrimary, 0.72)} 0%, rgba(10,12,16,0) 72%)`,
                borderRadius: '9999px',
              }}
            >
              <TeamLogo team={data.homeTeam} pxSize={24} />
            </div>
          </div>

          {/* Smoked Glass Quarter, Game Clock & Play Clock */}
          <div className="flex items-baseline gap-1.5 pl-2 border-l border-white/25 text-[12px] leading-none">
            <span className="text-white/75">{qtrStr}</span>
            <span className="text-white">{clockStr}</span>
            <span className={`pl-1 border-l border-white/20 ${playClkLow ? 'text-[#EF4444]' : 'text-white/75'}`}>
              {playClkLabel}
            </span>
          </div>

          {/* High-Contrast #FACC15 Pill */}
          <div
            className="bg-[#FACC15] text-[#090B0E] px-2.5 py-1 text-[11px] leading-none tracking-tight whitespace-nowrap"
            style={{ borderRadius: '9999px' }}
          >
            {ddStr}
          </div>
        </div>
      )}

      {/* 3. ESPN COLLEGE FOOTBALL — Full-Width Matte Black w/ Crimson Top Rule */}
      {activeNet === 'ESPN' && (
        <div
          className="flex items-stretch h-[40px] bg-[#090B0E] text-white shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
          style={{ borderTop: '2px solid #DC2626', borderBottom: '1px solid #232833' }}
        >
          {/* Away Module */}
          <div className="flex items-stretch border-r border-[#232833]">
            <div className="w-[5px] h-full shrink-0" style={{ backgroundColor: awayColor }} />
            <div className="flex items-center gap-2 px-2.5">
              <TeamLogo team={data.awayTeam} pxSize={22} />
              <div className="flex flex-col leading-none">
                <div className="flex items-baseline gap-1">
                  {data.awayRank ? (
                    <span className="text-[11px] text-[#9CA3AF] font-semibold">{data.awayRank}</span>
                  ) : null}
                  <span className="text-[15px] leading-none text-white tracking-wide">
                    {data.awayTeam.shortName}
                  </span>
                </div>
                <div className="mt-1">
                  <TimeoutBars count={data.awayTimeouts ?? 3} activeColor="#FFFFFF" barWidth={8} barHeight={2} />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-1 px-2.5 bg-[#161A22] min-w-[40px] border-l border-[#232833]">
              {data.possession === 'away' && <PossessionTriangle dir="right" color="#FBBF24" size={6} />}
              <span className="text-[20px] leading-none text-white">{awayScore}</span>
            </div>
          </div>

          {/* Home Module */}
          <div className="flex items-stretch border-r border-[#232833]">
            <div className="w-[5px] h-full shrink-0" style={{ backgroundColor: homeColor }} />
            <div className="flex items-center gap-2 px-2.5">
              <TeamLogo team={data.homeTeam} pxSize={22} />
              <div className="flex flex-col leading-none">
                <div className="flex items-baseline gap-1">
                  {data.homeRank ? (
                    <span className="text-[11px] text-[#9CA3AF] font-semibold">{data.homeRank}</span>
                  ) : null}
                  <span className="text-[15px] leading-none text-white tracking-wide">
                    {data.homeTeam.shortName}
                  </span>
                </div>
                <div className="mt-1">
                  <TimeoutBars count={data.homeTimeouts ?? 3} activeColor="#FFFFFF" barWidth={8} barHeight={2} />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-1 px-2.5 bg-[#161A22] min-w-[40px] border-l border-[#232833]">
              {data.possession === 'home' && <PossessionTriangle dir="right" color="#FBBF24" size={6} />}
              <span className="text-[20px] leading-none text-white">{homeScore}</span>
            </div>
          </div>

          {/* Situation & Network */}
          <div className="flex items-center gap-2 px-2.5 border-r border-[#232833] text-[14px] leading-none">
            <span className="text-[#9CA3AF]">{qtrStr}</span>
            <span className="text-white">{clockStr}</span>
          </div>

          <div
            className="flex items-center px-2.5 text-[14px] leading-none font-bold tracking-tight whitespace-nowrap"
            style={{
              backgroundColor: safeDown === 4 ? '#DC2626' : '#FBBF24',
              color: safeDown === 4 ? '#FFFFFF' : '#090B0E',
            }}
          >
            {ddStr}
          </div>

          <div className={`flex items-center px-2 border-l border-[#232833] text-[13px] leading-none ${playClkLow ? 'text-[#EF4444]' : 'text-[#9CA3AF]'}`}>
            {playClkLabel}
          </div>

          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="flex items-center justify-center px-2.5 border-l border-[#232833] bg-[#090B0E] hover:bg-[#161A22] cursor-pointer"
          >
            <EspnWordmark size={14} />
          </button>
        </div>
      )}

      {/* 4. ABC COLLEGE FOOTBALL — Clean Silver-White & Obsidian Saturday Bar */}
      {activeNet === 'ABC' && (
        <div
          className="flex items-stretch h-[40px] bg-[#0D1015] text-white shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
          style={{ borderTop: '2px solid #E2E8F0', borderBottom: '1px solid #232833' }}
        >
          {/* Away Module */}
          <div className="flex items-stretch border-r border-[#232833]">
            <div className="w-[5px] h-full shrink-0" style={{ backgroundColor: awayColor }} />
            <div className="flex items-center gap-2 px-2.5">
              <TeamLogo team={data.awayTeam} pxSize={22} />
              <div className="flex flex-col leading-none">
                <div className="flex items-baseline gap-1">
                  {data.awayRank ? (
                    <span className="text-[10px] text-[#94A3B8]">{data.awayRank}</span>
                  ) : null}
                  <span className="text-[13px] leading-none text-white">{data.awayTeam.shortName}</span>
                </div>
                <div className="mt-1">
                  <TimeoutBars count={data.awayTimeouts ?? 3} activeColor="#E2E8F0" barWidth={8} barHeight={2} />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-1 px-2.5 bg-[#161A22] min-w-[38px] border-l border-[#232833]">
              {data.possession === 'away' && <PossessionTriangle dir="right" color="#FBBF24" size={6} />}
              <span className="text-[18px] leading-none text-white">{awayScore}</span>
            </div>
          </div>

          {/* Home Module */}
          <div className="flex items-stretch border-r border-[#232833]">
            <div className="w-[5px] h-full shrink-0" style={{ backgroundColor: homeColor }} />
            <div className="flex items-center gap-2 px-2.5">
              <TeamLogo team={data.homeTeam} pxSize={22} />
              <div className="flex flex-col leading-none">
                <div className="flex items-baseline gap-1">
                  {data.homeRank ? (
                    <span className="text-[10px] text-[#94A3B8]">{data.homeRank}</span>
                  ) : null}
                  <span className="text-[13px] leading-none text-white">{data.homeTeam.shortName}</span>
                </div>
                <div className="mt-1">
                  <TimeoutBars count={data.homeTimeouts ?? 3} activeColor="#E2E8F0" barWidth={8} barHeight={2} />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-1 px-2.5 bg-[#161A22] min-w-[38px] border-l border-[#232833]">
              {data.possession === 'home' && <PossessionTriangle dir="right" color="#FBBF24" size={6} />}
              <span className="text-[18px] leading-none text-white">{homeScore}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-2.5 border-r border-[#232833] text-[12px] leading-none">
            <span className="text-[#CBD5E1]">{qtrStr}</span>
            <span className="text-white">{clockStr}</span>
          </div>

          <div
            className="flex items-center px-2.5 text-[12px] leading-none whitespace-nowrap"
            style={{
              backgroundColor: safeDown === 4 ? '#DC2626' : '#FBBF24',
              color: safeDown === 4 ? '#FFFFFF' : '#090B0E',
            }}
          >
            {ddStr}
          </div>

          <div className={`flex items-center px-2 border-l border-[#232833] text-[11px] leading-none ${playClkLow ? 'text-[#EF4444]' : 'text-[#94A3AF]'}`}>
            {playClkLabel}
          </div>

          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="flex items-center justify-center px-2.5 border-l border-[#232833] bg-[#0D1015] hover:bg-[#161A22] cursor-pointer"
          >
            <AbcCircleLogo />
          </button>
        </div>
      )}

      {/* 5. ESPN / ABC MONDAY NIGHT FOOTBALL — Dark Obsidian & Metallic Gold Bar */}
      {activeNet === 'ESPN_MNF' && (
        <div
          className="flex items-stretch h-[40px] bg-[#080A0E] text-white shadow-[0_4px_12px_rgba(0,0,0,0.9)]"
          style={{
            borderTop: '2px solid #D4AF37',
            borderBottom: '2px solid #991B1B',
          }}
        >
          {/* Away Solid Team Pod */}
          <div
            className="flex items-center gap-2 px-2.5 border-r border-[#2A2F3D]"
            style={{ backgroundColor: awayColor }}
          >
            <TeamLogo team={data.awayTeam} pxSize={22} />
            <div className="flex flex-col leading-none">
              <span className="text-[15px] leading-none text-white tracking-wide">
                {data.awayTeam.shortName}
              </span>
              <div className="mt-1">
                <TimeoutBars count={data.awayTimeouts ?? 3} activeColor="#D4AF37" barWidth={9} barHeight={2} />
              </div>
            </div>
            <div className="flex items-center gap-1 pl-1.5 min-w-[28px] justify-end">
              {data.possession === 'away' && <PossessionTriangle dir="right" color="#FACC15" size={6} />}
              <span className="text-[20px] leading-none text-white">{awayScore}</span>
            </div>
          </div>

          {/* Home Solid Team Pod */}
          <div
            className="flex items-center gap-2 px-2.5 border-r border-[#2A2F3D]"
            style={{ backgroundColor: homeColor }}
          >
            <TeamLogo team={data.homeTeam} pxSize={22} />
            <div className="flex flex-col leading-none">
              <span className="text-[15px] leading-none text-white tracking-wide">
                {data.homeTeam.shortName}
              </span>
              <div className="mt-1">
                <TimeoutBars count={data.homeTimeouts ?? 3} activeColor="#D4AF37" barWidth={9} barHeight={2} />
              </div>
            </div>
            <div className="flex items-center gap-1 pl-1.5 min-w-[28px] justify-end">
              {data.possession === 'home' && <PossessionTriangle dir="right" color="#FACC15" size={6} />}
              <span className="text-[20px] leading-none text-white">{homeScore}</span>
            </div>
          </div>

          {/* Clock Module */}
          <div className="flex items-center gap-2 px-2.5 bg-[#080A0E] border-r border-[#2A2F3D] text-[14px] leading-none">
            <span className="text-[#D4AF37]">{qtrStr}</span>
            <span className="text-white">{clockStr}</span>
            <span className={`pl-1.5 border-l border-[#2A2F3D] text-[12px] ${playClkLow ? 'text-[#EF4444]' : 'text-[#9CA3AF]'}`}>
              {playClkLabel}
            </span>
          </div>

          {/* Gold Down & Distance Box */}
          <div className="flex items-center px-2.5 bg-[#FACC15] text-[#080A0E] text-[14px] leading-none whitespace-nowrap">
            {ddStr}
          </div>

          {/* MNF Bug */}
          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="flex flex-col items-center justify-center px-2.5 bg-gradient-to-b from-[#991B1B] to-[#450A0A] border-l border-[#D4AF37] cursor-pointer leading-none hover:brightness-110"
          >
            <span className="text-[12px] tracking-wider text-[#FACC15]">MNF</span>
            <span className="text-[7px] tracking-widest text-white/90 mt-[1px]">ESPN·ABC</span>
          </button>
        </div>
      )}

      {/* 6. CBS NFL — Clean Floating Slate-Navy & Silver Hairline Bar */}
      {activeNet === 'CBS' && (
        <div
          className="flex items-stretch h-[40px] bg-[#0F172A] text-white shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
          style={{ borderTop: '2px solid #CBD5E1', borderBottom: '1px solid #334155' }}
        >
          {/* Away Team Block + Navy Score Box */}
          <div
            className="flex items-center gap-2 px-2.5 border-r border-[#1E293B]"
            style={{ backgroundColor: awayColor }}
          >
            <TeamLogo team={data.awayTeam} pxSize={22} />
            <div className="flex flex-col leading-none">
              <span className="text-[13px] leading-none text-white">{data.awayTeam.shortName}</span>
              <div className="flex items-center gap-1 mt-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{
                      width: '4px',
                      height: '4px',
                      borderRadius: '9999px',
                      backgroundColor: i < (data.awayTimeouts ?? 3) ? '#FFFFFF' : 'rgba(255,255,255,0.28)',
                      display: 'inline-block',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1.5 px-2.5 bg-[#0F172A] min-w-[44px] border-r border-[#334155]">
            {data.possession === 'away' && <FootballIcon color="#FACC15" size={10} />}
            <span className="text-[19px] leading-none text-white">{awayScore}</span>
          </div>

          {/* Home Team Block + Navy Score Box */}
          <div
            className="flex items-center gap-2 px-2.5 border-r border-[#1E293B]"
            style={{ backgroundColor: homeColor }}
          >
            <TeamLogo team={data.homeTeam} pxSize={22} />
            <div className="flex flex-col leading-none">
              <span className="text-[13px] leading-none text-white">{data.homeTeam.shortName}</span>
              <div className="flex items-center gap-1 mt-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{
                      width: '4px',
                      height: '4px',
                      borderRadius: '9999px',
                      backgroundColor: i < (data.homeTimeouts ?? 3) ? '#FFFFFF' : 'rgba(255,255,255,0.28)',
                      display: 'inline-block',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1.5 px-2.5 bg-[#0F172A] min-w-[44px] border-r border-[#334155]">
            {data.possession === 'home' && <FootballIcon color="#FACC15" size={10} />}
            <span className="text-[19px] leading-none text-white">{homeScore}</span>
          </div>

          {/* White CBS Eye Emblem */}
          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="flex items-center justify-center px-2.5 bg-[#0F172A] border-r border-[#334155] hover:bg-[#1E293B] cursor-pointer"
          >
            <CbsEyeLogo />
          </button>

          {/* Dark Clock Box */}
          <div className="flex items-center gap-1.5 px-2.5 bg-[#0F172A] border-r border-[#334155] text-[13px] leading-none">
            <span className="text-[#CBD5E1]">{qtrStr}</span>
            <span className="text-white">{clockStr}</span>
            <span className={`pl-1.5 border-l border-[#334155] text-[12px] ${playClkLow ? 'text-[#EF4444]' : 'text-[#94A3B8]'}`}>
              {playClkLabel}
            </span>
          </div>

          {/* Bright Gold Down & Distance Box */}
          <div className="flex items-center px-2.5 bg-[#FACC15] text-[#090B0E] text-[13px] leading-none whitespace-nowrap">
            {ddStr}
          </div>
        </div>
      )}

      {/* 7. NBC COLLEGE FOOTBALL — Rounded Midnight Navy & Gold Bar */}
      {activeNet === 'NBC' && (
        <div
          className="flex items-stretch h-[40px] bg-[#091126] text-white overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
          style={{
            borderRadius: '6px',
            border: '1px solid rgba(255,255,255,0.22)',
            borderTop: '2px solid #FBBF24',
          }}
        >
          {/* Away Block + Dark Score Box */}
          <div className="flex items-center gap-2 px-2.5" style={{ backgroundColor: awayColor }}>
            <TeamLogo team={data.awayTeam} pxSize={22} />
            <div className="flex flex-col leading-none">
              <div className="flex items-baseline gap-1">
                {data.awayRank ? (
                  <span className="text-[10px] text-[#FBBF24]">{data.awayRank}</span>
                ) : null}
                <span className="text-[13px] leading-none text-white">{data.awayTeam.shortName}</span>
              </div>
              <div className="mt-1">
                <TimeoutBars count={data.awayTimeouts ?? 3} activeColor="#FBBF24" barWidth={8} barHeight={2} />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1 px-2.5 bg-[#091126] min-w-[40px]">
            {data.possession === 'away' && <PossessionTriangle dir="right" color="#FBBF24" size={6} />}
            <span className="text-[18px] leading-none text-white">{awayScore}</span>
          </div>

          {/* Multicolor NBC Peacock Center Badge */}
          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="flex items-center justify-center px-2.5 border-x border-white/15 bg-[#060C1C] hover:bg-[#101C3D] cursor-pointer"
          >
            <NbcPeacockLogo width={22} />
          </button>

          {/* Home Block + Dark Score Box */}
          <div className="flex items-center justify-center gap-1 px-2.5 bg-[#091126] min-w-[40px]">
            <span className="text-[18px] leading-none text-white">{homeScore}</span>
            {data.possession === 'home' && <PossessionTriangle dir="left" color="#FBBF24" size={6} />}
          </div>
          <div className="flex items-center gap-2 px-2.5 border-r border-white/20" style={{ backgroundColor: homeColor }}>
            <div className="flex flex-col items-end leading-none">
              <div className="flex items-baseline gap-1">
                {data.homeRank ? (
                  <span className="text-[10px] text-[#FBBF24]">{data.homeRank}</span>
                ) : null}
                <span className="text-[13px] leading-none text-white">{data.homeTeam.shortName}</span>
              </div>
              <div className="mt-1">
                <TimeoutBars count={data.homeTimeouts ?? 3} activeColor="#FBBF24" barWidth={8} barHeight={2} />
              </div>
            </div>
            <TeamLogo team={data.homeTeam} pxSize={22} />
          </div>

          {/* Clock + Gold Down & Distance */}
          <div className="flex items-center gap-1.5 px-2.5 bg-[#091126] text-[12px] leading-none">
            <span className="text-[#CBD5E1]">{qtrStr}</span>
            <span className="text-white">{clockStr}</span>
            <span className={`pl-1.5 border-l border-white/15 ${playClkLow ? 'text-[#EF4444]' : 'text-[#94A3B8]'}`}>
              {playClkLabel}
            </span>
          </div>
          <div className="flex items-center px-2.5 bg-[#FBBF24] text-[#091126] text-[12px] leading-none whitespace-nowrap">
            {ddStr}
          </div>
        </div>
      )}

      {/* 8. NBC SUNDAY NIGHT FOOTBALL — Rounded Jet-Black & Multicolor-Trim Bar */}
      {activeNet === 'NBC_SNF' && (
        <div
          className="relative flex items-stretch h-[40px] bg-[#07090D] text-white overflow-hidden shadow-[0_6px_18px_rgba(0,0,0,0.92)]"
          style={{
            borderRadius: '6px',
            border: '1px solid rgba(255,255,255,0.28)',
          }}
        >
          {/* Subtle Multicolor Peacock Top Trim */}
          <div
            className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, #FACC15 0%, #F97316 20%, #EF4444 40%, #A855F7 60%, #2563EB 80%, #16A34A 100%)',
            }}
          />

          {/* Away Deep Team-Color Gradient Wing */}
          <div
            className="flex items-center gap-2 px-2.5 pt-[2px]"
            style={{
              background: `linear-gradient(135deg, ${awayColor} 0%, #0D111A 95%)`,
            }}
          >
            <TeamLogo team={data.awayTeam} pxSize={22} />
            <div className="flex flex-col leading-none">
              <span className="text-[13px] leading-none text-white">{data.awayTeam.shortName}</span>
              <div className="mt-1">
                <TimeoutBars count={data.awayTimeouts ?? 3} activeColor="#FACC15" barWidth={8} barHeight={2} />
              </div>
            </div>
          </div>

          {/* Away Black Score Box */}
          <div className="flex items-center justify-center gap-1 px-2.5 pt-[2px] bg-[#07090D] min-w-[40px]">
            {data.possession === 'away' && <PossessionTriangle dir="right" color="#FACC15" size={6} />}
            <span className="text-[19px] leading-none text-white">{awayScore}</span>
          </div>

          {/* NBC Peacock + SNF Center Shield */}
          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="flex flex-col items-center justify-center px-2.5 pt-[2px] border-x border-white/20 bg-[#0D1018] hover:bg-[#171C2B] cursor-pointer leading-none"
          >
            <NbcPeacockLogo width={18} />
            <span className="text-[8px] tracking-widest text-white mt-[1px]">SNF</span>
          </button>

          {/* Home Black Score Box */}
          <div className="flex items-center justify-center gap-1 px-2.5 pt-[2px] bg-[#07090D] min-w-[40px]">
            <span className="text-[19px] leading-none text-white">{homeScore}</span>
            {data.possession === 'home' && <PossessionTriangle dir="left" color="#FACC15" size={6} />}
          </div>

          {/* Home Deep Team-Color Gradient Wing */}
          <div
            className="flex items-center gap-2 px-2.5 pt-[2px] border-r border-white/20"
            style={{
              background: `linear-gradient(225deg, ${homeColor} 0%, #0D111A 95%)`,
            }}
          >
            <div className="flex flex-col items-end leading-none">
              <span className="text-[13px] leading-none text-white">{data.homeTeam.shortName}</span>
              <div className="mt-1">
                <TimeoutBars count={data.homeTimeouts ?? 3} activeColor="#FACC15" barWidth={8} barHeight={2} />
              </div>
            </div>
            <TeamLogo team={data.homeTeam} pxSize={22} />
          </div>

          {/* Clock + Gold Down & Distance */}
          <div className="flex items-center gap-1.5 px-2.5 pt-[2px] bg-[#07090D] text-[12px] leading-none">
            <span className="text-white/75">{qtrStr}</span>
            <span className="text-white">{clockStr}</span>
            <span className={`pl-1.5 border-l border-white/20 ${playClkLow ? 'text-[#EF4444]' : 'text-white/70'}`}>
              {playClkLabel}
            </span>
          </div>
          <div className="flex items-center px-2.5 pt-[2px] bg-[#FACC15] text-[#07090D] text-[12px] leading-none whitespace-nowrap">
            {ddStr}
          </div>
        </div>
      )}

      {/* 9. THE CW COLLEGE FOOTBALL — Jet-Black & Electric Orange Geometric Bar */}
      {activeNet === 'THE_CW' && (
        <div
          className="flex items-stretch h-[39px] bg-[#08090C] text-white shadow-[0_3px_10px_rgba(0,0,0,0.88)]"
          style={{ border: '1.5px solid #FF5500' }}
        >
          {/* Electric Orange CW Accent Tab */}
          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="flex items-center justify-center px-2.5 bg-[#FF5500] text-[#08090C] text-[13px] leading-none font-bold hover:brightness-110 cursor-pointer"
          >
            CW
          </button>

          {/* Away PrimaryColor Strip + Logo + Corner Rank + ABBR + 3 Pips + Score */}
          <div className="flex items-center border-l border-white/25">
            <div className="w-[5px] h-full shrink-0" style={{ backgroundColor: awayColor }} />
            <div className="flex items-center gap-2 px-2.5">
              <div className="relative flex items-center">
                <TeamLogo team={data.awayTeam} pxSize={22} />
                {data.awayRank ? (
                  <span className="text-[9px] text-[#FF5500] font-bold self-start -mt-0.5 ml-0.5 leading-none">
                    {data.awayRank}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-[14px] leading-none text-white">{data.awayTeam.shortName}</span>
                <div className="mt-1">
                  <TimeoutBars count={data.awayTimeouts ?? 3} activeColor="#FF5500" barWidth={8} barHeight={2} />
                </div>
              </div>
              <div className="flex items-center gap-1 pl-1 min-w-[26px] justify-end">
                {data.possession === 'away' && <PossessionTriangle dir="right" color="#FF5500" size={6} />}
                <span className="text-[19px] leading-none text-white">{awayScore}</span>
              </div>
            </div>
          </div>

          {/* Home PrimaryColor Strip + Logo + Corner Rank + ABBR + 3 Pips + Score */}
          <div className="flex items-center border-l border-white/25">
            <div className="w-[5px] h-full shrink-0" style={{ backgroundColor: homeColor }} />
            <div className="flex items-center gap-2 px-2.5">
              <div className="relative flex items-center">
                <TeamLogo team={data.homeTeam} pxSize={22} />
                {data.homeRank ? (
                  <span className="text-[9px] text-[#FF5500] font-bold self-start -mt-0.5 ml-0.5 leading-none">
                    {data.homeRank}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-[14px] leading-none text-white">{data.homeTeam.shortName}</span>
                <div className="mt-1">
                  <TimeoutBars count={data.homeTimeouts ?? 3} activeColor="#FF5500" barWidth={8} barHeight={2} />
                </div>
              </div>
              <div className="flex items-center gap-1 pl-1 min-w-[26px] justify-end">
                {data.possession === 'home' && <PossessionTriangle dir="right" color="#FF5500" size={6} />}
                <span className="text-[19px] leading-none text-white">{homeScore}</span>
              </div>
            </div>
          </div>

          {/* Clock Box */}
          <div className="flex items-center gap-1.5 px-2.5 border-l border-white/25 bg-[#08090C] text-[13px] leading-none">
            <span className="text-white/75">{qtrStr}</span>
            <span className="text-white">{clockStr}</span>
            <span className={`pl-1.5 border-l border-white/20 text-[12px] ${playClkLow ? 'text-[#EF4444]' : 'text-white/70'}`}>
              {playClkLabel}
            </span>
          </div>

          {/* Electric Orange Down & Distance Box */}
          <div className="flex items-center px-2.5 border-l border-white/25 bg-[#FF5500] text-[#08090C] text-[13px] leading-none whitespace-nowrap">
            {ddStr}
          </div>
        </div>
      )}

      {/* 10. NFHS NETWORK (HIGH SCHOOL) — Classic Varsity Navy & Royal Blue Bar */}
      {activeNet === 'NFHS' && (
        <div
          className="flex items-stretch h-[39px] bg-[#0F172A] text-white shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
          style={{
            borderTop: '2px solid #1D4ED8',
            borderBottom: '1px solid #FFFFFF',
            borderLeft: '1px solid #1D4ED8',
            borderRight: '1px solid #1D4ED8',
          }}
        >
          {/* Royal Blue NFHS Tag */}
          <button
            type="button"
            onClick={cycleNetwork}
            title="Click to cycle broadcast bug"
            className="flex flex-col items-center justify-center px-2.5 bg-[#1D4ED8] hover:bg-[#2563EB] border-r border-white/40 cursor-pointer leading-none"
          >
            <span className="text-[12px] tracking-wider text-white">NFHS</span>
            <span className="text-[7px] tracking-widest text-[#93C5FD] mt-[1px]">NET</span>
          </button>

          {/* Away PrimaryColor Box */}
          <div
            className="flex items-center gap-2 px-2.5 border-r border-white/30"
            style={{ backgroundColor: awayColor }}
          >
            <TeamLogo team={data.awayTeam} pxSize={22} />
            <div className="flex flex-col leading-none">
              <span
                className="text-[14px] leading-none text-white"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.9)' }}
              >
                {data.awayTeam.shortName}
              </span>
              <div className="mt-1">
                <TimeoutBars count={data.awayTimeouts ?? 3} activeColor="#FACC15" barWidth={8} barHeight={2} />
              </div>
            </div>
            <div className="flex items-center gap-1 pl-1.5 min-w-[34px] justify-end bg-black/35 px-2 h-full ml-1">
              {data.possession === 'away' && <PossessionTriangle dir="right" color="#FACC15" size={6} />}
              <span
                className="text-[19px] leading-none text-white tabular-nums"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
              >
                {awayScore}
              </span>
            </div>
          </div>

          {/* Home PrimaryColor Box */}
          <div
            className="flex items-center gap-2 px-2.5 border-r border-white/30"
            style={{ backgroundColor: homeColor }}
          >
            <TeamLogo team={data.homeTeam} pxSize={22} />
            <div className="flex flex-col leading-none">
              <span
                className="text-[14px] leading-none text-white"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.9)' }}
              >
                {data.homeTeam.shortName}
              </span>
              <div className="mt-1">
                <TimeoutBars count={data.homeTimeouts ?? 3} activeColor="#FACC15" barWidth={8} barHeight={2} />
              </div>
            </div>
            <div className="flex items-center gap-1 pl-1.5 min-w-[34px] justify-end bg-black/35 px-2 h-full ml-1">
              {data.possession === 'home' && <PossessionTriangle dir="right" color="#FACC15" size={6} />}
              <span
                className="text-[19px] leading-none text-white tabular-nums"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
              >
                {homeScore}
              </span>
            </div>
          </div>

          {/* Dark Quarter & Clock Box */}
          <div className="flex items-center gap-1.5 px-2.5 bg-[#0F172A] border-r border-white/30 text-[13px] leading-none">
            <span className="text-[#93C5FD]">QTR {Math.max(1, data.quarter)}</span>
            <span className="text-white">{clockStr}</span>
            <span className={`pl-1.5 border-l border-white/25 text-[12px] ${playClkLow ? 'text-[#EF4444]' : 'text-[#93C5FD]'}`}>
              {playClkLabel}
            </span>
          </div>

          {/* Gold Down & Distance Box */}
          <div className="flex items-center px-2.5 bg-[#FACC15] text-[#0F172A] text-[13px] leading-none whitespace-nowrap">
            {ddStr}
          </div>
        </div>
      )}
    </div>
  );
};
