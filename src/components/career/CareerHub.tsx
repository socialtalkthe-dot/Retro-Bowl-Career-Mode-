import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CareerSave,
  DilemmaChoice,
  PlayerAttributes,
  StandingsRow,
} from '../../types/career';
import { formatDivisionTitle, getTeamById } from '../../data/teams';
import { getLifestylePerks, NRG_DRINK_PRICE } from '../../data/shopping';
import {
  calcNextLevelXp,
  calcTrainingDrillXp,
  calculateStarRating,
  evaluateHighSchoolRecruiting,
  getDefaultFrontOffice,
  getSkillLabel,
  sortStandingsRows,
} from '../../engine/careerEngine';
import { TeamLogo } from '../shared/TeamLogo';
import { MoraleFace, PixelStars, TrackBar, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface CareerHubProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onPlayGame: () => void;
  onOpenRoster?: () => void;
  onOpenStandings?: () => void;
  onOpenFrontOffice?: () => void;
  onOpenHallOfFame?: () => void;
  onOpenShop?: () => void;
  onOpenOptions?: () => void;
  onSaveAndExit?: () => void;
  onOpenSaveSlots?: () => void;
}

function clamp100(v: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/* Authentic 16-Bit Retro Bowl Training Drills */
type MinigameKind = 'QB_PASS' | 'RB_JUKE' | 'FG_WIND';

const TrainingMinigameCanvas: React.FC<{
  kind: MinigameKind;
  xpBonusPct: number;
  onComplete: (result: {
    xp: number;
    moraleBoost: number;
    condDelta: number;
    skillPoint: boolean;
    summary: string;
  }) => void;
}> = ({ kind, xpBonusPct, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bulletMode, setBulletMode] = useState(false);
  const bulletRef = useRef(false);
  bulletRef.current = bulletMode;

  const [hudText, setHudText] = useState<string>(
    kind === 'QB_PASS'
      ? 'PASSING DRILL: DRAG BACK TO AIM ARC & HIT MOVING ROUTES!'
      : kind === 'RB_JUKE'
        ? 'RUSHING & JUKE DRILL: DODGE DEFENDERS & DIVE INTO ENDZONE!'
        : 'KICKING DRILL: LOCK ANGLE & GREEN-ZONE POWER!'
  );
  const [finished, setFinished] = useState(false);

  const stateRef = useRef<{
    score: number;
    reps: number;
    maxReps: number;
    receivers: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      label: string;
      route: 'GO' | 'POST' | 'SLANT';
      phase: number;
    }>;
    dbDef: { x: number; y: number; vy: number };
    targetZone: { x: number; y: number };
    dragStart: { x: number; y: number } | null;
    dragCur: { x: number; y: number } | null;
    ballActive: boolean;
    ballX: number;
    ballY: number;
    ballVx: number;
    ballVy: number;
    ballTick: number;
    ballBullet: boolean;
    rbY: number;
    rushYards: number;
    stiffArmTick: number;
    diveTick: number;
    turfScroll: number;
    blockers: Array<{ x: number; y: number }>;
    defenders: Array<{ x: number; y: number; spd: number }>;
    tick: number;
    fgPhase: 'AIM' | 'POWER' | 'KICKED' | 'DONE';
    fgAim: number;
    fgPower: number;
    fgWind: number;
    fgBallX: number;
    fgBallY: number;
  }>({
    score: 0,
    reps: 0,
    maxReps: 5,
    receivers: [
      { x: 145, y: 52, vx: 1.85, vy: 0.45, label: 'WR1', route: 'POST', phase: 0 },
      { x: 160, y: 158, vx: 1.55, vy: -0.65, label: 'WR2', route: 'SLANT', phase: 0 },
    ],
    dbDef: { x: 295, y: 105, vy: 1.35 },
    targetZone: { x: 340, y: 74 },
    dragStart: null,
    dragCur: null,
    ballActive: false,
    ballX: 52,
    ballY: 112,
    ballVx: 0,
    ballVy: 0,
    ballTick: 0,
    ballBullet: false,
    rbY: 112,
    rushYards: 0,
    stiffArmTick: 0,
    diveTick: 0,
    turfScroll: 0,
    blockers: [
      { x: 112, y: 76 },
      { x: 112, y: 148 },
    ],
    defenders: [
      { x: 315, y: 56, spd: 2.35 },
      { x: 425, y: 154, spd: 2.75 },
    ],
    tick: 0,
    fgPhase: 'AIM',
    fgAim: 0,
    fgPower: 50,
    fgWind: Math.round((Math.random() - 0.5) * 14),
    fgBallX: 220,
    fgBallY: 196,
  });

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const resetPassingRep = () => {
      const s = stateRef.current;
      s.receivers = [
        { x: 132, y: 46 + Math.random() * 24, vx: 1.8 + Math.random() * 0.4, vy: 0.5, label: 'WR1', route: 'POST', phase: 0 },
        { x: 142, y: 152 + Math.random() * 24, vx: 1.6 + Math.random() * 0.35, vy: -0.6, label: 'WR2', route: 'SLANT', phase: 0 },
      ];
      s.targetZone = {
        x: 270 + Math.random() * 115,
        y: 44 + Math.random() * 130,
      };
      s.dbDef = { x: 265, y: 110, vy: 1.4 };
    };

    const finishDrill = () => {
      if (finished) return;
      setFinished(true);
      const s = stateRef.current;
      const pts = Math.min(s.maxReps, s.score);
      const xp = calcTrainingDrillXp(pts, xpBonusPct);
      const sp = pts >= 4;
      retroAudio.play('starrating');
      onComplete({
        xp,
        moraleBoost: pts >= 3 ? 6 : 2,
        condDelta: -4,
        skillPoint: sp,
        summary: `${kind === 'QB_PASS' ? 'PASSING DRILL' : kind === 'RB_JUKE' ? 'RUSHING & JUKE DRILL' : 'KICKING DRILL'}: ${pts}/5 · +${xp} XP${sp ? ' · +1 SKILL PT!' : ''}`,
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (finished) return;
      if (kind === 'RB_JUKE') {
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          s.rbY = Math.max(24, s.rbY - 26);
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          s.rbY = Math.min(196, s.rbY + 26);
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          s.diveTick = 16;
        } else if (e.code === 'Space') {
          e.preventDefault();
          s.stiffArmTick = 18;
        }
      } else if (kind === 'FG_WIND' && e.code === 'Space') {
        e.preventDefault();
        triggerTapAction(220, 110);
      } else if (kind === 'QB_PASS' && e.code === 'Space') {
        e.preventDefault();
        const leadWr = s.receivers[0];
        if (leadWr) launchPassToward(leadWr.x + 28, leadWr.y);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      s.tick += 1;
      if (s.stiffArmTick > 0) s.stiffArmTick -= 1;
      if (s.diveTick > 0) s.diveTick -= 1;

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#1D6938';
      ctx.fillRect(0, 0, cvs.width, cvs.height);

      const stripeOffset = kind === 'RB_JUKE' ? s.turfScroll % 110 : 0;
      for (let i = -1; i < 9; i++) {
        const sx = i * 55 - stripeOffset;
        if ((i + 10) % 2 === 0) {
          ctx.fillStyle = '#247C42';
          ctx.fillRect(sx, 0, 55, cvs.height);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.fillRect(sx, 0, 2, cvs.height);
      }
      // Sidelines
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 6, cvs.width, 3);
      ctx.fillRect(0, cvs.height - 9, cvs.width, 3);

      if (kind === 'QB_PASS') {
        // Glowing Target Zone ring downfield
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 2;
        ctx.strokeRect(s.targetZone.x - 20, s.targetZone.y - 20, 40, 40);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.2)';
        ctx.fillRect(s.targetZone.x - 18, s.targetZone.y - 18, 36, 36);

        // Animate both receivers running live routes
        s.receivers.forEach((wr) => {
          wr.phase += 1;
          wr.x += wr.vx;
          if (wr.phase > 45) {
            wr.y += wr.vy;
          }
          if (wr.x > 410) wr.x = 128;
          if (wr.y < 24 || wr.y > 196) wr.vy *= -1;

          // Dotted route stem ahead of WR
          ctx.fillStyle = '#E8C14B';
          for (let d = 1; d <= 4; d++) {
            ctx.fillRect(wr.x + d * 11, wr.y + wr.vy * d * 7, 4, 2);
          }
          // Receiver sprite + catch circle
          ctx.strokeStyle = '#E8C14B';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(wr.x - 14, wr.y - 14, 28, 28);
          ctx.fillStyle = '#2855FF';
          ctx.fillRect(wr.x - 7, wr.y - 8, 14, 16);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(wr.x - 5, wr.y - 6, 10, 5);
        });

        // Roaming DB defender
        s.dbDef.y += s.dbDef.vy;
        if (s.dbDef.y < 32 || s.dbDef.y > 188) s.dbDef.vy *= -1;
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(s.dbDef.x - 8, s.dbDef.y - 8, 16, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(s.dbDef.x - 6, s.dbDef.y - 6, 12, 5);

        // QB sprite in pocket
        ctx.fillStyle = '#2855FF';
        ctx.fillRect(42, 101, 18, 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(44, 103, 14, 7);

        // Dotted Retro Bowl pullback arc (tight flatter trajectory in Bullet mode)
        if (s.dragStart && s.dragCur && !s.ballActive) {
          const pullX = s.dragStart.x - s.dragCur.x;
          const pullY = s.dragStart.y - s.dragCur.y;
          const speedMult = bulletRef.current ? 1.45 : 1.0;
          const vx = Math.max(3, Math.min(14, pullX * 0.14 * speedMult));
          const vy = Math.max(-7, Math.min(7, pullY * 0.14 * speedMult));
          const arcDrop = bulletRef.current ? 0.025 : 0.095;
          ctx.fillStyle = bulletRef.current ? '#E8C14B' : '#FFFFFF';
          for (let step = 1; step <= 11; step++) {
            const px = 52 + vx * step * 2.2;
            const py = 112 + vy * step * 2.2 + arcDrop * step * step;
            ctx.fillRect(px - 2, py - 2, 4, 4);
          }
        }

        if (s.ballActive) {
          s.ballTick += 1;
          s.ballX += s.ballVx;
          s.ballY += s.ballVy + (s.ballBullet ? 0.01 : s.ballTick * 0.032);
          ctx.fillStyle = s.ballBullet ? '#E8C14B' : '#92400E';
          ctx.fillRect(s.ballX - 5, s.ballY - 3, 10, 6);

          const batted = Math.hypot(s.ballX - s.dbDef.x, s.ballY - s.dbDef.y) <= 15;
          const caughtWr = s.receivers.some((wr) => Math.hypot(s.ballX - wr.x, s.ballY - wr.y) <= 24);
          const hitZone = Math.hypot(s.ballX - s.targetZone.x, s.ballY - s.targetZone.y) <= 24;
          const oob = s.ballX > cvs.width + 10 || s.ballY < -10 || s.ballY > cvs.height + 10;

          if (batted) {
            s.ballActive = false;
            retroAudio.play('error');
            setHudText(`DEFLECTED BY DB! ${s.score}/${s.reps} (${s.maxReps - s.reps} LEFT)`);
            resetPassingRep();
            if (s.reps >= s.maxReps) finishDrill();
          } else if (caughtWr || hitZone || oob) {
            s.ballActive = false;
            if (caughtWr || hitZone) {
              s.score += 1;
              retroAudio.play('success');
              setHudText(
                `${hitZone && caughtWr ? 'STRIKE IN TARGET!' : 'COMPLETE!'} ${s.score}/${s.reps} (${s.maxReps - s.reps} LEFT)`
              );
            } else {
              retroAudio.play('error');
              setHudText(`INCOMPLETE! ${s.score}/${s.reps} (${s.maxReps - s.reps} LEFT)`);
            }
            resetPassingRep();
            if (s.reps >= s.maxReps) finishDrill();
          }
        }
      } else if (kind === 'RB_JUKE') {
        s.turfScroll += s.diveTick > 0 ? 4.2 : 2.6;
        s.rushYards = Math.min(25, Math.floor(s.turfScroll / 16));

        // Goal-line / Endzone celebration strip as player nears 25 yards
        if (s.rushYards >= 19) {
          const ezX = Math.max(330, cvs.width - (s.rushYards - 19) * 18);
          ctx.fillStyle = '#062B66';
          ctx.fillRect(ezX, 9, cvs.width - ezX, cvs.height - 18);
          ctx.fillStyle = '#E8C14B';
          ctx.font = '8px "Press Start 2P", monospace';
          ctx.fillText('TD', ezX + 10, 114);
        }

        // Lead OL Blockers
        s.blockers.forEach((b) => {
          b.y = Math.max(36, Math.min(184, b.y + Math.sin(s.tick * 0.045) * 0.55));
          ctx.fillStyle = '#2855FF';
          ctx.fillRect(b.x - 9, b.y - 9, 18, 18);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(b.x - 6, b.y - 7, 12, 5);
        });

        // RB Runner (+ stiff arm / dive animation)
        const rbX = s.diveTick > 0 ? 68 : 54;
        ctx.fillStyle = s.stiffArmTick > 0 ? '#E8C14B' : s.diveTick > 0 ? '#4ADE80' : '#2855FF';
        ctx.fillRect(rbX, s.rbY - 11, s.diveTick > 0 ? 24 : 20, s.diveTick > 0 ? 16 : 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(rbX + 3, s.rbY - 9, 14, 6);
        if (s.stiffArmTick > 0) {
          ctx.fillStyle = '#E8C14B';
          ctx.fillRect(rbX + 20, s.rbY - 4, 14, 6);
        }

        s.defenders.forEach((d) => {
          d.x -= d.spd + (s.diveTick > 0 ? 0.8 : 0);
          const blocked = s.blockers.some((b) => Math.hypot(b.x - d.x, b.y - d.y) < 20);
          if (blocked) {
            d.x = cvs.width + 35 + Math.random() * 55;
            d.y = 26 + Math.random() * 168;
          }
          if (d.x < -16) {
            d.x = cvs.width + 20 + Math.random() * 60;
            d.y = 26 + Math.random() * 168;
            d.spd = 2.4 + Math.random() * 1.5;
            s.reps += 1;
            s.score += 1;
            retroAudio.play('click');
            setHudText(`JUKED DEFENDER! ${s.score}/${s.maxReps} · ${s.rushYards} YDS`);
            if (s.reps >= s.maxReps) finishDrill();
          }
          if (Math.abs(d.x - rbX - 10) < 18 && Math.abs(d.y - s.rbY) < 18) {
            if (s.stiffArmTick > 0 || s.diveTick > 0) {
              d.x = cvs.width + 60;
              d.y = 26 + Math.random() * 168;
              s.reps += 1;
              s.score += 1;
              retroAudio.play('success');
              setHudText(`${s.stiffArmTick > 0 ? 'STIFF ARM' : 'DIVING GAIN'}! ${s.score}/${s.reps}`);
            } else {
              d.x = cvs.width + 50;
              d.y = 26 + Math.random() * 168;
              s.reps += 1;
              retroAudio.play('error');
              setHudText(`TACKLED! ${s.score}/${s.reps}`);
            }
            if (s.reps >= s.maxReps) finishDrill();
          }

          ctx.fillStyle = '#EF4444';
          ctx.fillRect(d.x - 10, d.y - 10, 20, 20);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(d.x - 7, d.y - 8, 14, 6);
        });
      } else if (kind === 'FG_WIND') {
        // Goalposts centered on turf
        ctx.fillStyle = '#E8C14B';
        ctx.fillRect(168, 16, 6, 72);
        ctx.fillRect(266, 16, 6, 72);
        ctx.fillRect(168, 82, 104, 6);
        ctx.fillRect(217, 88, 6, 26);

        // Wind Gauge Box
        ctx.fillStyle = '#062B66';
        ctx.fillRect(10, 12, 128, 24);
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeRect(10, 12, 128, 24);
        ctx.fillStyle = '#E8C14B';
        ctx.font = '8px "Press Start 2P", monospace';
        ctx.fillText(`WIND ${s.fgWind >= 0 ? '>>' : '<<'} ${Math.abs(s.fgWind)}MPH`, 16, 28);

        // Oscillating dotted Angle Arc
        if (s.fgPhase === 'AIM') {
          s.fgAim = Math.sin(s.tick * 0.082) * 58;
          ctx.fillStyle = '#FFFFFF';
          for (let dot = 1; dot <= 6; dot++) {
            const dx = 220 + (s.fgAim * dot) / 6;
            const dy = 192 - dot * 13;
            ctx.fillRect(dx - 2, dy - 2, 4, 4);
          }
          ctx.fillStyle = '#E8C14B';
          ctx.fillRect(220 + s.fgAim - 4, 114, 8, 12);
        } else if (s.fgPhase === 'POWER') {
          // Vertical Classic Retro Bowl Power Bar with Green Sweet Spot
          s.fgPower = 50 + Math.sin(s.tick * 0.115) * 48;
          ctx.fillStyle = '#041D48';
          ctx.fillRect(356, 46, 26, 134);
          ctx.strokeStyle = '#FFFFFF';
          ctx.strokeRect(356, 46, 26, 134);
          ctx.fillStyle = '#16A34A';
          ctx.fillRect(358, 68, 22, 44);
          ctx.fillStyle = '#E8C14B';
          ctx.fillRect(352, 174 - (s.fgPower / 100) * 124, 34, 6);
        } else if (s.fgPhase === 'KICKED') {
          s.fgBallY -= 5.6;
          s.fgBallX += s.fgAim * 0.045 + s.fgWind * 0.095;
          ctx.fillStyle = '#92400E';
          ctx.fillRect(s.fgBallX - 5, s.fgBallY - 6, 10, 12);
          if (s.fgBallY <= 44) {
            const good = s.fgBallX >= 174 && s.fgBallX <= 266 && s.fgPower >= 42;
            s.reps += 1;
            if (good) {
              s.score += 1;
              retroAudio.play('success');
              setHudText(`IT'S GOOD! ${s.score}/${s.reps} KICKS`);
            } else {
              retroAudio.play('error');
              setHudText(`NO GOOD! ${s.score}/${s.reps} KICKS`);
            }
            if (s.reps >= s.maxReps) {
              s.fgPhase = 'DONE';
              finishDrill();
            } else {
              s.fgPhase = 'AIM';
              s.fgBallX = 220;
              s.fgBallY = 196;
              s.fgWind = Math.round((Math.random() - 0.5) * 14);
            }
          }
        }
      }

      if (!finished) {
        raf = requestAnimationFrame(loop);
      }
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [kind, finished, xpBonusPct, onComplete]);

  const launchPassToward = (tx: number, ty: number) => {
    const s = stateRef.current;
    if (finished || s.ballActive) return;
    const dx = tx - 52;
    const dy = ty - 112;
    const dist = Math.max(40, Math.hypot(dx, dy));
    const speed = bulletRef.current ? 9.6 : 7.2;
    s.ballActive = true;
    s.ballBullet = bulletRef.current;
    s.ballX = 52;
    s.ballY = 112;
    s.ballTick = 0;
    s.ballVx = (dx / dist) * speed;
    s.ballVy = (dy / dist) * speed - (bulletRef.current ? 0.12 : 0.52);
    s.reps += 1;
  };

  const triggerTapAction = (_relX: number, relY: number) => {
    const s = stateRef.current;
    if (finished) return;
    if (kind === 'QB_PASS') {
      launchPassToward(_relX, relY);
    } else if (kind === 'RB_JUKE') {
      s.rbY = relY < 110 ? Math.max(24, s.rbY - 26) : Math.min(196, s.rbY + 26);
    } else if (kind === 'FG_WIND') {
      if (s.fgPhase === 'AIM') {
        s.fgPhase = 'POWER';
        setHudText('TAP / SPACE AGAIN TO LOCK POWER IN GREEN ZONE!');
      } else if (s.fgPhase === 'POWER') {
        s.fgPhase = 'KICKED';
      }
    }
  };

  const toCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 440,
      y: ((e.clientY - rect.top) / rect.height) * 220,
    };
  };

  return (
    <div className="space-y-3">
      <div className="bg-[#041D48] border-2 border-white px-3 py-2 text-center text-[9px] text-[#E8C14B]">
        {hudText}
      </div>
      <canvas
        ref={canvasRef}
        width={440}
        height={220}
        onMouseDown={(e) => {
          const pt = toCanvasCoords(e);
          if (kind === 'QB_PASS') {
            stateRef.current.dragStart = pt;
            stateRef.current.dragCur = pt;
          } else {
            triggerTapAction(pt.x, pt.y);
          }
        }}
        onMouseMove={(e) => {
          if (kind === 'QB_PASS' && stateRef.current.dragStart) {
            stateRef.current.dragCur = toCanvasCoords(e);
          }
        }}
        onMouseUp={(e) => {
          if (kind === 'QB_PASS') {
            const s = stateRef.current;
            const pt = toCanvasCoords(e);
            const dragDist = s.dragStart ? Math.hypot(s.dragStart.x - pt.x, s.dragStart.y - pt.y) : 0;
            if (s.dragStart && dragDist >= 16) {
              const tx = 52 + (s.dragStart.x - pt.x) * 3.1;
              const ty = 112 + (s.dragStart.y - pt.y) * 2.4;
              launchPassToward(tx, ty);
            } else {
              launchPassToward(pt.x, pt.y);
            }
            s.dragStart = null;
            s.dragCur = null;
          }
        }}
        className="w-full h-auto border-2 border-white pixelated cursor-crosshair block bg-[#1D6938]"
      />
      {kind === 'QB_PASS' && (
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setBulletMode((v) => !v)}
            className={`rb-pixel-btn px-4 py-2 text-[9px] ${
              bulletMode ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
            }`}
          >
            {bulletMode ? 'BULLET PASS: ON ⚡' : 'BULLET PASS: OFF'}
          </button>
        </div>
      )}
      {kind === 'RB_JUKE' && (
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => triggerTapAction(200, 40)}
            className="rb-pixel-btn bg-[#062B66] text-white px-3.5 py-2 text-[9px]"
          >
            ▲ JUKE UP
          </button>
          <button
            type="button"
            onClick={() => {
              stateRef.current.stiffArmTick = 18;
            }}
            className="rb-pixel-btn bg-[#E8C14B] text-black px-3.5 py-2 text-[9px]"
          >
            STIFF ARM
          </button>
          <button
            type="button"
            onClick={() => {
              stateRef.current.diveTick = 16;
            }}
            className="rb-pixel-btn bg-[#16A34A] text-white px-3.5 py-2 text-[9px]"
          >
            DIVE ▶
          </button>
          <button
            type="button"
            onClick={() => triggerTapAction(200, 180)}
            className="rb-pixel-btn bg-[#062B66] text-white px-3.5 py-2 text-[9px]"
          >
            ▼ JUKE DOWN
          </button>
        </div>
      )}
    </div>
  );
};

export const CareerHub: React.FC<CareerHubProps> = ({
  save,
  onUpdateSave,
  onPlayGame,
  onOpenRoster,
  onOpenStandings,
  onOpenFrontOffice,
  onOpenHallOfFame,
  onOpenShop,
  onOpenOptions,
  onSaveAndExit,
  onOpenSaveSlots,
}) => {
  const myTeam = getTeamById(save.teamId);
  const fo = useMemo(
    () =>
      save.frontOffice
        ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
        : getDefaultFrontOffice(save.era),
    [save.frontOffice, save.era]
  );

  const [showLevelUpModal, setShowLevelUpModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [activeDrill, setActiveDrill] = useState<MinigameKind>('QB_PASS');
  const [drillSessionId, setDrillSessionId] = useState(1);
  const [drillBanner, setDrillBanner] = useState<string | null>(null);
  const [dilemmaFeedback, setDilemmaFeedback] = useState<string | null>(null);

  const nextGame = save.schedule.find((g) => g.week === save.week && !g.played);
  const myRow = save.standings[save.teamId] ?? {
    teamId: save.teamId,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
  };

  // 3-Week Timeline Window inside gold bar
  const timelineWeeks = useMemo(() => {
    const startIdx = Math.max(0, Math.min(save.schedule.length - 3, save.week - 2));
    return save.schedule.slice(startIdx, startIdx + 3);
  }, [save.schedule, save.week]);

  // Division Standings on NFL (exact 4-team division like Screenshot 2026-12-07 6.15.30 PM.png), Conference Top 6 on College/HS
  const divisionStandings = useMemo(() => {
    const allRows: StandingsRow[] = Object.values(save.standings || {});
    if (save.era === 'NFL') {
      const sameDiv = allRows.filter((r) => {
        const t = getTeamById(r.teamId);
        return t.conference === myTeam.conference && t.division === myTeam.division;
      });
      const sortedDiv = sortStandingsRows(sameDiv);
      return {
        title: formatDivisionTitle(myTeam.conference, myTeam.division),
        rows: sortedDiv.slice(0, 4),
      };
    }
    const sameConf = allRows.filter((r) => getTeamById(r.teamId).conference === myTeam.conference);
    const sorted = sortStandingsRows(sameConf.length >= 2 ? sameConf : allRows);
    return {
      title: myTeam.conference.toUpperCase(),
      rows: sorted.slice(0, 6),
    };
  }, [save.standings, save.era, myTeam.conference, myTeam.division]);

  const hsRecruit = save.era === 'HIGH_SCHOOL' ? evaluateHighSchoolRecruiting(save) : null;

  const tipText = useMemo(() => {
    if (save.player.skillPoints > 0) {
      return `LEVEL UP READY: SPEND YOUR ${save.player.skillPoints} SKILL POINT TO BOOST RATINGS`;
    }
    if (clamp100(save.player.condition) < 70) {
      return 'LOW CONDITION: USE AN NRG DRINK OR UPGRADE REHAB IN FRONT OFFICE';
    }
    if (fo.stadiumLevel < 4) {
      return 'UPGRADING STADIUM WILL GIVE THE FANS AN IMMEDIATE BOOST';
    }
    if (!save.weeklyTrainingDone) {
      return 'HIT TRAINING TO SHARPEN SKILLS AND EARN BONUS XP BEFORE KICKOFF';
    }
    return `LOCKED AT ${save.player.position} #${save.player.jersey} · PRESS CONTINUE TO PLAY NEXT WEEK`;
  }, [save.player.skillPoints, save.player.condition, save.player.position, save.player.jersey, fo.stadiumLevel, save.weeklyTrainingDone]);

  const handleResolveDilemma = (choice: DilemmaChoice) => {
    retroAudio.play('click');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const e = choice.effects;
    next.player.relationships.coach = clamp100(next.player.relationships.coach + (e.coach ?? 0));
    next.player.relationships.teammates = clamp100(next.player.relationships.teammates + (e.teammates ?? 0));
    next.player.relationships.fans = clamp100(next.player.relationships.fans + (e.fans ?? 0));
    next.player.relationships.agent = clamp100(next.player.relationships.agent + (e.agent ?? 0));
    next.player.relationships.gpa =
      Math.round(Math.max(1.5, Math.min(4.0, next.player.relationships.gpa + (e.gpa ?? 0))) * 100) / 100;
    next.player.morale = clamp100(next.player.morale + (e.morale ?? 0));
    next.player.condition = clamp100(next.player.condition + (e.condition ?? 0));
    next.player.cash = Math.max(0, next.player.cash + (e.cash ?? 0));
    if (e.xp) {
      next.player.xp += e.xp;
      while (next.player.xp >= next.player.xpToNext) {
        next.player.xp -= next.player.xpToNext;
        next.player.level += 1;
        next.player.skillPoints += 1;
        next.player.xpToNext = calcNextLevelXp(next.player.xpToNext);
      }
    }
    next.pendingDilemma = null;
    setDilemmaFeedback(choice.outcomeText);
    onUpdateSave(next);
  };

  const handleUpgradeAttr = (attr: keyof PlayerAttributes) => {
    if (save.player.skillPoints <= 0) return;
    const curVal = save.player.attributes[attr] ?? 5;
    const maxVal = save.player.maxAttributes[attr] ?? 8;
    if (curVal >= maxVal) return;
    retroAudio.play('starrating');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.player.attributes[attr] = (next.player.attributes[attr] ?? 5) + 1;
    next.player.skillPoints -= 1;
    next.player.starRating = calculateStarRating(next.player.attributes, next.player.position);
    onUpdateSave(next);
  };

  const handleDrinkNrg = () => {
    if (save.player.nrgDrinks <= 0 && save.player.cash < NRG_DRINK_PRICE) {
      retroAudio.play('error');
      return;
    }
    retroAudio.play('success');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    if (next.player.nrgDrinks > 0) {
      next.player.nrgDrinks -= 1;
    } else {
      next.player.cash -= NRG_DRINK_PRICE;
    }
    next.player.condition = clamp100(next.player.condition + 22);
    onUpdateSave(next);
  };

  const perks = getLifestylePerks(save.player.ownedItemIds ?? []);
  const drillXpBonusPct = perks.xpBonusPct + Math.max(0, (fo.trainingLevel - 1) * 4);

  const handleCompleteTraining = (res: {
    xp: number;
    moraleBoost: number;
    condDelta: number;
    skillPoint: boolean;
    summary: string;
  }) => {
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.weeklyTrainingDone = true;
    next.player.morale = clamp100(next.player.morale + res.moraleBoost);
    next.player.condition = clamp100(next.player.condition + res.condDelta);
    next.player.xp += res.xp;
    if (res.skillPoint) next.player.skillPoints += 1;
    while (next.player.xp >= next.player.xpToNext) {
      next.player.xp -= next.player.xpToNext;
      next.player.level += 1;
      next.player.skillPoints += 1;
      next.player.xpToNext = calcNextLevelXp(next.player.xpToNext);
    }
    onUpdateSave(next);
    setDrillBanner(res.summary);
  };

  const eraHeader =
    save.era === 'HIGH_SCHOOL'
      ? 'HIGH SCHOOL'
      : save.era === 'COLLEGE'
        ? 'RETRO BOWL COLLEGE'
        : 'RETRO BOWL';

  return (
    <div className="flex-1 w-full flex flex-col justify-between select-none pb-5">
      {/* Top Header Strip matching Screenshot 2026-12-07 6.15.30 PM.png */}
      <div className="max-w-[1060px] w-full mx-auto px-4 pt-3.5 pb-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="border-2 border-white bg-black/45 px-3 py-1.5 flex items-center gap-2 text-[10px]">
            <span className="text-white tabular-nums">{fo.cc}</span>
            <span className="inline-block w-4 h-4 bg-[#E8C14B] border border-black text-black text-[6px] flex items-center justify-center">
              CC
            </span>
          </div>
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="border-2 border-white bg-[#062B66] px-2.5 py-1.5 text-[8px] text-[#E8C14B] cursor-pointer hover:bg-[#041D48]"
            >
              ${(Number(save.player.cash) || 0).toLocaleString()} · SHOP
            </button>
          )}
        </div>

        <div className="text-center">
          <div className="text-xs sm:text-base text-white rb-shadow">
            <span className="text-[#EF4444]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-3">{eraHeader}</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#EF4444]">*</span>
          </div>
          <div className="flex items-center justify-center gap-2 mt-1">
            <TeamLogo team={myTeam} size="xs" />
            <div className="text-[8px] text-[#E8C14B]">
              {myTeam.name.toUpperCase()} ({Number(myRow.wins) || 0}-{Number(myRow.losses) || 0}) · #{save.player.jersey}{' '}
              {save.player.lastName.toUpperCase()} ({save.player.position})
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {save.era !== 'NFL' && (
            <div className="border-2 border-white bg-black/45 px-2.5 py-1.5 text-[8px] text-white">
              GPA {(Number(save.player.relationships.gpa) || 3.0).toFixed(2)}
            </div>
          )}
          <div className="border-2 border-white bg-black/45 px-3 py-1.5 text-[10px] text-white">
            Y{save.seasonNumber}
          </div>
          {onOpenSaveSlots && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenSaveSlots();
              }}
              className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-2.5 py-1.5 text-[8px]"
            >
              SLOTS
            </button>
          )}
          {onSaveAndExit && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onSaveAndExit();
              }}
              className="rb-pixel-btn bg-[#7F1D1D] text-white px-2.5 py-1.5 text-[8px]"
            >
              SAVE &amp; EXIT
            </button>
          )}
        </div>
      </div>

      {/* Full-Width Gold Horizontal Week Timeline Strip */}
      <div className="w-full bg-[#E8C14B] border-y-2 border-black py-3.5 px-4">
        <div className="max-w-[980px] mx-auto relative flex items-center justify-between gap-3">
          <div className="absolute left-8 right-8 top-1/2 -translate-y-1/2 h-1 bg-black/35 z-0" />
          {timelineWeeks.map((wk) => {
            const opp = getTeamById(wk.opponentId);
            const isCurrent = wk.week === save.week && !wk.played;
            const won = wk.played && (wk.playerTeamScore ?? 0) > (wk.opponentScore ?? 0);
            return (
              <button
                key={wk.week}
                type="button"
                onClick={isCurrent ? onPlayGame : undefined}
                className={`relative z-10 flex flex-col items-center px-3 sm:px-5 py-2 border-2 shadow-[3px_3px_0_#000] min-w-[96px] sm:min-w-[152px] ${
                  isCurrent
                    ? 'bg-white text-black border-black cursor-pointer scale-105'
                    : wk.played
                      ? won
                        ? 'bg-[#16A34A] text-white border-black'
                        : 'bg-[#7F1D1D] text-white border-black'
                      : 'bg-[#062B66] text-white border-black'
                }`}
              >
                <span className="text-[8px] opacity-80">
                  {wk.isPlayoff ? 'POST' : `WEEK ${wk.week}`}
                </span>
                <span className="text-[9px] sm:text-[10px] mt-1 inline-flex items-center gap-1.5">
                  <TeamLogo team={opp} size="xs" />
                  <span>
                    {wk.isHome ? 'vs' : 'at'} {opp.shortName}
                  </span>
                </span>
                <span className="text-[8px] mt-1 tabular-nums">
                  {wk.played
                    ? `${won ? 'W' : 'L'} ${wk.playerTeamScore}-${wk.opponentScore}`
                    : isCurrent
                      ? 'PLAY >'
                      : 'NEXT'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Wireframe Body */}
      <div className="max-w-[1060px] w-full mx-auto px-4 pt-4 space-y-3 flex-1">
        {save.pendingDilemma && (
          <WireBox
            title={`EVENT · ${save.pendingDilemma.title.toUpperCase()}`}
            className="bg-black/35 space-y-3"
          >
            <p className="text-[9px] text-white leading-relaxed">{save.pendingDilemma.prompt}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {save.pendingDilemma.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleResolveDilemma(ch)}
                  className="rb-pixel-btn bg-[#062B66] p-3 text-left"
                >
                  <div className="text-[9px] text-[#E8C14B]">{ch.label.toUpperCase()}</div>
                  <div className="text-[8px] text-white/85 mt-1 leading-relaxed">{ch.summary}</div>
                </button>
              ))}
            </div>
          </WireBox>
        )}

        {dilemmaFeedback && (
          <div className="border-2 border-[#4ADE80] bg-[#062B66] px-4 py-2 text-[8px] text-white flex items-center justify-between">
            <span>{dilemmaFeedback.toUpperCase()}</span>
            <button
              type="button"
              onClick={() => setDilemmaFeedback(null)}
              className="text-[#E8C14B] ml-3 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Clickable Division Standings WireBox (4-team NFL division or Conf top-6) */}
          <div
            role={onOpenStandings ? 'button' : undefined}
            tabIndex={onOpenStandings ? 0 : undefined}
            onClick={onOpenStandings}
            onKeyDown={(e) => {
              if (onOpenStandings && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onOpenStandings();
              }
            }}
            className={`lg:col-span-6 flex ${onOpenStandings ? 'cursor-pointer hover:brightness-110' : ''}`}
          >
            <WireBox
              title={divisionStandings.title}
              rightLabel="W  L  T"
              className="w-full flex flex-col justify-between"
            >
              <div className="space-y-2 pt-1">
                {divisionStandings.rows.map((row) => {
                  const t = getTeamById(row.teamId);
                  const isMe = row.teamId === save.teamId;
                  return (
                    <div
                      key={row.teamId}
                      className={`flex items-center justify-between py-0.5 text-[10px] sm:text-xs ${
                        isMe ? 'text-[#E8C14B]' : 'text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamLogo team={t} size="xs" />
                        <span className="truncate">{t.name.toUpperCase()}</span>
                      </div>
                      <span className="tabular-nums shrink-0 tracking-widest">
                        {String(Number(row.wins) || 0).padStart(2, ' ')}{' '}
                        {String(Number(row.losses) || 0).padStart(2, ' ')} {Number(row.ties) || 0}
                      </span>
                    </div>
                  );
                })}
              </div>
              {hsRecruit && (
                <div className="mt-3 pt-2 border-t border-white/40 flex items-center justify-between text-[8px]">
                  <span>RECRUITING STOCK</span>
                  <span className="text-[#E8C14B]">
                    {hsRecruit.stars}★ · {hsRecruit.tierLabel}
                  </span>
                </div>
              )}
            </WireBox>
          </div>

          {/* Right: FANS %, MORALE, OFFENSE, DEFENSE + compact CONDITION/NRG */}
          <div className="lg:col-span-6 flex flex-col gap-3 justify-between">
            <WireBox title={`FANS ${clamp100(save.player.relationships.fans)}%`}>
              <TrackBar
                value={Math.round(clamp100(save.player.relationships.fans) / 10)}
                max={10}
                cap={10}
                heightClass="h-5"
              />
            </WireBox>

            <div className="grid grid-cols-3 gap-3">
              <WireBox title="MORALE">
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] sm:text-xs text-[#E8C14B]">
                    {clamp100(save.player.morale)}%
                  </span>
                  <MoraleFace morale={save.player.morale} size={20} />
                </div>
              </WireBox>
              <WireBox title="OFFENSE">
                <div className="pt-1 flex justify-center">
                  <PixelStars rating={myTeam.offense / 2} color="#38BDF8" />
                </div>
              </WireBox>
              <WireBox title="DEFENSE">
                <div className="pt-1 flex justify-center">
                  <PixelStars rating={myTeam.defense / 2} color="#EF4444" />
                </div>
              </WireBox>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <WireBox title={`CONDITION ${clamp100(save.player.condition)}%`}>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <TrackBar
                    value={Math.round(clamp100(save.player.condition) / 10)}
                    max={10}
                    cap={10}
                    fillHex="#38BDF8"
                    heightClass="h-3.5"
                  />
                  <button
                    type="button"
                    onClick={handleDrinkNrg}
                    className="px-2 py-1 bg-[#F97316] border border-white text-[7px] text-white cursor-pointer shrink-0"
                  >
                    NRG({save.player.nrgDrinks})
                  </button>
                </div>
              </WireBox>

              <WireBox title={`XP LVL ${save.player.level}`}>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <TrackBar
                    value={Math.max(
                      1,
                      Math.round((save.player.xp / Math.max(1, save.player.xpToNext)) * 10)
                    )}
                    max={10}
                    cap={10}
                    fillHex="#4ADE80"
                    heightClass="h-3.5"
                  />
                  <span className="text-[7px] text-[#E8C14B] shrink-0 tabular-nums">
                    {Math.round(save.player.xp)}/{Math.round(save.player.xpToNext)}
                  </span>
                </div>
              </WireBox>
            </div>
          </div>
        </div>

        {/* Crisp Retro Bowl Tip Banner */}
        <div className="pt-1 text-center text-[8px] sm:text-[9px] text-white/90 tracking-wide truncate">
          {tipText}
        </div>
      </div>

      {/* Bottom Retro Bowl Action Bar matching Screenshot 2026-12-07 6.15.30 PM.png */}
      <div className="max-w-[1060px] w-full mx-auto px-4 pt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {onOpenOptions && (
            <button
              type="button"
              onClick={onOpenOptions}
              className="rb-pixel-btn bg-white text-[#062B66] px-3.5 py-3 text-[10px]"
              title="Options"
            >
              OPT
            </button>
          )}
          {onOpenFrontOffice && (
            <button
              type="button"
              onClick={onOpenFrontOffice}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3.5 py-3 text-[9px] leading-tight"
            >
              FRONT OFFICE
            </button>
          )}
          {onOpenRoster && (
            <button
              type="button"
              onClick={onOpenRoster}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3.5 py-3 text-[9px]"
            >
              ROSTER
            </button>
          )}
          {onOpenStandings && (
            <button
              type="button"
              onClick={onOpenStandings}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3.5 py-3 text-[9px]"
            >
              STANDINGS
            </button>
          )}
          {onOpenHallOfFame && (
            <button
              type="button"
              onClick={onOpenHallOfFame}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3.5 py-3 text-[9px] leading-tight"
            >
              HALL OF FAME
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setDrillBanner(null);
              setDrillSessionId((v) => v + 1);
              setShowTrainingModal(true);
            }}
            className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-3 py-3 text-[9px]"
          >
            TRAINING{!save.weeklyTrainingDone ? '!' : ''}
          </button>
          <button
            type="button"
            onClick={() => setShowLevelUpModal(true)}
            className={`rb-pixel-btn px-3 py-3 text-[9px] ${
              save.player.skillPoints > 0
                ? 'bg-[#E8C14B] text-black'
                : 'bg-[#062B66] text-white'
            }`}
          >
            {save.player.skillPoints > 0 ? `LEVEL UP!(${save.player.skillPoints})` : `LVL ${save.player.level}`}
          </button>
        </div>

        <button
          type="button"
          onClick={onPlayGame}
          disabled={!nextGame}
          className="rb-pixel-btn bg-[#2855FF] text-white px-6 py-3 text-[11px] disabled:opacity-50"
        >
          CONTINUE ▶
        </button>
      </div>

      {/* LEVEL UP! Attribute Upgrade Modal */}
      {showLevelUpModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#062B66] border-2 border-white shadow-[5px_5px_0_#000] p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <div className="text-xs text-[#E8C14B]">
                LEVEL UP! · {save.player.skillPoints} SP AVAILABLE
              </div>
              <button
                type="button"
                onClick={() => setShowLevelUpModal(false)}
                className="rb-pixel-btn bg-[#7F1D1D] text-white px-3 py-1 text-[9px]"
              >
                X
              </button>
            </div>
            <div className="space-y-2.5">
              {(['skill', 'speed', 'strength', 'stamina', 'footballIq', 'clutch'] as (keyof PlayerAttributes)[]).map(
                (attr) => {
                  const val = save.player.attributes[attr] ?? 5;
                  const maxVal = save.player.maxAttributes[attr] ?? 8;
                  const lbl =
                    attr === 'skill'
                      ? getSkillLabel(save.player.position).toUpperCase()
                      : attr === 'footballIq'
                        ? 'IQ'
                        : attr.toUpperCase();
                  return (
                    <div key={attr} className="bg-[#041D48] border-2 border-white/50 p-2.5 flex items-center gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between text-[8px] text-white">
                          <span>{lbl}</span>
                          <span className="text-[#E8C14B]">
                            {val}/{maxVal}
                          </span>
                        </div>
                        <TrackBar value={val} cap={maxVal} max={10} heightClass="h-4" />
                      </div>
                      <button
                        type="button"
                        disabled={save.player.skillPoints <= 0 || val >= maxVal}
                        onClick={() => handleUpgradeAttr(attr)}
                        className="rb-pixel-btn bg-[#16A34A] text-white px-3 py-2 text-[9px] disabled:opacity-35"
                      >
                        +1
                      </button>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3 Playable 16-Bit Training Minigames Modal */}
      {showTrainingModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-[#062B66] border-2 border-white shadow-[5px_5px_0_#000] p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <div className="text-xs text-[#E8C14B]">WEEKLY TRAINING DRILLS</div>
              <button
                type="button"
                onClick={() => setShowTrainingModal(false)}
                className="rb-pixel-btn bg-[#7F1D1D] text-white px-3 py-1 text-[9px]"
              >
                CLOSE
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'QB_PASS', label: 'TARGET PASS' },
                  { id: 'RB_JUKE', label: 'JUKE DRILL' },
                  { id: 'FG_WIND', label: 'FG WIND' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveDrill(t.id);
                    setDrillBanner(null);
                    setDrillSessionId((v) => v + 1);
                  }}
                  className={`rb-pixel-btn py-2 text-[8px] ${
                    activeDrill === t.id ? 'bg-[#E8C14B] text-black' : 'bg-[#041D48] text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {drillBanner && (
              <div className="border-2 border-[#4ADE80] bg-[#041D48] p-3 text-center text-[9px] text-[#4ADE80]">
                {drillBanner}
              </div>
            )}

            <TrainingMinigameCanvas
              key={`${activeDrill}_${drillSessionId}`}
              kind={activeDrill}
              xpBonusPct={drillXpBonusPct}
              onComplete={handleCompleteTraining}
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setDrillBanner(null);
                  setDrillSessionId((v) => v + 1);
                }}
                className="rb-pixel-btn bg-[#2855FF] text-white px-4 py-2 text-[8px]"
              >
                PLAY AGAIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
