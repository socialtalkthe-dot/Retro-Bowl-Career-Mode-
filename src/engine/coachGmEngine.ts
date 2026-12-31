import {
  CareerEra,
  CareerSave,
  LeagueTeam,
  PlayerAttributes,
  Position,
  Teammate,
} from '../types/career';
import { getTeamsForEra } from '../data/teams';
import { REAL_ROSTERS_BY_TEAM } from '../data/realRosters';
import { calculateStarRating, POSITION_RATING_CAPS } from './careerEngine';

export interface DraftProspect {
  id: string;
  rank: number;
  name: string;
  position: Position;
  jersey: number;
  age: number;
  classYear: string;
  origin: string;
  stars: number; // 2-5
  rating: number; // 2.0-5.0
  potential: number; // 3.0-5.0
  archetype: string;
  fortyYard: string;
  benchReps: number;
  scoutGrade: string;
  scoutingNote: string;
  roundProj: number;
  pickProj: number;
  scouted?: boolean;
  draftedByTeamId?: string;
  draftedByName?: string;
  salaryM: number;
  costCc: number;
  attributes: PlayerAttributes;
  maxAttributes: PlayerAttributes;
  skinTone: string;
  hairColor: string;
  faceId: number;
}

export interface TradeAssetPlayer {
  id: string;
  name: string;
  position: Position;
  jersey: number;
  age: number;
  rating: number;
  potential: number;
  salaryM: number;
  valuePts: number;
  attributes?: PlayerAttributes;
  maxAttributes?: PlayerAttributes;
  skinTone: string;
  hairColor: string;
  faceId: number;
}

export interface IncomingTradeOffer {
  id: string;
  teamId: string;
  teamName: string;
  teamShort: string;
  givePlayer: Teammate; // user gives away
  receivePlayer?: TradeAssetPlayer; // CPU gives player
  receivePickRound?: 1 | 2 | 3; // CPU gives pick
  headline: string;
  fairnessPct: number; // >100 great for user
}

export interface FantasyDraftEntry {
  pickNumber: number;
  round: number;
  teamId: string;
  teamName: string;
  teamShort: string;
  playerId: string;
  playerName: string;
  position: Position;
  rating: number;
  isUser: boolean;
}

export interface FantasyDraftState {
  active: boolean;
  complete: boolean;
  numTeams: number;
  numRounds: number;
  userSlot: number; // 0-based
  currentPickIdx: number; // 0-based overall pick
  teams: Array<{ id: string; name: string; shortName: string; isUser: boolean }>;
  pool: DraftProspect[];
  userPicks: DraftProspect[];
  log: FantasyDraftEntry[];
}

const FIRST_NAMES = [
  'Jalen', 'Malik', 'Caleb', 'Drake', 'Travis', 'Jayden', 'Dante', 'Xavier',
  'Marcus', 'Devon', 'Trey', 'Bryce', 'Kyler', 'Cam', 'Ashton', 'Isaiah',
  'Micah', 'Garrett', 'Devin', 'Lamar', 'Brock', 'Bijan', 'Amon', 'Zay',
  'Jordan', 'Quentin', 'Tyreek', 'Ja’Marr', 'Nolan', 'Carter', 'Mason', 'Cole',
  'Elijah', 'Kobe', 'Tyson', 'Gabe', 'Derrick', 'Aidan', 'Justin', 'Tariq',
];

const LAST_NAMES = [
  'Carter', 'Brooks', 'Hayes', 'Williams', 'Daniels', 'Hunter', 'Simmons', 'Reid',
  'Jackson', 'Harrison', 'Nabers', 'Bowers', 'Mitchell', 'Vance', 'Washington', 'Ford',
  'Sanders', 'Collins', 'Stroud', 'Jefferson', 'Chase', 'Parsons', 'Gardner', 'Surtain',
  'Bosa', 'Sewell', 'Crosby', 'Gibbs', 'Flowers', 'Robinson', 'Wilson', 'Brown',
  'Moore', 'Thomas', 'Miller', 'White', 'Davis', 'Clark', 'Walker', 'Green',
];

const COLLEGES = [
  'Alabama', 'Ohio State', 'Georgia', 'Texas', 'Michigan', 'LSU', 'Oregon', 'Penn State',
  'Notre Dame', 'Florida State', 'Clemson', 'Oklahoma', 'USC', 'Washington', 'Tennessee', 'Miami',
];

const HS_TOWNS = [
  'Dallas, TX', 'Miami, FL', 'Atlanta, GA', 'Los Angeles, CA', 'Houston, TX', 'Charlotte, NC',
  'Tampa, FL', 'Detroit, MI', 'Columbus, OH', 'Phoenix, AZ', 'Chicago, IL', 'New Orleans, LA',
];

const SKIN_TONES = ['#f5d0b5', '#e0ac69', '#c68642', '#8d5524', '#5c3a21'];
const HAIR_COLORS = ['#18181b', '#3b2314', '#5c3824', '#713f12', '#27272a'];

const ARCHETYPES: Record<Position, string[]> = {
  QB: ['Dual-Threat', 'Pocket Sniper', 'Gunslinger', 'Field General'],
  RB: ['Power Back', 'Elusive Back', '3-Down Workhorse', 'Home-Run Threat'],
  WR: ['Deep Threat', 'Route Technician', 'YAC Monster', 'Red-Zone Alpha'],
  TE: ['Matchup Nightmare', 'Possession TE', 'Blocker & Seam'],
  OL: ['Mauler', 'Pass Protector', 'Road Grader'],
  DL: ['Edge Rusher', 'Interior Disrupter', 'Power End'],
  LB: ['Sideline-to-Sideline', 'Blitz Hawk', 'MIKE Captain'],
  DB: ['Lockdown Corner', 'Ball Hawk', 'Box Safety'],
  CB: ['Lockdown Corner', 'Press Man', 'Slot Hawk'],
  S: ['Centerfielder', 'Box Safety', 'Ball Hawk'],
  K: ['Boomer Leg', 'Clutch Specialist'],
  P: ['Pin-Deep Punter', 'Hang-Time Specialist'],
  KR: ['Jet Returner', 'Open-Field Burner'],
  PR: ['Shifty Returner', 'Sure-Hands PR'],
};

function seededRand(seed: number): () => number {
  let s = Math.abs(Math.floor(seed)) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildAttrsFromRating(pos: Position, rating: number, potential: number): {
  attributes: PlayerAttributes;
  maxAttributes: PlayerAttributes;
} {
  const caps = POSITION_RATING_CAPS[pos];
  const r = Math.min(1, Math.max(0.4, rating / 5));
  const p = Math.min(1, Math.max(r, potential / 5));
  const attributes: PlayerAttributes = {
    speed: Math.max(3, Math.min(10, Math.round(caps.speed * r))),
    strength: Math.max(3, Math.min(10, Math.round(caps.strength * r))),
    stamina: Math.max(3, Math.min(10, Math.round(caps.stamina * r))),
    skill: Math.max(3, Math.min(10, Math.round(caps.skill * r))),
    footballIq: Math.max(3, Math.min(10, Math.round(caps.footballIq * r))),
    clutch: Math.max(3, Math.min(10, Math.round(caps.clutch * r))),
  };
  const maxAttributes: PlayerAttributes = {
    speed: Math.max(attributes.speed, Math.min(10, Math.round(caps.speed * p))),
    strength: Math.max(attributes.strength, Math.min(10, Math.round(caps.strength * p))),
    stamina: Math.max(attributes.stamina, Math.min(10, Math.round(caps.stamina * p))),
    skill: Math.max(attributes.skill, Math.min(10, Math.round(caps.skill * p))),
    footballIq: Math.max(attributes.footballIq, Math.min(10, Math.round(caps.footballIq * p))),
    clutch: Math.max(attributes.clutch, Math.min(10, Math.round(caps.clutch * p))),
  };
  return { attributes, maxAttributes };
}

function makeScoutNote(pos: Position, rating: number, potential: number, arch: string): string {
  if (rating >= 4.5) return `Generational ${arch.toLowerCase()}. Immediate Day-1 franchise cornerstone.`;
  if (potential >= 4.5) return `High-ceiling ${arch.toLowerCase()} with All-Pro upside and elite athletic traits.`;
  if (pos === 'QB') return `Sharp processor with strong pocket poise and clean ball placement.`;
  if (pos === 'WR' || pos === 'RB') return `Explosive burst in open space and reliable hands on third down.`;
  if (pos === 'DL' || pos === 'LB' || pos === 'DB') return `Relentless motor, violent hands, and high football IQ on film.`;
  return `Consistent technician who adds immediate roster depth and toughness.`;
}

function calcPickJersey(pos: Position, rand: () => number): number {
  const ranges: Record<Position, [number, number]> = {
    QB: [1, 18],
    RB: [20, 39],
    WR: [1, 19],
    TE: [80, 89],
    OL: [55, 79],
    DL: [90, 99],
    LB: [40, 59],
    DB: [1, 34],
    CB: [1, 29],
    S: [20, 39],
    K: [1, 19],
    P: [1, 19],
    KR: [1, 29],
    PR: [1, 29],
  };
  const [lo, hi] = ranges[pos];
  return lo + Math.floor(rand() * (hi - lo + 1));
}

export function generateDraftBoard(
  era: CareerEra,
  seed: number,
  count = 36,
  fantasyMode = false
): DraftProspect[] {
  const safeEra = era === 'RETIRED' ? 'NFL' : era;
  const rand = seededRand(seed);
  const posPool: Position[] = [
    'QB', 'WR', 'DL', 'DB', 'RB', 'LB', 'OL', 'TE', 'WR', 'DB', 'DL', 'QB',
    'RB', 'OL', 'LB', 'WR', 'DB', 'TE', 'DL', 'K', 'P',
  ];
  const usedNames = new Set<string>();
  const prospects: DraftProspect[] = [];

  for (let i = 0; i < count; i++) {
    const pos = posPool[i % posPool.length];
    let name = '';
    for (let attempt = 0; attempt < 20; attempt++) {
      const f = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
      const l = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
      const cand = `${f} ${l}`;
      if (!usedNames.has(cand)) {
        name = cand;
        usedNames.add(cand);
        break;
      }
    }
    if (!name) name = `Prospect ${i + 1}`;

    const rankFactor = 1 - i / Math.max(1, count);
    const baseRating = fantasyMode
      ? Math.max(3.0, Math.min(5.0, 3.2 + rankFactor * 1.7 + (rand() * 0.35 - 0.15)))
      : Math.max(2.5, Math.min(4.9, 2.7 + rankFactor * 1.9 + (rand() * 0.4 - 0.2)));
    const rating = Math.round(baseRating * 2) / 2;
    const potential = Math.min(
      5.0,
      Math.max(rating, Math.round((rating + 0.5 + rand() * 0.9) * 2) / 2)
    );
    const { attributes, maxAttributes } = buildAttrsFromRating(pos, rating, potential);
    const stars = Math.min(5, Math.max(2, Math.round(potential)));
    const archList = ARCHETYPES[pos];
    const archetype = archList[Math.floor(rand() * archList.length)];
    const fortyBase =
      pos === 'WR' || pos === 'DB'
        ? 4.28
        : pos === 'RB'
          ? 4.35
          : pos === 'QB' || pos === 'TE' || pos === 'LB'
            ? 4.5
            : 4.88;
    const fortyYard = (fortyBase + rand() * 0.32 - rankFactor * 0.08).toFixed(2);
    const benchReps =
      pos === 'OL' || pos === 'DL'
        ? 24 + Math.floor(rand() * 14)
        : pos === 'LB' || pos === 'TE'
          ? 18 + Math.floor(rand() * 10)
          : 11 + Math.floor(rand() * 11);

    const origin =
      safeEra === 'NFL'
        ? COLLEGES[Math.floor(rand() * COLLEGES.length)]
        : HS_TOWNS[Math.floor(rand() * HS_TOWNS.length)];
    const age =
      safeEra === 'HIGH_SCHOOL' ? 15 + Math.floor(rand() * 2) : safeEra === 'COLLEGE' ? 18 + Math.floor(rand() * 2) : 21 + Math.floor(rand() * 2);
    const classYear =
      safeEra === 'HIGH_SCHOOL' ? (age === 15 ? 'Fr' : 'So') : safeEra === 'COLLEGE' ? 'Fr' : 'Rookie';

    const roundProj = i < 10 ? 1 : i < 22 ? 2 : 3;
    const scoutGrade =
      rating >= 4.5 ? 'A+' : rating >= 4.0 ? 'A' : rating >= 3.5 ? 'B+' : rating >= 3.0 ? 'B' : 'C+';

    prospects.push({
      id: `${fantasyMode ? 'fd' : 'dp'}_${seed}_${i}`,
      rank: i + 1,
      name,
      position: pos,
      jersey: calcPickJersey(pos, rand),
      age,
      classYear,
      origin,
      stars,
      rating: calculateStarRating(attributes, pos),
      potential,
      archetype,
      fortyYard,
      benchReps,
      scoutGrade,
      scoutingNote: makeScoutNote(pos, rating, potential, archetype),
      roundProj,
      pickProj: i + 1,
      scouted: i < 5, // Top 5 prospects auto-scouted on the board
      salaryM: safeEra === 'NFL' ? Math.max(2, Math.round(rating * 3.5)) : 0,
      costCc: Math.max(5, Math.round(rating * 3)),
      attributes,
      maxAttributes,
      skinTone: SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)],
      hairColor: HAIR_COLORS[Math.floor(rand() * HAIR_COLORS.length)],
      faceId: Math.floor(rand() * 12),
    });
  }

  return prospects
    .sort((a, b) => b.rating * 2 + b.potential - (a.rating * 2 + a.potential))
    .map((p, idx) => ({
      ...p,
      rank: idx + 1,
      pickProj: idx + 1,
      roundProj: idx < 10 ? 1 : idx < 22 ? 2 : 3,
    }));
}

export function prospectToTeammate(p: DraftProspect, era: CareerEra): Teammate {
  const safeEra = era === 'RETIRED' ? 'NFL' : era;
  return {
    id: `drafted_${p.id}_${Date.now()}`,
    name: p.name,
    position: p.position,
    jersey: p.jersey,
    age: p.age,
    rating: p.rating,
    potential: p.potential,
    attributes: p.attributes,
    maxAttributes: p.maxAttributes,
    morale: 90,
    condition: 99,
    faceId: p.faceId,
    skinTone: p.skinTone,
    hairColor: p.hairColor,
    isStar: p.rating >= 3.5,
    salaryM: safeEra === 'NFL' ? p.salaryM : 0,
    contractYears: safeEra === 'NFL' ? 4 : safeEra === 'COLLEGE' ? 3 : 2,
    classYear: p.classYear,
    trait: p.archetype,
    stats: { yards: 0, tds: 0, tackles: 0 },
  };
}

export function tradePlayerValue(rating: number, potential: number, age: number): number {
  const ageFactor = age <= 24 ? 1.15 : age <= 27 ? 1.0 : age <= 30 ? 0.85 : 0.7;
  return Math.round((rating * 18 + potential * 9) * ageFactor);
}

export function tradePickValue(round: 1 | 2 | 3): number {
  return round === 1 ? 92 : round === 2 ? 62 : 38;
}

export function generateCpuTradeAssets(
  team: LeagueTeam,
  era: CareerEra,
  seed: number
): TradeAssetPlayer[] {
  const safeEra = era === 'RETIRED' ? 'NFL' : era;
  const rand = seededRand(seed + team.id.length * 97);
  const positions: Position[] = ['QB', 'WR', 'RB', 'DL', 'LB', 'DB', 'TE', 'OL'];
  return positions.slice(0, 6).map((pos, idx) => {
    const f = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const l = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    const rating = Math.round((2.8 + rand() * 2.0) * 2) / 2;
    const potential = Math.min(5.0, Math.max(rating, Math.round((rating + rand() * 0.9) * 2) / 2));
    const age = safeEra === 'HIGH_SCHOOL' ? 16 : safeEra === 'COLLEGE' ? 19 + (idx % 3) : 23 + Math.floor(rand() * 7);
    const { attributes, maxAttributes } = buildAttrsFromRating(pos, rating, potential);
    const finalRating = calculateStarRating(attributes, pos);
    return {
      id: `cpu_${team.id}_${pos}_${idx}`,
      name: `${f} ${l}`,
      position: pos,
      jersey: calcPickJersey(pos, rand),
      age,
      rating: finalRating,
      potential,
      salaryM: safeEra === 'NFL' ? Math.max(3, Math.round(finalRating * 4)) : 0,
      valuePts: tradePlayerValue(finalRating, potential, age),
      attributes,
      maxAttributes,
      skinTone: SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)],
      hairColor: HAIR_COLORS[Math.floor(rand() * HAIR_COLORS.length)],
      faceId: Math.floor(rand() * 12),
    };
  });
}

export function generateIncomingTradeOffers(save: CareerSave): IncomingTradeOffer[] {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const league = getTeamsForEra(safeEra, save.selectedState).filter((t) => t.id !== save.teamId);
  if (league.length === 0 || save.roster.length === 0) return [];
  const rand = seededRand(save.seasonNumber * 1000 + save.week * 37 + save.teamId.length * 11);
  const tradable = [...save.roster].sort((a, b) => b.rating - a.rating).slice(0, 6);
  const offers: IncomingTradeOffer[] = [];

  for (let i = 0; i < Math.min(3, tradable.length, league.length); i++) {
    const team = league[Math.floor(rand() * league.length)];
    const give = tradable[i];
    const giveVal = tradePlayerValue(give.rating, give.potential, give.age);
    const offerPick = i === 1 || rand() < 0.45;
    if (offerPick) {
      const pickRound: 1 | 2 | 3 = giveVal >= 85 ? 1 : giveVal >= 58 ? 2 : 3;
      const recvVal = tradePickValue(pickRound);
      offers.push({
        id: `offer_${save.week}_${i}_${team.id}`,
        teamId: team.id,
        teamName: team.name,
        teamShort: team.shortName,
        givePlayer: give,
        receivePickRound: pickRound,
        headline: `${team.shortName.toUpperCase()} wants ${give.position} ${give.name.toUpperCase()} for a RD ${pickRound} pick`,
        fairnessPct: Math.round((recvVal / Math.max(1, giveVal)) * 100),
      });
    } else {
      const assets = generateCpuTradeAssets(team, safeEra, save.seasonNumber * 77 + i * 19);
      const recv = assets.sort((a, b) => Math.abs(a.valuePts - giveVal) - Math.abs(b.valuePts - giveVal))[0];
      offers.push({
        id: `offer_${save.week}_${i}_${team.id}`,
        teamId: team.id,
        teamName: team.name,
        teamShort: team.shortName,
        givePlayer: give,
        receivePlayer: recv,
        headline: `${team.shortName.toUpperCase()} offers ${recv.position} ${recv.name.toUpperCase()} (${recv.rating.toFixed(1)}★)`,
        fairnessPct: Math.round((recv.valuePts / Math.max(1, giveVal)) * 100),
      });
    }
  }
  return offers;
}

export function getFantasyDraftLeagueTeams(save: CareerSave): LeagueTeam[] {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const allEraTeams = getTeamsForEra(safeEra, save.selectedState);
  const myTeam = allEraTeams.find((t) => t.id === save.teamId) ?? allEraTeams[0];
  if (safeEra === 'NFL') {
    return allEraTeams;
  }
  if (safeEra === 'COLLEGE') {
    const mySub = myTeam?.subdivision ?? 'FBS';
    const subTeams = allEraTeams.filter((t) => (t.subdivision ?? 'FBS') === mySub);
    return subTeams.length >= 8 ? subTeams : allEraTeams;
  }
  // High school: draft against everyone in the same state division/league (capped at 64 for snappiness)
  const sameDiv = allEraTeams.filter((t) => t.division === myTeam?.division);
  const pool = sameDiv.length >= 8 ? sameDiv : allEraTeams;
  if (pool.length <= 64) return pool;
  const others = pool.filter((t) => t.id !== myTeam?.id).slice(0, 63);
  return myTeam ? [myTeam, ...others] : pool.slice(0, 64);
}

export const FANTASY_DRAFT_ROUND_OPTIONS: ReadonlyArray<10 | 12 | 30> = [10, 12, 30];

export function getFantasyRosterTargets(numRounds: number): Array<{ pos: Position; target: number }> {
  if (numRounds <= 10) {
    return [
      { pos: 'QB', target: 1 },
      { pos: 'RB', target: 1 },
      { pos: 'WR', target: 2 },
      { pos: 'TE', target: 1 },
      { pos: 'OL', target: 1 },
      { pos: 'DL', target: 1 },
      { pos: 'LB', target: 1 },
      { pos: 'DB', target: 1 },
      { pos: 'K', target: 1 },
      { pos: 'P', target: 0 },
    ];
  }
  if (numRounds <= 12) {
    return [
      { pos: 'QB', target: 1 },
      { pos: 'RB', target: 1 },
      { pos: 'WR', target: 2 },
      { pos: 'TE', target: 1 },
      { pos: 'OL', target: 2 },
      { pos: 'DL', target: 1 },
      { pos: 'LB', target: 1 },
      { pos: 'DB', target: 1 },
      { pos: 'K', target: 1 },
      { pos: 'P', target: 1 },
    ];
  }
  if (numRounds >= 28) {
    return [
      { pos: 'QB', target: 2 },
      { pos: 'RB', target: 3 },
      { pos: 'WR', target: 4 },
      { pos: 'TE', target: 2 },
      { pos: 'OL', target: 5 },
      { pos: 'DL', target: 4 },
      { pos: 'LB', target: 4 },
      { pos: 'DB', target: 4 },
      { pos: 'K', target: 1 },
      { pos: 'P', target: 1 },
    ];
  }
  // Proportional fallback for intermediate round counts
  const scale = numRounds / 12;
  return [
    { pos: 'QB', target: Math.max(1, Math.round(1 * scale)) },
    { pos: 'RB', target: Math.max(1, Math.round(1.1 * scale)) },
    { pos: 'WR', target: Math.max(2, Math.round(1.8 * scale)) },
    { pos: 'TE', target: Math.max(1, Math.round(0.9 * scale)) },
    { pos: 'OL', target: Math.max(1, Math.round(1.9 * scale)) },
    { pos: 'DL', target: Math.max(1, Math.round(1.5 * scale)) },
    { pos: 'LB', target: Math.max(1, Math.round(1.4 * scale)) },
    { pos: 'DB', target: Math.max(1, Math.round(1.6 * scale)) },
    { pos: 'K', target: 1 },
    { pos: 'P', target: 1 },
  ];
}

export function getFullRosterRoundDefault(save: CareerSave): number {
  const baseLimit = Number(save.rosterLimit);
  if (baseLimit === 10 || baseLimit === 12 || baseLimit === 30) {
    return baseLimit;
  }
  return 12;
}

export function initFantasyDraft(
  save: CareerSave,
  userSlot = 0,
  numTeamsOverride?: number,
  numRounds = 12
): FantasyDraftState {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const leagueTeams = getFantasyDraftLeagueTeams(save);
  const myTeam = leagueTeams.find((t) => t.id === save.teamId) ?? leagueTeams[0];
  const desiredCount =
    typeof numTeamsOverride === 'number' && numTeamsOverride >= 2
      ? Math.min(leagueTeams.length, numTeamsOverride)
      : leagueTeams.length;
  const others = leagueTeams.filter((t) => t.id !== myTeam.id).slice(0, Math.max(1, desiredCount - 1));
  const numTeams = 1 + others.length;

  // Shuffle CPU team order deterministically so the draft order isn't strictly alphabetical
  const randOrder = seededRand(save.seasonNumber * 991 + save.teamId.length * 73 + 17);
  const shuffledOthers = [...others];
  for (let i = shuffledOthers.length - 1; i > 0; i--) {
    const j = Math.floor(randOrder() * (i + 1));
    const tmp = shuffledOthers[i];
    shuffledOthers[i] = shuffledOthers[j];
    shuffledOthers[j] = tmp;
  }

  const clampedSlot = Math.max(0, Math.min(numTeams - 1, userSlot));
  const teams: FantasyDraftState['teams'] = [];
  let oIdx = 0;
  for (let s = 0; s < numTeams; s++) {
    if (s === clampedSlot) {
      teams.push({ id: myTeam.id, name: myTeam.name, shortName: myTeam.shortName, isUser: true });
    } else {
      const t = shuffledOthers[oIdx++] ?? myTeam;
      teams.push({ id: t.id, name: t.name, shortName: t.shortName, isUser: false });
    }
  }

  const totalPicksNeeded = numTeams * numRounds;
  const targetPoolSize = totalPicksNeeded + Math.max(60, Math.round(numTeams * 1.5));

  let pool: DraftProspect[] = [];
  if (safeEra === 'NFL' || safeEra === 'COLLEGE') {
    const prefix = safeEra === 'NFL' ? 'nfl_' : 'col_';
    const teamLookup = new Map(getTeamsForEra(safeEra, save.selectedState).map((t) => [t.id, t]));
    const rand = seededRand(save.seasonNumber * 733 + save.teamId.length * 41);
    const seenNames = new Set<string>();
    const rawReal: DraftProspect[] = [];

    Object.entries(REAL_ROSTERS_BY_TEAM).forEach(([teamIdKey, players]) => {
      if (!teamIdKey.startsWith(prefix)) return;
      const teamMeta = teamLookup.get(teamIdKey);
      const originLabel = teamMeta?.shortName ?? teamIdKey.replace(prefix, '').toUpperCase();
      players.forEach((rp, idx) => {
        const fullName = `${rp.f} ${rp.l}`.trim();
        if (!fullName || fullName.includes('TBD') || seenNames.has(fullName.toLowerCase())) return;
        seenNames.add(fullName.toLowerCase());
        const pos = (['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P'].includes(rp.p)
          ? rp.p
          : 'WR') as Position;
        const skill = Math.max(1, Math.min(10, rp.s || 5));
        const speed = Math.max(1, Math.min(10, rp.sp || 5));
        const strength = Math.max(1, Math.min(10, rp.st || 5));
        const stamina = Math.max(1, Math.min(10, rp.stm || 5));
        const iq = Math.max(3, Math.min(10, Math.round((skill + stamina) * 0.5)));
        const clutch = Math.max(3, Math.min(10, Math.round((skill + speed) * 0.5)));
        const attributes: PlayerAttributes = {
          speed,
          strength,
          stamina,
          skill,
          footballIq: iq,
          clutch,
        };
        const potMult = Math.max(1, (rp.pr || rp.r || 3) / Math.max(1, rp.r || 3));
        const maxAttributes: PlayerAttributes = {
          speed: Math.max(speed, Math.min(10, Math.round(speed * potMult))),
          strength: Math.max(strength, Math.min(10, Math.round(strength * potMult))),
          stamina: Math.max(stamina, Math.min(10, Math.round(stamina * potMult))),
          skill: Math.max(skill, Math.min(10, Math.round(skill * potMult))),
          footballIq: Math.max(iq, Math.min(10, Math.round(iq * potMult))),
          clutch: Math.max(clutch, Math.min(10, Math.round(clutch * potMult))),
        };
        const rating = Math.max(1.5, Math.min(5.0, Number(rp.r) || calculateStarRating(attributes, pos)));
        const potential = Math.max(rating, Math.min(5.0, Number(rp.pr) || rating));
        const archList = ARCHETYPES[pos] ?? ['Playmaker'];
        const archetype = archList[Math.floor(rand() * archList.length)];
        const fortyBase =
          pos === 'WR' || pos === 'DB'
            ? 4.24
            : pos === 'RB'
              ? 4.32
              : pos === 'QB' || pos === 'TE' || pos === 'LB'
                ? 4.46
                : 4.82;
        const fortyYard = Math.max(4.22, fortyBase + (10 - speed) * 0.045).toFixed(2);
        rawReal.push({
          id: `real_fd_${teamIdKey}_${idx}`,
          rank: 1,
          name: fullName,
          position: pos,
          jersey: rp.j && rp.j > 0 ? rp.j : calcPickJersey(pos, rand),
          age: rp.a || (safeEra === 'NFL' ? 25 : 20),
          classYear: safeEra === 'NFL' ? 'Pro' : rp.a <= 19 ? 'Fr' : rp.a === 20 ? 'So' : rp.a === 21 ? 'Jr' : 'Sr',
          origin: originLabel,
          stars: Math.min(5, Math.max(2, Math.round(rating))),
          rating,
          potential,
          archetype,
          fortyYard,
          benchReps: Math.min(38, 10 + strength * 2 + Math.floor(rand() * 5)),
          scoutGrade: rating >= 4.5 ? 'A+' : rating >= 4.0 ? 'A' : rating >= 3.5 ? 'B+' : rating >= 3.0 ? 'B' : 'C+',
          scoutingNote: `Real ${safeEra} database player (${originLabel}) — ${rating.toFixed(1)}★ OVR / ${potential.toFixed(1)}★ POT.`,
          roundProj: 1,
          pickProj: 1,
          scouted: true,
          salaryM: safeEra === 'NFL' ? Math.max(2, Math.round(rating * 4)) : 0,
          costCc: Math.max(5, Math.round(rating * 3)),
          attributes,
          maxAttributes,
          skinTone: SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)],
          hairColor: HAIR_COLORS[Math.floor(rand() * HAIR_COLORS.length)],
          faceId: Math.floor(rand() * 12),
        });
      });
    });

    // Keep ALL real players first, then top up with realistic depth recruits/FAs so EVERY team fills a whole roster!
    const deficit = Math.max(0, targetPoolSize - rawReal.length);
    const fillerPool: DraftProspect[] =
      deficit > 0
        ? generateDraftBoard(
            safeEra,
            save.seasonNumber * 1237 + numTeams * 19 + 77,
            deficit,
            true
          ).map((fp, fIdx) => ({
            ...fp,
            id: `fd_depth_${fIdx}`,
            rating: Math.max(1.5, Math.min(3.5, Number((fp.rating * 0.78).toFixed(1)))),
            potential: Math.max(2.0, Math.min(4.0, Number((fp.potential * 0.85).toFixed(1)))),
            stars: Math.max(2, Math.min(3, Math.round(fp.rating * 0.78))),
            scoutGrade: fp.rating >= 3.8 ? 'B' : fp.rating >= 3.0 ? 'C+' : 'C',
            scoutingNote: `Depth pool ${safeEra === 'NFL' ? 'free agent' : 'walk-on / transfer'} — ${fp.origin}.`,
            scouted: true,
          }))
        : [];

    pool = [...rawReal, ...fillerPool]
      .sort(
        (a, b) =>
          b.rating * 2.2 + b.potential + (b.position === 'QB' ? 0.18 : 0) -
          (a.rating * 2.2 + a.potential + (a.position === 'QB' ? 0.18 : 0))
      )
      .slice(0, targetPoolSize)
      .map((p, idx) => ({
        ...p,
        rank: idx + 1,
        pickProj: idx + 1,
        roundProj: Math.floor(idx / numTeams) + 1,
      }));
  }

  if (pool.length === 0) {
    pool = generateDraftBoard(
      safeEra,
      Date.now() % 99999 + save.seasonNumber * 31,
      targetPoolSize,
      true
    );
  }

  return {
    active: true,
    complete: false,
    numTeams,
    numRounds,
    userSlot: clampedSlot,
    currentPickIdx: 0,
    teams,
    pool,
    userPicks: [],
    log: [],
  };
}

export function getTeamIndexForSnakePick(pickIdx: number, numTeams: number): number {
  const round = Math.floor(pickIdx / numTeams);
  const inRound = pickIdx % numTeams;
  return round % 2 === 0 ? inRound : numTeams - 1 - inRound;
}

export function makeFantasyDraftPick(
  state: FantasyDraftState,
  prospectId: string
): FantasyDraftState {
  if (state.complete) return state;
  const totalPicks = state.numTeams * state.numRounds;
  const teamSlot = getTeamIndexForSnakePick(state.currentPickIdx, state.numTeams);
  const draftingTeam = state.teams[teamSlot];
  const target = state.pool.find((p) => p.id === prospectId && !p.draftedByTeamId);
  if (!target) return state;

  const round = Math.floor(state.currentPickIdx / state.numTeams) + 1;
  const updatedPool = state.pool.map((p) =>
    p.id === target.id
      ? { ...p, draftedByTeamId: draftingTeam.id, draftedByName: draftingTeam.shortName }
      : p
  );
  const entry: FantasyDraftEntry = {
    pickNumber: state.currentPickIdx + 1,
    round,
    teamId: draftingTeam.id,
    teamName: draftingTeam.name,
    teamShort: draftingTeam.shortName,
    playerId: target.id,
    playerName: target.name,
    position: target.position,
    rating: target.rating,
    isUser: draftingTeam.isUser,
  };

  const nextIdx = state.currentPickIdx + 1;
  return {
    ...state,
    currentPickIdx: nextIdx,
    complete: nextIdx >= totalPicks,
    pool: updatedPool,
    userPicks: draftingTeam.isUser ? [...state.userPicks, target] : state.userPicks,
    log: [entry, ...state.log].slice(0, 600),
  };
}

export function advanceCpuFantasyPicks(state: FantasyDraftState): FantasyDraftState {
  if (state.complete) return state;
  const totalPicks = state.numTeams * state.numRounds;
  const roundTargetsMap = new Map<Position, number>(
    getFantasyRosterTargets(state.numRounds).map((t) => [t.pos, t.target])
  );

  // Clone pool once and index available players cleanly for O(N) performance even with 134+ FBS teams!
  const nextPool = state.pool.map((p) => (p.draftedByTeamId ? p : { ...p }));
  const teamPosCounts = new Map<string, Map<Position, number>>();
  for (const l of state.log) {
    let m = teamPosCounts.get(l.teamId);
    if (!m) {
      m = new Map<Position, number>();
      teamPosCounts.set(l.teamId, m);
    }
    m.set(l.position, (m.get(l.position) ?? 0) + 1);
  }
  // Also count from pool if log was capped at 600
  if (state.log.length >= 600) {
    teamPosCounts.clear();
    for (const p of nextPool) {
      if (!p.draftedByTeamId) continue;
      let m = teamPosCounts.get(p.draftedByTeamId);
      if (!m) {
        m = new Map<Position, number>();
        teamPosCounts.set(p.draftedByTeamId, m);
      }
      m.set(p.position, (m.get(p.position) ?? 0) + 1);
    }
  }

  let pickIdx = state.currentPickIdx;
  let scanCursor = 0;
  const newLogEntries: FantasyDraftEntry[] = [];

  while (pickIdx < totalPicks) {
    const teamSlot = getTeamIndexForSnakePick(pickIdx, state.numTeams);
    const team = state.teams[teamSlot];
    if (team.isUser) break;

    // Advance scanCursor to the first undrafted player in our sorted pool
    while (scanCursor < nextPool.length && nextPool[scanCursor].draftedByTeamId) {
      scanCursor++;
    }
    if (scanCursor >= nextPool.length) break;

    let posMap = teamPosCounts.get(team.id);
    if (!posMap) {
      posMap = new Map<Position, number>();
      teamPosCounts.set(team.id, posMap);
    }

    // Score up to 14 top undrafted candidates weighted by roster need
    let bestIdx = scanCursor;
    let bestScore = -999;
    let checked = 0;
    for (let i = scanCursor; i < nextPool.length && checked < 14; i++) {
      const cand = nextPool[i];
      if (cand.draftedByTeamId) continue;
      checked++;
      const curCount = posMap.get(cand.position) ?? 0;
      const targetCount = roundTargetsMap.get(cand.position) ?? 1;
      const needBonus =
        targetCount === 0
          ? -0.9
          : curCount === 0
            ? 0.55
            : curCount < targetCount
              ? 0.25
              : -0.65 * (curCount - targetCount + 1);
      const score = cand.rating + cand.potential * 0.25 + needBonus;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const chosen = nextPool[bestIdx];
    const round = Math.floor(pickIdx / state.numTeams) + 1;
    chosen.draftedByTeamId = team.id;
    chosen.draftedByName = team.shortName;
    posMap.set(chosen.position, (posMap.get(chosen.position) ?? 0) + 1);

    newLogEntries.push({
      pickNumber: pickIdx + 1,
      round,
      teamId: team.id,
      teamName: team.name,
      teamShort: team.shortName,
      playerId: chosen.id,
      playerName: chosen.name,
      position: chosen.position,
      rating: chosen.rating,
      isUser: false,
    });
    pickIdx++;
  }

  // Keep most recent 400 log entries so UI stays snappy even in 134-team drafts
  const combinedLog = [...newLogEntries.reverse(), ...state.log].slice(0, 400);

  return {
    ...state,
    currentPickIdx: pickIdx,
    complete: pickIdx >= totalPicks,
    pool: nextPool,
    log: combinedLog,
  };
}

export function applyFantasyDraftRoster(
  save: CareerSave,
  drafted: DraftProspect[]
): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const converted = drafted.map((p) => prospectToTeammate(p, next.era));
  // Keep any remaining old depth backups beyond the fantasy picks so roster stays full for injuries
  const keepBackups = next.roster
    .filter((tm) => {
      const samePosCount = converted.filter((c) => c.position === tm.position).length;
      return samePosCount < 2;
    })
    .slice(0, Math.max(0, 28 - converted.length))
    .map((tm) => ({ ...tm, reserve: true }));
  next.roster = [...converted, ...keepBackups];
  next.pendingFantasyDraft = false;
  next.player.morale = Math.min(100, (next.player.morale || 75) + 10);
  const isCoach = (next.careerMode ?? 'PLAYER') === 'COACH';
  if (isCoach) {
    next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 6);
  }
  const safeEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const myTeam = getTeamsForEra(safeEra, next.selectedState).find((t) => t.id === next.teamId);
  const leaderText = isCoach
    ? `Head Coach ${next.player.lastName}`
    : `${myTeam?.shortName ?? 'The squad'} (with ${next.player.position} ${next.player.firstName} ${next.player.lastName})`;
  next.newsFeed.unshift({
    id: `fantasy_${Date.now()}`,
    week: next.week,
    headline: `FANTASY DRAFT COMPLETE: ${converted.length} NEW STARS ARRIVE!`,
    body: `${leaderText} reshaped the roster in a ${drafted.length}-round Fantasy Draft led by ${converted
      .slice(0, 3)
      .map((p) => `${p.position} ${p.name}`)
      .join(', ')}.`,
  });
  return next;
}

export interface RecruitProspect extends DraftProspect {
  interestPct: number; // 0-100 toward user's program
  offered: boolean;
  visited: boolean;
  committedTeamId?: string;
  committedTeamName?: string;
  topSchools: Array<{ teamId: string; shortName: string; pct: number }>;
  isPortalTarget?: boolean;
}

export function generateRecruitingBoard(
  era: CareerEra,
  seed: number,
  myTeam: LeagueTeam,
  selectedState?: string,
  count = 32
): RecruitProspect[] {
  const safeEra = era === 'RETIRED' ? 'NFL' : era;
  const baseList = generateDraftBoard(safeEra, seed, count, false);
  const rand = seededRand(seed + 4099);
  const rivalPool = getTeamsForEra(safeEra === 'HIGH_SCHOOL' ? 'HIGH_SCHOOL' : 'COLLEGE', selectedState)
    .filter((t) => t.id !== myTeam.id);

  return baseList.map((p, idx) => {
    const pickedRivals: Array<{ teamId: string; shortName: string; pct: number }> = [];
    for (let r = 0; r < 3 && rivalPool.length > 0; r++) {
      const rt = rivalPool[Math.floor(rand() * rivalPool.length)];
      if (!pickedRivals.some((x) => x.teamId === rt.id)) {
        pickedRivals.push({
          teamId: rt.id,
          shortName: rt.shortName,
          pct: 32 + Math.floor(rand() * 44),
        });
      }
    }
    const baseInterest = Math.max(
      14,
      Math.min(68, Math.round(28 + (myTeam.offense + myTeam.defense - 10) * 2.5 + rand() * 24 - p.stars * 3))
    );
    return {
      ...p,
      id: `rec_${seed}_${idx}`,
      scouted: idx < 4,
      interestPct: baseInterest,
      offered: false,
      visited: false,
      topSchools: pickedRivals.sort((a, b) => b.pct - a.pct),
      isPortalTarget: false,
    };
  });
}

export function generateTransferPortalTargets(
  era: CareerEra,
  seed: number,
  myTeam: LeagueTeam,
  selectedState?: string
): RecruitProspect[] {
  const safeEra = era === 'RETIRED' ? 'NFL' : era;
  const list = generateRecruitingBoard(safeEra, seed + 7717, myTeam, selectedState, 12);
  const prevSchools = getTeamsForEra('COLLEGE').filter((t) => t.id !== myTeam.id);
  const rand = seededRand(seed + 8819);
  return list.map((p, idx) => {
    const prev = prevSchools[Math.floor(rand() * Math.max(1, prevSchools.length))];
    const bumpedRating = Math.min(4.8, Math.max(2.5, Math.round((p.rating + 0.35) * 2) / 2));
    return {
      ...p,
      id: `portal_${seed}_${idx}`,
      rating: bumpedRating,
      age: safeEra === 'HIGH_SCHOOL' ? 16 : 20 + (idx % 2),
      classYear: safeEra === 'HIGH_SCHOOL' ? 'Jr' : idx % 2 === 0 ? 'Jr' : 'So',
      origin: safeEra === 'HIGH_SCHOOL' ? `${p.origin} Transfer` : `Portal · ${prev?.shortName ?? 'FBS'}`,
      scouted: true,
      isPortalTarget: true,
      costCc: Math.max(4, Math.round(bumpedRating * 2.5)),
    };
  });
}

export function recruitToTeammate(p: RecruitProspect, era: CareerEra): Teammate {
  const tm = prospectToTeammate(p, era);
  return {
    ...tm,
    id: `rec_tm_${p.id}_${Date.now()}`,
    classYear: p.isPortalTarget ? p.classYear : era === 'HIGH_SCHOOL' ? 'Fr' : 'Fr',
    contractYears: era === 'HIGH_SCHOOL' ? 3 : 4,
    salaryM: 0,
  };
}

export function advanceRecruitingBoardWeek(
  board: RecruitProspect[],
  myTeam: LeagueTeam
): { nextBoard: RecruitProspect[]; newCommits: RecruitProspect[]; lostToRivals: RecruitProspect[] } {
  const newCommits: RecruitProspect[] = [];
  const lostToRivals: RecruitProspect[] = [];
  const nextBoard = board.map((r) => {
    if (r.committedTeamId) return r;
    const nextSchools = r.topSchools.map((s) => ({
      ...s,
      pct: Math.min(98, s.pct + Math.floor(Math.random() * 11)),
    }));
    const topRival = [...nextSchools].sort((a, b) => b.pct - a.pct)[0];
    if (r.offered && r.interestPct >= 86) {
      const committed: RecruitProspect = {
        ...r,
        interestPct: 100,
        committedTeamId: myTeam.id,
        committedTeamName: myTeam.shortName,
        topSchools: nextSchools,
      };
      newCommits.push(committed);
      return committed;
    }
    if (topRival && topRival.pct >= 92 && (!r.offered || r.interestPct < topRival.pct - 12)) {
      const lost: RecruitProspect = {
        ...r,
        committedTeamId: topRival.teamId,
        committedTeamName: topRival.shortName,
        topSchools: nextSchools,
      };
      lostToRivals.push(lost);
      return lost;
    }
    return {
      ...r,
      interestPct: r.offered ? Math.min(95, r.interestPct + 4) : Math.max(8, r.interestPct - 2),
      topSchools: nextSchools,
    };
  });
  return { nextBoard, newCommits, lostToRivals };
}
