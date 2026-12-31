import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CareerSave,
  DatingCandidate,
  DatingPersonality,
  SnapgramCategory,
  TicTacCategory,
  UTubeCategory,
} from '../../types/career';
import {
  DATING_POOL_SIZE,
  PERSONALITY_META,
  selectTenMatchesForPlayer,
} from '../../engine/datingPoolEngine';
import { getTeamByIdForEra } from '../../data/teams';
import { TeamLogo } from '../shared/TeamLogo';
import { DatingFacePortrait } from '../shared/DatingFacePortrait';
import {
  askOutCandidate,
  createTicTacVideo,
  createUserSnapgramPost,
  DatingActivityKind,
  DmTarget,
  ensureDatingCandidateInSave,
  ensureLifeState,
  formatFollowers,
  getChemistryBondsSummary,
  getFreeActions,
  markMessageRead,
  MAX_WEEKLY_ACTION_POINTS,
  openOrCreateDmThread,
  performDatingActivity,
  performPhoneLifeAction,
  publishUTubeVideo,
  rankSnapgramFeed,
  replyToPhoneMessage,
  replyToSnapgramPost,
  sendDmMessage,
  sendTrashTalk,
  signPhoneNilDeal,
  talkWithCandidate,
  TalkTopic,
  toggleFollowAccount,
  toggleLikePost,
  toggleLikeTicTac,
} from '../../engine/phoneSocialEngine';
import {
  FreeActionBlocks,
  PixelBackArrow,
  PixelCartIcon,
  PixelCheckIcon,
  PixelHeartIcon,
  PixelHelmetIcon,
  PixelHouseIcon,
  PixelInfoIcon,
  PixelPencilIcon,
  PixelPersonIcon,
  PixelPhoneHandIcon,
  PixelSmileyIcon,
  PixelStarBadgeIcon,
  PixelTrophyIcon,
} from '../shared/PhonePixelIcons';
import { retroAudio } from '../../audio/retroAudio';

export type PhoneAppId =
  | 'HOME_GRID'
  | 'MESSAGES'
  | 'SNAPGRAM'
  | 'TICTAC'
  | 'UTUBE'
  | 'CONTACTS'
  | 'CALENDAR'
  | 'MOOD'
  | 'COACHES'
  | 'DATING'
  | 'HOME'
  | 'NEWS'
  | 'PHOTOS'
  | 'WALLET'
  | 'NIL';

interface PhoneViewProps {
  save: CareerSave;
  initialApp?: PhoneAppId;
  onUpdateSave: (next: CareerSave) => void;
  onBack: () => void;
  onOpenLifestyleShop?: () => void;
}

const POST_CATEGORIES: Array<{ id: SnapgramCategory; label: string; hint: string }> = [
  { id: 'HIGHLIGHT', label: 'HIGHLIGHT', hint: 'Best organic reach' },
  { id: 'GAME_DAY', label: 'GAME DAY', hint: '+Coach +Team hype' },
  { id: 'TRAINING', label: 'TRAINING', hint: '+Coach trust boost' },
  { id: 'LIFESTYLE', label: 'LIFESTYLE', hint: '+Mood boost' },
  { id: 'DRAMA', label: 'TRASH TALK', hint: 'Huge viral risk/reward' },
  { id: 'NIL_AD', label: 'NIL AD', hint: 'Cash if deal signed' },
];

function parseDurationSec(dur?: string): number {
  if (!dur) return 24;
  const parts = dur.split(':').map((p) => Number(p) || 0);
  if (parts.length === 2) return Math.max(8, parts[0] * 60 + parts[1]);
  return 24;
}

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

type ClipKind = 'PASS_TD' | 'JUKE_RUN' | 'BIG_HIT' | 'PRESSER';

function detectClipKind(title: string, subtitle?: string, soundTag?: string): ClipKind {
  const hay = `${title} ${subtitle ?? ''} ${soundTag ?? ''}`.toLowerCase();
  if (hay.includes('presser') || hay.includes('mic') || hay.includes('interview') || hay.includes('vlog') || hay.includes('locker')) return 'PRESSER';
  if (hay.includes('hit') || hay.includes('sack') || hay.includes('tackle') || hay.includes('pick') || hay.includes('int') || hay.includes('def')) return 'BIG_HIT';
  if (hay.includes('juke') || hay.includes('dance') || hay.includes('rush') || hay.includes('run') || hay.includes('ankle') || hay.includes('spin')) return 'JUKE_RUN';
  return 'PASS_TD';
}

const SocialVideoPlayer: React.FC<{
  title: string;
  subtitle?: string;
  soundTag?: string;
  duration?: string;
  bgHex: string;
  accentHex: string;
  frames?: string[];
  compact?: boolean;
  defaultPlaying?: boolean;
}> = ({
  title,
  subtitle,
  soundTag,
  duration = '0:24',
  bgHex,
  accentHex,
  frames,
  compact = false,
  defaultPlaying = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const totalSec = parseDurationSec(duration);
  const [playing, setPlaying] = useState(defaultPlaying);
  const [progress, setProgress] = useState(0); // 0..100
  const clipKind = useMemo(() => detectClipKind(title, subtitle, soundTag), [title, subtitle, soundTag]);

  const frameList = useMemo(
    () =>
      frames && frames.length > 0
        ? frames
        : clipKind === 'JUKE_RUN'
          ? ['SNAP · HANDOFF', 'CUT · JUKE LEFT!', 'SPIN · ANKLES BROKEN', 'GONE · TOUCHDOWN!']
          : clipKind === 'BIG_HIT'
            ? ['READ · QB DROPS', 'BLITZ · EDGE FREE', 'BOOM · HUGE HIT!', 'CROWD ERUPTS!']
            : clipKind === 'PRESSER'
              ? ['MIC CHECK · LIVE', 'FLASHES POPPING', 'QUOTE GOES VIRAL', 'DROP THE MIC!']
              : ['SNAP · POCKET SET', 'LAUNCH · DEEP BOMB', 'MOSS · CAUGHT IN STRIDE', 'TOUCHDOWN!!'],
    [frames, clipKind]
  );

  const frameIdx = Math.min(frameList.length - 1, Math.floor((progress / 100) * frameList.length));

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + 1.4;
        if (next >= 100) return 0;
        return next;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, [playing]);

  // Real animated pixel-football highlight clip renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const t = Math.max(0, Math.min(1, progress / 100));

    // Helper: draw crisp pixel football player
    const drawPlayer = (x: number, y: number, jersey: string, helmet: string, bob = 0) => {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(Math.round(x - 6), Math.round(y + 9), 12, 3);
      // Legs
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(Math.round(x - 4), Math.round(y + 4 + bob), 3, 5);
      ctx.fillRect(Math.round(x + 1), Math.round(y + 4 - bob), 3, 5);
      // Torso
      ctx.fillStyle = jersey;
      ctx.fillRect(Math.round(x - 5), Math.round(y - 4), 10, 9);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(x - 1), Math.round(y - 2), 2, 4);
      // Helmet
      ctx.fillStyle = helmet;
      ctx.fillRect(Math.round(x - 4), Math.round(y - 10), 8, 6);
      ctx.fillStyle = '#111827';
      ctx.fillRect(Math.round(x + 1), Math.round(y - 8), 3, 2);
    };

    const drawBall = (x: number, y: number, rot = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1.5, -1, 3, 1);
      ctx.restore();
    };

    if (clipKind === 'PRESSER') {
      // Sideline / Press conference animated scene with camera flashes & podium
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, W, H);
      // Backdrop grid banners
      for (let bx = 0; bx < W; bx += 28) {
        for (let by = 0; by < H - 24; by += 18) {
          ctx.fillStyle = (Math.floor(bx / 28) + Math.floor(by / 18)) % 2 === 0 ? bgHex : '#1E293B';
          ctx.fillRect(bx + 1, by + 1, 26, 16);
        }
      }
      // Subtle flash pulses
      const flashCycle = (t * 8) % 1;
      if (playing && flashCycle < 0.14) {
        ctx.fillStyle = `rgba(255,255,255,${(1 - flashCycle / 0.14) * 0.45})`;
        ctx.fillRect(0, 0, W, H);
      }
      // Player speaking at podium
      const talkBob = playing ? Math.sin(t * 28) * 1.6 : 0;
      drawPlayer(W / 2, H / 2 + 6 + talkBob, accentHex, '#FDE047', 0);
      // Podium & mics
      ctx.fillStyle = '#111827';
      ctx.fillRect(W / 2 - 22, H / 2 + 12, 44, 34);
      ctx.strokeStyle = '#E8C14B';
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 22, H / 2 + 12, 44, 34);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(W / 2 - 12, H / 2 + 5, 3, 8);
      ctx.fillRect(W / 2 + 9, H / 2 + 5, 3, 8);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(W / 2 - 13, H / 2 + 2, 5, 4);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(W / 2 + 8, H / 2 + 2, 5, 4);
      // Floating quote bar
      if (t > 0.25) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(18, 12, W - 36, 18);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(frameList[frameIdx], W / 2, 24);
      }
      return;
    }

    // Mowed Football Turf Field
    const stripeW = 32;
    const camShift = playing ? t * 42 : 0;
    for (let sx = -stripeW; sx < W + stripeW; sx += stripeW) {
      const idx = Math.floor((sx + camShift) / stripeW);
      ctx.fillStyle = idx % 2 === 0 ? '#166534' : '#15803D';
      ctx.fillRect(sx - (camShift % stripeW), 0, stripeW + 1, H);
    }

    // Endzone painted on right
    const ezX = W - 46 - camShift * 0.35;
    if (ezX < W) {
      ctx.fillStyle = bgHex || '#7F1D1D';
      ctx.fillRect(ezX, 0, W - ezX + 20, H);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.font = 'bold 12px monospace';
      ctx.save();
      ctx.translate(ezX + 18, H / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('TOUCHDOWN', 0, 4);
      ctx.restore();
    }

    // Yard lines + hashmarks + sidelines
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, 6, W, 2);
    ctx.fillRect(0, H - 8, W, 2);
    for (let lx = 24; lx < W; lx += 32) {
      const drawX = lx - (camShift % 32);
      if (drawX < ezX) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(drawX, 8, 1.5, H - 16);
        ctx.fillRect(drawX - 2, H * 0.36, 5, 1.5);
        ctx.fillRect(drawX - 2, H * 0.64, 5, 1.5);
      }
    }

    const bob = playing ? Math.sin(t * 40) * 2.5 : 0;

    if (clipKind === 'PASS_TD') {
      const qbX = 46;
      const qbY = H * 0.56;
      const wrX = 95 + t * (W - 140);
      const wrY = H * 0.42 - Math.sin(Math.min(1, t * 2) * Math.PI) * 14;
      const dbX = Math.max(80, wrX - 18 - (t > 0.55 ? (t - 0.55) * 32 : 0));
      const dbY = wrY + 5;

      // Subtle screen shake right on catch/TD
      if (playing && t > 0.82) {
        ctx.fillStyle = `rgba(253,224,71,${(t - 0.82) * 1.1})`;
        ctx.fillRect(0, 0, W, H);
      }

      drawPlayer(qbX, qbY, '#FFFFFF', '#E8C14B', t < 0.25 ? bob : 0);
      drawPlayer(qbX + 24, qbY - 12, '#FFFFFF', '#E8C14B', 0);
      drawPlayer(qbX + 24, qbY + 10, '#FFFFFF', '#E8C14B', 0);
      drawPlayer(qbX + 38, qbY - 10, '#991B1B', '#1F2937', bob);
      drawPlayer(dbX, dbY, '#991B1B', '#1F2937', bob);
      drawPlayer(wrX, wrY, '#FFFFFF', accentHex, bob);

      // Spiraling ball arc between QB and WR
      if (t >= 0.18 && t <= 0.62) {
        const p = (t - 0.18) / 0.44;
        const bx = qbX + (wrX - qbX) * p;
        const by = qbY + (wrY - qbY) * p - Math.sin(p * Math.PI) * 44;
        // Faint ball trail
        ctx.strokeStyle = 'rgba(253,224,71,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(qbX + 4, qbY - 6);
        ctx.quadraticCurveTo((qbX + wrX) / 2, Math.min(qbY, wrY) - 44, bx, by);
        ctx.stroke();
        drawBall(bx, by, p * 12);
      } else if (t > 0.62) {
        drawBall(wrX + 5, wrY - 2, 0.4);
      }

      if (t > 0.72) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(W / 2 - 58, 12, 116, 20);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TOUCHDOWN!!', W / 2, 26);
        // Confetti pops
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#FDE047' : accentHex;
          ctx.fillRect(((i * 31 + t * 140) % W), ((i * 19 + t * 90) % H), 3, 3);
        }
      }
    } else if (clipKind === 'JUKE_RUN') {
      const rbX = 40 + t * (W - 76);
      const jukeWave = t > 0.25 && t < 0.7 ? Math.sin((t - 0.25) * Math.PI * 4.4) * 20 : 0;
      const rbY = H * 0.52 + jukeWave;
      const d1X = Math.min(rbX - 10, 120 + (t < 0.4 ? t * 40 : 16));
      const d1Y = H * 0.52 - jukeWave * 0.6;
      const d2X = rbX - 30;
      const d2Y = rbY + (t > 0.55 ? 16 : -6);

      drawPlayer(d1X, d1Y, '#1E3A8A', '#0F172A', bob);
      drawPlayer(d2X, d2Y, '#1E3A8A', '#0F172A', bob);
      drawPlayer(rbX, rbY, '#FFFFFF', accentHex, bob);
      drawBall(rbX + 5, rbY - 1, 0.3);

      // Motion dust puffs on juke
      if (t > 0.28 && t < 0.7) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(rbX - 12, rbY + 8, 5, 4);
        ctx.fillRect(rbX - 18, rbY + 10, 4, 3);
      }
      if (t > 0.36 && t < 0.72) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(W / 2 - 50, 12, 100, 18);
        ctx.fillStyle = '#22D3EE';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('JUKE! ANKLES!', W / 2, 24);
      } else if (t >= 0.78) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(W / 2 - 48, 12, 96, 18);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BIG GAIN!!', W / 2, 25);
      }
    } else {
      // BIG_HIT / SACK / DEFENSIVE STOP
      const meetT = Math.min(1, t / 0.55);
      const qbX = W * 0.56 - (t > 0.55 ? (t - 0.55) * 18 : 0);
      const qbY = H * 0.52;
      const defX = 56 + meetT * (qbX - 62);
      const defY = qbY + (1 - meetT) * 16;

      drawPlayer(qbX, qbY, '#FFFFFF', '#E5E7EB', bob);
      drawPlayer(defX, defY, bgHex || '#991B1B', '#FDE047', bob);

      if (t >= 0.52 && t <= 0.72) {
        const ring = (t - 0.52) * 110;
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(qbX - 2, qbY, ring, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (t >= 0.55) {
        drawBall(qbX + 20 + (t - 0.55) * 30, qbY + Math.sin((t - 0.55) * 16) * 8, t * 14);
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(W / 2 - 48, 12, 96, 20);
        ctx.fillStyle = '#FCA5A5';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BOOM! SACK!', W / 2, 26);
      }
    }

    // Subtle stadium floodlight glow
    const grad = ctx.createRadialGradient(W / 2, 0, 10, W / 2, 0, W * 0.75);
    grad.addColorStop(0, 'rgba(255,248,210,0.18)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }, [progress, clipKind, bgHex, accentHex, playing, frameList, frameIdx]);

  const currentSec = Math.round((progress / 100) * totalSec);

  return (
    <div
      onClick={() => {
        if (!playing) {
          if (clipKind === 'PASS_TD' || clipKind === 'JUKE_RUN') retroAudio.play('audience_fg', 0.45);
          else if (clipKind === 'BIG_HIT') retroAudio.play('tackle', 0.55);
          else retroAudio.playCameraFlash();
        } else {
          retroAudio.play('click');
        }
        setPlaying((p) => !p);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          setPlaying((p) => !p);
        }
      }}
      className="relative border-2 border-white/60 overflow-hidden cursor-pointer select-none bg-black flex flex-col"
    >
      {/* Top Reel Overlay */}
      <div className="px-2 py-1 flex items-center justify-between gap-2 bg-black/80 text-[8px] z-10 border-b border-white/15">
        <span className="truncate font-bold" style={{ color: accentHex }}>
          {playing ? '● LIVE CLIP' : '▶ TAP TO WATCH'} {soundTag ? `· ${soundTag}` : ''}
        </span>
        <span className="px-1 bg-white/15 text-white tabular-nums shrink-0">{duration}</span>
      </div>

      {/* Actual Animated Pixel-Football Highlight Clip Canvas */}
      <div className={`relative w-full overflow-hidden bg-[#14532D] ${compact ? 'h-[104px]' : 'h-[136px]'}`}>
        <canvas
          ref={canvasRef}
          width={320}
          height={128}
          className="w-full h-full block"
          style={{ imageRendering: 'pixelated' }}
        />

        {!playing && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <div
              className="w-10 h-10 flex items-center justify-center border-2 border-white bg-black/75 text-white text-sm"
              style={{ boxShadow: '2px 2px 0 #000' }}
            >
              ▶
            </div>
          </div>
        )}

        <div className="absolute bottom-1 left-2 right-2 flex items-center justify-between gap-2 text-[8px] bg-black/65 px-2 py-0.5 pointer-events-none">
          <span className="text-white font-bold truncate">{title}</span>
          <span className="shrink-0" style={{ color: accentHex }}>
            {frameList[frameIdx]}
          </span>
        </div>
      </div>

      {/* Bottom Scrubber Bar */}
      <div className="px-2 pb-1.5 pt-1 bg-black/85 space-y-0.5">
        <div className="w-full h-1.5 bg-white/25 overflow-hidden">
          <div
            className="h-full transition-all duration-75"
            style={{ width: `${progress}%`, backgroundColor: accentHex }}
          />
        </div>
        <div className="flex items-center justify-between text-[7px] text-white/80 tabular-nums">
          <span>{formatSec(currentSec)}</span>
          <span>{clipKind.replace('_', ' ')}</span>
          <span>{duration}</span>
        </div>
      </div>
    </div>
  );
};

export const PhoneView: React.FC<PhoneViewProps> = ({
  save,
  initialApp = 'HOME_GRID',
  onUpdateSave,
  onBack,
  onOpenLifestyleShop,
}) => {
  const [activeApp, setActiveApp] = useState<PhoneAppId>(initialApp);
  const [toast, setToast] = useState<string | null>(null);
  const [msgTab, setMsgTab] = useState<'INBOX' | 'DMS'>('INBOX');
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  const [selectedDmId, setSelectedDmId] = useState<string | null>(null);
  const [dmDraft, setDmDraft] = useState('');
  const [feedMode, setFeedMode] = useState<'FOR_YOU' | 'TRENDING' | 'FOLLOWING' | 'ACCOUNTS' | 'MY_POSTS'>('FOR_YOU');
  const [showComposer, setShowComposer] = useState(false);
  const [showTrashTalk, setShowTrashTalk] = useState(false);
  const [ttTargetHandle, setTtTargetHandle] = useState<string>('');
  const [ttMessage, setTtMessage] = useState('');
  const [ttBoosted, setTtBoosted] = useState(false);
  const [lastClapback, setLastClapback] = useState<{ from: string; text: string } | null>(null);
  const [postCategory, setPostCategory] = useState<SnapgramCategory>('HIGHLIGHT');
  const [postIsVideo, setPostIsVideo] = useState(true);
  const [postCaption, setPostCaption] = useState('');
  const [ttCategory, setTtCategory] = useState<TicTacCategory>('DANCE');
  const [ttCaption, setTtCaption] = useState('');
  const [ytCategory, setYtCategory] = useState<UTubeCategory>('VLOG');
  const [ytTitle, setYtTitle] = useState('');
  const [activeYtId, setActiveYtId] = useState<string | null>(null);
  const [activeDateProfileId, setActiveDateProfileId] = useState<string | null>(null);
  const [inlineTalkDraft, setInlineTalkDraft] = useState('');
  const [datingBatchSeed, setDatingBatchSeed] = useState(0);
  const [datingPersonaFilter, setDatingPersonaFilter] = useState<'ALL' | DatingPersonality>('ALL');

  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const myTeam = useMemo(
    () => getTeamByIdForEra(save.teamId, safeEra, save.selectedState),
    [save.teamId, safeEra, save.selectedState]
  );
  const life = useMemo(() => ensureLifeState(save), [save]);
  const freeActions = getFreeActions(save);
  const unreadMessages = life.messages.filter((m) => m.unread);
  const latestUnread = unreadMessages[0] ?? life.messages[0] ?? null;

  const rankedPosts = useMemo(() => {
    if (feedMode === 'ACCOUNTS') return [];
    return rankSnapgramFeed(life, feedMode);
  }, [life, feedMode]);

  const bondPerks = useMemo(() => getChemistryBondsSummary(save), [save]);

  const showNotice = (msg: string) => {
    setToast(msg);
  };

  const eraLabel =
    save.era === 'HIGH_SCHOOL' ? 'HIGH SCHOOL' : save.era === 'COLLEGE' ? 'COLLEGE' : 'NFL';

  const apps: Array<{
    id: PhoneAppId;
    label: string;
    bg: string;
    badge?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'MESSAGES',
      label: 'MESSAGES',
      bg: '#22A84A',
      badge: unreadMessages.length,
      icon: <PixelPencilIcon size={28} />,
    },
    {
      id: 'SNAPGRAM',
      label: 'SNAPGRAM',
      bg: '#A22B6B',
      icon: <PixelPhoneHandIcon size={28} />,
    },
    {
      id: 'TICTAC',
      label: 'TICTAC',
      bg: '#0F172A',
      icon: (
        <div className="w-7 h-7 flex items-center justify-center border-2 border-[#22D3EE] bg-black text-[#F472B6] text-xs font-bold shadow-[2px_2px_0_#22D3EE]">
          ♪
        </div>
      ),
    },
    {
      id: 'UTUBE',
      label: 'UTUBE',
      bg: '#991B1B',
      icon: (
        <div className="w-8 h-6 flex items-center justify-center bg-[#EF4444] border-2 border-white text-white text-[11px] font-bold">
          ▶
        </div>
      ),
    },
    {
      id: 'CONTACTS',
      label: 'CONTACTS',
      bg: '#2872C6',
      icon: <PixelPersonIcon size={28} />,
    },
    {
      id: 'CALENDAR',
      label: 'CALENDAR',
      bg: '#B83434',
      icon: <PixelCheckIcon size={28} />,
    },
    {
      id: 'MOOD',
      label: 'MOOD',
      bg: '#161C48',
      icon: <PixelSmileyIcon size={28} />,
    },
    {
      id: 'COACHES',
      label: 'COACHES',
      bg: '#1F6D78',
      icon: <PixelHelmetIcon size={28} />,
    },
    {
      id: 'DATING',
      label: 'DATING',
      bg: '#D4577A',
      icon: <PixelHeartIcon size={28} />,
    },
    {
      id: 'HOME',
      label: 'HOME',
      bg: '#CA8428',
      icon: <PixelHouseIcon size={28} />,
    },
    {
      id: 'NEWS',
      label: 'NEWS',
      bg: '#5B6472',
      icon: <PixelInfoIcon size={28} />,
    },
    {
      id: 'PHOTOS',
      label: 'PHOTOS',
      bg: '#1F9AA8',
      icon: <PixelTrophyIcon size={28} />,
    },
    {
      id: 'WALLET',
      label: 'WALLET',
      bg: '#7D30C9',
      icon: <PixelCartIcon size={28} />,
    },
    {
      id: 'NIL',
      label: save.era === 'NFL' ? 'DEALS' : 'NIL',
      bg: '#8C7A26',
      icon: <PixelStarBadgeIcon size={28} />,
    },
  ];

  const handleLifeAction = (
    action: Parameters<typeof performPhoneLifeAction>[1]
  ) => {
    const res = performPhoneLifeAction(save, action);
    retroAudio.play(res.ok ? 'success' : 'error');
    if (res.ok) onUpdateSave(res.nextSave);
    showNotice(res.summary);
  };

  const handlePublishPost = () => {
    const res = createUserSnapgramPost(save, postCategory, postCaption, postIsVideo);
    retroAudio.play(res.ok ? 'starrating' : 'error');
    if (res.ok) {
      onUpdateSave(res.nextSave);
      setPostCaption('');
      setShowComposer(false);
    }
    showNotice(res.summary);
  };

  const handleOpenDm = (target: DmTarget) => {
    retroAudio.play('click');
    const res = openOrCreateDmThread(save, target);
    onUpdateSave(res.nextSave);
    setSelectedDmId(res.threadId);
    setMsgTab('DMS');
    setActiveApp('MESSAGES');
  };

  const handleSendDm = (threadId: string, text: string, costFree = 0) => {
    const res = sendDmMessage(save, threadId, text, costFree);
    retroAudio.play(res.ok ? 'success' : 'error');
    if (res.ok) {
      onUpdateSave(res.nextSave);
      setDmDraft('');
    }
    showNotice(res.summary);
  };

  const trashTalkTargets = useMemo(() => {
    const fromAccounts = life.accounts
      .filter((a) => a.role !== 'PLAYER' && a.handle !== life.playerHandle)
      .map((a) => ({
        handle: a.handle,
        name: a.displayName,
        role: a.role,
      }));
    return [
      ...fromAccounts,
      { handle: '@theleague', name: 'The League', role: 'REPORTER' as const },
      { handle: '@zebrarefs', name: 'Game Officials', role: 'REPORTER' as const },
    ];
  }, [life.accounts, life.playerHandle]);

  const activeTtTarget = useMemo(() => {
    if (ttTargetHandle) {
      const found = trashTalkTargets.find((t) => t.handle === ttTargetHandle);
      if (found) return found;
    }
    return (
      trashTalkTargets.find((t) => t.role === 'RIVAL') ??
      trashTalkTargets[0] ?? { handle: '@theleague', name: 'The League', role: 'REPORTER' as const }
    );
  }, [ttTargetHandle, trashTalkTargets]);

  const handleOpenTrashTalk = (targetHandle?: string) => {
    retroAudio.play('click');
    if (targetHandle) setTtTargetHandle(targetHandle);
    setShowComposer(false);
    setShowTrashTalk(true);
    setActiveApp('SNAPGRAM');
  };

  const handleSendTrashTalk = (overrideTarget?: { name: string; handle: string; role: typeof activeTtTarget.role }, overrideMsg?: string) => {
    const target = overrideTarget ?? activeTtTarget;
    const msg = (overrideMsg ?? ttMessage).trim();
    const res = sendTrashTalk(save, {
      targetName: target.name,
      targetHandle: target.handle,
      targetRole: target.role,
      message: msg,
      costFree: overrideMsg ? 0 : ttBoosted ? 1 : 0,
    });
    retroAudio.play(res.ok ? 'starrating' : 'error');
    if (res.ok) {
      onUpdateSave(res.nextSave);
      setTtMessage('');
      setLastClapback({ from: target.handle, text: res.clapback });
      setFeedMode('FOR_YOU');
    }
    showNotice(res.ok ? `${res.summary} · ${target.handle}: "${res.clapback}"` : res.summary);
  };

  const dmThreads = life.dmThreads ?? [];
  const selectedDmThread =
    dmThreads.find((t) => t.id === selectedDmId) ?? dmThreads[0] ?? null;

  const selectedMessage =
    life.messages.find((m) => m.id === selectedMsgId) ?? latestUnread;

  const openApp = (id: PhoneAppId) => {
    retroAudio.play('click');
    setToast(null);
    setActiveApp(id);
  };

  return (
    <div
      className="flex-1 w-full min-h-0 flex flex-col select-none p-2 sm:p-4 overflow-hidden"
      style={{ backgroundColor: '#3A2347' }}
    >
      <div className="w-full max-w-[1160px] mx-auto flex-1 min-h-0 flex flex-col gap-2.5">
        {/* Top PHONE Header Bar with X FREE 7-square bar */}
        <div
          className="px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b-2 border-[#715586]"
          style={{
            backgroundColor: '#2E1A39',
            boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.08)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-lg sm:text-2xl text-white rb-shadow tracking-wider truncate">
              {activeApp === 'HOME_GRID'
                ? 'PHONE'
                : activeApp === 'NIL' && save.era === 'NFL'
                  ? 'DEALS'
                  : activeApp}
            </h1>
            {activeApp !== 'HOME_GRID' && (
              <button
                type="button"
                onClick={() => openApp('HOME_GRID')}
                className="px-2.5 py-1 text-[10px] bg-[#462E56] hover:bg-[#5A3E6E] border border-[#9E84B3] text-[#E8C14B] cursor-pointer"
              >
                ALL APPS
              </button>
            )}
          </div>
          <FreeActionBlocks
            free={freeActions}
            max={MAX_WEEKLY_ACTION_POINTS}
            filledColor="#E8C14B"
            emptyColor="rgba(255,255,255,0.2)"
          />
        </div>

        {/* Action feedback toast */}
        {toast && (
          <div className="px-3 py-1.5 bg-[#1C0F24] border-2 border-[#E8C14B] text-[10px] sm:text-xs text-[#E8C14B] flex items-center justify-between gap-2 shrink-0">
            <span className="truncate">{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-white hover:text-[#E8C14B] cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-hidden">
          {/* Left: Inner Phone Screen Frame */}
          <div className="flex-1 min-h-0 flex flex-col border-2 border-[#160A1E] bg-[#301B3B] shadow-[0_3px_0_#140A1A] overflow-hidden">
            {/* Dark Inner Sub-bar: WEEK X | Y FOLLOWERS */}
            <div className="bg-[#120918] px-3 py-1.5 flex items-center justify-between text-[11px] sm:text-xs text-white shrink-0 border-b border-[#4D345E]">
              <span>WEEK {save.week}</span>
              <span className="text-[#E2D9EC] tabular-nums">
                {formatFollowers(life.followers)} FOLLOWERS
              </span>
            </div>

            {/* Active App Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3">
              {activeApp === 'HOME_GRID' && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-2.5 h-full content-start">
                  {apps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => openApp(app.id)}
                      className="relative group flex flex-col items-center justify-center gap-1.5 py-3 px-2 bg-[#4A325A] hover:bg-[#5B406D] border-t-2 border-l-2 border-[#755B88] border-b-2 border-r-2 border-b-[#1F1029] border-r-[#1F1029] cursor-pointer transition-transform active:translate-y-[1px]"
                    >
                      {app.badge !== undefined && app.badge > 0 && (
                        <span className="absolute top-1.5 right-1.5 min-w-[20px] h-5 px-1 bg-[#E11D48] text-white text-[10px] border border-white flex items-center justify-center tabular-nums">
                          {app.badge}
                        </span>
                      )}
                      <div
                        className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center border border-black/40 shadow-[2px_2px_0_rgba(0,0,0,0.45)] group-hover:brightness-110"
                        style={{ backgroundColor: app.bg }}
                      >
                        {app.icon}
                      </div>
                      <span className="text-[10px] sm:text-[11px] text-white rb-shadow tracking-wide truncate max-w-full">
                        {app.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* 1. MESSAGES & DMs APP */}
              {activeApp === 'MESSAGES' && (
                <div className="flex flex-col gap-2 h-full">
                  <div className="flex items-center gap-1.5 border-b border-white/15 pb-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setMsgTab('INBOX');
                      }}
                      className={`px-3 py-1 text-[10px] border cursor-pointer ${
                        msgTab === 'INBOX'
                          ? 'bg-[#E8C14B] text-black border-white font-bold rb-no-text-shadow'
                          : 'bg-[#462E56] text-white border-white/30'
                      }`}
                    >
                      INBOX ({life.messages.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setMsgTab('DMS');
                      }}
                      className={`px-3 py-1 text-[10px] border cursor-pointer ${
                        msgTab === 'DMS'
                          ? 'bg-[#22D3EE] text-black border-white font-bold rb-no-text-shadow'
                          : 'bg-[#462E56] text-white border-white/30'
                      }`}
                    >
                      DMs / TEXTS ({dmThreads.length})
                    </button>
                  </div>

                  {msgTab === 'DMS' ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 flex-1 min-h-0">
                      <div className="md:col-span-4 flex flex-col gap-1.5 overflow-y-auto pr-1">
                        {dmThreads.length === 0 ? (
                          <div className="text-[10px] text-white/70 p-2 bg-[#24132E] border border-white/20">
                            NO DMs YET. TAP &quot;DM&quot; ON ANY ACCOUNT, DATING MATCH, OR CONTACT!
                          </div>
                        ) : (
                          dmThreads.map((t) => {
                            const active = selectedDmThread?.id === t.id;
                            const last = t.messages[t.messages.length - 1];
                            const dmCand =
                              t.role === 'PARTNER'
                                ? (life.datingCandidates ?? []).find(
                                    (c) => c.handle.toLowerCase() === t.contactHandle.toLowerCase()
                                  )
                                : undefined;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  retroAudio.play('click');
                                  setSelectedDmId(t.id);
                                }}
                                className={`text-left p-2 border-2 cursor-pointer flex items-center gap-2 ${
                                  active
                                    ? 'bg-[#5B406D] border-[#22D3EE]'
                                    : 'bg-[#3D254B] border-[#1F1029] hover:border-[#8C70A1]'
                                }`}
                              >
                                {t.role === 'PARTNER' ? (
                                  <DatingFacePortrait
                                    seed={dmCand?.id ?? t.contactHandle}
                                    look={dmCand?.look}
                                    accentColor={t.accentColor}
                                    chemistry={dmCand?.chemistry ?? 40}
                                    size={34}
                                  />
                                ) : (
                                  <div
                                    className="w-[34px] h-[34px] shrink-0 border-2 border-white/70 flex items-center justify-center text-xs font-bold text-white"
                                    style={{ backgroundColor: t.accentColor || '#4A325A' }}
                                  >
                                    {t.contactName.slice(0, 1).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[10px] text-white truncate">{t.contactName}</span>
                                    <span className="text-[7px] px-1 bg-black/50 shrink-0" style={{ color: t.accentColor }}>
                                      {t.role === 'PARTNER' ? 'CHAT' : t.role}
                                    </span>
                                  </div>
                                  <div className="text-[8px] text-[#E2D9EC] truncate mt-0.5 normal-case">
                                    {last ? last.text : t.contactHandle}
                                  </div>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                      <div className="md:col-span-8 bg-[#24132E] border-2 border-[#22D3EE]/70 p-2.5 flex flex-col gap-2 min-h-[220px]">
                        {selectedDmThread ? (() => {
                          const headerCand =
                            selectedDmThread.role === 'PARTNER'
                              ? (life.datingCandidates ?? []).find(
                                  (c) => c.handle.toLowerCase() === selectedDmThread.contactHandle.toLowerCase()
                                )
                              : undefined;
                          const quickChips =
                            selectedDmThread.role === 'PARTNER'
                              ? [
                                  { label: 'How was your day?', cost: 0 },
                                  { label: 'Want to grab food later?', cost: 1 },
                                  { label: 'Appreciate you fr', cost: 1 },
                                  { label: 'Long day, needed to vent', cost: 0 },
                                ]
                              : selectedDmThread.role === 'COACH'
                                ? [
                                    { label: 'Locked in for the week!', cost: 0 },
                                    { label: 'How can I earn more reps?', cost: 1 },
                                    { label: 'Respect Coach!', cost: 1 },
                                  ]
                                : [
                                    { label: 'LOCKED IN!', cost: 0 },
                                    { label: 'LINK UP LATER?', cost: 1 },
                                    { label: 'RESPECT!', cost: 1 },
                                  ];
                          return (
                          <>
                            <div className="flex items-center gap-2.5 border-b border-white/15 pb-1.5">
                              {selectedDmThread.role === 'PARTNER' && (
                                <DatingFacePortrait
                                  seed={headerCand?.id ?? selectedDmThread.contactHandle}
                                  look={headerCand?.look}
                                  accentColor={selectedDmThread.accentColor}
                                  chemistry={headerCand?.chemistry ?? 40}
                                  size={40}
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="text-xs text-white truncate">{selectedDmThread.contactName.toUpperCase()}</div>
                                <div className="text-[9px] text-[#22D3EE] truncate">
                                  {selectedDmThread.contactHandle}
                                  {headerCand
                                    ? ` · ${headerCand.vibe} · CHEM ${headerCand.chemistry}/100`
                                    : ` · ${selectedDmThread.role}`}
                                </div>
                              </div>
                            </div>
                            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-[210px]">
                              {selectedDmThread.messages.map((m) => (
                                <div
                                  key={m.id}
                                  className={`flex flex-col ${m.sender === 'USER' ? 'items-end' : 'items-start'}`}
                                >
                                  <div
                                    className={`max-w-[85%] px-2.5 py-1.5 text-[10px] normal-case border ${
                                      m.sender === 'USER'
                                        ? 'bg-[#22D3EE] text-black border-white rb-no-text-shadow'
                                        : 'bg-[#3D254B] text-white border-white/30'
                                    }`}
                                  >
                                    {m.text}
                                  </div>
                                  {m.deltaLabel && (
                                    <span className="text-[8px] text-[#4ADE80] mt-0.5">{m.deltaLabel}</span>
                                  )}
                                </div>
                              ))}
                            </div>
                            <div className="flex flex-wrap gap-1 pt-1 border-t border-white/15">
                              {quickChips.map((chip) => (
                                <button
                                  key={chip.label}
                                  type="button"
                                  disabled={freeActions < chip.cost}
                                  onClick={() => handleSendDm(selectedDmThread.id, chip.label, chip.cost)}
                                  className={`px-2 py-1 text-[8px] border cursor-pointer disabled:opacity-40 normal-case ${
                                    chip.cost > 0
                                      ? 'bg-[#E8C14B] text-black border-black font-bold rb-no-text-shadow'
                                      : 'bg-[#462E56] text-white border-white/40'
                                  }`}
                                >
                                  {chip.label} ({chip.cost})
                                </button>
                              ))}
                            </div>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                maxLength={160}
                                value={dmDraft}
                                onChange={(e) => setDmDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && dmDraft.trim()) {
                                    handleSendDm(selectedDmThread.id, dmDraft, 0);
                                  }
                                }}
                                placeholder="Type a DM..."
                                className="flex-1 min-w-0 px-2.5 py-1.5 bg-black/50 border border-white/40 text-xs text-white focus:outline-none focus:border-[#22D3EE]"
                              />
                              <button
                                type="button"
                                disabled={!dmDraft.trim()}
                                onClick={() => handleSendDm(selectedDmThread.id, dmDraft, 0)}
                                className="px-3 py-1.5 bg-[#22A84A] text-white border border-white text-[9px] cursor-pointer disabled:opacity-40 shrink-0"
                              >
                                SEND (0)
                              </button>
                              <button
                                type="button"
                                disabled={!dmDraft.trim()}
                                onClick={() => {
                                  const role = (['PLAYER', 'RIVAL', 'COACH', 'TEAMMATE', 'REPORTER', 'FAN', 'BRAND', 'PARTNER'].includes(selectedDmThread.role)
                                    ? selectedDmThread.role
                                    : 'RIVAL') as typeof activeTtTarget.role;
                                  handleSendTrashTalk(
                                    {
                                      name: selectedDmThread.contactName,
                                      handle: selectedDmThread.contactHandle,
                                      role,
                                    },
                                    dmDraft
                                  );
                                  setDmDraft('');
                                }}
                                className="px-2.5 py-1.5 bg-[#DC2626] text-white border border-white text-[9px] cursor-pointer disabled:opacity-40 shrink-0"
                                title="Post this message publicly as Trash Talk"
                              >
                                TALK
                              </button>
                            </div>
                          </>
                          );
                        })() : (
                          <div className="text-xs text-white/65">PICK A DM OR START ONE FROM SNAPGRAM / DATING.</div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 flex-1 min-h-0">
                      <div className="md:col-span-5 flex flex-col gap-1.5 overflow-y-auto pr-1">
                        {life.messages.length === 0 ? (
                          <div className="text-xs text-white/70 p-3">NO MESSAGES YET.</div>
                        ) : (
                          life.messages.map((m) => {
                            const active = selectedMessage?.id === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  retroAudio.play('click');
                                  setSelectedMsgId(m.id);
                                  if (m.unread) onUpdateSave(markMessageRead(save, m.id));
                                }}
                                className={`text-left p-2.5 border-2 cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#5B406D] border-[#E8C14B]'
                                    : 'bg-[#3D254B] border-[#1F1029] hover:border-[#8C70A1]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] text-[#E8C14B] truncate">
                                    {m.title}
                                  </span>
                                  {m.unread ? (
                                    <span className="text-[9px] bg-[#E11D48] text-white px-1">NEW</span>
                                  ) : m.replied ? (
                                    <span className="text-[9px] text-[#4ADE80]">DONE</span>
                                  ) : (
                                    <span className="text-[9px] text-white/60">W{m.week}</span>
                                  )}
                                </div>
                                <div className="text-[10px] text-white truncate mt-0.5">
                                  {m.senderName}
                                </div>
                                <div className="text-[9px] text-white/70 truncate mt-0.5">
                                  {m.preview}
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      <div className="md:col-span-7 bg-[#24132E] border-2 border-[#5D4270] p-3 flex flex-col justify-between gap-3">
                        {selectedMessage ? (
                          <>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
                                <div>
                                  <div className="text-xs text-[#E8C14B]">{selectedMessage.title}</div>
                                  <div className="text-[10px] text-white/75">
                                    FROM {selectedMessage.senderName.toUpperCase()}
                                    {selectedMessage.senderHandle ? ` (${selectedMessage.senderHandle})` : ''}
                                  </div>
                                </div>
                                <span className="text-[9px] px-1.5 py-0.5 bg-[#462E56] border border-white/30 text-white">
                                  {selectedMessage.category}
                                </span>
                              </div>
                              <p className="text-xs text-white leading-relaxed normal-case">
                                {selectedMessage.body}
                              </p>
                              {selectedMessage.replied && selectedMessage.outcomeText && (
                                <div className="bg-[#14532D] border border-[#4ADE80] p-2 text-[10px] text-white">
                                  REPLIED: {selectedMessage.chosenReplyLabel} — {selectedMessage.outcomeText}
                                </div>
                              )}
                            </div>
                            {!selectedMessage.replied && (
                              <div className="space-y-1.5 pt-2 border-t border-white/15">
                                <div className="text-[9px] text-[#E8C14B]">CHOOSE A REPLY:</div>
                                {selectedMessage.replies.map((r) => {
                                  const canAfford = freeActions >= r.cost;
                                  const tags: string[] = [];
                                  if (r.effects.coach) tags.push(`${r.effects.coach > 0 ? '+' : ''}${r.effects.coach} TRUST`);
                                  if (r.effects.team) tags.push(`${r.effects.team > 0 ? '+' : ''}${r.effects.team} TEAM`);
                                  if (r.effects.family) tags.push(`${r.effects.family > 0 ? '+' : ''}${r.effects.family} FAM`);
                                  if (r.effects.dating) tags.push(`${r.effects.dating > 0 ? '+' : ''}${r.effects.dating} DATE`);
                                  if (r.effects.mood) tags.push(`${r.effects.mood > 0 ? '+' : ''}${r.effects.mood} MOOD`);
                                  if (r.effects.gpa) tags.push(`${r.effects.gpa > 0 ? '+' : ''}${r.effects.gpa.toFixed(2)} GPA`);
                                  if (r.effects.condition) tags.push(`${r.effects.condition > 0 ? '+' : ''}${r.effects.condition} COND`);
                                  if (r.effects.followers) tags.push(`+${r.effects.followers} FOL`);
                                  return (
                                    <button
                                      key={r.id}
                                      type="button"
                                      disabled={!canAfford}
                                      onClick={() => {
                                        const res = replyToPhoneMessage(save, selectedMessage.id, r.id);
                                        retroAudio.play(res.ok ? 'success' : 'error');
                                        if (res.ok) onUpdateSave(res.nextSave);
                                        showNotice(res.summary);
                                      }}
                                      className="w-full text-left px-3 py-2 bg-[#4A325A] hover:bg-[#E8C14B] hover:text-black border border-white/70 text-[10px] text-white cursor-pointer disabled:opacity-40 flex flex-wrap items-center justify-between gap-1.5"
                                    >
                                      <span>{r.label}</span>
                                      <span className="flex flex-wrap items-center gap-1 text-[8px]">
                                        <span className={`px-1 border ${r.cost > 0 ? 'bg-[#E8C14B] text-black border-black rb-no-text-shadow' : 'bg-[#14532D] text-[#86EFAC] border-[#4ADE80]'}`}>
                                          {r.cost} FREE
                                        </span>
                                        {tags.map((tg) => (
                                          <span key={tg} className="px-1 bg-black/45 text-[#E2D9EC] border border-white/25">
                                            {tg}
                                          </span>
                                        ))}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-xs text-white/70">SELECT A MESSAGE TO READ.</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 2. SNAPGRAM SOCIAL MEDIA + ALGORITHM */}
              {activeApp === 'SNAPGRAM' && (
                <div className="flex flex-col gap-2.5">
                  {/* Profile + Algo Stats Header */}
                  <div className="bg-[#23122D] border-2 border-[#A22B6B] p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TeamLogo team={myTeam} size="xs" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm text-white truncate">
                            {life.playerHandle}
                          </span>
                          {(save.era === 'NFL' || life.followers >= 10000) && (
                            <span className="text-[9px] bg-[#38BDF8] text-black px-1">✓</span>
                          )}
                        </div>
                        <div className="text-[9px] text-[#F9A8D4] truncate">
                          {formatFollowers(life.followers)} FOLLOWERS · HYPE {life.hype} · STREAK W{life.winStreak}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setShowComposer(false);
                          setShowTrashTalk((v) => !v);
                        }}
                        className={`px-3 py-1.5 border border-white text-[10px] cursor-pointer ${
                          showTrashTalk ? 'bg-[#7F1D1D] text-[#FDE047]' : 'bg-[#DC2626] hover:bg-[#EF4444] text-white'
                        }`}
                      >
                        {showTrashTalk ? 'CLOSE TALK' : 'TRASH TALK'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setShowTrashTalk(false);
                          setShowComposer((v) => !v);
                        }}
                        className="px-3 py-1.5 bg-[#E8C14B] text-black border border-white text-[10px] cursor-pointer rb-no-text-shadow"
                      >
                        {showComposer ? 'CLOSE' : '+ NEW POST (1 FREE)'}
                      </button>
                    </div>
                  </div>

                  {/* Free-Form Trash Talk Composer */}
                  {showTrashTalk && (
                    <div className="bg-[#2B0C12] border-2 border-[#EF4444] p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] text-[#FDE047] tracking-wider">
                          CALL SOMEONE OUT · SAY WHATEVER YOU WANT
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setTtBoosted(false)}
                            className={`px-2 py-0.5 text-[8px] border cursor-pointer ${
                              !ttBoosted ? 'bg-[#E8C14B] text-black border-white font-bold rb-no-text-shadow' : 'bg-[#3D151B] text-white/80 border-white/25'
                            }`}
                          >
                            0 FREE (RAW)
                          </button>
                          <button
                            type="button"
                            disabled={freeActions < 1}
                            onClick={() => setTtBoosted(true)}
                            className={`px-2 py-0.5 text-[8px] border cursor-pointer disabled:opacity-40 ${
                              ttBoosted ? 'bg-[#EF4444] text-white border-white font-bold' : 'bg-[#3D151B] text-white/80 border-white/25'
                            }`}
                          >
                            1 FREE (VIRAL BOOST)
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-[9px] text-white/85 uppercase">TARGET</label>
                        <select
                          value={activeTtTarget.handle}
                          onChange={(e) => setTtTargetHandle(e.target.value)}
                          className="sm:col-span-9 bg-[#1A070A] border-2 border-white/60 px-2.5 py-1.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
                        >
                          {trashTalkTargets.map((t) => (
                            <option key={t.handle} value={t.handle}>
                              {t.name} ({t.handle}) · {t.role}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'Light work! See you on Sunday.',
                          'Receipts saved. Keep that same energy.',
                          'Refs were blind out there!',
                          'Give me the ball coach, I eat!',
                          'Whole league sleeping on us.',
                        ].map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              setTtMessage(chip);
                            }}
                            className="px-2 py-1 text-[8px] bg-[#45141C] hover:bg-[#DC2626] text-white border border-white/35 cursor-pointer"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          maxLength={180}
                          value={ttMessage}
                          onChange={(e) => setTtMessage(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && ttMessage.trim()) {
                              handleSendTrashTalk();
                            }
                          }}
                          placeholder={`Talk your talk to ${activeTtTarget.handle} — type literally anything...`}
                          className="flex-1 min-w-0 px-3 py-2 bg-[#1A070A] border-2 border-white/70 text-xs text-white focus:outline-none focus:border-[#E8C14B]"
                        />
                        <button
                          type="button"
                          disabled={!ttMessage.trim() || (ttBoosted && freeActions < 1)}
                          onClick={() => handleSendTrashTalk()}
                          className="px-4 py-2 bg-[#DC2626] hover:bg-[#EF4444] text-white border-2 border-white text-[10px] cursor-pointer disabled:opacity-40 shrink-0"
                        >
                          SEND TRASH TALK ▶
                        </button>
                      </div>

                      {lastClapback && (
                        <div className="bg-black/50 border border-[#FDE047]/70 px-2.5 py-1.5 text-[10px] text-white normal-case">
                          <span className="text-[#FCA5A5] font-bold">{lastClapback.from} CLAPPED BACK:</span>{' '}
                          &ldquo;{lastClapback.text}&rdquo;
                        </div>
                      )}
                    </div>
                  )}

                  {/* Post Composer */}
                  {showComposer && (
                    <div className="bg-[#1C0E24] border-2 border-[#E8C14B] p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap gap-1">
                          {POST_CATEGORIES.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setPostCategory(c.id)}
                              className={`px-2 py-1 text-[9px] border cursor-pointer ${
                                postCategory === c.id
                                  ? 'bg-[#A22B6B] text-white border-[#E8C14B]'
                                  : 'bg-[#362044] text-white/80 border-white/25'
                              }`}
                            >
                              {c.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setPostIsVideo(false)}
                            className={`px-2 py-1 text-[8px] border cursor-pointer ${
                              !postIsVideo ? 'bg-[#E8C14B] text-black border-white rb-no-text-shadow' : 'bg-[#362044] text-white/80 border-white/25'
                            }`}
                          >
                            PHOTO
                          </button>
                          <button
                            type="button"
                            onClick={() => setPostIsVideo(true)}
                            className={`px-2 py-1 text-[8px] border cursor-pointer ${
                              postIsVideo ? 'bg-[#22D3EE] text-black border-white rb-no-text-shadow' : 'bg-[#362044] text-white/80 border-white/25'
                            }`}
                          >
                            ▶ VIDEO REEL
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        maxLength={140}
                        value={postCaption}
                        onChange={(e) => setPostCaption(e.target.value)}
                        placeholder="Write your post... (tip: Video Reels & #hashtags boost algo reach!)"
                        className="w-full px-2.5 py-2 bg-[#2B1738] border border-white/50 text-xs text-white focus:outline-none focus:border-[#E8C14B]"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] text-white/70">
                          {POST_CATEGORIES.find((c) => c.id === postCategory)?.hint}
                        </span>
                        <button
                          type="button"
                          disabled={freeActions <= 0 || !postCaption.trim()}
                          onClick={handlePublishPost}
                          className="px-3 py-1.5 bg-[#22A84A] text-white border border-white text-[10px] cursor-pointer disabled:opacity-40"
                        >
                          {postIsVideo ? 'PUBLISH REEL' : 'PUBLISH POST'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Feed Mode Tabs */}
                  <div className="flex flex-wrap gap-1 border-b border-white/15 pb-1.5">
                    {(
                      [
                        ['FOR_YOU', 'FOR YOU'],
                        ['TRENDING', 'TRENDING'],
                        ['FOLLOWING', 'FOLLOWING'],
                        ['MY_POSTS', 'MY POSTS'],
                        ['ACCOUNTS', 'ACCOUNTS'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setFeedMode(id);
                        }}
                        className={`px-2.5 py-1 text-[9px] sm:text-[10px] border cursor-pointer ${
                          feedMode === id
                            ? 'bg-[#E8C14B] text-black border-white rb-no-text-shadow'
                            : 'bg-[#462E56] text-white border-white/25'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Accounts Directory */}
                  {feedMode === 'ACCOUNTS' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {life.accounts.map((acc) => (
                        <div
                          key={acc.id}
                          className="bg-[#24132E] border border-[#6E5184] p-2.5 flex items-start justify-between gap-2"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <div
                              className="w-9 h-9 shrink-0 flex items-center justify-center border border-white/70 text-xs text-white"
                              style={{ backgroundColor: acc.avatarColor }}
                            >
                              {acc.displayName.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-white truncate">
                                  {acc.displayName}
                                </span>
                                {acc.verified && (
                                  <span className="text-[8px] bg-[#38BDF8] text-black px-0.5">✓</span>
                                )}
                              </div>
                              <div className="text-[9px] text-[#E8C14B] truncate">
                                {acc.handle} · {acc.role}
                              </div>
                              <div className="text-[9px] text-white/75 truncate">
                                {formatFollowers(acc.followers)} followers · Affinity {acc.affinity}
                              </div>
                            </div>
                          </div>
                          {acc.role !== 'PLAYER' && (
                            <div className="flex flex-col gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  retroAudio.play('click');
                                  onUpdateSave(toggleFollowAccount(save, acc.handle));
                                }}
                                className={`px-2 py-1 text-[9px] border cursor-pointer ${
                                  acc.following
                                    ? 'bg-[#3A2347] text-white border-white/50'
                                    : 'bg-[#A22B6B] text-white border-white'
                                }`}
                              >
                                {acc.following ? 'FOLLOWING' : 'FOLLOW'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenDm({
                                    contactId: acc.id,
                                    contactName: acc.displayName,
                                    contactHandle: acc.handle,
                                    role: acc.role,
                                    accentColor: acc.accentColor,
                                  })
                                }
                                className="px-2 py-0.5 text-[8px] bg-[#22D3EE] text-black border border-white font-bold cursor-pointer rb-no-text-shadow"
                              >
                                DM
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenTrashTalk(acc.handle)}
                                className="px-2 py-0.5 text-[8px] bg-[#DC2626] text-white border border-white cursor-pointer"
                              >
                                TALK
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : rankedPosts.length === 0 ? (
                    <div className="text-xs text-white/70 p-4 text-center">
                      NO POSTS HERE YET. TAP + NEW POST TO BUILD YOUR BRAND.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {rankedPosts.map((post) => (
                        <div
                          key={post.id}
                          className="bg-[#24132E] border-2 border-[#593E6C] p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {post.authorHandle === life.playerHandle ||
                              post.authorName.toLowerCase().includes(myTeam.shortName.toLowerCase()) ? (
                                <TeamLogo team={myTeam} size="xs" />
                              ) : (
                                <div
                                  className="w-8 h-8 shrink-0 flex items-center justify-center border border-white/70 text-[10px] text-white"
                                  style={{ backgroundColor: post.avatarColor }}
                                >
                                  {post.authorName.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] text-white truncate">
                                    {post.authorName}
                                  </span>
                                  {post.verified && (
                                    <span className="text-[8px] bg-[#38BDF8] text-black px-0.5">✓</span>
                                  )}
                                </div>
                                <div className="text-[9px] text-white/65 truncate">
                                  {post.authorHandle} · W{post.week}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {post.authorHandle !== life.playerHandle && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenTrashTalk(post.authorHandle)}
                                    className="px-1.5 py-0.5 bg-[#DC2626] text-white text-[8px] border border-white cursor-pointer"
                                  >
                                    TALK
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenDm({
                                        contactId: post.authorHandle,
                                        contactName: post.authorName,
                                        contactHandle: post.authorHandle,
                                        role: post.authorRole,
                                        accentColor: post.mediaAccent,
                                      })
                                    }
                                    className="px-1.5 py-0.5 bg-[#22D3EE] text-black text-[8px] font-bold border border-white cursor-pointer rb-no-text-shadow"
                                  >
                                    DM
                                  </button>
                                </>
                              )}
                              <span
                                className="text-[9px] px-1.5 py-0.5 border"
                                style={{
                                  borderColor: post.algoTag === 'VIRAL' ? '#FACC15' : '#A22B6B',
                                  color: post.algoTag === 'VIRAL' ? '#FACC15' : '#F9A8D4',
                                }}
                              >
                                {post.algoTag ?? 'FOR YOU'} · {post.viralScore}
                              </span>
                            </div>
                          </div>

                          {/* Interactive Video Reel OR Crisp Retro Graphic Media Card */}
                          {post.isVideo ? (
                            <SocialVideoPlayer
                              title={post.mediaLabel}
                              subtitle={`${post.engagementRate}% ENG · TAP TO ${'PLAY'}`}
                              soundTag={post.videoSoundTag ?? '♫ ORIGINAL AUDIO'}
                              duration={post.videoDuration ?? '0:34'}
                              bgHex={post.mediaBg}
                              accentHex={post.mediaAccent}
                            />
                          ) : (
                            <div
                              className="px-3 py-3 border border-white/30 flex items-center justify-between gap-2"
                              style={{ backgroundColor: post.mediaBg }}
                            >
                              <span
                                className="text-xs sm:text-sm tracking-wide rb-shadow"
                                style={{ color: post.mediaAccent }}
                              >
                                {post.mediaLabel}
                              </span>
                              <span className="text-[9px] text-white/85">
                                {post.engagementRate}% ENG
                              </span>
                            </div>
                          )}

                          <p className="text-xs text-white leading-snug normal-case">
                            {post.caption}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] border-t border-white/15 pt-1.5">
                            <div className="flex items-center gap-3 tabular-nums">
                              <button
                                type="button"
                                onClick={() => {
                                  retroAudio.play('click');
                                  onUpdateSave(toggleLikePost(save, post.id));
                                }}
                                className={`cursor-pointer ${
                                  post.likedByUser ? 'text-[#FB7185]' : 'text-white/80 hover:text-white'
                                }`}
                              >
                                {post.likedByUser ? '♥' : '♡'} {post.likes.toLocaleString()}
                              </button>
                              <span className="text-white/75">
                                {post.commentsCount} CMT
                              </span>
                              <span className="text-white/75">
                                {post.shares.toLocaleString()} SHR
                              </span>
                              {post.followerGain && (
                                <span className="text-[#4ADE80]">
                                  +{post.followerGain.toLocaleString()} FOL
                                </span>
                              )}
                            </div>

                            {!post.repliedByUser && (
                              <div className="flex items-center gap-1">
                                {(['HYPE', 'HUMBLE', 'BOLD'] as const).map((tone) => (
                                  <button
                                    key={tone}
                                    type="button"
                                    disabled={freeActions <= 0}
                                    onClick={() => {
                                      const res = replyToSnapgramPost(save, post.id, tone);
                                      retroAudio.play(res.ok ? 'success' : 'error');
                                      if (res.ok) onUpdateSave(res.nextSave);
                                      showNotice(res.summary);
                                    }}
                                    className="px-1.5 py-0.5 text-[8px] bg-[#462E56] hover:bg-[#E8C14B] hover:text-black border border-white/40 cursor-pointer disabled:opacity-40"
                                  >
                                    {tone}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {post.comments.length > 0 && (
                            <div className="space-y-1 pl-2 border-l-2 border-[#A22B6B]/70">
                              {post.comments.slice(-3).map((c) => (
                                <div key={c.id} className="text-[9px] text-white/85 normal-case">
                                  <span className={c.isUser ? 'text-[#E8C14B]' : c.isPositive ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'}>
                                    {c.handle}:
                                  </span>{' '}
                                  {c.text}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 2b. TICTAC SHORT-FORM VIDEO APP */}
              {activeApp === 'TICTAC' && (
                <div className="space-y-3">
                  <div className="bg-black border-2 border-[#22D3EE] p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs sm:text-sm text-[#22D3EE]">
                        TICTAC · {life.playerHandle}
                      </div>
                      <div className="text-[9px] text-[#F472B6]">
                        {formatFollowers(life.tictacFollowers ?? 0)} FOLLOWERS · VIRAL SHORT-FORM FEED
                      </div>
                    </div>
                    <span className="px-2 py-0.5 bg-[#22D3EE] text-black text-[9px] font-bold rb-no-text-shadow">
                      FOR YOU
                    </span>
                  </div>

                  {/* Quick Record Bar */}
                  <div className="bg-[#1C0E24] border-2 border-[#F472B6] p-2.5 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {(['DANCE', 'MICD_UP', 'TRICK_SHOT', 'LOCKER_ROOM', 'DAY_IN_LIFE'] as TicTacCategory[]).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setTtCategory(cat)}
                          className={`px-2 py-1 text-[8px] border cursor-pointer ${
                            ttCategory === cat
                              ? 'bg-[#F472B6] text-black border-white font-bold rb-no-text-shadow'
                              : 'bg-[#362044] text-white border-white/25'
                          }`}
                        >
                          {cat.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap gap-2">
                      <input
                        type="text"
                        maxLength={120}
                        value={ttCaption}
                        onChange={(e) => setTtCaption(e.target.value)}
                        placeholder="Caption your TicTac clip..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 bg-black/70 border border-white/40 text-xs text-white focus:outline-none focus:border-[#22D3EE]"
                      />
                      <button
                        type="button"
                        disabled={freeActions < 1}
                        onClick={() => {
                          const res = createTicTacVideo(save, ttCategory, ttCaption);
                          retroAudio.play(res.ok ? 'starrating' : 'error');
                          if (res.ok) {
                            onUpdateSave(res.nextSave);
                            setTtCaption('');
                          }
                          showNotice(res.summary);
                        }}
                        className="px-3 py-1.5 bg-[#22D3EE] text-black border border-white text-[9px] font-bold cursor-pointer disabled:opacity-40 rb-no-text-shadow shrink-0"
                      >
                        POST CLIP (1 FREE)
                      </button>
                    </div>
                  </div>

                  {/* Vertical-style Interactive Video Clip Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(life.tictacVideos ?? []).map((v) => (
                      <div
                        key={v.id}
                        className="border-2 border-white/40 shadow-[2px_2px_0_#000] overflow-hidden flex flex-col justify-between bg-[#140A1C]"
                      >
                        <div className="p-2 flex items-start justify-between gap-2 bg-black/50">
                          <div className="min-w-0">
                            <div className="text-[10px] text-white font-bold truncate">{v.handle}</div>
                            <div className="text-[8px] truncate" style={{ color: v.accentHex }}>{v.category.replace('_', ' ')}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!v.isUser && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenDm({
                                    contactId: v.handle,
                                    contactName: v.authorName,
                                    contactHandle: v.handle,
                                    role: 'FAN',
                                    accentColor: v.accentHex,
                                  })
                                }
                                className="px-1.5 py-0.5 bg-[#22D3EE] text-black text-[8px] font-bold border border-white cursor-pointer rb-no-text-shadow"
                              >
                                DM
                              </button>
                            )}
                            <span className="px-1.5 py-0.5 bg-black/70 text-[#E8C14B] text-[8px] tabular-nums">
                              {formatFollowers(v.views)}
                            </span>
                          </div>
                        </div>
                        <div className="p-1.5">
                          <SocialVideoPlayer
                            title={v.authorName}
                            subtitle={v.caption}
                            soundTag={v.soundTag}
                            duration={v.duration ?? '0:22'}
                            bgHex={v.bgHex}
                            accentHex={v.accentHex}
                            compact
                            frames={
                              v.category === 'DANCE'
                                ? ['TUNNEL WALK-OUT', 'HIT THE STEP!', 'SQUAD JOINS IN', 'LOOP REPLAY']
                                : v.category === 'TRICK_SHOT'
                                  ? ['LINING UP SHOT', 'DEEP LAUNCH', 'BULLSEYE!', 'CROWD REACT']
                                  : undefined
                            }
                          />
                        </div>
                        <div className="px-2 pb-1.5 text-[9px] text-white normal-case leading-snug">
                          {v.caption}
                        </div>
                        <div className="p-2 bg-black/55 flex items-center justify-between text-[9px]">
                          <button
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              onUpdateSave(toggleLikeTicTac(save, v.id));
                            }}
                            className={`px-2 py-0.5 border cursor-pointer ${
                              v.likedByUser ? 'bg-[#F472B6] text-black border-white rb-no-text-shadow' : 'bg-black/50 text-white border-white/30'
                            }`}
                          >
                            ♥ {formatFollowers(v.likes)}
                          </button>
                          <span className="text-white/80">↗ {formatFollowers(v.shares)}</span>
                          <span className="text-[#4ADE80] tabular-nums">
                            {v.followerGain ? `+${formatFollowers(v.followerGain)} FOL` : `W${v.week}`}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2c. UTUBE LONG-FORM VIDEO CHANNEL */}
              {activeApp === 'UTUBE' && (
                <div className="space-y-3">
                  <div className="bg-[#230B0E] border-2 border-[#EF4444] p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs sm:text-sm text-white flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-[#EF4444] text-white text-[9px] font-bold">▶ UTUBE</span>
                        {save.player.firstName.toUpperCase()} {save.player.lastName.toUpperCase()}
                      </div>
                      <div className="text-[9px] text-[#FCA5A5] mt-0.5 tabular-nums">
                        {formatFollowers(life.utubeSubscribers ?? 0)} SUBS · TOTAL EARNED ${(life.utubeTotalEarned ?? 0).toLocaleString()}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 border text-[8px] ${
                      (life.utubeSubscribers ?? 0) >= 1000
                        ? 'bg-[#14532D] text-[#4ADE80] border-[#4ADE80]'
                        : 'bg-black/50 text-[#E8C14B] border-[#E8C14B]'
                    }`}>
                      {(life.utubeSubscribers ?? 0) >= 1000 ? 'MONETIZED $$$' : `${formatFollowers(life.utubeSubscribers ?? 0)} / 1K FOR $$$`}
                    </span>
                  </div>

                  {/* Upload Studio */}
                  <div className="bg-[#1C0E24] border-2 border-[#EF4444]/80 p-2.5 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {(['VLOG', 'HIGHLIGHTS', 'FILM_ROOM', 'QNA', 'MICD_UP'] as UTubeCategory[]).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setYtCategory(cat)}
                          className={`px-2 py-1 text-[8px] border cursor-pointer ${
                            ytCategory === cat
                              ? 'bg-[#EF4444] text-white border-white font-bold'
                              : 'bg-[#362044] text-white/80 border-white/25'
                          }`}
                        >
                          {cat.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap gap-2">
                      <input
                        type="text"
                        maxLength={72}
                        value={ytTitle}
                        onChange={(e) => setYtTitle(e.target.value)}
                        placeholder="Video title (e.g. Game Day Vlog vs Rival!)..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 bg-black/60 border border-white/40 text-xs text-white focus:outline-none focus:border-[#EF4444]"
                      />
                      <button
                        type="button"
                        disabled={freeActions < 1}
                        onClick={() => {
                          const res = publishUTubeVideo(save, ytCategory, ytTitle);
                          retroAudio.play(res.ok ? 'starrating' : 'error');
                          if (res.ok) {
                            onUpdateSave(res.nextSave);
                            setYtTitle('');
                            const newest = res.nextSave.life?.utubeVideos?.[0];
                            if (newest) setActiveYtId(newest.id);
                          }
                          showNotice(res.summary);
                        }}
                        className="px-3 py-1.5 bg-[#EF4444] text-white border border-white text-[9px] font-bold cursor-pointer disabled:opacity-40 shrink-0"
                      >
                        UPLOAD (1 FREE)
                      </button>
                    </div>
                  </div>

                  {/* Featured Playable Video Stage */}
                  {(() => {
                    const ytList = life.utubeVideos ?? [];
                    const featured = ytList.find((x) => x.id === activeYtId) ?? ytList[0] ?? null;
                    if (!featured) {
                      return (
                        <div className="bg-[#24132E] border-2 border-dashed border-[#EF4444]/60 p-4 text-center space-y-1">
                          <div className="text-xs text-[#FCA5A5]">NO VIDEOS UPLOADED YET</div>
                          <div className="text-[9px] text-white/75">
                            UPLOAD YOUR FIRST VLOG, FILM ROOM, OR HIGHLIGHT TAPE TO START EARNING VIEWS, SUBS &amp; AD REVENUE AT 1,000 SUBS.
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div className="space-y-2.5">
                        <SocialVideoPlayer
                          title={featured.title}
                          subtitle={`${formatFollowers(featured.views)} VIEWS · ${formatFollowers(featured.watchHours)} WATCH HRS`}
                          soundTag={`UTUBE · ${featured.category.replace('_', ' ')}`}
                          duration={featured.duration}
                          bgHex={featured.bgHex}
                          accentHex="#EF4444"
                          frames={[
                            'INTRO · LOCKED IN',
                            'MAIN SEGMENT · GAME FILM',
                            'BIG MOMENT HIGHLIGHT',
                            'OUTRO · LIKE & SUB',
                          ]}
                        />
                        <div className="space-y-1.5">
                          {ytList.map((vid) => (
                            <button
                              key={vid.id}
                              type="button"
                              onClick={() => {
                                retroAudio.play('click');
                                setActiveYtId(vid.id);
                              }}
                              className={`w-full text-left bg-[#24132E] border-2 p-2 flex flex-wrap items-center gap-3 cursor-pointer ${
                                featured.id === vid.id ? 'border-[#EF4444]' : 'border-[#6E5184]'
                              }`}
                            >
                              <div
                                className="w-24 h-14 border border-white/50 flex flex-col items-center justify-center relative shrink-0"
                                style={{ backgroundColor: vid.bgHex }}
                              >
                                <span className="text-sm text-white">▶</span>
                                <span className="absolute bottom-0.5 right-1 text-[8px] bg-black/80 px-1 text-white tabular-nums">
                                  {vid.duration}
                                </span>
                              </div>
                              <div className="flex-1 min-w-[140px] space-y-0.5">
                                <div className="text-[11px] text-white leading-tight">{vid.title}</div>
                                <div className="flex flex-wrap gap-2 text-[9px] tabular-nums">
                                  <span className="text-[#E8C14B]">{formatFollowers(vid.views)} VIEWS</span>
                                  <span className="text-[#38BDF8]">+{formatFollowers(vid.subGain)} SUBS</span>
                                  {vid.adRevenue > 0 && (
                                    <span className="text-[#4ADE80]">+${vid.adRevenue.toLocaleString()}</span>
                                  )}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* 3. CONTACTS & CHEMISTRY BONDS */}
              {activeApp === 'CONTACTS' && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="text-[10px] text-[#E8C14B]">CHEMISTRY &amp; ACTIVE BOND PERKS</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {bondPerks.map((b) => (
                        <div key={b.id} className="bg-[#1C0E24] border-2 p-2.5 space-y-1" style={{ borderColor: b.color }}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] text-white truncate">{b.label}</span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 bg-black/60" style={{ color: b.color }}>
                              {b.tier} · {b.score}
                            </span>
                          </div>
                          <div className="h-2 bg-black/60 border border-black">
                            <div className="h-full" style={{ width: `${b.score}%`, backgroundColor: b.color }} />
                          </div>
                          <div className="text-[8px] text-[#E2D9EC]">{b.perkText}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-[10px] text-[#E8C14B] pt-1">
                    SQUAD, COACHES &amp; SOCIAL CIRCLE ({life.accounts.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {life.accounts.filter((a) => a.role !== 'PLAYER').map((acc) => (
                      <div key={acc.id} className="bg-[#24132E] border border-[#6E5184] p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-white truncate">{acc.displayName}</span>
                          <span className="text-[9px] text-[#38BDF8]">{acc.role}</span>
                        </div>
                        <div className="text-[9px] text-white/70 truncate">{acc.handle}</div>
                        <div className="h-2 bg-black/50 border border-black">
                          <div
                            className="h-full"
                            style={{
                              width: `${acc.affinity}%`,
                              backgroundColor: acc.affinity >= 70 ? '#4ADE80' : acc.affinity >= 40 ? '#E8C14B' : '#F87171',
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[9px] text-white/80">AFFINITY {acc.affinity}/100</div>
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenDm({
                                contactId: acc.id,
                                contactName: acc.displayName,
                                contactHandle: acc.handle,
                                role: acc.role,
                                accentColor: acc.accentColor,
                              })
                            }
                            className="px-2 py-0.5 bg-[#22D3EE] text-black text-[8px] font-bold border border-white cursor-pointer rb-no-text-shadow"
                          >
                            TEXT / DM
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. CALENDAR */}
              {activeApp === 'CALENDAR' && (
                <div className="space-y-1.5">
                  {life.calendar.map((ev) => {
                    const matchGame = (save.schedule ?? []).find((g) => g.week === ev.week);
                    const oppTeam = matchGame
                      ? getTeamByIdForEra(matchGame.opponentId, safeEra, save.selectedState)
                      : null;
                    return (
                      <div
                        key={ev.id}
                        className={`p-2.5 border flex items-center justify-between gap-2 ${
                          ev.week === save.week
                            ? 'bg-[#5A396F] border-[#E8C14B]'
                            : 'bg-[#24132E] border-[#593E6C]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {oppTeam ? <TeamLogo team={oppTeam} size="xs" /> : <TeamLogo team={myTeam} size="xs" />}
                          <div className="min-w-0">
                            <div className="text-[10px] text-white truncate">
                              WK {ev.week} · {ev.title}
                            </div>
                            <div className="text-[9px] text-white/70 truncate">{ev.note}</div>
                          </div>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.5 bg-[#3A2347] border border-white/30 text-[#E8C14B] shrink-0">
                          {ev.completed ? 'DONE' : ev.kind}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 5. MOOD */}
              {activeApp === 'MOOD' && (
                <div className="space-y-3">
                  <div className="bg-[#24132E] border-2 border-[#E8C14B] p-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-[#E8C14B]">CURRENT MOOD</div>
                      <div className="text-2xl text-white tabular-nums">{Math.round(save.player.morale)}%</div>
                    </div>
                    <PixelSmileyIcon size={40} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={freeActions < 1}
                      onClick={() => handleLifeAction('REST')}
                      className="p-3 bg-[#4A325A] hover:bg-[#5B406D] border-2 border-white/60 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="text-xs text-[#E8C14B]">REST &amp; RECOVER (1 FREE)</div>
                      <div className="text-[9px] text-white/80 mt-1">+12 CONDITION · +4 MOOD</div>
                    </button>
                    <button
                      type="button"
                      disabled={freeActions < 1}
                      onClick={() => handleLifeAction('MUSIC')}
                      className="p-3 bg-[#4A325A] hover:bg-[#5B406D] border-2 border-white/60 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="text-xs text-[#E8C14B]">UNWIND / MUSIC (1 FREE)</div>
                      <div className="text-[9px] text-white/80 mt-1">+8 MOOD · +3 HYPE</div>
                    </button>
                    <button
                      type="button"
                      disabled={freeActions < 1}
                      onClick={() => handleLifeAction('TEAM_HANG')}
                      className="p-3 bg-[#4A325A] hover:bg-[#5B406D] border-2 border-white/60 text-left cursor-pointer disabled:opacity-40 sm:col-span-2"
                    >
                      <div className="text-xs text-[#E8C14B]">SQUAD HANGOUT (1 FREE)</div>
                      <div className="text-[9px] text-white/80 mt-1">+10 TEAM BOND · +5 MOOD</div>
                    </button>
                  </div>
                </div>
              )}

              {/* 6. COACHES */}
              {activeApp === 'COACHES' && (
                <div className="space-y-3">
                  <div className="bg-[#24132E] border-2 border-[#1F6D78] p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white">HC {save.coaches.hc.name.toUpperCase()}</span>
                      <span className="text-xs text-[#E8C14B]">
                        TRUST {Math.round(save.player.relationships.coach)}%
                      </span>
                    </div>
                    <div className="text-[9px] text-white/75">
                      OC: {save.coaches.of.name} · DC: {save.coaches.df.name}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={freeActions < 1}
                      onClick={() => handleLifeAction('COACH_FILM')}
                      className="p-3 bg-[#4A325A] hover:bg-[#5B406D] border-2 border-white/60 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="text-xs text-[#E8C14B]">EXTRA FILM ROOM (1 FREE)</div>
                      <div className="text-[9px] text-white/80 mt-1">+9 COACH TRUST · +18 XP</div>
                    </button>
                    <button
                      type="button"
                      disabled={freeActions < 1}
                      onClick={() => handleLifeAction('ASK_SNAPS')}
                      className="p-3 bg-[#4A325A] hover:bg-[#5B406D] border-2 border-white/60 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="text-xs text-[#E8C14B]">TALK ROLE / SNAPS (1 FREE)</div>
                      <div className="text-[9px] text-white/80 mt-1">+4 COACH TRUST · +3 MOOD</div>
                    </button>
                  </div>
                </div>
              )}

              {/* 7. DATING & RELATIONSHIPS — 1,050 Pool, 12 Personalities, Dynamic 10-Match Feed */}
              {activeApp === 'DATING' && (() => {
                const trackedList = life.datingCandidates ?? [];
                const existingMap = new Map<string, DatingCandidate>();
                trackedList.forEach((c) => {
                  existingMap.set(c.id, c);
                  existingMap.set(c.handle.toLowerCase(), c);
                });
                const curatedTen = selectTenMatchesForPlayer(save, existingMap, {
                  batchSeed: datingBatchSeed,
                  personalityFilter: datingPersonaFilter,
                });
                const allLookup = [...trackedList, ...curatedTen];
                const partner = trackedList.find((c) => c.isPartner || c.name === life.datingPartnerName) ?? null;
                const focusedCand = activeDateProfileId
                  ? allLookup.find((c) => c.id === activeDateProfileId) ?? null
                  : null;
                const mult = save.era === 'HIGH_SCHOOL' ? 1 : save.era === 'COLLEGE' ? 4 : 20;
                const dateActions: Array<{ kind: DatingActivityKind; label: string; cost: string; effect: string }> = [
                  { kind: 'WALK_TALK', label: 'WALK & TALK', cost: '1 FREE · $0', effect: '+10 CHEM · +6 COND · +8 MOOD' },
                  { kind: 'COFFEE', label: 'COFFEE RUN', cost: `1 FREE · $${15 * mult}`, effect: '+11 CHEM · +3 COND · +7 MOOD' },
                  { kind: 'MOVIE_NIGHT', label: 'MOVIE NIGHT', cost: `1 FREE · $${12 * mult}`, effect: '+13 CHEM · +8 COND · +9 MOOD' },
                  { kind: 'COOK_TOGETHER', label: 'COOK DINNER', cost: `1 FREE · $${22 * mult}`, effect: '+14 CHEM · +7 COND · +10 MOOD' },
                  { kind: 'DEEP_TALK', label: 'DEEP CONVO', cost: '1 FREE · $0', effect: '+15 CHEM · +9 MOOD' },
                  { kind: 'STUDY_DATE', label: 'STUDY SESSION', cost: '1 FREE · $0', effect: save.era !== 'NFL' ? '+9 CHEM · +GPA' : '+9 CHEM · +TRUST' },
                  { kind: 'GAME_TICKETS', label: 'SIDELINE PASS', cost: `0 FREE · $${30 * mult}`, effect: '+12 CHEM · +4 HYPE' },
                  { kind: 'COUPLE_POST', label: 'POST TOGETHER', cost: '1 FREE · $0', effect: '+8 CHEM · +FOLLOWERS' },
                  { kind: 'ROMANTIC_DINNER', label: 'DINNER DATE', cost: `1 FREE · $${55 * mult}`, effect: '+18 CHEM · +11 MOOD' },
                  { kind: 'SURPRISE_GIFT', label: 'THOUGHTFUL GIFT', cost: `0 FREE · $${60 * mult}`, effect: '+20 CHEM · +10 MOOD' },
                  { kind: 'WEEKEND_TRIP', label: 'WEEKEND TRIP', cost: `2 FREE · $${90 * mult}`, effect: '+26 CHEM · +12 COND · +16 MOOD' },
                ];
                const talkTopics: Array<{ id: TalkTopic; label: string; hint: string }> = [
                  { id: 'CHECK_IN', label: 'ASK ABOUT THEIR DAY', hint: '+10–14 CHEM' },
                  { id: 'SHARED_INTEREST', label: 'TALK INTERESTS', hint: '+12–17 CHEM' },
                  { id: 'REAL_TALK', label: 'OPEN UP / REAL TALK', hint: '+14–18 CHEM · +8 MOOD' },
                  { id: 'INVITE_HANG', label: 'INVITE TO HANG OUT', hint: '+11–16 CHEM · +7 MOOD' },
                ];

                const sendInlinePersonDm = (cand: DatingCandidate, text: string, costFree = 0) => {
                  const trimmed = text.trim();
                  if (!trimmed) return;
                  const seededSave: CareerSave = JSON.parse(JSON.stringify(save));
                  ensureDatingCandidateInSave(seededSave, cand.id);
                  const opened = openOrCreateDmThread(seededSave, {
                    contactId: cand.id,
                    contactName: cand.name,
                    contactHandle: cand.handle,
                    role: 'PARTNER',
                    accentColor: cand.accentColor,
                  });
                  const sent = sendDmMessage(opened.nextSave, opened.threadId, trimmed, costFree);
                  retroAudio.play(sent.ok ? 'success' : 'error');
                  if (sent.ok) {
                    onUpdateSave(sent.nextSave);
                    setInlineTalkDraft('');
                  }
                  showNotice(sent.summary);
                };

                // Focused Profile & Inline DM Thread View
                if (focusedCand) {
                  const thread = (life.dmThreads ?? []).find(
                    (t) => t.contactHandle.toLowerCase() === focusedCand.handle.toLowerCase()
                  );
                  return (
                    <div className="space-y-2.5 flex-1 flex flex-col min-h-0">
                      <div className="flex items-center justify-between gap-2 bg-[#24132E] border-2 p-2.5" style={{ borderColor: focusedCand.accentColor }}>
                        <div className="flex items-center gap-3 min-w-0">
                          <DatingFacePortrait
                            seed={focusedCand.id}
                            look={focusedCand.look}
                            accentColor={focusedCand.accentColor}
                            chemistry={focusedCand.chemistry}
                            size={60}
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm text-white">{focusedCand.name.toUpperCase()}</span>
                              {focusedCand.age && (
                                <span className="text-[9px] text-white/75">({focusedCand.age})</span>
                              )}
                              <span className="text-[8px] px-1.5 py-0.5 bg-black/50" style={{ color: focusedCand.accentColor }}>
                                {focusedCand.vibe}
                              </span>
                            </div>
                            <div className="text-[9px] text-white/70 normal-case mt-0.5">
                              {focusedCand.handle}
                              {focusedCand.location ? ` · ${focusedCand.location}` : ''}
                            </div>
                            <div className="text-[9px] text-white/85 normal-case leading-snug mt-0.5">
                              {focusedCand.bio}
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {(focusedCand.interests ?? []).map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[7px] px-1.5 py-0.5 bg-black/45 border border-white/25 text-[#FDE68A]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setActiveDateProfileId(null);
                          }}
                          className="px-2.5 py-1.5 bg-[#4A325A] border border-white text-[9px] text-white shrink-0 cursor-pointer"
                        >
                          ◀ BACK
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-[#1D0F26] border border-white/20 px-3 py-1.5 text-[9px]">
                        <span className="text-white/85">
                          BOND / CHEM <strong className="text-[#FDA4AF]">{focusedCand.chemistry}/100</strong> · INTEREST{' '}
                          <strong className="text-[#4ADE80]">{focusedCand.interest}/100</strong>
                        </span>
                        <span className="text-[#4ADE80]">{focusedCand.perkHint}</span>
                      </div>

                      {/* Real Talk Topics (1 Free each, logged right into DM thread) */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {talkTopics.map((tp) => (
                          <button
                            key={tp.id}
                            type="button"
                            disabled={freeActions < 1}
                            onClick={() => {
                              const res = talkWithCandidate(save, focusedCand.id, tp.id);
                              retroAudio.play(res.ok ? 'success' : 'error');
                              if (res.ok) onUpdateSave(res.nextSave);
                              showNotice(res.summary);
                            }}
                            className="p-2 bg-[#4A325A] hover:bg-[#624276] border border-white/50 text-left cursor-pointer disabled:opacity-40"
                          >
                            <div className="text-[8px] text-[#E8C14B] leading-tight">{tp.label}</div>
                            <div className="text-[7px] text-[#4ADE80] mt-0.5">{tp.hint} (1)</div>
                          </button>
                        ))}
                      </div>

                      {/* Inline DM Conversation History */}
                      <div className="flex-1 min-h-[140px] max-h-[210px] overflow-y-auto bg-[#1B0D24] border-2 border-[#22D3EE]/55 p-2.5 space-y-1.5">
                        {!thread || thread.messages.length === 0 ? (
                          <div className="space-y-2">
                            <div className="text-[9px] text-white/60 normal-case">
                              Start a real conversation with {focusedCand.name.split(' ')[0]} below — pick a topic or type your own DM.
                            </div>
                            {focusedCand.lastMessage && (
                              <div className="max-w-[85%] px-2.5 py-1.5 bg-[#3D254B] border border-white/30 text-[10px] text-white normal-case">
                                {focusedCand.lastMessage}
                              </div>
                            )}
                          </div>
                        ) : (
                          thread.messages.map((m) => (
                            <div key={m.id} className={`flex flex-col ${m.sender === 'USER' ? 'items-end' : 'items-start'}`}>
                              <div
                                className={`max-w-[85%] px-2.5 py-1.5 text-[10px] normal-case border ${
                                  m.sender === 'USER'
                                    ? 'bg-[#22D3EE] text-black border-white rb-no-text-shadow'
                                    : 'bg-[#3D254B] text-white border-white/30'
                                }`}
                              >
                                {m.text}
                              </div>
                              {m.deltaLabel && <span className="text-[7px] text-[#4ADE80] mt-0.5">{m.deltaLabel}</span>}
                            </div>
                          ))
                        )}
                      </div>

                      {/* Free-form DM input + Ask To Date */}
                      <div className="flex flex-wrap gap-1.5">
                        <input
                          type="text"
                          maxLength={160}
                          value={inlineTalkDraft}
                          onChange={(e) => setInlineTalkDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && inlineTalkDraft.trim()) {
                              sendInlinePersonDm(focusedCand, inlineTalkDraft, 0);
                            }
                          }}
                          placeholder={`Message ${focusedCand.name.split(' ')[0]}...`}
                          className="flex-1 min-w-[160px] px-2.5 py-1.5 bg-black/55 border border-white/45 text-xs text-white focus:outline-none focus:border-[#22D3EE]"
                        />
                        <button
                          type="button"
                          disabled={!inlineTalkDraft.trim()}
                          onClick={() => sendInlinePersonDm(focusedCand, inlineTalkDraft, 0)}
                          className="px-3 py-1.5 bg-[#22A84A] text-white border border-white text-[9px] cursor-pointer disabled:opacity-40"
                        >
                          SEND DM (0)
                        </button>
                        {!focusedCand.isPartner && (
                          <button
                            type="button"
                            disabled={freeActions < 1 || focusedCand.chemistry < 40}
                            onClick={() => {
                              const res = askOutCandidate(save, focusedCand.id);
                              retroAudio.play(res.ok ? 'starrating' : 'error');
                              if (res.ok) {
                                onUpdateSave(res.nextSave);
                                setActiveDateProfileId(null);
                              }
                              showNotice(res.summary);
                            }}
                            className="px-3 py-1.5 bg-[#E8C14B] text-black border border-white text-[9px] font-bold cursor-pointer disabled:opacity-35 rb-no-text-shadow"
                          >
                            ASK TO DATE ({focusedCand.chemistry}/40)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3 overflow-y-auto pr-1">
                    <div className="bg-[#24132E] border-2 border-[#D4577A] p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {partner ? (
                          <DatingFacePortrait
                            seed={partner.id}
                            look={partner.look}
                            accentColor={partner.accentColor}
                            chemistry={life.datingLevel}
                            size={56}
                          />
                        ) : (
                          <PixelHeartIcon size={38} />
                        )}
                        <div className="min-w-0">
                          <div className="text-[10px] text-[#FDA4AF]">
                            STAGE: {(life.datingStage ?? life.datingStatus).replace('_', ' ')}
                          </div>
                          <div className="text-sm text-white mt-0.5 truncate">
                            {partner ? partner.name.toUpperCase() : life.datingPartnerName ? life.datingPartnerName.toUpperCase() : 'SINGLE (--)'}
                            {partner?.age ? ` (${partner.age})` : ''}
                          </div>
                          <div className="text-[9px] text-white/75 mt-0.5 normal-case">
                            {partner
                              ? `${partner.vibe} · Bond ${life.datingLevel}/100 · ${partner.perkHint}`
                              : 'Talk through DMs to get to know people and build a real bond (40+ to date).'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {partner ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveDateProfileId(partner.id)}
                            className="px-3 py-1.5 bg-[#22D3EE] text-black border border-white text-[9px] font-bold cursor-pointer rb-no-text-shadow"
                          >
                            TALK / DM {partner.name.split(' ')[0].toUpperCase()}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenDm({
                                contactId: partner.id,
                                contactName: partner.name,
                                contactHandle: partner.handle,
                                role: 'PARTNER',
                                accentColor: partner.accentColor,
                              })
                            }
                            className="px-3 py-1.5 bg-[#4A325A] text-white border border-white/70 text-[9px] cursor-pointer"
                          >
                            OPEN IN MESSAGES
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = performDatingActivity(save, 'BREAK_UP');
                              retroAudio.play('click');
                              if (res.ok) onUpdateSave(res.nextSave);
                              showNotice(res.summary);
                            }}
                            className="px-3 py-1.5 bg-[#7F1D1D] border border-[#FCA5A5] text-[9px] text-white cursor-pointer"
                          >
                            END RELATIONSHIP
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {dateActions.map((act) => (
                            <button
                              key={act.kind}
                              type="button"
                              onClick={() => {
                                const res = performDatingActivity(save, act.kind);
                                retroAudio.play(res.ok ? 'success' : 'error');
                                if (res.ok) onUpdateSave(res.nextSave);
                                showNotice(res.summary);
                              }}
                              className="p-2.5 bg-[#4A325A] hover:bg-[#624276] border-2 border-white/60 text-left cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-1 text-[9px]">
                                <span className="text-[#E8C14B]">{act.label}</span>
                                <span className="text-[7px] text-[#FDA4AF]">{act.cost}</span>
                              </div>
                              <div className="text-[8px] text-white/85 mt-0.5">{act.effect}</div>
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2.5">
                        {/* Dynamic 10-of-1,050 Discovery Bar + Personality Filters */}
                        <div className="bg-[#1D0F26] border border-white/25 p-2.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-[8px] text-[#E8C14B]">
                              SHOWING 10 OF {DATING_POOL_SIZE.toLocaleString()} · MATCHED TO YOUR CLOUT, GPA, MOOD &amp; ERA
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                retroAudio.play('click');
                                setDatingBatchSeed((s) => s + 1);
                              }}
                              className="px-2.5 py-1 bg-[#22D3EE] text-black border border-white text-[8px] font-bold cursor-pointer rb-no-text-shadow"
                            >
                              ↻ DISCOVER 10 NEW
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() => setDatingPersonaFilter('ALL')}
                              className={`px-2 py-0.5 text-[7px] border cursor-pointer ${
                                datingPersonaFilter === 'ALL'
                                  ? 'bg-[#E8C14B] text-black border-white font-bold rb-no-text-shadow'
                                  : 'bg-[#3D254B] text-white border-white/25'
                              }`}
                            >
                              ALL
                            </button>
                            {(Object.keys(PERSONALITY_META) as DatingPersonality[]).map((pk) => {
                              const meta = PERSONALITY_META[pk];
                              const active = datingPersonaFilter === pk;
                              return (
                                <button
                                  key={pk}
                                  type="button"
                                  onClick={() => setDatingPersonaFilter(pk)}
                                  className={`px-2 py-0.5 text-[7px] border cursor-pointer ${
                                    active
                                      ? 'text-black border-white font-bold rb-no-text-shadow'
                                      : 'bg-[#3D254B] text-white border-white/25'
                                  }`}
                                  style={active ? { backgroundColor: meta.color } : undefined}
                                >
                                  {meta.short}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {curatedTen.map((c) => {
                            const pMeta = c.personality ? PERSONALITY_META[c.personality] : null;
                            return (
                          <div key={c.id} className="bg-[#24132E] border-2 p-2.5 space-y-2" style={{ borderColor: c.accentColor }}>
                            <div className="flex items-start gap-2.5">
                              <DatingFacePortrait
                                seed={c.id}
                                look={c.look}
                                accentColor={c.accentColor}
                                chemistry={c.chemistry}
                                size={56}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs text-white truncate">
                                    {c.name} {c.age ? <span className="text-[9px] text-white/65">{c.age}</span> : null}
                                  </span>
                                  <span className="text-[7px] px-1.5 py-0.5 bg-black/50 shrink-0" style={{ color: c.accentColor }}>
                                    {pMeta ? pMeta.short : c.vibe}
                                  </span>
                                </div>
                                <div className="text-[8px] text-white/65 normal-case mt-0.5">
                                  {c.vibe}{c.location ? ` · ${c.location}` : ''}
                                </div>
                                {c.matchReason && (
                                  <div className="text-[7px] text-[#22D3EE] mt-0.5">
                                    {c.matchScore ?? 82}% MATCH · {c.matchReason.toUpperCase()}
                                  </div>
                                )}
                                <div className="text-[8px] text-white/85 normal-case leading-snug mt-1">{c.bio}</div>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {(c.interests ?? []).slice(0, 3).map((tag) => (
                                    <span key={tag} className="text-[7px] px-1 bg-black/45 border border-white/20 text-[#FDE68A]">
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                            {c.lastMessage && (
                              <div className="bg-black/35 border-l-2 px-2 py-1 text-[8px] text-white/80 italic normal-case truncate" style={{ borderColor: c.accentColor }}>
                                &ldquo;{c.lastMessage}&rdquo;
                              </div>
                            )}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[8px]">
                                <span className="text-[#4ADE80]">{c.perkHint}</span>
                                <span className="text-white/85 tabular-nums">BOND {c.chemistry}/100</span>
                              </div>
                              <div className="h-2 bg-black/60 border border-black">
                                <div className="h-full transition-all" style={{ width: `${c.chemistry}%`, backgroundColor: c.accentColor }} />
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <button
                                type="button"
                                onClick={() => setActiveDateProfileId(c.id)}
                                className="flex-1 px-2 py-1.5 bg-[#22D3EE] text-black border border-white text-[8px] font-bold cursor-pointer rb-no-text-shadow"
                              >
                                TALK / DMs
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const seededSave: CareerSave = JSON.parse(JSON.stringify(save));
                                  ensureDatingCandidateInSave(seededSave, c.id);
                                  const opened = openOrCreateDmThread(seededSave, {
                                    contactId: c.id,
                                    contactName: c.name,
                                    contactHandle: c.handle,
                                    role: 'PARTNER',
                                    accentColor: c.accentColor,
                                  });
                                  onUpdateSave(opened.nextSave);
                                  setSelectedDmId(opened.threadId);
                                  setMsgTab('DMS');
                                  setActiveApp('MESSAGES');
                                }}
                                className="px-2 py-1.5 bg-[#4A325A] text-white border border-white/70 text-[8px] cursor-pointer"
                              >
                                INBOX
                              </button>
                              <button
                                type="button"
                                disabled={freeActions < 1 || c.chemistry < 40}
                                onClick={() => {
                                  const res = askOutCandidate(save, c.id);
                                  retroAudio.play(res.ok ? 'starrating' : 'error');
                                  if (res.ok) onUpdateSave(res.nextSave);
                                  showNotice(res.summary);
                                }}
                                className="px-2 py-1.5 bg-[#E8C14B] text-black border border-white text-[8px] font-bold cursor-pointer disabled:opacity-35 rb-no-text-shadow"
                              >
                                ASK OUT
                              </button>
                            </div>
                          </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 8. HOME & FAMILY */}
              {activeApp === 'HOME' && (
                <div className="space-y-3">
                  <div className="bg-[#24132E] border-2 border-[#CA8428] p-3 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-[#FDE68A]">FAMILY BOND</div>
                      <div className="text-2xl text-white tabular-nums">{life.familyBond}/100</div>
                      {save.era !== 'NFL' && (
                        <div className="text-[10px] text-[#4ADE80]">
                          GPA: {(Number(save.player.relationships.gpa) || 3.0).toFixed(2)}
                        </div>
                      )}
                    </div>
                    <PixelHouseIcon size={36} color="#FDE68A" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={freeActions < 1}
                      onClick={() => handleLifeAction('CALL_FAMILY')}
                      className="p-3 bg-[#4A325A] hover:bg-[#5B406D] border-2 border-white/60 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="text-xs text-[#E8C14B]">CALL HOME (1 FREE)</div>
                      <div className="text-[9px] text-white/80 mt-1">+12 FAMILY · +6 MOOD</div>
                    </button>
                    {save.era !== 'NFL' && (
                      <button
                        type="button"
                        disabled={freeActions < 1}
                        onClick={() => handleLifeAction('STUDY_SESSION')}
                        className="p-3 bg-[#4A325A] hover:bg-[#5B406D] border-2 border-white/60 text-left cursor-pointer disabled:opacity-40"
                      >
                        <div className="text-xs text-[#E8C14B]">STUDY / TUTOR (1 FREE)</div>
                        <div className="text-[9px] text-white/80 mt-1">+0.14 GPA · +3 TRUST</div>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 9. NEWS */}
              {activeApp === 'NEWS' && (
                <div className="space-y-2">
                  {(save.newsFeed ?? []).slice(0, 12).map((item) => (
                    <div key={item.id} className="bg-[#24132E] border border-[#6E5184] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] text-[#E8C14B]">WK {item.week}</span>
                        <span className="text-[9px] text-white/60">LEAGUE WIRE</span>
                      </div>
                      <div className="text-xs text-white mt-0.5">{item.headline}</div>
                      <div className="text-[10px] text-white/75 mt-1 normal-case leading-snug">
                        {item.body}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 10. PHOTOS */}
              {activeApp === 'PHOTOS' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {life.photos.map((ph) => (
                    <div
                      key={ph.id}
                      className="bg-white p-1.5 border-2 border-black shadow-[2px_2px_0_#000]"
                    >
                      <div
                        className="h-20 flex flex-col items-center justify-center p-2 text-center border border-black"
                        style={{ backgroundColor: ph.bgHex }}
                      >
                        <span className="text-[10px] font-bold" style={{ color: ph.accentHex }}>
                          {ph.title}
                        </span>
                        <span className="text-[8px] text-white/90 mt-1">
                          S{ph.season} · WK {ph.week}
                        </span>
                      </div>
                      <div className="pt-1.5 pb-0.5 px-1 text-[9px] text-black rb-no-text-shadow leading-tight">
                        {ph.caption}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 11. WALLET */}
              {activeApp === 'WALLET' && (
                <div className="space-y-3">
                  <div className="bg-[#24132E] border-2 border-[#4ADE80] p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-white/75">AVAILABLE BANK</div>
                      <div className="text-2xl text-[#4ADE80] tabular-nums">
                        ${(Number(save.player.cash) || 0).toLocaleString()}
                      </div>
                    </div>
                    {onOpenLifestyleShop && (
                      <button
                        type="button"
                        onClick={onOpenLifestyleShop}
                        className="px-3 py-1.5 bg-[#E8C14B] text-black border border-white text-[10px] cursor-pointer rb-no-text-shadow"
                      >
                        LIFESTYLE SHOP
                      </button>
                    )}
                  </div>
                  <div className="space-y-1">
                    {life.transactions.length === 0 ? (
                      <div className="text-xs text-white/65 p-2">NO TRANSACTIONS YET.</div>
                    ) : (
                      life.transactions.slice(0, 15).map((tx) => (
                        <div
                          key={tx.id}
                          className="bg-[#24132E] border border-white/15 px-3 py-1.5 flex items-center justify-between text-[10px]"
                        >
                          <span className="text-white truncate">
                            W{tx.week} · {tx.label}
                          </span>
                          <span className={tx.amount >= 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'}>
                            {tx.amount >= 0 ? '+' : '-'}${Math.abs(tx.amount).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* 12. NIL / ENDORSEMENTS */}
              {activeApp === 'NIL' && (
                <div className="space-y-2.5">
                  <div className="text-[10px] text-[#E8C14B]">
                    GROW YOUR SNAPGRAM FOLLOWERS TO UNLOCK {save.era === 'NFL' ? 'ENDORSEMENTS' : 'NIL DEALS'}
                  </div>
                  {life.nilOffers.map((deal) => {
                    const signed = life.signedNilIds.includes(deal.id);
                    const unlocked = life.followers >= deal.minFollowers;
                    return (
                      <div
                        key={deal.id}
                        className="bg-[#24132E] border-2 p-3 flex flex-wrap items-center justify-between gap-2"
                        style={{ borderColor: signed ? '#4ADE80' : unlocked ? deal.accentColor : '#593E6C' }}
                      >
                        <div className="min-w-0">
                          <div className="text-xs text-white">{deal.brandName.toUpperCase()}</div>
                          <div className="text-[10px] text-[#E8C14B]">{deal.title}</div>
                          <div className="text-[9px] text-white/75 mt-0.5">
                            SIGN: ${deal.signingCash.toLocaleString()} · {deal.perkText} · REQ {formatFollowers(deal.minFollowers)} FOL
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={signed || !unlocked}
                          onClick={() => {
                            const res = signPhoneNilDeal(save, deal.id);
                            retroAudio.play(res.ok ? 'purchase' : 'error');
                            if (res.ok) onUpdateSave(res.nextSave);
                            showNotice(res.summary);
                          }}
                          className={`px-3 py-1.5 text-[10px] border cursor-pointer disabled:opacity-45 ${
                            signed
                              ? 'bg-[#14532D] text-[#4ADE80] border-[#4ADE80]'
                              : unlocked
                                ? 'bg-[#E8C14B] text-black border-white rb-no-text-shadow'
                                : 'bg-[#3A2347] text-white/60 border-white/25'
                          }`}
                        >
                          {signed ? 'SIGNED' : unlocked ? 'SIGN DEAL' : 'LOCKED'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: NEW notification + LIFE summary */}
          <div className="w-full lg:w-[270px] shrink-0 flex flex-row lg:flex-col gap-3">
            {/* NEW notification preview card */}
            <div className="flex-1 lg:flex-none bg-[#2D1838] border-2 border-[#160A1E] p-2.5 flex flex-col gap-2">
              <div className="text-center text-xs text-[#E8C14B] tracking-widest border-b border-white/15 pb-1">
                NEW
              </div>
              {latestUnread ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMsgId(latestUnread.id);
                    openApp('MESSAGES');
                  }}
                  className="bg-[#49325A] hover:bg-[#5B406D] border border-[#8E73A3] p-2.5 flex items-start gap-2.5 text-left cursor-pointer"
                >
                  <div className="pt-0.5 shrink-0">
                    <PixelPencilIcon size={18} color="#FFFFFF" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-[#E8C14B] truncate">
                        {latestUnread.title}
                      </span>
                      <span className="text-[9px] text-[#4ADE80] shrink-0">
                        {latestUnread.unread ? 'REPLY' : 'READ'}
                      </span>
                    </div>
                    <div className="text-[10px] text-white/85 truncate mt-1 normal-case">
                      {latestUnread.preview}
                    </div>
                  </div>
                </button>
              ) : (
                <div className="text-[10px] text-white/60 text-center py-3">
                  ALL CAUGHT UP
                </div>
              )}
            </div>

            {/* LIFE Summary Panel */}
            <div className="flex-1 lg:flex-none bg-[#2D1838] border-2 border-[#160A1E] p-2.5 flex flex-col gap-2">
              <div className="text-center text-xs text-[#E8C14B] tracking-widest border-b border-white/15 pb-1">
                LIFE
              </div>
              <div className="space-y-2 text-[11px] sm:text-xs tabular-nums">
                <button
                  type="button"
                  onClick={() => openApp('DATING')}
                  className="w-full flex items-center justify-between hover:bg-white/5 px-1 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-white">
                    <PixelHeartIcon size={14} /> DATING
                  </span>
                  <span className="text-white/90">
                    {life.datingLevel > 0 ? life.datingLevel : '--'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openApp('HOME')}
                  className="w-full flex items-center justify-between hover:bg-white/5 px-1 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-white">
                    <PixelHouseIcon size={14} /> FAMILY
                  </span>
                  <span className="text-white/90">{life.familyBond}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openApp('CONTACTS')}
                  className="w-full flex items-center justify-between hover:bg-white/5 px-1 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-white">
                    <PixelPersonIcon size={14} /> TEAM
                  </span>
                  <span className="text-white/90">{life.teamBond}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openApp('WALLET')}
                  className="w-full flex items-center justify-between hover:bg-white/5 px-1 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-white">
                    <PixelCartIcon size={14} /> BANK
                  </span>
                  <span className="text-[#4ADE80]">
                    ${(Number(save.player.cash) || 0).toLocaleString()}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Navigation Bar */}
        <div className="flex items-center justify-between gap-2 shrink-0 pt-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                if (activeApp !== 'HOME_GRID') setActiveApp('HOME_GRID');
                else onBack();
              }}
              className="w-12 h-11 bg-[#523963] hover:bg-[#644878] border-t-2 border-l-2 border-[#8D71A2] border-b-2 border-r-2 border-b-[#1F1029] border-r-[#1F1029] flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <PixelBackArrow size={20} />
            </button>
            <div className="px-4 py-2.5 bg-[#523963] border-t-2 border-l-2 border-[#8D71A2] border-b-2 border-r-2 border-b-[#1F1029] border-r-[#1F1029] text-xs sm:text-sm text-white rb-shadow whitespace-nowrap">
              {eraLabel}
            </div>
            <span className="hidden sm:inline text-xs text-[#E2D9EC] tabular-nums ml-1 whitespace-nowrap">
              {formatFollowers(life.followers)} FOLLOWERS
            </span>
          </div>

          <button
            type="button"
            onClick={() => openApp('CONTACTS')}
            className="px-5 py-2.5 bg-[#523963] hover:bg-[#644878] border-t-2 border-l-2 border-[#8D71A2] border-b-2 border-r-2 border-b-[#1F1029] border-r-[#1F1029] text-xs sm:text-sm text-white rb-shadow whitespace-nowrap cursor-pointer"
          >
            RELATIONSHIPS
          </button>
        </div>
      </div>
    </div>
  );
};
