import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CustomDefensivePlay,
  CustomOffensivePlay,
  CustomPlaybookState,
  DefenseBlitzerId,
  DefenseCoverageShell,
  OffensiveFormation,
  PlaybookPlayerAssignment,
  PlaybookRoleSlot,
  RouteWaypoint,
  TrickPlayType,
} from '../../types/career';
import {
  autoFixFormationLegality,
  buildFormationTemplate,
  clearAllRoutesTemplate,
  DEFENSIVE_SHELL_OPTIONS,
  DEPRECATED_STOCK_PLAY_IDS,
  getDefaultCustomPlaybook,
  OFFENSIVE_FORMATIONS,
  validateOffensivePlayLegality,
} from '../../engine/playbookEngine';
import { WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface PlaybookViewProps {
  playbook?: CustomPlaybookState;
  onUpdatePlaybook: (next: CustomPlaybookState) => void;
  onSelectOffensePlay?: (play: CustomOffensivePlay) => void;
  onSelectDefensePlay?: (play: CustomDefensivePlay) => void;
  onClose?: () => void;
  embedded?: boolean;
  isDefenseActive?: boolean;
}

const EDITABLE_SLOTS: PlaybookRoleSlot[] = ['WR1', 'WR2', 'TE', 'RB', 'FB_WR3', 'LT', 'LG', 'C', 'RG', 'RT'];
const MOTION_SLOTS: Array<'WR1' | 'WR2' | 'TE' | 'RB'> = ['WR1', 'WR2', 'TE', 'RB'];
const BLITZER_OPTIONS: DefenseBlitzerId[] = ['LB1', 'LB2', 'CB1', 'CB2', 'S1', 'S2'];
const TRICK_PLAY_OPTIONS: Array<{ id: 'NONE' | TrickPlayType; label: string }> = [
  { id: 'NONE', label: 'STANDARD' },
  { id: 'FLEA_FLICKER', label: 'FLEA FLICKER' },
  { id: 'HALFBACK_PASS', label: 'HB PASS' },
  { id: 'DOUBLE_REVERSE_PASS', label: 'DBL REV PASS' },
  { id: 'HOOK_AND_LADDER', label: 'HOOK & LADDER' },
];

function MiniPlayDiagram({ play }: { play: CustomOffensivePlay }) {
  const toSvgX = (yYds: number) => 100 + yYds * 3.8;
  const toSvgY = (xYds: number) => 84 - xYds * 3.4;
  const losY = toSvgY(0);

  return (
    <svg
      viewBox="0 0 200 110"
      className="w-full h-24 bg-[#14532D] border border-white/50 pixelated"
      aria-hidden="true"
    >
      <line x1="0" y1={losY} x2="200" y2={losY} stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="4 2" />
      <line x1="0" y1={toSvgY(8)} x2="200" y2={toSvgY(8)} stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1" />
      <line x1="0" y1={toSvgY(16)} x2="200" y2={toSvgY(16)} stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1" />

      {play.players.map((p) => {
        const sx = toSvgX(p.yOffYds);
        const sy = toSvgY(p.xOffYds);
        if (p.assignment === 'PASS_ROUTE' && p.routeWaypoints.length > 0) {
          const pts = [`${sx},${sy}`];
          p.routeWaypoints.forEach((wp) => {
            pts.push(`${toSvgX(p.yOffYds + wp.dy)},${toSvgY(p.xOffYds + wp.dx)}`);
          });
          const last = p.routeWaypoints[p.routeWaypoints.length - 1];
          const lx = toSvgX(p.yOffYds + last.dy);
          const ly = toSvgY(p.xOffYds + last.dx);
          const stroke = p.primaryTarget ? '#EF4444' : play.isTrick ? '#38BDF8' : '#E8C14B';
          return (
            <g key={`rt_${p.slot}`}>
              <polyline
                points={pts.join(' ')}
                fill="none"
                stroke={stroke}
                strokeWidth={p.primaryTarget ? '2.4' : '1.8'}
              />
              <circle cx={lx} cy={ly} r="2.2" fill={stroke} />
            </g>
          );
        }
        if (p.assignment === 'RUN_CARRY' && p.routeWaypoints.length > 0) {
          const pts = [`${sx},${sy}`];
          p.routeWaypoints.forEach((wp) => {
            pts.push(`${toSvgX(p.yOffYds + wp.dy)},${toSvgY(p.xOffYds + wp.dx)}`);
          });
          return (
            <polyline
              key={`run_${p.slot}`}
              points={pts.join(' ')}
              fill="none"
              stroke="#4ADE80"
              strokeWidth="2.2"
              strokeDasharray="3 2"
            />
          );
        }
        return null;
      })}

      {play.players.map((p) => {
        const cx = toSvgX(p.yOffYds);
        const cy = toSvgY(p.xOffYds);
        const fill =
          p.slot === 'QB'
            ? '#38BDF8'
            : p.primaryTarget
              ? '#EF4444'
              : p.eligible
                ? '#E8C14B'
                : '#FFFFFF';
        return (
          <g key={`pl_${p.slot}`}>
            <circle cx={cx} cy={cy} r="3.4" fill={fill} stroke="#000000" strokeWidth="1" />
          </g>
        );
      })}
    </svg>
  );
}

export const PlaybookView: React.FC<PlaybookViewProps> = ({
  playbook,
  onUpdatePlaybook,
  onSelectOffensePlay,
  onSelectDefensePlay,
  onClose,
  embedded = false,
  isDefenseActive = false,
}) => {
  const safeBook = useMemo<CustomPlaybookState>(() => {
    const def = getDefaultCustomPlaybook();
    if (!playbook) return def;
    const keptExisting = (playbook.offensive ?? []).filter(
      (p) => !p.isStock || !DEPRECATED_STOCK_PLAY_IDS.has(p.id)
    );
    const existingIds = new Set(keptExisting.map((p) => p.id));
    const missingStock = def.offensive.filter((p) => !existingIds.has(p.id));
    const mergedOff = keptExisting.length
      ? [...keptExisting, ...missingStock]
      : def.offensive;
    const resolvedActiveOff =
      playbook.activeOffenseId && mergedOff.some((p) => p.id === playbook.activeOffenseId)
        ? playbook.activeOffenseId
        : mergedOff[0].id;
    return {
      offensive: mergedOff,
      defensive: playbook.defensive?.length ? playbook.defensive : def.defensive,
      activeOffenseId: resolvedActiveOff,
      activeDefenseId: playbook.activeDefenseId || def.defensive[0].id,
    };
  }, [playbook]);

  const allowedTabs = useMemo<Array<'OFFENSE' | 'DEFENSE' | 'DESIGNER'>>(() => {
    if (!embedded) return ['OFFENSE', 'DEFENSE', 'DESIGNER'];
    return isDefenseActive ? ['DEFENSE'] : ['OFFENSE', 'DESIGNER'];
  }, [embedded, isDefenseActive]);

  const [subTab, setSubTab] = useState<'OFFENSE' | 'DEFENSE' | 'DESIGNER'>(
    isDefenseActive ? 'DEFENSE' : 'OFFENSE'
  );
  const [offFilter, setOffFilter] = useState<'ALL' | 'PASS' | 'RUN' | 'TRICK'>('ALL');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!allowedTabs.includes(subTab)) {
      setSubTab(allowedTabs[0]);
    }
  }, [allowedTabs, subTab]);

  // Designer state
  const [draftName, setDraftName] = useState('CUSTOM SLANT FLOOD');
  const [draftFormation, setDraftFormation] = useState<OffensiveFormation>('SHOTGUN_SPREAD');
  const [draftPlayType, setDraftPlayType] = useState<'PASS' | 'RUN'>('PASS');
  const [draftTrickType, setDraftTrickType] = useState<'NONE' | TrickPlayType>('NONE');
  const [draftPlayers, setDraftPlayers] = useState<PlaybookPlayerAssignment[]>(() =>
    buildFormationTemplate('SHOTGUN_SPREAD')
  );
  const [draftMotionRole, setDraftMotionRole] = useState<'NONE' | 'WR1' | 'WR2' | 'TE' | 'RB'>('NONE');
  const [draftMotionOffsetYds, setDraftMotionOffsetYds] = useState<number>(0);
  const [selectedSlot, setSelectedSlot] = useState<PlaybookRoleSlot>('WR1');
  const isDraggingRouteRef = useRef(false);

  // Defense designer quick state
  const [defDraftName, setDefDraftName] = useState('CUSTOM NICKEL PRESSURE');
  const [defDraftShell, setDefDraftShell] = useState<DefenseCoverageShell>('COVER_2_ZONE');
  const [defDraftBlitzers, setDefDraftBlitzers] = useState<DefenseBlitzerId[]>(['LB1']);
  const [defDraftShade, setDefDraftShade] = useState<CustomDefensivePlay['safetyShade']>('BALANCED');
  const [defDraftPress, setDefDraftPress] = useState(false);

  const legality = useMemo(
    () => validateOffensivePlayLegality({ players: draftPlayers, playType: draftPlayType }),
    [draftPlayers, draftPlayType]
  );

  const selectedPlayer = draftPlayers.find((p) => p.slot === selectedSlot) ?? draftPlayers[0];

  const handleLoadFormation = (form: OffensiveFormation) => {
    retroAudio.play('click');
    setDraftFormation(form);
    setDraftPlayType(form === 'I_FORM' ? 'RUN' : 'PASS');
    setDraftTrickType('NONE');
    setDraftPlayers(buildFormationTemplate(form));
    setDraftMotionRole('NONE');
    setDraftMotionOffsetYds(0);
    setSelectedSlot('WR1');
  };

  const handleStartFromScratch = () => {
    retroAudio.play('click');
    setDraftName('CUSTOM SCRATCH PLAY');
    setDraftPlayType('PASS');
    setDraftTrickType('NONE');
    setDraftMotionRole('NONE');
    setDraftMotionOffsetYds(0);
    setDraftPlayers(clearAllRoutesTemplate(draftFormation));
    setSelectedSlot('WR1');
    setNotice('CLEARED ALL ROUTES — CLICK OR DRAG ON FIELD TO DRAW ROUTES!');
  };

  const updateSelectedPlayer = (updater: (p: PlaybookPlayerAssignment) => PlaybookPlayerAssignment) => {
    setDraftPlayers((prev) => prev.map((p) => (p.slot === selectedSlot ? updater(p) : p)));
  };

  const handleSetMotionRole = (role: 'NONE' | 'WR1' | 'WR2' | 'TE' | 'RB') => {
    retroAudio.play('click');
    setDraftMotionRole(role);
    if (role === 'NONE') {
      setDraftMotionOffsetYds(0);
      setDraftPlayers((prev) => prev.map((p) => ({ ...p, motionOffsetYds: 0 })));
      return;
    }
    const targetP = draftPlayers.find((p) => p.slot === role);
    const defaultOff = targetP ? (targetP.yOffYds < 0 ? 12 : -12) : 12;
    const chosenOff =
      role === draftMotionRole && Math.abs(draftMotionOffsetYds) > 0
        ? draftMotionOffsetYds
        : defaultOff;
    setDraftMotionOffsetYds(chosenOff);
    setDraftPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        motionOffsetYds: p.slot === role ? chosenOff : 0,
      }))
    );
  };

  const handleSetMotionOffset = (nextOffYds: number) => {
    if (draftMotionRole === 'NONE') return;
    retroAudio.play('click');
    const clamped = Math.max(-16, Math.min(16, Math.round(nextOffYds)));
    setDraftMotionOffsetYds(clamped);
    setDraftPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        motionOffsetYds: p.slot === draftMotionRole ? clamped : 0,
      }))
    );
  };

  const computeSnappedWaypoint = (
    svg: SVGSVGElement,
    clientX: number,
    clientY: number,
    player: PlaybookPlayerAssignment
  ): RouteWaypoint | null => {
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const relX = ((clientX - rect.left) / rect.width) * 320;
    const relY = ((clientY - rect.top) / rect.height) * 200;
    const clampedLat = Math.max(-16, Math.min(16, (relX - 160) / 5.8));
    const clampedDepth = Math.max(-3, Math.min(16, (150 - relY) / 6.5));
    const fieldLatY = Math.round(clampedLat * 2) / 2;
    const fieldDepthX = Math.round(clampedDepth * 2) / 2;
    return {
      dx: Math.max(-4, Math.min(16, Math.round((fieldDepthX - player.xOffYds) * 2) / 2)),
      dy: Math.round((fieldLatY - player.yOffYds) * 2) / 2,
    };
  };

  const appendWaypointIfFar = (wp: RouteWaypoint, isDragMove: boolean) => {
    if (!selectedPlayer || selectedPlayer.slot === 'QB') return;
    setDraftPlayers((prev) => {
      const hasAnyPrimary = prev.some((pl) => pl.eligible && pl.primaryTarget);
      return prev.map((p) => {
        if (p.slot !== selectedSlot) return p;
        const nextAssign =
          draftPlayType === 'RUN' && p.slot === 'RB' ? ('RUN_CARRY' as const) : ('PASS_ROUTE' as const);
        const makePrimary = !hasAnyPrimary && p.eligible && nextAssign === 'PASS_ROUTE' ? true : p.primaryTarget;
        const prevWps = p.routeWaypoints ?? [];
        if (isDragMove && prevWps.length > 0) {
          const prevAnchor = prevWps.length >= 2 ? prevWps[prevWps.length - 2] : { dx: 0, dy: 0 };
          const distFromLast = Math.hypot(wp.dx - prevAnchor.dx, wp.dy - prevAnchor.dy);
          if (prevWps.length < 3 && distFromLast >= 4.5) {
            return {
              ...p,
              assignment: nextAssign,
              primaryTarget: makePrimary,
              routeWaypoints: [...prevWps, wp].slice(-3),
            };
          }
          const replaced = [...prevWps];
          replaced[replaced.length - 1] = wp;
          return {
            ...p,
            assignment: nextAssign,
            primaryTarget: makePrimary,
            routeWaypoints: replaced,
          };
        }
        const nextWps: RouteWaypoint[] = [...prevWps, wp].slice(-3);
        return {
          ...p,
          assignment: nextAssign,
          primaryTarget: makePrimary,
          routeWaypoints: nextWps,
        };
      });
    });
  };

  const handleFieldPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!selectedPlayer || selectedPlayer.slot === 'QB') return;
    const wp = computeSnappedWaypoint(e.currentTarget, e.clientX, e.clientY, selectedPlayer);
    if (!wp) return;
    isDraggingRouteRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    retroAudio.play('click');
    appendWaypointIfFar(wp, false);
  };

  const handleFieldPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingRouteRef.current || !selectedPlayer || selectedPlayer.slot === 'QB') return;
    const wp = computeSnappedWaypoint(e.currentTarget, e.clientX, e.clientY, selectedPlayer);
    if (!wp) return;
    appendWaypointIfFar(wp, true);
  };

  const handleFieldPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingRouteRef.current) return;
    isDraggingRouteRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
  };

  const handleSaveCustomOffense = () => {
    let playersToSave: PlaybookPlayerAssignment[] = JSON.parse(JSON.stringify(draftPlayers));
    const check = validateOffensivePlayLegality({ players: playersToSave, playType: draftPlayType });
    if (!check.valid) {
      playersToSave = autoFixFormationLegality(playersToSave);
      const recheck = validateOffensivePlayLegality({ players: playersToSave, playType: draftPlayType });
      if (!recheck.valid) {
        retroAudio.play('error');
        setNotice('FIX ILLEGAL FORMATION ERRORS BEFORE SAVING!');
        return;
      }
      setDraftPlayers(playersToSave);
    }

    // Ensure at least one eligible route runner is marked primary & has a route if saving a pass play from scratch
    if (draftPlayType === 'PASS') {
      const hasAnyRoute = playersToSave.some(
        (p) => p.eligible && p.assignment === 'PASS_ROUTE' && (p.routeWaypoints?.length ?? 0) > 0
      );
      if (!hasAnyRoute) {
        const wr1Idx = playersToSave.findIndex((p) => p.slot === 'WR1');
        if (wr1Idx >= 0) {
          playersToSave[wr1Idx] = {
            ...playersToSave[wr1Idx],
            assignment: 'PASS_ROUTE',
            primaryTarget: true,
            routeWaypoints: [{ dx: 6, dy: 0 }, { dx: 9, dy: 4 }],
          };
        }
      } else if (!playersToSave.some((p) => p.eligible && p.primaryTarget)) {
        const firstRouteIdx = playersToSave.findIndex(
          (p) => p.eligible && p.assignment === 'PASS_ROUTE' && (p.routeWaypoints?.length ?? 0) > 0
        );
        const fallbackIdx = firstRouteIdx >= 0 ? firstRouteIdx : playersToSave.findIndex((p) => p.slot === 'WR1');
        if (fallbackIdx >= 0) {
          playersToSave[fallbackIdx] = { ...playersToSave[fallbackIdx], primaryTarget: true };
        }
      }
    }

    retroAudio.play('success');
    const cleanName = draftName.trim().toUpperCase() || 'CUSTOM PLAY';
    const newPlay: CustomOffensivePlay = {
      id: `cust_off_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: cleanName.slice(0, 28),
      formation: draftFormation,
      playType: draftPlayType,
      createdAt: Date.now(),
      isStock: false,
      isTrick: draftTrickType !== 'NONE',
      trickType: draftTrickType !== 'NONE' ? draftTrickType : undefined,
      motionRole: draftMotionRole === 'NONE' ? undefined : draftMotionRole,
      players: playersToSave,
    };
    const nextBook: CustomPlaybookState = {
      ...safeBook,
      offensive: [newPlay, ...safeBook.offensive],
      activeOffenseId: newPlay.id,
    };
    onUpdatePlaybook(nextBook);
    onSelectOffensePlay?.(newPlay);
    setOffFilter('ALL');
    setNotice(`SAVED & ACTIVATED "${newPlay.name}" IN PLAYBOOK!`);
    setSubTab('OFFENSE');
  };

  const handleSaveCustomDefense = () => {
    retroAudio.play('success');
    const cleanName = defDraftName.trim().toUpperCase() || 'CUSTOM DEFENSE';
    const newDef: CustomDefensivePlay = {
      id: `cust_def_${Date.now()}`,
      name: cleanName.slice(0, 28),
      shell: defDraftShell,
      blitzers: [...defDraftBlitzers],
      safetyShade: defDraftShade,
      pressCbs: defDraftPress,
      isStock: false,
    };
    const nextBook: CustomPlaybookState = {
      ...safeBook,
      defensive: [newDef, ...safeBook.defensive],
      activeDefenseId: newDef.id,
    };
    onUpdatePlaybook(nextBook);
    onSelectDefensePlay?.(newDef);
    setNotice(`SAVED DEFENSIVE CALL "${newDef.name}"!`);
  };

  const handleSelectOffense = (play: CustomOffensivePlay) => {
    retroAudio.play('click');
    onUpdatePlaybook({ ...safeBook, activeOffenseId: play.id });
    onSelectOffensePlay?.(play);
    setNotice(`ACTIVE OFFENSE PLAY: ${play.name}`);
  };

  const handleSelectDefense = (play: CustomDefensivePlay) => {
    retroAudio.play('click');
    onUpdatePlaybook({ ...safeBook, activeDefenseId: play.id });
    onSelectDefensePlay?.(play);
    setNotice(`ACTIVE DEFENSE CALL: ${play.name}`);
  };

  const handleEditCopy = (play: CustomOffensivePlay) => {
    retroAudio.play('click');
    const clonedPlayers: PlaybookPlayerAssignment[] = JSON.parse(JSON.stringify(play.players));
    const motPl = clonedPlayers.find((p) => Math.abs(p.motionOffsetYds ?? 0) > 0.1);
    setDraftName(`${play.name.slice(0, 20)} V2`);
    setDraftFormation(play.formation);
    setDraftPlayType(play.playType);
    setDraftTrickType(play.trickType ?? 'NONE');
    setDraftPlayers(clonedPlayers);
    setDraftMotionRole(play.motionRole ?? 'NONE');
    setDraftMotionOffsetYds(motPl?.motionOffsetYds ?? 0);
    setSelectedSlot('WR1');
    setSubTab('DESIGNER');
  };

  const handleDeleteCustomOffense = (id: string) => {
    retroAudio.play('click');
    const remaining = safeBook.offensive.filter((p) => p.id !== id);
    const fallback = remaining[0] ?? getDefaultCustomPlaybook().offensive[0];
    onUpdatePlaybook({
      ...safeBook,
      offensive: remaining.length ? remaining : getDefaultCustomPlaybook().offensive,
      activeOffenseId: safeBook.activeOffenseId === id ? fallback.id : safeBook.activeOffenseId,
    });
  };

  const filteredOffense = useMemo(() => {
    return safeBook.offensive.filter((p) => {
      if (offFilter === 'PASS') return p.playType === 'PASS' && !p.isTrick;
      if (offFilter === 'RUN') return p.playType === 'RUN' && !p.isTrick;
      if (offFilter === 'TRICK') return Boolean(p.isTrick);
      return true;
    });
  }, [offFilter, safeBook.offensive]);

  return (
    <div
      className={`w-full flex flex-col gap-3 select-none ${
        embedded ? 'p-3 bg-[#062B66] text-white' : 'flex-1 p-3 sm:p-5 text-white max-w-6xl mx-auto'
      }`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/40 pb-2">
        <div>
          <div className="text-xs sm:text-sm text-[#E8C14B] rb-shadow">
            {embedded
              ? isDefenseActive
                ? 'DEFENSIVE PLAYBOOK & COVERAGE'
                : 'OFFENSIVE PLAYBOOK & ROUTE DESIGNER'
              : 'TEAM PLAYBOOK & ROUTE DESIGNER'}
          </div>
          <div className="text-[7px] text-white/75 mt-0.5">
            {embedded && isDefenseActive
              ? 'SIDE-LOCKED TO DEFENSE · SET SHELL, BLITZERS & LEVERAGE'
              : 'CALL PLAYS OR DRAW ROUTES BEFORE SNAP · M KEY FOR PRE-SNAP MOTION'}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {allowedTabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setSubTab(t);
              }}
              className={`rb-pixel-btn px-2.5 py-1.5 text-[8px] ${
                subTab === t ? 'bg-[#E8C14B] text-black' : 'bg-[#2855FF] text-white'
              }`}
              style={subTab === t ? { textShadow: 'none' } : undefined}
            >
              {t === 'DESIGNER' ? 'DRAW ROUTE' : t}
            </button>
          ))}
          {onClose && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onClose();
              }}
              className="rb-pixel-btn bg-[#C82323] text-white px-2.5 py-1.5 text-[8px]"
            >
              {embedded ? 'CLOSE' : '◀ BACK'}
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="border-2 border-[#4ADE80] bg-[#14532D] px-3 py-1.5 text-[8px] text-white flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-[#E8C14B] ml-2">
            OK
          </button>
        </div>
      )}

      {/* TAB 1: OFFENSE PLAYS */}
      {subTab === 'OFFENSE' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {([
                { id: 'ALL', label: `ALL (${safeBook.offensive.length})` },
                { id: 'PASS', label: 'PASS' },
                { id: 'RUN', label: 'RUN' },
                { id: 'TRICK', label: 'TRICK PLAYS' },
              ] as const).map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setOffFilter(flt.id);
                  }}
                  className={`px-2.5 py-1 border-2 text-[7px] cursor-pointer ${
                    offFilter === flt.id
                      ? flt.id === 'TRICK'
                        ? 'bg-[#38BDF8] text-black border-white'
                        : 'bg-[#E8C14B] text-black border-white'
                      : 'bg-[#041D48] text-white border-white/40'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                handleStartFromScratch();
                setSubTab('DESIGNER');
              }}
              className="rb-pixel-btn bg-[#2855FF] text-white px-2.5 py-1 text-[7px]"
            >
              + NEW SCRATCH PLAY
            </button>
          </div>

          <div
            className={`grid gap-3 ${
              embedded
                ? 'grid-cols-1 sm:grid-cols-2 max-h-[340px] overflow-y-auto pr-1'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {filteredOffense.map((play) => {
              const active = play.id === safeBook.activeOffenseId;
              return (
                <div
                  key={play.id}
                  className={`border-2 p-2.5 flex flex-col justify-between gap-2 shadow-[3px_3px_0_#000] ${
                    active ? 'border-[#E8C14B] bg-[#0B3B8C]' : 'border-white/70 bg-[#062B66]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[9px] text-[#E8C14B] truncate">{play.name}</span>
                        {play.isTrick && (
                          <span className="px-1.5 py-0.5 bg-[#38BDF8] text-black text-[6px] font-bold border border-white">
                            TRICK
                          </span>
                        )}
                        {play.motionRole && (
                          <span className="px-1.5 py-0.5 bg-[#92400E] text-[#E8C14B] text-[6px] border border-white/70">
                            MOT:{play.motionRole}
                          </span>
                        )}
                      </div>
                      <div className="text-[7px] text-white/75 mt-0.5">
                        {play.formation.replace(/_/g, ' ')} · {play.playType}
                        {play.isStock ? '' : ' · CUSTOM'}
                      </div>
                    </div>
                    {active && (
                      <span className="px-1.5 py-0.5 bg-[#39B44A] text-white text-[6px] border border-white shrink-0">
                        CALLED
                      </span>
                    )}
                  </div>

                  <MiniPlayDiagram play={play} />

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleSelectOffense(play)}
                      className={`rb-pixel-btn flex-1 py-1.5 text-[8px] ${
                        active ? 'bg-[#39B44A] text-white' : 'bg-[#E8C14B] text-black'
                      }`}
                      style={!active ? { textShadow: 'none' } : undefined}
                    >
                      {active ? 'ACTIVE PLAY ✓' : 'CALL PLAY'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditCopy(play)}
                      className="rb-pixel-btn bg-[#2855FF] text-white px-2 py-1.5 text-[7px]"
                    >
                      EDIT
                    </button>
                    {!play.isStock && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomOffense(play.id)}
                        className="rb-pixel-btn bg-[#C82323] text-white px-2 py-1.5 text-[7px]"
                      >
                        DEL
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: DEFENSE PLAYS */}
      {subTab === 'DEFENSE' && (
        <div className="space-y-3">
          <div className={`grid gap-2.5 ${embedded ? 'grid-cols-1 sm:grid-cols-2 max-h-[260px] overflow-y-auto pr-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
            {safeBook.defensive.map((defPlay) => {
              const active = defPlay.id === safeBook.activeDefenseId;
              const shellMeta = DEFENSIVE_SHELL_OPTIONS.find((s) => s.id === defPlay.shell);
              return (
                <div
                  key={defPlay.id}
                  className={`border-2 p-3 flex flex-col justify-between gap-2 shadow-[3px_3px_0_#000] ${
                    active ? 'border-[#E8C14B] bg-[#0B3B8C]' : 'border-white/70 bg-[#062B66]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] text-[#E8C14B] truncate">{defPlay.name}</span>
                      {active && (
                        <span className="px-1.5 py-0.5 bg-[#39B44A] text-white text-[6px] border border-white">
                          CALLED
                        </span>
                      )}
                    </div>
                    <div className="text-[7px] text-[#38BDF8] mt-1">
                      {shellMeta?.label ?? defPlay.shell} · SHADE: {defPlay.safetyShade}
                    </div>
                    <div className="text-[7px] text-white/80 mt-0.5">
                      BLITZ: {defPlay.blitzers.length ? defPlay.blitzers.join(', ') : '4-MAN RUSH'} ·{' '}
                      {defPlay.pressCbs ? 'PRESS CB' : 'OFF COVERAGE'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectDefense(defPlay)}
                    className={`rb-pixel-btn w-full py-1.5 text-[8px] ${
                      active ? 'bg-[#39B44A] text-white' : 'bg-[#E8C14B] text-black'
                    }`}
                    style={!active ? { textShadow: 'none' } : undefined}
                  >
                    {active ? 'ACTIVE DEFENSE ✓' : 'CALL DEFENSE'}
                  </button>
                </div>
              );
            })}
          </div>

          {!embedded && (
            <WireBox title="CUSTOM DEFENSIVE CALL BUILDER">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[8px]">
                <div className="space-y-2">
                  <label className="block text-white/80">CALL NAME</label>
                  <input
                    type="text"
                    maxLength={26}
                    value={defDraftName}
                    onChange={(e) => setDefDraftName(e.target.value)}
                    className="w-full bg-[#062B66] border-2 border-white px-2 py-1.5 text-[8px] text-white"
                  />
                  <label className="block text-white/80 pt-1">COVERAGE SHELL</label>
                  <select
                    value={defDraftShell}
                    onChange={(e) => setDefDraftShell(e.target.value as DefenseCoverageShell)}
                    className="w-full bg-[#062B66] border-2 border-white px-2 py-1.5 text-[8px] text-[#E8C14B]"
                  >
                    {DEFENSIVE_SHELL_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="text-white/80">ASSIGN BLITZERS</div>
                  <div className="flex flex-wrap gap-1.5">
                    {BLITZER_OPTIONS.map((b) => {
                      const on = defDraftBlitzers.includes(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() =>
                            setDefDraftBlitzers((prev) =>
                              on ? prev.filter((x) => x !== b) : [...prev, b]
                            )
                          }
                          className={`px-2 py-1 border-2 text-[7px] cursor-pointer ${
                            on ? 'bg-[#EF4444] text-white border-white' : 'bg-[#062B66] text-white/80 border-white/40'
                          }`}
                        >
                          {b}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDefDraftPress((v) => !v)}
                      className={`px-2.5 py-1 border-2 text-[7px] cursor-pointer ${
                        defDraftPress ? 'bg-[#E8C14B] text-black border-white' : 'bg-[#062B66] text-white border-white/40'
                      }`}
                    >
                      PRESS CBS: {defDraftPress ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <div className="space-y-2 flex flex-col justify-between">
                  <div>
                    <div className="text-white/80 mb-1">SAFETY SHADING</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['BALANCED', 'LEFT', 'RIGHT', 'DEEP'] as const).map((sh) => (
                        <button
                          key={sh}
                          type="button"
                          onClick={() => setDefDraftShade(sh)}
                          className={`py-1 border-2 text-[7px] cursor-pointer ${
                            defDraftShade === sh
                              ? 'bg-[#E8C14B] text-black border-white'
                              : 'bg-[#062B66] text-white border-white/40'
                          }`}
                        >
                          {sh}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveCustomDefense}
                    className="rb-pixel-btn bg-[#39B44A] text-white py-2 text-[9px] w-full"
                  >
                    SAVE DEFENSIVE CALL
                  </button>
                </div>
              </div>
            </WireBox>
          )}
        </div>
      )}

      {/* TAB 3: CUSTOM OFFENSIVE ROUTE DESIGNER */}
      {subTab === 'DESIGNER' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Left: Interactive Grid */}
          <div className="lg:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#062B66] border-2 border-white px-3 py-2">
              <div className="text-[8px]">
                <span className="text-[#E8C14B]">CLICK OR DRAG</span> TO DRAW ROUTE FOR{' '}
                <span className="text-[#38BDF8]">{selectedPlayer?.label}</span> (MAX 3 CUTS)
              </div>
              <div
                className={`px-2 py-0.5 border text-[7px] font-bold ${
                  legality.valid
                    ? 'bg-[#14532D] border-[#4ADE80] text-[#4ADE80]'
                    : 'bg-[#7F1D1D] border-[#EF4444] text-white'
                }`}
              >
                {legality.valid
                  ? `LEGAL · ${legality.onLosCount} ON LOS`
                  : `ILLEGAL FORMATION (${legality.onLosCount}/7 ON LOS)`}
              </div>
            </div>

            <svg
              viewBox="0 0 320 200"
              onPointerDown={handleFieldPointerDown}
              onPointerMove={handleFieldPointerMove}
              onPointerUp={handleFieldPointerUp}
              onPointerCancel={handleFieldPointerUp}
              className="w-full bg-[#166534] border-2 border-white cursor-crosshair pixelated touch-none"
            >
              {[-6, 0, 4, 8, 12, 16].map((xd) => {
                const y = 150 - xd * 6.5;
                return (
                  <g key={`yd_${xd}`}>
                    <line
                      x1="0"
                      y1={y}
                      x2="320"
                      y2={y}
                      stroke={xd === 0 ? '#38BDF8' : '#FFFFFF'}
                      strokeOpacity={xd === 0 ? 0.95 : 0.25}
                      strokeWidth={xd === 0 ? 2 : 1}
                    />
                    {xd >= 0 && (
                      <text x="4" y={y - 2} fill="#FFFFFF" fillOpacity="0.5" fontSize="6">
                        +{xd}Y
                      </text>
                    )}
                  </g>
                );
              })}

              <line x1={160 - 22 * 5.8} y1="0" x2={160 - 22 * 5.8} y2="200" stroke="#EF4444" strokeOpacity="0.6" strokeDasharray="3 3" />
              <line x1={160 + 22 * 5.8} y1="0" x2={160 + 22 * 5.8} y2="200" stroke="#EF4444" strokeOpacity="0.6" strokeDasharray="3 3" />

              {/* Motion Preview Dashed Arrow */}
              {draftMotionRole !== 'NONE' &&
                (() => {
                  const mp = draftPlayers.find((p) => p.slot === draftMotionRole);
                  if (!mp) return null;
                  const sx = 160 + mp.yOffYds * 5.8;
                  const sy = 150 - mp.xOffYds * 6.5;
                  const motOff =
                    typeof mp.motionOffsetYds === 'number' && mp.motionOffsetYds !== 0
                      ? mp.motionOffsetYds
                      : draftMotionOffsetYds || (mp.yOffYds < 0 ? 12 : -12);
                  const targetLatY = Math.max(-16, Math.min(16, mp.yOffYds + motOff));
                  const tx = 160 + targetLatY * 5.8;
                  const ty = sy + 2;
                  const dirSign = tx >= sx ? 1 : -1;
                  return (
                    <g>
                      <line
                        x1={sx}
                        y1={sy}
                        x2={tx}
                        y2={ty}
                        stroke="#38BDF8"
                        strokeWidth="2"
                        strokeDasharray="3 2"
                      />
                      <polygon
                        points={`${tx},${ty} ${tx - 5 * dirSign},${ty - 3} ${tx - 5 * dirSign},${ty + 3}`}
                        fill="#38BDF8"
                      />
                    </g>
                  );
                })()}

              {/* Routes */}
              {draftPlayers.map((p) => {
                const sx = 160 + p.yOffYds * 5.8;
                const sy = 150 - p.xOffYds * 6.5;
                if (p.routeWaypoints.length === 0) return null;
                const pts = [`${sx},${sy}`];
                p.routeWaypoints.forEach((wp) => {
                  pts.push(`${160 + (p.yOffYds + wp.dy) * 5.8},${150 - (p.xOffYds + wp.dx) * 6.5}`);
                });
                const isSel = p.slot === selectedSlot;
                const col = p.primaryTarget ? '#EF4444' : isSel ? '#38BDF8' : '#E8C14B';
                return (
                  <g key={`d_rt_${p.slot}`}>
                    <polyline
                      points={pts.join(' ')}
                      fill="none"
                      stroke={col}
                      strokeWidth={isSel ? 3 : 2}
                    />
                    {p.routeWaypoints.map((wp, idx) => (
                      <circle
                        key={idx}
                        cx={160 + (p.yOffYds + wp.dy) * 5.8}
                        cy={150 - (p.xOffYds + wp.dx) * 6.5}
                        r={idx === p.routeWaypoints.length - 1 ? 3.5 : 2.2}
                        fill={col}
                      />
                    ))}
                  </g>
                );
              })}

              {/* Players */}
              {draftPlayers.map((p) => {
                const cx = 160 + p.yOffYds * 5.8;
                const cy = 150 - p.xOffYds * 6.5;
                const isSel = p.slot === selectedSlot;
                return (
                  <g
                    key={`d_pl_${p.slot}`}
                    onPointerDown={(ev) => {
                      ev.stopPropagation();
                      retroAudio.play('click');
                      setSelectedSlot(p.slot);
                    }}
                    className="cursor-pointer"
                  >
                    {isSel && (
                      <circle cx={cx} cy={cy} r="9" fill="none" stroke="#EF4444" strokeWidth="2" />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r="5.5"
                      fill={
                        p.slot === 'QB'
                          ? '#38BDF8'
                          : p.primaryTarget
                            ? '#EF4444'
                            : p.eligible
                              ? '#E8C14B'
                              : '#FFFFFF'
                      }
                      stroke="#000000"
                      strokeWidth="1.2"
                    />
                    <text
                      x={cx}
                      y={cy + 13}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="6"
                      fontWeight="bold"
                    >
                      {p.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {!legality.valid && (
              <div className="bg-[#7F1D1D] border-2 border-[#EF4444] p-2 space-y-1.5 text-[7px] text-white">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-[#FCA5A5]">ILLEGAL FORMATION:</div>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setDraftPlayers((prev) => autoFixFormationLegality(prev));
                      setNotice('AUTO-FIXED FORMATION LEGALITY (7 ON LOS · 4 BACKFIELD)');
                    }}
                    className="rb-pixel-btn bg-[#E8C14B] text-black px-2 py-1 text-[7px]"
                    style={{ textShadow: 'none' }}
                  >
                    AUTO-FIX FORMATION
                  </button>
                </div>
                {legality.errors.map((err, i) => (
                  <div key={i}>• {err}</div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Play & Assignment Controls */}
          <div className="lg:col-span-5 space-y-2.5 bg-[#062B66] border-2 border-white p-3 text-[8px]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 space-y-1">
                <div className="text-white/75">PLAY NAME</div>
                <input
                  type="text"
                  maxLength={28}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full bg-[#041E47] border-2 border-white px-2.5 py-1.5 text-[9px] text-[#E8C14B]"
                />
              </div>
              <button
                type="button"
                onClick={handleStartFromScratch}
                className="rb-pixel-btn bg-[#C82323] text-white px-2.5 py-2 text-[7px] self-end shrink-0"
              >
                START FROM SCRATCH (CLEAR ALL)
              </button>
            </div>

            <div className="space-y-1">
              <div className="text-white/75">BASE FORMATION</div>
              <div className="flex flex-wrap gap-1">
                {OFFENSIVE_FORMATIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleLoadFormation(f.id)}
                    className={`px-2 py-1 border text-[7px] cursor-pointer ${
                      draftFormation === f.id
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#041E47] text-white border-white/40'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-white/75">TYPE:</span>
                {(['PASS', 'RUN'] as const).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setDraftPlayType(pt)}
                    className={`px-2.5 py-1 border text-[7px] cursor-pointer ${
                      draftPlayType === pt
                        ? 'bg-[#38BDF8] text-black border-white'
                        : 'bg-[#041E47] text-white border-white/40'
                    }`}
                  >
                    {pt}
                  </button>
                ))}
              </div>

              <div className="space-y-1 pt-1 border-t border-white/20">
                <div className="text-white/75">TRICK PLAY SPECIAL:</div>
                <div className="flex flex-wrap gap-1">
                  {TRICK_PLAY_OPTIONS.map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setDraftTrickType(tp.id);
                        if (tp.id !== 'NONE') setDraftPlayType('PASS');
                      }}
                      className={`px-2 py-1 border text-[7px] cursor-pointer ${
                        draftTrickType === tp.id
                          ? tp.id === 'NONE'
                            ? 'bg-[#E8C14B] text-black border-white'
                            : 'bg-[#38BDF8] text-black border-white'
                          : 'bg-[#041E47] text-white border-white/40'
                      }`}
                    >
                      {tp.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-white/25 pt-2 space-y-1.5">
              <div className="text-white/75">PRE-SNAP MOTION (M KEY):</div>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => handleSetMotionRole('NONE')}
                  className={`px-2 py-1 border text-[7px] cursor-pointer ${
                    draftMotionRole === 'NONE'
                      ? 'bg-[#E8C14B] text-black border-white'
                      : 'bg-[#041E47] text-white border-white/40'
                  }`}
                >
                  NONE
                </button>
                {MOTION_SLOTS.map((ms) => (
                  <button
                    key={ms}
                    type="button"
                    onClick={() => handleSetMotionRole(ms)}
                    className={`px-2 py-1 border text-[7px] cursor-pointer ${
                      draftMotionRole === ms
                        ? 'bg-[#38BDF8] text-black border-white'
                        : 'bg-[#041E47] text-white border-white/40'
                    }`}
                  >
                    {ms}
                  </button>
                ))}
              </div>
              {draftMotionRole !== 'NONE' && (
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleSetMotionOffset(-Math.max(4, Math.abs(draftMotionOffsetYds || 12)))
                    }
                    className={`px-2 py-0.5 border text-[7px] cursor-pointer ${
                      draftMotionOffsetYds < 0
                        ? 'bg-[#38BDF8] text-black border-white'
                        : 'bg-[#041E47] text-white border-white/40'
                    }`}
                  >
                    ◀ LEFT
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSetMotionOffset(Math.max(4, Math.abs(draftMotionOffsetYds || 12)))
                    }
                    className={`px-2 py-0.5 border text-[7px] cursor-pointer ${
                      draftMotionOffsetYds >= 0
                        ? 'bg-[#38BDF8] text-black border-white'
                        : 'bg-[#041E47] text-white border-white/40'
                    }`}
                  >
                    RIGHT ▶
                  </button>
                  {[4, 8, 12, 16].map((yds) => (
                    <button
                      key={yds}
                      type="button"
                      onClick={() =>
                        handleSetMotionOffset((draftMotionOffsetYds < 0 ? -1 : 1) * yds)
                      }
                      className={`px-1.5 py-0.5 border text-[7px] cursor-pointer ${
                        Math.abs(draftMotionOffsetYds) === yds
                          ? 'bg-[#E8C14B] text-black border-white'
                          : 'bg-[#041E47] text-white/80 border-white/35'
                      }`}
                    >
                      {yds}Y
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-white/25 pt-2 space-y-1.5">
              <div className="text-white/75">SELECT PLAYER TO EDIT:</div>
              <div className="flex flex-wrap gap-1">
                {EDITABLE_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`px-1.5 py-1 border text-[7px] cursor-pointer ${
                      selectedSlot === slot
                        ? 'bg-[#EF4444] text-white border-white'
                        : 'bg-[#041E47] text-white/85 border-white/35'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {selectedPlayer && (
              <div className="bg-[#041E47] border border-white/40 p-2 space-y-2">
                <div className="flex items-center justify-between text-[8px] text-[#E8C14B]">
                  <span>EDITING: {selectedPlayer.label}</span>
                  <span className="text-white/70">
                    {selectedPlayer.onLos ? 'ON LOS' : 'BACKFIELD'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedPlayer((p) => ({
                        ...p,
                        onLos: !p.onLos,
                        xOffYds: !p.onLos ? 0 : -1.8,
                      }))
                    }
                    className="px-2 py-1 border border-white/60 bg-[#062B66] text-[7px] cursor-pointer"
                  >
                    TOGGLE LOS ({selectedPlayer.onLos ? 'ON' : 'OFF'})
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedPlayer((p) => ({
                        ...p,
                        assignment: p.assignment === 'PASS_ROUTE' ? 'PASS_BLOCK' : 'PASS_ROUTE',
                        routeWaypoints: p.assignment === 'PASS_ROUTE' ? [] : p.routeWaypoints,
                      }))
                    }
                    className="px-2 py-1 border border-white/60 bg-[#062B66] text-[7px] cursor-pointer"
                  >
                    ROLE: {selectedPlayer.assignment === 'PASS_ROUTE' ? 'ROUTE' : 'BLOCK'}
                  </button>

                  {selectedPlayer.eligible && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraftPlayers((prev) =>
                          prev.map((p) => ({
                            ...p,
                            primaryTarget: p.slot === selectedSlot ? !p.primaryTarget : false,
                          }))
                        )
                      }
                      className={`px-2 py-1 border text-[7px] cursor-pointer ${
                        selectedPlayer.primaryTarget
                          ? 'bg-[#EF4444] text-white border-white'
                          : 'bg-[#062B66] text-white border-white/50'
                      }`}
                    >
                      PRIMARY (RED ROUTE)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedPlayer((p) => ({
                        ...p,
                        routeWaypoints: p.routeWaypoints.slice(0, -1),
                      }))
                    }
                    className="px-2 py-1 border border-white/60 bg-[#B45309] text-white text-[7px] cursor-pointer"
                  >
                    UNDO PT
                  </button>

                  <button
                    type="button"
                    onClick={() => updateSelectedPlayer((p) => ({ ...p, routeWaypoints: [] }))}
                    className="px-2 py-1 border border-white/60 bg-[#C82323] text-white text-[7px] cursor-pointer"
                  >
                    CLEAR ROUTE
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleSaveCustomOffense}
              className={`rb-pixel-btn w-full py-2.5 text-[9px] text-white ${
                legality.valid ? 'bg-[#39B44A]' : 'bg-[#D97706]'
              }`}
            >
              {legality.valid ? 'SAVE LEGAL PLAY TO PLAYBOOK ✓' : 'AUTO-FIX & SAVE PLAY ✓'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

