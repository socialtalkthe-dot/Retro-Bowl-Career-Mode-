import { Position } from '../types/career';

export type DifficultyName = 'Easy' | 'Medium' | 'Hard' | 'Dynamic' | 'Extreme';

export interface DifficultyProfile {
  name: DifficultyName;
  defenseSpeedMult: number;
  defenseReactionMult: number;
  qbSkillBonus: number;
  qbScatterDeg: number;
  qbReadSpeedMult: number;
  simScoreBias: number;
  turnoverMult: number;
  rbDifficultyLevel: number;
}

export const DIFFICULTY_PROFILES: Record<DifficultyName, DifficultyProfile> = {
  Easy: {
    name: 'Easy',
    defenseSpeedMult: 0.84,
    defenseReactionMult: 0.78,
    qbSkillBonus: 2,
    qbScatterDeg: 4.0,
    qbReadSpeedMult: 1.2,
    simScoreBias: 0.14,
    turnoverMult: 0.7,
    rbDifficultyLevel: 1,
  },
  Medium: {
    name: 'Medium',
    defenseSpeedMult: 0.96,
    defenseReactionMult: 0.94,
    qbSkillBonus: 1,
    qbScatterDeg: 3.2,
    qbReadSpeedMult: 1.05,
    simScoreBias: 0.04,
    turnoverMult: 0.95,
    rbDifficultyLevel: 2,
  },
  Hard: {
    name: 'Hard',
    defenseSpeedMult: 1.06,
    defenseReactionMult: 1.08,
    qbSkillBonus: 0,
    qbScatterDeg: 2.5,
    qbReadSpeedMult: 1.0,
    simScoreBias: -0.04,
    turnoverMult: 1.1,
    rbDifficultyLevel: 3,
  },
  Dynamic: {
    name: 'Dynamic',
    defenseSpeedMult: 1.0,
    defenseReactionMult: 1.0,
    qbSkillBonus: 1,
    qbScatterDeg: 2.8,
    qbReadSpeedMult: 1.05,
    simScoreBias: 0.0,
    turnoverMult: 1.0,
    rbDifficultyLevel: 0,
  },
  Extreme: {
    name: 'Extreme',
    defenseSpeedMult: 1.15,
    defenseReactionMult: 1.2,
    qbSkillBonus: -1,
    qbScatterDeg: 1.8,
    qbReadSpeedMult: 0.92,
    simScoreBias: -0.1,
    turnoverMult: 1.28,
    rbDifficultyLevel: 4,
  },
};

export function getDifficultyProfile(diff?: string): DifficultyProfile {
  if (!diff) return DIFFICULTY_PROFILES.Medium;
  const key = diff.trim();
  if (key in DIFFICULTY_PROFILES) {
    return DIFFICULTY_PROFILES[key as DifficultyName];
  }
  const lower = key.toLowerCase();
  if (lower === 'easy') return DIFFICULTY_PROFILES.Easy;
  if (lower === 'hard') return DIFFICULTY_PROFILES.Hard;
  if (lower === 'dynamic') return DIFFICULTY_PROFILES.Dynamic;
  if (lower === 'extreme') return DIFFICULTY_PROFILES.Extreme;
  return DIFFICULTY_PROFILES.Medium;
}

export type PlayerBadgeId =
  | 'GUNSLINGER'
  | 'FIELD_GENERAL'
  | 'DEADEYE'
  | 'SHIFTY'
  | 'BRUISER'
  | 'WORKHORSE'
  | 'DEEP_THREAT'
  | 'SURE_HANDS'
  | 'ROUTE_TECH'
  | 'PANCAKE_KING'
  | 'ANCHOR'
  | 'EDGE_RUSHER'
  | 'RUN_STUFFER'
  | 'TACKLE_MACHINE'
  | 'BLITZ_SPEC'
  | 'BALL_HAWK'
  | 'LOCKDOWN'
  | 'CLUTCH_LEG'
  | 'BOMBER'
  | 'COFFIN_CORNER'
  | 'HANGTIME'
  | 'JET_RETURN'
  | 'MUFF_PROOF';

export interface PlayerBadge {
  id: PlayerBadgeId;
  name: string;
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'HOF';
  positions: Position[];
  description: string;
  unlockLevel: number;
  effect: {
    passAccBonus?: number;
    throwPowerBonus?: number;
    jukeBoost?: number;
    stiffArmBoost?: number;
    catchRadiusBonus?: number;
    blockBoost?: number;
    passRushBoost?: number;
    tackleBoost?: number;
    coverageBoost?: number;
    kickRangeBonus?: number;
    puntPrecisionBonus?: number;
    returnSpeedBonus?: number;
  };
}

export const PLAYER_BADGES_CATALOG: PlayerBadge[] = [
  {
    id: 'GUNSLINGER',
    name: 'GUNSLINGER',
    tier: 'GOLD',
    positions: ['QB'],
    description: '+15% THROW VELOCITY & TIGHT WINDOWS',
    unlockLevel: 2,
    effect: { throwPowerBonus: 0.15, passAccBonus: 0.08 },
  },
  {
    id: 'FIELD_GENERAL',
    name: 'FIELD GENERAL',
    tier: 'HOF',
    positions: ['QB'],
    description: 'FASTER READS & LOWER INTERCEPTION RISK',
    unlockLevel: 4,
    effect: { passAccBonus: 0.14 },
  },
  {
    id: 'DEADEYE',
    name: 'DEADEYE',
    tier: 'SILVER',
    positions: ['QB'],
    description: 'PINPOINT ACCURACY ON DEEP & SIDELINE THROWS',
    unlockLevel: 1,
    effect: { passAccBonus: 0.1 },
  },
  {
    id: 'SHIFTY',
    name: 'SHIFTY',
    tier: 'GOLD',
    positions: ['RB', 'WR', 'KR', 'PR'],
    description: '+20% JUKE EVASION IN OPEN FIELD',
    unlockLevel: 1,
    effect: { jukeBoost: 0.2 },
  },
  {
    id: 'BRUISER',
    name: 'BRUISER',
    tier: 'SILVER',
    positions: ['RB', 'TE'],
    description: 'POWERFUL STIFF-ARMS & BROKEN TACKLES',
    unlockLevel: 2,
    effect: { stiffArmBoost: 0.22 },
  },
  {
    id: 'WORKHORSE',
    name: 'WORKHORSE',
    tier: 'GOLD',
    positions: ['RB'],
    description: 'RETAIN SPEED & STAMINA LATE IN GAMES',
    unlockLevel: 4,
    effect: { jukeBoost: 0.12, stiffArmBoost: 0.12 },
  },
  {
    id: 'DEEP_THREAT',
    name: 'DEEP THREAT',
    tier: 'GOLD',
    positions: ['WR'],
    description: 'SEPARATION ON GO & POST ROUTES',
    unlockLevel: 2,
    effect: { returnSpeedBonus: 0.08, catchRadiusBonus: 0.12 },
  },
  {
    id: 'SURE_HANDS',
    name: 'SURE HANDS',
    tier: 'SILVER',
    positions: ['WR', 'TE', 'RB'],
    description: 'WIN CONTESTED CATCHES IN TRAFFIC',
    unlockLevel: 1,
    effect: { catchRadiusBonus: 0.18 },
  },
  {
    id: 'ROUTE_TECH',
    name: 'ROUTE TECH',
    tier: 'HOF',
    positions: ['WR', 'TE'],
    description: 'SHARP BREAKS ON SLANTS, CURLS & CORNERS',
    unlockLevel: 4,
    effect: { jukeBoost: 0.14, catchRadiusBonus: 0.1 },
  },
  {
    id: 'PANCAKE_KING',
    name: 'PANCAKE KING',
    tier: 'GOLD',
    positions: ['OL', 'TE'],
    description: 'DOMINANT RUN-BLOCKING & PUSHES',
    unlockLevel: 2,
    effect: { blockBoost: 0.18 },
  },
  {
    id: 'ANCHOR',
    name: 'ANCHOR',
    tier: 'SILVER',
    positions: ['OL'],
    description: 'EXTENDS POCKET PROTECTION VS BLITZ',
    unlockLevel: 1,
    effect: { blockBoost: 0.14 },
  },
  {
    id: 'EDGE_RUSHER',
    name: 'EDGE RUSHER',
    tier: 'GOLD',
    positions: ['DL', 'LB'],
    description: 'EXPLOSIVE FIRST STEP OFF THE SNAP',
    unlockLevel: 1,
    effect: { passRushBoost: 0.2 },
  },
  {
    id: 'RUN_STUFFER',
    name: 'RUN STUFFER',
    tier: 'SILVER',
    positions: ['DL', 'LB'],
    description: 'SHEDS BLOCKS AT LINE OF SCRIMMAGE',
    unlockLevel: 2,
    effect: { tackleBoost: 0.18 },
  },
  {
    id: 'TACKLE_MACHINE',
    name: 'TACKLE MACHINE',
    tier: 'GOLD',
    positions: ['LB', 'DB'],
    description: 'SURE WRAP-UP TACKLES IN SPACE',
    unlockLevel: 2,
    effect: { tackleBoost: 0.2 },
  },
  {
    id: 'BLITZ_SPEC',
    name: 'BLITZ SPEC',
    tier: 'SILVER',
    positions: ['LB', 'DB'],
    description: 'TIMED GAP BLITZ & SACK PRESSURE',
    unlockLevel: 3,
    effect: { passRushBoost: 0.16 },
  },
  {
    id: 'BALL_HAWK',
    name: 'BALL HAWK',
    tier: 'HOF',
    positions: ['DB', 'LB'],
    description: 'JUMP PASSING LANES FOR INTERCEPTIONS',
    unlockLevel: 3,
    effect: { coverageBoost: 0.22 },
  },
  {
    id: 'LOCKDOWN',
    name: 'LOCKDOWN',
    tier: 'GOLD',
    positions: ['DB'],
    description: 'MIRRORS WR1 & SHUTDOWN COVERAGE',
    unlockLevel: 1,
    effect: { coverageBoost: 0.18 },
  },
  {
    id: 'CLUTCH_LEG',
    name: 'CLUTCH LEG',
    tier: 'GOLD',
    positions: ['K', 'P'],
    description: 'STEADIER KICK METER UNDER PRESSURE',
    unlockLevel: 1,
    effect: { kickRangeBonus: 4 },
  },
  {
    id: 'BOMBER',
    name: 'BOMBER',
    tier: 'HOF',
    positions: ['K', 'P'],
    description: '+6 YARDS MAX FG / PUNT DISTANCE',
    unlockLevel: 3,
    effect: { kickRangeBonus: 6 },
  },
  {
    id: 'COFFIN_CORNER',
    name: 'COFFIN CORNER',
    tier: 'GOLD',
    positions: ['P'],
    description: 'PINS OPPONENTS INSIDE THE 10',
    unlockLevel: 2,
    effect: { puntPrecisionBonus: 0.25 },
  },
  {
    id: 'HANGTIME',
    name: 'HANGTIME',
    tier: 'SILVER',
    positions: ['P'],
    description: 'HIGH ARCING PUNTS CUT RETURN YARDS',
    unlockLevel: 1,
    effect: { puntPrecisionBonus: 0.16 },
  },
  {
    id: 'JET_RETURN',
    name: 'JET RETURN',
    tier: 'GOLD',
    positions: ['KR', 'PR'],
    description: 'BURST ACCELERATION ON KICK RETURNS',
    unlockLevel: 1,
    effect: { returnSpeedBonus: 0.15, jukeBoost: 0.12 },
  },
  {
    id: 'MUFF_PROOF',
    name: 'MUFF PROOF',
    tier: 'SILVER',
    positions: ['KR', 'PR'],
    description: 'CLEAN BALL SECURITY ON ALL RETURNS',
    unlockLevel: 2,
    effect: { catchRadiusBonus: 0.15 },
  },
];

export function getBadgesForPlayer(
  position: Position,
  level = 1,
  attributes: Record<string, number> = {},
  _stats?: Record<string, number>
): PlayerBadge[] {
  const attrValues = Object.values(attributes);
  const avgAttr = attrValues.length > 0 ? attrValues.reduce((a, b) => a + b, 0) / attrValues.length : 5;
  const effectiveLevel = Math.max(1, level, avgAttr >= 8 ? 4 : avgAttr >= 6.5 ? 2 : 1);

  return PLAYER_BADGES_CATALOG.filter(
    (b) => b.positions.includes(position) && effectiveLevel >= b.unlockLevel
  ).slice(0, 4);
}

export function getBadgeIdsForPlayer(
  position: Position,
  level = 1,
  attributes: Record<string, number> = {}
): PlayerBadgeId[] {
  return getBadgesForPlayer(position, level, attributes).map((b) => b.id);
}
