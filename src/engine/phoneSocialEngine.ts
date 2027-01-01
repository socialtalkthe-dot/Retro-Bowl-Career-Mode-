import { evaluateTrashTalk, formatFineCurrency } from './trashTalkEngine';
import {
  CareerEra,
  CareerSave,
  DatingCandidate,
  DatingStage,
  DmMessage,
  DmThread,
  LifeHubState,
  NilOfferDeal,
  PhoneCalendarEvent,
  PhoneMessage,
  PhotoMemory,
  SnapgramCategory,
  SnapgramComment,
  SnapgramPost,
  SocialAccount,
  SocialAccountRole,
  StatLine,
  TicTacCategory,
  TicTacVideo,
  UTubeCategory,
  UTubeVideo,
  WeeklyRecapDeltas,
} from '../types/career';
import { getTeamByIdForEra } from '../data/teams';
import {
  buildDatingProfileByIndex,
  PERSONALITY_META,
} from './datingPoolEngine';

export const MAX_WEEKLY_ACTION_POINTS = 7;

function clamp(v: number, lo = 0, hi = 100): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

function makeHandle(name: string): string {
  return (
    '@' +
    name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 16)
  );
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getPlayerOvr(save: CareerSave): number {
  const attrs = save.player.attributes;
  const vals = [
    attrs.skill ?? 5,
    attrs.speed ?? 5,
    attrs.strength ?? 5,
    attrs.stamina ?? 5,
    attrs.footballIq ?? 5,
    attrs.clutch ?? 5,
  ];
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Math.max(55, Math.min(99, Math.round(52 + avg * 4.6)));
}

export function getPlayerPotOvr(save: CareerSave): number {
  const max = save.player.maxAttributes;
  const vals = [
    max.skill ?? 8,
    max.speed ?? 8,
    max.strength ?? 8,
    max.stamina ?? 8,
    max.footballIq ?? 8,
    max.clutch ?? 8,
  ];
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Math.max(getPlayerOvr(save), Math.min(99, Math.round(54 + avg * 4.6)));
}

export function getPlayerClassBadge(save: CareerSave): string {
  if (save.era === 'NFL') {
    return save.eraYear <= 1 ? 'R' : `Y${save.eraYear}`;
  }
  const yr = Math.max(1, Math.min(4, save.eraYear || 1));
  return ['Fr', 'So', 'Jr', 'Sr'][yr - 1] ?? 'Fr';
}

export function getFreeActions(save: CareerSave): number {
  const val = save.weeklyActionPoints;
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.max(0, Math.min(MAX_WEEKLY_ACTION_POINTS, Math.round(val)));
  }
  return MAX_WEEKLY_ACTION_POINTS;
}

export function formatFollowers(n: number): string {
  const num = Math.max(0, Math.round(n || 0));
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 10_000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString();
}

export function computeInitialFollowers(save: CareerSave): number {
  const stars = Number(save.player.starRating) || 2;
  if (save.era === 'HIGH_SCHOOL') {
    return 15 + Math.round(stars * 6);
  }
  if (save.era === 'COLLEGE') {
    return 55 + Math.round(stars * 20);
  }
  return 220 + Math.round(stars * 75);
}

const PARTNER_NAMES = [
  'Maya',
  'Chloe',
  'Zoe',
  'Sasha',
  'Brianna',
  'Elena',
  'Talia',
  'Jordan',
  'Kiera',
  'Hannah',
] as const;

const RIVAL_FIRSTS = ['Devon', 'Malik', 'Trey', 'Caleb', 'Jalen', 'Bryce', 'Marcus'] as const;
const RIVAL_LASTS = ['Vance', 'Cole', 'Mercer', 'Steele', 'Hayes', 'Brooks', 'Cross'] as const;

function buildDefaultNilOffers(era: Exclude<CareerEra, 'RETIRED'>): NilOfferDeal[] {
  if (era === 'HIGH_SCHOOL') {
    return [
      {
        id: 'nil_hs_barber',
        brandName: 'FreshFade Cuts',
        handle: '@freshfadecuts',
        title: 'Local Haircut Shoutout',
        minFollowers: 250,
        signingCash: 150,
        weeklyCash: 40,
        minEra: 'HIGH_SCHOOL',
        accentColor: '#38BDF8',
        perkText: '+$40/WK + LOCAL BUZZ',
      },
      {
        id: 'nil_hs_diner',
        brandName: 'Gridiron Diner',
        handle: '@gridirondiner',
        title: 'Friday Postgame Meal Deal',
        minFollowers: 600,
        signingCash: 350,
        weeklyCash: 85,
        minEra: 'HIGH_SCHOOL',
        accentColor: '#F59E0B',
        perkText: '+$85/WK + TEAM MOOD',
      },
      {
        id: 'nil_hs_cleats',
        brandName: 'Turbosport Prep',
        handle: '@turbosportprep',
        title: 'Cleat Ambassador',
        minFollowers: 1500,
        signingCash: 900,
        weeklyCash: 160,
        minEra: 'HIGH_SCHOOL',
        accentColor: '#4ADE80',
        perkText: '+$160/WK + HYPE',
      },
    ];
  }
  if (era === 'COLLEGE') {
    return [
      {
        id: 'nil_col_campus',
        brandName: 'Campus Coffee Co.',
        handle: '@campuscoffee',
        title: 'Morning Brew Promo',
        minFollowers: 2500,
        signingCash: 1200,
        weeklyCash: 320,
        minEra: 'COLLEGE',
        accentColor: '#F59E0B',
        perkText: '+$320/WK STIPEND',
      },
      {
        id: 'nil_col_hydrate',
        brandName: 'VoltFuel Drink',
        handle: '@voltfuel',
        title: 'Hydration Reel Partner',
        minFollowers: 7500,
        signingCash: 3500,
        weeklyCash: 750,
        minEra: 'COLLEGE',
        accentColor: '#38BDF8',
        perkText: '+$750/WK + RECOVERY',
      },
      {
        id: 'nil_col_drip',
        brandName: 'PrimeKnit Athletics',
        handle: '@primeknit',
        title: 'Signature Merch Drop',
        minFollowers: 20000,
        signingCash: 8500,
        weeklyCash: 1800,
        minEra: 'COLLEGE',
        accentColor: '#A855F7',
        perkText: '+$1.8K/WK + FOLLOWERS',
      },
      {
        id: 'nil_col_auto',
        brandName: 'Midtown Motors',
        handle: '@midtownmotors',
        title: 'Dealer Ride Sponsorship',
        minFollowers: 50000,
        signingCash: 18000,
        weeklyCash: 3200,
        minEra: 'COLLEGE',
        accentColor: '#EF4444',
        perkText: '+$3.2K/WK + PRESTIGE',
      },
    ];
  }
  return [
    {
      id: 'nil_nfl_glove',
      brandName: 'ApexGrip Pro',
      handle: '@apexgrippro',
      title: 'Signature Gear Line',
      minFollowers: 30000,
      signingCash: 12000,
      weeklyCash: 2500,
      minEra: 'NFL',
      accentColor: '#38BDF8',
      perkText: '+$2.5K/WK ENDORSEMENT',
    },
    {
      id: 'nil_nfl_drink',
      brandName: 'PeakEnergy',
      handle: '@peakenergy',
      title: 'National TV Spot',
      minFollowers: 85000,
      signingCash: 35000,
      weeklyCash: 6000,
      minEra: 'NFL',
      accentColor: '#4ADE80',
      perkText: '+$6K/WK + NATIONAL REACH',
    },
    {
      id: 'nil_nfl_luxury',
      brandName: 'Crown Timepieces',
      handle: '@crowntime',
      title: 'Flagship Watch Campaign',
      minFollowers: 200000,
      signingCash: 80000,
      weeklyCash: 12000,
      minEra: 'NFL',
      accentColor: '#E8C14B',
      perkText: '+$12K/WK + LEGACY',
    },
  ];
}

function buildStarterAccounts(save: CareerSave, playerHandle: string): SocialAccount[] {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const mate1 = save.roster[0];
  const mate2 = save.roster[1] ?? save.roster[0];
  const hcName = save.coaches?.hc?.name ?? 'Coach Miller';
  const rivalName = `${pick(RIVAL_FIRSTS)} ${pick(RIVAL_LASTS)}`;
  const initialFollowers = computeInitialFollowers(save);

  const scale = safeEra === 'HIGH_SCHOOL' ? 1 : safeEra === 'COLLEGE' ? 8 : 65;

  const accounts: SocialAccount[] = [
    {
      id: 'acc_me',
      handle: playerHandle,
      displayName: `${save.player.firstName} ${save.player.lastName}`,
      role: 'PLAYER',
      verified: safeEra === 'NFL' || initialFollowers >= 10000,
      followers: initialFollowers,
      following: false,
      affinity: 100,
      avatarColor: team.uniforms?.home?.shirt || '#B91C1C',
      accentColor: '#E8C14B',
      bio: `#${save.player.jersey} ${save.player.position} · ${team.name} · ${save.player.archetype}`,
      badge: `${save.player.position}${save.depthChartString ?? 1}`,
    },
    {
      id: 'acc_team_page',
      handle: makeHandle(`${team.shortName}football`),
      displayName: `${team.shortName} Football`,
      role: 'FAN',
      verified: safeEra !== 'HIGH_SCHOOL',
      followers: Math.round(900 * scale),
      following: true,
      affinity: 80,
      avatarColor: team.uniforms?.home?.shirt || '#1D4ED8',
      accentColor: '#FFFFFF',
      bio: `Official highlights, score updates & locker room clips for ${team.name}.`,
      badge: 'TEAM',
    },
    {
      id: 'acc_hc',
      handle: makeHandle(`coach${hcName.split(' ').slice(-1)[0]}`),
      displayName: hcName,
      role: 'COACH',
      verified: safeEra !== 'HIGH_SCHOOL',
      followers: Math.round(450 * scale),
      following: true,
      affinity: clamp(save.player.relationships.coach, 25, 95),
      avatarColor: '#0F766E',
      accentColor: '#E8C14B',
      bio: `Head Coach · ${team.name}. Earn trust on the field and in the classroom.`,
      badge: 'HC',
    },
    {
      id: 'acc_reporter',
      handle:
        safeEra === 'HIGH_SCHOOL'
          ? '@varsitywire'
          : safeEra === 'COLLEGE'
            ? '@campusgridiron'
            : '@sundayinsider',
      displayName:
        safeEra === 'HIGH_SCHOOL'
          ? 'Varsity Wire'
          : safeEra === 'COLLEGE'
            ? 'Campus Gridiron'
            : 'Sunday Insider',
      role: 'REPORTER',
      verified: true,
      followers: Math.round(3200 * scale),
      following: true,
      affinity: 52,
      avatarColor: '#475569',
      accentColor: '#38BDF8',
      bio: `Breaking scores, rankings buzz, and viral clips across ${safeEra === 'HIGH_SCHOOL' ? 'high school' : safeEra === 'COLLEGE' ? 'college' : 'pro'} football.`,
      badge: 'PRESS',
    },
    {
      id: 'acc_rival',
      handle: makeHandle(rivalName),
      displayName: rivalName,
      role: 'RIVAL',
      verified: safeEra === 'NFL',
      followers: Math.round(620 * scale),
      following: false,
      affinity: 24,
      avatarColor: '#991B1B',
      accentColor: '#FCA5A5',
      bio: `Talking big before kickoff. See you on the gridiron.`,
      badge: 'RIVAL',
    },
    {
      id: 'acc_brand',
      handle:
        safeEra === 'HIGH_SCHOOL'
          ? '@turbosportprep'
          : safeEra === 'COLLEGE'
            ? '@voltfuel'
            : '@peakenergy',
      displayName:
        safeEra === 'HIGH_SCHOOL'
          ? 'Turbosport Prep'
          : safeEra === 'COLLEGE'
            ? 'VoltFuel Drink'
            : 'PeakEnergy',
      role: 'BRAND',
      verified: true,
      followers: Math.round(12500 * scale),
      following: false,
      affinity: 45,
      avatarColor: '#6D28D9',
      accentColor: '#FDE047',
      bio: `Signing breakout athletes with high engagement and clean game film.`,
      badge: 'NIL',
    },
  ];

  if (mate1) {
    accounts.push({
      id: 'acc_mate1',
      handle: makeHandle(mate1.name),
      displayName: mate1.name,
      role: 'TEAMMATE',
      verified: false,
      followers: Math.round(280 * scale),
      following: true,
      affinity: clamp(save.player.relationships.teammates + 8, 35, 95),
      avatarColor: '#2563EB',
      accentColor: '#93C5FD',
      bio: `${mate1.position} #${mate1.jersey} · ${team.shortName} · Team first.`,
      badge: mate1.position,
    });
  }
  if (mate2 && mate2.id !== mate1?.id) {
    accounts.push({
      id: 'acc_mate2',
      handle: makeHandle(mate2.name),
      displayName: mate2.name,
      role: 'TEAMMATE',
      verified: false,
      followers: Math.round(210 * scale),
      following: true,
      affinity: clamp(save.player.relationships.teammates, 30, 90),
      avatarColor: '#16A34A',
      accentColor: '#86EFAC',
      bio: `${mate2.position} #${mate2.jersey} · Putting in work every week.`,
      badge: mate2.position,
    });
  }

  return accounts;
}

function buildStarterMessages(save: CareerSave, accounts: SocialAccount[]): PhoneMessage[] {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const mate = save.roster[0]?.name ?? 'Devon Brooks';
  const hc = save.coaches?.hc?.name ?? 'Coach';
  const mateHandle = accounts.find((a) => a.role === 'TEAMMATE')?.handle ?? '@teammate';

  return [
    {
      id: `msg_invite_w${save.week}`,
      category: 'TEAM',
      senderName: mate,
      senderHandle: mateHandle,
      title: 'TEAM INVITE',
      preview: 'Movie maratho...',
      body: `Movie marathon at my place tonight with the guys from ${team.shortName}. Film review for 20 minutes then pizza and games. You pulling up?`,
      week: save.week,
      season: save.seasonNumber,
      unread: true,
      replies: [
        {
          id: 'go_hang',
          label: 'PULL UP (1 FREE)',
          cost: 1,
          outcomeText: 'Great night with the squad! Chemistry & mood jumped.',
          effects: { mood: 6, team: 7, coach: 1, followers: 18 },
        },
        {
          id: 'study_stay',
          label: 'STAY & STUDY FILM (0 FREE)',
          cost: 0,
          outcomeText: 'Locked into the playbook & homework instead.',
          effects: { coach: 4, gpa: 0.06, mood: -1 },
        },
        {
          id: 'skip_sleep',
          label: 'GET REST (0 FREE)',
          cost: 0,
          outcomeText: 'Got 9 hours of sleep before game week.',
          effects: { condition: 5, mood: 2 },
        },
      ],
    },
    {
      id: `msg_coach_w${save.week}`,
      category: 'COACH',
      senderName: hc,
      senderHandle: accounts.find((a) => a.role === 'COACH')?.handle,
      title: 'COACH CHECK-IN',
      preview: 'Good energy at...',
      body: `Good energy at practice this week, ${save.player.firstName}. Stay sharp with your assignments and keep your head clear before kickoff.`,
      week: save.week,
      season: save.seasonNumber,
      unread: false,
      replies: [
        {
          id: 'yes_coach',
          label: 'YES COACH (1 FREE)',
          cost: 1,
          outcomeText: `${hc} loved the accountability.`,
          effects: { coach: 8, team: 2, mood: 2 },
        },
        {
          id: 'ask_reps',
          label: 'ASK FOR MORE SNAPS (1 FREE)',
          cost: 1,
          outcomeText: `${hc} noted your hunger. Show out in practice.`,
          effects: { coach: 3, mood: 3, followers: 12 },
        },
      ],
    },
  ];
}

function buildStarterPosts(save: CareerSave, accounts: SocialAccount[]): SnapgramPost[] {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const teamAcc = accounts.find((a) => a.id === 'acc_team_page');
  const repAcc = accounts.find((a) => a.id === 'acc_reporter');
  const mateAcc = accounts.find((a) => a.role === 'TEAMMATE');
  const rivalAcc = accounts.find((a) => a.id === 'acc_rival');
  const now = Date.now();
  const mult = safeEra === 'HIGH_SCHOOL' ? 1 : safeEra === 'COLLEGE' ? 10 : 85;

  return [
    {
      id: 'post_init_1',
      authorHandle: teamAcc?.handle ?? '@teamfootball',
      authorName: teamAcc?.displayName ?? `${team.shortName} Football`,
      authorRole: 'FAN',
      verified: teamAcc?.verified,
      avatarColor: teamAcc?.avatarColor ?? '#1D4ED8',
      category: 'GAME_DAY',
      caption: `New season, new expectations. Watch #${save.player.jersey} ${save.player.lastName} and the ${team.mascot} go to work in Week ${save.week}.`,
      week: save.week,
      season: save.seasonNumber,
      era: safeEra,
      createdAt: now - 3600_000 * 3,
      likes: Math.round(48 * mult),
      commentsCount: 2,
      shares: Math.round(7 * mult),
      viralScore: 54,
      engagementRate: 7.2,
      algoTag: 'FOR YOU',
      mediaBg: team.uniforms?.home?.shirt || '#7F1D1D',
      mediaAccent: '#E8C14B',
      mediaLabel: `WEEK ${save.week} LOCKED IN`,
      comments: [
        {
          id: 'c_init_1',
          handle: mateAcc?.handle ?? '@teammate',
          displayName: mateAcc?.displayName ?? 'Teammate',
          role: 'TEAMMATE',
          text: 'We ready!!',
          likes: 9,
          isPositive: true,
        },
        {
          id: 'c_init_2',
          handle: '@section104',
          displayName: 'Section 104',
          role: 'FAN',
          text: `Feed #${save.player.jersey} early!`,
          likes: 6,
          isPositive: true,
        },
      ],
    },
    {
      id: 'post_init_2',
      authorHandle: repAcc?.handle ?? '@varsitywire',
      authorName: repAcc?.displayName ?? 'Varsity Wire',
      authorRole: 'REPORTER',
      verified: true,
      avatarColor: '#334155',
      category: 'TRAINING',
      caption: `Sleeper watch: ${save.player.firstName} ${save.player.lastName} (${save.player.position}, ${save.player.archetype}) turning heads during prep for ${team.shortName}.`,
      week: save.week,
      season: save.seasonNumber,
      era: safeEra,
      createdAt: now - 3600_000 * 6,
      likes: Math.round(96 * mult),
      commentsCount: 1,
      shares: Math.round(14 * mult),
      viralScore: 66,
      engagementRate: 6.4,
      algoTag: 'TRENDING',
      mediaBg: '#1E293B',
      mediaAccent: '#38BDF8',
      mediaLabel: 'BREAKOUT WATCH',
      isVideo: true,
      videoDuration: '0:38',
      videoSoundTag: '♫ SCOUTING FILM MIX',
      comments: [
        {
          id: 'c_init_3',
          handle: rivalAcc?.handle ?? '@rival',
          displayName: rivalAcc?.displayName ?? 'Rival',
          role: 'RIVAL',
          text: 'Tape looks quiet to me. See you on the field.',
          likes: 4,
          isPositive: false,
        },
      ],
    },
    {
      id: 'post_init_3',
      authorHandle: mateAcc?.handle ?? '@teammate',
      authorName: mateAcc?.displayName ?? 'Teammate',
      authorRole: 'TEAMMATE',
      avatarColor: mateAcc?.avatarColor ?? '#2563EB',
      category: 'LIFESTYLE',
      caption: `Post-practice lift done. Movie night later if the whole unit taps in.`,
      week: save.week,
      season: save.seasonNumber,
      era: safeEra,
      createdAt: now - 3600_000 * 1,
      likes: Math.round(31 * mult),
      commentsCount: 1,
      shares: Math.round(3 * mult),
      viralScore: 39,
      engagementRate: 8.8,
      algoTag: 'LOCAL',
      mediaBg: '#312E81',
      mediaAccent: '#A5B4FC',
      mediaLabel: 'SQUAD VIBES',
      comments: [
        {
          id: 'c_init_4',
          handle: '@lockerroomhq',
          displayName: 'Locker Room HQ',
          role: 'FAN',
          text: 'Chemistry wins championships.',
          likes: 5,
          isPositive: true,
        },
      ],
    },
  ];
}

function buildCalendarEvents(save: CareerSave): PhoneCalendarEvent[] {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const events: PhoneCalendarEvent[] = save.schedule.slice(0, 12).map((g) => {
    const opp = getTeamByIdForEra(g.opponentId, safeEra, save.selectedState);
    return {
      id: `cal_g_${g.week}`,
      week: g.week,
      title: `${g.isHome ? 'VS' : 'AT'} ${opp.shortName.toUpperCase()}`,
      kind: g.isPlayoff ? 'PLAYOFF' : g.rivalryBoost ? 'RIVALRY' : 'GAME',
      note: g.isPlayoff
        ? g.playoffRoundName || 'Playoff Game'
        : g.played
          ? `Final ${g.playerTeamScore ?? 0}-${g.opponentScore ?? 0}`
          : g.weather,
      completed: g.played,
    };
  });
  if (safeEra !== 'NFL') {
    events.push({
      id: `cal_exam_${save.week + 2}`,
      week: Math.min(save.totalWeeks || 12, save.week + 2),
      title: safeEra === 'HIGH_SCHOOL' ? 'MIDTERM EXAMS' : 'ACADEMIC CHECK',
      kind: 'EXAM',
      note: 'Keep GPA above 2.00 for full eligibility',
    });
  }
  return events.sort((a, b) => a.week - b.week);
}

/**
 * Ensures any save (including legacy saves before Phone/Snapgram) has a rich, complete LifeHubState.
 */
function buildStarterDatingCandidates(era: Exclude<CareerEra, 'RETIRED'>): DatingCandidate[] {
  const baseAge = era === 'HIGH_SCHOOL' ? 17 : era === 'COLLEGE' ? 20 : 25;
  const loc = era === 'HIGH_SCHOOL' ? 'Same School' : era === 'COLLEGE' ? 'On Campus' : 'Downtown';
  return [
    {
      id: 'cand_maya',
      name: 'Maya Carter',
      handle: '@mayacarter',
      archetype: 'ATHLETE',
      vibe: era === 'HIGH_SCHOOL' ? 'Varsity Track Star' : era === 'COLLEGE' ? 'D1 Soccer Captain' : 'Track Medalist',
      perkHint: '+COND RECOVERY & +MOOD',
      accentColor: '#38BDF8',
      chemistry: 30,
      interest: 46,
      age: baseAge,
      location: loc,
      interests: ['Running', 'Iced Coffee', 'Road Trips'],
      bio: 'Early morning lifts, iced oat lattes, and always honest with people.',
      lastMessage: 'Good luck at practice today, don’t overdo it!',
      stage: 'SINGLE',
      look: {
        skin: '#C58A63',
        hairColor: '#2B1B17',
        hairStyle: 'PONYTAIL',
        eyeColor: '#2A1D15',
        outfitColor: '#0284C7',
        accessory: 'HEADBAND',
        expression: 'HAPPY',
      },
    },
    {
      id: 'cand_chloe',
      name: 'Chloe Brooks',
      handle: '@chloebrooks',
      archetype: 'INFLUENCER',
      vibe: 'Content Creator',
      perkHint: '+FOLLOWERS & +HYPE BOOST',
      accentColor: '#F472B6',
      chemistry: 24,
      interest: 40,
      age: baseAge + (era === 'HIGH_SCHOOL' ? 0 : 1),
      location: era === 'NFL' ? 'West Side' : 'Midtown',
      interests: ['Photography', 'Thrifting', 'Music Fests'],
      bio: 'Runs a mini photo journal, loves thrift spots, hates fake vibes.',
      lastMessage: 'Wait did you see that clip everyone posted?',
      stage: 'SINGLE',
      look: {
        skin: '#F8D5C2',
        hairColor: '#8B5A2B',
        hairStyle: 'WAVY',
        eyeColor: '#3B5998',
        outfitColor: '#BE185D',
        accessory: 'EARRINGS',
        expression: 'WARM',
      },
    },
    {
      id: 'cand_elena',
      name: 'Elena Park',
      handle: '@elenapark',
      archetype: 'HONOR_ROLL',
      vibe: era === 'NFL' ? 'Med Resident' : '4.0 Honor Roll',
      perkHint: '+GPA BOOST & +COACH TRUST',
      accentColor: '#4ADE80',
      chemistry: 28,
      interest: 44,
      age: baseAge,
      location: era === 'NFL' ? 'Hospital District' : 'North Library',
      interests: ['Matcha', 'Reading', 'Late-Night Ramen'],
      bio: 'Quietly funny once you get to know her. Great at keeping you grounded.',
      lastMessage: 'If you need notes or a quiet study break, hmu.',
      stage: 'SINGLE',
      look: {
        skin: '#EFC2A4',
        hairColor: '#1F1512',
        hairStyle: 'BOB',
        eyeColor: '#2A1D15',
        outfitColor: '#15803D',
        accessory: 'GLASSES',
        expression: 'SHY',
      },
    },
    {
      id: 'cand_talia',
      name: 'Talia Reed',
      handle: '@taliareed',
      archetype: 'TEAM_MGR',
      vibe: 'Team Media & Ops',
      perkHint: '+TEAM BOND & +TRUST',
      accentColor: '#E8C14B',
      chemistry: 34,
      interest: 50,
      age: baseAge,
      location: era === 'HIGH_SCHOOL' ? 'Fieldhouse' : 'Athletics Center',
      interests: ['Game Film', 'Sneakers', 'Tacos'],
      bio: 'Sees everything from the sideline and always knows how to laugh off pressure.',
      lastMessage: 'I saved the cleanest angle of your reps today.',
      stage: 'SINGLE',
      look: {
        skin: '#9A6342',
        hairColor: '#1F1512',
        hairStyle: 'BRAIDS',
        eyeColor: '#2A1D15',
        outfitColor: '#B45309',
        accessory: 'NECKLACE',
        expression: 'HAPPY',
      },
    },
    {
      id: 'cand_zoe',
      name: 'Zoe Reyes',
      handle: '@zoereyes',
      archetype: 'MUSICIAN',
      vibe: 'Singer & Songwriter',
      perkHint: '+BIG MOOD & +BUZZ',
      accentColor: '#A855F7',
      chemistry: 24,
      interest: 42,
      age: baseAge + (era === 'HIGH_SCHOOL' ? 0 : 1),
      location: era === 'NFL' ? 'Arts District' : 'East Dorms',
      interests: ['Vinyls', 'Late Drives', 'Concerts'],
      bio: 'Writes songs after midnight, sends you playlists before big games.',
      lastMessage: 'Making a pregame playlist — give me 2 songs.',
      stage: 'SINGLE',
      look: {
        skin: '#DDA681',
        hairColor: '#3B231A',
        hairStyle: 'CURLS',
        eyeColor: '#6B4226',
        outfitColor: '#6B21A8',
        accessory: 'EARRINGS',
        expression: 'WARM',
      },
    },
    {
      id: 'cand_nadia',
      name: 'Nadia Ortiz',
      handle: '@nadiaortiz',
      archetype: 'ATHLETE',
      vibe: era === 'HIGH_SCHOOL' ? 'Volleyball Setter' : era === 'COLLEGE' ? 'Physio Major' : 'Sports PT',
      perkHint: '+COND RECOVERY & +TRUST',
      accentColor: '#FB923C',
      chemistry: 22,
      interest: 38,
      age: baseAge + (era === 'HIGH_SCHOOL' ? 1 : 1),
      location: era === 'NFL' ? 'Midtown Loft' : 'Rec Center',
      interests: ['Volleyball', 'Cooking', 'Beach Sunsets'],
      bio: 'Competitive at board games, great cook, gives the best recovery tips.',
      lastMessage: 'You actually stretching after practice or nah?',
      stage: 'SINGLE',
      look: {
        skin: '#C58A63',
        hairColor: '#5C3824',
        hairStyle: 'BUN',
        eyeColor: '#2F6F4E',
        outfitColor: '#C2410C',
        accessory: 'NECKLACE',
        expression: 'WARM',
      },
    },
    {
      id: 'cand_lauren',
      name: 'Lauren Vance',
      handle: '@laurenvance',
      archetype: 'HONOR_ROLL',
      vibe: era === 'HIGH_SCHOOL' ? 'Student Council' : era === 'COLLEGE' ? 'Journalism Major' : 'Podcast Host',
      perkHint: '+MOOD & +MEDIA SAVVY',
      accentColor: '#22D3EE',
      chemistry: 20,
      interest: 36,
      age: baseAge + (era === 'HIGH_SCHOOL' ? 0 : 2),
      location: era === 'NFL' ? 'Downtown' : 'Student Union',
      interests: ['Podcasts', 'Movies', 'Diners'],
      bio: 'Asks thoughtful questions, remembers little details, zero drama.',
      lastMessage: 'Always down for a chill diner run after class.',
      stage: 'SINGLE',
      look: {
        skin: '#F8D5C2',
        hairColor: '#C29352',
        hairStyle: 'LONG',
        eyeColor: '#3B5998',
        outfitColor: '#0E7490',
        accessory: 'GLASSES',
        expression: 'HAPPY',
      },
    },
  ];
}

function buildStarterTicTacVideos(save: CareerSave): TicTacVideo[] {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const mult = safeEra === 'HIGH_SCHOOL' ? 1 : safeEra === 'COLLEGE' ? 8 : 55;
  return [
    {
      id: 'tt_init_1',
      handle: makeHandle(`${team.shortName}edits`),
      authorName: `${team.shortName} Edits`,
      soundTag: '♫ NIGHT GAME ANTHEM (SPED UP)',
      caption: `POV: ${save.player.firstName} ${save.player.lastName} (#${save.player.jersey}) walks out under the lights 🥶`,
      category: 'DAY_IN_LIFE',
      views: Math.round(14200 * mult),
      likes: Math.round(1840 * mult),
      shares: Math.round(290 * mult),
      bgHex: team.uniforms?.home?.shirt || '#1E3A8A',
      accentHex: '#E8C14B',
      week: save.week,
      duration: '0:19',
    },
    {
      id: 'tt_init_2',
      handle: '@lockerroompov',
      authorName: 'Locker Room POV',
      soundTag: '♫ ORIGINAL AUDIO - MICD UP',
      caption: `Pre-game dance tunnel hits different when the whole ${team.mascot} squad locks in`,
      category: 'DANCE',
      views: Math.round(28500 * mult),
      likes: Math.round(4120 * mult),
      shares: Math.round(640 * mult),
      bgHex: '#581C87',
      accentHex: '#F472B6',
      week: save.week,
      duration: '0:27',
    },
  ];
}

function buildStarterUTubeVideos(_save: CareerSave): UTubeVideo[] {
  // Players start with an empty channel and earn every view, sub, and ad dollar.
  return [];
}

export function ensureLifeState(save: CareerSave): LifeHubState {
  if (save.life && Array.isArray(save.life.accounts) && Array.isArray(save.life.posts)) {
    const safeEraHydrate = save.era === 'RETIRED' ? 'NFL' : save.era;
    const defaults = buildStarterDatingCandidates(safeEraHydrate);
    if (!Array.isArray(save.life.datingCandidates) || save.life.datingCandidates.length === 0) {
      save.life.datingCandidates = defaults;
    } else {
      // Backfill new look / interests / bio metadata for legacy saves and append new matches
      save.life.datingCandidates = save.life.datingCandidates.map((cand) => {
        const match = defaults.find((d) => d.id === cand.id);
        if (!match) return cand;
        return {
          ...match,
          ...cand,
          look: cand.look ?? match.look,
          age: cand.age ?? match.age,
          location: cand.location ?? match.location,
          interests: cand.interests ?? match.interests,
          lastMessage: cand.lastMessage ?? match.lastMessage,
        };
      });
      defaults.forEach((def) => {
        if (!save.life!.datingCandidates!.some((c) => c.id === def.id)) {
          save.life!.datingCandidates!.push(def);
        }
      });
    }
    if (!save.life.datingStage) {
      save.life.datingStage =
        save.life.datingStatus === 'SERIOUS'
          ? 'EXCLUSIVE'
          : save.life.datingStatus === 'DATING'
            ? 'DATING'
            : save.life.datingStatus === 'TALKING'
              ? 'TALKING'
              : 'SINGLE';
    }
    if (!Array.isArray(save.life.tictacVideos)) {
      save.life.tictacVideos = buildStarterTicTacVideos(save);
    }
    if (typeof save.life.tictacFollowers !== 'number') {
      save.life.tictacFollowers = 0;
    }
    if (!Array.isArray(save.life.utubeVideos)) {
      save.life.utubeVideos = [];
    }
    if (typeof save.life.utubeSubscribers !== 'number') {
      save.life.utubeSubscribers = 0;
    }
    if (typeof save.life.utubeTotalEarned !== 'number') {
      save.life.utubeTotalEarned = 0;
    }
    if (!Array.isArray(save.life.dmThreads)) {
      save.life.dmThreads = [];
    }
    return save.life;
  }
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const playerHandle = makeHandle(`${save.player.firstName}${save.player.lastName}${save.player.jersey}`);
  const accounts = buildStarterAccounts(save, playerHandle);
  const messages = buildStarterMessages(save, accounts);
  const posts = buildStarterPosts(save, accounts);
  const initialFollowers = computeInitialFollowers(save);

  const photos: PhotoMemory[] = [
    {
      id: 'photo_debut',
      title: `${team.shortName} DEBUT`,
      caption: `First week wearing #${save.player.jersey} for ${team.name}.`,
      week: save.week,
      season: save.seasonNumber,
      era: safeEra,
      kind: 'DEBUT',
      bgHex: team.uniforms?.home?.shirt || '#7F1D1D',
      accentHex: '#E8C14B',
    },
  ];

  const state: LifeHubState = {
    playerHandle,
    bio: `#${save.player.jersey} ${save.player.position} · ${team.name} · ${save.player.archetype}`,
    followers: initialFollowers,
    followingCount: accounts.filter((a) => a.following).length,
    hype: clamp(42 + Math.round(save.player.starRating * 8), 25, 90),
    familyBond: 60,
    teamBond: clamp(Math.round((save.player.relationships.teammates || 60) * 0.8), 35, 95),
    datingLevel: 0,
    datingPartnerName: null,
    datingPartnerHandle: null,
    datingStatus: 'SINGLE',
    datingStage: 'SINGLE',
    datingCandidates: buildStarterDatingCandidates(safeEra),
    tictacVideos: buildStarterTicTacVideos(save),
    tictacFollowers: 0,
    utubeVideos: buildStarterUTubeVideos(save),
    utubeSubscribers: 0,
    utubeTotalEarned: 0,
    dmThreads: [],
    winStreak: 0,
    accounts,
    posts,
    messages,
    calendar: buildCalendarEvents(save),
    photos,
    transactions:
      save.player.cash > 0
        ? [
            {
              id: 'tx_init',
              week: save.week,
              season: save.seasonNumber,
              label: 'Starting Balance',
              amount: save.player.cash,
              category: 'STIPEND',
            },
          ]
        : [],
    nilOffers: buildDefaultNilOffers(safeEra),
    signedNilIds: [],
    weeklyPostCount: 0,
    actionsTakenThisWeek: 0,
  };
  return state;
}

/**
 * Computes the Snapgram For-You / Trending ranking score for a post.
 * Combines recency decay, engagement velocity, author affinity, viral score, and hype boost.
 */
export function computeAlgorithmScore(
  post: SnapgramPost,
  life: LifeHubState,
  mode: 'FOR_YOU' | 'TRENDING' | 'FOLLOWING' | 'MY_POSTS'
): number {
  const author = life.accounts.find((a) => a.handle === post.authorHandle);
  const affinity = post.isUserPost ? 95 : author?.affinity ?? 45;
  const followersBase = Math.max(80, author?.followers ?? life.followers);
  const rawEngagement = post.likes + post.commentsCount * 2.5 + post.shares * 3.2;
  const velocity = rawEngagement / Math.sqrt(followersBase);
  const recencyWeeks = Math.max(0, 10 - Math.max(0, (post.season - 1) * 20));
  const recencyBonus = post.week * 12 + recencyWeeks + (post.createdAt % 100000) / 10000;
  const categoryBoost =
    post.category === 'HIGHLIGHT'
      ? 1.25
      : post.category === 'DRAMA'
        ? 1.38
        : post.category === 'GAME_DAY'
          ? 1.2
          : post.category === 'NIL_AD'
            ? 0.9
            : 1.0;

  if (mode === 'TRENDING') {
    return (post.viralScore * 2.4 + velocity * 14 + post.shares * 0.4) * categoryBoost;
  }
  if (mode === 'FOLLOWING') {
    const followWeight = author?.following || post.isUserPost ? 100 : -1000;
    return followWeight + post.createdAt / 1000000 + affinity * 0.3;
  }
  if (mode === 'MY_POSTS') {
    return post.isUserPost ? post.createdAt : -1;
  }
  // FOR_YOU balanced algorithmic blend
  return (
    post.viralScore * 1.45 +
    velocity * 9 +
    affinity * 0.72 +
    life.hype * 0.28 +
    recencyBonus * 0.15
  ) * categoryBoost;
}

export function rankSnapgramFeed(
  life: LifeHubState,
  mode: 'FOR_YOU' | 'TRENDING' | 'FOLLOWING' | 'MY_POSTS'
): SnapgramPost[] {
  const pool =
    mode === 'MY_POSTS'
      ? life.posts.filter((p) => p.isUserPost)
      : mode === 'FOLLOWING'
        ? life.posts.filter((p) => {
            if (p.isUserPost) return true;
            const acc = life.accounts.find((a) => a.handle === p.authorHandle);
            return Boolean(acc?.following);
          })
        : life.posts;

  return [...pool].sort(
    (a, b) => computeAlgorithmScore(b, life, mode) - computeAlgorithmScore(a, life, mode)
  );
}

function addRecapDelta(
  save: CareerSave,
  delta: Partial<WeeklyRecapDeltas>
): void {
  const prev = save.lastWeekRecap ?? {
    moodDelta: 0,
    moneyDelta: 0,
    followersDelta: 0,
    trustDelta: 0,
    conditionDelta: 0,
  };
  save.lastWeekRecap = {
    moodDelta: prev.moodDelta + (delta.moodDelta ?? 0),
    moneyDelta: prev.moneyDelta + (delta.moneyDelta ?? 0),
    followersDelta: prev.followersDelta + (delta.followersDelta ?? 0),
    trustDelta: prev.trustDelta + (delta.trustDelta ?? 0),
    conditionDelta: prev.conditionDelta + (delta.conditionDelta ?? 0),
    note: delta.note ?? prev.note,
  };
}

export function createUserSnapgramPost(
  save: CareerSave,
  category: SnapgramCategory,
  rawCaption: string,
  isVideo = false
): { nextSave: CareerSave; summary: string; ok: boolean } {
  const free = getFreeActions(save);
  if (free <= 0) {
    return {
      nextSave: save,
      ok: false,
      summary: 'NO FREE ACTIONS LEFT THIS WEEK. PLAY YOUR GAME TO REFILL.',
    };
  }
  const caption = rawCaption.trim().slice(0, 140);
  if (!caption) {
    return { nextSave: save, ok: false, summary: 'WRITE A CAPTION FIRST.' };
  }

  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const safeEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const team = getTeamByIdForEra(next.teamId, safeEra, next.selectedState);

  next.weeklyActionPoints = Math.max(0, free - 1);
  life.actionsTakenThisWeek = (life.actionsTakenThisWeek ?? 0) + 1;

  // Algorithmic Reach Calculation
  const ovr = getPlayerOvr(next);
  const streakBonus = Math.min(20, life.winStreak * 6);
  const diminishing = Math.max(0.45, 1 - life.weeklyPostCount * 0.2);
  const catBase: Record<SnapgramCategory, { viral: number; reach: number; mood: number; coach: number; team: number }> = {
    HIGHLIGHT: { viral: 68, reach: 1.45, mood: 3, coach: 2, team: 3 },
    GAME_DAY: { viral: 62, reach: 1.25, mood: 2, coach: 3, team: 4 },
    TRAINING: { viral: 54, reach: 0.95, mood: 1, coach: 6, team: 2 },
    LIFESTYLE: { viral: 58, reach: 1.15, mood: 5, coach: -1, team: 1 },
    DRAMA: { viral: 82, reach: 1.9, mood: 1, coach: -6, team: -3 },
    NIL_AD: { viral: 48, reach: 0.85, mood: 2, coach: 0, team: 0 },
    FAN_EDIT: { viral: 64, reach: 1.3, mood: 4, coach: 1, team: 2 },
  };
  const cfg = catBase[category];
  const captionBoost = caption.length > 22 ? 6 : 0;
  const hashtagBoost = caption.includes('#') ? 8 : 0;
  const roll = Math.random() * 18 - 5;
  const viralScore = clamp(
    Math.round((cfg.viral + (ovr - 70) * 0.6 + streakBonus + life.hype * 0.2 + captionBoost + hashtagBoost + roll) * diminishing),
    20,
    99
  );
  const baseReach = Math.max(25, life.followers * 0.14 + (safeEra === 'NFL' ? 140 : safeEra === 'COLLEGE' ? 50 : 18));
  const videoMult = isVideo ? 1.38 : 1.0;
  const likes = Math.max(4, Math.round(baseReach * (viralScore / 62) * cfg.reach * videoMult * (0.75 + Math.random() * 0.45)));
  const shares = Math.max(0, Math.round(likes * (viralScore >= 75 ? 0.2 : 0.08)));
  const followerGain = Math.max(
    1,
    Math.round((likes * 0.14 + shares * 0.5) * (viralScore >= 80 ? 1.35 : 1.0))
  );
  const engagementRate = Number(
    Math.min(24.5, Math.max(2.1, (likes / Math.max(80, life.followers)) * 100)).toFixed(1)
  );

  // Instant algorithmic comments
  const mate = life.accounts.find((a) => a.role === 'TEAMMATE');
  const rival = life.accounts.find((a) => a.role === 'RIVAL');
  const rep = life.accounts.find((a) => a.role === 'REPORTER');
  const comments: SnapgramComment[] = [];
  if (mate) {
    comments.push({
      id: makeId('cmt'),
      handle: mate.handle,
      displayName: mate.displayName,
      role: 'TEAMMATE',
      text:
        category === 'DRAMA'
          ? 'Careful bro, keep receipts on the field!'
          : category === 'TRAINING'
            ? 'Grind never stops.'
            : 'Tuff post!!',
      likes: Math.max(2, Math.round(likes * 0.08)),
      isPositive: true,
    });
  }
  if (category === 'DRAMA' && rival) {
    comments.push({
      id: makeId('cmt'),
      handle: rival.handle,
      displayName: rival.displayName,
      role: 'RIVAL',
      text: 'All that talking online. Better show up on game day.',
      likes: Math.max(3, Math.round(likes * 0.12)),
      isPositive: false,
    });
  } else if (viralScore >= 72 && rep) {
    comments.push({
      id: makeId('cmt'),
      handle: rep.handle,
      displayName: rep.displayName,
      role: 'REPORTER',
      text: `This clip is making rounds right now. ${team.shortName} buzz climbing fast.`,
      likes: Math.max(4, Math.round(likes * 0.14)),
      isPositive: true,
    });
  } else {
    comments.push({
      id: makeId('cmt'),
      handle: '@bleacherfan',
      displayName: 'Bleacher Fan',
      role: 'FAN',
      text: viralScore >= 78 ? 'GOING VIRAL!! Future star!' : `Let's get this dub!`,
      likes: Math.max(1, Math.round(likes * 0.05)),
      isPositive: true,
    });
  }

  let cashGain = 0;
  if (category === 'NIL_AD' && life.signedNilIds.length > 0) {
    cashGain =
      safeEra === 'HIGH_SCHOOL'
        ? 80 + Math.round(followerGain * 0.5)
        : safeEra === 'COLLEGE'
          ? 450 + Math.round(followerGain * 0.9)
          : 1800 + Math.round(followerGain * 1.4);
    next.player.cash = Math.max(0, next.player.cash + cashGain);
    life.transactions.unshift({
      id: makeId('tx'),
      week: next.week,
      season: next.seasonNumber,
      label: 'Snapgram Sponsored Post',
      amount: cashGain,
      category: 'NIL',
    });
  }

  const mediaPalette: Record<SnapgramCategory, { bg: string; accent: string; label: string }> = {
    HIGHLIGHT: { bg: team.uniforms?.home?.shirt || '#991B1B', accent: '#E8C14B', label: 'HIGHLIGHT REEL' },
    GAME_DAY: { bg: '#062B66', accent: '#4ADE80', label: `GAME DAY WK ${next.week}` },
    TRAINING: { bg: '#0F766E', accent: '#99F6E4', label: 'LAB WORK' },
    LIFESTYLE: { bg: '#581C87', accent: '#FDE047', label: 'OFF THE FIELD' },
    DRAMA: { bg: '#7F1D1D', accent: '#FCA5A5', label: 'HOT TAKE' },
    NIL_AD: { bg: '#713F12', accent: '#FACC15', label: 'SPONSORED POST' },
    FAN_EDIT: { bg: '#1E3A8A', accent: '#93C5FD', label: 'FAN EDIT' },
  };
  const mp = mediaPalette[category];

  const post: SnapgramPost = {
    id: makeId('post'),
    authorHandle: life.playerHandle,
    authorName: `${next.player.firstName} ${next.player.lastName}`,
    authorRole: 'PLAYER',
    verified: safeEra === 'NFL' || life.followers >= 10000,
    avatarColor: team.uniforms?.home?.shirt || '#B91C1C',
    category,
    caption,
    week: next.week,
    season: next.seasonNumber,
    era: safeEra,
    createdAt: Date.now(),
    likes,
    commentsCount: comments.length,
    shares,
    viralScore,
    engagementRate,
    algoTag: category === 'NIL_AD' ? 'SPONSORED' : viralScore >= 78 ? 'VIRAL' : viralScore >= 62 ? 'TRENDING' : 'FOR YOU',
    isUserPost: true,
    mediaBg: mp.bg,
    mediaAccent: mp.accent,
    mediaLabel: isVideo ? `${mp.label} · REEL` : mp.label,
    isVideo,
    videoDuration: isVideo ? (category === 'HIGHLIGHT' ? '0:42' : category === 'TRAINING' ? '0:29' : '0:18') : undefined,
    videoSoundTag: isVideo ? '♫ ORIGINAL AUDIO' : undefined,
    comments,
    followerGain,
  };

  life.posts.unshift(post);
  life.followers += followerGain;
  life.weeklyPostCount = (life.weeklyPostCount ?? 0) + 1;
  life.hype = clamp(life.hype + (viralScore >= 76 ? 10 : 4));
  life.teamBond = clamp(life.teamBond + cfg.team);
  next.player.morale = clamp(next.player.morale + cfg.mood);
  next.player.relationships.coach = clamp(next.player.relationships.coach + cfg.coach);
  next.player.relationships.fans = clamp(next.player.relationships.fans + (viralScore >= 75 ? 4 : 2));
  const meAcc = life.accounts.find((a) => a.id === 'acc_me');
  if (meAcc) meAcc.followers = life.followers;

  if (viralScore >= 82 && !life.photos.some((p) => p.kind === 'VIRAL' && p.week === next.week)) {
    life.photos.unshift({
      id: makeId('ph'),
      title: 'VIRAL POST!',
      caption: `"${caption.slice(0, 42)}" hit ${likes.toLocaleString()} likes.`,
      week: next.week,
      season: next.seasonNumber,
      era: safeEra,
      kind: 'VIRAL',
      bgHex: '#9D174D',
      accentHex: '#FDE047',
    });
  }

  addRecapDelta(next, {
    followersDelta: followerGain,
    moodDelta: cfg.mood,
    trustDelta: cfg.coach,
    moneyDelta: cashGain,
  });

  const summary =
    viralScore >= 78
      ? `VIRAL! +${followerGain.toLocaleString()} FOLLOWERS · ${likes.toLocaleString()} LIKES${cashGain ? ` · +$${cashGain}` : ''}`
      : `POSTED! +${followerGain.toLocaleString()} FOLLOWERS · ${likes.toLocaleString()} LIKES${cashGain ? ` · +$${cashGain}` : ''}`;

  return { nextSave: next, ok: true, summary };
}

export function toggleLikePost(save: CareerSave, postId: string): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const post = life.posts.find((p) => p.id === postId);
  if (!post) return save;
  post.likedByUser = !post.likedByUser;
  post.likes = Math.max(0, post.likes + (post.likedByUser ? 1 : -1));
  const acc = life.accounts.find((a) => a.handle === post.authorHandle);
  if (acc && !post.isUserPost) {
    acc.affinity = clamp(acc.affinity + (post.likedByUser ? 3 : -1));
  }
  return next;
}

export function replyToSnapgramPost(
  save: CareerSave,
  postId: string,
  tone: 'HYPE' | 'HUMBLE' | 'BOLD'
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const free = getFreeActions(save);
  if (free <= 0) {
    return { nextSave: save, ok: false, summary: 'NO FREE ACTIONS LEFT THIS WEEK.' };
  }
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const post = life.posts.find((p) => p.id === postId);
  if (!post) return { nextSave: save, ok: false, summary: 'POST NOT FOUND.' };

  next.weeklyActionPoints = Math.max(0, free - 1);
  post.repliedByUser = true;
  const replyText =
    tone === 'HYPE'
      ? 'Appreciate the love! Bigger things coming.'
      : tone === 'HUMBLE'
        ? 'All credit to the squad and coaches.'
        : 'Keep that same energy on game day.';

  post.comments.push({
    id: makeId('cmt'),
    handle: life.playerHandle,
    displayName: `${next.player.firstName} ${next.player.lastName}`,
    role: 'PLAYER',
    text: replyText,
    likes: 4,
    isPositive: tone !== 'BOLD',
    isUser: true,
  });
  post.commentsCount += 1;
  post.viralScore = clamp(post.viralScore + (tone === 'BOLD' ? 9 : 4));

  const author = life.accounts.find((a) => a.handle === post.authorHandle);
  if (author && !post.isUserPost) {
    author.affinity = clamp(author.affinity + (tone === 'BOLD' && author.role === 'RIVAL' ? -4 : 7));
  }

  const fGain =
    tone === 'BOLD'
      ? Math.max(15, Math.round(life.followers * 0.035 + 24))
      : Math.max(8, Math.round(life.followers * 0.02 + 12));
  const coachD = tone === 'HUMBLE' ? 3 : tone === 'BOLD' ? -2 : 0;
  const moodD = tone === 'HYPE' ? 3 : 1;

  life.followers += fGain;
  const meAcc = life.accounts.find((a) => a.id === 'acc_me');
  if (meAcc) meAcc.followers = life.followers;
  next.player.morale = clamp(next.player.morale + moodD);
  next.player.relationships.coach = clamp(next.player.relationships.coach + coachD);
  addRecapDelta(next, { followersDelta: fGain, moodDelta: moodD, trustDelta: coachD });

  return {
    nextSave: next,
    ok: true,
    summary: `REPLIED (${tone}) · +${fGain.toLocaleString()} FOLLOWERS`,
  };
}

export function toggleFollowAccount(save: CareerSave, handle: string): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const acc = life.accounts.find((a) => a.handle === handle);
  if (!acc || acc.role === 'PLAYER') return save;
  acc.following = !acc.following;
  acc.affinity = clamp(acc.affinity + (acc.following ? 4 : -4));
  life.followingCount = life.accounts.filter((a) => a.following).length;
  return next;
}

export function replyToPhoneMessage(
  save: CareerSave,
  messageId: string,
  replyId: string
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const msg = life.messages.find((m) => m.id === messageId);
  if (!msg) return { nextSave: save, ok: false, summary: 'MESSAGE NOT FOUND.' };
  const reply = msg.replies.find((r) => r.id === replyId);
  if (!reply) return { nextSave: save, ok: false, summary: 'REPLY NOT FOUND.' };
  const free = getFreeActions(next);
  if (reply.cost > free) {
    return { nextSave: save, ok: false, summary: `NEED ${reply.cost} FREE ACTION POINT.` };
  }

  next.weeklyActionPoints = Math.max(0, free - reply.cost);
  msg.unread = false;
  msg.replied = true;
  msg.chosenReplyLabel = reply.label;
  msg.outcomeText = reply.outcomeText;

  const ef = reply.effects;
  if (ef.mood) next.player.morale = clamp(next.player.morale + ef.mood);
  if (ef.coach) next.player.relationships.coach = clamp(next.player.relationships.coach + ef.coach);
  if (ef.team) {
    life.teamBond = clamp(life.teamBond + ef.team);
    next.player.relationships.teammates = clamp(next.player.relationships.teammates + ef.team);
  }
  if (ef.family) life.familyBond = clamp(life.familyBond + ef.family);
  if (ef.dating) {
    if (!life.datingPartnerName) {
      const pName = pick(PARTNER_NAMES);
      life.datingPartnerName = pName;
      life.datingPartnerHandle = makeHandle(pName);
      life.datingStatus = 'TALKING';
    }
    life.datingLevel = clamp(life.datingLevel + ef.dating);
    if (life.datingLevel >= 70) life.datingStatus = 'SERIOUS';
    else if (life.datingLevel >= 35) life.datingStatus = 'DATING';
  }
  if (ef.gpa && next.era !== 'NFL') {
    next.player.relationships.gpa =
      Math.round(Math.max(1.5, Math.min(4.0, (next.player.relationships.gpa || 3.0) + ef.gpa)) * 100) / 100;
  }
  if (ef.condition) next.player.condition = clamp(next.player.condition + ef.condition);
  if (ef.cash) {
    next.player.cash = Math.max(0, next.player.cash + ef.cash);
    life.transactions.unshift({
      id: makeId('tx'),
      week: next.week,
      season: next.seasonNumber,
      label: msg.title,
      amount: ef.cash,
      category: 'MESSAGE',
    });
  }
  if (ef.followers) {
    life.followers = Math.max(0, life.followers + ef.followers);
    const me = life.accounts.find((a) => a.id === 'acc_me');
    if (me) me.followers = life.followers;
  }

  addRecapDelta(next, {
    moodDelta: ef.mood ?? 0,
    trustDelta: ef.coach ?? 0,
    moneyDelta: ef.cash ?? 0,
    followersDelta: ef.followers ?? 0,
    conditionDelta: ef.condition ?? 0,
  });

  return { nextSave: next, ok: true, summary: reply.outcomeText };
}

export function markMessageRead(save: CareerSave, messageId: string): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const msg = life.messages.find((m) => m.id === messageId);
  if (msg) msg.unread = false;
  return next;
}

export function performPhoneLifeAction(
  save: CareerSave,
  action:
    | 'REST'
    | 'MUSIC'
    | 'TEAM_HANG'
    | 'COACH_FILM'
    | 'ASK_SNAPS'
    | 'CALL_FAMILY'
    | 'STUDY_SESSION'
    | 'MEET_DATE'
    | 'DATE_NIGHT'
    | 'SEND_GIFT'
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const free = getFreeActions(save);
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;

  const needFree = (cost: number) => {
    if (free < cost) {
      return false;
    }
    next.weeklyActionPoints = free - cost;
    return true;
  };

  switch (action) {
    case 'REST':
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      next.player.condition = clamp(next.player.condition + 12);
      next.player.morale = clamp(next.player.morale + 4);
      addRecapDelta(next, { conditionDelta: 12, moodDelta: 4 });
      return { nextSave: next, ok: true, summary: 'RESTED UP · +12 COND · +4 MOOD' };
    case 'MUSIC':
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      next.player.morale = clamp(next.player.morale + 8);
      life.hype = clamp(life.hype + 3);
      addRecapDelta(next, { moodDelta: 8 });
      return { nextSave: next, ok: true, summary: 'CHILL PLAYLIST · +8 MOOD' };
    case 'TEAM_HANG':
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      life.teamBond = clamp(life.teamBond + 10);
      next.player.relationships.teammates = clamp(next.player.relationships.teammates + 8);
      next.player.morale = clamp(next.player.morale + 5);
      addRecapDelta(next, { moodDelta: 5 });
      return { nextSave: next, ok: true, summary: 'TEAM HANGOUT · +10 TEAM · +5 MOOD' };
    case 'COACH_FILM':
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      next.player.relationships.coach = clamp(next.player.relationships.coach + 9);
      next.player.xp += 18;
      addRecapDelta(next, { trustDelta: 9 });
      return { nextSave: next, ok: true, summary: 'FILM WITH COACH · +9 TRUST · +18 XP' };
    case 'ASK_SNAPS':
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      next.player.relationships.coach = clamp(next.player.relationships.coach + 4);
      next.player.morale = clamp(next.player.morale + 3);
      addRecapDelta(next, { trustDelta: 4, moodDelta: 3 });
      return { nextSave: next, ok: true, summary: 'MADE YOUR CASE FOR MORE SNAPS · +4 TRUST' };
    case 'CALL_FAMILY':
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      life.familyBond = clamp(life.familyBond + 12);
      next.player.morale = clamp(next.player.morale + 6);
      addRecapDelta(next, { moodDelta: 6 });
      return { nextSave: next, ok: true, summary: 'CALLED HOME · +12 FAMILY · +6 MOOD' };
    case 'STUDY_SESSION':
      if (next.era === 'NFL') return { nextSave: save, ok: false, summary: 'NOT NEEDED IN PRO.' };
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      next.player.relationships.gpa =
        Math.round(Math.min(4.0, (next.player.relationships.gpa || 3.0) + 0.14) * 100) / 100;
      next.player.relationships.coach = clamp(next.player.relationships.coach + 3);
      addRecapDelta(next, { trustDelta: 3 });
      return { nextSave: next, ok: true, summary: `TUTOR SESSION · GPA NOW ${next.player.relationships.gpa.toFixed(2)}` };
    case 'MEET_DATE': {
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      const pName = pick(PARTNER_NAMES);
      life.datingPartnerName = pName;
      life.datingPartnerHandle = makeHandle(pName);
      life.datingLevel = 28;
      life.datingStatus = 'TALKING';
      next.player.morale = clamp(next.player.morale + 7);
      addRecapDelta(next, { moodDelta: 7 });
      return { nextSave: next, ok: true, summary: `MET ${pName.toUpperCase()}! NOW TALKING (28)` };
    }
    case 'DATE_NIGHT': {
      if (!life.datingPartnerName) return { nextSave: save, ok: false, summary: 'MEET SOMEONE FIRST.' };
      const costCash = next.era === 'HIGH_SCHOOL' ? 35 : next.era === 'COLLEGE' ? 120 : 600;
      if (!needFree(1)) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
      const paid = next.player.cash >= costCash;
      if (paid) {
        next.player.cash -= costCash;
        life.transactions.unshift({
          id: makeId('tx'),
          week: next.week,
          season: next.seasonNumber,
          label: `Date with ${life.datingPartnerName}`,
          amount: -costCash,
          category: 'DATING',
        });
      }
      life.datingLevel = clamp(life.datingLevel + (paid ? 14 : 7));
      life.datingStatus = life.datingLevel >= 75 ? 'SERIOUS' : life.datingLevel >= 40 ? 'DATING' : 'TALKING';
      next.player.morale = clamp(next.player.morale + (paid ? 9 : 4));
      addRecapDelta(next, { moodDelta: paid ? 9 : 4, moneyDelta: paid ? -costCash : 0 });
      return {
        nextSave: next,
        ok: true,
        summary: paid
          ? `DATE NIGHT WITH ${life.datingPartnerName.toUpperCase()} · -$${costCash}`
          : `LOW-KEY HANGOUT WITH ${life.datingPartnerName.toUpperCase()}`,
      };
    }
    case 'SEND_GIFT': {
      if (!life.datingPartnerName) return { nextSave: save, ok: false, summary: 'MEET SOMEONE FIRST.' };
      const giftCost = next.era === 'HIGH_SCHOOL' ? 60 : next.era === 'COLLEGE' ? 250 : 1200;
      if (next.player.cash < giftCost) return { nextSave: save, ok: false, summary: `NEED $${giftCost.toLocaleString()}.` };
      next.player.cash -= giftCost;
      life.datingLevel = clamp(life.datingLevel + 18);
      life.datingStatus = life.datingLevel >= 75 ? 'SERIOUS' : life.datingLevel >= 40 ? 'DATING' : 'TALKING';
      next.player.morale = clamp(next.player.morale + 10);
      life.transactions.unshift({
        id: makeId('tx'),
        week: next.week,
        season: next.seasonNumber,
        label: `Gift for ${life.datingPartnerName}`,
        amount: -giftCost,
        category: 'DATING',
      });
      addRecapDelta(next, { moodDelta: 10, moneyDelta: -giftCost });
      return { nextSave: next, ok: true, summary: `SENT GIFT TO ${life.datingPartnerName.toUpperCase()} · +18 BOND` };
    }
  }
}

export function signPhoneNilDeal(
  save: CareerSave,
  dealId: string
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const deal = life.nilOffers.find((d) => d.id === dealId);
  if (!deal) return { nextSave: save, ok: false, summary: 'DEAL NOT FOUND.' };
  if (life.signedNilIds.includes(dealId)) return { nextSave: save, ok: false, summary: 'ALREADY SIGNED.' };
  if (life.followers < deal.minFollowers) {
    return {
      nextSave: save,
      ok: false,
      summary: `NEED ${formatFollowers(deal.minFollowers)} FOLLOWERS.`,
    };
  }

  life.signedNilIds.push(dealId);
  deal.signed = true;
  next.player.cash = Math.max(0, next.player.cash + deal.signingCash);
  if (!next.player.contract.nilDeals.includes(deal.brandName)) {
    next.player.contract.nilDeals.push(deal.brandName);
  }
  life.transactions.unshift({
    id: makeId('tx'),
    week: next.week,
    season: next.seasonNumber,
    label: `${deal.brandName} Signing`,
    amount: deal.signingCash,
    category: 'NIL',
  });
  life.hype = clamp(life.hype + 8);
  next.player.morale = clamp(next.player.morale + 6);
  addRecapDelta(next, { moneyDelta: deal.signingCash, moodDelta: 6 });

  const safeEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  life.photos.unshift({
    id: makeId('ph'),
    title: `${deal.brandName.toUpperCase()} DEAL`,
    caption: `Signed ${deal.title} (+$${deal.signingCash.toLocaleString()}).`,
    week: next.week,
    season: next.seasonNumber,
    era: safeEra,
    kind: 'LIFESTYLE',
    bgHex: '#713F12',
    accentHex: deal.accentColor,
  });

  return {
    nextSave: next,
    ok: true,
    summary: `SIGNED ${deal.brandName.toUpperCase()}! +$${deal.signingCash.toLocaleString()}`,
  };
}

/**
 * Advances Phone/Messages/Snapgram/Action Points after each game or week rollover.
 * Refills free action points to 7 and computes lastWeekRecap from game result.
 */
export function advanceLifeAfterMatch(
  save: CareerSave,
  outcome: {
    won: boolean;
    myScore: number;
    oppScore: number;
    oppName: string;
    gameRating: number;
    matchStats: StatLine;
    cashEarned: number;
    moodBefore: number;
    condBefore: number;
    trustBefore: number;
  }
): void {
  const life = ensureLifeState(save);
  save.life = life;
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const team = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);

  // Refill weekly free actions (7)
  save.weeklyActionPoints = MAX_WEEKLY_ACTION_POINTS;
  save.maxWeeklyActionPoints = MAX_WEEKLY_ACTION_POINTS;
  life.weeklyPostCount = 0;
  life.actionsTakenThisWeek = 0;

  // Streak & Hype
  life.winStreak = outcome.won ? life.winStreak + 1 : 0;
  const perfBonus = Math.max(-6, Math.round((outcome.gameRating - 6) * 3));
  life.hype = clamp(life.hype + (outcome.won ? 8 : -5) + perfBonus, 15, 100);

  // Organic follower growth ONLY when player actually produced / won (no free floods when injured/benched)
  const eraScale = safeEra === 'HIGH_SCHOOL' ? 1 : safeEra === 'COLLEGE' ? 4 : 18;
  const st = outcome.matchStats;
  const tdTotal = (st.passTD || 0) + (st.rushTD || 0) + (st.recTD || 0);
  const meaningfulSnaps =
    (st.passAtt || 0) + (st.rushAtt || 0) + (st.receptions || 0) + (st.tackles || 0) + (st.fgAtt || 0) > 0;
  const followersDelta = !meaningfulSnaps
    ? 0
    : Math.max(
        0,
        Math.round(
          ((outcome.won ? 18 : 2) + tdTotal * 14 + Math.max(0, outcome.gameRating - 6) * 10 + life.winStreak * 6) *
            eraScale *
            0.5
        )
      );
  life.followers += followersDelta;
  const meAcc = life.accounts.find((a) => a.id === 'acc_me');
  if (meAcc) meAcc.followers = life.followers;

  // Weekly NIL / Endorsement payouts + UTube ad revenue (ONLY when earned: >= 1,000 subs & >= 1 uploaded video)
  let nilPay = 0;
  for (const d of life.nilOffers) {
    if (life.signedNilIds.includes(d.id)) {
      nilPay += d.weeklyCash;
    }
  }
  const ytSubs = life.utubeSubscribers ?? 0;
  const ytVideoCount = (life.utubeVideos ?? []).length;
  const ytWeeklyAd =
    ytSubs >= 1000 && ytVideoCount > 0
      ? Math.round((ytSubs / 1000) * Math.min(4, ytVideoCount) * (safeEra === 'NFL' ? 95 : 42))
      : 0;
  if (ytWeeklyAd > 0) {
    nilPay += ytWeeklyAd;
    life.utubeTotalEarned = (life.utubeTotalEarned ?? 0) + ytWeeklyAd;
    life.transactions.unshift({
      id: makeId('tx'),
      week: save.week,
      season: save.seasonNumber,
      label: 'UTube Weekly Ad Revenue',
      amount: ytWeeklyAd,
      category: 'NIL',
    });
  }
  if (nilPay > 0) {
    save.player.cash = Math.max(0, save.player.cash + nilPay);
    const nonYtNil = nilPay - ytWeeklyAd;
    if (nonYtNil > 0) {
      life.transactions.unshift({
        id: makeId('tx'),
        week: save.week,
        season: save.seasonNumber,
        label: 'Weekly NIL / Brand Deals',
        amount: nonYtNil,
        category: 'NIL',
      });
    }
  }
  if (outcome.cashEarned > 0) {
    life.transactions.unshift({
      id: makeId('tx'),
      week: save.week,
      season: save.seasonNumber,
      label: `Week ${Math.max(1, save.week - 1)} Game Pay`,
      amount: outcome.cashEarned,
      category: 'STIPEND',
    });
  }

  // Recap deltas shown in bottom strip on MY CAREER hub
  save.lastWeekRecap = {
    moodDelta: Math.round(save.player.morale - outcome.moodBefore),
    moneyDelta: Math.round(outcome.cashEarned + nilPay),
    followersDelta,
    trustDelta: Math.round(save.player.relationships.coach - outcome.trustBefore),
    conditionDelta: Math.round(save.player.condition - outcome.condBefore),
  };

  // Fresh Snapgram post from Reporter / Team Page reacting to the game
  const rep = life.accounts.find((a) => a.role === 'REPORTER');
  const viral = clamp(
    55 + (outcome.won ? 16 : -6) + Math.round(tdTotal * 8) + Math.round(outcome.gameRating * 2),
    28,
    98
  );
  const gameLikes = Math.max(
    40,
    Math.round((life.followers * 0.16 + eraScale * 45) * (viral / 60))
  );
  life.posts.unshift({
    id: makeId('post'),
    authorHandle: rep?.handle ?? '@varsitywire',
    authorName: rep?.displayName ?? 'Varsity Wire',
    authorRole: 'REPORTER',
    verified: true,
    avatarColor: '#334155',
    category: 'HIGHLIGHT',
    caption: outcome.won
      ? `FINAL: ${team.shortName} takes down ${outcome.oppName} ${outcome.myScore}-${outcome.oppScore}! #${save.player.jersey} ${save.player.lastName} rated ${outcome.gameRating}/10.`
      : `${team.shortName} falls to ${outcome.oppName} ${outcome.myScore}-${outcome.oppScore}. Bounce-back week starts now.`,
    week: save.week,
    season: save.seasonNumber,
    era: safeEra,
    createdAt: Date.now(),
    likes: gameLikes,
    commentsCount: 2,
    shares: Math.round(gameLikes * 0.15),
    viralScore: viral,
    engagementRate: Number(Math.min(18, Math.max(3.2, (gameLikes / Math.max(80, life.followers)) * 100)).toFixed(1)),
    algoTag: viral >= 80 ? 'VIRAL' : 'TRENDING',
    mediaBg: outcome.won ? '#14532D' : '#7F1D1D',
    mediaAccent: '#E8C14B',
    mediaLabel: `${outcome.won ? 'W' : 'L'} ${outcome.myScore}-${outcome.oppScore}`,
    comments: [
      {
        id: makeId('cmt'),
        handle: '@gamedayfans',
        displayName: 'Gameday Fans',
        role: 'FAN',
        text: outcome.won ? `Big time dub vs ${outcome.oppName}!` : 'Keep working, long season ahead.',
        likes: Math.max(4, Math.round(gameLikes * 0.08)),
        isPositive: outcome.won,
      },
      {
        id: makeId('cmt'),
        handle: life.accounts.find((a) => a.role === 'TEAMMATE')?.handle ?? '@teammate',
        displayName: life.accounts.find((a) => a.role === 'TEAMMATE')?.displayName ?? 'Teammate',
        role: 'TEAMMATE',
        text: outcome.won ? 'On to the next!' : 'Back to the lab.',
        likes: Math.max(3, Math.round(gameLikes * 0.06)),
        isPositive: true,
      },
    ],
  });

  // Cap feed size
  if (life.posts.length > 30) life.posts = life.posts.slice(0, 30);

  // Add 1 fresh unread message after each game
  const mate = save.roster[Math.floor(Math.random() * Math.max(1, save.roster.length))]?.name ?? 'Teammate';
  const msgPool: PhoneMessage[] = [
    {
      id: makeId('msg'),
      category: 'TEAM',
      senderName: mate,
      title: outcome.won ? 'VICTORY DINNER' : 'FILM NIGHT',
      preview: outcome.won ? 'Big win! Whole...' : 'Tough loss, let...',
      body: outcome.won
        ? `Big dub over ${outcome.oppName}! Whole offense/defense grabbing wings tonight. You coming through?`
        : `Tough one against ${outcome.oppName}. Me and a couple guys are watching film to fix it early. Wanna join?`,
      week: save.week,
      season: save.seasonNumber,
      unread: true,
      replies: [
        {
          id: 'join',
          label: 'I AM IN (1 FREE)',
          cost: 1,
          outcomeText: outcome.won ? 'Squad bond skyrocketed!' : 'Fixed key mistakes together.',
          effects: outcome.won
            ? { mood: 7, team: 8, followers: Math.round(25 * eraScale * 0.5) }
            : { coach: 6, team: 6, mood: 3 },
        },
        {
          id: 'rest',
          label: 'RECOVER TONIGHT (0 FREE)',
          cost: 0,
          outcomeText: 'Got extra rest for your body.',
          effects: { condition: 8, mood: 1 },
        },
      ],
    },
    {
      id: makeId('msg'),
      category: 'FAMILY',
      senderName: 'Mom',
      title: 'PROUD OF YOU',
      preview: outcome.won ? 'Watched the...' : 'Keep your head...',
      body: outcome.won
        ? `Watched the whole game against ${outcome.oppName}! So proud of you. Don't forget to keep your grades up too.`
        : `Keep your head high, sweetheart. One game doesn't define you. Call us when you have a free minute.`,
      week: save.week,
      season: save.seasonNumber,
      unread: true,
      replies: [
        {
          id: 'call_back',
          label: 'CALL BACK (1 FREE)',
          cost: 1,
          outcomeText: 'Family support lifted your spirit.',
          effects: { family: 10, mood: 7 },
        },
        {
          id: 'quick_txt',
          label: 'SEND HEART (0 FREE)',
          cost: 0,
          outcomeText: 'Mom appreciated the quick check-in.',
          effects: { family: 4, mood: 2 },
        },
      ],
    },
    {
      id: makeId('msg'),
      category: 'MEDIA',
      senderName: rep?.displayName ?? 'Press Desk',
      title: 'POSTGAME QUOTE',
      preview: 'Got a quick...',
      body: `Got a quick quote about your ${outcome.gameRating}/10 performance against ${outcome.oppName}?`,
      week: save.week,
      season: save.seasonNumber,
      unread: true,
      replies: [
        {
          id: 'humble',
          label: 'PRAISE TEAM (1 FREE)',
          cost: 1,
          outcomeText: 'Coaches and locker room loved your quote.',
          effects: { coach: 6, team: 5, followers: Math.round(40 * eraScale * 0.5) },
        },
        {
          id: 'confident',
          label: 'GO VIRAL (1 FREE)',
          cost: 1,
          outcomeText: 'Clip blew up on Snapgram!',
          effects: { followers: Math.round(95 * eraScale * 0.5), coach: -2, mood: 4 },
        },
      ],
    },
  ];
  life.messages.unshift(pick(msgPool));
  if (life.messages.length > 25) life.messages = life.messages.slice(0, 25);

  // Unlock Photo Memory for standout wins / huge games
  if (outcome.won && (outcome.gameRating >= 8 || life.winStreak === 1 || life.winStreak === 3)) {
    life.photos.unshift({
      id: makeId('ph'),
      title: life.winStreak >= 3 ? `${life.winStreak}-WIN STREAK!` : `WIN VS ${outcome.oppName.toUpperCase()}`,
      caption: `${outcome.myScore}-${outcome.oppScore} · Game Rating ${outcome.gameRating}/10`,
      week: save.week,
      season: save.seasonNumber,
      era: safeEra,
      kind: outcome.gameRating >= 9 ? 'HIGHLIGHT' : 'WIN',
      bgHex: team.uniforms?.home?.shirt || '#14532D',
      accentHex: '#E8C14B',
    });
  }

  // Refresh calendar completion state
  life.calendar = buildCalendarEvents(save);
}

export function resetLifeForNewSeason(save: CareerSave): void {
  const life = ensureLifeState(save);
  save.life = life;
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  save.weeklyActionPoints = MAX_WEEKLY_ACTION_POINTS;
  save.maxWeeklyActionPoints = MAX_WEEKLY_ACTION_POINTS;
  life.weeklyPostCount = 0;
  life.actionsTakenThisWeek = 0;
  life.winStreak = 0;
  life.calendar = buildCalendarEvents(save);
  if (life.nilOffers.length === 0 || life.nilOffers[0].minEra !== safeEra) {
    life.nilOffers = buildDefaultNilOffers(safeEra);
  }
}

/* ============================================================
   DATING DEPTH, TICTAC, UTUBE & CHEMISTRY/BONDS SYSTEM
   ============================================================ */

function resolveDatingStage(level: number): DatingStage {
  if (level >= 90) return 'POWER_COUPLE';
  if (level >= 72) return 'EXCLUSIVE';
  if (level >= 46) return 'DATING';
  if (level >= 15) return 'TALKING';
  return 'SINGLE';
}

function syncLegacyDatingStatus(stage: DatingStage): 'SINGLE' | 'TALKING' | 'DATING' | 'SERIOUS' {
  if (stage === 'POWER_COUPLE' || stage === 'EXCLUSIVE') return 'SERIOUS';
  if (stage === 'DATING') return 'DATING';
  if (stage === 'TALKING') return 'TALKING';
  return 'SINGLE';
}

export type TalkTopic = 'CHECK_IN' | 'SHARED_INTEREST' | 'REAL_TALK' | 'INVITE_HANG';

export function ensureDatingCandidateInSave(
  save: CareerSave,
  candidateId: string
): DatingCandidate | null {
  const life = ensureLifeState(save);
  life.datingCandidates = life.datingCandidates ?? [];
  const existing = life.datingCandidates.find((c) => c.id === candidateId);
  if (existing) return existing;
  if (candidateId.startsWith('dp1k_')) {
    const idx = Number(candidateId.slice(5));
    if (Number.isFinite(idx)) {
      const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
      const built = buildDatingProfileByIndex(idx, safeEra);
      life.datingCandidates.push(built);
      return built;
    }
  }
  return null;
}

export function talkWithCandidate(
  save: CareerSave,
  candidateId: string,
  topic: TalkTopic = 'CHECK_IN'
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const free = getFreeActions(save);
  if (free < 1) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const cand = ensureDatingCandidateInSave(next, candidateId);
  if (!cand) return { nextSave: save, ok: false, summary: 'PERSON NOT FOUND.' };
  next.weeklyActionPoints = free - 1;

  const interest = cand.interests?.[0] ?? 'music';
  const topicData: Record<TalkTopic, { userLine: string; reply: string; chem: number; mood: number }> = {
    CHECK_IN: {
      userLine: `Hey ${cand.name.split(' ')[0]}, how was your day actually?`,
      reply: pick([
        `Pretty busy tbh, thanks for actually asking. How’d practice go?`,
        `Much better now that you texted. Still tired from earlier though lol`,
        `Honestly kinda wild, tell me about your week first?`,
      ]),
      chem: 10 + Math.floor(Math.random() * 5),
      mood: 5,
    },
    SHARED_INTEREST: {
      userLine: `Thought of you earlier — been getting into ${interest.toLowerCase()} lately.`,
      reply: pick([
        `Wait seriously?? Okay now we definitely have to talk more about that.`,
        `No way, you actually remembered I like ${interest.toLowerCase()}! Respect.`,
        `Best text I got all week. Let me put you on my favorites.`,
      ]),
      chem: 12 + Math.floor(Math.random() * 6),
      mood: 6,
    },
    REAL_TALK: {
      userLine: `Lowkey been feeling the pressure this week with football and everything.`,
      reply: pick([
        `Hey, you don’t have to pretend everything’s easy with me. I’m always here to listen.`,
        `I get that. You put in so much work — take a breath tonight, okay?`,
        `Appreciate you being real with me. Proud of how you handle it all.`,
      ]),
      chem: 14 + Math.floor(Math.random() * 5),
      mood: 8,
    },
    INVITE_HANG: {
      userLine: `When you’re free this week, want to grab food or just hang out for a bit?`,
      reply: pick([
        `I’m totally down, just text me when practice wraps up.`,
        `Sounds way better than sitting around doing nothing. Let’s do it!`,
        `For sure, keep a spot open for me after your game or film session.`,
      ]),
      chem: 11 + Math.floor(Math.random() * 6),
      mood: 7,
    },
  };

  const chosen = topicData[topic];
  cand.chemistry = clamp(cand.chemistry + chosen.chem);
  cand.interest = clamp(cand.interest + Math.round(chosen.chem * 0.9));
  cand.lastMessage = chosen.reply;
  if (cand.stage === 'SINGLE' || !cand.stage) cand.stage = 'TALKING';
  if (cand.isPartner) {
    life.datingLevel = clamp(Math.max(life.datingLevel + chosen.chem, cand.chemistry));
    const st = resolveDatingStage(life.datingLevel);
    cand.stage = st;
    life.datingStage = st;
    life.datingStatus = syncLegacyDatingStatus(st);
  }

  // Persist into real DM thread so conversation history stays realistic
  life.dmThreads = life.dmThreads ?? [];
  let thread = life.dmThreads.find(
    (t) => t.contactHandle.toLowerCase() === cand.handle.toLowerCase()
  );
  if (!thread) {
    thread = {
      id: makeId('dm'),
      contactId: cand.id,
      contactName: cand.name,
      contactHandle: cand.handle,
      role: 'PARTNER',
      accentColor: cand.accentColor,
      unread: false,
      messages: [],
    };
    life.dmThreads.unshift(thread);
  }
  thread.messages.push(
    { id: makeId('dmm'), sender: 'USER', text: chosen.userLine, ts: Date.now() },
    {
      id: makeId('dmm'),
      sender: 'NPC',
      text: chosen.reply,
      ts: Date.now() + 1,
      deltaLabel: `+${chosen.chem} CHEM · +${chosen.mood} MOOD`,
    }
  );
  thread.unread = false;

  next.player.morale = clamp(next.player.morale + chosen.mood);
  addRecapDelta(next, { moodDelta: chosen.mood });
  return {
    nextSave: next,
    ok: true,
    summary: `${cand.name.split(' ')[0].toUpperCase()}: "${chosen.reply}" (+${chosen.chem} CHEM)`,
  };
}

export function flirtWithCandidate(
  save: CareerSave,
  candidateId: string
): { nextSave: CareerSave; ok: boolean; summary: string } {
  return talkWithCandidate(save, candidateId, 'CHECK_IN');
}

export function askOutCandidate(
  save: CareerSave,
  candidateId: string
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const free = getFreeActions(save);
  if (free < 1) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const list = life.datingCandidates ?? [];
  const cand = ensureDatingCandidateInSave(next, candidateId);
  if (!cand) return { nextSave: save, ok: false, summary: 'PERSON NOT FOUND.' };
  if (cand.chemistry < 40) {
    return { nextSave: save, ok: false, summary: `BUILD CHEMISTRY TO 40+ FIRST (${cand.chemistry}/40).` };
  }
  next.weeklyActionPoints = free - 1;
  list.forEach((c) => {
    c.isPartner = c.id === cand.id;
    if (c.id !== cand.id && c.stage && c.stage !== 'SINGLE') c.stage = 'SINGLE';
  });
  cand.stage = resolveDatingStage(Math.max(48, cand.chemistry));
  life.datingPartnerName = cand.name;
  life.datingPartnerHandle = cand.handle;
  life.datingLevel = Math.max(48, cand.chemistry);
  life.datingStage = cand.stage;
  life.datingStatus = syncLegacyDatingStatus(cand.stage);
  next.player.morale = clamp(next.player.morale + 10);
  addRecapDelta(next, { moodDelta: 10 });
  return {
    nextSave: next,
    ok: true,
    summary: `OFFICIAL! NOW ${cand.stage.replace('_', ' ')} WITH ${cand.name.toUpperCase()}!`,
  };
}

export type DatingActivityKind =
  | 'COFFEE'
  | 'WALK_TALK'
  | 'STUDY_DATE'
  | 'MOVIE_NIGHT'
  | 'COOK_TOGETHER'
  | 'DEEP_TALK'
  | 'GAME_TICKETS'
  | 'COUPLE_POST'
  | 'ROMANTIC_DINNER'
  | 'SURPRISE_GIFT'
  | 'WEEKEND_TRIP'
  | 'BREAK_UP';

export function performDatingActivity(
  save: CareerSave,
  kind: DatingActivityKind
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const free = getFreeActions(save);
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const list = life.datingCandidates ?? [];
  const partner = list.find((c) => c.isPartner || c.name === life.datingPartnerName);
  if (!partner) return { nextSave: save, ok: false, summary: 'ASK SOMEONE OUT FIRST.' };

  if (kind === 'BREAK_UP') {
    partner.isPartner = false;
    partner.stage = 'SINGLE';
    partner.chemistry = Math.max(10, partner.chemistry - 25);
    partner.lastMessage = 'Think it’s best we take some space right now.';
    life.datingPartnerName = null;
    life.datingPartnerHandle = null;
    life.datingLevel = 0;
    life.datingStage = 'SINGLE';
    life.datingStatus = 'SINGLE';
    next.player.morale = clamp(next.player.morale - 6);
    return { nextSave: next, ok: true, summary: `ENDED THINGS WITH ${partner.name.toUpperCase()}.` };
  }

  const safeEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const mult = safeEra === 'HIGH_SCHOOL' ? 1 : safeEra === 'COLLEGE' ? 4 : 20;

  let costFree = 1;
  let costCash = 0;
  let chemDelta = 10;
  let moodDelta = 6;
  let condDelta = 0;
  let summary = '';

  switch (kind) {
    case 'COFFEE':
      costFree = 1;
      costCash = 15 * mult;
      chemDelta = 11;
      moodDelta = 7;
      condDelta = 3;
      summary = `COFFEE RUN · +${chemDelta} CHEM · +${moodDelta} MOOD · +${condDelta} COND`;
      break;
    case 'WALK_TALK':
      costFree = 1;
      chemDelta = 10;
      moodDelta = 8;
      condDelta = 6;
      summary = `EVENING WALK & TALK · +${chemDelta} CHEM · +${moodDelta} MOOD · +${condDelta} COND`;
      break;
    case 'STUDY_DATE':
      costFree = 1;
      chemDelta = 9;
      moodDelta = 4;
      if (next.era !== 'NFL') {
        next.player.relationships.gpa =
          Math.round(Math.min(4.0, (next.player.relationships.gpa || 3.0) + (partner.archetype === 'HONOR_ROLL' ? 0.2 : 0.12)) * 100) / 100;
      }
      next.player.relationships.coach = clamp(next.player.relationships.coach + 3);
      summary = `STUDY SESSION · +${chemDelta} CHEM · ${next.era !== 'NFL' ? `GPA ${next.player.relationships.gpa.toFixed(2)}` : '+3 TRUST'}`;
      break;
    case 'MOVIE_NIGHT':
      costFree = 1;
      costCash = 12 * mult;
      chemDelta = 13;
      moodDelta = 9;
      condDelta = 8;
      summary = `MOVIE NIGHT · +${chemDelta} CHEM · +${condDelta} COND · +${moodDelta} MOOD`;
      break;
    case 'COOK_TOGETHER':
      costFree = 1;
      costCash = 22 * mult;
      chemDelta = 14;
      moodDelta = 10;
      condDelta = 7;
      summary = `COOKED DINNER · +${chemDelta} CHEM · +${condDelta} COND · +${moodDelta} MOOD`;
      break;
    case 'DEEP_TALK':
      costFree = 1;
      chemDelta = 15;
      moodDelta = 9;
      summary = `DEEP CONVERSATION · +${chemDelta} CHEM · +${moodDelta} MOOD`;
      break;
    case 'GAME_TICKETS':
      costFree = 0;
      costCash = 30 * mult;
      chemDelta = 12;
      moodDelta = 6;
      life.hype = clamp(life.hype + 4);
      summary = `SIDELINE PASSES · +${chemDelta} CHEM · +4 HYPE`;
      break;
    case 'COUPLE_POST': {
      costFree = 1;
      chemDelta = 8;
      moodDelta = 5;
      const gain = Math.round((partner.archetype === 'INFLUENCER' ? 280 : 120) * (safeEra === 'HIGH_SCHOOL' ? 1 : safeEra === 'COLLEGE' ? 6 : 35));
      life.followers += gain;
      life.hype = clamp(life.hype + 6);
      summary = `POSTED TOGETHER · +${formatFollowers(gain)} FOL · +${chemDelta} CHEM`;
      break;
    }
    case 'ROMANTIC_DINNER':
      costFree = 1;
      costCash = 55 * mult;
      chemDelta = 18;
      moodDelta = 11;
      summary = `DINNER DATE · +${chemDelta} CHEM · +${moodDelta} MOOD`;
      break;
    case 'SURPRISE_GIFT':
      costFree = 0;
      costCash = 60 * mult;
      chemDelta = 20;
      moodDelta = 10;
      summary = `THOUGHTFUL GIFT · +${chemDelta} CHEM · +${moodDelta} MOOD`;
      break;
    case 'WEEKEND_TRIP':
      costFree = 2;
      costCash = 90 * mult;
      chemDelta = 26;
      moodDelta = 16;
      condDelta = 12;
      summary = `WEEKEND GETAWAY · +${chemDelta} CHEM · +${condDelta} COND · +${moodDelta} MOOD`;
      break;
  }
  if (condDelta > 0) {
    next.player.condition = clamp(next.player.condition + condDelta);
  }

  if (free < costFree) return { nextSave: save, ok: false, summary: `NEED ${costFree} FREE ACTION.` };
  if (costCash > 0 && next.player.cash < costCash) {
    return { nextSave: save, ok: false, summary: `NEED $${costCash.toLocaleString()}.` };
  }
  next.weeklyActionPoints = free - costFree;
  if (costCash > 0) {
    next.player.cash -= costCash;
    life.transactions.unshift({
      id: makeId('tx'),
      week: next.week,
      season: next.seasonNumber,
      label: `${kind.replace('_', ' ')} w/ ${partner.name}`,
      amount: -costCash,
      category: 'DATING',
    });
  }

  partner.chemistry = clamp(partner.chemistry + chemDelta);
  partner.interest = clamp(partner.interest + Math.round(chemDelta * 0.7));
  life.datingLevel = clamp(Math.max(life.datingLevel + chemDelta, partner.chemistry));
  const stage = resolveDatingStage(life.datingLevel);
  partner.stage = stage;
  life.datingStage = stage;
  life.datingStatus = syncLegacyDatingStatus(stage);
  next.player.morale = clamp(next.player.morale + moodDelta);
  if (partner.archetype === 'ATHLETE') {
    next.player.condition = clamp(next.player.condition + 4);
  } else if (partner.archetype === 'TEAM_MGR') {
    life.teamBond = clamp(life.teamBond + 4);
  }
  addRecapDelta(next, { moodDelta, moneyDelta: -costCash });
  return { nextSave: next, ok: true, summary };
}

export function createTicTacVideo(
  save: CareerSave,
  category: TicTacCategory,
  rawCaption: string
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const free = getFreeActions(save);
  if (free < 1) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
  const caption = rawCaption.trim().slice(0, 120) || 'Game week energy stays undefeated.';
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const safeEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const team = getTeamByIdForEra(next.teamId, safeEra, next.selectedState);
  next.weeklyActionPoints = free - 1;

  const mult = safeEra === 'HIGH_SCHOOL' ? 1 : safeEra === 'COLLEGE' ? 8 : 55;
  const viralMult =
    category === 'TRICK_SHOT' ? 1.55 : category === 'DANCE' ? 1.4 : category === 'MICD_UP' ? 1.35 : category === 'LOCKER_ROOM' ? 1.15 : 1.05;
  const luck = 0.65 + Math.random() * 1.9;
  const views = Math.max(
    180,
    Math.round((420 + (life.tictacFollowers ?? 0) * 1.4 + life.hype * 26) * viralMult * luck * (safeEra === 'HIGH_SCHOOL' ? 1 : 1.35))
  );
  const likes = Math.max(12, Math.round(views * (0.08 + Math.random() * 0.08)));
  const shares = Math.max(1, Math.round(likes * 0.12));
  const fGain = Math.max(4, Math.round(views * 0.025));

  const soundMap: Record<TicTacCategory, string> = {
    DANCE: '♫ VIRAL SIDELINE SHUFFLE',
    MICD_UP: '♫ ORIGINAL AUDIO - MICD UP',
    TRICK_SHOT: '♫ TRENDING BASS DROP',
    LOCKER_ROOM: '♫ SQUAD HYPE ANTHEM',
    DAY_IN_LIFE: '♫ CHILL MORNING LOFI',
  };
  const pal: Record<TicTacCategory, { bg: string; acc: string }> = {
    DANCE: { bg: '#831843', acc: '#F472B6' },
    MICD_UP: { bg: '#1E3A8A', acc: '#38BDF8' },
    TRICK_SHOT: { bg: '#14532D', acc: '#4ADE80' },
    LOCKER_ROOM: { bg: '#581C87', acc: '#E8C14B' },
    DAY_IN_LIFE: { bg: '#7C2D12', acc: '#FDBA74' },
  };
  const video: TicTacVideo = {
    id: makeId('tt'),
    handle: life.playerHandle,
    authorName: `${next.player.firstName} ${next.player.lastName}`,
    soundTag: soundMap[category],
    caption,
    category,
    views,
    likes,
    shares,
    bgHex: pal[category].bg || team.uniforms?.home?.shirt || '#1E293B',
    accentHex: pal[category].acc,
    isUser: true,
    week: next.week,
    duration: category === 'DAY_IN_LIFE' ? '0:48' : category === 'MICD_UP' ? '0:36' : '0:21',
    followerGain: fGain,
  };
  life.tictacVideos = [video, ...(life.tictacVideos ?? [])].slice(0, 20);
  life.tictacFollowers = (life.tictacFollowers ?? 0) + fGain;
  life.followers += Math.round(fGain * 0.55);
  life.hype = clamp(life.hype + (views >= 25000 * mult ? 12 : 5));
  if (category === 'LOCKER_ROOM') {
    life.teamBond = clamp(life.teamBond + 6);
  }
  next.player.morale = clamp(next.player.morale + 4);
  addRecapDelta(next, { followersDelta: Math.round(fGain * 0.55), moodDelta: 4 });
  return {
    nextSave: next,
    ok: true,
    summary: `TICTAC LIVE! ${formatFollowers(views)} VIEWS · +${formatFollowers(fGain)} TICTAC FOL`,
  };
}

export function toggleLikeTicTac(save: CareerSave, videoId: string): CareerSave {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const v = (life.tictacVideos ?? []).find((x) => x.id === videoId);
  if (!v) return save;
  v.likedByUser = !v.likedByUser;
  v.likes = Math.max(0, v.likes + (v.likedByUser ? 1 : -1));
  return next;
}

export function publishUTubeVideo(
  save: CareerSave,
  category: UTubeCategory,
  rawTitle: string
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const free = getFreeActions(save);
  if (free < 1) return { nextSave: save, ok: false, summary: 'NEED 1 FREE ACTION.' };
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const safeEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const team = getTeamByIdForEra(next.teamId, safeEra, next.selectedState);
  next.weeklyActionPoints = free - 1;

  const title =
    rawTitle.trim().slice(0, 72) ||
    `${category.replace('_', ' ')}: Week ${next.week} w/ ${team.shortName}`;
  const subs = life.utubeSubscribers ?? 0;
  const catMult =
    category === 'HIGHLIGHTS' ? 1.4 : category === 'VLOG' ? 1.3 : category === 'MICD_UP' ? 1.25 : category === 'FILM_ROOM' ? 1.05 : 1.15;
  const views = Math.max(95, Math.round((160 + subs * 1.35 + life.hype * 14) * catMult * (0.7 + Math.random() * 0.9)));
  const watchHours = Math.max(5, Math.round(views * 0.1));
  const subGain = Math.max(6, Math.round(views * 0.055));
  // Monetization strictly earned at 1,000+ subscribers (never gifted automatically)
  const monetized = subs + subGain >= 1000;
  const adRevenue = monetized ? Math.round((views / 1000) * (safeEra === 'NFL' ? 32 : safeEra === 'COLLEGE' ? 18 : 10)) : 0;

  const video: UTubeVideo = {
    id: makeId('yt'),
    title,
    category,
    views,
    watchHours,
    adRevenue,
    likes: Math.max(20, Math.round(views * 0.085)),
    subGain,
    week: next.week,
    duration: category === 'FILM_ROOM' ? '18:24' : category === 'HIGHLIGHTS' ? '06:42' : category === 'VLOG' ? '14:18' : '11:05',
    bgHex: team.uniforms?.home?.shirt || '#991B1B',
    accentHex: '#EF4444',
  };
  life.utubeVideos = [video, ...(life.utubeVideos ?? [])].slice(0, 16);
  life.utubeSubscribers = subs + subGain;
  if (adRevenue > 0) {
    next.player.cash = Math.max(0, next.player.cash + adRevenue);
    life.utubeTotalEarned = (life.utubeTotalEarned ?? 0) + adRevenue;
    life.transactions.unshift({
      id: makeId('tx'),
      week: next.week,
      season: next.seasonNumber,
      label: `UTube: ${title.slice(0, 26)}`,
      amount: adRevenue,
      category: 'NIL',
    });
  }
  if (category === 'FILM_ROOM') {
    next.player.relationships.coach = clamp(next.player.relationships.coach + 5);
  }
  life.hype = clamp(life.hype + 4);
  addRecapDelta(next, { moneyDelta: adRevenue, trustDelta: category === 'FILM_ROOM' ? 5 : 0 });
  return {
    nextSave: next,
    ok: true,
    summary: `UPLOADED! ${formatFollowers(views)} VIEWS · +${formatFollowers(subGain)} SUBS${adRevenue ? ` · +$${adRevenue}` : ''}`,
  };
}

export interface ChemistryBondPerk {
  id: 'COACH' | 'TEAM' | 'FAMILY' | 'DATING' | 'BRAND';
  label: string;
  score: number;
  tier: 'COLD' | 'BUILDING' | 'STRONG' | 'ELITE';
  perkText: string;
  color: string;
}

export function getChemistryBondsSummary(save: CareerSave): ChemistryBondPerk[] {
  const life = ensureLifeState(save);
  const coach = clamp(save.player.relationships.coach ?? 50);
  const team = clamp(life.teamBond ?? 50);
  const family = clamp(life.familyBond ?? 60);
  const dating = clamp(life.datingLevel ?? 0);
  const brand = clamp(Math.round(life.hype * 0.7 + (life.signedNilIds.length * 15)));

  const tierOf = (s: number): ChemistryBondPerk['tier'] =>
    s >= 80 ? 'ELITE' : s >= 60 ? 'STRONG' : s >= 35 ? 'BUILDING' : 'COLD';

  return [
    {
      id: 'COACH',
      label: 'COACH TRUST',
      score: coach,
      tier: tierOf(coach),
      perkText: coach >= 80 ? 'STARTER LOCK · +15% XP GAIN' : coach >= 60 ? 'MORE SNAPS & CALLS' : 'WIN TRUST TO START #1',
      color: '#38BDF8',
    },
    {
      id: 'TEAM',
      label: 'LOCKER ROOM',
      score: team,
      tier: tierOf(team),
      perkText: team >= 80 ? '+TEAM MORALE & CLUTCH SYNC' : team >= 60 ? 'BETTER BLOCKS & ROUTES' : 'HANG OUT W/ SQUAD',
      color: '#4ADE80',
    },
    {
      id: 'FAMILY',
      label: 'FAMILY BOND',
      score: family,
      tier: tierOf(family),
      perkText: family >= 80 ? '+MOOD RECOVERY EVERY WEEK' : family >= 60 ? 'STEADY FOCUS & GPA' : 'CALL HOME TO RECHARGE',
      color: '#FDE68A',
    },
    {
      id: 'DATING',
      label: life.datingPartnerName ? `DATING (${life.datingPartnerName.toUpperCase()})` : 'DATING',
      score: dating,
      tier: tierOf(dating),
      perkText: dating >= 80 ? 'POWER COUPLE · +MOOD & +HYPE' : dating >= 45 ? 'HAPPY BOOST WEEKLY' : 'CHECK DATING APP',
      color: '#F472B6',
    },
    {
      id: 'BRAND',
      label: 'BRAND / HYPE',
      score: brand,
      tier: tierOf(brand),
      perkText: brand >= 80 ? 'VIRAL REACH & MAX NIL $$$' : brand >= 50 ? 'BIGGER AD PAYOUTS' : 'POST ON TICTAC & UTUBE',
      color: '#E8C14B',
    },
  ];
}

/* ============================================================
   PERSISTENT DM / TEXTING THREADS
   ============================================================ */

export interface DmTarget {
  contactId: string;
  contactName: string;
  contactHandle: string;
  role: SocialAccountRole;
  accentColor?: string;
}

export function openOrCreateDmThread(
  save: CareerSave,
  target: DmTarget
): { nextSave: CareerSave; threadId: string } {
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  life.dmThreads = life.dmThreads ?? [];
  const existing = life.dmThreads.find(
    (t) => t.contactHandle.toLowerCase() === target.contactHandle.toLowerCase()
  );
  if (existing) {
    existing.unread = false;
    return { nextSave: next, threadId: existing.id };
  }
  const matchedCand =
    target.role === 'PARTNER'
      ? (life.datingCandidates ?? []).find(
          (c) => c.handle.toLowerCase() === target.contactHandle.toLowerCase()
        )
      : null;
  const openerText =
    target.role === 'COACH'
      ? `Yo ${next.player.firstName}, got a question about this week's game plan?`
      : target.role === 'PARTNER'
        ? matchedCand?.lastMessage || `Hey ${next.player.firstName}, how’s your week going so far?`
        : target.role === 'RIVAL'
          ? `What do you want? Save the talk for kickoff.`
          : target.role === 'BRAND'
            ? `Appreciate you reaching out! Keep growing your clips & reach out when ready for a deal.`
            : target.role === 'REPORTER'
              ? `Always looking for an exclusive angle. What's the headline this week?`
              : `Yo what's good?!`;
  const thread: DmThread = {
    id: makeId('dm'),
    contactId: target.contactId,
    contactName: target.contactName,
    contactHandle: target.contactHandle,
    role: target.role,
    accentColor: target.accentColor ?? '#A855F7',
    unread: false,
    messages: [
      {
        id: makeId('dmm'),
        sender: 'NPC',
        text: openerText,
        ts: Date.now(),
      },
    ],
  };
  life.dmThreads.unshift(thread);
  return { nextSave: next, threadId: thread.id };
}

function generateNpcDmReply(
  role: SocialAccountRole,
  userText: string,
  playerName: string,
  candidate?: DatingCandidate
): string {
  const lower = userText.toLowerCase();
  if (role === 'PARTNER') {
    const interest = candidate?.interests?.[0]?.toLowerCase() ?? 'music';
    const pMeta = candidate?.personality ? PERSONALITY_META[candidate.personality] : null;
    if (lower.includes('day') || lower.includes('how are') || lower.includes('how you') || lower.includes('wyd')) {
      return pMeta
        ? pick(pMeta.replyLines.DAY)
        : pick([
            `Pretty good tbh, just catching my breath. How’d your day go?`,
            `Busy morning but I’m chilling now. You eat yet?`,
            `Honestly way better now. What are you up to after practice?`,
          ]);
    }
    if (lower.includes('date') || lower.includes('dinner') || lower.includes('food') || lower.includes('coffee') || lower.includes('hang') || lower.includes('link')) {
      return pMeta
        ? pick(pMeta.replyLines.HANG)
        : pick([
            `I’m definitely down! Pick a spot and let me know when you’re free.`,
            `Yes please, I’ve been needing to get out of the house all week.`,
          ]);
    }
    if (lower.includes('stress') || lower.includes('tired') || lower.includes('vent') || lower.includes('pressure') || lower.includes('coach') || lower.includes('hard')) {
      return pMeta
        ? pick(pMeta.replyLines.STRESS)
        : pick([
            `You’ve got a lot on your plate, don’t be too hard on yourself. I’m here if you want to vent.`,
            `Honestly respect how locked in you stay. Make sure you actually rest tonight though.`,
          ]);
    }
    if (lower.includes('game') || lower.includes('practice') || lower.includes('win') || lower.includes('play')) {
      return pMeta
        ? pick(pMeta.replyLines.GAME)
        : pick([
            `You’re gonna go crazy out there, just play your game ${playerName}.`,
            `I’ll be watching for sure. Go handle business!`,
          ]);
    }
    if (lower.includes('sorry') || lower.includes('my bad') || lower.includes('busy')) {
      return pick([
        `All good, I know your schedule gets crazy. Appreciate you texting back.`,
        `No stress at all! Just hit me up when you get a free minute.`,
      ]);
    }
    if (lower.includes('good') || lower.includes('miss') || lower.includes('pretty') || lower.includes('cute') || lower.includes('appreciate') || lower.includes('like you')) {
      return pMeta
        ? pick(pMeta.replyLines.COMPLIMENT)
        : pick([
            `Okay that genuinely made me smile. You always know what to say.`,
            `Appreciate you ${playerName}, really glad we started talking like this.`,
          ]);
    }
    return pMeta
      ? pick([...pMeta.replyLines.DEFAULT, `Also I’ve been obsessed with ${interest} all week.`])
      : pick([
          `Haha true, also I’ve been obsessed with ${interest} all week.`,
          `I get that. What’s the move for the rest of the night?`,
        ]);
  }
  if (role === 'COACH') {
    if (lower.includes('rep') || lower.includes('start') || lower.includes('play') || lower.includes('qb')) {
      return `Earn every snap in practice and stay sharp in the film room. I'm watching.`;
    }
    return pick([
      `Good mindset. Keep your head down and execute.`,
      `Love the accountability. Be ready when your number is called.`,
      `Rest up and know your assignments before kickoff.`,
    ]);
  }
  if (role === 'RIVAL') {
    return pick([
      `Big words on a phone screen. See you between the lines.`,
      `Keep talking, we saving screenshots for Friday/Sunday.`,
      `Better back all that up when the whistle blows.`,
    ]);
  }
  if (role === 'BRAND') {
    return pick([
      `Keep dropping consistent clips on Snapgram/TicTac — deals open up as your followers grow.`,
      `Love the hustle! Check the NIL tab to see which campaigns you unlock next.`,
    ]);
  }
  if (role === 'REPORTER') {
    return pick([
      `Good quote, mind if I run that on the feed?`,
      `Stay tuned — fans are definitely talking about your squad this week.`,
    ]);
  }
  return pick([
    `Say less bro, we locked in!`,
    `Appreciate you checking in! Let's get this dub.`,
    `Pull up to film later if you're free.`,
    `That energy right there is why we gonna win.`,
  ]);
}

export function sendDmMessage(
  save: CareerSave,
  threadId: string,
  rawText: string,
  costFree = 0
): { nextSave: CareerSave; ok: boolean; summary: string } {
  const text = rawText.trim().slice(0, 160);
  if (!text) return { nextSave: save, ok: false, summary: 'TYPE A MESSAGE FIRST.' };
  const free = getFreeActions(save);
  if (costFree > free) {
    return { nextSave: save, ok: false, summary: `NEED ${costFree} FREE ACTION.` };
  }
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  life.dmThreads = life.dmThreads ?? [];
  const thread = life.dmThreads.find((t) => t.id === threadId);
  if (!thread) return { nextSave: save, ok: false, summary: 'THREAD NOT FOUND.' };

  if (costFree > 0) next.weeklyActionPoints = free - costFree;

  const userMsg: DmMessage = {
    id: makeId('dmm'),
    sender: 'USER',
    text,
    ts: Date.now(),
  };

  let deltaLabel = '';
  const gainScale = costFree > 0 ? 1 : 0;
  if (thread.role === 'COACH') {
    const d = gainScale ? 6 : 1;
    next.player.relationships.coach = clamp(next.player.relationships.coach + d);
    deltaLabel = `+${d} TRUST`;
  } else if (thread.role === 'PARTNER') {
    const d = gainScale ? 9 : 2;
    const cand = (life.datingCandidates ?? []).find(
      (c) => c.handle.toLowerCase() === thread.contactHandle.toLowerCase()
    );
    if (cand) {
      cand.chemistry = clamp(cand.chemistry + d);
      cand.interest = clamp(cand.interest + d);
      if (cand.stage === 'SINGLE' || !cand.stage) cand.stage = 'TALKING';
      if (cand.isPartner) {
        life.datingLevel = clamp(Math.max(life.datingLevel + d, cand.chemistry));
        life.datingStage = resolveDatingStage(life.datingLevel);
        life.datingStatus = syncLegacyDatingStatus(life.datingStage);
      }
    }
    next.player.morale = clamp(next.player.morale + (gainScale ? 4 : 1));
    deltaLabel = `+${d} CHEM`;
  } else if (thread.role === 'TEAMMATE') {
    const d = gainScale ? 7 : 1;
    life.teamBond = clamp(life.teamBond + d);
    next.player.relationships.teammates = clamp(next.player.relationships.teammates + d);
    deltaLabel = `+${d} TEAM`;
  } else if (thread.role === 'RIVAL') {
    const d = gainScale ? 4 : 1;
    life.hype = clamp(life.hype + d);
    deltaLabel = `+${d} HYPE`;
  } else if (thread.role === 'REPORTER') {
    const d = gainScale ? 3 : 1;
    life.hype = clamp(life.hype + d);
    deltaLabel = `+${d} BUZZ`;
  }

  const acc = life.accounts.find(
    (a) => a.handle.toLowerCase() === thread.contactHandle.toLowerCase()
  );
  if (acc) {
    acc.affinity = clamp(acc.affinity + (thread.role === 'RIVAL' ? -1 : gainScale ? 6 : 1));
  }

  const matchedPartnerCand =
    thread.role === 'PARTNER'
      ? (life.datingCandidates ?? []).find(
          (c) => c.handle.toLowerCase() === thread.contactHandle.toLowerCase()
        )
      : undefined;
  const replyText = generateNpcDmReply(thread.role, text, next.player.firstName, matchedPartnerCand);
  if (matchedPartnerCand) {
    matchedPartnerCand.lastMessage = replyText;
  }

  const npcMsg: DmMessage = {
    id: makeId('dmm'),
    sender: 'NPC',
    text: replyText,
    ts: Date.now() + 1,
    deltaLabel: deltaLabel || undefined,
  };

  thread.messages = [...thread.messages, userMsg, npcMsg].slice(-30);
  // Move active thread to top
  life.dmThreads = [thread, ...life.dmThreads.filter((t) => t.id !== thread.id)];

  return {
    nextSave: next,
    ok: true,
    summary: deltaLabel ? `SENT! ${deltaLabel}` : 'DM SENT!',
  };
}

/* ============================================================
   FREE-FORM TRASH TALK & POST-GAME PRESSERS
   ============================================================ */

export type QuoteTone = 'HUMBLE' | 'CONFIDENT' | 'TRASH_TALK' | 'CALL_OUT' | 'FUNNY';

export function analyzeQuoteTone(text: string, forcedTone?: QuoteTone): {
  tone: QuoteTone;
  spice: number; // 0..100
  mentionsRefs: boolean;
  mentionsCoach: boolean;
} {
  const lower = text.toLowerCase();
  const mentionsRefs = /\b(ref|refs|referee|flag|flags|rigged|whistle|call|calls|blind)\b/.test(lower);
  const mentionsCoach = /\b(coach|playbook|bench|snap|snaps|scheme|playcall|oc|dc|staff)\b/.test(lower);
  const isAllCaps = text.length >= 6 && text === text.toUpperCase() && /[A-Z]/.test(text);
  const bangs = (text.match(/!/g) ?? []).length;

  let tone: QuoteTone = forcedTone ?? 'CONFIDENT';
  if (!forcedTone) {
    if (mentionsRefs || mentionsCoach || /\b(terrible|trash coach|bad call|unfair|excuse|robbed)\b/.test(lower)) {
      tone = 'CALL_OUT';
    } else if (/\b(cook|smoke|wash|mid|soft|bum|fraud|easy|clown|receipts|light work|own|owned|lock|clamped|belt|toast|scrub|cry|cope)\b/.test(lower)) {
      tone = 'TRASH_TALK';
    } else if (/\b(god|bless|team|brothers|squad|credit|work|film|respect|humble|grateful|shoutout|owe|coach|defense|oline)\b/.test(lower)) {
      tone = 'HUMBLE';
    } else if (/\b(lol|lmao|haha|joke|meme|taco|pizza|sleep|nap|ez|bruh|wild)\b/.test(lower)) {
      tone = 'FUNNY';
    }
  }

  let spice =
    tone === 'CALL_OUT' ? 86 : tone === 'TRASH_TALK' ? 78 : tone === 'FUNNY' ? 62 : tone === 'CONFIDENT' ? 56 : 36;
  if (isAllCaps) spice += 12;
  spice += Math.min(10, bangs * 4);
  if (text.includes('#')) spice += 6;
  return { tone, spice: clamp(spice, 20, 100), mentionsRefs, mentionsCoach };
}

export function sendTrashTalk(
  save: CareerSave,
  params: {
    targetName: string;
    targetHandle: string;
    targetRole: SocialAccountRole;
    message: string;
    costFree?: number;
  }
): { nextSave: CareerSave; ok: boolean; summary: string; clapback: string } {
  const text = params.message.trim().slice(0, 180);
  if (!text) {
    return { nextSave: save, ok: false, summary: 'SAY SOMETHING FIRST!', clapback: '' };
  }
  const costFree = Math.max(0, params.costFree ?? 0);
  const free = getFreeActions(save);
  if (costFree > free) {
    return { nextSave: save, ok: false, summary: `NEED ${costFree} FREE ACTION.`, clapback: '' };
  }

  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const safeEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const team = getTeamByIdForEra(next.teamId, safeEra, next.selectedState);
  if (costFree > 0) next.weeklyActionPoints = free - costFree;

  const { tone, spice, mentionsRefs, mentionsCoach } = analyzeQuoteTone(text);
  const evalRes = evaluateTrashTalk(text, { era: safeEra, context: 'SOCIAL' });
  const streakShield = life.winStreak >= 2 ? 3 : 0;
  const reachMult = costFree > 0 ? 1.55 : 1.0;

  const baseFol = Math.max(4, Math.round((life.followers * 0.06 + (safeEra === 'NFL' ? 45 : safeEra === 'COLLEGE' ? 18 : 8)) * (spice / 58) * reachMult));
  const likes = Math.max(6, Math.round(baseFol * (2.6 + Math.random() * 1.8)));
  const shares = Math.max(1, Math.round(likes * (spice >= 75 ? 0.28 : 0.14)));

  let coachD = 0;
  let teamD = 0;
  let moodD = 0;
  let hypeD = 0;
  let fineApplied = 0;
  if (evalRes.tier === 'EXTREME_EJECTION' || evalRes.tier === 'SEVERE_TOXIC') {
    coachD = evalRes.coachDelta;
    teamD = evalRes.teamBondDelta;
    moodD = evalRes.moraleDelta;
    hypeD = evalRes.hypeDelta;
    fineApplied = evalRes.fineAmount;
  } else if (evalRes.tier === 'REF_ABUSE') {
    coachD = evalRes.coachDelta;
    teamD = evalRes.teamBondDelta;
    moodD = evalRes.moraleDelta;
    hypeD = evalRes.hypeDelta;
    fineApplied = evalRes.fineAmount;
  } else if (evalRes.tier === 'POSITIVE_HYPE') {
    coachD = evalRes.coachDelta;
    teamD = evalRes.teamBondDelta;
    moodD = evalRes.moraleDelta;
    hypeD = evalRes.hypeDelta;
  } else if (tone === 'CALL_OUT') {
    coachD = mentionsCoach || mentionsRefs ? -7 + streakShield : -4 + streakShield;
    teamD = mentionsCoach ? -3 : 2;
    moodD = 3;
    hypeD = 12;
  } else if (tone === 'TRASH_TALK') {
    coachD = -3 + streakShield;
    teamD = 3;
    moodD = 5;
    hypeD = 11;
  } else if (tone === 'HUMBLE') {
    coachD = 4;
    teamD = 4;
    moodD = 2;
    hypeD = 4;
  } else if (tone === 'FUNNY') {
    coachD = 0;
    teamD = 3;
    moodD = 7;
    hypeD = 8;
  } else {
    coachD = 1;
    teamD = 2;
    moodD = 4;
    hypeD = 7;
  }
  if (fineApplied > 0) {
    next.player.cash = Math.max(0, (Number(next.player.cash) || 0) - fineApplied);
  }

  const clapback =
    params.targetRole === 'RIVAL'
      ? pick([
          `Screenshot saved. See you on the field #${next.player.jersey}.`,
          `Cute post. Hope you keep that energy after kickoff.`,
          `Bro typing essays before game day... bold move.`,
        ])
      : params.targetRole === 'COACH'
        ? `Watch what you post publicly. Come talk to me in the film room.`
        : params.targetRole === 'REPORTER'
          ? `Running this quote live on the timeline right now.`
          : mentionsRefs
            ? `League office definitely saw that post...`
            : pick([
                `Timeline is going CRAZY over this!!`,
                `Oh he standing on business this week!`,
                `Receipts locked in!!`,
              ]);

  const post: SnapgramPost = {
    id: makeId('post'),
    authorHandle: life.playerHandle,
    authorName: `${next.player.firstName} ${next.player.lastName}`,
    authorRole: 'PLAYER',
    verified: safeEra === 'NFL' || life.followers >= 10000,
    avatarColor: team.uniforms?.home?.shirt || '#991B1B',
    category: tone === 'HUMBLE' ? 'GAME_DAY' : 'DRAMA',
    caption: `@${params.targetHandle.replace(/^@/, '')} ${text}`,
    week: next.week,
    season: next.seasonNumber,
    era: safeEra,
    createdAt: Date.now(),
    likes,
    commentsCount: 2,
    shares,
    viralScore: clamp(spice + (costFree > 0 ? 8 : 0), 35, 99),
    engagementRate: Number(Math.min(28, Math.max(4.5, (likes / Math.max(50, life.followers)) * 100)).toFixed(1)),
    algoTag: spice >= 80 ? 'VIRAL' : 'HOT',
    isUserPost: true,
    mediaBg: tone === 'CALL_OUT' || tone === 'TRASH_TALK' ? '#7F1D1D' : '#1E293B',
    mediaAccent: tone === 'HUMBLE' ? '#4ADE80' : '#E8C14B',
    mediaLabel: tone === 'CALL_OUT' ? 'MIC DROP' : tone === 'TRASH_TALK' ? 'TRASH TALK' : tone === 'FUNNY' ? 'VIRAL MEME' : 'LOCKED IN',
    comments: [
      {
        id: makeId('cmt'),
        handle: params.targetHandle,
        displayName: params.targetName,
        role: params.targetRole,
        text: clapback,
        likes: Math.max(2, Math.round(likes * 0.14)),
        isPositive: tone === 'HUMBLE',
      },
      {
        id: makeId('cmt'),
        handle: life.accounts.find((a) => a.role === 'TEAMMATE')?.handle ?? '@lockerroom',
        displayName: 'Locker Room',
        role: 'TEAMMATE',
        text: tone === 'TRASH_TALK' || tone === 'CALL_OUT' ? 'OHHH HE TALKING!!' : 'Respect!!',
        likes: Math.max(2, Math.round(likes * 0.09)),
        isPositive: true,
      },
    ],
    followerGain: baseFol,
  };

  life.posts.unshift(post);
  if (life.posts.length > 35) life.posts = life.posts.slice(0, 35);
  life.followers += baseFol;
  life.hype = clamp(life.hype + hypeD);
  life.teamBond = clamp(life.teamBond + teamD);
  next.player.morale = clamp(next.player.morale + moodD);
  next.player.relationships.coach = clamp(next.player.relationships.coach + coachD);
  next.player.relationships.fans = clamp(
    next.player.relationships.fans + (evalRes.tier === 'EXTREME_EJECTION' ? evalRes.fansDelta : evalRes.tier === 'POSITIVE_HYPE' ? evalRes.fansDelta : spice >= 70 ? 4 : 2)
  );
  const meAcc = life.accounts.find((a) => a.id === 'acc_me');
  if (meAcc) meAcc.followers = life.followers;

  // Also log to DmThread so back-and-forth trash talk persists
  life.dmThreads = life.dmThreads ?? [];
  const existingThread = life.dmThreads.find(
    (t) => t.contactHandle.toLowerCase() === params.targetHandle.toLowerCase()
  );
  if (existingThread) {
    existingThread.messages.push(
      { id: makeId('dmm'), sender: 'USER', text, ts: Date.now() },
      { id: makeId('dmm'), sender: 'NPC', text: clapback, ts: Date.now() + 1, deltaLabel: `+${baseFol} FOL` }
    );
  } else {
    life.dmThreads.unshift({
      id: makeId('dm'),
      contactId: params.targetHandle,
      contactName: params.targetName,
      contactHandle: params.targetHandle,
      role: params.targetRole,
      accentColor: '#EF4444',
      unread: false,
      messages: [
        { id: makeId('dmm'), sender: 'USER', text, ts: Date.now() },
        { id: makeId('dmm'), sender: 'NPC', text: clapback, ts: Date.now() + 1, deltaLabel: `+${baseFol} FOL` },
      ],
    });
  }

  next.newsFeed = next.newsFeed ?? [];
  next.newsFeed.unshift({
    id: makeId('news'),
    week: next.week,
    headline:
      tone === 'TRASH_TALK' || tone === 'CALL_OUT'
        ? `${next.player.lastName.toUpperCase()} CALLS OUT ${params.targetName.toUpperCase()}!`
        : `${next.player.lastName.toUpperCase()} ADDRESSES ${params.targetName.toUpperCase()}`,
    body: `"${text}" — ${params.targetName} fired back: "${clapback}"`,
  });
  if (next.newsFeed.length > 30) next.newsFeed = next.newsFeed.slice(0, 30);

  addRecapDelta(next, { followersDelta: baseFol, moodDelta: moodD, trustDelta: coachD });

  const fineTxt = fineApplied > 0 ? ` · FINED ${formatFineCurrency(fineApplied, safeEra)}` : '';
  const tierTxt =
    evalRes.tier === 'EXTREME_EJECTION'
      ? 'FLAGRANT CONDUCT'
      : evalRes.tier === 'SEVERE_TOXIC'
        ? 'LEAGUE WARNING'
        : evalRes.tier === 'POSITIVE_HYPE'
          ? 'TEAM BOOST'
          : tone.replace('_', ' ');
  return {
    nextSave: next,
    ok: true,
    clapback,
    summary: `POSTED ${tierTxt}! +${baseFol} FOL · ${coachD >= 0 ? `+${coachD}` : coachD} TRUST · ${hypeD >= 0 ? `+${hypeD}` : hypeD} HYPE${fineTxt}`,
  };
}

export interface PresserOutcome {
  headline: string;
  reporterFollowUp: string;
  viralScore: number;
  followersDelta: number;
  trustDelta: number;
  teamDelta: number;
  moodDelta: number;
  tone: QuoteTone;
}

export function submitPostGamePresser(
  save: CareerSave,
  params: {
    won: boolean;
    myScore: number;
    oppScore: number;
    oppName: string;
    question: string;
    quote: string;
    forcedTone?: QuoteTone;
    wasEjected?: boolean;
  }
): { nextSave: CareerSave; outcome: PresserOutcome } {
  const quote = params.quote.trim().slice(0, 220) || (params.won ? 'All glory to the squad, onto the next one.' : 'We gotta execute better. Back to work.');
  const next: CareerSave = JSON.parse(JSON.stringify(save));
  const life = ensureLifeState(next);
  next.life = life;
  const safeEra = next.era === 'RETIRED' ? 'NFL' : next.era;
  const team = getTeamByIdForEra(next.teamId, safeEra, next.selectedState);

  const { tone, spice, mentionsRefs, mentionsCoach } = analyzeQuoteTone(quote, params.forcedTone);
  const eraScale = safeEra === 'HIGH_SCHOOL' ? 1 : safeEra === 'COLLEGE' ? 3 : 12;
  const winBoost = params.won ? 1.3 : 1.0;

  let trustDelta = 0;
  let teamDelta = 0;
  let moodDelta = 0;
  let hypeDelta = 0;

  if (tone === 'HUMBLE') {
    trustDelta = 6;
    teamDelta = 6;
    moodDelta = 3;
    hypeDelta = 4;
  } else if (tone === 'CONFIDENT') {
    trustDelta = params.won ? 3 : 1;
    teamDelta = 3;
    moodDelta = 5;
    hypeDelta = 7;
  } else if (tone === 'TRASH_TALK') {
    trustDelta = params.won ? -1 : -5;
    teamDelta = params.won ? 5 : -2;
    moodDelta = 6;
    hypeDelta = 13;
  } else if (tone === 'CALL_OUT') {
    trustDelta = mentionsCoach ? -9 : mentionsRefs ? -6 : -4;
    teamDelta = mentionsCoach ? -3 : 2;
    moodDelta = 2;
    hypeDelta = 15;
  } else {
    trustDelta = 1;
    teamDelta = 4;
    moodDelta = 8;
    hypeDelta = 9;
  }

  const isCoach = next.careerMode === 'COACH';
  const wasEjected = Boolean(params.wasEjected);
  const speakerPrefix = isCoach ? `COACH ${next.player.lastName.toUpperCase()}` : next.player.lastName.toUpperCase();
  const bossTitle = safeEra === 'NFL' ? 'OWNER' : 'AD';

  if (wasEjected) {
    if (tone === 'HUMBLE') {
      // Owning up softens the locker room blow
      trustDelta = Math.max(-2, trustDelta - 2);
      teamDelta = Math.max(-1, teamDelta - 1);
      hypeDelta += 6;
    } else if (tone === 'CALL_OUT' || tone === 'TRASH_TALK') {
      // Doubling down after an ejection fractures locker room trust & draws extra heat
      trustDelta -= 10;
      teamDelta -= 8;
      moodDelta -= 4;
      hypeDelta += 14;
    } else {
      trustDelta -= 5;
      teamDelta -= 4;
      hypeDelta += 8;
    }
  }

  const followersDelta = Math.max(
    5,
    Math.round((12 + spice * 0.65 + (wasEjected ? 18 : 0)) * eraScale * winBoost * (0.85 + Math.random() * 0.35))
  );
  const viralScore = clamp(Math.round(spice + (params.won ? 6 : 2) + (wasEjected ? 14 : 0)), 30, 99);
  const headline = wasEjected
    ? tone === 'HUMBLE'
      ? `${speakerPrefix} APOLOGIZES TO TEAM AFTER EJECTION`
      : tone === 'CALL_OUT' || tone === 'TRASH_TALK'
        ? `${speakerPrefix} DOUBLES DOWN AFTER EJECTION — LOCKER ROOM DIVIDED!`
        : `${speakerPrefix} ADDRESSES EJECTION AT POSTGAME PODIUM`
    : tone === 'CALL_OUT' && mentionsRefs
      ? `${speakerPrefix} RIPS OFFICIATING AFTER ${params.won ? 'WIN' : 'LOSS'}`
      : tone === 'CALL_OUT' && mentionsCoach
        ? isCoach
          ? `${speakerPrefix} CALLS OUT TEAM EXECUTION AT PODIUM`
          : `${speakerPrefix} QUESTIONS PLAYCALLING IN POSTGAME MIC`
        : tone === 'TRASH_TALK'
          ? `${speakerPrefix} SOUNDS OFF ON ${params.oppName.toUpperCase()}!`
          : tone === 'FUNNY'
            ? `${speakerPrefix} GOES VIRAL WITH HILARIOUS PRESSER`
            : tone === 'HUMBLE'
              ? isCoach
                ? `${speakerPrefix} PRAISES LOCKER ROOM AFTER ${team.shortName} ${params.won ? 'WIN' : 'BATTLE'}`
                : `${speakerPrefix} CREDITS TEAMMATES AFTER ${team.shortName} ${params.won ? 'WIN' : 'BATTLE'}`
              : `${speakerPrefix} LOCKED IN: "${quote.slice(0, 38).toUpperCase()}"`;

  const reporterFollowUp = wasEjected
    ? tone === 'HUMBLE'
      ? `Accountability helped calm the locker room after leaving the team shorthanded, though coaches expect cleaner composure next week.`
      : tone === 'CALL_OUT' || tone === 'TRASH_TALK'
        ? `Deflecting after getting tossed didn't land well — teammates and the ${bossTitle} are frustrated with the distraction.`
        : `Getting tossed hurt team chemistry tonight. All eyes are on how ${team.shortName} responds in practice.`
    : tone === 'CALL_OUT'
      ? isCoach
        ? `The ${bossTitle} is definitely watching that clip — boosters and beat writers are buzzing.`
        : `The press room just went quiet... that clip is already trending nationwide.`
      : tone === 'TRASH_TALK'
        ? `Whew — ${params.oppName}'s locker room is definitely replaying that clip.`
        : tone === 'FUNNY'
          ? `Reporters are laughing and clipping that soundbite for every highlight feed.`
          : tone === 'HUMBLE'
            ? isCoach
              ? `Boosters, players, and the ${bossTitle} respect that steady leadership at the podium.`
              : `Coaches and teammates always love hearing that at the podium.`
            : `Strong soundbite. Fans are buzzing heading into next week.`;

  const rep = life.accounts.find((a) => a.role === 'REPORTER');
  life.posts.unshift({
    id: makeId('post'),
    authorHandle: rep?.handle ?? '@varsitywire',
    authorName: rep?.displayName ?? 'Varsity Wire',
    authorRole: 'REPORTER',
    verified: true,
    avatarColor: '#1E293B',
    category: tone === 'HUMBLE' ? 'GAME_DAY' : 'DRAMA',
    caption: `POSTGAME MIC — ${isCoach ? 'Coach ' : ''}${next.player.firstName} ${next.player.lastName}: "${quote}"`,
    week: next.week,
    season: next.seasonNumber,
    era: safeEra,
    createdAt: Date.now(),
    likes: Math.max(12, followersDelta * 3),
    commentsCount: 2,
    shares: Math.max(2, Math.round(followersDelta * 0.65)),
    viralScore,
    engagementRate: Number(Math.min(29, Math.max(5.5, 6 + viralScore * 0.14)).toFixed(1)),
    algoTag: viralScore >= 78 ? 'VIRAL' : 'TRENDING',
    mediaBg: tone === 'CALL_OUT' || tone === 'TRASH_TALK' ? '#7F1D1D' : '#0F172A',
    mediaAccent: '#E8C14B',
    mediaLabel: isCoach ? 'COACH PRESSER' : 'POSTGAME PRESSER',
    isVideo: true,
    videoDuration: '0:46',
    videoSoundTag: '♫ LIVE PODIUM AUDIO',
    comments: [
      {
        id: makeId('cmt'),
        handle: '@gamedayfans',
        displayName: 'Gameday Fans',
        role: 'FAN',
        text: tone === 'TRASH_TALK' || tone === 'CALL_OUT' ? 'TALK TO EM!!' : tone === 'FUNNY' ? 'Coach is comedy gold lol' : 'Pure leadership.',
        likes: Math.max(3, Math.round(followersDelta * 0.4)),
        isPositive: tone !== 'CALL_OUT',
      },
      {
        id: makeId('cmt'),
        handle: life.accounts.find((a) => a.role === 'TEAMMATE')?.handle ?? '@teammate',
        displayName: 'Teammate',
        role: 'TEAMMATE',
        text: tone === 'HUMBLE' ? 'Ready to run through a wall for coach.' : 'Clip of the week!!',
        likes: Math.max(2, Math.round(followersDelta * 0.25)),
        isPositive: true,
      },
    ],
    followerGain: followersDelta,
  });
  if (life.posts.length > 35) life.posts = life.posts.slice(0, 35);

  life.followers += followersDelta;
  life.hype = clamp(life.hype + hypeDelta);
  life.teamBond = clamp(life.teamBond + teamDelta);
  next.player.morale = clamp(next.player.morale + moodDelta);
  next.player.relationships.coach = clamp(next.player.relationships.coach + trustDelta);
  if (isCoach) {
    const prevSec = Math.max(5, Math.min(100, Number(next.coachSecurity ?? 78) || 78));
    next.coachSecurityPrev = prevSec;
    next.coachSecurity = Math.max(5, Math.min(100, prevSec + trustDelta));
  }
  const meAcc = life.accounts.find((a) => a.id === 'acc_me');
  if (meAcc) meAcc.followers = life.followers;

  next.newsFeed = next.newsFeed ?? [];
  next.newsFeed.unshift({
    id: makeId('news'),
    week: next.week,
    headline,
    body: `Asked "${params.question}", ${next.player.firstName} ${next.player.lastName} said: "${quote}"`,
  });
  if (next.newsFeed.length > 30) next.newsFeed = next.newsFeed.slice(0, 30);

  addRecapDelta(next, {
    followersDelta,
    trustDelta,
    moodDelta,
    note: headline,
  });

  return {
    nextSave: next,
    outcome: {
      headline,
      reporterFollowUp,
      viralScore,
      followersDelta,
      trustDelta,
      teamDelta,
      moodDelta,
      tone,
    },
  };
}



