import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { CareerSave, DifficultyMode, ScheduleGame, StatLine } from './types/career';
import { applyMatchOutcome } from './engine/careerEngine';
import { CareerCreator } from './components/career/CareerCreator';
import { CareerHub } from './components/career/CareerHub';
import { RosterStandingsView } from './components/career/RosterStandingsView';
import { FrontOfficeView } from './components/career/FrontOfficeView';
import { HallOfFameRecordsView } from './components/career/HallOfFameRecordsView';
import { LifeAndLegacyView } from './components/career/LifeAndLegacyView';
import { OffseasonView } from './components/career/OffseasonView';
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
import { getTeamById } from './data/teams';
import {
  clearStoredAccountToken,
  createOrLoadGuestAccount,
  exportAccountBackupJson,
  fetchCurrentAccount,
  importAccountBackupJson,
  PlayerAccount,
  syncSavesToServer,
} from './services/accountService';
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
type NavTab = 'HUB' | 'CLUBHOUSE' | 'STANDINGS' | 'FRONT_OFFICE' | 'HALL_OF_FAME' | 'LIFE';

const DEFAULT_SETTINGS: AppRetroSettings = DEFAULT_RETRO_SETTINGS;

function loadRetroSettings(): AppRetroSettings {
  return loadGlobalRetroSettings();
}

export default function App() {
  const [saves, setSaves] = useState<CareerSave[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CareerSave[]) : [];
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
      if (acc.saves && acc.saves.length > 0) {
        setSaves(acc.saves);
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
      const latest = await fetchCurrentAccount();
      if (latest) {
        setAccount(latest);
        if (latest.saves && latest.saves.length > 0) {
          setSaves(latest.saves);
          persistSaves(latest.saves);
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
      setSaves(acc.saves);
      persistSaves(acc.saves);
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
      const importedIds = new Set(importedSaves.map((s) => s.id));
      const merged = [...importedSaves, ...saves.filter((s) => !importedIds.has(s.id))];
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
      quarterLength: retroSettings.quarterMinutes,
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
    gameRating: number
  ) => {
    if (!activeSave) return;
    const updated = applyMatchOutcome(activeSave, myScore, oppScore, matchStats, gameRating);
    updateActiveSave(updated);
  };

  const handleFinishMatch = (
    myScore: number,
    oppScore: number,
    matchStats: StatLine,
    gameRating: number,
    alreadySaved = false
  ) => {
    if (activeSave && !alreadySaved) {
      const updated = applyMatchOutcome(activeSave, myScore, oppScore, matchStats, gameRating);
      updateActiveSave(updated);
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
      <div className="min-h-screen bg-[#2C68FF] text-white flex items-center justify-center px-4">
        <div className="rb-panel px-6 py-5 text-[10px] text-[#D2D20A] rb-shadow">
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

  return (
    <div
      className="rb-stage-screen text-white flex flex-col"
      style={{ ['--rb-stage-bg' as string]: stageBg }}
    >
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportInputChange}
        className="hidden"
      />

      {/* Crisp Retro Bowl Top Navigation Bar */}
      {!(appMode === 'CAREER' && inMatch) && (
        <header className="border-b-2 border-white bg-[#05326E] sticky top-0 z-30">
          <div className="max-w-[1220px] mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setAppMode('CAREER');
                  setInMatch(false);
                  setTab('HUB');
                }}
                className="text-[10px] sm:text-xs text-[#D2D20A] whitespace-nowrap shrink-0 hover:text-white rb-shadow cursor-pointer"
              >
                ★ RETRO BOWL
              </button>
              {appMode === 'CAREER' && activeSave && (() => {
                const hudTeam = getTeamById(activeSave.teamId);
                const hudRow = activeSave.standings?.[activeSave.teamId];
                const w = Number(hudRow?.wins ?? 0) || 0;
                const l = Number(hudRow?.losses ?? 0) || 0;
                return (
                  <div className="hidden sm:flex items-center gap-1.5 border-2 border-white bg-[#2C68FF] px-2 py-1">
                    <TeamLogo team={hudTeam} size="xs" />
                    <span className="text-[8px] text-white whitespace-nowrap">
                      {hudTeam.shortName} ({w}-{l})
                    </span>
                  </div>
                );
              })()}
            </div>

            <nav className="hidden lg:flex items-center gap-2 text-[9px]">
              {appMode === 'CAREER' && activeSave && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setTab('HUB');
                    }}
                    className={`rb-pixel-btn px-2.5 py-1.5 ${
                      tab === 'HUB' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                    }`}
                    style={tab === 'HUB' ? { textShadow: 'none' } : undefined}
                  >
                    HUB
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setTab('CLUBHOUSE');
                    }}
                    className={`rb-pixel-btn px-2.5 py-1.5 ${
                      tab === 'CLUBHOUSE' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                    }`}
                    style={tab === 'CLUBHOUSE' ? { textShadow: 'none' } : undefined}
                  >
                    ROSTER
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setTab('STANDINGS');
                    }}
                    className={`rb-pixel-btn px-2.5 py-1.5 ${
                      tab === 'STANDINGS' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                    }`}
                    style={tab === 'STANDINGS' ? { textShadow: 'none' } : undefined}
                  >
                    STANDINGS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setTab('FRONT_OFFICE');
                    }}
                    className={`rb-pixel-btn px-2.5 py-1.5 ${
                      tab === 'FRONT_OFFICE' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                    }`}
                    style={tab === 'FRONT_OFFICE' ? { textShadow: 'none' } : undefined}
                  >
                    OFFICE
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setTab('HALL_OF_FAME');
                    }}
                    className={`rb-pixel-btn px-2.5 py-1.5 ${
                      tab === 'HALL_OF_FAME' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                    }`}
                    style={tab === 'HALL_OF_FAME' ? { textShadow: 'none' } : undefined}
                  >
                    HOF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setTab('LIFE');
                    }}
                    className={`rb-pixel-btn px-2.5 py-1.5 ${
                      tab === 'LIFE' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                    }`}
                    style={tab === 'LIFE' ? { textShadow: 'none' } : undefined}
                  >
                    STATS
                  </button>
                </>
              )}

              {appMode !== 'CAREER' && (
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setAppMode('CAREER');
                  }}
                  className="rb-pixel-btn bg-[#2C68FF] text-white px-2.5 py-1.5"
                >
                  CAREER
                </button>
              )}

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
                  className={`rb-pixel-btn px-2.5 py-1.5 ${
                    appMode === nav.id ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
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
                className="rb-pixel-btn bg-[#2C68FF] text-white px-2.5 py-1.5"
              >
                OPT
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setShowModeSelect(true);
                }}
                className="rb-pixel-btn bg-[#2C68FF] text-white px-2.5 py-1.5"
              >
                MODES
              </button>
              {appMode === 'CAREER' && activeSave ? (
                <button
                  type="button"
                  onClick={() => handleSaveAndExitCareer('SLOTS')}
                  className="rb-pixel-btn bg-[#D2D20A] text-black px-2.5 py-1.5"
                  style={{ textShadow: 'none' }}
                >
                  SAVES
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleSignOutAccount}
                className="rb-pixel-btn bg-[#C82323] text-white px-2.5 py-1.5"
              >
                EXIT
              </button>
            </div>
          </div>

          {/* Mobile quick sub-nav */}
          <div className="lg:hidden border-t border-white/40 px-3 py-1.5 flex items-center gap-2 overflow-x-auto text-[8px]">
            <button
              type="button"
              onClick={() => setAppMode('CAREER')}
              className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                appMode === 'CAREER' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
              }`}
            >
              CAREER
            </button>
            {appMode === 'CAREER' && activeSave && (
              <>
                <button
                  type="button"
                  onClick={() => setTab('HUB')}
                  className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                    tab === 'HUB' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                  }`}
                >
                  HUB
                </button>
                <button
                  type="button"
                  onClick={() => setTab('CLUBHOUSE')}
                  className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                    tab === 'CLUBHOUSE' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                  }`}
                >
                  ROSTER
                </button>
                <button
                  type="button"
                  onClick={() => setTab('STANDINGS')}
                  className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                    tab === 'STANDINGS' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                  }`}
                >
                  STANDINGS
                </button>
                <button
                  type="button"
                  onClick={() => setTab('FRONT_OFFICE')}
                  className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                    tab === 'FRONT_OFFICE' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                  }`}
                >
                  OFFICE
                </button>
                <button
                  type="button"
                  onClick={() => setTab('HALL_OF_FAME')}
                  className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                    tab === 'HALL_OF_FAME' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                  }`}
                >
                  HOF
                </button>
                <button
                  type="button"
                  onClick={() => setTab('LIFE')}
                  className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                    tab === 'LIFE' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
                  }`}
                >
                  STATS
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveAndExitCareer('SLOTS')}
                  className="px-2 py-1 border-2 border-white whitespace-nowrap bg-[#2C68FF] text-[#D2D20A]"
                >
                  SAVES
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setAppMode('ONLINE')}
              className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                appMode === 'ONLINE' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
              }`}
            >
              ARENA
            </button>
            <button
              type="button"
              onClick={() => setAppMode('EXHIBITION')}
              className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                appMode === 'EXHIBITION' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
              }`}
            >
              EXHIBITION
            </button>
            <button
              type="button"
              onClick={() => setAppMode('LEAGUES')}
              className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                appMode === 'LEAGUES' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
              }`}
            >
              LEAGUES
            </button>
            <button
              type="button"
              onClick={() => setAppMode('CUSTOM')}
              className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                appMode === 'CUSTOM' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
              }`}
            >
              CUSTOM
            </button>
            <button
              type="button"
              onClick={() => setAppMode('RANKINGS')}
              className={`px-2 py-1 border-2 border-white whitespace-nowrap ${
                appMode === 'RANKINGS' ? 'bg-[#D2D20A] text-black' : 'bg-[#2C68FF] text-white'
              }`}
            >
              RANKS
            </button>
          </div>
        </header>
      )}

      {backupNotice && !(appMode === 'CAREER' && inMatch) && (
        <div className="max-w-[1220px] w-full mx-auto px-4 pt-3">
          <div
            className={`px-4 py-2 border-2 text-[9px] shadow-[-3px_3px_0_#000] ${
              backupNotice.kind === 'ok'
                ? 'bg-[#05326E] border-[#39B44A] text-[#39B44A]'
                : 'bg-[#C82323] border-white text-white'
            }`}
          >
            {backupNotice.text}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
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
          />
        ) : inMatch && activeMatchGame ? (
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
          />
        ) : tab === 'HALL_OF_FAME' ? (
          <HallOfFameRecordsView
            save={activeSave}
            onUpdateSave={updateActiveSave}
            onBack={() => setTab('HUB')}
          />
        ) : tab === 'LIFE' ? (
          <LifeAndLegacyView save={activeSave} onUpdateSave={updateActiveSave} />
        ) : (
          <CareerHub
            save={activeSave}
            onUpdateSave={updateActiveSave}
            onOpenRoster={() => setTab('CLUBHOUSE')}
            onOpenStandings={() => setTab('STANDINGS')}
            onOpenFrontOffice={() => setTab('FRONT_OFFICE')}
            onOpenHallOfFame={() => setTab('HALL_OF_FAME')}
            onOpenShop={() => setTab('LIFE')}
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

      <OptionsModal
        isOpen={showOptions}
        settings={effectiveSettings}
        onUpdateSettings={handleUpdateRetroSettings}
        onExitGame={() => handleSaveAndExitCareer('MAIN_MENU')}
        onExportSaveJson={() => exportAccountBackupJson(account, saves)}
        onImportSaveJson={(jsonStr) => {
          try {
            const { saves: importedSaves } = importAccountBackupJson(jsonStr);
            const importedIds = new Set(importedSaves.map((s) => s.id));
            const merged = [...importedSaves, ...saves.filter((s) => !importedIds.has(s.id))];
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
