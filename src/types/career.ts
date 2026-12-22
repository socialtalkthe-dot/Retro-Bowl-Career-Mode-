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
export type QuarterMinutes = 2 | 2.5 | 3 | 4 | 5;
export type PlayClockSeconds = 0 | 20 | 25 | 30;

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
  ownerTeamId?: string;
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
  faceUrl?: string;
  classYear?: string;
  gpa?: number;
  redshirt?: boolean;
  reserve?: boolean;
  benched?: boolean;
  injuryWeeks?: number;
  injuryType?: string;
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
  targetEra?: Exclude<CareerEra, 'RETIRED'>;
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

export type CareerModeRole = 'PLAYER' | 'COACH';
export type OffensiveSchemeId =
  | 'AIR_RAID'
  | 'WEST_COAST'
  | 'PRO_STYLE'
  | 'SPREAD_OPTION'
  | 'SMASHMOUTH';
export type DefensiveSchemeId =
  | '4_3_MAN'
  | '3_4_ZONE'
  | 'NICKEL_BLITZ'
  | 'TAMPA_2'
  | '3_3_5_HYBRID';
export type CfpBracketSize = 2 | 4 | 8 | 12 | 24;
export type TimeOfDayLighting = 'DAY' | 'SUNSET' | 'NIGHT';

export type OffensiveFormation =
  | 'SINGLEBACK'
  | 'SHOTGUN_SPREAD'
  | 'I_FORM'
  | 'EMPTY_5_WIDE'
  | 'TWIN_TE';

export type PlaybookRoleSlot =
  | 'QB'
  | 'RB'
  | 'WR1'
  | 'WR2'
  | 'TE'
  | 'LT'
  | 'LG'
  | 'C'
  | 'RG'
  | 'RT'
  | 'FB_WR3';

export interface RouteWaypoint {
  dx: number; // Downfield yards (+ is forward)
  dy: number; // Lateral yards (- is top/left, + is bottom/right)
}

export interface PlaybookPlayerAssignment {
  slot: PlaybookRoleSlot;
  label: string;
  eligible: boolean;
  onLos: boolean;
  xOffYds: number;
  yOffYds: number;
  assignment: 'PASS_ROUTE' | 'PASS_BLOCK' | 'RUN_BLOCK' | 'RUN_CARRY' | 'QB_READ';
  routeWaypoints: RouteWaypoint[];
  motionOffsetYds?: number;
  primaryTarget?: boolean;
}

export type TrickPlayType =
  | 'FLEA_FLICKER'
  | 'HALFBACK_PASS'
  | 'DOUBLE_REVERSE_PASS'
  | 'HOOK_AND_LADDER';

export interface CustomOffensivePlay {
  id: string;
  name: string;
  formation: OffensiveFormation;
  playType: 'PASS' | 'RUN';
  createdAt: number;
  isStock?: boolean;
  isTrick?: boolean;
  trickType?: TrickPlayType;
  motionRole?: 'WR1' | 'WR2' | 'TE' | 'RB';
  players: PlaybookPlayerAssignment[];
}

export type DefenseCoverageShell =
  | 'COVER_1_MAN'
  | 'COVER_2_ZONE'
  | 'COVER_3_SKY'
  | 'COVER_4_QUARTERS'
  | 'ZERO_BLITZ'
  | 'ZONE_BLITZ';

export type DefenseBlitzerId = 'LB1' | 'LB2' | 'CB1' | 'CB2' | 'S1' | 'S2';

export interface CustomDefensivePlay {
  id: string;
  name: string;
  shell: DefenseCoverageShell;
  blitzers: DefenseBlitzerId[];
  safetyShade: 'BALANCED' | 'LEFT' | 'RIGHT' | 'DEEP';
  pressCbs: boolean;
  isStock?: boolean;
}

export interface CustomPlaybookState {
  offensive: CustomOffensivePlay[];
  defensive: CustomDefensivePlay[];
  activeOffenseId?: string;
  activeDefenseId?: string;
}

export type DuoChemistryTier = 'COLD' | 'WARM' | 'SYNCED' | 'UNSTOPPABLE';

export interface DuoChemistryEntry {
  teammateId: string;
  teammateName: string;
  position: Position;
  score: number;
  affinity: number;
  tier: DuoChemistryTier;
  completions: number;
  redRouteCompletions?: number;
  ints: number;
  tds: number;
  demandsTradeOrPortal?: boolean;
}

export interface CareerSave {
  id: string;
  createdAt: number;
  updatedAt: number;
  careerMode?: CareerModeRole;
  offensiveScheme?: OffensiveSchemeId;
  defensiveScheme?: DefensiveSchemeId;
  cfpPlayoffTeams?: CfpBracketSize;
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
    | 'MIDSEASON_CUT_OFFERS'
    | 'COACH_CAROUSEL_OFFERS'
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
  quarterLength: QuarterMinutes;
  playClockSeconds?: PlayClockSeconds;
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
  customPlaybook?: CustomPlaybookState;
  useCustomPlaybook?: boolean;
  depthChartString?: 1 | 2 | 3;
  coachTrustGrade?: number;
  isCutFreeAgent?: boolean;
  coachFired?: boolean;
  coachSecurity?: number;
  coachScheme?: 'PRO_STYLE' | 'AIR_RAID' | 'SMASHMOUTH' | 'SPREAD_OPTION';
  coachOfTheYearCount?: number;
  duoChemistry?: DuoChemistryEntry[] | Record<string, DuoChemistryEntry>;
  timeOfDayPreference?: TimeOfDayLighting;
  teamMemories?: Record<string, TeamCoachMemory>;
  coachReunionNotice?: CoachReunionNotice | null;
}

export type TeamMemoryStance = 'GRUDGE' | 'SKEPTICAL' | 'NEUTRAL' | 'WARM' | 'LEGEND';

export interface TeamCoachMemory {
  teamId: string;
  teamName: string;
  era: Exclude<CareerEra, 'RETIRED'>;
  coachName?: string;
  lastSeasonLeft: number;
  seasonsPlayed: number;
  departedReason: 'TRANSFERRED' | 'CUT' | 'FREE_AGENCY' | 'GRADUATED' | 'FIRED';
  lastTrustGrade: number;
  lastCoachRel: number;
  lastDepthString: 1 | 2 | 3;
  wasBenched: boolean;
  wasCut: boolean;
  stance: TeamMemoryStance;
  note: string;
  timesReturned: number;
  lastReturnSeason?: number;
}

export interface CoachReunionNotice {
  teamId: string;
  teamName: string;
  coachName: string;
  stance: TeamMemoryStance;
  headline: string;
  body: string;
}
