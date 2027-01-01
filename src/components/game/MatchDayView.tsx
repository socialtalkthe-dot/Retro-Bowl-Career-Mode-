import React, { useEffect, useMemo, useState } from 'react';
import {
  BroadcastNetwork,
  CareerSave,
  CustomFieldConfig,
  PlayerAttributes,
  ScheduleGame,
  StatLine,
} from '../../types/career';
import { getTeamByIdForEra } from '../../data/teams';
import {
  calcMatchXp,
  calcNextLevelXp,
  calculatePointSpread,
  calculateStarRating,
  getDefaultFrontOffice,
  getSkillLabel,
  getTeamRank,
} from '../../engine/careerEngine';
import { getLifestylePerks } from '../../data/shopping';
import { getWeatherMeta } from '../../engine/weatherEngine';
import {
  buildPositionStatsFromMatchScore,
  LiveMatchTelemetry,
  prepareRetroBowlCareerMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import {
  PresserOutcome,
  QuoteTone,
  submitPostGamePresser,
} from '../../engine/phoneSocialEngine';
import {
  buildDefaultFieldConfig,
  getNetworksForEra,
  loadSavedFieldPreset,
  saveFieldPreset,
} from '../../engine/fieldDesigner';
import { RetroSprite } from '../shared/RetroSprite';
import { TeamLogo } from '../shared/TeamLogo';
import {
  DifficultyFlag,
  getStageBgColor,
  PixelStars,
  TrackBar,
  WireBox,
} from '../shared/RetroUi';
import { RetroBowlEngineFrame } from './RetroBowlEngineFrame';
import { FieldDesignerModal } from './FieldDesignerModal';
import { getDefaultCustomPlaybook } from '../../engine/playbookEngine';
import { retroAudio } from '../../audio/retroAudio';

interface MatchDayViewProps {
  save: CareerSave;
  game: ScheduleGame;
  onSaveMatchResult: (
    myScore: number,
    oppScore: number,
    matchStats: StatLine,
    gameRating: number,
    matchMeta?: { redRouteCompletions?: number; redRouteInts?: number; wasSimmed?: boolean; simWeight?: number }
  ) => void;
  onFinishGame: (
    myScore: number,
    oppScore: number,
    matchStats: StatLine,
    gameRating: number,
    alreadySaved?: boolean,
    matchMeta?: { redRouteCompletions?: number; redRouteInts?: number; wasSimmed?: boolean; simWeight?: number }
  ) => void;
  onAbortMatch: () => void;
  onUpdateSave?: (next: CareerSave) => void;
  onOpenOptions?: () => void;
}

type MatchStage = 'PREGAME' | 'ENGINE_LIVE' | 'POSTGAME';

const REALISTIC_SCORES = [
  0, 3, 6, 7, 10, 13, 14, 17, 20, 21, 24, 27, 28, 30, 31, 34, 35, 38, 41, 42, 45,
];

function pickRealisticScore(expected: number): number {
  const jitter = (Math.random() - 0.5) * 18;
  const raw = Math.max(0, Math.min(45, expected + jitter));
  let best = REALISTIC_SCORES[0];
  let bestDist = Infinity;
  for (const s of REALISTIC_SCORES) {
    const d = Math.abs(s - raw);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export const MatchDayView: React.FC<MatchDayViewProps> = ({
  save,
  game,
  onSaveMatchResult,
  onFinishGame,
  onAbortMatch,
  onUpdateSave,
  onOpenOptions,
}) => {
  const [lockedGame] = useState(() => game);
  const myTeam = useMemo(
    () => getTeamByIdForEra(save.teamId, save.era, save.selectedState),
    [save.teamId, save.era, save.selectedState]
  );
  const oppTeam = useMemo(
    () => getTeamByIdForEra(lockedGame.opponentId, save.era, myTeam.state || save.selectedState),
    [lockedGame.opponentId, save.era, myTeam.state, save.selectedState]
  );
  const myRank = useMemo(() => getTeamRank(save, save.teamId), [save, save.teamId]);
  const oppRank = useMemo(() => getTeamRank(save, lockedGame.opponentId), [save, lockedGame.opponentId]);

  const homeTeam = lockedGame.isHome ? myTeam : oppTeam;
  const awayTeam = lockedGame.isHome ? oppTeam : myTeam;
  const awayRank = lockedGame.isHome ? oppRank : myRank;
  const homeRank = lockedGame.isHome ? myRank : oppRank;
  const venueIsDome = homeTeam.roof === 1;
  const weatherMeta = useMemo(
    () => getWeatherMeta(lockedGame.weather, venueIsDome),
    [lockedGame.weather, venueIsDome]
  );

  const stageBg = useMemo(() => getStageBgColor(save, 'HUB'), [save]);

  const [uniformChoice, setUniformChoice] = useState<'home' | 'away' | 'alt'>(save.uniformChoice);
  const [ballIndex, setBallIndex] = useState<number>(1);
  const [preferredNetwork, setPreferredNetwork] = useState<BroadcastNetwork>(
    save.preferredNetwork ?? 'AUTO'
  );
  useEffect(() => {
    if (save.preferredNetwork && save.preferredNetwork !== preferredNetwork) {
      setPreferredNetwork(save.preferredNetwork);
    }
  }, [save.preferredNetwork, preferredNetwork]);
  const [showHsSpreads, setShowHsSpreads] = useState<boolean>(
    save.useMaxPrepsSpreads ?? save.era !== 'HIGH_SCHOOL'
  );
  const [customField, setCustomField] = useState<CustomFieldConfig>(() => {
    return (
      save.customField ??
      loadSavedFieldPreset(homeTeam.id) ??
      buildDefaultFieldConfig(homeTeam, lockedGame.weather)
    );
  });
  const [showFieldDesigner, setShowFieldDesigner] = useState(false);
  const [showLevelUpModal, setShowLevelUpModal] = useState(false);

  const [stage, setStage] = useState<MatchStage>('PREGAME');
  const [initialSnapshot, setInitialSnapshot] = useState<RetroBowlSaveSnapshot | null>(null);
  const [isGarbageTimeLaunch, setIsGarbageTimeLaunch] = useState<boolean>(false);
  const [garbageTimeDone, setGarbageTimeDone] = useState<boolean>(false);
  const [garbageTimeNotice, setGarbageTimeNotice] = useState<string | null>(null);
  const [garbageTimeRewardText, setGarbageTimeRewardText] = useState<string | null>(null);
  const [garbageTimeEligible, setGarbageTimeEligible] = useState<boolean>(false);
  const [pendingSimSaved, setPendingSimSaved] = useState<boolean>(false);
  const [skipGarbageTimePrompt, setSkipGarbageTimePrompt] = useState<boolean>(false);
  const [presserQuote, setPresserQuote] = useState<string>('');
  const [presserTone, setPresserTone] = useState<QuoteTone | undefined>(undefined);
  const [presserResult, setPresserResult] = useState<PresserOutcome | null>(null);
  const [wasEjectedInGame, setWasEjectedInGame] = useState<boolean>(false);
  const [benchedInGameReason, setBenchedInGameReason] = useState<'PERFORMANCE' | 'BLOWOUT' | null>(null);
  const [finalResult, setFinalResult] = useState<{
    myScore: number;
    oppScore: number;
    stats: StatLine;
    gameRating: number;
    wasSimmed?: boolean;
    legacyPct?: number;
    backupNote?: boolean;
  } | null>(null);

  const depthString = save.careerMode === 'COACH' ? 1 : (save.depthChartString ?? 1);
  const injuryWeeks = save.careerMode === 'COACH' ? 0 : Math.max(0, Math.round(Number(save.player.injuryWeeks) || 0));
  const injTypeLow = (save.player.injuryType || '').toLowerCase();
  const isMinorRest = injuryWeeks === 1 && (injTypeLow.includes('rest') || injTypeLow.includes('soreness') || injTypeLow.includes('load'));
  const isInjuredPlayer = save.careerMode !== 'COACH' && injuryWeeks > 0 && !isMinorRest;
  const isBackupPlayer = save.careerMode !== 'COACH' && !isInjuredPlayer && depthString >= 2;

  const spreadInfo = useMemo(
    () => calculatePointSpread(myTeam, oppTeam, lockedGame.isHome, save.standings),
    [myTeam, oppTeam, lockedGame.isHome, save.standings]
  );

  const rawMyRec = save.standings?.[myTeam.id];
  const rawOppRec = save.standings?.[oppTeam.id];
  const myRecord = {
    wins: Number(rawMyRec?.wins) || 0,
    losses: Number(rawMyRec?.losses) || 0,
    ties: Number(rawMyRec?.ties) || 0,
  };
  const oppRecord = {
    wins: Number(rawOppRec?.wins) || 0,
    losses: Number(rawOppRec?.losses) || 0,
    ties: Number(rawOppRec?.ties) || 0,
  };
  const awayRecord = lockedGame.isHome ? oppRecord : myRecord;
  const homeRecord = lockedGame.isHome ? myRecord : oppRecord;
  const awaySpread = lockedGame.isHome ? spreadInfo.oppSpread : spreadInfo.mySpread;
  const homeSpread = lockedGame.isHome ? spreadInfo.mySpread : spreadInfo.oppSpread;

  const isConferenceGame = myTeam.conference === oppTeam.conference;

  const eraLabel =
    save.era === 'HIGH_SCHOOL'
      ? `HS · ${save.selectedState.toUpperCase()} YR ${save.eraYear}`
      : save.era === 'COLLEGE'
        ? `COLLEGE · ${myTeam.conference.toUpperCase()} YR ${save.eraYear}`
        : `PRO · SEASON YR ${save.eraYear}`;

  const qtrLenText =
    save.quarterLength === 2.5 ? '2:30' : `${save.quarterLength}:00`;

  const handleLaunchPlay = () => {
    retroAudio.play('click');
    const updatedSave: CareerSave = {
      ...save,
      uniformChoice,
      preferredNetwork,
      useMaxPrepsSpreads: showHsSpreads,
      customField,
      customPlaybook: save.customPlaybook ?? getDefaultCustomPlaybook(),
    };
    onUpdateSave?.(updatedSave);
    saveFieldPreset(homeTeam.id, customField);
    setIsGarbageTimeLaunch(false);
    setWasEjectedInGame(false);
    setBenchedInGameReason(null);
    const prep = prepareRetroBowlCareerMatch(updatedSave, lockedGame);
    setInitialSnapshot(prep.snapshot);
    setStage('ENGINE_LIVE');
  };

  const handleLaunchGarbageTime = (fromSimResult: { myScore: number; oppScore: number }) => {
    retroAudio.play('click');
    const updatedSave: CareerSave = {
      ...save,
      uniformChoice,
      preferredNetwork,
      useMaxPrepsSpreads: showHsSpreads,
      customField,
      customPlaybook: save.customPlaybook ?? getDefaultCustomPlaybook(),
    };
    onUpdateSave?.(updatedSave);
    saveFieldPreset(homeTeam.id, customField);
    const awayScore = lockedGame.isHome ? fromSimResult.oppScore : fromSimResult.myScore;
    const homeScore = lockedGame.isHome ? fromSimResult.myScore : fromSimResult.oppScore;
    const clockSeconds = 120 + Math.floor(Math.random() * 55); // Q4 2:00–2:54 remaining
    const prep = prepareRetroBowlCareerMatch(updatedSave, lockedGame, {
      awayScore,
      homeScore,
      clockSeconds,
    });
    setIsGarbageTimeLaunch(true);
    setInitialSnapshot(prep.snapshot);
    setStage('ENGINE_LIVE');
  };

  const handleQuickSim = () => {
    retroAudio.play('click');
    const myPow =
      (Number(myTeam.offense) || 6) +
      (Number(myTeam.defense) || 6) +
      (Number(save.player.starRating) || 2.5) * 1.1;
    const oppPow = (Number(oppTeam.offense) || 6) + (Number(oppTeam.defense) || 6) + 3.5;
    const diff = myPow - oppPow;

    let myScore = pickRealisticScore(19 + diff * 0.9);
    let oppScore = pickRealisticScore(18 - diff * 0.85);

    if (myScore === oppScore) {
      const otPool = [3, 6, 7];
      const otPts = otPool[Math.floor(Math.random() * otPool.length)];
      if (Math.random() < 0.5 + diff * 0.03) {
        myScore += otPts;
      } else {
        oppScore += otPts;
      }
    }

    const built = buildPositionStatsFromMatchScore(save, myScore, oppScore);
    if (isInjuredPlayer) {
      built.stats.passAtt = 0;
      built.stats.passComp = 0;
      built.stats.passYards = 0;
      built.stats.passTD = 0;
      built.stats.rushAtt = 0;
      built.stats.rushYards = 0;
      built.stats.rushTD = 0;
      built.stats.receptions = 0;
      built.stats.recYards = 0;
      built.stats.recTD = 0;
    } else if (isBackupPlayer) {
      built.stats.passAtt = 0;
      built.stats.passComp = 0;
      built.stats.passYards = 0;
      built.stats.passTD = 0;
      built.stats.rushAtt = 0;
      built.stats.rushYards = 0;
      built.stats.rushTD = 0;
      built.stats.receptions = 0;
      built.stats.recYards = 0;
      built.stats.recTD = 0;
      built.gameRating = 5;
    }

    const margin = Math.abs(myScore - oppScore);
    let offeredGarbageTime = false;
    if (!isInjuredPlayer && isBackupPlayer) {
      offeredGarbageTime =
        margin >= 17
          ? Math.random() < 0.82
          : margin >= 10
            ? Math.random() < 0.52
            : Math.random() < 0.22;
    }
    setGarbageTimeEligible(offeredGarbageTime);
    setGarbageTimeDone(false);
    setSkipGarbageTimePrompt(false);
    setGarbageTimeRewardText(null);
    if (isBackupPlayer && !offeredGarbageTime) {
      setGarbageTimeNotice('COACH KEPT STARTER IN — NO GARBAGE TIME REPS THIS WEEK.');
    } else {
      setGarbageTimeNotice(null);
    }

    // Hold saving if garbage time is offered so jumping into real Q4 only saves the match ONCE.
    if (offeredGarbageTime) {
      setPendingSimSaved(false);
    } else {
      const backupSimWeight = isBackupPlayer ? 0.25 : 1;
      onSaveMatchResult(myScore, oppScore, built.stats, built.gameRating, {
        redRouteCompletions: 0,
        redRouteInts: 0,
        wasSimmed: !isBackupPlayer,
        simWeight: backupSimWeight,
      });
      setPendingSimSaved(true);
    }
    setFinalResult({
      myScore,
      oppScore,
      stats: built.stats,
      gameRating: built.gameRating,
      wasSimmed: true,
      legacyPct: isBackupPlayer ? 85 : 40,
      backupNote: isBackupPlayer,
    });
    setStage('POSTGAME');
  };

  const handleSyncCompletedMatch = (
    myScore: number,
    oppScore: number,
    latestSnapshot: RetroBowlSaveSnapshot,
    directStats?: StatLine,
    rawTelemetry?: LiveMatchTelemetry
  ) => {
    const built = buildPositionStatsFromMatchScore(
      save,
      myScore,
      oppScore,
      latestSnapshot,
      rawTelemetry ?? (directStats ? {
        passAtt: directStats.passAtt,
        passComp: directStats.passComp,
        passYds: directStats.passYards,
        passTd: directStats.passTD,
        ints: directStats.interceptions,
        receptions: directStats.receptions,
        targets: directStats.targets,
        recYds: directStats.recYards,
        recTd: directStats.recTD,
        rushAtt: directStats.rushAtt,
        rushYds: directStats.rushYards,
        rushTd: directStats.rushTD,
        tackles: directStats.tackles,
        sacks: directStats.sacks,
        defInts: directStats.defInt,
        blocks: directStats.blocks,
        fgMade: directStats.fgMade,
        fgAtt: directStats.fgAtt,
        fgLong: directStats.fgLong,
        xpMade: directStats.xpMade,
        xpAtt: directStats.xpAtt,
        punts: directStats.punts,
        puntYds: directStats.puntYards,
        puntIn20: directStats.puntIn20,
        retYds: directStats.returnYards,
        longestPlay: directStats.longestPlay,
      } : undefined)
    );
    const didEject = Boolean(rawTelemetry?.ejected || wasEjectedInGame);
    const pulledReason = rawTelemetry?.benchedReason ?? benchedInGameReason ?? null;
    if (didEject) setWasEjectedInGame(true);
    if (pulledReason) setBenchedInGameReason(pulledReason);
    if (isGarbageTimeLaunch) {
      const tdScored =
        (built.stats.passTD || 0) + (built.stats.rushTD || 0) + (built.stats.recTD || 0) > 0;
      const bonusTrust = tdScored ? 12 : built.gameRating >= 7 ? 9 : 6;
      const bonusXp = tdScored ? 75 : 45;
      let msg = `Q4 GARBAGE TIME COMPLETE! +${bonusXp} XP · +${bonusTrust} COACH TRUST${tdScored ? ' · TD DRIVE!' : ''}`;
      if (onUpdateSave) {
        const next: CareerSave = JSON.parse(JSON.stringify(save));
        next.player.xp = (Number(next.player.xp) || 0) + bonusXp;
        next.player.relationships.coach = Math.max(
          0,
          Math.min(100, (next.player.relationships.coach ?? 50) + bonusTrust)
        );
        next.coachTrustGrade = next.player.relationships.coach;
        while (next.player.xp >= Math.max(1, next.player.xpToNext || 100)) {
          next.player.xp -= Math.max(1, next.player.xpToNext || 100);
          next.player.level = (next.player.level || 1) + 1;
          next.player.skillPoints = (next.player.skillPoints || 0) + 1;
          next.player.xpToNext = calcNextLevelXp(next.player.xpToNext || 100);
        }
        if (next.depthChartString && next.depthChartString >= 2 && next.player.relationships.coach >= 82) {
          next.depthChartString = 1;
          msg += ' · PROMOTED TO #1 STARTER!';
        }
        onUpdateSave(next);
      }
      setGarbageTimeRewardText(msg);
      setGarbageTimeDone(true);
      setGarbageTimeEligible(false);
      setIsGarbageTimeLaunch(false);
    }
    // Smooth Legacy Points scaling:
    // - Full game played: 100% (simWeight = 0)
    // - Played as backup in Q4 garbage time: 100% (simWeight = 0)
    // - Played some snaps then simmed rest: scales from 50% (few snaps) up to 100% (full game)
    let partialSimWeight = 0;
    let earnedLegacyPct = 100;
    const isPartialSim = Boolean(rawTelemetry?.simRestOfGame && !isGarbageTimeLaunch && !didEject);
    if (isPartialSim) {
      const simFrac = Math.max(0.05, Math.min(1, Number(rawTelemetry?.simFraction) || 0.75));
      const playedFrac = Math.max(0, Math.min(1, 1 - simFrac));
      // 0+ snaps played starts at 50% legacy and scales smoothly up to 100%
      earnedLegacyPct = Math.round(Math.max(50, Math.min(100, 50 + playedFrac * 50)));
      // Convert earned % back into simWeight matching getLegacySimMultiplier (0.4 + (1 - w) * 0.6)
      partialSimWeight = Math.max(0, Math.min(1, (1 - earnedLegacyPct / 100) / 0.6));
    }
    onSaveMatchResult(
      myScore,
      oppScore,
      built.stats,
      built.gameRating,
      partialSimWeight > 0
        ? { wasSimmed: partialSimWeight >= 0.5, simWeight: partialSimWeight }
        : undefined
    );
    setPendingSimSaved(true);
    setFinalResult({
      myScore,
      oppScore,
      stats: built.stats,
      gameRating: built.gameRating,
      wasSimmed: partialSimWeight > 0,
      legacyPct: earnedLegacyPct,
      backupNote: isGarbageTimeLaunch,
    });
    setStage('POSTGAME');
  };

  const handleUpgradeAttr = (attr: keyof PlayerAttributes) => {
    if (save.player.skillPoints <= 0 || !onUpdateSave) return;
    const cur = save.player.attributes[attr] ?? 5;
    const cap = save.player.maxAttributes[attr] ?? 8;
    if (cur >= cap) return;
    retroAudio.play('starrating');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.player.skillPoints -= 1;
    next.player.attributes[attr] = cur + 1;
    next.player.starRating = calculateStarRating(next.player.attributes);
    onUpdateSave(next);
  };

  if (stage === 'ENGINE_LIVE' && initialSnapshot) {
    const awayRecStr = `${awayRecord.wins}-${awayRecord.losses}`;
    const homeRecStr = `${homeRecord.wins}-${homeRecord.losses}`;
    const awayRankNum = awayRank?.hasGames && awayRank.rank <= 25 ? awayRank.rank : null;
    const homeRankNum = homeRank?.hasGames && homeRank.rank <= 25 ? homeRank.rank : null;

    return (
      <RetroBowlEngineFrame
        era={save.era}
        title={
          isGarbageTimeLaunch
            ? 'Q4 GARBAGE TIME'
            : lockedGame.isPlayoff
              ? lockedGame.playoffRoundName?.toUpperCase() || 'PLAYOFF MATCHUP'
              : `WEEK ${lockedGame.week}`
        }
        eraLabel={eraLabel}
        myTeam={myTeam}
        oppTeam={oppTeam}
        awayRank={awayRankNum}
        homeRank={homeRankNum}
        awayRecord={awayRecStr}
        homeRecord={homeRecStr}
        isHome={lockedGame.isHome}
        uniformChoice={uniformChoice}
        replaysMode={save.replaysMode ?? 'BIG_PLAYS'}
        playerName={`${save.player.firstName} ${save.player.lastName}`}
        jersey={save.player.jersey}
        position={save.player.position}
        starRating={save.player.starRating}
        skinTone={save.player.skinTone}
        playerAttributes={save.player.attributes}
        quarterMinutes={save.quarterLength}
        playClockSeconds={save.playClockSeconds ?? 20}
        weatherLabel={weatherMeta.label}
        difficultyLabel={save.difficulty.toUpperCase()}
        quarterLengthLabel={qtrLenText}
        customField={customField}
        preferredNetwork={preferredNetwork}
        week={lockedGame.week}
        isPlayoff={lockedGame.isPlayoff}
        playoffRoundName={lockedGame.playoffRoundName}
        onChangeNetwork={(net) => {
          setPreferredNetwork(net);
          onUpdateSave?.({ ...save, preferredNetwork: net });
        }}
        initialSnapshot={initialSnapshot}
        careerMode={save.careerMode ?? 'PLAYER'}
        playBothSides={(save.careerMode ?? 'PLAYER') === 'COACH'}
        playbook={save.customPlaybook ?? getDefaultCustomPlaybook()}
        initialSidelineWatch={isBackupPlayer && !isGarbageTimeLaunch}
        stadiumPulse={
          lockedGame.isHome
            ? 15
            : Math.max(
                25,
                Math.min(
                  100,
                  Math.round(
                    oppTeam.defense * 6 +
                      (lockedGame.isPlayoff ? 32 : isConferenceGame ? 18 : 8)
                  )
                )
              )
        }
        onUpdatePlaybook={(nextPb) => onUpdateSave?.({ ...save, customPlaybook: nextPb })}
        onTrashTalkConsequence={(conseq) => {
          if (!onUpdateSave) return;
          const next: CareerSave = JSON.parse(JSON.stringify(save));
          if (conseq.fineAmount > 0) {
            next.player.cash = Math.max(0, (Number(next.player.cash) || 0) - conseq.fineAmount);
          }
          next.player.morale = Math.max(0, Math.min(100, (Number(next.player.morale) || 75) + conseq.moraleDelta));
          next.player.relationships.coach = Math.max(
            0,
            Math.min(100, (Number(next.player.relationships.coach) || 50) + conseq.coachDelta)
          );
          next.player.relationships.fans = Math.max(
            0,
            Math.min(100, (Number(next.player.relationships.fans) || 50) + conseq.fansDelta)
          );
          if (next.life) {
            next.life.teamBond = Math.max(0, Math.min(100, (Number(next.life.teamBond) || 60) + conseq.teamBondDelta));
            next.life.hype = Math.max(0, Math.min(100, (Number(next.life.hype) || 50) + conseq.hypeDelta));
          }
          if (conseq.ejected) {
            setWasEjectedInGame(true);
            // Additional team-wide ejection fallout: hurts locker room morale, team bond, and logs a headline
            next.player.relationships.coach = Math.max(0, (Number(next.player.relationships.coach) || 50) - 8);
            next.coachTrustGrade = next.player.relationships.coach;
            if (next.life) {
              next.life.teamBond = Math.max(0, (Number(next.life.teamBond) || 60) - 6);
            }
            if (Array.isArray(next.roster)) {
              next.roster = next.roster.map((tm) => ({
                ...tm,
                morale: Math.max(15, (Number(tm.morale) || 70) - 6),
              }));
            }
            if (typeof next.player.relationships.teammates === 'number') {
              next.player.relationships.teammates = Math.max(
                0,
                next.player.relationships.teammates - 8
              );
            }
            next.newsFeed = next.newsFeed ?? [];
            next.newsFeed.unshift({
              id: `eject_${Date.now()}`,
              week: next.week,
              headline: `${next.player.lastName.toUpperCase()} EJECTED VS ${oppTeam.shortName.toUpperCase()}`,
              body: `Tossed from Week ${next.week} after losing composure — team morale and chemistry took a hit.`,
            });
            if (next.newsFeed.length > 30) next.newsFeed = next.newsFeed.slice(0, 30);
          }
          onUpdateSave(next);
        }}
        onSyncCompletedMatch={handleSyncCompletedMatch}
        onAbort={onAbortMatch}
        onOpenOptions={onOpenOptions}
      />
    );
  }

  if (stage === 'POSTGAME' && finalResult) {
    // Do NOT reveal final score while Q4 garbage time opportunity is waiting for player's decision!
    if (garbageTimeEligible && !garbageTimeDone && !isInjuredPlayer && !skipGarbageTimePrompt) {
      return (
        <div
          className="w-full h-full overflow-y-auto overflow-x-hidden flex items-center justify-center p-4 sm:p-6"
          style={{ backgroundColor: stageBg, ['--rb-stage-bg' as string]: stageBg }}
        >
          <div className="w-full max-w-xl bg-[#062B66] border-2 border-[#E8C14B] shadow-[4px_4px_0_#000] p-6 space-y-5 text-center">
            <div className="inline-block bg-[#451A03] border border-[#E8C14B] px-3 py-1 text-[9px] text-[#E8C14B] tracking-wider">
              COACH IS CALLING YOUR NUMBER
            </div>
            <div className="flex items-center justify-center gap-5">
              <div className="flex flex-col items-center gap-1.5">
                <TeamLogo team={myTeam} size="md" />
                <span className="text-[10px] text-white rb-shadow">{myTeam.shortName}</span>
              </div>
              <div className="text-center space-y-1">
                <div className="text-[8px] text-white/65 tracking-widest">FINAL SCORE</div>
                <div className="text-xl sm:text-2xl text-[#E8C14B] rb-shadow tracking-widest">? - ?</div>
                <div className="text-[8px] text-[#7CE8A8] tracking-wider">Q4 · GARBAGE TIME</div>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <TeamLogo team={oppTeam} size="md" />
                <span className="text-[10px] text-white rb-shadow">{oppTeam.shortName}</span>
              </div>
            </div>
            <p className="text-[9px] text-white/85 leading-relaxed max-w-md mx-auto">
              Late in the 4th quarter, the coach is waving you onto the field for live reps! The final score is hidden until you finish playing or choose to skip.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleLaunchGarbageTime(finalResult)}
                className="rb-pixel-btn bg-[#E8C14B] text-black px-5 py-2.5 text-[10px] cursor-pointer"
                style={{ textShadow: 'none' }}
              >
                JUMP IN Q4 ▶
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  if (!pendingSimSaved) {
                    onSaveMatchResult(finalResult.myScore, finalResult.oppScore, finalResult.stats, finalResult.gameRating, {
                      redRouteCompletions: 0,
                      redRouteInts: 0,
                      wasSimmed: !isBackupPlayer,
                      simWeight: isBackupPlayer ? 0.25 : 1,
                    });
                    setPendingSimSaved(true);
                  }
                  setSkipGarbageTimePrompt(true);
                }}
                className="rb-pixel-btn bg-[#1E293B] border-2 border-white/70 text-white px-4 py-2.5 text-[9px] cursor-pointer"
              >
                SKIP &amp; VIEW FINAL
              </button>
            </div>
          </div>
        </div>
      );
    }

    const won = finalResult.myScore > finalResult.oppScore;
    const st = finalResult.stats;
    const perks = getLifestylePerks(save.player.ownedItemIds ?? []);
    const fo = save.frontOffice
      ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
      : getDefaultFrontOffice(save.era);
    const facilityXpPct = Math.max(0, (fo.trainingLevel - 1) * 4);
    const xpGained = calcMatchXp(finalResult.gameRating, won, perks.xpBonusPct + facilityXpPct);

    let projXp = (Number(save.player.xp) || 0) + xpGained;
    let projLevel = Number(save.player.level) || 1;
    let projToNext = Math.max(1, Number(save.player.xpToNext) || 100);
    let levelsGained = 0;
    while (projXp >= projToNext) {
      projXp -= projToNext;
      projLevel += 1;
      levelsGained += 1;
      projToNext = calcNextLevelXp(projToNext);
    }
    const xpBarSegments = Math.max(1, Math.min(10, Math.round((projXp / Math.max(1, projToNext)) * 10)));

    return (
      <div
        className="w-full h-full overflow-y-auto overflow-x-hidden flex items-center justify-center p-4 sm:p-6"
        style={{ backgroundColor: stageBg, ['--rb-stage-bg' as string]: stageBg }}
      >
        <div className="w-full max-w-2xl bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/30 pb-3">
            <div className="flex items-center gap-3 min-w-0">
              <TeamLogo team={myTeam} size="sm" />
              <div className="min-w-0">
                <div className="text-[9px] text-[#E8C14B] rb-shadow">
                  {won ? 'VICTORY · FINAL' : 'FINAL WHISTLE'}
                </div>
                <h1 className="text-base sm:text-xl text-white rb-shadow mt-1 tabular-nums">
                  {myTeam.shortName} {Math.round(finalResult.myScore)} - {Math.round(finalResult.oppScore)} {oppTeam.shortName}
                </h1>
              </div>
              <TeamLogo team={oppTeam} size="sm" />
            </div>
            <div className="bg-[#062B66] border-2 border-[#E8C14B] px-4 py-2 text-center shadow-[3px_3px_0_#000]">
              <div className="text-[8px] text-white/75">RATING</div>
              <div className="text-base text-[#E8C14B] mt-0.5 tabular-nums">
                {Math.round(finalResult.gameRating)}/10
              </div>
            </div>
          </div>

          {(() => {
            const isCoach = save.careerMode === 'COACH';
            const pos = save.player.position;
            const tiles: Array<{ label: string; value: string }> = [];

            if (isCoach) {
              tiles.push(
                { label: 'PASS', value: `${Math.round(st.passComp)}/${Math.round(st.passAtt)}` },
                { label: 'PASS YDS', value: String(Math.round(st.passYards)) },
                { label: 'PASS TD / INT', value: `${Math.round(st.passTD)} / ${Math.round(st.interceptions)}` },
                { label: 'RUSH', value: `${Math.round(st.rushAtt)} CAR · ${Math.round(st.rushYards)}Y` },
                { label: 'RUSH TD', value: String(Math.round(st.rushTD)) },
                { label: 'DEFENSE', value: `${Math.round(st.tackles)} TCK · ${Math.round(st.sacks)} SCK` },
                { label: 'KICKING', value: `${Math.round(st.fgMade)}/${Math.round(st.fgAtt)} FG` },
                { label: 'PAT', value: `${Math.round(st.xpMade)}/${Math.round(st.xpAtt)}` }
              );
            } else if (pos === 'QB') {
              tiles.push(
                { label: 'COMP / ATT', value: `${Math.round(st.passComp)}/${Math.round(st.passAtt)}` },
                { label: 'PASS YDS', value: String(Math.round(st.passYards)) },
                { label: 'PASS TD', value: String(Math.round(st.passTD)) },
                { label: 'INT', value: String(Math.round(st.interceptions)) },
                { label: 'RUSH ATT / YDS', value: `${Math.round(st.rushAtt)} / ${Math.round(st.rushYards)}` },
                { label: 'RUSH TD', value: String(Math.round(st.rushTD)) }
              );
            } else if (pos === 'RB' || pos === 'WR' || pos === 'TE' || pos === 'KR' || pos === 'PR') {
              const touches = Math.round((st.rushAtt || 0) + (st.receptions || 0));
              const scrim = Math.round((st.rushYards || 0) + (st.recYards || 0));
              const tds = Math.round((st.rushTD || 0) + (st.recTD || 0));
              tiles.push(
                { label: pos === 'RB' ? 'CAR / REC' : 'REC / TGT', value: pos === 'RB' ? `${Math.round(st.rushAtt)} / ${Math.round(st.receptions)}` : `${Math.round(st.receptions)}/${Math.round(Math.max(st.targets, st.receptions))}` },
                { label: 'SCRIMMAGE YDS', value: String(scrim) },
                { label: 'AVG / TOUCH', value: touches > 0 ? (scrim / touches).toFixed(1) : '0.0' },
                { label: 'TOUCHDOWNS', value: String(tds) },
                { label: 'LONG PLAY', value: `${Math.round(st.longestPlay)} YD` }
              );
              if (st.blocks > 0) tiles.push({ label: 'BLOCKS', value: String(Math.round(st.blocks)) });
            } else if (pos === 'OL') {
              tiles.push(
                { label: 'KEY BLOCKS', value: String(Math.round(st.blocks)) },
                { label: 'PANCAKES', value: String(Math.round(st.pancakes)) },
                { label: 'SACKS ALLOWED', value: String(Math.round(st.sacksAllowed)) },
                { label: 'TEAM YDS', value: String(Math.round(st.passYards + st.rushYards)) }
              );
            } else if (pos === 'K' || pos === 'P') {
              tiles.push(
                { label: 'FG MADE / ATT', value: `${Math.round(st.fgMade)}/${Math.round(st.fgAtt)}` },
                { label: 'FG LONG', value: `${Math.round(st.fgLong)} YD` },
                { label: 'PAT MADE / ATT', value: `${Math.round(st.xpMade)}/${Math.round(st.xpAtt)}` },
                { label: 'PUNTS / IN 20', value: `${Math.round(st.punts || 0)}/${Math.round(st.puntIn20 || 0)}` }
              );
            } else {
              tiles.push(
                { label: 'TACKLES', value: String(Math.round(st.tackles)) },
                { label: 'TFL', value: String(Math.round(st.tfl)) },
                { label: 'SACKS', value: String(Math.round(st.sacks)) },
                { label: 'DEF INT', value: String(Math.round(st.defInt)) },
                { label: 'PASS DEFL', value: String(Math.round(st.passDeflections)) }
              );
            }

            return (
              <>
                <WireBox title={isCoach ? 'TEAM BOX SCORE' : `${pos} BOX SCORE`} stageBg="#062B66">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                    {tiles.map((t) => (
                      <StatTile key={t.label} label={t.label} value={t.value} />
                    ))}
                  </div>
                </WireBox>

                {/* Retro Bowl Post-Game XP LVL Progress Bar */}
                <WireBox
                  title={
                    isCoach
                      ? `COACH LVL ${projLevel}${levelsGained > 0 ? ' · LEVEL UP!' : ''}`
                      : `XP LVL ${projLevel}${levelsGained > 0 ? ' · LEVEL UP!' : ''}`
                  }
                  rightLabel={`+${xpGained} XP`}
                  stageBg="#062B66"
                >
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <TrackBar
                          value={xpBarSegments}
                          max={10}
                          cap={10}
                          fillHex="#4ADE80"
                          heightClass="h-4"
                        />
                      </div>
                      <span className="text-[8px] text-[#E8C14B] tabular-nums shrink-0">
                        {Math.round(projXp)}/{Math.round(projToNext)}
                      </span>
                    </div>
                    {!isCoach && levelsGained > 0 && (
                      <div className="text-[8px] text-[#4ADE80]">
                        +{levelsGained} SKILL POINT{levelsGained > 1 ? 'S' : ''} UNLOCKED FOR HUB UPGRADES!
                      </div>
                    )}
                  </div>
                </WireBox>

                {garbageTimeRewardText && (
                  <div className="bg-[#14532D] border-2 border-[#4ADE80] p-2.5 text-[9px] text-[#86EFAC] text-center shadow-[2px_2px_0_#000]">
                    {garbageTimeRewardText}
                  </div>
                )}

                {garbageTimeNotice && !garbageTimeEligible && !garbageTimeDone && (
                  <div className="bg-[#1E293B] border-2 border-white/40 p-2.5 text-[9px] text-white/85 text-center shadow-[2px_2px_0_#000]">
                    {garbageTimeNotice}
                  </div>
                )}

                {wasEjectedInGame && (
                  <div className="bg-[#450A0A] border-2 border-[#EF4444] p-2.5 text-[9px] text-[#FECACA] text-center shadow-[2px_2px_0_#000]">
                    EJECTED IN-GAME · STATS FROZEN AT EJECTION · TEAM MORALE &amp; CHEMISTRY HIT
                  </div>
                )}

                {!wasEjectedInGame && benchedInGameReason && (
                  <div className="bg-[#451A03] border-2 border-[#F59E0B] p-2.5 text-[9px] text-[#FDE68A] text-center shadow-[2px_2px_0_#000]">
                    {benchedInGameReason === 'PERFORMANCE'
                      ? 'BENCHED FOR BACKUP (POOR PERFORMANCE) · STATS FROZEN WHEN PULLED'
                      : 'PULLED FOR BACKUP (BLOWOUT) · NO FURTHER STATS COUNTED'}
                  </div>
                )}

                {/* FREE-FORM POST-GAME PRESS CONFERENCE (Player & Head Coach tailored) */}
                <WireBox
                  title={isCoach ? 'HEAD COACH PRESS CONFERENCE' : 'POST-GAME PRESS CONFERENCE'}
                  rightLabel={presserResult ? `VIRAL ${presserResult.viralScore}` : wasEjectedInGame ? 'EJECTION MIC' : 'LIVE MIC'}
                  stageBg="#062B66"
                >
                  {(() => {
                    const bossLabel = save.era === 'NFL' ? 'OWNER' : 'AD';
                    const presserQ = wasEjectedInGame
                      ? `You were ejected tonight against ${oppTeam.shortName} and left your teammates shorthanded — what happened out there, and how do you make this right in the locker room?`
                      : isCoach
                        ? won
                          ? `Coach, big ${Math.round(finalResult.myScore)}-${Math.round(finalResult.oppScore)} victory over ${oppTeam.shortName}! What clicked for your squad tonight?`
                          : `Coach, tough ${Math.round(finalResult.myScore)}-${Math.round(finalResult.oppScore)} loss to ${oppTeam.shortName}. What do you tell the fans and the ${bossLabel}?`
                        : won
                          ? `Big ${Math.round(finalResult.myScore)}-${Math.round(finalResult.oppScore)} win over ${oppTeam.shortName}! What do you want to tell the fans and the league?`
                          : `Tough ${Math.round(finalResult.myScore)}-${Math.round(finalResult.oppScore)} loss against ${oppTeam.shortName}. What went wrong out there?`;
                    const presets: Array<{ tone: QuoteTone; label: string; sample: string }> = wasEjectedInGame
                      ? [
                          {
                            tone: 'HUMBLE',
                            label: 'OWN IT',
                            sample: `I let my emotions get the best of me and let my teammates down. That's on me — I owe them better.`,
                          },
                          {
                            tone: 'CONFIDENT',
                            label: 'MOVE FORWARD',
                            sample: `It happened, I'm frustrated, and I'm taking the fine. We'll lock in and respond next week.`,
                          },
                          {
                            tone: 'TRASH_TALK',
                            label: 'DEFEND IT',
                            sample: `${oppTeam.shortName} was talking reckless all game. I'm not backing down from anybody.`,
                          },
                          {
                            tone: 'CALL_OUT',
                            label: 'BLAME REFS',
                            sample: `That ejection was soft as hell. The officials lost control of the whole game.`,
                          },
                          {
                            tone: 'FUNNY',
                            label: 'NO COMMENT',
                            sample: `I'm just here so I don't get fined any more. Next question.`,
                          },
                        ]
                      : isCoach
                      ? [
                          {
                            tone: 'HUMBLE',
                            label: 'PRAISE TEAM',
                            sample: won
                              ? `Proud of how our players and staff prepared all week. Total team win.`
                              : `That loss is on me as head coach. Our guys fought — I have to put them in better spots.`,
                          },
                          {
                            tone: 'CONFIDENT',
                            label: 'SCHEME TALK',
                            sample: won
                              ? `We dictated tempo and won the line of scrimmage. Nobody executes our playbook better.`
                              : `We saw adjustments we can make on film right away. We'll be ready next week.`,
                          },
                          {
                            tone: 'TRASH_TALK',
                            label: 'TRASH TALK',
                            sample: won
                              ? `We came in knowing ${oppTeam.shortName} couldn't hang four quarters with us.`
                              : `${oppTeam.shortName} got every bounce tonight. Circle the rematch on the calendar.`,
                          },
                          {
                            tone: 'CALL_OUT',
                            label: 'BLAME REFS',
                            sample: `I'll take the fine — some of those calls tonight changed the entire game.`,
                          },
                          {
                            tone: 'FUNNY',
                            label: 'SHORT & DRY',
                            sample: won
                              ? `Onto next week. That's all I've got.`
                              : `Next question. We're onto the next opponent.`,
                          },
                        ]
                      : [
                          {
                            tone: 'HUMBLE',
                            label: 'HUMBLE',
                            sample: won
                              ? `All credit to my teammates and coaches — we stayed locked in together.`
                              : `I gotta be better. We'll watch the film and bounce back stronger.`,
                          },
                          {
                            tone: 'CONFIDENT',
                            label: 'CONFIDENT',
                            sample: won
                              ? `This is just the beginning. Nobody wants to see us right now.`
                              : `Keep sleeping on us. We're coming back for everybody on the schedule.`,
                          },
                          {
                            tone: 'TRASH_TALK',
                            label: 'TRASH TALK',
                            sample: won
                              ? `${oppTeam.shortName} talked all week and got smoked! Light work.`
                              : `${oppTeam.shortName} got lucky today. Wait till we see them again.`,
                          },
                          {
                            tone: 'CALL_OUT',
                            label: 'BLAME REFS',
                            sample: `Some of those flags were straight up terrible. Refs killed our momentum.`,
                          },
                          {
                            tone: 'FUNNY',
                            label: 'JOKE',
                            sample: won
                              ? `Win secured, now somebody point me to the postgame wings.`
                              : `I blame whoever messed up my pregame playlist.`,
                          },
                        ];
                    if (presserResult) {
                      return (
                        <div className="space-y-2 pt-1">
                          <div className="bg-black/45 border border-[#E8C14B] p-2.5 space-y-1">
                            <div className="text-[10px] text-[#E8C14B]">{presserResult.headline}</div>
                            <div className="text-[9px] text-white/90 normal-case leading-snug">
                              {presserResult.reporterFollowUp}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[8px] tabular-nums">
                            <span className="px-2 py-0.5 bg-[#14532D] border border-[#4ADE80] text-[#86EFAC]">
                              +{presserResult.followersDelta} FOL
                            </span>
                            <span className={`px-2 py-0.5 border ${presserResult.trustDelta >= 0 ? 'bg-[#0C4A6E] border-[#38BDF8] text-[#BAE6FD]' : 'bg-[#7F1D1D] border-[#FCA5A5] text-[#FECACA]'}`}>
                              {presserResult.trustDelta >= 0 ? '+' : ''}{presserResult.trustDelta} {isCoach ? `${bossLabel} SEC` : 'TRUST'}
                            </span>
                            <span className={`px-2 py-0.5 border ${presserResult.teamDelta >= 0 ? 'bg-[#14532D] border-[#4ADE80] text-[#86EFAC]' : 'bg-[#7F1D1D] border-[#FCA5A5] text-[#FECACA]'}`}>
                              {presserResult.teamDelta >= 0 ? '+' : ''}{presserResult.teamDelta} {isCoach ? 'LOCKER RM' : 'TEAM'}
                            </span>
                            <span className="px-2 py-0.5 bg-[#581C87] border border-[#E879F9] text-[#F5D0FE]">
                              {presserResult.moodDelta >= 0 ? '+' : ''}{presserResult.moodDelta} MOOD
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div className="space-y-2 pt-1">
                        <div className="text-[9px] text-[#E2D9EC] normal-case leading-snug">
                          &ldquo;{presserQ}&rdquo;
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {presets.map((p) => (
                            <button
                              key={p.tone}
                              type="button"
                              onClick={() => {
                                retroAudio.play('click');
                                setPresserTone(p.tone);
                                setPresserQuote(p.sample);
                              }}
                              className={`px-2 py-1 border text-[8px] cursor-pointer ${
                                presserTone === p.tone
                                  ? 'bg-[#E8C14B] text-black border-white rb-no-text-shadow'
                                  : 'bg-[#0B1E46] text-white border-white/45 hover:border-white'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap sm:flex-nowrap gap-2">
                          <input
                            type="text"
                            maxLength={220}
                            value={presserQuote}
                            onChange={(e) => {
                              setPresserQuote(e.target.value);
                              setPresserTone(undefined);
                            }}
                            placeholder={isCoach ? 'Speak from the podium as Head Coach...' : 'Say literally anything to the press...'}
                            className="flex-1 min-w-0 px-3 py-2 bg-white border-2 border-black text-[10px] text-black placeholder:text-black/45 normal-case focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={!presserQuote.trim()}
                            onClick={() => {
                              retroAudio.play('starrating');
                              const res = submitPostGamePresser(save, {
                                won,
                                myScore: finalResult.myScore,
                                oppScore: finalResult.oppScore,
                                oppName: oppTeam.shortName,
                                question: presserQ,
                                quote: presserQuote,
                                forcedTone: presserTone,
                                wasEjected: wasEjectedInGame,
                              });
                              onUpdateSave?.(res.nextSave);
                              setPresserResult(res.outcome);
                            }}
                            className="rb-pixel-btn bg-[#E8C14B] text-black px-4 py-2 text-[9px] disabled:opacity-40 shrink-0"
                            style={{ textShadow: 'none' }}
                          >
                            ANSWER MIC ▶
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </WireBox>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-white/25">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[9px] text-[#4ADE80]">
                      {isCoach
                        ? `HEAD COACH · ${save.player.lastName.toUpperCase()} · SEC ${Math.round(save.coachSecurity ?? 78)}%`
                        : `${save.player.position} #${save.player.jersey} · ${save.player.lastName.toUpperCase()}`}
                    </span>
                    {!isCoach && save.player.skillPoints > 0 && onUpdateSave && (
                      <button
                        type="button"
                        onClick={() => setShowLevelUpModal(true)}
                        className="rb-pixel-btn bg-[#E8C14B] text-black px-3 py-2 text-[9px]"
                      >
                        LEVEL UP! ({save.player.skillPoints})
                      </button>
                    )}
                    {(finalResult.wasSimmed || finalResult.backupNote) && (
                      <span className="text-[7px] px-2 py-0.5 border border-[#E8C14B] text-[#E8C14B]">
                        {finalResult.backupNote
                          ? `BACKUP · ${finalResult.legacyPct ?? 85}% LEGACY PTS`
                          : `SIMMED · ${finalResult.legacyPct ?? 40}% LEGACY PTS`}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onFinishGame(
                        finalResult.myScore,
                        finalResult.oppScore,
                        finalResult.stats,
                        finalResult.gameRating,
                        pendingSimSaved,
                        finalResult.wasSimmed ? { wasSimmed: true } : undefined
                      )
                    }
                    className="rb-pixel-btn bg-[#39B44A] text-white px-6 py-3 text-xs"
                  >
                    CONTINUE ▶
                  </button>
                </div>
              </>
            );
          })()}
        </div>

        {save.careerMode !== 'COACH' && showLevelUpModal && (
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
      </div>
    );
  }

  const awayKit = lockedGame.isHome ? awayTeam.uniforms.away : awayTeam.uniforms[uniformChoice];
  const homeKit = lockedGame.isHome ? homeTeam.uniforms[uniformChoice] : homeTeam.uniforms.home;
  const networks = getNetworksForEra(save.era);

  return (
    <div
      className="w-full h-full overflow-y-auto overflow-x-hidden text-white flex flex-col justify-between p-4 sm:p-6 select-none"
      style={{ backgroundColor: stageBg, ['--rb-stage-bg' as string]: stageBg }}
    >
      {/* Top Header: WEEK X flanked by team logos */}
      <div className="w-full flex items-center justify-center gap-5 pt-1">
        <TeamLogo team={awayTeam} size="md" />
        <h1 className="text-lg sm:text-2xl text-white rb-shadow tracking-wider text-center">
          {lockedGame.isPlayoff
            ? lockedGame.playoffRoundName?.toUpperCase() || `WEEK ${lockedGame.week}`
            : `WEEK ${lockedGame.week}`}
        </h1>
        <TeamLogo team={homeTeam} size="md" />
      </div>

      {/* Depth Chart Backup / Injury / Rest Banner */}
      {(isBackupPlayer || isInjuredPlayer || isMinorRest) && (
        <div
          className={`max-w-3xl w-full mx-auto mt-2 px-4 py-2 border-2 shadow-[2px_2px_0_#000] flex flex-wrap items-center justify-between gap-2 ${
            isInjuredPlayer
              ? 'bg-[#7F1D1D] border-[#FCA5A5] text-white'
              : isMinorRest
                ? 'bg-[#1E3A8A] border-[#7CE8A8] text-white'
                : 'bg-[#14532D] border-[#E8C14B] text-[#FDE68A]'
          }`}
        >
          <span className="text-[9px] sm:text-[10px]">
            {isInjuredPlayer
              ? `SIDELINED · ${save.player.injuryType?.toUpperCase() || 'INJURED'} (${injuryWeeks} WK${injuryWeeks > 1 ? 'S' : ''}) — SIM GAME ONLY`
              : isMinorRest
                ? `OPTIONAL REST (${save.player.injuryType?.toUpperCase()}) — REST OR PLAY THROUGH IT!`
                : `DEPTH #${depthString} (${save.player.position}${depthString}) · ROTATION ROLE — PLAY LIVE REPS OR SIM!`}
          </span>
        </div>
      )}

      {/* Main Center Stage */}
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-4 items-center my-auto py-3">
        {/* AWAY COLUMN */}
        <div className="md:col-span-4 flex flex-col items-center text-center">
          <div className="relative h-36 sm:h-44 w-full flex items-center justify-center">
            <div className="opacity-70 scale-125 pointer-events-none select-none -translate-x-7 -translate-y-2">
              <TeamLogo team={awayTeam} size="xl" />
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <RetroSprite
                name="spr_stand"
                frame={0}
                scale={6}
                fieldPalette={{ uniform: awayKit, skin: save.player.skinTone }}
                className="drop-shadow-[0_6px_0_rgba(0,0,0,0.65)]"
              />
              <div className="w-24 h-4 bg-[#062B66] border-2 border-black -mt-1" />
            </div>
          </div>

          <div className="text-[10px] text-white/90 uppercase mt-2">
            {awayRank?.hasGames && awayRank.rank <= 25 ? `#${awayRank.rank} ` : ''}
            {awayTeam.city}
          </div>
          <div className="text-base sm:text-xl text-white rb-shadow uppercase mt-1 tracking-tight">
            {awayTeam.mascot}
          </div>
          <div className="text-[9px] text-white mt-2 flex flex-wrap items-center justify-center gap-3 tabular-nums">
            <span>
              CNF {awayRecord.wins}-{awayRecord.losses}
            </span>
            <span>
              OVR {awayRecord.wins}-{awayRecord.losses}
            </span>
            {(save.era !== 'HIGH_SCHOOL' || showHsSpreads) && (
              <span className="text-[#E8C14B]">{awaySpread}</span>
            )}
          </div>
          <div className="mt-2.5 space-y-1.5 text-center">
            <div className="flex items-center justify-center gap-2">
              <span className="text-[8px] text-white/85">OFFENSE</span>
              <PixelStars rating={Math.max(0.5, Math.min(5, awayTeam.offense / 2))} color="#38BDF8" />
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-[8px] text-white/85">DEFENSE</span>
              <PixelStars rating={Math.max(0.5, Math.min(5, awayTeam.defense / 2))} color="#EF4444" />
            </div>
          </div>
        </div>

        {/* CENTER CONTROLS: UNIFORMS + BALL + DIFFICULTY + FIELD DESIGNER */}
        <div className="md:col-span-4 flex flex-col items-center gap-3">
          <WireBox title="UNIFORMS" stageBg={stageBg} className="w-full max-w-[270px]">
            <div className="grid grid-cols-3 gap-1.5 mt-1">
              {(['away', 'home', 'alt'] as const).map((kit) => {
                const kitColors = myTeam.uniforms[kit];
                const selected = uniformChoice === kit;
                return (
                  <button
                    key={kit}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setUniformChoice(kit);
                    }}
                    className={`py-2 px-1 border-2 flex flex-col items-center gap-1.5 cursor-pointer ${
                      selected
                        ? 'bg-[#062B66] border-[#E8C14B]'
                        : 'bg-[#062B66] border-white/60 hover:border-white'
                    }`}
                  >
                    <span className="text-[8px] text-white uppercase">{kit}</span>
                    <div className="flex h-2.5 w-10 border border-black">
                      <span className="flex-1" style={{ backgroundColor: kitColors.helmet }} />
                      <span className="flex-1" style={{ backgroundColor: kitColors.shirt }} />
                      <span className="flex-1" style={{ backgroundColor: kitColors.pants }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </WireBox>

          <WireBox title={`BALL #${ballIndex} · FIELD`} stageBg={stageBg} className="w-full max-w-[270px]">
            <div className="grid grid-cols-2 gap-2 mt-1">
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setBallIndex((b) => (b % 8) + 1);
                }}
                className="rb-pixel-btn bg-[#062B66] py-2 flex flex-col items-center justify-center gap-1"
              >
                <span className="w-7 h-4 bg-[#92400E] border border-[#E8C14B]" />
                <span className="text-[8px] text-[#E8C14B]">BALL #{ballIndex}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFieldDesigner(true)}
                className="rb-pixel-btn bg-[#062B66] py-2 flex flex-col items-center justify-center gap-1"
              >
                <span className="text-[8px] text-[#E8C14B]">FIELD</span>
                <span className="text-[7px] text-white truncate max-w-[100px]">
                  {customField.atmosphere}
                </span>
              </button>
            </div>
          </WireBox>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <DifficultyFlag difficulty={save.difficulty.toUpperCase()} />
            <div className="border-2 border-white bg-[#062B66] px-2.5 py-1 text-[8px] text-[#E8C14B]">
              {save.careerMode === 'COACH' ? `HC · ${myTeam.shortName}` : `${save.player.position} #{save.player.jersey}`}
            </div>
          </div>

          <div className="text-[9px] text-white text-center tracking-wide">
            {lockedGame.isPlayoff
              ? 'POSTSEASON GAME'
              : isConferenceGame
                ? `${myTeam.conference.toUpperCase()} GAME`
                : 'NON-CONFERENCE GAME'}
          </div>
        </div>

        {/* HOME COLUMN */}
        <div className="md:col-span-4 flex flex-col items-center text-center">
          <div className="relative h-36 sm:h-44 w-full flex items-center justify-center">
            <div className="opacity-70 scale-125 pointer-events-none select-none translate-x-7 -translate-y-2">
              <TeamLogo team={homeTeam} size="xl" />
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <RetroSprite
                name="spr_stand"
                frame={0}
                scale={6}
                flipX
                fieldPalette={{ uniform: homeKit, skin: save.player.skinTone }}
                className="drop-shadow-[0_6px_0_rgba(0,0,0,0.65)]"
              />
              <div className="w-24 h-4 bg-[#062B66] border-2 border-black -mt-1" />
            </div>
          </div>

          <div className="text-[10px] text-white/90 uppercase mt-2">
            {homeRank?.hasGames && homeRank.rank <= 25 ? `#${homeRank.rank} ` : ''}
            {homeTeam.city}
          </div>
          <div className="text-base sm:text-xl text-white rb-shadow uppercase mt-1 tracking-tight">
            {homeTeam.mascot}
          </div>
          <div className="text-[9px] text-white mt-2 flex flex-wrap items-center justify-center gap-3 tabular-nums">
            <span>
              CNF {homeRecord.wins}-{homeRecord.losses}
            </span>
            <span>
              OVR {homeRecord.wins}-{homeRecord.losses}
            </span>
            {(save.era !== 'HIGH_SCHOOL' || showHsSpreads) && (
              <span className="text-[#E8C14B]">{homeSpread}</span>
            )}
          </div>
          <div className="mt-2.5 space-y-1.5 text-center">
            <div className="flex items-center justify-center gap-2">
              <span className="text-[8px] text-white/85">OFFENSE</span>
              <PixelStars rating={Math.max(0.5, Math.min(5, homeTeam.offense / 2))} color="#38BDF8" />
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-[8px] text-white/85">DEFENSE</span>
              <PixelStars rating={Math.max(0.5, Math.min(5, homeTeam.defense / 2))} color="#EF4444" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-1 pt-3 border-t-2 border-white/25">
        <button
          type="button"
          onClick={onAbortMatch}
          className="rb-pixel-btn bg-[#062B66] text-white px-4 py-3 text-xs"
          aria-label="Back"
        >
          ◀
        </button>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <select
            value={preferredNetwork}
            onChange={(e) => setPreferredNetwork(e.target.value as BroadcastNetwork)}
            className="w-full sm:w-auto max-w-full min-w-0 truncate px-3 py-3 bg-[#062B66] border-2 border-white text-[9px] text-[#E8C14B] cursor-pointer"
          >
            {networks.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>

          {save.era === 'HIGH_SCHOOL' && (
            <button
              type="button"
              onClick={() => setShowHsSpreads((v) => !v)}
              className="rb-pixel-btn bg-[#062B66] text-white px-3 py-3 text-[8px]"
            >
              SPREADS: {showHsSpreads ? 'ON' : 'OFF'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowFieldDesigner(true)}
            className="rb-pixel-btn bg-[#062B66] text-white px-3 py-3 text-[9px]"
          >
            {weatherMeta.label}
          </button>

          {save.careerMode !== 'COACH' && !isInjuredPlayer && save.player.condition < 68 && onUpdateSave && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('drink');
                const rested: CareerSave = {
                  ...save,
                  player: {
                    ...save.player,
                    condition: Math.min(100, save.player.condition + 24),
                    morale: Math.min(100, save.player.morale + 3),
                  },
                };
                onUpdateSave(rested);
                handleQuickSim();
              }}
              className="rb-pixel-btn bg-[#1E3A8A] text-[#7CE8A8] px-4 py-3 text-[9px]"
              title="Sit out this game to recover +24 condition"
            >
              REST (+24 COND)
            </button>
          )}

          <button
            type="button"
            onClick={handleQuickSim}
            className={`rb-pixel-btn px-5 py-3 text-[10px] ${
              isInjuredPlayer
                ? 'bg-[#E8C14B] text-black'
                : 'bg-[#062B66] text-white'
            }`}
            style={isInjuredPlayer ? { textShadow: 'none' } : undefined}
          >
            {isInjuredPlayer ? 'SIM GAME ▶' : 'QUICK SIM ▶'}
          </button>

          <button
            type="button"
            disabled={isInjuredPlayer}
            onClick={handleLaunchPlay}
            className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-7 py-3 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              isInjuredPlayer
                ? 'Injured — Sim game only'
                : isBackupPlayer
                  ? 'On the bench — watch live from the sideline'
                  : 'Start Game'
            }
          >
            {isInjuredPlayer
              ? 'INJURED'
              : isBackupPlayer
                ? 'WATCH GAME ▶'
                : 'PLAY ▶'}
          </button>
        </div>
      </div>

      {showFieldDesigner && (
        <FieldDesignerModal
          homeTeam={homeTeam}
          initialConfig={customField}
          onSave={(cfg) => {
            setCustomField(cfg);
            saveFieldPreset(homeTeam.id, cfg);
          }}
          onClose={() => setShowFieldDesigner(false)}
        />
      )}
    </div>
  );
};

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#062B66] border-2 border-white/50 p-2.5 text-center">
      <div className="text-[7px] text-white/75">{label}</div>
      <div className="text-[11px] text-[#E8C14B] mt-1 tabular-nums">{value}</div>
    </div>
  );
}
