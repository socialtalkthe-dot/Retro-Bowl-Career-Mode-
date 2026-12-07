import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CareerSave,
  DilemmaChoice,
  PlayerAttributes,
  StandingsRow,
} from '../../types/career';
import { getTeamById } from '../../data/teams';
import { NRG_DRINK_PRICE } from '../../data/shopping';
import {
  calculateStarRating,
  evaluateHighSchoolRecruiting,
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
  onOpenShop?: () => void;
  onOpenOptions?: () => void;
}

function clamp100(v: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/* 16-Bit Playable Training Minigames (QB Target Pass, RB Juke Gauntlet, FG Wind Challenge) */
type MinigameKind = 'QB_PASS' | 'RB_JUKE' | 'FG_WIND';

const TrainingMinigameCanvas: React.FC<{
  kind: MinigameKind;
  onComplete: (result: { xp: number; moraleBoost: number; condDelta: number; skillPoint: boolean; summary: string }) => void;
}> = ({ kind, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hudText, setHudText] = useState<string>(
    kind === 'QB_PASS'
      ? 'CLICK OR TAP TARGET RINGS TO THROW!'
      : kind === 'RB_JUKE'
        ? 'UP / DOWN ARROWS TO DODGE TACKLERS!'
        : 'CLICK / SPACE TO LOCK POWER & WIND!'
  );
  const [finished, setFinished] = useState(false);

  const stateRef = useRef<{
    score: number;
    reps: number;
    maxReps: number;
    targetX: number;
    targetY: number;
    targetVy: number;
    ballActive: boolean;
    ballX: number;
    ballY: number;
    ballTx: number;
    ballTy: number;
    rbY: number;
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
    targetX: 280,
    targetY: 95,
    targetVy: 1.9,
    ballActive: false,
    ballX: 48,
    ballY: 110,
    ballTx: 280,
    ballTy: 95,
    rbY: 110,
    defenders: [
      { x: 320, y: 55, spd: 2.3 },
      { x: 430, y: 150, spd: 2.7 },
    ],
    tick: 0,
    fgPhase: 'AIM',
    fgAim: 0,
    fgPower: 50,
    fgWind: Math.round((Math.random() - 0.5) * 14),
    fgBallX: 210,
    fgBallY: 195,
  });

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const finishDrill = () => {
      if (finished) return;
      setFinished(true);
      const s = stateRef.current;
      const pts = s.score;
      const xp = 45 + pts * 22;
      const sp = pts >= 4;
      retroAudio.play('starrating');
      onComplete({
        xp,
        moraleBoost: pts >= 3 ? 6 : 2,
        condDelta: -4,
        skillPoint: sp,
        summary: `DRILL COMPLETE: ${pts}/5 HITS · +${xp} XP${sp ? ' · +1 SKILL PT!' : ''}`,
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
        }
      } else if (kind === 'FG_WIND' && e.code === 'Space') {
        e.preventDefault();
        triggerCanvasAction(210, 110);
      } else if (kind === 'QB_PASS' && e.code === 'Space') {
        e.preventDefault();
        triggerCanvasAction(s.targetX, s.targetY);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      s.tick += 1;

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#1D6938';
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      for (let i = 0; i < 8; i++) {
        if (i % 2 === 0) {
          ctx.fillStyle = '#247C42';
          ctx.fillRect(i * 55, 0, 55, cvs.height);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(i * 55, 0, 2, cvs.height);
      }

      if (kind === 'QB_PASS') {
        // Moving target rings
        s.targetY += s.targetVy;
        if (s.targetY < 32 || s.targetY > 188) s.targetVy *= -1;
        s.targetX = 240 + Math.sin(s.tick * 0.03) * 95;

        // QB sprite block
        ctx.fillStyle = '#E8C14B';
        ctx.fillRect(34, 96, 18, 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(36, 98, 14, 8);

        // Receiver target
        ctx.strokeStyle = '#E8C14B';
        ctx.lineWidth = 3;
        ctx.strokeRect(s.targetX - 18, s.targetY - 18, 36, 36);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(s.targetX - 6, s.targetY - 6, 12, 12);

        if (s.ballActive) {
          s.ballX += (s.ballTx - s.ballX) * 0.22;
          s.ballY += (s.ballTy - s.ballY) * 0.22;
          ctx.fillStyle = '#92400E';
          ctx.fillRect(s.ballX - 5, s.ballY - 3, 10, 6);

          if (Math.hypot(s.ballTx - s.ballX, s.ballTy - s.ballY) < 9) {
            s.ballActive = false;
            const hit = Math.hypot(s.ballTx - s.targetX, s.ballTy - s.targetY) <= 28;
            if (hit) {
              s.score += 1;
              retroAudio.play('success');
              setHudText(`BULLSEYE! ${s.score}/${s.reps} (${s.maxReps - s.reps} LEFT)`);
            } else {
              retroAudio.play('error');
              setHudText(`MISS! ${s.score}/${s.reps} (${s.maxReps - s.reps} LEFT)`);
            }
            if (s.reps >= s.maxReps) finishDrill();
          }
        }
      } else if (kind === 'RB_JUKE') {
        // RB Runner
        ctx.fillStyle = '#2855FF';
        ctx.fillRect(54, s.rbY - 12, 20, 22);
        ctx.fillStyle = '#E8C14B';
        ctx.fillRect(57, s.rbY - 10, 14, 7);

        s.defenders.forEach((d) => {
          d.x -= d.spd;
          if (d.x < -16) {
            d.x = cvs.width + 20 + Math.random() * 60;
            d.y = 26 + Math.random() * 168;
            d.spd = 2.4 + Math.random() * 1.6;
            s.reps += 1;
            s.score += 1;
            retroAudio.play('click');
            setHudText(`JUKED! ${s.score}/${s.maxReps} TACKLERS CLEARED`);
            if (s.reps >= s.maxReps) finishDrill();
          }
          // Collision check
          if (Math.abs(d.x - 64) < 18 && Math.abs(d.y - s.rbY) < 18) {
            d.x = cvs.width + 50;
            d.y = 26 + Math.random() * 168;
            s.reps += 1;
            retroAudio.play('error');
            setHudText(`TACKLED! ${s.score}/${s.reps} SURVIVED`);
            if (s.reps >= s.maxReps) finishDrill();
          }

          ctx.fillStyle = '#EF4444';
          ctx.fillRect(d.x - 10, d.y - 10, 20, 20);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(d.x - 7, d.y - 8, 14, 6);
        });
      } else if (kind === 'FG_WIND') {
        // Goalposts
        ctx.fillStyle = '#E8C14B';
        ctx.fillRect(160, 16, 6, 72);
        ctx.fillRect(254, 16, 6, 72);
        ctx.fillRect(160, 82, 100, 6);
        ctx.fillRect(207, 88, 6, 26);

        // Wind Arrow
        ctx.fillStyle = '#062B66';
        ctx.fillRect(10, 10, 118, 24);
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeRect(10, 10, 118, 24);
        ctx.fillStyle = '#E8C14B';
        ctx.font = '8px "Press Start 2P", monospace';
        ctx.fillText(`WIND:${s.fgWind >= 0 ? '>' : '<'}${Math.abs(s.fgWind)}MPH`, 18, 26);

        if (s.fgPhase === 'AIM') {
          s.fgAim = Math.sin(s.tick * 0.08) * 58;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(210 + s.fgAim - 3, 118, 6, 24);
        } else if (s.fgPhase === 'POWER') {
          s.fgPower = 50 + Math.sin(s.tick * 0.11) * 48;
          ctx.fillStyle = '#000';
          ctx.fillRect(340, 50, 24, 130);
          ctx.fillStyle = '#16A34A';
          ctx.fillRect(342, 74, 20, 40);
          ctx.fillStyle = '#E8C14B';
          ctx.fillRect(336, 176 - (s.fgPower / 100) * 124, 32, 6);
        } else if (s.fgPhase === 'KICKED') {
          s.fgBallY -= 5.5;
          s.fgBallX += (s.fgAim * 0.045) + s.fgWind * 0.09;
          ctx.fillStyle = '#92400E';
          ctx.fillRect(s.fgBallX - 5, s.fgBallY - 6, 10, 12);
          if (s.fgBallY <= 44) {
            const good = s.fgBallX >= 166 && s.fgBallX <= 254 && s.fgPower >= 40;
            s.reps += 1;
            if (good) {
              s.score += 1;
              retroAudio.play('success');
              setHudText(`IT'S GOOD! ${s.score}/${s.reps}`);
            } else {
              retroAudio.play('error');
              setHudText(`WIDE! ${s.score}/${s.reps}`);
            }
            if (s.reps >= s.maxReps) {
              s.fgPhase = 'DONE';
              finishDrill();
            } else {
              s.fgPhase = 'AIM';
              s.fgBallX = 210;
              s.fgBallY = 195;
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
  }, [kind, finished, onComplete]);

  const triggerCanvasAction = (relX: number, relY: number) => {
    const s = stateRef.current;
    if (finished) return;
    if (kind === 'QB_PASS') {
      if (s.ballActive) return;
      s.ballActive = true;
      s.ballX = 48;
      s.ballY = 110;
      s.ballTx = relX;
      s.ballTy = relY;
      s.reps += 1;
    } else if (kind === 'RB_JUKE') {
      s.rbY = relY < 110 ? Math.max(24, s.rbY - 26) : Math.min(196, s.rbY + 26);
    } else if (kind === 'FG_WIND') {
      if (s.fgPhase === 'AIM') {
        s.fgPhase = 'POWER';
        setHudText('NOW LOCK POWER IN THE GREEN ZONE!');
      } else if (s.fgPhase === 'POWER') {
        s.fgPhase = 'KICKED';
      }
    }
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
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 440;
          const y = ((e.clientY - rect.top) / rect.height) * 220;
          triggerCanvasAction(x, y);
        }}
        className="w-full h-auto border-2 border-white pixelated cursor-crosshair block bg-[#1D6938]"
      />
      {kind === 'RB_JUKE' && (
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => triggerCanvasAction(200, 40)}
            className="rb-pixel-btn bg-[#062B66] text-white px-5 py-2 text-[9px]"
          >
            ▲ JUKE UP
          </button>
          <button
            type="button"
            onClick={() => triggerCanvasAction(200, 180)}
            className="rb-pixel-btn bg-[#062B66] text-white px-5 py-2 text-[9px]"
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
  onOpenShop,
  onOpenOptions,
}) => {
  const myTeam = getTeamById(save.teamId);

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

  // Conference Standings rows (clean monochrome/gold table)
  const standingsRows = useMemo(() => {
    const allRows: StandingsRow[] = Object.values(save.standings);
    const sameConf = allRows.filter((r) => getTeamById(r.teamId).conference === myTeam.conference);
    const sorted = sortStandingsRows(sameConf.length >= 2 ? sameConf : allRows);
    return sorted.slice(0, 6);
  }, [save.standings, myTeam.conference]);

  const hsRecruit = save.era === 'HIGH_SCHOOL' ? evaluateHighSchoolRecruiting(save) : null;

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
        next.player.xpToNext = Math.round(next.player.xpToNext * 1.16 + 25);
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
      next.player.xpToNext = Math.round(next.player.xpToNext * 1.16 + 25);
    }
    onUpdateSave(next);
    setDrillBanner(res.summary);
  };

  const eraPill =
    save.era === 'HIGH_SCHOOL'
      ? `Y${save.seasonNumber} · HS`
      : save.era === 'COLLEGE'
        ? `Y${save.seasonNumber} · ${myTeam.subdivision ?? 'CFB'}`
        : `Y${save.seasonNumber} · PRO`;

  return (
    <div className="flex-1 w-full flex flex-col justify-between select-none pb-6">
      {/* Top RBC 27 Header Strip: [CC Pill] | *** TEAM *** | [Y#] */}
      <div className="max-w-[1060px] w-full mx-auto px-4 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="border-2 border-white bg-black/45 px-3 py-1.5 flex items-center gap-2 text-[9px]">
            <span className="inline-block w-3 h-3 bg-[#E8C14B] border border-black" />
            <span className="text-[#E8C14B]">${(Number(save.player.cash) || 0).toLocaleString()}</span>
          </div>
          {save.era !== 'NFL' && (
            <div className="border-2 border-white bg-black/45 px-2.5 py-1.5 text-[8px] text-white">
              GPA {(Number(save.player.relationships.gpa) || 3.0).toFixed(2)}
            </div>
          )}
        </div>

        <div className="text-center">
          <div className="text-xs sm:text-sm text-white rb-shadow">
            <span className="text-[#EF4444]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-2">{myTeam.name.toUpperCase()}</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#EF4444]">*</span>
          </div>
          <div className="text-[8px] text-[#E8C14B] mt-1">
            #{save.player.jersey} {save.player.firstName.toUpperCase()} {save.player.lastName.toUpperCase()} · {save.player.position} ({Number(myRow.wins) || 0}-{Number(myRow.losses) || 0})
          </div>
        </div>

        <div className="border-2 border-white bg-black/45 px-3 py-1.5 text-[9px] text-white">
          {eraPill}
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
                className={`relative z-10 flex flex-col items-center px-3 sm:px-5 py-2 border-2 shadow-[3px_3px_0_#000] min-w-[96px] sm:min-w-[146px] ${
                  isCurrent
                    ? 'bg-white text-black border-black cursor-pointer scale-105'
                    : wk.played
                      ? won
                        ? 'bg-[#16A34A] text-white border-black'
                        : 'bg-[#7F1D1D] text-white border-black'
                      : 'bg-[#062B66] text-white border-black'
                }`}
              >
                <span className="text-[7px] opacity-80">
                  {wk.isPlayoff ? 'POST' : `WK ${wk.week}`}
                </span>
                <span className="text-[9px] sm:text-[10px] mt-1 inline-flex items-center gap-1.5">
                  <TeamLogo team={opp} size="xs" />
                  <span>{wk.isHome ? 'VS' : '@'} {opp.shortName}</span>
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
      <div className="max-w-[1060px] w-full mx-auto px-4 pt-5 space-y-4 flex-1">
        {save.pendingDilemma && (
          <WireBox title={`EVENT · ${save.pendingDilemma.title.toUpperCase()}`} className="bg-black/35 space-y-3">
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
          {/* Left: CONF Standings WireBox */}
          <WireBox
            title={myTeam.conference.toUpperCase()}
            rightLabel="W  L  T"
            className="lg:col-span-7 flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              {standingsRows.map((row) => {
                const t = getTeamById(row.teamId);
                const isMe = row.teamId === save.teamId;
                return (
                  <div
                    key={row.teamId}
                    className={`flex items-center justify-between py-1 px-1 text-[9px] sm:text-[10px] ${
                      isMe ? 'text-[#E8C14B]' : 'text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <TeamLogo team={t} size="xs" />
                      <span className="truncate">{t.name.toUpperCase()}</span>
                    </div>
                    <span className="tabular-nums shrink-0 tracking-widest">
                      {String(Number(row.wins) || 0).padStart(2, ' ')} {String(Number(row.losses) || 0).padStart(2, ' ')} {Number(row.ties) || 0}
                    </span>
                  </div>
                );
              })}
            </div>
            {hsRecruit && (
              <div className="mt-3 pt-2 border-t border-white/40 flex items-center justify-between text-[8px]">
                <span>RECRUITING STOCK</span>
                <span className="text-[#E8C14B]">{hsRecruit.stars}★ · {hsRecruit.tierLabel}</span>
              </div>
            )}
          </WireBox>

          {/* Right: FANS %, MORALE, CONDITION, OFFENSE, DEFENSE */}
          <div className="lg:col-span-5 flex flex-col gap-3 justify-between">
            <WireBox title={`FANS ${clamp100(save.player.relationships.fans)}%`}>
              <TrackBar value={Math.round(clamp100(save.player.relationships.fans) / 10)} max={10} cap={10} heightClass="h-5" />
            </WireBox>

            <div className="grid grid-cols-2 gap-3">
              <WireBox title="MORALE">
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-xs text-[#E8C14B]">{clamp100(save.player.morale)}%</span>
                  <MoraleFace morale={save.player.morale} size={22} />
                </div>
              </WireBox>
              <WireBox title="CONDITION">
                <div className="flex items-center justify-between gap-1 pt-0.5">
                  <span className="text-xs text-[#38BDF8]">{clamp100(save.player.condition)}%</span>
                  <button
                    type="button"
                    onClick={handleDrinkNrg}
                    className="px-1.5 py-1 bg-[#F97316] border border-white text-[7px] text-white cursor-pointer"
                  >
                    NRG({save.player.nrgDrinks})
                  </button>
                </div>
              </WireBox>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <WireBox title="OFFENSE">
                <div className="pt-0.5">
                  <PixelStars rating={myTeam.offense / 2} color="#38BDF8" />
                </div>
              </WireBox>
              <WireBox title="DEFENSE">
                <div className="pt-0.5">
                  <PixelStars rating={myTeam.defense / 2} color="#EF4444" />
                </div>
              </WireBox>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Retro Bowl Action Bar */}
      <div className="max-w-[1060px] w-full mx-auto px-4 pt-5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {onOpenOptions && (
            <button
              type="button"
              onClick={onOpenOptions}
              className="rb-pixel-btn bg-[#062B66] text-white px-3.5 py-3 text-[10px]"
              title="Options"
            >
              OPTIONS
            </button>
          )}
          {onOpenRoster && (
            <button
              type="button"
              onClick={onOpenRoster}
              className="rb-pixel-btn bg-[#062B66] text-white px-4 py-3 text-[10px]"
            >
              ROSTER ({save.roster.length + 1})
            </button>
          )}
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="rb-pixel-btn bg-[#062B66] text-white px-4 py-3 text-[10px]"
            >
              STATS &amp; SHOP
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setDrillBanner(null);
              setDrillSessionId((v) => v + 1);
              setShowTrainingModal(true);
            }}
            className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-4 py-3 text-[10px]"
          >
            TRAINING {!save.weeklyTrainingDone ? '!' : ''}
          </button>
          <button
            type="button"
            onClick={() => setShowLevelUpModal(true)}
            className={`rb-pixel-btn px-4 py-3 text-[10px] ${
              save.player.skillPoints > 0
                ? 'bg-[#E8C14B] text-black'
                : 'bg-[#062B66] text-white'
            }`}
          >
            {save.player.skillPoints > 0 ? `LEVEL UP! (${save.player.skillPoints})` : `LVL ${save.player.level}`}
          </button>
        </div>

        <button
          type="button"
          onClick={onPlayGame}
          disabled={!nextGame}
          className="rb-pixel-btn bg-[#16A34A] text-[#E8C14B] px-7 py-3 text-xs disabled:opacity-50"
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
                          <span className="text-[#E8C14B]">{val}/{maxVal}</span>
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
              <div className="text-xs text-[#E8C14B]">WEEKLY TRAINING MINIGAMES</div>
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
