import {
  CustomDefensivePlay,
  CustomOffensivePlay,
  CustomPlaybookState,
  DefenseCoverageShell,
  OffensiveFormation,
  PlaybookPlayerAssignment,
  PlaybookRoleSlot,
  RouteWaypoint,
} from '../types/career';

export const OFFENSIVE_FORMATIONS: Array<{
  id: OffensiveFormation;
  label: string;
  description: string;
}> = [
  { id: 'SINGLEBACK', label: 'SINGLEBACK', description: 'Balanced 2 WR, 1 TE, 1 RB set' },
  { id: 'SHOTGUN_SPREAD', label: 'SHOTGUN SPREAD', description: 'Shotgun QB with 3 WRs + RB' },
  { id: 'I_FORM', label: 'I-FORM', description: 'Power I-backfield with FB + RB' },
  { id: 'EMPTY_5_WIDE', label: 'EMPTY 5-WIDE', description: '5 wide spread receivers in shotgun' },
  { id: 'TWIN_TE', label: 'TWIN TE', description: 'Double Tight End heavy protection' },
];

export const DEFENSIVE_SHELL_OPTIONS: Array<{
  id: DefenseCoverageShell;
  label: string;
  gmCoverIdx: number;
  summary: string;
}> = [
  { id: 'COVER_1_MAN', label: 'COVER 1 MAN', gmCoverIdx: 1, summary: '1 deep safety + tight man coverage' },
  { id: 'COVER_2_ZONE', label: 'COVER 2 ZONE', gmCoverIdx: 2, summary: '2 deep safeties + flat corners' },
  { id: 'COVER_3_SKY', label: 'COVER 3 SKY', gmCoverIdx: 3, summary: '3 deep zones + underneath curl/flat' },
  { id: 'COVER_4_QUARTERS', label: 'COVER 4 QUARTERS', gmCoverIdx: 4, summary: '4 deep defenders vs vertical routes' },
  { id: 'ZERO_BLITZ', label: 'ZERO BLITZ', gmCoverIdx: 0, summary: 'All-out pressure with 0 deep help' },
  { id: 'ZONE_BLITZ', label: 'ZONE BLITZ', gmCoverIdx: 2, summary: '5-man rush + disguised zone drop' },
];

const BASE_OL: PlaybookPlayerAssignment[] = [
  { slot: 'LT', label: 'LT', eligible: false, onLos: true, xOffYds: 0, yOffYds: -4.2, assignment: 'PASS_BLOCK', routeWaypoints: [] },
  { slot: 'LG', label: 'LG', eligible: false, onLos: true, xOffYds: 0, yOffYds: -2.1, assignment: 'PASS_BLOCK', routeWaypoints: [] },
  { slot: 'C', label: 'C', eligible: false, onLos: true, xOffYds: 0, yOffYds: 0, assignment: 'PASS_BLOCK', routeWaypoints: [] },
  { slot: 'RG', label: 'RG', eligible: false, onLos: true, xOffYds: 0, yOffYds: 2.1, assignment: 'PASS_BLOCK', routeWaypoints: [] },
  { slot: 'RT', label: 'RT', eligible: false, onLos: true, xOffYds: 0, yOffYds: 4.2, assignment: 'PASS_BLOCK', routeWaypoints: [] },
];

export function buildFormationTemplate(formation: OffensiveFormation): PlaybookPlayerAssignment[] {
  const ol = BASE_OL.map((p) => ({ ...p, routeWaypoints: [] }));
  switch (formation) {
    case 'SHOTGUN_SPREAD':
      return [
        ...ol,
        { slot: 'WR1', label: 'WR1', eligible: true, onLos: true, xOffYds: 0, yOffYds: -15, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 7, dy: 0 }, { dx: 14, dy: 4 }], primaryTarget: true },
        { slot: 'WR2', label: 'WR2', eligible: true, onLos: true, xOffYds: 0, yOffYds: 15, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 9, dy: 0 }, { dx: 15, dy: 0 }] },
        { slot: 'TE', label: 'SLOT', eligible: true, onLos: false, xOffYds: -1.6, yOffYds: -9, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 5, dy: 0 }, { dx: 8, dy: 6 }] },
        { slot: 'QB', label: 'QB', eligible: false, onLos: false, xOffYds: -5, yOffYds: 0, assignment: 'QB_READ', routeWaypoints: [] },
        { slot: 'RB', label: 'RB', eligible: true, onLos: false, xOffYds: -5.2, yOffYds: 2.8, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 2, dy: 5 }, { dx: 5, dy: 8 }] },
        { slot: 'FB_WR3', label: 'WR3', eligible: true, onLos: false, xOffYds: -1.6, yOffYds: 9.5, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 6, dy: 0 }, { dx: 10, dy: -5 }] },
      ];
    case 'I_FORM':
      return [
        ...ol,
        { slot: 'TE', label: 'TE', eligible: true, onLos: true, xOffYds: 0, yOffYds: 6.4, assignment: 'RUN_BLOCK', routeWaypoints: [] },
        { slot: 'WR1', label: 'WR1', eligible: true, onLos: true, xOffYds: 0, yOffYds: -14, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 12, dy: 0 }], primaryTarget: true },
        { slot: 'WR2', label: 'WR2', eligible: true, onLos: false, xOffYds: -1.5, yOffYds: 13.5, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 11, dy: -5 }] },
        { slot: 'QB', label: 'QB', eligible: false, onLos: false, xOffYds: -1.8, yOffYds: 0, assignment: 'QB_READ', routeWaypoints: [] },
        { slot: 'FB_WR3', label: 'FB', eligible: true, onLos: false, xOffYds: -4.2, yOffYds: 0, assignment: 'RUN_BLOCK', routeWaypoints: [] },
        { slot: 'RB', label: 'RB', eligible: true, onLos: false, xOffYds: -6.8, yOffYds: 0, assignment: 'RUN_CARRY', routeWaypoints: [{ dx: 1, dy: 4 }, { dx: 8, dy: 6 }] },
      ];
    case 'EMPTY_5_WIDE':
      return [
        ...ol,
        { slot: 'WR1', label: 'WR1', eligible: true, onLos: true, xOffYds: 0, yOffYds: -16, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 15, dy: 0 }], primaryTarget: true },
        { slot: 'WR2', label: 'WR2', eligible: true, onLos: true, xOffYds: 0, yOffYds: 16, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 6, dy: 0 }, { dx: 9, dy: -6 }] },
        { slot: 'TE', label: 'TE', eligible: true, onLos: false, xOffYds: -1.6, yOffYds: -8, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 13, dy: 5 }] },
        { slot: 'FB_WR3', label: 'WR3', eligible: true, onLos: false, xOffYds: -1.6, yOffYds: 9.5, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 5, dy: 0 }, { dx: 5, dy: -6 }] },
        { slot: 'RB', label: 'SLOT', eligible: true, onLos: false, xOffYds: -2.2, yOffYds: -12, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 3, dy: 3 }, { dx: 10, dy: 1 }] },
        { slot: 'QB', label: 'QB', eligible: false, onLos: false, xOffYds: -5.2, yOffYds: 0, assignment: 'QB_READ', routeWaypoints: [] },
      ];
    case 'TWIN_TE':
      return [
        ...ol,
        { slot: 'TE', label: 'TE1', eligible: true, onLos: true, xOffYds: 0, yOffYds: 6.4, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 7, dy: 0 }, { dx: 12, dy: -4 }], primaryTarget: true },
        { slot: 'FB_WR3', label: 'TE2', eligible: true, onLos: true, xOffYds: 0, yOffYds: -6.4, assignment: 'PASS_BLOCK', routeWaypoints: [] },
        { slot: 'WR1', label: 'WR1', eligible: true, onLos: false, xOffYds: -1.6, yOffYds: -14, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 9, dy: 0 }, { dx: 15, dy: 4 }] },
        { slot: 'WR2', label: 'WR2', eligible: true, onLos: false, xOffYds: -1.6, yOffYds: 14, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 12, dy: 0 }] },
        { slot: 'QB', label: 'QB', eligible: false, onLos: false, xOffYds: -2.0, yOffYds: 0, assignment: 'QB_READ', routeWaypoints: [] },
        { slot: 'RB', label: 'RB', eligible: true, onLos: false, xOffYds: -5.8, yOffYds: 0, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 2, dy: 6 }, { dx: 5, dy: 9 }] },
      ];
    case 'SINGLEBACK':
    default:
      return [
        ...ol,
        { slot: 'TE', label: 'TE', eligible: true, onLos: true, xOffYds: 0, yOffYds: 6.4, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 6, dy: 0 }, { dx: 10, dy: -5 }] },
        { slot: 'WR1', label: 'WR1', eligible: true, onLos: true, xOffYds: 0, yOffYds: -14.5, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 14, dy: 5 }], primaryTarget: true },
        { slot: 'WR2', label: 'WR2', eligible: true, onLos: false, xOffYds: -1.6, yOffYds: 14, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 5, dy: 0 }, { dx: 5, dy: -6 }] },
        { slot: 'FB_WR3', label: 'WR3', eligible: true, onLos: false, xOffYds: -1.6, yOffYds: -9.5, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 9, dy: 0 }, { dx: 14, dy: 0 }] },
        { slot: 'QB', label: 'QB', eligible: false, onLos: false, xOffYds: -2.2, yOffYds: 0, assignment: 'QB_READ', routeWaypoints: [] },
        { slot: 'RB', label: 'RB', eligible: true, onLos: false, xOffYds: -6.0, yOffYds: 0, assignment: 'PASS_ROUTE', routeWaypoints: [{ dx: 1, dy: 5 }, { dx: 4, dy: 8 }] },
      ];
  }
}

export function clearAllRoutesTemplate(formation: OffensiveFormation): PlaybookPlayerAssignment[] {
  return buildFormationTemplate(formation).map((p) => {
    if (OL_SLOTS.has(p.slot)) {
      return { ...p, assignment: 'PASS_BLOCK', routeWaypoints: [], primaryTarget: false };
    }
    if (p.slot === 'QB') {
      return { ...p, assignment: 'QB_READ', routeWaypoints: [], primaryTarget: false };
    }
    return {
      ...p,
      assignment: p.slot === 'RB' ? 'PASS_BLOCK' : 'PASS_ROUTE',
      routeWaypoints: [],
      primaryTarget: false,
    };
  });
}

export function autoFixFormationLegality(players: PlaybookPlayerAssignment[]): PlaybookPlayerAssignment[] {
  const base = players.length === 11 ? players : buildFormationTemplate('SINGLEBACK');
  const skills = base.filter((p) => !OL_SLOTS.has(p.slot) && p.slot !== 'QB');
  const sortedByLat = [...skills].sort((a, b) => a.yOffYds - b.yOffYds);
  const leftEndSlot = sortedByLat[0]?.slot;
  const rightEndSlot = sortedByLat[sortedByLat.length - 1]?.slot;

  const fixed = base.map((p) => {
    if (OL_SLOTS.has(p.slot)) {
      return {
        ...p,
        onLos: true,
        xOffYds: 0,
        assignment: 'PASS_BLOCK' as const,
        routeWaypoints: [],
        primaryTarget: false,
      };
    }
    if (p.slot === 'QB') {
      return {
        ...p,
        onLos: false,
        xOffYds: Math.min(-1.8, p.xOffYds || -2.2),
        assignment: 'QB_READ' as const,
        routeWaypoints: [],
        primaryTarget: false,
      };
    }
    const isEnd = p.slot === leftEndSlot || p.slot === rightEndSlot;
    let clampedY = Math.max(-20, Math.min(20, p.yOffYds));
    if (p.slot === leftEndSlot && clampedY > -5.5) clampedY = -12;
    if (p.slot === rightEndSlot && clampedY < 5.5) clampedY = 12;
    const clampedWps = (p.routeWaypoints ?? []).map((wp) => {
      const nextDx = Math.max(-3, Math.min(16, wp.dx));
      const nextDy = Math.max(-22 - clampedY, Math.min(22 - clampedY, wp.dy));
      return { dx: nextDx, dy: nextDy };
    });
    return {
      ...p,
      onLos: isEnd,
      xOffYds: isEnd ? 0 : Math.min(-1.5, p.xOffYds || -1.8),
      yOffYds: clampedY,
      routeWaypoints: clampedWps,
    };
  });

  // Ensure exactly one motion player max
  let seenMotion = false;
  return fixed.map((p) => {
    if (Math.abs(p.motionOffsetYds ?? 0) > 0.1) {
      if (seenMotion) return { ...p, motionOffsetYds: 0 };
      seenMotion = true;
    }
    return p;
  });
}

export interface EnginePlayAssignment {
  role: 'WR1' | 'WR2' | 'TE' | 'RB';
  isPrimary: boolean;
  lineY: number;
  blockAssignment: boolean;
  motionOffsetYds?: number;
  waypoints: Array<{ dxYds: number; dyYds: number }>;
}

export interface SerializedOffensivePlay extends CustomOffensivePlay {
  motionOffsetYds?: number;
  assignments: EnginePlayAssignment[];
}

export function serializeOffensivePlayForEngine(play: CustomOffensivePlay): SerializedOffensivePlay {
  const targetRoles: Array<'WR1' | 'WR2' | 'TE' | 'RB'> = ['WR1', 'WR2', 'TE', 'RB'];
  const assignments: EnginePlayAssignment[] = [];
  for (const role of targetRoles) {
    const p = play.players.find((pl) => pl.slot === role);
    if (!p) continue;
    const rawLineY = Math.round(300 + p.yOffYds * 8.5);
    const lineY = Math.max(160, Math.min(440, rawLineY));
    const isBlock = p.assignment === 'PASS_BLOCK' || p.assignment === 'RUN_BLOCK';
    assignments.push({
      role,
      isPrimary: Boolean(p.primaryTarget),
      lineY,
      blockAssignment: isBlock,
      motionOffsetYds: typeof p.motionOffsetYds === 'number' ? p.motionOffsetYds : 0,
      waypoints: (p.routeWaypoints ?? []).map((wp) => ({
        dxYds: Math.max(-4, Math.min(16, wp.dx)),
        dyYds: wp.dy,
      })),
    });
  }
  const motionPlayer = play.players.find((p) => Math.abs(p.motionOffsetYds ?? 0) > 0.1);
  const inferredMotionRole =
    play.motionRole ??
    (motionPlayer &&
    (motionPlayer.slot === 'WR1' ||
      motionPlayer.slot === 'WR2' ||
      motionPlayer.slot === 'TE' ||
      motionPlayer.slot === 'RB')
      ? motionPlayer.slot
      : undefined);

  return {
    ...play,
    motionRole: inferredMotionRole,
    motionOffsetYds: motionPlayer?.motionOffsetYds ?? 0,
    assignments,
  };
}

export interface PlayLegalityResult {
  valid: boolean;
  onLosCount: number;
  backfieldCount: number;
  errors: string[];
}

const OL_SLOTS = new Set<PlaybookRoleSlot>(['LT', 'LG', 'C', 'RG', 'RT']);

export function validateOffensivePlayLegality(play: {
  players: PlaybookPlayerAssignment[];
  playType: 'PASS' | 'RUN';
}): PlayLegalityResult {
  const errors: string[] = [];
  const players = Array.isArray(play.players) ? play.players : [];

  if (players.length !== 11) {
    errors.push(`MUST FIELD 11 OFFENSIVE PLAYERS (CURRENTLY ${players.length}).`);
  }

  const losPlayers = players.filter((p) => p.onLos);
  const backfieldPlayers = players.filter((p) => !p.onLos);

  if (losPlayers.length !== 7) {
    errors.push(`ILLEGAL FORMATION: NEED EXACTLY 7 ON LOS (FOUND ${losPlayers.length}).`);
  }
  if (backfieldPlayers.length !== 4) {
    errors.push(`NEED EXACTLY 4 PLAYERS IN BACKFIELD (FOUND ${backfieldPlayers.length}).`);
  }

  for (const p of players) {
    if (p.onLos && Math.abs(p.xOffYds) > 0.9) {
      errors.push(`${p.label} MARKED ON LOS BUT LINED UP ${Math.abs(p.xOffYds).toFixed(1)}Y DEEP.`);
    }
    if (!p.onLos && p.xOffYds > -1.0) {
      errors.push(`${p.label} IN BACKFIELD MUST BE AT LEAST 1 YARD BEHIND LOS.`);
    }
    if (Math.abs(p.yOffYds) > 22) {
      errors.push(`${p.label} ALIGNED OUTSIDE LEGAL FIELD BOUNDARIES.`);
    }

    if (OL_SLOTS.has(p.slot)) {
      if (!p.onLos) {
        errors.push(`ILLEGAL FORMATION: INTERIOR LINEMAN ${p.label} MUST BE ON LOS.`);
      }
      if (p.assignment === 'PASS_ROUTE' || p.routeWaypoints.length > 0) {
        errors.push(`INELIGIBLE RECEIVER ROUTE: ${p.label} CANNOT RUN A PASS ROUTE.`);
      }
    }

    if (p.slot === 'QB' && p.onLos) {
      errors.push('QB CANNOT LINE UP ON THE LINE OF SCRIMMAGE.');
    }

    // Bounds check on route waypoints
    for (const wp of p.routeWaypoints) {
      const targetY = p.yOffYds + wp.dy;
      if (Math.abs(targetY) > 24.5 || wp.dx < -6 || wp.dx > 28) {
        errors.push(`OUT-OF-BOUNDS ROUTE ON ${p.label}.`);
        break;
      }
    }
  }

  // Check covered-receiver rule on LOS ends: no eligible end on LOS can be covered outside by another LOS player
  const sortedLos = [...losPlayers].sort((a, b) => a.yOffYds - b.yOffYds);
  if (sortedLos.length === 7) {
    for (let i = 1; i < sortedLos.length - 1; i++) {
      const interior = sortedLos[i];
      if (!OL_SLOTS.has(interior.slot) && interior.assignment === 'PASS_ROUTE') {
        errors.push(`COVERED RECEIVER: ${interior.label} ON LOS IS COVERED & INELIGIBLE FOR ROUTE.`);
      }
    }
  }

  // At most one player with pre-snap motion
  const motionPlayers = players.filter((p) => Math.abs(p.motionOffsetYds ?? 0) > 0.1);
  if (motionPlayers.length > 1) {
    errors.push('ILLEGAL SHIFT: ONLY 1 PLAYER MAY BE IN MOTION.');
  }

  return {
    valid: errors.length === 0,
    onLosCount: losPlayers.length,
    backfieldCount: backfieldPlayers.length,
    errors,
  };
}

export const DEPRECATED_STOCK_PLAY_IDS = new Set([
  'stock_spread_stick',
  'stock_iform_pa_post',
  'stock_empty_slants',
  'stock_twinte_power',
]);

export function getDefaultStockOffensivePlays(): CustomOffensivePlay[] {
  // === 7 BASIC PASSING PLAYS (ALL ROUTES <= 16 YARDS) ===
  const sbackSlant = buildFormationTemplate('SINGLEBACK');
  const spreadVerts = buildFormationTemplate('SHOTGUN_SPREAD').map((p) =>
    p.slot === 'WR1' || p.slot === 'WR2' || p.slot === 'TE' || p.slot === 'FB_WR3'
      ? { ...p, assignment: 'PASS_ROUTE' as const, routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 15, dy: 0 }] }
      : p
  );
  const spreadMesh = buildFormationTemplate('SHOTGUN_SPREAD').map((p) => {
    if (p.slot === 'TE') return { ...p, routeWaypoints: [{ dx: 4, dy: 4 }, { dx: 6, dy: 12 }], primaryTarget: true };
    if (p.slot === 'FB_WR3') return { ...p, routeWaypoints: [{ dx: 5, dy: -4 }, { dx: 7, dy: -12 }] };
    if (p.slot === 'WR1') return { ...p, routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 14, dy: 5 }] };
    if (p.slot === 'WR2') return { ...p, routeWaypoints: [{ dx: 10, dy: 0 }, { dx: 15, dy: 0 }] };
    return p;
  });
  const emptyQuick = buildFormationTemplate('EMPTY_5_WIDE');
  const twinTePost = buildFormationTemplate('TWIN_TE');
  const sbPaBoot = buildFormationTemplate('SINGLEBACK').map((p) => {
    if (p.slot === 'WR1') return { ...p, routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 14, dy: 7 }], primaryTarget: true };
    if (p.slot === 'TE') return { ...p, routeWaypoints: [{ dx: 3, dy: 3 }, { dx: 5, dy: 8 }] };
    if (p.slot === 'WR2') return { ...p, routeWaypoints: [{ dx: 10, dy: 0 }, { dx: 15, dy: -4 }] };
    if (p.slot === 'RB') return { ...p, assignment: 'PASS_BLOCK' as const, routeWaypoints: [] };
    return p;
  });
  const twinTeCurlFlat = buildFormationTemplate('TWIN_TE').map((p) => {
    if (p.slot === 'WR1') return { ...p, routeWaypoints: [{ dx: 11, dy: 0 }, { dx: 9, dy: 2 }], primaryTarget: true };
    if (p.slot === 'WR2') return { ...p, routeWaypoints: [{ dx: 11, dy: 0 }, { dx: 9, dy: -2 }] };
    if (p.slot === 'TE') return { ...p, routeWaypoints: [{ dx: 3, dy: 4 }, { dx: 4, dy: 8 }] };
    if (p.slot === 'RB') return { ...p, routeWaypoints: [{ dx: 1, dy: -5 }, { dx: 3, dy: -8 }] };
    return p;
  });

  // === 4 BASIC RUN PLAYS ===
  const iFormSweep = buildFormationTemplate('I_FORM');
  const sbInsideZone = buildFormationTemplate('SINGLEBACK').map((p) => {
    if (p.slot === 'RB') return { ...p, assignment: 'RUN_CARRY' as const, routeWaypoints: [{ dx: 2, dy: 0 }, { dx: 10, dy: 2 }], primaryTarget: true };
    if (p.slot === 'TE') return { ...p, assignment: 'RUN_BLOCK' as const, routeWaypoints: [] };
    return p;
  });
  const sbCounter = buildFormationTemplate('SINGLEBACK').map((p) => {
    if (p.slot === 'RB') return { ...p, assignment: 'RUN_CARRY' as const, routeWaypoints: [{ dx: 0, dy: -3 }, { dx: 9, dy: -5 }], primaryTarget: true };
    if (p.slot === 'TE') return { ...p, assignment: 'RUN_BLOCK' as const, routeWaypoints: [] };
    return p;
  });
  const spreadRbDraw = buildFormationTemplate('SHOTGUN_SPREAD').map((p) => {
    if (p.slot === 'RB') return { ...p, assignment: 'RUN_CARRY' as const, routeWaypoints: [{ dx: 1, dy: 1 }, { dx: 11, dy: 2 }], primaryTarget: true };
    if (p.slot === 'WR1') return { ...p, routeWaypoints: [{ dx: 10, dy: 0 }], primaryTarget: false };
    if (p.slot === 'WR2') return { ...p, routeWaypoints: [{ dx: 10, dy: 0 }] };
    return p;
  });

  // === 4 SIGNATURE TRICK PLAYS (ALL ROUTES <= 16 YARDS) ===
  const fleaFlicker = buildFormationTemplate('SINGLEBACK').map((p) => {
    if (p.slot === 'WR1') return { ...p, routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 16, dy: 3 }], primaryTarget: true };
    if (p.slot === 'WR2') return { ...p, routeWaypoints: [{ dx: 9, dy: 0 }, { dx: 15, dy: -5 }] };
    if (p.slot === 'TE') return { ...p, routeWaypoints: [{ dx: 6, dy: 0 }, { dx: 12, dy: -4 }] };
    if (p.slot === 'RB') return { ...p, assignment: 'RUN_CARRY' as const, routeWaypoints: [{ dx: -2, dy: 2 }, { dx: 2, dy: 6 }] };
    return p;
  });

  const halfbackPass = buildFormationTemplate('I_FORM').map((p) => {
    if (p.slot === 'WR1') return { ...p, assignment: 'PASS_ROUTE' as const, routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 16, dy: 2 }], primaryTarget: true };
    if (p.slot === 'WR2') return { ...p, assignment: 'PASS_ROUTE' as const, routeWaypoints: [{ dx: 7, dy: 0 }, { dx: 14, dy: -5 }] };
    if (p.slot === 'TE') return { ...p, assignment: 'PASS_ROUTE' as const, routeWaypoints: [{ dx: 6, dy: 0 }, { dx: 11, dy: -3 }] };
    if (p.slot === 'RB') return { ...p, assignment: 'PASS_ROUTE' as const, routeWaypoints: [{ dx: 0, dy: 7 }, { dx: 2, dy: 9 }] };
    return p;
  });

  const doubleReversePass = buildFormationTemplate('SHOTGUN_SPREAD').map((p) => {
    if (p.slot === 'WR2') return { ...p, assignment: 'PASS_ROUTE' as const, routeWaypoints: [{ dx: 7, dy: -2 }, { dx: 15, dy: -4 }], primaryTarget: true };
    if (p.slot === 'WR1') return { ...p, assignment: 'PASS_ROUTE' as const, routeWaypoints: [{ dx: 2, dy: 9 }, { dx: 13, dy: 11 }] };
    if (p.slot === 'TE') return { ...p, assignment: 'PASS_ROUTE' as const, routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 14, dy: 4 }] };
    if (p.slot === 'RB') return { ...p, assignment: 'RUN_BLOCK' as const, routeWaypoints: [] };
    return p;
  });

  const hookAndLadder = buildFormationTemplate('SHOTGUN_SPREAD').map((p) => {
    if (p.slot === 'WR1') return { ...p, routeWaypoints: [{ dx: 8, dy: 0 }, { dx: 7, dy: 4 }], primaryTarget: true };
    if (p.slot === 'TE') return { ...p, routeWaypoints: [{ dx: 5, dy: -2 }, { dx: 9, dy: -7 }, { dx: 15, dy: -9 }] };
    if (p.slot === 'WR2') return { ...p, routeWaypoints: [{ dx: 10, dy: 0 }, { dx: 15, dy: 2 }] };
    if (p.slot === 'FB_WR3') return { ...p, routeWaypoints: [{ dx: 7, dy: 0 }, { dx: 13, dy: -5 }] };
    return p;
  });

  return [
    { id: 'stock_sb_slant_corner', name: 'SINGLEBACK SLANT POST', formation: 'SINGLEBACK', playType: 'PASS', createdAt: 1, isStock: true, players: sbackSlant },
    { id: 'stock_spread_verts', name: 'SPREAD FOUR VERTICALS', formation: 'SHOTGUN_SPREAD', playType: 'PASS', createdAt: 2, isStock: true, players: spreadVerts },
    { id: 'stock_spread_mesh', name: 'SHOTGUN MESH CROSS', formation: 'SHOTGUN_SPREAD', playType: 'PASS', createdAt: 3, isStock: true, players: spreadMesh },
    { id: 'stock_empty_quick', name: 'EMPTY 5-WIDE QUICK GAME', formation: 'EMPTY_5_WIDE', playType: 'PASS', createdAt: 5, isStock: true, players: emptyQuick },
    { id: 'stock_twinte_seam', name: 'TWIN TE SEAM FLOOD', formation: 'TWIN_TE', playType: 'PASS', createdAt: 6, isStock: true, players: twinTePost },
    { id: 'stock_sb_pa_boot', name: 'PA BOOTLEG CROSS', formation: 'SINGLEBACK', playType: 'PASS', createdAt: 11, isStock: true, players: sbPaBoot },
    { id: 'stock_twinte_curl_flat', name: 'TWIN TE CURL FLAT', formation: 'TWIN_TE', playType: 'PASS', createdAt: 15, isStock: true, players: twinTeCurlFlat },
    { id: 'stock_iform_sweep', name: 'I-FORM TOSS SWEEP', formation: 'I_FORM', playType: 'RUN', createdAt: 4, isStock: true, players: iFormSweep },
    { id: 'stock_sb_inside_zone', name: 'INSIDE ZONE DIVE', formation: 'SINGLEBACK', playType: 'RUN', createdAt: 7, isStock: true, players: sbInsideZone },
    { id: 'stock_sb_counter', name: 'WEAK COUNTER TRAP', formation: 'SINGLEBACK', playType: 'RUN', createdAt: 8, isStock: true, players: sbCounter },
    { id: 'stock_spread_draw', name: 'SHOTGUN RB DRAW', formation: 'SHOTGUN_SPREAD', playType: 'RUN', createdAt: 9, isStock: true, players: spreadRbDraw },
    { id: 'trick_flea_flicker', name: 'FLEA FLICKER', formation: 'SINGLEBACK', playType: 'PASS', createdAt: 16, isStock: true, isTrick: true, trickType: 'FLEA_FLICKER', players: fleaFlicker },
    { id: 'trick_halfback_pass', name: 'HALFBACK PASS', formation: 'I_FORM', playType: 'PASS', createdAt: 17, isStock: true, isTrick: true, trickType: 'HALFBACK_PASS', players: halfbackPass },
    { id: 'trick_double_reverse_pass', name: 'DOUBLE REVERSE PASS', formation: 'SHOTGUN_SPREAD', playType: 'PASS', createdAt: 18, isStock: true, isTrick: true, trickType: 'DOUBLE_REVERSE_PASS', players: doubleReversePass },
    { id: 'trick_hook_and_ladder', name: 'HOOK & LADDER', formation: 'SHOTGUN_SPREAD', playType: 'PASS', createdAt: 19, isStock: true, isTrick: true, trickType: 'HOOK_AND_LADDER', players: hookAndLadder },
  ];
}

export function getDefaultStockDefensivePlays(): CustomDefensivePlay[] {
  return [
    { id: 'def_cover1_man', name: 'COVER 1 MAN', shell: 'COVER_1_MAN', blitzers: ['LB1'], safetyShade: 'BALANCED', pressCbs: true, isStock: true },
    { id: 'def_cover2_zone', name: 'COVER 2 ZONE', shell: 'COVER_2_ZONE', blitzers: [], safetyShade: 'DEEP', pressCbs: false, isStock: true },
    { id: 'def_cover3_sky', name: 'COVER 3 SKY', shell: 'COVER_3_SKY', blitzers: [], safetyShade: 'BALANCED', pressCbs: false, isStock: true },
    { id: 'def_cover4_quarters', name: 'COVER 4 QUARTERS', shell: 'COVER_4_QUARTERS', blitzers: [], safetyShade: 'DEEP', pressCbs: false, isStock: true },
    { id: 'def_zero_blitz', name: 'ZERO BLITZ', shell: 'ZERO_BLITZ', blitzers: ['LB1', 'LB2', 'S2'], safetyShade: 'BALANCED', pressCbs: true, isStock: true },
    { id: 'def_zone_blitz', name: 'ZONE BLITZ', shell: 'ZONE_BLITZ', blitzers: ['LB2', 'CB2'], safetyShade: 'LEFT', pressCbs: false, isStock: true },
  ];
}

export function getDefaultCustomPlaybook(): CustomPlaybookState {
  const off = getDefaultStockOffensivePlays();
  const def = getDefaultStockDefensivePlays();
  return {
    offensive: off,
    defensive: def,
    activeOffenseId: off[0].id,
    activeDefenseId: def[2].id,
  };
}
