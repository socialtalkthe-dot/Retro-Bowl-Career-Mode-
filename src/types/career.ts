export type CareerEra = 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL' | 'RETIRED';

export type Position =
  | 'QB'
  | 'RB'
  | 'WR'
  | 'TE'
  | 'OL'
  | 'DL'
  | 'LB'
  | 'DB'
  | 'CB'
  | 'S'
  | 'K'
  | 'P'
  | 'KR'
  | 'PR';

export type Archetype =
  | 'Pocket Passer'
  | 'Dual-Threat'
  | 'Gunslinger'
  | 'Elusive Back'
  | 'Power Back'
  | 'Receiving Back'
  | 'Deep Threat'
  | 'Route Technician'
  | 'Playmaker'
  | 'Vertical Threat'
  | 'Blocking TE'
  | 'Pass Protector'
  | 'Road Grader'
  | 'Speed Rusher'
  | 'Power Interior'
  | 'Field General'
  | 'Pass Rush OLB'
  | 'Lockdown Corner'
  | 'Ball Hawk'
  | 'Box Safety'
  | 'Big Leg'
  | 'Coffin Corner'
  | 'Return Specialist';

export type DifficultyMode = 'DYNAMIC' | 'EASY' | 'MEDIUM' | 'HARD' | 'EXTREME';
export type QuarterMinutes = 2 | 2.5 | 3;

export type WeatherType =
  | 'SUN'
  | 'RAIN'
  | 'SNOW'
  | 'WIND'
  | 'STORM'
  | 'FOG'
  | 'BLIZZARD';

export type BroadcastNetwork =
  | 'AUTO'
  | 'MAXPREPS'
  | 'NFHS'
  | 'ESPN'
  | 'ABC'
  | 'ESPN_MNF'
  | 'FOX'
  | 'FOX_CFB'
  | 'THE_CW'
  | 'CBS'
  | 'NBC'
  | 'NBC_SNF'
  | 'FOX_NFL'
  | 'PRIME';

export type FieldAtmosphere = 'DAY' | 'FRIDAY_NIGHT' | 'RAIN' | 'SNOW' | 'FOG';
export type FieldMidfieldType =
  | 'TEAM_LOGO'
  | 'CONF_BADGE'
  | 'LETTER'
  | 'RETRO_CREST'
  | 'STATE_OUTLINE';
export type FieldCommemorativeStamp =
  | 'NONE'
  | 'AMERICA_250'
  | 'STATE_FINALS'
  | 'CFP'
  | 'SUPER_BOWL';

export interface CustomFieldConfig {
  surface?: 'GRASS' | 'TURF';
  turfType?: 'GRASS' | 'ARTIFICIAL_TURF';
  mowedStripes: boolean;
  turfPrimary: string;
  turfSecondary: string;
  endzoneBg: string;
  endzoneTextColor: string;
  endzoneBorderColor: string;
  endzoneText: string;
  midfieldType: FieldMidfieldType;
  midfieldText: string;
  sponsorText: string;
  conferenceBadge: string;
  stamp?: FieldCommemorativeStamp;
  commemorativeStamp?: FieldCommemorativeStamp;
  atmosphere: FieldAtmosphere;
}

export interface UniformSet {
  helmet: string;
  logo: string;
  shirt: string;
  sleeve: string;
  pants: string;
  stripe: string;
  socks1: string;
  socks2: string;
}

export interface TeamUniforms {
  home: UniformSet;
  away: UniformSet;
  alt: UniformSet;
  endzone: string;
}

export interface LeagueTeam {
  id: string;
  name: string;
  shortName: string;
  mascot: string;
  city: string;
  state?: string;
  conference: string;
  division: string;
  subdivision?: 'FBS' | 'FCS' | 'D2';
  era: Exclude<CareerEra, 'RETIRED'>;
  offense: number;
  defense: number;
  ovr?: number;
  stateCode?: string;
  prestige: number;
  roof: number;
  rainfall: number;
  snowfall: number;
  uniforms: TeamUniforms;
  stadium?: string;
  endzoneText?: string;
  rivalId?: string;
  logoUrl?: string;
  superBowlWins?: number;
  collegeUid?: number;
  helmetStyle?: number | string;
  turfType?: string;
}

export interface PlayerAttributes {
  speed: number;
  strength: number;
  stamina: number;
  skill: number;
  footballIq: number;
  clutch: number;
}

export interface StatLine {
  games: number;
  passAtt: number;
  passComp: number;
  passYards: number;
  passTD: number;
  interceptions: number;
  rushAtt: number;
  rushYards: number;
  rushTD: number;
  receptions: number;
  targets: number;
  recYards: number;
  recTD: number;
  blocks: number;
  pancakes: number;
  sacksAllowed: number;
  tackles: number;
  tfl: number;
  sacks: number;
  defInt: number;
  passDeflections: number;
  forcedFumbles: number;
  fgMade: number;
  fgAtt: number;
  fgLong: number;
  xpMade: number;
  xpAtt: number;
  punts?: number;
  puntYards?: number;
  puntIn20?: number;
  returnYards?: number;
  fumbles: number;
  longestPlay: number;
  mvpAwards: number;
}

export interface ScheduleGame {
  week: number;
  opponentId: string;
  isHome: boolean;
  played: boolean;
  weather: WeatherType;
  isPlayoff?: boolean;
  playoffRoundName?: string;
  isNonConf?: boolean;
  scheduleContract?: 'HOME_AND_HOME' | 'HOME' | 'AWAY' | 'NEUTRAL';
  sosBoost?: number;
  rivalryBoost?: number;
  contractPayout?: number;
  playerTeamScore?: number;
  opponentScore?: number;
  gameRating?: number;
}

export interface StandingsRow {
  teamId: string;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  opponentsPlayed?: string[];
  opponentsBeaten?: string[];
  opponentsLostTo?: string[];
}

export interface Teammate {
  id: string;
  name: string;
  position: Position;
  jersey: number;
  age: number;
  rating: number;
  potential: number;
  salaryM?: number;
  contractYears?: number;
  morale: number;
  condition: number;
  isStar?: boolean;
  skinTone: string;
  hairColor: string;
  faceStyle?: number;
  faceId?: number;
  classYear?: string;
  gpa?: number;
  redshirt?: boolean;
  reserve?: boolean;
  benched?: boolean;
  trait?: string;
  unlockedBadges?: string[];
  equippedBadges?: string[];
  attributes?: PlayerAttributes;
  maxAttributes?: PlayerAttributes;
  stats: {
    yards: number;
    tds: number;
    tackles: number;
  };
}

export interface Coordinator {
  name: string;
  role: 'OF' | 'DF' | 'HC';
  age: number;
  rating: number;
  trait: string;
  yearsLeft?: number;
  salaryCc?: number;
}

export interface FrontOfficeState {
  cc: number;
  salaryCapM: number;
  stadiumLevel: number;
  trainingLevel: number;
  rehabLevel: number;
  draftPicks: [number, number, number];
}

export interface PlayerRecords {
  longestPassPlay: number;
  longestRushPlay: number;
  longestPassTd: number;
  longestRushTd: number;
  longestPassAir: number;
  longestFg: number;
  bestPassGame: number;
  bestPassSeason: number;
  bestPassCareer: number;
  bestRecGame: number;
  bestRecSeason: number;
  bestRecCareer: number;
  bestRushGame: number;
  bestRushSeason: number;
  bestRushCareer: number;
  mostTacklesGame: number;
  mostSacksGame: number;
  mostIntsGame: number;
}

export interface OfferOption {
  id: string;
  teamId: string;
  type: 'SCHOLARSHIP' | 'TRANSFER_PORTAL' | 'NFL_CONTRACT';
  pitch: string;
  role: 'Starter' | 'Backup' | 'Captain' | 'Franchise Star';
  salaryOrNil: number;
  years: number;
  tdBonus: number;
}

export interface ShoppingItem {
  id: number;
  name: string;
  category: 'ITEMS' | 'VEHICLES' | 'PROPERTY';
  price: number;
  happinessBoost: number;
  upkeep: number;
  attrBoost?: Partial<PlayerAttributes>;
  xpBonusPct?: number;
  conditionRegenBonus?: number;
  coachBonus?: number;
  fansBonus?: number;
  agentBonus?: number;
  gpaBonus?: number;
  perkLabel?: string;
  owned?: boolean;
  condition?: number;
}

export interface DilemmaChoice {
  id: string;
  label: string;
  summary: string;
  effects: {
    coach?: number;
    teammates?: number;
    fans?: number;
    agent?: number;
    gpa?: number;
    morale?: number;
    condition?: number;
    xp?: number;
    cash?: number;
    starBoost?: number;
  };
  outcomeText: string;
}

export interface DilemmaEvent {
  id: string;
  title: string;
  category:
    | 'DISCIPLINE'
    | 'LOCKER_ROOM'
    | 'MEDIA'
    | 'ACADEMICS'
    | 'NIL'
    | 'NIL_FINANCE'
    | 'TEAM_CULTURE'
    | 'CAREER';
  prompt: string;
  choices: DilemmaChoice[];
}

export interface CareerHistoryEntry {
  seasonNumber?: number;
  season?: number;
  era: CareerEra;
  eraYear?: number;
  teamId?: string;
  teamName: string;
  record: string;
  finish: string;
  awards: string[];
  highlights: string;
  stats?: StatLine;
}

export interface CareerNewsItem {
  id: string;
  week: number;
  headline: string;
  body: string;
}

export interface CoachObjective {
  id: string;
  label: string;
  target: string;
  metric:
    | 'PASS_YDS'
    | 'PASS_TD'
    | 'NO_INT_WIN'
    | 'RUSH_YDS'
    | 'RUSH_TD'
    | 'REC_YDS'
    | 'REC_CT'
    | 'REC_TD'
    | 'BLOCKS'
    | 'TACKLES'
    | 'SACKS'
    | 'DEF_INT'
    | 'FG_MADE'
    | 'PUNT_IN20'
    | 'RET_YDS'
    | 'GAME_RATING';
  threshold: number;
  xpBonus: number;
  coinBonus: number;
}

export interface CoachObjectiveOutcome {
  label: string;
  target: string;
  achieved: boolean;
  xpBonus: number;
  coinBonus: number;
  promotedRole?: string;
}

export interface AwardCeremonyItem {
  id: string;
  title: string;
  era: Exclude<CareerEra, 'RETIRED'>;
  season: number;
  teamName: string;
  level:
    | 'DISTRICT'
    | 'CONFERENCE'
    | 'STATE'
    | 'NATIONAL'
    | 'PRO'
    | 'MVP'
    | 'POSITION'
    | 'CHAMPIONSHIP';
  detail: string;
}

export interface HeismanFinalist {
  name: string;
  school: string;
  position: Position;
  statLine: string;
  votesPct: number;
  isUser: boolean;
}

export interface SeasonRecapSummary {
  season: number;
  era: Exclude<CareerEra, 'RETIRED'>;
  teamId: string;
  teamName: string;
  record: string;
  finishLabel: string;
  bracketRounds: Array<{
    round: string;
    matchup: string;
    result: string;
    won: boolean;
  }>;
  championName: string;
  awards: AwardCeremonyItem[];
  heismanFinalists?: HeismanFinalist[];
  recruitingNote?: string;
  recruitingStars?: number;
  nextStepLabel: string;
}

export interface CombineDrillResults {
  fortyTime: number;
  shuttleTime: number;
  positionDrillScore: number;
  overallCombineScore: number;
}

export interface CareerSave {
  id: string;
  createdAt: number;
  updatedAt: number;
  era: CareerEra;
  seasonNumber: number;
  eraYear: number;
  week: number;
  totalWeeks: number;
  phase:
    | 'REGULAR_SEASON'
    | 'PLAYOFFS'
    | 'SEASON_RECAP'
    | 'HS_RECRUITING'
    | 'OFFSEASON_RECRUITING'
    | 'COLLEGE_OFFSEASON'
    | 'OFFSEASON_PORTAL_OR_DRAFT'
    | 'NFL_COMBINE'
    | 'NFL_DRAFT_DAY'
    | 'NFL_FREE_AGENCY'
    | 'OFFSEASON_FREE_AGENCY'
    | 'HALL_OF_FAME'
    | 'RETIRED';
  selectedState: string;
  teamId: string;
  player: {
    firstName: string;
    lastName: string;
    jersey: number;
    position: Position;
    archetype: Archetype;
    height: string;
    weight: number;
    age: number;
    faceStyle: number;
    skinTone: string;
    hairColor: string;
    homeState: string;
    highSchoolId: string;
    starRating: number;
    recruitingStars: number;
    level: number;
    xp: number;
    xpToNext: number;
    skillPoints: number;
    attributes: PlayerAttributes;
    maxAttributes: PlayerAttributes;
    trainingProgress: Record<keyof PlayerAttributes, number>;
    condition: number;
    morale: number;
    injuryWeeks: number;
    injuryType: string;
    traits: string[];
    unlockedBadges?: string[];
    equippedBadges?: string[];
    relationships: {
      coach: number;
      teammates: number;
      fans: number;
      agent: number;
      gpa: number;
    };
    cash: number;
    nrgDrinks: number;
    ownedItemIds: number[];
    contract: {
      salaryPerYear: number;
      tdBonus: number;
      yearsLeft: number;
      role: string;
      nilDeals: string[];
    };
  };
  roster: Teammate[];
  coaches: {
    hc: Coordinator;
    of: Coordinator;
    df: Coordinator;
  };
  schedule: ScheduleGame[];
  standings: Record<string, StandingsRow>;
  seasonStats: StatLine;
  careerStats: StatLine;
  careerByEra: {
    HIGH_SCHOOL: StatLine;
    COLLEGE: StatLine;
    NFL: StatLine;
  };
  history: CareerHistoryEntry[];
  trophies: string[];
  achievements: string[];
  newsFeed: CareerNewsItem[];
  pendingDilemma: DilemmaEvent | null;
  activeObjective?: CoachObjective | null;
  lastObjectiveResult?: CoachObjectiveOutcome | null;
  pendingOffers: OfferOption[];
  awardHistory?: AwardCeremonyItem[];
  seasonRecap?: SeasonRecapSummary | null;
  combineScore?: {
    fortyYard: number;
    benchReps: number;
    shuttle: number;
    draftRoundProj: number;
    positionDrillScore?: number;
    overallCombineScore?: number;
  };
  draftInfo?: {
    round: number;
    pick: number;
    teamId: string;
    fortyYard?: number;
    benchReps?: number;
    shuttle?: number;
    report?: string;
  };
  weeklyTrainingDone: boolean;
  weeklyTrainingRepsUsed?: number;
  weeklyMeetingDone: boolean;
  uniformChoice: 'home' | 'away' | 'alt';
  difficulty: 'Dynamic' | 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  quarterLength: 2 | 2.5 | 3;
  driveDirection: 'RIGHT' | 'LEFT' | 'BOTH';
  preferredNetwork: BroadcastNetwork;
  useMaxPrepsSpreads?: boolean;
  customField?: CustomFieldConfig;
  frontOffice?: FrontOfficeState;
  playerRecords?: PlayerRecords;
  musicEnabled?: boolean;
  sfxEnabled?: boolean;
  camZoom?: 'NORMAL' | 'WIDE' | boolean;
  scanlines?: boolean;
  weatherEnabled?: boolean;
  rosterLimit?: 10 | 12 | 30;
  replaysMode?: 'OFF' | 'BIG_PLAYS' | 'ALL';
  manualRbControl?: boolean;
}
