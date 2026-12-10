import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BroadcastNetwork,
  CareerEra,
  CustomFieldConfig,
  LeagueTeam,
  PlayerAttributes,
  Position,
  StatLine,
} from '../../types/career';
import {
  buildStatLineFromTelemetry,
  DecodedGmRosterStats,
  LiveMatchTelemetry,
  RetroBowlSaveSnapshot,
  snapshotRetroBowlSavedata,
} from '../../engine/retroBowlBridge';
import { BroadcastScorebug, ScorebugData } from './BroadcastScorebug';

interface RetroBowlEngineFrameProps {
  era?: CareerEra;
  title: string;
  eraLabel: string;
  myTeam: LeagueTeam;
  oppTeam: LeagueTeam;
  awayRank?: number | null;
  homeRank?: number | null;
  awayRecord?: string;
  homeRecord?: string;
  isHome?: boolean;
  uniformChoice?: 'home' | 'away' | 'alt';
  playBothSides?: boolean;
  replaysMode?: 'OFF' | 'BIG_PLAYS' | 'ALL';
  playerName: string;
  jersey: number;
  position: Position;
  starRating: number;
  skinTone?: string;
  playerAttributes?: PlayerAttributes;
  quarterMinutes?: 2 | 2.5 | 3;
  customField: CustomFieldConfig;
  weatherLabel: string;
  difficultyLabel: string;
  quarterLengthLabel: string;
  preferredNetwork: BroadcastNetwork;
  onChangeNetwork: (net: BroadcastNetwork) => void;
  practiceMode?: 0 | 1 | 2 | 3;
  practiceSequence?: 'ALL' | 'PASS' | 'RUSH' | 'KICK';
  practiceSummaryText?: string;
  onPracticeComplete?: (payload: { sequence: string; xpEarned: number; condGain: number }) => void;
  initialSnapshot: RetroBowlSaveSnapshot;
  onSyncCompletedMatch: (
    myScore: number,
    oppScore: number,
    latestSnapshot: RetroBowlSaveSnapshot,
    directStats?: StatLine,
    rawTelemetry?: LiveMatchTelemetry
  ) => void;
  onAbort: () => void;
  onOpenOptions?: () => void;
}

interface LiveEngineState {
  awayScore: number;
  homeScore: number;
  quarter: number;
  clockSeconds: number;
  down: number;
  yardsToGo: number;
  scrimmage: number;
  possession: 'away' | 'home';
  humanTeam: 'away' | 'home';
  driveDir: 1 | -1;
  timeoutsLeft: number;
  audiblesLeft: number;
  isLivePlay: boolean;
  isPreSnapLock: boolean;
  bufferSeconds: number;
  bufferLabel: string;
  kicking: number;
  defensiveCover: number;
  activePlayerPos: string;
  playerStats: {
    passComp: number;
    passAtt: number;
    passYds: number;
    passTd: number;
    receptions: number;
    targets: number;
    recYds: number;
    recTd: number;
    rushAtt: number;
    rushYds: number;
    rushTd: number;
    tds: number;
    tackles: number;
    sacks: number;
    ints: number;
    defInts: number;
    blocks: number;
    fgMade: number;
    fgAtt: number;
    fgLong: number;
    xpMade: number;
    xpAtt: number;
    punts: number;
    puntYds: number;
    puntIn20: number;
    retYds: number;
    longestPlay: number;
  };
}

const COVERAGE_OPTIONS: Array<{ idx: number; label: string }> = [
  { idx: 0, label: 'COVER 0' },
  { idx: 1, label: 'COVER 1' },
  { idx: 2, label: 'COVER 2' },
  { idx: 3, label: 'COVER 3' },
  { idx: 4, label: 'COVER 4' },
  { idx: 5, label: 'PREVENT' },
];

type DisguiseShell =
  | 'BASE'
  | 'SHOW BLITZ'
  | 'SHOW COVER 0'
  | 'SHOW COVER 1'
  | 'SHOW COVER 2'
  | 'SHOW COVER 3';

const DISGUISE_OPTIONS: DisguiseShell[] = [
  'BASE',
  'SHOW BLITZ',
  'SHOW COVER 0',
  'SHOW COVER 1',
  'SHOW COVER 2',
  'SHOW COVER 3',
];

export const RetroBowlEngineFrame: React.FC<RetroBowlEngineFrameProps> = ({
  era = 'NFL',
  myTeam,
  oppTeam,
  awayRank,
  homeRank,
  awayRecord,
  homeRecord,
  isHome = true,
  playBothSides = false,
  replaysMode = 'BIG_PLAYS',
  practiceMode = 0,
  practiceSequence,
  practiceSummaryText,
  onPracticeComplete,
  playerName,
  jersey,
  position,
  quarterMinutes = 2.5,
  preferredNetwork,
  onChangeNetwork,
  initialSnapshot,
  onSyncCompletedMatch,
  onAbort,
  onOpenOptions,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const hasAutoRecordedRef = useRef(false);
  const onRecordRef = useRef(onSyncCompletedMatch);
  onRecordRef.current = onSyncCompletedMatch;

  const [gameLoaded, setGameLoaded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(1);
  const swRecoveryRef = useRef(0);
  const [isPaused, setIsPaused] = useState(false);
  const [sidelineWatch, setSidelineWatch] = useState(false);
  const [phaseSummary, setPhaseSummary] = useState<string | null>(null);
  const [conversionPrompt, setConversionPrompt] = useState<{ awayScore: number; homeScore: number } | null>(null);
  const [fourthDownPrompt, setFourthDownPrompt] = useState<{
    down: number;
    yardsToGo: number;
    scrimmage: number;
    fgDist: number;
    inFgRange: boolean;
    isLateHalfFg: boolean;
    playBothSides: boolean;
  } | null>(null);
  const [practiceStatus, setPracticeStatus] = useState<{
    drillMode: number;
    rep: number;
    successCount: number;
    message: string;
  } | null>(
    practiceMode > 0
      ? {
          drillMode: practiceMode,
          rep: 1,
          successCount: 0,
          message:
            practiceMode === 3
              ? 'PASSING DRILL: DRAG BACK TO AIM — AVOID RED DEFENDERS'
              : practiceMode === 2
                ? 'RUSHING & JUKE DRILL: W / S TO JUKE — D TO DIVE'
                : 'KICKING DRILL: LOCK AIM & GREEN POWER ZONE',
        }
      : null
  );
  const [practiceCompleteInfo, setPracticeCompleteInfo] = useState<{
    sequence: string;
    xpEarned: number;
    condGain: number;
  } | null>(null);
  const [replayAvailable, setReplayAvailable] = useState<{ label: string; yards: number; ts: number } | null>(null);
  const [replayPlaying, setReplayPlaying] = useState<{ label: string } | null>(null);
  const [activeBadgePopup, setActiveBadgePopup] = useState<{ badgeId: string; label: string; detail: string } | null>(null);

  const isDefensePos =
    position === 'DL' ||
    position === 'LB' ||
    position === 'DB' ||
    position === 'CB' ||
    position === 'S';

  const [coverageIdx, setCoverageIdx] = useState<number>(0);
  const [disguiseShell, setDisguiseShell] = useState<DisguiseShell>('BASE');
  const [leverage, setLeverage] = useState<'PRESS' | 'OFF'>('OFF');
  const [showDefBar, setShowDefBar] = useState<boolean>(isDefensePos || playBothSides);
  const [showStatsHud, setShowStatsHud] = useState<boolean>(true);
  const [bufferState, setBufferState] = useState<{ label: string; until: number } | null>(null);
  const [bufferNow, setBufferNow] = useState<number>(() => Date.now());

  const [liveState, setLiveState] = useState<LiveEngineState>({
    awayScore: 0,
    homeScore: 0,
    quarter: 1,
    clockSeconds: Math.round(quarterMinutes * 60),
    down: 1,
    yardsToGo: 10,
    scrimmage: -15,
    possession: isHome ? 'home' : 'away',
    humanTeam: isHome ? 'home' : 'away',
    driveDir: -1,
    timeoutsLeft: 3,
    audiblesLeft: 3,
    isLivePlay: false,
    isPreSnapLock: false,
    bufferSeconds: 0,
    bufferLabel: '',
    kicking: 0,
    defensiveCover: 0,
    activePlayerPos: position,
    playerStats: {
      passComp: 0,
      passAtt: 0,
      passYds: 0,
      passTd: 0,
      receptions: 0,
      targets: 0,
      recYds: 0,
      recTd: 0,
      rushAtt: 0,
      rushYds: 0,
      rushTd: 0,
      tds: 0,
      tackles: 0,
      sacks: 0,
      ints: 0,
      defInts: 0,
      blocks: 0,
      fgMade: 0,
      fgAtt: 0,
      fgLong: 0,
      xpMade: 0,
      xpAtt: 0,
      punts: 0,
      puntYds: 0,
      puntIn20: 0,
      retYds: 0,
      longestPlay: 0,
    },
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setGameLoaded(true);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [reloadNonce]);

  useEffect(() => {
    if (!phaseSummary) return;
    const t = window.setTimeout(() => setPhaseSummary(null), 3200);
    return () => window.clearTimeout(t);
  }, [phaseSummary]);

  useEffect(() => {
    if (!activeBadgePopup) return;
    const t = window.setTimeout(() => setActiveBadgePopup(null), 2200);
    return () => window.clearTimeout(t);
  }, [activeBadgePopup]);

  useEffect(() => {
    if (!bufferState) return;
    setBufferNow(Date.now());
    const id = window.setInterval(() => {
      const now = Date.now();
      setBufferNow(now);
      if (now >= bufferState.until) {
        setBufferState(null);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [bufferState]);

  const sendCommandToEngine = useCallback((payload: Record<string, unknown>) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(payload, '*');
    } catch {
      // Ignore cross-frame timing
    }
  }, []);

  const handleSwitchPlayer = useCallback(() => {
    sendCommandToEngine({ type: 'RB_SWITCH_PLAYER' });
  }, [sendCommandToEngine]);

  const handleTriggerReplay = useCallback(() => {
    sendCommandToEngine({ type: 'RB_PLAY_REPLAY' });
  }, [sendCommandToEngine]);

  const handleStopReplay = useCallback(() => {
    sendCommandToEngine({ type: 'RB_STOP_REPLAY' });
  }, [sendCommandToEngine]);

  useEffect(() => {
    if (!replayAvailable) return;
    const t = window.setTimeout(() => setReplayAvailable(null), 14000);
    return () => window.clearTimeout(t);
  }, [replayAvailable]);

  const shouldFreezeEngine =
    isPaused ||
    Boolean(conversionPrompt) ||
    Boolean(fourthDownPrompt) ||
    Boolean(practiceCompleteInfo);

  useEffect(() => {
    sendCommandToEngine({ type: 'RB_SET_PAUSED', paused: shouldFreezeEngine });
  }, [shouldFreezeEngine, sendCommandToEngine]);

  useEffect(() => {
    const isNavKey = (code: string) =>
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight';

    const onKeyDown = (e: KeyboardEvent) => {
      if (shouldFreezeEngine) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space' && tag === 'BUTTON') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (practiceMode > 0) {
          sendCommandToEngine({ type: 'RB_KEY_INPUT', code: 'Space', isDown: true });
        } else {
          sendCommandToEngine({ type: 'RB_SWITCH_PLAYER' });
        }
        return;
      }

      if (isNavKey(e.code)) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        sendCommandToEngine({ type: 'RB_KEY_INPUT', code: e.code, isDown: true });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || isNavKey(e.code)) {
        sendCommandToEngine({ type: 'RB_KEY_INPUT', code: e.code, isDown: false });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [practiceMode, sendCommandToEngine, shouldFreezeEngine]);

  const handleSelectCoverage = useCallback(
    (idx: number, label: string) => {
      setCoverageIdx(idx);
      sendCommandToEngine({
        type: 'RB_SET_COVERAGE',
        coverageIdx: idx,
        coverageLabel: label,
      });
    },
    [sendCommandToEngine]
  );

  const handleSelectDisguise = useCallback(
    (shell: DisguiseShell) => {
      setDisguiseShell(shell);
      sendCommandToEngine({
        type: 'RB_SET_DISGUISE_SHELL',
        shell,
        leverage,
      });
    },
    [leverage, sendCommandToEngine]
  );

  const handleToggleLeverage = useCallback(() => {
    setLeverage((prev) => {
      const next = prev === 'PRESS' ? 'OFF' : 'PRESS';
      sendCommandToEngine({
        type: 'RB_SET_DISGUISE_SHELL',
        shell: disguiseShell,
        leverage: next,
      });
      return next;
    });
  }, [disguiseShell, sendCommandToEngine]);

  const handleToggleSidelineWatch = () => {
    const next = !sidelineWatch;
    setSidelineWatch(next);
    sendCommandToEngine({ type: 'RB_SET_SIDELINE_WATCH', enabled: next });
  };

  const handleChooseConversion = (points: 1 | 2) => {
    setConversionPrompt(null);
    sendCommandToEngine({ type: 'RB_CHOOSE_CONVERSION', points });
  };

  const handleChooseFourthDown = (choice: 'GO' | 'PUNT' | 'FG') => {
    setFourthDownPrompt(null);
    sendCommandToEngine({ type: 'RB_CHOOSE_4TH_DOWN', choice });
  };

  const handleCallTimeout = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      sendCommandToEngine({ type: 'RB_CALL_TIMEOUT' });
    },
    [sendCommandToEngine]
  );

  const handleCallAudible = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      sendCommandToEngine({ type: 'RB_AUDIBLE' });
    },
    [sendCommandToEngine]
  );

  const handleSimRemaining = () => {
    setIsPaused(false);
    sendCommandToEngine({ type: 'RB_SIM_REMAINING' });
  };

  const finalizeMatchResult = useCallback(
    (
      myScore: number,
      oppScore: number,
      snap: RetroBowlSaveSnapshot,
      telemetry?: LiveMatchTelemetry
    ) => {
      if (hasAutoRecordedRef.current) return;
      hasAutoRecordedRef.current = true;
      const hasTelemetry =
        telemetry &&
        ((telemetry.passAtt ?? 0) > 0 ||
          (telemetry.rushAtt ?? 0) > 0 ||
          (telemetry.receptions ?? 0) > 0 ||
          (telemetry.tackles ?? 0) > 0 ||
          (telemetry.blocks ?? 0) > 0 ||
          (telemetry.fgAtt ?? 0) > 0 ||
          (telemetry.xpAtt ?? 0) > 0 ||
          (telemetry.punts ?? 0) > 0);
      const directStats = hasTelemetry
        ? buildStatLineFromTelemetry(telemetry, snap, position)
        : undefined;
      onRecordRef.current(Math.round(myScore), Math.round(oppScore), snap, directStats, telemetry);
    },
    [position]
  );

  const checkAndAutoRecord = useCallback(() => {
    if (hasAutoRecordedRef.current) return;
    const snap = snapshotRetroBowlSavedata();
    const changed =
      snap.matchcount > initialSnapshot.matchcount ||
      snap.playedFixturesCount > initialSnapshot.playedFixturesCount ||
      (snap.rosterSignature !== initialSnapshot.rosterSignature && snap.rosterEntries.length > 0);

    if (changed && snap.lastFixtureScore) {
      finalizeMatchResult(snap.lastFixtureScore.myScore, snap.lastFixtureScore.oppScore, snap);
    }
  }, [finalizeMatchResult, initialSnapshot]);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const data = ev.data as {
        type?: string;
        summary?: string;
        label?: string;
        yards?: number;
        playing?: boolean;
        ts?: number;
        until?: number;
        myScore?: number;
        oppScore?: number;
        rosterEntries?: DecodedGmRosterStats[];
        telemetry?: LiveMatchTelemetry;
        awayScore?: number;
        homeScore?: number;
        quarter?: number;
        clockSeconds?: number;
        down?: number;
        yardsToGo?: number;
        scrimmage?: number;
        possession?: 'away' | 'home';
        humanTeam?: 'away' | 'home';
        driveDir?: number;
        timeoutsLeft?: number;
        audiblesLeft?: number;
        isLivePlay?: boolean;
        isPreSnapLock?: boolean;
        bufferSeconds?: number;
        bufferLabel?: string;
        kicking?: number;
        defensiveCover?: number;
        activePlayerPos?: string;
        playerStats?: Partial<LiveEngineState['playerStats']>;
      } | null;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'RB_ENGINE_READY') {
        setGameLoaded(true);
      } else if (data.type === 'RB_PHASE_SUMMARY' && typeof data.summary === 'string') {
        setPhaseSummary(data.summary);
      } else if (data.type === 'RB_PHASE_BUFFER' && typeof data.until === 'number') {
        setBufferState({
          label: typeof data.label === 'string' && data.label ? data.label : 'READY',
          until: data.until,
        });
      } else if (data.type === 'RB_REPLAY_AVAILABLE') {
        if (replaysMode !== 'OFF') {
          setReplayAvailable({
            label: typeof data.label === 'string' && data.label ? data.label : 'BIG PLAY',
            yards: typeof data.yards === 'number' ? Math.round(data.yards) : 0,
            ts: typeof data.ts === 'number' ? data.ts : Date.now(),
          });
        }
      } else if (data.type === 'RB_REPLAY_STATUS') {
        if (data.playing) {
          setReplayPlaying({
            label: typeof data.label === 'string' && data.label ? data.label : 'INSTANT REPLAY',
          });
        } else {
          setReplayPlaying(null);
        }
      } else if (data.type === 'RB_BADGE_TRIGGERED') {
        const raw = data as unknown as { badgeId?: string; label?: string; detail?: string };
        setActiveBadgePopup({
          badgeId: raw.badgeId || 'BADGE',
          label: raw.label || 'PLAYER BADGE',
          detail: raw.detail || 'ACTIVATED!',
        });
      } else if (data.type === 'RB_CONVERSION_PROMPT') {
        if (practiceMode > 0) return;
        setConversionPrompt({
          awayScore: typeof data.awayScore === 'number' ? Math.round(data.awayScore) : liveState.awayScore,
          homeScore: typeof data.homeScore === 'number' ? Math.round(data.homeScore) : liveState.homeScore,
        });
      } else if (data.type === 'RB_4TH_DOWN_PROMPT') {
        if (practiceMode > 0) return;
        const raw4 = data as unknown as {
          down?: number;
          yardsToGo?: number;
          scrimmage?: number;
          fgDist?: number;
          inFgRange?: boolean;
          isLateHalfFg?: boolean;
          playBothSides?: boolean;
        };
        setFourthDownPrompt({
          down: typeof raw4.down === 'number' ? Math.max(1, Math.min(4, Math.round(raw4.down))) : 4,
          yardsToGo: typeof raw4.yardsToGo === 'number' ? Math.max(1, Math.round(raw4.yardsToGo)) : 10,
          scrimmage: typeof raw4.scrimmage === 'number' ? Math.round(raw4.scrimmage) : 0,
          fgDist: typeof raw4.fgDist === 'number' ? Math.round(raw4.fgDist) : 45,
          inFgRange: Boolean(raw4.inFgRange),
          isLateHalfFg: Boolean(raw4.isLateHalfFg),
          playBothSides: Boolean(raw4.playBothSides),
        });
      } else if (data.type === 'RB_PRACTICE_STATUS') {
        const rawP = data as unknown as {
          drillMode?: number;
          rep?: number;
          successCount?: number;
          message?: string;
        };
        setPracticeStatus({
          drillMode: typeof rawP.drillMode === 'number' ? rawP.drillMode : practiceMode || 3,
          rep: typeof rawP.rep === 'number' ? rawP.rep : 1,
          successCount: typeof rawP.successCount === 'number' ? rawP.successCount : 0,
          message: typeof rawP.message === 'string' && rawP.message ? rawP.message : 'PRACTICE DRILL ACTIVE',
        });
      } else if (data.type === 'RB_PRACTICE_COMPLETE') {
        const rawDone = data as unknown as {
          sequence?: string;
          xpEarned?: number;
          condGain?: number;
        };
        setPracticeCompleteInfo({
          sequence: typeof rawDone.sequence === 'string' ? rawDone.sequence : practiceSequence || 'ALL',
          xpEarned: typeof rawDone.xpEarned === 'number' ? Math.round(rawDone.xpEarned) : 55,
          condGain: typeof rawDone.condGain === 'number' ? Math.round(rawDone.condGain) : 4,
        });
      } else if (data.type === 'RB_LIVE_STATE') {
        const nextAway = typeof data.awayScore === 'number' ? Math.round(data.awayScore) : 0;
        const nextHome = typeof data.homeScore === 'number' ? Math.round(data.homeScore) : 0;
        const rawStats = data.playerStats;
        setLiveState((prev) => ({
          awayScore: nextAway,
          homeScore: nextHome,
          quarter: typeof data.quarter === 'number' ? Math.round(data.quarter) : prev.quarter,
          clockSeconds: typeof data.clockSeconds === 'number' ? Math.round(data.clockSeconds) : prev.clockSeconds,
          down: typeof data.down === 'number' ? Math.round(data.down) : prev.down,
          yardsToGo: typeof data.yardsToGo === 'number' ? Math.round(data.yardsToGo) : prev.yardsToGo,
          scrimmage: typeof data.scrimmage === 'number' ? Math.round(data.scrimmage) : prev.scrimmage,
          possession: data.possession === 'home' ? 'home' : 'away',
          humanTeam: data.humanTeam === 'home' ? 'home' : 'away',
          driveDir: data.driveDir === 1 ? 1 : -1,
          timeoutsLeft: typeof data.timeoutsLeft === 'number' ? Math.max(0, Math.round(data.timeoutsLeft)) : prev.timeoutsLeft,
          audiblesLeft: typeof data.audiblesLeft === 'number' ? Math.max(0, Math.round(data.audiblesLeft)) : prev.audiblesLeft,
          isLivePlay: Boolean(data.isLivePlay),
          isPreSnapLock: Boolean(data.isPreSnapLock),
          bufferSeconds: typeof data.bufferSeconds === 'number' ? Math.round(data.bufferSeconds) : 0,
          bufferLabel: typeof data.bufferLabel === 'string' ? data.bufferLabel : '',
          kicking: typeof data.kicking === 'number' ? data.kicking : 0,
          defensiveCover: typeof data.defensiveCover === 'number' ? data.defensiveCover : prev.defensiveCover,
          activePlayerPos:
            typeof data.activePlayerPos === 'string' && data.activePlayerPos
              ? data.activePlayerPos
              : prev.activePlayerPos,
          playerStats: rawStats
            ? {
                passComp: Math.round(rawStats.passComp ?? prev.playerStats.passComp),
                passAtt: Math.round(rawStats.passAtt ?? prev.playerStats.passAtt),
                passYds: Math.round(rawStats.passYds ?? prev.playerStats.passYds),
                passTd: Math.round(rawStats.passTd ?? prev.playerStats.passTd),
                receptions: Math.round(rawStats.receptions ?? prev.playerStats.receptions),
                targets: Math.round(rawStats.targets ?? prev.playerStats.targets),
                recYds: Math.round(rawStats.recYds ?? prev.playerStats.recYds),
                recTd: Math.round(rawStats.recTd ?? prev.playerStats.recTd),
                rushAtt: Math.round(rawStats.rushAtt ?? prev.playerStats.rushAtt),
                rushYds: Math.round(rawStats.rushYds ?? prev.playerStats.rushYds),
                rushTd: Math.round(rawStats.rushTd ?? prev.playerStats.rushTd),
                tds: Math.round(rawStats.tds ?? prev.playerStats.tds),
                tackles: Math.round(rawStats.tackles ?? prev.playerStats.tackles),
                sacks: Math.round(rawStats.sacks ?? prev.playerStats.sacks),
                ints: Math.round(rawStats.ints ?? prev.playerStats.ints),
                defInts: Math.round(rawStats.defInts ?? prev.playerStats.defInts),
                blocks: Math.round(rawStats.blocks ?? prev.playerStats.blocks),
                fgMade: Math.round(rawStats.fgMade ?? prev.playerStats.fgMade),
                fgAtt: Math.round(rawStats.fgAtt ?? prev.playerStats.fgAtt),
                fgLong: Math.round(rawStats.fgLong ?? prev.playerStats.fgLong),
                xpMade: Math.round(rawStats.xpMade ?? prev.playerStats.xpMade),
                xpAtt: Math.round(rawStats.xpAtt ?? prev.playerStats.xpAtt),
                punts: Math.round(rawStats.punts ?? prev.playerStats.punts),
                puntYds: Math.round(rawStats.puntYds ?? prev.playerStats.puntYds),
                puntIn20: Math.round(rawStats.puntIn20 ?? prev.playerStats.puntIn20),
                retYds: Math.round(rawStats.retYds ?? prev.playerStats.retYds),
                longestPlay: Math.round(rawStats.longestPlay ?? prev.playerStats.longestPlay),
              }
            : prev.playerStats,
        }));
      } else if (
        data.type === 'RB_MATCH_FINISHED' &&
        typeof data.myScore === 'number' &&
        typeof data.oppScore === 'number'
      ) {
        const baseSnap = snapshotRetroBowlSavedata();
        const liveEntries = Array.isArray(data.rosterEntries)
          ? data.rosterEntries
          : baseSnap.rosterEntries;
        const mergedSnap: RetroBowlSaveSnapshot = {
          ...baseSnap,
          rosterEntries: liveEntries.length > 0 ? liveEntries : baseSnap.rosterEntries,
          lastFixtureScore: {
            myScore: Math.round(data.myScore),
            oppScore: Math.round(data.oppScore),
          },
        };
        const mergedTelemetry: LiveMatchTelemetry = {
          ...liveState.playerStats,
          ...(data.telemetry ?? {}),
        };
        finalizeMatchResult(data.myScore, data.oppScore, mergedSnap, mergedTelemetry);
      } else if (data.type === 'RB_SAVEDATA_UPDATED') {
        checkAndAutoRecord();
      }
    };

    window.addEventListener('message', onMessage);
    const poll = window.setInterval(checkAndAutoRecord, 900);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(poll);
    };
  }, [checkAndAutoRecord, finalizeMatchResult, liveState.awayScore, liveState.homeScore, liveState.playerStats, replaysMode]);

  const awayTeam = isHome ? oppTeam : myTeam;
  const homeTeam = isHome ? myTeam : oppTeam;

  const liveScorebug: ScorebugData = {
    awayTeam,
    homeTeam,
    awayRank,
    homeRank,
    awayRecord,
    homeRecord,
    awayScore: Math.round(liveState.awayScore),
    homeScore: Math.round(liveState.homeScore),
    quarter: liveState.quarter,
    clockSeconds: liveState.clockSeconds,
    playClockSeconds: 25,
    down: liveState.down === 99 ? 1 : Math.min(4, Math.max(1, liveState.down)),
    yardsToGo: Math.round(liveState.yardsToGo),
    possession: liveState.possession,
    era,
  };

  const activeCoverage = COVERAGE_OPTIONS[coverageIdx] ?? COVERAGE_OPTIONS[0];
  const s = liveState.playerStats;
  const onDefenseNow = playBothSides && liveState.possession !== liveState.humanTeam;
  const displayCtrlPos = liveState.activePlayerPos || position;
  const showSwitchControl =
    practiceMode === 0 && (playBothSides || isDefensePos || onDefenseNow || liveState.isLivePlay);

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#070B14] flex flex-col select-none">
      {/* Slim Top HUD Strip (outside field canvas so top sidelines are never covered) */}
      <div className="shrink-0 w-full bg-[#062B66] border-b-2 border-white px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-1.5 pointer-events-none">
          <div className="bg-[#041D48] border-2 border-white px-2 py-0.5 flex items-center gap-1.5">
            <span className="text-[8px] text-[#E8C14B]">
              {practiceMode > 0
                ? `TRAINING · ${
                    (practiceStatus?.drillMode || practiceMode) === 3
                      ? 'PASSING'
                      : (practiceStatus?.drillMode || practiceMode) === 2
                        ? 'RUSHING'
                        : 'KICKING'
                  }`
                : `${displayCtrlPos} ${displayCtrlPos === position ? `#${jersey}` : 'CTRL'}`}
            </span>
            <span className="hidden sm:inline text-[8px] text-white truncate max-w-[110px]">
              {playerName.toUpperCase()}
            </span>
          </div>
          {practiceMode === 0 && (isDefensePos || onDefenseNow) && (
            <div className="bg-[#041D48] border-2 border-[#E8C14B] px-2 py-0.5">
              <span className="text-[8px] text-[#E8C14B]">{activeCoverage.label}</span>
            </div>
          )}
          {practiceMode === 0 && liveState.isPreSnapLock && (
            <div className="bg-[#16A34A] border-2 border-white px-2 py-0.5">
              <span className="text-[8px] text-white">SET</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {practiceMode > 0 ? (
            <div className="bg-[#041D48] border-2 border-[#4ADE80] px-2.5 py-0.5 text-[8px] text-[#4ADE80] pointer-events-none">
              REP {practiceStatus?.rep ?? 1} · HITS {practiceStatus?.successCount ?? 0}
            </div>
          ) : (
            showStatsHud && (
              <div className="bg-[#041D48] border-2 border-white px-2.5 py-0.5 text-[8px] text-[#E8C14B] pointer-events-none tabular-nums">
                {playBothSides
                  ? `PASS ${Math.round(s.passComp)}/${Math.round(s.passAtt)} ${Math.round(s.passYds)}Y · RUSH ${Math.round(s.rushYds)}Y · REC ${Math.round(s.receptions)} (${Math.round(s.recYds)}Y) · TCK ${Math.round(s.tackles)}`
                  : (
                    <>
                      {position === 'QB' &&
                        `PASS ${Math.round(s.passComp)}/${Math.round(s.passAtt)} ${Math.round(s.passYds)}Y · ${Math.round(s.passTd)} TD${s.ints > 0 ? ` · ${Math.round(s.ints)} INT` : ''}`}
                      {position === 'RB' &&
                        `RUSH ${Math.round(s.rushAtt)} CAR ${Math.round(s.rushYds)}Y${s.receptions > 0 || s.targets > 0 ? ` · REC ${Math.round(s.receptions)}/${Math.round(s.targets)} ${Math.round(s.recYds)}Y` : ''} · ${Math.round(s.tds)} TD`}
                      {(position === 'WR' || position === 'TE') &&
                        `REC ${Math.round(s.receptions)}/${Math.round(s.targets)} ${Math.round(s.recYds)}Y · ${Math.round(s.recTd || s.tds)} TD`}
                      {position === 'OL' &&
                        `BLK ${Math.round(s.blocks)} · ${myTeam.shortName} ${isHome ? Math.round(liveState.homeScore) : Math.round(liveState.awayScore)}`}
                      {isDefensePos &&
                        `${Math.round(s.tackles)} TCK · ${Math.round(s.sacks)} SCK · ${Math.round(s.defInts || s.ints)} INT`}
                      {position === 'K' &&
                        `FG ${Math.round(s.fgMade)}/${Math.round(s.fgAtt)} · PAT ${Math.round(s.xpMade)}/${Math.round(s.xpAtt)} · LNG ${Math.round(s.fgLong)}Y`}
                      {position === 'P' &&
                        `PUNT ${Math.round(s.punts)} · ${Math.round(s.puntYds)}Y · ${Math.round(s.puntIn20)} I20`}
                      {(position === 'KR' || position === 'PR') &&
                        `RET ${Math.round(s.retYds)}Y · ${Math.round(s.tds)} TD`}
                    </>
                  )}
              </div>
            )
          )}

          {showSwitchControl && (
            <button
              type="button"
              onClick={handleSwitchPlayer}
              title="Switch controlled player (Spacebar)"
              className="px-2 py-0.5 bg-[#E8C14B] border-2 border-white text-[7px] text-black cursor-pointer hover:brightness-110"
            >
              SWITCH [SPC]
            </button>
          )}

          {practiceMode === 0 && replaysMode !== 'OFF' && (replayPlaying ? (
            <button
              type="button"
              onClick={handleStopReplay}
              className="px-2 py-0.5 bg-[#DC2626] border-2 border-white text-[7px] text-white cursor-pointer"
            >
              SKIP REPLAY
            </button>
          ) : replayAvailable ? (
            <button
              type="button"
              onClick={handleTriggerReplay}
              className="px-2 py-0.5 bg-[#16A34A] border-2 border-[#E8C14B] text-[7px] text-[#E8C14B] cursor-pointer"
            >
              REPLAY ({replayAvailable.label})
            </button>
          ) : null)}

          {practiceMode === 0 && (
            <button
              type="button"
              onClick={() => setShowStatsHud((v) => !v)}
              className={`px-2 py-0.5 border-2 text-[7px] cursor-pointer ${
                showStatsHud
                  ? 'bg-[#E8C14B] border-white text-black'
                  : 'bg-[#041D48] border-white text-[#E8C14B]'
              }`}
            >
              STATS
            </button>
          )}

          {practiceMode === 0 && (
            <button
              type="button"
              onClick={handleToggleSidelineWatch}
              className={`px-2 py-0.5 border-2 text-[7px] cursor-pointer ${
                sidelineWatch
                  ? 'bg-[#2855FF] border-[#E8C14B] text-[#E8C14B]'
                  : 'bg-[#041D48] border-white text-white'
              }`}
            >
              SIM:{sidelineWatch ? 'WATCH' : 'AUTO'}
            </button>
          )}

          {practiceMode === 0 && (isDefensePos || playBothSides) && (
            <button
              type="button"
              onClick={() => setShowDefBar((v) => !v)}
              className="px-2 py-0.5 bg-[#041D48] border-2 border-[#E8C14B] text-[7px] text-[#E8C14B] cursor-pointer"
            >
              COV
            </button>
          )}

          {onOpenOptions && practiceMode === 0 && (
            <button
              type="button"
              onClick={onOpenOptions}
              className="px-2 py-0.5 bg-[#2855FF] border-2 border-white text-[7px] text-white cursor-pointer"
            >
              OPT
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsPaused(true)}
            className="px-2 py-0.5 bg-[#041D48] border-2 border-white text-[7px] text-white cursor-pointer"
          >
            PAUSE
          </button>
        </div>
      </div>

      {/* Unobstructed Engine Field Stage */}
      <div
        className="flex-1 min-h-0 relative w-full bg-[#142f18] overflow-hidden"
        onMouseDown={() => {
          try {
            iframeRef.current?.focus();
            iframeRef.current?.contentWindow?.focus();
          } catch {
            // Ignore focus restriction
          }
        }}
      >
        {!gameLoaded && (
          <div className="absolute inset-0 z-20 bg-[#2855FF] flex flex-col items-center justify-center gap-3 pointer-events-none">
            <div className="text-sm text-[#E8C14B] rb-shadow">
              {practiceMode > 0 ? 'LOADING TRAINING FIELD...' : 'LOADING KICKOFF...'}
            </div>
            <div className="text-[10px] text-white">
              {practiceMode > 0 ? myTeam.name.toUpperCase() : `${awayTeam.shortName} AT ${homeTeam.shortName}`}
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={reloadNonce}
          src="/retrobowl/classic.html"
          title="Retro Bowl"
          tabIndex={0}
          onLoad={() => {
            try {
              const doc = iframeRef.current?.contentDocument;
              if (
                doc &&
                swRecoveryRef.current < 2 &&
                (Boolean(doc.getElementById('root')) || doc.title.includes('Career Mode'))
              ) {
                swRecoveryRef.current += 1;
                setGameLoaded(false);
                const clearSwAndCaches = async () => {
                  if ('serviceWorker' in navigator) {
                    const regs = await navigator.serviceWorker.getRegistrations();
                    await Promise.all(regs.map((r) => r.unregister()));
                  }
                  if ('caches' in window) {
                    const keys = await window.caches.keys();
                    await Promise.all(keys.map((k) => window.caches.delete(k)));
                  }
                };
                void clearSwAndCaches().finally(() => {
                  setReloadNonce((n) => n + 1);
                });
                return;
              }
            } catch {
              // Ignore same-origin inspection errors
            }
            setGameLoaded(true);
            try {
              iframeRef.current?.focus();
              iframeRef.current?.contentWindow?.focus();
            } catch {
              // Ignore focus restriction
            }
            sendCommandToEngine({ type: 'RB_PING' });
            sendCommandToEngine({ type: 'RB_SET_PAUSED', paused: shouldFreezeEngine });
            sendCommandToEngine({ type: 'RB_SET_SIDELINE_WATCH', enabled: sidelineWatch });
            if (isDefensePos) {
              sendCommandToEngine({
                type: 'RB_SET_COVERAGE',
                coverageIdx,
                coverageLabel: activeCoverage.label,
              });
              sendCommandToEngine({
                type: 'RB_SET_DISGUISE_SHELL',
                shell: disguiseShell,
                leverage,
              });
            }
          }}
          className="w-full h-full border-0 block overflow-hidden bg-[#142f18]"
          allow="autoplay; fullscreen"
        />

        {/* 5-Second Sim-to-Snap Transition Buffer Banner */}
        {!isPaused && bufferState && bufferState.until > bufferNow && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center gap-1.5">
            <div className="bg-[#062B66] border-2 border-[#E8C14B] px-4 py-1.5 shadow-[3px_3px_0_#000]">
              <span className="text-[9px] sm:text-[10px] text-[#E8C14B]">
                {bufferState.label} — SNAP IN {Math.max(1, Math.ceil((bufferState.until - bufferNow) / 1000))}S
              </span>
            </div>
            {phaseSummary && (
              <div className="bg-black border border-white px-3 py-1 shadow-[2px_2px_0_#000]">
                <span className="text-[7px] text-white">{phaseSummary.toUpperCase()}</span>
              </div>
            )}
          </div>
        )}

        {!isPaused && (!bufferState || bufferState.until <= bufferNow) && phaseSummary && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
            <div className="bg-[#062B66] border-2 border-[#E8C14B] px-4 py-1.5 shadow-[3px_3px_0_#000]">
              <span className="text-[8px] sm:text-[9px] text-[#E8C14B]">
                {phaseSummary.toUpperCase()}
              </span>
            </div>
          </div>
        )}

        {/* Instant Replay Retro Corner Badge */}
        {replayPlaying && (
          <div className="absolute top-3 left-3 z-30 flex items-center gap-2 bg-[#7F1D1D] border-2 border-[#E8C14B] px-3 py-1.5 shadow-[3px_3px_0_#000]">
            <span className="inline-block w-2 h-2 bg-[#EF4444] animate-pulse" />
            <span className="text-[9px] text-[#E8C14B]">
              REPLAY · {replayPlaying.label.toUpperCase()}
            </span>
          </div>
        )}

        {/* Live Triggered Player Badge Pixel Popup */}
        {activeBadgePopup && (
          <div className="absolute top-3 right-3 z-30 pointer-events-none bg-[#062B66] border-2 border-[#E8C14B] px-3 py-1.5 shadow-[4px_4px_0_#000]">
            <div className="text-[8px] text-[#E8C14B] tracking-wide">
              ★ {activeBadgePopup.label.toUpperCase()}
            </div>
            <div className="text-[7px] text-white mt-0.5">
              {activeBadgePopup.detail.toUpperCase()}
            </div>
          </div>
        )}

        {/* Live Practice Instruction Banner */}
        {practiceMode > 0 && practiceStatus && !shouldFreezeEngine && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[92vw]">
            <div className="bg-[#062B66]/95 border-2 border-[#E8C14B] px-4 py-1.5 shadow-[3px_3px_0_#000] text-center">
              <span className="text-[8px] sm:text-[9px] text-[#E8C14B]">
                {practiceStatus.message.toUpperCase()}
              </span>
            </div>
          </div>
        )}

        {/* Defensive Play-Call Bar */}
        {practiceMode === 0 && (isDefensePos || onDefenseNow) && showDefBar && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center bg-[#062B66]/95 border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] px-1.5 py-1 gap-1 max-w-[96vw]">
            <div className="flex flex-wrap items-center justify-center gap-1">
              {COVERAGE_OPTIONS.map((opt) => {
                const active = coverageIdx === opt.idx;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleSelectCoverage(opt.idx, opt.label)}
                    className={`px-2 py-1 border text-[8px] cursor-pointer ${
                      active
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#041D48] text-white border-white/60'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowDefBar(false)}
                className="px-2 py-1 text-[8px] bg-[#7F1D1D] text-white border border-white cursor-pointer"
              >
                X
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1">
              {DISGUISE_OPTIONS.map((shell) => {
                const active = disguiseShell === shell;
                return (
                  <button
                    key={shell}
                    type="button"
                    onClick={() => handleSelectDisguise(shell)}
                    className={`px-1.5 py-0.5 border text-[7px] cursor-pointer ${
                      active
                        ? 'bg-[#B45309] text-[#E8C14B] border-[#E8C14B]'
                        : 'bg-[#041D48] text-white border-white/40'
                    }`}
                  >
                    {shell}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleToggleLeverage}
                className={`px-2 py-0.5 border text-[7px] cursor-pointer ${
                  leverage === 'PRESS'
                    ? 'bg-[#16A34A] text-white border-white'
                    : 'bg-[#041D48] text-[#E8C14B] border-white/60'
                }`}
              >
                {leverage}
              </button>
            </div>
          </div>
        )}
        {/* Authentic Pre-Snap Pixel TO (Timeout w/ 3 yellow bars) & AUD (Audible) Corner Controls */}
        {practiceMode === 0 &&
          !shouldFreezeEngine &&
          liveState.isPreSnapLock &&
          liveState.kicking === 0 &&
          liveState.possession === liveState.humanTeam &&
          !isDefensePos &&
          position !== 'K' &&
          position !== 'P' && (
            <>
              {/* Timeout Button */}
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={handleCallTimeout}
                disabled={liveState.timeoutsLeft <= 0}
                title="Call Timeout"
                className={`absolute bottom-3 z-30 ${
                  liveState.driveDir === -1 ? 'left-3' : 'right-3'
                } bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] px-2.5 py-1.5 flex flex-col items-center gap-1 cursor-pointer active:translate-y-0.5 disabled:opacity-45`}
              >
                <span className="text-[9px] text-white tracking-wider leading-none">TO</span>
                <div className="flex items-center gap-1">
                  {[0, 1, 2].map((barIdx) => (
                    <span
                      key={barIdx}
                      className={`inline-block w-2 h-1.5 border border-black ${
                        barIdx < liveState.timeoutsLeft ? 'bg-[#E8C14B]' : 'bg-[#041D48]'
                      }`}
                    />
                  ))}
                </div>
              </button>

              {/* Audible Button */}
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={handleCallAudible}
                disabled={liveState.audiblesLeft <= 0}
                title="Call Audible"
                className={`absolute bottom-3 z-30 ${
                  liveState.driveDir === -1 ? 'right-3' : 'left-3'
                } bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] px-2.5 py-1.5 flex flex-col items-center gap-1 cursor-pointer active:translate-y-0.5 disabled:opacity-45`}
              >
                <span className="text-[9px] text-[#E8C14B] tracking-wider leading-none">AUD</span>
                <span className="text-[7px] text-white leading-none">
                  {liveState.audiblesLeft} LEFT
                </span>
              </button>
            </>
          )}
      </div>

      {/* 3RD / 4TH DOWN DECISION MODAL (Frozen Engine until user selects PLAY, PUNT, or FIELD GOAL) */}
      {fourthDownPrompt && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-white shadow-[5px_5px_0_#000] max-w-lg w-full p-5 space-y-4 text-center">
            <div className="text-xs text-[#E8C14B]">
              {fourthDownPrompt.down === 1
                ? '1ST'
                : fourthDownPrompt.down === 2
                  ? '2ND'
                  : fourthDownPrompt.down === 3
                    ? '3RD'
                    : '4TH'}{' '}
              &amp; {fourthDownPrompt.yardsToGo} ·{' '}
              {fourthDownPrompt.scrimmage >= 0
                ? `OPP ${Math.max(1, 50 - fourthDownPrompt.scrimmage)} YD`
                : `OWN ${Math.max(1, 50 + fourthDownPrompt.scrimmage)} YD`}
            </div>
            <div className="text-[9px] text-white/90 leading-relaxed">
              {fourthDownPrompt.isLateHalfFg
                ? `LATE-HALF FG DECISION — PLAY ${fourthDownPrompt.down === 3 ? '3RD DOWN' : 'DOWN'} OR KICK FIELD GOAL?`
                : `CHOOSE YOUR 4TH DOWN CALL (${awayTeam.shortName} ${Math.round(liveState.awayScore)} - ${Math.round(liveState.homeScore)} ${homeTeam.shortName})`}
            </div>
            <div
              className={`grid grid-cols-1 ${
                fourthDownPrompt.isLateHalfFg ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              } gap-3 pt-1`}
            >
              <button
                type="button"
                onClick={() => handleChooseFourthDown('GO')}
                className="rb-pixel-btn bg-[#16A34A] text-white py-3.5 px-3 text-[9px]"
              >
                {fourthDownPrompt.isLateHalfFg ? `PLAY ${fourthDownPrompt.down === 3 ? '3RD' : 'DOWN'}` : 'GO FOR IT'}
                <div className="text-[7px] text-white/80 mt-1">STAY ON FIELD</div>
              </button>
              {!fourthDownPrompt.isLateHalfFg && (
                <button
                  type="button"
                  onClick={() => handleChooseFourthDown('PUNT')}
                  className="rb-pixel-btn bg-[#2855FF] text-white py-3.5 px-3 text-[9px]"
                >
                  PUNT
                  <div className="text-[7px] text-white/80 mt-1">
                    {!fourthDownPrompt.playBothSides && position !== 'P' ? 'AUTO-SIM PUNT' : 'PUNT UNIT'}
                  </div>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleChooseFourthDown('FG')}
                className="rb-pixel-btn bg-[#E8C14B] text-black py-3.5 px-3 text-[9px]"
              >
                FIELD GOAL ({fourthDownPrompt.fgDist}Y)
                <div className="text-[7px] text-black/80 mt-1">
                  {!fourthDownPrompt.playBothSides && position !== 'K'
                    ? 'AUTO-SIM KICK'
                    : fourthDownPrompt.inFgRange
                      ? 'IN FG RANGE'
                      : 'LONG ATTEMPT'}
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1-PT vs 2-PT CONVERSION MODAL */}
      {conversionPrompt && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-white shadow-[5px_5px_0_#000] max-w-md w-full p-5 space-y-4 text-center">
            <div className="text-xs text-[#E8C14B]">TOUCHDOWN! CHOOSE CONVERSION</div>
            <div className="text-[9px] text-white">
              {awayTeam.shortName} {conversionPrompt.awayScore} - {conversionPrompt.homeScore} {homeTeam.shortName}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleChooseConversion(1)}
                className="rb-pixel-btn bg-[#16A34A] text-white py-3.5 px-3 text-[9px]"
              >
                1 PT KICK
                <div className="text-[7px] text-white/80 mt-1">
                  {!playBothSides && position !== 'K' ? 'AUTO PAT' : 'PAT ATTEMPT'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleChooseConversion(2)}
                className="rb-pixel-btn bg-[#E8C14B] text-black py-3.5 px-3 text-[9px]"
              >
                2 PT CONV
                <div className="text-[7px] text-black/80 mt-1">FROM 2 YD LINE</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRACTICE COMPLETE REWARD MODAL */}
      {practiceCompleteInfo && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-[#E8C14B] shadow-[5px_5px_0_#000] max-w-md w-full p-6 space-y-4 text-center">
            <div className="text-sm text-[#E8C14B] rb-shadow">
              TRAINING COMPLETE!
            </div>
            <div className="text-[10px] text-[#4ADE80]">
              +{practiceCompleteInfo.xpEarned} BASE XP EARNED
            </div>
            <div className="text-[8px] text-white/85 leading-relaxed">
              {practiceSummaryText ||
                'GREAT REPS ON THE RETRO BOWL PRACTICE FIELD. CLAIM YOUR XP AND MANAGE YOUR CONDITION!'}
            </div>
            <button
              type="button"
              onClick={() => {
                const payload = practiceCompleteInfo;
                setPracticeCompleteInfo(null);
                if (onPracticeComplete) {
                  onPracticeComplete(payload);
                } else {
                  onAbort();
                }
              }}
              className="rb-pixel-btn w-full py-3.5 bg-[#16A34A] text-white text-[10px]"
            >
              CLAIM REWARDS &amp; RETURN &gt;
            </button>
          </div>
        </div>
      )}

      {/* Docked Broadcast Scorebug Below the Field (Never Blocks Field View) */}
      {practiceMode === 0 && (
        <div className="shrink-0 w-full bg-[#070B14] border-t-2 border-white py-1 px-2 flex items-center justify-center z-30">
          <div className="scale-[0.88] sm:scale-95 origin-center">
            <BroadcastScorebug
              data={liveScorebug}
              preferredNetwork={preferredNetwork}
              onChangeNetwork={onChangeNetwork}
            />
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {isPaused && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-white shadow-[5px_5px_0_#000] max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <span className="text-xs text-[#E8C14B]">PAUSED</span>
              <span className="text-[8px] text-white">
                {practiceMode > 0
                  ? 'PRACTICE DRILL'
                  : `Q${liveState.quarter} · ${awayTeam.shortName} ${Math.round(liveState.awayScore)} - ${Math.round(liveState.homeScore)} ${homeTeam.shortName}`}
              </span>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="rb-pixel-btn w-full py-3 bg-[#16A34A] text-[9px] text-white"
              >
                RESUME {practiceMode > 0 ? 'DRILL' : 'GAME'} &gt;
              </button>

              {practiceMode === 0 && onOpenOptions && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPaused(false);
                    onOpenOptions();
                  }}
                  className="rb-pixel-btn w-full py-3 bg-[#2855FF] text-[9px] text-white"
                >
                  OPTIONS
                </button>
              )}

              {practiceMode === 0 && (
                <button
                  type="button"
                  onClick={handleSimRemaining}
                  className="rb-pixel-btn w-full py-3 bg-[#041D48] text-[9px] text-[#E8C14B]"
                >
                  SIM REST OF GAME
                </button>
              )}

              <button
                type="button"
                onClick={onAbort}
                className="rb-pixel-btn w-full py-3 bg-[#7F1D1D] text-[9px] text-white"
              >
                EXIT TO HUB
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
