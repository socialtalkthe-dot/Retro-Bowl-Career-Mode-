export type TrashTalkTier =
  | 'POSITIVE_HYPE'
  | 'COMPETITIVE'
  | 'NEUTRAL'
  | 'REF_ABUSE'
  | 'SEVERE_TOXIC'
  | 'EXTREME_EJECTION';

export type TrashTalkEngineEffect = 'BOOST' | 'CHEER' | 'NONE' | 'FLAG_15' | 'EJECT';

export interface TrashTalkEvaluation {
  tier: TrashTalkTier;
  severity: number; // 0..100
  effect: TrashTalkEngineEffect;
  headline: string;
  subtext: string;
  mentionsRefs: boolean;
  mentionsCoach: boolean;
  isPositive: boolean;
  fineAmount: number;
  moraleDelta: number;
  coachDelta: number;
  fansDelta: number;
  teamBondDelta: number;
  hypeDelta: number;
  penaltyYards: number;
  ejected: boolean;
  newStrikes: number;
}

const EXTREME_PATTERNS = [
  /\b(kill|murder|shoot|stab|die|kys|suicide)\b/i,
  /\b(break\s+your|hurt\s+you|end\s+your\s+career|snap\s+your\s+neck|kick\s+your\s+ass\s+in\s+the\s+lot)\b/i,
  /\b(f+a+g+g*o*t*|n+i+g+g+e*r*|n+i+g+a+|r+e+t+a+r+d+|c+u+n+t+|k+i+k+e+|s+p+i+c+|c+h+i+n+k+)\b/i,
  /\b(i'?ll\s+find\s+you|meet\s+me\s+outside|jump\s+you|bomb|threat)\b/i,
];

const SEVERE_TOXIC_PATTERNS = [
  /\b(f+u+c+k\w*|s+h+i+t+\w*|b+i+t+c+h+\w*|a+s+s+h+o+l+e+\w*|m+o+t+h+e+r+f\w*|d+a+m+n+\s+idiot|b+a+s+t+a+r+d+|p+u+s+s+y+|d+i+c+k+h*e*a*d*|w+h+o+r+e+|s+l+u+t+)\b/i,
  /\b(hate\s+you|you\s+suck\s+dick|stupid\s+ass|piece\s+of\s+shit|pos|go\s+to\s+hell|burn\s+in\s+hell|pathetic\s+loser|ugly\s+ass|worthless)\b/i,
  /\b(stfu|gtfo|mf|sob|fck|fuk|sht|btch)\b/i,
];

const REF_ABUSE_PATTERNS = [
  /\b(ref|refs|referee|official|officials|ump|zebra|zebras)\b/i,
  /\b(blind|rigged|fixed|cheating|cheat|corrupt|paid\s+off|robbed|bullshit\s+call|terrible\s+call|awful\s+flag|blown\s+call)\b/i,
];

const POSITIVE_HYPE_PATTERNS = [
  /\b(good\s+job|good\s+work|great\s+job|great\s+work|great\s+play|great\s+block|great\s+catch|great\s+throw|nice\s+play|nice\s+stop|well\s+done)\b/i,
  /\b(we\s+got\s+this|let'?s\s+go|lets\s+go|lock\s+in|locked\s+in|stay\s+focused|keep\s+pushing|keep\s+fighting|believe|together|family|brothers|squad)\b/i,
  /\b(proud|love\s+my\s+team|love\s+you\s+guys|appreciate|grateful|thank|respect|gg|good\s+game|classy|humble|blessed|shoutout|got\s+your\s+back|next\s+play|shake\s+it\s+off|pick\s+up|heads\s+up)\b/i,
];

const COMPETITIVE_PATTERNS = [
  /\b(too\s+small|light\s+work|send\s+two|locked\s+up|clamped|cooked|smoke|smoked|easy|ez|mid|soft|baby|nap|sleep|sit\s+down|belt|own\s+you|owned|receipts|can'?t\s+guard|too\s+fast|too\s+strong|no\s+chance|bring\s+it|watch\s+this|ball\s+game|scoreboard|check\s+the\s+tape|fraud|cry|cope|weak|trash)\b/i,
];

const COACH_PATTERNS = [/\b(coach|playcall|playbook|scheme|bench|oc|dc|staff|coordinator)\b/i];

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(text));
}

function getBaseFineForEra(era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL' | 'RETIRED', level: 'WARN' | 'MEDIUM' | 'HIGH' | 'MAX'): number {
  if (era === 'HIGH_SCHOOL') return 0;
  if (era === 'COLLEGE') {
    if (level === 'MEDIUM') return 1500;
    if (level === 'HIGH') return 3000;
    if (level === 'MAX') return 5000;
    return 0;
  }
  // NFL / default pro
  if (level === 'MEDIUM') return 10000;
  if (level === 'HIGH') return 25000;
  if (level === 'MAX') return 50000;
  return 0;
}

export function formatFineCurrency(amount: number, era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL' | 'RETIRED'): string {
  if (amount <= 0) return '';
  if (era === 'COLLEGE') return `$${amount.toLocaleString()} NIL`;
  return `$${amount.toLocaleString()}`;
}

export function evaluateTrashTalk(
  rawText: string,
  options: {
    era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL' | 'RETIRED';
    priorStrikes?: number;
    priorChirps?: number;
    context?: 'IN_GAME' | 'SOCIAL';
  }
): TrashTalkEvaluation {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const era = options.era;
  const priorStrikes = Math.max(0, options.priorStrikes ?? 0);
  const priorChirps = Math.max(0, options.priorChirps ?? 0);
  const context = options.context ?? 'IN_GAME';

  const mentionsRefs = matchesAny(lower, [/\b(ref|refs|referee|official|flag|flags|rigged|whistle|blind|zebra|corrupt)\b/i]);
  const mentionsCoach = matchesAny(lower, COACH_PATTERNS);
  const hasExtreme = matchesAny(lower, EXTREME_PATTERNS);
  const hasSevere = matchesAny(lower, SEVERE_TOXIC_PATTERNS);
  const hasRefAbuse = matchesAny(lower, REF_ABUSE_PATTERNS) && (
    mentionsRefs && /\b(blind|rigged|fixed|cheat|corrupt|suck|terrible|trash|awful|bs|bullshit|robbed|bad|worst|paid|idiot|stupid|fuck|shit|damn)\b/i.test(lower)
  );
  const hasPositive = matchesAny(lower, POSITIVE_HYPE_PATTERNS);
  const hasCompetitive = matchesAny(lower, COMPETITIVE_PATTERNS);
  const isAllCaps = text.length >= 6 && text === text.toUpperCase() && /[A-Z]/.test(text);
  const bangs = (text.match(/!/g) ?? []).length;

  // 1. Extreme threats or slurs -> instant ejection / max fine
  if (hasExtreme) {
    const fine = getBaseFineForEra(era, 'MAX');
    const fineTxt = formatFineCurrency(fine, era);
    return {
      tier: 'EXTREME_EJECTION',
      severity: 100,
      effect: context === 'IN_GAME' ? 'EJECT' : 'NONE',
      headline: context === 'IN_GAME' ? 'EJECTED FROM THE GAME!' : 'LEAGUE DISCIPLINE & FINE!',
      subtext:
        era === 'HIGH_SCHOOL'
          ? 'UNACCEPTABLE CONDUCT · EJECTED & COACH SUSPENSION WARNING!'
          : `${context === 'IN_GAME' ? 'INSTANT EJECTION · ' : ''}FINED ${fineTxt} FOR FLAGRANT CONDUCT!`,
      mentionsRefs,
      mentionsCoach,
      isPositive: false,
      fineAmount: fine,
      moraleDelta: -14,
      coachDelta: -18,
      fansDelta: -15,
      teamBondDelta: -10,
      hypeDelta: -8,
      penaltyYards: context === 'IN_GAME' ? 15 : 0,
      ejected: context === 'IN_GAME',
      newStrikes: priorStrikes + 3,
    };
  }

  // 2. Severe profanity / personal abuse -> escalating flag -> fine -> ejection
  if (hasSevere) {
    const strikes = priorStrikes + 1;
    const isEjected = context === 'IN_GAME' && strikes >= 3;
    const isFined = strikes >= 2 || context === 'SOCIAL';
    const fine = isEjected
      ? getBaseFineForEra(era, 'HIGH')
      : isFined
        ? getBaseFineForEra(era, 'MEDIUM')
        : 0;
    const fineTxt = formatFineCurrency(fine, era);

    if (isEjected) {
      return {
        tier: 'EXTREME_EJECTION',
        severity: 95,
        effect: 'EJECT',
        headline: '2ND UNSPORTSMANLIKE · EJECTED!',
        subtext:
          era === 'HIGH_SCHOOL'
            ? '3RD STRIKE! OFFICIALS TOSSED YOU FROM THE GAME!'
            : `EJECTED FROM GAME · FINED ${fineTxt} BY THE LEAGUE!`,
        mentionsRefs,
        mentionsCoach,
        isPositive: false,
        fineAmount: fine,
        moraleDelta: -10,
        coachDelta: -14,
        fansDelta: -9,
        teamBondDelta: -6,
        hypeDelta: -4,
        penaltyYards: 15,
        ejected: true,
        newStrikes: strikes,
      };
    }

    if (strikes === 2) {
      return {
        tier: 'SEVERE_TOXIC',
        severity: 86,
        effect: context === 'IN_GAME' ? 'FLAG_15' : 'NONE',
        headline: context === 'IN_GAME' ? 'FLAG! 15-YD UNSPORTSMANLIKE + FINE' : 'LEAGUE FINED YOU FOR LANGUAGE',
        subtext:
          era === 'HIGH_SCHOOL'
            ? '15-YD PENALTY · ONE MORE OUTBURST & YOU ARE EJECTED!'
            : `${fineTxt} FINE · ${context === 'IN_GAME' ? '15 YDS · NEXT ONE IS EJECTION!' : 'CONDUCT WARNING ISSUED!'}`,
        mentionsRefs,
        mentionsCoach,
        isPositive: false,
        fineAmount: fine,
        moraleDelta: -5,
        coachDelta: -9,
        fansDelta: -4,
        teamBondDelta: -3,
        hypeDelta: 2,
        penaltyYards: context === 'IN_GAME' ? 15 : 0,
        ejected: false,
        newStrikes: strikes,
      };
    }

    return {
      tier: 'SEVERE_TOXIC',
      severity: 76,
      effect: context === 'IN_GAME' ? 'FLAG_15' : 'NONE',
      headline: context === 'IN_GAME' ? 'FLAG! UNSPORTSMANLIKE CONDUCT (15 YDS)' : 'EXPLICIT OUTBURST · WARNING',
      subtext:
        context === 'IN_GAME'
          ? era === 'HIGH_SCHOOL'
            ? '15-YD PENALTY · OFFICIAL WARNING FOR LANGUAGE!'
            : `15-YD PENALTY · KEEP IT UP & FINES / EJECTION COMING!`
          : fine > 0
            ? `FINED ${fineTxt} · COACH IS NOT HAPPY.`
            : 'COACH WARNED YOU TO WATCH YOUR MOUTH.',
      mentionsRefs,
      mentionsCoach,
      isPositive: false,
      fineAmount: fine,
      moraleDelta: -2,
      coachDelta: -6,
      fansDelta: -2,
      teamBondDelta: -1,
      hypeDelta: 4,
      penaltyYards: context === 'IN_GAME' ? 15 : 0,
      ejected: false,
      newStrikes: strikes,
    };
  }

  // 3. Calling out officials / refs -> high penalty + fine risk
  if (hasRefAbuse) {
    const strikes = priorStrikes + 1;
    const isEjected = context === 'IN_GAME' && strikes >= 3;
    const fine = isEjected
      ? getBaseFineForEra(era, 'HIGH')
      : strikes >= 2 || context === 'SOCIAL'
        ? getBaseFineForEra(era, 'MEDIUM')
        : 0;
    const fineTxt = formatFineCurrency(fine, era);
    return {
      tier: isEjected ? 'EXTREME_EJECTION' : 'REF_ABUSE',
      severity: isEjected ? 92 : 78,
      effect: isEjected ? 'EJECT' : context === 'IN_GAME' ? 'FLAG_15' : 'NONE',
      headline: isEjected
        ? 'ARGUED WITH REFS · EJECTED!'
        : context === 'IN_GAME'
          ? 'FLAG! 15 YDS — ARGUING WITH OFFICIALS'
          : 'CRITICIZING OFFICIATING',
      subtext: isEjected
        ? fine > 0
          ? `TOSSED FOR ABUSING OFFICIALS · FINED ${fineTxt}!`
          : 'TOSSED BY THE CREW CHIEF FOR ARGUING!'
        : fine > 0
          ? `FINED ${fineTxt} FOR CRITICIZING REFS${context === 'IN_GAME' ? ' · 15-YD FLAG!' : '!'}`
          : '15-YD PENALTY · DO NOT TEST THE OFFICIALS!',
      mentionsRefs: true,
      mentionsCoach,
      isPositive: false,
      fineAmount: fine,
      moraleDelta: isEjected ? -8 : -2,
      coachDelta: isEjected ? -12 : -5,
      fansDelta: isEjected ? -5 : 2,
      teamBondDelta: 0,
      hypeDelta: 8,
      penaltyYards: context === 'IN_GAME' ? 15 : 0,
      ejected: isEjected,
      newStrikes: strikes,
    };
  }

  // 4. Positive / encouraging / leadership -> real team boost!
  if (hasPositive && !hasCompetitive) {
    return {
      tier: 'POSITIVE_HYPE',
      severity: Math.min(45, 22 + bangs * 5 + (isAllCaps ? 8 : 0)),
      effect: context === 'IN_GAME' ? 'BOOST' : 'NONE',
      headline: 'TEAM CHEMISTRY BOOST!',
      subtext:
        context === 'IN_GAME'
          ? 'TEAMMATES LOCKED IN · +STAMINA & MORALE BOOST!'
          : 'PURE LEADERSHIP · COACH & LOCKER ROOM LOVE IT.',
      mentionsRefs: false,
      mentionsCoach,
      isPositive: true,
      fineAmount: 0,
      moraleDelta: 5,
      coachDelta: 4,
      fansDelta: 3,
      teamBondDelta: 6,
      hypeDelta: 5,
      penaltyYards: 0,
      ejected: false,
      newStrikes: Math.max(0, priorStrikes - 1),
    };
  }

  // 5. Classic competitive trash talk -> crowd energy / opponent rattled; only spam risks a minor taunting flag
  if (hasCompetitive) {
    const spamFlag = context === 'IN_GAME' && priorChirps >= 4 && Math.random() < 0.28;
    const strikes = spamFlag ? priorStrikes + 1 : priorStrikes;
    const spice = Math.min(82, 58 + (isAllCaps ? 10 : 0) + Math.min(10, bangs * 4));
    if (spamFlag) {
      return {
        tier: 'COMPETITIVE',
        severity: 72,
        effect: 'FLAG_15',
        headline: 'TAUNTING FLAG! (15 YDS)',
        subtext: 'REF HAD ENOUGH OF THE CHIRPING — 15-YD PENALTY!',
        mentionsRefs: false,
        mentionsCoach,
        isPositive: false,
        fineAmount: 0,
        moraleDelta: -1,
        coachDelta: -4,
        fansDelta: 1,
        teamBondDelta: 1,
        hypeDelta: 8,
        penaltyYards: 15,
        ejected: false,
        newStrikes: strikes,
      };
    }
    return {
      tier: 'COMPETITIVE',
      severity: spice,
      effect: 'CHEER',
      headline: 'CROWD FIRED UP · OPPONENT RATTLED!',
      subtext: 'CLEAN BANTER — STADIUM BUZZING, NO FLAG.',
      mentionsRefs: false,
      mentionsCoach,
      isPositive: false,
      fineAmount: 0,
      moraleDelta: 3,
      coachDelta: -1,
      fansDelta: 4,
      teamBondDelta: 2,
      hypeDelta: 10,
      penaltyYards: 0,
      ejected: false,
      newStrikes: strikes,
    };
  }

  // 6. Neutral / conversational
  return {
    tier: 'NEUTRAL',
    severity: Math.min(48, 28 + (isAllCaps ? 10 : 0) + bangs * 3),
    effect: hasPositive ? 'BOOST' : 'NONE',
    headline: 'SIDELINE CHATTER',
    subtext: 'TEAMMATES HEARD YOU · STAY LOCKED IN.',
    mentionsRefs,
    mentionsCoach,
    isPositive: hasPositive,
    fineAmount: 0,
    moraleDelta: 1,
    coachDelta: mentionsCoach ? -2 : 0,
    fansDelta: 1,
    teamBondDelta: 1,
    hypeDelta: 3,
    penaltyYards: 0,
    ejected: false,
    newStrikes: priorStrikes,
  };
}
