import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BroadcastNetwork,
  CareerEra,
  CareerModeRole,
  CustomDefensivePlay,
  CustomFieldConfig,
  CustomOffensivePlay,
  CustomPlaybookState,
  LeagueTeam,
  PlayClockSeconds,
  PlayerAttributes,
  Position,
  QuarterMinutes,
  StatLine,
} from '../../types/career';
import {
  buildStatLineFromTelemetry,
  DecodedGmRosterStats,
  LiveMatchTelemetry,
  OnlineMatchBallState,
  OnlineMatchChatMessage,
  OnlineMatchPlayer2Input,
  OnlineMatchPlayerNode,
  OnlineSyncedMatchState,
  RB_BRIDGE_CONFIG_KEY,
  RetroBowlSaveSnapshot,
  snapshotRetroBowlSavedata,
} from '../../engine/retroBowlBridge';
import { ResumeLiveMatchState } from '../../services/activeMatchStorage';
import { serializeOffensivePlayForEngine } from '../../engine/playbookEngine';
import { BroadcastScorebug, ScorebugData } from './BroadcastScorebug';
import { PlaybookView } from '../career/PlaybookView';
import { MoraleFace } from '../shared/RetroUi';
import { getTeamPixelCrestDataUrl } from '../../engine/pixelCrests';
import { getConferenceEmblemCanvas } from '../../engine/conferenceEmblems';
import { resolveNormalizedTeamLogoUrl, resolveTeamColors } from '../../data/teams';
import { retroAudio } from '../../audio/retroAudio';
import { evaluateTrashTalk, TrashTalkTier } from '../../engine/trashTalkEngine';

interface OnlineMultiplayerFrameConfig {
  role: 'HOST' | 'GUEST';
  roomId: string;
  localUid: string;
  localName: string;
  remoteMatchState: OnlineSyncedMatchState | null;
  chatMessages: OnlineMatchChatMessage[];
  onEmitHostState?: (packet: {
    quarter: number;
    clock: number;
    homeScore: number;
    awayScore: number;
    possession: 'away' | 'home';
    down: number;
    distance: number;
    yardLine: number;
    ballState: OnlineMatchBallState | null;
    playerPositions: OnlineMatchPlayerNode[];
    playOutcome: string;
  }) => void;
  onEmitGuestInput?: (input: OnlineMatchPlayer2Input) => void;
  onSendChatMessage: (text: string) => void;
}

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
  controlMode?: 'PLAYER_LOCK' | 'TEAM_USER' | 'HUMAN_VS_HUMAN' | 'CPU_VS_CPU';
  playBothSides?: boolean;
  replaysMode?: 'OFF' | 'BIG_PLAYS' | 'ALL';
  playerName: string;
  jersey: number;
  position: Position;
  starRating: number;
  skinTone?: string;
  playerAttributes?: PlayerAttributes;
  quarterMinutes?: QuarterMinutes;
  playClockSeconds?: PlayClockSeconds;
  customField: CustomFieldConfig;
  weatherLabel: string;
  difficultyLabel: string;
  quarterLengthLabel: string;
  preferredNetwork: BroadcastNetwork;
  onChangeNetwork: (net: BroadcastNetwork) => void;
  week?: number;
  isPlayoff?: boolean;
  playoffRoundName?: string;
  timeslot?: 'AFTERNOON' | 'SNF' | 'MNF';
  practiceMode?: 0 | 1 | 2 | 3 | 4;
  practiceSequence?: 'ALL' | 'PASS' | 'RUSH' | 'KICK' | 'TWO_MIN';
  practiceSummaryText?: string;
  onPracticeComplete?: (payload: { sequence: string; xpEarned: number; condGain: number; clutchBonus?: number }) => void;
  initialSnapshot: RetroBowlSaveSnapshot;
  resumeLiveState?: ResumeLiveMatchState;
  onSyncCompletedMatch: (
    myScore: number,
    oppScore: number,
    latestSnapshot: RetroBowlSaveSnapshot,
    directStats?: StatLine,
    rawTelemetry?: LiveMatchTelemetry
  ) => void;
  onLiveScoreChange?: (myScore: number, oppScore: number) => void;
  onLiveSnapshotSave?: (
    snapshot: RetroBowlSaveSnapshot,
    myScore: number,
    oppScore: number,
    liveStateSnap?: ResumeLiveMatchState
  ) => void;
  forfeitOnExit?: boolean;
  forfeitLabel?: string;
  onForfeit?: (myScore: number, oppScore: number) => void;
  onAbort: () => void;
  onOpenOptions?: () => void;
  onlineMultiplayer?: OnlineMultiplayerFrameConfig;
  careerMode?: CareerModeRole;
  playbook?: CustomPlaybookState;
  stadiumPulse?: number;
  initialSidelineWatch?: boolean;
  refModeEnabled?: boolean;
  initialRefOpen?: boolean;
  activeDecreeLabel?: string;
  onUpdatePlaybook?: (next: CustomPlaybookState) => void;
  onTrashTalkConsequence?: (payload: {
    fineAmount: number;
    moraleDelta: number;
    coachDelta: number;
    fansDelta: number;
    teamBondDelta: number;
    hypeDelta: number;
    ejected: boolean;
    tier: TrashTalkTier;
    quote: string;
  }) => void;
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
  title = '',
  eraLabel = '',
  weatherLabel = '',
  myTeam,
  oppTeam,
  awayRank,
  homeRank,
  awayRecord,
  homeRecord,
  isHome = true,
  controlMode,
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
  playClockSeconds = 20,
  preferredNetwork,
  onChangeNetwork,
  week,
  isPlayoff,
  playoffRoundName,
  timeslot,
  initialSnapshot,
  resumeLiveState,
  onSyncCompletedMatch,
  onLiveScoreChange,
  onLiveSnapshotSave,
  forfeitOnExit = false,
  forfeitLabel,
  onForfeit,
  onAbort,
  onOpenOptions,
  onlineMultiplayer,
  customField,
  careerMode,
  playbook,
  stadiumPulse = 0,
  initialSidelineWatch = false,
  refModeEnabled = false,
  initialRefOpen = false,
  activeDecreeLabel,
  onUpdatePlaybook,
  onTrashTalkConsequence,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const guestCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasAutoRecordedRef = useRef(false);
  const simFallbackTimerRef = useRef<number | null>(null);
  const onRecordRef = useRef(onSyncCompletedMatch);
  onRecordRef.current = onSyncCompletedMatch;
  const onLiveScoreChangeRef = useRef(onLiveScoreChange);
  onLiveScoreChangeRef.current = onLiveScoreChange;
  const onLiveSnapshotSaveRef = useRef(onLiveSnapshotSave);
  onLiveSnapshotSaveRef.current = onLiveSnapshotSave;
  const latestScoresRef = useRef<{ my: number; opp: number }>({
    my: resumeLiveState
      ? (isHome ? resumeLiveState.homeScore : resumeLiveState.awayScore)
      : 0,
    opp: resumeLiveState
      ? (isHome ? resumeLiveState.awayScore : resumeLiveState.homeScore)
      : 0,
  });
  const onlineMpRef = useRef(onlineMultiplayer);
  onlineMpRef.current = onlineMultiplayer;
  const lastReportedScoreRef = useRef<string>(
    `${latestScoresRef.current.my}-${latestScoresRef.current.opp}`
  );
  const lastSavedPlayKeyRef = useRef<string>('');
  const lastRemoteInputSeqRef = useRef<number>(-1);
  const guestKeysRef = useRef({ up: false, down: false, left: false, right: false, action: false, switchBtn: false });
  const guestWasActiveRef = useRef(false);
  const guestSeqRef = useRef(1);

  const isOnlineGuest = onlineMultiplayer?.role === 'GUEST';
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const seenChatIdsRef = useRef<Set<string>>(new Set());
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const [gameLoaded, setGameLoaded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(1);
  const swRecoveryRef = useRef(0);
  const [isPaused, setIsPaused] = useState(false);
  const [confirmingForfeit, setConfirmingForfeit] = useState(false);
  const [sidelineWatch, setSidelineWatch] = useState<boolean>(Boolean(initialSidelineWatch));
  const [refPanelOpen, setRefPanelOpen] = useState<boolean>(Boolean(initialRefOpen));
  const [lastRefCallMsg, setLastRefCallMsg] = useState<string | null>(null);
  const [simPhaseMode, setSimPhaseMode] = useState<'OFFENSE' | 'DEFENSE' | null>(null);
  React.useEffect(() => {
    setSidelineWatch(Boolean(initialSidelineWatch));
    if (!initialSidelineWatch) {
      setSimPhaseMode(null);
    }
  }, [initialSidelineWatch]);
  const [phaseSummary, setPhaseSummary] = useState<string | null>(null);
  const [lightMode, setLightMode] = useState<'AUTO' | 'NIGHT' | 'DUSK' | 'DAY'>('AUTO');
  const [chirpOpen, setChirpOpen] = useState(false);
  const [chirpDraft, setChirpDraft] = useState('');
  const [chirpCount, setChirpCount] = useState(0);
  const [chirpStrikes, setChirpStrikes] = useState(0);
  const [isEjected, setIsEjected] = useState(false);
  const [benchedReason, setBenchedReason] = useState<'PERFORMANCE' | 'BLOWOUT' | null>(null);
  const ejectedRef = useRef(false);
  const benchedReasonRef = useRef<'PERFORMANCE' | 'BLOWOUT' | null>(null);
  const frozenStatsRef = useRef<LiveEngineState['playerStats'] | null>(null);
  const latestStatsRef = useRef<LiveEngineState['playerStats'] | null>(null);
  const [chirpBanner, setChirpBanner] = useState<{
    text: string;
    spicy: boolean;
    tone: 'BOOST' | 'CHEER' | 'WARN' | 'EJECT' | 'NEUTRAL';
    sub?: string;
  } | null>(null);
  const [fumbleBanner, setFumbleBanner] = useState<string | null>(null);
  const hornPlayedRef = useRef(false);
  const [conversionPrompt, setConversionPrompt] = useState<{
    awayScore: number;
    homeScore: number;
    autoCpuPoints?: 1 | 2;
  } | null>(null);
  const [fourthDownPrompt, setFourthDownPrompt] = useState<{
    down: number;
    yardsToGo: number;
    scrimmage: number;
    fgDist: number;
    inFgRange: boolean;
    isLateHalfFg: boolean;
    playBothSides: boolean;
    autoCpuChoice?: 'GO' | 'PUNT' | 'FG';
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
            practiceMode === 4
              ? '2-MINUTE DRILL: Q4 2:00 • 1 TIMEOUT • SCORE TD TO WIN (+1 CLUTCH)'
              : practiceMode === 3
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
    clutchBonus?: number;
  } | null>(null);
  const [practiceFailedInfo, setPracticeFailedInfo] = useState<{
    sequence: string;
    reason: string;
  } | null>(null);
  const [replayAvailable, setReplayAvailable] = useState<{ label: string; yards: number; ts: number } | null>(null);
  const [replayPlaying, setReplayPlaying] = useState<{ label: string } | null>(null);
  const [activeBadgePopup, setActiveBadgePopup] = useState<{ badgeId: string; label: string; detail: string } | null>(null);
  const [penaltyFlag, setPenaltyFlag] = useState<{
    penaltyName: string;
    foulSide: 'OFFENSE' | 'DEFENSE';
    yards: number;
    automaticFirstDown: boolean;
    description: string;
    canDecline: boolean;
    userCommitted: boolean;
    isPreSnap: boolean;
  } | null>(null);
  const [showPlaybookDrawer, setShowPlaybookDrawer] = useState(false);
  const [showAudBar, setShowAudBar] = useState(false);
  const [motionActive, setMotionActive] = useState(false);
  const [motionToast, setMotionToast] = useState<string | null>(null);
  const [defenseAdaptedNotice, setDefenseAdaptedNotice] = useState<{
    level: number;
    playName: string;
  } | null>(null);
  const [liveStadiumPulse, setLiveStadiumPulse] = useState<number>(stadiumPulse);
  const [defenseAdaptedLevel, setDefenseAdaptedLevel] = useState<number>(0);
  const liveTelemetryRef = useRef<{ redRouteCompletions: number; redRouteInts: number }>({
    redRouteCompletions: 0,
    redRouteInts: 0,
  });

  const isCpuVsCpu = controlMode === 'CPU_VS_CPU';
  const isDefensePos =
    position === 'DL' ||
    position === 'LB' ||
    position === 'DB' ||
    position === 'CB' ||
    position === 'S';

  const [coverageIdx, setCoverageIdx] = useState<number>(0);
  const [disguiseShell, setDisguiseShell] = useState<DisguiseShell>('BASE');
  const [leverage, setLeverage] = useState<'PRESS' | 'OFF'>('OFF');
  const [showDefBar, setShowDefBar] = useState<boolean>(!isCpuVsCpu && (isDefensePos || playBothSides));
  const [showStatsHud, setShowStatsHud] = useState<boolean>(true);
  const [livePlayClock, setLivePlayClock] = useState<number>(playClockSeconds > 0 ? playClockSeconds : 0);
  const [isReady, setIsReady] = useState<boolean>(false);
  const wasLivePlayRef = useRef<boolean>(false);
  const wasOnDefenseRef = useRef<boolean>(isDefensePos);
  const playClockExpiredSentRef = useRef<boolean>(false);
  const playClockAccumRef = useRef<number>(0);
  const playClockLastTickRef = useRef<number>(Date.now());
  const lastEngineHeartbeatRef = useRef<number>(Date.now());
  const [bufferState, setBufferState] = useState<{ label: string; until: number } | null>(null);
  const [bufferNow, setBufferNow] = useState<number>(() => Date.now());

  const [liveState, setLiveState] = useState<LiveEngineState>(() => {
    const r = resumeLiveState;
    const rs = (r?.playerStats ?? {}) as Partial<LiveEngineState['playerStats']>;
    return {
      awayScore: r ? Math.max(0, Math.round(r.awayScore)) : 0,
      homeScore: r ? Math.max(0, Math.round(r.homeScore)) : 0,
      quarter: r ? Math.max(1, Math.round(r.quarter)) : 1,
      clockSeconds: r ? Math.max(0, Math.round(r.clockSeconds)) : Math.round(quarterMinutes * 60),
      down: r ? Math.max(1, Math.min(4, Math.round(r.down))) : 1,
      yardsToGo: r ? Math.max(1, Math.round(r.yardsToGo)) : 10,
      scrimmage: r ? Math.max(-49, Math.min(49, Math.round(r.scrimmage))) : -15,
      possession: r ? (r.possession === 'home' ? 'home' : 'away') : (isHome ? 'home' : 'away'),
      humanTeam: isHome ? 'home' : 'away',
      driveDir: r ? (r.driveDir === 1 ? 1 : -1) : -1,
      timeoutsLeft: r ? Math.max(0, Math.min(3, Math.round(r.timeoutsLeft))) : 3,
      audiblesLeft: r ? Math.max(0, Math.round(r.audiblesLeft)) : 3,
      isLivePlay: false,
      isPreSnapLock: false,
      bufferSeconds: 0,
      bufferLabel: '',
      kicking: r?.kicking ? Math.round(r.kicking) : 0,
      defensiveCover: 0,
      activePlayerPos: position,
      playerStats: {
        passComp: Math.round(rs.passComp ?? 0),
        passAtt: Math.round(rs.passAtt ?? 0),
        passYds: Math.round(rs.passYds ?? 0),
        passTd: Math.round(rs.passTd ?? 0),
        receptions: Math.round(rs.receptions ?? 0),
        targets: Math.round(rs.targets ?? 0),
        recYds: Math.round(rs.recYds ?? 0),
        recTd: Math.round(rs.recTd ?? 0),
        rushAtt: Math.round(rs.rushAtt ?? 0),
        rushYds: Math.round(rs.rushYds ?? 0),
        rushTd: Math.round(rs.rushTd ?? 0),
        tds: Math.round(rs.tds ?? 0),
        tackles: Math.round(rs.tackles ?? 0),
        sacks: Math.round(rs.sacks ?? 0),
        ints: Math.round(rs.ints ?? 0),
        defInts: Math.round(rs.defInts ?? 0),
        blocks: Math.round(rs.blocks ?? 0),
        fgMade: Math.round(rs.fgMade ?? 0),
        fgAtt: Math.round(rs.fgAtt ?? 0),
        fgLong: Math.round(rs.fgLong ?? 0),
        xpMade: Math.round(rs.xpMade ?? 0),
        xpAtt: Math.round(rs.xpAtt ?? 0),
        punts: Math.round(rs.punts ?? 0),
        puntYds: Math.round(rs.puntYds ?? 0),
        puntIn20: Math.round(rs.puntIn20 ?? 0),
        retYds: Math.round(rs.retYds ?? 0),
        longestPlay: Math.round(rs.longestPlay ?? 0),
      },
    };
  });
  const liveStateRef = useRef<LiveEngineState>(liveState);
  liveStateRef.current = liveState;
  React.useLayoutEffect(() => {
    try {
      const raw = localStorage.getItem(RB_BRIDGE_CONFIG_KEY);
      if (!raw) return;
      const cfg = JSON.parse(raw) as Record<string, unknown>;
      if (resumeLiveState) {
        cfg.resumeLiveState = resumeLiveState;
      } else if ('resumeLiveState' in cfg) {
        delete cfg.resumeLiveState;
      }
      localStorage.setItem(RB_BRIDGE_CONFIG_KEY, JSON.stringify(cfg));
    } catch {
      // ignore storage errors
    }
  }, [resumeLiveState]);

  const playKey = `${liveState.quarter}_${liveState.down}_${liveState.yardsToGo}_${liveState.scrimmage}_${liveState.possession}_${liveState.kicking}`;

  useEffect(() => {
    if (liveState.isLivePlay) {
      setShowAudBar(false);
      return;
    }
    setIsReady(false);
    setMotionActive(false);
    playClockExpiredSentRef.current = false;
    playClockAccumRef.current = 0;
    playClockLastTickRef.current = Date.now();
    setLivePlayClock(playClockSeconds > 0 ? playClockSeconds : 0);
  }, [playKey, liveState.isLivePlay, playClockSeconds]);

  useEffect(() => {
    if (liveState.isLivePlay) {
      wasLivePlayRef.current = true;
      setShowDefBar(false);
      return;
    }
    const onDefenseActive =
      isDefensePos || (playBothSides && liveState.possession !== liveState.humanTeam);
    const flippedToDefense = onDefenseActive && !wasOnDefenseRef.current;
    wasOnDefenseRef.current = onDefenseActive;
    if (wasLivePlayRef.current || flippedToDefense) {
      wasLivePlayRef.current = false;
      if (
        !isCpuVsCpu &&
        practiceMode === 0 &&
        onDefenseActive &&
        liveState.down >= 1 &&
        liveState.down <= 4 &&
        liveState.kicking === 0
      ) {
        setShowDefBar(true);
      }
    }
  }, [
    isCpuVsCpu,
    liveState.isLivePlay,
    liveState.possession,
    liveState.humanTeam,
    liveState.down,
    liveState.kicking,
    isDefensePos,
    playBothSides,
    practiceMode,
  ]);

  useEffect(() => {
    setGameLoaded(false);
    const fallbackTimer = window.setTimeout(() => {
      setGameLoaded(true);
    }, 7500);
    return () => window.clearTimeout(fallbackTimer);
  }, [reloadNonce]);

  useEffect(() => {
    if (!motionToast) return;
    const t = window.setTimeout(() => setMotionToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [motionToast]);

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
    if (!defenseAdaptedNotice) return;
    const t = window.setTimeout(() => setDefenseAdaptedNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [defenseAdaptedNotice]);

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
    Boolean(practiceCompleteInfo) ||
    Boolean(practiceFailedInfo) ||
    Boolean(penaltyFlag) ||
    showPlaybookDrawer;

  useEffect(() => {
    sendCommandToEngine({ type: 'RB_SET_PAUSED', paused: shouldFreezeEngine });
  }, [shouldFreezeEngine, sendCommandToEngine]);

  useEffect(() => {
    if (!fourthDownPrompt?.autoCpuChoice) return;
    const choice = fourthDownPrompt.autoCpuChoice;
    const timer = window.setTimeout(() => {
      setFourthDownPrompt(null);
      sendCommandToEngine({ type: 'RB_CHOOSE_4TH_DOWN', choice });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [fourthDownPrompt, sendCommandToEngine]);

  useEffect(() => {
    if (!conversionPrompt?.autoCpuPoints) return;
    const pts = conversionPrompt.autoCpuPoints;
    const timer = window.setTimeout(() => {
      setConversionPrompt(null);
      sendCommandToEngine({ type: 'RB_CHOOSE_CONVERSION', points: pts });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [conversionPrompt, sendCommandToEngine]);

  useEffect(() => {
    if (
      !gameLoaded ||
      (practiceMode > 0 && practiceMode !== 4) ||
      isOnlineGuest ||
      playClockSeconds <= 0 ||
      shouldFreezeEngine ||
      liveState.isLivePlay ||
      liveState.kicking !== 0 ||
      liveState.down < 1 ||
      liveState.down > 4
    ) {
      return;
    }
    playClockLastTickRef.current = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const rawDeltaSec = Math.max(0, (now - playClockLastTickRef.current) / 1000);
      playClockLastTickRef.current = now;
      // Pause play clock if the game engine iframe is lagging/stalled (no heartbeat for > 1.5s)
      if (now - lastEngineHeartbeatRef.current > 1500) {
        return;
      }
      // Clamp per-tick delta so lag spikes never skip multiple seconds abruptly
      const clampedDelta = Math.min(0.45, rawDeltaSec);
      playClockAccumRef.current += clampedDelta;
      if (playClockAccumRef.current < 1) return;
      const wholeSecs = Math.floor(playClockAccumRef.current);
      playClockAccumRef.current -= wholeSecs;

      setLivePlayClock((prev) => {
        if (prev <= wholeSecs) {
          if (!playClockExpiredSentRef.current) {
            playClockExpiredSentRef.current = true;
            setIsReady(true);
            sendCommandToEngine({ type: 'RB_PLAY_CLOCK_EXPIRED' });
          }
          return 0;
        }
        return prev - wholeSecs;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [
    gameLoaded,
    practiceMode,
    isOnlineGuest,
    playClockSeconds,
    shouldFreezeEngine,
    liveState.isLivePlay,
    liveState.kicking,
    liveState.down,
    sendCommandToEngine,
  ]);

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
      if (shouldFreezeEngine || isCpuVsCpu) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space' && tag === 'BUTTON') return;

      if (isOnlineGuest) {
        if (e.code === 'KeyW' || e.code === 'ArrowUp') { e.preventDefault(); guestKeysRef.current.up = true; }
        if (e.code === 'KeyS' || e.code === 'ArrowDown') { e.preventDefault(); guestKeysRef.current.down = true; }
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') { e.preventDefault(); guestKeysRef.current.left = true; }
        if (e.code === 'KeyD' || e.code === 'ArrowRight') { e.preventDefault(); guestKeysRef.current.right = true; }
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') guestKeysRef.current.action = true;
        if (e.code === 'Space') {
          e.preventDefault();
          guestKeysRef.current.switchBtn = true;
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (practiceMode > 0) {
          sendCommandToEngine({ type: 'RB_KEY_INPUT', code: 'Space', isDown: true });
        } else {
          sendCommandToEngine({ type: 'RB_SWITCH_PLAYER' });
        }
        return;
      }

      if (e.code === 'KeyM' && !isOnlineGuest && practiceMode === 0 && !liveState.isLivePlay) {
        e.preventDefault();
        setMotionActive(true);
        sendCommandToEngine({ type: 'RB_TRIGGER_MOTION' });
        return;
      }

      if (isNavKey(e.code)) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        sendCommandToEngine({ type: 'RB_KEY_INPUT', code: e.code, isDown: true });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isCpuVsCpu) return;
      if (isOnlineGuest) {
        if (e.code === 'KeyW' || e.code === 'ArrowUp') guestKeysRef.current.up = false;
        if (e.code === 'KeyS' || e.code === 'ArrowDown') guestKeysRef.current.down = false;
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') guestKeysRef.current.left = false;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') guestKeysRef.current.right = false;
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') guestKeysRef.current.action = false;
        if (e.code === 'Space') guestKeysRef.current.switchBtn = false;
        return;
      }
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
  }, [isCpuVsCpu, isOnlineGuest, liveState.isLivePlay, practiceMode, sendCommandToEngine, shouldFreezeEngine]);

  // Track unread in-game chat messages cleanly (no preset suggestions)
  useEffect(() => {
    const msgs = onlineMultiplayer?.chatMessages ?? [];
    if (msgs.length === 0) return;
    let added = 0;
    for (const m of msgs) {
      if (!seenChatIdsRef.current.has(m.id)) {
        seenChatIdsRef.current.add(m.id);
        if (!chatOpen && m.senderUid !== onlineMultiplayer?.localUid) {
          added++;
        }
      }
    }
    if (added > 0) {
      setUnreadChatCount((prev) => prev + added);
    }
    if (chatOpen && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatOpen, onlineMultiplayer?.chatMessages, onlineMultiplayer?.localUid]);

  // HOST: forward incoming Player 2 inputs into GameMaker bridge
  useEffect(() => {
    if (onlineMultiplayer?.role !== 'HOST') return;
    const p2 = onlineMultiplayer.remoteMatchState?.player2Input;
    if (!p2) return;
    if (p2.seq === lastRemoteInputSeqRef.current) return;
    lastRemoteInputSeqRef.current = p2.seq;
    sendCommandToEngine({
      type: 'RB_REMOTE_P2_INPUT',
      dx: p2.dx,
      dy: p2.dy,
      action: p2.action,
      switchBtn: p2.switchBtn,
      seq: p2.seq,
    });
  }, [onlineMultiplayer?.role, onlineMultiplayer?.remoteMatchState?.player2Input, sendCommandToEngine]);

  // GUEST: stream live player2Input (~65ms) + emit immediate zero-input stop packet on release
  useEffect(() => {
    if (!isOnlineGuest) return;
    const id = window.setInterval(() => {
      const k = guestKeysRef.current;
      const dx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      const dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      const hasInput = dx !== 0 || dy !== 0 || k.action || k.switchBtn;
      if (!hasInput && !guestWasActiveRef.current) return;
      guestWasActiveRef.current = hasInput;
      const seq = ++guestSeqRef.current;
      onlineMpRef.current?.onEmitGuestInput?.({
        dx,
        dy,
        action: k.action,
        switchBtn: k.switchBtn,
        seq,
        updatedMs: Date.now(),
      });
      k.switchBtn = false;
    }, 65);
    return () => window.clearInterval(id);
  }, [isOnlineGuest]);

  useEffect(() => {
    if (!isOnlineGuest) return;
    const remote = onlineMultiplayer?.remoteMatchState;
    if (!remote) return;
    setGameLoaded(true);
    setLiveState((prev) => ({
      ...prev,
      awayScore: Math.round(remote.awayScore ?? prev.awayScore),
      homeScore: Math.round(remote.homeScore ?? prev.homeScore),
      quarter: Math.max(1, Math.round(remote.quarter ?? prev.quarter)),
      clockSeconds: Math.max(0, Math.round(remote.clock ?? prev.clockSeconds)),
      possession: remote.possession === 'away' ? 'away' : 'home',
      down: Math.max(1, Math.min(4, Math.round(remote.down ?? prev.down))),
      yardsToGo: Math.max(1, Math.round(remote.distance ?? prev.yardsToGo)),
      scrimmage: Math.round(remote.yardLine ?? prev.scrimmage),
      isLivePlay: true,
    }));
    if (remote.status === 'final' && !hasAutoRecordedRef.current) {
      hasAutoRecordedRef.current = true;
      const myLive = isHome ? remote.homeScore : remote.awayScore;
      const oppLive = isHome ? remote.awayScore : remote.homeScore;
      onRecordRef.current(Math.round(myLive), Math.round(oppLive), snapshotRetroBowlSavedata());
    }
  }, [isHome, isOnlineGuest, onlineMultiplayer?.remoteMatchState]);

  // GUEST: Render synchronized 16-bit live turf + midfield/25yd logos + endzones + players + ball
  useEffect(() => {
    if (!isOnlineGuest) return;
    const gHomeTeam = isHome ? myTeam : oppTeam;
    const gAwayTeam = isHome ? oppTeam : myTeam;
    let raf = 0;
    let mfImg: HTMLImageElement | null = null;
    const resolvedMfUrl =
      gHomeTeam.era === 'HIGH_SCHOOL'
        ? ''
        : resolveNormalizedTeamLogoUrl(gHomeTeam) || getTeamPixelCrestDataUrl(gHomeTeam);
    if (resolvedMfUrl && typeof Image !== 'undefined') {
      mfImg = new Image();
      mfImg.src = resolvedMfUrl;
    }
    const homeColors = resolveTeamColors(gHomeTeam);
    const awayColors = resolveTeamColors(gAwayTeam);
    const confEmblemCanvas =
      gHomeTeam.era === 'COLLEGE'
        ? getConferenceEmblemCanvas(gHomeTeam.conference, gHomeTeam.era, gHomeTeam.subdivision)
        : null;

    const render = () => {
      const canvas = guestCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const remote = onlineMpRef.current?.remoteMatchState;
          const players = remote?.playerPositions ?? [];
          const ball = remote?.ballState ?? null;
          const scrimYard = remote?.yardLine ?? 0;
          const scrimX = 1300 + scrimYard * 20;
          const distYards = remote?.distance ?? 10;
          const focusX = ball && Number.isFinite(ball.x) ? ball.x : scrimX;
          const camW = 720;
          const camH = 380;
          const camX = Math.max(0, Math.min(2600 - camW, focusX - camW * 0.48));
          const camY = 300 - camH * 0.5;
          const sx = (gx: number) => ((gx - camX) / camW) * w;
          const sy = (gy: number) => ((gy - camY) / camH) * h;

          ctx.imageSmoothingEnabled = false;
          ctx.fillStyle = customField.turfPrimary || '#2f8236';
          ctx.fillRect(0, 0, w, h);

          // Alternating yard stripes (only when explicitly enabled)
          if (customField.mowedStripes) {
            for (let yd = 0; yd < 100; yd += 5) {
              const x0 = sx(300 + yd * 20);
              const x1 = sx(300 + (yd + 5) * 20);
              if ((yd / 5) % 2 === 1) {
                ctx.fillStyle = customField.turfSecondary || '#29722f';
                ctx.fillRect(x0, sy(132), x1 - x0, sy(468) - sy(132));
              }
            }
          }

          // Endzones (Left: Away, Right: Home) + Team Wordmarks
          const ezTop = sy(132);
          const ezHeight = sy(468) - ezTop;
          const leftEzX = sx(100);
          const leftEzW = sx(300) - leftEzX;
          ctx.fillStyle = awayColors.endzoneColor;
          ctx.fillRect(leftEzX, ezTop, leftEzW, ezHeight);
          ctx.save();
          ctx.translate(leftEzX + leftEzW * 0.5, ezTop + ezHeight * 0.5);
          ctx.rotate(-Math.PI / 2);
          ctx.font = '900 26px Impact, "Arial Black", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText((gAwayTeam.city ? gAwayTeam.city.split(',')[0] : gAwayTeam.shortName).toUpperCase().slice(0, 14), 0, 0);
          ctx.restore();

          const rightEzX = sx(2300);
          const rightEzW = sx(2500) - rightEzX;
          ctx.fillStyle = homeColors.endzoneColor;
          ctx.fillRect(rightEzX, ezTop, rightEzW, ezHeight);
          ctx.save();
          ctx.translate(rightEzX + rightEzW * 0.5, ezTop + ezHeight * 0.5);
          ctx.rotate(Math.PI / 2);
          ctx.font = '900 26px Impact, "Arial Black", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText((gHomeTeam.mascot || gHomeTeam.endzoneText || gHomeTeam.shortName).toUpperCase().slice(0, 14), 0, 0);
          ctx.restore();

          // Sidelines & Yard lines
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx(100), sy(132), sx(2500) - sx(100), sy(468) - sy(132));
          for (let yd = 0; yd <= 100; yd += 10) {
            const lx = sx(300 + yd * 20);
            ctx.beginPath();
            ctx.moveTo(lx, sy(132));
            ctx.lineTo(lx, sy(468));
            ctx.stroke();
            const labelNum = yd <= 50 ? yd : 100 - yd;
            if (labelNum > 0) {
              ctx.fillStyle = 'rgba(255,255,255,0.8)';
              ctx.font = 'bold 12px monospace';
              ctx.textAlign = 'center';
              ctx.fillText(String(labelNum), lx, sy(160));
              ctx.fillText(String(labelNum), lx, sy(450));
            }
          }

          // College 25-yard Conference Emblems (College ONLY)
          if (confEmblemCanvas && confEmblemCanvas.width > 0) {
            const ew = (60 / camW) * w;
            const eh = (38 / camH) * h;
            ctx.save();
            ctx.globalAlpha = 0.92;
            ctx.drawImage(confEmblemCanvas, sx(800) - ew * 0.5, sy(210) - eh * 0.5, ew, eh);
            ctx.drawImage(confEmblemCanvas, sx(1800) - ew * 0.5, sy(390) - eh * 0.5, ew, eh);
            ctx.restore();
          }

          // 50-yard Midfield Logo (College/NFL) or HS Varsity Block Letters
          const mx = sx(1300);
          const my = sy(300);
          const logoBox = (104 / camW) * w;
          if (mfImg && mfImg.complete && mfImg.naturalWidth > 0 && mfImg.naturalHeight > 0) {
            const aspect = mfImg.naturalWidth / mfImg.naturalHeight;
            const dw = aspect >= 1 ? logoBox : logoBox * aspect;
            const dh = aspect >= 1 ? logoBox / aspect : logoBox;
            ctx.save();
            ctx.globalAlpha = 0.92;
            ctx.drawImage(mfImg, mx - dw * 0.5, my - dh * 0.5, dw, dh);
            ctx.restore();
          } else {
            const hsTag = (gHomeTeam.shortName || 'HS').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'HS';
            ctx.save();
            ctx.font = '900 28px Impact, "Arial Black", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 5;
            ctx.strokeStyle = homeColors.secondaryColor;
            ctx.strokeText(hsTag, mx, my);
            ctx.fillStyle = homeColors.primaryColor;
            ctx.fillText(hsTag, mx, my);
            ctx.restore();
          }

          // Line of Scrimmage (Blue) & 1st Down Line (Gold)
          ctx.strokeStyle = '#3B82F6';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(sx(scrimX), sy(132));
          ctx.lineTo(sx(scrimX), sy(468));
          ctx.stroke();

          const dirSign = remote?.possession === 'home' ? -1 : 1;
          const firstDownX = Math.max(300, Math.min(2300, scrimX + dirSign * distYards * 20));
          ctx.strokeStyle = '#E8C14B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(sx(firstDownX), sy(132));
          ctx.lineTo(sx(firstDownX), sy(468));
          ctx.stroke();

          // Render Players (Home: t=1, Away: t=0) with finite coord guards
          for (const pl of players) {
            if (!Number.isFinite(pl.x) || !Number.isFinite(pl.y)) continue;
            const px = sx(pl.x);
            const py = sy(pl.y);
            const teamObj = pl.t === 1 ? gHomeTeam : gAwayTeam;
            const kit = pl.t === 1 ? teamObj.uniforms.home : teamObj.uniforms.away;
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.fillRect(px - 8, py + 7, 16, 4);
            // Jersey
            ctx.fillStyle = kit.shirt;
            ctx.fillRect(px - 7, py - 6, 14, 12);
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px - 7, py - 6, 14, 12);
            // Helmet
            ctx.fillStyle = kit.helmet;
            ctx.fillRect(px - 5, py - 13, 10, 8);
            ctx.strokeRect(px - 5, py - 13, 10, 8);
            if (pl.h === 1) {
              ctx.strokeStyle = '#7F1D1D';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.ellipse(px, py + 8, 13, 6, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = '#EF4444';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(px, py + 8, 11, 5, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Render Football & shadow
          if (ball) {
            const bx = sx(ball.x);
            const by = sy(ball.y);
            const bz = Math.max(0, ball.z || 0) * 0.9;
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(bx, by + 5, 6, 3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#92400E';
            ctx.strokeStyle = '#FDE68A';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(bx, by - bz, 6, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
      raf = window.requestAnimationFrame(render);
    };
    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [customField.turfPrimary, customField.turfSecondary, isHome, isOnlineGuest, myTeam, oppTeam]);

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
    if (next) setSimPhaseMode(null);
    sendCommandToEngine({ type: 'RB_SET_SIDELINE_WATCH', enabled: next });
  };

  const handleToggleSimPhase = (mode: 'OFFENSE' | 'DEFENSE') => {
    const next = simPhaseMode === mode ? null : mode;
    setSimPhaseMode(next);
    if (next) setSidelineWatch(false);
    sendCommandToEngine({ type: 'RB_SIM_PHASE', mode: next || 'STOP' });
  };

  const handleChooseConversion = (points: 1 | 2) => {
    setConversionPrompt(null);
    sendCommandToEngine({ type: 'RB_CHOOSE_CONVERSION', points });
  };

  const handleChooseFourthDown = (choice: 'GO' | 'PUNT' | 'FG') => {
    setFourthDownPrompt(null);
    sendCommandToEngine({ type: 'RB_CHOOSE_4TH_DOWN', choice });
  };

  useEffect(() => {
    return () => {
      if (simFallbackTimerRef.current !== null) {
        window.clearTimeout(simFallbackTimerRef.current);
        simFallbackTimerRef.current = null;
      }
    };
  }, []);

  const handleSimRemaining = () => {
    setIsPaused(false);
    sendCommandToEngine({ type: 'RB_SIM_REMAINING' });
    if (simFallbackTimerRef.current !== null) {
      window.clearTimeout(simFallbackTimerRef.current);
    }
    simFallbackTimerRef.current = window.setTimeout(() => {
      simFallbackTimerRef.current = null;
      if (hasAutoRecordedRef.current) return;
      const cur = liveStateRef.current;
      const preMy = Math.round(latestScoresRef.current.my || (isHome ? cur.homeScore : cur.awayScore) || 0);
      const preOpp = Math.round(latestScoresRef.current.opp || (isHome ? cur.awayScore : cur.homeScore) || 0);
      const curQ = Math.max(1, Math.min(4, Number(cur.quarter) || 1));
      const curFrac = Math.min(1, Math.max(0.1, (Number(cur.clockSeconds) || 0) / 150));
      const qLeft = 4 - curQ + curFrac;
      const myOff = myTeam.offense ?? 6;
      const myDef = myTeam.defense ?? 6;
      const oppOff = oppTeam.offense ?? 6;
      const oppDef = oppTeam.defense ?? 6;
      let myS = preMy;
      let oppS = preOpp;
      const drivesEach = Math.max(2, Math.round(qLeft * 2.6));
      for (let i = 0; i < drivesEach; i++) {
        const myTd = Math.max(0.12, Math.min(0.42, 0.24 + (myOff - oppDef) * 0.025));
        const myFg = Math.max(0.1, Math.min(0.28, 0.19 + (myOff - oppDef) * 0.01));
        const r1 = Math.random();
        if (r1 < myTd) myS += Math.random() < 0.92 ? 7 : 6;
        else if (r1 < myTd + myFg) myS += 3;

        const oppTd = Math.max(0.12, Math.min(0.42, 0.24 + (oppOff - myDef) * 0.025));
        const oppFg = Math.max(0.1, Math.min(0.28, 0.19 + (oppOff - myDef) * 0.01));
        const r2 = Math.random();
        if (r2 < oppTd) oppS += Math.random() < 0.92 ? 7 : 6;
        else if (r2 < oppTd + oppFg) oppS += 3;
      }
      if (myS === oppS) {
        if (Math.random() < 0.5) myS += 3;
        else oppS += 3;
      }
      finalizeMatchResult(myS, oppS, snapshotRetroBowlSavedata(), {
        simRestOfGame: true,
        simFraction: Math.max(0.05, Math.min(1, qLeft / 4)),
        preSimMyScore: preMy,
        preSimOppScore: preOpp,
      });
    }, 450);
  };

  const handleResolvePenalty = (accept: boolean) => {
    setPenaltyFlag(null);
    sendCommandToEngine({ type: 'RB_RESOLVE_PENALTY', accept });
  };

  const handleSelectPlaybookOffense = (play: CustomOffensivePlay) => {
    if (playbook && onUpdatePlaybook) {
      onUpdatePlaybook({ ...playbook, activeOffenseId: play.id });
    }
    sendCommandToEngine({
      type: 'RB_SELECT_OFFENSIVE_PLAY',
      play: serializeOffensivePlayForEngine(play),
    });
    setShowPlaybookDrawer(false);
    setShowAudBar(false);
  };

  const handleClearPlaybookOffense = () => {
    if (playbook && onUpdatePlaybook) {
      onUpdatePlaybook({ ...playbook, activeOffenseId: '' });
    }
    sendCommandToEngine({
      type: 'RB_SELECT_OFFENSIVE_PLAY',
      play: null,
    });
    setShowPlaybookDrawer(false);
    setShowAudBar(false);
  };

  const handleSelectPlaybookDefense = (play: CustomDefensivePlay) => {
    if (playbook && onUpdatePlaybook) {
      onUpdatePlaybook({ ...playbook, activeDefenseId: play.id });
    }
    sendCommandToEngine({
      type: 'RB_SELECT_DEFENSIVE_PLAY',
      play: { ...play, pressCoverage: play.pressCbs },
    });
    setShowPlaybookDrawer(false);
    setShowAudBar(false);
  };

  const handleTriggerMotion = useCallback(() => {
    setMotionActive(true);
    sendCommandToEngine({ type: 'RB_TRIGGER_MOTION' });
  }, [sendCommandToEngine]);

  const finalizeMatchResult = useCallback(
    (
      myScore: number,
      oppScore: number,
      snap: RetroBowlSaveSnapshot,
      telemetry?: LiveMatchTelemetry
    ) => {
      if (hasAutoRecordedRef.current) return;
      hasAutoRecordedRef.current = true;
      const isFrozen = Boolean(frozenStatsRef.current || ejectedRef.current || benchedReasonRef.current);
      const effectiveTelemetry: LiveMatchTelemetry | undefined = isFrozen
        ? {
            ...(frozenStatsRef.current ?? latestStatsRef.current ?? {}),
            redRouteCompletions: telemetry?.redRouteCompletions ?? 0,
            redRouteInts: telemetry?.redRouteInts ?? 0,
            ejected: ejectedRef.current,
            benchedReason: benchedReasonRef.current,
            skipSyntheticFallback: true,
          }
        : telemetry;
      const isSimRest = Boolean(!isFrozen && effectiveTelemetry?.simRestOfGame);
      const hasTelemetry =
        isFrozen ||
        (!isSimRest &&
          effectiveTelemetry &&
          ((effectiveTelemetry.passAtt ?? 0) > 0 ||
            (effectiveTelemetry.rushAtt ?? 0) > 0 ||
            (effectiveTelemetry.receptions ?? 0) > 0 ||
            (effectiveTelemetry.tackles ?? 0) > 0 ||
            (effectiveTelemetry.blocks ?? 0) > 0 ||
            (effectiveTelemetry.fgAtt ?? 0) > 0 ||
            (effectiveTelemetry.xpAtt ?? 0) > 0 ||
            (effectiveTelemetry.punts ?? 0) > 0));
      const directStats = hasTelemetry
        ? buildStatLineFromTelemetry(effectiveTelemetry, isFrozen ? undefined : snap, position)
        : undefined;
      onRecordRef.current(
        Math.round(myScore),
        Math.round(oppScore),
        snap,
        directStats,
        effectiveTelemetry
      );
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

      if (data.type === 'RB_ENGINE_READY' || data.type === 'RB_MATCH_INITIALIZED') {
        setGameLoaded(true);
      } else if (data.type === 'RB_MOTION_STATUS') {
        const rawMot = data as unknown as { active?: boolean };
        if (rawMot.active) {
          setMotionActive(true);
          setMotionToast('MOTION IN PROGRESS — WAIT 1S TO SET BEFORE SNAP');
        }
        setBufferState((prev) => (prev && prev.label === 'SPECIAL TEAMS' ? null : prev));
        setPhaseSummary((prev) =>
          prev && /KICKOFF|PUNT|FIELD GOAL|FG /i.test(prev) ? null : prev
        );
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
      } else if (data.type === 'RB_SIM_PHASE_STATUS') {
        const rawSim = data as unknown as { mode?: 'OFFENSE' | 'DEFENSE' | null; ejected?: boolean };
        setSimPhaseMode(rawSim.mode === 'OFFENSE' || rawSim.mode === 'DEFENSE' ? rawSim.mode : null);
        if (rawSim.ejected && !ejectedRef.current) {
          ejectedRef.current = true;
          if (!frozenStatsRef.current && latestStatsRef.current) {
            frozenStatsRef.current = { ...latestStatsRef.current };
          }
          setIsEjected(true);
          setSidelineWatch(true);
          setSimPhaseMode(null);
        }
      } else if (data.type === 'RB_BADGE_TRIGGERED') {
        const raw = data as unknown as { badgeId?: string; label?: string; detail?: string };
        setActiveBadgePopup({
          badgeId: raw.badgeId || 'BADGE',
          label: raw.label || 'PLAYER BADGE',
          detail: raw.detail || 'ACTIVATED!',
        });
      } else if (data.type === 'RB_PENALTY_FLAG') {
        const rawPen = data as unknown as {
          penaltyName?: string;
          foulSide?: 'OFFENSE' | 'DEFENSE';
          yards?: number;
          automaticFirstDown?: boolean;
          description?: string;
          canDecline?: boolean;
          userCommitted?: boolean;
          isPreSnap?: boolean;
        };
        setPenaltyFlag({
          penaltyName: rawPen.penaltyName || 'PENALTY',
          foulSide: rawPen.foulSide === 'DEFENSE' ? 'DEFENSE' : 'OFFENSE',
          yards: typeof rawPen.yards === 'number' ? rawPen.yards : 5,
          automaticFirstDown: Boolean(rawPen.automaticFirstDown),
          description: rawPen.description || 'INFRACTION CALLED ON THE PLAY',
          canDecline: Boolean(rawPen.canDecline),
          userCommitted: Boolean(rawPen.userCommitted),
          isPreSnap: Boolean(rawPen.isPreSnap),
        });
      } else if (data.type === 'RB_FUMBLE_RETURN') {
        const rawFR = data as unknown as { isUserTeam?: boolean };
        retroAudio.playFumbleScoop();
        setFumbleBanner(
          rawFR.isUserTeam ? 'FUMBLE RECOVERED — RUN IT BACK!' : 'DEFENSE SCOOP & RUN!'
        );
        window.setTimeout(() => setFumbleBanner(null), 2800);
      } else if (data.type === 'RB_DEFENSE_ADAPTED') {
        const rawAd = data as unknown as { level?: number; playName?: string };
        const lvl = typeof rawAd.level === 'number' ? rawAd.level : 1;
        setDefenseAdaptedLevel(lvl);
        setDefenseAdaptedNotice({
          level: lvl,
          playName: rawAd.playName || 'CUSTOM PLAY',
        });
      } else if (data.type === 'RB_CONVERSION_PROMPT') {
        if (practiceMode > 0) return;
        const rawConv = data as unknown as {
          awayScore?: number;
          homeScore?: number;
          autoCpuPoints?: 1 | 2;
        };
        setConversionPrompt({
          awayScore: typeof rawConv.awayScore === 'number' ? Math.round(rawConv.awayScore) : liveState.awayScore,
          homeScore: typeof rawConv.homeScore === 'number' ? Math.round(rawConv.homeScore) : liveState.homeScore,
          autoCpuPoints: rawConv.autoCpuPoints === 1 || rawConv.autoCpuPoints === 2 ? rawConv.autoCpuPoints : undefined,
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
          autoCpuChoice?: 'GO' | 'PUNT' | 'FG';
        };
        setFourthDownPrompt({
          down: typeof raw4.down === 'number' ? Math.max(1, Math.min(4, Math.round(raw4.down))) : 4,
          yardsToGo: typeof raw4.yardsToGo === 'number' ? Math.max(1, Math.round(raw4.yardsToGo)) : 10,
          scrimmage: typeof raw4.scrimmage === 'number' ? Math.round(raw4.scrimmage) : 0,
          fgDist: typeof raw4.fgDist === 'number' ? Math.round(raw4.fgDist) : 45,
          inFgRange: Boolean(raw4.inFgRange),
          isLateHalfFg: Boolean(raw4.isLateHalfFg),
          playBothSides: Boolean(raw4.playBothSides),
          autoCpuChoice:
            raw4.autoCpuChoice === 'GO' || raw4.autoCpuChoice === 'PUNT' || raw4.autoCpuChoice === 'FG'
              ? raw4.autoCpuChoice
              : undefined,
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
          clutchBonus?: number;
        };
        setPracticeCompleteInfo({
          sequence: typeof rawDone.sequence === 'string' ? rawDone.sequence : practiceSequence || 'ALL',
          xpEarned: typeof rawDone.xpEarned === 'number' ? Math.round(rawDone.xpEarned) : 55,
          condGain: typeof rawDone.condGain === 'number' ? Math.round(rawDone.condGain) : 4,
          clutchBonus: typeof rawDone.clutchBonus === 'number' ? Math.round(rawDone.clutchBonus) : undefined,
        });
      } else if (data.type === 'RB_PRACTICE_FAILED') {
        const rawFail = data as unknown as {
          sequence?: string;
          reason?: string;
        };
        setPracticeFailedInfo({
          sequence: typeof rawFail.sequence === 'string' ? rawFail.sequence : practiceSequence || 'TWO_MIN',
          reason: typeof rawFail.reason === 'string' && rawFail.reason ? rawFail.reason : 'DRIVE STOPPED!',
        });
      } else if (data.type === 'RB_LIVE_STATE') {
        lastEngineHeartbeatRef.current = Date.now();
        setGameLoaded(true);
        const nextAway = typeof data.awayScore === 'number' ? Math.round(data.awayScore) : 0;
        const nextHome = typeof data.homeScore === 'number' ? Math.round(data.homeScore) : 0;
        const myLiveScore = isHome ? nextHome : nextAway;
        const oppLiveScore = isHome ? nextAway : nextHome;
        latestScoresRef.current = { my: myLiveScore, opp: oppLiveScore };
        const scoreKey = `${myLiveScore}-${oppLiveScore}`;
        const buildResumeSnapFromData = (): ResumeLiveMatchState => {
          const cur = liveStateRef.current;
          return {
            awayScore: nextAway,
            homeScore: nextHome,
            quarter: typeof data.quarter === 'number' ? Math.round(data.quarter) : cur.quarter,
            clockSeconds: typeof data.clockSeconds === 'number' ? Math.max(0, Math.round(data.clockSeconds)) : cur.clockSeconds,
            down: typeof data.down === 'number' ? Math.max(1, Math.min(4, Math.round(data.down))) : cur.down,
            yardsToGo: typeof data.yardsToGo === 'number' ? Math.max(1, Math.round(data.yardsToGo)) : cur.yardsToGo,
            scrimmage: typeof data.scrimmage === 'number' ? Math.max(-49, Math.min(49, Math.round(data.scrimmage))) : cur.scrimmage,
            possession: data.possession === 'home' ? 'home' : 'away',
            driveDir: data.driveDir === 1 ? 1 : -1,
            timeoutsLeft: typeof data.timeoutsLeft === 'number' ? Math.max(0, Math.round(data.timeoutsLeft)) : cur.timeoutsLeft,
            audiblesLeft: typeof data.audiblesLeft === 'number' ? Math.max(0, Math.round(data.audiblesLeft)) : cur.audiblesLeft,
            kicking: typeof data.kicking === 'number' ? Math.round(data.kicking) : cur.kicking,
            playerStats: { ...(latestStatsRef.current ?? cur.playerStats) } as unknown as Record<string, number>,
          };
        };
        const livePlayKey = `${data.quarter ?? ''}_${data.down ?? ''}_${data.yardsToGo ?? ''}_${data.scrimmage ?? ''}_${data.possession ?? ''}`;
        if (scoreKey !== lastReportedScoreRef.current) {
          lastReportedScoreRef.current = scoreKey;
          onLiveScoreChangeRef.current?.(myLiveScore, oppLiveScore);
          if (onLiveSnapshotSaveRef.current && !hasAutoRecordedRef.current) {
            lastSavedPlayKeyRef.current = livePlayKey;
            onLiveSnapshotSaveRef.current(
              snapshotRetroBowlSavedata(),
              myLiveScore,
              oppLiveScore,
              buildResumeSnapFromData()
            );
          }
        } else if (
          onLiveSnapshotSaveRef.current &&
          !hasAutoRecordedRef.current &&
          livePlayKey !== lastSavedPlayKeyRef.current &&
          Number(data.down) >= 1 &&
          Number(data.down) <= 4
        ) {
          lastSavedPlayKeyRef.current = livePlayKey;
          onLiveSnapshotSaveRef.current(
            snapshotRetroBowlSavedata(),
            myLiveScore,
            oppLiveScore,
            buildResumeSnapFromData()
          );
        }
        const rawOnline = data as unknown as {
          ballState?: OnlineMatchBallState | null;
          playerPositions?: OnlineMatchPlayerNode[] | null;
          playOutcome?: string;
          defenseAdapted?: number;
          stadiumPulse?: number;
          redRouteCompletions?: number;
          redRouteInts?: number;
        };
        if (typeof rawOnline.defenseAdapted === 'number') {
          setDefenseAdaptedLevel((prev) =>
            prev === rawOnline.defenseAdapted ? prev : (rawOnline.defenseAdapted as number)
          );
        }
        if (typeof rawOnline.stadiumPulse === 'number' && rawOnline.stadiumPulse > 0) {
          setLiveStadiumPulse((prev) =>
            prev === rawOnline.stadiumPulse ? prev : (rawOnline.stadiumPulse as number)
          );
        }
        if (typeof rawOnline.redRouteCompletions === 'number') {
          liveTelemetryRef.current.redRouteCompletions = Math.max(
            liveTelemetryRef.current.redRouteCompletions,
            Math.round(rawOnline.redRouteCompletions)
          );
        }
        if (typeof rawOnline.redRouteInts === 'number') {
          liveTelemetryRef.current.redRouteInts = Math.max(
            liveTelemetryRef.current.redRouteInts,
            Math.round(rawOnline.redRouteInts)
          );
        }
        if (
          onlineMpRef.current?.role === 'HOST' &&
          onlineMpRef.current.onEmitHostState &&
          (rawOnline.ballState || Array.isArray(rawOnline.playerPositions))
        ) {
          onlineMpRef.current.onEmitHostState({
            quarter: typeof data.quarter === 'number' ? Math.round(data.quarter) : 1,
            clock: typeof data.clockSeconds === 'number' ? Math.max(0, Math.round(data.clockSeconds)) : 150,
            homeScore: nextHome,
            awayScore: nextAway,
            possession: data.possession === 'home' ? 'home' : 'away',
            down: typeof data.down === 'number' ? Math.max(1, Math.min(4, Math.round(data.down))) : 1,
            distance: typeof data.yardsToGo === 'number' ? Math.max(1, Math.round(data.yardsToGo)) : 10,
            yardLine: typeof data.scrimmage === 'number' ? Math.round(data.scrimmage) : 0,
            ballState: rawOnline.ballState ?? null,
            playerPositions: Array.isArray(rawOnline.playerPositions) ? rawOnline.playerPositions : [],
            playOutcome: typeof rawOnline.playOutcome === 'string' ? rawOnline.playOutcome : '',
          });
        }
        const rawStats = data.playerStats;
        const liveDown = typeof data.down === 'number' ? Math.round(data.down) : 1;
        const liveKicking = typeof data.kicking === 'number' ? data.kicking : 0;
        if (liveKicking === 0 && liveDown >= 1 && liveDown <= 4 && data.isLivePlay) {
          setBufferState((prev) => (prev && prev.label === 'SPECIAL TEAMS' ? null : prev));
          setPhaseSummary((prev) =>
            prev && /KICKOFF|PUNT|FIELD GOAL|FG /i.test(prev) ? null : prev
          );
        }
        setLiveState((prev) => {
          const nextQ = typeof data.quarter === 'number' ? Math.round(data.quarter) : prev.quarter;
          const nextMyScore = isHome ? nextHome : nextAway;
          const nextOppScore = isHome ? nextAway : nextHome;
          const incomingStats: LiveEngineState['playerStats'] = rawStats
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
            : prev.playerStats;

          // Keep live ref updated while player is actively playing (never overwrite frozen stats!)
          if (!frozenStatsRef.current) {
            latestStatsRef.current = incomingStats;
          }

          // Mid-game backup pulling (Player career mode starters only, non-practice, not garbage time launch)
          const isPlayerStarter =
            careerMode !== 'COACH' &&
            !isCpuVsCpu &&
            !isOnlineGuest &&
            practiceMode === 0 &&
            !initialSidelineWatch &&
            title !== 'Q4 GARBAGE TIME' &&
            !ejectedRef.current &&
            !benchedReasonRef.current &&
            !sidelineWatch;
          if (isPlayerStarter) {
            const poorPerfBench =
              (position === 'QB' && incomingStats.ints >= 3 && nextQ >= 2) ||
              (position === 'QB' && incomingStats.ints >= 2 && nextQ >= 2 && nextMyScore <= nextOppScore - 17) ||
              (nextQ >= 3 && nextMyScore <= nextOppScore - 28 && (incomingStats.passAtt + incomingStats.rushAtt + incomingStats.receptions) >= 4);
            const blowoutBench = nextQ >= 4 && Math.abs(nextMyScore - nextOppScore) >= 24;
            if (poorPerfBench || blowoutBench) {
              const reason: 'PERFORMANCE' | 'BLOWOUT' = poorPerfBench ? 'PERFORMANCE' : 'BLOWOUT';
              benchedReasonRef.current = reason;
              frozenStatsRef.current = { ...incomingStats };
              setBenchedReason(reason);
              setSidelineWatch(true);
              setSimPhaseMode(null);
              sendCommandToEngine({ type: 'RB_SET_SIDELINE_WATCH', enabled: true });
              setChirpBanner({
                text:
                  reason === 'PERFORMANCE'
                    ? 'BENCHED FOR BACKUP · POOR PERFORMANCE'
                    : 'PULLED FOR BACKUP · BLOWOUT',
                spicy: reason === 'PERFORMANCE',
                tone: reason === 'PERFORMANCE' ? 'WARN' : 'NEUTRAL',
                sub: 'STATS FROZEN — NO FURTHER STATS COUNTED FROM THE SIDELINE.',
              });
              window.setTimeout(() => setChirpBanner(null), 5000);
            }
          }

          const nextClock = typeof data.clockSeconds === 'number' ? Math.round(data.clockSeconds) : prev.clockSeconds;
          const nextDown = typeof data.down === 'number' ? Math.round(data.down) : prev.down;
          const nextYtg = typeof data.yardsToGo === 'number' ? Math.round(data.yardsToGo) : prev.yardsToGo;
          const nextScrim = typeof data.scrimmage === 'number' ? Math.round(data.scrimmage) : prev.scrimmage;
          const nextPoss: 'home' | 'away' = data.possession === 'home' ? 'home' : 'away';
          const nextHuman: 'home' | 'away' = data.humanTeam === 'home' ? 'home' : 'away';
          const nextDir: 1 | -1 = data.driveDir === 1 ? 1 : -1;
          const nextTo = typeof data.timeoutsLeft === 'number' ? Math.max(0, Math.round(data.timeoutsLeft)) : prev.timeoutsLeft;
          const nextAud = typeof data.audiblesLeft === 'number' ? Math.max(0, Math.round(data.audiblesLeft)) : prev.audiblesLeft;
          const nextLivePlay = Boolean(data.isLivePlay);
          const nextPreLock = Boolean(data.isPreSnapLock);
          const nextBufSec = typeof data.bufferSeconds === 'number' ? Math.round(data.bufferSeconds) : 0;
          const nextBufLabel = typeof data.bufferLabel === 'string' ? data.bufferLabel : '';
          const nextKick = typeof data.kicking === 'number' ? data.kicking : 0;
          const nextCov = typeof data.defensiveCover === 'number' ? data.defensiveCover : prev.defensiveCover;
          const nextActivePos =
            typeof data.activePlayerPos === 'string' && data.activePlayerPos
              ? data.activePlayerPos
              : prev.activePlayerPos;
          const nextStats = frozenStatsRef.current ?? incomingStats;

          // Avoid wasted full React re-renders when nothing displayed actually changed
          if (
            prev.awayScore === nextAway &&
            prev.homeScore === nextHome &&
            prev.quarter === nextQ &&
            prev.clockSeconds === nextClock &&
            prev.down === nextDown &&
            prev.yardsToGo === nextYtg &&
            prev.scrimmage === nextScrim &&
            prev.possession === nextPoss &&
            prev.humanTeam === nextHuman &&
            prev.driveDir === nextDir &&
            prev.timeoutsLeft === nextTo &&
            prev.audiblesLeft === nextAud &&
            prev.isLivePlay === nextLivePlay &&
            prev.isPreSnapLock === nextPreLock &&
            prev.bufferSeconds === nextBufSec &&
            prev.bufferLabel === nextBufLabel &&
            prev.kicking === nextKick &&
            prev.defensiveCover === nextCov &&
            prev.activePlayerPos === nextActivePos &&
            prev.playerStats.passAtt === nextStats.passAtt &&
            prev.playerStats.passComp === nextStats.passComp &&
            prev.playerStats.passYds === nextStats.passYds &&
            prev.playerStats.passTd === nextStats.passTd &&
            prev.playerStats.rushAtt === nextStats.rushAtt &&
            prev.playerStats.rushYds === nextStats.rushYds &&
            prev.playerStats.rushTd === nextStats.rushTd &&
            prev.playerStats.receptions === nextStats.receptions &&
            prev.playerStats.recYds === nextStats.recYds &&
            prev.playerStats.recTd === nextStats.recTd &&
            prev.playerStats.ints === nextStats.ints &&
            prev.playerStats.tackles === nextStats.tackles &&
            prev.playerStats.sacks === nextStats.sacks &&
            prev.playerStats.defInts === nextStats.defInts &&
            prev.playerStats.fgMade === nextStats.fgMade &&
            prev.playerStats.fgAtt === nextStats.fgAtt &&
            prev.playerStats.xpMade === nextStats.xpMade &&
            prev.playerStats.xpAtt === nextStats.xpAtt &&
            prev.playerStats.punts === nextStats.punts &&
            prev.playerStats.retYds === nextStats.retYds
          ) {
            return prev;
          }

          return {
            awayScore: nextAway,
            homeScore: nextHome,
            quarter: nextQ,
            clockSeconds: nextClock,
            down: nextDown,
            yardsToGo: nextYtg,
            scrimmage: nextScrim,
            possession: nextPoss,
            humanTeam: nextHuman,
            driveDir: nextDir,
            timeoutsLeft: nextTo,
            audiblesLeft: nextAud,
            isLivePlay: nextLivePlay,
            isPreSnapLock: nextPreLock,
            bufferSeconds: nextBufSec,
            bufferLabel: nextBufLabel,
            kicking: nextKick,
            defensiveCover: nextCov,
            activePlayerPos: nextActivePos,
            // Freeze displayed live stats immediately once ejected or pulled for backup
            playerStats: nextStats,
          };
        });
      } else if (data.type === 'RB_DECREE_TRIGGERED' && typeof (data as { label?: unknown }).label === 'string') {
        const lbl = String((data as { label?: string }).label || 'COMMISSIONER DECREE ACTIVE');
        setChirpBanner({
          text: lbl,
          spicy: false,
          tone: 'BOOST',
          sub: 'ENFORCED BY LEAGUE OFFICE',
        });
        window.setTimeout(() => setChirpBanner(null), 2800);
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
        const rawSimMeta = data as unknown as {
          simRestOfGame?: boolean;
          simFraction?: number;
          preSimMyScore?: number;
          preSimOppScore?: number;
        };
        const mergedTelemetry: LiveMatchTelemetry = {
          ...(latestStatsRef.current ?? liveStateRef.current.playerStats),
          redRouteCompletions: liveTelemetryRef.current.redRouteCompletions,
          redRouteInts: liveTelemetryRef.current.redRouteInts,
          ...(data.telemetry ?? {}),
          ...(rawSimMeta.simRestOfGame
            ? {
                simRestOfGame: true,
                simFraction:
                  typeof rawSimMeta.simFraction === 'number'
                    ? rawSimMeta.simFraction
                    : undefined,
                preSimMyScore:
                  typeof rawSimMeta.preSimMyScore === 'number'
                    ? rawSimMeta.preSimMyScore
                    : undefined,
                preSimOppScore:
                  typeof rawSimMeta.preSimOppScore === 'number'
                    ? rawSimMeta.preSimOppScore
                    : undefined,
              }
            : {}),
        };
        finalizeMatchResult(data.myScore, data.oppScore, mergedSnap, mergedTelemetry);
      } else if (data.type === 'RB_SAVEDATA_UPDATED') {
        checkAndAutoRecord();
      }
    };

    window.addEventListener('message', onMessage);
    const poll = window.setInterval(checkAndAutoRecord, 900);
    const persistSnapshot = () => {
      if (hasAutoRecordedRef.current || !onLiveSnapshotSaveRef.current) return;
      const cur = liveStateRef.current;
      onLiveSnapshotSaveRef.current(
        snapshotRetroBowlSavedata(),
        latestScoresRef.current.my,
        latestScoresRef.current.opp,
        {
          awayScore: cur.awayScore,
          homeScore: cur.homeScore,
          quarter: cur.quarter,
          clockSeconds: cur.clockSeconds,
          down: cur.down,
          yardsToGo: cur.yardsToGo,
          scrimmage: cur.scrimmage,
          possession: cur.possession,
          driveDir: cur.driveDir,
          timeoutsLeft: cur.timeoutsLeft,
          audiblesLeft: cur.audiblesLeft,
          kicking: cur.kicking,
          playerStats: { ...(latestStatsRef.current ?? cur.playerStats) } as unknown as Record<string, number>,
        }
      );
    };
    const saveTimer = window.setInterval(persistSnapshot, 4000);
    window.addEventListener('pagehide', persistSnapshot);
    window.addEventListener('beforeunload', persistSnapshot);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(poll);
      window.clearInterval(saveTimer);
      window.removeEventListener('pagehide', persistSnapshot);
      window.removeEventListener('beforeunload', persistSnapshot);
    };
  }, [
    careerMode,
    checkAndAutoRecord,
    finalizeMatchResult,
    initialSidelineWatch,
    isCpuVsCpu,
    isHome,
    isOnlineGuest,
    position,
    practiceMode,
    replaysMode,
    sendCommandToEngine,
    sidelineWatch,
    title,
  ]);

  const awayTeam = isHome ? oppTeam : myTeam;
  const homeTeam = isHome ? myTeam : oppTeam;
  const scrimYards = Math.round(liveState.scrimmage || 0);
  const ballOnLabel =
    scrimYards === 0
      ? '50 YD'
      : scrimYards > 0
        ? `OPP ${Math.max(1, 50 - scrimYards)}`
        : `OWN ${Math.max(1, 50 + scrimYards)}`;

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
    playClockSeconds: playClockSeconds > 0 ? livePlayClock : 0,
    playClockEnabled: playClockSeconds > 0,
    down: liveState.down === 99 ? 1 : Math.min(4, Math.max(1, liveState.down)),
    yardsToGo: Math.round(liveState.yardsToGo),
    ballOnLabel,
    possession: liveState.possession,
    era,
    week,
    isPlayoff,
    playoffRoundName,
    timeslot,
  };

  const activeCoverage = COVERAGE_OPTIONS[coverageIdx] ?? COVERAGE_OPTIONS[0];
  const s = liveState.playerStats;
  const isCoachCareer = careerMode === 'COACH';
  const onDefenseNow = playBothSides && liveState.possession !== liveState.humanTeam;
  const displayCtrlPos = liveState.activePlayerPos || position;
  const hudPos = playBothSides
    ? displayCtrlPos || (onDefenseNow ? 'DL' : 'QB')
    : position;
  const hudIsDef = ['DL', 'LB', 'DB', 'CB', 'S', 'DEF'].includes(hudPos);
  const showSwitchControl =
    !isCpuVsCpu &&
    (practiceMode === 0 || practiceMode === 4) &&
    (playBothSides || isDefensePos || onDefenseNow || liveState.isLivePlay);
  const possessingShortName =
    liveState.possession === 'home' ? homeTeam.shortName : awayTeam.shortName;

  const effectiveLighting = useMemo(() => {
    if (lightMode !== 'AUTO') return lightMode;
    const wLow = (weatherLabel || '').toLowerCase();
    if (isPlayoff || wLow.includes('night') || eraLabel.includes('HS')) return 'NIGHT';
    if (wLow.includes('rain') || wLow.includes('storm') || wLow.includes('fog')) return 'DUSK';
    return 'DAY';
  }, [lightMode, weatherLabel, isPlayoff, eraLabel]);

  useEffect(() => {
    if (gameLoaded && !hornPlayedRef.current && practiceMode === 0 && effectiveLighting === 'NIGHT') {
      hornPlayedRef.current = true;
      retroAudio.playStadiumHorn();
    }
  }, [gameLoaded, practiceMode, effectiveLighting]);

  const fireInGameChirp = (rawText: string) => {
    const text = rawText.trim().slice(0, 72);
    if (!text) return;
    if (isEjected) {
      setChirpOpen(false);
      return;
    }
    const evalRes = evaluateTrashTalk(text, {
      era: era ?? 'NFL',
      priorStrikes: chirpStrikes,
      priorChirps: chirpCount,
      context: 'IN_GAME',
    });
    setChirpCount((c) => c + 1);
    setChirpStrikes(evalRes.newStrikes);
    if (evalRes.ejected && !ejectedRef.current) {
      ejectedRef.current = true;
      if (!frozenStatsRef.current) {
        frozenStatsRef.current = { ...(latestStatsRef.current ?? liveState.playerStats) };
      }
      setIsEjected(true);
      setSidelineWatch(true);
      setSimPhaseMode(null);
    }

    if (evalRes.effect !== 'NONE') {
      sendCommandToEngine({
        type: 'RB_TRASH_TALK_EFFECT',
        effect: evalRes.effect,
        yards: evalRes.penaltyYards,
        penaltyName: evalRes.headline,
        description: evalRes.subtext,
      });
    }

    onTrashTalkConsequence?.({
      fineAmount: evalRes.fineAmount,
      moraleDelta: evalRes.moraleDelta,
      coachDelta: evalRes.coachDelta,
      fansDelta: evalRes.fansDelta,
      teamBondDelta: evalRes.teamBondDelta,
      hypeDelta: evalRes.hypeDelta,
      ejected: evalRes.ejected,
      tier: evalRes.tier,
      quote: text,
    });

    const isBad = evalRes.effect === 'FLAG_15' || evalRes.effect === 'EJECT';
    retroAudio.playTrashTalk(isBad || evalRes.tier === 'COMPETITIVE');
    setChirpBanner({
      text: `${evalRes.headline} · "${text.toUpperCase()}"`,
      spicy: isBad || evalRes.tier === 'COMPETITIVE',
      tone:
        evalRes.effect === 'EJECT'
          ? 'EJECT'
          : evalRes.effect === 'FLAG_15'
            ? 'WARN'
            : evalRes.effect === 'BOOST'
              ? 'BOOST'
              : evalRes.effect === 'CHEER'
                ? 'CHEER'
                : 'NEUTRAL',
      sub: evalRes.subtext,
    });
    setChirpDraft('');
    setChirpOpen(false);
    window.setTimeout(() => setChirpBanner(null), evalRes.ejected ? 5200 : 3800);
    try {
      iframeRef.current?.focus();
      iframeRef.current?.contentWindow?.focus();
    } catch {
      // ignore focus restrictions
    }
  };

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#070B14] flex flex-col select-none">
      {/* Unobstructed Full-Bleed Stadium Field Stage with Floating Stands Overlay */}
      <div
        className="flex-1 min-h-0 relative w-full bg-[#090D16] overflow-hidden"
        onMouseDown={() => {
          try {
            iframeRef.current?.focus();
            iframeRef.current?.contentWindow?.focus();
          } catch {
            // Ignore focus restriction
          }
        }}
      >
        {/* Atmospheric Stadium Lighting Layer (pointer-events-none so gameplay stays 100% responsive) */}
        <div
          className="absolute inset-0 z-10 pointer-events-none transition-all duration-700"
          style={
            effectiveLighting === 'NIGHT'
              ? {
                  background:
                    'radial-gradient(ellipse at 12% 0%, rgba(255,244,210,0.20) 0%, rgba(255,244,210,0) 46%), radial-gradient(ellipse at 88% 0%, rgba(255,244,210,0.20) 0%, rgba(255,244,210,0) 46%), radial-gradient(ellipse at 50% 52%, rgba(0,0,0,0) 48%, rgba(3,7,20,0.46) 100%)',
                }
              : effectiveLighting === 'DUSK'
                ? {
                    background:
                      'linear-gradient(180deg, rgba(251,146,60,0.22) 0%, rgba(124,45,18,0.08) 38%, rgba(15,23,42,0.26) 100%)',
                  }
                : {
                    background:
                      'radial-gradient(ellipse at 50% -10%, rgba(254,249,195,0.16) 0%, rgba(254,249,195,0) 58%)',
                  }
          }
        />

        {/* Floating In-Game Trash Talk / Fumble Return Callout Banners */}
        {fumbleBanner && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 bg-[#7F1D1D]/95 border-2 border-[#FDE047] text-[#FDE047] text-xs sm:text-sm font-bold tracking-wider shadow-[0_4px_0_#000] pointer-events-none animate-bounce">
            {fumbleBanner}
          </div>
        )}
        {chirpBanner && (
          <div
            className={`absolute top-14 left-1/2 -translate-x-1/2 z-40 px-4 py-2 border-2 shadow-[0_4px_0_#000] pointer-events-none text-center max-w-[90vw] ${
              chirpBanner.tone === 'EJECT'
                ? 'bg-[#450A0A]/95 border-[#EF4444] text-white'
                : chirpBanner.tone === 'WARN'
                  ? 'bg-[#7F1D1D]/95 border-[#FDE047] text-white'
                  : chirpBanner.tone === 'BOOST'
                    ? 'bg-[#14532D]/95 border-[#4ADE80] text-white'
                    : chirpBanner.spicy
                      ? 'bg-[#7C2D12]/95 border-[#FDE047] text-white'
                      : 'bg-[#062B66]/95 border-[#7CE8A8] text-white'
            }`}
          >
            <div className="text-[11px] sm:text-xs font-bold tracking-wide">{chirpBanner.text}</div>
            {chirpBanner.sub && (
              <div className="text-[8px] text-[#FDE047] mt-0.5 tracking-wider">{chirpBanner.sub}</div>
            )}
          </div>
        )}

        {/* Quick In-Game Trash Talk Composer */}
        {chirpOpen && practiceMode === 0 && (
          <div className="absolute top-10 right-3 z-40 w-[300px] sm:w-[340px] bg-[#1E0A0E]/95 border-2 border-[#EF4444] p-2.5 shadow-[0_4px_0_#000] space-y-2 pointer-events-auto">
            <div className="flex items-center justify-between">
              <span className="text-[9px] text-[#FDE047] tracking-wider">
                {isEjected ? 'EJECTED · SIDELINE ONLY' : `SIDELINE MIC${chirpStrikes > 0 ? ` · ${chirpStrikes}/3 STRIKES` : ''}`}
              </span>
              <button
                type="button"
                onClick={() => setChirpOpen(false)}
                className="text-[9px] text-white/75 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="text-[7px] text-white/65">
              Hype = Team Boost · Banter = Crowd Energy · Abuse/Threats = Flag, Fine or Ejection
            </div>
            <div className="flex flex-wrap gap-1">
              {[
                { label: 'WE GOT THIS!', good: true },
                { label: 'GOOD WORK!', good: true },
                { label: 'TOO SMALL!', good: false },
                { label: 'LIGHT WORK!', good: false },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={isEjected}
                  onClick={() => fireInGameChirp(chip.label)}
                  className={`px-2 py-1 border border-white/40 text-[8px] text-white cursor-pointer disabled:opacity-40 ${
                    chip.good ? 'bg-[#14532D] hover:bg-[#16A34A]' : 'bg-[#45141C] hover:bg-[#DC2626]'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                maxLength={72}
                value={chirpDraft}
                onChange={(e) => setChirpDraft(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter' && chirpDraft.trim()) fireInGameChirp(chirpDraft);
                }}
                placeholder="Say whatever you want..."
                className="flex-1 min-w-0 px-2 py-1 bg-black/70 border border-white/50 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
              />
              <button
                type="button"
                disabled={!chirpDraft.trim()}
                onClick={() => fireInGameChirp(chirpDraft)}
                className="px-2.5 py-1 bg-[#DC2626] border border-white text-[9px] text-white cursor-pointer disabled:opacity-40"
              >
                SAY
              </button>
            </div>
          </div>
        )}

        {/* Clean Floating Retro Bowl Stands HUD (Top-Left Player/Team Statline + Top-Right Controls) */}
        <div className="absolute top-1.5 inset-x-2.5 sm:inset-x-4 z-30 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 bg-[#040812]/72 border border-white/25 px-2.5 py-1 shadow-[0_2px_0_rgba(0,0,0,0.85)] min-w-0">
            <MoraleFace morale={85} size={18} />
            <div className="flex items-center gap-2 min-w-0 text-[10px] sm:text-[11px] tabular-nums">
              <span className="text-white rb-shadow truncate max-w-[140px]">
                {practiceMode > 0 && practiceMode !== 4
                  ? `${
                      (practiceStatus?.drillMode || practiceMode) === 3
                        ? 'PASSING'
                        : (practiceStatus?.drillMode || practiceMode) === 2
                          ? 'RUSHING'
                          : 'KICKING'
                    }`
                  : practiceMode === 4
                    ? '2-MIN DRILL'
                    : isCpuVsCpu
                      ? `${possessingShortName} CPU`
                      : isCoachCareer
                        ? `HC ${playerName.split(' ').pop()?.toUpperCase() || myTeam.shortName}`
                        : `${playerName.toUpperCase()}`}
              </span>
              {practiceMode > 0 && practiceMode !== 4 ? (
                <span className="text-[#4ADE80] rb-shadow">
                  REP {practiceStatus?.rep ?? 1} · HITS {practiceStatus?.successCount ?? 0}
                </span>
              ) : (
                showStatsHud && (
                  <span className="text-[#E8C14B] rb-shadow truncate">
                    {(isCpuVsCpu || isCoachCareer || (playBothSides && !['K', 'P', 'KR', 'PR'].includes(hudPos))) ? (
                      (!isCpuVsCpu && (onDefenseNow || hudIsDef)) ? (
                        <>{Math.round(s.tackles)} TCK {Math.round(s.sacks)} SCK {Math.round(s.defInts || s.ints)} INT</>
                      ) : (
                        <>{Math.round(s.passComp)}/{Math.round(s.passAtt)} {Math.round(s.passYds)} PYD {Math.round(s.rushYds)} RYD {Math.round(s.passTd + s.rushTd)} TD</>
                      )
                    ) : (
                      <>
                        {hudPos === 'QB' && (
                          <>
                            {Math.round(s.passComp)}/{Math.round(s.passAtt)} {Math.round(s.passYds)} YDS {Math.round(s.passTd)} TD {Math.round(s.ints)} INT
                          </>
                        )}
                        {hudPos === 'RB' && (
                          <>
                            {Math.round(s.rushAtt)} CAR {Math.round(s.rushYds)} YDS {Math.round(s.rushTd + s.recTd || s.tds)} TD
                          </>
                        )}
                        {(hudPos === 'WR' || hudPos === 'TE') && (
                          <>{Math.round(s.receptions)}/{Math.round(s.targets)} {Math.round(s.recYds)} YDS {Math.round(s.recTd || s.tds)} TD</>
                        )}
                        {hudPos === 'OL' && (
                          <>{Math.round(s.blocks)} BLK · {myTeam.shortName}</>
                        )}
                        {hudIsDef && (
                          <>{Math.round(s.tackles)} TCK {Math.round(s.sacks)} SCK {Math.round(s.defInts || s.ints)} INT</>
                        )}
                        {hudPos === 'K' && (
                          <>FG {Math.round(s.fgMade)}/{Math.round(s.fgAtt)} PAT {Math.round(s.xpMade)}/{Math.round(s.xpAtt)}</>
                        )}
                        {hudPos === 'P' && (
                          <>{Math.round(s.punts)} P · {Math.round(s.puntYds)} YDS</>
                        )}
                        {(hudPos === 'KR' || hudPos === 'PR') && (
                          <>{Math.round(s.retYds)} RET YDS · {Math.round(s.recTd || s.tds)} TD</>
                        )}
                      </>
                    )}
                  </span>
                )
              )}
              {!isCpuVsCpu && practiceMode === 0 && (isDefensePos || onDefenseNow) && (
                <span className="px-1.5 py-0.5 bg-[#062B66] border border-[#E8C14B] text-[9px] text-[#E8C14B]">
                  {activeCoverage.label}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 pointer-events-auto flex-wrap justify-end">
            {showSwitchControl && (
              <button
                type="button"
                onClick={handleSwitchPlayer}
                title="Switch controlled player (Spacebar)"
                className="px-2 py-0.5 bg-[#E8C14B] border border-white text-[9px] text-black font-bold cursor-pointer"
              >
                SW
              </button>
            )}

            {practiceMode === 0 && replaysMode !== 'OFF' && (replayPlaying ? (
              <button
                type="button"
                onClick={handleStopReplay}
                className="px-2 py-0.5 bg-[#DC2626] border border-white text-[9px] text-white cursor-pointer"
              >
                SKIP
              </button>
            ) : replayAvailable ? (
              <button
                type="button"
                onClick={handleTriggerReplay}
                className="px-2 py-0.5 bg-[#16A34A] border border-[#E8C14B] text-[9px] text-[#E8C14B] cursor-pointer"
              >
                REPLAY
              </button>
            ) : null)}

            {practiceMode === 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    const order: Array<'AUTO' | 'NIGHT' | 'DUSK' | 'DAY'> = ['AUTO', 'NIGHT', 'DUSK', 'DAY'];
                    const nextMode = order[(order.indexOf(lightMode) + 1) % order.length];
                    setLightMode(nextMode);
                    if (nextMode === 'NIGHT') retroAudio.playStadiumHorn();
                  }}
                  title="Cycle stadium lighting atmosphere"
                  className="px-2 py-0.5 bg-[#040812]/80 border border-white/60 text-[9px] text-[#7CE8A8] cursor-pointer"
                >
                  {effectiveLighting}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setChirpOpen((v) => !v);
                  }}
                  title="In-game trash talk"
                  className={`px-2 py-0.5 border text-[9px] cursor-pointer ${
                    chirpOpen
                      ? 'bg-[#DC2626] border-[#FDE047] text-white'
                      : 'bg-[#7F1D1D]/90 border-white/70 text-[#FDE047]'
                  }`}
                >
                  TALK
                </button>
              </>
            )}

            {(practiceMode === 0 || practiceMode === 4) && (
              <button
                type="button"
                onClick={() => setShowStatsHud((v) => !v)}
                className={`px-2 py-0.5 border text-[9px] cursor-pointer ${
                  showStatsHud
                    ? 'bg-[#E8C14B] border-white text-black font-bold'
                    : 'bg-[#040812]/80 border-white/70 text-[#E8C14B]'
                }`}
              >
                STATS
              </button>
            )}

            {!isCpuVsCpu && practiceMode === 0 && (
              <>
                <button
                  type="button"
                  disabled={isEjected || Boolean(benchedReason)}
                  onClick={() => handleToggleSimPhase('OFFENSE')}
                  title="Sim offensive drive (no player yardage counted)"
                  className={`px-2 py-0.5 border text-[9px] cursor-pointer disabled:opacity-40 ${
                    simPhaseMode === 'OFFENSE'
                      ? 'bg-[#D97706] border-[#FDE047] text-black font-bold'
                      : 'bg-[#040812]/80 border-white/70 text-[#FDE047]'
                  }`}
                >
                  SIM OFF
                </button>
                <button
                  type="button"
                  disabled={isEjected || Boolean(benchedReason)}
                  onClick={() => handleToggleSimPhase('DEFENSE')}
                  title="Sim defensive drive (no player yardage counted)"
                  className={`px-2 py-0.5 border text-[9px] cursor-pointer disabled:opacity-40 ${
                    simPhaseMode === 'DEFENSE'
                      ? 'bg-[#D97706] border-[#FDE047] text-black font-bold'
                      : 'bg-[#040812]/80 border-white/70 text-[#7CE8A8]'
                  }`}
                >
                  SIM DEF
                </button>
                <button
                  type="button"
                  disabled={isEjected || Boolean(benchedReason)}
                  onClick={handleToggleSidelineWatch}
                  title="Toggle full sideline sim/watch (no player yardage counted)"
                  className={`px-2 py-0.5 border text-[9px] cursor-pointer disabled:opacity-40 ${
                    isEjected
                      ? 'bg-[#7F1D1D] border-[#EF4444] text-white'
                      : benchedReason
                        ? 'bg-[#78350F] border-[#F59E0B] text-[#FDE68A]'
                        : sidelineWatch
                          ? 'bg-[#2855FF] border-[#E8C14B] text-[#E8C14B]'
                          : 'bg-[#040812]/80 border-white/70 text-white'
                  }`}
                >
                  {isEjected
                    ? 'EJECTED'
                    : benchedReason === 'PERFORMANCE'
                      ? 'BENCHED'
                      : benchedReason === 'BLOWOUT'
                        ? 'BACKUP'
                        : sidelineWatch
                          ? 'WATCH'
                          : 'SIM'}
                </button>
              </>
            )}

            {!isCpuVsCpu && practiceMode === 0 && (isDefensePos || playBothSides) && (
              <button
                type="button"
                onClick={() => setShowDefBar((v) => !v)}
                className="px-2 py-0.5 bg-[#040812]/80 border border-[#E8C14B] text-[9px] text-[#E8C14B] cursor-pointer"
              >
                COV
              </button>
            )}

            {activeDecreeLabel && practiceMode === 0 && (
              <span className="px-2 py-0.5 bg-[#122B1E] border border-[#4ADE80] text-[8px] text-[#4ADE80] shrink-0">
                RULE: {activeDecreeLabel}
              </span>
            )}

            {refModeEnabled && practiceMode === 0 && (
              <button
                type="button"
                onClick={() => setRefPanelOpen((prev) => !prev)}
                className={`px-2 py-0.5 border border-white text-[9px] cursor-pointer ${
                  refPanelOpen ? 'bg-[#E8C14B] text-black' : 'bg-[#111827] text-[#E8C14B]'
                }`}
              >
                REF
              </button>
            )}

            {onOpenOptions && practiceMode === 0 && (
              <button
                type="button"
                onClick={onOpenOptions}
                className="px-2 py-0.5 bg-[#2855FF] border border-white text-[9px] text-white cursor-pointer"
              >
                OPT
              </button>
            )}

            {isCpuVsCpu && practiceMode === 0 && !forfeitOnExit && (
              <button
                type="button"
                onClick={handleSimRemaining}
                className="px-2 py-0.5 bg-[#E8C14B] border border-white text-[9px] text-[#0B1E46] font-bold cursor-pointer"
                style={{ textShadow: 'none' }}
              >
                SIM
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsPaused(true)}
              className="px-2 py-0.5 bg-[#040812]/80 border border-white/80 text-[9px] text-white cursor-pointer"
            >
              II
            </button>
          </div>
        </div>

        {refModeEnabled && refPanelOpen && gameLoaded && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-[#0B0F19]/95 border-2 border-[#E8C14B] px-2.5 py-1.5 shadow-[3px_3px_0_#000] flex flex-wrap items-center justify-center gap-1.5 max-w-[96vw]">
            <span className="text-[7px] text-[#E8C14B] font-bold pr-1">REF MODE</span>
            {(
              [
                { call: 'HOLDING', label: 'HOLD -10', cls: 'bg-[#E8C14B] text-black' },
                { call: 'FALSE_START', label: 'F.START -5', cls: 'bg-[#E8C14B] text-black' },
                { call: 'PI', label: 'PI +15/1ST', cls: 'bg-[#FACC15] text-black' },
                { call: 'ROUGHING', label: 'ROUGH +15', cls: 'bg-[#FACC15] text-black' },
                { call: 'UNSPORTSMANLIKE', label: 'UNSP +15', cls: 'bg-[#F97316] text-black' },
                { call: 'AWARD_FIRST_DOWN', label: '1ST DOWN', cls: 'bg-[#39B44A] text-white' },
                { call: 'RESET_DOWN', label: 'REDO DOWN', cls: 'bg-[#38BDF8] text-black' },
                { call: 'PICK_UP_FLAG', label: 'PICK UP', cls: 'bg-[#4B5563] text-white' },
                { call: 'EJECT', label: 'EJECT!', cls: 'bg-[#DC2626] text-white' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.call}
                type="button"
                onClick={() => {
                  sendCommandToEngine({ type: 'RB_REF_CALL', call: btn.call });
                  setLastRefCallMsg(`CALLED: ${btn.label}`);
                  retroAudio.play(btn.call === 'EJECT' ? 'error' : 'click');
                }}
                className={`px-1.5 py-0.5 border border-black text-[7px] font-bold cursor-pointer hover:brightness-110 ${btn.cls}`}
              >
                {btn.label}
              </button>
            ))}
            {lastRefCallMsg && (
              <span className="text-[7px] text-[#4ADE80] pl-1">{lastRefCallMsg}</span>
            )}
          </div>
        )}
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

        {isOnlineGuest ? (
          <div className="relative w-full h-full bg-[#142f18] flex items-center justify-center">
            <canvas
              ref={guestCanvasRef}
              width={960}
              height={540}
              className="w-full h-full object-contain block"
            />
            <div className="absolute top-2 left-3 z-20 bg-[#062B66]/90 border-2 border-[#E8C14B] px-2.5 py-1 text-[8px] text-[#E8C14B]">
              SYNCED LIVE · PLAYER 2 · WASD/ARROWS MOVE · SHIFT TACKLE · SPACE SWITCH
            </div>
            {onlineMultiplayer?.remoteMatchState?.playOutcome && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 bg-[#062B66] border-2 border-white px-3 py-1 text-[8px] text-white shadow-[2px_2px_0_#000]">
                {onlineMultiplayer.remoteMatchState.playOutcome.toUpperCase()}
              </div>
            )}
            <div className="absolute bottom-3 left-3 z-30 flex items-center gap-1.5 sm:hidden">
              {(['LEFT', 'UP', 'DOWN', 'RIGHT'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onPointerDown={() => {
                    if (dir === 'LEFT') guestKeysRef.current.left = true;
                    if (dir === 'RIGHT') guestKeysRef.current.right = true;
                    if (dir === 'UP') guestKeysRef.current.up = true;
                    if (dir === 'DOWN') guestKeysRef.current.down = true;
                  }}
                  onPointerUp={() => {
                    guestKeysRef.current.left = false;
                    guestKeysRef.current.right = false;
                    guestKeysRef.current.up = false;
                    guestKeysRef.current.down = false;
                  }}
                  className="bg-[#062B66] border-2 border-white px-2 py-1.5 text-[7px] text-white"
                >
                  {dir[0]}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  guestKeysRef.current.switchBtn = true;
                }}
                className="bg-[#E8C14B] border-2 border-white px-2 py-1.5 text-[7px] text-black"
              >
                SW
              </button>
            </div>
          </div>
        ) : (
        <iframe
          ref={iframeRef}
          key={reloadNonce}
          src="/retrobowl/classic.html?v=20270101f"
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
        )}

        {/* Collapsible Bottom-Right Online CHAT Popup (anchored cleanly above TO / AUD buttons, zero preset suggestions) */}
        {onlineMultiplayer && (
          <div className="absolute bottom-16 sm:bottom-20 right-3 z-40 flex flex-col items-end">
            {chatOpen ? (
              <div className="w-[260px] bg-[#062B66] border-2 border-white shadow-[4px_4px_0_#000] flex flex-col">
                <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#041D48] border-b-2 border-white">
                  <span className="text-[8px] text-[#E8C14B]">MATCH CHAT</span>
                  <button
                    type="button"
                    onClick={() => setChatOpen(false)}
                    className="px-1.5 py-0.5 bg-[#C82323] border border-white text-[7px] text-white cursor-pointer"
                  >
                    X
                  </button>
                </div>
                <div
                  ref={chatScrollRef}
                  className="h-36 overflow-y-auto p-2 space-y-1.5 text-[7px] leading-relaxed bg-[#041D48]/80"
                >
                  {onlineMultiplayer.chatMessages.length === 0 ? (
                    <div className="text-white/60 text-center py-6">NO MESSAGES YET</div>
                  ) : (
                    onlineMultiplayer.chatMessages.map((msg) => (
                      <div key={msg.id} className="text-white break-words">
                        <span className="text-[#E8C14B]">{msg.senderName.toUpperCase()}: </span>
                        <span>{msg.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = chatDraft.trim();
                    if (!trimmed) return;
                    onlineMultiplayer.onSendChatMessage(trimmed);
                    setChatDraft('');
                  }}
                  className="flex border-t-2 border-white"
                >
                  <input
                    type="text"
                    maxLength={160}
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder="TYPE MESSAGE..."
                    className="flex-1 min-w-0 bg-[#062B66] px-2 py-1.5 text-[8px] text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="bg-[#E8C14B] text-black px-2.5 py-1.5 text-[7px] border-l-2 border-white cursor-pointer"
                  >
                    SEND
                  </button>
                </form>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setChatOpen(true);
                  setUnreadChatCount(0);
                }}
                className="relative bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] px-3 py-1.5 text-[8px] text-[#E8C14B] hover:bg-[#0B3D91] cursor-pointer"
              >
                CHAT
                {unreadChatCount > 0 && (
                  <span className="ml-1.5 inline-block bg-[#C82323] border border-white px-1 text-[7px] text-white">
                    {unreadChatCount}
                  </span>
                )}
              </button>
            )}
          </div>
        )}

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
          <div className="absolute top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[92vw]">
            <div className="bg-[#040812]/85 border-2 border-[#E8C14B] px-3 py-1 shadow-[3px_3px_0_#000] text-center">
              <span className="text-[8px] sm:text-[9px] text-[#E8C14B]">
                {practiceStatus.message.toUpperCase()}
              </span>
            </div>
          </div>
        )}

        {/* Adaptive CPU Defense Notification */}
        {defenseAdaptedNotice && !isPaused && !penaltyFlag && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
            <div className="bg-[#92400E] border-2 border-[#E8C14B] px-3 py-1 shadow-[3px_3px_0_#000] text-center">
              <span className="text-[8px] text-[#E8C14B]">
                CPU DEFENSE KEYED ON {defenseAdaptedNotice.playName.toUpperCase()} (LVL {defenseAdaptedNotice.level})
              </span>
            </div>
          </div>
        )}

        {/* Motion Indicator Toast */}
        {motionToast && !isPaused && !penaltyFlag && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
            <div className="bg-[#062B66] border-2 border-[#38BDF8] px-3 py-1 shadow-[3px_3px_0_#000]">
              <span className="text-[8px] text-[#38BDF8]">{motionToast}</span>
            </div>
          </div>
        )}

        {/* Side-Aware Quick Audible Drawer + Compact Pre-Snap AUD / PLAYBOOK Buttons */}
        {!isCpuVsCpu && practiceMode === 0 && !isOnlineGuest && playbook && onUpdatePlaybook && !liveState.isLivePlay && (
          <>
            {showAudBar && (
              <div className="absolute bottom-11 right-3 z-40 bg-[#062B66]/95 border-2 border-[#E8C14B] shadow-[4px_4px_0_#000] p-2 max-w-[92vw] sm:max-w-md space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[7px] text-[#E8C14B]">
                  <span>{onDefenseNow || isDefensePos ? 'DEFENSIVE AUDIBLES' : 'OFFENSIVE AUDIBLES'}</span>
                  <button
                    type="button"
                    onClick={() => setShowAudBar(false)}
                    className="px-1.5 py-0.5 bg-[#C82323] text-white border border-white cursor-pointer"
                  >
                    X
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {!(onDefenseNow || isDefensePos) && (
                    <button
                      type="button"
                      onClick={handleClearPlaybookOffense}
                      className={`col-span-2 px-2 py-1 border text-[7px] text-center cursor-pointer ${
                        !playbook.activeOffenseId
                          ? 'bg-[#39B44A] border-white text-white'
                          : 'bg-[#041D48] border-[#38BDF8]/60 text-[#38BDF8] hover:bg-[#0B3D91]'
                      }`}
                    >
                      AUTO (VARIED PLAYCALLING)
                    </button>
                  )}
                  {(onDefenseNow || isDefensePos
                    ? playbook.defensive.slice(0, 4)
                    : playbook.offensive.slice(0, 4)
                  ).map((item) => {
                    const isDefSide = onDefenseNow || isDefensePos;
                    const active = isDefSide
                      ? item.id === playbook.activeDefenseId
                      : item.id === playbook.activeOffenseId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          isDefSide
                            ? handleSelectPlaybookDefense(item as CustomDefensivePlay)
                            : handleSelectPlaybookOffense(item as CustomOffensivePlay)
                        }
                        className={`px-2 py-1.5 border text-[7px] text-left cursor-pointer truncate ${
                          active
                            ? 'bg-[#39B44A] border-white text-white'
                            : 'bg-[#041D48] border-white/60 text-[#E8C14B] hover:bg-[#0B3D91]'
                        }`}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="absolute bottom-2 right-[142px] sm:right-[160px] z-30 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowAudBar((v) => !v)}
                className="bg-[#041D48] border-2 border-[#38BDF8] shadow-[3px_3px_0_#000] px-2 py-1.5 text-[8px] text-[#38BDF8] hover:bg-[#0B3D91] cursor-pointer"
              >
                AUD
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAudBar(false);
                  setShowPlaybookDrawer(true);
                }}
                className="bg-[#062B66] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] px-2.5 py-1.5 text-[8px] text-[#E8C14B] hover:bg-[#0B3D91] cursor-pointer"
              >
                PLAYBOOK
              </button>
            </div>
          </>
        )}

        {/* Bottom-Left Pre-Snap Motion [M] & Non-QB SET Button */}
        {!isCpuVsCpu &&
          practiceMode === 0 &&
          !isOnlineGuest &&
          !liveState.isLivePlay &&
          liveState.down >= 1 &&
          liveState.down <= 4 &&
          liveState.kicking === 0 &&
          liveState.possession === liveState.humanTeam && (
            <div className="absolute bottom-2 left-3 z-30 flex items-center gap-2">
              <button
                type="button"
                onClick={handleTriggerMotion}
                disabled={motionActive}
                className={`border-2 px-2.5 py-1.5 text-[8px] shadow-[3px_3px_0_#000] cursor-pointer disabled:opacity-60 ${
                  motionActive
                    ? 'bg-[#1D4ED8] border-white text-white'
                    : 'bg-[#062B66] border-[#38BDF8] text-[#38BDF8] hover:bg-[#0B3D91]'
                }`}
              >
                {motionActive ? 'IN MOTION' : 'MOTION [M]'}
              </button>
              {!playBothSides && position !== 'QB' && (
                <button
                  type="button"
                  onClick={() => {
                    if (isReady) return;
                    setIsReady(true);
                    sendCommandToEngine({ type: 'RB_OFFENSE_SET_READY' });
                  }}
                  className={`border-2 px-3 py-1.5 text-[9px] shadow-[3px_3px_0_#000] cursor-pointer ${
                    isReady
                      ? 'bg-[#16A34A] border-white text-white'
                      : 'bg-[#E8C14B] border-white text-black hover:brightness-110'
                  }`}
                >
                  {isReady ? 'SET!' : 'SET'}
                </button>
              )}
            </div>
          )}

        {/* Defensive Play-Call Bar (strictly pre-snap; auto-hides on snap & reappears next down) */}
        {!isCpuVsCpu &&
          practiceMode === 0 &&
          !liveState.isLivePlay &&
          liveState.kicking === 0 &&
          (isDefensePos || onDefenseNow) &&
          showDefBar && (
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
      </div>

      {/* 3RD / 4TH DOWN DECISION MODAL (Interactive for User; Non-Clickable Readout for CPU vs CPU) */}
      {fourthDownPrompt && (
        isCpuVsCpu || fourthDownPrompt.autoCpuChoice ? (
          <div className="fixed inset-x-0 top-16 z-40 flex justify-center px-4 pointer-events-none">
            <div className="bg-[#062B66]/95 border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] px-4 py-2.5 text-center space-y-1">
              <div className="text-[9px] text-[#E8C14B]">
                {possessingShortName} CPU CALL · {fourthDownPrompt.down === 3 ? '3RD' : '4TH'} &amp; {fourthDownPrompt.yardsToGo}
              </div>
              <div className="text-[10px] text-white font-bold">
                {fourthDownPrompt.autoCpuChoice === 'FG'
                  ? `FIELD GOAL ATTEMPT (${fourthDownPrompt.fgDist} YDS)`
                  : fourthDownPrompt.autoCpuChoice === 'PUNT'
                    ? 'PUNT UNIT TAKING THE FIELD'
                    : 'GOING FOR IT — OFFENSE STAYING ON FIELD'}
              </div>
            </div>
          </div>
        ) : (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] max-w-lg w-full p-5 space-y-4 text-center">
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
                className="rb-pixel-btn bg-[#39B44A] text-white py-3.5 px-3 text-[9px]"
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
                style={{ textShadow: 'none' }}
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
        )
      )}

      {/* 1-PT vs 2-PT CONVERSION MODAL */}
      {conversionPrompt && (
        isCpuVsCpu || conversionPrompt.autoCpuPoints ? (
          <div className="fixed inset-x-0 top-16 z-40 flex justify-center px-4 pointer-events-none">
            <div className="bg-[#062B66]/95 border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] px-4 py-2.5 text-center space-y-1">
              <div className="text-[9px] text-[#E8C14B]">TOUCHDOWN · {possessingShortName} CPU CALL</div>
              <div className="text-[10px] text-white font-bold">
                {conversionPrompt.autoCpuPoints === 2 ? 'GOING FOR 2-PT CONVERSION' : 'KICKING 1-PT EXTRA POINT'}
              </div>
            </div>
          </div>
        ) : (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] max-w-md w-full p-5 space-y-4 text-center">
            <div className="text-xs text-[#E8C14B]">TOUCHDOWN! CHOOSE CONVERSION</div>
            <div className="text-[9px] text-white">
              {awayTeam.shortName} {conversionPrompt.awayScore} - {conversionPrompt.homeScore} {homeTeam.shortName}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleChooseConversion(1)}
                className="rb-pixel-btn bg-[#39B44A] text-white py-3.5 px-3 text-[9px]"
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
                style={{ textShadow: 'none' }}
              >
                2 PT CONV
                <div className="text-[7px] text-black/80 mt-1">FROM 2 YD LINE</div>
              </button>
            </div>
          </div>
        </div>
        )
      )}

      {/* PRACTICE COMPLETE REWARD MODAL */}
      {practiceCompleteInfo && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] max-w-md w-full p-6 space-y-4 text-center">
            <div className="text-sm text-[#E8C14B] rb-shadow">
              {practiceCompleteInfo.sequence === 'TWO_MIN' ? '2-MINUTE DRILL WON!' : 'TRAINING COMPLETE!'}
            </div>
            <div className="text-[10px] text-[#4ADE80]">
              +{practiceCompleteInfo.xpEarned} BASE XP EARNED
              {practiceCompleteInfo.clutchBonus ? ` · +${practiceCompleteInfo.clutchBonus} CLUTCH` : ''}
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
              className="rb-pixel-btn w-full py-3.5 bg-[#39B44A] text-white text-[10px]"
            >
              CLAIM REWARDS &amp; RETURN &gt;
            </button>
          </div>
        </div>
      )}

      {/* 2-MINUTE DRILL FAILED / RETRY MODAL */}
      {practiceFailedInfo && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-[#EF4444] shadow-[3px_3px_0_#000] max-w-md w-full p-6 space-y-4 text-center">
            <div className="text-sm text-[#EF4444] rb-shadow">2-MINUTE DRILL FAILED</div>
            <div className="text-[9px] text-white leading-relaxed">{practiceFailedInfo.reason}</div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPracticeFailedInfo(null);
                  setGameLoaded(false);
                  setReloadNonce((n) => n + 1);
                }}
                className="rb-pixel-btn py-3 bg-[#E8C14B] text-black text-[9px]"
                style={{ textShadow: 'none' }}
              >
                RETRY DRILL
              </button>
              <button
                type="button"
                onClick={() => {
                  setPracticeFailedInfo(null);
                  onAbort();
                }}
                className="rb-pixel-btn py-3 bg-[#C82323] text-white text-[9px]"
              >
                RETURN TO HUB
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Physics-Accurate GOLD FLAG Penalty Modal */}
      {penaltyFlag && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#062B66] border-2 border-[#E8C14B] shadow-[4px_4px_0_#000] max-w-md w-full p-5 space-y-4 text-center">
            <div className="inline-block bg-[#E8C14B] border-2 border-white px-4 py-1 text-xs text-black font-bold">
              FLAG ON THE PLAY
            </div>
            <div className="text-sm text-[#E8C14B] rb-shadow">
              {penaltyFlag.penaltyName.toUpperCase()} ({penaltyFlag.foulSide})
            </div>
            <div className="text-[9px] text-white leading-relaxed">
              {penaltyFlag.description.toUpperCase()}
            </div>
            <div className="bg-[#041D48] border border-white/50 p-2.5 text-[8px] text-[#4ADE80]">
              {penaltyFlag.yards} YARDS
              {penaltyFlag.automaticFirstDown ? ' · AUTOMATIC FIRST DOWN' : ''}
              {penaltyFlag.isPreSnap ? ' · DEAD BALL FOUL' : ''}
            </div>
            {penaltyFlag.canDecline ? (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleResolvePenalty(true)}
                  className="rb-pixel-btn bg-[#39B44A] text-white py-3 text-[9px]"
                >
                  ACCEPT PENALTY
                </button>
                <button
                  type="button"
                  onClick={() => handleResolvePenalty(false)}
                  className="rb-pixel-btn bg-[#C82323] text-white py-3 text-[9px]"
                >
                  DECLINE PENALTY
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleResolvePenalty(true)}
                className="rb-pixel-btn w-full bg-[#E8C14B] text-black py-3 text-[9px]"
                style={{ textShadow: 'none' }}
              >
                ACKNOWLEDGE PENALTY
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pre-Snap Playbook Drawer */}
      {showPlaybookDrawer && playbook && onUpdatePlaybook && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#062B66] border-2 border-[#E8C14B] shadow-[4px_4px_0_#000] p-3 sm:p-4">
            <PlaybookView
              embedded
              playbook={playbook}
              onUpdatePlaybook={onUpdatePlaybook}
              onSelectOffensePlay={handleSelectPlaybookOffense}
              onSelectDefensePlay={handleSelectPlaybookDefense}
              isDefenseActive={onDefenseNow || isDefensePos}
              onClose={() => setShowPlaybookDrawer(false)}
            />
          </div>
        </div>
      )}

      {/* Docked Broadcast Scorebug Below the Field (Compact 36px-42px Bottom-Center) */}
      {(practiceMode === 0 || practiceMode === 4) && (
        <div className="shrink-0 w-full bg-[#070B14] border-t-2 border-white py-1.5 px-2 flex items-center justify-center z-30">
          <div className="scale-[0.88] md:scale-100 origin-center max-w-full">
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
          <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <span className="text-xs text-[#E8C14B]">PAUSED</span>
              <span className="text-[8px] text-white">
                {practiceMode > 0
                  ? 'PRACTICE DRILL'
                  : `Q${liveState.quarter} · ${awayTeam.shortName} ${Math.round(liveState.awayScore)} - ${Math.round(liveState.homeScore)} ${homeTeam.shortName}`}
              </span>
            </div>

            <div className="space-y-2.5">
              {confirmingForfeit ? (
                <div className="bg-[#7F1D1D] border-2 border-[#E8C14B] p-3 space-y-2.5 text-center">
                  <div className="text-[9px] text-[#E8C14B]">
                    FORFEIT WARNING
                  </div>
                  <div className="text-[8px] text-white leading-relaxed">
                    {forfeitLabel ||
                      'LEAVING THIS GAME COUNTS AS A FORFEIT LOSS! RELOAD THE PAGE INSTEAD TO FIX LAG.'}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setConfirmingForfeit(false)}
                      className="rb-pixel-btn py-2.5 bg-[#39B44A] text-[8px] text-white"
                    >
                      STAY
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmingForfeit(false);
                        setIsPaused(false);
                        const myS = isHome ? Math.round(liveState.homeScore) : Math.round(liveState.awayScore);
                        const oppS = isHome ? Math.round(liveState.awayScore) : Math.round(liveState.homeScore);
                        if (onForfeit) {
                          onForfeit(myS, oppS);
                        } else {
                          onAbort();
                        }
                      }}
                      className="rb-pixel-btn py-2.5 bg-[#C82323] text-[8px] text-[#E8C14B]"
                    >
                      FORFEIT (L)
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsPaused(false)}
                    className="rb-pixel-btn w-full py-3 bg-[#39B44A] text-[9px] text-white"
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

                  {practiceMode === 0 && !forfeitOnExit && (
                    <button
                      type="button"
                      onClick={handleSimRemaining}
                      className="rb-pixel-btn w-full py-3 bg-[#062B66] text-[9px] text-[#E8C14B]"
                    >
                      SIM REST OF GAME
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (forfeitOnExit) {
                        setConfirmingForfeit(true);
                      } else {
                        onAbort();
                      }
                    }}
                    className="rb-pixel-btn w-full py-3 bg-[#C82323] text-[9px] text-white"
                  >
                    {forfeitOnExit ? 'FORFEIT & EXIT (L)' : 'EXIT TO HUB'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
