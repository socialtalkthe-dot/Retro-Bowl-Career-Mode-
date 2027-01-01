import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { CareerSave, DifficultyMode, ScheduleGame, StatLine } from './types/career';
import { applyMatchOutcome, sanitizeCareerSave } from './engine/careerEngine';
import { CareerCreator } from './components/career/CareerCreator';
import { CareerHub } from './components/career/CareerHub';
import { CommissionerHubView } from './components/career/CommissionerHubView';
import { RosterStandingsView } from './components/career/RosterStandingsView';
import { FrontOfficeView } from './components/career/FrontOfficeView';
import { JobSecurityView } from './components/career/JobSecurityView';
import { CoachDevelopmentView } from './components/career/CoachDevelopmentView';
import { AvailableStaffView } from './components/career/AvailableStaffView';
import { AdGoalsPopupModal, NewsPopupModal } from './components/career/NewsPopupModal';
import { HallOfFameRecordsView } from './components/career/HallOfFameRecordsView';
import { LifeAndLegacyView } from './components/career/LifeAndLegacyView';
import { OffseasonView } from './components/career/OffseasonView';
import { PlaybookView } from './components/career/PlaybookView';
import { PhoneAppId, PhoneView } from './components/career/PhoneView';
import { MatchDayView } from './components/game/MatchDayView';
import { ExhibitionSetupView } from './components/game/ExhibitionSetupView';
import { OnlineArenaView } from './components/multiplayer/OnlineArenaView';
import { LeaguesTourneysView } from './components/multiplayer/LeaguesTourneysView';
import { CustomLeagueBuilderView } from './components/custom/CustomLeagueBuilderView';
import { RankingsView } from './components/rankings/RankingsView';
import { AccountGateView, ModeSelectView } from './components/auth/AccountGateView';
import { AppRetroSettings, OptionsModal } from './components/shared/OptionsModal';
import { getStageBgColor } from './components/shared/RetroUi';
import { OfflineIndicator, PWAInstallButton } from './components/shared/PWAInstallButton';
import { TeamLogo } from './components/shared/TeamLogo';
import { getTeamByIdForEra } from './data/teams';
import {
  clearStoredAccountToken,
  createOrLoadGuestAccount,
  exportAccountBackupJson,
  fetchCurrentAccount,
  importAccountBackupJson,
  PlayerAccount,
  syncSavesToServer,
  updateServerAccountProfile,
} from './services/accountService';
import { upsertMyRankingProfile } from './services/rankingsService';
import {
  loadActiveCompetitiveMatch,
  loadLastAppMode,
  saveLastAppMode,
} from './services/activeMatchStorage';
import { retroAudio } from './audio/retroAudio';

import {
  DEFAULT_RETRO_SETTINGS,
  loadGlobalRetroSettings,
  OPTIONS_STORAGE_KEY,
  saveGlobalRetroSettings,
  toSaveDifficulty,
} from './engine/globalSettings';

const STORAGE_KEY = 'rb_career_mode_saves_v1';
const ACTIVE_SAVE_STORAGE_KEY = 'rb_active_career_save_id_v1';
const SYNC_CHANNEL_NAME = 'rb_career_sync_v1';

type AppMode = 'CAREER' | 'ONLINE' | 'EXHIBITION' | 'LEAGUES' | 'CUSTOM' | 'RANKINGS';
type NavTab =
  | 'HUB'
  | 'CLUBHOUSE'
  | 'SCHEDULE'
  | 'NON_CONF'
  | 'STANDINGS'
  | 'FRONT_OFFICE'
  | 'JOB_SECURITY'
  | 'COACH_DEV'
  | 'AVAILABLE_STAFF'
  | 'HALL_OF_FAME'
  | 'TROPHY_CASE'
  | 'PLAYBOOK'
  | 'LIFE'
  | 'PHONE';

const DEFAULT_SETTINGS: AppRetroSettings = DEFAULT_RETRO_SETTINGS;

function loadRetroSettings(): AppRetroSettings {
  return loadGlobalRetroSettings();
}

export default function App() {
  const [saves, setSaves] = useState<CareerSave[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as CareerSave[]) : [];
      return Array.isArray(parsed) ? parsed.map(sanitizeCareerSave) : [];
    } catch {
      return [];
    }
  });
  const [activeSaveId, setActiveSaveId] = useState<string | null>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_SAVE_STORAGE_KEY);
      if (!savedId) return null;
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as CareerSave[]) : [];
      return parsed.some((s) => s.id === savedId) ? savedId : null;
    } catch {
      return null;
    }
  });
  const [appMode, setAppMode] = useState<AppMode>(() => {
    const savedMatch = loadActiveCompetitiveMatch();
    if (savedMatch?.kind === 'ONLINE') return 'ONLINE';
    if (savedMatch?.kind === 'LEAGUE' || savedMatch?.kind === 'TOURNEY') return 'LEAGUES';
    return loadLastAppMode() ?? 'CAREER';
  });
  const [tab, setTab] = useState<NavTab>('HUB');
  const [phoneInitialApp, setPhoneInitialApp] = useState<PhoneAppId>('HOME_GRID');
  const [clubhouseSubTab, setClubhouseSubTab] = useState<'ROSTER' | 'DEPTH_CHART'>('ROSTER');
  const [frontOfficeInitialSection, setFrontOfficeInitialSection] = useState<'PORTAL' | 'FREE_AGENTS' | 'STAFF' | null>(null);
  const [inMatch, setInMatch] = useState(false);
  const [activeMatchGame, setActiveMatchGame] = useState<ScheduleGame | null>(null);
  const [account, setAccount] = useState<PlayerAccount | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [showModeSelect, setShowModeSelect] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [competitiveGuard, setCompetitiveGuard] = useState<{
    label: string;
    onForfeit: () => void;
  } | null>(null);
  const [pendingNavExit, setPendingNavExit] = useState<(() => void) | null>(null);
  const [retroSettings, setRetroSettings] = useState<AppRetroSettings>(loadRetroSettings);
  const [backupNotice, setBackupNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const runWithForfeitGuard = (action: () => void) => {
    if (competitiveGuard) {
      setPendingNavExit(() => action);
      return;
    }
    action();
  };

  useEffect(() => {
    saveLastAppMode(appMode);
  }, [appMode]);

  const persistSaves = (nextSaves: CareerSave[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSaves));
    } catch {
      // Ignore quota issues
    }
  };

  const selectActiveSave = (id: string | null) => {
    setActiveSaveId(id);
    try {
      if (id) {
        localStorage.setItem(ACTIVE_SAVE_STORAGE_KEY, id);
      } else {
        localStorage.removeItem(ACTIVE_SAVE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage error
    }
  };

  useEffect(() => {
    persistSaves(saves);
  }, [saves]);

  useEffect(() => {
    try {
      localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(retroSettings));
    } catch {
      // Ignore storage error
    }
  }, [retroSettings]);

  useEffect(() => {
    const onSettingsChanged = (e: Event) => {
      const next = (e as CustomEvent<AppRetroSettings>).detail;
      if (next) {
        setRetroSettings(next);
      }
    };
    window.addEventListener('rb_retro_settings_changed', onSettingsChanged);
    return () => window.removeEventListener('rb_retro_settings_changed', onSettingsChanged);
  }, []);

  useEffect(() => {
    const onSavesUpdated = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as CareerSave[]) : [];
        if (Array.isArray(parsed)) {
          setSaves(parsed.map(sanitizeCareerSave));
        }
      } catch {
        // Ignore storage read issues
      }
    };
    window.addEventListener('rb_career_saves_updated', onSavesUpdated);
    return () => window.removeEventListener('rb_career_saves_updated', onSavesUpdated);
  }, []);

  const activeSave = saves.find((s) => s.id === activeSaveId) ?? null;
  const stageBg = getStageBgColor(activeSave, showModeSelect ? 'OPTIONS' : appMode, tab);

  useEffect(() => {
    document.documentElement.style.setProperty('--rb-stage-bg', stageBg);
    document.documentElement.style.backgroundColor = stageBg;
    document.body.style.backgroundColor = stageBg;
  }, [stageBg]);

  useEffect(() => {
    let active = true;
    (async () => {
      let acc = await fetchCurrentAccount();
      if (!active) return;
      if (!acc) {
        acc = createOrLoadGuestAccount();
      }
      setAccount(acc);
      if (acc.saves && acc.saves.length > 0) {
        const cleanedSaves = acc.saves.map(sanitizeCareerSave);
        setSaves(cleanedSaves);
        persistSaves(cleanedSaves);
        let storedActiveId: string | null = null;
        try {
          storedActiveId = localStorage.getItem(ACTIVE_SAVE_STORAGE_KEY);
        } catch {
          storedActiveId = null;
        }
        if (storedActiveId && acc.saves.some((s) => s.id === storedActiveId)) {
          selectActiveSave(storedActiveId);
        } else {
          selectActiveSave(null);
        }
      }
      const hasSavedMatch = Boolean(loadActiveCompetitiveMatch());
      const lastMode = loadLastAppMode();
      setShowModeSelect(!hasSavedMatch && !lastMode);
      setAuthChecking(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
    ch.onmessage = async (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type !== 'ACCOUNTS_UPDATED') return;
      const latest = await fetchCurrentAccount();
      if (latest) {
        setAccount(latest);
        if (latest.saves && latest.saves.length > 0) {
          const cleanedSaves = latest.saves.map(sanitizeCareerSave);
          setSaves(cleanedSaves);
          persistSaves(cleanedSaves);
        }
      }
    };
    return () => {
      ch.close();
    };
  }, []);

  useEffect(() => {
    if (!account) return;
    const timer = setTimeout(async () => {
      const updatedAcc = await syncSavesToServer(saves);
      if (updatedAcc) {
        setAccount(updatedAcc);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [account?.id, saves]);

  useEffect(() => {
    if (!backupNotice) return;
    const timer = setTimeout(() => setBackupNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [backupNotice]);

  const handleAccountAuthenticated = (acc: PlayerAccount) => {
    setAccount(acc);
    if (acc.saves && acc.saves.length > 0) {
      const cleanedSaves = acc.saves.map(sanitizeCareerSave);
      setSaves(cleanedSaves);
      persistSaves(cleanedSaves);
      let storedActiveId: string | null = null;
      try {
        storedActiveId = localStorage.getItem(ACTIVE_SAVE_STORAGE_KEY);
      } catch {
        storedActiveId = null;
      }
      if (storedActiveId && acc.saves.some((s) => s.id === storedActiveId)) {
        selectActiveSave(storedActiveId);
      } else {
        selectActiveSave(null);
      }
    } else if (saves.length > 0) {
      void syncSavesToServer(saves);
    }
    setShowModeSelect(true);
    setInMatch(false);
  };

  const handleSignOutAccount = () => {
    retroAudio.play('click');
    clearStoredAccountToken();
    setAccount(null);
    setShowModeSelect(false);
    setInMatch(false);
    setActiveMatchGame(null);
  };

  const handleUpdateDisplayName = async (nextName: string) => {
    if (!account) return;
    const clean = nextName.trim().slice(0, 40);
    if (!clean) return;
    const updated = await updateServerAccountProfile({ displayName: clean });
    if (updated) {
      setAccount(updated);
      if (activeSave) {
        void upsertMyRankingProfile({
          uid: updated.id,
          displayName: updated.displayName || updated.username,
          region: updated.region,
          countryCode: updated.countryCode,
          save: activeSave,
        });
      }
    }
  };

  const handleExportBackup = () => {
    if (!account) return;
    retroAudio.play('click');
    try {
      const json = exportAccountBackupJson(account, saves);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `retro-bowl-career-${account.username.toLowerCase()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      retroAudio.play('success');
      setBackupNotice({
        kind: 'ok',
        text: `SAVED ${saves.length} CAREER FILE${saves.length === 1 ? '' : 'S'}.`,
      });
    } catch {
      retroAudio.play('error');
      setBackupNotice({ kind: 'err', text: 'UNABLE TO EXPORT BACKUP.' });
    }
  };

  const handleImportBackupFile = async (file: File) => {
    try {
      const text = await file.text();
      const { saves: importedSaves, importedCount } = importAccountBackupJson(text);
      const cleanedImported = importedSaves.map(sanitizeCareerSave);
      const importedIds = new Set(cleanedImported.map((s) => s.id));
      const merged = [...cleanedImported, ...saves.filter((s) => !importedIds.has(s.id))];
      setSaves(merged);
      persistSaves(merged);
      if (importedSaves[0]) {
        selectActiveSave(importedSaves[0].id);
      }
      const updatedAcc = await syncSavesToServer(merged);
      if (updatedAcc) {
        setAccount(updatedAcc);
      }
      retroAudio.play('success');
      setBackupNotice({
        kind: 'ok',
        text: `LOADED ${importedCount} CAREER SAVE${importedCount === 1 ? '' : 'S'}.`,
      });
    } catch (err) {
      retroAudio.play('error');
      setBackupNotice({
        kind: 'err',
        text: err instanceof Error ? err.message.toUpperCase() : 'UNABLE TO READ BACKUP.',
      });
    }
  };

  const handleImportInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void handleImportBackupFile(file);
    }
  };

  const updateActiveSave = (next: CareerSave) => {
    setSaves((prev) => {
      const updated = prev.map((s) => (s.id === next.id ? next : s));
      persistSaves(updated);
      return updated;
    });
  };

  const handleUpdateRetroSettings = (patch: Partial<AppRetroSettings>) => {
    retroAudio.play('click');
    const merged = saveGlobalRetroSettings({ ...retroSettings, ...patch });
    setRetroSettings(merged);
    if (activeSave) {
      updateActiveSave({
        ...activeSave,
        quarterLength: merged.quarterMinutes,
        playClockSeconds: merged.playClockSeconds,
        camZoom: merged.camZoom,
        scanlines: merged.scanlines,
        weatherEnabled: merged.weatherEnabled,
        musicEnabled: merged.musicEnabled,
        sfxEnabled: merged.sfxEnabled,
        rosterLimit: merged.rosterLimit,
        driveDirection: merged.driveDirection,
        difficulty: toSaveDifficulty(merged.difficulty),
        replaysMode: merged.replaysMode,
        preferredNetwork: merged.broadcastNetwork,
      });
    }
  };

  const handleSaveAndExitCareer = (dest: 'MAIN_MENU' | 'SLOTS' = 'MAIN_MENU') => {
    retroAudio.play('click');
    persistSaves(saves);
    if (account) {
      void syncSavesToServer(saves);
    }
    selectActiveSave(null);
    setInMatch(false);
    setActiveMatchGame(null);
    setTab('HUB');
    setShowOptions(false);
    if (dest === 'MAIN_MENU') {
      setShowModeSelect(true);
    } else {
      setAppMode('CAREER');
      setShowModeSelect(false);
    }
  };

  const handleCreateSave = (save: CareerSave, targetSlotIndex?: number) => {
    const enriched: CareerSave = {
      ...save,
      quarterLength: save.quarterLength ?? retroSettings.quarterMinutes,
      playClockSeconds: save.playClockSeconds ?? retroSettings.playClockSeconds,
      camZoom: retroSettings.camZoom,
      scanlines: retroSettings.scanlines,
      weatherEnabled: retroSettings.weatherEnabled,
      musicEnabled: retroSettings.musicEnabled,
      sfxEnabled: retroSettings.sfxEnabled,
      rosterLimit: retroSettings.rosterLimit,
      driveDirection: retroSettings.driveDirection,
      replaysMode: retroSettings.replaysMode,
      preferredNetwork: retroSettings.broadcastNetwork,
    };
    setSaves((prev) => {
      const next = [...prev];
      if (typeof targetSlotIndex === 'number' && targetSlotIndex >= 0 && targetSlotIndex < 5) {
        const clampedIdx = Math.min(targetSlotIndex, next.length);
        next.splice(clampedIdx, 0, enriched);
      } else {
        next.unshift(enriched);
      }
      const updated = next.slice(0, 5);
      persistSaves(updated);
      return updated;
    });
    selectActiveSave(enriched.id);
    setAppMode('CAREER');
    setTab('HUB');
    setInMatch(false);
  };

  const handleDeleteSave = (saveId: string) => {
    retroAudio.play('click');
    setSaves((prev) => {
      const updated = prev.filter((s) => s.id !== saveId);
      persistSaves(updated);
      return updated;
    });
    if (activeSaveId === saveId) {
      selectActiveSave(null);
      setInMatch(false);
    }
  };

  const handleSaveMatchResult = (
    myScore: number,
    oppScore: number,
    matchStats: StatLine,
    gameRating: number,
    matchMeta?: { redRouteCompletions?: number; redRouteInts?: number; wasSimmed?: boolean; simWeight?: number }
  ) => {
    if (!activeSave) return;
    const updated = applyMatchOutcome(activeSave, myScore, oppScore, matchStats, gameRating, matchMeta);
    const nextSaves = saves.map((s) => (s.id === updated.id ? updated : s));
    setSaves(nextSaves);
    persistSaves(nextSaves);
    if (account) {
      void syncSavesToServer(nextSaves).then((updatedAcc) => {
        if (updatedAcc) setAccount(updatedAcc);
      });
      void upsertMyRankingProfile({
        uid: account.id,
        displayName: account.displayName || account.username,
        region: account.region,
        countryCode: account.countryCode,
        save: updated,
      });
    }
  };

  const handleFinishMatch = (
    myScore: number,
    oppScore: number,
    matchStats: StatLine,
    gameRating: number,
    alreadySaved = false,
    matchMeta?: { redRouteCompletions?: number; redRouteInts?: number; wasSimmed?: boolean; simWeight?: number }
  ) => {
    if (activeSave && !alreadySaved) {
      handleSaveMatchResult(myScore, oppScore, matchStats, gameRating, matchMeta);
    }
    setInMatch(false);
    setActiveMatchGame(null);
    setTab('HUB');
  };

  const isOffseason =
    activeSave &&
    activeSave.phase !== 'REGULAR_SEASON' &&
    activeSave.phase !== 'PLAYOFFS';

  const nextGame = activeSave?.schedule.find((g) => g.week === activeSave.week && !g.played);

  const effectiveSettings: AppRetroSettings = activeSave
    ? {
        quarterMinutes: activeSave.quarterLength ?? retroSettings.quarterMinutes,
        playClockSeconds: activeSave.playClockSeconds ?? retroSettings.playClockSeconds,
        camZoom:
          activeSave.camZoom === 'WIDE' || activeSave.camZoom === true
            ? 'WIDE'
            : retroSettings.camZoom,
        scanlines: activeSave.scanlines ?? retroSettings.scanlines,
        weatherEnabled: activeSave.weatherEnabled ?? retroSettings.weatherEnabled,
        musicEnabled: activeSave.musicEnabled ?? retroSettings.musicEnabled,
        sfxEnabled: activeSave.sfxEnabled ?? retroSettings.sfxEnabled,
        rosterLimit:
          activeSave.rosterLimit === 10 || activeSave.rosterLimit === 30
            ? activeSave.rosterLimit
            : retroSettings.rosterLimit,
        driveDirection: activeSave.driveDirection ?? retroSettings.driveDirection,
        difficulty: (activeSave.difficulty?.toUpperCase() as DifficultyMode) || retroSettings.difficulty,
        replaysMode: activeSave.replaysMode ?? retroSettings.replaysMode,
        broadcastNetwork: activeSave.preferredNetwork ?? retroSettings.broadcastNetwork,
      }
    : retroSettings;

  if (authChecking) {
    return (
      <div className="w-full h-full bg-[#392751] text-white flex items-center justify-center px-4 overflow-hidden">
        <div className="rb-panel px-6 py-5 text-[10px] text-[#E8C14B] rb-shadow">
          LOADING RETRO BOWL...
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <>
        <AccountGateView onAuthenticated={handleAccountAuthenticated} />
        {effectiveSettings.scanlines && (
          <div className="fixed inset-0 pointer-events-none z-[60] rb-scanlines" />
        )}
      </>
    );
  }

  if (showModeSelect) {
    return (
      <>
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportInputChange}
          className="hidden"
        />
        <ModeSelectView
          account={account}
          saveCount={saves.length}
          onPickCareer={() => {
            selectActiveSave(null);
            setInMatch(false);
            setActiveMatchGame(null);
            setTab('HUB');
            setAppMode('CAREER');
            setShowModeSelect(false);
          }}
          onPickOnline={() => {
            setAppMode('ONLINE');
            setShowModeSelect(false);
          }}
          onPickExhibition={() => {
            setAppMode('EXHIBITION');
            setShowModeSelect(false);
          }}
          onPickLeagues={() => {
            setAppMode('LEAGUES');
            setShowModeSelect(false);
          }}
          onPickCustom={() => {
            setAppMode('CUSTOM');
            setShowModeSelect(false);
          }}
          onPickRankings={() => {
            setAppMode('RANKINGS');
            setShowModeSelect(false);
          }}
          onSignOut={handleSignOutAccount}
          onUpdateDisplayName={handleUpdateDisplayName}
          onExportBackup={handleExportBackup}
          onImportBackup={() => importInputRef.current?.click()}
          backupNotice={backupNotice}
        />
        {effectiveSettings.scanlines && (
          <div className="fixed inset-0 pointer-events-none z-[60] rb-scanlines" />
        )}
        <OfflineIndicator />
      </>
    );
  }

  const isCareerMatchView = appMode === 'CAREER' && inMatch && Boolean(activeMatchGame);
  const showCareerBottomNav =
    appMode === 'CAREER' && Boolean(activeSave) && !inMatch && !isOffseason;

  // Full-bleed live engine / MatchDay wrapper
  if (isCareerMatchView && activeSave && activeMatchGame) {
    return (
      <div
        className="rb-stage-screen w-full h-full text-white flex flex-col overflow-hidden"
        style={{ ['--rb-stage-bg' as string]: stageBg, backgroundColor: stageBg }}
      >
        <MatchDayView
          save={activeSave}
          game={activeMatchGame}
          onSaveMatchResult={handleSaveMatchResult}
          onFinishGame={handleFinishMatch}
          onUpdateSave={updateActiveSave}
          onAbortMatch={() => {
            setInMatch(false);
            setActiveMatchGame(null);
          }}
          onOpenOptions={() => setShowOptions(true)}
        />
        <OptionsModal
          isOpen={showOptions}
          settings={effectiveSettings}
          onUpdateSettings={handleUpdateRetroSettings}
          onExitGame={() => handleSaveAndExitCareer('MAIN_MENU')}
          onExportSaveJson={() => exportAccountBackupJson(account, saves)}
          onImportSaveJson={(jsonStr) => {
            try {
              const { saves: importedSaves } = importAccountBackupJson(jsonStr);
              const cleanedImported = importedSaves.map(sanitizeCareerSave);
              const importedIds = new Set(cleanedImported.map((s) => s.id));
              const merged = [...cleanedImported, ...saves.filter((s) => !importedIds.has(s.id))];
              setSaves(merged);
              persistSaves(merged);
              if (importedSaves[0]) selectActiveSave(importedSaves[0].id);
              void syncSavesToServer(merged);
              return true;
            } catch {
              return false;
            }
          }}
          onClose={() => setShowOptions(false)}
        />
        {effectiveSettings.scanlines && (
          <div className="fixed inset-0 pointer-events-none z-[60] rb-scanlines" />
        )}
        <OfflineIndicator />
      </div>
    );
  }

  return (
    <div
      className="rb-stage-screen w-full h-full text-white flex flex-col overflow-hidden"
      style={{ ['--rb-stage-bg' as string]: stageBg, backgroundColor: stageBg }}
    >
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportInputChange}
        className="hidden"
      />

      {/* Edge-to-Edge Fullscreen Retro Bowl Viewport */}
      <div
        className="rb-viewport-frame w-full h-full flex-1 min-h-0 flex flex-col overflow-hidden"
        style={{ ['--rb-stage-bg' as string]: stageBg, backgroundColor: stageBg }}
      >
        {/* Crisp Retro Bowl Top Header Strip (hidden in Career mode so Hub/Creator headers are never clipped) */}
        {appMode !== 'CAREER' && (
        <header className="border-b-2 border-[#715586] bg-[#2E1A39] shrink-0 z-30 shadow-[0_2px_0_rgba(0,0,0,0.4)]">
          <div className="px-3 h-11 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  runWithForfeitGuard(() => {
                    selectActiveSave(null);
                    setInMatch(false);
                    setActiveMatchGame(null);
                    setTab('HUB');
                    setAppMode('CAREER');
                  });
                }}
                className="text-[9px] sm:text-[10px] text-[#E8C14B] whitespace-nowrap shrink-0 hover:text-white rb-shadow cursor-pointer"
              >
                ★ RETRO BOWL
              </button>
            </div>

            <nav className="hidden md:flex items-center gap-1.5 text-[8px]">
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  runWithForfeitGuard(() => {
                    selectActiveSave(null);
                    setInMatch(false);
                    setActiveMatchGame(null);
                    setTab('HUB');
                    setAppMode('CAREER');
                  });
                }}
                className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1"
              >
                CAREER
              </button>
              {(
                [
                  { id: 'ONLINE', label: 'ARENA' },
                  { id: 'EXHIBITION', label: 'EXHIBITION' },
                  { id: 'LEAGUES', label: 'LEAGUES' },
                  { id: 'CUSTOM', label: 'CUSTOM' },
                  { id: 'RANKINGS', label: 'RANKS' },
                ] as const
              ).map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    if (nav.id === appMode) return;
                    runWithForfeitGuard(() => setAppMode(nav.id));
                  }}
                  className={`rb-pixel-btn px-2.5 py-1 ${
                    appMode === nav.id ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
                  }`}
                  style={appMode === nav.id ? { textShadow: 'none' } : undefined}
                >
                  {nav.label}
                </button>
              ))}
            </nav>

            <div className="shrink-0 flex items-center gap-1.5 text-[8px]">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setShowOptions(true);
                }}
                title="Options"
                className="rb-pixel-btn bg-[#4A325A] text-white px-2 py-1"
              >
                OPT
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  runWithForfeitGuard(() => setShowModeSelect(true));
                }}
                className="rb-pixel-btn bg-[#E8C14B] text-black px-2.5 py-1 font-bold"
                style={{ textShadow: 'none' }}
              >
                ◀ MODES
              </button>
              <button
                type="button"
                onClick={() => runWithForfeitGuard(handleSignOutAccount)}
                className="rb-pixel-btn bg-[#B83434] text-white px-2 py-1"
              >
                EXIT
              </button>
            </div>
          </div>

          <div className="md:hidden border-t border-[#715586]/60 px-3 py-1 flex items-center gap-1.5 overflow-x-auto text-[8px]">
            <button
              type="button"
              onClick={() => runWithForfeitGuard(() => setShowModeSelect(true))}
              className="px-2 py-0.5 border-2 border-white whitespace-nowrap bg-[#E8C14B] text-black font-bold"
            >
              ◀ MODES
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                runWithForfeitGuard(() => {
                  selectActiveSave(null);
                  setInMatch(false);
                  setActiveMatchGame(null);
                  setTab('HUB');
                  setAppMode('CAREER');
                });
              }}
              className="px-2 py-0.5 border-2 border-white whitespace-nowrap bg-[#4A325A] text-white"
            >
              CAREER
            </button>
            <button
              type="button"
              onClick={() => {
                if (appMode !== 'ONLINE') runWithForfeitGuard(() => setAppMode('ONLINE'));
              }}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'ONLINE' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              ARENA
            </button>
            <button
              type="button"
              onClick={() => {
                if (appMode !== 'EXHIBITION') runWithForfeitGuard(() => setAppMode('EXHIBITION'));
              }}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'EXHIBITION' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              EXHIBITION
            </button>
            <button
              type="button"
              onClick={() => {
                if (appMode !== 'LEAGUES') runWithForfeitGuard(() => setAppMode('LEAGUES'));
              }}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'LEAGUES' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              LEAGUES
            </button>
            <button
              type="button"
              onClick={() => {
                if (appMode !== 'CUSTOM') runWithForfeitGuard(() => setAppMode('CUSTOM'));
              }}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'CUSTOM' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              CUSTOM
            </button>
            <button
              type="button"
              onClick={() => {
                if (appMode !== 'RANKINGS') runWithForfeitGuard(() => setAppMode('RANKINGS'));
              }}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'RANKINGS' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              RANKS
            </button>
          </div>
        </header>
        )}

        {backupNotice && (
          <div className="px-3 pt-2">
            <div
              className={`px-3 py-1.5 border-2 text-[8px] shadow-[3px_3px_0_#000] ${
                backupNotice.kind === 'ok'
                  ? 'bg-[#062B66] border-[#39B44A] text-[#39B44A]'
                  : 'bg-[#C82323] border-white text-white'
              }`}
            >
              {backupNotice.text}
            </div>
          </div>
        )}

        {/* Viewport Content Body */}
        <main
          className="flex-1 flex flex-col min-h-0 overflow-y-auto overflow-x-hidden"
          style={{ backgroundColor: stageBg }}
        >
          {appMode === 'ONLINE' ? (
            <OnlineArenaView
              activeSave={activeSave}
              account={account}
              replaysMode={effectiveSettings.replaysMode}
              onAccountUpdated={setAccount}
              onCompetitiveMatchChange={setCompetitiveGuard}
              onOpenRankings={() => runWithForfeitGuard(() => setAppMode('RANKINGS'))}
              onGoCareerOrExhibition={() => runWithForfeitGuard(() => setAppMode('EXHIBITION'))}
            />
          ) : appMode === 'EXHIBITION' ? (
            <ExhibitionSetupView
              account={account}
              onAccountUpdated={setAccount}
              replaysMode={effectiveSettings.replaysMode}
              onBack={() => {
                setAppMode('CAREER');
                setShowModeSelect(true);
              }}
            />
          ) : appMode === 'LEAGUES' ? (
            <LeaguesTourneysView
              account={account}
              activeSave={activeSave}
              onAccountUpdated={setAccount}
              onCompetitiveMatchChange={setCompetitiveGuard}
              onBack={() => {
                runWithForfeitGuard(() => {
                  setAppMode('CAREER');
                  setShowModeSelect(true);
                });
              }}
            />
          ) : appMode === 'CUSTOM' ? (
            <CustomLeagueBuilderView
              onBack={() => {
                setAppMode('CAREER');
                setShowModeSelect(true);
              }}
            />
          ) : appMode === 'RANKINGS' ? (
            <RankingsView
              activeSave={activeSave}
              account={account}
              onAccountUpdated={setAccount}
            />
          ) : !activeSave ? (
            <CareerCreator
              saves={saves}
              onSelectSave={(id) => {
                selectActiveSave(id);
                setTab('HUB');
              }}
              onDeleteSave={handleDeleteSave}
              onCreateSave={handleCreateSave}
              onOpenModes={() => setShowModeSelect(true)}
              onOpenOptions={() => setShowOptions(true)}
            />
          ) : isOffseason ? (
            <OffseasonView
              save={activeSave}
              onUpdateSave={updateActiveSave}
              onReturnHome={() => handleSaveAndExitCareer('SLOTS')}
            />
          ) : tab === 'CLUBHOUSE' ? (
            <RosterStandingsView
              save={activeSave}
              initialView="ROSTER"
              initialRosterSubTab={clubhouseSubTab}
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('HUB')}
            />
          ) : tab === 'SCHEDULE' ? (
            <RosterStandingsView
              save={activeSave}
              initialView="SCHEDULE"
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('HUB')}
            />
          ) : tab === 'NON_CONF' ? (
            <RosterStandingsView
              save={activeSave}
              initialView="NON_CONF"
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('HUB')}
            />
          ) : tab === 'STANDINGS' ? (
            <RosterStandingsView
              save={activeSave}
              initialView="LEAGUE"
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('HUB')}
            />
          ) : tab === 'FRONT_OFFICE' ? (
            <FrontOfficeView
              key={frontOfficeInitialSection ?? 'default'}
              save={activeSave}
              initialSection={frontOfficeInitialSection}
              onUpdateSave={updateActiveSave}
              onGoHome={() => {
                setFrontOfficeInitialSection(null);
                setTab('HUB');
              }}
              onOpenOnlineArena={() => setAppMode('ONLINE')}
              onOpenNonConfScheduler={() => setTab('NON_CONF')}
              onOpenJobSecurity={
                activeSave.careerMode === 'COACH' ? () => setTab('JOB_SECURITY') : undefined
              }
              onOpenYearbook={() => setTab('HALL_OF_FAME')}
              onOpenCoachDev={
                activeSave.careerMode === 'COACH' ? () => setTab('COACH_DEV') : undefined
              }
              onOpenAvailableStaff={
                activeSave.careerMode === 'COACH' ? () => setTab('AVAILABLE_STAFF') : undefined
              }
            />
          ) : tab === 'JOB_SECURITY' && activeSave.careerMode === 'COACH' ? (
            <JobSecurityView
              save={activeSave}
              stageBg={stageBg}
              onBack={() => setTab('FRONT_OFFICE')}
            />
          ) : tab === 'COACH_DEV' && activeSave.careerMode === 'COACH' ? (
            <CoachDevelopmentView
              save={activeSave}
              stageBg={stageBg}
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('FRONT_OFFICE')}
            />
          ) : tab === 'AVAILABLE_STAFF' && activeSave.careerMode === 'COACH' ? (
            <AvailableStaffView
              save={activeSave}
              stageBg={stageBg}
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('FRONT_OFFICE')}
            />
          ) : tab === 'HALL_OF_FAME' ? (
            <HallOfFameRecordsView
              save={activeSave}
              initialTab="ACHIEVEMENTS"
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('HUB')}
            />
          ) : tab === 'TROPHY_CASE' ? (
            <HallOfFameRecordsView
              save={activeSave}
              initialTab="TROPHY_CASE"
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('HUB')}
            />
          ) : tab === 'PLAYBOOK' ? (
            <PlaybookView
              playbook={activeSave.customPlaybook}
              onUpdatePlaybook={(nextPb) =>
                updateActiveSave({ ...activeSave, customPlaybook: nextPb })
              }
              onClose={() => setTab('HUB')}
            />
          ) : tab === 'LIFE' ? (
            <LifeAndLegacyView
              save={activeSave}
              onUpdateSave={updateActiveSave}
              onBack={() => setTab('HUB')}
            />
          ) : tab === 'PHONE' ? (
            <PhoneView
              key={phoneInitialApp}
              save={activeSave}
              initialApp={phoneInitialApp}
              onUpdateSave={updateActiveSave}
              onOpenLifestyleShop={() => setTab('LIFE')}
              onBack={() => setTab('HUB')}
            />
          ) : activeSave.careerMode === 'COMMISSIONER' ? (
            <CommissionerHubView
              save={activeSave}
              onUpdateSave={updateActiveSave}
              onOpenOptions={() => setShowOptions(true)}
              onSaveAndExit={() => handleSaveAndExitCareer('MAIN_MENU')}
              onOpenSaveSlots={() => handleSaveAndExitCareer('SLOTS')}
            />
          ) : (
            <CareerHub
              save={activeSave}
              onUpdateSave={updateActiveSave}
              onOpenRoster={() => {
                setClubhouseSubTab('ROSTER');
                setTab('CLUBHOUSE');
              }}
              onOpenDepthChart={() => {
                setClubhouseSubTab('DEPTH_CHART');
                setTab('CLUBHOUSE');
              }}
              onOpenStandings={() => setTab('STANDINGS')}
              onOpenFrontOffice={() => {
                setFrontOfficeInitialSection(null);
                setTab('FRONT_OFFICE');
              }}
              onOpenFrontOfficeSection={(section) => {
                setFrontOfficeInitialSection(section);
                setTab('FRONT_OFFICE');
              }}
              onOpenJobSecurity={
                activeSave.careerMode === 'COACH' ? () => setTab('JOB_SECURITY') : undefined
              }
              onOpenCoachDev={
                activeSave.careerMode === 'COACH' ? () => setTab('COACH_DEV') : undefined
              }
              onOpenAvailableStaff={
                activeSave.careerMode === 'COACH' ? () => setTab('AVAILABLE_STAFF') : undefined
              }
              onOpenRecruiting={() => {
                setFrontOfficeInitialSection('PORTAL');
                setTab('FRONT_OFFICE');
              }}
              onOpenHallOfFame={() => setTab('HALL_OF_FAME')}
              onOpenTrophyCase={() => setTab('TROPHY_CASE')}
              onOpenNonConfScheduler={() => setTab('NON_CONF')}
              onOpenPlaybook={() => setTab('PLAYBOOK')}
              onOpenShop={() => setTab('LIFE')}
              onOpenPhone={(app) => {
                setPhoneInitialApp(app ?? 'HOME_GRID');
                setTab('PHONE');
              }}
              onOpenOptions={() => setShowOptions(true)}
              onSaveAndExit={() => handleSaveAndExitCareer('MAIN_MENU')}
              onOpenSaveSlots={() => handleSaveAndExitCareer('SLOTS')}
              onPlayGame={() => {
                if (nextGame) {
                  setActiveMatchGame(nextGame);
                  setInMatch(true);
                }
              }}
              onCommitGamecast={(myScore, oppScore, gcStats, gameRating) => {
                const fullStats: StatLine = {
                  games: 1,
                  passAtt: Math.max(10, Math.round((gcStats.passYards ?? 0) / 8)),
                  passComp: Math.max(6, Math.round((gcStats.passYards ?? 0) / 12)),
                  passYards: gcStats.passYards ?? 0,
                  passTD: gcStats.passTD ?? 0,
                  interceptions: gcStats.interceptions ?? 0,
                  rushAtt: Math.max(4, Math.round((gcStats.rushYards ?? 0) / 4.5)),
                  rushYards: gcStats.rushYards ?? 0,
                  rushTD: gcStats.rushTD ?? 0,
                  receptions: 0,
                  targets: 0,
                  recYards: 0,
                  recTD: 0,
                  blocks: 0,
                  pancakes: 0,
                  sacksAllowed: 0,
                  tackles: gcStats.tackles ?? 0,
                  tfl: 0,
                  sacks: 0,
                  defInt: 0,
                  passDeflections: 0,
                  forcedFumbles: 0,
                  fgMade: 0,
                  fgAtt: 0,
                  fgLong: 0,
                  xpMade: 0,
                  xpAtt: 0,
                  fumbles: 0,
                  longestPlay: 0,
                  mvpAwards: 0,
                };
                handleSaveMatchResult(myScore, oppScore, fullStats, gameRating, { wasSimmed: true });
              }}
            />
          )}
        </main>
      </div>

      <OptionsModal
        isOpen={showOptions}
        settings={effectiveSettings}
        onUpdateSettings={handleUpdateRetroSettings}
        onExitGame={() => handleSaveAndExitCareer('MAIN_MENU')}
        onExportSaveJson={() => exportAccountBackupJson(account, saves)}
        onImportSaveJson={(jsonStr) => {
          try {
            const { saves: importedSaves } = importAccountBackupJson(jsonStr);
            const cleanedImported = importedSaves.map(sanitizeCareerSave);
            const importedIds = new Set(cleanedImported.map((s) => s.id));
            const merged = [...cleanedImported, ...saves.filter((s) => !importedIds.has(s.id))];
            setSaves(merged);
            persistSaves(merged);
            if (importedSaves[0]) selectActiveSave(importedSaves[0].id);
            void syncSavesToServer(merged);
            return true;
          } catch {
            return false;
          }
        }}
        onClose={() => setShowOptions(false)}
      />

      {/* Competitive Match Forfeit Navigation Warning Modal */}
      {pendingNavExit && competitiveGuard && (
        <div className="fixed inset-0 z-[80] bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#7F1D1D] border-2 border-[#E8C14B] shadow-[4px_4px_0_#000] max-w-md w-full p-5 space-y-4 text-center">
            <div className="text-xs text-[#E8C14B] rb-shadow">FORFEIT WARNING</div>
            <div className="text-[9px] text-white leading-relaxed">
              {competitiveGuard.label}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setPendingNavExit(null)}
                className="rb-pixel-btn py-3 bg-[#39B44A] text-white text-[9px]"
              >
                STAY IN GAME
              </button>
              <button
                type="button"
                onClick={() => {
                  const navFn = pendingNavExit;
                  setPendingNavExit(null);
                  competitiveGuard.onForfeit();
                  navFn();
                }}
                className="rb-pixel-btn py-3 bg-[#C82323] text-[#E8C14B] text-[9px]"
              >
                FORFEIT (L)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-game News popup (Around the Nation / Final Score) */}
      {appMode === 'CAREER' && activeSave && !inMatch && !isOffseason && activeSave.pendingNewsPopup && (
        <NewsPopupModal
          popup={activeSave.pendingNewsPopup}
          stageBg={stageBg}
          onContinue={() => updateActiveSave({ ...activeSave, pendingNewsPopup: null })}
          onOpenLeagueNews={() => {
            updateActiveSave({ ...activeSave, pendingNewsPopup: null });
            setTab('STANDINGS');
          }}
        />
      )}

      {/* Season-start AD / Owner Goals popup for Coach Mode (shows FIRST before Fantasy Draft prompt) */}
      {appMode === 'CAREER' &&
        activeSave &&
        !inMatch &&
        !isOffseason &&
        !activeSave.pendingNewsPopup &&
        activeSave.careerMode === 'COACH' &&
        activeSave.adGoalsSeenSeason !== activeSave.seasonNumber && (
          <AdGoalsPopupModal
            save={activeSave}
            stageBg={stageBg}
            onContinue={() =>
              updateActiveSave({ ...activeSave, adGoalsSeenSeason: activeSave.seasonNumber })
            }
            onOpenJobSecurity={() => {
              updateActiveSave({ ...activeSave, adGoalsSeenSeason: activeSave.seasonNumber });
              setTab('JOB_SECURITY');
            }}
          />
        )}

      {/* Immediately AFTER Job Security (or first thing for Player Mode in S1 Wk1): Ask Current Rosters vs Full League Fantasy Draft */}
      {appMode === 'CAREER' &&
        activeSave &&
        !inMatch &&
        !isOffseason &&
        !activeSave.pendingNewsPopup &&
        !activeSave.pendingFantasyDraft &&
        !activeSave.rosterSetupPrompted &&
        activeSave.seasonNumber === 1 &&
        activeSave.week === 1 &&
        activeSave.careerMode !== 'COMMISSIONER' &&
        (activeSave.careerMode !== 'COACH' || activeSave.adGoalsSeenSeason === activeSave.seasonNumber) && (
          <div className="fixed inset-0 z-[70] bg-black/85 flex items-center justify-center p-4 select-none">
            <div className="w-full max-w-lg bg-[#24132E] border-4 border-[#E8C14B] shadow-[6px_6px_0_#000] p-5 space-y-4">
              <div className="text-center space-y-1.5">
                <div className="text-[9px] text-[#38BDF8] tracking-widest">
                  SEASON 1 · STARTING ROSTER SETUP
                </div>
                <h2 className="text-base sm:text-lg text-[#E8C14B] rb-shadow">
                  CURRENT ROSTERS OR FANTASY DRAFT?
                </h2>
                <p className="text-[10px] text-white/85 normal-case leading-relaxed">
                  {activeSave.era === 'NFL'
                    ? 'Choose whether to keep real current NFL team lineups or kick off a full 32-team snake fantasy draft across every franchise.'
                    : activeSave.era === 'COLLEGE'
                      ? 'Choose whether to play with real current college rosters or run a full-subdivision snake fantasy draft against every school.'
                      : 'Choose whether to start with the current varsity roster or redraft your whole school league from scratch.'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    updateActiveSave({
                      ...activeSave,
                      rosterSetupPrompted: true,
                      pendingFantasyDraft: false,
                    });
                  }}
                  className="bg-[#1D0F26] border-2 border-white hover:border-[#E8C14B] p-3.5 text-left space-y-1 cursor-pointer transition-colors"
                >
                  <div className="text-[11px] text-[#E8C14B] font-bold">CURRENT ROSTERS</div>
                  <div className="text-[9px] text-white/80 normal-case leading-snug">
                    Keep existing real rosters and jump straight into Week 1.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateActiveSave({
                      ...activeSave,
                      roster: [],
                      duoChemistry: [],
                      rosterSetupPrompted: true,
                      pendingFantasyDraft: true,
                    });
                  }}
                  className="bg-[#13311E] border-2 border-[#4ADE80] hover:brightness-110 p-3.5 text-left space-y-1 cursor-pointer transition-all"
                >
                  <div className="text-[11px] text-[#4ADE80] font-bold">FULL FANTASY DRAFT</div>
                  <div className="text-[9px] text-white/90 normal-case leading-snug">
                    Full-league snake draft with every team filling a complete roster.
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

      {effectiveSettings.scanlines && (
        <div className="fixed inset-0 pointer-events-none z-[60] rb-scanlines" />
      )}
      <OfflineIndicator />
    </div>
  );
}
