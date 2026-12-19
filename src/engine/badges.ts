import { Position, StatLine } from '../types/career';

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
    defenseSpeedMult: 0.92,
    defenseReactionMult: 0.88,
    qbSkillBonus: 1,
    qbScatterDeg: 3.6,
    qbReadSpeedMult: 1.12,
    simScoreBias: 0.1,
    turnoverMult: 0.8,
    rbDifficultyLevel: 1,
  },
  Medium: {
    name: 'Medium',
    defenseSpeedMult: 1.04,
    defenseReactionMult: 1.06,
    qbSkillBonus: 1,
    qbScatterDeg: 2.8,
    qbReadSpeedMult: 0.98,
    simScoreBias: 0.0,
    turnoverMult: 1.02,
    rbDifficultyLevel: 2,
  },
  Hard: {
    name: 'Hard',
    defenseSpeedMult: 1.14,
    defenseReactionMult: 1.18,
    qbSkillBonus: 0,
    qbScatterDeg: 2.1,
    qbReadSpeedMult: 0.92,
    simScoreBias: -0.06,
    turnoverMult: 1.18,
    rbDifficultyLevel: 3,
  },
  Dynamic: {
    name: 'Dynamic',
    defenseSpeedMult: 1.08,
    defenseReactionMult: 1.12,
    qbSkillBonus: 1,
    qbScatterDeg: 2.4,
    qbReadSpeedMult: 0.95,
    simScoreBias: -0.02,
    turnoverMult: 1.08,
    rbDifficultyLevel: 0,
  },
  Extreme: {
    name: 'Extreme',
    defenseSpeedMult: 1.24,
    defenseReactionMult: 1.32,
    qbSkillBonus: -1,
    qbScatterDeg: 1.4,
    qbReadSpeedMult: 0.84,
    simScoreBias: -0.14,
    turnoverMult: 1.36,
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
  | 'CLUTCH'
  | 'ESCAPE_ARTIST'
  | 'FIELD_GENERAL'
  | 'DEADEYE'
  | 'REDZONE_THREAT'
  | 'ANKLE_BREAKER'
  | 'DEEP_THREAT'
  | 'TRUCK_STICK'
  | 'WORKHORSE'
  | 'SHIFTY'
  | 'BRUISER'
  | 'SURE_HANDS'
  | 'ROUTE_TECH'
  | 'PANCAKE_KING'
  | 'ANCHOR'
  | 'BALL_HAWK'
  | 'ENFORCER'
  | 'EDGE_RUSHER'
  | 'RUN_STUFFER'
  | 'TACKLE_MACHINE'
  | 'BLITZ_SPEC'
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
  unlockHint: string;
  unlockLevel: number;
  effect: {
    passAccBonus?: number;
    throwPowerBonus?: number;
    jukeBoost?: number;
    stiffArmBoost?: number;
    catchRadiusBonus?: number;
    redzoneCatchBonus?: number;
    clutchAccuracyBonus?: number;
    scrambleSpeedBonus?: number;
    blockBoost?: number;
    passRushBoost?: number;
    tackleBoost?: number;
    forcedFumbleBoost?: number;
    coverageBoost?: number;
    kickRangeBonus?: number;
    puntPrecisionBonus?: number;
    returnSpeedBonus?: number;
  };
}

export const MAX_EQUIPPED_BADGES = 3;

export const PLAYER_BADGES_CATALOG: PlayerBadge[] = [
  // QB Badges
  {
    id: 'GUNSLINGER',
    name: 'GUNSLINGER',
    tier: 'GOLD',
    positions: ['QB'],
    description: '+16% BULLET PASS VELOCITY & TIGHT WINDOWS',
    unlockHint: 'LVL 1+ OR 250+ PASS YDS',
    unlockLevel: 1,
    effect: { throwPowerBonus: 0.16, passAccBonus: 0.08 },
  },
  {
    id: 'CLUTCH',
    name: 'CLUTCH',
    tier: 'HOF',
    positions: ['QB'],
    description: '4TH-QUARTER ACCURACY & LASER AIM BOOST',
    unlockHint: 'LVL 2+ OR 5+ PASS TDS',
    unlockLevel: 2,
    effect: { clutchAccuracyBonus: 0.35, passAccBonus: 0.12 },
  },
  {
    id: 'ESCAPE_ARTIST',
    name: 'ESCAPE ARTIST',
    tier: 'GOLD',
    positions: ['QB'],
    description: 'FASTER POCKET SCRAMBLES & EVASION CUTS',
    unlockHint: 'LVL 3+ OR 60+ RUSH YDS',
    unlockLevel: 3,
    effect: { scrambleSpeedBonus: 0.16, jukeBoost: 0.15 },
  },
  {
    id: 'DEADEYE',
    name: 'DEADEYE',
    tier: 'SILVER',
    positions: ['QB'],
    description: 'PINPOINT ACCURACY ON DEEP & SIDELINE THROWS',
    unlockHint: 'LVL 2+',
    unlockLevel: 2,
    effect: { passAccBonus: 0.1 },
  },
  {
    id: 'FIELD_GENERAL',
    name: 'FIELD GENERAL',
    tier: 'HOF',
    positions: ['QB'],
    description: 'FASTER READS & LOWER INTERCEPTION RISK',
    unlockHint: 'LVL 4+',
    unlockLevel: 4,
    effect: { passAccBonus: 0.14 },
  },

  // WR / TE / RB Core Badges
  {
    id: 'REDZONE_THREAT',
    name: 'REDZONE THREAT',
    tier: 'GOLD',
    positions: ['WR', 'TE'],
    description: 'BOOSTED CONTESTED CATCHES INSIDE THE 30',
    unlockHint: 'LVL 1+ OR 2+ REC TDS',
    unlockLevel: 1,
    effect: { redzoneCatchBonus: 0.3, catchRadiusBonus: 0.16 },
  },
  {
    id: 'ANKLE_BREAKER',
    name: 'ANKLE BREAKER',
    tier: 'HOF',
    positions: ['WR', 'TE', 'RB', 'KR', 'PR'],
    description: 'SHARPER JUKE CUTS & DEFENDER FREEZE',
    unlockHint: 'LVL 2+ OR 180+ SCRIM YDS',
    unlockLevel: 2,
    effect: { jukeBoost: 0.24 },
  },
  {
    id: 'DEEP_THREAT',
    name: 'DEEP THREAT',
    tier: 'GOLD',
    positions: ['WR', 'TE'],
    description: 'SEPARATION & YAC SPEED ON GO & POST ROUTES',
    unlockHint: 'LVL 1+ OR 150+ REC YDS',
    unlockLevel: 1,
    effect: { returnSpeedBonus: 0.1, catchRadiusBonus: 0.12 },
  },
  {
    id: 'TRUCK_STICK',
    name: 'TRUCK STICK',
    tier: 'GOLD',
    positions: ['RB', 'TE'],
    description: 'HIGHER TACKLE-BREAK & STIFF-ARM CHANCE',
    unlockHint: 'LVL 1+ OR 2+ RUSH TDS',
    unlockLevel: 1,
    effect: { stiffArmBoost: 0.28 },
  },
  {
    id: 'WORKHORSE',
    name: 'WORKHORSE',
    tier: 'GOLD',
    positions: ['RB'],
    description: 'FULL SPEED & STAMINA IN 2ND HALF CARRIES',
    unlockHint: 'LVL 3+ OR 220+ RUSH YDS',
    unlockLevel: 3,
    effect: { jukeBoost: 0.12, stiffArmBoost: 0.15 },
  },
  {
    id: 'SURE_HANDS',
    name: 'SURE HANDS',
    tier: 'SILVER',
    positions: ['WR', 'TE', 'RB'],
    description: 'WIN CONTESTED CATCHES IN TRAFFIC',
    unlockHint: 'LVL 2+',
    unlockLevel: 2,
    effect: { catchRadiusBonus: 0.18 },
  },
  {
    id: 'ROUTE_TECH',
    name: 'ROUTE TECH',
    tier: 'HOF',
    positions: ['WR', 'TE'],
    description: 'SHARP BREAKS ON SLANTS, CURLS & CORNERS',
    unlockHint: 'LVL 4+',
    unlockLevel: 4,
    effect: { jukeBoost: 0.14, catchRadiusBonus: 0.1 },
  },

  // OL
  {
    id: 'PANCAKE_KING',
    name: 'PANCAKE KING',
    tier: 'GOLD',
    positions: ['OL', 'TE'],
    description: 'DOMINANT RUN-BLOCKING & PUSHES',
    unlockHint: 'LVL 2+',
    unlockLevel: 2,
    effect: { blockBoost: 0.18 },
  },
  {
    id: 'ANCHOR',
    name: 'ANCHOR',
    tier: 'SILVER',
    positions: ['OL'],
    description: 'EXTENDS POCKET PROTECTION VS BLITZ',
    unlockHint: 'LVL 1+',
    unlockLevel: 1,
    effect: { blockBoost: 0.14 },
  },

  // DEFENSE (DL/LB/DB/CB/S)
  {
    id: 'BALL_HAWK',
    name: 'BALL HAWK',
    tier: 'HOF',
    positions: ['DB', 'CB', 'S', 'LB'],
    description: 'WIDER INTERCEPTION RADIUS & BALL BREAK',
    unlockHint: 'LVL 1+ OR 1+ DEF INT',
    unlockLevel: 1,
    effect: { coverageBoost: 0.26 },
  },
  {
    id: 'ENFORCER',
    name: 'ENFORCER',
    tier: 'GOLD',
    positions: ['DL', 'LB', 'DB', 'CB', 'S'],
    description: 'HIGHER FORCED FUMBLE & BIG-HIT CHANCE',
    unlockHint: 'LVL 2+ OR 12+ TACKLES',
    unlockLevel: 2,
    effect: { forcedFumbleBoost: 0.3, tackleBoost: 0.18 },
  },
  {
    id: 'EDGE_RUSHER',
    name: 'EDGE RUSHER',
    tier: 'GOLD',
    positions: ['DL', 'LB'],
    description: 'EXPLOSIVE SNAP BURST & BACKFIELD SACKS',
    unlockHint: 'LVL 1+ OR 2+ SACKS',
    unlockLevel: 1,
    effect: { passRushBoost: 0.24 },
  },
  {
    id: 'RUN_STUFFER',
    name: 'RUN STUFFER',
    tier: 'SILVER',
    positions: ['DL', 'LB'],
    description: 'SHEDS BLOCKS AT LINE OF SCRIMMAGE',
    unlockHint: 'LVL 3+',
    unlockLevel: 3,
    effect: { tackleBoost: 0.18 },
  },
  {
    id: 'TACKLE_MACHINE',
    name: 'TACKLE MACHINE',
    tier: 'GOLD',
    positions: ['LB', 'DB', 'CB', 'S'],
    description: 'SURE WRAP-UP TACKLES IN SPACE',
    unlockHint: 'LVL 3+',
    unlockLevel: 3,
    effect: { tackleBoost: 0.2 },
  },
  {
    id: 'LOCKDOWN',
    name: 'LOCKDOWN',
    tier: 'GOLD',
    positions: ['DB', 'CB', 'S'],
    description: 'MIRRORS WR1 & SHUTDOWN COVERAGE',
    unlockHint: 'LVL 2+',
    unlockLevel: 2,
    effect: { coverageBoost: 0.18 },
  },

  // SPECIAL TEAMS
  {
    id: 'CLUTCH_LEG',
    name: 'CLUTCH LEG',
    tier: 'GOLD',
    positions: ['K', 'P'],
    description: 'STEADIER KICK METER UNDER PRESSURE',
    unlockHint: 'LVL 1+',
    unlockLevel: 1,
    effect: { kickRangeBonus: 4 },
  },
  {
    id: 'BOMBER',
    name: 'BOMBER',
    tier: 'HOF',
    positions: ['K', 'P'],
    description: '+6 YARDS MAX FG / PUNT DISTANCE',
    unlockHint: 'LVL 3+',
    unlockLevel: 3,
    effect: { kickRangeBonus: 6 },
  },
  {
    id: 'COFFIN_CORNER',
    name: 'COFFIN CORNER',
    tier: 'GOLD',
    positions: ['P'],
    description: 'PINS OPPONENTS INSIDE THE 10',
    unlockHint: 'LVL 2+',
    unlockLevel: 2,
    effect: { puntPrecisionBonus: 0.25 },
  },
  {
    id: 'HANGTIME',
    name: 'HANGTIME',
    tier: 'SILVER',
    positions: ['P'],
    description: 'HIGH ARCING PUNTS CUT RETURN YARDS',
    unlockHint: 'LVL 1+',
    unlockLevel: 1,
    effect: { puntPrecisionBonus: 0.16 },
  },
  {
    id: 'JET_RETURN',
    name: 'JET RETURN',
    tier: 'GOLD',
    positions: ['KR', 'PR'],
    description: 'BURST ACCELERATION ON KICK RETURNS',
    unlockHint: 'LVL 1+',
    unlockLevel: 1,
    effect: { returnSpeedBonus: 0.15, jukeBoost: 0.12 },
  },
  {
    id: 'MUFF_PROOF',
    name: 'MUFF PROOF',
    tier: 'SILVER',
    positions: ['KR', 'PR'],
    description: 'CLEAN BALL SECURITY ON ALL RETURNS',
    unlockHint: 'LVL 2+',
    unlockLevel: 2,
    effect: { catchRadiusBonus: 0.15 },
  },
];

export function getCatalogBadgesForPosition(position: Position): PlayerBadge[] {
  return PLAYER_BADGES_CATALOG.filter((b) => b.positions.includes(position));
}

export function getBadgeById(id: string): PlayerBadge | undefined {
  return PLAYER_BADGES_CATALOG.find((b) => b.id === id);
}

export function evaluateEarnedBadgeIds(
  position: Position,
  level = 1,
  attributes: Record<string, number> = {},
  careerStats?: Partial<StatLine>
): PlayerBadgeId[] {
  const attrValues = Object.values(attributes);
  const avgAttr = attrValues.length > 0 ? attrValues.reduce((a, b) => a + b, 0) / attrValues.length : 5;
  const effectiveLevel = Math.max(1, level, avgAttr >= 8 ? 4 : avgAttr >= 6.5 ? 2 : 1);

  const st = careerStats ?? {};
  const unlocked = new Set<PlayerBadgeId>();

  for (const b of getCatalogBadgesForPosition(position)) {
    if (effectiveLevel >= b.unlockLevel) {
      unlocked.add(b.id);
      continue;
    }
    // Stat-driven milestone unlocks so players can earn badges via big on-field play!
    if (b.id === 'GUNSLINGER' && (st.passYards ?? 0) >= 250) unlocked.add(b.id);
    if (b.id === 'CLUTCH' && (st.passTD ?? 0) >= 5) unlocked.add(b.id);
    if (b.id === 'ESCAPE_ARTIST' && (st.rushYards ?? 0) >= 60) unlocked.add(b.id);
    if (b.id === 'REDZONE_THREAT' && (st.recTD ?? 0) >= 2) unlocked.add(b.id);
    if (b.id === 'ANKLE_BREAKER' && (st.rushYards ?? 0) + (st.recYards ?? 0) >= 180) unlocked.add(b.id);
    if (b.id === 'DEEP_THREAT' && (st.recYards ?? 0) >= 150) unlocked.add(b.id);
    if (b.id === 'TRUCK_STICK' && (st.rushTD ?? 0) >= 2) unlocked.add(b.id);
    if (b.id === 'WORKHORSE' && (st.rushYards ?? 0) >= 220) unlocked.add(b.id);
    if (b.id === 'BALL_HAWK' && (st.defInt ?? 0) >= 1) unlocked.add(b.id);
    if (b.id === 'ENFORCER' && ((st.tackles ?? 0) >= 12 || (st.forcedFumbles ?? 0) >= 1)) unlocked.add(b.id);
    if (b.id === 'EDGE_RUSHER' && (st.sacks ?? 0) >= 2) unlocked.add(b.id);
  }

  return Array.from(unlocked);
}

export function getBadgesForPlayer(
  position: Position,
  level = 1,
  attributes: Record<string, number> = {},
  careerStats?: Partial<StatLine>
): PlayerBadge[] {
  const earnedIds = evaluateEarnedBadgeIds(position, level, attributes, careerStats);
  return earnedIds
    .map((id) => getBadgeById(id))
    .filter((b): b is PlayerBadge => Boolean(b))
    .slice(0, 4);
}

export function getBadgeIdsForPlayer(
  position: Position,
  level = 1,
  attributes: Record<string, number> = {},
  careerStats?: Partial<StatLine>
): PlayerBadgeId[] {
  return evaluateEarnedBadgeIds(position, level, attributes, careerStats).slice(0, MAX_EQUIPPED_BADGES);
}
