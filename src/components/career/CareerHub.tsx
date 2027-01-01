import React, { useMemo, useState } from 'react';
import {
  CareerSave,
  DilemmaChoice,
  PlayerAttributes,
  StatLine,
} from '../../types/career';
import { formatDivisionTitle, getTeamByIdForEra } from '../../data/teams';
import { getLifestylePerks, NRG_DRINK_PRICE } from '../../data/shopping';
import {
  applyCoachTeamPracticeSession,
  calcNextLevelXp,
  calculateStarRating,
  COACH_PRACTICE_SESSIONS,
  computeDepthChart,
  evaluateHighSchoolRecruiting,
  generateCollegeOffers,
  getDefaultFrontOffice,
  getSkillLabel,
  getTeamRank,
  MAX_WEEKLY_TRAINING_REPS,
  sortStandingsRows,
} from '../../engine/careerEngine';
import {
  ensureLifeState,
  getFreeActions,
  getPlayerClassBadge,
  getPlayerOvr,
  getPlayerPotOvr,
  MAX_WEEKLY_ACTION_POINTS,
} from '../../engine/phoneSocialEngine';
import {
  BridgeConfigPayload,
  prepareRetroBowlPracticeDrill,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { GamecastModal } from '../game/GamecastModal';
import { ContractNegotiationModal } from './ContractNegotiationModal';
import { CoachGmModal, CoachGmTab } from './CoachGmModal';
import { PixelPortrait } from '../shared/PixelPortrait';
import { PixelSidePlayer } from '../shared/PixelSidePlayer';
import { TeamLogo } from '../shared/TeamLogo';
import { MoraleFace, PixelFoamFinger, PixelStars, TrackBar } from '../shared/RetroUi';
import {
  FreeActionBlocks,
  PixelBackArrow,
  PixelBannerIcon,
  PixelCartIcon,
  PixelConeIcon,
  PixelFaceIcon,
  PixelFootballIcon,
  PixelHelmetIcon,
  PixelMedCrossIcon,
  PixelMedalIcon,
  PixelPencilIcon,
  PixelPersonIcon,
  PixelPhoneHandIcon,
  PixelTrophyIcon,
  PixelWrench,
} from '../shared/PhonePixelIcons';
import { retroAudio } from '../../audio/retroAudio';

interface CareerHubProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onPlayGame: () => void;
  onCommitGamecast?: (myScore: number, oppScore: number, stats: Partial<StatLine>, gameRating: number) => void;
  onOpenRoster?: () => void;
  onOpenDepthChart?: () => void;
  onOpenStandings?: () => void;
  onOpenFrontOffice?: () => void;
  onOpenFrontOfficeSection?: (section: 'PORTAL' | 'FREE_AGENTS' | 'STAFF') => void;
  onOpenJobSecurity?: () => void;
  onOpenCoachDev?: () => void;
  onOpenAvailableStaff?: () => void;
  onOpenRecruiting?: () => void;
  onOpenHallOfFame?: () => void;
  onOpenTrophyCase?: () => void;
  onOpenNonConfScheduler?: () => void;
  onOpenPlaybook?: () => void;
  onOpenShop?: () => void;
  onOpenPhone?: (app?: 'HOME_GRID' | 'MESSAGES' | 'SNAPGRAM' | 'TICTAC' | 'UTUBE') => void;
  onOpenOptions?: () => void;
  onSaveAndExit?: () => void;
  onOpenSaveSlots?: () => void;
}

function clamp100(v: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Darkens/normalizes a team hex color so white borders & pixel text always pop cleanly. */
function getTeamBackdropColors(rawHex?: string): { bg: string; dark: string; tile: string; borderHi: string } {
  const clean =
    rawHex && /^#[0-9a-fA-F]{6}$/.test(rawHex.trim()) ? rawHex.trim().slice(1) : '7A0019';
  let r = parseInt(clean.slice(0, 2), 16);
  let g = parseInt(clean.slice(2, 4), 16);
  let b = parseInt(clean.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (luma > 0.48) {
    const scale = 0.42 / Math.max(0.1, luma);
    r = Math.max(12, Math.round(r * scale));
    g = Math.max(10, Math.round(g * scale));
    b = Math.max(14, Math.round(b * scale));
  }
  const toHex = (nr: number, ng: number, nb: number) =>
    `#${Math.max(0, Math.min(255, Math.round(nr)))
      .toString(16)
      .padStart(2, '0')}${Math.max(0, Math.min(255, Math.round(ng)))
      .toString(16)
      .padStart(2, '0')}${Math.max(0, Math.min(255, Math.round(nb)))
      .toString(16)
      .padStart(2, '0')}`;
  return {
    bg: toHex(r, g, b),
    dark: toHex(r * 0.62, g * 0.62, b * 0.62),
    tile: toHex(r * 0.85, g * 0.85, b * 0.85),
    borderHi: toHex(r * 1.32 + 24, g * 1.26 + 24, b * 1.26 + 24),
  };
}

const PRACTICE_DRILLS: Array<{
  sequence: 'ALL' | 'PASS' | 'RUSH' | 'KICK' | 'TWO_MIN';
  drillType: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  xpBase: number;
  condCost: number;
  gpaCost: number;
  btnBg: string;
}> = [
  {
    sequence: 'ALL',
    drillType: 3,
    title: 'FULL TUTORIAL',
    subtitle: 'PASSING + RUSHING/JUKE + KICKING ON LIVE TURF',
    xpBase: 75,
    condCost: 14,
    gpaCost: 0.08,
    btnBg: 'bg-[#E8C14B] text-black',
  },
  {
    sequence: 'PASS',
    drillType: 3,
    title: 'PASSING & BULLET',
    subtitle: 'LEAD RECEIVERS & AVOID MOVING RED DEFENDERS',
    xpBase: 45,
    condCost: 8,
    gpaCost: 0.05,
    btnBg: 'bg-[#2855FF] text-white',
  },
  {
    sequence: 'RUSH',
    drillType: 2,
    title: 'RUSHING & JUKE',
    subtitle: 'DODGE TACKLERS, STIFF-ARM & DIVE TO ENDZONE',
    xpBase: 45,
    condCost: 8,
    gpaCost: 0.05,
    btnBg: 'bg-[#39B44A] text-white',
  },
  {
    sequence: 'KICK',
    drillType: 1,
    title: 'KICKING & WIND',
    subtitle: 'CLASSIC RETRO BOWL ARROW & POWER METER',
    xpBase: 45,
    condCost: 8,
    gpaCost: 0.05,
    btnBg: 'bg-[#392751] text-[#E8C14B]',
  },
  {
    sequence: 'TWO_MIN',
    drillType: 4,
    title: '2-MINUTE DRILL',
    subtitle: 'OWN 25 · Q4 2:00 · DOWN 17-21 · 1 TO · TD WINS +1 CLUTCH',
    xpBase: 65,
    condCost: 10,
    gpaCost: 0.05,
    btnBg: 'bg-[#B91C1C] text-white',
  },
];

export const CareerHub: React.FC<CareerHubProps> = ({
  save,
  onUpdateSave,
  onPlayGame,
  onCommitGamecast,
  onOpenRoster,
  onOpenDepthChart,
  onOpenStandings,
  onOpenFrontOffice,
  onOpenFrontOfficeSection,
  onOpenJobSecurity,
  onOpenCoachDev,
  onOpenAvailableStaff,
  onOpenRecruiting,
  onOpenHallOfFame,
  onOpenTrophyCase,
  onOpenPlaybook,
  onOpenShop,
  onOpenPhone,
  onOpenOptions,
  onSaveAndExit,
  onOpenSaveSlots,
}) => {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const myTeam = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const fo = useMemo(
    () =>
      save.frontOffice
        ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
        : getDefaultFrontOffice(save.era),
    [save.frontOffice, save.era]
  );

  const [showLevelUpModal, setShowLevelUpModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [showGamecast, setShowGamecast] = useState(false);
  const [hubGmTab, setHubGmTab] = useState<CoachGmTab | null>(null);
  const [livePracticeSession, setLivePracticeSession] = useState<{
    drillType: 1 | 2 | 3 | 4;
    sequence: 'ALL' | 'PASS' | 'RUSH' | 'KICK' | 'TWO_MIN';
    snapshot: RetroBowlSaveSnapshot;
    config: BridgeConfigPayload;
    title: string;
    condCost: number;
    gpaCost: number;
  } | null>(null);
  const [drillBanner, setDrillBanner] = useState<string | null>(null);
  const [dilemmaFeedback, setDilemmaFeedback] = useState<string | null>(null);

  const isCoach = save.careerMode === 'COACH';
  const life = useMemo(() => ensureLifeState(save), [save]);
  const unreadMsgCount = life.messages.filter((m) => m.unread).length;
  const freeActions = getFreeActions(save);

  const depthSummary = useMemo(() => computeDepthChart(save), [save]);
  const repsUsed =
    typeof save.weeklyTrainingRepsUsed === 'number'
      ? Math.max(0, Math.min(MAX_WEEKLY_TRAINING_REPS, save.weeklyTrainingRepsUsed))
      : save.weeklyTrainingDone
        ? 1
        : 0;
  const repsLeft = Math.max(0, MAX_WEEKLY_TRAINING_REPS - repsUsed);
  const rehabReduction = Math.max(0, Math.floor((fo.rehabLevel - 1) / 3));
  const currentCond = clamp100(save.player.condition);
  const currentTrust = clamp100(save.player.relationships.coach ?? save.coachTrustGrade ?? 74);
  const currentMood = clamp100(save.player.morale);
  const currentGpa = Number(save.player.relationships.gpa) || 3.0;
  const hasAcademicBlock = !isCoach && save.era !== 'NFL' && currentGpa < 1.85;
  const coachSecurity = clamp100(save.coachSecurity ?? 75);
  const userInjuryWeeks = Math.max(0, Math.round(Number(save.player.injuryWeeks) || 0));

  const ovr = getPlayerOvr(save);
  const potOvr = getPlayerPotOvr(save);
  const classBadge = getPlayerClassBadge(save);

  const nextGame = save.schedule.find((g) => g.week === save.week && !g.played);
  const prevGame = [...save.schedule].reverse().find((g) => g.played);
  const oppTeam = nextGame
    ? getTeamByIdForEra(nextGame.opponentId, safeEra, save.selectedState)
    : null;
  const myRow = save.standings[save.teamId] ?? {
    teamId: save.teamId,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
  };
  const oppRow = oppTeam
    ? save.standings[oppTeam.id] ?? {
        teamId: oppTeam.id,
        wins: 0,
        losses: 0,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
      }
    : null;

  const myTeamRank = useMemo(() => getTeamRank(save, save.teamId), [save]);

  // 3-Week Timeline strip games (prev played, current, next upcoming)
  const timelineGames = useMemo(() => {
    const sched = save.schedule ?? [];
    const curIdx = nextGame ? sched.findIndex((g) => g.week === nextGame.week) : sched.length - 1;
    const prev = prevGame ?? (curIdx > 0 ? sched[curIdx - 1] : null);
    const cur = nextGame ?? (curIdx >= 0 ? sched[curIdx] : null);
    const after =
      curIdx >= 0 && curIdx + 1 < sched.length
        ? sched[curIdx + 1]
        : null;
    return [prev, cur, after];
  }, [save.schedule, nextGame, prevGame]);

  // Division / Conference Standings Preview (with TeamLogos)
  const divisionPreview = useMemo(() => {
    const allRows = Object.values(save.standings ?? {});
    const sameGroup = allRows.filter((row) => {
      const t = getTeamByIdForEra(row.teamId, safeEra, save.selectedState);
      if (safeEra === 'NFL') return t.conference === myTeam.conference && t.division === myTeam.division;
      return t.conference === myTeam.conference;
    });
    const sorted = sortStandingsRows(sameGroup.length >= 2 ? sameGroup : allRows);
    return sorted.slice(0, 6);
  }, [save.standings, safeEra, save.selectedState, myTeam.conference, myTeam.division]);

  // HS Recruiting Evaluation & College Offers
  const showHsRecruiting = save.era === 'HIGH_SCHOOL' && !isCoach;
  const recruitingEval = useMemo(
    () => (showHsRecruiting ? evaluateHighSchoolRecruiting(save) : null),
    [showHsRecruiting, save]
  );
  const hsOffers = useMemo(
    () => (showHsRecruiting ? generateCollegeOffers(save).slice(0, 4) : []),
    [showHsRecruiting, save]
  );

  // Team Offense / Defense star ratings
  const teamStarRatings = useMemo(() => {
    const roster = save.roster ?? [];
    const offGroup = roster.filter((t) => ['QB', 'RB', 'WR', 'TE', 'OL'].includes(t.position));
    const defGroup = roster.filter((t) => ['DL', 'LB', 'DB', 'CB', 'S'].includes(t.position));
    const offBase =
      offGroup.length > 0
        ? offGroup.reduce((s, p) => s + (Number(p.rating) || 3), 0) / offGroup.length
        : myTeam.offense / 2;
    const defBase =
      defGroup.length > 0
        ? defGroup.reduce((s, p) => s + (Number(p.rating) || 3), 0) / defGroup.length
        : myTeam.defense / 2;
    return {
      off: Math.max(0.5, Math.min(5, Math.round(offBase * 2) / 2)),
      def: Math.max(0.5, Math.min(5, Math.round(defBase * 2) / 2)),
    };
  }, [save.roster, myTeam.offense, myTeam.defense]);

  const theme = useMemo(
    () => getTeamBackdropColors(myTeam.uniforms?.home?.shirt || myTeam.uniforms?.endzone),
    [myTeam]
  );
  const uni = myTeam.uniforms[save.uniformChoice] ?? myTeam.uniforms.home;

  const perks = getLifestylePerks(save.player.ownedItemIds ?? []);
  const drillXpBonusPct = perks.xpBonusPct + Math.max(0, (fo.trainingLevel - 1) * 4);
  const getEffectiveCondCost = (baseCost: number) => Math.max(5, baseCost - rehabReduction);

  const handleResolveDilemma = (choice: DilemmaChoice) => {
    retroAudio.play('click');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const e = choice.effects;
    next.player.relationships.coach = clamp100(next.player.relationships.coach + (e.coach ?? 0));
    next.player.relationships.teammates = clamp100(next.player.relationships.teammates + (e.teammates ?? 0));
    next.player.relationships.fans = clamp100(next.player.relationships.fans + (e.fans ?? 0));
    next.player.relationships.agent = clamp100(next.player.relationships.agent + (e.agent ?? 0));
    next.player.relationships.gpa =
      Math.round(Math.max(1.5, Math.min(4.0, next.player.relationships.gpa + (e.gpa ?? 0))) * 100) / 100;
    next.player.morale = clamp100(next.player.morale + (e.morale ?? 0));
    next.player.condition = clamp100(next.player.condition + (e.condition ?? 0));
    next.player.cash = Math.max(0, next.player.cash + (e.cash ?? 0));
    if (e.xp) {
      next.player.xp += e.xp;
      while (next.player.xp >= next.player.xpToNext) {
        next.player.xp -= next.player.xpToNext;
        next.player.level += 1;
        next.player.skillPoints += 1;
        next.player.xpToNext = calcNextLevelXp(next.player.xpToNext);
      }
    }
    next.pendingDilemma = null;
    setDilemmaFeedback(choice.outcomeText);
    onUpdateSave(next);
  };

  const handleUpgradeAttr = (attr: keyof PlayerAttributes) => {
    if (save.player.skillPoints <= 0) return;
    const curVal = save.player.attributes[attr] ?? 5;
    const maxVal = save.player.maxAttributes[attr] ?? 8;
    if (curVal >= maxVal) return;
    retroAudio.play('starrating');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.player.attributes[attr] = (next.player.attributes[attr] ?? 5) + 1;
    next.player.skillPoints -= 1;
    next.player.starRating = calculateStarRating(next.player.attributes, next.player.position);
    next.depthChartString = computeDepthChart(next).userString;
    onUpdateSave(next);
  };

  const handleDrinkNrg = () => {
    if (save.player.nrgDrinks <= 0 && save.player.cash < NRG_DRINK_PRICE) {
      retroAudio.play('error');
      return;
    }
    retroAudio.play('success');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    if (next.player.nrgDrinks > 0) {
      next.player.nrgDrinks -= 1;
    } else {
      next.player.cash -= NRG_DRINK_PRICE;
    }
    next.player.condition = clamp100(next.player.condition + 22);
    onUpdateSave(next);
  };

  const launchLivePractice = (drill: (typeof PRACTICE_DRILLS)[number]) => {
    const condCost = isCoach ? 0 : getEffectiveCondCost(drill.condCost);
    const gpaCost = !isCoach && save.era !== 'NFL' ? drill.gpaCost : 0;

    if (repsLeft <= 0) {
      retroAudio.play('error');
      setDrillBanner(`WEEKLY PRACTICE CAP REACHED (${MAX_WEEKLY_TRAINING_REPS}/${MAX_WEEKLY_TRAINING_REPS} REPS). PLAY THIS WEEK TO RESET.`);
      return;
    }
    if (!isCoach && (currentCond < condCost || currentCond < 15)) {
      retroAudio.play('error');
      setDrillBanner(`TOO FATIGUED (${currentCond}% COND). USE NRG OR REST ON PHONE.`);
      return;
    }
    if (!isCoach && hasAcademicBlock) {
      retroAudio.play('error');
      setDrillBanner(`GPA TOO LOW (${currentGpa.toFixed(2)}). STUDY IN PHONE -> HOME FIRST!`);
      return;
    }

    retroAudio.play('click');
    const prep = prepareRetroBowlPracticeDrill({
      teamId: save.teamId,
      position: save.player.position,
      drillType: drill.drillType,
      practiceSequence: drill.sequence,
      customField: save.customField,
      uniformChoice: save.uniformChoice,
      playerFirstName: save.player.firstName,
      playerLastName: save.player.lastName,
      playerJersey: save.player.jersey,
      playerSkinTone: save.player.skinTone,
      playerAttributes: {
        speed: save.player.attributes.speed,
        strength: save.player.attributes.strength,
        skill: save.player.attributes.skill,
        stamina: save.player.attributes.stamina,
        footballIq: save.player.attributes.footballIq ?? 5,
        clutch: save.player.attributes.clutch ?? 5,
      },
      musicEnabled: save.musicEnabled ?? true,
      sfxEnabled: save.sfxEnabled ?? true,
      camZoom: save.camZoom !== 'NORMAL',
    });
    setShowTrainingModal(false);
    setLivePracticeSession({
      drillType: drill.drillType,
      sequence: drill.sequence,
      snapshot: prep.snapshot,
      config: prep.config,
      title: drill.title,
      condCost,
      gpaCost,
    });
  };

  const handleCompleteLiveTraining = (payload: {
    sequence: string;
    xpEarned: number;
    condGain: number;
    clutchBonus?: number;
  }) => {
    retroAudio.play('starrating');
    const mult = 1 + drillXpBonusPct / 100;
    const isTwoMinWin = payload.sequence === 'TWO_MIN' || Boolean(payload.clutchBonus);
    const bonusCoachXp = isCoach && isTwoMinWin ? 25 : 0;
    const finalXp = Math.round(payload.xpEarned * mult) + bonusCoachXp;
    const condCost = livePracticeSession?.condCost ?? 8;
    const gpaCost = livePracticeSession?.gpaCost ?? 0;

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
    next.player.morale = clamp100(next.player.morale + 2);
    let clutchMsg = '';
    if (isCoach && isTwoMinWin) {
      const nextFo = next.frontOffice
        ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
        : getDefaultFrontOffice(next.era);
      nextFo.cc += 3;
      next.frontOffice = nextFo;
      next.roster.forEach((tm) => {
        tm.morale = clamp100(tm.morale + 3);
      });
      clutchMsg = ' · +3 CC · TEAM MORALE +3!';
    }
    if (!isCoach) {
      next.player.condition = clamp100(next.player.condition - condCost);
      if (next.era !== 'NFL' && gpaCost > 0) {
        next.player.relationships.gpa =
          Math.round(
            Math.max(1.5, Math.min(4.0, (Number(next.player.relationships.gpa) || 3.0) - gpaCost)) *
              100
          ) / 100;
      }
      if (isTwoMinWin) {
        const capClutch = next.player.maxAttributes.clutch ?? 10;
        const prevClutch = next.player.attributes.clutch ?? 5;
        if (prevClutch < capClutch) {
          next.player.attributes.clutch = Math.min(capClutch, prevClutch + (payload.clutchBonus ?? 1));
          next.player.starRating = calculateStarRating(next.player.attributes, next.player.position);
          clutchMsg = ' · +1 CLUTCH!';
        }
      }
    }
    next.player.xp += finalXp;
    let gainedSp = 0;
    while (next.player.xp >= next.player.xpToNext) {
      next.player.xp -= next.player.xpToNext;
      next.player.level += 1;
      if (!isCoach) {
        next.player.skillPoints += 1;
        gainedSp += 1;
      }
      next.player.xpToNext = calcNextLevelXp(next.player.xpToNext);
    }
    onUpdateSave(next);
    setLivePracticeSession(null);
    setDrillBanner(
      `PRACTICE COMPLETE: +${finalXp} XP${drillXpBonusPct > 0 ? ` (+${drillXpBonusPct}% BONUS)` : ''}${clutchMsg}${gainedSp > 0 ? ` · +${gainedSp} SP!` : ''}`
    );
  };

  if (livePracticeSession) {
    const oppPracticeTeam = getTeamByIdForEra(
      livePracticeSession.config.oppTeamId,
      save.era,
      save.selectedState
    );
    const qLenText =
      save.quarterLength === 2.5 ? '2:30' : `${save.quarterLength}:00`;
    const gpaSummary =
      livePracticeSession.gpaCost > 0
        ? ` & -${livePracticeSession.gpaCost.toFixed(2)} GPA`
        : '';
    return (
      <RetroBowlEngineFrame
        era={save.era}
        title={livePracticeSession.title}
        eraLabel={`PRACTICE REP ${Math.min(MAX_WEEKLY_TRAINING_REPS, repsUsed + 1)}/${MAX_WEEKLY_TRAINING_REPS}`}
        myTeam={myTeam}
        oppTeam={oppPracticeTeam}
        isHome={true}
        uniformChoice={save.uniformChoice}
        replaysMode="OFF"
        practiceMode={livePracticeSession.drillType}
        practiceSequence={livePracticeSession.sequence}
        practiceSummaryText={`THIS REP COSTS -${livePracticeSession.condCost} CONDITION${gpaSummary}. (${Math.max(0, repsLeft - 1)}/${MAX_WEEKLY_TRAINING_REPS} WEEKLY REPS LEFT AFTER CLAIMING)`}
        onPracticeComplete={handleCompleteLiveTraining}
        playerName={`${save.player.firstName} ${save.player.lastName}`}
        jersey={save.player.jersey}
        position={save.player.position}
        starRating={save.player.starRating}
        skinTone={save.player.skinTone}
        playerAttributes={save.player.attributes}
        quarterMinutes={save.quarterLength}
        customField={save.customField ?? buildDefaultFieldConfig(myTeam, 'SUN')}
        weatherLabel="CLEAR"
        difficultyLabel="PRACTICE"
        quarterLengthLabel={qLenText}
        preferredNetwork={save.preferredNetwork ?? 'AUTO'}
        onChangeNetwork={() => {}}
        initialSnapshot={livePracticeSession.snapshot}
        onSyncCompletedMatch={() => setLivePracticeSession(null)}
        onAbort={() => setLivePracticeSession(null)}
      />
    );
  }

  const starterLabel = isCoach
    ? `HC ${myTeam.shortName.toUpperCase()}`
    : userInjuryWeeks > 0
      ? `INJURED · ${userInjuryWeeks} WK`
      : `${save.player.position}${depthSummary.userString} ${
          depthSummary.userString === 1
            ? 'STARTER'
            : depthSummary.userString === 2
              ? 'BACKUP'
              : 'RESERVE'
        }`;

  const starterColor =
    !isCoach && userInjuryWeeks > 0
      ? '#FCA5A5'
      : !isCoach && depthSummary.userString >= 2
        ? '#FDE047'
        : '#6EE7B7';

  const readinessCopy = !nextGame
    ? 'Season complete — check recap'
    : !isCoach && userInjuryWeeks > 0
      ? 'Sidelined until cleared'
      : !isCoach && currentCond < 40
        ? 'Low stamina — rest or NRG'
        : !isCoach && hasAcademicBlock
          ? 'Academic warning — study up'
          : isCoach
            ? coachSecurity < 35
              ? 'Hot seat — win now'
              : coachSecurity >= 75
                ? 'AD backing strong'
                : 'Ready for game day'
            : 'Ready for game day';

  const recap = save.lastWeekRecap;
  const recapParts: string[] = [];
  if (recap) {
    if (recap.moodDelta) recapParts.push(`MORALE ${recap.moodDelta > 0 ? '+' : ''}${recap.moodDelta}`);
    if (!isCoach && recap.moneyDelta) recapParts.push(`MONEY ${recap.moneyDelta > 0 ? '+' : ''}${recap.moneyDelta}`);
    if (!isCoach && recap.followersDelta) recapParts.push(`FOL +${recap.followersDelta}`);
    if (!isCoach && recap.trustDelta) recapParts.push(`TRUST ${recap.trustDelta > 0 ? '+' : ''}${recap.trustDelta}`);
  }
  const recapLine =
    recapParts.length > 0
      ? `RECAP  ${recapParts.join('  ·  ')}`
      : isCoach
        ? `RECORD ${myRow.wins}-${myRow.losses}  ·  ${fo.cc} CC  ·  ${safeEra === 'NFL' ? 'OWNER' : 'AD'} SEC ${coachSecurity}%`
        : `BANK $${(Number(save.player.cash) || 0).toLocaleString()}  ·  REPS ${repsLeft}/${MAX_WEEKLY_TRAINING_REPS}  ·  FOL ${life.followers.toLocaleString()}`;

  const navTiles: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    highlight?: boolean;
    onClick: () => void;
  }> = isCoach
    ? [
        {
          id: 'ROSTER',
          label: 'ROSTER',
          icon: <PixelPersonIcon size={24} />,
          highlight: true,
          onClick: () => {
            retroAudio.play('click');
            onOpenRoster?.();
          },
        },
        {
          id: 'OFFICE',
          label: safeEra === 'NFL' ? 'FRONT OFF' : 'OFFICE',
          icon: <PixelBannerIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            onOpenFrontOffice?.();
          },
        },
        {
          id: 'JOB_SECURITY',
          label: 'JOB SEC',
          icon: <PixelMedalIcon size={24} />,
          badge: coachSecurity < 40 ? 1 : undefined,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenJobSecurity) onOpenJobSecurity();
            else onOpenFrontOffice?.();
          },
        },
        {
          id: 'COACH_DEV',
          label: 'COACH DEV',
          icon: <PixelTrophyIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenCoachDev) onOpenCoachDev();
            else onOpenFrontOffice?.();
          },
        },
        {
          id: 'STAFF',
          label: 'STAFF',
          icon: <PixelHelmetIcon size={24} stripe={uni.logo || '#FFFFFF'} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenAvailableStaff) onOpenAvailableStaff();
            else onOpenFrontOffice?.();
          },
        },
        {
          id: 'RECRUITING',
          label: safeEra === 'NFL' ? 'DRAFT' : safeEra === 'HIGH_SCHOOL' ? 'SCOUT' : 'RECRUIT',
          icon: <PixelPencilIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            setHubGmTab('DRAFT_BOARD');
          },
        },
        {
          id: 'PLAYBOOK',
          label: 'PLAYBOOK',
          icon: <PixelFootballIcon size={26} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenPlaybook) onOpenPlaybook();
            else onOpenFrontOffice?.();
          },
        },
        {
          id: 'PRACTICE',
          label: 'PRACTICE',
          icon: <PixelConeIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            setShowTrainingModal(true);
          },
        },
        {
          id: 'DEPTH',
          label: 'DEPTH',
          icon: <PixelHelmetIcon size={24} stripe={uni.stripe || '#E8C14B'} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenDepthChart) onOpenDepthChart();
            else onOpenRoster?.();
          },
        },
        {
          id: 'YEARBOOK',
          label: 'YEARBOOK',
          icon: <PixelTrophyIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenHallOfFame) onOpenHallOfFame();
            else onOpenTrophyCase?.();
          },
        },
      ]
    : [
        {
          id: 'MY_PLAYER',
          label: 'MY PLAYER',
          icon: <PixelPersonIcon size={24} />,
          badge: save.player.skillPoints > 0 ? save.player.skillPoints : undefined,
          highlight: true,
          onClick: () => {
            retroAudio.play('click');
            if (save.player.skillPoints > 0) setShowLevelUpModal(true);
            else onOpenRoster?.();
          },
        },
        {
          id: 'PLAYBOOK',
          label: 'PLAYBOOK',
          icon: <PixelFootballIcon size={26} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenPlaybook) onOpenPlaybook();
            else onOpenFrontOffice?.();
          },
        },
        {
          id: 'PRACTICE',
          label: 'PRACTICE',
          icon: <PixelConeIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            setShowTrainingModal(true);
          },
        },
        {
          id: 'DEPTH',
          label: 'DEPTH',
          icon: <PixelHelmetIcon size={24} stripe={uni.logo || '#FFFFFF'} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenDepthChart) onOpenDepthChart();
            else onOpenRoster?.();
          },
        },
        {
          id: 'LEAGUE',
          label: 'LEAGUE',
          icon: <PixelTrophyIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            onOpenStandings?.();
          },
        },
        {
          id: 'MESSAGES',
          label: 'MESSAGES',
          icon: <PixelPencilIcon size={24} />,
          badge: unreadMsgCount > 0 ? unreadMsgCount : undefined,
          onClick: () => {
            retroAudio.play('click');
            onOpenPhone?.('MESSAGES');
          },
        },
        {
          id: 'PHONE',
          label: 'PHONE',
          icon: <PixelPhoneHandIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            onOpenPhone?.('HOME_GRID');
          },
        },
        {
          id: 'LIFESTYLE',
          label: 'SHOP',
          icon: <PixelCartIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            onOpenShop?.();
          },
        },
        {
          id: 'AWARDS',
          label: 'AWARDS',
          icon: <PixelMedalIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenHallOfFame) onOpenHallOfFame();
            else onOpenTrophyCase?.();
          },
        },
        {
          id: 'LEGACY',
          label: 'LEGACY',
          icon: <PixelBannerIcon size={24} />,
          onClick: () => {
            retroAudio.play('click');
            if (onOpenTrophyCase) onOpenTrophyCase();
            else onOpenHallOfFame?.();
          },
        },
      ];

  const coreAttrs: Array<{ label: string; value: number }> = isCoach
    ? [
        { label: 'OFF', value: Math.max(1, Math.min(10, Math.round(teamStarRatings.off * 2))) },
        { label: 'DEF', value: Math.max(1, Math.min(10, Math.round(teamStarRatings.def * 2))) },
        { label: 'MOR', value: Math.max(1, Math.min(10, Math.round(currentMood / 10))) },
        { label: 'SEC', value: Math.max(1, Math.min(10, Math.round(coachSecurity / 10))) },
      ]
    : [
        { label: 'SKL', value: save.player.attributes.skill ?? 5 },
        { label: 'SPD', value: save.player.attributes.speed ?? 5 },
        { label: 'STR', value: save.player.attributes.strength ?? 5 },
        { label: 'STA', value: save.player.attributes.stamina ?? 5 },
      ];

  const fansPct = clamp100(save.player.relationships.fans);
  const standingsHeading =
    safeEra === 'NFL'
      ? formatDivisionTitle(myTeam.conference, myTeam.division)
      : myTeam.conference.toUpperCase();

  return (
    <div
      className="flex-1 w-full min-h-full flex flex-col select-none"
      style={{ backgroundColor: theme.bg, ['--rb-stage-bg' as string]: theme.bg }}
    >
      {/* Top MY CAREER Header Bar with CC, $Cash, NRG, LVL/SP, and 7 FREE Action Blocks */}
      <div
        className="w-full px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 border-b-2 border-black/45"
        style={{ backgroundColor: theme.dark }}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {onSaveAndExit && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onSaveAndExit();
              }}
              className="rb-pixel-btn bg-[#4A325A] hover:bg-[#5D3F71] text-[#E8C14B] px-2.5 py-1 text-[9px] shrink-0"
              title="Save and exit to Modes menu"
            >
              ◀ MODES
            </button>
          )}
          <span className="text-base sm:text-xl text-white rb-shadow tracking-wider truncate">
            {isCoach ? 'COACH MODE' : 'MY CAREER'}
          </span>
          {safeEra === 'COLLEGE' && myTeamRank.rank <= 25 && (
            <span className="px-1.5 py-0.5 bg-[#E8C14B] text-black text-[10px] border border-black rb-no-text-shadow">
              #{myTeamRank.rank}
            </span>
          )}
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-black/40 border border-white/60 text-[10px] text-[#E8C14B] tabular-nums"
            title="Coach Credits"
          >
            <span className="rb-coin inline-block w-2.5 h-2.5 bg-[#E8C14B] border border-black" />
            {fo.cc} CC
          </span>
          {isCoach ? (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                if (onOpenJobSecurity) onOpenJobSecurity();
                else onOpenFrontOffice?.();
              }}
              className={`px-2 py-0.5 border text-[10px] tabular-nums cursor-pointer ${
                coachSecurity < 35
                  ? 'bg-[#7F1D1D] border-[#FCA5A5] text-[#FCA5A5]'
                  : coachSecurity >= 75
                    ? 'bg-[#14532D] border-[#4ADE80] text-[#86EFAC]'
                    : 'bg-black/45 border-[#E8C14B] text-[#E8C14B]'
              }`}
              title="Open Job Security Dashboard"
            >
              {safeEra === 'NFL' ? 'OWNER' : 'AD'} SEC {coachSecurity}%
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  onOpenShop?.();
                }}
                className="px-2 py-0.5 bg-[#14532D] hover:brightness-110 border border-[#4ADE80] text-[10px] text-[#86EFAC] tabular-nums cursor-pointer"
                title="Open Lifestyle Shop"
              >
                ${(Number(save.player.cash) || 0).toLocaleString()}
              </button>
              <button
                type="button"
                onClick={handleDrinkNrg}
                className="px-2 py-0.5 bg-black/45 hover:brightness-110 border border-white/55 text-[10px] text-[#38BDF8] tabular-nums cursor-pointer"
                title={`Use Energy Drink (+22% COND, ${save.player.nrgDrinks} owned / $${NRG_DRINK_PRICE})`}
              >
                {currentCond}% NRG({save.player.nrgDrinks})
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              if (!isCoach) setShowLevelUpModal(true);
              else if (onOpenCoachDev) onOpenCoachDev();
            }}
            className={`px-2 py-0.5 border text-[10px] tabular-nums cursor-pointer ${
              !isCoach && save.player.skillPoints > 0
                ? 'bg-[#E8C14B] text-black border-white rb-no-text-shadow'
                : 'bg-black/40 text-white border-white/50'
            }`}
            title={isCoach ? 'Open Coach Development' : 'Player Level & Skill Points'}
          >
            {isCoach ? `HC YR ${save.seasonNumber}` : `LVL ${save.player.level}`}
            {!isCoach && save.player.skillPoints > 0 ? ` (+${save.player.skillPoints} SP)` : ''}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            retroAudio.play('click');
            onOpenPhone?.('MESSAGES');
          }}
          title="Open Phone / Messages to spend free action points"
          className="cursor-pointer hover:brightness-110 shrink-0"
        >
          <FreeActionBlocks
            free={freeActions}
            max={MAX_WEEKLY_ACTION_POINTS}
            filledColor="#E8C14B"
            emptyColor="rgba(255,255,255,0.22)"
          />
        </button>
      </div>

      {/* Main Scrollable MY CAREER Body */}
      <div className="w-full max-w-[1220px] mx-auto px-3 sm:px-6 py-3 flex flex-col gap-3">
        {/* Feedback Banners */}
        {drillBanner && (
          <div className="bg-black/50 border-2 border-[#4ADE80] px-3 py-1.5 text-[10px] text-[#86EFAC] flex items-center justify-between">
            <span className="truncate">{drillBanner}</span>
            <button
              type="button"
              onClick={() => setDrillBanner(null)}
              className="text-[#E8C14B] ml-2 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        {dilemmaFeedback && (
          <div className="bg-black/50 border-2 border-[#E8C14B] px-3 py-1.5 text-[10px] text-[#E8C14B] flex items-center justify-between">
            <span className="truncate">{dilemmaFeedback}</span>
            <button
              type="button"
              onClick={() => setDilemmaFeedback(null)}
              className="text-white ml-2 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        {/* Injury & Depth Chart Alert Banners */}
        {!isCoach && userInjuryWeeks > 0 && (
          <div className="bg-[#7F1D1D] border-2 border-[#FCA5A5] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-white">
            <span>
              INJURY REPORT: SIDELINED ({save.player.injuryType || 'LOWER BODY'}) — {userInjuryWeeks} WK{userInjuryWeeks > 1 ? 'S' : ''} REMAINING
            </span>
            <button
              type="button"
              onClick={() => onOpenDepthChart?.()}
              className="px-2 py-0.5 bg-black/45 border border-white text-[#FDE047] cursor-pointer"
            >
              VIEW DEPTH
            </button>
          </div>
        )}
        {!isCoach && userInjuryWeeks === 0 && depthSummary.userString >= 2 && (
          <div className="bg-[#78350F] border-2 border-[#FDE047] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#FEF08A]">
            <span>
              DEPTH CHART ALERT: LISTED #{depthSummary.userString} STRING ({depthSummary.userString === 2 ? 'BACKUP' : 'RESERVE'}). TRAIN &amp; BOOST TRUST TO WIN #1!
            </span>
            <button
              type="button"
              onClick={() => onOpenDepthChart?.()}
              className="px-2 py-0.5 bg-black/45 border border-[#FDE047] text-white cursor-pointer"
            >
              DEPTH CHART
            </button>
          </div>
        )}
        {depthSummary.injuredStarterCount > 0 && (
          <div className="bg-[#451A03] border border-[#FB923C] px-3 py-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#FED7AA]">
            <span>
              TEAM INJURY REPORT: {depthSummary.injuredStarterCount} STARTER{depthSummary.injuredStarterCount > 1 ? 'S' : ''} OUT — NEXT MAN UP ACTIVE
            </span>
            <button
              type="button"
              onClick={() => onOpenDepthChart?.()}
              className="underline text-[#FDE047] cursor-pointer"
            >
              CHECK ROSTER
            </button>
          </div>
        )}

        {/* 2-Column Hero MY CAREER Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT COLUMN: Hero Player Portrait + Side Sprite + Name/OVR/Class + 4 Attribute Bars + Back/Settings/FO */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-2.5 min-h-0">
            {/* Hero Player Showcase */}
            <div className="flex flex-col flex-1 justify-end min-h-[140px]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm sm:text-base text-white rb-shadow tracking-wider">
                  {isCoach ? `HC ${myTeam.shortName.toUpperCase()}` : `#${save.player.jersey} ${save.player.position}`}
                </span>
                <span className="text-[10px] text-[#E8C14B] tracking-wider">
                  {save.era === 'HIGH_SCHOOL' ? 'HIGH SCHOOL' : save.era === 'COLLEGE' ? 'COLLEGE' : 'PRO NFL'}
                </span>
              </div>
              <div className="flex items-end justify-center gap-4 px-2 pb-1">
                <PixelPortrait
                  skinTone={save.player.skinTone}
                  hairColor={save.player.hairColor}
                  faceStyle={save.player.faceStyle}
                  jerseyColor={uni.shirt}
                  sleeveColor={uni.sleeve}
                  helmetColor={uni.helmet}
                  isCoach={isCoach}
                  size={100}
                  transparent
                />
                {!isCoach && (
                  <PixelSidePlayer
                    uniform={uni}
                    skinTone={save.player.skinTone}
                    size={86}
                  />
                )}
              </div>
            </div>

            {/* Player Identity & OVR Box */}
            <div
              className="p-3 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 space-y-2.5"
              style={{ backgroundColor: theme.dark }}
            >
              <div className="text-center">
                <div className="text-base sm:text-xl text-white rb-shadow truncate tracking-wide">
                  {save.player.firstName.toUpperCase()} {save.player.lastName.toUpperCase()}
                </div>
                <div className="text-[11px] sm:text-xs text-[#E8C14B] tracking-widest mt-0.5 truncate">
                  {isCoach
                    ? (save.coachScheme ?? 'PRO_STYLE').replace(/_/g, ' ')
                    : save.player.archetype.toUpperCase().replace('TECHNICIAN', 'TECH')}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-1">
                <div className="shrink-0">
                  <TeamLogo team={myTeam} size="md" />
                </div>
                <div className="flex flex-col items-center">
                  {isCoach ? (
                    <>
                      <span className="text-3xl sm:text-4xl text-[#E8C14B] leading-none rb-shadow tabular-nums">
                        {myRow.wins}-{myRow.losses}
                      </span>
                      <span className="text-[9px] text-white/85 mt-1 tracking-wider tabular-nums">
                        SEASON RECORD
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-3xl sm:text-4xl text-[#E8C14B] leading-none rb-shadow tabular-nums">
                        {ovr}
                      </span>
                      <span className="text-[9px] text-white/85 mt-1 tracking-wider tabular-nums">
                        OVR {potOvr} POT
                      </span>
                    </>
                  )}
                </div>
                <div className="w-11 h-11 border-2 border-[#E8C14B] bg-black/35 flex items-center justify-center text-base text-[#E8C14B] rb-shadow shrink-0">
                  {isCoach ? 'HC' : classBadge}
                </div>
              </div>

              {/* 4 Horizontal Mint-Green Attribute Bars */}
              <div className="space-y-1.5 pt-1">
                {coreAttrs.map((a) => (
                  <div key={a.label} className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="w-9 text-white/85 text-[11px]">{a.label}</span>
                    <div className="flex-1 h-2.5 bg-black/50 border border-black/40 overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.max(10, Math.min(100, a.value * 10))}%`,
                          backgroundColor: '#7CE8A8',
                        }}
                      />
                    </div>
                    <span className="w-4 text-right text-white text-[11px]">{a.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom-Left Back, Settings, and Direct Front Office / Playbook buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  onOpenSaveSlots?.();
                }}
                title="Save & Return to Slots"
                aria-label="Back to Save Slots"
                className="w-10 h-10 flex items-center justify-center border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 cursor-pointer hover:brightness-110"
                style={{ backgroundColor: theme.tile, borderTopColor: theme.borderHi, borderLeftColor: theme.borderHi }}
              >
                <PixelBackArrow size={18} />
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  onOpenOptions?.();
                }}
                title="Settings"
                aria-label="Settings"
                className="w-10 h-10 flex items-center justify-center border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 cursor-pointer hover:brightness-110"
                style={{ backgroundColor: theme.tile, borderTopColor: theme.borderHi, borderLeftColor: theme.borderHi }}
              >
                <PixelWrench size={18} />
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  onOpenFrontOffice?.();
                }}
                className="flex-1 h-10 px-2.5 flex items-center justify-center border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] text-[#E8C14B] rb-shadow tracking-wider cursor-pointer hover:brightness-110 whitespace-nowrap"
                style={{ backgroundColor: theme.tile, borderTopColor: theme.borderHi, borderLeftColor: theme.borderHi }}
              >
                {isCoach && safeEra !== 'NFL' ? 'ATHLETICS OFFICE' : 'FRONT OFFICE'}
              </button>
              {!isCoach && save.era !== 'HIGH_SCHOOL' && (
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setShowContractModal(true);
                  }}
                  className="h-10 px-2.5 flex items-center justify-center border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] text-[#7CE8A8] rb-shadow tracking-wider cursor-pointer hover:brightness-110 whitespace-nowrap"
                  style={{ backgroundColor: theme.tile, borderTopColor: theme.borderHi, borderLeftColor: theme.borderHi }}
                >
                  {save.era === 'NFL' ? 'CONTRACT' : 'NIL DEAL'}
                </button>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Matchup Card + Status + 4 Gauges + 5x2 Tile Grid + CONTINUE + RECAP */}
          <div className="lg:col-span-8 flex flex-col justify-between gap-2.5 min-h-0">
            {/* Matchup Card with Top Gold YEAR X WEEK Y Tab */}
            <div className="relative pt-3 shrink-0">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 z-10 px-5 py-0.5 bg-[#E8C14B] border border-black text-[11px] sm:text-xs text-[#0B1E46] rb-no-text-shadow whitespace-nowrap tracking-wider">
                {nextGame?.isPlayoff && nextGame.playoffRoundName
                  ? nextGame.playoffRoundName.toUpperCase()
                  : `YEAR ${save.seasonNumber} WEEK ${save.week}`}
              </div>
              <div
                className="px-4 sm:px-6 pt-5 pb-3.5 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 flex items-center justify-between gap-3"
                style={{ backgroundColor: theme.dark }}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <TeamLogo team={myTeam} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm sm:text-lg text-white rb-shadow truncate">
                      {myTeam.name.toUpperCase()}
                    </div>
                    <div className="text-xs sm:text-sm text-white/85 tabular-nums">
                      {myRow.wins}-{myRow.losses}
                    </div>
                  </div>
                </div>

                <div className="text-xs sm:text-sm text-[#E8C14B] rb-shadow px-2 shrink-0">
                  {nextGame ? (nextGame.isHome ? 'VS' : 'AT') : 'FINAL'}
                </div>

                {oppTeam && oppRow ? (
                  <div className="flex items-center justify-end gap-3 min-w-0 flex-1 text-right">
                    <div className="min-w-0">
                      <div className="text-sm sm:text-lg text-white rb-shadow truncate">
                        {oppTeam.name.toUpperCase()}
                      </div>
                      <div className="text-xs sm:text-sm text-white/85 tabular-nums">
                        {oppRow.wins}-{oppRow.losses}
                      </div>
                    </div>
                    <TeamLogo team={oppTeam} size="md" />
                  </div>
                ) : (
                  <div className="flex-1 text-right text-xs text-white/80">
                    SEASON COMPLETE
                  </div>
                )}
              </div>
            </div>

            {/* Starter Status & Readiness Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 shrink-0">
              <span
                className="text-xs sm:text-sm tracking-wider rb-shadow"
                style={{ color: starterColor }}
              >
                {starterLabel}
              </span>
              <span className="text-xs sm:text-sm text-[#E0F2FE] normal-case">
                {readinessCopy}
              </span>
            </div>

            {/* 4 Horizontal Gauges Row: Coach (OFFENSE | DEFENSE | MORALE | JOB SEC) vs Player (CONDITION | COACH TRUST | MOOD | GPA/HYPE) */}
            {isCoach ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-center px-1 py-1 shrink-0">
                <div className="flex items-center gap-2">
                  <PixelFootballIcon size={18} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] text-white/85 truncate">OFFENSE</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="flex-1 h-2 bg-black/50">
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.min(100, teamStarRatings.off * 20)}%`,
                            backgroundColor: '#5CC8FF',
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-white tabular-nums">
                        {teamStarRatings.off.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <PixelHelmetIcon size={18} stripe={uni.logo || '#FFFFFF'} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] text-white/85 truncate">DEFENSE</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="flex-1 h-2 bg-black/50">
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.min(100, teamStarRatings.def * 20)}%`,
                            backgroundColor: '#7CE8A8',
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-white tabular-nums">
                        {teamStarRatings.def.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <PixelFaceIcon size={20} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] text-white/85 truncate">MORALE</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="flex-1 h-2 bg-black/50">
                        <div
                          className="h-full"
                          style={{ width: `${currentMood}%`, backgroundColor: '#C4B5FD' }}
                        />
                      </div>
                      <span className="text-[11px] text-white tabular-nums">{currentMood}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    if (onOpenJobSecurity) onOpenJobSecurity();
                    else onOpenFrontOffice?.();
                  }}
                  className="flex flex-col items-end sm:items-center justify-center cursor-pointer hover:brightness-110"
                >
                  <span className="text-[9px] text-white/85">JOB SEC</span>
                  <span
                    className={`text-sm sm:text-base rb-shadow tabular-nums leading-tight ${
                      coachSecurity < 35
                        ? 'text-[#F87171]'
                        : coachSecurity >= 75
                          ? 'text-[#4ADE80]'
                          : 'text-[#E8C14B]'
                    }`}
                  >
                    {coachSecurity}%
                  </span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-center px-1 py-1 shrink-0">
                <button
                  type="button"
                  onClick={handleDrinkNrg}
                  title={`Tap to use NRG drink (${save.player.nrgDrinks} left)`}
                  className="flex items-center gap-2 text-left cursor-pointer hover:brightness-110"
                >
                  <PixelMedCrossIcon size={20} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] text-white/85 truncate">CONDITION</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="flex-1 h-2 bg-black/50">
                        <div
                          className="h-full"
                          style={{
                            width: `${currentCond}%`,
                            backgroundColor: currentCond < 40 ? '#F87171' : '#FCA5A5',
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-white tabular-nums">{currentCond}</span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2">
                  <PixelPersonIcon size={18} color="#FFFFFF" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] text-white/85 truncate">COACH TRUST</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="flex-1 h-2 bg-black/50">
                        <div
                          className="h-full"
                          style={{ width: `${currentTrust}%`, backgroundColor: '#FDE68A' }}
                        />
                      </div>
                      <span className="text-[11px] text-white tabular-nums">{currentTrust}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <PixelFaceIcon size={20} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] text-white/85 truncate">MOOD</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="flex-1 h-2 bg-black/50">
                        <div
                          className="h-full"
                          style={{ width: `${currentMood}%`, backgroundColor: '#C4B5FD' }}
                        />
                      </div>
                      <span className="text-[11px] text-white tabular-nums">{currentMood}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end sm:items-center justify-center">
                  <span className="text-[9px] text-white/85">
                    {save.era === 'NFL' ? 'HYPE' : 'GPA'}
                  </span>
                  <span className="text-sm sm:text-base text-white rb-shadow tabular-nums leading-tight">
                    {save.era === 'NFL' ? life.hype : currentGpa.toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {/* 5 x 2 Pixel-Icon Action Tile Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 flex-1 min-h-0 content-stretch">
              {navTiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={tile.onClick}
                  className={`relative flex flex-col items-center justify-center gap-1.5 p-2.5 cursor-pointer transition-transform active:translate-y-[1px] hover:brightness-110 ${
                    tile.highlight
                      ? 'border-2 border-white'
                      : 'border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60'
                  }`}
                  style={{
                    backgroundColor: theme.tile,
                    borderTopColor: tile.highlight ? '#FFFFFF' : theme.borderHi,
                    borderLeftColor: tile.highlight ? '#FFFFFF' : theme.borderHi,
                  }}
                >
                  {tile.badge !== undefined && tile.badge > 0 && (
                    <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 bg-white text-black text-[10px] border border-black flex items-center justify-center tabular-nums rb-no-text-shadow">
                      {tile.badge}
                    </span>
                  )}
                  <div className="flex items-center justify-center">{tile.icon}</div>
                  <span className="text-[10px] sm:text-[11px] text-white rb-shadow tracking-wider whitespace-nowrap">
                    {tile.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Direct Front Office & GM Quick Strip (Surface key tools directly from Hub) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 shrink-0">
              {isCoach ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setHubGmTab('DRAFT_BOARD');
                    }}
                    className="rb-pixel-btn bg-[#2563EB] text-white px-2.5 py-1.5 text-[9px]"
                  >
                    {safeEra === 'NFL' ? 'DRAFT BOARD' : safeEra === 'HIGH_SCHOOL' ? 'SCOUTING' : 'RECRUITING'}
                  </button>
                  {safeEra === 'NFL' && (
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setHubGmTab('TRADES');
                      }}
                      className="rb-pixel-btn bg-[#B45309] text-white px-2.5 py-1.5 text-[9px]"
                    >
                      TRADES
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setHubGmTab('FANTASY');
                    }}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1.5 text-[9px]"
                  >
                    FANTASY DRAFT
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      if (onOpenFrontOfficeSection) {
                        onOpenFrontOfficeSection(safeEra === 'NFL' ? 'FREE_AGENTS' : 'PORTAL');
                      } else {
                        onOpenFrontOffice?.();
                      }
                    }}
                    className="rb-pixel-btn bg-[#0F766E] text-white px-2.5 py-1.5 text-[9px]"
                  >
                    {safeEra === 'NFL' ? 'FREE AGENTS' : safeEra === 'HIGH_SCHOOL' ? 'TRANSFERS' : 'PORTAL'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      onOpenRoster?.();
                    }}
                    className="rb-pixel-btn bg-[#4A325A] text-[#E8C14B] px-2.5 py-1.5 text-[9px]"
                  >
                    + CUSTOM PLAYER
                  </button>
                </>
              ) : (
                <>
                  {(safeEra === 'NFL' || safeEra === 'COLLEGE') && (
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setHubGmTab('FANTASY');
                      }}
                      className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1.5 text-[9px]"
                    >
                      FANTASY DRAFT
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      onOpenRoster?.();
                    }}
                    className="rb-pixel-btn bg-[#4A325A] text-[#E8C14B] px-2.5 py-1.5 text-[9px]"
                  >
                    TEAM &amp; CUSTOM PLAYER
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      if (onOpenFrontOfficeSection && safeEra !== 'NFL') {
                        onOpenFrontOfficeSection('PORTAL');
                      } else {
                        onOpenFrontOffice?.();
                      }
                    }}
                    className="rb-pixel-btn bg-[#0F766E] text-white px-2.5 py-1.5 text-[9px]"
                  >
                    {safeEra === 'HIGH_SCHOOL' ? 'OFFERS' : safeEra === 'COLLEGE' ? 'NIL & PORTAL' : 'FREE AGENTS'}
                  </button>
                </>
              )}
            </div>

            {/* Wide Gold CONTINUE Game Bar + GAMECAST */}
            <div className="w-full flex items-stretch gap-2 shrink-0">
              <button
                type="button"
                onClick={onPlayGame}
                disabled={!nextGame}
                className="flex-1 px-4 sm:px-6 py-3 bg-[#E3C884] hover:bg-[#ECD497] border-t-2 border-l-2 border-[#FFF1C4] border-b-2 border-r-2 border-b-[#8A6D2D] border-r-[#8A6D2D] flex items-center justify-between gap-2 cursor-pointer disabled:opacity-50 active:translate-y-[1px] min-w-0"
              >
                <span className="text-base sm:text-xl text-[#172554] tracking-wider rb-no-text-shadow">
                  CONTINUE
                </span>
                <span className="text-[10px] sm:text-sm text-[#1E3A8A] tracking-wide rb-no-text-shadow truncate">
                  {oppTeam
                    ? `${nextGame?.isHome ? 'VS' : 'AT'} ${oppTeam.name.toUpperCase()}`
                    : 'SEASON END'}
                </span>
              </button>
              {nextGame && oppTeam && (
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setShowGamecast(true);
                  }}
                  className="px-3 sm:px-4 bg-[#2855FF] hover:bg-[#3A68FF] border-t-2 border-l-2 border-[#93C5FD] border-b-2 border-r-2 border-b-[#1E3A8A] border-r-[#1E3A8A] text-white text-[9px] sm:text-[10px] tracking-wider cursor-pointer active:translate-y-[1px] shrink-0"
                  title="Watch & sim live field Gamecast, coach tendencies, watch defense, or jump in"
                >
                  GAMECAST
                </button>
              )}
            </div>

            {/* Bottom RECAP Bar */}
            <div
              className="w-full px-4 py-1.5 border border-black/45 text-center text-[10px] sm:text-xs text-white rb-shadow tracking-wider tabular-nums shrink-0 truncate"
              style={{ backgroundColor: theme.dark }}
            >
              {recapLine}
            </div>
          </div>
        </div>

        {/* Classic Gold 3-Week Timeline Strip with TeamLogos */}
        <div className="w-full bg-[#C9C112] border-y-2 border-black py-2 px-3 sm:px-5 shadow-[0_3px_0_rgba(0,0,0,0.45)]">
          <div className="relative grid grid-cols-3 gap-2 items-center">
            <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-[3px] bg-black/55 pointer-events-none" />
            {timelineGames.map((g, idx) => {
              if (!g) {
                return (
                  <div key={`empty_tl_${idx}`} className="relative z-10 flex flex-col items-center text-center opacity-55">
                    <span className="text-[9px] text-black rb-no-text-shadow">—</span>
                    <span className="w-6 h-3 rounded-full bg-black/35 border border-black my-1" />
                    <span className="text-[9px] text-black rb-no-text-shadow">BYE</span>
                  </div>
                );
              }
              const opp = getTeamByIdForEra(g.opponentId, safeEra, save.selectedState);
              const isCurrent = nextGame && g.week === nextGame.week;
              const won = g.played && (g.playerTeamScore ?? 0) > (g.opponentScore ?? 0);
              const markerColor = g.played
                ? won
                  ? '#22C55E'
                  : '#EF4444'
                : isCurrent
                  ? '#FFFFFF'
                  : '#94A3B8';
              return (
                <button
                  key={`tl_${g.week}_${g.opponentId}`}
                  type="button"
                  onClick={() => {
                    if (isCurrent) onPlayGame();
                  }}
                  className={`relative z-10 flex flex-col items-center text-center gap-0.5 ${isCurrent ? 'cursor-pointer hover:brightness-105' : 'cursor-default'}`}
                >
                  <span className="text-[9px] sm:text-[10px] text-black rb-no-text-shadow tracking-wider">
                    WEEK {g.week}
                  </span>
                  <div className="flex items-center justify-center gap-1.5 bg-black/80 px-2 py-0.5 border border-black">
                    <TeamLogo team={opp} size="xs" />
                    <span className="text-[9px] sm:text-[10px] text-white truncate max-w-[95px]">
                      {g.isHome ? 'VS' : 'AT'} {opp.shortName.toUpperCase()}
                    </span>
                  </div>
                  <span
                    className="w-7 h-3 border-2 border-black my-0.5 inline-block"
                    style={{ backgroundColor: markerColor }}
                  />
                  <span className="text-[9px] sm:text-[10px] text-black rb-no-text-shadow font-bold tabular-nums">
                    {g.played
                      ? `${won ? 'W' : 'L'} ${g.playerTeamScore ?? 0}-${g.opponentScore ?? 0}`
                      : isCurrent
                        ? 'PLAY ▶'
                        : 'UPCOMING'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Restored Standings / HS Recruiting Board + Fans/Morale/Offense/Defense Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pb-2">
          {/* Left 7 cols: HS Recruiting Board OR Division/Conference Standings with TeamLogos */}
          <div
            className="lg:col-span-7 p-3 border-t border-l border-white/20 border-b-2 border-r-2 border-b-black/60 border-r-black/60 space-y-2"
            style={{ backgroundColor: theme.dark }}
          >
            {showHsRecruiting && recruitingEval ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-1.5">
                  <span className="text-xs text-[#E8C14B] tracking-wider">
                    COLLEGE RECRUITING BOARD
                  </span>
                  <span className="text-[10px] text-white flex items-center gap-1.5">
                    YOUR STOCK: <PixelStars rating={recruitingEval.stars} size={11} />
                  </span>
                </div>
                <div className="text-[9px] text-white/80">
                  {recruitingEval.tierLabel} · {recruitingEval.highlightsSummary}
                </div>
                <div className="space-y-1.5">
                  {hsOffers.map((off) => {
                    const colTeam = getTeamByIdForEra(off.teamId, 'COLLEGE');
                    const interestPct = Math.min(100, Math.max(38, recruitingEval.score + (off.role === 'Starter' ? 12 : 4)));
                    return (
                      <div
                        key={off.id}
                        className="flex flex-wrap items-center justify-between gap-2 bg-black/30 border border-white/15 px-2.5 py-1.5"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <TeamLogo team={colTeam} size="xs" />
                          <div className="min-w-0">
                            <div className="text-[10px] text-white truncate">
                              {colTeam.name.toUpperCase()}
                            </div>
                            <div className="text-[8px] text-[#E8C14B] truncate">
                              {off.type.replace('_', ' ')} · {off.role.toUpperCase()} · NIL ${(off.salaryOrNil || 0).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="w-24 sm:w-28 shrink-0">
                          <div className="flex justify-between text-[8px] text-white/75 mb-0.5">
                            <span>INT</span>
                            <span>{interestPct}%</span>
                          </div>
                          <TrackBar value={Math.round(interestPct / 10)} max={10} cap={10} heightClass="h-2.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-1.5">
                  <span className="text-xs text-[#E8C14B] tracking-wider">
                    {standingsHeading} STANDINGS
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenStandings?.()}
                    className="text-[9px] text-white/85 hover:text-[#E8C14B] underline cursor-pointer"
                  >
                    FULL STANDINGS ▸
                  </button>
                </div>
                <div className="space-y-1">
                  <div className="grid grid-cols-12 text-[9px] text-white/60 px-2">
                    <span className="col-span-7">TEAM</span>
                    <span className="col-span-2 text-center">W</span>
                    <span className="col-span-2 text-center">L</span>
                    <span className="col-span-1 text-center">T</span>
                  </div>
                  {divisionPreview.map((row) => {
                    const t = getTeamByIdForEra(row.teamId, safeEra, save.selectedState);
                    const isMine = row.teamId === save.teamId;
                    return (
                      <button
                        key={row.teamId}
                        type="button"
                        onClick={() => onOpenStandings?.()}
                        className={`w-full grid grid-cols-12 items-center px-2 py-1 text-[10px] text-left cursor-pointer hover:bg-white/10 ${
                          isMine ? 'bg-black/40 border border-[#E8C14B] text-[#E8C14B]' : 'text-white'
                        }`}
                      >
                        <span className="col-span-7 flex items-center gap-2 min-w-0">
                          <TeamLogo team={t} size="xs" />
                          <span className="truncate">{t.name.toUpperCase()}</span>
                        </span>
                        <span className="col-span-2 text-center tabular-nums">{row.wins}</span>
                        <span className="col-span-2 text-center tabular-nums">{row.losses}</span>
                        <span className="col-span-1 text-center tabular-nums">{row.ties}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Right 5 cols: FANS % Foam Finger, MORALE, OFFENSE & DEFENSE Stars */}
          <div className="lg:col-span-5 flex flex-col gap-2.5 justify-between">
            <div
              className="p-3 border-t border-l border-white/20 border-b-2 border-r-2 border-b-black/60 border-r-black/60 space-y-2"
              style={{ backgroundColor: theme.dark }}
            >
              <div className="flex items-center justify-between text-xs text-white">
                <span className="tracking-wider">FANS</span>
                <span className="text-[#E8C14B] tabular-nums">{fansPct}%</span>
              </div>
              <div className="flex items-center gap-2.5">
                <PixelFoamFinger size={26} />
                <div className="flex-1 h-4 bg-black border-2 border-black overflow-hidden">
                  <div
                    className="h-full"
                    style={{ width: `${fansPct}%`, backgroundColor: '#D4CA1C' }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 flex-1">
              <div
                className="p-2.5 border-t border-l border-white/20 border-b-2 border-r-2 border-b-black/60 border-r-black/60 flex flex-col items-center justify-center gap-1"
                style={{ backgroundColor: theme.dark }}
              >
                <span className="text-[9px] text-white/80">MORALE</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-white tabular-nums">{currentMood}%</span>
                  <MoraleFace morale={currentMood} size={16} />
                </div>
              </div>
              <div
                className="p-2.5 border-t border-l border-white/20 border-b-2 border-r-2 border-b-black/60 border-r-black/60 flex flex-col items-center justify-center gap-1"
                style={{ backgroundColor: theme.dark }}
              >
                <span className="text-[9px] text-white/80">OFFENSE</span>
                <PixelStars rating={teamStarRatings.off} size={11} color="#5CC8FF" />
              </div>
              <div
                className="p-2.5 border-t border-l border-white/20 border-b-2 border-r-2 border-b-black/60 border-r-black/60 flex flex-col items-center justify-center gap-1"
                style={{ backgroundColor: theme.dark }}
              >
                <span className="text-[9px] text-white/80">DEFENSE</span>
                <PixelStars rating={teamStarRatings.def} size={11} color="#F87171" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Dilemma Modal */}
      {save.pendingDilemma && (() => {
        const cat = save.pendingDilemma.category;
        const isCoachDilemma = cat === 'DISCIPLINE' || cat === 'TEAM_CULTURE';
        return (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-[#2D1C42] border-2 border-white shadow-[3px_3px_0_#000] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b-2 border-white/40 pb-2">
                <span className="text-[11px] text-[#E8C14B] rb-shadow">
                  {save.pendingDilemma.title.toUpperCase()}
                </span>
                <span className="text-[9px] bg-[#4A325A] border border-white px-2 py-0.5 text-white">
                  {isCoachDilemma ? 'COACH' : cat === 'MEDIA' ? 'PRESS' : cat === 'ACADEMICS' ? 'ADVISOR' : 'TEAM'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <div className="shrink-0 flex flex-col items-center gap-1 border-2 border-white bg-[#392751] p-1.5 shadow-[3px_3px_0_#000]">
                  <PixelPortrait
                    skinTone={save.player.skinTone}
                    hairColor={isCoachDilemma ? '#475569' : save.player.hairColor}
                    faceStyle={isCoachDilemma ? 2 : save.player.faceStyle}
                    jerseyColor={uni.shirt}
                    sleeveColor={uni.sleeve}
                    helmetColor={uni.helmet}
                    jerseyNumber={isCoachDilemma ? undefined : save.player.jersey}
                    isCoach={isCoachDilemma}
                    coachIndex={cat === 'DISCIPLINE' ? 1 : 0}
                    size={58}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-white leading-relaxed normal-case">
                    {save.pendingDilemma.prompt}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {save.pendingDilemma.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleResolveDilemma(ch)}
                    className="rb-pixel-btn group bg-[#4A325A] hover:bg-[#E8C14B] border-2 border-white p-2.5 text-left"
                  >
                    <div className="text-[10px] text-[#E8C14B] group-hover:text-black">
                      {ch.label.toUpperCase()}
                    </div>
                    <div className="text-[9px] text-white/90 group-hover:text-black/80 mt-1 leading-relaxed normal-case">
                      {ch.summary}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* LEVEL UP! Attribute Upgrade Modal */}
      {!isCoach && showLevelUpModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#2D1C42] border-2 border-white shadow-[3px_3px_0_#000] p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <div className="text-xs text-[#E8C14B]">
                LEVEL UP! · {save.player.skillPoints} SP AVAILABLE
              </div>
              <button
                type="button"
                onClick={() => setShowLevelUpModal(false)}
                className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1 text-[10px]"
              >
                X
              </button>
            </div>
            <div className="space-y-2.5">
              {(['skill', 'speed', 'strength', 'stamina', 'footballIq', 'clutch'] as (keyof PlayerAttributes)[]).map(
                (attr) => {
                  const val = save.player.attributes[attr] ?? 5;
                  const maxVal = save.player.maxAttributes[attr] ?? 8;
                  const lbl =
                    attr === 'skill'
                      ? getSkillLabel(save.player.position).toUpperCase()
                      : attr === 'footballIq'
                        ? 'IQ'
                        : attr.toUpperCase();
                  return (
                    <div key={attr} className="bg-[#392751] border-2 border-white/50 p-2.5 flex items-center gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between text-[10px] text-white">
                          <span>{lbl}</span>
                          <span className="text-[#E8C14B]">
                            {val}/{maxVal}
                          </span>
                        </div>
                        <TrackBar value={val} cap={maxVal} max={10} heightClass="h-4" />
                      </div>
                      <button
                        type="button"
                        disabled={save.player.skillPoints <= 0 || val >= maxVal}
                        onClick={() => handleUpgradeAttr(attr)}
                        className="rb-pixel-btn bg-[#39B44A] text-white px-3 py-2 text-[10px] disabled:opacity-35"
                      >
                        +1
                      </button>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Practice Drills Modal (Full Details Restored) */}
      {showTrainingModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-[#2D1C42] border-2 border-white shadow-[3px_3px_0_#000] p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <div className="text-xs text-[#E8C14B]">
                {isCoach ? 'TEAM PRACTICE DRILLS' : 'RETRO BOWL PRACTICE FIELD'}
              </div>
              <button
                type="button"
                onClick={() => setShowTrainingModal(false)}
                className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1 text-[10px]"
              >
                CLOSE
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="bg-[#392751] border border-white/50 px-3 py-2 text-[10px]">
                <span className="text-white/70 block">WEEKLY REPS</span>
                <span className={repsLeft > 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'}>
                  {repsLeft}/{MAX_WEEKLY_TRAINING_REPS} LEFT
                </span>
              </div>
              {!isCoach ? (
                <div className="bg-[#392751] border border-white/50 px-3 py-2 text-[10px]">
                  <span className="text-white/70 block">CONDITION</span>
                  <span className={currentCond >= 20 ? 'text-[#38BDF8]' : 'text-[#F87171]'}>
                    {currentCond}%
                  </span>
                </div>
              ) : (
                <div className="bg-[#392751] border border-white/50 px-3 py-2 text-[10px]">
                  <span className="text-white/70 block">COACH MORALE</span>
                  <span className="text-[#E8C14B]">{currentMood}%</span>
                </div>
              )}
              {!isCoach && save.era !== 'NFL' ? (
                <div className="bg-[#392751] border border-white/50 px-3 py-2 text-[10px]">
                  <span className="text-white/70 block">GPA</span>
                  <span className={!hasAcademicBlock ? 'text-[#E8C14B]' : 'text-[#F87171]'}>
                    {currentGpa.toFixed(2)}
                  </span>
                </div>
              ) : (
                <div className="bg-[#392751] border border-white/50 px-3 py-2 text-[10px]">
                  <span className="text-white/70 block">XP BONUS</span>
                  <span className="text-[#4ADE80]">+{drillXpBonusPct}%</span>
                </div>
              )}
            </div>

            {drillXpBonusPct > 0 && (
              <div className="bg-[#14532D] border border-[#4ADE80] px-3 py-1.5 text-[9px] text-[#86EFAC]">
                TRAINING FACILITY &amp; LIFESTYLE PERKS ACTIVE: +{drillXpBonusPct}% DRILL XP
                {rehabReduction > 0 ? ` · -${rehabReduction} COND COST` : ''}
              </div>
            )}
            {!isCoach && hasAcademicBlock && (
              <div className="bg-[#7F1D1D] border border-[#FCA5A5] px-3 py-1.5 text-[9px] text-white">
                ACADEMIC WARNING: GPA {currentGpa.toFixed(2)} IS BELOW 1.85. STUDY IN PHONE → HOME TO UNLOCK DRILLS.
              </div>
            )}
            {repsLeft <= 0 && (
              <div className="bg-[#78350F] border border-[#FDE047] px-3 py-1.5 text-[9px] text-[#FEF08A]">
                WEEKLY CAP REACHED ({MAX_WEEKLY_TRAINING_REPS}/{MAX_WEEKLY_TRAINING_REPS}). PLAY THIS WEEK&apos;S GAME TO RESET REPS.
              </div>
            )}

            {isCoach ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COACH_PRACTICE_SESSIONS.map((cs) => {
                  const locked = repsLeft <= 0;
                  return (
                    <button
                      key={cs.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        if (locked) return;
                        if (cs.isLiveScrimmage) {
                          launchLivePractice(PRACTICE_DRILLS[4]);
                          return;
                        }
                        retroAudio.play('starrating');
                        const { next, summary } = applyCoachTeamPracticeSession(
                          save,
                          cs.id,
                          drillXpBonusPct
                        );
                        onUpdateSave(next);
                        setShowTrainingModal(false);
                        setDrillBanner(summary);
                      }}
                      className={`rb-pixel-btn p-4 text-left flex flex-col justify-between gap-2 disabled:opacity-45 ${cs.btnBg}`}
                    >
                      <div>
                        <div className="text-[11px] font-bold">{cs.title}</div>
                        <div className="text-[9px] opacity-85 mt-1 leading-relaxed">{cs.subtitle}</div>
                      </div>
                      <div className="text-[9px] pt-2 border-t border-current/25">
                        {cs.effectLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PRACTICE_DRILLS.map((d) => {
                  const effCondCost = getEffectiveCondCost(d.condCost);
                  const effGpaCost = save.era !== 'NFL' ? d.gpaCost : 0;
                  const tooTired = currentCond < effCondCost || currentCond < 15;
                  const locked = repsLeft <= 0 || tooTired || hasAcademicBlock;
                  const bonusXp = Math.round(d.xpBase * (1 + drillXpBonusPct / 100));
                  return (
                    <button
                      key={d.sequence}
                      type="button"
                      disabled={locked}
                      onClick={() => launchLivePractice(d)}
                      className={`rb-pixel-btn p-4 text-left flex flex-col justify-between gap-2 disabled:opacity-45 ${d.btnBg}`}
                    >
                      <div>
                        <div className="text-[11px] font-bold">{d.title}</div>
                        <div className="text-[9px] opacity-85 mt-1 leading-relaxed">{d.subtitle}</div>
                      </div>
                      <div className="text-[9px] pt-2 border-t border-current/25">
                        +{bonusXp} XP · -{effCondCost} COND{effGpaCost > 0 ? ` · -${effGpaCost.toFixed(2)} GPA` : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {showContractModal && !isCoach && save.era !== 'HIGH_SCHOOL' && (
        <ContractNegotiationModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setShowContractModal(false)}
        />
      )}

      {((save.pendingFantasyDraft &&
        (save.careerMode !== 'COACH' || save.adGoalsSeenSeason === save.seasonNumber)) ||
        hubGmTab) && (
        <CoachGmModal
          save={save}
          initialTab={save.pendingFantasyDraft ? 'FANTASY' : (hubGmTab as CoachGmTab)}
          onUpdateSave={onUpdateSave}
          onClose={() => {
            setHubGmTab(null);
          }}
        />
      )}

      {showGamecast && nextGame && oppTeam && (
        <GamecastModal
          mode={isCoach ? 'COACH' : 'PLAYER'}
          homeTeam={myTeam}
          awayTeam={oppTeam}
          quarterMinutes={save.quarterLength}
          weekLabel={`WEEK ${save.week}`}
          networkLabel={safeEra === 'HIGH_SCHOOL' ? 'NFHS' : safeEra === 'COLLEGE' ? 'ESPN' : 'FOX NFL'}
          onClose={() => setShowGamecast(false)}
          onJumpIn={() => {
            setShowGamecast(false);
            onPlayGame();
          }}
          onSaveFinal={(awayPts, homePts, gcStats) => {
            const won = homePts >= awayPts;
            const rating = won ? Math.min(10, 7 + Math.round((homePts - awayPts) / 10)) : Math.max(3, 6 - Math.round((awayPts - homePts) / 12));
            if (onCommitGamecast) {
              onCommitGamecast(homePts, awayPts, gcStats, rating);
            }
            setShowGamecast(false);
          }}
        />
      )}
    </div>
  );
};
