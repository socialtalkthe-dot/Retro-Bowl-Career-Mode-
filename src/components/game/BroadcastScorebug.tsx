import React from 'react';
import { BroadcastNetwork, CareerEra, LeagueTeam } from '../../types/career';
import { getNetworksForEra, resolveBroadcastNetwork } from '../../engine/fieldDesigner';
import { TeamLogo } from '../shared/TeamLogo';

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
  down: number;
  yardsToGo: number;
  ballOnLabel?: string; // e.g. "OWN 25", "OPP 32"
  possession: 'away' | 'home';
  awayTimeouts?: number;
  homeTimeouts?: number;
  era: CareerEra;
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
  return getRelativeLuminance(hex) > 0.52;
}

function getContrastTextColor(hex: string): string {
  return isLightHex(hex) ? '#0F172A' : '#FFFFFF';
}

function getContrastMutedColor(hex: string): string {
  return isLightHex(hex) ? '#334155' : 'rgba(255,255,255,0.78)';
}

function getContrastRankColor(hex: string): string {
  return isLightHex(hex) ? '#B45309' : '#FFDD00';
}

function getContrastShadowClass(hex: string): string {
  return isLightHex(hex) ? '' : 'drop-shadow-[1px_1px_0_#000]';
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function fmtQtr(q: number): string {
  if (q === 1) return '1ST';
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

function TimeoutTicks({ count = 3, lightBg = false }: { count?: number; lightBg?: boolean }) {
  return (
    <div className="flex items-center gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`h-[3px] w-3.5 ${
            i < count
              ? lightBg
                ? 'bg-[#B45309]'
                : 'bg-[#ffdd00]'
              : lightBg
                ? 'bg-[#0F172A]/25'
                : 'bg-white/25'
          }`}
        />
      ))}
    </div>
  );
}

export const BroadcastScorebug: React.FC<BroadcastScorebugProps> = ({
  data,
  preferredNetwork,
  onChangeNetwork,
}) => {
  const activeNet = resolveBroadcastNetwork(
    preferredNetwork,
    data.era,
    data.homeTeam.conference,
    false
  );
  const availableNets = getNetworksForEra(data.era);
  const awayBg = data.awayTeam.uniforms.home.shirt;
  const homeBg = data.homeTeam.uniforms.home.shirt;
  const awayLight = isLightHex(awayBg);
  const homeLight = isLightHex(homeBg);
  const awayText = getContrastTextColor(awayBg);
  const homeText = getContrastTextColor(homeBg);
  const awayMuted = getContrastMutedColor(awayBg);
  const homeMuted = getContrastMutedColor(homeBg);
  const awayRankCol = getContrastRankColor(awayBg);
  const homeRankCol = getContrastRankColor(homeBg);
  const awayShadow = getContrastShadowClass(awayBg);
  const homeShadow = getContrastShadowClass(homeBg);

  const awayScore = Math.round(data.awayScore || 0);
  const homeScore = Math.round(data.homeScore || 0);
  const clockStr = fmtClock(data.clockSeconds);
  const qtrStr = fmtQtr(data.quarter);
  const ddStr = fmtDownDist(data.down, data.yardsToGo);
  const playClk = Math.max(1, Math.min(40, Math.round(data.playClockSeconds ?? 25)));

  const cycleNetwork = () => {
    const ids = availableNets.map((n) => n.id);
    const idx = ids.indexOf(preferredNetwork);
    const next = ids[(idx + 1) % ids.length] ?? 'AUTO';
    onChangeNetwork(next);
  };

  return (
    <div className="flex flex-col items-center select-none pointer-events-auto">
      {/* NFHS NETWORK (High School) */}
      {activeNet === 'NFHS' && (
        <div className="flex items-stretch bg-[#14171c] border-2 border-[#e2e8f0] shadow-[0_3px_0_#000] text-white">
          <div
            className="flex items-center gap-2 px-3 py-1.5 border-r border-white/15"
            style={{ borderLeft: `6px solid ${awayBg}` }}
          >
            <TeamLogo team={data.awayTeam} size="xs" />
            <div className="flex flex-col leading-none">
              <div className="flex items-center gap-1">
                <span className="font-pixel text-[10px] tracking-wider uppercase text-white">
                  {data.awayTeam.shortName}
                </span>
                {data.possession === 'away' && <span className="w-1.5 h-1.5 bg-[#ffdd00]" />}
              </div>
              {data.awayRecord && (
                <span className="font-pixel text-[7px] text-white/70 mt-0.5">{data.awayRecord}</span>
              )}
            </div>
            <span className="bg-white text-[#0F172A] font-pixel text-sm px-2 py-0.5 tabular-nums">
              {awayScore}
            </span>
          </div>

          <div
            className="flex items-center gap-2 px-3 py-1.5 border-r border-white/15"
            style={{ borderLeft: `6px solid ${homeBg}` }}
          >
            <TeamLogo team={data.homeTeam} size="xs" />
            <div className="flex flex-col leading-none">
              <div className="flex items-center gap-1">
                <span className="font-pixel text-[10px] tracking-wider uppercase text-white">
                  {data.homeTeam.shortName}
                </span>
                {data.possession === 'home' && <span className="w-1.5 h-1.5 bg-[#ffdd00]" />}
              </div>
              {data.homeRecord && (
                <span className="font-pixel text-[7px] text-white/70 mt-0.5">{data.homeRecord}</span>
              )}
            </div>
            <span className="bg-white text-[#0F172A] font-pixel text-sm px-2 py-0.5 tabular-nums">
              {homeScore}
            </span>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-1.5 bg-[#1e242d]">
            <span className="font-pixel text-[9px] text-[#ffdd00]">{qtrStr}</span>
            <span className="font-pixel text-[10px] tabular-nums text-white">{clockStr}</span>
            <span className="font-pixel text-[9px] text-[#93c5fd]">{ddStr}</span>
          </div>

          <button
            type="button"
            onClick={cycleNetwork}
            title="Switch TV Scorebug"
            className="px-2.5 py-1 bg-[#0a2351] hover:bg-[#143778] border-l border-white/25 flex flex-col items-center justify-center cursor-pointer"
          >
            <span className="font-pixel text-[8px] text-white leading-none">NFHS</span>
            <span className="font-pixel text-[6px] text-sky-300 leading-none mt-1">NET</span>
          </button>
        </div>
      )}

      {/* ESPN (Authentic RBC27 Bottom Broadcast Bar) */}
      {activeNet === 'ESPN' && (
        <div className="flex flex-col items-center">
          <div className="flex items-stretch bg-[#14161c] border-2 border-[#cbd5e1] shadow-[0_3px_0_#000]">
            {/* Away */}
            <div
              className="flex items-center gap-2.5 px-3 py-1.5 min-w-[165px] justify-between border-r border-white/20"
              style={{ backgroundColor: awayBg, color: awayText }}
            >
              <div className="flex items-center gap-2">
                <TeamLogo team={data.awayTeam} size="xs" />
                <div className="flex flex-col leading-none">
                  <div className="flex items-center gap-1.5">
                    {data.awayRank ? (
                      <span className="font-pixel text-[8px]" style={{ color: awayRankCol }}>
                        {data.awayRank}
                      </span>
                    ) : null}
                    <span className={`font-pixel text-[11px] ${awayShadow}`} style={{ color: awayText }}>
                      {data.awayTeam.shortName}
                    </span>
                    {data.possession === 'away' && (
                      <span
                        className="w-1.5 h-1.5"
                        style={{ backgroundColor: awayLight ? '#B45309' : '#ffdd00' }}
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <TimeoutTicks count={data.awayTimeouts ?? 3} lightBg={awayLight} />
                    {data.awayRecord && (
                      <span className="font-pixel text-[7px]" style={{ color: awayMuted }}>
                        {data.awayRecord}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <span
                className={`font-pixel text-lg tabular-nums ${awayShadow}`}
                style={{ color: awayText }}
              >
                {awayScore}
              </span>
            </div>

            {/* Center Situation Box */}
            <div className="flex flex-col items-center justify-center px-3 py-1 bg-[#181a20] text-white border-r border-white/20 min-w-[126px]">
              <div className="bg-[#b45309] border border-[#fbbf24] px-2 py-0.5 font-pixel text-[8px] text-white leading-none mb-1">
                {ddStr}
              </div>
              <div className="flex items-center gap-2 font-pixel text-[9px]">
                <span className="text-[#fbbf24]">{qtrStr}</span>
                <span className="tabular-nums text-white">{clockStr}</span>
                <span className="text-[7px] text-white/70 tabular-nums">:{playClk}</span>
                <button
                  type="button"
                  onClick={cycleNetwork}
                  title="Switch TV Scorebug"
                  className="font-pixel text-[7px] italic text-[#ef4444] hover:text-white cursor-pointer"
                >
                  ESPN
                </button>
              </div>
            </div>

            {/* Home */}
            <div
              className="flex items-center gap-2.5 px-3 py-1.5 min-w-[165px] justify-between"
              style={{ backgroundColor: homeBg, color: homeText }}
            >
              <span
                className={`font-pixel text-lg tabular-nums ${homeShadow}`}
                style={{ color: homeText }}
              >
                {homeScore}
              </span>
              <div className="flex items-center gap-2">
                <div className="flex flex-col items-end leading-none">
                  <div className="flex items-center gap-1.5">
                    {data.possession === 'home' && (
                      <span
                        className="w-1.5 h-1.5"
                        style={{ backgroundColor: homeLight ? '#B45309' : '#ffdd00' }}
                      />
                    )}
                    {data.homeRank ? (
                      <span className="font-pixel text-[8px]" style={{ color: homeRankCol }}>
                        {data.homeRank}
                      </span>
                    ) : null}
                    <span className={`font-pixel text-[11px] ${homeShadow}`} style={{ color: homeText }}>
                      {data.homeTeam.shortName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {data.homeRecord && (
                      <span className="font-pixel text-[7px]" style={{ color: homeMuted }}>
                        {data.homeRecord}
                      </span>
                    )}
                    <TimeoutTicks count={data.homeTimeouts ?? 3} lightBg={homeLight} />
                  </div>
                </div>
                <TeamLogo team={data.homeTeam} size="xs" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FOX CFB */}
      {activeNet === 'FOX_CFB' && (
        <div className="flex items-stretch bg-[#0d111a] border-2 border-[#e2e8f0] shadow-[0_3px_0_#000]">
          <div
            className="flex items-center gap-2 px-3 py-1.5"
            style={{ backgroundColor: awayBg, color: awayText }}
          >
            <TeamLogo team={data.awayTeam} size="xs" />
            <div className="flex flex-col leading-none">
              <div className="flex items-center gap-1">
                {data.awayRank ? (
                  <span className="font-pixel text-[8px]" style={{ color: awayRankCol }}>
                    {data.awayRank}
                  </span>
                ) : null}
                <span className="font-pixel text-[11px]" style={{ color: awayText }}>
                  {data.awayTeam.shortName}
                </span>
                {data.possession === 'away' && (
                  <span
                    className="w-1.5 h-1.5"
                    style={{ backgroundColor: awayLight ? '#B45309' : '#ffdd00' }}
                  />
                )}
              </div>
              <div className="mt-1">
                <TimeoutTicks count={data.awayTimeouts ?? 3} lightBg={awayLight} />
              </div>
            </div>
            <span className="font-pixel text-lg ml-1 tabular-nums" style={{ color: awayText }}>
              {awayScore}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center px-3 py-1 bg-[#1e293b] text-white border-x border-white/25 min-w-[120px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cycleNetwork}
                className="font-pixel text-[8px] text-[#ffdd00] hover:text-white cursor-pointer"
                title="Switch TV Scorebug"
              >
                FOX
              </button>
              <span className="font-pixel text-[9px] tabular-nums text-white">
                {qtrStr} {clockStr}
              </span>
            </div>
            <div className="font-pixel text-[8px] text-[#ffdd00] mt-1">{ddStr}</div>
          </div>

          <div
            className="flex items-center gap-2 px-3 py-1.5"
            style={{ backgroundColor: homeBg, color: homeText }}
          >
            <span className="font-pixel text-lg mr-1 tabular-nums" style={{ color: homeText }}>
              {homeScore}
            </span>
            <div className="flex flex-col items-end leading-none">
              <div className="flex items-center gap-1">
                {data.possession === 'home' && (
                  <span
                    className="w-1.5 h-1.5"
                    style={{ backgroundColor: homeLight ? '#B45309' : '#ffdd00' }}
                  />
                )}
                {data.homeRank ? (
                  <span className="font-pixel text-[8px]" style={{ color: homeRankCol }}>
                    {data.homeRank}
                  </span>
                ) : null}
                <span className="font-pixel text-[11px]" style={{ color: homeText }}>
                  {data.homeTeam.shortName}
                </span>
              </div>
              <div className="mt-1">
                <TimeoutTicks count={data.homeTimeouts ?? 3} lightBg={homeLight} />
              </div>
            </div>
            <TeamLogo team={data.homeTeam} size="xs" />
          </div>
        </div>
      )}

      {/* THE CW */}
      {activeNet === 'THE_CW' && (
        <div className="flex items-stretch bg-[#141414] border-2 border-white shadow-[0_3px_0_#000]">
          <div
            className="flex items-center gap-2.5 px-3 py-1.5"
            style={{ backgroundColor: awayBg, color: awayText }}
          >
            <span className="font-pixel text-[10px]" style={{ color: awayText }}>
              {data.awayTeam.shortName}
            </span>
            {data.possession === 'away' && (
              <span
                className="w-1.5 h-1.5"
                style={{ backgroundColor: awayLight ? '#B45309' : '#ffdd00' }}
              />
            )}
            <span className="font-pixel text-base tabular-nums" style={{ color: awayText }}>
              {awayScore}
            </span>
          </div>
          <button
            type="button"
            onClick={cycleNetwork}
            title="Switch TV Scorebug"
            className="bg-[#f97316] hover:bg-[#fb923c] text-[#0F172A] font-pixel text-[9px] px-2.5 py-1 flex items-center cursor-pointer"
          >
            THE CW
          </button>
          <div
            className="flex items-center gap-2.5 px-3 py-1.5"
            style={{ backgroundColor: homeBg, color: homeText }}
          >
            <span className="font-pixel text-base tabular-nums" style={{ color: homeText }}>
              {homeScore}
            </span>
            {data.possession === 'home' && (
              <span
                className="w-1.5 h-1.5"
                style={{ backgroundColor: homeLight ? '#B45309' : '#ffdd00' }}
              />
            )}
            <span className="font-pixel text-[10px]" style={{ color: homeText }}>
              {data.homeTeam.shortName}
            </span>
          </div>
          <div className="bg-[#b91c1c] text-white border-l-2 border-white px-3 py-1.5 flex items-center gap-2.5">
            <span className="font-pixel text-[9px] tabular-nums">
              {qtrStr} {clockStr}
            </span>
            <span className="font-pixel text-[9px] text-[#ffdd00]">{ddStr}</span>
          </div>
        </div>
      )}

      {/* CBS SPORTS */}
      {activeNet === 'CBS' && (
        <div className="flex flex-col items-center">
          <div className="bg-[#7f1d1d] border-2 border-[#e2e8f0] border-b-0 px-3 py-0.5 font-pixel text-[8px] text-white tracking-wider">
            {ddStr} {data.ballOnLabel ? `· ${data.ballOnLabel}` : ''}
          </div>
          <div className="flex items-stretch bg-[#1e293b] border-2 border-white shadow-[0_3px_0_#000]">
            <div
              className="flex items-center gap-2.5 px-3 py-1.5"
              style={{ backgroundColor: awayBg, color: awayText }}
            >
              <TeamLogo team={data.awayTeam} size="xs" />
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-1">
                  <span className="font-pixel text-[10px]" style={{ color: awayText }}>
                    {data.awayTeam.shortName}
                  </span>
                  {data.possession === 'away' && (
                    <span
                      className="w-1.5 h-1.5"
                      style={{ backgroundColor: awayLight ? '#B45309' : '#ffdd00' }}
                    />
                  )}
                </div>
                <div className="mt-1">
                  <TimeoutTicks count={data.awayTimeouts ?? 3} lightBg={awayLight} />
                </div>
              </div>
              <span className="font-pixel text-lg tabular-nums" style={{ color: awayText }}>
                {awayScore}
              </span>
            </div>

            <div className="px-3 py-1 bg-[#0f172a] border-x-2 border-white flex flex-col items-center justify-center">
              <div className="font-pixel text-[9px] text-white tabular-nums">
                <span className="text-[#ffdd00]">{qtrStr}</span> {clockStr}{' '}
                <span className="text-white/60 text-[8px]">:{playClk}</span>
              </div>
              <button
                type="button"
                onClick={cycleNetwork}
                title="Switch TV Scorebug"
                className="font-pixel text-[7px] text-[#93c5fd] hover:text-white mt-1 cursor-pointer"
              >
                CBS SPORTS
              </button>
            </div>

            <div
              className="flex items-center gap-2.5 px-3 py-1.5"
              style={{ backgroundColor: homeBg, color: homeText }}
            >
              <span className="font-pixel text-lg tabular-nums" style={{ color: homeText }}>
                {homeScore}
              </span>
              <div className="flex flex-col items-end">
                <div className="flex items-center gap-1">
                  {data.possession === 'home' && (
                    <span
                      className="w-1.5 h-1.5"
                      style={{ backgroundColor: homeLight ? '#B45309' : '#ffdd00' }}
                    />
                  )}
                  <span className="font-pixel text-[10px]" style={{ color: homeText }}>
                    {data.homeTeam.shortName}
                  </span>
                </div>
                <div className="mt-1">
                  <TimeoutTicks count={data.homeTimeouts ?? 3} lightBg={homeLight} />
                </div>
              </div>
              <TeamLogo team={data.homeTeam} size="xs" />
            </div>
          </div>
        </div>
      )}

      {/* FOX NFL */}
      {activeNet === 'FOX_NFL' && (
        <div className="flex flex-col items-center">
          <div className="bg-[#dc2626] border-2 border-white border-b-0 px-3 py-0.5 flex items-center gap-2 font-pixel text-[8px] text-white">
            <span>{ddStr}</span>
            <span className="text-[#ffdd00]">:{playClk}</span>
          </div>
          <div className="flex items-stretch bg-[#090d16] border-2 border-white shadow-[0_3px_0_#000]">
            <div
              className="flex items-center gap-2.5 px-3 py-1.5 border-r border-white/25"
              style={{ backgroundColor: awayBg, color: awayText }}
            >
              <TeamLogo team={data.awayTeam} size="xs" />
              <div className="flex flex-col leading-none">
                <div className="flex items-center gap-1">
                  <span className="font-pixel text-[11px]" style={{ color: awayText }}>
                    {data.awayTeam.shortName}
                  </span>
                  {data.possession === 'away' && (
                    <span
                      className="w-1.5 h-1.5"
                      style={{ backgroundColor: awayLight ? '#B45309' : '#ffdd00' }}
                    />
                  )}
                </div>
                <div className="mt-1">
                  <TimeoutTicks count={data.awayTimeouts ?? 3} lightBg={awayLight} />
                </div>
              </div>
              <span className="font-pixel text-lg tabular-nums" style={{ color: awayText }}>
                {awayScore}
              </span>
            </div>

            <button
              type="button"
              onClick={cycleNetwork}
              title="Switch TV Scorebug"
              className="px-3 py-1 bg-[#111827] hover:bg-[#1e293b] text-white flex flex-col items-center justify-center cursor-pointer"
            >
              <span className="font-pixel text-[8px] text-[#93c5fd]">FOX</span>
              <span className="font-pixel text-[9px] text-[#ffdd00] mt-0.5">{qtrStr}</span>
              <span className="font-pixel text-[10px] tabular-nums">{clockStr}</span>
            </button>

            <div
              className="flex items-center gap-2.5 px-3 py-1.5 border-l border-white/25"
              style={{ backgroundColor: homeBg, color: homeText }}
            >
              <span className="font-pixel text-lg tabular-nums" style={{ color: homeText }}>
                {homeScore}
              </span>
              <div className="flex flex-col items-end leading-none">
                <div className="flex items-center gap-1">
                  {data.possession === 'home' && (
                    <span
                      className="w-1.5 h-1.5"
                      style={{ backgroundColor: homeLight ? '#B45309' : '#ffdd00' }}
                    />
                  )}
                  <span className="font-pixel text-[11px]" style={{ color: homeText }}>
                    {data.homeTeam.shortName}
                  </span>
                </div>
                <div className="mt-1">
                  <TimeoutTicks count={data.homeTimeouts ?? 3} lightBg={homeLight} />
                </div>
              </div>
              <TeamLogo team={data.homeTeam} size="xs" />
            </div>
          </div>
        </div>
      )}

      {/* NBC SUNDAY NIGHT FOOTBALL */}
      {activeNet === 'NBC_SNF' && (
        <div className="flex items-stretch bg-[#081633] border-2 border-[#93c5fd] shadow-[0_3px_0_#000] text-white">
          <div
            className="flex items-center gap-2 px-3 py-1.5"
            style={{ borderBottom: `4px solid ${awayBg}` }}
          >
            <TeamLogo team={data.awayTeam} size="xs" />
            <span className="font-pixel text-[10px] text-white">{data.awayTeam.shortName}</span>
            <TimeoutTicks count={data.awayTimeouts ?? 3} />
            <span className="font-pixel text-base text-[#ffdd00] tabular-nums">{awayScore}</span>
          </div>
          <button
            type="button"
            onClick={cycleNetwork}
            title="Switch TV Scorebug"
            className="px-3 py-1 bg-[#0f295c] hover:bg-[#173b82] border-x border-white/25 flex flex-col items-center justify-center cursor-pointer"
          >
            <span className="font-pixel text-[7px] text-[#fbbf24]">NBC SNF</span>
            <span className="font-pixel text-[9px] tabular-nums mt-0.5 text-white">
              {qtrStr} {clockStr}
            </span>
          </button>
          <div
            className="flex items-center gap-2 px-3 py-1.5"
            style={{ borderBottom: `4px solid ${homeBg}` }}
          >
            <span className="font-pixel text-base text-[#ffdd00] tabular-nums">{homeScore}</span>
            <TimeoutTicks count={data.homeTimeouts ?? 3} />
            <span className="font-pixel text-[10px] text-white">{data.homeTeam.shortName}</span>
            <TeamLogo team={data.homeTeam} size="xs" />
          </div>
          <div className="px-2.5 py-1.5 bg-[#facc15] text-[#0F172A] font-pixel text-[8px] flex items-center">
            {ddStr}
          </div>
        </div>
      )}
    </div>
  );
};
