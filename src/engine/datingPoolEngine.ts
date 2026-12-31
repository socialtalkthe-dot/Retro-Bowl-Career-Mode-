import {
  CareerSave,
  DatingCandidate,
  DatingLook,
  DatingPersonality,
} from '../types/career';

export const DATING_POOL_SIZE = 1050; // 42 first names × 25 last names

export const PERSONALITY_META: Record<
  DatingPersonality,
  {
    label: string;
    short: string;
    color: string;
    perkHint: string;
    bios: string[];
    openers: string[];
    replyLines: Record<'DAY' | 'HANG' | 'STRESS' | 'GAME' | 'COMPLIMENT' | 'DEFAULT', string[]>;
  }
> = {
  CHILL: {
    label: 'CHILL & GROUNDED',
    short: 'CHILL',
    color: '#38BDF8',
    perkHint: '+COND RECOVERY & +MOOD',
    bios: [
      'Low drama, late-night drives, and iced coffee after long days.',
      'Good playlists, comfy hoodies, and easy conversations.',
      'Just looking for someone real who doesn’t take life too seriously.',
    ],
    openers: [
      'Hope practice wasn’t too brutal today.',
      'What’s the chillest move for tonight?',
      'Finally off my feet — how’s your week going?',
    ],
    replyLines: {
      DAY: ['Honestly just vibing and taking it slow today. How about you?'],
      HANG: ['Yeah I’m down for something easy, tacos or a walk works for me.'],
      STRESS: ['Take a breath man, don’t let everybody else’s noise stress you out.'],
      GAME: ['Stay loose out there, you play best when you’re just having fun.'],
      COMPLIMENT: ['Appreciate that fr, you’re super easy to talk to too.'],
      DEFAULT: ['Haha fair enough, I feel that.', 'Always down to just unwind and chat.'],
    },
  },
  AMBITIOUS: {
    label: 'AMBITIOUS',
    short: 'DRIVEN',
    color: '#E8C14B',
    perkHint: '+GPA / +COACH TRUST',
    bios: [
      'Planner always full, big goals ahead, loves matching energy with driven people.',
      'Building something real while still making time for the right person.',
      'Early mornings, big dreams, zero excuses.',
    ],
    openers: [
      'What are you trying to prove this week?',
      'Just knocked out my study list — tell me about your grind.',
      'Respect the work ethic, don’t forget to celebrate small wins.',
    ],
    replyLines: {
      DAY: ['Productive day, checked almost everything off. You locking in too?'],
      HANG: ['I can carve out an hour after 6 — coffee and catch up?'],
      STRESS: ['Pressure is a privilege, remember why you started. You got this.'],
      GAME: ['Go execute the game plan. I’ll be watching the box score.'],
      COMPLIMENT: ['Means a lot coming from someone who puts in real work too.'],
      DEFAULT: ['Love that mindset.', 'Big things ahead if you stay consistent.'],
    },
  },
  HUMOROUS: {
    label: 'FUNNY & WITTY',
    short: 'FUNNY',
    color: '#FB923C',
    perkHint: '+BIG MOOD & +TEAM VIBE',
    bios: [
      'Fluent in sarcasm, meme replies, and making fun of bad halftime interviews.',
      'Will roast your shoe game and still bring you snacks.',
      'Professional overthinker with elite reaction timing.',
    ],
    openers: [
      'Serious question: is a hot dog a sandwich or are we fighting?',
      'That last post was kinda fire… I’ll give you a 8.5/10.',
      'Tell me something funny that happened at practice today.',
    ],
    replyLines: {
      DAY: ['Survived another day without tripping in public, so 10/10.'],
      HANG: ['Only if you’re ready to lose at mini golf / arcade games.'],
      STRESS: ['Coach yelling again or did someone miss a block? Tell me everything lol'],
      GAME: ['If you score, throw up something ridiculous so I know it was for me.'],
      COMPLIMENT: ['Okay smooth talker, screenshot saved for evidence.'],
      DEFAULT: ['Stoppp I’m actually laughing out loud.', 'You’re dangerously good at banter ngl.'],
    },
  },
  SHY_SWEET: {
    label: 'SHY & SWEET',
    short: 'SWEET',
    color: '#F472B6',
    perkHint: '+MOOD & +LOYALTY',
    bios: [
      'A little quiet at first, super loyal once we click.',
      'Loves cozy cafes, handwritten notes, and actually listening.',
      'Small circle, warm heart, big fan of honest talks.',
    ],
    openers: [
      'Hey! Sorry if this is random, hope your day is going okay.',
      'I’m kinda shy over text at first, thanks for being nice.',
      'Just wanted to say good luck this week!',
    ],
    replyLines: {
      DAY: ['It’s been quiet and nice! I’m glad you texted though.'],
      HANG: ['I’d really like that… maybe somewhere calm where we can actually talk?'],
      STRESS: ['I’m sorry it’s been heavy lately. I’m always here if you want to talk.'],
      GAME: ['I’ll definitely be cheering for you, just don’t get hurt okay?'],
      COMPLIMENT: ['You’re making me blush right now tbh, thank you.'],
      DEFAULT: ['You’re really thoughtful, you know that?', 'Always makes my day hearing from you.'],
    },
  },
  ADVENTUROUS: {
    label: 'ADVENTUROUS',
    short: 'WILD',
    color: '#4ADE80',
    perkHint: '+COND & +MOOD BOOST',
    bios: [
      'Always chasing sunsets, new food spots, and spontaneous road trips.',
      'If there’s a trail, beach, or late-night rooftop view, I’m already there.',
      'Boredom is my biggest enemy. Take me somewhere new.',
    ],
    openers: [
      'Quick: mountains, beach, or big city night drive?',
      'Found a crazy good hidden food spot we have to try.',
      'Are you actually spontaneous or just on game day?',
    ],
    replyLines: {
      DAY: ['Been running around nonstop all day, still got energy left though!'],
      HANG: ['Yes!! Skip the boring stuff and let’s go explore somewhere new.'],
      STRESS: ['Let’s get outside and clear your head, fresh air fixes everything.'],
      GAME: ['Play fearless out there. Full send only!'],
      COMPLIMENT: ['Okay you’re passing the vibe check with flying colors.'],
      DEFAULT: ['Say less, let’s make a memory this weekend.', 'Life’s too short to sit home all week.'],
    },
  },
  COMPETITIVE: {
    label: 'COMPETITIVE',
    short: 'COMP',
    color: '#EF4444',
    perkHint: '+CLUTCH & +TRUST',
    bios: [
      'Hates losing more than she likes winning. Bring your A-game.',
      'Former team captain energy — loves friendly trash talk and real grit.',
      'If you can’t handle a little banter, keep scrolling.',
    ],
    openers: [
      'Tell me you’re not dropping any balls this week.',
      'Pretty sure I’d beat you in a 40-yard dash… just saying.',
      'Big game energy only. Ready to put up numbers?',
    ],
    replyLines: {
      DAY: ['Crushed my workout and still beat everyone at trivia. Light work.'],
      HANG: ['Only if we play something competitive — winner picks dinner.'],
      STRESS: ['Shake it off and lock back in. Great players answer back.'],
      GAME: ['Go dominate. Leave zero doubt when the clock hits zero.'],
      COMPLIMENT: ['Alright alright, I’ll let you have that one. Respect.'],
      DEFAULT: ['I like the fire. Don’t let up now.', 'Now THAT’S the mentality I respect.'],
    },
  },
  CREATIVE: {
    label: 'CREATIVE & ARTSY',
    short: 'ARTSY',
    color: '#A855F7',
    perkHint: '+MOOD & +HYPE',
    bios: [
      'Film cameras, indie playlists, thrifted jackets, and midnight sketches.',
      'Notices the little details everyone else walks right past.',
      'Always making something — songs, edits, paintings, or memories.',
    ],
    openers: [
      'Send me one song you’ve had on repeat all week.',
      'Your team colors actually look insane in golden hour lighting.',
      'Working on a new playlist — what’s your pregame vibe?',
    ],
    replyLines: {
      DAY: ['Headphones on all day editing and sketching. Lost track of time tbh.'],
      HANG: ['Let’s hit a thrift spot or grab coffee and listen to vinyls.'],
      STRESS: ['Put on a good album and unplug for an hour, it helps reset everything.'],
      GAME: ['Go put on a show worthy of a highlight tape.'],
      COMPLIMENT: ['You actually notice the cool stuff, I really like that.'],
      DEFAULT: ['That’s honestly such a vibe.', 'I’ll add a track for you to my playlist.'],
    },
  },
  LOYAL: {
    label: 'LOYAL & REAL',
    short: 'LOYAL',
    color: '#F59E0B',
    perkHint: '+FAMILY & +TEAM BOND',
    bios: [
      'Family-first, fiercely loyal, shows up in the wins AND the losses.',
      'Not here for games or clout — just genuine connection.',
      'If you’re in my corner, I’m riding for you every single week.',
    ],
    openers: [
      'Win or lose, I’m glad you stay grounded through all the noise.',
      'Hope you’ve been getting home to check in with your people too.',
      'Real ones are hard to find around here, respect.',
    ],
    replyLines: {
      DAY: ['Just spending time with family and taking care of home stuff.'],
      HANG: ['Count me in. Quality time beats loud parties every time.'],
      STRESS: ['You never have to carry it alone. I’ve got your back, always.'],
      GAME: ['No matter what the scoreboard says, I’m proud of the effort.'],
      COMPLIMENT: ['That genuinely means a lot. Loyalty means everything to me.'],
      DEFAULT: ['You’re solid, never change that.', 'Always in your corner.'],
    },
  },
  SOCIAL_BUTTERFLY: {
    label: 'SOCIAL & TRENDY',
    short: 'SOCIAL',
    color: '#EC4899',
    perkHint: '+FOLLOWERS & +HYPE',
    bios: [
      'Knows everyone in town, always first to the postgame spots & events.',
      'Fit checks, TicTac trends, and hyping up my friends’ big wins.',
      'If your highlights go viral, I probably already saw it.',
    ],
    openers: [
      'Everyone on my feed was talking about you today!!',
      'What’s the move after Friday/Sunday’s game?',
      'Wait your pregame fit was actually tough ngl.',
    ],
    replyLines: {
      DAY: ['Nonstop running around meeting friends and filming clips!'],
      HANG: ['Let’s hit that new spot downtown — everyone’s been posting it.'],
      STRESS: ['Block out the haters online, they just mad they aren’t you.'],
      GAME: ['Show out for the cameras!! I’ll tag you if it goes crazy.'],
      COMPLIMENT: ['Stoppp you’re gonna make my followers jealous lol.'],
      DEFAULT: ['The whole group chat already approves tbh.', 'We gotta get a fire pic sometime!'],
    },
  },
  NERDY: {
    label: 'NERDY & SHARP',
    short: 'NERDY',
    color: '#22D3EE',
    perkHint: '+GPA & +FOOTBALL IQ',
    bios: [
      'Anime, RPGs, late-night deep dives, and somehow knows your team’s EPA.',
      'Will help you study and then destroy you in Mario Kart.',
      'Quietly hilarious, obsessed with trivia and sci-fi movies.',
    ],
    openers: [
      'Important question: do you actually watch film or just wing it?',
      'Tell me your top 3 video games or shows right now.',
      'Finally beat that boss level I’ve been stuck on all week.',
    ],
    replyLines: {
      DAY: ['Read three chapters, played some games, avoided sunlight — peak day.'],
      HANG: ['Ramen and a movie marathon? Say the word.'],
      STRESS: ['Take a quick side-quest break from football. Your brain needs RAM back.'],
      GAME: ['Play smart — read the coverage like it’s a puzzle!'],
      COMPLIMENT: ['Whoa, critical hit. My social meter just jumped +15.'],
      DEFAULT: ['Okay you’re officially a nerd too and I love it.', 'Send me your watchlist!'],
    },
  },
  DIRECT: {
    label: 'DIRECT & HONEST',
    short: 'DIRECT',
    color: '#94A3B8',
    perkHint: '+COACH TRUST & +RESPECT',
    bios: [
      'No mixed signals, no passive-aggressive texts. Say what you mean.',
      'Respects confidence, accountability, and follow-through.',
      'Keep it 100 with me and we’ll never have an issue.',
    ],
    openers: [
      'I’ll be straight up — I like your vibe. Let’s actually talk.',
      'No small talk trap: what actually matters to you this season?',
      'Tell me straight: are you all hype or the real deal?',
    ],
    replyLines: {
      DAY: ['Good. Got my stuff handled. What about you?'],
      HANG: ['I’m in. Pick a time and don’t flake.'],
      STRESS: ['Fix what you can control, drop the rest. Simple as that.'],
      GAME: ['Own your mistakes and finish strong. Respect.'],
      COMPLIMENT: ['Appreciate you saying it directly. Feeling’s mutual.'],
      DEFAULT: ['Fair point, I respect the honesty.', 'Keep it real with me like that.'],
    },
  },
  NURTURING: {
    label: 'WARM & CARING',
    short: 'CARING',
    color: '#34D399',
    perkHint: '+BIG COND RECOVERY',
    bios: [
      'The friend who reminds you to drink water, stretch, and actually sleep.',
      'Loves cooking real meals, checking in, and taking care of her people.',
      'Big heart, calm voice, always rooting for your health first.',
    ],
    openers: [
      'Tell me honestly — did you drink water and eat real food today?',
      'Hope your body’s holding up okay this week!',
      'Don’t skip stretching after practice, I’m checking up on you.',
    ],
    replyLines: {
      DAY: ['Pretty good! Just made dinner and finally sitting down to relax.'],
      HANG: ['Come over, I’ll cook something warm and you can put your feet up.'],
      STRESS: ['You’ve been pushing so hard. Promise me you’ll get real rest tonight.'],
      GAME: ['Stay healthy out there and take care of yourself after the whistle!'],
      COMPLIMENT: ['Aww you’re so sweet, I just like seeing you doing well.'],
      DEFAULT: ['Take care of yourself tonight okay?', 'Always glad to check in on you.'],
    },
  },
};

const FIRST_NAMES = [
  'Maya', 'Chloe', 'Elena', 'Talia', 'Zoe', 'Nadia', 'Lauren', 'Sofia', 'Ava', 'Mia',
  'Aria', 'Camila', 'Layla', 'Brianna', 'Sydney', 'Jada', 'Kylie', 'Hannah', 'Sienna', 'Riley',
  'Aaliyah', 'Destiny', 'Brooke', 'Madison', 'Jasmine', 'Kendall', 'Tessa', 'Autumn', 'Naomi', 'Claire',
  'Savannah', 'Gabriella', 'Isabelle', 'Morgan', 'Aubrey', 'Leah', 'Taylor', 'Skylar', 'Amara', 'Ruby',
  'Vivian', 'Kennedy',
]; // 42

const LAST_NAMES = [
  'Carter', 'Brooks', 'Park', 'Reed', 'Reyes', 'Ortiz', 'Vance', 'Nguyen', 'Patel', 'Rivera',
  'Foster', 'Bennett', 'Hayes', 'Morgan', 'Price', 'Collins', 'Kim', 'Cruz', 'Bailey', 'Ellis',
  'Sanders', 'Ramirez', 'Ross', 'Perry', 'Coleman',
]; // 25 → 42 * 25 = 1,050 unique women!

const PERSONALITY_KEYS: DatingPersonality[] = [
  'CHILL', 'AMBITIOUS', 'HUMOROUS', 'SHY_SWEET', 'ADVENTUROUS', 'COMPETITIVE',
  'CREATIVE', 'LOYAL', 'SOCIAL_BUTTERFLY', 'NERDY', 'DIRECT', 'NURTURING',
];

const ARCHETYPE_KEYS: DatingCandidate['archetype'][] = [
  'ATHLETE', 'INFLUENCER', 'HONOR_ROLL', 'TEAM_MGR', 'MUSICIAN',
];

const INTEREST_POOL: Record<DatingCandidate['archetype'], string[]> = {
  ATHLETE: ['Running', 'Soccer', 'Volleyball', 'Pilates', 'Iced Coffee', 'Smoothies', 'Track', 'Hiking', 'Recovery'],
  INFLUENCER: ['Photography', 'Thrifting', 'Skincare', 'Concerts', 'Brunch', 'Travel', 'Fashion', 'Vlogs', 'Podcasts'],
  HONOR_ROLL: ['Matcha', 'Reading', 'Ramen', 'Debate', 'Chess', 'Museums', 'Sci-Fi', 'Documentaries', 'Baking'],
  TEAM_MGR: ['Game Film', 'Sneakers', 'Tacos', 'Road Trips', 'Stats', 'Basketball', 'Music', 'Tailgates', 'Hoodies'],
  MUSICIAN: ['Vinyls', 'Late Drives', 'Concerts', 'Guitar', 'Indie Pop', 'R&B', 'Coffee', 'Painting', 'Poetry'],
};

const SKIN_TONES = ['#F8D5C2', '#EFC2A4', '#DDA681', '#C58A63', '#9A6342', '#70442B'];
const HAIR_COLORS = ['#1F1512', '#3B231A', '#5C3824', '#8B5A2B', '#C29352', '#2B1B2E', '#6D2434', '#A67C52'];
const EYE_COLORS = ['#2A1D15', '#3B5998', '#2F6F4E', '#6B4226', '#4B3B4E'];
const HAIR_STYLES: DatingLook['hairStyle'][] = ['WAVY', 'PONYTAIL', 'BOB', 'CURLS', 'BRAIDS', 'BUN', 'LONG'];
const ACCESSORIES: DatingLook['accessory'][] = ['NONE', 'EARRINGS', 'GLASSES', 'HEADBAND', 'NECKLACE'];
const OUTFITS = ['#0284C7', '#BE185D', '#15803D', '#B45309', '#6B21A8', '#C2410C', '#0E7490', '#9F1239', '#4338CA', '#0F766E'];

const HS_VIBES = ['Varsity Track', 'Volleyball Setter', 'Student Council', 'Cheer Captain', 'Band & Choir', 'Art Club', 'Honor Roll', 'Soccer Star', 'Yearbook Editor', 'Drama Lead'];
const COL_VIBES = ['D1 Soccer', 'Physio Major', 'Journalism', 'Campus Creator', 'Med Pre-Track', 'Team Media', 'Music Major', 'Architecture', 'Business Honors', 'Track Sprinter'];
const NFL_VIBES = ['Sports PT', 'Podcast Host', 'Content Creator', 'Med Resident', 'Singer-Songwriter', 'Pro Stylist', 'Architect', 'Fitness Coach', 'PR Director', 'Chef & Baker'];

const HS_LOCS = ['Same School', 'Oakwood High', 'Westside', 'North Campus', 'Fieldhouse', 'Library'];
const COL_LOCS = ['East Dorms', 'Student Union', 'North Library', 'Athletics Ctr', 'Midtown', 'Greek Row'];
const NFL_LOCS = ['Downtown', 'Arts District', 'West Side', 'Midtown Loft', 'Riverfront', 'Uptown'];

function hashInt(n: number): number {
  let x = (n + 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function buildDatingProfileByIndex(
  index: number,
  era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'
): DatingCandidate {
  const safeIdx = Math.abs(index) % DATING_POOL_SIZE;
  const fIdx = safeIdx % FIRST_NAMES.length;
  const lIdx = Math.floor(safeIdx / FIRST_NAMES.length) % LAST_NAMES.length;
  const first = FIRST_NAMES[fIdx];
  const last = LAST_NAMES[lIdx];
  const h = hashInt(safeIdx * 7919 + 42);
  const h2 = hashInt(safeIdx * 3571 + 19);

  const personality = PERSONALITY_KEYS[h % PERSONALITY_KEYS.length];
  const pMeta = PERSONALITY_META[personality];
  const archetype =
    personality === 'SOCIAL_BUTTERFLY'
      ? 'INFLUENCER'
      : personality === 'COMPETITIVE'
        ? 'ATHLETE'
        : personality === 'NERDY' || personality === 'AMBITIOUS'
          ? 'HONOR_ROLL'
          : personality === 'CREATIVE'
            ? 'MUSICIAN'
            : ARCHETYPE_KEYS[(h >>> 4) % ARCHETYPE_KEYS.length];

  const baseAge = era === 'HIGH_SCHOOL' ? 16 + (h % 3) : era === 'COLLEGE' ? 18 + (h % 5) : 22 + (h % 8);
  const vibes = era === 'HIGH_SCHOOL' ? HS_VIBES : era === 'COLLEGE' ? COL_VIBES : NFL_VIBES;
  const locs = era === 'HIGH_SCHOOL' ? HS_LOCS : era === 'COLLEGE' ? COL_LOCS : NFL_LOCS;
  const iPool = INTEREST_POOL[archetype] ?? INTEREST_POOL.ATHLETE;
  const i1 = iPool[h % iPool.length];
  const i2 = iPool[(h + 3) % iPool.length];
  const i3 = iPool[(h + 6) % iPool.length];

  const look: DatingLook = {
    skin: SKIN_TONES[h2 % SKIN_TONES.length],
    hairColor: HAIR_COLORS[(h2 >>> 3) % HAIR_COLORS.length],
    hairStyle: HAIR_STYLES[(h >>> 7) % HAIR_STYLES.length],
    eyeColor: EYE_COLORS[(h2 >>> 6) % EYE_COLORS.length],
    outfitColor: OUTFITS[(h >>> 10) % OUTFITS.length],
    accessory:
      personality === 'NERDY' && h % 2 === 0
        ? 'GLASSES'
        : ACCESSORIES[(h2 >>> 9) % ACCESSORIES.length],
    expression:
      personality === 'SHY_SWEET'
        ? 'SHY'
        : personality === 'HUMOROUS' || personality === 'ADVENTUROUS' || personality === 'SOCIAL_BUTTERFLY'
          ? 'HAPPY'
          : 'WARM',
  };

  const handle = `@${first.toLowerCase()}${last.toLowerCase()}${safeIdx > 100 ? safeIdx % 99 : ''}`;

  return {
    id: `dp1k_${safeIdx}`,
    name: `${first} ${last}`,
    handle,
    archetype,
    personality,
    vibe: vibes[(h >>> 5) % vibes.length],
    perkHint: pMeta.perkHint,
    accentColor: pMeta.color,
    chemistry: 12 + (h % 20),
    interest: 32 + (h2 % 24),
    age: baseAge,
    location: locs[(h2 >>> 4) % locs.length],
    interests: Array.from(new Set([i1, i2, i3])),
    bio: pMeta.bios[h % pMeta.bios.length],
    lastMessage: pMeta.openers[h2 % pMeta.openers.length],
    stage: 'SINGLE',
    look,
  };
}

/**
 * Dynamically picks 10 compatible girls out of the 1,050-person pool based on your
 * player's era, followers/clout, GPA, morale, win streak, coach trust, and refresh seed.
 */
export function selectTenMatchesForPlayer(
  save: CareerSave,
  existingMap: Map<string, DatingCandidate>,
  opts: {
    batchSeed?: number;
    personalityFilter?: 'ALL' | DatingPersonality;
  } = {}
): DatingCandidate[] {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const followers = save.life?.followers ?? 0;
  const gpa = Number(save.player.relationships.gpa) || 3.0;
  const trust = Number(save.player.relationships.coach) || 55;
  const hype = save.life?.hype ?? 30;
  const winStreak = save.life?.winStreak ?? 0;
  const seed = (opts.batchSeed ?? 0) * 131 + save.week * 29 + save.seasonNumber * 97 + save.teamId.length * 13;
  const filter = opts.personalityFilter ?? 'ALL';

  const scored: Array<{ cand: DatingCandidate; score: number; reason: string }> = [];

  for (let i = 0; i < DATING_POOL_SIZE; i++) {
    const base = buildDatingProfileByIndex(i, safeEra);
    if (filter !== 'ALL' && base.personality !== filter) continue;

    // Preserve any real progress/chemistry if the player has already talked to her
    const existing = existingMap.get(base.id) ?? existingMap.get(base.handle.toLowerCase());
    const cand = existing
      ? {
          ...base,
          ...existing,
          personality: existing.personality ?? base.personality,
          look: existing.look ?? base.look,
          age: existing.age ?? base.age,
          location: existing.location ?? base.location,
          interests: existing.interests ?? base.interests,
        }
      : base;

    let score = 40 + (hashInt(i * 193 + seed) % 35);
    let reason = 'Nearby Match';

    if (cand.personality === 'SOCIAL_BUTTERFLY' && (followers >= 1000 || hype >= 55)) {
      score += 24;
      reason = 'High Clout Match';
    } else if ((cand.personality === 'NERDY' || cand.personality === 'AMBITIOUS') && gpa >= 3.4) {
      score += 22;
      reason = 'Honor Roll Vibe';
    } else if ((cand.personality === 'COMPETITIVE' || cand.personality === 'DIRECT') && (winStreak >= 2 || trust >= 70)) {
      score += 20;
      reason = 'Winner Energy';
    } else if ((cand.personality === 'NURTURING' || cand.personality === 'CHILL') && save.player.condition < 72) {
      score += 24;
      reason = 'Great For Recovery';
    } else if ((cand.personality === 'HUMOROUS' || cand.personality === 'SHY_SWEET') && save.player.morale < 75) {
      score += 22;
      reason = 'Mood Booster';
    } else if (cand.personality === 'LOYAL' && save.eraYear >= 2) {
      score += 18;
      reason = 'Long-Term Bond';
    } else if (cand.personality === 'CREATIVE' && (save.life?.tictacVideos?.length ?? 0) > 0) {
      score += 18;
      reason = 'Saw Your Clips';
    } else if (cand.personality === 'ADVENTUROUS' && save.player.cash >= 500) {
      score += 16;
      reason = 'Up For Outings';
    }

    if (existing && (existing.chemistry > 25 || existing.isPartner)) {
      score += 45;
      reason = existing.isPartner ? 'Your Partner' : 'Already Talking';
    }

    scored.push({
      cand: { ...cand, matchReason: reason, matchScore: Math.min(99, Math.max(55, Math.round(score))) },
      score,
      reason,
    });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((x) => x.cand);
}
