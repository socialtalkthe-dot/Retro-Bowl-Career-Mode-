import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { CareerSave, DifficultyMode, ScheduleGame, StatLine } from './types/career';
import { applyMatchOutcome, sanitizeCareerSave } from './engine/careerEngine';
import { CareerCreator } from './components/career/CareerCreator';
import { CareerHub } from './components/career/CareerHub';
import { RosterStandingsView } from './components/career/RosterStandingsView';
import { FrontOfficeView } from './components/career/FrontOfficeView';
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
  | 'HALL_OF_FAME'
  | 'TROPHY_CASE'
  | 'PLAYBOOK'
  | 'LIFE'
  | 'PHONE';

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
  const [appMode, setAppMode] = useState<AppMode>('CAREER');
  const [tab, setTab] = useState<NavTab>('HUB');
  const [phoneInitialApp, setPhoneInitialApp] = useState<PhoneAppId>('HOME_GRID');
  const [clubhouseSubTab, setClubhouseSubTab] = useState<'ROSTER' | 'DEPTH_CHART'>('ROSTER');
  const [inMatch, setInMatch] = useState(false);
  const [activeMatchGame, setActiveMatchGame] = useState<ScheduleGame | null>(null);
  const [account, setAccount] = useState<PlayerAccount | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [showModeSelect, setShowModeSelect] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [retroSettings, setRetroSettings] = useState<AppRetroSettings>(loadRetroSettings);
  const [backupNotice, setBackupNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const savesRef = useRef<CareerSave[]>(saves);
  savesRef.current = saves;
  const activeSaveIdRef = useRef<string | null>(activeSaveId);
  activeSaveIdRef.current = activeSaveId;
  const lastLocalMutationTsRef = useRef<number>(0);

  const persistSaves = (nextSaves: CareerSave[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSaves));
    } catch {
      // Ignore quota issues
    }
  };

  const commitSaves = (updater: (prev: CareerSave[]) => CareerSave[]) => {
    lastLocalMutationTsRef.current = Date.now();
    setSaves((prev) => {
      const updated = updater(prev);
      savesRef.current = updated;
      persistSaves(updated);
      return updated;
    });
  };

  const selectActiveSave = (id: string | null) => {
    activeSaveIdRef.current = id;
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

  const activeSave = saves.find((s) => s.id === activeSaveId) ?? null;
  const stageBg = getStageBgColor(activeSave, appMode);

  useEffect(() => {
    document.documentElement.style.setProperty('--rb-stage-bg', stageBg);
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
      if (acc.saves && acc.saves.length > 0 && Date.now() - lastLocalMutationTsRef.current > 15000) {
        const cleanedSaves = acc.saves.map(sanitizeCareerSave);
        savesRef.current = cleanedSaves;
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
      setShowModeSelect(true);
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
      if (Date.now() - lastLocalMutationTsRef.current < 15000) return;
      const latest = await fetchCurrentAccount();
      if (latest) {
        setAccount(latest);
        if (
          latest.saves &&
          latest.saves.length > 0 &&
          Date.now() - lastLocalMutationTsRef.current >= 15000
        ) {
          const cleanedSaves = latest.saves.map(sanitizeCareerSave);
          savesRef.current = cleanedSaves;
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

  const updateActiveSave = (nextOrFn: CareerSave | ((prev: CareerSave) => CareerSave)) => {
    const targetId =
      typeof nextOrFn === 'function' ? activeSaveIdRef.current : nextOrFn.id;
    commitSaves((prev) =>
      prev.map((s) => {
        if (s.id !== targetId) return s;
        return typeof nextOrFn === 'function' ? nextOrFn(s) : nextOrFn;
      })
    );
  };

  const handleUpdateRetroSettings = (patch: Partial<AppRetroSettings>) => {
    retroAudio.play('click');
    const merged = saveGlobalRetroSettings({ ...retroSettings, ...patch });
    setRetroSettings(merged);
    if (activeSaveIdRef.current) {
      updateActiveSave((s) => ({
        ...s,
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
        useCustomPlaybook: merged.useCustomPlaybook,
      }));
    }
  };

  const handleSaveAndExitCareer = (dest: 'MAIN_MENU' | 'SLOTS' = 'MAIN_MENU') => {
    retroAudio.play('click');
    const latestSaves = savesRef.current;
    persistSaves(latestSaves);
    if (account) {
      void syncSavesToServer(latestSaves);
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
      useCustomPlaybook: retroSettings.useCustomPlaybook ?? true,
    };
    commitSaves((prev) => {
      const next = [...prev];
      if (typeof targetSlotIndex === 'number' && targetSlotIndex >= 0 && targetSlotIndex < 5) {
        const clampedIdx = Math.min(targetSlotIndex, next.length);
        next.splice(clampedIdx, 0, enriched);
      } else {
        next.unshift(enriched);
      }
      return next.slice(0, 5);
    });
    selectActiveSave(enriched.id);
    setAppMode('CAREER');
    setTab('HUB');
    setInMatch(false);
  };

  const handleDeleteSave = (saveId: string) => {
    retroAudio.play('click');
    commitSaves((prev) => prev.filter((s) => s.id !== saveId));
    if (activeSaveIdRef.current === saveId) {
      selectActiveSave(null);
      setInMatch(false);
    }
  };

  const handleSaveMatchResult = (
    myScore: number,
    oppScore: number,
    matchStats: StatLine,
    gameRating: number,
    matchMeta?: { redRouteCompletions?: number; redRouteInts?: number }
  ) => {
    const currentId = activeSaveIdRef.current;
    const latestActive = savesRef.current.find((s) => s.id === currentId);
    if (!latestActive) return;
    const updated = applyMatchOutcome(latestActive, myScore, oppScore, matchStats, gameRating, matchMeta);
    let nextSavesSnapshot: CareerSave[] = savesRef.current;
    commitSaves((prev) => {
      nextSavesSnapshot = prev.map((s) => (s.id === updated.id ? updated : s));
      return nextSavesSnapshot;
    });
    if (account) {
      void syncSavesToServer(nextSavesSnapshot).then((updatedAcc) => {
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
    matchMeta?: { redRouteCompletions?: number; redRouteInts?: number }
  ) => {
    if (!alreadySaved) {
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
        useCustomPlaybook: activeSave.useCustomPlaybook ?? retroSettings.useCustomPlaybook ?? true,
      }
    : retroSettings;

  if (authChecking) {
    return (
      <div className="w-screen h-screen bg-[#2855FF] text-white flex items-center justify-center px-4 overflow-hidden">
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

  // Full-bleed live engine / MatchDay wrapper
  if (isCareerMatchView && activeSave && activeMatchGame) {
    return (
      <div
        className="rb-stage-screen w-screen h-screen text-white flex flex-col overflow-hidden"
        style={{ ['--rb-stage-bg' as string]: stageBg }}
      >
        <MatchDayView
          save={activeSave}
          game={activeMatchGame}
          useCustomPlaybook={effectiveSettings.useCustomPlaybook}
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
      className="rb-stage-screen w-screen h-screen text-white flex flex-col overflow-hidden"
      style={{ ['--rb-stage-bg' as string]: stageBg }}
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
        style={{ ['--rb-stage-bg' as string]: stageBg }}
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
                  selectActiveSave(null);
                  setInMatch(false);
                  setActiveMatchGame(null);
                  setTab('HUB');
                  setAppMode('CAREER');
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
                  selectActiveSave(null);
                  setInMatch(false);
                  setActiveMatchGame(null);
                  setTab('HUB');
                  setAppMode('CAREER');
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
                    setAppMode(nav.id);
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
                  setShowModeSelect(true);
                }}
                className="rb-pixel-btn bg-[#E8C14B] text-black px-2.5 py-1 font-bold"
                style={{ textShadow: 'none' }}
              >
                ◀ MODES
              </button>
              <button
                type="button"
                onClick={handleSignOutAccount}
                className="rb-pixel-btn bg-[#B83434] text-white px-2 py-1"
              >
                EXIT
              </button>
            </div>
          </div>

          <div className="md:hidden border-t border-[#715586]/60 px-3 py-1 flex items-center gap-1.5 overflow-x-auto text-[8px]">
            <button
              type="button"
              onClick={() => setShowModeSelect(true)}
              className="px-2 py-0.5 border-2 border-white whitespace-nowrap bg-[#E8C14B] text-black font-bold"
            >
              ◀ MODES
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                selectActiveSave(null);
                setInMatch(false);
                setActiveMatchGame(null);
                setTab('HUB');
                setAppMode('CAREER');
              }}
              className="px-2 py-0.5 border-2 border-white whitespace-nowrap bg-[#4A325A] text-white"
            >
              CAREER
            </button>
            <button
              type="button"
              onClick={() => setAppMode('ONLINE')}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'ONLINE' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              ARENA
            </button>
            <button
              type="button"
              onClick={() => setAppMode('EXHIBITION')}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'EXHIBITION' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              EXHIBITION
            </button>
            <button
              type="button"
              onClick={() => setAppMode('LEAGUES')}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'LEAGUES' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              LEAGUES
            </button>
            <button
              type="button"
              onClick={() => setAppMode('CUSTOM')}
              className={`px-2 py-0.5 border-2 border-white whitespace-nowrap ${
                appMode === 'CUSTOM' ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              CUSTOM
            </button>
            <button
              type="button"
              onClick={() => setAppMode('RANKINGS')}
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
        <main className="flex-1 flex flex-col min-h-0 overflow-y-auto">
          {appMode === 'ONLINE' ? (
            <OnlineArenaView
              activeSave={activeSave}
              account={account}
              replaysMode={effectiveSettings.replaysMode}
              onAccountUpdated={setAccount}
              onOpenRankings={() => setAppMode('RANKINGS')}
              onGoCareerOrExhibition={() => setAppMode('EXHIBITION')}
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
              onBack={() => {
                setAppMode('CAREER');
                setShowModeSelect(true);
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
              save={activeSave}
              onUpdateSave={updateActiveSave}
              onGoHome={() => setTab('HUB')}
              onOpenOnlineArena={() => setAppMode('ONLINE')}
              onOpenNonConfScheduler={() => setTab('NON_CONF')}
            />
          ) : tab === 'HALL_OF_FAME' ? (
            <HallOfFameRecordsView
              save={activeSave}
              initialTab="RECORDS"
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
                updateActiveSave((s) => ({ ...s, customPlaybook: nextPb }))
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
              onOpenFrontOffice={() => setTab('FRONT_OFFICE')}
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

      {effectiveSettings.scanlines && (
        <div className="fixed inset-0 pointer-events-none z-[60] rb-scanlines" />
      )}
      <OfflineIndicator />
    </div>
  );
}
