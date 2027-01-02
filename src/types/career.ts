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
  | 'CUSTOM_TEXT'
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
  wins?: number;
  losses?: number;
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

export type CareerModeRole = 'PLAYER' | 'COACH' | 'COMMISSIONER';

export interface CommissionerPlayerBoxLine {
  id: string;
  name: string;
  position: string;
  passComp?: number;
  passAtt?: number;
  passYds?: number;
  passTd?: number;
  passInt?: number;
  rushAtt?: number;
  rushYds?: number;
  rushTd?: number;
  rec?: number;
  recYds?: number;
  recTd?: number;
  tackles?: number;
  sacks?: number;
  defInt?: number;
}

export interface CommissionerGameBoxScore {
  awayQuarters: [number, number, number, number];
  homeQuarters: [number, number, number, number];
  awayOt?: number;
  homeOt?: number;
  awayTotalYds: number;
  homeTotalYds: number;
  awayTurnovers: number;
  homeTurnovers: number;
  awayPlayers: CommissionerPlayerBoxLine[];
  homePlayers: CommissionerPlayerBoxLine[];
  mvpName: string;
  mvpTeamId: string;
  mvpLine: string;
  scoringLog: string[];
}

export interface CommissionerPlayerStatLine {
  id: string;
  name: string;
  teamId: string;
  position: string;
  games: number;
  passComp: number;
  passAtt: number;
  passYds: number;
  passTd: number;
  passInt: number;
  rushAtt: number;
  rushYds: number;
  rushTd: number;
  rec: number;
  recYds: number;
  recTd: number;
  tackles: number;
  sacks: number;
  defInt: number;
}

export interface CommissionerFixture {
  id: string;
  week: number;
  awayTeamId: string;
  homeTeamId: string;
  played: boolean;
  awayScore?: number;
  homeScore?: number;
  network?: BroadcastNetwork;
  kickoffTime?: string;
  windowLabel?: string;
  boxScore?: CommissionerGameBoxScore;
  watchedLive?: boolean;
}

export type CommissionerRuleCategory =
  | 'DRAFT'
  | 'PLAYOFFS'
  | 'KICKOFF'
  | 'STRENGTH'
  | 'FRONT_OFFICE'
  | 'SCORING'
  | 'CUSTOM';

export interface CommissionerRuleBallot {
  teamId: string;
  teamShortName: string;
  vote: 'YES' | 'NO';
  reason: string;
}

export interface CommissionerRuleStrategyPlan {
  summary: string;
  favorsStyle: 'PASS' | 'RUN' | 'DEFENSE' | 'BALANCED' | 'AGGRESSIVE';
  contenderMove: string;
  rebuilderMove: string;
  offenseShift: number;
  defenseShift: number;
  coachAdjustments: string[];
  ruleTitle?: string;
}

export interface CommissionerTeamStrategy {
  teamId: string;
  stance: 'PASS_HEAVY' | 'RUN_HEAVY' | 'DEFENSE_FIRST' | 'AGGRESSIVE_4TH' | 'TEMPO_SPREAD' | 'BALANCED';
  ruleTitle: string;
  offAdj: number;
  defAdj: number;
  aggroBoost: number;
  summary: string;
}

export interface CommissionerRuleProposal {
  id: string;
  season: number;
  week: number;
  category: CommissionerRuleCategory;
  title: string;
  description: string;
  status: 'PASSED' | 'REJECTED' | 'FORCED' | 'REPEALED';
  forced: boolean;
  yesVotes: number;
  noVotes: number;
  totalVotes: number;
  requiredVotes: number;
  ballots: CommissionerRuleBallot[];
  appliedEffectSummary?: string;
  strategyPlan?: CommissionerRuleStrategyPlan;
  previousConfig?: Partial<CommissionerConfig>;
  previousSave?: Partial<CareerSave>;
  repealedAtSeason?: number;
  repealedAtWeek?: number;
}

export interface CommissionerPlayoffMatchup {
  id: string;
  round: number;
  roundName: string;
  conference?: string;
  awaySeed?: number;
  homeSeed?: number;
  awayTeamId: string;
  homeTeamId: string;
  awayScore?: number;
  homeScore?: number;
  played: boolean;
  isBye?: boolean;
  winnerTeamId?: string;
  network?: BroadcastNetwork;
  boxScore?: CommissionerGameBoxScore;
}

export interface CommissionerPlayoffBracket {
  season: number;
  era: CareerEra;
  size: number;
  roundNames: string[];
  currentRound: number;
  matchups: CommissionerPlayoffMatchup[];
  completed: boolean;
  championTeamId?: string;
  championName?: string;
}

export interface CommissionerRuleChange {
  id: string;
  season: number;
  week: number;
  title: string;
  summary: string;
  forced?: boolean;
}

export interface CommissionerOnFieldRules {
  forceDown?: 1 | 2 | 3 | 4;
  forceYardsToGo?: number;
  maxDowns?: number;
  retryOnFail?: boolean;
  noTurnovers?: boolean;
  noPunts?: boolean;
  noFieldGoals?: boolean;
  noSacks?: boolean;
  alwaysGoForTwo?: boolean;
  playStyleBan?: 'NO_PASS' | 'NO_RUSH' | null;
  redZoneStart?: boolean;
  offenseDelta?: number;
  defenseDelta?: number;
  mercyRuleDiff?: number;
  pointsPerTd?: number;
  pointsPerFg?: number;
  startingYardLine?: number;
  summaryLabels?: string[];
}

export interface CommissionerDraftPick {
  pickNumber: number;
  round: number;
  teamId: string;
  originalTeamId: string;
  playerName: string;
  position: Position;
  starRating: number;
  potentialRating: number;
  impactOff: number;
  impactDef: number;
}

export interface CommissionerDraftState {
  season: number;
  ranLottery: boolean;
  lotteryOrderTeamIds: string[];
  lotteryOddsByTeamId: Record<string, number>;
  draftExecuted: boolean;
  picks: CommissionerDraftPick[];
}

export interface CommissionerFreeAgent {
  id: string;
  name: string;
  position: Position;
  starRating: number;
  age: number;
  askingSalaryM: number;
  bestFitTeamId?: string;
  signedByTeamId?: string;
}

export interface CommissionerTradeProposal {
  id: string;
  season: number;
  week: number;
  teamAId: string;
  teamBId: string;
  teamAGives: string;
  teamBGives: string;
  deltaAOff: number;
  deltaADef: number;
  deltaBOff: number;
  deltaBDef: number;
  status: 'PENDING' | 'APPROVED' | 'VETOED';
}

export interface CommissionerChatterItem {
  id: string;
  season: number;
  week: number;
  teamId: string;
  speaker: string;
  role: 'COACH' | 'OWNER' | 'PLAYER' | 'INSIDER';
  text: string;
  targetTeamId?: string;
}

export interface CommissionerDecisionItem {
  id: string;
  season: number;
  week: number;
  title: string;
  summary: string;
  teamId: string;
  secondaryTeamId?: string;
  resolved: boolean;
  resolutionText?: string;
  options: Array<{
    id: string;
    label: string;
    effect: 'FINE_TEAM' | 'SUSPEND_STAR' | 'BOOST_MORALE' | 'APPROVE_DEAL' | 'VETO_DEAL' | 'PENALIZE_PICK' | 'DISMISS';
    deltaOff?: number;
    deltaDef?: number;
    outcomeText: string;
  }>;
}

export interface CommissionerRosterPlayer {
  id: string;
  name: string;
  position: string;
  jersey: number;
  rating: number;
  potential: number;
  age: number;
  injuredWeeks?: number;
  injuryLabel?: string;
  isRookie?: boolean;
  draftRound?: number;
  draftPick?: number;
  trajectory?: 'BOOM' | 'NORMAL' | 'BUST';
  lastDelta?: number;
  devTag?: 'BREAKOUT' | 'RISING' | 'STEADY' | 'DECLINE' | 'BUST';
  yearsPro?: number;
}

export interface CommissionerInjuryEvent {
  id: string;
  week: number;
  season: number;
  teamId: string;
  playerName: string;
  position: string;
  injuryLabel: string;
  weeksOut: number;
  backupName?: string;
}

export interface CommissionerRetiredPlayer {
  id: string;
  season: number;
  teamId: string;
  playerName: string;
  position: string;
  age: number;
  finalRating: number;
  peakNote: 'HOF TRACK' | 'STARTER' | 'VETERAN';
}

export interface CommissionerProgressionEntry {
  id: string;
  season: number;
  teamId: string;
  playerName: string;
  position: string;
  age: number;
  oldRating: number;
  newRating: number;
  delta: number;
  tag: 'BREAKOUT' | 'RISING' | 'STEADY' | 'DECLINE' | 'BUST';
  isRookie?: boolean;
}

export interface CommissionerConfig {
  injuryRate: 'LOW' | 'NORMAL' | 'HIGH';
  injuryRatePct?: number; // 0 (off) to 200 (double); default 100 (realistic NFL rate)
  weatherRate: 'LOW' | 'NORMAL' | 'HIGH';
  capMultiplier: number;
  overtimeMode: 'NFL' | 'COLLEGE' | 'SHOOTOUT';
  pointSpreadsEnabled: boolean;
  playoffTeams?: number;
  playoffReseedEnabled?: boolean;
  playoffByeEnabled?: boolean;
  salaryCapEnabled?: boolean;
  transferPortalEnabled?: boolean;
  scoringBoostPct?: number; // -30 to +50 experiment slider
  upsetChaosLevel?: 'LOW' | 'NORMAL' | 'CHAOS';
  teamStrengthDriftPct?: number; // 0 to 30 semi-random team strength drift
  frontOfficeInfluencePct?: number; // 0 to 150 how strongly FO/cap moves affect teams
  draftRounds?: number; // 1 | 3 | 5 | 7
  draftOrderMode?: 'WORST_FIRST' | 'LOTTERY' | 'SNAKE' | 'RANDOM';
  draftPickTradingEnabled?: boolean;
  draftTalentVariance?: 'BALANCED' | 'BOOM_BUST' | 'LOADED';
  touchbackYardLine?: 20 | 25 | 30 | 35;
  kickoffFormat?: 'DYNAMIC' | 'CLASSIC' | 'FAIR_CATCH';
  extraPointRule?: 'STANDARD' | 'LONG_XP' | 'MUST_GO_FOR_2';
  onFieldRules?: CommissionerOnFieldRules;
  teamChatter?: CommissionerChatterItem[];
  commishDecisions?: CommissionerDecisionItem[];
  teamOvrOverrides?: Record<string, { offense: number; defense: number }>;
  playerStats?: Record<string, CommissionerPlayerStatLine>;
  rosters?: Record<string, CommissionerRosterPlayer[]>;
  injuryLog?: CommissionerInjuryEvent[];
  retiredPlayersLog?: CommissionerRetiredPlayer[];
  progressionReport?: CommissionerProgressionEntry[];
  seasonPhase?: 'REGULAR_SEASON' | 'PLAYOFFS' | 'OFFSEASON';
  offseasonProcessedSeason?: number;
  completedFixturesHistory?: CommissionerFixture[];
  playoffBracket?: CommissionerPlayoffBracket;
  ruleProposals?: CommissionerRuleProposal[];
  tvPartners?: BroadcastNetwork[];
  leagueRevenueM?: number;
  tvDealMultiplier?: number;
  lotteryTeamCount?: number;
  lotteryWeightingMode?: 'NBA_FLAT' | 'STEEP_BOTTOM' | 'BALANCED' | 'CUSTOM';
  customLotteryWeights?: Record<string, number>;
  draftState?: CommissionerDraftState;
  freeAgentPool?: CommissionerFreeAgent[];
  tradeQueue?: CommissionerTradeProposal[];
  tradeActivityLevel?: 'LOW' | 'NORMAL' | 'FRENZY';
  faActivityLevel?: 'LOW' | 'NORMAL' | 'FRENZY';
  gamesWatchedLive?: number;
  gamesReffed?: number;
  approvalRating?: number;
  aiRuleNotes?: string[];
  teamStrategies?: Record<string, CommissionerTeamStrategy>;
  activeRuleStrategies?: CommissionerRuleStrategyPlan[];
  rulesLog: CommissionerRuleChange[];
}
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
  simulatedGames?: number;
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
    undrafted?: boolean;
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
  depthChartString?: 1 | 2 | 3;
  coachTrustGrade?: number;
  isCutFreeAgent?: boolean;
  coachFired?: boolean;
  coachSecurity?: number;
  coachSecurityPrev?: number;
  coachScheme?: 'PRO_STYLE' | 'AIR_RAID' | 'SMASHMOUTH' | 'SPREAD_OPTION';
  pendingFantasyDraft?: boolean;
  rosterSetupPrompted?: boolean;
  adGoalsSeenSeason?: number;
  pendingNewsPopup?: {
    id: string;
    category: string;
    headline: string;
    subline?: string;
    moreHint?: string;
    week: number;
    scores?: Array<{
      away: string;
      awayScore: number;
      home: string;
      homeScore: number;
      upset?: boolean;
    }>;
  } | null;
  coachOfTheYearCount?: number;
  coachDev?: {
    ranks: Record<string, number>;
    focusPlayerIds: string[];
  };
  duoChemistry?: DuoChemistryEntry[] | Record<string, DuoChemistryEntry>;
  timeOfDayPreference?: TimeOfDayLighting;
  weeklyActionPoints?: number;
  maxWeeklyActionPoints?: number;
  lastWeekRecap?: WeeklyRecapDeltas;
  life?: LifeHubState;
  commissionerConfig?: CommissionerConfig;
  commissionerFixtures?: CommissionerFixture[];
  recruitingBoard?: unknown[];
  committedRecruits?: unknown[];
}

export type SocialAccountRole =
  | 'PLAYER'
  | 'TEAMMATE'
  | 'COACH'
  | 'REPORTER'
  | 'FAN'
  | 'BRAND'
  | 'RIVAL'
  | 'PARTNER';

export interface SocialAccount {
  id: string;
  handle: string;
  displayName: string;
  role: SocialAccountRole;
  verified: boolean;
  followers: number;
  following: boolean;
  affinity: number; // 0-100 relationship weight in feed algorithm
  avatarColor: string;
  accentColor: string;
  bio: string;
  badge?: string;
}

export type SnapgramCategory =
  | 'HIGHLIGHT'
  | 'TRAINING'
  | 'LIFESTYLE'
  | 'GAME_DAY'
  | 'DRAMA'
  | 'NIL_AD'
  | 'FAN_EDIT';

export interface SnapgramComment {
  id: string;
  handle: string;
  displayName: string;
  role: SocialAccountRole;
  text: string;
  likes: number;
  isPositive: boolean;
  isUser?: boolean;
}

export interface SnapgramPost {
  id: string;
  authorHandle: string;
  authorName: string;
  authorRole: SocialAccountRole;
  verified?: boolean;
  avatarColor: string;
  category: SnapgramCategory;
  caption: string;
  week: number;
  season: number;
  era: Exclude<CareerEra, 'RETIRED'>;
  createdAt: number;
  likes: number;
  commentsCount: number;
  shares: number;
  viralScore: number; // 0-100
  engagementRate: number; // percentage e.g. 6.4
  algoTag?: 'VIRAL' | 'TRENDING' | 'HOT' | 'FOR YOU' | 'LOCAL' | 'SPONSORED';
  likedByUser?: boolean;
  repliedByUser?: boolean;
  isUserPost?: boolean;
  mediaBg: string;
  mediaAccent: string;
  mediaLabel: string;
  isVideo?: boolean;
  videoDuration?: string;
  videoSoundTag?: string;
  comments: SnapgramComment[];
  followerGain?: number;
}

export type PhoneMessageCategory =
  | 'TEAM'
  | 'COACH'
  | 'FAMILY'
  | 'DATING'
  | 'NIL'
  | 'MEDIA'
  | 'RECRUITING';

export interface PhoneMessageReply {
  id: string;
  label: string;
  cost: number; // free action points spent
  outcomeText: string;
  effects: {
    mood?: number;
    coach?: number;
    team?: number;
    family?: number;
    dating?: number;
    gpa?: number;
    cash?: number;
    followers?: number;
    condition?: number;
  };
}

export interface PhoneMessage {
  id: string;
  category: PhoneMessageCategory;
  senderName: string;
  senderHandle?: string;
  title: string;
  preview: string;
  body: string;
  week: number;
  season: number;
  unread: boolean;
  replied?: boolean;
  chosenReplyLabel?: string;
  outcomeText?: string;
  replies: PhoneMessageReply[];
}

export interface PhoneCalendarEvent {
  id: string;
  week: number;
  title: string;
  kind: 'GAME' | 'RIVALRY' | 'PLAYOFF' | 'PRACTICE' | 'EXAM' | 'NIL' | 'SOCIAL';
  note: string;
  completed?: boolean;
}

export interface PhotoMemory {
  id: string;
  title: string;
  caption: string;
  week: number;
  season: number;
  era: Exclude<CareerEra, 'RETIRED'>;
  kind: 'DEBUT' | 'WIN' | 'HIGHLIGHT' | 'AWARD' | 'RIVALRY' | 'VIRAL' | 'LIFESTYLE';
  bgHex: string;
  accentHex: string;
}

export interface WalletTransaction {
  id: string;
  week: number;
  season: number;
  label: string;
  amount: number; // positive = income, negative = expense
  category: 'STIPEND' | 'NIL' | 'BONUS' | 'MESSAGE' | 'LIFESTYLE' | 'SHOP' | 'DATING';
}

export interface NilOfferDeal {
  id: string;
  brandName: string;
  handle: string;
  title: string;
  minFollowers: number;
  signingCash: number;
  weeklyCash: number;
  minEra: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
  accentColor: string;
  perkText: string;
  signed?: boolean;
}

export interface WeeklyRecapDeltas {
  moodDelta: number;
  moneyDelta: number;
  followersDelta: number;
  trustDelta: number;
  conditionDelta: number;
  note?: string;
}

export type DatingStage =
  | 'SINGLE'
  | 'TALKING'
  | 'DATING'
  | 'EXCLUSIVE'
  | 'POWER_COUPLE';

export type DatingPersonality =
  | 'CHILL'
  | 'AMBITIOUS'
  | 'HUMOROUS'
  | 'SHY_SWEET'
  | 'ADVENTUROUS'
  | 'COMPETITIVE'
  | 'CREATIVE'
  | 'LOYAL'
  | 'SOCIAL_BUTTERFLY'
  | 'NERDY'
  | 'DIRECT'
  | 'NURTURING';

export interface DatingLook {
  skin: string;
  hairColor: string;
  hairStyle: 'WAVY' | 'PONYTAIL' | 'BOB' | 'CURLS' | 'BRAIDS' | 'BUN' | 'LONG';
  eyeColor: string;
  outfitColor: string;
  accessory: 'NONE' | 'EARRINGS' | 'GLASSES' | 'HEADBAND' | 'NECKLACE';
  expression?: 'WARM' | 'HAPPY' | 'SHY';
}

export interface DatingCandidate {
  id: string;
  name: string;
  handle: string;
  archetype: 'ATHLETE' | 'INFLUENCER' | 'HONOR_ROLL' | 'TEAM_MGR' | 'MUSICIAN';
  personality?: DatingPersonality;
  vibe: string;
  perkHint: string;
  accentColor: string;
  chemistry: number; // 0-100
  interest: number; // 0-100
  bio: string;
  isPartner?: boolean;
  stage?: DatingStage;
  age?: number;
  location?: string;
  interests?: string[];
  lastMessage?: string;
  matchReason?: string;
  matchScore?: number;
  look?: DatingLook;
}

export type TicTacCategory =
  | 'DANCE'
  | 'MICD_UP'
  | 'TRICK_SHOT'
  | 'LOCKER_ROOM'
  | 'DAY_IN_LIFE';

export interface TicTacVideo {
  id: string;
  handle: string;
  authorName: string;
  soundTag: string;
  caption: string;
  category: TicTacCategory;
  views: number;
  likes: number;
  shares: number;
  bgHex: string;
  accentHex: string;
  isUser?: boolean;
  likedByUser?: boolean;
  week: number;
  duration?: string;
  followerGain?: number;
}

export type UTubeCategory =
  | 'FILM_ROOM'
  | 'VLOG'
  | 'HIGHLIGHTS'
  | 'QNA'
  | 'MICD_UP';

export interface UTubeVideo {
  id: string;
  title: string;
  category: UTubeCategory;
  views: number;
  watchHours: number;
  adRevenue: number;
  likes: number;
  subGain: number;
  week: number;
  duration: string;
  bgHex: string;
  accentHex: string;
}

export interface DmMessage {
  id: string;
  sender: 'USER' | 'NPC';
  text: string;
  ts: number;
  deltaLabel?: string;
}

export interface DmThread {
  id: string;
  contactId: string;
  contactName: string;
  contactHandle: string;
  role: SocialAccountRole;
  accentColor: string;
  unread: boolean;
  messages: DmMessage[];
}

export interface LifeHubState {
  playerHandle: string;
  bio: string;
  followers: number;
  followingCount: number;
  hype: number; // 0-100 algorithmic momentum
  familyBond: number; // 0-100
  teamBond: number; // 0-100
  datingLevel: number; // 0 = single (--), 1-100 = relationship score
  datingPartnerName: string | null;
  datingPartnerHandle: string | null;
  datingStatus: 'SINGLE' | 'TALKING' | 'DATING' | 'SERIOUS';
  datingStage?: DatingStage;
  datingCandidates?: DatingCandidate[];
  tictacVideos?: TicTacVideo[];
  tictacFollowers?: number;
  utubeVideos?: UTubeVideo[];
  utubeSubscribers?: number;
  utubeTotalEarned?: number;
  dmThreads?: DmThread[];
  winStreak: number;
  accounts: SocialAccount[];
  posts: SnapgramPost[];
  messages: PhoneMessage[];
  calendar: PhoneCalendarEvent[];
  photos: PhotoMemory[];
  transactions: WalletTransaction[];
  nilOffers: NilOfferDeal[];
  signedNilIds: string[];
  weeklyPostCount: number;
  actionsTakenThisWeek: number;
}



