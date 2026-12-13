import React, { useEffect, useRef, useState } from 'react';
import { CombineDrillResults, PlayerAttributes, Position, UniformSet } from '../../types/career';
import { retroAudio } from '../../audio/retroAudio';

interface NflCombineShowcaseProps {
  playerFirstName: string;
  playerLastName: string;
  position: Position;
  attributes: PlayerAttributes;
  uniform: UniformSet;
  onComplete: (results: CombineDrillResults) => void;
}

type DrillStage = 'FORTY' | 'AGILITY' | 'POSITION' | 'SUMMARY';

function getPositionGroup(pos: Position): 'QB' | 'SKILL' | 'KICK' | 'DEF_OL' {
  if (pos === 'QB') return 'QB';
  if (pos === 'RB' || pos === 'WR' || pos === 'TE' || pos === 'KR' || pos === 'PR') return 'SKILL';
  if (pos === 'K' || pos === 'P') return 'KICK';
  return 'DEF_OL';
}

export const NflCombineShowcase: React.FC<NflCombineShowcaseProps> = ({
  playerFirstName,
  playerLastName,
  position,
  attributes,
  uniform,
  onComplete,
}) => {
  const posGroup = getPositionGroup(position);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [stage, setStage] = useState<DrillStage>('FORTY');
  const [drillRunning, setDrillRunning] = useState<boolean>(false);
  const [fortyTime, setFortyTime] = useState<number | null>(null);
  const [shuttleTime, setShuttleTime] = useState<number | null>(null);
  const [posScore, setPosScore] = useState<number | null>(null);
  const [hudNote, setHudNote] = useState<string>(
    'DRILL 1 OF 3: TAP STRIDE BOOST INSIDE THE GREEN 10 / 20 / 30 YD GATES.'
  );

  // Mutable simulation state inside ref for smooth 60fps canvas loop
  const simRef = useRef<{
    // 40-yard dash
    runnerYds: number;
    gateHit: [boolean, boolean, boolean];
    perfectGates: number;
    goodGates: number;
    dashStartMs: number;
    dashSpeed: number;
    // 3-cone shuttle agility
    px: number;
    py: number;
    targetIdx: number;
    coneClips: number;
    lastClipMs: number;
    agilityStartMs: number;
    keys: Record<string, boolean>;
    // Position drill
    rep: number;
    totalReps: number;
    posPts: number;
    wrX: number;
    wrDir: number;
    ballActive: boolean;
    ballX: number;
    ballY: number;
    ballTargetX: number;
    catcherLane: number; // 0, 1, 2
    incomingLane: number;
    incomingProgress: number;
    kickAngle: number;
    kickDir: number;
    defPromptIdx: number; // 0=LEFT, 1=CENTER, 2=RIGHT
    defTimer: number;
    repCooldown: number;
  }>({
    runnerYds: 0,
    gateHit: [false, false, false],
    perfectGates: 0,
    goodGates: 0,
    dashStartMs: 0,
    dashSpeed: 10.5,
    px: 64,
    py: 120,
    targetIdx: 0,
    coneClips: 0,
    lastClipMs: 0,
    agilityStartMs: 0,
    keys: {},
    rep: 0,
    totalReps: 3,
    posPts: 0,
    wrX: 90,
    wrDir: 1,
    ballActive: false,
    ballX: 250,
    ballY: 190,
    ballTargetX: 250,
    catcherLane: 1,
    incomingLane: 1,
    incomingProgress: 0,
    kickAngle: -35,
    kickDir: 1,
    defPromptIdx: 1,
    defTimer: 100,
    repCooldown: 0,
  });

  const startCurrentDrill = () => {
    retroAudio.play('beep2');
    const s = simRef.current;
    if (stage === 'FORTY') {
      s.runnerYds = 0;
      s.gateHit = [false, false, false];
      s.perfectGates = 0;
      s.goodGates = 0;
      s.dashSpeed = 9.4 + (attributes.speed || 5) * 0.25;
      s.dashStartMs = performance.now();
      setHudNote('HIT SPACE OR STRIDE BOOST IN GREEN GATES AT 10, 20 & 30 YDS!');
      setDrillRunning(true);
    } else if (stage === 'AGILITY') {
      s.px = 70;
      s.py = 120;
      s.targetIdx = 0;
      s.coneClips = 0;
      s.lastClipMs = 0;
      s.agilityStartMs = performance.now();
      setHudNote('STEER WITH WASD / ARROWS / PAD TO TAG CHECKPOINTS 1 -> 2 -> 3!');
      setDrillRunning(true);
    } else if (stage === 'POSITION') {
      s.rep = 0;
      s.totalReps = posGroup === 'SKILL' || posGroup === 'DEF_OL' ? 4 : 3;
      s.posPts = 0;
      s.wrX = 110;
      s.wrDir = 1;
      s.ballActive = false;
      s.catcherLane = 1;
      s.incomingLane = Math.floor(Math.random() * 3);
      s.incomingProgress = 0;
      s.kickAngle = -35;
      s.kickDir = 1;
      s.defPromptIdx = Math.floor(Math.random() * 3);
      s.defTimer = 100;
      s.repCooldown = 0;
      setHudNote(
        posGroup === 'QB'
          ? 'PRESS THROW (SPACE) WHEN RECEIVER CROSSES THE GREEN TARGET ZONE!'
          : posGroup === 'SKILL'
            ? 'SWITCH LANES (UP/DOWN) TO CATCH INCOMING PASSES!'
            : posGroup === 'KICK'
              ? 'PRESS KICK (SPACE) WHEN SWINGING ARROW ENTERS THE GREEN WINDOW!'
              : 'REACT TO THE SNAP CALL (LEFT / CENTER / RIGHT) BEFORE TIME EXPIRES!'
      );
      setDrillRunning(true);
    }
  };

  const handleFortyStride = () => {
    if (!drillRunning || stage !== 'FORTY') return;
    const s = simRef.current;
    const gates = [10, 20, 30];
    let matched = false;
    gates.forEach((g, idx) => {
      if (s.gateHit[idx]) return;
      const dist = Math.abs(s.runnerYds - g);
      if (dist <= 2.4) {
        s.gateHit[idx] = true;
        matched = true;
        if (dist <= 1.2) {
          s.perfectGates += 1;
          s.dashSpeed += 1.25;
          retroAudio.play('starrating');
          setHudNote(`PERFECT STRIDE AT ${g} YDS! (+BURST)`);
        } else {
          s.goodGates += 1;
          s.dashSpeed += 0.65;
          retroAudio.play('success');
          setHudNote(`CLEAN STRIDE AT ${g} YDS!`);
        }
      }
    });
    if (!matched) {
      s.dashSpeed = Math.max(8.2, s.dashSpeed - 0.55);
      retroAudio.play('error');
      setHudNote('OFF-RHYTHM STRIDE — WAIT FOR THE GREEN GATE!');
    }
  };

  const handlePositionAction = (actionArg?: number) => {
    if (!drillRunning || stage !== 'POSITION') return;
    const s = simRef.current;
    if (s.repCooldown > 0) return;

    if (posGroup === 'QB') {
      if (s.ballActive) return;
      s.ballActive = true;
      s.ballX = 250;
      s.ballY = 198;
      s.ballTargetX = s.wrX + s.wrDir * 18;
      retroAudio.play('click');
    } else if (posGroup === 'SKILL') {
      if (typeof actionArg === 'number') {
        s.catcherLane = Math.max(0, Math.min(2, actionArg));
        retroAudio.play('click', 0.3);
      }
    } else if (posGroup === 'KICK') {
      const accuracy = Math.max(0, 100 - Math.abs(s.kickAngle) * 2.6);
      const pts = Math.round(accuracy);
      s.posPts += pts;
      s.rep += 1;
      s.repCooldown = 28;
      retroAudio.play(pts >= 75 ? 'starrating' : 'click');
      setHudNote(`KICK ${s.rep}/${s.totalReps}: ${pts >= 80 ? 'BULLSEYE!' : pts >= 55 ? 'GOOD!' : 'WIDE'} (${pts}/100)`);
      if (s.rep >= s.totalReps) {
        const avg = Math.round(s.posPts / s.totalReps);
        setPosScore(avg);
        setDrillRunning(false);
        setStage('SUMMARY');
        setHudNote('ALL 3 COMBINE DRILLS COMPLETE! REVIEW YOUR OFFICIAL MEASUREMENTS.');
      }
    } else if (posGroup === 'DEF_OL' && typeof actionArg === 'number') {
      if (actionArg === s.defPromptIdx) {
        const pts = Math.round(Math.max(45, Math.min(100, s.defTimer)));
        s.posPts += pts;
        retroAudio.play('starrating');
        setHudNote(`REP ${s.rep + 1}/${s.totalReps}: CLEAN READ (+${pts} PTS)`);
      } else {
        s.posPts += 20;
        retroAudio.play('error');
        setHudNote(`REP ${s.rep + 1}/${s.totalReps}: WRONG GAP (+20 PTS)`);
      }
      s.rep += 1;
      if (s.rep >= s.totalReps) {
        const avg = Math.round(s.posPts / s.totalReps);
        setPosScore(avg);
        setDrillRunning(false);
        setStage('SUMMARY');
        setHudNote('ALL 3 COMBINE DRILLS COMPLETE! REVIEW YOUR OFFICIAL MEASUREMENTS.');
      } else {
        s.defPromptIdx = Math.floor(Math.random() * 3);
        s.defTimer = 100;
        s.repCooldown = 14;
      }
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      simRef.current.keys[e.code] = true;
      if (!drillRunning) return;
      if (stage === 'FORTY' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        handleFortyStride();
      } else if (stage === 'POSITION') {
        if ((posGroup === 'QB' || posGroup === 'KICK') && (e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          handlePositionAction();
        } else if (posGroup === 'SKILL') {
          if (e.code === 'ArrowUp' || e.code === 'KeyW') {
            e.preventDefault();
            handlePositionAction(Math.max(0, simRef.current.catcherLane - 1));
          } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
            e.preventDefault();
            handlePositionAction(Math.min(2, simRef.current.catcherLane + 1));
          }
        } else if (posGroup === 'DEF_OL') {
          if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
            e.preventDefault();
            handlePositionAction(0);
          } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
            e.preventDefault();
            handlePositionAction(1);
          } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
            e.preventDefault();
            handlePositionAction(2);
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  });

  // Main Canvas Animation Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const cones = [
      { x: 185, y: 120 },
      { x: 340, y: 72 },
      { x: 340, y: 168 },
    ];
    const checkpoints = [
      { x: 205, y: 72, label: '1' },
      { x: 390, y: 120, label: '2' },
      { x: 205, y: 168, label: '3' },
      { x: 85, y: 120, label: 'FIN' },
    ];

    const stepAndDraw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          // 16-bit turf background
          ctx.fillStyle = '#1E7A34';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < w; i += 40) {
            if ((i / 40) % 2 === 0) {
              ctx.fillStyle = '#248C3D';
              ctx.fillRect(i, 0, 40, h);
            }
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(i, 0, 2, h);
          }
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3;
          ctx.strokeRect(2, 2, w - 4, h - 4);

          const s = simRef.current;

          if (stage === 'FORTY') {
            const startX = 48;
            const endX = 452;
            const pxPerYd = (endX - startX) / 40;

            // Gates at 10, 20, 30 yds
            [10, 20, 30].forEach((yd, idx) => {
              const gx = startX + yd * pxPerYd;
              ctx.fillStyle = s.gateHit[idx] ? 'rgba(74,222,128,0.45)' : 'rgba(232,193,75,0.4)';
              ctx.fillRect(gx - 14, 24, 28, h - 48);
              ctx.strokeStyle = s.gateHit[idx] ? '#4ADE80' : '#E8C14B';
              ctx.lineWidth = 2;
              ctx.strokeRect(gx - 14, 24, 28, h - 48);
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 10px monospace';
              ctx.fillText(`${yd}Y`, gx - 10, 20);
            });

            // Finish line
            ctx.fillStyle = '#E8C14B';
            ctx.fillRect(endX, 18, 6, h - 36);
            ctx.fillText('40Y', endX - 10, 14);

            if (drillRunning) {
              s.runnerYds += s.dashSpeed * dt;
              if (s.runnerYds >= 40) {
                s.runnerYds = 40;
                const rawElapsed = (now - s.dashStartMs) / 1000;
                const speedAdj = (attributes.speed || 5) * 0.032;
                const gateBonus = s.perfectGates * 0.08 + s.goodGates * 0.04;
                const final40 = Math.max(4.24, Math.min(4.96, Number((4.78 - speedAdj - gateBonus + Math.max(0, rawElapsed - 3.1) * 0.06).toFixed(2))));
                setFortyTime(final40);
                setDrillRunning(false);
                retroAudio.play('brass1', 0.6);
                setStage('AGILITY');
                setHudNote(`40-YARD TIME: ${final40.toFixed(2)}S! NEXT UP: 3-CONE AGILITY SHUTTLE.`);
              }
            }

            // Draw sprinter
            const rx = startX + s.runnerYds * pxPerYd;
            const ry = h / 2;
            ctx.fillStyle = uniform.shirt;
            ctx.fillRect(rx - 10, ry - 10, 20, 20);
            ctx.fillStyle = uniform.helmet;
            ctx.fillRect(rx - 7, ry - 16, 14, 8);
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.strokeRect(rx - 10, ry - 10, 20, 20);
          } else if (stage === 'AGILITY') {
            // Draw cones
            cones.forEach((c) => {
              ctx.fillStyle = '#F97316';
              ctx.beginPath();
              ctx.moveTo(c.x, c.y - 10);
              ctx.lineTo(c.x - 9, c.y + 8);
              ctx.lineTo(c.x + 9, c.y + 8);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            });

            // Draw checkpoints
            checkpoints.forEach((cp, idx) => {
              const active = idx === s.targetIdx;
              const done = idx < s.targetIdx;
              ctx.fillStyle = active ? '#E8C14B' : done ? '#4ADE80' : 'rgba(255,255,255,0.28)';
              ctx.beginPath();
              ctx.arc(cp.x, cp.y, active ? 16 : 12, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#000000';
              ctx.font = 'bold 10px monospace';
              ctx.fillText(cp.label, cp.x - (cp.label.length > 1 ? 9 : 3), cp.y + 4);
            });

            if (drillRunning) {
              const moveSpd = 148 + (attributes.speed || 5) * 8;
              let dx = 0;
              let dy = 0;
              if (s.keys.ArrowLeft || s.keys.KeyA) dx -= 1;
              if (s.keys.ArrowRight || s.keys.KeyD) dx += 1;
              if (s.keys.ArrowUp || s.keys.KeyW) dy -= 1;
              if (s.keys.ArrowDown || s.keys.KeyS) dy += 1;
              if (dx !== 0 || dy !== 0) {
                const len = Math.hypot(dx, dy);
                s.px = Math.max(20, Math.min(w - 20, s.px + (dx / len) * moveSpd * dt));
                s.py = Math.max(20, Math.min(h - 20, s.py + (dy / len) * moveSpd * dt));
              }

              // Check cone clip
              cones.forEach((c) => {
                if (Math.hypot(s.px - c.x, s.py - c.y) < 16 && now - s.lastClipMs > 700) {
                  s.coneClips += 1;
                  s.lastClipMs = now;
                  retroAudio.play('error');
                  setHudNote(`CLIPPED CONE! (+0.12S PENALTY · TOTAL CLIPS: ${s.coneClips})`);
                }
              });

              // Check target hit
              const curTarget = checkpoints[s.targetIdx];
              if (curTarget && Math.hypot(s.px - curTarget.x, s.py - curTarget.y) < 22) {
                retroAudio.play('success');
                if (s.targetIdx + 1 >= checkpoints.length) {
                  const elapsed = (now - s.agilityStartMs) / 1000;
                  const finalShuttle = Math.max(
                    3.84,
                    Math.min(4.65, Number((3.72 + Math.max(0, elapsed - 3.2) * 0.14 + s.coneClips * 0.12 - (attributes.speed || 5) * 0.015).toFixed(2)))
                  );
                  setShuttleTime(finalShuttle);
                  setDrillRunning(false);
                  setStage('POSITION');
                  setHudNote(`SHUTTLE TIME: ${finalShuttle.toFixed(2)}S! FINAL DRILL: ${position} SHOWCASE.`);
                } else {
                  s.targetIdx += 1;
                }
              }
            }

            // Draw player
            ctx.fillStyle = uniform.shirt;
            ctx.fillRect(s.px - 9, s.py - 9, 18, 18);
            ctx.strokeStyle = '#E8C14B';
            ctx.lineWidth = 2;
            ctx.strokeRect(s.px - 9, s.py - 9, 18, 18);
          } else if (stage === 'POSITION') {
            if (s.repCooldown > 0) s.repCooldown -= 1;

            if (posGroup === 'QB') {
              // Green target window
              ctx.fillStyle = 'rgba(74,222,128,0.32)';
              ctx.fillRect(205, 42, 90, 56);
              ctx.strokeStyle = '#4ADE80';
              ctx.lineWidth = 2;
              ctx.strokeRect(205, 42, 90, 56);
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 10px monospace';
              ctx.fillText('TARGET ZONE', 214, 34);

              if (drillRunning) {
                s.wrX += s.wrDir * (145 + s.rep * 25) * dt;
                if (s.wrX > 425) {
                  s.wrX = 425;
                  s.wrDir = -1;
                } else if (s.wrX < 75) {
                  s.wrX = 75;
                  s.wrDir = 1;
                }

                if (s.ballActive) {
                  s.ballY -= 290 * dt;
                  s.ballX += ((s.ballTargetX - s.ballX) * 4) * dt;
                  if (s.ballY <= 72) {
                    s.ballActive = false;
                    const dist = Math.abs(s.ballX - s.wrX);
                    const inZone = Math.abs(s.wrX - 250) <= 55;
                    const pts = Math.max(20, Math.round(100 - dist * 1.1 - (inZone ? 0 : 22)));
                    s.posPts += pts;
                    s.rep += 1;
                    retroAudio.play(pts >= 75 ? 'starrating' : 'click');
                    setHudNote(`PASS ${s.rep}/${s.totalReps}: ${pts >= 80 ? 'DIME!' : pts >= 55 ? 'COMPLETE!' : 'OFF TARGET'} (${pts}/100)`);
                    if (s.rep >= s.totalReps) {
                      setPosScore(Math.round(s.posPts / s.totalReps));
                      setDrillRunning(false);
                      setStage('SUMMARY');
                    }
                  }
                }
              }

              // Receiver sprite
              ctx.fillStyle = '#38BDF8';
              ctx.fillRect(s.wrX - 9, 62, 18, 18);
              ctx.strokeStyle = '#FFFFFF';
              ctx.strokeRect(s.wrX - 9, 62, 18, 18);
              // QB sprite
              ctx.fillStyle = uniform.shirt;
              ctx.fillRect(241, 192, 18, 18);
              ctx.strokeStyle = '#E8C14B';
              ctx.strokeRect(241, 192, 18, 18);
              // Ball
              if (s.ballActive) {
                ctx.fillStyle = '#92400E';
                ctx.fillRect(s.ballX - 5, s.ballY - 3, 10, 6);
              }
            } else if (posGroup === 'SKILL') {
              const laneYs = [58, 120, 182];
              laneYs.forEach((ly, idx) => {
                ctx.fillStyle = 'rgba(255,255,255,0.16)';
                ctx.fillRect(36, ly - 18, 428, 36);
                if (idx === s.catcherLane) {
                  ctx.strokeStyle = '#E8C14B';
                  ctx.lineWidth = 2;
                  ctx.strokeRect(56, ly - 16, 48, 32);
                }
              });

              if (drillRunning) {
                s.incomingProgress += (0.58 + s.rep * 0.08) * dt;
                if (s.incomingProgress >= 1) {
                  const caught = s.catcherLane === s.incomingLane;
                  const pts = caught ? 96 : 25;
                  s.posPts += pts;
                  s.rep += 1;
                  retroAudio.play(caught ? 'starrating' : 'error');
                  setHudNote(`CATCH ${s.rep}/${s.totalReps}: ${caught ? 'HAULED IN!' : 'WRONG LANE'} (${pts}/100)`);
                  if (s.rep >= s.totalReps) {
                    setPosScore(Math.round(s.posPts / s.totalReps));
                    setDrillRunning(false);
                    setStage('SUMMARY');
                  } else {
                    s.incomingProgress = 0;
                    s.incomingLane = Math.floor(Math.random() * 3);
                  }
                }
              }

              // Catcher sprite
              const cy = laneYs[s.catcherLane];
              ctx.fillStyle = uniform.shirt;
              ctx.fillRect(72, cy - 10, 20, 20);
              ctx.strokeStyle = '#FFFFFF';
              ctx.strokeRect(72, cy - 10, 20, 20);

              // Incoming ball
              const bx = 445 - s.incomingProgress * 365;
              const by = laneYs[s.incomingLane];
              ctx.fillStyle = '#D97706';
              ctx.fillRect(bx - 8, by - 5, 16, 10);
              ctx.strokeStyle = '#FFFFFF';
              ctx.strokeRect(bx - 8, by - 5, 16, 10);
            } else if (posGroup === 'KICK') {
              // Goalpost
              ctx.strokeStyle = '#E8C14B';
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.moveTo(210, 28);
              ctx.lineTo(210, 88);
              ctx.lineTo(290, 88);
              ctx.lineTo(290, 28);
              ctx.moveTo(250, 88);
              ctx.lineTo(250, 114);
              ctx.stroke();

              // Sweet spot zone
              ctx.fillStyle = 'rgba(74,222,128,0.28)';
              ctx.fillRect(228, 36, 44, 48);

              if (drillRunning && s.repCooldown <= 0) {
                s.kickAngle += s.kickDir * (88 + s.rep * 16) * dt;
                if (s.kickAngle > 38) {
                  s.kickAngle = 38;
                  s.kickDir = -1;
                } else if (s.kickAngle < -38) {
                  s.kickAngle = -38;
                  s.kickDir = 1;
                }
              }

              // Swinging kick arrow
              const rad = (s.kickAngle * Math.PI) / 180;
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.moveTo(250, 196);
              ctx.lineTo(250 + Math.sin(rad) * 90, 196 - Math.cos(rad) * 90);
              ctx.stroke();
              ctx.fillStyle = '#92400E';
              ctx.fillRect(245, 194, 10, 14);
            } else {
              // DEF / OL Reaction Drill
              const labels = ['LEFT GAP', 'CENTER SHED', 'RIGHT GAP'];
              const xs = [100, 250, 400];
              if (drillRunning && s.repCooldown <= 0) {
                s.defTimer -= (42 + s.rep * 6) * dt;
                if (s.defTimer <= 0) {
                  s.posPts += 15;
                  s.rep += 1;
                  retroAudio.play('error');
                  if (s.rep >= s.totalReps) {
                    setPosScore(Math.round(s.posPts / s.totalReps));
                    setDrillRunning(false);
                    setStage('SUMMARY');
                  } else {
                    s.defPromptIdx = Math.floor(Math.random() * 3);
                    s.defTimer = 100;
                  }
                }
              }

              xs.forEach((cx, idx) => {
                const isTarget = idx === s.defPromptIdx;
                ctx.fillStyle = isTarget ? '#E8C14B' : 'rgba(6,43,102,0.85)';
                ctx.fillRect(cx - 56, 74, 112, 64);
                ctx.strokeStyle = isTarget ? '#FFFFFF' : 'rgba(255,255,255,0.4)';
                ctx.lineWidth = 2;
                ctx.strokeRect(cx - 56, 74, 112, 64);
                ctx.fillStyle = isTarget ? '#000000' : '#FFFFFF';
                ctx.font = 'bold 10px monospace';
                ctx.fillText(labels[idx], cx - 34, 110);
              });

              // Reaction timer bar
              ctx.fillStyle = '#000000';
              ctx.fillRect(70, 185, 360, 16);
              ctx.fillStyle = s.defTimer > 45 ? '#4ADE80' : '#EF4444';
              ctx.fillRect(72, 187, Math.max(0, (356 * s.defTimer) / 100), 12);
            }
          }
        }
      }
      rafId = requestAnimationFrame(stepAndDraw);
    };

    rafId = requestAnimationFrame(stepAndDraw);
    return () => cancelAnimationFrame(rafId);
  }, [stage, drillRunning, attributes.speed, uniform.shirt, uniform.helmet, posGroup, position]);

  const finalForty = fortyTime ?? 4.65;
  const finalShuttle = shuttleTime ?? 4.22;
  const finalPosScore = posScore ?? 72;
  const fortyPts = Math.max(30, Math.min(100, Math.round(((4.95 - finalForty) / 0.7) * 100)));
  const shuttlePts = Math.max(30, Math.min(100, Math.round(((4.62 - finalShuttle) / 0.75) * 100)));
  const overallCombineScore = Math.max(
    35,
    Math.min(100, Math.round(fortyPts * 0.3 + shuttlePts * 0.3 + finalPosScore * 0.4))
  );

  return (
    <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-5 flex flex-col gap-4 select-none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/30 pb-3">
        <div>
          <div className="text-[10px] text-[#E8C14B]">
            INDIANAPOLIS · PRO SCOUTING COMBINE SHOWCASE
          </div>
          <h1 className="text-base sm:text-xl text-white rb-shadow mt-1">
            {playerFirstName.toUpperCase()} {playerLastName.toUpperCase()} ({position})
          </h1>
        </div>
        <div className="flex items-center gap-1.5 text-[8px]">
          {(
            [
              { id: 'FORTY', label: '1. 40-YD DASH' },
              { id: 'AGILITY', label: '2. 3-CONE' },
              { id: 'POSITION', label: `3. ${position} DRILL` },
            ] as const
          ).map((tab) => (
            <span
              key={tab.id}
              className={`px-2 py-1 border ${
                stage === tab.id
                  ? 'bg-[#E8C14B] text-black border-white'
                  : 'bg-[#062B66] text-white/75 border-white/40'
              }`}
            >
              {tab.label}
            </span>
          ))}
        </div>
      </div>

      <div className="border-2 border-[#38BDF8] bg-[#041E47] px-3 py-2 text-[9px] text-[#E8C14B]">
        {hudNote}
      </div>

      {stage !== 'SUMMARY' ? (
        <div className="flex flex-col items-center gap-3">
          <canvas
            ref={canvasRef}
            width={500}
            height={240}
            className="w-full max-w-[540px] border-2 border-white bg-[#1E7A34] shadow-[3px_3px_0_#000]"
          />

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!drillRunning ? (
              <button
                type="button"
                onClick={startCurrentDrill}
                className="rb-pixel-btn bg-[#39B44A] text-white px-6 py-3 text-[10px]"
              >
                START {stage === 'FORTY' ? '40-YARD DASH' : stage === 'AGILITY' ? '3-CONE SHUTTLE' : `${position} DRILL`} ▶
              </button>
            ) : stage === 'FORTY' ? (
              <button
                type="button"
                onClick={handleFortyStride}
                className="rb-pixel-btn bg-[#E8C14B] text-black px-7 py-3 text-[10px]"
                style={{ textShadow: 'none' }}
              >
                STRIDE BOOST (SPACE)
              </button>
            ) : stage === 'AGILITY' ? (
              <div className="flex items-center gap-2">
                {(
                  [
                    { label: 'LEFT', key: 'ArrowLeft' },
                    { label: 'UP', key: 'ArrowUp' },
                    { label: 'DOWN', key: 'ArrowDown' },
                    { label: 'RIGHT', key: 'ArrowRight' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    onMouseDown={() => {
                      simRef.current.keys[btn.key] = true;
                    }}
                    onMouseUp={() => {
                      simRef.current.keys[btn.key] = false;
                    }}
                    onMouseLeave={() => {
                      simRef.current.keys[btn.key] = false;
                    }}
                    onTouchStart={() => {
                      simRef.current.keys[btn.key] = true;
                    }}
                    onTouchEnd={() => {
                      simRef.current.keys[btn.key] = false;
                    }}
                    className="rb-pixel-btn bg-[#2855FF] text-white px-3.5 py-2 text-[9px]"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            ) : posGroup === 'QB' || posGroup === 'KICK' ? (
              <button
                type="button"
                onClick={() => handlePositionAction()}
                className="rb-pixel-btn bg-[#E8C14B] text-black px-7 py-3 text-[10px]"
                style={{ textShadow: 'none' }}
              >
                {posGroup === 'QB' ? 'THROW PASS (SPACE)' : 'KICK BALL (SPACE)'}
              </button>
            ) : posGroup === 'SKILL' ? (
              <div className="flex items-center gap-2">
                {(['TOP LANE', 'MID LANE', 'BOTTOM LANE'] as const).map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => handlePositionAction(idx)}
                    className="rb-pixel-btn bg-[#2855FF] text-white px-4 py-2.5 text-[9px]"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {(['LEFT GAP', 'CENTER SHED', 'RIGHT GAP'] as const).map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => handlePositionAction(idx)}
                    className="rb-pixel-btn bg-[#2855FF] text-white px-4 py-2.5 text-[9px]"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="border-2 border-white bg-[#041E47] p-3">
              <div className="text-[8px] text-white/75">40-YARD DASH</div>
              <div className="text-base text-[#4ADE80] mt-1 tabular-nums">{finalForty.toFixed(2)}S</div>
            </div>
            <div className="border-2 border-white bg-[#041E47] p-3">
              <div className="text-[8px] text-white/75">3-CONE SHUTTLE</div>
              <div className="text-base text-[#38BDF8] mt-1 tabular-nums">{finalShuttle.toFixed(2)}S</div>
            </div>
            <div className="border-2 border-white bg-[#041E47] p-3">
              <div className="text-[8px] text-white/75">{position} DRILL GRADE</div>
              <div className="text-base text-[#E8C14B] mt-1 tabular-nums">{finalPosScore}/100</div>
            </div>
            <div className="border-2 border-[#E8C14B] bg-[#041E47] p-3">
              <div className="text-[8px] text-[#E8C14B]">COMBINE GRADE</div>
              <div className="text-base text-white mt-1 tabular-nums">{overallCombineScore}/100</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              retroAudio.play('starrating');
              onComplete({
                fortyTime: finalForty,
                shuttleTime: finalShuttle,
                positionDrillScore: finalPosScore,
                overallCombineScore,
              });
            }}
            className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-3.5 text-xs"
            style={{ textShadow: 'none' }}
          >
            SUBMIT COMBINE RESULTS &amp; ENTER NFL DRAFT ▶
          </button>
        </div>
      )}
    </div>
  );
};
