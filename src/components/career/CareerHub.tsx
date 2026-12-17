import React, { useMemo, useState } from 'react';
import {
  CareerSave,
  CfpBracketSize,
  DilemmaChoice,
  PlayerAttributes,
  StandingsRow,
} from '../../types/career';
import { formatDivisionTitle, getTeamByIdForEra, isKnownTeamId } from '../../data/teams';
import { getLifestylePerks, NRG_DRINK_PRICE } from '../../data/shopping';
import {
  calcNextLevelXp,
  calculateStarRating,
  computeDepthChart,
  evaluateHighSchoolRecruiting,
  generateCollegeOffers,
  getDefaultFrontOffice,
  getSkillLabel,
  MAX_WEEKLY_TRAINING_REPS,
  setCollegeCfpPlayoffTeams,
  sortStandingsRows,
} from '../../engine/careerEngine';
import {
  BridgeConfigPayload,
  prepareRetroBowlPracticeDrill,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { PixelPortrait } from '../shared/PixelPortrait';
import { TeamLogo } from '../shared/TeamLogo';
import { MoraleFace, PixelStars, TrackBar, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface CareerHubProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onPlayGame: () => void;
  onOpenRoster?: () => void;
  onOpenStandings?: () => void;
  onOpenFrontOffice?: () => void;
  onOpenHallOfFame?: () => void;
  onOpenTrophyCase?: () => void;
  onOpenNonConfScheduler?: () => void;
  onOpenPlaybook?: () => void;
  onOpenShop?: () => void;
  onOpenOptions?: () => void;
  onSaveAndExit?: () => void;
  onOpenSaveSlots?: () => void;
}

function clamp100(v: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/* Authentic Retro Bowl On-Field Practice Drill Launcher Helpers */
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
    btnBg: 'bg-[#062B66] text-[#E8C14B]',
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
  onOpenRoster,
  onOpenStandings,
  onOpenFrontOffice,
  onOpenHallOfFame,
  onOpenTrophyCase,
  onOpenPlaybook,
  onOpenShop,
  onOpenOptions,
}) => {
  const myTeam = getTeamByIdForEra(save.teamId, save.era, save.selectedState);
  const fo = useMemo(
    () =>
      save.frontOffice
        ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
        : getDefaultFrontOffice(save.era),
    [save.frontOffice, save.era]
  );

  const [showLevelUpModal, setShowLevelUpModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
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

  const repsUsed =
    typeof save.weeklyTrainingRepsUsed === 'number'
      ? Math.max(0, Math.min(MAX_WEEKLY_TRAINING_REPS, save.weeklyTrainingRepsUsed))
      : save.weeklyTrainingDone
        ? 1
        : 0;
  const repsLeft = Math.max(0, MAX_WEEKLY_TRAINING_REPS - repsUsed);
  const rehabReduction = Math.max(0, Math.floor((fo.rehabLevel - 1) / 3));
  const currentCond = clamp100(save.player.condition);
  const currentGpa = Number(save.player.relationships.gpa) || 3.0;
  const hasAcademicBlock = save.era !== 'NFL' && currentGpa < 1.85;

  const nextGame = save.schedule.find((g) => g.week === save.week && !g.played);
  const myRow = save.standings[save.teamId] ?? {
    teamId: save.teamId,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
  };

  // 3-Week Timeline Window inside gold bar
  const timelineWeeks = useMemo(() => {
    const startIdx = Math.max(0, Math.min(save.schedule.length - 3, save.week - 2));
    return save.schedule.slice(startIdx, startIdx + 3);
  }, [save.schedule, save.week]);

  // Division Standings on NFL (exact 4-team division like Screenshot 2026-12-07 6.15.30 PM.png), Conference Top 6 on College/HS
  const divisionStandings = useMemo(() => {
    const allRows: StandingsRow[] = Object.values(save.standings || {}).filter(
      (r) =>
        save.era === 'RETIRED' ||
        (isKnownTeamId(r.teamId) && getTeamByIdForEra(r.teamId, save.era, save.selectedState).era === save.era)
    );
    if (save.era === 'NFL') {
      const sameDiv = allRows.filter((r) => {
        const t = getTeamByIdForEra(r.teamId, 'NFL');
        return t.conference === myTeam.conference && t.division === myTeam.division;
      });
      const sortedDiv = sortStandingsRows(sameDiv);
      return {
        title: formatDivisionTitle(myTeam.conference, myTeam.division),
        rows: sortedDiv.slice(0, 4),
      };
    }
    const sameConf = allRows.filter(
      (r) => getTeamByIdForEra(r.teamId, save.era, save.selectedState).conference === myTeam.conference
    );
    const sorted = sortStandingsRows(sameConf.length >= 2 ? sameConf : allRows);
    return {
      title: myTeam.conference.toUpperCase(),
      rows: sorted.slice(0, 6),
    };
  }, [save.standings, save.era, save.selectedState, myTeam.conference, myTeam.division]);

  const isCoach = save.careerMode === 'COACH';
  const hsRecruit = !isCoach && save.era === 'HIGH_SCHOOL' ? evaluateHighSchoolRecruiting(save) : null;
  const depthSummary = useMemo(() => computeDepthChart(save), [save]);
  const hsPlayedGames = save.careerByEra?.HIGH_SCHOOL?.games ?? 0;
  const hsOffers = useMemo(() => {
    if (isCoach || save.era !== 'HIGH_SCHOOL') return [];
    if (hsPlayedGames === 0 && save.week <= 1 && (!save.pendingOffers || save.pendingOffers.length === 0)) {
      return [];
    }
    if (save.pendingOffers && save.pendingOffers.length > 0) {
      return save.pendingOffers.slice(0, 4);
    }
    return generateCollegeOffers(save).slice(0, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isCoach,
    save.era,
    save.id,
    save.seasonNumber,
    save.week,
    hsPlayedGames,
    save.player.starRating,
    save.player.relationships.gpa,
    save.pendingOffers,
  ]);

  const tipText = useMemo(() => {
    if (isCoach) {
      return `HEAD COACH & GM · MANAGE ROSTER, DEPTH CHART & CALL PLAYS FOR ${myTeam.name.toUpperCase()}`;
    }
    if (save.player.skillPoints > 0) {
      return `LEVEL UP READY: SPEND YOUR ${save.player.skillPoints} SKILL POINT TO BOOST RATINGS`;
    }
    if (clamp100(save.player.condition) < 70) {
      return 'LOW CONDITION: USE AN NRG DRINK OR UPGRADE REHAB IN FRONT OFFICE';
    }
    if (fo.stadiumLevel < 4) {
      return 'UPGRADING STADIUM WILL GIVE THE FANS AN IMMEDIATE BOOST';
    }
    if (repsLeft > 0 && currentCond >= 20) {
      return `TRAINING (${repsLeft}/${MAX_WEEKLY_TRAINING_REPS} REPS LEFT): BALANCE EXTRA XP VS CONDITION${save.era !== 'NFL' ? ' & GPA' : ''}`;
    }
    return `LOCKED AT ${save.player.position} #${save.player.jersey} · PRESS CONTINUE TO PLAY NEXT WEEK`;
  }, [isCoach, save.player.skillPoints, save.player.condition, save.player.position, save.player.jersey, save.era, fo.stadiumLevel, repsLeft, currentCond, myTeam.name]);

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

  const perks = getLifestylePerks(save.player.ownedItemIds ?? []);
  const drillXpBonusPct = perks.xpBonusPct + Math.max(0, (fo.trainingLevel - 1) * 4);

  const getEffectiveCondCost = (baseCost: number) => Math.max(5, baseCost - rehabReduction);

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
      setDrillBanner(`TOO FATIGUED (${currentCond}% COND). USE NRG OR ADVANCE WEEK FIRST.`);
      return;
    }
    if (!isCoach && hasAcademicBlock) {
      retroAudio.play('error');
      setDrillBanner(`GPA TOO LOW (${currentGpa.toFixed(2)}). PROTECT ACADEMICS BEFORE EXTRA REPS!`);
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
        } else {
          clutchMsg = ' · CLUTCH MAXED!';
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
    const rem = Math.max(0, MAX_WEEKLY_TRAINING_REPS - nextReps);
    const gpaMsg = gpaCost > 0 ? `, -${gpaCost.toFixed(2)} GPA` : '';
    const drillLabel =
      payload.sequence === 'ALL'
        ? 'FULL TUTORIAL'
        : payload.sequence === 'TWO_MIN'
          ? '2-MINUTE DRILL'
          : `${payload.sequence} DRILL`;
    setDrillBanner(
      isCoach
        ? `TEAM PRACTICE REP ${nextReps}/${MAX_WEEKLY_TRAINING_REPS}: +${finalXp} COACH XP · +2% MORALE · ${rem} REPS LEFT`
        : `${drillLabel} REP ${nextReps}/${MAX_WEEKLY_TRAINING_REPS}: +${finalXp} XP${clutchMsg} (-${condCost} COND${gpaMsg}) · ${rem} REPS LEFT${gainedSp > 0 ? ` · +${gainedSp} SP!` : ''}`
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

  return (
    <div className="flex-1 w-full flex flex-col justify-between select-none pb-2">
      {/* Authentic Uncluttered Retro Bowl Top Header Strip */}
      <div className="w-full mx-auto px-4 sm:px-6 pt-2 pb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <div className="border-2 border-white bg-[#062B66] px-2.5 py-1 flex items-center gap-1.5 text-[10px] shadow-[2px_2px_0_#000]">
            <span className="text-white tabular-nums">{fo.cc}</span>
            <span className="inline-flex px-1 py-0.5 bg-[#E8C14B] border border-black text-black text-[6px]">
              CC
            </span>
          </div>
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="rb-pixel-btn bg-[#062B66] px-2.5 py-1 text-[8px] text-[#E8C14B]"
            >
              ${(Number(save.player.cash) || 0).toLocaleString()}
            </button>
          )}
        </div>

        <div className="flex flex-col items-center min-w-0">
          <div className="flex items-center justify-center gap-2 min-w-0">
            <TeamLogo team={myTeam} size="xs" />
            <span className="text-xs sm:text-sm text-white rb-shadow truncate">
              {myTeam.name.toUpperCase()} ({Number(myRow.wins) || 0}-{Number(myRow.losses) || 0})
            </span>
            <TeamLogo team={myTeam} size="xs" />
          </div>
          <div className="text-[8px] text-[#E8C14B] tracking-wide truncate">
            {isCoach
              ? `HC ${save.player.lastName.toUpperCase()} · SEC ${clamp100(save.coachSecurity ?? 78)}%`
              : `#${save.player.jersey} ${save.player.lastName.toUpperCase()} (${save.player.position}) · DEPTH #${depthSummary.userString}${save.era !== 'NFL' ? ` · GPA ${(Number(save.player.relationships.gpa) || 3.0).toFixed(2)}` : ''}`}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="border-2 border-white bg-[#062B66] px-2.5 py-1 text-[9px] text-white shadow-[3px_3px_0_#000]">
            WK {save.week} · Y{save.seasonNumber}
          </div>
        </div>
      </div>

      {/* Full-Width Gold Horizontal Week Timeline Strip */}
      <div className="w-full bg-[#E8C14B] border-y-2 border-black py-2 px-4 sm:px-6">
        <div className="w-full mx-auto relative">
          <div className="absolute left-12 right-12 top-[58%] -translate-y-1/2 h-1 bg-[#71717A] z-0" />
          <div className="grid grid-cols-3 gap-2 sm:gap-4 relative z-10 items-center">
            {timelineWeeks.map((wk) => {
              const opp = getTeamByIdForEra(wk.opponentId, save.era, save.selectedState);
              const isCurrent = wk.week === save.week && !wk.played;
              const won = wk.played && (wk.playerTeamScore ?? 0) > (wk.opponentScore ?? 0);
              const tied = wk.played && (wk.playerTeamScore ?? 0) === (wk.opponentScore ?? 0);
              const ovalFill = isCurrent
                ? '#FFFFFF'
                : wk.played
                  ? won
                    ? '#16A34A'
                    : tied
                      ? '#94A3B8'
                      : '#DC2626'
                  : '#94A3B8';
              const topLabel = wk.isPlayoff
                ? (wk.playoffRoundName || 'POST').toUpperCase().slice(0, 14)
                : `WEEK ${wk.week}`;
              return (
                <button
                  key={wk.week}
                  type="button"
                  onClick={isCurrent ? onPlayGame : undefined}
                  className={`flex flex-col items-center text-center py-0.5 ${
                    isCurrent ? 'cursor-pointer hover:brightness-110' : 'cursor-default'
                  }`}
                >
                  <span className="text-[8px] sm:text-[9px] text-white rb-shadow leading-tight">
                    {topLabel}
                  </span>
                  <span className="text-[8px] sm:text-[9px] text-white rb-shadow mt-0.5 inline-flex items-center justify-center gap-1 max-w-full truncate">
                    <TeamLogo team={opp} size="xs" />
                    <span className="truncate">
                      {wk.isHome ? 'vs' : 'at'} {opp.shortName}
                    </span>
                  </span>

                  <div className="my-1 flex items-center justify-center">
                    <svg
                      width="36"
                      height="16"
                      viewBox="0 0 18 8"
                      className="pixelated drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]"
                      aria-hidden="true"
                    >
                      <rect x="3" y="0" width="12" height="8" fill={ovalFill} />
                      <rect x="1" y="1" width="16" height="6" fill={ovalFill} />
                      <rect x="0" y="2" width="18" height="4" fill={ovalFill} />
                      {isCurrent && <rect x="4" y="2" width="10" height="4" fill="#E8C14B" />}
                    </svg>
                  </div>

                  <span className="text-[8px] sm:text-[9px] text-white rb-shadow tabular-nums leading-none">
                    {wk.played
                      ? `${won ? 'W' : tied ? 'T' : 'L'} ${wk.playerTeamScore}-${wk.opponentScore}`
                      : isCurrent
                        ? 'PLAY ▶'
                        : '\u00A0'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-Column Wireframe Body */}
      <div className="w-full mx-auto px-4 sm:px-6 pt-3 space-y-2.5 flex-1">
        {save.pendingDilemma && (() => {
          const cat = save.pendingDilemma.category;
          const isCoachDilemma = cat === 'DISCIPLINE' || cat === 'TEAM_CULTURE';
          const uni = myTeam.uniforms[save.uniformChoice];
          return (
            <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between border-b-2 border-white pb-2">
                  <span className="text-[10px] text-[#E8C14B] rb-shadow">
                    {save.pendingDilemma.title.toUpperCase()}
                  </span>
                  <span className="text-[7px] bg-[#2855FF] border border-white px-2 py-0.5 text-white">
                    {isCoachDilemma ? 'COACH' : cat === 'MEDIA' ? 'PRESS' : cat === 'ACADEMICS' ? 'ADVISOR' : 'TEAM'}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                  <div className="shrink-0 flex flex-col items-center gap-1 border-2 border-white bg-[#2855FF] p-1.5 shadow-[3px_3px_0_#000]">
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
                    <p className="text-[9px] text-white leading-relaxed">{save.pendingDilemma.prompt}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {save.pendingDilemma.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleResolveDilemma(ch)}
                      className="rb-pixel-btn group bg-[#2855FF] hover:bg-[#E8C14B] border-2 border-white p-2.5 text-left"
                    >
                      <div className="text-[9px] text-[#E8C14B] group-hover:text-black">
                        {ch.label.toUpperCase()}
                      </div>
                      <div className="text-[7px] text-white/90 group-hover:text-black/80 mt-1 leading-relaxed">
                        {ch.summary}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {dilemmaFeedback && (
          <div className="border-2 border-[#39B44A] bg-[#062B66] px-4 py-2 text-[8px] text-white flex items-center justify-between shadow-[3px_3px_0_#000]">
            <span>{dilemmaFeedback.toUpperCase()}</span>
            <button
              type="button"
              onClick={() => setDilemmaFeedback(null)}
              className="text-[#E8C14B] ml-3 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        {!isCoach && (save.player.injuryWeeks ?? 0) > 0 && (
          <div className="border-2 border-[#FF4040] bg-[#7F1D1D] px-4 py-2 text-[9px] text-white flex items-center justify-between shadow-[3px_3px_0_#000]">
            <span>
              INJURY REPORT: {(save.player.injuryType || 'INJURY').toUpperCase()} · {save.player.injuryWeeks} WK OUT — SIDELINED ON DEPTH CHART UNTIL CLEARED
            </span>
            {onOpenRoster && (
              <button
                type="button"
                onClick={onOpenRoster}
                className="text-[#E8C14B] ml-3 cursor-pointer shrink-0"
              >
                ROSTER
              </button>
            )}
          </div>
        )}

        {!isCoach && (save.player.injuryWeeks ?? 0) === 0 && depthSummary.userString >= 2 && (
          <div className="border-2 border-[#EF4444] bg-[#7F1D1D] px-4 py-2 text-[9px] text-white flex items-center justify-between shadow-[3px_3px_0_#000]">
            <span>
              DEPTH CHART #{depthSummary.userString} STRING — UPGRADE ATTRIBUTES IN PLAYER TAB &amp; PLAY CLEAN TO EARN THE STARTING SPOT!
            </span>
            {onOpenRoster && (
              <button
                type="button"
                onClick={onOpenRoster}
                className="text-[#E8C14B] ml-3 cursor-pointer shrink-0"
              >
                DEPTH CHART
              </button>
            )}
          </div>
        )}

        {depthSummary.injuredStarterCount > 0 && (isCoach || (save.player.injuryWeeks ?? 0) === 0) && (
          <div className="border-2 border-[#F59E0B] bg-[#451A03] px-4 py-1.5 text-[8px] text-[#FDE68A] flex items-center justify-between shadow-[3px_3px_0_#000]">
            <span>
              TEAM INJURY REPORT: {depthSummary.injuredStarterCount} STARTER(S) OUT — BACKUPS AUTO-PROMOTED (NEXT MAN UP)
            </span>
            {onOpenRoster && (
              <button
                type="button"
                onClick={onOpenRoster}
                className="text-white ml-3 cursor-pointer shrink-0"
              >
                VIEW
              </button>
            )}
          </div>
        )}

        {save.era === 'COLLEGE' && (
          <div className="border-2 border-white/70 bg-[#062B66] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[8px]">
            <span className="text-[#E8C14B]">CFP PLAYOFF BRACKET SIZE:</span>
            <div className="flex items-center gap-1">
              {([2, 4, 8, 12, 24] as CfpBracketSize[]).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    onUpdateSave(setCollegeCfpPlayoffTeams(save, cnt));
                  }}
                  className={`px-2 py-0.5 border text-[7px] cursor-pointer ${
                    (save.cfpPlayoffTeams ?? 12) === cnt
                      ? 'bg-[#E8C14B] text-black border-white'
                      : 'bg-[#2855FF] text-white border-white/40'
                  }`}
                >
                  {cnt} TEAMS
                </button>
              ))}
            </div>
          </div>
        )}

        {drillBanner && !showTrainingModal && (
          <div className="border-2 border-[#39B44A] bg-[#062B66] px-4 py-2 text-[8px] text-[#4ADE80] flex items-center justify-between shadow-[3px_3px_0_#000]">
            <span>{drillBanner.toUpperCase()}</span>
            <button
              type="button"
              onClick={() => setDrillBanner(null)}
              className="text-[#E8C14B] ml-3 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        {!isCoach && save.era === 'HIGH_SCHOOL' && hsRecruit ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Left: SCHOOL — OFFER — INTEREST Recruiting Board directly on Main Hub */}
              <div className="lg:col-span-7 flex">
                <WireBox
                  title="SCHOOL"
                  centerLabel="OFFER"
                  rightLabel="INTEREST"
                  className="w-full flex flex-col justify-between"
                >
                  {hsOffers.length === 0 ? (
                    <div className="flex-1 min-h-[148px] flex flex-col items-center justify-center text-center gap-2 py-4">
                      <div className="text-[10px] sm:text-xs text-white rb-shadow">
                        NO SCHOOLS YET. PLAY TO GET NOTICED.
                      </div>
                      <div className="text-[8px] text-[#E8C14B]">
                        POST BIG VARSITY STATS &amp; WINS TO UNLOCK COLLEGE SCHOLARSHIP OFFERS
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1">
                      {hsOffers.map((off) => {
                        const colTeam = getTeamByIdForEra(off.teamId, 'COLLEGE');
                        const interestBars = Math.max(
                          4,
                          Math.min(10, Math.round((hsRecruit.stars * 1.6) + (off.role === 'Starter' ? 2 : 0)))
                        );
                        return (
                          <button
                            key={off.id}
                            type="button"
                            onClick={onOpenFrontOffice}
                            className="w-full grid grid-cols-12 items-center gap-2 py-1 px-1.5 text-left hover:bg-white/10 cursor-pointer"
                          >
                            <div className="col-span-5 flex items-center gap-2 min-w-0">
                              <TeamLogo team={colTeam} size="xs" />
                              <div className="min-w-0">
                                <div className="text-[9px] sm:text-[10px] text-white truncate">
                                  {colTeam.name.toUpperCase()}
                                </div>
                                <div className="text-[7px] text-white/75 truncate">
                                  {colTeam.conference.toUpperCase()}
                                </div>
                              </div>
                            </div>
                            <div className="col-span-4 text-center">
                              <span className="text-[8px] sm:text-[9px] text-[#E8C14B]">
                                {off.role === 'Starter' ? 'FULL STARTER' : 'SCHOLARSHIP'}
                              </span>
                              <div className="text-[7px] text-[#4ADE80] tabular-nums">
                                ${Math.round(off.salaryOrNil / 1000)}K NIL
                              </div>
                            </div>
                            <div className="col-span-3 flex items-center justify-end gap-1.5">
                              <TrackBar
                                value={interestBars}
                                max={10}
                                cap={10}
                                fillHex={interestBars >= 8 ? '#4ADE80' : '#E8C14B'}
                                heightClass="h-3"
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </WireBox>
              </div>

              {/* Right: THIS WEEK + YOUR STOCK + Clickable Standings Preview */}
              <div className="lg:col-span-5 flex flex-col gap-3 justify-between">
                <WireBox title="THIS WEEK">
                  {nextGame ? (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="min-w-0">
                        <div className="text-[9px] text-[#38BDF8]">
                          {nextGame.isPlayoff
                            ? (nextGame.playoffRoundName || 'PLAYOFFS').toUpperCase()
                            : save.week === 1
                              ? 'SEASON OPENER'
                              : `WEEK ${save.week}`}
                        </div>
                        <div className="text-[10px] sm:text-xs text-white truncate mt-0.5">
                          {nextGame.isHome ? 'VS ' : 'AT '}
                          {getTeamByIdForEra(nextGame.opponentId, save.era, save.selectedState).name.toUpperCase()}
                        </div>
                        <div className="text-[8px] text-white/75 mt-0.5">
                          {hsOffers.length > 0 ? `${hsOffers.length} COLLEGE OFFERS ACTIVE` : 'NO OFFERS YET'}
                        </div>
                      </div>
                      <TeamLogo
                        team={getTeamByIdForEra(nextGame.opponentId, save.era, save.selectedState)}
                        size="sm"
                      />
                    </div>
                  ) : (
                    <div className="text-[10px] text-[#E8C14B] py-1">SEASON COMPLETE</div>
                  )}
                </WireBox>

                <WireBox title="YOUR STOCK">
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <PixelStars rating={hsRecruit.stars} />
                        <span className="text-[10px] text-white">
                          {save.player.position} {save.player.starRating.toFixed(1)}
                        </span>
                      </div>
                      <div className="text-[8px] text-[#4ADE80] mt-1 truncate">
                        {hsRecruit.tierLabel.toUpperCase()}
                      </div>
                      <div className="text-[7px] text-white/80 mt-0.5">
                        GPA {currentGpa.toFixed(2)} · DEPTH #{depthSummary.userString}
                      </div>
                    </div>
                  </div>
                </WireBox>

                <div
                  role={onOpenStandings ? 'button' : undefined}
                  tabIndex={onOpenStandings ? 0 : undefined}
                  onClick={onOpenStandings}
                  onKeyDown={(e) => {
                    if (onOpenStandings && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onOpenStandings();
                    }
                  }}
                  className={onOpenStandings ? 'cursor-pointer hover:brightness-110' : ''}
                >
                  <WireBox title={divisionStandings.title} rightLabel="W  L  T">
                    <div className="space-y-1 pt-0.5">
                      {divisionStandings.rows.slice(0, 4).map((row) => {
                        const t = getTeamByIdForEra(row.teamId, save.era, save.selectedState);
                        const isMe = row.teamId === save.teamId;
                        return (
                          <div
                            key={row.teamId}
                            className={`flex items-center justify-between text-[9px] ${
                              isMe ? 'text-[#E8C14B]' : 'text-white'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <TeamLogo team={t} size="xs" />
                              <span className="truncate">{t.name.toUpperCase()}</span>
                            </div>
                            <span className="tabular-nums shrink-0 tracking-widest">
                              {String(Number(row.wins) || 0).padStart(2, ' ')}{' '}
                              {String(Number(row.losses) || 0).padStart(2, ' ')} {Number(row.ties) || 0}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </WireBox>
                </div>
              </div>
            </div>

            {/* Compact Status Strip: Fans / Morale / Condition + NRG / XP */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <WireBox title={`FANS ${clamp100(save.player.relationships.fans)}%`}>
                <TrackBar
                  value={Math.round(clamp100(save.player.relationships.fans) / 10)}
                  max={10}
                  cap={10}
                  heightClass="h-3.5"
                />
              </WireBox>
              <WireBox title="MORALE">
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[10px] text-[#E8C14B]">{clamp100(save.player.morale)}%</span>
                  <MoraleFace morale={save.player.morale} size={18} />
                </div>
              </WireBox>
              <WireBox title={`CONDITION ${clamp100(save.player.condition)}%`}>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <TrackBar
                    value={Math.round(clamp100(save.player.condition) / 10)}
                    max={10}
                    cap={10}
                    fillHex="#38BDF8"
                    heightClass="h-3.5"
                  />
                  <button
                    type="button"
                    onClick={handleDrinkNrg}
                    className="px-2 py-0.5 bg-[#F97316] border border-white text-[7px] text-white cursor-pointer shrink-0"
                  >
                    NRG({save.player.nrgDrinks})
                  </button>
                </div>
              </WireBox>
              <WireBox title={`XP LVL ${save.player.level}`}>
                <button
                  type="button"
                  onClick={() => setShowLevelUpModal(true)}
                  className="w-full flex items-center justify-between gap-2 pt-0.5 cursor-pointer text-left"
                >
                  <TrackBar
                    value={Math.max(1, Math.round((save.player.xp / Math.max(1, save.player.xpToNext)) * 10))}
                    max={10}
                    cap={10}
                    fillHex="#39B44A"
                    heightClass="h-3.5"
                  />
                  <span className="text-[7px] text-[#E8C14B] shrink-0 tabular-nums">
                    {save.player.skillPoints > 0 ? `${save.player.skillPoints} SP!` : `${Math.round(save.player.xp)}/${Math.round(save.player.xpToNext)}`}
                  </span>
                </button>
              </WireBox>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Clickable Division Standings WireBox (4-team NFL division or Conf top-6) */}
          <div
            role={onOpenStandings ? 'button' : undefined}
            tabIndex={onOpenStandings ? 0 : undefined}
            onClick={onOpenStandings}
            onKeyDown={(e) => {
              if (onOpenStandings && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onOpenStandings();
              }
            }}
            className={`lg:col-span-6 flex ${onOpenStandings ? 'cursor-pointer hover:brightness-110' : ''}`}
          >
            <WireBox
              title={divisionStandings.title}
              rightLabel="W  L  T"
              className="w-full flex flex-col justify-between"
            >
              <div className="space-y-2 pt-1">
                {divisionStandings.rows.map((row) => {
                  const t = getTeamByIdForEra(row.teamId, save.era, save.selectedState);
                  const isMe = row.teamId === save.teamId;
                  return (
                    <div
                      key={row.teamId}
                      className={`flex items-center justify-between py-0.5 text-[10px] sm:text-xs ${
                        isMe ? 'text-[#E8C14B]' : 'text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamLogo team={t} size="xs" />
                        <span className="truncate">{t.name.toUpperCase()}</span>
                      </div>
                      <span className="tabular-nums shrink-0 tracking-widest">
                        {String(Number(row.wins) || 0).padStart(2, ' ')}{' '}
                        {String(Number(row.losses) || 0).padStart(2, ' ')} {Number(row.ties) || 0}
                      </span>
                    </div>
                  );
                })}
              </div>
              {isCoach && (
                <div className="mt-3 pt-2 border-t border-white/40 flex items-center justify-between text-[8px]">
                  <span>JOB SECURITY &amp; SCHEME</span>
                  <span
                    className={
                      clamp100(save.coachSecurity ?? 78) < 35
                        ? 'text-[#EF4444]'
                        : clamp100(save.coachSecurity ?? 78) >= 75
                          ? 'text-[#4ADE80]'
                          : 'text-[#E8C14B]'
                    }
                  >
                    SEC {clamp100(save.coachSecurity ?? 78)}% · {(save.coachScheme ?? 'PRO_STYLE').replace(/_/g, ' ')}
                  </span>
                </div>
              )}
            </WireBox>
          </div>

          {/* Right: FANS %, MORALE, OFFENSE, DEFENSE + compact CONDITION/NRG */}
          <div className="lg:col-span-6 flex flex-col gap-3 justify-between">
            <WireBox title={`FANS ${clamp100(save.player.relationships.fans)}%`}>
              <TrackBar
                value={Math.round(clamp100(save.player.relationships.fans) / 10)}
                max={10}
                cap={10}
                heightClass="h-5"
              />
            </WireBox>

            <div className="grid grid-cols-3 gap-3">
              <WireBox title="MORALE">
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] sm:text-xs text-[#E8C14B]">
                    {clamp100(save.player.morale)}%
                  </span>
                  <MoraleFace morale={save.player.morale} size={20} />
                </div>
              </WireBox>
              <WireBox title="OFFENSE">
                <div className="pt-1 flex justify-center">
                  <PixelStars rating={myTeam.offense / 2} color="#38BDF8" />
                </div>
              </WireBox>
              <WireBox title="DEFENSE">
                <div className="pt-1 flex justify-center">
                  <PixelStars rating={myTeam.defense / 2} color="#EF4444" />
                </div>
              </WireBox>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <WireBox title={isCoach ? 'PROGRAM PREP 100%' : `CONDITION ${clamp100(save.player.condition)}%`}>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <TrackBar
                    value={isCoach ? 10 : Math.round(clamp100(save.player.condition) / 10)}
                    max={10}
                    cap={10}
                    fillHex="#38BDF8"
                    heightClass="h-3.5"
                  />
                  {isCoach ? (
                    <span className="px-2 py-1 bg-[#14532D] border border-white text-[7px] text-[#4ADE80] shrink-0">
                      CC({fo.cc})
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDrinkNrg}
                      className="px-2 py-1 bg-[#F97316] border border-white text-[7px] text-white cursor-pointer shrink-0"
                    >
                      NRG({save.player.nrgDrinks})
                    </button>
                  )}
                </div>
              </WireBox>

              <WireBox title={isCoach ? `COACH LVL ${save.player.level}` : `XP LVL ${save.player.level}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (!isCoach) setShowLevelUpModal(true);
                    else setShowTrainingModal(true);
                  }}
                  className="w-full flex items-center justify-between gap-2 pt-0.5 cursor-pointer text-left"
                >
                  <TrackBar
                    value={Math.max(
                      1,
                      Math.round((save.player.xp / Math.max(1, save.player.xpToNext)) * 10)
                    )}
                    max={10}
                    cap={10}
                    fillHex="#39B44A"
                    heightClass="h-3.5"
                  />
                  <span className="text-[7px] text-[#E8C14B] shrink-0 tabular-nums">
                    {!isCoach && save.player.skillPoints > 0
                      ? `${save.player.skillPoints} SP!`
                      : `${Math.round(save.player.xp)}/${Math.round(save.player.xpToNext)}`}
                  </span>
                </button>
              </WireBox>
            </div>
          </div>
        </div>
        )}

        {/* Crisp Retro Bowl Tip Banner */}
        <div className="pt-1 text-center text-[8px] sm:text-[9px] text-white/90 tracking-wide truncate">
          {tipText}
        </div>
      </div>

      {/* Clean Single-Row Retro Bowl Bottom Bar (6 Chunky Buttons) */}
      <div className="w-full mx-auto px-4 sm:px-6 pt-2">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 flex-nowrap overflow-x-auto pb-1">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap shrink-0">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenOptions?.();
              }}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-2.5 flex items-center justify-center shrink-0"
              title="Settings & Save/Exit"
              aria-label="Settings"
            >
              <svg width="18" height="18" viewBox="0 0 16 16" className="pixelated" aria-hidden="true">
                <rect x="9" y="1" width="4" height="2" fill="#FFFFFF" />
                <rect x="8" y="2" width="2" height="3" fill="#FFFFFF" />
                <rect x="11" y="3" width="3" height="2" fill="#FFFFFF" />
                <rect x="9" y="4" width="4" height="2" fill="#FFFFFF" />
                <rect x="7" y="5" width="3" height="2" fill="#FFFFFF" />
                <rect x="6" y="6" width="3" height="2" fill="#FFFFFF" />
                <rect x="5" y="7" width="3" height="2" fill="#FFFFFF" />
                <rect x="4" y="8" width="3" height="2" fill="#FFFFFF" />
                <rect x="3" y="9" width="3" height="2" fill="#FFFFFF" />
                <rect x="2" y="10" width="3" height="3" fill="#FFFFFF" />
                <rect x="1" y="11" width="3" height="3" fill="#FFFFFF" />
                <rect x="2" y="12" width="1" height="1" fill="#2855FF" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenFrontOffice?.();
              }}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3 sm:px-4 py-2.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0"
            >
              FRONT OFFICE
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenRoster?.();
              }}
              className={`rb-pixel-btn px-3 sm:px-4 py-2.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0 ${
                !isCoach && save.player.skillPoints > 0
                  ? 'bg-[#E8C14B] text-black'
                  : 'bg-[#2855FF] text-white'
              }`}
              style={!isCoach && save.player.skillPoints > 0 ? { textShadow: 'none' } : undefined}
            >
              {isCoach
                ? 'ROSTER'
                : save.player.skillPoints > 0
                  ? `PLAYER (${save.player.skillPoints} SP)`
                  : 'PLAYER'}
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenPlaybook?.();
              }}
              className="rb-pixel-btn bg-[#2855FF] text-[#4ADE80] px-3 sm:px-4 py-2.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0"
            >
              PLAYBOOK
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                if (onOpenTrophyCase) onOpenTrophyCase();
                else onOpenHallOfFame?.();
              }}
              className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-3 sm:px-4 py-2.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0"
            >
              LEGACY
            </button>
          </div>

          <button
            type="button"
            onClick={onPlayGame}
            disabled={!nextGame}
            className="rb-pixel-btn bg-[#39B44A] text-white px-4 sm:px-6 py-2.5 text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {nextGame ? `PLAY WK ${save.week} ▶` : 'CONTINUE ▶'}
          </button>
        </div>
      </div>

      {/* LEVEL UP! Attribute Upgrade Modal (Player Career only) */}
      {!isCoach && showLevelUpModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <div className="text-xs text-[#E8C14B]">
                LEVEL UP! · {save.player.skillPoints} SP AVAILABLE
              </div>
              <button
                type="button"
                onClick={() => setShowLevelUpModal(false)}
                className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1 text-[9px]"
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
                    <div key={attr} className="bg-[#062B66] border-2 border-white/50 p-2.5 flex items-center gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between text-[8px] text-white">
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
                        className="rb-pixel-btn bg-[#39B44A] text-white px-3 py-2 text-[9px] disabled:opacity-35"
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

      {/* Authentic Live Retro Bowl Practice Drills Launcher Modal */}
      {showTrainingModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <div className="text-xs text-[#E8C14B]">
                {isCoach ? 'TEAM PRACTICE DRILLS' : 'RETRO BOWL PRACTICE FIELD'}
              </div>
              <button
                type="button"
                onClick={() => setShowTrainingModal(false)}
                className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1 text-[9px]"
              >
                CLOSE
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="bg-[#062B66] border-2 border-white/60 px-3 py-2 text-[8px]">
                <span className="text-white/70 block">WEEKLY REPS</span>
                <span className={repsLeft > 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'}>
                  {repsLeft}/{MAX_WEEKLY_TRAINING_REPS} LEFT
                </span>
              </div>
              {isCoach ? (
                <div className="bg-[#062B66] border-2 border-white/60 px-3 py-2 text-[8px] col-span-1 sm:col-span-2">
                  <span className="text-white/70 block">COACH PRESTIGE &amp; MORALE</span>
                  <span className="text-[#4ADE80]">
                    HC LVL {save.player.level} · TEAM MORALE {clamp100(save.player.morale)}%
                  </span>
                </div>
              ) : (
                <>
                  <div className="bg-[#062B66] border-2 border-white/60 px-3 py-2 text-[8px]">
                    <span className="text-white/70 block">CONDITION</span>
                    <span className={currentCond >= 20 ? 'text-[#38BDF8]' : 'text-[#F87171]'}>
                      {currentCond}%
                    </span>
                  </div>
                  {save.era !== 'NFL' && (
                    <div className="bg-[#062B66] border-2 border-white/60 px-3 py-2 text-[8px] col-span-2 sm:col-span-1">
                      <span className="text-white/70 block">ACADEMIC GPA</span>
                      <span className={!hasAcademicBlock ? 'text-[#E8C14B]' : 'text-[#F87171]'}>
                        {currentGpa.toFixed(2)}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="bg-[#062B66] border-2 border-white/50 p-3 text-[8px] text-white/85 leading-relaxed">
              {isCoach
                ? `RUN TEAM PRACTICE REPS TO BOOST COACH XP AND TEAM MORALE (+2% PER REP). MAX ${MAX_WEEKLY_TRAINING_REPS} REPS PER WEEK!`
                : `EACH REP SHARPENS GAME SKILLS FOR BONUS XP, BUT DRAINS CONDITIONING${save.era !== 'NFL' ? ' AND STUDY TIME (GPA)' : ''}. MAX ${MAX_WEEKLY_TRAINING_REPS} REPS PER WEEK!`}
            </div>

            {repsLeft <= 0 && (
              <div className="border-2 border-[#FF4040] bg-[#C82323] p-3 text-center text-[8px] text-white">
                WEEKLY CAP REACHED ({MAX_WEEKLY_TRAINING_REPS}/{MAX_WEEKLY_TRAINING_REPS} REPS USED). PLAY THIS WEEK TO RESET PRACTICE REPS!
              </div>
            )}

            {!isCoach && repsLeft > 0 && hasAcademicBlock && (
              <div className="border-2 border-[#FF4040] bg-[#C82323] p-3 text-center text-[8px] text-white">
                ACADEMIC WARNING: GPA BELOW 1.85 ({currentGpa.toFixed(2)}). PLAY GAMES OR HIT STUDY DILEMMAS BEFORE EXTRA PRACTICE!
              </div>
            )}

            {drillBanner && (
              <div className="border-2 border-[#39B44A] bg-[#062B66] p-3 text-center text-[8px] text-[#4ADE80]">
                {drillBanner}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PRACTICE_DRILLS.map((d) => {
                const effCondCost = isCoach ? 0 : getEffectiveCondCost(d.condCost);
                const tooTired = !isCoach && (currentCond < effCondCost || currentCond < 15);
                const locked = repsLeft <= 0 || tooTired || (!isCoach && hasAcademicBlock);
                const costText = isCoach
                  ? `+${d.xpBase} COACH XP · +2% TEAM MORALE`
                  : save.era !== 'NFL'
                    ? `+${d.xpBase} XP · -${effCondCost} COND · -${d.gpaCost.toFixed(2)} GPA`
                    : `+${d.xpBase} XP · -${effCondCost} COND`;
                return (
                  <button
                    key={d.sequence}
                    type="button"
                    disabled={locked}
                    onClick={() => launchLivePractice(d)}
                    className={`rb-pixel-btn p-4 text-left flex flex-col justify-between gap-2 disabled:opacity-45 disabled:cursor-not-allowed ${d.btnBg}`}
                  >
                    <div>
                      <div className="text-[10px] font-bold">
                        {d.title} {locked ? '(LOCKED)' : '>'}
                      </div>
                      <div className="text-[7px] opacity-85 mt-1.5 leading-relaxed">{d.subtitle}</div>
                    </div>
                    <div className="text-[8px] pt-2 border-t border-current/25">
                      {tooTired && repsLeft > 0 && !hasAcademicBlock
                        ? `NEED ${effCondCost}%+ CONDITION`
                        : costText}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
