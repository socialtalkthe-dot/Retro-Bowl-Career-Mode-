import React, { useRef, useState } from 'react';
import { BroadcastNetwork, DifficultyMode, PlayClockSeconds, QuarterMinutes } from '../../types/career';
import { AppRetroSettings } from '../../engine/globalSettings';
import { ALL_BROADCAST_NETWORKS } from '../../engine/fieldDesigner';

export type { AppRetroSettings };

interface OptionsModalProps {
  isOpen: boolean;
  settings: AppRetroSettings;
  onUpdateSettings: (next: Partial<AppRetroSettings>) => void;
  onExitGame?: () => void;
  onExportSaveJson?: () => string;
  onImportSaveJson?: (json: string) => boolean;
  onClose: () => void;
}

const DIFF_ORDER: DifficultyMode[] = ['DYNAMIC', 'EASY', 'MEDIUM', 'HARD', 'EXTREME'];
const ROSTER_ORDER: Array<10 | 12 | 30> = [10, 12, 30];
const DIR_ORDER: Array<'RIGHT' | 'LEFT' | 'BOTH'> = ['RIGHT', 'LEFT', 'BOTH'];
const QTR_ORDER: QuarterMinutes[] = [2, 2.5, 3, 4, 5];
const PLAY_CLOCK_ORDER: PlayClockSeconds[] = [20, 25, 30, 0];
const REPLAY_ORDER: Array<'BIG_PLAYS' | 'ALL' | 'OFF'> = ['BIG_PLAYS', 'ALL', 'OFF'];

export const OptionsModal: React.FC<OptionsModalProps> = ({
  isOpen,
  settings,
  onUpdateSettings,
  onExitGame,
  onExportSaveJson,
  onImportSaveJson,
  onClose,
}) => {
  const [subPanel, setSubPanel] = useState<'NONE' | 'PRIVACY' | 'CREDITS' | 'HELP'>('NONE');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const cycleQuarter = () => {
    const idx = QTR_ORDER.indexOf(settings.quarterMinutes);
    const next = QTR_ORDER[(idx + 1) % QTR_ORDER.length];
    onUpdateSettings({ quarterMinutes: next });
  };

  const cycleDifficulty = () => {
    const idx = DIFF_ORDER.indexOf(settings.difficulty);
    const next = DIFF_ORDER[(idx + 1) % DIFF_ORDER.length];
    onUpdateSettings({ difficulty: next });
  };

  const cycleRoster = () => {
    const idx = ROSTER_ORDER.indexOf(settings.rosterLimit);
    const next = ROSTER_ORDER[(idx + 1) % ROSTER_ORDER.length];
    onUpdateSettings({ rosterLimit: next });
  };

  const cycleDriveDir = () => {
    const idx = DIR_ORDER.indexOf(settings.driveDirection);
    const next = DIR_ORDER[(idx + 1) % DIR_ORDER.length];
    onUpdateSettings({ driveDirection: next });
  };

  const cycleReplays = () => {
    const cur = settings.replaysMode ?? 'BIG_PLAYS';
    const idx = REPLAY_ORDER.indexOf(cur);
    const next = REPLAY_ORDER[(idx + 1) % REPLAY_ORDER.length];
    onUpdateSettings({ replaysMode: next });
  };

  const cyclePlayClock = () => {
    const cur = settings.playClockSeconds ?? 20;
    const idx = PLAY_CLOCK_ORDER.indexOf(cur);
    const next = PLAY_CLOCK_ORDER[(idx + 1) % PLAY_CLOCK_ORDER.length];
    onUpdateSettings({ playClockSeconds: next });
  };

  const handleExport = () => {
    if (!onExportSaveJson) return;
    try {
      const payload = onExportSaveJson();
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `retrobowl-career-backup-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('SAVE EXPORTED CLEANLY.');
    } catch {
      setStatusMsg('EXPORT FAILED.');
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportSaveJson) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportSaveJson(String(reader.result || ''));
      setStatusMsg(ok ? 'SAVE RESTORED TO ACTIVE SLOTS!' : 'INVALID SAVE JSON FILE.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2855FF] flex flex-col justify-between p-4 sm:p-6 overflow-y-auto select-none"
      style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
    >
      {/* Header Row matching Retro Bowl Options */}
      <div className="max-w-[980px] w-full mx-auto space-y-5">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSubPanel(subPanel === 'HELP' ? 'NONE' : 'HELP')}
            className="rb-pixel-btn w-10 h-10 bg-white text-[#2855FF] text-sm flex items-center justify-center"
            style={{ textShadow: 'none' }}
            title="Options Info"
          >
            i
          </button>

          <div className="text-center text-base sm:text-xl text-white tracking-wider rb-shadow">
            <span className="text-[#FF4040]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-3">OPTIONS</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#FF4040]">*</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rb-pixel-btn bg-[#C82323] text-white w-10 h-10 text-sm flex items-center justify-center"
          >
            X
          </button>
        </div>

        {statusMsg && (
          <div className="border-2 border-[#E8C14B] bg-[#062B66] px-4 py-2 text-center text-[11px] sm:text-xs text-[#E8C14B]">
            {statusMsg}
          </div>
        )}

        {subPanel !== 'NONE' && (
          <div className="border-2 border-white bg-[#062B66] p-4 space-y-2 text-[11px] sm:text-xs leading-relaxed">
            <div className="flex items-center justify-between text-[#E8C14B]">
              <span>
                {subPanel === 'PRIVACY'
                  ? 'DATA & PRIVACY'
                  : subPanel === 'CREDITS'
                    ? 'CREDITS'
                    : 'CONTROLS & ENGINE HELP'}
              </span>
              <button
                type="button"
                onClick={() => setSubPanel('NONE')}
                className="rb-pixel-btn bg-[#2855FF] px-2.5 py-1 text-[10px] sm:text-[11px] text-white"
              >
                CLOSE
              </button>
            </div>
            {subPanel === 'HELP' && (
              <p className="text-white/95">
                WASD / ARROWS MOVE YOUR LOCKED PLAYER. SPACE / CLICK DIVES, TACKLES, OR CALLS FOR THE BALL. USE [1 PT PAT] OR [2 PT CONV] AFTER TOUCHDOWNS.
              </p>
            )}
            {subPanel === 'PRIVACY' && (
              <p className="text-white/95">
                ALL 5 CAREER SLOTS AND EXHIBITION SETTINGS SAVE LOCALLY IN BROWSER STORAGE OR SYNC TO YOUR PROFILE. EXPORT JSON ANYTIME FOR BACKUP.
              </p>
            )}
            {subPanel === 'CREDITS' && (
              <p className="text-white/95">
                POWERED BY THE RETRO BOWL ENGINE WITH HS, COLLEGE (FBS/FCS/D2), AND NFL 2026 CAREER SYSTEM, ONLINE ARENA, AND ASYNC LEAGUES.
              </p>
            )}
          </div>
        )}

        {/* Exact 3-Column Retro Bowl Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Column 1 */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onExitGame?.();
              }}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs"
            >
              SAVE &amp; EXIT TO MENU
            </button>

            <button
              type="button"
              onClick={cycleQuarter}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>QUARTERS</span>
              <span className="text-[#E8C14B]">
                {settings.quarterMinutes === 2.5 ? '2:30' : `${settings.quarterMinutes}:00`}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ camZoom: settings.camZoom === 'NORMAL' ? 'WIDE' : 'NORMAL' })
              }
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>CAM ZOOM</span>
              <span className="text-[#E8C14B]">{settings.camZoom}</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ scanlines: !settings.scanlines })}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>SCANLINES</span>
              <span className="text-[#E8C14B]">{settings.scanlines ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ weatherEnabled: !settings.weatherEnabled })}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>WEATHER</span>
              <span className="text-[#E8C14B]">{settings.weatherEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Column 2 */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>MUSIC</span>
              <span className="text-[#E8C14B]">{settings.musicEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ sfxEnabled: !settings.sfxEnabled })}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>SOUND FX</span>
              <span className="text-[#E8C14B]">{settings.sfxEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={cycleRoster}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>ROSTER</span>
              <span className="text-[#E8C14B]">{settings.rosterLimit} MAN</span>
            </button>

            <button
              type="button"
              onClick={cycleDriveDir}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>DIRECTION</span>
              <span className="text-[#E8C14B]">{settings.driveDirection}</span>
            </button>

            <button
              type="button"
              onClick={cycleDifficulty}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>DIFFICULTY</span>
              <span className="text-[#E8C14B]">{settings.difficulty}</span>
            </button>
          </div>

          {/* Column 3 */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={cycleReplays}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>REPLAYS</span>
              <span className="text-[#E8C14B]">
                {(settings.replaysMode ?? 'BIG_PLAYS') === 'BIG_PLAYS'
                  ? 'BIG PLAYS'
                  : (settings.replaysMode ?? 'BIG_PLAYS')}
              </span>
            </button>

            <button
              type="button"
              onClick={cyclePlayClock}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>PLAY CLOCK</span>
              <span className="text-[#E8C14B]">
                {(settings.playClockSeconds ?? 20) === 0 ? 'OFF' : `${settings.playClockSeconds ?? 20}S`}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ useCustomPlaybook: !(settings.useCustomPlaybook ?? true) })
              }
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs flex items-center justify-between"
            >
              <span>CUSTOM PLAYBOOK</span>
              <span className="text-[#E8C14B]">
                {(settings.useCustomPlaybook ?? true) ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubPanel(subPanel === 'PRIVACY' ? 'NONE' : 'PRIVACY')}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs"
            >
              PRIVACY
            </button>

            <button
              type="button"
              onClick={() => setSubPanel(subPanel === 'CREDITS' ? 'NONE' : 'CREDITS')}
              className="rb-pixel-btn bg-[#2855FF] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs"
            >
              CREDITS
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={!onExportSaveJson}
              className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-3.5 px-3 text-[11px] sm:text-xs disabled:opacity-50"
              style={{ textShadow: 'none' }}
            >
              EXPORT SAVE
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!onImportSaveJson}
              className="rb-pixel-btn bg-[#39B44A] text-white w-full py-3.5 px-3 text-[11px] sm:text-xs disabled:opacity-50"
            >
              IMPORT SAVE
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>

        {/* Broadcast Scorebug Manual Override Row */}
        <div className="rb-wire-box p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs text-[#E8C14B]">TV BROADCAST SCOREBUG</div>
            <div className="text-[11px] text-white/90">
              AUTO ASSIGNS BY TIER &amp; CONFERENCE, OR OVERRIDE ANY NETWORK BELOW
            </div>
          </div>
          <select
            value={settings.broadcastNetwork ?? 'AUTO'}
            onChange={(e) =>
              onUpdateSettings({ broadcastNetwork: e.target.value as BroadcastNetwork })
            }
            aria-label="Broadcast Scorebug Network"
            className="bg-[#062B66] border-2 border-white px-3 py-2.5 text-[11px] sm:text-xs text-[#E8C14B] cursor-pointer min-w-[210px]"
          >
            {ALL_BROADCAST_NETWORKS.map((net) => (
              <option key={net.id} value={net.id}>
                {net.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="max-w-[980px] w-full mx-auto pt-6 flex items-center justify-between text-[11px] sm:text-xs text-white/85">
        <button
          type="button"
          onClick={onClose}
          className="rb-pixel-btn bg-[#2855FF] text-white px-5 py-2.5 text-xs"
        >
          ◀ BACK
        </button>
        <span>RETRO BOWL CAREER · V26.1</span>
      </div>
    </div>
  );
};
