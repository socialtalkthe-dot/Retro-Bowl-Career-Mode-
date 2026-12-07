import { CareerEra, PlayerAttributes } from '../types/career';

export interface PlaybookQuestion {
  id: string;
  prompt: string;
  situation: string;
  options: [string, string, string, string];
  correctIdx: number;
  explanation: string;
}

export interface StudyQuestion {
  id: string;
  subject: string;
  prompt: string;
  options: [string, string, string];
  correctIdx: number;
}

export interface CombineDrillResult {
  score: number;
  xp: number;
  attrBoost: Partial<PlayerAttributes>;
  summary: string;
}

export const FILM_ROOM_QUESTIONS: PlaybookQuestion[] = [
  {
    id: 'fr_1',
    situation: '3rd & 7 · Defense shows Cover 0 (Zero deep safeties, 6-man blitz)',
    prompt: 'What is your highest-percentage pre-snap read?',
    options: [
      'Hot slant or quick seam vs. inside leverage',
      '7-step deep post into late double team',
      'Slow draw up the middle into 8-man box',
      'Spike the ball to reset down',
    ],
    correctIdx: 0,
    explanation: 'Cover 0 leaves 1-on-1 outside with zero safety help. Quick slant or hot seam beats the blitz fast.',
  },
  {
    id: 'fr_2',
    situation: 'Cover 2 Zone · Two deep safeties split wide over the hashes',
    prompt: 'Where is the classic soft window against Tampa/Cover 2?',
    options: [
      'Sideline flat 1 yard past LOS',
      'Deep middle seam between the two safeties (hole shot)',
      'Back-shoulder fade at 45 yards into safety bracket',
      'Bubble screen straight into press corner',
    ],
    correctIdx: 1,
    explanation: 'Splitting the two high safeties down the deep middle seam attacks the void left by Cover 2.',
  },
  {
    id: 'fr_3',
    situation: 'Cover 3 Buzz · Corners bail deep thirds, single-high safety',
    prompt: 'Which concept stretches the flat defender underneath?',
    options: [
      'Four verticals straight into deep thirds',
      'Curl-Flat (Flood) concept on the wide field side',
      'Hail Mary jump ball in double coverage',
      'QB kneel out of pistol',
    ],
    correctIdx: 1,
    explanation: 'Curl-Flat puts the outside curl and flat receiver in a horizontal stretch on the lone curl/flat defender.',
  },
  {
    id: 'fr_4',
    situation: '4th & 2 · Up by 4 with 0:38 left on opponent 36-yard line',
    prompt: 'Prevent Defense drops 4 deep. What kills Prevent?',
    options: [
      'Deep comeback into 4-deep shell',
      'Checkdown dig/flat or QB draw underneath',
      'Throw blindly to the post',
      'Wait 6 seconds in the pocket',
    ],
    correctIdx: 1,
    explanation: 'Prevent concedes everything underneath; quick slants, sticks, or a scramble pick up easy yardage.',
  },
  {
    id: 'fr_5',
    situation: 'Goal Line · Defensive Lineman vs. Double-Team Slide Protection',
    prompt: 'What technique wins the A-gap against an interior slide?',
    options: [
      'Bull rush straight into both pads high',
      'Shoot the hip with a rip move & low pad level',
      'Spy the wide receiver outside',
      'Bail into deep third coverage',
    ],
    correctIdx: 1,
    explanation: 'Splitting the double team low with a swim/rip move splits the blocking leverage before the pocket forms.',
  },
  {
    id: 'fr_6',
    situation: '2-Minute Drill · Up 3, Opponent has 0 timeouts, 1st & 10',
    prompt: 'On offense, how should the ball carrier finish open-field runs?',
    options: [
      'Step out of bounds immediately',
      'Slide/go down inbounds to keep the clock rolling',
      'Lateral backwards to extend the play',
      'Throw the ball away out the back',
    ],
    correctIdx: 1,
    explanation: 'Staying inbounds forces the clock to burn when the opponent is out of timeouts.',
  },
];

export const STUDY_HALL_QUESTIONS: StudyQuestion[] = [
  {
    id: 'sh_1',
    subject: 'Playbook Math & Angles',
    prompt: 'Running a 45° cut at 10 yd/s gives how much downfield + lateral velocity?',
    options: ['7.07 yd/s each', '5.00 yd/s each', '10.0 yd/s each'],
    correctIdx: 0,
  },
  {
    id: 'sh_2',
    subject: 'Sports Physiology',
    prompt: 'Which nutrient timing best restores glycogen after two-a-day practice?',
    options: [
      'Fast carbs + lean protein within 45 min',
      'Zero fluids until midnight',
      'Pure caffeine before sleep',
    ],
    correctIdx: 0,
  },
  {
    id: 'sh_3',
    subject: 'NCAA / Varsity Eligibility',
    prompt: 'What happens if a student-athlete GPA drops below team academic standards?',
    options: [
      'Coach trust drops & game eligibility is threatened',
      'Automatic +10 Speed boost',
      'Extra bowl game bye week',
    ],
    correctIdx: 0,
  },
  {
    id: 'sh_4',
    subject: 'Clock Management 101',
    prompt: 'Inside 2 minutes in college football, when does the clock briefly pause?',
    options: [
      'On a first down until chains are set',
      'Every time a running back gains 1 yard',
      'Never under any rule',
    ],
    correctIdx: 0,
  },
  {
    id: 'sh_5',
    subject: 'Film & Leadership',
    prompt: 'A captain misses a blitz pickup. Best locker-room response in film review?',
    options: [
      'Own the assignment & fix communication pre-snap',
      'Blame the punt returner',
      'Skip Wednesday walk-through',
    ],
    correctIdx: 0,
  },
];

export function getWeeklyQuestions(seed: number, era: CareerEra): PlaybookQuestion[] {
  const start = Math.abs(seed + (era === 'NFL' ? 2 : 0)) % FILM_ROOM_QUESTIONS.length;
  const out: PlaybookQuestion[] = [];
  for (let i = 0; i < 3; i++) {
    out.push(FILM_ROOM_QUESTIONS[(start + i) % FILM_ROOM_QUESTIONS.length]);
  }
  return out;
}

export function getWeeklyStudyQuestions(seed: number): StudyQuestion[] {
  const start = Math.abs(seed) % STUDY_HALL_QUESTIONS.length;
  const out: StudyQuestion[] = [];
  for (let i = 0; i < 2; i++) {
    out.push(STUDY_HALL_QUESTIONS[(start + i) % STUDY_HALL_QUESTIONS.length]);
  }
  return out;
}
