import { BroadcastNetwork, CareerSave, DifficultyMode, PlayClockSeconds, QuarterMinutes } from '../types/career';

export const OPTIONS_STORAGE_KEY = 'rb_retro_options_v1';

export interface AppRetroSettings {
  quarterMinutes: QuarterMinutes;
  playClockSeconds: PlayClockSeconds;
  camZoom: 'NORMAL' | 'WIDE';
  scanlines: boolean;
  weatherEnabled: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  rosterLimit: 10 | 12 | 30;
  driveDirection: 'RIGHT' | 'LEFT' | 'BOTH';
  difficulty: DifficultyMode;
  replaysMode: 'OFF' | 'BIG_PLAYS' | 'ALL';
  broadcastNetwork: BroadcastNetwork;
  useCustomPlaybook: boolean;
}

export const DEFAULT_RETRO_SETTINGS: AppRetroSettings = {
  quarterMinutes: 2.5,
  playClockSeconds: 20,
  camZoom: 'NORMAL',
  scanlines: false,
  weatherEnabled: true,
  musicEnabled: true,
  sfxEnabled: true,
  rosterLimit: 12,
  driveDirection: 'RIGHT',
  difficulty: 'DYNAMIC',
  replaysMode: 'BIG_PLAYS',
  broadcastNetwork: 'AUTO',
  useCustomPlaybook: true,
};

export function toSaveDifficulty(mode: DifficultyMode): CareerSave['difficulty'] {
  if (mode === 'EASY') return 'Easy';
  if (mode === 'MEDIUM') return 'Medium';
  if (mode === 'HARD') return 'Hard';
  if (mode === 'EXTREME') return 'Extreme';
  return 'Dynamic';
}

export function toSettingsDifficulty(diff: CareerSave['difficulty'] | string | undefined): DifficultyMode {
  const upper = String(diff || 'Dynamic').toUpperCase();
  if (upper === 'EASY') return 'EASY';
  if (upper === 'MEDIUM') return 'MEDIUM';
  if (upper === 'HARD') return 'HARD';
  if (upper === 'EXTREME') return 'EXTREME';
  return 'DYNAMIC';
}

export function loadGlobalRetroSettings(): AppRetroSettings {
  try {
    const raw = localStorage.getItem(OPTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_RETRO_SETTINGS;
    return { ...DEFAULT_RETRO_SETTINGS, ...(JSON.parse(raw) as Partial<AppRetroSettings>) };
  } catch {
    return DEFAULT_RETRO_SETTINGS;
  }
}

export function saveGlobalRetroSettings(patch: Partial<AppRetroSettings>): AppRetroSettings {
  const current = loadGlobalRetroSettings();
  const next: AppRetroSettings = { ...current, ...patch };
  try {
    localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('rb_retro_settings_changed', { detail: next }));
  } catch {
    // Ignore storage issues
  }
  return next;
}
