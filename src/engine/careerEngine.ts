import {
  Archetype,
  AwardCeremonyItem,
  BroadcastNetwork,
  CareerEra,
  CareerModeRole,
  CareerSave,
  CfpBracketSize,
  CoachObjective,
  CombineDrillResults,
  CommissionerConfig,
  CommissionerDraftPick,
  CommissionerDraftState,
  CommissionerFixture,
  CommissionerFreeAgent,
  CommissionerGameBoxScore,
  CommissionerChatterItem,
  CommissionerDecisionItem,
  CommissionerInjuryEvent,
  CommissionerOnFieldRules,
  CommissionerPlayerBoxLine,
  CommissionerPlayerStatLine,
  CommissionerPlayoffBracket,
  CommissionerPlayoffMatchup,
  CommissionerProgressionEntry,
  CommissionerRetiredPlayer,
  CommissionerRosterPlayer,
  CommissionerRuleBallot,
  CommissionerRuleCategory,
  CommissionerRuleProposal,
  CommissionerRuleStrategyPlan,
  CommissionerTeamStrategy,
  CommissionerTradeProposal,
  Coordinator,
  DuoChemistryEntry,
  DuoChemistryTier,
  FrontOfficeState,
  HeismanFinalist,
  LeagueTeam,
  OfferOption,
  PlayerAttributes,
  PlayerRecords,
  Position,
  ScheduleGame,
  SeasonRecapSummary,
  StandingsRow,
  StatLine,
  Teammate,
  WeatherType,
} from '../types/career';
import {
  COLLEGE_TEAMS,
  getTeamById,
  getTeamByIdForEra,
  getTeamsForEra,
  HIGH_SCHOOL_TEAMS,
  isKnownTeamId,
  NFL_TEAMS,
} from '../data/teams';
import { generatePlayerDilemma } from '../data/dilemmas';
import { getLifestylePerks } from '../data/shopping';
import { REAL_ROSTERS_BY_TEAM } from '../data/realRosters';
import { evaluateEarnedBadgeIds, getBadgeById, MAX_EQUIPPED_BADGES } from './badges';
import { getDefaultCustomPlaybook } from './playbookEngine';
import {
  advanceLifeAfterMatch,
  ensureLifeState,
  MAX_WEEKLY_ACTION_POINTS,
  resetLifeForNewSeason,
} from './phoneSocialEngine';

export const POSITIONS: {
  id: Position;
  label: string;
  unit: 'OFFENSE' | 'DEFENSE' | 'SPECIAL';
  skillName: string;
  archetypes: Archetype[];
  description: string;
}[] = [
  {
    id: 'QB',
    label: 'Quarterback',
    unit: 'OFFENSE',
    skillName: 'Throwing',
    archetypes: ['Pocket Passer', 'Dual-Threat', 'Gunslinger'],
    description: 'Command the Retro Bowl offense: read coverages, drop dimes, and scramble for first downs.',
  },
  {
    id: 'RB',
    label: 'Running Back',
    unit: 'OFFENSE',
    skillName: 'Catching',
    archetypes: ['Elusive Back', 'Power Back', 'Receiving Back'],
    description: 'Take handoffs & checkdowns, slip defenders with crisp cuts, break tackles, and dive for TDs.',
  },
  {
    id: 'WR',
    label: 'Wide Receiver',
    unit: 'OFFENSE',
    skillName: 'Catching',
    archetypes: ['Deep Threat', 'Route Technician', 'Playmaker'],
    description: 'Run sharp Retro Bowl routes, haul in deep bombs, and turn short slants into house calls.',
  },
  {
    id: 'TE',
    label: 'Tight End',
    unit: 'OFFENSE',
    skillName: 'Catching',
    archetypes: ['Vertical Threat', 'Blocking TE', 'Playmaker'],
    description: 'Split snaps between seam/flat routes, red-zone catches, and tough edge blocking.',
  },
  {
    id: 'OL',
    label: 'Offensive Lineman',
    unit: 'OFFENSE',
    skillName: 'Blocking',
    archetypes: ['Pass Protector', 'Road Grader'],
    description: 'Anchor the pocket, seal edge rushers, deliver pancake blocks, and protect QB1.',
  },
  {
    id: 'DL',
    label: 'Defensive Lineman',
    unit: 'DEFENSE',
    skillName: 'Tackling',
    archetypes: ['Speed Rusher', 'Power Interior'],
    description: 'Win off the snap, shed blocks in the trenches, stuff runs, and sack the quarterback.',
  },
  {
    id: 'LB',
    label: 'Linebacker',
    unit: 'DEFENSE',
    skillName: 'Tackling',
    archetypes: ['Field General', 'Pass Rush OLB'],
    description: 'Read run vs. pass, fill gaps for TFLs, blitz the pocket, or jump middle routes.',
  },
  {
    id: 'DB',
    label: 'Defensive Back',
    unit: 'DEFENSE',
    skillName: 'Tackling',
    archetypes: ['Lockdown Corner', 'Ball Hawk', 'Box Safety'],
    description: 'Lock down WR1 routes, hawk deep passes for Pick-6s, and deliver open-field tackles.',
  },
  {
    id: 'K',
    label: 'Kicker',
    unit: 'SPECIAL',
    skillName: 'Kicking',
    archetypes: ['Big Leg'],
    description: 'Master the Retro Bowl kick arrow to drill clutch 50+ yard FGs and automatic PATs.',
  },
  {
    id: 'P',
    label: 'Punter',
    unit: 'SPECIAL',
    skillName: 'Kicking',
    archetypes: ['Coffin Corner', 'Big Leg'],
    description: 'Pin opponents inside the 10-yard line with booming hangtime and directional coffin kicks.',
  },
  {
    id: 'KR',
    label: 'Kick Returner',
    unit: 'SPECIAL',
    skillName: 'Catching',
    archetypes: ['Return Specialist', 'Elusive Back'],
    description: 'Field deep kickoffs, hit the wedge at full speed, and break electric return touchdowns.',
  },
  {
    id: 'PR',
    label: 'Punt Returner',
    unit: 'SPECIAL',
    skillName: 'Catching',
    archetypes: ['Return Specialist', 'Playmaker'],
    description: 'Track high punts cleanly, make the first gunner miss, and flip field position.',
  },
];

const FIRST_NAMES = [
  'Marcus', 'Jalen', 'Trey', 'Caleb', 'Darius', 'Devon', 'Bryce', 'Kyler',
  'Trevor', 'Malik', 'Cooper', 'Jordan', 'Isaiah', 'Landon', 'Xavier', 'Tyreek',
  'Micah', 'Cole', 'Cam', 'Garrett', 'Devin', 'Justin', 'Chase', 'Aiden',
  'Brock', 'Jaxon', 'Braxton', 'Tanner', 'Gavin', 'Zion', 'Nolan', 'Grant',
];

const LAST_NAMES = [
  'Vance', 'Mercer', 'Jackson', 'Williams', 'Carter', 'Brooks', 'Hayes', 'Mitchell',
  'Sullivan', 'Ramirez', 'Washington', 'Coleman', 'Henderson', 'Foster', 'Bryant',
  'Sanders', 'Patterson', 'Simmons', 'Jenkins', 'Bennett', 'Price', 'Reed', 'Howard',
  'Douglas', 'Wallace', 'Griffin', 'Kelley', 'Dawson', 'Bishop', 'Tucker',
];

const COACH_FIRST = ['Dan', 'Mike', 'Kyle', 'Sean', 'John', 'Nick', 'Ryan', 'Matt', 'Kirby', 'Lincoln', 'Todd', 'Steve'];
const COACH_LAST = ['Campbell', 'Shanahan', 'Harbaugh', 'Tomlin', 'Reid', 'Smart', 'Day', 'Saban', 'McVay', 'Ryans', 'Lanning', 'Freeman'];
const COACH_TRAITS = ['Motivator', 'Talent Spotter', 'Physio', 'Likeable', 'Experience', 'Positive', 'None'];
const PLAYER_TRAITS = ['Clutch Gene', 'Iron Man', 'Captain', 'Route Artist', 'Ball Hawk', 'Bulldozer', 'Film Junkie'];

export const SKIN_TONES = ['#f5d0b5', '#e0ac82', '#c68642', '#8d5524', '#5c3818'];
export const HAIR_COLORS = ['#18181b', '#451a03', '#78350f', '#ca8a04', '#991b1b', '#e2e8f0'];

export function emptyStats(): StatLine {
  return {
    games: 0,
    passAtt: 0,
    passComp: 0,
    passYards: 0,
    passTD: 0,
    interceptions: 0,
    rushAtt: 0,
    rushYards: 0,
    rushTD: 0,
    receptions: 0,
    targets: 0,
    recYards: 0,
    recTD: 0,
    blocks: 0,
    pancakes: 0,
    sacksAllowed: 0,
    tackles: 0,
    tfl: 0,
    sacks: 0,
    defInt: 0,
    passDeflections: 0,
    forcedFumbles: 0,
    fgMade: 0,
    fgAtt: 0,
    fgLong: 0,
    xpMade: 0,
    xpAtt: 0,
    fumbles: 0,
    longestPlay: 0,
    mvpAwards: 0,
  };
}

export function addStats(a: StatLine, b: Partial<StatLine>): StatLine {
  const next = { ...a };
  (Object.keys(b) as (keyof StatLine)[]).forEach((k) => {
    const val = b[k] ?? 0;
    if (k === 'longestPlay' || k === 'fgLong') {
      next[k] = Math.max(next[k], val);
    } else {
      next[k] += val;
    }
  });
  return next;
}

export function calcNextLevelXp(curXpToNext: number): number {
  const cur = Number.isFinite(Number(curXpToNext)) && Number(curXpToNext) > 0 ? Number(curXpToNext) : 260;
  return Math.max(120, Math.round(cur * 1.24 + 55));
}

export function calcMatchXp(gameRating: number, won: boolean, xpBonusPct = 0): number {
  const r = Math.max(1, Math.min(10, Number(gameRating) || 5));
  const baseXP = Math.round(18 + r * 4.5 + (won ? 10 : 3));
  return Math.max(10, Math.round(baseXP * (1 + (Number(xpBonusPct) || 0) / 100)));
}

export const MAX_WEEKLY_TRAINING_REPS = 5;

export function calcTrainingDrillXp(pts: number, xpBonusPct = 0): number {
  const cleanPts = Math.max(0, Math.min(5, Math.round(Number(pts) || 0)));
  const baseXP = Math.round(24 + cleanPts * 8);
  return Math.max(10, Math.round(baseXP * (1 + (Number(xpBonusPct) || 0) / 100)));
}

export function getDefaultFrontOffice(era: CareerEra): FrontOfficeState {
  return {
    cc: 0,
    salaryCapM: era === 'NFL' ? 200 : 150,
    stadiumLevel: 2,
    trainingLevel: 2,
    rehabLevel: 2,
    draftPicks: [1, 1, 1],
  };
}

export function getDefaultPlayerRecords(): PlayerRecords {
  return {
    longestPassPlay: 0,
    longestRushPlay: 0,
    longestPassTd: 0,
    longestRushTd: 0,
    longestPassAir: 0,
    longestFg: 0,
    bestPassGame: 0,
    bestPassSeason: 0,
    bestPassCareer: 0,
    bestRecGame: 0,
    bestRecSeason: 0,
    bestRecCareer: 0,
    bestRushGame: 0,
    bestRushSeason: 0,
    bestRushCareer: 0,
    mostTacklesGame: 0,
    mostSacksGame: 0,
    mostIntsGame: 0,
  };
}

export function recordPlayerStatRecords(
  existing: PlayerRecords | undefined,
  matchStats: Partial<StatLine>,
  seasonStats: StatLine,
  careerStats: StatLine
): PlayerRecords {
  const cur = { ...getDefaultPlayerRecords(), ...(existing || {}) };
  const passYds = Math.max(0, Math.round(Number(matchStats.passYards) || 0));
  const rushYds = Math.max(0, Math.round(Number(matchStats.rushYards) || 0));
  const recYds = Math.max(0, Math.round(Number(matchStats.recYards) || 0));
  const longPlay = Math.max(0, Math.round(Number(matchStats.longestPlay) || 0));
  const fgLong = Math.max(0, Math.round(Number(matchStats.fgLong) || 0));
  const tackles = Math.max(0, Math.round(Number(matchStats.tackles) || 0));
  const sacks = Math.max(0, Math.round(Number(matchStats.sacks) || 0));
  const defInt = Math.max(0, Math.round(Number(matchStats.defInt) || 0));

  const longPass = passYds > 0 ? longPlay : 0;
  const longRush = rushYds > 0 ? longPlay : 0;
  const longPassTd = (Number(matchStats.passTD) || 0) > 0 ? longPlay : 0;
  const longRushTd = (Number(matchStats.rushTD) || 0) > 0 ? longPlay : 0;
  const longAir = passYds > 0 ? Math.min(72, Math.max(0, Math.round(longPlay * 0.78))) : 0;

  return {
    longestPassPlay: Math.max(cur.longestPassPlay || 0, longPass),
    longestRushPlay: Math.max(cur.longestRushPlay || 0, longRush),
    longestPassTd: Math.max(cur.longestPassTd || 0, longPassTd),
    longestRushTd: Math.max(cur.longestRushTd || 0, longRushTd),
    longestPassAir: Math.max(cur.longestPassAir || 0, longAir),
    longestFg: Math.max(cur.longestFg || 0, fgLong),
    bestPassGame: Math.max(cur.bestPassGame || 0, passYds),
    bestPassSeason: Math.max(cur.bestPassSeason || 0, Math.round(Number(seasonStats.passYards) || 0)),
    bestPassCareer: Math.max(cur.bestPassCareer || 0, Math.round(Number(careerStats.passYards) || 0)),
    bestRecGame: Math.max(cur.bestRecGame || 0, recYds),
    bestRecSeason: Math.max(cur.bestRecSeason || 0, Math.round(Number(seasonStats.recYards) || 0)),
    bestRecCareer: Math.max(cur.bestRecCareer || 0, Math.round(Number(careerStats.recYards) || 0)),
    bestRushGame: Math.max(cur.bestRushGame || 0, rushYds),
    bestRushSeason: Math.max(cur.bestRushSeason || 0, Math.round(Number(seasonStats.rushYards) || 0)),
    bestRushCareer: Math.max(cur.bestRushCareer || 0, Math.round(Number(careerStats.rushYards) || 0)),
    mostTacklesGame: Math.max(cur.mostTacklesGame || 0, tackles),
    mostSacksGame: Math.max(cur.mostSacksGame || 0, sacks),
    mostIntsGame: Math.max(cur.mostIntsGame || 0, defInt),
  };
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomName(): string {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

export function getSkillLabel(pos: Position): string {
  if (pos === 'DB' || pos === 'CB' || pos === 'S') return 'Tackling';
  if (pos === 'P') return 'Kicking';
  if (pos === 'KR' || pos === 'PR') return 'Catching';
  return POSITIONS.find((p) => p.id === pos)?.skillName ?? 'Skill';
}

export const POSITION_RATING_CAPS: Record<
  Position,
  { speed: number; strength: number; stamina: number; skill: number; footballIq: number; clutch: number; maxSum: number }
> = {
  QB: { speed: 7, strength: 10, stamina: 10, skill: 10, footballIq: 10, clutch: 10, maxSum: 57 },
  RB: { speed: 10, strength: 9, stamina: 9, skill: 7, footballIq: 9, clutch: 10, maxSum: 54 },
  WR: { speed: 10, strength: 6, stamina: 8, skill: 10, footballIq: 9, clutch: 10, maxSum: 53 },
  TE: { speed: 7, strength: 8, stamina: 10, skill: 8, footballIq: 9, clutch: 9, maxSum: 51 },
  OL: { speed: 5, strength: 10, stamina: 10, skill: 10, footballIq: 10, clutch: 9, maxSum: 54 },
  DL: { speed: 6, strength: 10, stamina: 10, skill: 10, footballIq: 9, clutch: 9, maxSum: 54 },
  LB: { speed: 8, strength: 8, stamina: 10, skill: 8, footballIq: 10, clutch: 9, maxSum: 53 },
  DB: { speed: 10, strength: 6, stamina: 10, skill: 9, footballIq: 10, clutch: 10, maxSum: 55 },
  CB: { speed: 10, strength: 6, stamina: 10, skill: 9, footballIq: 10, clutch: 10, maxSum: 55 },
  S: { speed: 9, strength: 7, stamina: 10, skill: 8, footballIq: 10, clutch: 10, maxSum: 54 },
  K: { speed: 6, strength: 10, stamina: 10, skill: 10, footballIq: 9, clutch: 10, maxSum: 55 },
  P: { speed: 6, strength: 10, stamina: 10, skill: 10, footballIq: 9, clutch: 10, maxSum: 55 },
  KR: { speed: 10, strength: 6, stamina: 9, skill: 9, footballIq: 9, clutch: 10, maxSum: 53 },
  PR: { speed: 10, strength: 6, stamina: 9, skill: 9, footballIq: 10, clutch: 10, maxSum: 54 },
};

export type BuildPotentialTier = '2_5' | '25_45' | '3_4';

export function getMoraleInfo(morale: number): {
  frame: number;
  label: string;
  textClass: string;
} {
  // Exact Retro Bowl spr_attitude frame order (0=Toxic .. 6=Exceptional)
  if (morale <= 15) return { frame: 0, label: 'Toxic', textClass: 'text-rose-400' };
  if (morale <= 30) return { frame: 1, label: 'Bad', textClass: 'text-orange-400' };
  if (morale <= 45) return { frame: 2, label: 'Poor', textClass: 'text-amber-400' };
  if (morale <= 60) return { frame: 3, label: 'Okay', textClass: 'text-slate-300' };
  if (morale <= 75) return { frame: 4, label: 'Good', textClass: 'text-sky-300' };
  if (morale <= 90) return { frame: 5, label: 'Happy', textClass: 'text-emerald-300' };
  return { frame: 6, label: 'Exceptional', textClass: 'text-[#fde047]' };
}

export function getBaseAttributes(pos: Position, archetype: Archetype): {
  attrs: PlayerAttributes;
  max: PlayerAttributes;
} {
  let speed = 4;
  let strength = 4;
  let stamina = 4;
  let skill = 4;
  let footballIq = 4;
  let clutch = 4;

  if (pos === 'QB') {
    speed = archetype === 'Dual-Threat' ? 5 : 3;
    strength = archetype === 'Gunslinger' ? 5 : 4;
    skill = 5;
    footballIq = archetype === 'Pocket Passer' ? 6 : 5;
    clutch = 5;
  } else if (pos === 'RB') {
    speed = archetype === 'Elusive Back' ? 6 : 4;
    strength = archetype === 'Power Back' ? 6 : 4;
    skill = archetype === 'Receiving Back' ? 5 : 4;
    footballIq = 4;
    clutch = 4;
  } else if (pos === 'WR') {
    speed = archetype === 'Deep Threat' ? 6 : 5;
    strength = 3;
    skill = archetype === 'Route Technician' ? 5 : 4;
    footballIq = archetype === 'Route Technician' ? 5 : 4;
    clutch = archetype === 'Playmaker' ? 5 : 4;
  } else if (pos === 'TE') {
    speed = 4;
    strength = archetype === 'Blocking TE' ? 6 : 5;
    skill = 4;
    footballIq = 5;
    clutch = 4;
  } else if (pos === 'OL') {
    speed = 2;
    strength = 6;
    stamina = 5;
    skill = 5;
    footballIq = 5;
    clutch = 4;
  } else if (pos === 'DL') {
    speed = archetype === 'Speed Rusher' ? 5 : 3;
    strength = 6;
    skill = 4;
    footballIq = 4;
    clutch = 4;
  } else if (pos === 'LB') {
    speed = 5;
    strength = 5;
    skill = 4;
    footballIq = archetype === 'Field General' ? 6 : 4;
    clutch = 4;
  } else if (pos === 'DB' || pos === 'CB' || pos === 'S') {
    speed = 6;
    strength = pos === 'S' || archetype === 'Box Safety' ? 4 : 3;
    skill = 4;
    footballIq = archetype === 'Ball Hawk' ? 6 : 5;
    clutch = 5;
  } else if (pos === 'K' || pos === 'P') {
    speed = 2;
    strength = 5;
    stamina = 5;
    skill = 5;
    footballIq = pos === 'P' ? 5 : 4;
    clutch = 6;
  } else if (pos === 'KR' || pos === 'PR') {
    speed = 6;
    strength = 3;
    stamina = 5;
    skill = 5;
    footballIq = pos === 'PR' ? 5 : 4;
    clutch = 5;
  }

  const caps = POSITION_RATING_CAPS[pos];
  return {
    attrs: {
      speed: Math.min(caps.speed, speed),
      strength: Math.min(caps.strength, strength),
      stamina: Math.min(caps.stamina, stamina),
      skill: Math.min(caps.skill, skill),
      footballIq: Math.min(caps.footballIq, footballIq),
      clutch: Math.min(caps.clutch, clutch),
    },
    max: {
      speed: Math.min(caps.speed, speed + 4),
      strength: Math.min(caps.strength, strength + 4),
      stamina: Math.min(caps.stamina, stamina + 5),
      skill: caps.skill,
      footballIq: caps.footballIq,
      clutch: caps.clutch,
    },
  };
}

export function calculateStarRating(attrs: PlayerAttributes, pos?: Position): number {
  const maxSum = (pos && POSITION_RATING_CAPS[pos]?.maxSum) || 54;
  const sum =
    (Number(attrs?.speed) || 3) +
    (Number(attrs?.strength) || 3) +
    (Number(attrs?.stamina) || 3) +
    (Number(attrs?.skill) || 3) +
    (Number(attrs?.footballIq) || 5) +
    (Number(attrs?.clutch) || 5);
  const halfStars = Math.max(2, Math.min(10, Math.round((sum / Math.max(1, maxSum)) * 10)));
  return halfStars / 2;
}

export function generatePlayerBuildPreset(
  pos: Position,
  archetype: Archetype,
  tier: BuildPotentialTier,
  era: Exclude<CareerEra, 'RETIRED'>
): {
  attrs: PlayerAttributes;
  max: PlayerAttributes;
  bonusPoints: number;
} {
  const caps = POSITION_RATING_CAPS[pos];
  const base = getBaseAttributes(pos, archetype).attrs;
  const keys: (keyof PlayerAttributes)[] = ['skill', 'speed', 'strength', 'stamina', 'footballIq', 'clutch'];

  const targetStartStars = tier === '2_5' ? 2.0 : tier === '25_45' ? 2.5 : 3.0;
  const targetMaxStars = tier === '2_5' ? 5.0 : tier === '25_45' ? 4.5 : 4.0;

  const targetStartSum = Math.max(
    14,
    Math.round((targetStartStars * 2 * caps.maxSum) / 10) + (Math.random() < 0.35 ? -1 : Math.random() < 0.35 ? 1 : 0)
  );
  const targetMaxSum = Math.min(
    caps.maxSum,
    Math.max(targetStartSum + 6, Math.round((targetMaxStars * 2 * caps.maxSum) / 10))
  );

  const sumOf = (o: PlayerAttributes) =>
    o.speed + o.strength + o.stamina + o.skill + o.footballIq + o.clutch;

  const max: PlayerAttributes = {
    speed: Math.min(caps.speed, Math.max(4, caps.speed - Math.floor(Math.random() * 2))),
    strength: Math.min(caps.strength, Math.max(4, caps.strength - Math.floor(Math.random() * 2))),
    stamina: Math.min(caps.stamina, Math.max(5, caps.stamina - Math.floor(Math.random() * 2))),
    skill: Math.min(caps.skill, Math.max(5, caps.skill - Math.floor(Math.random() * 2))),
    footballIq: Math.min(caps.footballIq, Math.max(5, caps.footballIq - Math.floor(Math.random() * 2))),
    clutch: Math.min(caps.clutch, Math.max(5, caps.clutch - Math.floor(Math.random() * 2))),
  };

  let guard = 0;
  while (sumOf(max) > targetMaxSum && guard < 60) {
    guard++;
    const k = keys[Math.floor(Math.random() * keys.length)];
    if (max[k] > 3) max[k] -= 1;
  }
  guard = 0;
  while (sumOf(max) < targetMaxSum && guard < 60) {
    guard++;
    const k = keys[Math.floor(Math.random() * keys.length)];
    if (max[k] < caps[k]) max[k] += 1;
  }

  const attrs: PlayerAttributes = {
    speed: Math.max(1, Math.min(max.speed, base.speed + Math.floor(Math.random() * 3) - 1)),
    strength: Math.max(1, Math.min(max.strength, base.strength + Math.floor(Math.random() * 3) - 1)),
    stamina: Math.max(1, Math.min(max.stamina, base.stamina + Math.floor(Math.random() * 3) - 1)),
    skill: Math.max(1, Math.min(max.skill, base.skill + Math.floor(Math.random() * 3) - 1)),
    footballIq: Math.max(1, Math.min(max.footballIq, base.footballIq + Math.floor(Math.random() * 3) - 1)),
    clutch: Math.max(1, Math.min(max.clutch, base.clutch + Math.floor(Math.random() * 3) - 1)),
  };

  guard = 0;
  while (sumOf(attrs) > targetStartSum && guard < 60) {
    guard++;
    const k = keys[Math.floor(Math.random() * keys.length)];
    if (attrs[k] > 2) attrs[k] -= 1;
  }
  guard = 0;
  while (sumOf(attrs) < targetStartSum && guard < 60) {
    guard++;
    const k = keys[Math.floor(Math.random() * keys.length)];
    if (attrs[k] < max[k]) attrs[k] += 1;
  }

  const bonusPoints = era === 'HIGH_SCHOOL' ? 5 : era === 'COLLEGE' ? 6 : 7;
  return { attrs, max, bonusPoints };
}

export function getTeamRank(save: CareerSave, targetTeamId: string): {
  rank: number;
  total: number;
  wins: number;
  losses: number;
  hasGames: boolean;
} {
  let candidateRows = Object.values(save.standings);
  if (save.era === 'COLLEGE') {
    const targetSub = getTeamByIdForEra(targetTeamId, 'COLLEGE').subdivision ?? 'FBS';
    const subRows = candidateRows.filter((r) => (getTeamByIdForEra(r.teamId, 'COLLEGE').subdivision ?? 'FBS') === targetSub);
    if (subRows.length > 0) candidateRows = subRows;
  }
  const rows =
    save.era === 'COLLEGE'
      ? sortCollegeTop25Rows(candidateRows, save.standings)
      : sortStandingsRows(candidateRows);
  const idx = rows.findIndex((r) => r.teamId === targetTeamId);
  const row = save.standings[targetTeamId] ?? { wins: 0, losses: 0, ties: 0 };
  const totalPlayed = Object.values(save.standings).reduce(
    (sum, r) => sum + r.wins + r.losses + r.ties,
    0
  );
  return {
    rank: idx >= 0 ? idx + 1 : rows.length,
    total: Math.max(1, rows.length),
    wins: row.wins,
    losses: row.losses,
    hasGames: totalPlayed > 0,
  };
}

export function getPlayerRank(save: CareerSave): {
  rank: number;
  poolSize: number;
  label: string;
} {
  const pos = save.player.position;
  const st = save.seasonStats;
  const games = Math.max(1, st.games);
  const myTeamInfo = getTeamRank(save, save.teamId);

  let statMomentum = 0;
  if (pos === 'QB') {
    statMomentum = (st.passYards / games) * 0.08 + ((st.passTD + st.rushTD) / games) * 6 - st.interceptions * 1.5;
  } else if (pos === 'RB') {
    statMomentum = ((st.rushYards + st.recYards) / games) * 0.14 + ((st.rushTD + st.recTD) / games) * 7;
  } else if (pos === 'WR' || pos === 'TE') {
    statMomentum = (st.recYards / games) * 0.16 + (st.recTD / games) * 7;
  } else if (pos === 'OL') {
    statMomentum = (st.blocks / games) * 3.5 + (st.pancakes / games) * 6;
  } else if (pos === 'K' || pos === 'P') {
    statMomentum = (st.fgMade / games) * 7 + (st.fgLong >= 45 ? 4 : 0) + (st.tackles / games) * 2;
  } else if (pos === 'KR' || pos === 'PR') {
    statMomentum = ((st.rushYards + st.recYards) / games) * 0.16 + ((st.rushTD + st.recTD) / games) * 9;
  } else {
    statMomentum = (st.tackles / games) * 3.2 + ((st.sacks * 2 + st.defInt * 3 + st.passDeflections) / games) * 6;
  }

  const poolSize = save.era === 'HIGH_SCHOOL' ? 50 : save.era === 'COLLEGE' ? 48 : 32;
  const ratingFactor = save.player.starRating * 9.5;
  const teamBoost = Math.max(0, 12 - myTeamInfo.rank);
  const overallScore = Math.min(100, ratingFactor + (st.games > 0 ? statMomentum : 10) + teamBoost);
  const rank = Math.max(1, Math.min(poolSize, Math.round(poolSize - (overallScore / 100) * (poolSize - 1))));

  const label =
    save.era === 'HIGH_SCHOOL'
      ? `${save.selectedState} ${pos} Rank`
      : save.era === 'COLLEGE'
        ? `National ${pos} Rank`
        : `NFL ${pos} Rank`;

  return { rank, poolSize, label };
}

export function generateCoaches(era: Exclude<CareerEra, 'RETIRED'>): {
  hc: Coordinator;
  of: Coordinator;
  df: Coordinator;
} {
  const base = era === 'HIGH_SCHOOL' ? 3 : era === 'COLLEGE' ? 4 : 4;
  return {
    hc: {
      name: `${pick(COACH_FIRST)} ${pick(COACH_LAST)}`,
      role: 'HC',
      rating: base,
      trait: pick(COACH_TRAITS),
      age: 42 + Math.floor(Math.random() * 18),
    },
    of: {
      name: `${pick(COACH_FIRST)} ${pick(COACH_LAST)}`,
      role: 'OF',
      rating: Math.max(2, base - (Math.random() > 0.5 ? 0 : 1)),
      trait: pick(COACH_TRAITS),
      age: 34 + Math.floor(Math.random() * 18),
    },
    df: {
      name: `${pick(COACH_FIRST)} ${pick(COACH_LAST)}`,
      role: 'DF',
      rating: Math.max(2, base - (Math.random() > 0.5 ? 0 : 1)),
      trait: pick(COACH_TRAITS),
      age: 35 + Math.floor(Math.random() * 18),
    },
  };
}

export function generateRoster(
  era: Exclude<CareerEra, 'RETIRED'>,
  playerPos: Position,
  team: LeagueTeam,
  isCoach = false
): Teammate[] {
  const normalizedPos: Position =
    playerPos === 'CB' || playerPos === 'S'
      ? 'DB'
      : playerPos === 'KR' || playerPos === 'PR'
        ? 'WR'
        : playerPos;

  const requiredDepth: Position[] = [
    'QB', 'QB', 'QB', 'QB',
    'RB', 'RB', 'RB', 'RB',
    'WR', 'WR', 'WR', 'WR', 'WR', 'WR',
    'TE', 'TE', 'TE', 'TE',
    'OL', 'OL', 'OL', 'OL', 'OL', 'OL', 'OL',
    'DL', 'DL', 'DL', 'DL', 'DL', 'DL',
    'LB', 'LB', 'LB', 'LB', 'LB',
    'DB', 'DB', 'DB', 'DB', 'DB', 'DB',
    'K', 'K', 'P', 'P',
  ];

  const baseAge = era === 'HIGH_SCHOOL' ? 16 : era === 'COLLEGE' ? 19 : 22;
  const teamOverall = ((Number(team.offense) || 6) + (Number(team.defense) || 6)) / 20;
  const keys: (keyof PlayerAttributes)[] = ['skill', 'speed', 'strength', 'stamina', 'footballIq', 'clutch'];
  const sumOf = (o: PlayerAttributes) =>
    o.speed + o.strength + o.stamina + o.skill + o.footballIq + o.clutch;

  const usedJerseys = new Set<number>();
  const usedNames = new Set<string>();
  const pickUniqueJersey = (pos: Position, idx: number): number => {
    const start =
      pos === 'QB' ? 1 :
      pos === 'RB' ? 20 :
      pos === 'WR' ? 80 :
      pos === 'TE' ? 84 :
      pos === 'OL' ? 60 :
      pos === 'DL' ? 90 :
      pos === 'LB' ? 50 :
      pos === 'DB' || pos === 'CB' || pos === 'S' ? 21 :
      pos === 'P' ? 4 : 3;
    for (let k = 0; k < 40; k++) {
      const cand = ((start + idx + k) % 98) + 1;
      if (!usedJerseys.has(cand)) {
        usedJerseys.add(cand);
        return cand;
      }
    }
    return ((start + idx) % 98) + 1;
  };
  const pickUniqueName = (): string => {
    for (let k = 0; k < 25; k++) {
      const nm = randomName();
      if (!usedNames.has(nm)) {
        usedNames.add(nm);
        return nm;
      }
    }
    return randomName();
  };

  const makeGeneratedTeammate = (pos: Position, idx: number): Teammate => {
    const caps = POSITION_RATING_CAPS[pos] ?? POSITION_RATING_CAPS.WR;
    const age = baseAge + Math.floor(Math.random() * (era === 'NFL' ? 9 : 3));
    const isYoung = age <= baseAge + 2;
    const rawStars = 2.0 + teamOverall * (era === 'HIGH_SCHOOL' ? 1.9 : 2.5) + (Math.random() * 1.3 - 0.65);
    const maxEraStar = era === 'HIGH_SCHOOL' ? 3.5 : 5.0;
    const targetStars = Math.max(
      1.5,
      Math.min(maxEraStar, Math.round(rawStars * 2) / 2)
    );
    const potStars = Math.max(
      targetStars,
      Math.min(5.0, targetStars + (isYoung ? (Math.random() < 0.7 ? 1.0 : 0.5) : Math.random() < 0.35 ? 0.5 : 0))
    );

    const targetSum = Math.max(12, Math.round((targetStars * 2 * caps.maxSum) / 10));
    const potSum = Math.min(caps.maxSum, Math.max(targetSum, Math.round((potStars * 2 * caps.maxSum) / 10)));

    const maxAttrs: PlayerAttributes = {
      speed: Math.min(caps.speed, Math.max(3, Math.round(caps.speed * (0.65 + Math.random() * 0.35)))),
      strength: Math.min(caps.strength, Math.max(3, Math.round(caps.strength * (0.65 + Math.random() * 0.35)))),
      stamina: Math.min(caps.stamina, Math.max(4, Math.round(caps.stamina * (0.65 + Math.random() * 0.35)))),
      skill: Math.min(caps.skill, Math.max(4, Math.round(caps.skill * (0.65 + Math.random() * 0.35)))),
      footballIq: Math.min(caps.footballIq, Math.max(4, Math.round(caps.footballIq * (0.65 + Math.random() * 0.35)))),
      clutch: Math.min(caps.clutch, Math.max(4, Math.round(caps.clutch * (0.65 + Math.random() * 0.35)))),
    };
    let g = 0;
    while (sumOf(maxAttrs) < potSum && g < 60) {
      g++;
      const k = keys[Math.floor(Math.random() * keys.length)];
      if (maxAttrs[k] < caps[k]) maxAttrs[k] += 1;
    }
    g = 0;
    while (sumOf(maxAttrs) > potSum && g < 60) {
      g++;
      const k = keys[Math.floor(Math.random() * keys.length)];
      if (maxAttrs[k] > 3) maxAttrs[k] -= 1;
    }

    const attrs: PlayerAttributes = {
      speed: Math.max(2, Math.min(maxAttrs.speed, maxAttrs.speed - Math.floor(Math.random() * 3))),
      strength: Math.max(2, Math.min(maxAttrs.strength, maxAttrs.strength - Math.floor(Math.random() * 3))),
      stamina: Math.max(2, Math.min(maxAttrs.stamina, maxAttrs.stamina - Math.floor(Math.random() * 3))),
      skill: Math.max(2, Math.min(maxAttrs.skill, maxAttrs.skill - Math.floor(Math.random() * 3))),
      footballIq: Math.max(2, Math.min(maxAttrs.footballIq, maxAttrs.footballIq - Math.floor(Math.random() * 3))),
      clutch: Math.max(2, Math.min(maxAttrs.clutch, maxAttrs.clutch - Math.floor(Math.random() * 3))),
    };
    g = 0;
    while (sumOf(attrs) < targetSum && g < 60) {
      g++;
      const k = keys[Math.floor(Math.random() * keys.length)];
      if (attrs[k] < maxAttrs[k]) attrs[k] += 1;
    }
    g = 0;
    while (sumOf(attrs) > targetSum && g < 60) {
      g++;
      const k = keys[Math.floor(Math.random() * keys.length)];
      if (attrs[k] > 2) attrs[k] -= 1;
    }

    const rating = calculateStarRating(attrs, pos);
    const potential = calculateStarRating(maxAttrs, pos);
    const moraleRoll = Math.random();
    const morale =
      moraleRoll < 0.08
        ? 44 + Math.floor(Math.random() * 14)
        : moraleRoll < 0.72
          ? 64 + Math.floor(Math.random() * 22)
          : 86 + Math.floor(Math.random() * 12);

    return {
      id: `tm_${pos}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: pickUniqueName(),
      position: pos,
      jersey: pickUniqueJersey(pos, idx),
      age,
      rating,
      potential,
      attributes: attrs,
      maxAttributes: maxAttrs,
      morale,
      condition: 84 + Math.floor(Math.random() * 16),
      faceId: idx % 6,
      skinTone: pick(SKIN_TONES),
      hairColor: pick(HAIR_COLORS),
      isStar: rating >= 3.5,
      injuryWeeks: 0,
      injuryType: '',
      stats: { yards: 0, tds: 0, tackles: 0 },
    };
  };

  const result: Teammate[] = [];
  const realList = REAL_ROSTERS_BY_TEAM[team.id];
  if (Array.isArray(realList) && realList.length > 0) {
    let removedUserSpot = isCoach;
    const posCount = realList.filter((rp) => rp.p === normalizedPos).length;
    const filtered = realList.filter((rp) => {
      if (!removedUserSpot && posCount >= 2 && rp.p === normalizedPos) {
        removedUserSpot = true;
        return false;
      }
      return true;
    });

    filtered.forEach((rp, idx) => {
      const pos = ((rp.p as Position) || 'WR');
      const caps = POSITION_RATING_CAPS[pos] ?? POSITION_RATING_CAPS.WR;
      const skill = Math.max(1, Math.min(caps.skill, Math.round(rp.s || 5)));
      const speed = Math.max(1, Math.min(caps.speed, Math.round(rp.sp || 5)));
      const strength = Math.max(1, Math.min(caps.strength, Math.round(rp.st || 5)));
      const stamina = Math.max(1, Math.min(caps.stamina, Math.round(rp.stm || 5)));
      const iq = Math.max(3, Math.min(caps.footballIq, Math.round((skill + 5) / 2)));
      const clutch = Math.max(3, Math.min(caps.clutch, Math.round((skill + stamina) / 2)));
      const attrs: PlayerAttributes = {
        speed,
        strength,
        stamina,
        skill,
        footballIq: iq,
        clutch,
      };
      const maxAttrs: PlayerAttributes = {
        speed: Math.min(caps.speed, Math.max(speed, rp.pr >= 4 ? speed + 2 : speed + 1)),
        strength: Math.min(caps.strength, Math.max(strength, rp.pr >= 4 ? strength + 2 : strength + 1)),
        stamina: Math.min(caps.stamina, Math.max(stamina, stamina + 1)),
        skill: Math.min(caps.skill, Math.max(skill, rp.pr >= 4 ? skill + 2 : skill + 1)),
        footballIq: Math.min(caps.footballIq, iq + 1),
        clutch: Math.min(caps.clutch, clutch + 1),
      };
      const rating = Math.max(1, Math.min(5, Number(rp.r) || calculateStarRating(attrs, pos)));
      const potential = Math.max(rating, Math.min(5, Number(rp.pr) || rating));
      const jersey =
        rp.j > 0 && !usedJerseys.has(rp.j)
          ? (usedJerseys.add(rp.j), rp.j)
          : pickUniqueJersey(pos, idx);

      const cleanFirst = (rp.f || '').trim();
      const cleanLast = (rp.l || '').trim();
      const isBadName =
        !cleanFirst ||
        !cleanLast ||
        cleanFirst.toUpperCase() === 'TBD' ||
        cleanLast.toUpperCase() === 'TBD';
      const safeName = isBadName ? pickUniqueName() : `${cleanFirst} ${cleanLast}`;
      usedNames.add(safeName);

      result.push({
        id: `real_${team.id}_${pos}_${idx}`,
        name: safeName,
        position: pos,
        jersey,
        age: Math.max(17, Math.min(42, Math.round(rp.a || (era === 'NFL' ? 25 : 20)))),
        rating,
        potential,
        attributes: attrs,
        maxAttributes: maxAttrs,
        morale: 74 + ((idx * 7) % 22),
        condition: 90 + ((idx * 3) % 10),
        faceId: idx % 6,
        skinTone: SKIN_TONES[idx % SKIN_TONES.length],
        hairColor: HAIR_COLORS[idx % HAIR_COLORS.length],
        isStar: rating >= 3.5,
        injuryWeeks: 0,
        injuryType: '',
        stats: { yards: 0, tds: 0, tackles: 0 },
      });
    });
  }

  // Ensure every team (including real rosters) has 1st/2nd/3rd string depth across key positions
  let userSlotAccountedFor = isCoach;
  const targetDepth = requiredDepth.filter((p) => {
    if (!userSlotAccountedFor && p === normalizedPos) {
      userSlotAccountedFor = true;
      return false;
    }
    return true;
  });

  const existingCounts: Record<string, number> = {};
  for (const tm of result) {
    existingCounts[tm.position] = (existingCounts[tm.position] ?? 0) + 1;
  }
  const desiredCounts: Record<string, number> = {};
  for (const p of targetDepth) {
    desiredCounts[p] = (desiredCounts[p] ?? 0) + 1;
  }

  let extraIdx = result.length;
  for (const [posStr, desired] of Object.entries(desiredCounts)) {
    const pos = posStr as Position;
    const have = existingCounts[pos] ?? 0;
    for (let k = have; k < desired; k++) {
      result.push(makeGeneratedTeammate(pos, extraIdx++));
    }
  }

  return result;
}

export const RETRO_INJURY_TYPES = [
  'Sprained Ankle',
  'Hamstring Strain',
  'Bruised Ribs',
  'Shoulder Stinger',
] as const;

export function calcInjuryRecoveryWeeks(baseWeeks: number, rehabLevel: number): number {
  const reduction = Math.floor(Math.max(0, (Number(rehabLevel) || 1) - 1) / 3);
  return Math.max(1, Math.min(4, baseWeeks - reduction));
}

export interface DepthChartCandidate {
  id: string;
  kind: 'USER' | 'TEAMMATE';
  name: string;
  position: Position;
  groupPos: Position;
  jersey: number;
  rating: number;
  potential: number;
  condition: number;
  morale: number;
  meritScore: number;
  stringNum: 1 | 2 | 3;
  isInjured: boolean;
  injuryWeeks: number;
  injuryType: string;
  isBenched: boolean;
  isIneligible: boolean;
  ineligibleReason: string | null;
  autoPromoted: boolean;
  promotedOverName: string | null;
}

export interface DepthChartGroup {
  position: Position;
  candidates: DepthChartCandidate[];
  starter: DepthChartCandidate | null;
  backup: DepthChartCandidate | null;
  reserve: DepthChartCandidate | null;
  starterInjuredOrOut: DepthChartCandidate | null;
}

const DEPTH_GROUP_ORDER: Position[] = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P'];

function normalizeDepthPos(pos: Position): Position {
  if (pos === 'CB' || pos === 'S') return 'DB';
  if (pos === 'KR' || pos === 'PR') return 'WR';
  return DEPTH_GROUP_ORDER.includes(pos) ? pos : 'WR';
}

export function computeDepthChart(save: CareerSave): {
  groups: DepthChartGroup[];
  userString: 1 | 2 | 3;
  userAutoPromoted: boolean;
  injuredStarterCount: number;
} {
  const isCoach = save.careerMode === 'COACH';
  const playedGames = Math.max(1, (save.schedule || []).filter((g) => g.played).length);
  const buckets = new Map<Position, Omit<DepthChartCandidate, 'stringNum' | 'autoPromoted' | 'promotedOverName'>[]>();
  for (const pos of DEPTH_GROUP_ORDER) buckets.set(pos, []);

  if (!isCoach) {
    const uPos = normalizeDepthPos(save.player.position);
    const uRating = Number(save.player.starRating) || calculateStarRating(save.player.attributes, save.player.position);
    const uPot = calculateStarRating(save.player.maxAttributes, save.player.position);
    const trust = Number(save.coachTrustGrade ?? 78);
    const userGames = Math.max(1, Number(save.seasonStats.games) || 0);
    const prodPerGame =
      ((Number(save.seasonStats.passYards) || 0) * 0.42 +
        (Number(save.seasonStats.rushYards) || 0) +
        (Number(save.seasonStats.recYards) || 0) +
        (Number(save.seasonStats.tackles) || 0) * 14) /
      userGames;
    const perfBonus = Math.round(
      Math.max(
        -18,
        Math.min(
          110,
          (trust - 44) * 1.1 +
            ((Number(save.seasonStats.games) || 0) > 0 ? Math.min(48, prodPerGame * 0.28) : 0) +
            (save.era === 'HIGH_SCHOOL' ? 56 : save.era === 'COLLEGE' ? 42 : 28)
        )
      )
    );
    const uInjuryWeeks = Math.max(0, Math.round(Number(save.player.injuryWeeks) || 0));
    const uIneligible = save.era !== 'NFL' && (Number(save.player.relationships.gpa) || 3.0) < 1.85;
    const uBenched = trust < 18 && !uInjuryWeeks;
    buckets.get(uPos)?.push({
      id: '__USER__',
      kind: 'USER',
      name: `${save.player.firstName} ${save.player.lastName}`,
      position: save.player.position,
      groupPos: uPos,
      jersey: save.player.jersey,
      rating: uRating,
      potential: uPot,
      condition: Math.round(Number(save.player.condition) || 90),
      morale: Math.round(Number(save.player.morale) || 80),
      meritScore: Math.round(uRating * 100 + perfBonus),
      isInjured: uInjuryWeeks > 0,
      injuryWeeks: uInjuryWeeks,
      injuryType: save.player.injuryType || '',
      isBenched: uBenched,
      isIneligible: uIneligible,
      ineligibleReason: uIneligible ? 'GPA < 1.85' : uBenched ? 'COACH BENCH' : null,
    });
  }

  for (const tm of save.roster || []) {
    const gPos = normalizeDepthPos(tm.position);
    const tmRating = tm.attributes ? calculateStarRating(tm.attributes, tm.position) : Number(tm.rating) || 2.5;
    const tmPot = tm.maxAttributes ? calculateStarRating(tm.maxAttributes, tm.position) : Number(tm.potential) || tmRating;
    const perfBonus = Math.round(
      Math.min(
        35,
        (Number(tm.stats?.yards) || 0) / (playedGames * 18) +
          (Number(tm.stats?.tds) || 0) * 3 +
          (Number(tm.stats?.tackles) || 0) * 0.4
      ) +
        ((Number(tm.morale) || 75) - 70) * 0.15
    );
    const tmInjuryWeeks = Math.max(0, Math.round(Number(tm.injuryWeeks) || 0));
    const tmBenched = Boolean(tm.benched);
    const tmGpaOut = save.era !== 'NFL' && typeof tm.gpa === 'number' && tm.gpa < 1.85;
    const tmIneligible = Boolean(tm.redshirt) || Boolean(tm.reserve) || tmGpaOut;
    const ineligibleReason = tm.redshirt
      ? 'REDSHIRT'
      : tm.reserve
        ? 'RESERVE'
        : tmGpaOut
          ? 'ACADEMIC'
          : tmBenched
            ? 'BENCHED'
            : null;
    buckets.get(gPos)?.push({
      id: tm.id,
      kind: 'TEAMMATE',
      name: tm.name,
      position: tm.position,
      groupPos: gPos,
      jersey: tm.jersey,
      rating: tmRating,
      potential: tmPot,
      condition: Math.round(Number(tm.condition) || 85),
      morale: Math.round(Number(tm.morale) || 75),
      meritScore: Math.round(tmRating * 100 + perfBonus),
      isInjured: tmInjuryWeeks > 0,
      injuryWeeks: tmInjuryWeeks,
      injuryType: tm.injuryType || '',
      isBenched: tmBenched,
      isIneligible: tmIneligible,
      ineligibleReason,
    });
  }

  let userString: 1 | 2 | 3 = 1;
  let userAutoPromoted = false;
  let injuredStarterCount = 0;

  const groups: DepthChartGroup[] = DEPTH_GROUP_ORDER.map((pos) => {
    const raw = buckets.get(pos) ?? [];
    const available = raw
      .filter((c) => !c.isInjured && !c.isBenched && !c.isIneligible)
      .sort((a, b) => b.meritScore - a.meritScore);
    const unavailable = raw
      .filter((c) => c.isInjured || c.isBenched || c.isIneligible)
      .sort((a, b) => b.meritScore - a.meritScore);

    const topOut = unavailable[0] ?? null;
    const topAvail = available[0] ?? null;
    const nextManUpTriggered = Boolean(
      topOut && topAvail && topOut.meritScore > topAvail.meritScore
    );
    if (topOut && topOut.isInjured) injuredStarterCount += 1;

    const merged = [...available, ...unavailable].map((c, idx): DepthChartCandidate => {
      const stringNum: 1 | 2 | 3 = idx === 0 ? 1 : idx === 1 ? 2 : 3;
      const autoPromoted = idx === 0 && nextManUpTriggered;
      const promotedOverName = autoPromoted && topOut ? topOut.name : null;
      if (c.kind === 'USER') {
        userString = stringNum;
        userAutoPromoted = autoPromoted;
      }
      return {
        ...c,
        stringNum,
        autoPromoted,
        promotedOverName,
      };
    });

    return {
      position: pos,
      candidates: merged,
      starter: merged[0] ?? null,
      backup: merged[1] ?? null,
      reserve: merged[2] ?? null,
      starterInjuredOrOut:
        nextManUpTriggered && topOut
          ? merged.find((c) => c.id === topOut.id) ?? null
          : null,
    };
  });

  return { groups, userString, userAutoPromoted, injuredStarterCount };
}

const SNOWBELT_STATES = new Set([
  'MI', 'WI', 'MN', 'NY', 'PA', 'OH', 'IL', 'IN', 'IA', 'ND', 'SD', 'NE',
  'CO', 'UT', 'WY', 'MT', 'ID', 'MA', 'NH', 'VT', 'ME', 'CT', 'RI', 'NJ', 'AK',
]);
const RAINBELT_STATES = new Set([
  'WA', 'OR', 'FL', 'LA', 'AL', 'MS', 'GA', 'SC', 'NC', 'TN', 'KY', 'VA', 'MD', 'HI',
]);
const WINDY_STATES = new Set([
  'KS', 'OK', 'TX', 'WY', 'NE', 'SD', 'ND', 'MT', 'IL', 'NV', 'NM', 'MA',
]);
const FOGGY_STATES = new Set([
  'CA', 'WA', 'OR', 'ME', 'MA', 'FL', 'LA', 'PA', 'NY', 'OH',
]);

export function getWeatherForTeam(
  team: LeagueTeam,
  opts?: { week?: number; isPlayoff?: boolean }
): WeatherType {
  if (team.roof === 1) return 'SUN';

  const st = (team.state || team.stateCode || '').toUpperCase().slice(0, 2);
  const week = Math.max(1, opts?.week ?? 7);
  const isPlayoff = Boolean(opts?.isPlayoff);
  const lateFactor = isPlayoff ? 1.55 : week >= 10 ? 1.3 : week >= 6 ? 1.0 : 0.72;

  const isSnowState = SNOWBELT_STATES.has(st);
  const isRainState = RAINBELT_STATES.has(st);
  const isWindyState = WINDY_STATES.has(st);
  const isFogState = FOGGY_STATES.has(st);

  const effSnow = Math.max(team.snowfall || 0, isSnowState ? 22 : 0);
  const effRain = Math.max(team.rainfall || 0, isRainState ? 30 : 14);

  const blizzardChance =
    (effSnow > 30 || (isSnowState && (isPlayoff || week >= 11)))
      ? effSnow * 0.11 * lateFactor
      : 0;
  const snowChance =
    effSnow > 0
      ? effSnow * (isSnowState ? 0.34 : 0.24) * lateFactor
      : 0;
  const stormChance =
    (effRain > 22 || isRainState)
      ? effRain * (week <= 6 ? 0.19 : 0.12)
      : 2.5;
  const rainChance =
    effRain * (isRainState ? 0.48 : 0.34) * (isPlayoff && isSnowState ? 0.55 : 1.0);
  const windChance =
    (isWindyState ? 18 : 11) + (effSnow > 15 ? 4 : 0) + (isPlayoff ? 4 : 0);
  const fogChance =
    (isFogState ? 12 : 6) + (effRain > 24 ? 4 : 0);

  const r = Math.random() * 100;
  let acc = blizzardChance;
  if (r < acc) return 'BLIZZARD';
  acc += snowChance;
  if (r < acc) return 'SNOW';
  acc += stormChance;
  if (r < acc) return 'STORM';
  acc += rainChance;
  if (r < acc) return 'RAIN';
  acc += windChance;
  if (r < acc) return 'WIND';
  acc += fogChance;
  if (r < acc) return 'FOG';
  return 'SUN';
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function sortStandingsRows(rows: StandingsRow[]): StandingsRow[] {
  return [...rows].sort((a, b) => {
    const gA = a.wins + a.losses + a.ties;
    const gB = b.wins + b.losses + b.ties;
    const pctA = gA > 0 ? (a.wins + a.ties * 0.5) / gA : 0.5;
    const pctB = gB > 0 ? (b.wins + b.ties * 0.5) / gB : 0.5;
    if (pctB !== pctA) return pctB - pctA;
    const diffA = a.pointsFor - a.pointsAgainst;
    const diffB = b.pointsFor - b.pointsAgainst;
    if (diffB !== diffA) return diffB - diffA;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    const tA = getTeamById(a.teamId);
    const tB = getTeamById(b.teamId);
    return (tB.offense + tB.defense) - (tA.offense + tA.defense);
  });
}

export function getCollegeConferenceTierBonus(team: LeagueTeam): number {
  const sub = team.subdivision ?? 'FBS';
  if (sub === 'FCS' || sub === 'D2') return -18;
  switch (team.conference) {
    case 'SEC':
    case 'Big Ten':
      return 15;
    case 'Big 12':
    case 'ACC':
      return 13;
    case 'Pac-12':
      return 6;
    case 'Indep.':
    case 'Independent':
      return (team.prestige ?? 2) >= 4 || team.offense + team.defense >= 16 ? 12 : -1;
    case 'AAC':
    case 'MW':
      return 3;
    case 'Sun Belt':
      return 1;
    case 'MAC':
    case 'C-USA':
      return -4;
    default:
      return 0;
  }
}

function getConferenceSosBaseline(team: LeagueTeam): number {
  const sub = team.subdivision ?? 'FBS';
  if (sub === 'FCS' || sub === 'D2') return -6;
  switch (team.conference) {
    case 'SEC':
    case 'Big Ten':
      return 5.5;
    case 'Big 12':
    case 'ACC':
      return 4;
    case 'Indep.':
    case 'Independent':
      return (team.prestige ?? 2) >= 4 || team.offense + team.defense >= 16 ? 3.5 : -1;
    case 'Pac-12':
      return 1;
    case 'AAC':
    case 'MW':
      return -0.5;
    case 'Sun Belt':
      return -1.5;
    case 'MAC':
    case 'C-USA':
      return -4;
    default:
      return 0;
  }
}

export function computeCfpRankingScore(
  row: StandingsRow,
  allStandings?: Record<string, StandingsRow>,
  provisionalRanks?: Map<string, number>
): number {
  const team = getTeamByIdForEra(row.teamId, 'COLLEGE');
  const games = row.wins + row.losses + row.ties;
  const winPct = games > 0 ? (row.wins + row.ties * 0.5) / games : 0.5;
  const conferenceTierBonus = getCollegeConferenceTierBonus(team);

  const oppPlayed = row.opponentsPlayed ?? [];
  const oppBeaten = row.opponentsBeaten ?? [];
  const oppLostTo = row.opponentsLostTo ?? [];

  let strengthOfScheduleBonus = 0;
  if (oppPlayed.length > 0) {
    let totalOppQuality = 0;
    for (const oppId of oppPlayed) {
      const oppTeam = getTeamByIdForEra(oppId, 'COLLEGE');
      const oppRow = allStandings?.[oppId];
      const oppGames = oppRow ? oppRow.wins + oppRow.losses + oppRow.ties : 0;
      const oppWinPct = oppGames > 0 && oppRow ? (oppRow.wins + oppRow.ties * 0.5) / oppGames : 0.5;
      const oppTier = getCollegeConferenceTierBonus(oppTeam);
      const oppRank = provisionalRanks?.get(oppId) ?? 999;
      const top25Bump = oppRank <= 10 ? 5 : oppRank <= 25 ? 3 : oppRank <= 40 ? 1 : 0;
      totalOppQuality += (oppWinPct * 16 - 8) + oppTier * 0.45 + top25Bump;
    }
    strengthOfScheduleBonus = Math.max(-8, Math.min(14, totalOppQuality / oppPlayed.length));
  } else {
    strengthOfScheduleBonus = getConferenceSosBaseline(team) * (games > 0 ? 1 : 0.25);
  }

  let rankedWinsBonus = 0;
  for (const oppId of oppBeaten) {
    const oppRank = provisionalRanks?.get(oppId) ?? 999;
    if (oppRank <= 10) rankedWinsBonus += 6;
    else if (oppRank <= 25) rankedWinsBonus += 4;
    else if (oppRank <= 40) rankedWinsBonus += 1.5;
  }
  rankedWinsBonus = Math.min(24, rankedWinsBonus);

  let badLossPenalty = 0;
  let qualityLossBonus = 0;
  if (oppLostTo.length > 0) {
    const mySub = team.subdivision ?? 'FBS';
    for (const oppId of oppLostTo) {
      const oppTeam = getTeamByIdForEra(oppId, 'COLLEGE');
      const oppSub = oppTeam.subdivision ?? 'FBS';
      const oppRow = allStandings?.[oppId];
      const oppGames = oppRow ? oppRow.wins + oppRow.losses + oppRow.ties : 0;
      const oppWinPct = oppGames > 0 && oppRow ? (oppRow.wins + oppRow.ties * 0.5) / oppGames : 0.5;
      const oppTier = getCollegeConferenceTierBonus(oppTeam);
      const oppRank = provisionalRanks?.get(oppId) ?? 999;

      if (mySub === 'FBS' && (oppSub === 'FCS' || oppSub === 'D2')) {
        badLossPenalty += 9;
      } else if (oppRank <= 10) {
        qualityLossBonus += 1.8;
      } else if (oppRank <= 25) {
        qualityLossBonus += 1.0;
      } else if (oppTier <= -4 && oppWinPct < 0.45) {
        badLossPenalty += 5.5;
      } else if (oppTeam.offense + oppTeam.defense < 13 && oppWinPct < 0.45) {
        badLossPenalty += 4.5;
      } else if (oppWinPct < 0.42) {
        badLossPenalty += 4.2;
      } else if (oppRank > 25 && oppWinPct < 0.62) {
        badLossPenalty += 3.8;
      }
    }
  } else if (row.losses > 0) {
    badLossPenalty = conferenceTierBonus <= -1 ? row.losses * 2.5 : conferenceTierBonus <= 3 ? row.losses * 1.2 : row.losses * 0.4;
  }

  const sub = team.subdivision ?? 'FBS';
  const isFbs = sub === 'FBS';
  const isPowerOrNd = conferenceTierBonus >= 12;
  const isG6 = conferenceTierBonus >= -4 && conferenceTierBonus < 12;
  const seasonScale = Math.min(1, games / 6);

  let recordTierBonus = 0;
  if (games >= 1) {
    if (isFbs) {
      if (row.losses === 0) {
        recordTierBonus = (isPowerOrNd ? 10 : isG6 ? 5.5 : 3) * seasonScale;
      } else if (row.losses === 1) {
        recordTierBonus = (isPowerOrNd ? 6.5 : isG6 ? 3 : 1) * seasonScale;
      } else if (row.losses === 2) {
        recordTierBonus = (isPowerOrNd ? 3.5 : isG6 ? 1 : 0) * seasonScale;
      } else if (row.losses === 3 && isPowerOrNd) {
        recordTierBonus = 1 * seasonScale;
      }
    } else {
      recordTierBonus = -8;
    }
  }

  const rosterInertiaBonus =
    (team.offense + team.defense - 14) * 0.28 + ((team.prestige ?? 2.5) - 2.5) * 0.55;

  return (
    winPct * 68 +
    row.wins * 3.2 -
    row.losses * 5.0 +
    recordTierBonus +
    conferenceTierBonus * 0.45 +
    strengthOfScheduleBonus * 0.6 +
    Math.min(16, rankedWinsBonus * 0.7) +
    rosterInertiaBonus +
    Math.min(3.5, qualityLossBonus) -
    badLossPenalty
  );
}

export function sortCollegeTop25Rows(
  rows: StandingsRow[],
  allStandings?: Record<string, StandingsRow>
): StandingsRow[] {
  const standingsLookup: Record<string, StandingsRow> = allStandings
    ? { ...allStandings }
    : Object.fromEntries(rows.map((r) => [r.teamId, r]));

  const pass1Pool = Object.values(standingsLookup);
  const pass1Sorted = [...pass1Pool].sort((a, b) => {
    const scoreA = computeCfpRankingScore(a, standingsLookup);
    const scoreB = computeCfpRankingScore(b, standingsLookup);
    const diffA = (a.pointsFor - a.pointsAgainst) * 0.04;
    const diffB = (b.pointsFor - b.pointsAgainst) * 0.04;
    const totalA = scoreA + Math.max(-4, Math.min(4, diffA));
    const totalB = scoreB + Math.max(-4, Math.min(4, diffB));
    if (Math.abs(totalB - totalA) > 0.001) return totalB - totalA;
    const tA = getTeamByIdForEra(a.teamId, 'COLLEGE');
    const tB = getTeamByIdForEra(b.teamId, 'COLLEGE');
    return (tB.offense + tB.defense + (tB.prestige ?? 2) * 1.5) - (tA.offense + tA.defense + (tA.prestige ?? 2) * 1.5);
  });

  const provisionalRanks = new Map<string, number>();
  const fbsOnly = pass1Sorted.filter((r) => (getTeamByIdForEra(r.teamId, 'COLLEGE').subdivision ?? 'FBS') === 'FBS');
  fbsOnly.forEach((r, idx) => provisionalRanks.set(r.teamId, idx + 1));
  let otherIdx = fbsOnly.length + 1;
  pass1Sorted.forEach((r) => {
    if (!provisionalRanks.has(r.teamId)) {
      provisionalRanks.set(r.teamId, otherIdx++);
    }
  });

  return [...rows].sort((a, b) => {
    const scoreA = computeCfpRankingScore(a, standingsLookup, provisionalRanks);
    const scoreB = computeCfpRankingScore(b, standingsLookup, provisionalRanks);
    const diffA = a.pointsFor - a.pointsAgainst;
    const diffB = b.pointsFor - b.pointsAgainst;
    const marginAdjA = Math.max(-2.5, Math.min(2.5, diffA / 60));
    const marginAdjB = Math.max(-2.5, Math.min(2.5, diffB / 60));
    const totalA = scoreA + marginAdjA;
    const totalB = scoreB + marginAdjB;
    if (Math.abs(totalB - totalA) > 0.001) return totalB - totalA;
    if (diffB !== diffA) return diffB - diffA;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    const tA = getTeamByIdForEra(a.teamId, 'COLLEGE');
    const tB = getTeamByIdForEra(b.teamId, 'COLLEGE');
    return (tB.offense + tB.defense + (tB.prestige ?? 2) * 1.5) - (tA.offense + tA.defense + (tA.prestige ?? 2) * 1.5);
  });
}

export function getNflConferenceSeeds(
  standings: Record<string, StandingsRow>,
  conference: string
): LeagueTeam[] {
  const confTeams = NFL_TEAMS.filter((t) => t.conference === conference);
  const divisions = Array.from(new Set(confTeams.map((t) => t.division)));
  const divWinners: StandingsRow[] = [];
  const divWinnerIds = new Set<string>();

  divisions.forEach((div) => {
    const divRows = confTeams
      .filter((t) => t.division === div)
      .map((t) => standings[t.id] ?? { teamId: t.id, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 });
    const top = sortStandingsRows(divRows)[0];
    if (top) {
      divWinners.push(top);
      divWinnerIds.add(top.teamId);
    }
  });

  const orderedDivWinners = sortStandingsRows(divWinners).map((r) => getTeamByIdForEra(r.teamId, 'NFL'));
  const wildCards = sortStandingsRows(
    confTeams
      .filter((t) => !divWinnerIds.has(t.id))
      .map((t) => standings[t.id] ?? { teamId: t.id, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 })
  )
    .slice(0, 3)
    .map((r) => getTeamByIdForEra(r.teamId, 'NFL'));

  return [...orderedDivWinners, ...wildCards];
}

export function generateSchedule(
  era: Exclude<CareerEra, 'RETIRED'>,
  teamId: string,
  state?: string
): { schedule: ScheduleGame[]; standings: Record<string, StandingsRow> } {
  const myTeam = getTeamByIdForEra(teamId, era, state);
  const effectiveState = era === 'HIGH_SCHOOL' ? (myTeam.state || state) : state;
  const rawPool =
    era === 'HIGH_SCHOOL'
      ? getTeamsForEra('HIGH_SCHOOL', effectiveState).filter((t) => t.era === 'HIGH_SCHOOL')
      : era === 'COLLEGE'
        ? COLLEGE_TEAMS.filter((t) => t.era === 'COLLEGE')
        : NFL_TEAMS.filter((t) => t.era === 'NFL');

  const pool = rawPool.some((t) => t.id === myTeam.id)
    ? rawPool
    : [myTeam, ...rawPool];
  const others = pool.filter((t) => t.id !== myTeam.id && t.era === era);
  const matchups: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];

  if (era === 'NFL') {
    // 17-game NFL formula:
    // 6 divisional (H+A vs 3 division rivals)
    // 4 intra-conference rotation (all 4 teams in 1 other division in conference)
    // 2 intra-conference parity (1 team from each of remaining 2 divisions in conference)
    // 4 cross-conference rotation (all 4 teams in 1 division in opposite conference)
    // 1 cross-conference 17th game (1 team from another opposite-conference division)
    const divRivals = others.filter((t) => t.division === myTeam.division);
    divRivals.forEach((opp) => {
      matchups.push({ opp, isHome: true, tag: 'DIV_H' });
      matchups.push({ opp, isHome: false, tag: 'DIV_A' });
    });

    const otherSameConfDivs = shuffleArr(
      Array.from(new Set(others.filter((t) => t.conference === myTeam.conference && t.division !== myTeam.division).map((t) => t.division)))
    );
    const intraRotDiv = otherSameConfDivs[0];
    if (intraRotDiv) {
      const rotTeams = shuffleArr(others.filter((t) => t.division === intraRotDiv));
      rotTeams.forEach((opp, idx) => matchups.push({ opp, isHome: idx % 2 === 0, tag: 'CONF' }));
    }

    const myOvr = myTeam.offense + myTeam.defense;
    otherSameConfDivs.slice(1, 3).forEach((div, idx) => {
      const candidates = others
        .filter((t) => t.division === div)
        .sort((a, b) => Math.abs((a.offense + a.defense) - myOvr) - Math.abs((b.offense + b.defense) - myOvr));
      if (candidates[0]) {
        matchups.push({ opp: candidates[0], isHome: idx % 2 === 0, tag: 'CONF' });
      }
    });

    const otherConfDivs = shuffleArr(
      Array.from(new Set(others.filter((t) => t.conference !== myTeam.conference).map((t) => t.division)))
    );
    const crossRotDiv = otherConfDivs[0];
    if (crossRotDiv) {
      const crossTeams = shuffleArr(others.filter((t) => t.division === crossRotDiv));
      crossTeams.forEach((opp, idx) => matchups.push({ opp, isHome: idx % 2 === 1, tag: 'CROSS' }));
    }

    const seventeenthDiv = otherConfDivs[1];
    if (seventeenthDiv) {
      const candidates = others
        .filter((t) => t.division === seventeenthDiv)
        .sort((a, b) => Math.abs((a.offense + a.defense) - myOvr) - Math.abs((b.offense + b.defense) - myOvr));
      if (candidates[0]) {
        matchups.push({ opp: candidates[0], isHome: true, tag: 'CROSS17' });
      }
    }

    // Order across 17 weeks: spread division games cleanly (never back-to-back vs same rival)
    const divGames = shuffleArr(matchups.filter((m) => m.tag.startsWith('DIV')));
    const nonDivGames = shuffleArr(matchups.filter((m) => !m.tag.startsWith('DIV')));
    const ordered: typeof matchups = new Array(17);
    // Place division games at classic NFL weeks: 2, 4, 7, 10, 14, 17 (indices 1,3,6,9,13,16)
    const divSlots = [1, 3, 6, 9, 13, 16];
    // Ensure same rival isn't placed in consecutive div slots
    const arrangedDiv: typeof matchups = [];
    const remainingDiv = [...divGames];
    while (remainingDiv.length > 0) {
      const lastId = arrangedDiv[arrangedDiv.length - 1]?.opp.id;
      const pickIdx = remainingDiv.findIndex((g) => g.opp.id !== lastId);
      arrangedDiv.push(remainingDiv.splice(pickIdx >= 0 ? pickIdx : 0, 1)[0]);
    }
    divSlots.forEach((slot, idx) => {
      if (arrangedDiv[idx]) ordered[slot] = arrangedDiv[idx];
    });
    let ndIdx = 0;
    for (let w = 0; w < 17; w++) {
      if (!ordered[w] && nonDivGames[ndIdx]) {
        ordered[w] = nonDivGames[ndIdx++];
      }
    }
    const finalNfl = ordered.filter((m): m is { opp: LeagueTeam; isHome: boolean; tag: string } =>
      Boolean(m && m.opp && m.opp.era === 'NFL' && m.opp.id !== myTeam.id)
    );
    const usedNfl = new Set(finalNfl.map((m) => m.opp.id));
    for (const opp of shuffleArr(others)) {
      if (finalNfl.length >= 17) break;
      if (usedNfl.has(opp.id)) continue;
      usedNfl.add(opp.id);
      finalNfl.push({ opp, isHome: finalNfl.length % 2 === 0, tag: 'NFL_FILL' });
    }
    matchups.splice(0, matchups.length, ...finalNfl.slice(0, 17));
  } else if (era === 'COLLEGE') {
    const isD2 = myTeam.subdivision === 'D2';
    const isFcs = myTeam.subdivision === 'FCS';
    if (isD2) {
      // 11-game NCAA D2 regular season: regional conference + cross-division D2 + optional FCS tune-up
      const sameSub = others.filter((t) => t.subdivision === 'D2');
      const sameConf = shuffleArr(sameSub.filter((t) => t.conference === myTeam.conference));
      const otherD2 = shuffleArr(sameSub.filter((t) => t.conference !== myTeam.conference));
      const fcsPool = shuffleArr(others.filter((t) => t.subdivision === 'FCS'));

      const usedIds = new Set<string>();
      const confGames: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];
      const nonConfGames: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];

      sameConf.forEach((opp, idx) => {
        usedIds.add(opp.id);
        confGames.push({ opp, isHome: idx % 2 === 0, tag: 'CONF' });
      });
      if (fcsPool[0] && !usedIds.has(fcsPool[0].id)) {
        usedIds.add(fcsPool[0].id);
        nonConfGames.push({ opp: fcsPool[0], isHome: false, tag: 'MONEY' });
      }
      for (const opp of otherD2) {
        if (confGames.length + nonConfGames.length >= 11) break;
        if (usedIds.has(opp.id)) continue;
        usedIds.add(opp.id);
        nonConfGames.push({ opp, isHome: nonConfGames.length % 2 === 0, tag: 'NONCONF' });
      }
      const orderedD2 = [...nonConfGames, ...shuffleArr(confGames)];
      matchups.push(...orderedD2.slice(0, 11));
    } else if (isFcs) {
      // 11-game FCS regular season: up to 7 conference games + 4 OOC (incl. rival + 1 FBS money game + regional FCS)
      const sameSub = others.filter((t) => t.subdivision === 'FCS');
      const sameConf = shuffleArr(sameSub.filter((t) => t.conference === myTeam.conference));
      const otherFcs = shuffleArr(sameSub.filter((t) => t.conference !== myTeam.conference));
      const fbsPool = shuffleArr(others.filter((t) => !t.subdivision || t.subdivision === 'FBS'));

      const usedIds = new Set<string>();
      const confGames: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];
      const nonConfGames: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];

      sameConf.slice(0, 7).forEach((opp, idx) => {
        usedIds.add(opp.id);
        confGames.push({ opp, isHome: idx % 2 === 0, tag: 'CONF' });
      });

      const rival = otherFcs.find((t) => t.id === myTeam.rivalId);
      if (rival && !usedIds.has(rival.id)) {
        usedIds.add(rival.id);
        nonConfGames.push({ opp: rival, isHome: Math.random() > 0.5, tag: 'RIVAL' });
      }
      if (fbsPool[0] && !usedIds.has(fbsPool[0].id)) {
        usedIds.add(fbsPool[0].id);
        nonConfGames.push({ opp: fbsPool[0], isHome: false, tag: 'MONEY' });
      }
      for (const opp of otherFcs) {
        if (confGames.length + nonConfGames.length >= 11) break;
        if (usedIds.has(opp.id)) continue;
        usedIds.add(opp.id);
        nonConfGames.push({ opp, isHome: nonConfGames.length % 2 === 0, tag: 'NONCONF' });
      }
      const rivalGame = nonConfGames.find((g) => g.tag === 'RIVAL');
      const earlyNonConf = nonConfGames.filter((g) => g.tag !== 'RIVAL');
      const orderedFcs = [...earlyNonConf, ...shuffleArr(confGames)];
      if (rivalGame) orderedFcs.push(rivalGame);
      matchups.push(...orderedFcs.slice(0, 11));
    } else {
      // 12-game FBS regular season
      const fbsOthers = others.filter((t) => !t.subdivision || t.subdivision === 'FBS');
      const fcsOthers = shuffleArr(others.filter((t) => t.subdivision === 'FCS'));
      const sameConf = shuffleArr(fbsOthers.filter((t) => t.conference === myTeam.conference));
      const nonConfPool = shuffleArr(fbsOthers.filter((t) => t.conference !== myTeam.conference));
      const isNineConf = myTeam.conference === 'Big Ten' || myTeam.conference === 'Big 12';
      const isMajorConf = isNineConf || myTeam.conference === 'SEC' || myTeam.conference === 'ACC';

      const usedIds = new Set<string>();
      const confGames: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];
      const nonConfGames: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];

      if (isMajorConf) {
        const targetConf = Math.min(sameConf.length, isNineConf ? 9 : 8);
        sameConf.slice(0, targetConf).forEach((opp, idx) => {
          usedIds.add(opp.id);
          confGames.push({ opp, isHome: idx % 2 === 0, tag: 'CONF' });
        });
        const rival = nonConfPool.find((t) => t.id === myTeam.rivalId);
        if (rival && !usedIds.has(rival.id)) {
          usedIds.add(rival.id);
          nonConfGames.push({ opp: rival, isHome: Math.random() > 0.5, tag: 'RIVAL' });
        }
        if (fcsOthers[0] && Math.random() < 0.55) {
          usedIds.add(fcsOthers[0].id);
          nonConfGames.push({ opp: fcsOthers[0], isHome: true, tag: 'NONCONF' });
        }
        for (const opp of nonConfPool) {
          if (confGames.length + nonConfGames.length >= 12) break;
          if (usedIds.has(opp.id)) continue;
          usedIds.add(opp.id);
          nonConfGames.push({ opp, isHome: nonConfGames.length % 2 === 0, tag: 'NONCONF' });
        }
      } else {
        sameConf.slice(0, 8).forEach((opp, idx) => {
          usedIds.add(opp.id);
          confGames.push({ opp, isHome: idx % 2 === 0, tag: 'CONF' });
        });
        const rival = nonConfPool.find((t) => t.id === myTeam.rivalId);
        if (rival && !usedIds.has(rival.id)) {
          usedIds.add(rival.id);
          nonConfGames.push({ opp: rival, isHome: true, tag: 'RIVAL' });
        }
        if (fcsOthers[0] && confGames.length + nonConfGames.length < 12) {
          usedIds.add(fcsOthers[0].id);
          nonConfGames.push({ opp: fcsOthers[0], isHome: true, tag: 'NONCONF' });
        }
        for (const opp of nonConfPool) {
          if (confGames.length + nonConfGames.length >= 12) break;
          if (usedIds.has(opp.id)) continue;
          usedIds.add(opp.id);
          nonConfGames.push({ opp, isHome: (confGames.length + nonConfGames.length) % 2 === 0, tag: 'NONCONF' });
        }
      }

      const rivalGame = nonConfGames.find((g) => g.tag === 'RIVAL');
      const earlyNonConf = nonConfGames.filter((g) => g.tag !== 'RIVAL');
      const orderedCol = [...earlyNonConf, ...shuffleArr(confGames)];
      if (rivalGame) orderedCol.push(rivalGame);
      matchups.push(...orderedCol.slice(0, 12));
    }

    const colTarget = myTeam.subdivision === 'D2' || myTeam.subdivision === 'FCS' ? 11 : 12;
    const usedCol = new Set(matchups.map((m) => m.opp.id));
    for (const opp of shuffleArr(others)) {
      if (matchups.length >= colTarget) break;
      if (usedCol.has(opp.id)) continue;
      usedCol.add(opp.id);
      matchups.push({ opp, isHome: matchups.length % 2 === 0, tag: 'NONCONF' });
    }
  } else {
    // High School: 10-game varsity regular season (unique High School opponents only, prioritizing realistic <= 14 OVR diff)
    const myOvr = myTeam.ovr ?? Math.round(((myTeam.offense + myTeam.defense) / 2) * 10);
    const withinOvrCap = (t: LeagueTeam) => {
      const oppOvr = t.ovr ?? Math.round(((t.offense + t.defense) / 2) * 10);
      return Math.abs(oppOvr - myOvr) <= 14;
    };
    const classPrefix = myTeam.division.split(' ')[0];
    const sameDivAll = others.filter((t) => t.division === myTeam.division);
    const sameDiv = [
      ...shuffleArr(sameDivAll.filter(withinOvrCap)),
      ...shuffleArr(sameDivAll.filter((t) => !withinOvrCap(t))),
    ];
    const sameClassAll = others.filter((t) => t.division !== myTeam.division && t.division.startsWith(classPrefix));
    const sameClass = [
      ...shuffleArr(sameClassAll.filter(withinOvrCap)),
      ...shuffleArr(sameClassAll.filter((t) => !withinOvrCap(t))),
    ];
    const otherStateAll = others.filter((t) => t.division !== myTeam.division && !t.division.startsWith(classPrefix));
    const otherState = [
      ...shuffleArr(otherStateAll.filter(withinOvrCap)),
      ...shuffleArr(otherStateAll.filter((t) => !withinOvrCap(t))),
    ];

    const usedIds = new Set<string>();
    const districtGames: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];
    const nonDistrictGames: { opp: LeagueTeam; isHome: boolean; tag: string }[] = [];

    // Up to 7 district / classification games
    for (const opp of [...sameDiv, ...sameClass]) {
      if (districtGames.length >= 7) break;
      if (usedIds.has(opp.id)) continue;
      usedIds.add(opp.id);
      districtGames.push({ opp, isHome: districtGames.length % 2 === 0, tag: 'DIST' });
    }

    // Optional 1 out-of-state High School showcase game + fill remaining non-district from same state first
    const natHsPool = HIGH_SCHOOL_TEAMS.filter(
      (t) => t.era === 'HIGH_SCHOOL' && t.id !== myTeam.id && t.state !== effectiveState
    );
    const showcasePool = shuffleArr(
      natHsPool.filter((t) => {
        const oppOvr = t.ovr ?? Math.round(((t.offense + t.defense) / 2) * 10);
        return Math.abs(oppOvr - myOvr) <= 10;
      })
    );
    const showcaseOpp = showcasePool[0] ?? natHsPool[Math.floor(Math.random() * Math.max(1, natHsPool.length))];
    if (showcaseOpp && !usedIds.has(showcaseOpp.id) && (otherState.length < 3 || Math.random() < 0.35)) {
      usedIds.add(showcaseOpp.id);
      nonDistrictGames.push({ opp: showcaseOpp, isHome: Math.random() >= 0.5, tag: 'SHOWCASE' });
    }

    // Fill remaining up to 10 with same-state non-district HS opponents
    for (const opp of [...otherState, ...sameClass, ...sameDiv]) {
      if (districtGames.length + nonDistrictGames.length >= 10) break;
      if (usedIds.has(opp.id)) continue;
      usedIds.add(opp.id);
      nonDistrictGames.push({ opp, isHome: nonDistrictGames.length % 2 === 1, tag: 'NONDIST' });
    }

    // Fallback for small states/territories with < 11 schools: fill remaining slots from national HS pool ONLY
    if (districtGames.length + nonDistrictGames.length < 10) {
      for (const opp of shuffleArr(natHsPool)) {
        if (districtGames.length + nonDistrictGames.length >= 10) break;
        if (opp.id === myTeam.id || usedIds.has(opp.id)) continue;
        usedIds.add(opp.id);
        nonDistrictGames.push({ opp, isHome: nonDistrictGames.length % 2 === 1, tag: 'NONDIST' });
      }
    }

    // Non-district tune-ups early (Weeks 1-3), then district/region slate (Weeks 4-10)
    matchups.push(...nonDistrictGames, ...districtGames);
  }

  // Hard tier invariant: never emit a self-matchup or cross-era opponent in Career Mode
  const tierSafeMatchups = matchups.filter(
    (m) => m.opp && m.opp.era === era && m.opp.id !== myTeam.id
  );

  const schedule: ScheduleGame[] = tierSafeMatchups.map((m, idx) => {
    const homeTeam = m.isHome ? myTeam : m.opp;
    const isNonConfSlot =
      era !== 'NFL' &&
      idx < 3 &&
      m.tag !== 'CONF' &&
      m.tag !== 'DIST' &&
      !m.tag.startsWith('DIV');
    const myOvrVal = myTeam.ovr ?? Math.round(((myTeam.offense + myTeam.defense) / 2) * 10);
    const oppOvrVal = m.opp.ovr ?? Math.round(((m.opp.offense + m.opp.defense) / 2) * 10);
    const sosBoost = isNonConfSlot
      ? Math.max(-2, Math.min(18, Math.round((oppOvrVal - myOvrVal) * 0.45 + (m.opp.prestige || 2) * 2)))
      : undefined;
    const rivalryBoost = isNonConfSlot
      ? m.opp.id === myTeam.rivalId
        ? 12
        : m.opp.state && m.opp.state === myTeam.state
          ? 5
          : 2
      : undefined;
    return {
      week: idx + 1,
      opponentId: m.opp.id,
      isHome: m.isHome,
      played: false,
      weather: getWeatherForTeam(homeTeam, { week: idx + 1, isPlayoff: false }),
      ...(isNonConfSlot
        ? {
            isNonConf: true,
            scheduleContract: m.tag === 'MONEY' ? 'AWAY' : m.isHome ? 'HOME' : 'AWAY',
            sosBoost,
            rivalryBoost,
          }
        : {}),
    };
  });

  const standings: Record<string, StandingsRow> = {};
  pool.forEach((t) => {
    if (t.era !== era) return;
    standings[t.id] = {
      teamId: t.id,
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
    };
  });
  tierSafeMatchups.forEach((m) => {
    if (!standings[m.opp.id]) {
      standings[m.opp.id] = {
        teamId: m.opp.id,
        wins: 0,
        losses: 0,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
      };
    }
  });

  return { schedule, standings };
}

export function computeDuoTier(score: number): DuoChemistryTier {
  if (score >= 85) return 'UNSTOPPABLE';
  if (score >= 65) return 'SYNCED';
  if (score >= 35) return 'WARM';
  return 'COLD';
}

export function initDuoChemistry(roster: Teammate[]): DuoChemistryEntry[] {
  const candidates = roster.filter((t) =>
    ['WR', 'TE', 'RB', 'QB'].includes(t.position)
  );
  return candidates.slice(0, 5).map((tm) => ({
    teammateId: tm.id,
    teammateName: tm.name,
    position: tm.position,
    score: 48,
    affinity: 48,
    tier: 'WARM' as const,
    completions: 0,
    redRouteCompletions: 0,
    ints: 0,
    tds: 0,
  }));
}

export interface NewCareerConfig {
  firstName: string;
  lastName: string;
  jersey: number;
  position: Position;
  archetype: Archetype;
  faceStyle: number;
  skinTone: string;
  hairColor: string;
  state: string;
  highSchoolId: string;
  startEra: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  collegeTeamId?: string;
  nflTeamId?: string;
  difficulty?: CareerSave['difficulty'];
  quarterLength?: 2 | 2.5 | 3;
  age?: number;
  manualRbControl?: boolean;
  careerMode?: CareerModeRole;
  cfpPlayoffTeams?: CfpBracketSize;
  coachScheme?: CareerSave['coachScheme'];
  startWithFantasyDraft?: boolean;
  playClockSeconds?: CareerSave['playClockSeconds'];
  customBuild?: {
    attrs: PlayerAttributes;
    max: PlayerAttributes;
    remainingSkillPoints?: number;
  };
}

export function createNewCareer(config: NewCareerConfig): CareerSave {
  const era = config.startEra;
  const rawTeamId =
    era === 'HIGH_SCHOOL'
      ? config.highSchoolId
      : era === 'COLLEGE'
        ? config.collegeTeamId ?? COLLEGE_TEAMS[0].id
        : config.nflTeamId ?? NFL_TEAMS[0].id;
  const team = getTeamByIdForEra(rawTeamId, era, config.state);
  const teamId = team.id;
  const effectiveState = era === 'HIGH_SCHOOL' ? (team.state || config.state) : config.state;

  let attrs: PlayerAttributes;
  let max: PlayerAttributes;
  let startingSkillPoints: number;

  if (config.customBuild) {
    attrs = {
      speed: config.customBuild.attrs.speed ?? 5,
      strength: config.customBuild.attrs.strength ?? 5,
      stamina: config.customBuild.attrs.stamina ?? 5,
      skill: config.customBuild.attrs.skill ?? 5,
      footballIq: config.customBuild.attrs.footballIq ?? 5,
      clutch: config.customBuild.attrs.clutch ?? 5,
    };
    max = {
      speed: config.customBuild.max.speed ?? 8,
      strength: config.customBuild.max.strength ?? 8,
      stamina: config.customBuild.max.stamina ?? 8,
      skill: config.customBuild.max.skill ?? 9,
      footballIq: config.customBuild.max.footballIq ?? 9,
      clutch: config.customBuild.max.clutch ?? 9,
    };
    startingSkillPoints = Math.max(0, config.customBuild.remainingSkillPoints ?? 0);
  } else {
    const preset = generatePlayerBuildPreset(config.position, config.archetype, '25_45', era);
    attrs = preset.attrs;
    max = preset.max;
    startingSkillPoints = preset.bonusPoints;
  }

  const isCoachCareer = config.careerMode === 'COACH';
  const isCommissionerCareer = config.careerMode === 'COMMISSIONER';
  const starRating = calculateStarRating(attrs, config.position);
  const { schedule, standings } = generateSchedule(era, teamId, effectiveState);
  const coaches = generateCoaches(era);
  const isFantasyDraftStart = !isCommissionerCareer && Boolean(config.startWithFantasyDraft);
  const roster = isFantasyDraftStart
    ? []
    : generateRoster(era, config.position, team, isCoachCareer || isCommissionerCareer);

  const eraLabel = `${team.name}${era === 'HIGH_SCHOOL' ? ' Varsity' : ''}`;

  const coachName = `${config.firstName.trim() || 'Dan'} ${config.lastName.trim() || 'Campbell'}`;
  const resolvedCoaches = isCoachCareer
    ? {
        ...coaches,
        hc: {
          name: coachName,
          role: 'HC' as const,
          age: Math.max(26, Math.min(72, Math.round(config.age ?? 38))),
          rating: 3.5,
          trait:
            config.coachScheme === 'AIR_RAID'
              ? 'Pass Guru'
              : config.coachScheme === 'SMASHMOUTH'
                ? 'Motivator'
                : config.coachScheme === 'SPREAD_OPTION'
                  ? 'RPO Specialist'
                  : 'Tactician',
        },
      }
    : coaches;

  const commishConfig = isCommissionerCareer ? createDefaultCommissionerConfig(era) : undefined;

  const save: CareerSave = {
    id: `rb_career_${Date.now()}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    era,
    seasonNumber: 1,
    eraYear: 1,
    week: 1,
    totalWeeks: schedule.length,
    phase: 'REGULAR_SEASON',
    selectedState: effectiveState,
    teamId,
    player: {
      firstName: config.firstName.trim() || (isCommissionerCareer ? 'Roger' : isCoachCareer ? 'Dan' : 'Marcus'),
      lastName: config.lastName.trim() || (isCommissionerCareer ? 'Sterling' : isCoachCareer ? 'Campbell' : 'Vance'),
      jersey: isCoachCareer || isCommissionerCareer ? 0 : config.jersey,
      position: isCoachCareer || isCommissionerCareer ? 'QB' : config.position,
      archetype: config.archetype,
      height: config.position === 'OL' || config.position === 'DL' ? `6'4"` : config.position === 'WR' || config.position === 'QB' ? `6'2"` : `6'0"`,
      weight: config.position === 'OL' ? 305 : config.position === 'DL' ? 280 : config.position === 'TE' || config.position === 'LB' ? 242 : 204,
      age: (() => {
        if (isCoachCareer || isCommissionerCareer) {
          const rawCoachAge = typeof config.age === 'number' && Number.isFinite(config.age) ? Math.round(config.age) : 45;
          return Math.max(26, Math.min(74, rawCoachAge));
        }
        const defaultAge = era === 'HIGH_SCHOOL' ? 16 : era === 'COLLEGE' ? 19 : 22;
        const rawAge = typeof config.age === 'number' && Number.isFinite(config.age) ? Math.round(config.age) : defaultAge;
        if (era === 'HIGH_SCHOOL') return Math.max(14, Math.min(18, rawAge));
        if (era === 'COLLEGE') return Math.max(18, Math.min(22, rawAge));
        return Math.max(21, Math.min(38, rawAge));
      })(),
      faceStyle: config.faceStyle,
      skinTone: config.skinTone,
      hairColor: config.hairColor,
      homeState: config.state,
      highSchoolId: config.highSchoolId,
      starRating,
      recruitingStars: era === 'HIGH_SCHOOL' ? 3 : 4,
      level: 1,
      xp: 0,
      xpToNext: 260,
      skillPoints: isCoachCareer || isCommissionerCareer ? 0 : startingSkillPoints,
      attributes: attrs,
      maxAttributes: max,
      trainingProgress: { speed: 0, strength: 0, stamina: 0, skill: 0, footballIq: 0, clutch: 0 },
      condition: 96,
      morale: 80,
      injuryWeeks: 0,
      injuryType: '',
      traits: [],
      unlockedBadges:
        isCoachCareer || isCommissionerCareer
          ? []
          : evaluateEarnedBadgeIds(config.position, 1, attrs as unknown as Record<string, number>),
      equippedBadges:
        isCoachCareer || isCommissionerCareer
          ? []
          : evaluateEarnedBadgeIds(config.position, 1, attrs as unknown as Record<string, number>).slice(0, MAX_EQUIPPED_BADGES),
      relationships: {
        coach: isCoachCareer || isCommissionerCareer ? 80 : 65,
        teammates: 75,
        fans: era === 'HIGH_SCHOOL' ? 50 : 60,
        agent: 65,
        gpa: 3.4,
      },
      cash: era === 'HIGH_SCHOOL' ? 450 : era === 'COLLEGE' ? 6500 : 120000,
      nrgDrinks: 2,
      ownedItemIds: [],
      contract: {
        salaryPerYear: isCommissionerCareer
          ? 24000000
          : isCoachCareer
            ? era === 'HIGH_SCHOOL'
              ? 65000
              : era === 'COLLEGE'
                ? 1850000
                : 6500000
            : era === 'HIGH_SCHOOL'
              ? 0
              : era === 'COLLEGE'
                ? 25000
                : 1400000,
        tdBonus: isCoachCareer || isCommissionerCareer ? 0 : era === 'HIGH_SCHOOL' ? 0 : era === 'COLLEGE' ? 500 : 15000,
        yearsLeft: era === 'HIGH_SCHOOL' ? 3 : era === 'COLLEGE' ? 4 : 5,
        role: isCommissionerCareer ? 'League Commissioner' : isCoachCareer ? 'Head Coach' : 'Starter',
        nilDeals: !isCoachCareer && !isCommissionerCareer && era === 'COLLEGE' ? ['Local Campus Athletics'] : [],
      },
    },
    roster,
    coaches: resolvedCoaches,
    schedule,
    standings,
    seasonStats: emptyStats(),
    careerStats: emptyStats(),
    careerByEra: {
      HIGH_SCHOOL: emptyStats(),
      COLLEGE: emptyStats(),
      NFL: emptyStats(),
    },
    history: [],
    trophies: [],
    achievements: [],
    newsFeed: [
      {
        id: 'news_init',
        week: 1,
        headline: isCommissionerCareer
          ? `Commissioner ${config.firstName} ${config.lastName} Opens ${era.replace('_', ' ')} Season`
          : isCoachCareer
            ? `Head Coach ${config.firstName} ${config.lastName} Hired at ${eraLabel}`
            : `${config.firstName} ${config.lastName} Named Starting ${config.position} for ${eraLabel}`,
        body: isCommissionerCareer
          ? `Full league oversight active: watch live CPU matchups across the nation, track standings & stat leaders, and pass rule changes at League Meetings.`
          : isCoachCareer
            ? `Taking full command of operations, recruiting/roster moves, and play-calling (${(config.coachScheme ?? 'PRO_STYLE').replace(/_/g, ' ')}) for ${eraLabel}.`
            : `Out of ${config.state}, ${config.firstName} ${config.lastName} (#${config.jersey}) steps onto the field as a ${config.archetype}. Coaches expect big things this season.`,
      },
    ],
    pendingDilemma: null,
    activeObjective:
      isCoachCareer || isCommissionerCareer
        ? null
        : generateCoachObjective({
            era,
            week: 1,
            player: { position: config.position, starRating },
          }),
    lastObjectiveResult: null,
    pendingOffers: [],
    weeklyTrainingDone: false,
    weeklyTrainingRepsUsed: 0,
    weeklyMeetingDone: false,
    uniformChoice: 'home',
    difficulty: config.difficulty ?? 'Dynamic',
    quarterLength: config.quarterLength ?? 2.5,
    playClockSeconds: config.playClockSeconds ?? 25,
    driveDirection: 'BOTH',
    preferredNetwork: 'AUTO',
    useMaxPrepsSpreads: era !== 'HIGH_SCHOOL',
    manualRbControl: isCoachCareer || config.position === 'RB',
    frontOffice: getDefaultFrontOffice(era),
    playerRecords: getDefaultPlayerRecords(),
    careerMode: config.careerMode ?? 'PLAYER',
    cfpPlayoffTeams: config.cfpPlayoffTeams ?? 12,
    customPlaybook: getDefaultCustomPlaybook(),
    depthChartString: 1,
    coachTrustGrade: 78,
    isCutFreeAgent: false,
    coachFired: false,
    coachSecurity: isCoachCareer ? 78 : undefined,
    coachScheme: isCoachCareer ? config.coachScheme ?? 'PRO_STYLE' : undefined,
    pendingFantasyDraft: !isCommissionerCareer && Boolean(config.startWithFantasyDraft),
    coachOfTheYearCount: 0,
    duoChemistry: initDuoChemistry(roster),
    timeOfDayPreference: undefined,
    commissionerConfig: commishConfig,
  };

  if (isCommissionerCareer) {
    save.commissionerFixtures = generateCommissionerWeekFixtures(save, 1);
  }
  if (!isCoachCareer && !isCommissionerCareer) {
    save.depthChartString = computeDepthChart(save).userString;
  }
  save.weeklyActionPoints = MAX_WEEKLY_ACTION_POINTS;
  save.maxWeeklyActionPoints = MAX_WEEKLY_ACTION_POINTS;
  save.life = ensureLifeState(save);

  return save;
}

/**
 * Computes realistic .5-increment point spread (e.g. -11.5 / +11.5)
 * matching Retro Bowl College / Pro pre-match matchup cards.
 */
function safeStandingsRow(src: Record<string, StandingsRow> | undefined, teamId: string): StandingsRow {
  const existing = src?.[teamId];
  return {
    teamId,
    wins: Number(existing?.wins) || 0,
    losses: Number(existing?.losses) || 0,
    ties: Number(existing?.ties) || 0,
    pointsFor: Number(existing?.pointsFor) || 0,
    pointsAgainst: Number(existing?.pointsAgainst) || 0,
    opponentsPlayed: Array.isArray(existing?.opponentsPlayed) ? [...existing.opponentsPlayed] : [],
    opponentsBeaten: Array.isArray(existing?.opponentsBeaten) ? [...existing.opponentsBeaten] : [],
    opponentsLostTo: Array.isArray(existing?.opponentsLostTo) ? [...existing.opponentsLostTo] : [],
  };
}

export function calculatePointSpread(
  myTeam: LeagueTeam,
  oppTeam: LeagueTeam,
  isHome: boolean,
  standings?: Record<string, StandingsRow>
): { mySpread: string; oppSpread: string; favoredTeamId: string } {
  const myRow = standings?.[myTeam.id];
  const oppRow = standings?.[oppTeam.id];
  const myOvr = (Number(myTeam?.offense) || 6) + (Number(myTeam?.defense) || 6) + (Number(myTeam?.prestige) || 2) * 1.4;
  const oppOvr = (Number(oppTeam?.offense) || 6) + (Number(oppTeam?.defense) || 6) + (Number(oppTeam?.prestige) || 2) * 1.4;

  const myGames = (Number(myRow?.wins) || 0) + (Number(myRow?.losses) || 0);
  const oppGames = (Number(oppRow?.wins) || 0) + (Number(oppRow?.losses) || 0);
  const myWinPct = myGames > 0 ? (Number(myRow?.wins) || 0) / myGames : 0.5;
  const oppWinPct = oppGames > 0 ? (Number(oppRow?.wins) || 0) / oppGames : 0.5;

  const rawDiff =
    (myOvr - oppOvr) * 1.45 +
    (myWinPct - oppWinPct) * 6.5 +
    (isHome ? 2.5 : -2.5);

  const clampedAbs = Math.max(0.5, Math.min(28.5, Math.floor(Math.abs(rawDiff)) + 0.5));
  const myFavored = rawDiff >= 0;
  const mySpread = myFavored ? `-${clampedAbs.toFixed(1)}` : `+${clampedAbs.toFixed(1)}`;
  const oppSpread = myFavored ? `+${clampedAbs.toFixed(1)}` : `-${clampedAbs.toFixed(1)}`;
  return {
    mySpread,
    oppSpread,
    favoredTeamId: myFavored ? myTeam.id : oppTeam.id,
  };
}

export function simulateLeagueWeek(
  save: CareerSave,
  playedWeek: number,
  userOpponentId?: string
): Record<string, StandingsRow> {
  const next = { ...(save.standings || {}) };
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  // Exclude BOTH the user's team and the user's opponent this week, and strictly filter to active era teams
  const ids = Object.keys(next).filter(
    (id) =>
      id !== save.teamId &&
      id !== userOpponentId &&
      isKnownTeamId(id) &&
      getTeamById(id).era === targetEra
  );
  const shuffled = shuffleArr(ids);

  // Pair mostly within-conference/division & same-subdivision teams in O(N)
  const paired: [string, string][] = [];
  const buckets = new Map<string, string[]>();
  for (const id of shuffled) {
    const t = getTeamByIdForEra(id, targetEra, save.selectedState);
    const key =
      save.era === 'COLLEGE'
        ? `${t.subdivision ?? 'FBS'}|${t.conference}`
        : save.era === 'HIGH_SCHOOL'
          ? t.division
          : t.conference;
    let arr = buckets.get(key);
    if (!arr) {
      arr = [];
      buckets.set(key, arr);
    }
    arr.push(id);
  }

  const leftovers: string[] = [];
  for (const arr of buckets.values()) {
    for (let i = 0; i + 1 < arr.length; i += 2) {
      paired.push([arr[i], arr[i + 1]]);
    }
    if (arr.length % 2 === 1) {
      leftovers.push(arr[arr.length - 1]);
    }
  }
  for (let i = 0; i + 1 < leftovers.length; i += 2) {
    paired.push([leftovers[i], leftovers[i + 1]]);
  }

  const eraBase = save.era === 'NFL' ? 11 : save.era === 'COLLEGE' ? 13 : 11;
  for (const [a, b] of paired) {
    const teamA = getTeamByIdForEra(a, targetEra, save.selectedState);
    const teamB = getTeamByIdForEra(b, targetEra, save.selectedState);
    const diffAB = ((Number(teamA.offense) || 6) - (Number(teamB.defense) || 6)) * 1.15;
    const diffBA = ((Number(teamB.offense) || 6) - (Number(teamA.defense) || 6)) * 1.15;
    const swingA = Math.round((Math.random() + Math.random() - 0.65) * 10);
    const swingB = Math.round((Math.random() + Math.random() - 0.65) * 10);
    const scoreA = Math.max(0, Math.min(52, Math.round(eraBase + (Number(teamA.offense) || 6) * 1.35 + diffAB + swingA)));
    const scoreB = Math.max(0, Math.min(52, Math.round(eraBase + (Number(teamB.offense) || 6) * 1.35 + diffBA + swingB)));
    let finalA = scoreA === 1 || scoreA === 4 ? scoreA + 2 : scoreA;
    let finalB = scoreB === 1 || scoreB === 4 ? scoreB + 2 : scoreB;
    if (finalA === finalB) {
      if (save.era === 'NFL' && Math.random() < 0.12) {
        // Leave as tie
      } else if ((Number(teamA.offense) || 6) + (Number(teamA.defense) || 6) + Math.random() * 4 >= (Number(teamB.offense) || 6) + (Number(teamB.defense) || 6)) {
        finalA += 3;
      } else {
        finalB += 3;
      }
    }

    const rowA = safeStandingsRow(next, a);
    const rowB = safeStandingsRow(next, b);
    rowA.pointsFor += finalA;
    rowA.pointsAgainst += finalB;
    rowB.pointsFor += finalB;
    rowB.pointsAgainst += finalA;
    rowA.opponentsPlayed?.push(b);
    rowB.opponentsPlayed?.push(a);
    if (finalA > finalB) {
      rowA.wins += 1;
      rowB.losses += 1;
      rowA.opponentsBeaten?.push(b);
      rowB.opponentsLostTo?.push(a);
    } else if (finalB > finalA) {
      rowB.wins += 1;
      rowA.losses += 1;
      rowB.opponentsBeaten?.push(a);
      rowA.opponentsLostTo?.push(b);
    } else {
      rowA.ties += 1;
      rowB.ties += 1;
    }
    next[a] = rowA;
    next[b] = rowB;
  }
  void playedWeek;
  return next;
}

export function generateCoachObjective(params: {
  era: CareerEra;
  week: number;
  player: { position: Position; starRating?: number };
}): CoachObjective {
  const pos = params.player.position;
  const eraMult = params.era === 'NFL' ? 1.25 : params.era === 'COLLEGE' ? 1.05 : 0.85;
  const variant = Math.abs((params.week || 1) + pos.charCodeAt(0)) % 3;
  const coinBonus = params.era === 'HIGH_SCHOOL' ? 1 : 2;
  const xpBonus = Math.round(35 * eraMult);

  if (pos === 'QB') {
    if (variant === 0) {
      const yds = Math.round(180 * eraMult / 10) * 10;
      return {
        id: `obj_qb_yds_${params.week}`,
        label: `THROW FOR ${yds}+ PASSING YARDS`,
        target: `${yds}+ PASS YDS`,
        metric: 'PASS_YDS',
        threshold: yds,
        xpBonus,
        coinBonus,
      };
    }
    if (variant === 1) {
      const tds = params.era === 'NFL' ? 3 : 2;
      return {
        id: `obj_qb_td_${params.week}`,
        label: `THROW ${tds}+ PASSING TOUCHDOWNS`,
        target: `${tds}+ PASS TD`,
        metric: 'PASS_TD',
        threshold: tds,
        xpBonus: xpBonus + 10,
        coinBonus,
      };
    }
    return {
      id: `obj_qb_clean_${params.week}`,
      label: 'WIN GAME WITH 0 INTERCEPTIONS',
      target: 'WIN + 0 INT',
      metric: 'NO_INT_WIN',
      threshold: 1,
      xpBonus: xpBonus + 15,
      coinBonus,
    };
  }
  if (pos === 'RB') {
    if (variant === 0) {
      const yds = Math.round(75 * eraMult / 5) * 5;
      return {
        id: `obj_rb_yds_${params.week}`,
        label: `RUSH FOR ${yds}+ YARDS`,
        target: `${yds}+ RUSH YDS`,
        metric: 'RUSH_YDS',
        threshold: yds,
        xpBonus,
        coinBonus,
      };
    }
    return {
      id: `obj_rb_td_${params.week}`,
      label: 'SCORE 2+ RUSHING TOUCHDOWNS',
      target: '2+ RUSH TD',
      metric: 'RUSH_TD',
      threshold: 2,
      xpBonus: xpBonus + 10,
      coinBonus,
    };
  }
  if (pos === 'WR' || pos === 'TE') {
    if (variant === 0) {
      const yds = Math.round((pos === 'WR' ? 85 : 65) * eraMult / 5) * 5;
      return {
        id: `obj_rec_yds_${params.week}`,
        label: `GAIN ${yds}+ RECEIVING YARDS`,
        target: `${yds}+ REC YDS`,
        metric: 'REC_YDS',
        threshold: yds,
        xpBonus,
        coinBonus,
      };
    }
    if (variant === 1) {
      const rec = pos === 'WR' ? 6 : 5;
      return {
        id: `obj_rec_ct_${params.week}`,
        label: `CATCH ${rec}+ PASSES IN THE GAME`,
        target: `${rec}+ REC`,
        metric: 'REC_CT',
        threshold: rec,
        xpBonus,
        coinBonus,
      };
    }
    return {
      id: `obj_rec_td_${params.week}`,
      label: 'HAUL IN A RECEIVING TOUCHDOWN',
      target: '1+ REC TD',
      metric: 'REC_TD',
      threshold: 1,
      xpBonus: xpBonus + 8,
      coinBonus,
    };
  }
  if (pos === 'OL') {
    const blk = params.era === 'NFL' ? 6 : 4;
    return {
      id: `obj_ol_blk_${params.week}`,
      label: `LOG ${blk}+ KEY BLOCKS FOR YOUR BACKFIELD`,
      target: `${blk}+ BLOCKS`,
      metric: 'BLOCKS',
      threshold: blk,
      xpBonus,
      coinBonus,
    };
  }
  if (pos === 'DL' || pos === 'LB' || pos === 'DB' || pos === 'CB' || pos === 'S') {
    if (variant === 0) {
      const tck = pos === 'LB' ? 6 : 4;
      return {
        id: `obj_def_tck_${params.week}`,
        label: `RECORD ${tck}+ TOTAL TACKLES`,
        target: `${tck}+ TACKLES`,
        metric: 'TACKLES',
        threshold: tck,
        xpBonus,
        coinBonus,
      };
    }
    if (variant === 1 && (pos === 'DL' || pos === 'LB')) {
      return {
        id: `obj_def_sck_${params.week}`,
        label: 'GET HOME FOR 1+ QUARTERBACK SACK',
        target: '1+ SACK',
        metric: 'SACKS',
        threshold: 1,
        xpBonus: xpBonus + 12,
        coinBonus,
      };
    }
    return {
      id: `obj_def_int_${params.week}`,
      label: 'EARN AN 8+ DEFENSIVE MATCH GRADE',
      target: '8+ GRADE',
      metric: 'GAME_RATING',
      threshold: 8,
      xpBonus: xpBonus + 10,
      coinBonus,
    };
  }
  if (pos === 'K') {
    return {
      id: `obj_k_fg_${params.week}`,
      label: 'CONNECT ON 2+ FIELD GOALS OR 8+ GRADE',
      target: '2+ FG',
      metric: 'FG_MADE',
      threshold: 2,
      xpBonus,
      coinBonus,
    };
  }
  if (pos === 'P') {
    return {
      id: `obj_p_in20_${params.week}`,
      label: 'PIN 1+ PUNT INSIDE THE 20 OR 8+ GRADE',
      target: '1+ IN20',
      metric: 'PUNT_IN20',
      threshold: 1,
      xpBonus,
      coinBonus,
    };
  }
  if (pos === 'KR' || pos === 'PR') {
    return {
      id: `obj_ret_yds_${params.week}`,
      label: 'GAIN 55+ RETURN YARDS ON SPECIAL TEAMS',
      target: '55+ RET YDS',
      metric: 'RET_YDS',
      threshold: 55,
      xpBonus,
      coinBonus,
    };
  }
  return {
    id: `obj_gen_rate_${params.week}`,
    label: 'FINISH WITH AN 8+ COACH GAME GRADE',
    target: '8+ GRADE',
    metric: 'GAME_RATING',
    threshold: 8,
    xpBonus,
    coinBonus,
  };
}

export function evaluateCoachObjective(
  obj: CoachObjective,
  matchStats: Partial<StatLine>,
  won: boolean,
  gameRating: number
): boolean {
  switch (obj.metric) {
    case 'PASS_YDS':
      return (matchStats.passYards ?? 0) >= obj.threshold;
    case 'PASS_TD':
      return (matchStats.passTD ?? 0) >= obj.threshold;
    case 'NO_INT_WIN':
      return won && (matchStats.interceptions ?? 0) === 0;
    case 'RUSH_YDS':
      return (matchStats.rushYards ?? 0) >= obj.threshold;
    case 'RUSH_TD':
      return (matchStats.rushTD ?? 0) >= obj.threshold;
    case 'REC_YDS':
      return (matchStats.recYards ?? 0) >= obj.threshold;
    case 'REC_CT':
      return (matchStats.receptions ?? 0) >= obj.threshold;
    case 'REC_TD':
      return (matchStats.recTD ?? 0) >= obj.threshold;
    case 'BLOCKS':
      return (matchStats.blocks ?? 0) >= obj.threshold;
    case 'TACKLES':
      return (matchStats.tackles ?? 0) >= obj.threshold;
    case 'SACKS':
      return (matchStats.sacks ?? 0) >= obj.threshold;
    case 'DEF_INT':
      return (matchStats.defInt ?? 0) >= obj.threshold;
    case 'FG_MADE':
      return (matchStats.fgMade ?? 0) >= obj.threshold || gameRating >= 8;
    case 'PUNT_IN20':
      return (matchStats.puntIn20 ?? 0) >= obj.threshold || gameRating >= 8;
    case 'RET_YDS':
      return (matchStats.returnYards ?? 0) >= obj.threshold || gameRating >= 8;
    case 'GAME_RATING':
    default:
      return gameRating >= obj.threshold;
  }
}

export function applyMatchOutcome(
  save: CareerSave,
  playerScore: number,
  oppScore: number,
  matchStats: Partial<StatLine>,
  gameRating: number,
  matchMeta?: {
    redRouteCompletions?: number;
    redRouteInts?: number;
    wasSimmed?: boolean;
    simWeight?: number;
  }
): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const preMatchCash = Number(save.player.cash) || 0;
  const preMatchMood = Number(save.player.morale) || 70;
  const preMatchCond = Number(save.player.condition) || 85;
  const preMatchTrust = Number(save.player.relationships?.coach) || 70;
  const gameIndex = next.schedule.findIndex((g) => g.week === next.week && !g.played);
  if (gameIndex === -1) return next;

  const game = next.schedule[gameIndex];
  const targetEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const team = getTeamByIdForEra(next.teamId, targetEra, next.selectedState);
  const opp = getTeamByIdForEra(game.opponentId, targetEra, team.state || next.selectedState);
  const safePlayerScore = Math.max(0, Math.round(Number(playerScore) || 0));
  const safeOppScore = Math.max(0, Math.round(Number(oppScore) || 0));
  const safeRating = Math.max(1, Math.min(10, Math.round(Number(gameRating) || 6)));

  game.played = true;
  game.playerTeamScore = safePlayerScore;
  game.opponentScore = safeOppScore;
  game.gameRating = safeRating;
  if (typeof matchMeta?.simWeight === 'number' && matchMeta.simWeight > 0) {
    next.simulatedGames = Number(
      ((Number(next.simulatedGames) || 0) + Math.max(0, Math.min(1, matchMeta.simWeight))).toFixed(3)
    );
  } else if (matchMeta?.wasSimmed) {
    next.simulatedGames = Number(((Number(next.simulatedGames) || 0) + 1).toFixed(3));
  }

  const won = safePlayerScore > safeOppScore;
  const tied = safePlayerScore === safeOppScore;

  // Update standings during regular season with NaN-safe row fallback
  if (!game.isPlayoff) {
    if (!next.standings) next.standings = {};
    const myRow = safeStandingsRow(next.standings, next.teamId);
    const oppRow = safeStandingsRow(next.standings, opp.id);
    myRow.pointsFor += safePlayerScore;
    myRow.pointsAgainst += safeOppScore;
    oppRow.pointsFor += safeOppScore;
    oppRow.pointsAgainst += safePlayerScore;
    myRow.opponentsPlayed?.push(opp.id);
    oppRow.opponentsPlayed?.push(next.teamId);
    if (won) {
      myRow.wins += 1;
      oppRow.losses += 1;
      myRow.opponentsBeaten?.push(opp.id);
      oppRow.opponentsLostTo?.push(next.teamId);
    } else if (tied) {
      myRow.ties += 1;
      oppRow.ties += 1;
    } else {
      myRow.losses += 1;
      oppRow.wins += 1;
      oppRow.opponentsBeaten?.push(next.teamId);
      myRow.opponentsLostTo?.push(opp.id);
    }
    next.standings[next.teamId] = myRow;
    next.standings[opp.id] = oppRow;
    next.standings = simulateLeagueWeek(next, next.week, opp.id);
  }

  // Merge stats
  const fullGameStats: Partial<StatLine> = { ...matchStats, games: 1 };
  next.seasonStats = addStats(next.seasonStats, fullGameStats);
  next.careerStats = addStats(next.careerStats, fullGameStats);
  if (next.era !== 'RETIRED') {
    next.careerByEra[next.era] = addStats(next.careerByEra[next.era], fullGameStats);
  }

  // Ensure Front Office exists early for Rehab facility injury recovery checks
  const foEarly = next.frontOffice
    ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
    : getDefaultFrontOffice(next.era);
  const tmRehabTick = foEarly.rehabLevel >= 7 ? 2 : 1;

  // Update teammates' simulated season stats, morale, condition, injuries & young player in-season growth
  next.roster = next.roster.map((tm) => {
    const wasInjured = (Number(tm.injuryWeeks) || 0) > 0;
    const isInactive = wasInjured || Boolean(tm.benched) || Boolean(tm.redshirt) || Boolean(tm.reserve);
    const yds = isInactive ? 0 : tm.position === 'QB' ? 180 + Math.floor(Math.random() * 110) :
      tm.position === 'RB' || tm.position === 'WR' ? 45 + Math.floor(Math.random() * 70) : 0;
    const tds = !isInactive && yds > 75 && Math.random() > 0.45 ? 1 : 0;
    const tackles = !isInactive && ['DL', 'LB', 'DB', 'CB', 'S'].includes(tm.position) ? 3 + Math.floor(Math.random() * 6) : 0;

    // Realistic morale shift after game
    const moraleShift = won ? 3 + Math.floor(Math.random() * 4) : -(2 + Math.floor(Math.random() * 3));
    const nextMorale = Math.max(18, Math.min(99, tm.morale + moraleShift));

    // Young teammates with potential room can gain a bar mid-season on wins
    let nextAttrs = tm.attributes;
    let nextRating = tm.rating;
    if (!isInactive && nextAttrs && tm.maxAttributes && tm.age <= 25 && won && Math.random() < 0.16) {
      const growKeys = (['skill', 'speed', 'strength', 'stamina', 'footballIq', 'clutch'] as const).filter(
        (k) => (nextAttrs![k] ?? 5) < (tm.maxAttributes![k] ?? 8)
      );
      if (growKeys.length > 0) {
        const pickedKey = growKeys[Math.floor(Math.random() * growKeys.length)];
        nextAttrs = { ...nextAttrs, [pickedKey]: (nextAttrs[pickedKey] ?? 5) + 1 };
        nextRating = calculateStarRating(nextAttrs, tm.position);
      }
    }

    // Condition drain / rest recovery & injury ticks tied to Condition < 45% + Rehab Facilities
    let nextInjuryWeeks = Math.max(0, Math.round(Number(tm.injuryWeeks) || 0));
    let nextInjuryType = tm.injuryType || '';
    let nextCond = Number(tm.condition) || 85;
    if (nextInjuryWeeks > 0) {
      nextInjuryWeeks = Math.max(0, nextInjuryWeeks - tmRehabTick);
      if (nextInjuryWeeks === 0) {
        nextInjuryType = '';
        nextCond = Math.min(92, Math.max(68, nextCond + 18 + foEarly.rehabLevel * 2));
      } else {
        nextCond = Math.min(82, nextCond + 8 + foEarly.rehabLevel);
      }
    } else if (isInactive) {
      nextCond = Math.min(100, nextCond + 10 + foEarly.rehabLevel * 2);
    } else {
      const drain = Math.max(1, 3 + Math.floor(Math.random() * 6) - Math.floor(foEarly.rehabLevel / 2));
      nextCond = Math.max(38, Math.min(100, nextCond - drain));
      // Realistic injury/rest cadence: fatigued players risk multi-week injuries, plus occasional random rest/minor tweak
      const fatiguedInjury = nextCond < 46 && Math.random() < (nextCond < 38 ? 0.24 : 0.12);
      const randomRestOrTweak = !fatiguedInjury && next.week % 2 === 0 && Math.random() < 0.08;
      if (fatiguedInjury) {
        const baseWks = 1 + Math.floor(Math.random() * 3);
        nextInjuryWeeks = calcInjuryRecoveryWeeks(baseWks, foEarly.rehabLevel);
        nextInjuryType = RETRO_INJURY_TYPES[Math.floor(Math.random() * RETRO_INJURY_TYPES.length)];
      } else if (randomRestOrTweak) {
        nextInjuryWeeks = 1;
        nextInjuryType = Math.random() < 0.5 ? 'Rest / Soreness' : 'Minor Tweak';
      }
    }

    return {
      ...tm,
      attributes: nextAttrs,
      rating: nextRating,
      isStar: nextRating >= 3.5,
      morale: nextMorale,
      condition: Math.round(nextCond),
      injuryWeeks: nextInjuryWeeks,
      injuryType: nextInjuryType,
      stats: {
        yards: tm.stats.yards + yds,
        tds: tm.stats.tds + tds,
        tackles: tm.stats.tackles + tackles,
      },
    };
  });

  // Ensure Front Office & Player Records exist on older saves
  const fo = next.frontOffice
    ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
    : getDefaultFrontOffice(next.era);
  fo.cc = Math.max(0, (Number(fo.cc) || 0) + (won ? 2 : 1) + (safeRating >= 8 ? 1 : 0));
  next.frontOffice = fo;
  next.playerRecords = recordPlayerStatRecords(
    next.playerRecords,
    matchStats,
    next.seasonStats,
    next.careerStats
  );

  // Balanced XP & Leveling + Lifestyle + Front Office Facility Perks
  const perks = getLifestylePerks(next.player.ownedItemIds ?? []);
  const facilityXpPct = Math.max(0, (fo.trainingLevel - 1) * 4);
  const facilityRehabBonus = Math.max(0, (fo.rehabLevel - 1) * 1.5);
  const facilityFansBonus = Math.max(0, Math.floor((fo.stadiumLevel - 1) / 2));

  // Evaluate active Coach Objective before applying XP & promotions
  const activeObj = next.activeObjective ?? generateCoachObjective({
    era: next.era,
    week: next.week,
    player: next.player,
  });
  const objectiveAchieved = evaluateCoachObjective(activeObj, matchStats, won, safeRating);
  const objXpBonus = objectiveAchieved ? activeObj.xpBonus : 0;
  const objCoinBonus = objectiveAchieved ? activeObj.coinBonus : 0;
  if (objCoinBonus > 0) {
    fo.cc += objCoinBonus;
    next.frontOffice = fo;
  }

  const isCoachCareer = next.careerMode === 'COACH';
  const earnedXP = calcMatchXp(safeRating, won, perks.xpBonusPct + facilityXpPct) + objXpBonus;
  next.player.xp += earnedXP;
  while (next.player.xp >= next.player.xpToNext) {
    next.player.xp -= next.player.xpToNext;
    next.player.level += 1;
    if (!isCoachCareer) {
      next.player.skillPoints += 1;
    }
    next.player.xpToNext = calcNextLevelXp(next.player.xpToNext);
    if (!isCoachCareer && next.player.level === 4 && next.player.traits.length === 0) {
      next.player.traits.push(pick(PLAYER_TRAITS));
    }
  }

  // Evaluate newly earned player badges from level & cumulative stats (Player Career only)
  if (!isCoachCareer) {
    const prevUnlocked = new Set<string>(next.player.unlockedBadges ?? []);
    const prevEquipped = Array.isArray(next.player.equippedBadges) ? [...next.player.equippedBadges] : [];
    const earnedIds = evaluateEarnedBadgeIds(
      next.player.position,
      next.player.level,
      next.player.attributes as unknown as Record<string, number>,
      next.careerStats
    );
    const newlyEarned: string[] = [];
    for (const id of earnedIds) {
      if (!prevUnlocked.has(id)) {
        prevUnlocked.add(id);
        newlyEarned.push(id);
        if (prevEquipped.length < MAX_EQUIPPED_BADGES && !prevEquipped.includes(id)) {
          prevEquipped.push(id);
        }
      }
    }
    next.player.unlockedBadges = Array.from(prevUnlocked);
    next.player.equippedBadges = prevEquipped.slice(0, MAX_EQUIPPED_BADGES);
    if (newlyEarned.length > 0) {
      const names = newlyEarned.map((id) => getBadgeById(id)?.name ?? id).join(', ');
      next.newsFeed.unshift({
        id: `bdg_${Date.now()}`,
        week: next.week,
        headline: `BADGE UNLOCKED: ${names}!`,
        body: `${next.player.firstName} ${next.player.lastName} earned new ${next.player.position} badge${newlyEarned.length > 1 ? 's' : ''}: ${names}. Equip up to 3 in Roster!`,
      });
    }
  }

  // Condition, Injury Recovery / Triggers, Morale, Relationships, Payday (Coach vs Player aware)
  if (isCoachCareer) {
    next.player.condition = 100;
    next.player.injuryWeeks = 0;
    next.player.injuryType = '';
    next.player.morale = Math.min(100, Math.max(20, next.player.morale + (won ? 5 : -4) + (safeRating >= 7 ? 3 : -1)));
    next.coachSecurityPrev = Math.max(5, Math.min(100, Number(next.coachSecurity ?? 78) || 78));
    next.coachSecurity = Math.max(
      5,
      Math.min(100, next.coachSecurityPrev + (won ? 4 : -6) + (safeRating >= 8 ? 3 : 0))
    );
    next.player.relationships.coach = next.coachSecurity;
    next.player.relationships.fans = Math.min(100, Math.max(10, next.player.relationships.fans + (won ? 5 : -4) + facilityFansBonus));
  } else {
    const prevInjWeeks = Math.max(0, Math.round(Number(next.player.injuryWeeks) || 0));
    if (prevInjWeeks > 0) {
      const userHealTick = 1 + Math.floor(Math.max(0, fo.rehabLevel - 1) / 5);
      next.player.injuryWeeks = Math.max(0, prevInjWeeks - userHealTick);
      if (next.player.injuryWeeks === 0) {
        const clearedType = next.player.injuryType || 'Injury';
        next.player.injuryType = '';
        next.player.condition = Math.min(94, Math.max(70, next.player.condition + 22 + fo.rehabLevel * 2));
        next.newsFeed.unshift({
          id: `inj_clear_${Date.now()}`,
          week: next.week,
          headline: `CLEARED TO PLAY: ${next.player.lastName.toUpperCase()} RECOVERED`,
          body: `Medical staff cleared ${next.player.firstName} ${next.player.lastName} from ${clearedType} (Rehab Lvl ${fo.rehabLevel}).`,
        });
      } else {
        next.player.condition = Math.min(82, next.player.condition + 10 + fo.rehabLevel);
      }
    } else {
      const staminaFactor = Math.max(0.42, 1.0 - (next.player.attributes.stamina + perks.attrBoost.stamina) * 0.05);
      const condDrain = Math.max(2, Math.round(7 * staminaFactor - (perks.conditionRegenBonus + facilityRehabBonus) * 0.5));
      next.player.condition = Math.max(38, Math.min(100, next.player.condition - condDrain));
      if (next.player.condition < 46) {
        const injRisk = next.player.condition < 40 ? 0.24 : 0.12;
        if (Math.random() < injRisk) {
          const baseWeeks = next.player.condition < 40 ? 1 + Math.floor(Math.random() * 2) : 1;
          const injWeeks = calcInjuryRecoveryWeeks(baseWeeks, fo.rehabLevel);
          const injType = next.player.condition >= 42 ? 'Rest / Soreness' : RETRO_INJURY_TYPES[Math.floor(Math.random() * RETRO_INJURY_TYPES.length)];
          next.player.injuryWeeks = injWeeks;
          next.player.injuryType = injType;
          next.newsFeed.unshift({
            id: `inj_${Date.now()}`,
            week: next.week,
            headline: `INJURY REPORT: ${next.player.lastName.toUpperCase()} (${injType.toUpperCase()}, ${injWeeks} WK${injWeeks > 1 ? 'S' : ''})`,
            body: `Workload at ${next.player.condition}% condition led to ${injType} (${injWeeks} week${injWeeks > 1 ? 's' : ''} out with Rehab Lvl ${fo.rehabLevel}).`,
          });
        }
      } else if (next.week % 2 === 0 && Math.random() < 0.06) {
        next.player.injuryWeeks = 1;
        next.player.injuryType = 'Load Mgmt Rest';
        next.newsFeed.unshift({
          id: `rest_${Date.now()}`,
          week: next.week,
          headline: `REST DAY: ${next.player.lastName.toUpperCase()} (LOAD MGMT)`,
          body: `Coaching staff scheduled a 1-week rest/maintenance break to keep ${next.player.firstName} fresh down the stretch.`,
        });
      }
    }

    next.player.morale = Math.min(100, Math.max(15, next.player.morale + (won ? 5 : -4) + (safeRating >= 7 ? 3 : -2)));
    next.player.relationships.coach = Math.min(
      100,
      Math.max(
        10,
        next.player.relationships.coach +
          (safeRating >= 7 ? 4 : -2) +
          (won ? 2 : -1) +
          (objectiveAchieved ? 5 : 0) +
          Math.round(perks.coachBonus * 0.5)
      )
    );
    next.player.relationships.fans = Math.min(100, Math.max(10, next.player.relationships.fans + (won ? 4 : -3) + (safeRating >= 8 ? 4 : 0) + Math.round(perks.fansBonus * 0.5) + facilityFansBonus));
    next.player.relationships.agent = Math.min(100, Math.max(10, next.player.relationships.agent + Math.round(perks.agentBonus * 0.5)));
    next.player.relationships.gpa = Number(Math.min(4.0, Math.max(1.5, next.player.relationships.gpa + perks.gpaBonus * 0.35)).toFixed(2));
  }

  // Role promotion based on coach trust & star rating (Player Career only)
  const prevRole = next.player.contract.role;
  if (!isCoachCareer) {
    if (next.player.relationships.coach >= 85 && next.player.starRating >= 4) {
      next.player.contract.role = 'Franchise Star';
    } else if (next.player.relationships.coach >= 75 && prevRole !== 'Franchise Star') {
      next.player.contract.role = 'Captain';
    }
  }
  const promotedRole = !isCoachCareer && next.player.contract.role !== prevRole ? next.player.contract.role : undefined;

  next.lastObjectiveResult = {
    label: activeObj.label,
    target: activeObj.target,
    achieved: objectiveAchieved,
    xpBonus: objXpBonus,
    coinBonus: objCoinBonus,
    promotedRole,
  };
  next.activeObjective = generateCoachObjective({
    era: next.era,
    week: next.week + 1,
    player: next.player,
  });

  // Recruiting star growth in HS driven dynamically by actual on-field production, record & GPA (Player Career only)
  if (next.era === 'HIGH_SCHOOL' && !isCoachCareer) {
    const prevStars = next.player.recruitingStars;
    const evalRes = evaluateHighSchoolRecruiting(next);
    next.player.recruitingStars = evalRes.stars;
    if (evalRes.stars > prevStars) {
      next.newsFeed.unshift({
        id: `rec_${Date.now()}`,
        week: next.week,
        headline: `RECRUITING STOCK UP: ${next.player.firstName} ${next.player.lastName} Elevated to ${evalRes.stars}★ Prospect!`,
        body: `National scouts bumped ${next.player.lastName} after strong ${next.selectedState} Varsity production (${evalRes.highlightsSummary}).`,
      });
    }
  }

  // Cash payout (NIL / NFL Game Check + TD Bonus + Outside-Life Passive Income / Upkeep)
  const gameTds = (matchStats.passTD ?? 0) + (matchStats.rushTD ?? 0) + (matchStats.recTD ?? 0);
  const gamePay = isCoachCareer
    ? Math.round((Number(next.player.contract.salaryPerYear) || 65000) / Math.max(1, next.totalWeeks))
    : next.era === 'HIGH_SCHOOL'
      ? 50
      : Math.round(next.player.contract.salaryPerYear / next.totalWeeks) +
        gameTds * next.player.contract.tdBonus;
  const outsideLifeNet = -Math.round(perks.weeklyNetUpkeep * 0.35);
  next.player.cash = Math.max(0, next.player.cash + gamePay + outsideLifeNet);

  // News item
  next.newsFeed.unshift({
    id: `n_${Date.now()}`,
    week: next.week,
    headline: `${team.shortName} ${won ? 'Defeats' : 'Falls to'} ${opp.shortName} (${playerScore}-${oppScore})`,
    body: isCoachCareer
      ? `Coach ${next.player.lastName} guided ${team.shortName} to a ${gameRating.toFixed(1)}/10 team grade (+${earnedXP} Coach XP).`
      : `${next.player.firstName} ${next.player.lastName} earned a ${gameRating.toFixed(1)}/10 game grade (+${earnedXP} XP${gamePay > 0 ? `, +$${gamePay.toLocaleString()}` : ''}${outsideLifeNet > 0 ? `, +$${outsideLifeNet.toLocaleString()} passive` : ''}).`,
  });
  next.newsFeed = next.newsFeed.slice(0, 20);

  // Queue post-game News popup (Around the Nation / Final Score)
  {
    const myStr = (Number(team.offense || 6) + Number(team.defense || 6)) / 2;
    const oppStr = (Number(opp.offense || 6) + Number(opp.defense || 6)) / 2;
    const isUpset = (won && oppStr - myStr >= 1.2) || (!won && myStr - oppStr >= 1.2);
    const isBlowout = Math.abs(playerScore - oppScore) >= 21;
    const otherIds = Object.keys(next.standings || {}).filter((id) => id !== next.teamId && id !== opp.id);
    const otherScores: Array<{ away: string; awayScore: number; home: string; homeScore: number; upset?: boolean }> = [];
    const seed = (next.week || 1) * 31 + (next.seasonNumber || 1) * 17;
    if (otherIds.length >= 4) {
      for (let i = 0; i < 2; i++) {
        const aId = otherIds[(seed + i * 7) % otherIds.length];
        const hId = otherIds[(seed + i * 7 + 3) % otherIds.length];
        if (!aId || !hId || aId === hId) continue;
        const aT = getTeamByIdForEra(aId, next.era, next.selectedState);
        const hT = getTeamByIdForEra(hId, next.era, next.selectedState);
        const aSc = 13 + ((seed + i * 11) % 24);
        const hSc = 14 + ((seed + i * 13 + 5) % 26);
        const aOvr = (Number(aT.offense || 6) + Number(aT.defense || 6)) / 2;
        const hOvr = (Number(hT.offense || 6) + Number(hT.defense || 6)) / 2;
        otherScores.push({
          away: aT.shortName,
          awayScore: aSc,
          home: hT.shortName,
          homeScore: hSc,
          upset: (aSc > hSc && hOvr - aOvr >= 1.5) || (hSc > aSc && aOvr - hOvr >= 1.5),
        });
      }
    }
    next.pendingNewsPopup = {
      id: `np_${Date.now()}`,
      category: isUpset
        ? next.era === 'NFL'
          ? 'AROUND THE LEAGUE'
          : 'AROUND THE NATION'
        : won
          ? 'FINAL SCORE'
          : 'POSTGAME WIRE',
      headline: isUpset
        ? won
          ? `${team.shortName} stuns ${opp.shortName}, ${playerScore}-${oppScore}.`
          : `${opp.shortName} stuns ${team.shortName}, ${oppScore}-${playerScore}.`
        : isBlowout
          ? won
            ? `${team.shortName} dominates ${opp.shortName}, ${playerScore}-${oppScore}.`
            : `${opp.shortName} rolls past ${team.shortName}, ${oppScore}-${playerScore}.`
          : won
            ? `${team.shortName} tops ${opp.shortName}, ${playerScore}-${oppScore}.`
            : `${opp.shortName} edges ${team.shortName}, ${oppScore}-${playerScore}.`,
      moreHint: 'More in League > NEWS.',
      week: next.week,
      scores: otherScores,
    };
  }

  // Achievements check
  if (won && !next.achievements.includes('First Victory')) next.achievements.push('First Victory');
  if (gameTds >= 3 && !next.achievements.includes('3+ TD Explosion')) next.achievements.push('3+ TD Explosion');
  if ((matchStats.defInt ?? 0) >= 2 && !next.achievements.includes('Ball Hawk (2+ INT)')) next.achievements.push('Ball Hawk (2+ INT)');
  if ((matchStats.sacks ?? 0) >= 2 && !next.achievements.includes('Sack Artist (2+ Sacks)')) next.achievements.push('Sack Artist (2+ Sacks)');
  if ((matchStats.fgLong ?? 0) >= 50 && !next.achievements.includes('50+ Yard Bomb')) next.achievements.push('50+ Yard Bomb');

  // Duo Chemistry & Locker Room Morale updates (Red Route completions build UNSTOPPABLE duos; forced INTs/neglect spark trade demands)
  const baseDuo = Array.isArray(next.duoChemistry) && next.duoChemistry.length > 0
    ? [...next.duoChemistry]
    : initDuoChemistry(next.roster);
  const redHits = Math.max(0, Number(matchMeta?.redRouteCompletions) || (won && (matchStats.passTD ?? 0) >= 2 ? 2 : (matchStats.passComp ?? 0) > 6 ? 1 : 0));
  const redInts = Math.max(0, Number(matchMeta?.redRouteInts) || Math.floor((matchStats.interceptions ?? 0) / 2));

  next.duoChemistry = baseDuo.map((entry, idx) => {
    const delta =
      (idx === 0 ? redHits * 6 : Math.floor(redHits * 3)) -
      redInts * 5 +
      (won ? 3 : -2);
    const nextScore = Math.max(10, Math.min(100, entry.score + delta));
    return {
      ...entry,
      score: nextScore,
      affinity: nextScore,
      tier: computeDuoTier(nextScore),
      completions: entry.completions + (idx === 0 ? Math.max(1, redHits + redInts) : 1),
      redRouteCompletions: (entry.redRouteCompletions ?? 0) + (idx === 0 ? redHits : 0),
    };
  });

  // Apply chemistry / forced INT feedback to star receivers & trigger portal/trade demand alerts if neglected
  const neglectedStar = next.roster.find(
    (tm) => ['WR', 'TE', 'RB'].includes(tm.position) && tm.morale <= 34
  );
  if (neglectedStar && !won) {
    const actionLabel = next.era === 'NFL' ? 'TRADE REQUEST' : 'TRANSFER PORTAL ALERT';
    next.newsFeed.unshift({
      id: `lock_${Date.now()}`,
      week: next.week,
      headline: `${actionLabel}: ${neglectedStar.name.toUpperCase()} FRUSTRATED WITH USAGE`,
      body: `${neglectedStar.position} ${neglectedStar.name} voiced frustration after forced turnovers & low chemistry (${neglectedStar.morale}% morale). Feed the Red Route!`,
    });
  }

  // Player Career Merit-Based Depth Chart & Mid-Season Release evaluation
  if ((next.careerMode ?? 'PLAYER') === 'PLAYER') {
    const ints = Number(matchStats.interceptions) || 0;
    const fumbles = Number(matchStats.fumbles) || 0;
    const prevTrust = Number(next.coachTrustGrade ?? 78);
    const trustDelta =
      (safeRating >= 8 ? 7 : safeRating >= 6 ? 3 : safeRating <= 4 ? -9 : -3) +
      (won ? 3 : -2) -
      ints * 5 -
      fumbles * 4 +
      (objectiveAchieved ? 4 : 0);
    const newTrust = Math.max(5, Math.min(100, prevTrust + trustDelta));
    next.coachTrustGrade = newTrust;

    const prevStr = next.depthChartString ?? 1;
    const meritEval = computeDepthChart(next);
    next.depthChartString = meritEval.userString;

    if ((next.player.injuryWeeks ?? 0) === 0) {
      if (meritEval.userString === 1 && prevStr > 1) {
        next.newsFeed.unshift({
          id: `start_${Date.now()}`,
          week: next.week,
          headline: `EARNED 1ST STRING STARTER: ${next.player.lastName.toUpperCase()}`,
          body: `${next.player.firstName} ${next.player.lastName} won the ${next.player.position} starting job on the merit depth chart!`,
        });
      } else if (meritEval.userString > prevStr) {
        next.newsFeed.unshift({
          id: `bench_${Date.now()}`,
          week: next.week,
          headline: `DEPTH CHART DROP TO ${meritEval.userString === 3 ? '3RD' : '2ND'} STRING: ${next.player.lastName.toUpperCase()}`,
          body: `Higher-rated competition or turnover dips (${newTrust} Trust) moved ${next.player.lastName} behind the starter. Upgrade skills & perform to reclaim 1st string!`,
        });
      }
    }

    // Repeated benching + critical trust (<20) triggers mid-season cut / lower-tier offers
    if (
      (next.depthChartString ?? 1) >= 2 &&
      newTrust < 20 &&
      next.phase === 'REGULAR_SEASON' &&
      next.week < next.totalWeeks - 1
    ) {
      const cutPool = (
        next.era === 'HIGH_SCHOOL'
          ? HIGH_SCHOOL_TEAMS.filter((t) => t.era === 'HIGH_SCHOOL' && t.state === (team.state || next.selectedState))
          : next.era === 'COLLEGE'
            ? COLLEGE_TEAMS.filter((t) => t.era === 'COLLEGE')
            : NFL_TEAMS.filter((t) => t.era === 'NFL')
      ).filter((t) => t.id !== next.teamId && (t.prestige || 2) <= 2);
      const fallbackPool = (
        next.era === 'HIGH_SCHOOL'
          ? HIGH_SCHOOL_TEAMS.filter((t) => t.era === 'HIGH_SCHOOL')
          : next.era === 'COLLEGE'
            ? COLLEGE_TEAMS
            : NFL_TEAMS
      ).filter((t) => t.id !== next.teamId);
      const offersPool = shuffleArr(cutPool.length >= 3 ? cutPool : fallbackPool).slice(0, 4);
      next.isCutFreeAgent = true;
      next.phase = 'MIDSEASON_CUT_OFFERS';
      next.pendingOffers = offersPool.map((t, i) => ({
        id: `cut_off_${t.id}_${i}`,
        teamId: t.id,
        type: next.era === 'NFL' ? 'NFL_CONTRACT' : next.era === 'COLLEGE' ? 'TRANSFER_PORTAL' : 'SCHOLARSHIP',
        pitch: `Mid-Season Second Chance · ${t.division} (${t.prestige}★ Program)`,
        role: 'Backup',
        salaryOrNil: next.era === 'HIGH_SCHOOL' ? 0 : next.era === 'COLLEGE' ? 6000 : 850000,
        years: 1,
        tdBonus: next.era === 'HIGH_SCHOOL' ? 0 : next.era === 'COLLEGE' ? 250 : 5000,
      }));
      next.newsFeed.unshift({
        id: `cut_${Date.now()}`,
        week: next.week,
        headline: `RELEASED MID-SEASON BY ${team.shortName}!`,
        body: `After falling to the bench (${newTrust} Trust), ${next.player.firstName} ${next.player.lastName} must sign a second-chance deal with a rebuilding team.`,
      });
      next.updatedAt = Date.now();
      return next;
    }
  }

  // Helper to compute FBS College CFP field dynamically for 2 | 4 | 8 | 12 | 24 teams
  const cfpBracketSize: CfpBracketSize = next.cfpPlayoffTeams ?? 12;
  const collegeStandingsRows = Object.values(next.standings).filter(
    (r) => isKnownTeamId(r.teamId) && getTeamByIdForEra(r.teamId, 'COLLEGE').era === 'COLLEGE' && getTeamById(r.teamId).era === 'COLLEGE'
  );
  const getCfpField = (): LeagueTeam[] => {
    const fbsRows = collegeStandingsRows.filter((r) => {
      const sub = getTeamByIdForEra(r.teamId, 'COLLEGE').subdivision;
      return sub !== 'FCS' && sub !== 'D2';
    });
    const natSorted = sortCollegeTop25Rows(fbsRows, next.standings).map((r) => getTeamByIdForEra(r.teamId, 'COLLEGE'));
    const fbsConfs = ['SEC', 'Big Ten', 'ACC', 'Big 12', 'MW', 'AAC', 'Sun Belt', 'MAC', 'C-USA'];
    const confChamps: LeagueTeam[] = [];
    fbsConfs.forEach((cf) => {
      const topTeam = natSorted.find((t) => t.conference === cf);
      if (topTeam) confChamps.push(topTeam);
    });
    const autoBids = cfpBracketSize <= 2 ? 0 : cfpBracketSize <= 4 ? 2 : 5;
    const sortedChamps = sortCollegeTop25Rows(
      confChamps.map((t) => next.standings[t.id] ?? { teamId: t.id, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 }),
      next.standings
    )
      .slice(0, autoBids)
      .map((r) => getTeamByIdForEra(r.teamId, 'COLLEGE'));
    const champIds = new Set(sortedChamps.map((t) => t.id));
    const atLarge = natSorted.filter((t) => !champIds.has(t.id));
    return [...sortedChamps, ...atLarge].slice(0, cfpBracketSize);
  };

  // Helper to compute 16-Team FCS Playoffs field
  const getFcsPlayoffField = (): LeagueTeam[] => {
    const fcsRows = collegeStandingsRows.filter((r) => getTeamByIdForEra(r.teamId, 'COLLEGE').subdivision === 'FCS');
    return sortStandingsRows(fcsRows).slice(0, 16).map((r) => getTeamByIdForEra(r.teamId, 'COLLEGE'));
  };

  // Helper to compute D2 Playoffs field
  const getD2PlayoffField = (): LeagueTeam[] => {
    const d2Rows = collegeStandingsRows.filter((r) => getTeamByIdForEra(r.teamId, 'COLLEGE').subdivision === 'D2');
    return sortStandingsRows(d2Rows).slice(0, 14).map((r) => getTeamByIdForEra(r.teamId, 'COLLEGE'));
  };

  // Helper to compute High School State Playoffs field (strictly HIGH_SCHOOL, preferring same-state)
  const getHsStatePlayoffField = (): LeagueTeam[] => {
    const hsRows = Object.values(next.standings).filter(
      (r) => isKnownTeamId(r.teamId) && getTeamById(r.teamId).era === 'HIGH_SCHOOL'
    );
    const effectiveState = team.state || next.selectedState;
    const sameStateRows = effectiveState
      ? hsRows.filter((r) => getTeamByIdForEra(r.teamId, 'HIGH_SCHOOL', effectiveState).state === effectiveState)
      : hsRows;
    const bracketRows = sameStateRows.length >= 8 ? sameStateRows : hsRows;
    return sortStandingsRows(bracketRows).map((r) => getTeamByIdForEra(r.teamId, 'HIGH_SCHOOL', effectiveState));
  };

  // Postseason Qualification & Seeded Bracket Progression
  const myRow = next.standings[next.teamId];
  const priorPlayoffOppIds = new Set(next.schedule.filter((g) => g.isPlayoff).map((g) => g.opponentId));

  if (next.phase === 'REGULAR_SEASON' && next.week >= next.totalWeeks) {
    if (next.era === 'NFL') {
      const confSeeds = getNflConferenceSeeds(next.standings, team.conference);
      const mySeedIdx = confSeeds.findIndex((t) => t.id === team.id);
      if (mySeedIdx === -1) {
        return finishSeason(next, 'Missed Playoffs');
      }
      const mySeed = mySeedIdx + 1;
      next.phase = 'PLAYOFFS';
      next.week += 1;

      if (mySeed === 1) {
        const divOpp = confSeeds[4] ?? confSeeds[3] ?? confSeeds[confSeeds.length - 1];
        next.schedule.push({
          week: next.week,
          opponentId: divOpp.id,
          isHome: true,
          isPlayoff: true,
          playoffRoundName: 'Divisional Round',
          played: false,
          weather: getWeatherForTeam(team),
        });
        next.newsFeed.unshift({
          id: `po_${Date.now()}`,
          week: next.week,
          headline: `#1 Seed ${team.name} Earn First-Round Bye!`,
          body: `Locked up the ${team.conference} #1 seed (${myRow.wins}-${myRow.losses}). Next up: Divisional Round vs #5 ${divOpp.shortName}.`,
        });
      } else {
        const oppSeed = 9 - mySeed;
        const oppPlayoff = confSeeds[oppSeed - 1] ?? confSeeds[confSeeds.length - 1];
        const isHome = mySeed <= 4;
        next.schedule.push({
          week: next.week,
          opponentId: oppPlayoff.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: 'Wild Card Round',
          played: false,
          weather: getWeatherForTeam(isHome ? team : oppPlayoff),
        });
        next.newsFeed.unshift({
          id: `po_${Date.now()}`,
          week: next.week,
          headline: `#${mySeed} ${team.name} Clinch ${team.conference} Playoff Berth!`,
          body: `Wild Card Round: ${isHome ? 'Hosting' : '@'} #${oppSeed} ${oppPlayoff.name}.`,
        });
      }
    } else if (next.era === 'COLLEGE') {
      if (team.subdivision === 'D2') {
        const d2Field = getD2PlayoffField();
        const myD2Seed = d2Field.findIndex((t) => t.id === team.id) + 1;
        if (myD2Seed < 1 || myD2Seed > 8) {
          return finishSeason(next, 'Missed D2 Playoffs');
        }
        const firstOpp = d2Field[d2Field.length - myD2Seed] ?? d2Field[d2Field.length - 1];
        const isHome = myD2Seed <= 4;
        next.phase = 'PLAYOFFS';
        next.week += 1;
        next.schedule.push({
          week: next.week,
          opponentId: firstOpp.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: 'D2 Quarterfinal',
          played: false,
          weather: getWeatherForTeam(isHome ? team : firstOpp),
        });
        next.newsFeed.unshift({
          id: `po_${Date.now()}`,
          week: next.week,
          headline: `#${myD2Seed} ${team.name} Clinch NCAA D2 Playoffs!`,
          body: `D2 Quarterfinal: ${isHome ? 'Hosting' : '@'} ${firstOpp.name}.`,
        });
      } else if (team.subdivision === 'FCS') {
        const fcsField = getFcsPlayoffField();
        const myFcsSeed = fcsField.findIndex((t) => t.id === team.id) + 1;
        if (myFcsSeed < 1 || myFcsSeed > 16) {
          return finishSeason(next, 'Missed FCS Playoffs');
        }
        const oppSeed = 17 - myFcsSeed;
        const firstOpp = fcsField[oppSeed - 1] ?? fcsField[fcsField.length - 1];
        const isHome = myFcsSeed <= 8;
        next.phase = 'PLAYOFFS';
        next.week += 1;
        next.schedule.push({
          week: next.week,
          opponentId: firstOpp.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: 'FCS First Round',
          played: false,
          weather: getWeatherForTeam(isHome ? team : firstOpp),
        });
        next.newsFeed.unshift({
          id: `po_${Date.now()}`,
          week: next.week,
          headline: `#${myFcsSeed} ${team.name} Clinch 16-Team FCS Playoffs!`,
          body: `FCS First Round: ${isHome ? 'Hosting' : '@'} #${oppSeed} ${firstOpp.name}.`,
        });
      } else {
        const fbsConfs = ['SEC', 'Big Ten', 'ACC', 'Big 12', 'MW', 'AAC', 'Sun Belt', 'MAC', 'C-USA'];
        const fbsSorted = sortCollegeTop25Rows(
          collegeStandingsRows.filter((r) => {
            const sub = getTeamById(r.teamId).subdivision;
            return sub !== 'FCS' && sub !== 'D2';
          }),
          next.standings
        ).map((r) => getTeamById(r.teamId));
        const myNatRank = fbsSorted.findIndex((t) => t.id === team.id) + 1;

        if (fbsConfs.includes(team.conference)) {
          const confSorted = fbsSorted.filter((t) => t.conference === team.conference);
          const myConfRank = confSorted.findIndex((t) => t.id === team.id) + 1;
          if (myConfRank <= 2 && confSorted.length >= 2) {
            const confOpp = confSorted[myConfRank === 1 ? 1 : 0];
            next.phase = 'PLAYOFFS';
            next.week += 1;
            next.schedule.push({
              week: next.week,
              opponentId: confOpp.id,
              isHome: myConfRank === 1,
              isPlayoff: true,
              playoffRoundName: `${team.conference} Championship`,
              played: false,
              weather: getWeatherForTeam(team),
            });
            next.newsFeed.unshift({
              id: `po_${Date.now()}`,
              week: next.week,
              headline: `${team.name} Reach ${team.conference} Championship Game!`,
              body: `Facing #${myConfRank === 1 ? 2 : 1} ${confOpp.name} for the conference crown & CFP bid.`,
            });
            next.weeklyTrainingDone = false;
            next.weeklyTrainingRepsUsed = 0;
            next.weeklyMeetingDone = false;
            next.pendingDilemma = null;
            next.updatedAt = Date.now();
            return next;
          }
        }

        // Not in Conference Championship -> Check dynamic CFP Bracket (2 | 4 | 8 | 12 | 24 teams) vs Bowl Game
        const cfpField = getCfpField();
        const myCfpSeed = cfpField.findIndex((t) => t.id === team.id) + 1;
        if (myCfpSeed >= 1 && myCfpSeed <= cfpBracketSize) {
          next.phase = 'PLAYOFFS';
          next.week += 1;
          if (cfpBracketSize === 2) {
            const natOpp = cfpField[myCfpSeed === 1 ? 1 : 0] ?? fbsSorted[1];
            next.schedule.push({
              week: next.week,
              opponentId: natOpp.id,
              isHome: myCfpSeed === 1,
              isPlayoff: true,
              playoffRoundName: 'CFP National Championship',
              played: false,
              weather: getWeatherForTeam(team),
            });
            next.newsFeed.unshift({
              id: `po_${Date.now()}`,
              week: next.week,
              headline: `#${myCfpSeed} ${team.name} Selected for 2-Team CFP Title Game!`,
              body: `Top-2 clash for the Crown vs ${natOpp.name}.`,
            });
          } else if (cfpBracketSize === 4) {
            const sfBowls = ['Peach Bowl', 'Fiesta Bowl'];
            const sfOpp = cfpField[4 - myCfpSeed] ?? cfpField[cfpField.length - 1];
            const roundName = `CFP Semifinal · ${sfBowls[myCfpSeed % 2]}`;
            next.schedule.push({
              week: next.week,
              opponentId: sfOpp.id,
              isHome: myCfpSeed <= 2,
              isPlayoff: true,
              playoffRoundName: roundName,
              played: false,
              weather: getWeatherForTeam(team),
            });
            next.newsFeed.unshift({
              id: `po_${Date.now()}`,
              week: next.week,
              headline: `#${myCfpSeed} ${team.name} Selected for 4-Team CFP!`,
              body: `${roundName} vs #${5 - myCfpSeed} ${sfOpp.name}.`,
            });
          } else if (cfpBracketSize === 8) {
            const qfBowls = ['Rose Bowl', 'Sugar Bowl', 'Orange Bowl', 'Cotton Bowl'];
            const oppSeed = 9 - myCfpSeed;
            const qfOpp = cfpField[oppSeed - 1] ?? cfpField[cfpField.length - 1];
            const roundName = `CFP Quarterfinal · ${qfBowls[(myCfpSeed - 1) % qfBowls.length]}`;
            next.schedule.push({
              week: next.week,
              opponentId: qfOpp.id,
              isHome: myCfpSeed <= 4,
              isPlayoff: true,
              playoffRoundName: roundName,
              played: false,
              weather: getWeatherForTeam(myCfpSeed <= 4 ? team : qfOpp),
            });
            next.newsFeed.unshift({
              id: `po_${Date.now()}`,
              week: next.week,
              headline: `#${myCfpSeed} ${team.name} Make 8-Team CFP!`,
              body: `${roundName} vs #${oppSeed} ${qfOpp.name}.`,
            });
          } else if (cfpBracketSize === 24) {
            if (myCfpSeed <= 8) {
              const oppSeed = 17 - myCfpSeed;
              const srOpp = cfpField[oppSeed - 1] ?? cfpField[15] ?? cfpField[cfpField.length - 1];
              next.schedule.push({
                week: next.week,
                opponentId: srOpp.id,
                isHome: true,
                isPlayoff: true,
                playoffRoundName: 'CFP Second Round',
                played: false,
                weather: getWeatherForTeam(team),
              });
              next.newsFeed.unshift({
                id: `po_${Date.now()}`,
                week: next.week,
                headline: `#${myCfpSeed} ${team.name} Earn 24-Team CFP Top-8 Bye!`,
                body: `Advancing directly to CFP Second Round vs ${srOpp.name}.`,
              });
            } else {
              const oppSeed = 33 - myCfpSeed;
              const openOpp = cfpField[oppSeed - 1] ?? cfpField[cfpField.length - 1];
              const isHome = myCfpSeed <= 16;
              next.schedule.push({
                week: next.week,
                opponentId: openOpp.id,
                isHome,
                isPlayoff: true,
                playoffRoundName: 'CFP Opening Round',
                played: false,
                weather: getWeatherForTeam(isHome ? team : openOpp),
              });
              next.newsFeed.unshift({
                id: `po_${Date.now()}`,
                week: next.week,
                headline: `#${myCfpSeed} ${team.name} Selected for 24-Team CFP!`,
                body: `CFP Opening Round: ${isHome ? 'Hosting' : '@'} #${oppSeed} ${openOpp.name}.`,
              });
            }
          } else if (myCfpSeed <= 4) {
            const qfBowls = ['Rose Bowl', 'Sugar Bowl', 'Orange Bowl', 'Cotton Bowl'];
            const qfOpp = cfpField[12 - myCfpSeed] ?? cfpField[7];
            const roundName = `CFP Quarterfinal · ${qfBowls[(myCfpSeed - 1) % qfBowls.length]}`;
            next.schedule.push({
              week: next.week,
              opponentId: qfOpp.id,
              isHome: true,
              isPlayoff: true,
              playoffRoundName: roundName,
              played: false,
              weather: getWeatherForTeam(team),
            });
            next.newsFeed.unshift({
              id: `po_${Date.now()}`,
              week: next.week,
              headline: `#${myCfpSeed} ${team.name} Earn CFP First-Round Bye!`,
              body: `Advancing directly to the ${roundName} vs ${qfOpp.name}.`,
            });
          } else {
            const oppSeed = 17 - myCfpSeed; // 5v12, 6v11, 7v10, 8v9
            const firstOpp = cfpField[oppSeed - 1] ?? cfpField[cfpField.length - 1];
            const isHome = myCfpSeed <= 8;
            next.schedule.push({
              week: next.week,
              opponentId: firstOpp.id,
              isHome,
              isPlayoff: true,
              playoffRoundName: 'CFP First Round',
              played: false,
              weather: getWeatherForTeam(isHome ? team : firstOpp),
            });
            next.newsFeed.unshift({
              id: `po_${Date.now()}`,
              week: next.week,
              headline: `#${myCfpSeed} ${team.name} Selected for 12-Team CFP!`,
              body: `CFP First Round: ${isHome ? 'Hosting' : '@'} #${oppSeed} ${firstOpp.name}.`,
            });
          }
        } else if (myRow.wins >= 6) {
          const bowls = ['Citrus Bowl', 'Alamo Bowl', 'Gator Bowl', 'Holiday Bowl', 'Sun Bowl', 'Liberty Bowl'];
          const bowlName = bowls[(myNatRank + next.seasonNumber) % bowls.length];
          const bowlOpp =
            fbsSorted.find((t, idx) => t.id !== team.id && t.conference !== team.conference && Math.abs(idx + 1 - myNatRank) <= 10) ??
            fbsSorted.find((t) => t.id !== team.id && t.conference !== team.conference) ??
            fbsSorted[0];
          next.phase = 'PLAYOFFS';
          next.week += 1;
          next.schedule.push({
            week: next.week,
            opponentId: bowlOpp.id,
            isHome: false,
            isPlayoff: true,
            playoffRoundName: bowlName,
            played: false,
            weather: getWeatherForTeam(bowlOpp),
          });
          next.newsFeed.unshift({
            id: `po_${Date.now()}`,
            week: next.week,
            headline: `${team.name} Accept Bid to the ${bowlName}!`,
            body: `At ${myRow.wins}-${myRow.losses}, ${team.shortName} will face ${bowlOpp.name}.`,
          });
        } else {
          return finishSeason(next, 'Missed Bowl Season');
        }
      }
    } else {
      // High School State Playoffs: Top 16 (if >=16 schools in state) or Top 8 advance!
      const effectiveState = team.state || next.selectedState || 'State';
      const stateSorted = getHsStatePlayoffField();
      const fieldSize = stateSorted.length >= 16 ? 16 : 8;
      const myStateSeed = stateSorted.findIndex((t) => t.id === team.id) + 1;
      if (myStateSeed < 1 || myStateSeed > fieldSize) {
        return finishSeason(next, 'Missed State Playoffs');
      }
      const oppSeed = fieldSize + 1 - myStateSeed;
      const firstOpp = stateSorted[oppSeed - 1] ?? stateSorted[Math.min(stateSorted.length - 1, fieldSize - 1)];
      const isHome = myStateSeed <= fieldSize / 2;
      const firstRoundName = fieldSize === 16 ? 'State First Round' : 'State Quarterfinal';
      next.phase = 'PLAYOFFS';
      next.week += 1;
      next.schedule.push({
        week: next.week,
        opponentId: firstOpp.id,
        isHome,
        isPlayoff: true,
        playoffRoundName: firstRoundName,
        played: false,
        weather: getWeatherForTeam(isHome ? team : firstOpp, { week: next.week, isPlayoff: true }),
      });
      next.newsFeed.unshift({
        id: `po_${Date.now()}`,
        week: next.week,
        headline: `#${myStateSeed} ${team.name} Clinch ${effectiveState} State Playoffs!`,
        body: `${firstRoundName} (${fieldSize}-Team Bracket): ${isHome ? 'Hosting' : '@'} #${oppSeed} ${firstOpp.name}.`,
      });
    }
  } else if (next.phase === 'PLAYOFFS') {
    const roundName = game.playoffRoundName ?? 'Playoffs';
    const isStandaloneBowl =
      next.era === 'COLLEGE' &&
      !roundName.includes('Championship') &&
      !roundName.includes('CFP') &&
      !roundName.includes('FCS') &&
      !roundName.includes('D2');

    if (isStandaloneBowl) {
      if (won) {
        next.trophies.push(`Season ${next.seasonNumber}: ${roundName} Champions (${team.shortName})`);
        return finishSeason(next, `${roundName} Champions`);
      }
      return finishSeason(next, `${roundName} Participant`);
    }

    if (!won) {
      // Special College case: losing a Conference Championship while still ranked inside CFP bracket earns an at-large bid!
      if (next.era === 'COLLEGE' && roundName.endsWith('Championship') && !roundName.includes('National')) {
        const cfpField = getCfpField();
        const atLargeSeed = cfpField.findIndex((t) => t.id === team.id) + 1;
        if (atLargeSeed >= 1 && atLargeSeed <= cfpBracketSize) {
          const oppSeed = cfpBracketSize + 1 - atLargeSeed;
          const firstOpp =
            cfpField.find((t, i) => i + 1 === oppSeed && !priorPlayoffOppIds.has(t.id)) ??
            cfpField.find((t) => t.id !== team.id && !priorPlayoffOppIds.has(t.id)) ??
            cfpField[cfpField.length - 1];
          const atLargeRound =
            cfpBracketSize === 2
              ? 'CFP National Championship'
              : cfpBracketSize === 4
                ? 'CFP Semifinal · Fiesta Bowl'
                : cfpBracketSize === 8
                  ? 'CFP Quarterfinal · Rose Bowl'
                  : cfpBracketSize === 24
                    ? atLargeSeed <= 8
                      ? 'CFP Second Round'
                      : 'CFP Opening Round'
                    : atLargeSeed <= 4
                      ? 'CFP Quarterfinal · Rose Bowl'
                      : 'CFP First Round';
          next.week += 1;
          next.schedule.push({
            week: next.week,
            opponentId: firstOpp.id,
            isHome: atLargeSeed <= Math.ceil(cfpBracketSize / 2),
            isPlayoff: true,
            playoffRoundName: atLargeRound,
            played: false,
            weather: getWeatherForTeam(atLargeSeed <= Math.ceil(cfpBracketSize / 2) ? team : firstOpp),
          });
          next.newsFeed.unshift({
            id: `po_${Date.now()}`,
            week: next.week,
            headline: `${team.name} Secure At-Large #${atLargeSeed} CFP Seed`,
            body: `Despite falling in the ${roundName}, ${team.shortName} enter ${atLargeRound} vs ${firstOpp.name}.`,
          });
          next.weeklyTrainingDone = false;
          next.weeklyTrainingRepsUsed = 0;
          next.weeklyMeetingDone = false;
          next.pendingDilemma = null;
          next.updatedAt = Date.now();
          return next;
        }
      }
      return finishSeason(next, `Eliminated in ${roundName}`);
    }

    // Won current playoff round -> check if Championship won or advance to next seeded round
    const hsStateName = team.state || next.selectedState || 'State';
    const isFinalRound =
      roundName === 'Retro Bowl Championship' ||
      roundName === 'CFP National Championship' ||
      roundName === 'FCS National Championship' ||
      roundName === 'D2 National Championship' ||
      roundName.endsWith('State Championship');

    if (isFinalRound) {
      const titleName =
        next.era === 'HIGH_SCHOOL'
          ? `${hsStateName} State Champions`
          : next.era === 'COLLEGE'
            ? roundName.startsWith('D2')
              ? 'D2 National Champions'
              : roundName.startsWith('FCS')
                ? 'FCS National Champions'
                : 'CFP National Champions'
            : 'Retro Bowl Champions';
      next.trophies.push(`Season ${next.seasonNumber}: ${titleName} (${team.shortName})`);
      if (next.era === 'HIGH_SCHOOL' && !next.achievements.includes('State Champion')) {
        next.achievements.push('State Champion');
      }
      if (next.era === 'COLLEGE' && !next.achievements.includes('National Champion')) {
        next.achievements.push('National Champion');
      }
      if (next.era === 'NFL' && !next.achievements.includes('Retro Bowl Ring')) {
        next.achievements.push('Retro Bowl Ring');
      }
      return finishSeason(next, titleName);
    }

    next.week += 1;

    if (next.era === 'NFL') {
      const confSeeds = getNflConferenceSeeds(next.standings, team.conference);
      const mySeed = Math.max(1, confSeeds.findIndex((t) => t.id === team.id) + 1);
      const remainingConf = confSeeds.filter((t) => t.id !== team.id && !priorPlayoffOppIds.has(t.id));

      if (roundName === 'Wild Card Round') {
        const nextOpp = (mySeed >= 4 ? remainingConf[0] : remainingConf[remainingConf.length - 1]) ?? remainingConf[0];
        const oppSeed = confSeeds.findIndex((t) => t.id === nextOpp.id) + 1;
        const isHome = mySeed < oppSeed;
        next.schedule.push({
          week: next.week,
          opponentId: nextOpp.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: 'Divisional Round',
          played: false,
          weather: getWeatherForTeam(isHome ? team : nextOpp),
        });
      } else if (roundName === 'Divisional Round') {
        const nextOpp = remainingConf[0] ?? confSeeds.find((t) => t.id !== team.id)!;
        const oppSeed = confSeeds.findIndex((t) => t.id === nextOpp.id) + 1;
        const isHome = mySeed < oppSeed;
        next.schedule.push({
          week: next.week,
          opponentId: nextOpp.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: `${team.conference} Championship`,
          played: false,
          weather: getWeatherForTeam(isHome ? team : nextOpp),
        });
      } else {
        const oppConf = team.conference === 'AFC' ? 'NFC' : 'AFC';
        const oppConfSeeds = getNflConferenceSeeds(next.standings, oppConf);
        const sbOpp = oppConfSeeds[0] ?? oppConfSeeds[1];
        next.schedule.push({
          week: next.week,
          opponentId: sbOpp.id,
          isHome: false,
          isPlayoff: true,
          playoffRoundName: 'Retro Bowl Championship',
          played: false,
          weather: getWeatherForTeam(sbOpp),
        });
      }
    } else if (next.era === 'COLLEGE') {
      if (team.subdivision === 'D2') {
        const d2Field = getD2PlayoffField();
        const myD2Seed = Math.max(1, d2Field.findIndex((t) => t.id === team.id) + 1);
        const availableD2 = d2Field.filter((t) => t.id !== team.id && !priorPlayoffOppIds.has(t.id));
        const nextOpp = availableD2[0] ?? d2Field[0];
        const nextRound =
          roundName === 'D2 Quarterfinal' ? 'D2 Semifinal' : 'D2 National Championship';
        const isHome = nextRound !== 'D2 National Championship' && myD2Seed <= 2;
        next.schedule.push({
          week: next.week,
          opponentId: nextOpp.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: nextRound,
          played: false,
          weather: getWeatherForTeam(isHome ? team : nextOpp),
        });
      } else if (team.subdivision === 'FCS') {
        const fcsField = getFcsPlayoffField();
        const myFcsSeed = Math.max(1, fcsField.findIndex((t) => t.id === team.id) + 1);
        const availableFcs = fcsField.filter((t) => t.id !== team.id && !priorPlayoffOppIds.has(t.id));
        const nextOpp = availableFcs[0] ?? fcsField[0];
        const nextRound =
          roundName === 'FCS First Round'
            ? 'FCS Quarterfinal'
            : roundName === 'FCS Quarterfinal'
              ? 'FCS Semifinal'
              : 'FCS National Championship';
        const isHome = nextRound !== 'FCS National Championship' && myFcsSeed <= 4;
        next.schedule.push({
          week: next.week,
          opponentId: nextOpp.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: nextRound,
          played: false,
          weather: getWeatherForTeam(isHome ? team : nextOpp),
        });
      } else {
        const cfpField = getCfpField();
        const myCfpSeed = cfpField.findIndex((t) => t.id === team.id) + 1;
        const availableCfp = cfpField.filter((t) => t.id !== team.id && !priorPlayoffOppIds.has(t.id));

        if (roundName.endsWith('Championship') && !roundName.includes('National')) {
          if (cfpBracketSize === 2) {
            const natOpp = availableCfp[0] ?? cfpField[0];
            next.schedule.push({
              week: next.week,
              opponentId: natOpp.id,
              isHome: myCfpSeed === 1,
              isPlayoff: true,
              playoffRoundName: 'CFP National Championship',
              played: false,
              weather: getWeatherForTeam(team),
            });
          } else if (cfpBracketSize === 4) {
            const sfBowls = ['Peach Bowl', 'Fiesta Bowl'];
            const sfOpp = availableCfp[0] ?? cfpField[0];
            next.schedule.push({
              week: next.week,
              opponentId: sfOpp.id,
              isHome: myCfpSeed <= 2,
              isPlayoff: true,
              playoffRoundName: `CFP Semifinal · ${sfBowls[(myCfpSeed + 1) % 2]}`,
              played: false,
              weather: getWeatherForTeam(team),
            });
          } else if (cfpBracketSize === 24 && myCfpSeed > 8) {
            const openOpp = availableCfp[0] ?? cfpField[cfpField.length - 1];
            next.schedule.push({
              week: next.week,
              opponentId: openOpp.id,
              isHome: myCfpSeed <= 16,
              isPlayoff: true,
              playoffRoundName: 'CFP Opening Round',
              played: false,
              weather: getWeatherForTeam(team),
            });
          } else if (cfpBracketSize === 24) {
            const srOpp = availableCfp[0] ?? cfpField[0];
            next.schedule.push({
              week: next.week,
              opponentId: srOpp.id,
              isHome: true,
              isPlayoff: true,
              playoffRoundName: 'CFP Second Round',
              played: false,
              weather: getWeatherForTeam(team),
            });
          } else {
            const qfBowls = ['Rose Bowl', 'Sugar Bowl', 'Orange Bowl', 'Cotton Bowl'];
            const effectiveSeed = myCfpSeed >= 1 && myCfpSeed <= 4 ? myCfpSeed : 2;
            const qfOpp = availableCfp[Math.max(0, availableCfp.length - effectiveSeed)] ?? availableCfp[0];
            next.schedule.push({
              week: next.week,
              opponentId: qfOpp.id,
              isHome: true,
              isPlayoff: true,
              playoffRoundName: `CFP Quarterfinal · ${qfBowls[(effectiveSeed - 1) % qfBowls.length]}`,
              played: false,
              weather: getWeatherForTeam(team),
            });
          }
        } else if (roundName === 'CFP Opening Round') {
          const srOpp = availableCfp[0] ?? cfpField[0];
          next.schedule.push({
            week: next.week,
            opponentId: srOpp.id,
            isHome: false,
            isPlayoff: true,
            playoffRoundName: 'CFP Second Round',
            played: false,
            weather: getWeatherForTeam(srOpp),
          });
        } else if (roundName === 'CFP First Round' || roundName === 'CFP Second Round') {
          const qfBowls = ['Rose Bowl', 'Sugar Bowl', 'Orange Bowl', 'Cotton Bowl'];
          const qfOpp = availableCfp[0] ?? cfpField[0];
          next.schedule.push({
            week: next.week,
            opponentId: qfOpp.id,
            isHome: false,
            isPlayoff: true,
            playoffRoundName: `CFP Quarterfinal · ${qfBowls[myCfpSeed % qfBowls.length]}`,
            played: false,
            weather: getWeatherForTeam(qfOpp),
          });
        } else if (roundName.startsWith('CFP Quarterfinal')) {
          const sfBowls = ['Peach Bowl', 'Fiesta Bowl'];
          const sfOpp = availableCfp[0] ?? cfpField[1];
          next.schedule.push({
            week: next.week,
            opponentId: sfOpp.id,
            isHome: myCfpSeed <= 2,
            isPlayoff: true,
            playoffRoundName: `CFP Semifinal · ${sfBowls[myCfpSeed % 2]}`,
            played: false,
            weather: getWeatherForTeam(team),
          });
        } else {
          const natOpp = availableCfp[0] ?? cfpField[0];
          next.schedule.push({
            week: next.week,
            opponentId: natOpp.id,
            isHome: false,
            isPlayoff: true,
            playoffRoundName: 'CFP National Championship',
            played: false,
            weather: getWeatherForTeam(natOpp),
          });
        }
      }
    } else {
      // High School State Playoffs: (First Round ->) Quarterfinal -> Semifinal -> State Championship
      const hsStateName = team.state || next.selectedState || 'State';
      const stateSorted = getHsStatePlayoffField();
      const fieldSize = stateSorted.length >= 16 ? 16 : 8;
      const myStateSeed = Math.max(1, stateSorted.findIndex((t) => t.id === team.id) + 1);
      const remainingTop = stateSorted
        .slice(0, fieldSize)
        .filter((t) => t.id !== team.id && !priorPlayoffOppIds.has(t.id));

      if (roundName === 'State First Round') {
        const qfOpp = remainingTop[Math.min(remainingTop.length - 1, myStateSeed <= 4 ? 2 : 0)] ?? remainingTop[0];
        const oppSeed = Math.max(1, stateSorted.findIndex((t) => t.id === qfOpp.id) + 1);
        const isHome = myStateSeed < oppSeed;
        next.schedule.push({
          week: next.week,
          opponentId: qfOpp.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: 'State Quarterfinal',
          played: false,
          weather: getWeatherForTeam(isHome ? team : qfOpp, { week: next.week, isPlayoff: true }),
        });
      } else if (roundName === 'State Quarterfinal') {
        const sfOpp = remainingTop[Math.min(remainingTop.length - 1, myStateSeed <= 2 ? 1 : 0)] ?? remainingTop[0];
        const oppSeed = Math.max(1, stateSorted.findIndex((t) => t.id === sfOpp.id) + 1);
        const isHome = myStateSeed < oppSeed;
        next.schedule.push({
          week: next.week,
          opponentId: sfOpp.id,
          isHome,
          isPlayoff: true,
          playoffRoundName: 'State Semifinal',
          played: false,
          weather: getWeatherForTeam(isHome ? team : sfOpp, { week: next.week, isPlayoff: true }),
        });
      } else {
        const finalOpp = remainingTop[0] ?? stateSorted.find((t) => t.id !== team.id)!;
        next.schedule.push({
          week: next.week,
          opponentId: finalOpp.id,
          isHome: false,
          isPlayoff: true,
          playoffRoundName: `${hsStateName} State Championship`,
          played: false,
          weather: getWeatherForTeam(team, { week: next.week, isPlayoff: true }),
        });
      }
    }
  } else {
    next.week += 1;
  }

  // Trigger a player-perspective dilemma on most weeks
  next.weeklyTrainingDone = false;
  next.weeklyTrainingRepsUsed = 0;
  next.weeklyMeetingDone = false;
  if (next.phase === 'REGULAR_SEASON' && Math.random() < 0.72) {
    const mate = pick(next.roster);
    next.pendingDilemma = generatePlayerDilemma(
      next.era === 'RETIRED' ? 'NFL' : next.era,
      next.player.position,
      next.coaches.hc.name,
      mate?.name ?? 'Devin Brooks',
      team.name,
      opp.name
    );
  } else {
    next.pendingDilemma = null;
  }

  advanceLifeAfterMatch(next, {
    won,
    myScore: safePlayerScore,
    oppScore: safeOppScore,
    oppName: opp.name,
    gameRating: safeRating,
    matchStats: { ...emptyStats(), ...matchStats },
    cashEarned: Math.max(0, Math.round((Number(next.player.cash) || 0) - preMatchCash)),
    moodBefore: preMatchMood,
    condBefore: preMatchCond,
    trustBefore: preMatchTrust,
  });

  next.updatedAt = Date.now();
  return next;
}

function getPositionAwardTitle(era: Exclude<CareerEra, 'RETIRED'>, pos: Position, state: string): string {
  if (era === 'HIGH_SCHOOL') {
    const map: Partial<Record<Position, string>> = {
      QB: `${state} HS Quarterback of the Year`,
      RB: `${state} HS Running Back of the Year`,
      WR: `${state} HS Receiver of the Year`,
      TE: `${state} HS Tight End of the Year`,
      OL: `${state} HS Lineman of the Year`,
      DL: `${state} HS Defensive Lineman POY`,
      LB: `${state} HS Linebacker of the Year`,
      DB: `${state} HS Defensive Back POY`,
      CB: `${state} HS Cornerback of the Year`,
      S: `${state} HS Safety of the Year`,
      K: `${state} HS Specialist of the Year`,
      P: `${state} HS Punter of the Year`,
    };
    return map[pos] ?? `${state} HS Position POY`;
  }
  if (era === 'COLLEGE') {
    const map: Partial<Record<Position, string>> = {
      QB: "Davey O'Brien National QB Award",
      RB: 'Doak Walker National RB Award',
      WR: 'Fred Biletnikoff National WR Award',
      TE: 'John Mackey National TE Award',
      OL: 'Outland Trophy (Top Interior Lineman)',
      DL: 'Chuck Bednarik Defensive POY',
      LB: 'Dick Butkus National LB Award',
      DB: 'Jim Thorpe Defensive Back Award',
      CB: 'Jim Thorpe Defensive Back Award',
      S: 'Jim Thorpe Defensive Back Award',
      K: 'Lou Groza Place-Kicker Award',
      P: 'Ray Guy National Punter Award',
      KR: 'Jet Return Specialist Award',
      PR: 'Jet Return Specialist Award',
    };
    return map[pos] ?? 'Walter Camp National Award';
  }
  if (['DL', 'LB', 'DB', 'CB', 'S'].includes(pos)) {
    return 'NFL Defensive Player of the Year';
  }
  return 'NFL Offensive Player of the Year';
}

export function generateSeasonAwardsAndRecap(
  save: CareerSave,
  finishLabel: string
): { recap: SeasonRecapSummary; newlyEarnedTrophies: string[]; mvpBump: number } {
  const targetEra: Exclude<CareerEra, 'RETIRED'> =
    save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, targetEra, save.selectedState);
  const myRow = save.standings[save.teamId] ?? { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 };
  const record = `${myRow.wins}-${myRow.losses}${myRow.ties ? `-${myRow.ties}` : ''}`;
  const st = save.seasonStats;
  const games = Math.max(1, st.games || 1);
  const totalYds = Math.round((st.passYards || 0) + (st.rushYards || 0) + (st.recYards || 0));
  const totalTds = Math.round((st.passTD || 0) + (st.rushTD || 0) + (st.recTD || 0));
  const defImpact = (st.tackles || 0) + (st.sacks || 0) * 3.5 + (st.defInt || 0) * 4.5 + (st.tfl || 0) * 1.5;
  const isDef = ['DL', 'LB', 'DB', 'CB', 'S'].includes(save.player.position);
  const isSpecial = ['K', 'P'].includes(save.player.position);
  const isOl = save.player.position === 'OL';
  const winPct = myRow.wins / Math.max(1, myRow.wins + myRow.losses);

  // Performance score (0..100) driving realistic multi-tier award unlocks
  let perf = 22 + winPct * 22 + save.player.starRating * 5;
  if (isDef) {
    perf += Math.min(48, (defImpact / games) * 4.2);
  } else if (isOl) {
    perf += Math.min(48, ((st.blocks || 0) / games) * 4.8 + ((st.pancakes || 0) / games) * 8);
  } else if (isSpecial) {
    const fgPct = (st.fgAtt || 0) > 0 ? (st.fgMade || 0) / (st.fgAtt || 1) : 0.72;
    perf += Math.min(48, fgPct * 26 + ((st.fgMade || 0) / games) * 9 + ((st.puntIn20 || 0) / games) * 10);
  } else {
    perf += Math.min(48, (totalYds / games) * 0.14 + (totalTds / games) * 11 - (st.interceptions || 0) * 0.6);
  }
  const wonTitle = /Champions/i.test(finishLabel);
  if (wonTitle) perf += 10;
  const perfScore = Math.max(15, Math.min(100, Math.round(perf)));

  const awards: AwardCeremonyItem[] = [];
  const newlyEarnedTrophies: string[] = [];
  let mvpBump = 0;

  const pushAward = (
    slug: string,
    title: string,
    level: AwardCeremonyItem['level'],
    detail: string,
    addTrophy = false
  ) => {
    awards.push({
      id: `aw_${targetEra}_s${save.seasonNumber}_${slug}`,
      title,
      era: targetEra,
      season: save.seasonNumber,
      teamName: team.name,
      level,
      detail,
    });
    if (addTrophy) {
      newlyEarnedTrophies.push(`Season ${save.seasonNumber}: ${title} (${team.shortName})`);
    }
  };

  if (wonTitle) {
    pushAward(
      'champ_title',
      finishLabel,
      'CHAMPIONSHIP',
      `${team.name} finished ${record} and captured the ${finishLabel}.`,
      false
    );
  }

  // Coach Career Mode: Coach of the Year awards when coaching a team to big win totals / titles
  if (save.careerMode === 'COACH' && (winPct >= 0.72 || wonTitle)) {
    const cotyTitle =
      targetEra === 'HIGH_SCHOOL'
        ? `${save.selectedState || team.state || 'State'} HS Coach of the Year`
        : targetEra === 'COLLEGE'
          ? winPct >= 0.85 || wonTitle
            ? 'Eddie Robinson National Coach of the Year'
            : `${team.conference} Coach of the Year`
          : 'AP NFL Coach of the Year';
    pushAward(
      'coach_coty',
      cotyTitle,
      targetEra === 'HIGH_SCHOOL' ? 'STATE' : targetEra === 'COLLEGE' ? 'NATIONAL' : 'PRO',
      `Led ${team.name} to a ${record} finish calling custom offensive & defensive schemes.`,
      true
    );
    mvpBump += 1;
  }

  const statSummary = isDef
    ? `${st.tackles} TCK · ${st.sacks} SCK · ${st.defInt} INT`
    : isOl
      ? `${st.blocks} BLK · ${st.pancakes} PAN`
      : isSpecial
        ? `${st.fgMade}/${st.fgAtt} FG · LNG ${st.fgLong}Y`
        : `${totalYds} YDS · ${totalTds} TDS`;

  let heismanFinalists: HeismanFinalist[] | undefined;

  if (save.careerMode !== 'COACH') {
  if (targetEra === 'HIGH_SCHOOL') {
    const stName = save.selectedState || team.state || 'State';
    if (perfScore >= 42) {
      pushAward(
        'hs_all_dist',
        perfScore >= 56 ? 'All-District First Team' : 'All-District Second Team',
        'DISTRICT',
        `${team.division} Coaches Selection · ${statSummary}`
      );
    }
    if (perfScore >= 58) {
      pushAward(
        'hs_all_state',
        perfScore >= 72 ? `${stName} All-State First Team` : `${stName} All-State Second Team`,
        'STATE',
        `${stName} Varsity Coaches & Media Selection · ${statSummary}`,
        perfScore >= 72
      );
    }
    if (perfScore >= 74) {
      const posTitle = getPositionAwardTitle('HIGH_SCHOOL', save.player.position, stName);
      pushAward('hs_pos_poy', posTitle, 'POSITION', `Top ${save.player.position} in ${stName} (${statSummary})`, true);
    }
    if (perfScore >= 84 && (wonTitle || winPct >= 0.7)) {
      pushAward(
        'hs_mr_football',
        `${stName} Mr. Football`,
        'MVP',
        `Voted #1 High School Player in ${stName}! (${statSummary})`,
        true
      );
      mvpBump += 1;
    }
  } else if (targetEra === 'COLLEGE') {
    if (perfScore >= 46) {
      pushAward(
        'cfb_all_conf',
        perfScore >= 60 ? `All-${team.conference} First Team` : `All-${team.conference} Second Team`,
        'CONFERENCE',
        `${team.conference} Official Selection · ${statSummary}`
      );
    }
    if (perfScore >= 64) {
      pushAward(
        'cfb_all_am',
        perfScore >= 76 ? 'Consensus All-American First Team' : 'All-American Second Team',
        'NATIONAL',
        `National Writers All-America Honor · ${statSummary}`,
        perfScore >= 76
      );
    }
    if (perfScore >= 76) {
      const posAward = getPositionAwardTitle('COLLEGE', save.player.position, '');
      pushAward('cfb_pos', posAward, 'POSITION', `Nation's Best ${save.player.position} (${statSummary})`, true);
    }
    if (perfScore >= 82) {
      pushAward(
        'cfb_walter_camp',
        'Walter Camp Player of the Year',
        'NATIONAL',
        `National Player of the Year Finalist/Winner · ${statSummary}`,
        perfScore >= 86
      );
    }

    // Generate authentic 4-Finalist Heisman Trophy Ceremony
    const otherCols = shuffleArr(
      COLLEGE_TEAMS.filter((t) => t.id !== team.id && (!t.subdivision || t.subdivision === 'FBS'))
    ).slice(0, 4);
    const rivalSchools = otherCols.map((t) => t.shortName);
    const userWonHeisman = perfScore >= 85 && (winPct >= 0.65 || wonTitle);
    const userInCeremony = perfScore >= 68;
    const rawRivals: HeismanFinalist[] = [
      {
        name: 'Jalen Brooks',
        school: rivalSchools[0] ?? 'UGA',
        position: 'QB',
        statLine: '3,640 PASS · 34 TD · 5 INT',
        votesPct: userWonHeisman ? 27 : 39,
        isUser: false,
      },
      {
        name: 'Treyvon Carter',
        school: rivalSchools[1] ?? 'OSU',
        position: 'RB',
        statLine: '1,680 RUSH · 21 TD',
        votesPct: 24,
        isUser: false,
      },
      {
        name: 'Marcus Sterling',
        school: rivalSchools[2] ?? 'TEX',
        position: 'WR',
        statLine: '98 REC · 1,490 YDS · 16 TD',
        votesPct: 16,
        isUser: false,
      },
      {
        name: 'Devon Vance',
        school: rivalSchools[3] ?? 'ORE',
        position: 'LB',
        statLine: '118 TCK · 12 SCK · 3 INT',
        votesPct: 12,
        isUser: false,
      },
    ];
    if (userInCeremony) {
      const userPct = userWonHeisman ? 42 : perfScore >= 78 ? 29 : 19;
      const otherPcts = userWonHeisman ? [26, 18, 14] : [35, 22, 14];
      heismanFinalists = [
        {
          name: `${save.player.firstName} ${save.player.lastName}`,
          school: team.shortName,
          position: save.player.position,
          statLine: statSummary,
          votesPct: userPct,
          isUser: true,
        },
        ...rawRivals.slice(0, 3).map((r, i) => ({ ...r, votesPct: otherPcts[i] })),
      ].sort((a, b) => b.votesPct - a.votesPct);

      if (userWonHeisman) {
        pushAward(
          'cfb_heisman',
          'Heisman Trophy Winner',
          'MVP',
          `Won the Heisman Trophy with ${userPct}% of First-Place Votes!`,
          true
        );
        mvpBump += 1;
      } else {
        pushAward(
          'cfb_heisman_fin',
          'Heisman Trophy Finalist',
          'NATIONAL',
          `Invited to New York (${userPct}% of ballots) · ${statSummary}`
        );
      }
    } else {
      heismanFinalists = rawRivals;
    }
  } else {
    // PRO / NFL Awards
    if (save.eraYear === 1 && perfScore >= 48) {
      pushAward('nfl_all_rookie', 'PFWA All-Rookie Team', 'PRO', `Top Rookie ${save.player.position} · ${statSummary}`);
    }
    if (perfScore >= 58) {
      pushAward('nfl_pro_bowl', 'NFL Pro Bowl Selection', 'PRO', `${team.conference} Pro Bowl Roster · ${statSummary}`);
    }
    if (perfScore >= 70) {
      pushAward(
        'nfl_all_pro',
        perfScore >= 80 ? 'AP All-Pro First Team' : 'AP All-Pro Second Team',
        'PRO',
        `League-Wide All-Pro Honors · ${statSummary}`,
        perfScore >= 80
      );
    }
    if (save.eraYear === 1 && perfScore >= 72) {
      const royTitle = isDef ? 'NFL Defensive Rookie of the Year (DROY)' : 'NFL Offensive Rookie of the Year (OROY)';
      pushAward('nfl_roy', royTitle, 'POSITION', `Top League Rookie · ${statSummary}`, true);
    }
    if (perfScore >= 78) {
      const poyTitle = getPositionAwardTitle('NFL', save.player.position, '');
      pushAward('nfl_poy', poyTitle, 'POSITION', `${poyTitle} · ${statSummary}`, true);
    }
    if (perfScore >= 86 && (winPct >= 0.58 || wonTitle)) {
      pushAward('nfl_mvp', 'NFL Most Valuable Player (MVP)', 'MVP', `League MVP Selection · ${statSummary}`, true);
      mvpBump += 1;
    }
    if (finishLabel === 'Retro Bowl Champions') {
      pushAward(
        'nfl_rb_mvp',
        'Retro Bowl MVP',
        'MVP',
        `Led ${team.name} to the Retro Bowl Championship!`,
        true
      );
      mvpBump += 1;
    }
  }
  }

  // Build postseason path bracket recap from played playoff games
  const bracketRounds = (save.schedule || [])
    .filter((g) => g.isPlayoff && g.played)
    .map((g) => {
      const opp = getTeamByIdForEra(g.opponentId, targetEra, save.selectedState);
      const mySc = g.playerTeamScore ?? 0;
      const oppSc = g.opponentScore ?? 0;
      return {
        round: g.playoffRoundName ?? `Week ${g.week} Postseason`,
        matchup: `${g.isHome ? 'vs' : '@'} ${opp.name}`,
        result: `${mySc > oppSc ? 'W' : 'L'} ${mySc}-${oppSc}`,
        won: mySc > oppSc,
      };
    });

  // Determine league champion name if user did not win final round
  let championName = team.name;
  if (!wonTitle) {
    const eraRows = Object.values(save.standings || {}).filter(
      (r) => isKnownTeamId(r.teamId) && getTeamByIdForEra(r.teamId, targetEra, save.selectedState).era === targetEra
    );
    const sorted =
      targetEra === 'COLLEGE'
        ? sortCollegeTop25Rows(eraRows, save.standings)
        : sortStandingsRows(eraRows);
    const topId = sorted[0]?.teamId;
    if (topId) {
      championName = getTeamByIdForEra(topId, targetEra, save.selectedState).name;
    }
  }

  let recruitingNote: string | undefined;
  let recruitingStars: number | undefined;
  if (targetEra === 'HIGH_SCHOOL' && save.careerMode !== 'COACH') {
    const recEval = evaluateHighSchoolRecruiting(save);
    recruitingNote = recEval.productionNote;
    recruitingStars = recEval.stars;
  }

  const nextStepLabel =
    save.careerMode === 'COACH'
      ? 'ENTER HEAD COACH OFFSEASON HUB'
      : targetEra === 'HIGH_SCHOOL'
        ? save.eraYear < 4 && save.player.age < 17
          ? 'ADVANCE TO NEXT HIGH SCHOOL GRADE'
          : 'PROCEED TO NATIONAL SIGNING DAY'
        : targetEra === 'COLLEGE'
          ? 'ENTER COLLEGE OFFSEASON HUB (NIL / PORTAL / DRAFT)'
          : save.player.age >= 38
            ? 'ENTER HALL OF FAME CEREMONY'
            : 'ENTER PRO OFFSEASON HUB';

  return {
    recap: {
      season: save.seasonNumber,
      era: targetEra,
      teamId: team.id,
      teamName: team.name,
      record,
      finishLabel,
      bracketRounds,
      championName,
      awards,
      heismanFinalists,
      recruitingNote,
      recruitingStars,
      nextStepLabel,
    },
    newlyEarnedTrophies,
    mvpBump,
  };
}

export function finishSeason(save: CareerSave, finishLabel: string): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const targetEra: Exclude<CareerEra, 'RETIRED'> = next.era === 'RETIRED' ? 'NFL' : next.era;
  const team = getTeamByIdForEra(next.teamId, targetEra, next.selectedState);
  const myRow = next.standings[next.teamId] ?? { wins: 0, losses: 0, ties: 0 };
  const record = `${myRow.wins}-${myRow.losses}${myRow.ties ? `-${myRow.ties}` : ''}`;
  const totalTDs = next.seasonStats.passTD + next.seasonStats.rushTD + next.seasonStats.recTD;

  const { recap, newlyEarnedTrophies, mvpBump } = generateSeasonAwardsAndRecap(next, finishLabel);
  if (mvpBump > 0) {
    next.seasonStats.mvpAwards += mvpBump;
    next.careerStats.mvpAwards += mvpBump;
  }
  if (newlyEarnedTrophies.length > 0) {
    const existingT = new Set(next.trophies);
    newlyEarnedTrophies.forEach((tr) => {
      if (!existingT.has(tr)) next.trophies.push(tr);
    });
  }
  const existingAwardIds = new Set((next.awardHistory ?? []).map((a) => a.id));
  const mergedAwards = [...(next.awardHistory ?? [])];
  recap.awards.forEach((a) => {
    if (!existingAwardIds.has(a.id)) mergedAwards.push(a);
  });
  next.awardHistory = mergedAwards;
  next.seasonRecap = recap;

  const awardTitles = recap.awards.map((a) => a.title);
  next.history.push({
    season: next.seasonNumber,
    era: next.era,
    eraYear: next.eraYear,
    teamId: team.id,
    teamName: team.name,
    record,
    finish: finishLabel,
    highlights: `${next.seasonStats.passYards + next.seasonStats.rushYards + next.seasonStats.recYards} total yds · ${totalTDs} TDs · ${next.seasonStats.tackles} tck`,
    awards: awardTitles,
  });

  if (targetEra === 'HIGH_SCHOOL' && next.careerMode !== 'COACH') {
    const evalRes = evaluateHighSchoolRecruiting(next);
    next.player.recruitingStars = evalRes.stars;
  }

  // Always present full Year-End Bracket Recap & Awards Ceremony before Offseason Hub / Next Year
  next.phase = 'SEASON_RECAP';
  next.updatedAt = Date.now();
  return next;
}

export function generateCoachCarouselOffers(save: CareerSave, preferredEra?: Exclude<CareerEra, 'RETIRED'>): OfferOption[] {
  const era = preferredEra ?? (save.era === 'RETIRED' ? 'NFL' : save.era);
  const pool = (
    era === 'HIGH_SCHOOL'
      ? HIGH_SCHOOL_TEAMS.filter((t) => t.era === 'HIGH_SCHOOL' && t.state === (save.selectedState || t.state))
      : era === 'COLLEGE'
        ? COLLEGE_TEAMS.filter((t) => t.era === 'COLLEGE')
        : NFL_TEAMS.filter((t) => t.era === 'NFL')
  ).filter((t) => t.id !== save.teamId);
  const picked = shuffleArr(pool).slice(0, 5);
  return picked.map((t, i) => ({
    id: `hc_offer_${t.id}_${i}`,
    teamId: t.id,
    type: era === 'NFL' ? 'NFL_CONTRACT' : era === 'COLLEGE' ? 'SCHOLARSHIP' : 'SCHOLARSHIP',
    pitch: `Head Coaching Contract · ${t.division} (${t.prestige}★ Program)`,
    role: 'Franchise Star',
    salaryOrNil: era === 'HIGH_SCHOOL' ? 65000 : era === 'COLLEGE' ? 2400000 : 8500000,
    years: 3,
    tdBonus: era === 'HIGH_SCHOOL' ? 1000 : era === 'COLLEGE' ? 25000 : 100000,
  }));
}

export function proceedFromSeasonRecap(save: CareerSave): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  next.seasonRecap = null;

  // Coach Career postseason / firing & offseason hub evaluation
  if (next.careerMode === 'COACH' && next.era !== 'RETIRED') {
    const myRow = next.standings[next.teamId] ?? { wins: 0, losses: 0, ties: 0 };
    const totalG = Math.max(1, myRow.wins + myRow.losses);
    const winPct = myRow.wins / totalG;
    const sec = Number(next.coachSecurity ?? 78);
    if (winPct < 0.25 || sec < 25) {
      next.coachFired = true;
      next.phase = 'COACH_CAROUSEL_OFFERS';
      next.pendingOffers = generateCoachCarouselOffers(next, next.era);
      next.newsFeed.unshift({
        id: `fired_${Date.now()}`,
        week: 1,
        headline: `FRONT OFFICE MOVE: RELEASED AS HEAD COACH AFTER ${myRow.wins}-${myRow.losses} SEASON`,
        body: `Select a new Head Coaching job from the Coaching Carousel to continue your career!`,
      });
      next.updatedAt = Date.now();
      return next;
    }
    next.phase =
      next.era === 'HIGH_SCHOOL'
        ? 'OFFSEASON_RECRUITING'
        : next.era === 'COLLEGE'
          ? 'OFFSEASON_PORTAL_OR_DRAFT'
          : 'OFFSEASON_FREE_AGENCY';
    next.pendingOffers = generateCoachCarouselOffers(next, next.era);
    next.updatedAt = Date.now();
    return next;
  }

  if (next.era === 'HIGH_SCHOOL') {
    // Multi-year HS progression (Freshman 14 -> Sophomore 15 -> Junior 16 -> Senior 17+)
    if (next.eraYear < 4 && next.player.age < 17) {
      return startNextSeasonSameTeam(next);
    }
    const evalRes = evaluateHighSchoolRecruiting(next);
    next.player.recruitingStars = evalRes.stars;
    next.phase = 'OFFSEASON_RECRUITING';
    next.pendingOffers = generateCollegeOffers(next);
  } else if (next.era === 'COLLEGE') {
    next.phase = 'OFFSEASON_PORTAL_OR_DRAFT';
    next.pendingOffers = generateTransferPortalOffers(next);
  } else if (next.era === 'NFL') {
    if (next.player.age >= 38) {
      next.phase = 'HALL_OF_FAME';
      next.era = 'RETIRED';
    } else {
      next.player.contract.yearsLeft = Math.max(0, (Number(next.player.contract.yearsLeft) || 1) - 1);
      next.phase = 'OFFSEASON_FREE_AGENCY';
      next.pendingOffers =
        next.player.contract.yearsLeft <= 0
          ? generateNflFreeAgencyOffers(next.player.starRating, next.teamId)
          : [];
    }
  }

  next.updatedAt = Date.now();
  return next;
}

export function acceptMidseasonCutOffer(save: CareerSave, offer: OfferOption): CareerSave {
  const targetEra: Exclude<CareerEra, 'RETIRED'> =
    save.era === 'RETIRED' ? 'NFL' : save.era;
  const newTeam = getTeamByIdForEra(offer.teamId, targetEra, save.selectedState);
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  next.teamId = newTeam.id;
  next.phase = 'REGULAR_SEASON';
  next.isCutFreeAgent = false;
  next.depthChartString = 2;
  next.coachTrustGrade = 52;
  next.pendingOffers = [];
  next.roster = generateRoster(targetEra, next.player.position, newTeam);
  next.coaches = generateCoaches(targetEra);
  next.duoChemistry = initDuoChemistry(next.roster);
  // Swap remaining unplayed schedule games to valid opponents against new team & ensure standings clean
  const { schedule, standings } = generateSchedule(targetEra, newTeam.id, newTeam.state || next.selectedState);
  const completedWeeks = (next.schedule || []).filter((g) => g.played);
  const remWeeks = schedule.slice(completedWeeks.length).map((g, i) => ({
    ...g,
    week: completedWeeks.length + i + 1,
  }));
  next.schedule = [...completedWeeks, ...remWeeks];
  next.week = completedWeeks.length + 1;
  next.totalWeeks = next.schedule.length;
  next.standings = { ...standings, ...(next.standings || {}) };
  next.newsFeed.unshift({
    id: `sign_cut_${Date.now()}`,
    week: next.week,
    headline: `SIGNED BY ${newTeam.name.toUpperCase()} FOR SECOND CHANCE`,
    body: `${next.player.firstName} ${next.player.lastName} joins ${newTeam.shortName} mid-season. Earn back the starting job!`,
  });
  next.updatedAt = Date.now();
  return next;
}

export function acceptCoachCarouselOffer(save: CareerSave, offer: OfferOption, targetEra?: Exclude<CareerEra, 'RETIRED'>): CareerSave {
  const era = targetEra ?? (save.era === 'RETIRED' ? 'NFL' : save.era);
  const updated = startNextSeasonSameTeam(save, offer.teamId, era);
  updated.careerMode = 'COACH';
  updated.coachFired = false;
  updated.pendingOffers = [];
  updated.phase = 'REGULAR_SEASON';
  return updated;
}

export function transitionRetiredPlayerToCoach(
  save: CareerSave,
  targetEra: Exclude<CareerEra, 'RETIRED'>,
  teamId?: string
): CareerSave {
  const pool =
    targetEra === 'HIGH_SCHOOL'
      ? HIGH_SCHOOL_TEAMS.filter((t) => t.era === 'HIGH_SCHOOL' && (!save.selectedState || t.state === save.selectedState))
      : targetEra === 'COLLEGE'
        ? COLLEGE_TEAMS.filter((t) => t.era === 'COLLEGE')
        : NFL_TEAMS.filter((t) => t.era === 'NFL');
  const chosen = teamId
    ? getTeamByIdForEra(teamId, targetEra, save.selectedState)
    : pool[Math.floor(Math.random() * Math.max(1, pool.length))] ?? NFL_TEAMS[0];
  const next = startNextSeasonSameTeam(save, chosen.id, targetEra);
  next.careerMode = 'COACH';
  next.era = targetEra;
  next.phase = 'REGULAR_SEASON';
  next.coachFired = false;
  next.isCutFreeAgent = false;
  next.depthChartString = 1;
  next.coachTrustGrade = 82;
  next.customPlaybook = save.customPlaybook ?? getDefaultCustomPlaybook();
  next.newsFeed.unshift({
    id: `hof_coach_${Date.now()}`,
    week: 1,
    headline: `HALL OF FAME LEGEND ${next.player.lastName.toUpperCase()} NAMED HEAD COACH OF ${chosen.name.toUpperCase()}!`,
    body: `After a legendary playing career, Coach ${next.player.firstName} ${next.player.lastName} takes over on the sidelines calling custom offensive & defensive plays.`,
  });
  next.updatedAt = Date.now();
  return next;
}

export function setCollegeCfpPlayoffTeams(save: CareerSave, count: CfpBracketSize): CareerSave {
  return {
    ...save,
    cfpPlayoffTeams: count,
    updatedAt: Date.now(),
  };
}

export function signNilDealOption(
  save: CareerSave,
  dealName: string,
  annualBoost: number,
  signingCash: number
): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const currentDeals = Array.isArray(next.player.contract.nilDeals)
    ? [...next.player.contract.nilDeals]
    : [];
  if (!currentDeals.includes(dealName)) {
    currentDeals.push(dealName);
  }
  next.player.contract.nilDeals = currentDeals;
  next.player.contract.salaryPerYear = (Number(next.player.contract.salaryPerYear) || 0) + annualBoost;
  next.player.cash = (Number(next.player.cash) || 0) + signingCash;
  next.newsFeed.unshift({
    id: `nil_${Date.now()}`,
    week: 1,
    headline: `NIL DEAL SIGNED: ${dealName.toUpperCase()}`,
    body: `${next.player.firstName} ${next.player.lastName} inked a $${signingCash.toLocaleString()} signing bonus (+$${annualBoost.toLocaleString()}/YR NIL).`,
  });
  next.updatedAt = Date.now();
  return next;
}

export function signNflContractExtension(
  save: CareerSave,
  addedYears: number,
  newSalaryPerYear: number
): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const curYears = Math.max(1, Number(next.player.contract.yearsLeft) || 1);
  next.player.contract.yearsLeft = Math.min(5, curYears + addedYears);
  next.player.contract.salaryPerYear = newSalaryPerYear;
  next.player.contract.role = next.player.starRating >= 4 ? 'Franchise Star' : 'Starter';
  const team = getTeamByIdForEra(next.teamId, 'NFL');
  next.newsFeed.unshift({
    id: `ext_${Date.now()}`,
    week: 1,
    headline: `EXTENSION: ${team.shortName} LOCK UP ${next.player.lastName.toUpperCase()}`,
    body: `${next.player.contract.yearsLeft} yrs remaining at $${(newSalaryPerYear / 1000000).toFixed(2)}M/YR.`,
  });
  next.updatedAt = Date.now();
  return next;
}

export type NonConfContractType = 'HOME_AND_HOME' | 'HOME' | 'AWAY' | 'NEUTRAL';

export interface NonConfOpponentOption {
  team: LeagueTeam;
  ovr: number;
  starRating: number;
  sosBoost: number;
  rivalryBoost: number;
  prestigeDiff: number;
  allowedContracts: NonConfContractType[];
  lockedReasons: Partial<Record<NonConfContractType, string>>;
  payoutByContract: Record<NonConfContractType, number>;
}

export function getEligibleNonConfOpponents(save: CareerSave): NonConfOpponentOption[] {
  if (save.era !== 'HIGH_SCHOOL' && save.era !== 'COLLEGE') return [];
  const targetEra = save.era;
  const myTeam = getTeamByIdForEra(save.teamId, targetEra, save.selectedState);
  const myOvr = myTeam.ovr ?? Math.round(((myTeam.offense + myTeam.defense) / 2) * 10);
  const myPrestige = Number(myTeam.prestige) || 2;

  const fullPool =
    targetEra === 'HIGH_SCHOOL'
      ? HIGH_SCHOOL_TEAMS.filter((t) => t.era === 'HIGH_SCHOOL')
      : COLLEGE_TEAMS.filter((t) => t.era === 'COLLEGE');

  const ELITE_HS_IDS = new Set([
    'img_academy',
    'mater_dei',
    'st_john_bosco',
    'bishop_gorman',
    'duncanville',
    'buford',
    'thompson',
    'hoover',
  ]);
  const isEliteHsPowerhouse = targetEra === 'HIGH_SCHOOL' && (myOvr >= 88 || ELITE_HS_IDS.has(myTeam.id));

  const filtered = fullPool.filter((t) => {
    if (t.id === myTeam.id || t.era !== targetEra) return false;
    if (targetEra === 'COLLEGE') {
      return t.conference !== myTeam.conference;
    }
    const sameState = Boolean(myTeam.state && t.state && t.state === myTeam.state);
    // HS < 88 OVR strictly restricted to in-state non-region opponents (including lower-class cupcakes);
    // 88+ OVR powerhouses unlock out-of-state NEUTRAL Kickoff Classics
    if (!sameState && !isEliteHsPowerhouse) {
      return false;
    }
    return t.division !== myTeam.division || !sameState;
  });

  return filtered
    .map((t) => {
      const ovr = t.ovr ?? Math.round(((t.offense + t.defense) / 2) * 10);
      const starRating = Number(Math.max(1.5, Math.min(5, ((t.offense + t.defense) / 20) * 5)).toFixed(1));
      const oppPrestige = Number(t.prestige) || 2;
      const prestigeDiff = oppPrestige - myPrestige;
      const ovrGap = ovr - myOvr;
      const sosBoost = Math.max(-2, Math.min(18, Math.round(ovrGap * 0.45 + oppPrestige * 2)));
      const rivalryBoost =
        t.id === myTeam.rivalId
          ? 15
          : t.state && myTeam.state && t.state === myTeam.state
            ? 6
            : Math.abs(ovrGap) <= 5
              ? 4
              : 2;

      const isOutOfStateHs =
        targetEra === 'HIGH_SCHOOL' && Boolean(myTeam.state && t.state && t.state !== myTeam.state);
      const lockedReasons: Partial<Record<NonConfContractType, string>> = {};
      const allowedContracts: NonConfContractType[] = isOutOfStateHs
        ? ['NEUTRAL']
        : ['AWAY', 'NEUTRAL'];

      if (isOutOfStateHs) {
        const travelLock = 'OUT-OF-STATE HS MATCHUPS ARE NEUTRAL KICKOFF CLASSICS ONLY (88+ OVR)';
        lockedReasons.HOME = travelLock;
        lockedReasons.AWAY = travelLock;
        lockedReasons.HOME_AND_HOME = travelLock;
      } else {
        // Small/low-prestige programs (e.g. 1A / G6 / FCS) cannot host elite powerhouses at home
        const refusesStraightHome = prestigeDiff >= 2 || (ovrGap >= 10 && oppPrestige >= 4);
        const refusesHomeAndHome = prestigeDiff >= 3 || (ovrGap >= 14 && oppPrestige >= 4 && myPrestige <= 2);

        if (refusesStraightHome) {
          lockedReasons.HOME = `${t.shortName} REFUSES STRAIGHT ROAD GAME VS LOWER PRESTIGE`;
        } else {
          allowedContracts.push('HOME');
        }

        if (refusesHomeAndHome) {
          lockedReasons.HOME_AND_HOME = `${t.shortName} REQUIRES AWAY OR NEUTRAL SHOWDOWN`;
        } else {
          allowedContracts.push('HOME_AND_HOME');
        }
      }

      const scaleUnit = targetEra === 'COLLEGE' ? 12000 : 350;
      const awayPayout = Math.max(scaleUnit, Math.round((oppPrestige * 2 + Math.max(0, ovrGap) * 0.35) * scaleUnit));
      const neutralPayout = Math.round(awayPayout * 0.45);
      const homeFee =
        prestigeDiff <= -1
          ? -Math.round(Math.abs(prestigeDiff) * (targetEra === 'COLLEGE' ? 10000 : 250))
          : 0;

      const payoutByContract: Record<NonConfContractType, number> = {
        HOME_AND_HOME: 0,
        HOME: homeFee,
        AWAY: awayPayout,
        NEUTRAL: neutralPayout,
      };

      return {
        team: t,
        ovr,
        starRating,
        sosBoost,
        rivalryBoost,
        prestigeDiff,
        allowedContracts,
        lockedReasons,
        payoutByContract,
      };
    })
    .sort((a, b) => b.ovr - a.ovr || b.rivalryBoost - a.rivalryBoost);
}

export function negotiateNonConfGame(
  save: CareerSave,
  week: number,
  opponentId: string,
  contract: NonConfContractType
): { ok: boolean; save: CareerSave; message: string } {
  if (save.era !== 'HIGH_SCHOOL' && save.era !== 'COLLEGE') {
    return { ok: false, save, message: 'NON-CONF SCHEDULER AVAILABLE IN HIGH SCHOOL & COLLEGE ONLY.' };
  }
  if (save.phase !== 'REGULAR_SEASON' || week < 1 || week > 3) {
    return { ok: false, save, message: 'ONLY UNPLAYED WEEKS 1-3 CAN BE SCHEDULED.' };
  }
  const slotIdx = (save.schedule || []).findIndex((g) => g.week === week && !g.played);
  if (slotIdx === -1) {
    return { ok: false, save, message: `WEEK ${week} HAS ALREADY BEEN PLAYED.` };
  }

  const opt = getEligibleNonConfOpponents(save).find((o) => o.team.id === opponentId);
  if (!opt || opt.team.era !== save.era) {
    return { ok: false, save, message: 'OPPONENT NOT ELIGIBLE FOR THIS TIER.' };
  }
  if (!opt.allowedContracts.includes(contract)) {
    return {
      ok: false,
      save,
      message: opt.lockedReasons[contract] || 'TERMS REJECTED BY OPPONENT AD.',
    };
  }

  const payout = opt.payoutByContract[contract] ?? 0;
  if (payout < 0 && (Number(save.player.cash) || 0) + payout < 0) {
    return {
      ok: false,
      save,
      message: `NEED $${Math.abs(payout).toLocaleString()} GUARANTEE TO HOST ${opt.team.shortName}.`,
    };
  }

  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const myTeam = getTeamByIdForEra(next.teamId, next.era, next.selectedState);
  const isHome = contract === 'HOME' || contract === 'HOME_AND_HOME';
  const prevGame = next.schedule[slotIdx];
  next.schedule[slotIdx] = {
    ...prevGame,
    opponentId: opt.team.id,
    isHome,
    isNonConf: true,
    scheduleContract: contract,
    sosBoost: opt.sosBoost,
    rivalryBoost: opt.rivalryBoost,
    contractPayout: payout,
    weather: getWeatherForTeam(contract === 'AWAY' ? opt.team : myTeam),
  };

  if (!next.standings) next.standings = {};
  if (!next.standings[opt.team.id]) {
    next.standings[opt.team.id] = safeStandingsRow(next.standings, opt.team.id);
  }
  if (payout !== 0) {
    next.player.cash = Math.max(0, (Number(next.player.cash) || 0) + payout);
  }
  const contractLabel =
    contract === 'HOME_AND_HOME'
      ? 'HOME-AND-HOME'
      : contract === 'NEUTRAL'
        ? 'NEUTRAL-SITE SHOWDOWN'
        : contract === 'AWAY'
          ? 'ROAD GUARANTEE'
          : 'HOME GAME';
  const payoutText =
    payout > 0
      ? ` (+$${payout.toLocaleString()} PAYOUT)`
      : payout < 0
        ? ` (-$${Math.abs(payout).toLocaleString()} GUARANTEE)`
        : '';

  next.newsFeed.unshift({
    id: `sched_${Date.now()}`,
    week: next.week,
    headline: `WEEK ${week} BOOKED: ${myTeam.shortName} ${isHome ? 'VS' : '@'} ${opt.team.shortName} (${contractLabel})`,
    body: `Agreed on ${contractLabel} terms${payoutText}. SOS +${opt.sosBoost} · Rivalry +${opt.rivalryBoost}.`,
  });
  next.updatedAt = Date.now();
  return {
    ok: true,
    save: next,
    message: `LOCKED WEEK ${week}: ${opt.team.name.toUpperCase()} (${contractLabel})${payoutText}`,
  };
}

export interface RecruitingEvaluation {
  score: number; // 0..100
  stars: number; // 2..5
  tierLabel: string;
  gpaEligible: boolean;
  highlightsSummary: string;
  productionNote: string;
}

export function evaluateHighSchoolRecruiting(save: CareerSave): RecruitingEvaluation {
  const hs = save.careerByEra.HIGH_SCHOOL;
  const pos = save.player.position;
  const games = Math.max(1, hs.games);
  const myRow = save.standings[save.teamId] ?? { wins: 0, losses: 0, ties: 0 };
  const winPct = myRow.wins / Math.max(1, myRow.wins + myRow.losses);
  const hsTitles = save.trophies.filter((t) => t.includes('State Champion')).length;
  const allStateCount = save.history.reduce(
    (sum, h) => sum + h.awards.filter((a) => a.includes('All-State')).length,
    0
  );
  const gpa = save.player.relationships.gpa;
  const gpaEligible = gpa >= 2.2;

  let prodPoints = 0;
  let highlightsSummary = '';

  if (pos === 'QB') {
    const passYpg = hs.passYards / games;
    const rushYpg = hs.rushYards / games;
    const tdPg = (hs.passTD + hs.rushTD) / games;
    const compPct = hs.passAtt > 0 ? hs.passComp / hs.passAtt : 0.55;
    prodPoints = Math.min(48, passYpg * 0.14 + rushYpg * 0.12 + tdPg * 7.5 + compPct * 12 - hs.interceptions * 0.9);
    highlightsSummary = `${hs.passYards} pass yds, ${hs.passTD + hs.rushTD} total TDs`;
  } else if (pos === 'RB' || pos === 'KR' || pos === 'PR') {
    const scrimYpg = (hs.rushYards + hs.recYards) / games;
    const tdPg = (hs.rushTD + hs.recTD) / games;
    prodPoints = Math.min(48, scrimYpg * 0.25 + tdPg * 9);
    highlightsSummary = `${hs.rushYards + hs.recYards} all-purpose yds, ${hs.rushTD + hs.recTD} TDs`;
  } else if (pos === 'WR' || pos === 'TE') {
    const recYpg = hs.recYards / games;
    const tdPg = hs.recTD / games;
    prodPoints = Math.min(48, recYpg * 0.28 + tdPg * 9 + (hs.blocks / games) * 2.5);
    highlightsSummary = `${hs.receptions} rec, ${hs.recYards} yds, ${hs.recTD} TDs`;
  } else if (pos === 'OL') {
    const blkPg = hs.blocks / games;
    const panPg = hs.pancakes / games;
    prodPoints = Math.min(48, blkPg * 5.5 + panPg * 11 - (hs.sacksAllowed / games) * 5);
    highlightsSummary = `${hs.blocks} key blocks, ${hs.pancakes} pancakes`;
  } else if (pos === 'DL' || pos === 'LB' || pos === 'DB' || pos === 'CB' || pos === 'S') {
    const tckPg = hs.tackles / games;
    const impactPg = (hs.sacks * 2.2 + hs.defInt * 2.8 + hs.tfl * 1.4 + hs.passDeflections * 1.2) / games;
    prodPoints = Math.min(48, tckPg * 4.8 + impactPg * 10);
    highlightsSummary = `${hs.tackles} tck, ${hs.sacks} sk, ${hs.defInt} INT`;
  } else {
    const fgPct = hs.fgAtt > 0 ? hs.fgMade / hs.fgAtt : 0.7;
    prodPoints = Math.min(48, fgPct * 24 + (hs.fgMade / games) * 8 + (hs.fgLong >= 45 ? 10 : 0));
    highlightsSummary = `${hs.fgMade}/${hs.fgAtt} FG (Long ${hs.fgLong} yds)`;
  }

  const starComponent = save.player.starRating * 6.5;
  const teamSuccess = winPct * 12 + hsTitles * 8 + allStateCount * 7;
  const gpaAdj = gpa >= 3.2 ? 4 : gpa < 2.2 ? -14 : 0;
  const rawScore = Math.max(20, Math.min(100, Math.round(prodPoints + starComponent + teamSuccess + gpaAdj)));

  let stars = 2;
  if (rawScore >= 76 && gpaEligible) stars = 5;
  else if (rawScore >= 56 && gpaEligible) stars = 4;
  else if (rawScore >= 38) stars = 3;

  const tierLabel =
    stars === 5
      ? '5★ Blue-Chip (Power 4)'
      : stars === 4
        ? '4★ National Prospect (P4 / Top G5)'
        : stars === 3
          ? '3★ G5 / FCS Recruit'
          : '2★ FCS / NCAA D2 Recruit';

  const productionNote = !gpaEligible
    ? `Academic GPA (${gpa.toFixed(2)}) limited offers primarily to D2 & FCS qualifiers.`
    : hsTitles > 0
      ? `State Championship pedigree & ${highlightsSummary} drove strong college recruiting interest.`
      : `Evaluation based on ${hs.games} varsity games (${highlightsSummary}) and ${myRow.wins}-${myRow.losses} record.`;

  return { score: rawScore, stars, tierLabel, gpaEligible, highlightsSummary, productionNote };
}

export function generateCollegeOffers(save: CareerSave): OfferOption[] {
  const evalRes = evaluateHighSchoolRecruiting(save);
  const powerConfs = new Set(['SEC', 'Big Ten', 'ACC', 'Big 12', 'Indep.']);
  const fbsSorted = COLLEGE_TEAMS.filter((t) => !t.subdivision || t.subdivision === 'FBS').sort(
    (a, b) => b.offense + b.defense - (a.offense + a.defense)
  );
  const fcsSorted = COLLEGE_TEAMS.filter((t) => t.subdivision === 'FCS').sort(
    (a, b) => b.offense + b.defense - (a.offense + a.defense)
  );
  const d2Sorted = COLLEGE_TEAMS.filter((t) => t.subdivision === 'D2').sort(
    (a, b) => b.offense + b.defense - (a.offense + a.defense)
  );

  let pool: LeagueTeam[];
  if (evalRes.stars >= 5 && evalRes.gpaEligible) {
    pool = fbsSorted.filter((t) => powerConfs.has(t.conference) && t.offense + t.defense >= 16);
  } else if (evalRes.stars >= 4 && evalRes.gpaEligible) {
    pool = fbsSorted.filter((t) => t.offense + t.defense >= 14).slice(4, 38);
  } else if (evalRes.stars >= 3) {
    const g5 = fbsSorted.filter((t) => !powerConfs.has(t.conference) || t.offense + t.defense <= 14);
    pool = [...g5.slice(0, 12), ...fcsSorted.slice(0, 6), ...d2Sorted.slice(0, 3)];
  } else {
    pool = [...fcsSorted.slice(0, 5), ...d2Sorted];
  }

  if (pool.length < 6) pool = [...fcsSorted, ...d2Sorted, ...fbsSorted.slice(-8)];
  const chosen = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
  return chosen.map((t, i) => {
    const isTopOffer = i === 0;
    const isD2 = t.subdivision === 'D2';
    const isFcs = t.subdivision === 'FCS';
    const role: OfferOption['role'] =
      evalRes.stars >= 5 || (evalRes.stars >= 4 && t.prestige <= 4) || isFcs || isD2 ? 'Starter' : 'Backup';
    const pitch = isTopOffer
      ? `${evalRes.stars}★ HS Tape (${evalRes.highlightsSummary}) · ${t.subdivision ?? 'FBS'} ${t.conference}`
      : role === 'Starter'
        ? `Full-Ride Scholarship + Projected Year-1 Starter · ${t.conference}`
        : `Developmental Scholarship · ${t.conference}`;
    const baseNil = isD2 ? 3200 : isFcs ? 6000 : 11500;
    return {
      id: `col_off_${t.id}_${i}`,
      teamId: t.id,
      type: 'SCHOLARSHIP',
      pitch,
      role,
      salaryOrNil: Math.round(t.prestige * baseNil + evalRes.stars * (isD2 ? 2000 : isFcs ? 3500 : 9500) + save.player.starRating * 3500),
      years: 4,
      tdBonus: (isD2 ? 125 : isFcs ? 200 : 400) + t.prestige * 150,
    };
  });
}

export function generateTransferPortalOffers(save: CareerSave): OfferOption[] {
  const col = save.careerByEra.COLLEGE;
  const g = Math.max(1, col.games);
  const totalTds = col.passTD + col.rushTD + col.recTD;
  const prod =
    col.passYards / g * 0.1 +
    (col.rushYards + col.recYards) / g * 0.22 +
    (totalTds / g) * 8 +
    ((col.tackles + col.sacks * 2 + col.defInt * 3) / g) * 3.5 +
    (col.blocks + col.pancakes) / g * 3;
  const portalScore = save.player.starRating * 10 + prod;

  const current = getTeamByIdForEra(save.teamId, 'COLLEGE');
  const eligible = COLLEGE_TEAMS.filter((t) => t.era === 'COLLEGE' && t.id !== save.teamId);
  const pool =
    portalScore >= 62
      ? eligible.filter((t) => (!t.subdivision || t.subdivision === 'FBS') && t.offense + t.defense >= 15)
      : portalScore >= 46
        ? eligible.filter((t) => t.subdivision !== 'D2' && t.offense + t.defense >= 13)
        : eligible.filter((t) => t.subdivision === 'FCS' || t.subdivision === 'D2' || t.offense + t.defense <= 14 || t.conference === current.conference);

  const chosen = (pool.length >= 5 ? pool : eligible).sort(() => Math.random() - 0.5).slice(0, 5);
  return chosen.map((t, i) => ({
    id: `tp_off_${t.id}_${i}`,
    teamId: t.id,
    type: 'TRANSFER_PORTAL',
    pitch: `${t.subdivision ?? 'FBS'} ${t.conference} · Projected ${save.player.starRating >= 3.5 ? 'Captain' : 'Starter'}`,
    role: save.player.starRating >= 3.5 ? 'Captain' : 'Starter',
    salaryOrNil: Math.round((t.subdivision === 'D2' ? 4500 : t.subdivision === 'FCS' ? 8500 : 18500) * t.prestige + save.player.starRating * 12000),
    years: 2,
    tdBonus: t.subdivision === 'D2' ? 250 : t.subdivision === 'FCS' ? 450 : 1000,
  }));
}

export interface DraftBoardPick {
  round: number;
  pickInRound: number;
  overall: number;
  teamId: string;
  isUserPick: boolean;
  prospectName: string;
  prospectPos: Position;
  prospectSchool: string;
}

export function evaluateCollegeDraftStock(
  save: CareerSave,
  combineInput: number | CombineDrillResults
): {
  round: number;
  overall: number;
  teamId: string;
  fortyYard: number;
  benchReps: number;
  shuttle: number;
  gradeScore: number;
  positionDrillScore: number;
  overallCombineScore: number;
  report: string;
  undrafted: boolean;
} {
  const col = save.careerByEra.COLLEGE;
  const games = Math.max(1, col.games);
  const myTeam = getTeamByIdForEra(save.teamId, 'COLLEGE');
  const pos = save.player.position;
  let prod = 0;

  if (pos === 'QB') {
    prod = (col.passYards / games) * 0.11 + ((col.passTD + col.rushTD) / games) * 6.5 - col.interceptions * 0.7;
  } else if (pos === 'RB' || pos === 'WR' || pos === 'TE' || pos === 'KR' || pos === 'PR') {
    prod = ((col.rushYards + col.recYards) / games) * 0.22 + ((col.rushTD + col.recTD) / games) * 7.5;
  } else if (pos === 'OL') {
    prod = (col.blocks / games) * 4.5 + (col.pancakes / games) * 9 - (col.sacksAllowed / games) * 4;
  } else if (pos === 'K' || pos === 'P') {
    prod = (col.fgAtt > 0 ? col.fgMade / col.fgAtt : 0.75) * 20 + (col.fgLong >= 48 ? 8 : 0);
  } else {
    prod = (col.tackles / games) * 3.8 + ((col.sacks * 2.4 + col.defInt * 3 + col.tfl * 1.4) / games) * 8;
  }

  const levelAdj = myTeam.subdivision === 'D2' ? -8 : myTeam.subdivision === 'FCS' ? -5 : myTeam.prestige >= 4 ? 5 : 0;
  const natTitleBonus = save.trophies.some((t) => t.includes('National Champions')) ? 8 : 0;
  const allAmBonus =
    save.history.some((h) => h.awards.some((a) => a.includes('All-American'))) ||
    (save.awardHistory ?? []).some((a) => a.title.includes('All-American') || a.title.includes('Heisman'))
      ? 6
      : 0;

  const isStructured = typeof combineInput === 'object' && combineInput !== null;
  const overallCombineScore = isStructured
    ? Math.max(0, Math.min(100, Math.round(combineInput.overallCombineScore)))
    : Math.max(0, Math.min(100, Math.round(combineInput * 3)));
  const positionDrillScore = isStructured
    ? Math.max(0, Math.min(100, Math.round(combineInput.positionDrillScore)))
    : overallCombineScore;

  const combineBonus = Math.min(20, overallCombineScore * 0.2);
  const gradeScore = Math.max(
    18,
    Math.min(100, Math.round(save.player.starRating * 8.5 + prod + levelAdj + natTitleBonus + allAmBonus + combineBonus))
  );

  const round =
    gradeScore >= 82 ? 1 :
    gradeScore >= 68 ? 2 :
    gradeScore >= 56 ? 3 :
    gradeScore >= 45 ? 4 :
    gradeScore >= 36 ? 5 :
    gradeScore >= 28 ? 6 : 7;

  const slotInRound = Math.max(1, Math.min(32, Math.round(32 - ((gradeScore % 14) / 14) * 30)));
  const overall = (round - 1) * 32 + slotInRound;
  const draftTeam = NFL_TEAMS[Math.floor(Math.random() * NFL_TEAMS.length)];

  const fortyYard = isStructured
    ? Number(combineInput.fortyTime.toFixed(2))
    : Math.round((4.88 - Math.min(0.58, (combineInput * 0.5 + save.player.attributes.speed * 3.2) * 0.011)) * 100) / 100;
  const benchReps = Math.round(14 + save.player.attributes.strength * 1.9 + overallCombineScore * 0.08);
  const shuttle = isStructured
    ? Number(combineInput.shuttleTime.toFixed(2))
    : Math.round((4.36 - save.player.attributes.speed * 0.032) * 100) / 100;

  const undrafted = gradeScore < 30;
  const report = undrafted
    ? `Went undrafted out of ${myTeam.name} · Sign as an NFL camp UDFA or step onto the sidelines as a coach.`
    : round === 1
      ? `First-round franchise cornerstone out of ${myTeam.shortName} (${myTeam.conference}) · Combine ${overallCombineScore}/100.`
      : round <= 3
        ? `Day 2 starter-grade prospect from ${myTeam.name} · Drill Grade ${positionDrillScore}/100.`
        : `High-upside Day 3 value pick ready to compete in NFL camp.`;

  return {
    round,
    overall,
    teamId: draftTeam.id,
    fortyYard,
    benchReps,
    shuttle,
    gradeScore,
    positionDrillScore,
    overallCombineScore,
    report,
    undrafted,
  };
}

export function generateDraftOrderBoard(
  save: CareerSave,
  userDraft: { round: number; pick: number; teamId: string }
): DraftBoardPick[] {
  const draftPositions: Position[] = ['QB', 'WR', 'DL', 'DB', 'OL', 'RB', 'LB', 'TE', 'K', 'P'];
  const collegeNames = COLLEGE_TEAMS.filter((c) => !c.subdivision || c.subdivision === 'FBS').map((c) => c.shortName);
  const board: DraftBoardPick[] = [];
  for (let overall = 1; overall <= 224; overall++) {
    const round = Math.floor((overall - 1) / 32) + 1;
    const pickInRound = ((overall - 1) % 32) + 1;
    const isUser = overall === userDraft.pick;
    const team = isUser
      ? getTeamByIdForEra(userDraft.teamId, 'NFL')
      : NFL_TEAMS[(overall * 7 + save.seasonNumber * 3) % NFL_TEAMS.length];
    board.push({
      round,
      pickInRound,
      overall,
      teamId: team.id,
      isUserPick: isUser,
      prospectName: isUser
        ? `${save.player.firstName} ${save.player.lastName}`
        : `${FIRST_NAMES[(overall * 5) % FIRST_NAMES.length]} ${LAST_NAMES[(overall * 11) % LAST_NAMES.length]}`,
      prospectPos: isUser ? save.player.position : draftPositions[(overall * 3) % draftPositions.length],
      prospectSchool: isUser
        ? getTeamByIdForEra(save.teamId, 'COLLEGE').shortName
        : collegeNames[(overall * 13) % collegeNames.length] ?? 'UGA',
    });
  }
  return board;
}

export function getPlayerLegacyScore(save: CareerSave): number {
  const st = save.careerStats;
  const yds = st.passYards + st.rushYards + st.recYards;
  const tds = st.passTD + st.rushTD + st.recTD;
  const defPts = st.tackles * 1.8 + st.sacks * 12 + st.defInt * 18 + st.passDeflections * 5 + st.tfl * 6;
  const stPts = st.fgMade * 7 + st.xpMade * 2 + (st.fgLong >= 50 ? 25 : 0);
  const olPts = st.blocks * 4 + st.pancakes * 11;
  const titles = save.trophies.length * 140;
  const nflRings = save.trophies.filter((t) => t.includes('Retro Bowl')).length * 220;
  const mvps = st.mvpAwards * 85;
  const eraBonus = save.era === 'NFL' || save.era === 'RETIRED' ? 180 : save.era === 'COLLEGE' ? 75 : 20;
  return Math.max(
    100,
    Math.round(
      100 +
        save.player.starRating * 45 +
        yds * 0.045 +
        tds * 9 +
        defPts +
        stPts +
        olPts +
        titles +
        nflRings +
        mvps +
        eraBonus
    )
  );
}

export function generateNflFreeAgencyOffers(starRating: number, currentTeamId: string): OfferOption[] {
  const pool = NFL_TEAMS.filter((t) => t.id !== currentTeamId).sort(() => Math.random() - 0.5).slice(0, 5);
  return pool.map((t, i) => ({
    id: `nfl_fa_${t.id}_${i}`,
    teamId: t.id,
    type: 'NFL_CONTRACT',
    pitch: `${t.division} Contender · Guaranteed Starting Role`,
    role: starRating >= 4.0 ? 'Franchise Star' : 'Starter',
    salaryOrNil: Math.round((starRating * 4200000) + Math.random() * 2500000),
    years: 3 + (i % 2),
    tdBonus: Math.round(25000 + starRating * 10000),
  }));
}

export function startNextSeasonSameTeam(save: CareerSave, newTeamId?: string, newEra?: Exclude<CareerEra, 'RETIRED'>): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const targetEra = newEra ?? (next.era === 'RETIRED' ? 'NFL' : next.era);
  const rawTeamId = newTeamId ?? next.teamId;
  const team = getTeamByIdForEra(rawTeamId, targetEra, next.selectedState);
  const targetTeamId = team.id;

  next.era = targetEra;
  if (targetEra === 'HIGH_SCHOOL' && team.state) {
    next.selectedState = team.state;
  }
  next.seasonNumber += 1;
  next.eraYear = newEra ? 1 : next.eraYear + 1;
  next.player.age += 1;
  next.teamId = targetTeamId;
  next.week = 1;
  next.phase = 'REGULAR_SEASON';
  next.pendingOffers = [];
  next.pendingDilemma = null;
  next.activeObjective = generateCoachObjective({ era: targetEra, week: 1, player: next.player });
  next.lastObjectiveResult = null;
  next.player.condition = 100;
  next.seasonStats = emptyStats();
  next.weeklyTrainingDone = false;
  next.weeklyTrainingRepsUsed = 0;
  next.weeklyMeetingDone = false;

  if (newTeamId || newEra) {
    next.coaches = generateCoaches(targetEra);
    next.roster = generateRoster(targetEra, next.player.position, team);
    // Moving up an era unlocks higher athletic ceilings as your body matures
    if (newEra === 'COLLEGE' || newEra === 'NFL') {
      next.player.maxAttributes = {
        speed: Math.min(10, next.player.maxAttributes.speed + 1),
        strength: Math.min(10, next.player.maxAttributes.strength + 1),
        stamina: Math.min(10, next.player.maxAttributes.stamina + 1),
        skill: 10,
        footballIq: Math.min(10, (next.player.maxAttributes.footballIq ?? 8) + 1),
        clutch: Math.min(10, (next.player.maxAttributes.clutch ?? 8) + 1),
      };
    }
  } else {
    // Realistic offseason teammate development & veteran regression
    next.roster = next.roster.map((tm) => {
      const nextAge = tm.age + 1;
      let nextAttrs = tm.attributes ? { ...tm.attributes } : undefined;
      let nextRating = tm.rating;

      if (nextAttrs && tm.maxAttributes) {
        if (nextAge <= 26) {
          // Young players develop 1-2 bars toward their potential ceiling
          const upgrades = nextAge <= 23 ? 2 : 1;
          for (let u = 0; u < upgrades; u++) {
            const room = (['skill', 'speed', 'strength', 'stamina', 'footballIq', 'clutch'] as const).filter(
              (k) => (nextAttrs![k] ?? 5) < (tm.maxAttributes![k] ?? 8)
            );
            if (room.length > 0) {
              const k = room[Math.floor(Math.random() * room.length)];
              nextAttrs[k] = (nextAttrs[k] ?? 5) + 1;
            }
          }
        } else if (nextAge >= 31) {
          // Aging veterans gradually lose speed & stamina like Retro Bowl
          if (nextAttrs.speed > 2 && Math.random() < 0.65) nextAttrs.speed -= 1;
          if (nextAttrs.stamina > 2 && Math.random() < 0.55) nextAttrs.stamina -= 1;
        }
        nextRating = calculateStarRating(nextAttrs, tm.position);
      }

      return {
        ...tm,
        age: nextAge,
        attributes: nextAttrs,
        rating: nextRating,
        isStar: nextRating >= 3.5,
        morale: Math.max(55, Math.min(92, tm.morale + (nextAge <= 26 ? 6 : 0))),
        condition: 100,
        stats: { yards: 0, tds: 0, tackles: 0 },
      };
    });

    // Enroll signed Recruiting Class commits onto the roster for the new season
    if (Array.isArray(next.committedRecruits) && next.committedRecruits.length > 0) {
      const enrolled: Teammate[] = next.committedRecruits.map((raw: unknown, idx: number) => {
        const r = raw as Record<string, unknown>;
        const attrs = (r.attributes as PlayerAttributes | undefined) ?? {
          speed: 5,
          strength: 5,
          stamina: 6,
          skill: 5,
          footballIq: 5,
          clutch: 5,
        };
        const maxAttrs = (r.maxAttributes as PlayerAttributes | undefined) ?? {
          speed: 8,
          strength: 8,
          stamina: 8,
          skill: 8,
          footballIq: 8,
          clutch: 8,
        };
        const pos = (r.position as Position) || 'WR';
        const rating = Number(r.rating) || calculateStarRating(attrs, pos);
        return {
          id: `signee_${next.seasonNumber}_${idx}_${Date.now()}`,
          name: String(r.name || `Recruit ${idx + 1}`),
          position: pos,
          jersey: Number(r.jersey) || 10 + idx,
          age: targetEra === 'HIGH_SCHOOL' ? 15 : 18,
          rating,
          potential: Number(r.potential) || 4.0,
          attributes: attrs,
          maxAttributes: maxAttrs,
          morale: 92,
          condition: 100,
          faceId: Number(r.faceId) || idx % 12,
          skinTone: String(r.skinTone || '#e0ac69'),
          hairColor: String(r.hairColor || '#18181b'),
          isStar: rating >= 3.5,
          salaryM: 0,
          contractYears: targetEra === 'HIGH_SCHOOL' ? 3 : 4,
          classYear: 'Fr',
          trait: String(r.archetype || 'Incoming Signee'),
          stats: { yards: 0, tds: 0, tackles: 0 },
        };
      });
      next.roster = [...enrolled, ...next.roster].slice(0, 26);
      next.committedRecruits = [];
    }
    next.recruitingBoard = [];
  }

  const { schedule, standings } = generateSchedule(targetEra, targetTeamId, next.selectedState);
  next.schedule = schedule;
  next.totalWeeks = schedule.length;
  next.standings = standings;

  next.newsFeed.unshift({
    id: `ns_${Date.now()}`,
    week: 1,
    headline: `Season ${next.seasonNumber} Kicks Off with ${team.name}`,
    body: `${next.player.firstName} ${next.player.lastName} enters Year ${next.eraYear} (${targetEra.replace('_', ' ')}) rated ${next.player.starRating.toFixed(1)}★.`,
  });

  resetLifeForNewSeason(next);

  return next;
}

/**
 * Repairs any saved career whose unplayed schedule or standings contain cross-era
 * or unresolved team IDs (e.g. a legacy fallback to Buffalo Bills inside a High School career).
 */
export function sanitizeCareerSave(save: CareerSave): CareerSave {
  if (!save || save.era === 'RETIRED') return save;
  const targetEra = save.era;
  const myTeam = getTeamByIdForEra(save.teamId, targetEra, save.selectedState);
  const effectiveState =
    targetEra === 'HIGH_SCHOOL' ? (myTeam.state || save.selectedState) : save.selectedState;

  const scheduleNeedsRepair = (save.schedule || []).some((g) => {
    if (g.played) return false;
    if (!g.opponentId || g.opponentId === myTeam.id || !isKnownTeamId(g.opponentId)) return true;
    return getTeamById(g.opponentId).era !== targetEra;
  });

  const standingsEntries = Object.entries(save.standings || {});
  const standingsNeedRepair =
    standingsEntries.length === 0 ||
    !save.standings?.[myTeam.id] ||
    standingsEntries.some(([id]) => !isKnownTeamId(id) || getTeamById(id).era !== targetEra);

  const stateMismatch =
    targetEra === 'HIGH_SCHOOL' && Boolean(effectiveState) && save.selectedState !== effectiveState;

  const missingNewFields =
    !save.careerMode ||
    !save.cfpPlayoffTeams ||
    !save.customPlaybook ||
    !save.duoChemistry ||
    typeof save.depthChartString !== 'number' ||
    typeof save.coachTrustGrade !== 'number' ||
    typeof save.weeklyActionPoints !== 'number' ||
    !save.life ||
    (save.careerMode === 'COMMISSIONER' &&
      (!save.commissionerConfig || !Array.isArray(save.commissionerFixtures) || save.commissionerFixtures.length === 0));

  if (!scheduleNeedsRepair && !standingsNeedRepair && !stateMismatch && save.teamId === myTeam.id && !missingNewFields) {
    return save;
  }

  const next: CareerSave = JSON.parse(JSON.stringify(save));
  if (!next.careerMode) next.careerMode = 'PLAYER';
  if (!next.cfpPlayoffTeams) next.cfpPlayoffTeams = 12;
  if (!next.customPlaybook) next.customPlaybook = getDefaultCustomPlaybook();
  if (!next.duoChemistry || next.duoChemistry.length === 0) next.duoChemistry = initDuoChemistry(next.roster || []);
  if (typeof next.depthChartString !== 'number') next.depthChartString = 1;
  if (typeof next.coachTrustGrade !== 'number') next.coachTrustGrade = 78;
  if (typeof next.weeklyActionPoints !== 'number') next.weeklyActionPoints = MAX_WEEKLY_ACTION_POINTS;
  if (typeof next.maxWeeklyActionPoints !== 'number') next.maxWeeklyActionPoints = MAX_WEEKLY_ACTION_POINTS;
  if (!next.life) next.life = ensureLifeState(next);
  if (next.careerMode === 'COMMISSIONER') {
    if (!next.commissionerConfig) {
      next.commissionerConfig = createDefaultCommissionerConfig(targetEra);
    }
    if (!Array.isArray(next.commissionerFixtures) || next.commissionerFixtures.length === 0) {
      next.commissionerFixtures = generateCommissionerWeekFixtures(next, next.week || 1);
    } else {
      next.commissionerFixtures = sortCommissionerFixturesByTime(next.commissionerFixtures, targetEra);
    }
  }
  next.teamId = myTeam.id;
  if (effectiveState) {
    next.selectedState = effectiveState;
  }

  // Filter standings strictly to current era teams & guarantee era pool presence
  const cleanStandings: Record<string, StandingsRow> = {};
  for (const [id, row] of Object.entries(next.standings || {})) {
    if (isKnownTeamId(id) && getTeamById(id).era === targetEra) {
      cleanStandings[id] = row;
    }
  }

  const eraPool =
    targetEra === 'HIGH_SCHOOL'
      ? getTeamsForEra('HIGH_SCHOOL', effectiveState).filter((t) => t.era === 'HIGH_SCHOOL')
      : targetEra === 'COLLEGE'
        ? COLLEGE_TEAMS.filter((t) => t.era === 'COLLEGE')
        : NFL_TEAMS.filter((t) => t.era === 'NFL');

  for (const t of [myTeam, ...eraPool]) {
    if (t.era === targetEra && !cleanStandings[t.id]) {
      cleanStandings[t.id] = {
        teamId: t.id,
        wins: 0,
        losses: 0,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
      };
    }
  }

  if (scheduleNeedsRepair) {
    const usedIds = new Set<string>([myTeam.id]);
    for (const g of next.schedule || []) {
      if (g.played && g.opponentId) usedIds.add(g.opponentId);
      else if (g.opponentId && isKnownTeamId(g.opponentId) && getTeamById(g.opponentId).era === targetEra) {
        usedIds.add(g.opponentId);
      }
    }

    const sameSubPool = eraPool.filter((t) => {
      if (t.id === myTeam.id) return false;
      if (targetEra === 'COLLEGE') {
        return (t.subdivision ?? 'FBS') === (myTeam.subdivision ?? 'FBS');
      }
      if (targetEra === 'HIGH_SCHOOL') {
        return t.division === myTeam.division || t.state === effectiveState;
      }
      return true;
    });
    const fallbackPool =
      targetEra === 'HIGH_SCHOOL'
        ? HIGH_SCHOOL_TEAMS.filter((t) => t.era === 'HIGH_SCHOOL' && t.id !== myTeam.id)
        : eraPool.filter((t) => t.id !== myTeam.id);

    const candidateQueue = shuffleArr([...sameSubPool, ...eraPool, ...fallbackPool]);

    next.schedule = (next.schedule || []).map((g) => {
      if (g.played) return g;
      const validExisting =
        Boolean(g.opponentId) &&
        g.opponentId !== myTeam.id &&
        isKnownTeamId(g.opponentId) &&
        getTeamById(g.opponentId).era === targetEra;
      if (validExisting) {
        if (!cleanStandings[g.opponentId]) {
          cleanStandings[g.opponentId] = {
            teamId: g.opponentId,
            wins: 0,
            losses: 0,
            ties: 0,
            pointsFor: 0,
            pointsAgainst: 0,
          };
        }
        return g;
      }
      const replacement =
        candidateQueue.find((c) => c.era === targetEra && c.id !== myTeam.id && !usedIds.has(c.id)) ??
        candidateQueue.find((c) => c.era === targetEra && c.id !== myTeam.id) ??
        eraPool.find((c) => c.id !== myTeam.id);
      if (!replacement) return g;
      usedIds.add(replacement.id);
      if (!cleanStandings[replacement.id]) {
        cleanStandings[replacement.id] = {
          teamId: replacement.id,
          wins: 0,
          losses: 0,
          ties: 0,
          pointsFor: 0,
          pointsAgainst: 0,
        };
      }
      return {
        ...g,
        opponentId: replacement.id,
        weather: getWeatherForTeam(g.isHome ? myTeam : replacement),
      };
    });
  }

  next.standings = cleanStandings;
  return next;
}

export function createDefaultCommissionerConfig(era: CareerEra): CommissionerConfig {
  return {
    injuryRate: 'NORMAL',
    injuryRatePct: 100,
    weatherRate: 'NORMAL',
    capMultiplier: 1.0,
    overtimeMode: era === 'COLLEGE' ? 'COLLEGE' : 'NFL',
    pointSpreadsEnabled: era !== 'HIGH_SCHOOL',
    playoffTeams: era === 'NFL' ? 14 : era === 'COLLEGE' ? 12 : 8,
    playoffReseedEnabled: era === 'NFL',
    playoffByeEnabled: true,
    salaryCapEnabled: true,
    transferPortalEnabled: era === 'COLLEGE',
    scoringBoostPct: 0,
    upsetChaosLevel: 'NORMAL',
    teamStrengthDriftPct: 10,
    frontOfficeInfluencePct: 100,
    draftRounds: 7,
    draftOrderMode: 'WORST_FIRST',
    draftPickTradingEnabled: true,
    draftTalentVariance: 'BALANCED',
    touchbackYardLine: era === 'NFL' ? 30 : 25,
    kickoffFormat: era === 'NFL' ? 'DYNAMIC' : 'CLASSIC',
    extraPointRule: 'STANDARD',
    onFieldRules: {},
    teamChatter: [],
    commishDecisions: [],
    teamOvrOverrides: {},
    lotteryTeamCount: era === 'NFL' ? 14 : era === 'COLLEGE' ? 12 : 8,
    lotteryWeightingMode: 'BALANCED',
    customLotteryWeights: {},
    tradeActivityLevel: 'NORMAL',
    faActivityLevel: 'NORMAL',
    gamesWatchedLive: 0,
    gamesReffed: 0,
    approvalRating: 75,
    aiRuleNotes: [],
    ruleProposals: [],
    rulesLog: [
      {
        id: 'comm_init_rule',
        season: 1,
        week: 1,
        title: 'LEAGUE CHARTER RATIFIED',
        summary: `${era.replace('_', ' ')} ruleset locked for Season 1.`,
      },
    ],
  };
}

export const COMMISH_NETWORKS_BY_ERA: Record<'NFL' | 'COLLEGE' | 'HIGH_SCHOOL', BroadcastNetwork[]> = {
  NFL: ['FOX_NFL', 'CBS', 'NBC_SNF', 'ESPN_MNF', 'PRIME'],
  COLLEGE: ['ESPN', 'ABC', 'FOX_CFB', 'CBS', 'NBC', 'THE_CW'],
  HIGH_SCHOOL: ['NFHS', 'MAXPREPS', 'ESPN'],
};

export interface CommishTimeSlot {
  kickoffTime: string;
  windowLabel: string;
  defaultNetwork: BroadcastNetwork;
  revenueBonus: number;
}

export const COMMISH_TIMESLOTS_BY_ERA: Record<'NFL' | 'COLLEGE' | 'HIGH_SCHOOL', CommishTimeSlot[]> = {
  NFL: [
    { kickoffTime: 'THU 8:15 PM ET', windowLabel: 'TNF PRIME', defaultNetwork: 'PRIME', revenueBonus: 18 },
    { kickoffTime: 'SUN 1:00 PM ET', windowLabel: 'EARLY SLATE', defaultNetwork: 'CBS', revenueBonus: 8 },
    { kickoffTime: 'SUN 4:25 PM ET', windowLabel: 'GAME OF WK', defaultNetwork: 'FOX_NFL', revenueBonus: 16 },
    { kickoffTime: 'SUN 8:20 PM ET', windowLabel: 'SNF', defaultNetwork: 'NBC_SNF', revenueBonus: 22 },
    { kickoffTime: 'MON 8:15 PM ET', windowLabel: 'MNF', defaultNetwork: 'ESPN_MNF', revenueBonus: 20 },
  ],
  COLLEGE: [
    { kickoffTime: 'FRI 8:00 PM ET', windowLabel: 'FRIDAY NIGHT', defaultNetwork: 'FOX_CFB', revenueBonus: 8 },
    { kickoffTime: 'SAT 12:00 PM ET', windowLabel: 'BIG NOON', defaultNetwork: 'FOX_CFB', revenueBonus: 12 },
    { kickoffTime: 'SAT 3:30 PM ET', windowLabel: 'AFTERNOON', defaultNetwork: 'CBS', revenueBonus: 14 },
    { kickoffTime: 'SAT 7:30 PM ET', windowLabel: 'PRIMETIME', defaultNetwork: 'ABC', revenueBonus: 18 },
    { kickoffTime: 'SAT 10:30 PM ET', windowLabel: 'LATE NIGHT', defaultNetwork: 'ESPN', revenueBonus: 9 },
  ],
  HIGH_SCHOOL: [
    { kickoffTime: 'THU 7:00 PM', windowLabel: 'THU SHOWCASE', defaultNetwork: 'ESPN', revenueBonus: 1.5 },
    { kickoffTime: 'FRI 7:00 PM', windowLabel: 'FRI NIGHT LIGHTS', defaultNetwork: 'NFHS', revenueBonus: 0.8 },
    { kickoffTime: 'FRI 7:30 PM', windowLabel: 'RIVALRY GAME', defaultNetwork: 'MAXPREPS', revenueBonus: 1.0 },
    { kickoffTime: 'SAT 1:00 PM', windowLabel: 'SATURDAY MATINEE', defaultNetwork: 'NFHS', revenueBonus: 0.6 },
  ],
};

const NETWORK_BASE_DEAL_M: Partial<Record<BroadcastNetwork, number>> = {
  FOX_NFL: 2400,
  CBS: 2100,
  NBC_SNF: 2000,
  ESPN_MNF: 2700,
  PRIME: 1100,
  ESPN: 950,
  ABC: 850,
  FOX_CFB: 650,
  NBC: 500,
  THE_CW: 180,
  NFHS: 22,
  MAXPREPS: 15,
};

export function formatNetworkLabel(net?: BroadcastNetwork): string {
  if (!net || net === 'AUTO') return 'TV';
  return net.replace(/_/g, ' ');
}

export function getCommissionerNetworksForEra(era: CareerEra): BroadcastNetwork[] {
  const key = era === 'RETIRED' ? 'NFL' : era;
  return COMMISH_NETWORKS_BY_ERA[key];
}

export function sanitizeCommissionerFixtureNetwork(
  net: BroadcastNetwork | undefined,
  era: CareerEra,
  idx = 0
): BroadcastNetwork {
  const allowed = getCommissionerNetworksForEra(era);
  if (net && allowed.includes(net)) return net;
  return allowed[idx % allowed.length];
}

export function getCommissionerActiveTvPartners(save: CareerSave): BroadcastNetwork[] {
  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const allowed = COMMISH_NETWORKS_BY_ERA[era];
  const saved = (save.commissionerConfig?.tvPartners ?? []).filter((n) => allowed.includes(n));
  return saved.length > 0 ? saved : allowed;
}

export function calcCommissionerMediaDealM(save: CareerSave): number {
  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const partners = getCommissionerActiveTvPartners(save);
  const mult = save.commissionerConfig?.tvDealMultiplier ?? 1;
  const raw = partners.reduce((sum, n) => {
    const base = NETWORK_BASE_DEAL_M[n] ?? 100;
    const scaled = era === 'HIGH_SCHOOL' ? base * 0.05 : era === 'COLLEGE' && n === 'CBS' ? base * 0.35 : era === 'COLLEGE' && n === 'NBC' ? base * 0.25 : base;
    return sum + scaled;
  }, 0);
  const chaosBoost = save.commissionerConfig?.upsetChaosLevel === 'CHAOS' ? 1.08 : 1;
  return Math.round(raw * mult * chaosBoost);
}

export function getCommissionerSlotForNetwork(
  era: CareerEra,
  net: BroadcastNetwork
): CommishTimeSlot {
  const key = era === 'RETIRED' ? 'NFL' : era;
  const slots = COMMISH_TIMESLOTS_BY_ERA[key];
  const exact = slots.find((s) => s.defaultNetwork === net);
  if (exact) return exact;
  return slots[0];
}

export function getKickoffSortOrder(
  kickoffTime: string | undefined,
  era: CareerEra
): number {
  const key = era === 'RETIRED' ? 'NFL' : era;
  const slots = COMMISH_TIMESLOTS_BY_ERA[key];
  const raw = (kickoffTime || '').trim().toUpperCase();
  const slotIdx = slots.findIndex((s) => s.kickoffTime.toUpperCase() === raw);
  const dayOrder: Record<string, number> = {
    THU: 0,
    FRI: 1,
    SAT: 2,
    SUN: 3,
    MON: 4,
    TUE: 5,
    WED: 6,
  };
  let dayIdx = 3;
  for (const d of Object.keys(dayOrder)) {
    if (raw.startsWith(d)) {
      dayIdx = dayOrder[d];
      break;
    }
  }
  const timeMatch = raw.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/);
  let minutes = slotIdx >= 0 ? 720 + slotIdx * 120 : 780;
  if (timeMatch) {
    let hr = Number(timeMatch[1]) % 12;
    const min = Number(timeMatch[2]) || 0;
    const ap = timeMatch[3];
    if (ap === 'PM') hr += 12;
    else if (!ap && hr < 8) hr += 12;
    minutes = hr * 60 + min;
  }
  return dayIdx * 1440 + minutes;
}

export function sortCommissionerFixturesByTime(
  fixtures: CommissionerFixture[],
  era: CareerEra
): CommissionerFixture[] {
  const key = era === 'RETIRED' ? 'NFL' : era;
  return [...fixtures].sort((a, b) => {
    const aNet = sanitizeCommissionerFixtureNetwork(a.network, key);
    const bNet = sanitizeCommissionerFixtureNetwork(b.network, key);
    const aTime = a.kickoffTime ?? getCommissionerSlotForNetwork(key, aNet).kickoffTime;
    const bTime = b.kickoffTime ?? getCommissionerSlotForNetwork(key, bNet).kickoffTime;
    const diff = getKickoffSortOrder(aTime, key) - getKickoffSortOrder(bTime, key);
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

export function updateCommissionerFixtureSchedule(
  save: CareerSave,
  fixtureId: string,
  network: BroadcastNetwork,
  kickoffTime: string,
  windowLabel?: string
): CareerSave {
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const safeNet = sanitizeCommissionerFixtureNetwork(network, targetEra);
  const nextFixtures = (save.commissionerFixtures ?? []).map((f) =>
    f.id === fixtureId
      ? { ...f, network: safeNet, kickoffTime, windowLabel: windowLabel ?? f.windowLabel }
      : f
  );
  return {
    ...save,
    commissionerFixtures: sortCommissionerFixturesByTime(nextFixtures, targetEra),
    updatedAt: Date.now(),
  };
}

export function toggleCommissionerTvPartner(
  save: CareerSave,
  partner: BroadcastNetwork
): CareerSave {
  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const allowed = COMMISH_NETWORKS_BY_ERA[era];
  if (!allowed.includes(partner)) return save;
  const current = getCommissionerActiveTvPartners(save);
  const has = current.includes(partner);
  // Always keep at least 1 TV partner active
  if (has && current.length <= 1) return save;
  const nextPartners = has ? current.filter((p) => p !== partner) : [...current, partner];
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const previewSave: CareerSave = {
    ...save,
    commissionerConfig: { ...cfg, tvPartners: nextPartners },
  };
  const newAnnualM = calcCommissionerMediaDealM(previewSave);
  return updateCommissionerRules(save, {
    configPatch: { tvPartners: nextPartners },
    ruleTitle: `TV DEAL: ${has ? 'DROPPED' : 'SIGNED'} ${formatNetworkLabel(partner)}`,
    ruleSummary: `League media rights package is now $${newAnnualM.toLocaleString()}M/yr across ${nextPartners.length} partner(s).`,
  });
}

export function generateCommissionerWeekFixtures(
  save: CareerSave,
  weekNum: number
): CommissionerFixture[] {
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const pool =
    targetEra === 'HIGH_SCHOOL'
      ? getTeamsForEra('HIGH_SCHOOL', save.selectedState)
      : targetEra === 'COLLEGE'
        ? COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === 'FBS')
        : NFL_TEAMS;

  const unique = shuffleArr(pool.length >= 4 ? pool : getTeamsForEra(targetEra, save.selectedState));
  // Guarantee featured anchor team shows up in top marquee matchup if available
  const anchorIdx = unique.findIndex((t) => t.id === save.teamId);
  if (anchorIdx > 1) {
    const tmp = unique[1];
    unique[1] = unique[anchorIdx];
    unique[anchorIdx] = tmp;
  }

  const activePartners = getCommissionerActiveTvPartners(save);
  const slots = COMMISH_TIMESLOTS_BY_ERA[targetEra];
  const maxMatches = Math.min(16, Math.floor(unique.length / 2));
  const fixtures: CommissionerFixture[] = [];
  for (let i = 0; i < maxMatches; i++) {
    const a = unique[i * 2];
    const b = unique[i * 2 + 1];
    if (!a || !b || a.id === b.id) continue;
    // Give marquee slots to top 4 matchups, always keeping TV partner & time matched
    const baseSlot =
      targetEra === 'NFL'
        ? i === 0
          ? slots[3] // SNF (NBC SNF)
          : i === 1
            ? slots[4] // MNF (ESPN MNF)
            : i === 2
              ? slots[0] // TNF Prime (PRIME)
              : i === 3
                ? slots[2] // 4:25 Game of the Week (FOX NFL)
                : i % 3 === 0
                  ? slots[2]
                  : slots[1] // 1:00 Early (CBS)
        : slots[(weekNum + i) % slots.length];
    const matchedSlot = activePartners.includes(baseSlot.defaultNetwork)
      ? baseSlot
      : getCommissionerSlotForNetwork(
          targetEra,
          activePartners[(weekNum + i) % activePartners.length]
        );
    const net = matchedSlot.defaultNetwork;
    fixtures.push({
      id: `cfix_s${save.seasonNumber}_w${weekNum}_${i}`,
      week: weekNum,
      awayTeamId: a.id,
      homeTeamId: b.id,
      played: false,
      network: net,
      kickoffTime: matchedSlot.kickoffTime,
      windowLabel: matchedSlot.windowLabel,
    });
  }
  return sortCommissionerFixturesByTime(fixtures, targetEra);
}

function applyStandingsOutcome(
  standings: Record<string, StandingsRow>,
  awayId: string,
  homeId: string,
  awayPts: number,
  homePts: number
): Record<string, StandingsRow> {
  const next = { ...standings };
  const aRow = safeStandingsRow(next, awayId);
  const hRow = safeStandingsRow(next, homeId);
  aRow.pointsFor += awayPts;
  aRow.pointsAgainst += homePts;
  hRow.pointsFor += homePts;
  hRow.pointsAgainst += awayPts;
  aRow.opponentsPlayed?.push(homeId);
  hRow.opponentsPlayed?.push(awayId);
  if (awayPts > homePts) {
    aRow.wins += 1;
    hRow.losses += 1;
    aRow.opponentsBeaten?.push(homeId);
    hRow.opponentsLostTo?.push(awayId);
  } else if (homePts > awayPts) {
    hRow.wins += 1;
    aRow.losses += 1;
    hRow.opponentsBeaten?.push(awayId);
    aRow.opponentsLostTo?.push(homeId);
  } else {
    aRow.ties += 1;
    hRow.ties += 1;
  }
  next[awayId] = aRow;
  next[homeId] = hRow;
  return next;
}

const COMMISH_FALLBACK_FIRST = [
  'Marcus', 'Jalen', 'Devon', 'Trevon', 'Caleb', 'Tyson', 'Bryce', 'Kobe',
  'Jaylen', 'Malik', 'Xavier', 'Colton', 'Hunter', 'Landon', 'Carter', 'Noah',
];
const COMMISH_FALLBACK_LAST = [
  'Brooks', 'Carter', 'Hayes', 'Mitchell', 'Walker', 'Bennett', 'Price', 'Foster',
  'Sanders', 'Coleman', 'Howard', 'Jenkins', 'Wright', 'Bell', 'Turner', 'Ward',
];

const COMMISH_INJURY_LABELS = [
  'HAMSTRING',
  'ANKLE SPRAIN',
  'CONCUSSION',
  'SHOULDER',
  'RIBS',
  'CALF STRAIN',
  'KNEE SPRAIN',
  'GROIN',
  'FOOT SPRAIN',
];
const COMMISH_SEVERE_INJURY_LABELS = ['TORN ACL', 'BROKEN COLLARBONE', 'HIGH ANKLE', 'TORN PECTORAL', 'ACHILLES'];

export function normalizeRosterPos(pos: string): string {
  const p = (pos || '').toUpperCase();
  if (p === 'CB' || p === 'S' || p === 'FS' || p === 'SS') return 'DB';
  if (p === 'EDGE' || p === 'DT' || p === 'DE' || p === 'NT') return 'DL';
  if (p === 'MLB' || p === 'OLB' || p === 'ILB') return 'LB';
  if (p === 'OT' || p === 'OG' || p === 'C' || p === 'LT' || p === 'RT' || p === 'LG' || p === 'RG') return 'OL';
  return p || 'WR';
}

const ROSTER_POS_ORDER = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P'];

export function sortTeamRosterDepthChart(list: CommissionerRosterPlayer[]): CommissionerRosterPlayer[] {
  return [...list].sort((a, b) => {
    const ia = ROSTER_POS_ORDER.indexOf(normalizeRosterPos(a.position));
    const ib = ROSTER_POS_ORDER.indexOf(normalizeRosterPos(b.position));
    if (ia !== ib) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    // Healthy players first on depth chart, then highest star rating
    const injA = (a.injuredWeeks ?? 0) > 0 ? 1 : 0;
    const injB = (b.injuredWeeks ?? 0) > 0 ? 1 : 0;
    if (injA !== injB) return injA - injB;
    return b.rating - a.rating;
  });
}

function hydrateTeamRosterFromSource(team: LeagueTeam): CommissionerRosterPlayer[] {
  const real = (REAL_ROSTERS_BY_TEAM[team.id] ?? []).filter(
    (p) => p && p.f && p.l && p.f !== 'TBD' && p.l !== 'TBD'
  );
  if (real.length > 0) {
    const list: CommissionerRosterPlayer[] = real.map((p, idx) => {
      const pos = normalizeRosterPos(p.p);
      const fullName = `${p.f} ${p.l}`;
      const age = p.a && p.a >= 18 ? p.a : team.era === 'COLLEGE' ? 19 + (idx % 4) : 24 + (idx % 7);
      const rating = Math.round(Math.max(1.0, Math.min(5.0, p.r || 3)) * 10) / 10;
      const potential = Math.round(Math.max(rating, Math.min(5.0, p.pr || rating)) * 10) / 10;
      return {
        id: `cpstat_${team.id}_${pos}_${fullName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`,
        name: fullName,
        position: pos,
        jersey: p.j || ((idx * 7 + 3) % 95) + 1,
        rating,
        potential,
        age,
        yearsPro: Math.max(0, age - 22),
      };
    });
    return sortTeamRosterDepthChart(list);
  }
  const slots = ['QB', 'QB', 'RB', 'RB', 'WR', 'WR', 'WR', 'TE', 'OL', 'OL', 'DL', 'DL', 'LB', 'LB', 'DB', 'DB', 'K'];
  const baseStr = Math.max(2, Math.min(4.5, (team.offense + team.defense) / 4));
  const seedBase = team.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
  const generated = slots.map((pos, idx) => {
    const isStarter = idx === slots.indexOf(pos);
    const seed = seedBase + idx * 13;
    const f = COMMISH_FALLBACK_FIRST[seed % COMMISH_FALLBACK_FIRST.length];
    const l = COMMISH_FALLBACK_LAST[(seed * 3 + idx * 7) % COMMISH_FALLBACK_LAST.length];
    const rating = Math.round(Math.max(1.5, Math.min(4.8, baseStr + (isStarter ? 0.2 : -0.8))) * 10) / 10;
    return {
      id: `cpstat_${team.id}_${pos}_${idx}`,
      name: `${f} ${l}`,
      position: pos,
      jersey: ((idx * 9 + 4) % 95) + 1,
      rating,
      potential: Math.min(5.0, Math.round((rating + 0.3) * 10) / 10),
      age: team.era === 'COLLEGE' ? 19 + (idx % 4) : 23 + (idx % 8),
      yearsPro: Math.max(0, idx % 6),
    };
  });
  return sortTeamRosterDepthChart(generated);
}

export function ensureCommissionerRosters(
  save: CareerSave
): Record<string, CommissionerRosterPlayer[]> {
  const existing = save.commissionerConfig?.rosters ?? {};
  const pool = getCommissionerPool(save);
  const rosters: Record<string, CommissionerRosterPlayer[]> = { ...existing };
  for (const team of pool) {
    if (!rosters[team.id] || rosters[team.id].length === 0) {
      rosters[team.id] = hydrateTeamRosterFromSource(team);
    }
  }
  return rosters;
}

function getEffectiveInjuryRatePct(cfg: CommissionerConfig): number {
  if (typeof cfg.injuryRatePct === 'number' && Number.isFinite(cfg.injuryRatePct)) {
    return Math.max(0, Math.min(200, Math.round(cfg.injuryRatePct)));
  }
  return cfg.injuryRate === 'LOW' ? 50 : cfg.injuryRate === 'HIGH' ? 165 : 100;
}

function processCommissionerWeeklyInjuries(
  save: CareerSave,
  rosters: Record<string, CommissionerRosterPlayer[]>,
  cfg: CommissionerConfig
): {
  rosters: Record<string, CommissionerRosterPlayer[]>;
  newEvents: CommissionerInjuryEvent[];
} {
  const nextRosters: Record<string, CommissionerRosterPlayer[]> = {};
  const newEvents: CommissionerInjuryEvent[] = [];
  const ratePct = getEffectiveInjuryRatePct(cfg);
  const rateMult = ratePct / 100;
  // Realistic default (100%): ~21% chance per team per week of 1 player getting hurt
  // (~3.5 injuries per team over 17 weeks, ~8-11 players currently sidelined league-wide)
  const weeklyTeamProb = Math.min(0.75, 0.21 * rateMult);

  for (const [teamId, players] of Object.entries(rosters)) {
    const healed = players.map((p) => {
      const rem = p.injuredWeeks ?? 0;
      if (rem <= 0) return p;
      const nextRem = rem - 1;
      return nextRem <= 0
        ? { ...p, injuredWeeks: 0, injuryLabel: undefined }
        : { ...p, injuredWeeks: nextRem };
    });

    if (ratePct > 0 && Math.random() < weeklyTeamProb) {
      const eligible = healed.filter((p) => (p.injuredWeeks ?? 0) <= 0 && p.position !== 'P' && p.position !== 'K');
      if (eligible.length > 0) {
        // Weight slightly toward starters (higher rating) since they take more snaps
        const totalW = eligible.reduce((s, p) => s + (p.rating * p.rating), 0);
        let roll = Math.random() * totalW;
        let victim = eligible[0];
        for (const cand of eligible) {
          roll -= cand.rating * cand.rating;
          if (roll <= 0) {
            victim = cand;
            break;
          }
        }
        const severeRoll = Math.random();
        const isSevere = severeRoll < 0.1;
        const isModerate = !isSevere && severeRoll < 0.34;
        const weeksOut = isSevere
          ? 7 + Math.floor(Math.random() * 6)
          : isModerate
            ? 3 + Math.floor(Math.random() * 3)
            : 1 + Math.floor(Math.random() * 2);
        const label = isSevere
          ? COMMISH_SEVERE_INJURY_LABELS[Math.floor(Math.random() * COMMISH_SEVERE_INJURY_LABELS.length)]
          : COMMISH_INJURY_LABELS[Math.floor(Math.random() * COMMISH_INJURY_LABELS.length)];
        const vIdx = healed.findIndex((p) => p.id === victim.id);
        if (vIdx >= 0) {
          healed[vIdx] = { ...healed[vIdx], injuredWeeks: weeksOut, injuryLabel: label };
          const backup = healed
            .filter((p) => p.id !== victim.id && p.position === victim.position && (p.injuredWeeks ?? 0) <= 0)
            .sort((a, b) => b.rating - a.rating)[0];
          newEvents.push({
            id: `inj_s${save.seasonNumber}_w${save.week}_${teamId}_${victim.id}_${Math.random().toString(36).slice(2, 5)}`,
            week: save.week,
            season: save.seasonNumber,
            teamId,
            playerName: victim.name,
            position: victim.position,
            injuryLabel: label,
            weeksOut,
            backupName: backup?.name,
          });
        }
      }
    }

    nextRosters[teamId] = sortTeamRosterDepthChart(healed);
  }

  return { rosters: nextRosters, newEvents };
}

function getCommishRosterSlots(
  team: LeagueTeam,
  roster?: CommissionerRosterPlayer[]
): Array<{ id: string; name: string; pos: string; rating: number }> {
  const source: CommissionerRosterPlayer[] =
    roster && roster.length > 0 ? roster : hydrateTeamRosterFromSource(team);
  const used = new Set<string>();
  const pick = (pos: string, fallbackIdx: number): { id: string; name: string; pos: string; rating: number } => {
    const norm = normalizeRosterPos(pos);
    const matching = source.filter(
      (p) => normalizeRosterPos(p.position) === norm && !used.has(p.id)
    );
    // Prefer healthy highest-rated starter; if all at position are injured, still pick highest-rated
    const healthy = matching.filter((p) => (p.injuredWeeks ?? 0) <= 0).sort((a, b) => b.rating - a.rating);
    const found = healthy[0] ?? [...matching].sort((a, b) => b.rating - a.rating)[0];
    if (found) {
      used.add(found.id);
      return {
        id: found.id,
        name: found.name,
        pos: norm,
        rating: Math.max(1.2, Math.min(5, found.rating || 3)),
      };
    }
    const seed = team.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0) + fallbackIdx * 13;
    const f = COMMISH_FALLBACK_FIRST[seed % COMMISH_FALLBACK_FIRST.length];
    const l = COMMISH_FALLBACK_LAST[(seed * 3 + fallbackIdx * 7) % COMMISH_FALLBACK_LAST.length];
    const fullName = `${f} ${l}`;
    return {
      id: `cpstat_${team.id}_${norm}_${fallbackIdx}`,
      name: fullName,
      pos: norm,
      rating: Math.max(2, Math.min(4.5, ((team.offense + team.defense) / 4) - (fallbackIdx % 2) * 0.4)),
    };
  };

  return [
    pick('QB', 1),
    pick('RB', 2),
    pick('WR', 3),
    pick('WR', 4),
    pick('TE', 5),
    pick('DL', 6),
    pick('LB', 7),
    pick('DB', 8),
  ];
}

function splitScoreIntoQuarters(total: number): [number, number, number, number] {
  const q: [number, number, number, number] = [0, 0, 0, 0];
  let rem = Math.max(0, total);
  const scoringPlays: number[] = [];
  while (rem >= 7) {
    const play = rem >= 10 && Math.random() < 0.72 ? 7 : Math.random() < 0.65 ? 7 : 3;
    if (play <= rem) {
      scoringPlays.push(play);
      rem -= play;
    } else break;
  }
  while (rem >= 3) {
    scoringPlays.push(3);
    rem -= 3;
  }
  if (rem > 0) {
    if (scoringPlays.length > 0) scoringPlays[0] += rem;
    else scoringPlays.push(rem);
  }
  for (const pts of scoringPlays) {
    const qi = Math.floor(Math.random() * 4);
    q[qi] += pts;
  }
  return q;
}

function buildTeamBoxLines(
  team: LeagueTeam,
  pts: number,
  oppPts: number,
  scoringBoostPct: number,
  onFieldRules?: CommissionerOnFieldRules,
  strategy?: CommissionerTeamStrategy,
  roster?: CommissionerRosterPlayer[]
): {
  players: CommissionerPlayerBoxLine[];
  totalYds: number;
  turnovers: number;
  tds: Array<{ label: string; kind: 'PASS' | 'RUSH' }>;
} {
  const slots = getCommishRosterSlots(team, roster);
  const qb = slots[0];
  const rb = slots[1];
  const wr1 = slots[2];
  const wr2 = slots[3];
  const te = slots[4];
  const dl = slots[5];
  const lb = slots[6];
  const db = slots[7];

  const boostMult = 1 + scoringBoostPct / 150;
  const tdDiv = onFieldRules?.pointsPerTd ? Math.max(4, onFieldRules.pointsPerTd) : 7;
  const totalTds = Math.floor(pts / tdDiv);

  const playBan = onFieldRules?.playStyleBan ?? null;
  const stance = strategy?.stance ?? 'BALANCED';
  const passBias =
    playBan === 'NO_PASS'
      ? 0
      : playBan === 'NO_RUSH'
        ? 1
        : stance === 'PASS_HEAVY' || stance === 'TEMPO_SPREAD'
          ? 0.72
          : stance === 'RUN_HEAVY'
            ? 0.36
            : stance === 'AGGRESSIVE_4TH'
              ? 0.62
              : stance === 'DEFENSE_FIRST'
                ? 0.46
                : 0.52 + Math.random() * 0.25;

  const passTds =
    playBan === 'NO_PASS'
      ? 0
      : playBan === 'NO_RUSH'
        ? totalTds
        : Math.max(0, Math.min(totalTds, Math.round(totalTds * passBias)));
  const rushTds = playBan === 'NO_RUSH' ? 0 : Math.max(0, totalTds - passTds);

  const passScale =
    playBan === 'NO_PASS'
      ? 0
      : playBan === 'NO_RUSH'
        ? 1.24
        : stance === 'PASS_HEAVY' || stance === 'TEMPO_SPREAD'
          ? 1.12
          : stance === 'RUN_HEAVY'
            ? 0.82
            : 1;
  const rushScale =
    playBan === 'NO_RUSH'
      ? 0
      : playBan === 'NO_PASS'
        ? 1.65
        : stance === 'RUN_HEAVY'
          ? 1.24
          : stance === 'PASS_HEAVY'
            ? 0.84
            : 1;
  const offStratMult = 1 + (strategy?.offAdj ?? 0) * 0.025;
  const defStratMult = 1 + (strategy?.defAdj ?? 0) * 0.06;

  // Realistic NFL/College per-game calibration (avg QB ~3,400–3,800 yds/season, elite ~4,500–5,200 yds)
  const passYds =
    playBan === 'NO_PASS'
      ? 0
      : Math.max(
          75,
          Math.round((82 + qb.rating * 18 + pts * 3.1 + (Math.random() - 0.45) * 76) * boostMult * passScale * offStratMult)
        );
  const passAtt =
    playBan === 'NO_PASS'
      ? 0
      : Math.max(16, Math.round((16 + passYds / 16.5 + (Math.random() - 0.5) * 6) * (playBan === 'NO_RUSH' ? 1.15 : 1)));
  const passComp =
    playBan === 'NO_PASS'
      ? 0
      : Math.min(passAtt, Math.max(8, Math.round(passAtt * (0.56 + qb.rating * 0.025 + (Math.random() - 0.5) * 0.07))));
  const noTo = Boolean(onFieldRules?.noTurnovers);
  const aggroIntBump = stance === 'AGGRESSIVE_4TH' ? 0.1 : 0;
  const passInt =
    noTo || playBan === 'NO_PASS'
      ? 0
      : Math.random() < (oppPts > pts ? 0.52 : 0.26) + aggroIntBump
        ? Math.random() < 0.2
          ? 2
          : 1
        : 0;

  // Realistic rushing calibration (avg RB ~1,100–1,350 yds/season, elite ~1,550–1,950 yds)
  const rushYds =
    playBan === 'NO_RUSH'
      ? 0
      : Math.max(
          30,
          Math.round((36 + rb.rating * 10 + pts * 1.1 + (Math.random() - 0.45) * 42) * boostMult * rushScale * offStratMult)
        );
  const rushAtt = playBan === 'NO_RUSH' ? 0 : Math.max(8, Math.round(6 + rushYds / 8.5));
  const qbRushYds = playBan === 'NO_RUSH' ? 0 : Math.round(Math.random() * (playBan === 'NO_PASS' ? 32 : 20));
  const rbRushYds = playBan === 'NO_RUSH' ? 0 : Math.max(18, rushYds - qbRushYds);

  const wr1Share = 0.38 + Math.random() * 0.14;
  const wr2Share = 0.24 + Math.random() * 0.1;
  const teShare = Math.max(0.12, 1 - wr1Share - wr2Share - 0.1);

  const wr1Yds = playBan === 'NO_PASS' ? 0 : Math.round(passYds * wr1Share);
  const wr2Yds = playBan === 'NO_PASS' ? 0 : Math.round(passYds * wr2Share);
  const teYds = playBan === 'NO_PASS' ? 0 : Math.round(passYds * teShare);
  const wr1Rec = playBan === 'NO_PASS' ? 0 : Math.max(2, Math.round(passComp * wr1Share));
  const wr2Rec = playBan === 'NO_PASS' ? 0 : Math.max(1, Math.round(passComp * wr2Share));
  const teRec = playBan === 'NO_PASS' ? 0 : Math.max(1, Math.round(passComp * teShare));

  const wr1Td = passTds > 0 ? Math.min(passTds, Math.ceil(passTds * 0.5)) : 0;
  const remTdAfterWr1 = Math.max(0, passTds - wr1Td);
  const wr2Td = remTdAfterWr1 > 0 && Math.random() < 0.6 ? 1 : 0;
  const teTd = Math.max(0, remTdAfterWr1 - wr2Td);

  const tds: Array<{ label: string; kind: 'PASS' | 'RUSH' }> = [];
  for (let i = 0; i < passTds; i++) {
    const tgt = i < wr1Td ? wr1 : i < wr1Td + wr2Td ? wr2 : te;
    const dist = 6 + Math.floor(Math.random() * 38);
    tds.push({ label: `${team.shortName} TD — ${qb.name} ${dist} yd pass to ${tgt.name}`, kind: 'PASS' });
  }
  for (let i = 0; i < rushTds; i++) {
    const runner = i === 0 ? rb : Math.random() < 0.2 ? qb : rb;
    const dist = 2 + Math.floor(Math.random() * 24);
    tds.push({ label: `${team.shortName} TD — ${runner.name} ${dist} yd rush`, kind: 'RUSH' });
  }

  const noSacks = Boolean(onFieldRules?.noSacks);
  const sackMult = noSacks ? 0 : stance === 'DEFENSE_FIRST' ? 1.45 : defStratMult;

  const players: CommissionerPlayerBoxLine[] = [
    {
      id: qb.id,
      name: qb.name,
      position: 'QB',
      passComp,
      passAtt,
      passYds,
      passTd: passTds,
      passInt,
      rushAtt: playBan === 'NO_RUSH' ? 0 : Math.max(1, Math.round(Math.random() * 5)),
      rushYds: qbRushYds,
      rushTd: 0,
    },
    {
      id: rb.id,
      name: rb.name,
      position: 'RB',
      rushAtt,
      rushYds: rbRushYds,
      rushTd: rushTds,
      rec: playBan === 'NO_PASS' ? 0 : Math.max(0, passComp - wr1Rec - wr2Rec - teRec),
      recYds: playBan === 'NO_PASS' ? 0 : Math.max(0, passYds - wr1Yds - wr2Yds - teYds),
      recTd: 0,
    },
    {
      id: wr1.id,
      name: wr1.name,
      position: 'WR',
      rec: wr1Rec,
      recYds: wr1Yds,
      recTd: wr1Td,
    },
    {
      id: wr2.id,
      name: wr2.name,
      position: 'WR',
      rec: wr2Rec,
      recYds: wr2Yds,
      recTd: wr2Td,
    },
    {
      id: te.id,
      name: te.name,
      position: 'TE',
      rec: teRec,
      recYds: teYds,
      recTd: teTd,
    },
    {
      id: dl.id,
      name: dl.name,
      position: 'DL',
      tackles: Math.max(1, Math.round((3 + Math.floor(Math.random() * 5)) * defStratMult)),
      sacks: noSacks ? 0 : Math.random() < 0.55 * sackMult ? (Math.random() < 0.25 ? 2 : 1) : 0,
    },
    {
      id: lb.id,
      name: lb.name,
      position: 'LB',
      tackles: Math.max(2, Math.round((5 + Math.floor(Math.random() * 7)) * defStratMult)),
      sacks: noSacks ? 0 : Math.random() < 0.35 * sackMult ? 1 : 0,
    },
    {
      id: db.id,
      name: db.name,
      position: 'DB',
      tackles: Math.max(1, Math.round((3 + Math.floor(Math.random() * 5)) * defStratMult)),
      defInt: noTo ? 0 : Math.random() < (stance === 'DEFENSE_FIRST' ? 0.38 : 0.28) ? 1 : 0,
    },
  ];

  return {
    players,
    totalYds: passYds + rushYds,
    turnovers: noTo ? 0 : passInt + (Math.random() < 0.25 ? 1 : 0),
    tds,
  };
}

export function generateCommissionerBoxScore(
  awayTeam: LeagueTeam,
  homeTeam: LeagueTeam,
  awayPts: number,
  homePts: number,
  scoringBoostPct = 0,
  overrides?: {
    away?: { offense: number; defense: number };
    home?: { offense: number; defense: number };
  },
  opts?: {
    onFieldRules?: CommissionerOnFieldRules;
    awayStrategy?: CommissionerTeamStrategy;
    homeStrategy?: CommissionerTeamStrategy;
    awayRoster?: CommissionerRosterPlayer[];
    homeRoster?: CommissionerRosterPlayer[];
  }
): CommissionerGameBoxScore {
  const effAway = overrides?.away
    ? { ...awayTeam, offense: overrides.away.offense, defense: overrides.away.defense }
    : awayTeam;
  const effHome = overrides?.home
    ? { ...homeTeam, offense: overrides.home.offense, defense: overrides.home.defense }
    : homeTeam;
  const awayBox = buildTeamBoxLines(effAway, awayPts, homePts, scoringBoostPct, opts?.onFieldRules, opts?.awayStrategy, opts?.awayRoster);
  const homeBox = buildTeamBoxLines(effHome, homePts, awayPts, scoringBoostPct, opts?.onFieldRules, opts?.homeStrategy, opts?.homeRoster);
  const awayQ = splitScoreIntoQuarters(awayPts);
  const homeQ = splitScoreIntoQuarters(homePts);

  const winIsHome = homePts >= awayPts;
  const winTeam = winIsHome ? homeTeam : awayTeam;
  const winPlayers = winIsHome ? homeBox.players : awayBox.players;
  const winQb = winPlayers[0];
  const winRb = winPlayers[1];
  const winWr = winPlayers[2];
  const qbScore = (winQb.passYds || 0) * 0.08 + (winQb.passTd || 0) * 6;
  const rbScore = (winRb.rushYds || 0) * 0.14 + (winRb.rushTd || 0) * 6;
  const wrScore = (winWr.recYds || 0) * 0.15 + (winWr.recTd || 0) * 6;

  let mvpName = winQb.name;
  let mvpLine = `${winQb.passComp}/${winQb.passAtt}, ${winQb.passYds} YDS, ${winQb.passTd} TD`;
  if (rbScore > qbScore && rbScore >= wrScore) {
    mvpName = winRb.name;
    mvpLine = `${winRb.rushAtt} CAR, ${winRb.rushYds} YDS, ${winRb.rushTd} TD`;
  } else if (wrScore > qbScore && wrScore > rbScore) {
    mvpName = winWr.name;
    mvpLine = `${winWr.rec} REC, ${winWr.recYds} YDS, ${winWr.recTd} TD`;
  }

  const scoringLog = [...awayBox.tds, ...homeBox.tds].slice(0, 10).map((t, i) => `Q${Math.min(4, Math.floor(i / 2) + 1)} · ${t.label}`);
  if (scoringLog.length === 0) {
    scoringLog.push(`Defensive battle — field goals decided ${awayTeam.shortName} vs ${homeTeam.shortName}.`);
  }

  return {
    awayQuarters: awayQ,
    homeQuarters: homeQ,
    awayTotalYds: awayBox.totalYds,
    homeTotalYds: homeBox.totalYds,
    awayTurnovers: awayBox.turnovers,
    homeTurnovers: homeBox.turnovers,
    awayPlayers: awayBox.players,
    homePlayers: homeBox.players,
    mvpName,
    mvpTeamId: winTeam.id,
    mvpLine,
    scoringLog,
  };
}

function accumulateBoxScoreStats(
  existing: Record<string, CommissionerPlayerStatLine> | undefined,
  boxScore: CommissionerGameBoxScore,
  awayTeamId: string,
  homeTeamId: string
): Record<string, CommissionerPlayerStatLine> {
  const next: Record<string, CommissionerPlayerStatLine> = { ...(existing ?? {}) };
  const mergeList = (players: CommissionerPlayerBoxLine[], teamId: string) => {
    for (const p of players) {
      const prev = next[p.id] ?? {
        id: p.id,
        name: p.name,
        teamId,
        position: p.position,
        games: 0,
        passComp: 0,
        passAtt: 0,
        passYds: 0,
        passTd: 0,
        passInt: 0,
        rushAtt: 0,
        rushYds: 0,
        rushTd: 0,
        rec: 0,
        recYds: 0,
        recTd: 0,
        tackles: 0,
        sacks: 0,
        defInt: 0,
      };
      next[p.id] = {
        ...prev,
        games: prev.games + 1,
        passComp: prev.passComp + (p.passComp || 0),
        passAtt: prev.passAtt + (p.passAtt || 0),
        passYds: prev.passYds + (p.passYds || 0),
        passTd: prev.passTd + (p.passTd || 0),
        passInt: prev.passInt + (p.passInt || 0),
        rushAtt: prev.rushAtt + (p.rushAtt || 0),
        rushYds: prev.rushYds + (p.rushYds || 0),
        rushTd: prev.rushTd + (p.rushTd || 0),
        rec: prev.rec + (p.rec || 0),
        recYds: prev.recYds + (p.recYds || 0),
        recTd: prev.recTd + (p.recTd || 0),
        tackles: prev.tackles + (p.tackles || 0),
        sacks: prev.sacks + (p.sacks || 0),
        defInt: prev.defInt + (p.defInt || 0),
      };
    }
  };
  mergeList(boxScore.awayPlayers, awayTeamId);
  mergeList(boxScore.homePlayers, homeTeamId);
  return next;
}

export function recordCommissionerLiveGame(
  save: CareerSave,
  fixtureId: string,
  awayScore: number,
  homeScore: number,
  opts?: { wasReffed?: boolean }
): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const fix = (next.commissionerFixtures || []).find((f) => f.id === fixtureId);
  if (!fix || fix.played) return next;
  const targetEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const aPts = Math.max(0, Math.round(Number(awayScore) || 0));
  const hPts = Math.max(0, Math.round(Number(homeScore) || 0));
  const awayT = getTeamByIdForEra(fix.awayTeamId, targetEra, next.selectedState);
  const homeT = getTeamByIdForEra(fix.homeTeamId, targetEra, next.selectedState);
  const cfg = next.commissionerConfig ?? createDefaultCommissionerConfig(next.era);
  const ov = cfg.teamOvrOverrides ?? {};
  const boxScore = generateCommissionerBoxScore(awayT, homeT, aPts, hPts, cfg.scoringBoostPct ?? 0, {
    away: ov[fix.awayTeamId],
    home: ov[fix.homeTeamId],
  }, {
    onFieldRules: cfg.onFieldRules,
    awayStrategy: cfg.teamStrategies?.[fix.awayTeamId],
    homeStrategy: cfg.teamStrategies?.[fix.homeTeamId],
    awayRoster: cfg.rosters?.[fix.awayTeamId],
    homeRoster: cfg.rosters?.[fix.homeTeamId],
  });

  fix.played = true;
  fix.awayScore = aPts;
  fix.homeScore = hPts;
  fix.watchedLive = true;
  fix.boxScore = boxScore;

  const prevApproval = typeof cfg.approvalRating === 'number' ? cfg.approvalRating : 75;
  const nextApproval = Math.max(10, Math.min(100, prevApproval + (opts?.wasReffed ? 2 : 1)));

  next.standings = applyStandingsOutcome(next.standings || {}, fix.awayTeamId, fix.homeTeamId, aPts, hPts);
  next.commissionerConfig = {
    ...cfg,
    gamesWatchedLive: (cfg.gamesWatchedLive ?? 0) + 1,
    gamesReffed: (cfg.gamesReffed ?? 0) + (opts?.wasReffed ? 1 : 0),
    approvalRating: nextApproval,
    playerStats: accumulateBoxScoreStats(cfg.playerStats, boxScore, fix.awayTeamId, fix.homeTeamId),
    completedFixturesHistory: [{ ...fix }, ...(cfg.completedFixturesHistory ?? [])].slice(0, 80),
  };

  next.newsFeed = [
    {
      id: `news_comm_live_${Date.now()}`,
      week: next.week,
      headline: `FINAL: ${awayT.shortName} ${aPts}, ${homeT.shortName} ${hPts}`,
      body: `MVP: ${boxScore.mvpName} (${boxScore.mvpLine}). ${opts?.wasReffed ? 'Officiated live by Commissioner' : 'Watch broadcast completed'} in Week ${next.week}.`,
    },
    ...(next.newsFeed || []).slice(0, 24),
  ];
  next.updatedAt = Date.now();
  return next;
}

export function forceCommissionerGameOutcome(
  save: CareerSave,
  fixtureId: string,
  awayScore: number,
  homeScore: number
): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const fix = (next.commissionerFixtures || []).find((f) => f.id === fixtureId);
  if (!fix || fix.played) return next;
  const targetEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const aPts = Math.max(0, Math.min(99, Math.round(Number(awayScore) || 0)));
  const hPts = Math.max(0, Math.min(99, Math.round(Number(homeScore) || 0)));
  const awayT = getTeamByIdForEra(fix.awayTeamId, targetEra, next.selectedState);
  const homeT = getTeamByIdForEra(fix.homeTeamId, targetEra, next.selectedState);
  const cfg = next.commissionerConfig ?? createDefaultCommissionerConfig(next.era);
  const ov = cfg.teamOvrOverrides ?? {};
  const boxScore = generateCommissionerBoxScore(awayT, homeT, aPts, hPts, cfg.scoringBoostPct ?? 0, {
    away: ov[fix.awayTeamId],
    home: ov[fix.homeTeamId],
  }, {
    onFieldRules: cfg.onFieldRules,
    awayStrategy: cfg.teamStrategies?.[fix.awayTeamId],
    homeStrategy: cfg.teamStrategies?.[fix.homeTeamId],
    awayRoster: cfg.rosters?.[fix.awayTeamId],
    homeRoster: cfg.rosters?.[fix.homeTeamId],
  });

  fix.played = true;
  fix.awayScore = aPts;
  fix.homeScore = hPts;
  fix.boxScore = boxScore;

  next.standings = applyStandingsOutcome(next.standings || {}, fix.awayTeamId, fix.homeTeamId, aPts, hPts);
  next.commissionerConfig = {
    ...cfg,
    playerStats: accumulateBoxScoreStats(cfg.playerStats, boxScore, fix.awayTeamId, fix.homeTeamId),
    completedFixturesHistory: [{ ...fix }, ...(cfg.completedFixturesHistory ?? [])].slice(0, 80),
  };
  next.newsFeed = [
    {
      id: `news_comm_force_${Date.now()}_${Math.random().toString(36).slice(2, 4)}`,
      week: next.week,
      headline: `RULING: ${awayT.shortName} ${aPts}, ${homeT.shortName} ${hPts}`,
      body: `Commissioner finalized game outcome. MVP: ${boxScore.mvpName} (${boxScore.mvpLine}).`,
    },
    ...(next.newsFeed || []).slice(0, 24),
  ];
  next.updatedAt = Date.now();
  return next;
}

// Symmetric bell-curve noise in [-1, 1] centered at 0 for realistic "Any Given Sunday" parity
const bellRand = () => Math.random() + Math.random() - 1;

export function simCommissionerSingleGame(
  save: CareerSave,
  fixtureId: string
): { save: CareerSave; fixture: CommissionerFixture | null } {
  const fix = (save.commissionerFixtures || []).find((f) => f.id === fixtureId);
  if (!fix || fix.played) return { save, fixture: fix ?? null };
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const overrides = cfg.teamOvrOverrides ?? {};
  const aTeam = getTeamByIdForEra(fix.awayTeamId, targetEra, save.selectedState);
  const hTeam = getTeamByIdForEra(fix.homeTeamId, targetEra, save.selectedState);
  const aStrat = cfg.teamStrategies?.[fix.awayTeamId];
  const hStrat = cfg.teamStrategies?.[fix.homeTeamId];
  const aOff = (overrides[fix.awayTeamId]?.offense ?? aTeam.offense ?? 6) + (aStrat?.offAdj ?? 0);
  const aDef = (overrides[fix.awayTeamId]?.defense ?? aTeam.defense ?? 6) + (aStrat?.defAdj ?? 0);
  const hOff = (overrides[fix.homeTeamId]?.offense ?? hTeam.offense ?? 6) + (hStrat?.offAdj ?? 0);
  const hDef = (overrides[fix.homeTeamId]?.defense ?? hTeam.defense ?? 6) + (hStrat?.defAdj ?? 0);

  const scoringBoostPct = cfg.scoringBoostPct ?? 0;
  const chaos = cfg.upsetChaosLevel ?? 'NORMAL';
  const stratAggroSwing = ((aStrat?.aggroBoost ?? 0) + (hStrat?.aggroBoost ?? 0)) * 1.4;
  const chaosSwing = (chaos === 'CHAOS' ? 22 : chaos === 'LOW' ? 9 : 16) + stratAggroSwing;
  const foInfluence = Math.max(0, Math.min(150, cfg.frontOfficeInfluencePct ?? 100)) / 100;
  const strWeight =
    (chaos === 'CHAOS' ? 0.55 : cfg.salaryCapEnabled === false ? 1.4 : chaos === 'LOW' ? 1.3 : 0.92) *
    foInfluence;
  const touchbackBonus = ((cfg.touchbackYardLine ?? 25) - 25) * 0.22;
  const kickoffBonus = cfg.kickoffFormat === 'DYNAMIC' ? 1.2 : cfg.kickoffFormat === 'FAIR_CATCH' ? -0.6 : 0;
  const xpBoost = cfg.extraPointRule === 'MUST_GO_FOR_2' ? 1.04 : cfg.extraPointRule === 'LONG_XP' ? 0.96 : 1;
  const ofrSim = cfg.onFieldRules ?? {};
  const tdMult = ofrSim.pointsPerTd ? Math.max(0.5, ofrSim.pointsPerTd / 6) : 1;
  const rzBonus = ofrSim.redZoneStart ? 5.5 : 0;
  const styleBonus = ofrSim.playStyleBan === 'NO_PASS' ? -4 : ofrSim.playStyleBan === 'NO_RUSH' ? 1.5 : 0;
  const offShift = (ofrSim.offenseDelta ?? 0) - (ofrSim.defenseDelta ?? 0);
  const scoreScale = Math.max(0.65, (1 + scoringBoostPct / 100) * xpBoost * tdMult);
  const base =
    (targetEra === 'NFL' ? 21 : targetEra === 'COLLEGE' ? 24 : 19) +
    touchbackBonus +
    kickoffBonus +
    rzBonus +
    styleBonus +
    offShift * 1.4;

  let aPts = Math.max(
    0,
    Math.min(84, Math.round((base + (aOff - hDef) * strWeight + (aOff - 6) * 0.25 + bellRand() * chaosSwing) * scoreScale))
  );
  let hPts = Math.max(
    0,
    Math.min(84, Math.round((base + 1.2 + (hOff - aDef) * strWeight + (hOff - 6) * 0.25 + bellRand() * chaosSwing) * scoreScale))
  );
  if (cfg.overtimeMode === 'SHOOTOUT' && Math.abs(aPts - hPts) <= 7) {
    aPts += 7;
    hPts += 7;
  }
  const mercyCap = cfg.onFieldRules?.mercyRuleDiff;
  if (mercyCap && mercyCap >= 7 && Math.abs(aPts - hPts) > mercyCap) {
    if (aPts > hPts) aPts = hPts + mercyCap;
    else hPts = aPts + mercyCap;
  }
  if (aPts === 1 || aPts === 4) aPts += 2;
  if (hPts === 1 || hPts === 4) hPts += 2;
  if (aPts === hPts && !(targetEra === 'NFL' && cfg.overtimeMode === 'NFL' && Math.random() < 0.1)) {
    const otPts = cfg.overtimeMode === 'SHOOTOUT' ? 6 : (ofrSim.pointsPerFg ?? 3);
    if (hOff + hDef + Math.random() * 4 >= aOff + aDef) hPts += otPts;
    else aPts += otPts;
  }

  const next = forceCommissionerGameOutcome(save, fixtureId, aPts, hPts);
  const updatedFix = (next.commissionerFixtures || []).find((f) => f.id === fixtureId) ?? null;
  if (next.newsFeed && next.newsFeed.length > 0 && updatedFix) {
    next.newsFeed[0] = {
      ...next.newsFeed[0],
      headline: `FINAL (SIM): ${aTeam.shortName} ${aPts}, ${hTeam.shortName} ${hPts}`,
      body: `Simulated matchup finalized and locked. MVP: ${updatedFix.boxScore?.mvpName ?? 'TEAM'} (${updatedFix.boxScore?.mvpLine ?? 'FINAL'}).`,
    };
  }
  return { save: next, fixture: updatedFix };
}

export function simCommissionerSinglePlayoffMatch(
  save: CareerSave,
  matchupId: string
): { save: CareerSave; matchup: CommissionerPlayoffMatchup | null } {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const target = cfg.playoffBracket?.matchups.find((m) => m.id === matchupId);
  if (!cfg.playoffBracket || !target || target.played || target.isBye) {
    return { save, matchup: target ?? null };
  }
  const era = cfg.playoffBracket.era;
  const ov = cfg.teamOvrOverrides ?? {};
  const aTeam = getTeamByIdForEra(target.awayTeamId, era, save.selectedState);
  const hTeam = getTeamByIdForEra(target.homeTeamId, era, save.selectedState);
  const aStrat = cfg.teamStrategies?.[target.awayTeamId];
  const hStrat = cfg.teamStrategies?.[target.homeTeamId];
  const aOff = (ov[target.awayTeamId]?.offense ?? aTeam.offense ?? 6) + (aStrat?.offAdj ?? 0);
  const aDef = (ov[target.awayTeamId]?.defense ?? aTeam.defense ?? 6) + (aStrat?.defAdj ?? 0);
  const hOff = (ov[target.homeTeamId]?.offense ?? hTeam.offense ?? 6) + (hStrat?.offAdj ?? 0);
  const hDef = (ov[target.homeTeamId]?.defense ?? hTeam.defense ?? 6) + (hStrat?.defAdj ?? 0);
  const foInfluence = Math.max(0, Math.min(150, cfg.frontOfficeInfluencePct ?? 100)) / 100;
  const ofrPo = cfg.onFieldRules ?? {};
  const tdMultPo = ofrPo.pointsPerTd ? Math.max(0.5, ofrPo.pointsPerTd / 6) : 1;
  const scoreScale = Math.max(0.65, (1 + (cfg.scoringBoostPct ?? 0) / 100) * tdMultPo);
  const base = (era === 'COLLEGE' ? 24 : era === 'NFL' ? 21 : 19) + (ofrPo.redZoneStart ? 4.5 : 0);
  const swing = 15 + ((aStrat?.aggroBoost ?? 0) + (hStrat?.aggroBoost ?? 0)) * 1.4;
  let aPts = Math.max(3, Math.min(72, Math.round((base + (aOff - hDef) * 0.95 * foInfluence + (aOff - 6) * 0.25 + bellRand() * swing) * scoreScale)));
  let hPts = Math.max(3, Math.min(72, Math.round((base + 1.2 + (hOff - aDef) * 0.95 * foInfluence + (hOff - 6) * 0.25 + bellRand() * swing) * scoreScale)));
  if (aPts === hPts) hPts += ofrPo.pointsPerFg ?? 3;
  const next = recordCommissionerPlayoffMatchResult(save, matchupId, aPts, hPts);
  const updatedMatch = next.commissionerConfig?.playoffBracket?.matchups.find((m) => m.id === matchupId) ?? null;
  return { save: next, matchup: updatedMatch };
}

export function advanceCommissionerWeek(save: CareerSave): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const targetEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const cfg = next.commissionerConfig ?? createDefaultCommissionerConfig(next.era);
  const overrides = cfg.teamOvrOverrides ?? {};
  const scoringBoostPct = cfg.scoringBoostPct ?? 0;
  const chaos = cfg.upsetChaosLevel ?? 'NORMAL';
  const chaosSwing = chaos === 'CHAOS' ? 22 : chaos === 'LOW' ? 9 : 16;
  const foInfluence = Math.max(0, Math.min(150, cfg.frontOfficeInfluencePct ?? 100)) / 100;
  const strWeight =
    (chaos === 'CHAOS' ? 0.55 : cfg.salaryCapEnabled === false ? 1.4 : chaos === 'LOW' ? 1.3 : 0.92) *
    foInfluence;
  const touchbackBonus = ((cfg.touchbackYardLine ?? 25) - 25) * 0.22;
  const kickoffBonus = cfg.kickoffFormat === 'DYNAMIC' ? 1.2 : cfg.kickoffFormat === 'FAIR_CATCH' ? -0.6 : 0;
  const xpBoost = cfg.extraPointRule === 'MUST_GO_FOR_2' ? 1.04 : cfg.extraPointRule === 'LONG_XP' ? 0.96 : 1;
  const ofrWk = cfg.onFieldRules ?? {};
  const tdMultWk = ofrWk.pointsPerTd ? Math.max(0.5, ofrWk.pointsPerTd / 6) : 1;
  const rzBonusWk = ofrWk.redZoneStart ? 5.5 : 0;
  const styleBonusWk = ofrWk.playStyleBan === 'NO_PASS' ? -4 : ofrWk.playStyleBan === 'NO_RUSH' ? 1.5 : 0;
  const offShiftWk = (ofrWk.offenseDelta ?? 0) - (ofrWk.defenseDelta ?? 0);
  const scoreScale = Math.max(0.65, (1 + scoringBoostPct / 100) * xpBoost * tdMultWk);
  let playerStats = { ...(cfg.playerStats ?? {}) };
  const newlyCompleted: CommissionerFixture[] = [];

  const getEffStr = (tid: string) => {
    const t = getTeamByIdForEra(tid, targetEra, next.selectedState);
    const ov = overrides[tid];
    const strat = cfg.teamStrategies?.[tid];
    return {
      off: (ov?.offense ?? t.offense ?? 6) + (strat?.offAdj ?? 0),
      def: (ov?.defense ?? t.defense ?? 6) + (strat?.defAdj ?? 0),
    };
  };

  let standings = { ...(next.standings || {}) };
  const playedIds = new Set<string>();
  const fixtures = next.commissionerFixtures || [];

  for (const fix of fixtures) {
    playedIds.add(fix.awayTeamId);
    playedIds.add(fix.homeTeamId);
    if (fix.played) continue;

    const aTeam = getTeamByIdForEra(fix.awayTeamId, targetEra, next.selectedState);
    const hTeam = getTeamByIdForEra(fix.homeTeamId, targetEra, next.selectedState);
    const aStr = getEffStr(fix.awayTeamId);
    const hStr = getEffStr(fix.homeTeamId);
    const base =
      (targetEra === 'NFL' ? 21 : targetEra === 'COLLEGE' ? 24 : 19) +
      touchbackBonus +
      kickoffBonus +
      rzBonusWk +
      styleBonusWk +
      offShiftWk * 1.4;
    let aPts = Math.max(0, Math.min(84, Math.round((base + (aStr.off - hStr.def) * strWeight + (aStr.off - 6) * 0.25 + bellRand() * chaosSwing) * scoreScale)));
    let hPts = Math.max(0, Math.min(84, Math.round((base + 1.2 + (hStr.off - aStr.def) * strWeight + (hStr.off - 6) * 0.25 + bellRand() * chaosSwing) * scoreScale)));
    if (cfg.overtimeMode === 'SHOOTOUT' && Math.abs(aPts - hPts) <= 7) {
      aPts += 7;
      hPts += 7;
    }
    if (aPts === 1 || aPts === 4) aPts += 2;
    if (hPts === 1 || hPts === 4) hPts += 2;
    if (aPts === hPts && !(targetEra === 'NFL' && cfg.overtimeMode === 'NFL' && Math.random() < 0.1)) {
      if (hStr.off + hStr.def + Math.random() * 4 >= aStr.off + aStr.def) hPts += cfg.overtimeMode === 'SHOOTOUT' ? 6 : 3;
      else aPts += cfg.overtimeMode === 'SHOOTOUT' ? 6 : 3;
    }
    const boxScore = generateCommissionerBoxScore(aTeam, hTeam, aPts, hPts, scoringBoostPct, {
      away: overrides[fix.awayTeamId],
      home: overrides[fix.homeTeamId],
    }, {
      onFieldRules: cfg.onFieldRules,
      awayStrategy: cfg.teamStrategies?.[fix.awayTeamId],
      homeStrategy: cfg.teamStrategies?.[fix.homeTeamId],
      awayRoster: cfg.rosters?.[fix.awayTeamId],
      homeRoster: cfg.rosters?.[fix.homeTeamId],
    });
    fix.played = true;
    fix.awayScore = aPts;
    fix.homeScore = hPts;
    fix.boxScore = boxScore;
    newlyCompleted.push({ ...fix });
    standings = applyStandingsOutcome(standings, fix.awayTeamId, fix.homeTeamId, aPts, hPts);
    playerStats = accumulateBoxScoreStats(playerStats, boxScore, fix.awayTeamId, fix.homeTeamId);
  }

  // Simulate rest of league teams so standings AND real player stats stay accurate week-to-week
  const restIds = shuffleArr(
    Object.keys(standings).filter(
      (id) => !playedIds.has(id) && isKnownTeamId(id) && getTeamById(id).era === targetEra
    )
  );
  for (let i = 0; i + 1 < restIds.length; i += 2) {
    const aId = restIds[i];
    const bId = restIds[i + 1];
    const aTeam = getTeamByIdForEra(aId, targetEra, next.selectedState);
    const bTeam = getTeamByIdForEra(bId, targetEra, next.selectedState);
    const aStr = getEffStr(aId);
    const bStr = getEffStr(bId);
    const base = targetEra === 'NFL' ? 21 : targetEra === 'COLLEGE' ? 24 : 19;
    const aPtsRaw = Math.max(
      0,
      Math.min(
        72,
        Math.round(
          (base + (aStr.off - bStr.def) * strWeight + (aStr.off - 6) * 0.25 + bellRand() * chaosSwing) *
            scoreScale
        )
      )
    );
    const bPtsRaw = Math.max(
      0,
      Math.min(
        72,
        Math.round(
          (base + 1.2 + (bStr.off - aStr.def) * strWeight + (bStr.off - 6) * 0.25 + bellRand() * chaosSwing) *
            scoreScale
        )
      )
    );
    const mercyCap = cfg.onFieldRules?.mercyRuleDiff;
    let aPts = aPtsRaw;
    let bPts = bPtsRaw;
    if (mercyCap && Math.abs(aPts - bPts) > mercyCap) {
      if (aPts > bPts) aPts = bPts + mercyCap;
      else bPts = aPts + mercyCap;
    }
    if (aPts === bPts) bPts += 3;
    standings = applyStandingsOutcome(standings, aId, bId, aPts, bPts);
    const bgBox = generateCommissionerBoxScore(aTeam, bTeam, aPts, bPts, scoringBoostPct, {
      away: { offense: aStr.off, defense: aStr.def },
      home: { offense: bStr.off, defense: bStr.def },
    }, {
      onFieldRules: cfg.onFieldRules,
      awayStrategy: cfg.teamStrategies?.[aId],
      homeStrategy: cfg.teamStrategies?.[bId],
      awayRoster: cfg.rosters?.[aId],
      homeRoster: cfg.rosters?.[bId],
    });
    playerStats = accumulateBoxScoreStats(playerStats, bgBox, aId, bId);
  }

  // Hydrate persistent rosters & run weekly injury/recovery simulation
  const baseRosters = ensureCommissionerRosters({ ...next, commissionerConfig: cfg });
  const injuryResult = processCommissionerWeeklyInjuries(next, baseRosters, cfg);

  next.standings = standings;
  const freshChatter = generateCommissionerWeekChatter(next, standings);
  const freshDecision = buildCommissionerDecisionForWeek(next, standings);
  const weeklyRevM = Math.round(calcCommissionerMediaDealM(next) / Math.max(1, next.totalWeeks || 17));
  next.commissionerConfig = {
    ...cfg,
    rosters: injuryResult.rosters,
    injuryLog: [...injuryResult.newEvents, ...(cfg.injuryLog ?? [])].slice(0, 60),
    playerStats,
    leagueRevenueM: Math.round((cfg.leagueRevenueM ?? 0) + weeklyRevM),
    teamChatter: [...freshChatter, ...(cfg.teamChatter ?? [])].slice(0, 40),
    commishDecisions: [
      ...(freshDecision ? [freshDecision] : []),
      ...(cfg.commishDecisions ?? []),
    ].slice(0, 18),
    completedFixturesHistory: [...newlyCompleted, ...(cfg.completedFixturesHistory ?? [])].slice(0, 80),
  };

  // Highlight top Week game on news wire
  const marquee = newlyCompleted[0];
  if (marquee && marquee.boxScore) {
    const aT = getTeamByIdForEra(marquee.awayTeamId, targetEra, next.selectedState);
    const hT = getTeamByIdForEra(marquee.homeTeamId, targetEra, next.selectedState);
    next.newsFeed = [
      {
        id: `news_comm_wk_${next.seasonNumber}_${next.week}_${Date.now()}`,
        week: next.week,
        headline: `WK ${next.week}: ${aT.shortName} ${marquee.awayScore}, ${hT.shortName} ${marquee.homeScore}`,
        body: `MVP: ${marquee.boxScore.mvpName} (${marquee.boxScore.mvpLine}). Full league stats updated.`,
      },
      ...(next.newsFeed || []).slice(0, 24),
    ];
  }

  // Advance week or enter Playoffs Bracket instead of skipping straight to crowning champ
  if (next.week < next.totalWeeks) {
    next.week += 1;
    next.commissionerFixtures = generateCommissionerWeekFixtures(next, next.week);
  } else {
    const existingBracket = next.commissionerConfig?.playoffBracket;
    if (!existingBracket || existingBracket.season !== next.seasonNumber) {
      const bracket = buildCommissionerPlayoffBracket(next);
      next.commissionerConfig = {
        ...next.commissionerConfig,
        playoffBracket: bracket,
      };
      next.newsFeed = [
        {
          id: `news_comm_playoffs_${next.seasonNumber}_${Date.now()}`,
          week: next.week,
          headline: `${targetEra.replace('_', ' ')} ${bracket.size}-TEAM PLAYOFFS SET!`,
          body: `Regular season complete. Open the Playoffs tab to watch live postseason games or sim rounds to crown Season ${next.seasonNumber}'s champion.`,
        },
        ...(next.newsFeed || []).slice(0, 24),
      ];
    }
  }

  next.updatedAt = Date.now();
  return next;
}

export function simCommissionerWeeks(save: CareerSave, count: number): CareerSave {
  let curr = save;
  const startSeason = save.seasonNumber;
  const steps = Math.max(1, Math.min(20, Math.round(count)));
  for (let i = 0; i < steps; i++) {
    curr = advanceCommissionerWeek(curr);
    if (curr.seasonNumber !== startSeason) break;
  }
  return curr;
}

export function simCommissionerFullSeason(save: CareerSave): CareerSave {
  return simCommissionerWeeks(save, Math.max(1, save.totalWeeks - save.week + 1));
}

export function updateCommissionerRules(
  save: CareerSave,
  opts: {
    savePatch?: Partial<CareerSave>;
    configPatch?: Partial<CommissionerConfig>;
    ruleTitle: string;
    ruleSummary: string;
  }
): CareerSave {
  const prevCfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const nextCfg: CommissionerConfig = {
    ...prevCfg,
    ...(opts.configPatch ?? {}),
    rulesLog: [
      {
        id: `rule_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        season: save.seasonNumber,
        week: save.week,
        title: opts.ruleTitle,
        summary: opts.ruleSummary,
      },
      ...(prevCfg.rulesLog || []),
    ].slice(0, 30),
  };
  return {
    ...save,
    ...(opts.savePatch ?? {}),
    commissionerConfig: nextCfg,
    newsFeed: [
      {
        id: `news_rule_${Date.now()}`,
        week: save.week,
        headline: `LEAGUE MEETING: ${opts.ruleTitle}`,
        body: opts.ruleSummary,
      },
      ...(save.newsFeed || []).slice(0, 24),
    ],
    updatedAt: Date.now(),
  };
}

function getCommissionerPool(save: CareerSave): LeagueTeam[] {
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  if (targetEra === 'NFL') return NFL_TEAMS;
  if (targetEra === 'COLLEGE') {
    const fbs = COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === 'FBS');
    return fbs.length >= 16 ? fbs : COLLEGE_TEAMS;
  }
  return getTeamsForEra('HIGH_SCHOOL', save.selectedState);
}

function getRankedStandingsTeams(save: CareerSave): LeagueTeam[] {
  const pool = getCommissionerPool(save);
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const overrides = cfg.teamOvrOverrides ?? {};
  const standings = save.standings ?? {};
  return [...pool].sort((a, b) => {
    const ra = standings[a.id];
    const rb = standings[b.id];
    const wDiff = (rb?.wins ?? 0) - (ra?.wins ?? 0);
    if (wDiff !== 0) return wDiff;
    const pDiff =
      ((rb?.pointsFor ?? 0) - (rb?.pointsAgainst ?? 0)) -
      ((ra?.pointsFor ?? 0) - (ra?.pointsAgainst ?? 0));
    if (pDiff !== 0) return pDiff;
    const oa = (overrides[a.id]?.offense ?? a.offense) + (overrides[a.id]?.defense ?? a.defense);
    const ob = (overrides[b.id]?.offense ?? b.offense) + (overrides[b.id]?.defense ?? b.defense);
    return ob - oa;
  });
}

function getPlayoffRoundNames(era: CareerEra, totalRounds: number): string[] {
  if (era === 'NFL') {
    const names = ['WILD CARD', 'DIVISIONAL', 'CONFERENCE', 'RETRO BOWL'];
    return names.slice(Math.max(0, names.length - totalRounds));
  }
  if (era === 'COLLEGE') {
    const names = ['FIRST ROUND', 'QUARTERFINALS', 'SEMIFINALS', 'NATIONAL TITLE'];
    return names.slice(Math.max(0, names.length - totalRounds));
  }
  const names = ['OPENING ROUND', 'QUARTERFINALS', 'SEMIFINALS', 'STATE TITLE'];
  return names.slice(Math.max(0, names.length - totalRounds));
}

export interface CommissionerConferenceSeedEntry {
  team: LeagueTeam;
  seed: number;
  isDivisionWinner: boolean;
  isWildCard: boolean;
  divisionLabel: string;
}

export function getCommissionerConferenceSeeding(
  save: CareerSave,
  teamsPerConf = 7
): Record<string, { divWinners: CommissionerConferenceSeedEntry[]; wildCards: CommissionerConferenceSeedEntry[]; inTheHunt: CommissionerConferenceSeedEntry[]; allSeeds: CommissionerConferenceSeedEntry[] }> {
  const pool = getRankedStandingsTeams(save);
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const result: Record<string, { divWinners: CommissionerConferenceSeedEntry[]; wildCards: CommissionerConferenceSeedEntry[]; inTheHunt: CommissionerConferenceSeedEntry[]; allSeeds: CommissionerConferenceSeedEntry[] }> = {};

  if (targetEra === 'NFL') {
    for (const conf of ['AFC', 'NFC']) {
      const confTeams = pool.filter((t) => t.conference === conf);
      const divMap = new Map<string, LeagueTeam[]>();
      for (const t of confTeams) {
        const divKey = t.division || conf;
        const arr = divMap.get(divKey) ?? [];
        arr.push(t);
        divMap.set(divKey, arr);
      }
      const winnerIds = new Set<string>();
      const divWinnerTeams: LeagueTeam[] = [];
      for (const teamsInDiv of divMap.values()) {
        if (teamsInDiv[0]) {
          divWinnerTeams.push(teamsInDiv[0]);
          winnerIds.add(teamsInDiv[0].id);
        }
      }
      // Sort division winners by overall ranked order (wins, point diff, ovr)
      const orderIdx = new Map(confTeams.map((t, i) => [t.id, i]));
      divWinnerTeams.sort((a, b) => (orderIdx.get(a.id) ?? 99) - (orderIdx.get(b.id) ?? 99));

      const nonWinners = confTeams.filter((t) => !winnerIds.has(t.id));
      const wcCount = Math.max(0, teamsPerConf - divWinnerTeams.length);
      const wcTeams = nonWinners.slice(0, wcCount);
      const huntTeams = nonWinners.slice(wcCount);

      const divWinners: CommissionerConferenceSeedEntry[] = divWinnerTeams.map((team, idx) => ({
        team,
        seed: idx + 1,
        isDivisionWinner: true,
        isWildCard: false,
        divisionLabel: team.division || conf,
      }));
      const wildCards: CommissionerConferenceSeedEntry[] = wcTeams.map((team, idx) => ({
        team,
        seed: divWinnerTeams.length + idx + 1,
        isDivisionWinner: false,
        isWildCard: true,
        divisionLabel: team.division || conf,
      }));
      const inTheHunt: CommissionerConferenceSeedEntry[] = huntTeams.map((team, idx) => ({
        team,
        seed: divWinnerTeams.length + wcTeams.length + idx + 1,
        isDivisionWinner: false,
        isWildCard: false,
        divisionLabel: team.division || conf,
      }));
      result[conf] = {
        divWinners,
        wildCards,
        inTheHunt,
        allSeeds: [...divWinners, ...wildCards],
      };
    }
    return result;
  }

  // College / High School: group by conference champions + at-large
  const confMap = new Map<string, LeagueTeam[]>();
  for (const t of pool) {
    const c = t.conference || 'IND';
    const arr = confMap.get(c) ?? [];
    arr.push(t);
    confMap.set(c, arr);
  }
  const orderIdx = new Map(pool.map((t, i) => [t.id, i]));
  const champs: LeagueTeam[] = [];
  const champIds = new Set<string>();
  for (const teamsInConf of confMap.values()) {
    if (teamsInConf[0]) {
      champs.push(teamsInConf[0]);
      champIds.add(teamsInConf[0].id);
    }
  }
  champs.sort((a, b) => (orderIdx.get(a.id) ?? 99) - (orderIdx.get(b.id) ?? 99));
  const atLarge = pool.filter((t) => !champIds.has(t.id));
  const autoBids = champs.slice(0, Math.min(5, teamsPerConf));
  const autoIds = new Set(autoBids.map((t) => t.id));
  const remaining = pool.filter((t) => !autoIds.has(t.id));
  const wcTeams = remaining.slice(0, Math.max(0, teamsPerConf - autoBids.length));
  const huntTeams = remaining.slice(Math.max(0, teamsPerConf - autoBids.length));
  void atLarge;
  const divWinners = autoBids.map((team, idx) => ({
    team,
    seed: idx + 1,
    isDivisionWinner: true,
    isWildCard: false,
    divisionLabel: team.conference,
  }));
  const wildCards = wcTeams.map((team, idx) => ({
    team,
    seed: autoBids.length + idx + 1,
    isDivisionWinner: false,
    isWildCard: true,
    divisionLabel: team.conference,
  }));
  const inTheHunt = huntTeams.map((team, idx) => ({
    team,
    seed: autoBids.length + wcTeams.length + idx + 1,
    isDivisionWinner: false,
    isWildCard: false,
    divisionLabel: team.conference,
  }));
  result.OVERALL = {
    divWinners,
    wildCards,
    inTheHunt,
    allSeeds: [...divWinners, ...wildCards],
  };
  return result;
}

export function buildCommissionerPlayoffBracket(save: CareerSave): CommissionerPlayoffBracket {
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(targetEra);
  const pool = getRankedStandingsTeams(save);
  const rawSize =
    cfg.playoffTeams ?? (targetEra === 'COLLEGE' ? save.cfpPlayoffTeams ?? 12 : targetEra === 'NFL' ? 14 : 8);
  const validSizes = [4, 6, 8, 12, 14, 16];
  let desired = validSizes.reduce((best, cur) =>
    Math.abs(cur - rawSize) < Math.abs(best - rawSize) ? cur : best
  );
  desired = Math.min(desired, pool.length >= 4 ? Math.max(4, pool.length) : pool.length);
  const useByes = cfg.playoffByeEnabled !== false && (desired === 6 || desired === 12 || desired === 14);

  const matchups: CommissionerPlayoffMatchup[] = [];
  let totalRounds = 2;
  if (desired === 4) totalRounds = 2;
  else if (desired <= 8) totalRounds = 3;
  else totalRounds = 4;

  const roundNames = getPlayoffRoundNames(targetEra, totalRounds);
  const r1Name = roundNames[0] || 'ROUND 1';

  // NFL: True AFC & NFC conference bracket seeded by Division Winners (#1–#4) then Wild Cards (#5+)
  if (targetEra === 'NFL' && desired >= 4 && desired % 2 === 0) {
    const perConf = desired / 2;
    const confSeeds = getCommissionerConferenceSeeding(save, perConf);
    let mCounter = 0;
    for (const conf of ['AFC', 'NFC'] as const) {
      const seeds = confSeeds[conf]?.allSeeds ?? [];
      if (seeds.length < perConf) continue;
      if (perConf === 7 && useByes) {
        // #1 seed bye; #2 vs #7, #3 vs #6, #4 vs #5
        matchups.push({
          id: `po_s${save.seasonNumber}_r1_${conf}_bye_1`,
          round: 1,
          roundName: r1Name,
          conference: conf,
          homeSeed: 1,
          homeTeamId: seeds[0].team.id,
          awayTeamId: 'BYE',
          played: true,
          isBye: true,
          winnerTeamId: seeds[0].team.id,
        });
        for (let i = 0; i < 3; i++) {
          const hi = seeds[1 + i];
          const lo = seeds[6 - i];
          matchups.push({
            id: `po_s${save.seasonNumber}_r1_${conf}_m${i + 1}`,
            round: 1,
            roundName: r1Name,
            conference: conf,
            homeSeed: hi.seed,
            awaySeed: lo.seed,
            homeTeamId: hi.team.id,
            awayTeamId: lo.team.id,
            played: false,
            network: sanitizeCommissionerFixtureNetwork(undefined, targetEra, mCounter++),
          });
        }
      } else if (perConf === 6 && useByes) {
        // #1 and #2 byes; #3 vs #6, #4 vs #5
        for (let b = 0; b < 2; b++) {
          matchups.push({
            id: `po_s${save.seasonNumber}_r1_${conf}_bye_${b + 1}`,
            round: 1,
            roundName: r1Name,
            conference: conf,
            homeSeed: b + 1,
            homeTeamId: seeds[b].team.id,
            awayTeamId: 'BYE',
            played: true,
            isBye: true,
            winnerTeamId: seeds[b].team.id,
          });
        }
        for (let i = 0; i < 2; i++) {
          const hi = seeds[2 + i];
          const lo = seeds[5 - i];
          matchups.push({
            id: `po_s${save.seasonNumber}_r1_${conf}_m${i + 1}`,
            round: 1,
            roundName: r1Name,
            conference: conf,
            homeSeed: hi.seed,
            awaySeed: lo.seed,
            homeTeamId: hi.team.id,
            awayTeamId: lo.team.id,
            played: false,
            network: sanitizeCommissionerFixtureNetwork(undefined, targetEra, mCounter++),
          });
        }
      } else if (perConf === 3 && useByes) {
        matchups.push({
          id: `po_s${save.seasonNumber}_r1_${conf}_bye_1`,
          round: 1,
          roundName: r1Name,
          conference: conf,
          homeSeed: 1,
          homeTeamId: seeds[0].team.id,
          awayTeamId: 'BYE',
          played: true,
          isBye: true,
          winnerTeamId: seeds[0].team.id,
        });
        matchups.push({
          id: `po_s${save.seasonNumber}_r1_${conf}_m1`,
          round: 1,
          roundName: r1Name,
          conference: conf,
          homeSeed: 2,
          awaySeed: 3,
          homeTeamId: seeds[1].team.id,
          awayTeamId: seeds[2].team.id,
          played: false,
          network: sanitizeCommissionerFixtureNetwork(undefined, targetEra, mCounter++),
        });
      } else {
        const pairCount = Math.floor(seeds.length / 2);
        for (let i = 0; i < pairCount; i++) {
          const hi = seeds[i];
          const lo = seeds[seeds.length - 1 - i];
          matchups.push({
            id: `po_s${save.seasonNumber}_r1_${conf}_m${i + 1}`,
            round: 1,
            roundName: r1Name,
            conference: conf,
            homeSeed: hi.seed,
            awaySeed: lo.seed,
            homeTeamId: hi.team.id,
            awayTeamId: lo.team.id,
            played: false,
            network: sanitizeCommissionerFixtureNetwork(undefined, targetEra, mCounter++),
          });
        }
      }
    }
    return {
      season: save.seasonNumber,
      era: targetEra,
      size: desired,
      roundNames,
      currentRound: 1,
      matchups,
      completed: false,
    };
  }

  // College / High School: Conference Champions auto-bids + At-Large seeding
  const field =
    getCommissionerConferenceSeeding(save, desired).OVERALL?.allSeeds.map((e) => e.team) ??
    pool.slice(0, desired);

  if (desired === 14 && useByes && field.length >= 14) {
    for (let i = 0; i < 2; i++) {
      matchups.push({
        id: `po_s${save.seasonNumber}_r1_bye_${i + 1}`,
        round: 1,
        roundName: r1Name,
        homeSeed: i + 1,
        homeTeamId: field[i].id,
        awayTeamId: 'BYE',
        played: true,
        isBye: true,
        winnerTeamId: field[i].id,
      });
    }
    const rest = field.slice(2);
    for (let i = 0; i < 6; i++) {
      const hi = rest[i];
      const lo = rest[rest.length - 1 - i];
      matchups.push({
        id: `po_s${save.seasonNumber}_r1_m${i + 1}`,
        round: 1,
        roundName: r1Name,
        homeSeed: i + 3,
        awaySeed: 14 - i,
        homeTeamId: hi.id,
        awayTeamId: lo.id,
        played: false,
        network: sanitizeCommissionerFixtureNetwork(undefined, targetEra, i),
      });
    }
  } else if (desired === 12 && useByes && field.length >= 12) {
    for (let i = 0; i < 4; i++) {
      matchups.push({
        id: `po_s${save.seasonNumber}_r1_bye_${i + 1}`,
        round: 1,
        roundName: r1Name,
        homeSeed: i + 1,
        homeTeamId: field[i].id,
        awayTeamId: 'BYE',
        played: true,
        isBye: true,
        winnerTeamId: field[i].id,
      });
    }
    const rest = field.slice(4);
    for (let i = 0; i < 4; i++) {
      const hi = rest[i];
      const lo = rest[rest.length - 1 - i];
      matchups.push({
        id: `po_s${save.seasonNumber}_r1_m${i + 1}`,
        round: 1,
        roundName: r1Name,
        homeSeed: i + 5,
        awaySeed: 12 - i,
        homeTeamId: hi.id,
        awayTeamId: lo.id,
        played: false,
        network: sanitizeCommissionerFixtureNetwork(undefined, targetEra, i),
      });
    }
  } else if (desired === 6 && useByes && field.length >= 6) {
    for (let i = 0; i < 2; i++) {
      matchups.push({
        id: `po_s${save.seasonNumber}_r1_bye_${i + 1}`,
        round: 1,
        roundName: r1Name,
        homeSeed: i + 1,
        homeTeamId: field[i].id,
        awayTeamId: 'BYE',
        played: true,
        isBye: true,
        winnerTeamId: field[i].id,
      });
    }
    const rest = field.slice(2);
    for (let i = 0; i < 2; i++) {
      matchups.push({
        id: `po_s${save.seasonNumber}_r1_m${i + 1}`,
        round: 1,
        roundName: r1Name,
        homeSeed: i + 3,
        awaySeed: 6 - i,
        homeTeamId: rest[i].id,
        awayTeamId: rest[rest.length - 1 - i].id,
        played: false,
        network: sanitizeCommissionerFixtureNetwork(undefined, targetEra, i),
      });
    }
  } else {
    const pairCount = Math.floor(field.length / 2);
    for (let i = 0; i < pairCount; i++) {
      const hi = field[i];
      const lo = field[field.length - 1 - i];
      matchups.push({
        id: `po_s${save.seasonNumber}_r1_m${i + 1}`,
        round: 1,
        roundName: r1Name,
        homeSeed: i + 1,
        awaySeed: field.length - i,
        homeTeamId: hi.id,
        awayTeamId: lo.id,
        played: false,
        network: sanitizeCommissionerFixtureNetwork(undefined, targetEra, i),
      });
    }
  }

  return {
    season: save.seasonNumber,
    era: targetEra,
    size: field.length,
    roundNames,
    currentRound: 1,
    matchups,
    completed: false,
  };
}

function finalizePlayoffRoundIfReady(
  save: CareerSave,
  bracket: CommissionerPlayoffBracket
): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const cfg = next.commissionerConfig ?? createDefaultCommissionerConfig(next.era);
  const curRound = bracket.currentRound;
  const curGames = bracket.matchups.filter((m) => m.round === curRound);
  if (curGames.length === 0 || curGames.some((m) => !m.played || !m.winnerTeamId)) {
    next.commissionerConfig = { ...cfg, playoffBracket: bracket };
    next.updatedAt = Date.now();
    return next;
  }

  const winners = curGames.map((m) => {
    const seed =
      m.winnerTeamId === m.homeTeamId ? m.homeSeed ?? 99 : m.awaySeed ?? 99;
    return { teamId: m.winnerTeamId!, seed, conference: m.conference };
  });

  if (winners.length <= 1) {
    const champId = winners[0]?.teamId ?? next.teamId;
    const champTeam = getTeamByIdForEra(champId, bracket.era, next.selectedState);
    const champRow = next.standings?.[champId];
    bracket.completed = true;
    bracket.championTeamId = champId;
    bracket.championName = champTeam.name;
    next.history = [
      ...(next.history || []),
      {
        seasonNumber: next.seasonNumber,
        eraYear: next.eraYear,
        era: next.era,
        teamId: champId,
        teamName: champTeam.name,
        wins: champRow?.wins ?? 0,
        losses: champRow?.losses ?? 0,
        record: `${champRow?.wins ?? 0}-${champRow?.losses ?? 0}`,
        finish: 'CHAMPION',
        awards: [`S${next.seasonNumber} CHAMPION: ${champTeam.name.toUpperCase()}`],
        highlights: `${champTeam.name} won the ${bracket.size}-team Season ${next.seasonNumber} playoff bracket!`,
        stats: emptyStats(),
      },
    ];
    next.trophies = [...(next.trophies || []), `S${next.seasonNumber} ${champTeam.shortName} TITLE`];
    next.newsFeed = [
      {
        id: `news_comm_champ_${next.seasonNumber}_${Date.now()}`,
        week: next.week,
        headline: `${champTeam.name.toUpperCase()} WIN SEASON ${next.seasonNumber} TITLE!`,
        body: `Won the ${bracket.size}-team playoff bracket to claim the championship.`,
      },
      ...(next.newsFeed || []).slice(0, 24),
    ];
    next.commissionerConfig = { ...cfg, playoffBracket: bracket };
    next.updatedAt = Date.now();
    return next;
  }

  const nextRound = curRound + 1;
  const rName = bracket.roundNames[nextRound - 1] || `ROUND ${nextRound}`;
  const nextMatches: CommissionerPlayoffMatchup[] = [];
  const hasConfSides =
    bracket.era === 'NFL' &&
    winners.some((w) => w.conference === 'AFC') &&
    winners.some((w) => w.conference === 'NFC');

  if (hasConfSides) {
    const afcWinners = winners.filter((w) => w.conference === 'AFC');
    const nfcWinners = winners.filter((w) => w.conference === 'NFC');
    if (afcWinners.length === 1 && nfcWinners.length === 1) {
      // RETRO BOWL: AFC Champion vs NFC Champion!
      const afcChamp = afcWinners[0];
      const nfcChamp = nfcWinners[0];
      nextMatches.push({
        id: `po_s${bracket.season}_r${nextRound}_rb`,
        round: nextRound,
        roundName: rName,
        conference: 'RETRO BOWL',
        homeSeed: afcChamp.seed,
        awaySeed: nfcChamp.seed,
        homeTeamId: afcChamp.teamId,
        awayTeamId: nfcChamp.teamId,
        played: false,
        network: sanitizeCommissionerFixtureNetwork(undefined, bracket.era, nextRound),
      });
    } else {
      let mIdx = 0;
      for (const [conf, list] of [['AFC', afcWinners], ['NFC', nfcWinners]] as const) {
        const orderedConf =
          cfg.playoffReseedEnabled !== false
            ? [...list].sort((a, b) => a.seed - b.seed)
            : list;
        const pairs = Math.floor(orderedConf.length / 2);
        for (let i = 0; i < pairs; i++) {
          const hi = orderedConf[i];
          const lo = orderedConf[orderedConf.length - 1 - i];
          nextMatches.push({
            id: `po_s${bracket.season}_r${nextRound}_${conf}_m${i + 1}`,
            round: nextRound,
            roundName: rName,
            conference: conf,
            homeSeed: hi.seed,
            awaySeed: lo.seed,
            homeTeamId: hi.teamId,
            awayTeamId: lo.teamId,
            played: false,
            network: sanitizeCommissionerFixtureNetwork(undefined, bracket.era, nextRound + mIdx++),
          });
        }
        if (orderedConf.length % 2 === 1) {
          const bye = orderedConf[pairs];
          nextMatches.push({
            id: `po_s${bracket.season}_r${nextRound}_${conf}_bye`,
            round: nextRound,
            roundName: rName,
            conference: conf,
            homeSeed: bye.seed,
            homeTeamId: bye.teamId,
            awayTeamId: 'BYE',
            played: true,
            isBye: true,
            winnerTeamId: bye.teamId,
          });
        }
      }
    }
  } else {
    const ordered =
      cfg.playoffReseedEnabled !== false
        ? [...winners].sort((a, b) => a.seed - b.seed)
        : winners;
    const pairs = Math.floor(ordered.length / 2);
    for (let i = 0; i < pairs; i++) {
      const hi = ordered[i];
      const lo = ordered[ordered.length - 1 - i];
      nextMatches.push({
        id: `po_s${bracket.season}_r${nextRound}_m${i + 1}`,
        round: nextRound,
        roundName: rName,
        homeSeed: hi.seed,
        awaySeed: lo.seed,
        homeTeamId: hi.teamId,
        awayTeamId: lo.teamId,
        played: false,
        network: sanitizeCommissionerFixtureNetwork(undefined, bracket.era, nextRound + i),
      });
    }
    if (ordered.length % 2 === 1) {
      const bye = ordered[pairs];
      nextMatches.push({
        id: `po_s${bracket.season}_r${nextRound}_bye`,
        round: nextRound,
        roundName: rName,
        homeSeed: bye.seed,
        homeTeamId: bye.teamId,
        awayTeamId: 'BYE',
        played: true,
        isBye: true,
        winnerTeamId: bye.teamId,
      });
    }
  }
  bracket.currentRound = nextRound;
  bracket.matchups = [...bracket.matchups, ...nextMatches];
  next.commissionerConfig = { ...cfg, playoffBracket: bracket };
  next.updatedAt = Date.now();
  return next;
}

export function recordCommissionerPlayoffMatchResult(
  save: CareerSave,
  matchupId: string,
  awayPts: number,
  homePts: number,
  opts?: { wasReffed?: boolean }
): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  if (!cfg.playoffBracket) return save;
  const bracket: CommissionerPlayoffBracket = JSON.parse(JSON.stringify(cfg.playoffBracket));
  const target = bracket.matchups.find((m) => m.id === matchupId);
  if (!target || target.played || target.isBye) return save;

  const safeAway = Math.max(0, Math.round(awayPts));
  let safeHome = Math.max(0, Math.round(homePts));
  if (safeAway === safeHome) safeHome += 3;
  const aTeam = getTeamByIdForEra(target.awayTeamId, bracket.era, save.selectedState);
  const hTeam = getTeamByIdForEra(target.homeTeamId, bracket.era, save.selectedState);
  target.played = true;
  target.awayScore = safeAway;
  target.homeScore = safeHome;
  target.winnerTeamId = safeHome >= safeAway ? target.homeTeamId : target.awayTeamId;
  const ov = cfg.teamOvrOverrides ?? {};
  target.boxScore = generateCommissionerBoxScore(
    aTeam,
    hTeam,
    safeAway,
    safeHome,
    cfg.scoringBoostPct ?? 0,
    {
      away: ov[target.awayTeamId],
      home: ov[target.homeTeamId],
    },
    {
      onFieldRules: cfg.onFieldRules,
      awayStrategy: cfg.teamStrategies?.[target.awayTeamId],
      homeStrategy: cfg.teamStrategies?.[target.homeTeamId],
      awayRoster: cfg.rosters?.[target.awayTeamId],
      homeRoster: cfg.rosters?.[target.homeTeamId],
    }
  );
  const nextStats = accumulateBoxScoreStats(
    cfg.playerStats,
    target.boxScore,
    target.awayTeamId,
    target.homeTeamId
  );
  const historyFix: CommissionerFixture = {
    id: target.id,
    week: save.week,
    awayTeamId: target.awayTeamId,
    homeTeamId: target.homeTeamId,
    network: target.network ?? 'CBS',
    played: true,
    awayScore: safeAway,
    homeScore: safeHome,
    watchedLive: true,
    boxScore: target.boxScore,
  };
  const prevApproval = typeof cfg.approvalRating === 'number' ? cfg.approvalRating : 75;
  const updatedSave: CareerSave = {
    ...save,
    commissionerConfig: {
      ...cfg,
      gamesWatchedLive: (cfg.gamesWatchedLive ?? 0) + 1,
      gamesReffed: (cfg.gamesReffed ?? 0) + (opts?.wasReffed ? 1 : 0),
      approvalRating: Math.min(100, prevApproval + (opts?.wasReffed ? 2 : 1)),
      playerStats: nextStats,
      completedFixturesHistory: [historyFix, ...(cfg.completedFixturesHistory ?? [])].slice(0, 80),
    },
  };
  return finalizePlayoffRoundIfReady(updatedSave, bracket);
}

export function advanceCommissionerPlayoffRound(save: CareerSave): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const bracket: CommissionerPlayoffBracket = cfg.playoffBracket
    ? JSON.parse(JSON.stringify(cfg.playoffBracket))
    : buildCommissionerPlayoffBracket(save);
  if (bracket.completed) return save;

  const overrides = cfg.teamOvrOverrides ?? {};
  const chaos = cfg.upsetChaosLevel ?? 'NORMAL';
  const chaosSwing = chaos === 'CHAOS' ? 22 : chaos === 'LOW' ? 9 : 15;
  const foInfluence = Math.max(0, Math.min(150, cfg.frontOfficeInfluencePct ?? 100)) / 100;
  const strWeight = (chaos === 'CHAOS' ? 0.55 : chaos === 'LOW' ? 1.3 : 0.95) * foInfluence;
  const touchbackBonus = ((cfg.touchbackYardLine ?? 25) - 25) * 0.22;
  const scoreScale = 1 + (cfg.scoringBoostPct ?? 0) / 100;
  let nextStats = { ...(cfg.playerStats ?? {}) };
  const newlyCompleted: CommissionerFixture[] = [];

  for (const m of bracket.matchups) {
    if (m.round !== bracket.currentRound || m.played || m.isBye) continue;
    const aT = getTeamByIdForEra(m.awayTeamId, bracket.era, save.selectedState);
    const hT = getTeamByIdForEra(m.homeTeamId, bracket.era, save.selectedState);
    const aStratPo = cfg.teamStrategies?.[aT.id];
    const hStratPo = cfg.teamStrategies?.[hT.id];
    const aOff = (overrides[aT.id]?.offense ?? aT.offense) + (aStratPo?.offAdj ?? 0);
    const aDef = (overrides[aT.id]?.defense ?? aT.defense) + (aStratPo?.defAdj ?? 0);
    const hOff = (overrides[hT.id]?.offense ?? hT.offense) + (hStratPo?.offAdj ?? 0);
    const hDef = (overrides[hT.id]?.defense ?? hT.defense) + (hStratPo?.defAdj ?? 0);
    const base = (bracket.era === 'NFL' ? 21 : bracket.era === 'COLLEGE' ? 24 : 19) + touchbackBonus;
    let aPts = Math.max(
      3,
      Math.min(64, Math.round((base + (aOff - hDef) * strWeight + (aOff - 6) * 0.25 + bellRand() * chaosSwing) * scoreScale))
    );
    let hPts = Math.max(
      3,
      Math.min(64, Math.round((base + 1.2 + (hOff - aDef) * strWeight + (hOff - 6) * 0.25 + bellRand() * chaosSwing) * scoreScale))
    );
    if (aPts === hPts) {
      if (hOff + hDef + Math.random() * 4 >= aOff + aDef) hPts += 3;
      else aPts += 3;
    }
    m.played = true;
    m.awayScore = aPts;
    m.homeScore = hPts;
    m.winnerTeamId = hPts >= aPts ? m.homeTeamId : m.awayTeamId;
    m.boxScore = generateCommissionerBoxScore(
      aT,
      hT,
      aPts,
      hPts,
      cfg.scoringBoostPct ?? 0,
      {
        away: overrides[aT.id],
        home: overrides[hT.id],
      },
      {
        onFieldRules: cfg.onFieldRules,
        awayStrategy: aStratPo,
        homeStrategy: hStratPo,
        awayRoster: cfg.rosters?.[aT.id],
        homeRoster: cfg.rosters?.[hT.id],
      }
    );
    nextStats = accumulateBoxScoreStats(nextStats, m.boxScore, m.awayTeamId, m.homeTeamId);
    newlyCompleted.push({
      id: m.id,
      week: save.week,
      awayTeamId: m.awayTeamId,
      homeTeamId: m.homeTeamId,
      network: m.network ?? 'CBS',
      played: true,
      awayScore: aPts,
      homeScore: hPts,
      boxScore: m.boxScore,
    });
  }
  const updatedSave: CareerSave = {
    ...save,
    commissionerConfig: {
      ...cfg,
      playerStats: nextStats,
      completedFixturesHistory: [...newlyCompleted, ...(cfg.completedFixturesHistory ?? [])].slice(0, 80),
    },
  };
  return finalizePlayoffRoundIfReady(updatedSave, bracket);
}

export function applyRandomTeamStrengthDrift(
  save: CareerSave,
  customMagnitude?: number
): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const driftPct = Math.max(0, Math.min(30, customMagnitude ?? cfg.teamStrengthDriftPct ?? 10));
  const pool = getCommissionerPool(save);
  const prevOv = cfg.teamOvrOverrides ?? {};
  const nextOv: Record<string, { offense: number; defense: number }> = { ...prevOv };
  const maxStep = Math.max(1, Math.round((driftPct / 100) * 10));
  let shiftedCount = 0;

  for (const t of pool) {
    if (driftPct === 0) break;
    const baseOff = prevOv[t.id]?.offense ?? t.offense;
    const baseDef = prevOv[t.id]?.defense ?? t.defense;
    const dOff = Math.floor(Math.random() * (maxStep * 2 + 1)) - maxStep;
    const dDef = Math.floor(Math.random() * (maxStep * 2 + 1)) - maxStep;
    const nOff = Math.max(2, Math.min(10, baseOff + dOff));
    const nDef = Math.max(2, Math.min(10, baseDef + dDef));
    if (nOff !== baseOff || nDef !== baseDef) shiftedCount += 1;
    nextOv[t.id] = { offense: nOff, defense: nDef };
  }

  return updateCommissionerRules(save, {
    configPatch: { teamOvrOverrides: nextOv },
    ruleTitle: `SEMI-RANDOM STRENGTH DRIFT (±${maxStep})`,
    ruleSummary: `${shiftedCount} clubs experienced organic roster/coaching rating shifts.`,
  });
}

export function resetCommissionerTeamStrengths(save: CareerSave): CareerSave {
  return updateCommissionerRules(save, {
    configPatch: { teamOvrOverrides: {} },
    ruleTitle: 'TEAM RATINGS RESET TO BASELINE',
    ruleSummary: 'Cleared all commissioner strength overrides and drift adjustments.',
  });
}

export function enterCommissionerOffseason(save: CareerSave): CareerSave {
  let next: CareerSave = JSON.parse(JSON.stringify(save));
  const cfg = next.commissionerConfig ?? createDefaultCommissionerConfig(next.era);
  if (cfg.offseasonProcessedSeason === next.seasonNumber && cfg.seasonPhase === 'OFFSEASON') {
    return next;
  }

  if ((cfg.teamStrengthDriftPct ?? 0) > 0) {
    next = applyRandomTeamStrengthDrift(next);
  }
  const latestCfg = next.commissionerConfig ?? cfg;
  const currentRosters = ensureCommissionerRosters(next);
  const nextRosters: Record<string, CommissionerRosterPlayer[]> = {};
  const newRetired: CommissionerRetiredPlayer[] = [];
  const newProgression: CommissionerProgressionEntry[] = [];
  const retiringSeason = next.seasonNumber;
  const nextSeasonNum = next.seasonNumber + 1;

  for (const [teamId, players] of Object.entries(currentRosters)) {
    const survivors: CommissionerRosterPlayer[] = [];
    const qbCount = players.filter((p) => normalizeRosterPos(p.position) === 'QB').length;
    let qbRetireGuard = qbCount;

    for (const p of players) {
      const nextAge = (p.age ?? 25) + 1;
      const pos = normalizeRosterPos(p.position);
      const oldRating = p.rating;

      // Realistic NFL retirement odds by position & age
      let retireChance = 0;
      if (pos === 'QB') {
        if (nextAge >= 42) retireChance = 0.85;
        else if (nextAge >= 40) retireChance = 0.55;
        else if (nextAge >= 38) retireChance = 0.3;
        else if (nextAge >= 36) retireChance = 0.12;
      } else if (pos === 'RB') {
        if (nextAge >= 34) retireChance = 0.78;
        else if (nextAge >= 32) retireChance = 0.42;
        else if (nextAge >= 30) retireChance = 0.15;
      } else if (pos === 'K' || pos === 'P') {
        if (nextAge >= 41) retireChance = 0.65;
        else if (nextAge >= 38) retireChance = 0.25;
      } else if (pos === 'WR' || pos === 'TE' || pos === 'DB') {
        if (nextAge >= 36) retireChance = 0.75;
        else if (nextAge >= 34) retireChance = 0.4;
        else if (nextAge >= 32) retireChance = 0.14;
      } else {
        if (nextAge >= 37) retireChance = 0.75;
        else if (nextAge >= 35) retireChance = 0.42;
        else if (nextAge >= 33) retireChance = 0.15;
      }
      if (oldRating <= 1.8 && nextAge >= 29) retireChance = Math.max(retireChance, 0.28);

      const canRetire = pos !== 'QB' || qbRetireGuard > 1;
      if (canRetire && retireChance > 0 && Math.random() < retireChance) {
        if (pos === 'QB') qbRetireGuard -= 1;
        newRetired.push({
          id: `ret_s${retiringSeason}_${teamId}_${p.id}`,
          season: retiringSeason,
          teamId,
          playerName: p.name,
          position: pos,
          age: nextAge - 1,
          finalRating: oldRating,
          peakNote: oldRating >= 4.2 ? 'HOF TRACK' : oldRating >= 3.2 ? 'STARTER' : 'VETERAN',
        });
        continue;
      }

      // Progression, Boom/Bust rookies, Prime steady, and Veteran decline
      let delta = 0;
      let tag: CommissionerProgressionEntry['tag'] = 'STEADY';
      if (nextAge <= 25 || p.isRookie) {
        const traj = p.trajectory ?? (Math.random() < 0.16 ? 'BUST' : Math.random() < 0.18 ? 'BOOM' : 'NORMAL');
        if (traj === 'BUST') {
          delta = -(0.2 + Math.random() * 0.5);
          tag = 'BUST';
        } else if (traj === 'BOOM') {
          delta = 0.4 + Math.random() * 0.5;
          tag = 'BREAKOUT';
        } else {
          const potGap = Math.max(0, (p.potential ?? oldRating) - oldRating);
          delta = potGap > 0.2 ? 0.1 + Math.random() * 0.35 : (Math.random() - 0.3) * 0.3;
          tag = delta >= 0.4 ? 'BREAKOUT' : delta >= 0.1 ? 'RISING' : delta <= -0.2 ? 'DECLINE' : 'STEADY';
        }
      } else if (nextAge <= 28) {
        delta = (Math.random() - 0.45) * 0.4;
        tag = delta >= 0.15 ? 'RISING' : delta <= -0.15 ? 'DECLINE' : 'STEADY';
      } else if (nextAge <= 31) {
        delta = -(Math.random() * 0.45) + 0.05;
        tag = delta <= -0.2 ? 'DECLINE' : 'STEADY';
      } else {
        delta = -(0.15 + Math.random() * 0.5);
        tag = 'DECLINE';
      }

      const newRating = Math.round(Math.max(1.0, Math.min(5.0, oldRating + delta)) * 10) / 10;
      const actualDelta = Math.round((newRating - oldRating) * 10) / 10;
      const nextPot = Math.max(newRating, Math.round(((p.potential ?? newRating) - (nextAge >= 29 ? 0.2 : 0)) * 10) / 10);

      survivors.push({
        ...p,
        age: nextAge,
        yearsPro: (p.yearsPro ?? 0) + 1,
        rating: newRating,
        potential: nextPot,
        injuredWeeks: 0,
        injuryLabel: undefined,
        isRookie: false,
        lastDelta: actualDelta,
        devTag: tag,
      });

      if (tag === 'BREAKOUT' || tag === 'BUST' || Math.abs(actualDelta) >= 0.3) {
        newProgression.push({
          id: `prog_s${nextSeasonNum}_${teamId}_${p.id}`,
          season: nextSeasonNum,
          teamId,
          playerName: p.name,
          position: pos,
          age: nextAge,
          oldRating,
          newRating,
          delta: actualDelta,
          tag,
          isRookie: Boolean(p.isRookie),
        });
      }
    }

    // Backfill core starters if retirements left a position empty
    for (const corePos of ['QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'DB']) {
      if (!survivors.some((p) => normalizeRosterPos(p.position) === corePos)) {
        const repRating = Math.round((2.0 + Math.random() * 0.8) * 10) / 10;
        survivors.push({
          id: `rep_s${nextSeasonNum}_${teamId}_${corePos}_${Math.random().toString(36).slice(2, 6)}`,
          name: randomName(),
          position: corePos,
          jersey: Math.floor(Math.random() * 88) + 2,
          rating: repRating,
          potential: Math.min(4.2, Math.round((repRating + 0.6) * 10) / 10),
          age: 22 + Math.floor(Math.random() * 3),
          isRookie: true,
          yearsPro: 0,
          trajectory: Math.random() < 0.2 ? 'BOOM' : Math.random() < 0.2 ? 'BUST' : 'NORMAL',
        });
      }
    }

    nextRosters[teamId] = sortTeamRosterDepthChart(survivors);
  }

  const sortedProg = newProgression
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 80);
  const breakoutCt = sortedProg.filter((x) => x.tag === 'BREAKOUT').length;
  const bustCt = sortedProg.filter((x) => x.tag === 'BUST').length;

  next.commissionerConfig = {
    ...latestCfg,
    seasonPhase: 'OFFSEASON',
    offseasonProcessedSeason: next.seasonNumber,
    rosters: nextRosters,
    retiredPlayersLog: [...newRetired, ...(latestCfg.retiredPlayersLog ?? [])].slice(0, 120),
    progressionReport: sortedProg,
    injuryLog: [],
    draftState: latestCfg.draftState?.season === next.seasonNumber ? latestCfg.draftState : undefined,
    freeAgentPool: generateCommissionerFreeAgents(next),
  };

  next.newsFeed = [
    {
      id: `news_comm_offseason_${next.seasonNumber}_${Date.now()}`,
      week: next.week,
      headline: `SEASON ${next.seasonNumber} OFFSEASON & DRAFT STAGE OPEN!`,
      body: `${newRetired.length} retired · ${breakoutCt} breakouts · ${bustCt} busts. Review retirements, sign free agents, and run the Rookie Draft before kicking off Season ${nextSeasonNum}!`,
    },
    ...(next.newsFeed || []).slice(0, 24),
  ];
  next.updatedAt = Date.now();
  return next;
}

export function startNextCommissionerSeason(save: CareerSave): CareerSave {
  const baseCfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  // Ensure retirements/progression/aging run once even if user skips directly to next season
  let next: CareerSave =
    baseCfg.offseasonProcessedSeason === save.seasonNumber
      ? JSON.parse(JSON.stringify(save))
      : enterCommissionerOffseason(save);
  const cfg = next.commissionerConfig ?? createDefaultCommissionerConfig(next.era);

  const freshStandings: Record<string, StandingsRow> = {};
  for (const id of Object.keys(next.standings || {})) {
    freshStandings[id] = {
      teamId: id,
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      opponentsPlayed: [],
      opponentsBeaten: [],
      opponentsLostTo: [],
    };
  }
  next.seasonNumber += 1;
  next.eraYear += 1;
  next.week = 1;
  next.standings = freshStandings;
  next.commissionerConfig = {
    ...cfg,
    seasonPhase: 'REGULAR_SEASON',
    offseasonProcessedSeason: undefined,
    injuryLog: [],
    playerStats: {},
    completedFixturesHistory: [],
    playoffBracket: undefined,
    draftState: undefined,
    tradeQueue: [],
    freeAgentPool: generateCommissionerFreeAgents(next),
    approvalRating: Math.min(100, (cfg.approvalRating ?? 75) + 2),
  };
  next.commissionerFixtures = generateCommissionerWeekFixtures(next, 1);
  next.newsFeed = [
    {
      id: `news_comm_new_season_${next.seasonNumber}_${Date.now()}`,
      week: 1,
      headline: `SEASON ${next.seasonNumber} KICKS OFF!`,
      body: `Drafted rookies integrated, standings reset, and Week 1 slate ready!`,
    },
    ...(next.newsFeed || []).slice(0, 24),
  ];
  next.updatedAt = Date.now();
  return next;
}

export function parseCommissionerRuleEffect(
  title: string,
  description: string = '',
  _category?: CommissionerRuleCategory
): {
  configPatch: Partial<CommissionerConfig>;
  savePatch: Partial<CareerSave>;
  summary: string;
  hasRealEffect: boolean;
} {
  const text = `${title} ${description}`.toLowerCase();
  const configPatch: Partial<CommissionerConfig> = {};
  const savePatch: Partial<CareerSave> = {};
  const effects: string[] = [];

  // Playoff size (e.g. "4 team playoff", "expand playoffs to 16", "12-team CFP")
  const playoffMatch = text.match(/(?:playoff|postseason|cfp|bracket).{0,24}\b(4|6|8|12|14|16)\b/) ||
    text.match(/\b(4|6|8|12|14|16)\s*[- ]?teams?\s*(?:playoff|postseason|cfp|bracket)/);
  if (playoffMatch) {
    const n = Number(playoffMatch[1]);
    configPatch.playoffTeams = n;
    effects.push(`PLAYOFFS → ${n} TEAMS`);
  }
  if (/no\s+(?:first[- ]round\s+)?byes?|ban\s+byes?|remove\s+byes?|eliminate\s+byes?/.test(text)) {
    configPatch.playoffByeEnabled = false;
    effects.push('BYES → OFF');
  } else if (/(?:enable|restore|add|grant)\s+.*byes?/.test(text)) {
    configPatch.playoffByeEnabled = true;
    effects.push('BYES → ON');
  }
  if (/no\s+reseed|disable\s+reseed|fixed\s+bracket/.test(text)) {
    configPatch.playoffReseedEnabled = false;
    effects.push('RESEED → OFF');
  } else if (/\breseed/.test(text)) {
    configPatch.playoffReseedEnabled = true;
    effects.push('RESEED → ON');
  }

  // Touchback yard line (20, 25, 30, 35)
  const tbMatch =
    text.match(/\b(20|25|30|35)\s*[- ]?(?:yard|yd)(?:\s+line)?\s*touchback/) ||
    text.match(/touchback.{0,24}\b(20|25|30|35)\b(?!\s*%)/);
  if (tbMatch) {
    const yd = Number(tbMatch[1]) as 20 | 25 | 30 | 35;
    configPatch.touchbackYardLine = yd;
    effects.push(`TOUCHBACK → ${yd}-YD LINE`);
  }

  // Kickoff format
  if (/fair\s*catch\s*kickoff|eliminate\s+kickoff|ban\s+kickoff|no\s+returns?/.test(text)) {
    configPatch.kickoffFormat = 'FAIR_CATCH';
    effects.push('KICKOFF → FAIR CATCH');
  } else if (/dynamic\s+kickoff|new\s+kickoff|landing\s+zone/.test(text)) {
    configPatch.kickoffFormat = 'DYNAMIC';
    effects.push('KICKOFF → DYNAMIC');
  } else if (/classic\s+kickoff|old\s+kickoff|traditional\s+kickoff/.test(text)) {
    configPatch.kickoffFormat = 'CLASSIC';
    effects.push('KICKOFF → CLASSIC');
  }

  // Extra point / PAT rule
  if (/abolish\s+(?:kicked\s+)?(?:extra\s+points?|pats?)|ban\s+(?:kicked\s+)?(?:extra\s+points?|pats?)|must\s+go\s+for\s+2|only\s+2[- ]?point/.test(text)) {
    configPatch.extraPointRule = 'MUST_GO_FOR_2';
    effects.push('PAT → MUST GO FOR 2');
  } else if (/long(?:er)?\s+(?:xp|pat|extra\s+point)|back\s+up\s+(?:xp|pat|extra\s+point)/.test(text)) {
    configPatch.extraPointRule = 'LONG_XP';
    effects.push('PAT → LONG XP');
  } else if (/standard\s+(?:xp|pat|extra\s+point)|classic\s+(?:xp|pat|extra\s+point)/.test(text)) {
    configPatch.extraPointRule = 'STANDARD';
    effects.push('PAT → STANDARD');
  }

  // Draft rules
  if (/\blottery\b/.test(text)) {
    configPatch.draftOrderMode = 'LOTTERY';
    effects.push('DRAFT ORDER → LOTTERY');
  } else if (/\bsnake\s+draft|\bsnake\b/.test(text)) {
    configPatch.draftOrderMode = 'SNAKE';
    effects.push('DRAFT ORDER → SNAKE');
  } else if (/random\s+draft/.test(text)) {
    configPatch.draftOrderMode = 'RANDOM';
    effects.push('DRAFT ORDER → RANDOM');
  } else if (/worst[- ]first/.test(text)) {
    configPatch.draftOrderMode = 'WORST_FIRST';
    effects.push('DRAFT ORDER → WORST FIRST');
  }
  const roundsMatch = text.match(/draft.{0,20}\b(1|3|5|7)\s*rounds?/) || text.match(/\b(1|3|5|7)\s*[- ]?rounds?\s*draft/);
  if (roundsMatch) {
    const r = Number(roundsMatch[1]);
    configPatch.draftRounds = r;
    effects.push(`DRAFT → ${r} ROUNDS`);
  }
  if (/ban\s+.*pick\s+trad|no\s+pick\s+trad/.test(text)) {
    configPatch.draftPickTradingEnabled = false;
    effects.push('PICK TRADING → OFF');
  } else if (/allow\s+.*pick\s+trad|enable\s+.*pick\s+trad/.test(text)) {
    configPatch.draftPickTradingEnabled = true;
    effects.push('PICK TRADING → ON');
  }

  // Team strength drift %
  const driftMatch = text.match(/(?:drift|chaos|parity|random).{0,24}\b(\d{1,2})\s*%/) ||
    text.match(/\b(\d{1,2})\s*%\s*(?:drift|random|parity|shift)/);
  if (driftMatch) {
    const d = Math.max(0, Math.min(30, Number(driftMatch[1])));
    configPatch.teamStrengthDriftPct = d;
    effects.push(`TEAM DRIFT → ${d}%`);
  } else if (/freeze\s+strength|no\s+drift|stop\s+drift/.test(text)) {
    configPatch.teamStrengthDriftPct = 0;
    effects.push('TEAM DRIFT → 0%');
  }

  // Front office influence %
  const foMatch = text.match(/(?:front\s+office|fo|roster)\s+influence.{0,20}\b(\d{1,3})\s*%/);
  if (foMatch) {
    const f = Math.max(0, Math.min(150, Number(foMatch[1])));
    configPatch.frontOfficeInfluencePct = f;
    effects.push(`FO INFLUENCE → ${f}%`);
  }

  // Salary cap
  if (/no\s+salary\s+cap|abolish\s+(?:salary\s+)?cap|remove\s+(?:salary\s+)?cap|ban\s+(?:salary\s+)?cap/.test(text)) {
    configPatch.salaryCapEnabled = false;
    effects.push('SALARY CAP → OFF');
  } else if (/restore\s+(?:salary\s+)?cap|enable\s+(?:salary\s+)?cap|hard\s+cap/.test(text)) {
    configPatch.salaryCapEnabled = true;
    effects.push('SALARY CAP → ON');
  }

  // Scoring boost
  if (/high[- ]?scoring|double\s+(?:points|scoring|tds?|field\s+goals?)|arcade\s+scoring|offense\s+explosion/.test(text)) {
    configPatch.scoringBoostPct = 30;
    effects.push('SCORING BOOST → +30%');
  } else if (/dead\s+ball|low[- ]?scoring|defense\s+era|grit\s+era/.test(text)) {
    configPatch.scoringBoostPct = -20;
    effects.push('SCORING BOOST → -20%');
  }

  // Upset chaos level
  if (/upset\s+chaos|max\s+chaos|pure\s+chaos|wild\s+upsets?/.test(text)) {
    configPatch.upsetChaosLevel = 'CHAOS';
    effects.push('UPSET CHAOS → CHAOS');
  } else if (/chalk|no\s+upsets?|low\s+chaos/.test(text)) {
    configPatch.upsetChaosLevel = 'LOW';
    effects.push('UPSET CHAOS → LOW');
  }

  // Overtime mode
  if (/college\s+overtime|college\s+ot/.test(text)) {
    configPatch.overtimeMode = 'COLLEGE';
    effects.push('OVERTIME → COLLEGE');
  } else if (/shootout\s+overtime|shootout\s+ot|sudden\s+death\s+shootout/.test(text)) {
    configPatch.overtimeMode = 'SHOOTOUT';
    effects.push('OVERTIME → SHOOTOUT');
  } else if (/nfl\s+overtime|nfl\s+ot/.test(text)) {
    configPatch.overtimeMode = 'NFL';
    effects.push('OVERTIME → NFL');
  }

  // Injuries / Weather
  if (/no\s+injur|ban\s+injur|low\s+injur/.test(text)) {
    configPatch.injuryRate = 'LOW';
    effects.push('INJURIES → LOW');
  } else if (/high\s+injur|brutal\s+injur/.test(text)) {
    configPatch.injuryRate = 'HIGH';
    effects.push('INJURIES → HIGH');
  }
  if (/dome\s+only|clear\s+weather|no\s+rain|low\s+weather/.test(text)) {
    configPatch.weatherRate = 'LOW';
    effects.push('WEATHER → LOW');
  } else if (/snow\s+bowls?|bad\s+weather|storm\s+league|high\s+weather/.test(text)) {
    configPatch.weatherRate = 'HIGH';
    effects.push('WEATHER → HIGH');
  }

  // --- LIVE ON-FIELD RULES (actually enforced inside Retro Bowl gameplay & sim!) ---
  const onField: CommissionerOnFieldRules = {};
  const labels: string[] = [];

  // Down & distance patterns: "every play is 4th &6", "4th and 6", "always 3rd & 15", "only 4th down"
  const downDistMatch = text.match(/\b(1st|2nd|3rd|4th)\s*(?:&|and|\/|-)\s*(\d{1,2})\b/i);
  if (downDistMatch) {
    const dStr = downDistMatch[1].toLowerCase();
    const downNum = (dStr === '1st' ? 1 : dStr === '2nd' ? 2 : dStr === '3rd' ? 3 : 4) as 1 | 2 | 3 | 4;
    const yds = Math.max(1, Math.min(35, Number(downDistMatch[2])));
    onField.forceDown = downNum;
    onField.forceYardsToGo = yds;
    labels.push(`EVERY PLAY ${dStr.toUpperCase()} & ${yds}`);
    effects.push(`ON-FIELD: ${dStr.toUpperCase()} & ${yds}`);
  } else {
    const downOnlyMatch = text.match(/(?:every\s+play|always|only|start\s+on)\s+(?:is\s+)?(1st|2nd|3rd|4th)\s+down/i);
    if (downOnlyMatch) {
      const dStr = downOnlyMatch[1].toLowerCase();
      onField.forceDown = (dStr === '1st' ? 1 : dStr === '2nd' ? 2 : dStr === '3rd' ? 3 : 4) as 1 | 2 | 3 | 4;
      labels.push(`EVERY PLAY ${dStr.toUpperCase()} DOWN`);
      effects.push(`ON-FIELD: ${dStr.toUpperCase()} DOWN`);
    }
    const ydsOnlyMatch = text.match(/\b(\d{1,2})\s*(?:yards?|yds?)\s*(?:to\s+go|for\s+(?:a\s+)?first)/i);
    if (ydsOnlyMatch) {
      const yds = Math.max(1, Math.min(35, Number(ydsOnlyMatch[1])));
      onField.forceYardsToGo = yds;
      labels.push(`${yds} YDS TO GO`);
      effects.push(`ON-FIELD: ${yds} YDS TO GO`);
    }
  }

  // Explicit turnover on downs when short overrides retry; otherwise allow explicit retry rules
  if (/(?:turnover|to)\s+on\s+downs?|turn(?:s)?\s+(?:it\s+)?over|short\s+(?:is|means|=)?\s*(?:a\s+)?(?:turnover|to)\b|no\s+retry/.test(text)) {
    onField.retryOnFail = false;
    labels.push('TURNOVER ON DOWNS');
    effects.push('ON-FIELD: TO ON DOWNS');
  } else if (/start\s+again|try\s+again|redo\s+(?:the\s+)?(?:play|drive|down)|retry|unlimited\s+(?:tries|downs|attempts)|dont\s+get\s+it|don't\s+get\s+it|never\s+turn(?:over)?|no\s+turnover/.test(text)) {
    onField.retryOnFail = true;
    labels.push('RETRY ON FAIL');
    effects.push('ON-FIELD: RETRY ON FAIL');
  }

  // No punts / always go for it
  if (/no\s+punt|ban\s+punt|always\s+go\s+for\s+it|must\s+go\s+for\s+it|forbid\s+punt/.test(text)) {
    onField.noPunts = true;
    labels.push('NO PUNTS');
    effects.push('ON-FIELD: NO PUNTS');
  }

  // No field goals / only touchdowns
  if (/no\s+field\s+goal|no\s+fg|ban\s+field\s+goal|only\s+touchdown|only\s+td/.test(text)) {
    onField.noFieldGoals = true;
    labels.push('NO FIELD GOALS');
    effects.push('ON-FIELD: NO FGs');
  }

  // Mercy rule diff
  const mercyMatch = text.match(/mercy(?:\s+rule)?(?:\s+at|\s+by)?\s*(\d{1,2})\b/);
  if (mercyMatch) {
    const diff = Math.max(7, Math.min(56, Number(mercyMatch[1])));
    onField.mercyRuleDiff = diff;
    labels.push(`MERCY +${diff}`);
    effects.push(`MERCY RULE: ${diff} PTS`);
  }

  // Points per TD / FG
  const tdPtsMatch = text.match(/(?:touchdowns?|tds?)\s*(?:are\s+)?(?:worth|=)\s*(\d{1,2})\b/);
  if (tdPtsMatch) {
    const pts = Math.max(3, Math.min(20, Number(tdPtsMatch[1])));
    onField.pointsPerTd = pts;
    labels.push(`TD = ${pts} PTS`);
    effects.push(`TD = ${pts} PTS`);
  }
  const fgPtsMatch = text.match(/(?:field\s+goals?|fgs?)\s*(?:are\s+)?(?:worth|=)\s*(\d{1,2})\b/);
  if (fgPtsMatch) {
    const pts = Math.max(1, Math.min(15, Number(fgPtsMatch[1])));
    onField.pointsPerFg = pts;
    labels.push(`FG = ${pts} PTS`);
    effects.push(`FG = ${pts} PTS`);
  }

  // Starting yard line
  const startYdMatch = text.match(/(?:start|begin|spot)(?:\s+drives?)?\s+(?:at|on)\s+(?:the\s+)?(\d{1,2})\b/);
  if (startYdMatch) {
    const yd = Math.max(10, Math.min(80, Number(startYdMatch[1])));
    onField.startingYardLine = yd;
    labels.push(`START @ ${yd}`);
    effects.push(`START @ ${yd}-YD LINE`);
  }

  if (configPatch.extraPointRule === 'MUST_GO_FOR_2') {
    onField.alwaysGoForTwo = true;
  }

  // Max downs (e.g. "3 downs", "cfl 3 downs", "5 downs", "only 2 downs")
  const maxDownsMatch = text.match(/(?:only\s+|cfl\s+|max\s+)?\b([1-6])\s+downs?\b/i);
  if (maxDownsMatch && !downDistMatch) {
    const md = Math.max(1, Math.min(6, Number(maxDownsMatch[1])));
    onField.maxDowns = md;
    labels.push(`MAX ${md} DOWNS`);
    effects.push(`ON-FIELD: MAX ${md} DOWNS`);
  }

  // No turnovers / keep possession on picks & fumbles
  if (/no\s+(?:interceptions?|picks?|turnovers?)|turnovers?\s+off|ban\s+(?:interceptions?|turnovers?)|keep\s+possession/.test(text)) {
    onField.noTurnovers = true;
    labels.push('NO TURNOVERS');
    effects.push('ON-FIELD: NO TURNOVERS');
  }

  // Play style ban ("no passing", "run only", "no rushing", "pass only")
  if (/no\s+pass(?:ing)?|ban\s+(?:the\s+)?(?:forward\s+)?pass|run\s+only|rush\s+only/.test(text)) {
    onField.playStyleBan = 'NO_PASS';
    labels.push('RUN ONLY (NO PASS)');
    effects.push('ON-FIELD: NO PASSING');
  } else if (/no\s+rush(?:ing)?|no\s+run\s+plays?|ban\s+(?:the\s+)?run|pass\s+only|air\s+raid\s+only/.test(text)) {
    onField.playStyleBan = 'NO_RUSH';
    labels.push('PASS ONLY (NO RUSH)');
    effects.push('ON-FIELD: NO RUSHING');
  }

  // Red zone start
  if (/red\s*zone\s+(?:every\s+drive|only|start)|start\s+in\s+(?:the\s+)?red\s*zone/.test(text)) {
    onField.redZoneStart = true;
    labels.push('RED ZONE START');
    effects.push('ON-FIELD: RED ZONE START');
  }

  // No sacks
  if (/no\s+sacks?|ban\s+sacks?|protected\s+qb/.test(text)) {
    onField.noSacks = true;
    labels.push('NO SACKS');
    effects.push('ON-FIELD: NO SACKS');
  }

  if (labels.length > 0) {
    onField.summaryLabels = labels;
    configPatch.onFieldRules = onField;
  }

  return {
    configPatch,
    savePatch,
    summary:
      effects.length > 0
        ? `APPLIED: ${effects.join(' · ')}`
        : 'USE "AI TRANSLATE RULE" ABOVE TO INTERPRET ANY CUSTOM RULE WITH AI',
    hasRealEffect: effects.length > 0,
  };
}

function captureRollbackSnapshot(
  save: CareerSave,
  cfg: CommissionerConfig,
  configPatch?: Partial<CommissionerConfig>,
  savePatch?: Partial<CareerSave>
): { previousConfig?: Partial<CommissionerConfig>; previousSave?: Partial<CareerSave> } {
  let previousConfig: Partial<CommissionerConfig> | undefined;
  if (configPatch && Object.keys(configPatch).length > 0) {
    previousConfig = {};
    for (const k of Object.keys(configPatch) as Array<keyof CommissionerConfig>) {
      (previousConfig as Record<string, unknown>)[k] = cfg[k];
    }
  }
  let previousSave: Partial<CareerSave> | undefined;
  if (savePatch && Object.keys(savePatch).length > 0) {
    previousSave = {};
    for (const k of Object.keys(savePatch) as Array<keyof CareerSave>) {
      (previousSave as Record<string, unknown>)[k] = save[k];
    }
  }
  return { previousConfig, previousSave };
}

function buildFallbackStrategyPlan(
  title: string,
  category: CommissionerRuleCategory,
  onFieldRules?: CommissionerOnFieldRules
): CommissionerRuleStrategyPlan {
  if (onFieldRules?.playStyleBan === 'NO_PASS') {
    return {
      ruleTitle: title.toUpperCase(),
      favorsStyle: 'RUN',
      offenseShift: -1,
      defenseShift: 1,
      summary: 'Teams are pivoting to heavy personnel, power run sets, and stacked boxes.',
      contenderMove: 'Adding extra blockers and leaning on bell-cow rushers.',
      rebuilderMove: 'Stacking the box and gambling on run blitzes.',
      coachAdjustments: ['Heavy 2-TE packages up across the league.', 'Defenses selling out against inside gaps.'],
    };
  }
  if (onFieldRules?.playStyleBan === 'NO_RUSH' || onFieldRules?.noTurnovers || (onFieldRules?.maxDowns && onFieldRules.maxDowns <= 3)) {
    return {
      ruleTitle: title.toUpperCase(),
      favorsStyle: 'PASS',
      offenseShift: 1,
      defenseShift: -1,
      summary: 'Playbooks are spreading wide with aggressive vertical passing and tempo.',
      contenderMove: 'Targeting mismatch WRs and stretching the seam.',
      rebuilderMove: 'Dialing up deep shots and nickel coverage shells.',
      coachAdjustments: ['Shotgun spread rates climbing sharply.', 'DB depth prioritized in defensive rotations.'],
    };
  }
  if (onFieldRules?.forceDown === 4 || onFieldRules?.noPunts || onFieldRules?.noFieldGoals || onFieldRules?.redZoneStart || (onFieldRules?.pointsPerTd && onFieldRules.pointsPerTd >= 8)) {
    return {
      ruleTitle: title.toUpperCase(),
      favorsStyle: 'AGGRESSIVE',
      offenseShift: 1,
      defenseShift: 0,
      summary: 'Coaches are embracing ultra-aggressive play-calling and high-leverage concepts.',
      contenderMove: 'Scripts emphasize quick-hitting conversion plays.',
      rebuilderMove: 'Going all-in on chunk plays and variance.',
      coachAdjustments: ['Short-yardage playbook expansion.', 'Red-zone disguise packages added league-wide.'],
    };
  }
  if (category === 'SCORING' || category === 'KICKOFF') {
    return {
      ruleTitle: title.toUpperCase(),
      favorsStyle: 'AGGRESSIVE',
      offenseShift: 1,
      defenseShift: 0,
      summary: 'Staffs are reshaping field-position strategy and early-down aggression.',
      contenderMove: 'Chasing explosive drives off shifted starting spots.',
      rebuilderMove: 'Using trick looks and tempo to steal possessions.',
      coachAdjustments: ['Special teams and drive-start scripts revised.'],
    };
  }
  return {
    ruleTitle: title.toUpperCase(),
    favorsStyle: 'BALANCED',
    offenseShift: 0,
    defenseShift: 0,
    summary: `Coaches are adjusting rosters and weekly gameplans around ${title.toUpperCase()}.`,
    contenderMove: 'Fine-tuning depth and matchup efficiency.',
    rebuilderMove: 'Experimenting with scheme tweaks to close the gap.',
    coachAdjustments: ['League-wide film review focused on exploiting the new rule.'],
  };
}

export function applyTeamStrategiesForRule(
  save: CareerSave,
  proposalTitle: string,
  category: CommissionerRuleCategory,
  onFieldRules?: CommissionerOnFieldRules,
  providedPlan?: CommissionerRuleStrategyPlan
): {
  strategyPlan: CommissionerRuleStrategyPlan;
  teamStrategies: Record<string, CommissionerTeamStrategy>;
  activeRuleStrategies: CommissionerRuleStrategyPlan[];
  chatterAdditions: CommissionerChatterItem[];
} {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const ranked = getRankedStandingsTeams(save);
  const total = Math.max(1, ranked.length);
  const cleanTitle = proposalTitle.trim().toUpperCase();
  const basePlan = providedPlan ?? buildFallbackStrategyPlan(cleanTitle, category, onFieldRules);
  const strategyPlan: CommissionerRuleStrategyPlan = {
    ...basePlan,
    ruleTitle: cleanTitle,
  };

  const nextStrategies: Record<string, CommissionerTeamStrategy> = { ...(cfg.teamStrategies ?? {}) };
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const overrides = cfg.teamOvrOverrides ?? {};

  ranked.forEach((team, idx) => {
    const isContender = idx < Math.max(1, Math.floor(total * 0.35));
    const isRebuilder = idx >= Math.floor(total * 0.65);
    const effOff = overrides[team.id]?.offense ?? team.offense ?? 6;
    const effDef = overrides[team.id]?.defense ?? team.defense ?? 6;
    const offHeavy = effOff >= effDef;

    let stance: CommissionerTeamStrategy['stance'] = 'BALANCED';
    let offAdj = 0;
    let defAdj = 0;
    let aggroBoost = 0;

    if (onFieldRules?.playStyleBan === 'NO_PASS' || strategyPlan.favorsStyle === 'RUN') {
      stance = offHeavy || isContender ? 'RUN_HEAVY' : 'DEFENSE_FIRST';
      offAdj = stance === 'RUN_HEAVY' ? 0.55 : -0.15;
      defAdj = stance === 'DEFENSE_FIRST' ? 0.65 : 0.15;
    } else if (onFieldRules?.playStyleBan === 'NO_RUSH' || strategyPlan.favorsStyle === 'PASS') {
      stance = offHeavy ? 'PASS_HEAVY' : 'TEMPO_SPREAD';
      offAdj = offHeavy ? 0.65 : 0.35;
      defAdj = offHeavy ? -0.15 : 0.25;
      aggroBoost = 1;
    } else if (strategyPlan.favorsStyle === 'AGGRESSIVE') {
      stance = isRebuilder ? 'AGGRESSIVE_4TH' : offHeavy ? 'TEMPO_SPREAD' : 'AGGRESSIVE_4TH';
      offAdj = isContender ? 0.45 : 0.25;
      defAdj = isRebuilder ? -0.15 : 0.15;
      aggroBoost = isRebuilder ? 2 : 1;
    } else if (strategyPlan.favorsStyle === 'DEFENSE') {
      stance = 'DEFENSE_FIRST';
      offAdj = -0.15;
      defAdj = 0.65;
    } else {
      stance = offHeavy ? 'PASS_HEAVY' : 'DEFENSE_FIRST';
      offAdj = Math.max(-0.5, Math.min(0.6, strategyPlan.offenseShift * 0.25 + (offHeavy ? 0.2 : -0.1)));
      defAdj = Math.max(-0.5, Math.min(0.6, strategyPlan.defenseShift * 0.25 + (offHeavy ? -0.1 : 0.2)));
    }

    const coachTip =
      strategyPlan.coachAdjustments.length > 0
        ? strategyPlan.coachAdjustments[idx % strategyPlan.coachAdjustments.length]
        : isContender
          ? strategyPlan.contenderMove
          : isRebuilder
            ? strategyPlan.rebuilderMove
            : strategyPlan.summary;

    const summary = isContender
      ? strategyPlan.contenderMove || coachTip
      : isRebuilder
        ? strategyPlan.rebuilderMove || coachTip
        : coachTip;

    nextStrategies[team.id] = {
      teamId: team.id,
      stance,
      ruleTitle: cleanTitle,
      offAdj: Number(offAdj.toFixed(2)),
      defAdj: Number(defAdj.toFixed(2)),
      aggroBoost,
      summary: summary.slice(0, 110),
    };
  });

  const sampleIndices = [0, Math.floor(total / 2), Math.max(0, total - 1)].filter(
    (v, i, arr) => ranked[v] && arr.indexOf(v) === i
  );
  const chatterAdditions: CommissionerChatterItem[] = sampleIndices.map((idx, cIdx) => {
    const t = getTeamByIdForEra(ranked[idx].id, targetEra, save.selectedState);
    const strat = nextStrategies[t.id];
    const stanceLabel = strat ? strat.stance.replace(/_/g, ' ') : 'BALANCED';
    return {
      id: `chatter_rule_${Date.now().toString(36)}_${cIdx}`,
      season: save.seasonNumber,
      week: save.week,
      teamId: t.id,
      speaker: `${t.shortName} HEAD COACH`,
      role: 'COACH',
      text: `New ${cleanTitle} rule is live — shifting to ${stanceLabel}. ${strat?.summary ?? strategyPlan.summary}`,
    };
  });

  const prevPlans = (cfg.activeRuleStrategies ?? []).filter((p) => p.ruleTitle !== cleanTitle);
  return {
    strategyPlan,
    teamStrategies: nextStrategies,
    activeRuleStrategies: [strategyPlan, ...prevPlans].slice(0, 8),
    chatterAdditions,
  };
}

export function voteOnCommissionerRule(
  save: CareerSave,
  params: {
    category: CommissionerRuleCategory;
    title: string;
    description: string;
    savePatch?: Partial<CareerSave>;
    configPatch?: Partial<CommissionerConfig>;
    strategyPlan?: CommissionerRuleStrategyPlan;
    requiredPct?: number; // default 0.6 (or 0.75 for NFL owners)
  }
): { save: CareerSave; proposal: CommissionerRuleProposal } {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const voters = getRankedStandingsTeams(save).slice(0, 32);
  const totalVotes = Math.max(1, voters.length);
  const reqPct = params.requiredPct ?? (save.era === 'NFL' ? 0.66 : 0.6);
  const requiredVotes = Math.ceil(totalVotes * reqPct);

  const hasExplicitPatch =
    (params.configPatch && Object.keys(params.configPatch).length > 0) ||
    (params.savePatch && Object.keys(params.savePatch).length > 0);
  const parsed = !hasExplicitPatch
    ? parseCommissionerRuleEffect(params.title, params.description, params.category)
    : null;
  const rawPatch = hasExplicitPatch ? params.configPatch : parsed?.configPatch;
  const mergedOnField = rawPatch?.onFieldRules
    ? {
        ...(cfg.onFieldRules ?? {}),
        ...rawPatch.onFieldRules,
        summaryLabels: Array.from(
          new Set([
            ...(cfg.onFieldRules?.summaryLabels ?? []),
            ...(rawPatch.onFieldRules.summaryLabels ?? []),
          ])
        ),
      }
    : undefined;
  const effectiveConfigPatch: Partial<CommissionerConfig> | undefined = rawPatch
    ? {
        ...rawPatch,
        ...(mergedOnField ? { onFieldRules: mergedOnField } : {}),
      }
    : undefined;
  const effectiveSavePatch = hasExplicitPatch ? params.savePatch : parsed?.savePatch;
  const appliedEffectSummary = hasExplicitPatch
    ? `APPLIED: ${mergedOnField?.summaryLabels?.join(' · ') || Object.keys(params.configPatch ?? {}).join(', ').toUpperCase() || 'RULE UPDATE'}`
    : parsed?.summary;

  const ballots: CommissionerRuleBallot[] = voters.map((team, idx) => {
    const isContender = idx < Math.max(1, Math.floor(totalVotes * 0.35));
    const isRebuilder = idx >= Math.floor(totalVotes * 0.65);
    const offHeavy = (cfg.teamOvrOverrides?.[team.id]?.offense ?? team.offense) >
      (cfg.teamOvrOverrides?.[team.id]?.defense ?? team.defense);

    let yesProb = 0.56;
    let reason = 'Aligned with long-term league balance.';
    if (params.category === 'PLAYOFFS') {
      yesProb = isRebuilder ? 0.82 : isContender ? 0.42 : 0.68;
      reason = isRebuilder ? 'Wants more postseason access.' : isContender ? 'Prefers protecting top seeds.' : 'Boosts TV revenue & drama.';
    } else if (params.category === 'DRAFT') {
      yesProb = isRebuilder ? 0.78 : isContender ? 0.48 : 0.62;
      reason = isRebuilder ? 'Helps rebuild faster.' : isContender ? 'Wary of shifting draft odds.' : 'Fair talent distribution.';
    } else if (params.category === 'KICKOFF') {
      yesProb = offHeavy ? 0.74 : 0.48;
      reason = offHeavy ? 'Favors explosive return/field position.' : 'Defensive staff prefers classic spots.';
    } else if (params.category === 'STRENGTH') {
      yesProb = isRebuilder ? 0.76 : isContender ? 0.34 : 0.58;
      reason = isRebuilder ? 'Opens parity window.' : isContender ? 'Protects roster investment.' : 'Keeps league fresh.';
    } else if (params.category === 'SCORING') {
      yesProb = offHeavy ? 0.8 : 0.4;
      reason = offHeavy ? 'Suits high-powered offense.' : 'Defense-first front office objects.';
    } else if (params.category === 'FRONT_OFFICE') {
      yesProb = isContender ? 0.7 : 0.55;
      reason = isContender ? 'Rewards smart front office work.' : 'Mixed impact on small markets.';
    }

    const vote: 'YES' | 'NO' = Math.random() < yesProb ? 'YES' : 'NO';
    return {
      teamId: team.id,
      teamShortName: team.shortName,
      vote,
      reason,
    };
  });

  const yesVotes = ballots.filter((b) => b.vote === 'YES').length;
  const noVotes = totalVotes - yesVotes;
  const passed = yesVotes >= requiredVotes;
  const strategyResult = passed
    ? applyTeamStrategiesForRule(
        save,
        params.title,
        params.category,
        mergedOnField ?? cfg.onFieldRules,
        params.strategyPlan
      )
    : null;
  const rollback = passed
    ? captureRollbackSnapshot(save, cfg, effectiveConfigPatch, effectiveSavePatch)
    : {};

  const proposal: CommissionerRuleProposal = {
    id: `prop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    season: save.seasonNumber,
    week: save.week,
    category: params.category,
    title: params.title.trim().toUpperCase(),
    description: params.description.trim() || 'Proposed at owner league meetings.',
    status: passed ? 'PASSED' : 'REJECTED',
    forced: false,
    yesVotes,
    noVotes,
    totalVotes,
    requiredVotes,
    ballots,
    appliedEffectSummary: passed ? appliedEffectSummary : undefined,
    strategyPlan: strategyResult?.strategyPlan,
    previousConfig: rollback.previousConfig,
    previousSave: rollback.previousSave,
  };

  const nextSave = updateCommissionerRules(save, {
    savePatch: passed ? effectiveSavePatch : undefined,
    configPatch: {
      ...(passed ? effectiveConfigPatch ?? {} : {}),
      ...(strategyResult
        ? {
            teamStrategies: strategyResult.teamStrategies,
            activeRuleStrategies: strategyResult.activeRuleStrategies,
            teamChatter: [...strategyResult.chatterAdditions, ...(cfg.teamChatter ?? [])].slice(0, 40),
          }
        : {}),
      ruleProposals: [proposal, ...(cfg.ruleProposals ?? [])].slice(0, 25),
    },
    ruleTitle: `${proposal.status}: ${proposal.title} (${yesVotes}-${noVotes})`,
    ruleSummary: `${proposal.description} ${passed && appliedEffectSummary ? `${appliedEffectSummary}. ` : ''}${strategyResult ? `Teams adapting: ${strategyResult.strategyPlan.summary} ` : ''}Vote threshold: ${requiredVotes}/${totalVotes}.`,
  });

  return { save: nextSave, proposal };
}

export function forceCommissionerRule(
  save: CareerSave,
  params: {
    category: CommissionerRuleCategory;
    title: string;
    description: string;
    savePatch?: Partial<CareerSave>;
    configPatch?: Partial<CommissionerConfig>;
    strategyPlan?: CommissionerRuleStrategyPlan;
  }
): { save: CareerSave; proposal: CommissionerRuleProposal } {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const voters = getRankedStandingsTeams(save).slice(0, 32);

  const hasExplicitPatch =
    (params.configPatch && Object.keys(params.configPatch).length > 0) ||
    (params.savePatch && Object.keys(params.savePatch).length > 0);
  const parsed = !hasExplicitPatch
    ? parseCommissionerRuleEffect(params.title, params.description, params.category)
    : null;
  const rawForcePatch = hasExplicitPatch ? params.configPatch : parsed?.configPatch;
  const mergedForceOnField = rawForcePatch?.onFieldRules
    ? {
        ...(cfg.onFieldRules ?? {}),
        ...rawForcePatch.onFieldRules,
        summaryLabels: Array.from(
          new Set([
            ...(cfg.onFieldRules?.summaryLabels ?? []),
            ...(rawForcePatch.onFieldRules.summaryLabels ?? []),
          ])
        ),
      }
    : undefined;
  const effectiveConfigPatch = rawForcePatch
    ? {
        ...rawForcePatch,
        ...(mergedForceOnField ? { onFieldRules: mergedForceOnField } : {}),
      }
    : undefined;
  const effectiveSavePatch = hasExplicitPatch ? params.savePatch : parsed?.savePatch;
  const appliedEffectSummary = hasExplicitPatch
    ? `APPLIED: ${mergedForceOnField?.summaryLabels?.join(' · ') || Object.keys(params.configPatch ?? {}).join(', ').toUpperCase() || 'RULE UPDATE'}`
    : parsed?.summary;
  const strategyResult = applyTeamStrategiesForRule(
    save,
    params.title,
    params.category,
    mergedForceOnField ?? cfg.onFieldRules,
    params.strategyPlan
  );
  const rollback = captureRollbackSnapshot(save, cfg, effectiveConfigPatch, effectiveSavePatch);

  const proposal: CommissionerRuleProposal = {
    id: `prop_force_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    season: save.seasonNumber,
    week: save.week,
    category: params.category,
    title: params.title.trim().toUpperCase(),
    description: params.description.trim() || 'Enacted by commissioner decree.',
    status: 'FORCED',
    forced: true,
    yesVotes: voters.length,
    noVotes: 0,
    totalVotes: voters.length,
    requiredVotes: 1,
    ballots: [],
    appliedEffectSummary,
    strategyPlan: strategyResult.strategyPlan,
    previousConfig: rollback.previousConfig,
    previousSave: rollback.previousSave,
  };

  const prevApprovalForce = typeof cfg.approvalRating === 'number' ? cfg.approvalRating : 75;
  const nextSave = updateCommissionerRules(save, {
    savePatch: effectiveSavePatch,
    configPatch: {
      ...(effectiveConfigPatch ?? {}),
      teamStrategies: strategyResult.teamStrategies,
      activeRuleStrategies: strategyResult.activeRuleStrategies,
      teamChatter: [...strategyResult.chatterAdditions, ...(cfg.teamChatter ?? [])].slice(0, 40),
      approvalRating: Math.max(10, prevApprovalForce - 3),
      ruleProposals: [proposal, ...(cfg.ruleProposals ?? [])].slice(0, 25),
    },
    ruleTitle: `DECREE: ${proposal.title}`,
    ruleSummary: `Forced by Commissioner without owner vote. ${appliedEffectSummary ?? proposal.description} Teams adapting: ${strategyResult.strategyPlan.summary}`,
  });

  return { save: nextSave, proposal };
}

export function repealCommissionerRule(
  save: CareerSave,
  proposalId: string
): { save: CareerSave; repealed: CommissionerRuleProposal | null } {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const proposals = cfg.ruleProposals ?? [];
  const target = proposals.find((p) => p.id === proposalId);
  if (!target || (target.status !== 'PASSED' && target.status !== 'FORCED')) {
    return { save, repealed: null };
  }

  const updatedProposals: CommissionerRuleProposal[] = proposals.map((p) =>
    p.id === proposalId
      ? {
          ...p,
          status: 'REPEALED',
          repealedAtSeason: save.seasonNumber,
          repealedAtWeek: save.week,
        }
      : p
  );

  const nextStrategies: Record<string, CommissionerTeamStrategy> = {};
  for (const [tid, st] of Object.entries(cfg.teamStrategies ?? {})) {
    if (st.ruleTitle !== target.title) nextStrategies[tid] = st;
  }
  const nextActivePlans = (cfg.activeRuleStrategies ?? []).filter((p) => p.ruleTitle !== target.title);

  const nextSave = updateCommissionerRules(save, {
    savePatch: target.previousSave,
    configPatch: {
      ...(target.previousConfig ?? {}),
      teamStrategies: nextStrategies,
      activeRuleStrategies: nextActivePlans,
      ruleProposals: updatedProposals,
    },
    ruleTitle: `REPEALED: ${target.title}`,
    ruleSummary: target.previousConfig || target.previousSave
      ? `Rule undone, team adaptations reverted, and previous league settings restored.`
      : `Flavor rule repealed from the active rulebook.`,
  });

  return {
    save: nextSave,
    repealed: updatedProposals.find((p) => p.id === proposalId) ?? null,
  };
}

export function resetCommissionerRulesToDefault(save: CareerSave): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const defaults = createDefaultCommissionerConfig(save.era);
  const nextProposals = (cfg.ruleProposals ?? []).map((p) =>
    p.status === 'PASSED' || p.status === 'FORCED'
      ? { ...p, status: 'REPEALED' as const, repealedAtSeason: save.seasonNumber, repealedAtWeek: save.week }
      : p
  );
  return updateCommissionerRules(save, {
    configPatch: {
      injuryRate: defaults.injuryRate,
      weatherRate: defaults.weatherRate,
      capMultiplier: defaults.capMultiplier,
      overtimeMode: defaults.overtimeMode,
      pointSpreadsEnabled: defaults.pointSpreadsEnabled,
      playoffTeams: defaults.playoffTeams,
      playoffReseedEnabled: defaults.playoffReseedEnabled,
      playoffByeEnabled: defaults.playoffByeEnabled,
      salaryCapEnabled: defaults.salaryCapEnabled,
      transferPortalEnabled: defaults.transferPortalEnabled,
      scoringBoostPct: defaults.scoringBoostPct,
      upsetChaosLevel: defaults.upsetChaosLevel,
      teamStrengthDriftPct: defaults.teamStrengthDriftPct,
      frontOfficeInfluencePct: defaults.frontOfficeInfluencePct,
      draftRounds: defaults.draftRounds,
      draftOrderMode: defaults.draftOrderMode,
      draftPickTradingEnabled: defaults.draftPickTradingEnabled,
      draftTalentVariance: defaults.draftTalentVariance,
      touchbackYardLine: defaults.touchbackYardLine,
      kickoffFormat: defaults.kickoffFormat,
      extraPointRule: defaults.extraPointRule,
      onFieldRules: {},
      teamStrategies: {},
      activeRuleStrategies: [],
      ruleProposals: nextProposals,
    },
    ruleTitle: 'ALL RULES RESET TO DEFAULT',
    ruleSummary: `All custom decrees and rule changes were repealed back to standard ${save.era} settings.`,
  });
}

const CHATTER_TEMPLATES = {
  COACH: [
    (a: string, b: string) => `Film doesn't lie — ${b} is leaving their corners on an island. We're attacking deep.`,
    (a: string, b: string) => `Respect to ${b}, tough crowd, but our front seven is going to live in their backfield.`,
    (a: string, b: string) => `No excuses from ${a} this week. Win the trenches, win the game.`,
    (a: string, b: string) => `Heard ${b}'s staff wants a softer whistle. Tell them to strap up instead.`,
  ],
  OWNER: [
    (a: string, b: string) => `If ${a} doesn't turn this around soon, every job in the building is under review.`,
    (a: string, b: string) => `Sources say ${a} owners are furious with the latest league rule push from ${b}.`,
    (a: string, b: string) => `Ticket demand is surging ahead of ${a} vs ${b} — prime time slot is paying off.`,
  ],
  PLAYER: [
    (a: string, b: string) => `Tell ${b}'s DBs to keep talking in the locker room. See you Sunday.`,
    (a: string, b: string) => `My locker room knows what's on the line. ${a} is locked in.`,
    (a: string, b: string) => `We should've had 100 more yards last week. ${b} won't be able to stop us.`,
  ],
  INSIDER: [
    (a: string, b: string) => `TRADE BUZZ: ${a} quietly called ${b} about a blockbuster pick swap before the deadline.`,
    (a: string, b: string) => `RUMOR: Coordinators around the league think ${a} is over-performing their roster grade.`,
    (a: string, b: string) => `LEAGUE WIRE: Tension boiling over after heated pregame words between ${a} and ${b}.`,
  ],
};

export function generateCommissionerWeekChatter(
  save: CareerSave,
  standingsOverride?: Record<string, StandingsRow>
): CommissionerChatterItem[] {
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const st = standingsOverride ?? save.standings ?? {};
  const ids = Object.keys(st).filter((id) => isKnownTeamId(id) && getTeamById(id).era === targetEra);
  const pool = ids.length >= 2 ? ids : (targetEra === 'NFL' ? NFL_TEAMS : targetEra === 'COLLEGE' ? COLLEGE_TEAMS : []).map((t) => t.id);
  if (pool.length < 2) return [];
  const roles: Array<CommissionerChatterItem['role']> = ['COACH', 'OWNER', 'PLAYER', 'INSIDER'];
  const items: CommissionerChatterItem[] = [];
  for (let i = 0; i < 3; i++) {
    const aId = pool[Math.floor(Math.random() * pool.length)];
    let bId = pool[Math.floor(Math.random() * pool.length)];
    if (bId === aId) bId = pool[(pool.indexOf(aId) + 1) % pool.length];
    const tA = getTeamByIdForEra(aId, targetEra, save.selectedState);
    const tB = getTeamByIdForEra(bId, targetEra, save.selectedState);
    const role = roles[Math.floor(Math.random() * roles.length)];
    const tmpls = CHATTER_TEMPLATES[role];
    const text = tmpls[Math.floor(Math.random() * tmpls.length)](tA.shortName, tB.shortName);
    const real = REAL_ROSTERS_BY_TEAM[aId] ?? [];
    const star = real[0] ? `${real[0].f} ${real[0].l}` : `${tA.shortName} STAR`;
    const speaker =
      role === 'COACH'
        ? `${tA.shortName} HEAD COACH`
        : role === 'OWNER'
          ? `${tA.shortName} FRONT OFFICE`
          : role === 'INSIDER'
            ? 'LEAGUE INSIDER'
            : star.toUpperCase();
    items.push({
      id: `chat_s${save.seasonNumber}_w${save.week}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      season: save.seasonNumber,
      week: save.week,
      teamId: aId,
      targetTeamId: bId,
      speaker,
      role,
      text,
    });
  }
  return items;
}

function buildCommissionerDecisionForWeek(
  save: CareerSave,
  standingsOverride?: Record<string, StandingsRow>
): CommissionerDecisionItem | null {
  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const st = standingsOverride ?? save.standings ?? {};
  const ids = Object.keys(st).filter((id) => isKnownTeamId(id) && getTeamById(id).era === targetEra);
  if (ids.length < 2) return null;
  const aId = ids[Math.floor(Math.random() * ids.length)];
  const bId = ids.find((id) => id !== aId) ?? aId;
  const tA = getTeamByIdForEra(aId, targetEra, save.selectedState);
  const tB = getTeamByIdForEra(bId, targetEra, save.selectedState);
  const roll = Math.random();
  const baseId = `dec_s${save.seasonNumber}_w${save.week}_${Math.random().toString(36).slice(2, 5)}`;

  if (roll < 0.34) {
    return {
      id: baseId,
      season: save.seasonNumber,
      week: save.week,
      title: `SIDELINE BLOWUP: ${tA.shortName} VS ${tB.shortName}`,
      summary: `${tA.name}'s star exchanged heated words with officials and ${tB.shortName}'s bench after last week's whistle.`,
      teamId: aId,
      secondaryTeamId: bId,
      resolved: false,
      options: [
        { id: 'suspend', label: 'SUSPEND (-1 OFF)', effect: 'SUSPEND_STAR', deltaOff: -1, outcomeText: `Suspended ${tA.shortName} star 1 game (-1 OFF).` },
        { id: 'fine', label: 'HEAVY FINE (-1 DEF)', effect: 'FINE_TEAM', deltaDef: -1, outcomeText: `Fined ${tA.shortName} front office (-1 DEF morale).` },
        { id: 'dismiss', label: 'WARNING ONLY', effect: 'DISMISS', outcomeText: `Issued a private league warning to ${tA.shortName}.` },
      ],
    };
  }
  if (roll < 0.68) {
    return {
      id: baseId,
      season: save.seasonNumber,
      week: save.week,
      title: `BLOCKBUSTER RUMOR: ${tA.shortName} → ${tB.shortName}`,
      summary: `Competing owners raised tampering concerns over a reported deal involving ${tA.name} and ${tB.name}.`,
      teamId: aId,
      secondaryTeamId: bId,
      resolved: false,
      options: [
        { id: 'approve', label: 'APPROVE (+1 OFF)', effect: 'APPROVE_DEAL', deltaOff: 1, outcomeText: `Approved trade deal — ${tA.shortName} offense boosted (+1 OFF).` },
        { id: 'veto', label: 'VETO & PENALIZE (-1 OFF)', effect: 'VETO_DEAL', deltaOff: -1, outcomeText: `Vetoed deal for tampering — ${tA.shortName} penalized (-1 OFF).` },
        { id: 'dismiss', label: 'NO ACTION', effect: 'DISMISS', outcomeText: `Found insufficient evidence to block the talks.` },
      ],
    };
  }
  return {
    id: baseId,
    season: save.seasonNumber,
    week: save.week,
    title: `TANKING INVESTIGATION: ${tA.shortName}`,
    summary: `Multiple GMs allege ${tA.name} rested healthy starters to improve draft odds.`,
    teamId: aId,
    resolved: false,
    options: [
      { id: 'penalize', label: 'STRIP BONUS (-1 DEF)', effect: 'PENALIZE_PICK', deltaDef: -1, outcomeText: `Sanctioned ${tA.shortName} for integrity violation (-1 DEF).` },
      { id: 'boost', label: 'MANDATE FULL EFFORT (+1 OFF)', effect: 'BOOST_MORALE', deltaOff: 1, outcomeText: `Ordered starters active — ${tA.shortName} responds (+1 OFF).` },
      { id: 'dismiss', label: 'DISMISS CLAIM', effect: 'DISMISS', outcomeText: `Cleared ${tA.shortName} of any competitive-integrity violation.` },
    ],
  };
}

export function resolveCommissionerDecision(
  save: CareerSave,
  decisionId: string,
  optionId: string
): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const decisions = cfg.commishDecisions ?? [];
  const target = decisions.find((d) => d.id === decisionId);
  if (!target || target.resolved) return save;
  const opt = target.options.find((o) => o.id === optionId);
  if (!opt) return save;

  const targetEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(target.teamId, targetEra, save.selectedState);
  const prevOv = cfg.teamOvrOverrides?.[target.teamId] ?? {
    offense: team.offense,
    defense: team.defense,
  };
  const nextOff = Math.max(1, Math.min(10, prevOv.offense + (opt.deltaOff ?? 0)));
  const nextDef = Math.max(1, Math.min(10, prevOv.defense + (opt.deltaDef ?? 0)));
  const nextOverrides =
    opt.deltaOff || opt.deltaDef
      ? { ...(cfg.teamOvrOverrides ?? {}), [target.teamId]: { offense: nextOff, defense: nextDef } }
      : cfg.teamOvrOverrides;

  const nextDecisions = decisions.map((d) =>
    d.id === decisionId ? { ...d, resolved: true, resolutionText: opt.outcomeText } : d
  );

  return updateCommissionerRules(save, {
    configPatch: {
      teamOvrOverrides: nextOverrides,
      commishDecisions: nextDecisions,
      teamChatter: [
        {
          id: `chat_res_${Date.now()}`,
          season: save.seasonNumber,
          week: save.week,
          teamId: target.teamId,
          speaker: 'COMMISSIONER RULING',
          role: 'INSIDER' as const,
          text: `${target.title} — ${opt.outcomeText}`,
        },
        ...(cfg.teamChatter ?? []),
      ].slice(0, 40),
    },
    ruleTitle: `RULING: ${target.title}`,
    ruleSummary: opt.outcomeText,
  });
}

export function clearCommissionerOnFieldRules(save: CareerSave): CareerSave {
  return updateCommissionerRules(save, {
    configPatch: { onFieldRules: {}, teamStrategies: {}, activeRuleStrategies: [] },
    ruleTitle: 'ON-FIELD RULES CLEARED',
    ruleSummary: 'Cleared all active custom on-field rules and reset AI team strategy adaptations.',
  });
}

export interface CoachTeamPracticeOption {
  id: 'OFFENSE_INSTALL' | 'DEFENSE_CIRCUIT' | 'FILM_STUDY' | 'RECOVERY_WALKTHROUGH' | 'TWO_MIN_SCRIMMAGE';
  title: string;
  subtitle: string;
  effectLabel: string;
  btnBg: string;
  isLiveScrimmage?: boolean;
}

export const COACH_PRACTICE_SESSIONS: CoachTeamPracticeOption[] = [
  {
    id: 'OFFENSE_INSTALL',
    title: 'OFFENSE INSTALL & RED ZONE',
    subtitle: 'COACH QB/RB/WR/TE/OL TIMING, ROUTE TREES & PROTECTION',
    effectLabel: '+5 OFF MORALE · UP TO +1 ATTR · +50 COACH XP',
    btnBg: 'bg-[#2855FF] text-white',
  },
  {
    id: 'DEFENSE_CIRCUIT',
    title: 'DEFENSE & TACKLING CIRCUIT',
    subtitle: 'RUN DL/LB/DB PURSUIT DRILLS, PRESS COVERAGE & GAP FITS',
    effectLabel: '+5 DEF MORALE · UP TO +1 ATTR · +50 COACH XP',
    btnBg: 'bg-[#C82323] text-white',
  },
  {
    id: 'FILM_STUDY',
    title: 'FILM STUDY & GAMEPLAN PREP',
    subtitle: 'INSTALL TENDENCIES, AUDIBLES & SITUATIONAL AWARENESS',
    effectLabel: '+4 TEAM MORALE · +2 CC · +2% SEC · +45 COACH XP',
    btnBg: 'bg-[#E8C14B] text-black',
  },
  {
    id: 'RECOVERY_WALKTHROUGH',
    title: 'WALKTHROUGH & CONDITIONING',
    subtitle: 'FRESHEN LEGS BEFORE GAMEDAY & REBUILD STAMINA',
    effectLabel: '+12% TEAM CONDITION · +4 TEAM MORALE · +35 COACH XP',
    btnBg: 'bg-[#39B44A] text-white',
  },
  {
    id: 'TWO_MIN_SCRIMMAGE',
    title: 'LIVE 2-MIN TEAM SCRIMMAGE',
    subtitle: 'CALL PLAYS IN LIVE TWO-MINUTE OFFENSE (TD WINS +3 CC)',
    effectLabel: 'LIVE SCRIMMAGE · +75 COACH XP · +3 CC ON TD',
    btnBg: 'bg-[#392751] text-[#E8C14B]',
    isLiveScrimmage: true,
  },
];

export function applyCoachTeamPracticeSession(
  save: CareerSave,
  sessionId: CoachTeamPracticeOption['id'],
  xpBonusPct = 0
): { next: CareerSave; summary: string } {
  const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const curReps =
    typeof next.weeklyTrainingRepsUsed === 'number'
      ? Math.max(0, next.weeklyTrainingRepsUsed)
      : next.weeklyTrainingDone
        ? 1
        : 0;
  const nextReps = Math.min(MAX_WEEKLY_TRAINING_REPS, curReps + 1);
  next.weeklyTrainingRepsUsed = nextReps;
  next.weeklyTrainingDone = nextReps >= MAX_WEEKLY_TRAINING_REPS;

  const isOffPos = (p: Position) => p === 'QB' || p === 'RB' || p === 'WR' || p === 'TE' || p === 'OL';
  const isDefPos = (p: Position) => p === 'DL' || p === 'LB' || p === 'CB' || p === 'S' || p === 'DB';
  let upgradedName = '';
  let baseXp = 45;
  let ccEarned = 0;

  if (sessionId === 'OFFENSE_INSTALL') {
    baseXp = 50;
    const offGroup = next.roster.filter((tm) => isOffPos(tm.position));
    offGroup.forEach((tm) => {
      tm.morale = clamp100(tm.morale + 5);
    });
    const candidate = offGroup.find((tm) => tm.attributes && tm.maxAttributes && (
      tm.attributes.skill < tm.maxAttributes.skill ||
      (tm.attributes.footballIq ?? 5) < (tm.maxAttributes.footballIq ?? 8)
    ));
    if (candidate && candidate.attributes && candidate.maxAttributes) {
      if (candidate.attributes.skill < candidate.maxAttributes.skill) {
        candidate.attributes.skill += 1;
      } else if ((candidate.attributes.footballIq ?? 5) < (candidate.maxAttributes.footballIq ?? 8)) {
        candidate.attributes.footballIq = (candidate.attributes.footballIq ?? 5) + 1;
      }
      candidate.rating = calculateStarRating(candidate.attributes, candidate.position);
      candidate.isStar = candidate.rating >= 3.5;
      upgradedName = `${candidate.position} ${candidate.name}`;
    }
    next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 2);
  } else if (sessionId === 'DEFENSE_CIRCUIT') {
    baseXp = 50;
    const defGroup = next.roster.filter((tm) => isDefPos(tm.position));
    defGroup.forEach((tm) => {
      tm.morale = clamp100(tm.morale + 5);
    });
    const candidate = defGroup.find((tm) => tm.attributes && tm.maxAttributes && (
      tm.attributes.skill < tm.maxAttributes.skill ||
      tm.attributes.strength < tm.maxAttributes.strength
    ));
    if (candidate && candidate.attributes && candidate.maxAttributes) {
      if (candidate.attributes.skill < candidate.maxAttributes.skill) {
        candidate.attributes.skill += 1;
      } else {
        candidate.attributes.strength += 1;
      }
      candidate.rating = calculateStarRating(candidate.attributes, candidate.position);
      candidate.isStar = candidate.rating >= 3.5;
      upgradedName = `${candidate.position} ${candidate.name}`;
    }
    next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 2);
  } else if (sessionId === 'FILM_STUDY') {
    baseXp = 45;
    ccEarned = 2;
    next.roster.forEach((tm) => {
      tm.morale = clamp100(tm.morale + 4);
      if (tm.attributes && tm.maxAttributes && (tm.attributes.footballIq ?? 5) < (tm.maxAttributes.footballIq ?? 8) && Math.random() < 0.25) {
        tm.attributes.footballIq = (tm.attributes.footballIq ?? 5) + 1;
        tm.rating = calculateStarRating(tm.attributes, tm.position);
      }
    });
    next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 2);
  } else if (sessionId === 'RECOVERY_WALKTHROUGH') {
    baseXp = 35;
    next.roster.forEach((tm) => {
      tm.condition = clamp100((tm.condition ?? 85) + 12);
      tm.morale = clamp100(tm.morale + 4);
    });
  }

  if (ccEarned > 0) {
    const fo = next.frontOffice ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice } : getDefaultFrontOffice(next.era);
    fo.cc += ccEarned;
    next.frontOffice = fo;
  }

  next.player.morale = clamp100(next.player.morale + 3);
  const gainedXp = Math.round(baseXp * (1 + xpBonusPct / 100));
  next.player.xp += gainedXp;
  while (next.player.xp >= next.player.xpToNext) {
    next.player.xp -= next.player.xpToNext;
    next.player.level += 1;
    next.player.xpToNext = calcNextLevelXp(next.player.xpToNext);
  }

  const label = COACH_PRACTICE_SESSIONS.find((s) => s.id === sessionId)?.title ?? 'TEAM PRACTICE';
  const extras = [
    `+${gainedXp} COACH XP`,
    upgradedName ? `${upgradedName.toUpperCase()} +1 ATTR` : null,
    ccEarned > 0 ? `+${ccEarned} CC` : null,
    sessionId === 'RECOVERY_WALKTHROUGH' ? '+12% ROSTER CONDITION' : '+TEAM MORALE',
  ].filter(Boolean).join(' · ');

  return {
    next,
    summary: `${label} COMPLETE: ${extras}`,
  };
}

// --- COMMISSIONER DRAFT, LOTTERY ODDS, FREE AGENCY & LEAGUE TRADE DESK ---

export interface CommissionerLotteryEntry {
  team: LeagueTeam;
  seedRank: number;
  wins: number;
  losses: number;
  weight: number;
  oddsPct: number;
}

export function getCommissionerDraftLotteryPreview(save: CareerSave): {
  lotteryTeams: CommissionerLotteryEntry[];
  fullDraftOrder: Array<{ pick: number; team: LeagueTeam; wins: number; losses: number; isLottery: boolean }>;
} {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const pool = getRankedStandingsTeams(save);
  const reversed = [...pool].reverse();
  const playoffCount = Math.min(pool.length, cfg.playoffTeams ?? (save.era === 'NFL' ? 14 : 12));
  const defaultLotCount = Math.max(4, Math.min(16, pool.length - playoffCount || 8));
  const lotteryCount = Math.max(4, Math.min(reversed.length, cfg.lotteryTeamCount ?? defaultLotCount));
  const lotteryPool = reversed.slice(0, lotteryCount);
  const mode = cfg.lotteryWeightingMode ?? 'BALANCED';
  const custom = cfg.customLotteryWeights ?? {};

  const rawWeights = lotteryPool.map((team, idx) => {
    const customW = custom[team.id];
    if (typeof customW === 'number' && Number.isFinite(customW) && customW > 0) {
      return Math.max(1, Math.min(60, customW));
    }
    if (mode === 'NBA_FLAT') {
      return idx < 3 ? 14 : Math.max(2, Math.round(14 - idx * 1.1));
    }
    if (mode === 'STEEP_BOTTOM') {
      return Math.max(2, Math.round(Math.pow(lotteryCount - idx, 1.45) * 1.8));
    }
    // BALANCED
    return Math.max(2, (lotteryCount - idx) * 2 + 2);
  });

  const totalWeight = Math.max(1, rawWeights.reduce((a, b) => a + b, 0));
  const st = save.standings ?? {};

  const lotteryTeams: CommissionerLotteryEntry[] = lotteryPool.map((team, idx) => {
    const row = st[team.id];
    const w = rawWeights[idx];
    return {
      team,
      seedRank: idx + 1,
      wins: row?.wins ?? 0,
      losses: row?.losses ?? 0,
      weight: w,
      oddsPct: Math.round((w / totalWeight) * 1000) / 10,
    };
  });

  // Order for full Round 1 draft
  const draftOrderMode = cfg.draftOrderMode ?? 'WORST_FIRST';
  const lotteryIds =
    cfg.draftState?.ranLottery && cfg.draftState.lotteryOrderTeamIds.length > 0
      ? cfg.draftState.lotteryOrderTeamIds
      : lotteryPool.map((t) => t.id);

  let orderedIds: string[] = [];
  if (draftOrderMode === 'RANDOM') {
    orderedIds = shuffleArr(reversed.map((t) => t.id));
  } else {
    const used = new Set(lotteryIds);
    const rest = reversed.map((t) => t.id).filter((id) => !used.has(id));
    orderedIds = [...lotteryIds, ...rest];
  }

  const fullDraftOrder = orderedIds.slice(0, 32).map((id, i) => {
    const team = getTeamByIdForEra(id, save.era === 'RETIRED' ? 'NFL' : save.era, save.selectedState);
    const row = st[id];
    return {
      pick: i + 1,
      team,
      wins: row?.wins ?? 0,
      losses: row?.losses ?? 0,
      isLottery: lotteryIds.includes(id),
    };
  });

  return { lotteryTeams, fullDraftOrder };
}

export function setCommissionerTeamLotteryOdds(
  save: CareerSave,
  teamId: string,
  weight: number
): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const clamped = Math.max(1, Math.min(60, Math.round(weight)));
  const nextCustom = { ...(cfg.customLotteryWeights ?? {}), [teamId]: clamped };
  return {
    ...save,
    commissionerConfig: {
      ...cfg,
      lotteryWeightingMode: 'CUSTOM',
      customLotteryWeights: nextCustom,
    },
    updatedAt: Date.now(),
  };
}

export function setCommissionerLotteryWeightingMode(
  save: CareerSave,
  mode: 'NBA_FLAT' | 'STEEP_BOTTOM' | 'BALANCED' | 'CUSTOM'
): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  return {
    ...save,
    commissionerConfig: {
      ...cfg,
      lotteryWeightingMode: mode,
      customLotteryWeights: mode === 'CUSTOM' ? cfg.customLotteryWeights : {},
    },
    updatedAt: Date.now(),
  };
}

export function runCommissionerDraftLottery(save: CareerSave): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const { lotteryTeams } = getCommissionerDraftLotteryPreview(save);
  const remaining = [...lotteryTeams];
  const drawnIds: string[] = [];
  const oddsMap: Record<string, number> = {};

  lotteryTeams.forEach((lt) => {
    oddsMap[lt.team.id] = lt.oddsPct;
  });

  while (remaining.length > 0) {
    const sum = remaining.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * sum;
    let pickIdx = 0;
    for (let i = 0; i < remaining.length; i++) {
      r -= remaining[i].weight;
      if (r <= 0) {
        pickIdx = i;
        break;
      }
    }
    const chosen = remaining.splice(pickIdx, 1)[0];
    if (chosen) drawnIds.push(chosen.team.id);
  }

  const topWinner = drawnIds[0]
    ? getTeamByIdForEra(drawnIds[0], save.era === 'RETIRED' ? 'NFL' : save.era, save.selectedState)
    : null;
  const draftState: CommissionerDraftState = {
    season: save.seasonNumber,
    ranLottery: true,
    lotteryOrderTeamIds: drawnIds,
    lotteryOddsByTeamId: oddsMap,
    draftExecuted: cfg.draftState?.season === save.seasonNumber ? Boolean(cfg.draftState.draftExecuted) : false,
    picks: cfg.draftState?.season === save.seasonNumber ? cfg.draftState.picks : [],
  };

  return updateCommissionerRules(save, {
    configPatch: {
      draftOrderMode: 'LOTTERY',
      draftState,
      approvalRating: Math.min(100, (cfg.approvalRating ?? 75) + 2),
    },
    ruleTitle: `S${save.seasonNumber} DRAFT LOTTERY RESULTS`,
    ruleSummary: topWinner
      ? `${topWinner.name} won the #1 Overall Pick (${oddsMap[topWinner.id] ?? 10}% odds)!`
      : 'Lottery ping-pong ball order locked.',
  });
}

export function runCommissionerDraft(save: CareerSave): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const { fullDraftOrder } = getCommissionerDraftLotteryPreview(save);
  const rounds = Math.min(cfg.draftRounds ?? 7, 3);
  const positions: Position[] = ['QB', 'WR', 'RB', 'TE', 'OL', 'DL', 'LB', 'CB', 'S'];
  const variance = cfg.draftTalentVariance ?? 'BALANCED';
  const isSnake = cfg.draftOrderMode === 'SNAKE';
  const nextRosters = ensureCommissionerRosters(save);
  const picks: CommissionerDraftPick[] = [];
  const nextOv = { ...(cfg.teamOvrOverrides ?? {}) };
  let pickNo = 1;

  for (let rd = 1; rd <= rounds; rd++) {
    const order = isSnake && rd % 2 === 0 ? [...fullDraftOrder].reverse() : fullDraftOrder;
    for (const entry of order) {
      const pos = positions[(pickNo + rd) % positions.length];
      const baseStars = Math.max(
        2.2,
        Math.min(
          5.0,
          4.8 -
            (rd - 1) * 0.7 -
            (pickNo % 16) * 0.08 +
            (variance === 'LOADED' ? 0.45 : variance === 'BOOM_BUST' ? (Math.random() - 0.45) * 1.15 : (Math.random() - 0.5) * 0.4)
        )
      );
      const stars = Math.round(baseStars * 10) / 10;
      const pot = Math.min(5.0, Math.round((stars + 0.4 + Math.random() * 0.7) * 10) / 10);
      const isOff = pos === 'QB' || pos === 'WR' || pos === 'RB' || pos === 'TE' || pos === 'OL';
      const impact = stars >= 4.2 ? 1 : 0;
      if (impact > 0 && rd === 1) {
        const curOff = nextOv[entry.team.id]?.offense ?? entry.team.offense;
        const curDef = nextOv[entry.team.id]?.defense ?? entry.team.defense;
        nextOv[entry.team.id] = {
          offense: isOff ? Math.min(10, curOff + 1) : curOff,
          defense: !isOff ? Math.min(10, curDef + 1) : curDef,
        };
      }
      const pName = randomName();
      const trajRoll = Math.random();
      const trajectory: CommissionerRosterPlayer['trajectory'] =
        variance === 'LOADED'
          ? trajRoll < 0.35
            ? 'BOOM'
            : trajRoll < 0.45
              ? 'BUST'
              : 'NORMAL'
          : variance === 'BOOM_BUST'
            ? trajRoll < 0.3
              ? 'BOOM'
              : trajRoll < 0.62
                ? 'BUST'
                : 'NORMAL'
            : trajRoll < 0.18
              ? 'BOOM'
              : trajRoll < 0.36
                ? 'BUST'
                : 'NORMAL';
      const rookiePlayer: CommissionerRosterPlayer = {
        id: `drk_s${save.seasonNumber}_p${pickNo}_${entry.team.id}`,
        name: pName,
        position: normalizeRosterPos(pos),
        jersey: ((pickNo * 5 + rd * 3) % 88) + 1,
        rating: stars,
        potential: pot,
        age: 21 + (pickNo % 3),
        isRookie: true,
        draftRound: rd,
        draftPick: pickNo,
        trajectory,
        yearsPro: 0,
      };
      nextRosters[entry.team.id] = sortTeamRosterDepthChart([
        ...(nextRosters[entry.team.id] ?? []),
        rookiePlayer,
      ]);
      picks.push({
        pickNumber: pickNo,
        round: rd,
        teamId: entry.team.id,
        originalTeamId: entry.team.id,
        playerName: pName,
        position: pos,
        starRating: stars,
        potentialRating: pot,
        impactOff: isOff ? impact : 0,
        impactDef: !isOff ? impact : 0,
      });
      pickNo += 1;
    }
  }

  const firstPick = picks[0];
  const firstTeam = firstPick
    ? getTeamByIdForEra(firstPick.teamId, save.era === 'RETIRED' ? 'NFL' : save.era, save.selectedState)
    : null;
  const draftState: CommissionerDraftState = {
    season: save.seasonNumber,
    ranLottery: Boolean(cfg.draftState?.ranLottery),
    lotteryOrderTeamIds: cfg.draftState?.lotteryOrderTeamIds ?? fullDraftOrder.map((x) => x.team.id),
    lotteryOddsByTeamId: cfg.draftState?.lotteryOddsByTeamId ?? {},
    draftExecuted: true,
    picks,
  };

  return updateCommissionerRules(save, {
    configPatch: {
      teamOvrOverrides: nextOv,
      rosters: nextRosters,
      draftState,
      approvalRating: Math.min(100, (cfg.approvalRating ?? 75) + 3),
    },
    ruleTitle: `SEASON ${save.seasonNumber} DRAFT COMPLETE (${picks.length} PICKS)`,
    ruleSummary: firstPick && firstTeam
      ? `#1 Pick: ${firstTeam.shortName} drafted ${firstPick.position} ${firstPick.playerName} (${firstPick.starRating}★). Added to team rosters!`
      : 'Rookie draft executed and added to team rosters.',
  });
}

export function generateCommissionerFreeAgents(save: CareerSave): CommissionerFreeAgent[] {
  const pool = getCommissionerPool(save);
  const positions: Position[] = ['QB', 'WR', 'RB', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K'];
  const list: CommissionerFreeAgent[] = [];
  for (let i = 0; i < 16; i++) {
    const pos = positions[i % positions.length];
    const stars = Math.round((2.8 + Math.random() * 2.1) * 10) / 10;
    const fitTeam = pool.length > 0 ? pool[(i * 3 + save.week) % pool.length] : undefined;
    list.push({
      id: `cfa_s${save.seasonNumber}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      name: randomName(),
      position: pos,
      starRating: Math.min(5.0, stars),
      age: save.era === 'COLLEGE' ? 19 + (i % 4) : 23 + (i % 8),
      askingSalaryM: save.era === 'HIGH_SCHOOL' ? 0 : Math.round((stars * 4.5 + Math.random() * 5) * 10) / 10,
      bestFitTeamId: fitTeam?.id,
    });
  }
  return list.sort((a, b) => b.starRating - a.starRating);
}

export function signCommissionerFreeAgent(
  save: CareerSave,
  faId: string,
  targetTeamId?: string
): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const pool = cfg.freeAgentPool ?? [];
  const fa = pool.find((x) => x.id === faId);
  if (!fa || fa.signedByTeamId) return save;
  const fallbackPool = getCommissionerPool(save);
  const teamId = targetTeamId || fa.bestFitTeamId || fallbackPool[0]?.id || save.teamId;
  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(teamId, era, save.selectedState);
  const isOff = fa.position === 'QB' || fa.position === 'WR' || fa.position === 'RB' || fa.position === 'TE' || fa.position === 'OL';
  const curOff = cfg.teamOvrOverrides?.[teamId]?.offense ?? team.offense;
  const curDef = cfg.teamOvrOverrides?.[teamId]?.defense ?? team.defense;
  const boost = fa.starRating >= 4.0 ? 1 : 0;
  const nextOv = {
    ...(cfg.teamOvrOverrides ?? {}),
    [teamId]: {
      offense: isOff ? Math.min(10, curOff + boost) : curOff,
      defense: !isOff ? Math.min(10, curDef + boost) : curDef,
    },
  };
  const nextPool = pool.map((x) => (x.id === faId ? { ...x, signedByTeamId: teamId } : x));
  const verb = save.era === 'COLLEGE' ? 'COMMITTED TO' : 'SIGNED WITH';

  return updateCommissionerRules(save, {
    configPatch: {
      teamOvrOverrides: nextOv,
      freeAgentPool: nextPool,
      approvalRating: Math.min(100, (cfg.approvalRating ?? 75) + 1),
    },
    ruleTitle: `${save.era === 'COLLEGE' ? 'PORTAL' : 'FA'}: ${fa.name.toUpperCase()} → ${team.shortName}`,
    ruleSummary: `${fa.position} ${fa.name} (${fa.starRating}★) ${verb} ${team.name}${boost > 0 ? ` (+1 ${isOff ? 'OFF' : 'DEF'})` : ''}.`,
  });
}

export function simCommissionerFreeAgencyWave(save: CareerSave): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const existing = cfg.freeAgentPool && cfg.freeAgentPool.length > 0 ? cfg.freeAgentPool : generateCommissionerFreeAgents(save);
  let curr: CareerSave = {
    ...save,
    commissionerConfig: { ...cfg, freeAgentPool: existing },
  };
  const unsigned = existing.filter((f) => !f.signedByTeamId).slice(0, 4);
  for (const fa of unsigned) {
    curr = signCommissionerFreeAgent(curr, fa.id, fa.bestFitTeamId);
  }
  return curr;
}

export function generateCommissionerTradeRumors(
  save: CareerSave,
  count = 3
): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const pool = shuffleArr(getCommissionerPool(save));
  if (pool.length < 4) return save;
  const pickTrading = cfg.draftPickTradingEnabled !== false;
  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const newTrades: CommissionerTradeProposal[] = [];

  for (let i = 0; i < count && i * 2 + 1 < pool.length; i++) {
    const tA = pool[i * 2];
    const tB = pool[i * 2 + 1];
    const rosterA = (REAL_ROSTERS_BY_TEAM[tA.id] ?? []).filter((r) => r.f !== 'TBD');
    const rosterB = (REAL_ROSTERS_BY_TEAM[tB.id] ?? []).filter((r) => r.f !== 'TBD');
    const pA = rosterA[0];
    const pB = rosterB[0];
    const aAsset = pA ? `${pA.p} ${pA.f[0]}. ${pA.l}` : `${tA.shortName} STARTER`;
    const bAsset = pickTrading && i % 2 === 0
      ? `S${save.seasonNumber + 1} RD${1 + (i % 2)} PICK`
      : pB
        ? `${pB.p} ${pB.f[0]}. ${pB.l}`
        : `${tB.shortName} STARTER`;

    newTrades.push({
      id: `ctrade_s${save.seasonNumber}_w${save.week}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      season: save.seasonNumber,
      week: save.week,
      teamAId: tA.id,
      teamBId: tB.id,
      teamAGives: aAsset,
      teamBGives: bAsset,
      deltaAOff: bAsset.includes('PICK') ? -1 : 1,
      deltaADef: 0,
      deltaBOff: 1,
      deltaBDef: bAsset.includes('PICK') ? 1 : 0,
      status: 'PENDING',
    });
  }

  return {
    ...save,
    commissionerConfig: {
      ...cfg,
      tradeQueue: [...newTrades, ...(cfg.tradeQueue ?? [])].slice(0, 24),
    },
    newsFeed: [
      {
        id: `news_trade_wire_${Date.now()}`,
        week: save.week,
        headline: `${era === 'COLLEGE' ? 'TRANSFER' : 'TRADE'} WIRE: ${newTrades.length} NEW PROPOSALS`,
        body: `Review pending league deals on the Draft & Trade Desk before owners finalize.`,
      },
      ...(save.newsFeed || []).slice(0, 24),
    ],
    updatedAt: Date.now(),
  };
}

export function proposeCustomCommissionerTrade(
  save: CareerSave,
  params: {
    teamAId: string;
    teamBId: string;
    teamAGives: string;
    teamBGives: string;
    autoApprove?: boolean;
  }
): CareerSave {
  if (!params.teamAId || !params.teamBId || params.teamAId === params.teamBId) return save;
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const trade: CommissionerTradeProposal = {
    id: `ctrade_custom_${Date.now().toString(36)}`,
    season: save.seasonNumber,
    week: save.week,
    teamAId: params.teamAId,
    teamBId: params.teamBId,
    teamAGives: params.teamAGives.trim() || 'STARTER + PICK',
    teamBGives: params.teamBGives.trim() || 'FUTURE 1ST RD PICK',
    deltaAOff: 1,
    deltaADef: 0,
    deltaBOff: 0,
    deltaBDef: 1,
    status: 'PENDING',
  };
  const nextSave: CareerSave = {
    ...save,
    commissionerConfig: {
      ...cfg,
      tradeQueue: [trade, ...(cfg.tradeQueue ?? [])].slice(0, 24),
    },
  };
  return params.autoApprove ? actOnCommissionerTrade(nextSave, trade.id, 'FORCE_BLOCKBUSTER') : nextSave;
}

export function actOnCommissionerTrade(
  save: CareerSave,
  tradeId: string,
  decision: 'APPROVE' | 'VETO' | 'FORCE_BLOCKBUSTER'
): CareerSave {
  const cfg = save.commissionerConfig ?? createDefaultCommissionerConfig(save.era);
  const queue = cfg.tradeQueue ?? [];
  const target = queue.find((t) => t.id === tradeId);
  if (!target || target.status !== 'PENDING') return save;

  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const tA = getTeamByIdForEra(target.teamAId, era, save.selectedState);
  const tB = getTeamByIdForEra(target.teamBId, era, save.selectedState);
  const approved = decision !== 'VETO';
  const nextOv = { ...(cfg.teamOvrOverrides ?? {}) };

  if (approved) {
    const aOff = nextOv[tA.id]?.offense ?? tA.offense;
    const aDef = nextOv[tA.id]?.defense ?? tA.defense;
    const bOff = nextOv[tB.id]?.offense ?? tB.offense;
    const bDef = nextOv[tB.id]?.defense ?? tB.defense;
    nextOv[tA.id] = {
      offense: Math.max(2, Math.min(10, aOff + target.deltaAOff)),
      defense: Math.max(2, Math.min(10, aDef + target.deltaADef)),
    };
    nextOv[tB.id] = {
      offense: Math.max(2, Math.min(10, bOff + target.deltaBOff)),
      defense: Math.max(2, Math.min(10, bDef + target.deltaBDef)),
    };
  }

  const nextQueue = queue.map((t) =>
    t.id === tradeId ? { ...t, status: (approved ? 'APPROVED' : 'VETOED') as 'APPROVED' | 'VETOED' } : t
  );
  const approvalDelta = decision === 'FORCE_BLOCKBUSTER' ? -2 : approved ? 1 : -1;

  return updateCommissionerRules(save, {
    configPatch: {
      teamOvrOverrides: nextOv,
      tradeQueue: nextQueue,
      approvalRating: Math.max(10, Math.min(100, (cfg.approvalRating ?? 75) + approvalDelta)),
    },
    ruleTitle: `${approved ? (decision === 'FORCE_BLOCKBUSTER' ? 'FORCED TRADE' : 'APPROVED TRADE') : 'VETOED TRADE'}: ${tA.shortName} ↔ ${tB.shortName}`,
    ruleSummary: approved
      ? `${tA.shortName} traded ${target.teamAGives} to ${tB.shortName} for ${target.teamBGives}.`
      : `Commissioner vetoed proposed deal (${target.teamAGives} ↔ ${target.teamBGives}).`,
  });
}
