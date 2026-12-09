import React, { useState } from 'react';
import {
  ChevronRight,
  Download,
  Globe,
  Hammer,
  Shield,
  Swords,
  Trophy,
  Upload,
  Zap,
} from 'lucide-react';
import {
  loginAccount,
  PlayerAccount,
  registerAccount,
  signInWithGoogleAccount,
} from '../../services/accountService';
import { hasFirebaseConfig } from '../../firebase';
import { WireBox } from '../shared/RetroUi';
import { PWAInstallButton } from '../shared/PWAInstallButton';
import { retroAudio } from '../../audio/retroAudio';

interface AccountGateViewProps {
  onAuthenticated: (account: PlayerAccount) => void;
}

export const AccountGateView: React.FC<AccountGateViewProps> = ({ onAuthenticated }) => {
  const [authTab, setAuthTab] = useState<'SIGNUP' | 'LOGIN'>('SIGNUP');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanUser = username.trim();
    if (cleanUser.length < 3) {
      setErrorMsg('USERNAME MUST BE AT LEAST 3 CHARS.');
      return;
    }
    if (password.length < 4) {
      setErrorMsg('PASSWORD MUST BE AT LEAST 4 CHARS.');
      return;
    }

    setBusy(true);
    try {
      retroAudio.play('click');
      const account =
        authTab === 'SIGNUP'
          ? await registerAccount({ username: cleanUser, password, countryCode: 'US' })
          : await loginAccount({ username: cleanUser, password });
      retroAudio.play('success');
      onAuthenticated(account);
    } catch (err) {
      retroAudio.play('error');
      setErrorMsg(err instanceof Error ? err.message.toUpperCase() : 'UNABLE TO SIGN IN.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      retroAudio.play('click');
      const account = await signInWithGoogleAccount();
      retroAudio.play('success');
      onAuthenticated(account);
    } catch (err) {
      retroAudio.play('error');
      setErrorMsg(err instanceof Error ? err.message.toUpperCase() : 'GOOGLE SIGN-IN FAILED.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#2855FF] text-white flex items-center justify-center px-4 py-10"
      style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
    >
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="text-[10px] tracking-widest rb-shadow">
            <span className="text-[#EF4444]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-2 text-[#E8C14B]">RETRO BOWL</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#EF4444]">*</span>
          </div>
          <h1 className="text-xl sm:text-2xl text-white rb-shadow">PLAYER PROFILE</h1>
          <p className="text-[9px] text-white/85 leading-relaxed">
            CREATE OR SIGN IN TO SAVE CAREERS, ELO RATINGS, AND ONLINE LEAGUES.
          </p>
        </div>

        <WireBox title="ACCOUNT ACCESS" stageBg="#2855FF" className="bg-[#062B66]/90 p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setAuthTab('SIGNUP');
                setErrorMsg(null);
              }}
              className={`rb-pixel-btn py-2.5 text-[9px] ${
                authTab === 'SIGNUP' ? 'bg-[#E8C14B] text-black' : 'bg-[#041D48] text-white'
              }`}
            >
              CREATE
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setAuthTab('LOGIN');
                setErrorMsg(null);
              }}
              className={`rb-pixel-btn py-2.5 text-[9px] ${
                authTab === 'LOGIN' ? 'bg-[#E8C14B] text-black' : 'bg-[#041D48] text-white'
              }`}
            >
              SIGN IN
            </button>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-[#7F1D1D] border-2 border-white text-[8px] text-white">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <label className="block space-y-1">
              <span className="text-[8px] text-[#E8C14B] block">USERNAME</span>
              <input
                type="text"
                required
                maxLength={22}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="PLAYER NAME"
                autoComplete="username"
                className="w-full bg-[#041D48] border-2 border-white px-3 py-2.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[8px] text-[#E8C14B] block">PASSWORD</span>
              <input
                type="password"
                required
                maxLength={64}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="MIN 4 CHARS"
                autoComplete={authTab === 'SIGNUP' ? 'new-password' : 'current-password'}
                className="w-full bg-[#041D48] border-2 border-white px-3 py-2.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="rb-pixel-btn w-full py-3 px-4 bg-[#16A34A] text-[10px] text-white flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>
                {busy ? 'LOADING...' : authTab === 'SIGNUP' ? 'CREATE & PLAY >' : 'SIGN IN >'}
              </span>
            </button>
          </form>

          {hasFirebaseConfig && (
            <div className="pt-2 border-t-2 border-white/25 space-y-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn()}
                className="rb-pixel-btn w-full py-2.5 px-4 bg-[#E8C14B] text-black text-[9px] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>GOOGLE SIGN-IN (GLOBAL CLOUD)</span>
              </button>
            </div>
          )}
        </WireBox>
      </div>
    </div>
  );
};

interface ModeSelectViewProps {
  account: PlayerAccount;
  saveCount: number;
  onPickCareer: () => void;
  onPickOnline: () => void;
  onPickExhibition: () => void;
  onPickLeagues: () => void;
  onPickCustom: () => void;
  onPickRankings: () => void;
  onSignOut: () => void;
  onExportBackup?: () => void;
  onImportBackup?: () => void;
  backupNotice?: { kind: 'ok' | 'err'; text: string } | null;
}

export const ModeSelectView: React.FC<ModeSelectViewProps> = ({
  account,
  saveCount,
  onPickCareer,
  onPickOnline,
  onPickExhibition,
  onPickLeagues,
  onPickCustom,
  onPickRankings,
  onSignOut,
  onExportBackup,
  onImportBackup,
  backupNotice,
}) => {
  return (
    <div
      className="min-h-screen w-full bg-[#2855FF] text-white flex flex-col justify-between p-4 sm:p-6 select-none"
      style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
    >
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-white">
        <div className="flex items-center gap-2.5">
          <span className="bg-[#E8C14B] text-black px-2.5 py-1 border-2 border-black text-[9px]">
            {account.username.toUpperCase()}
          </span>
          <span className="bg-[#062B66] text-white px-2.5 py-1 border-2 border-white text-[9px]">
            {account.onlineElo} ELO · {account.onlineLeague.toUpperCase()}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[8px]">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickRankings();
            }}
            className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-3 py-1.5 inline-flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5" />
            RANKINGS
          </button>
          {onExportBackup && (
            <button
              type="button"
              onClick={onExportBackup}
              className="rb-pixel-btn bg-[#062B66] text-white px-3 py-1.5 inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5 text-[#E8C14B]" />
              BACKUP
            </button>
          )}
          {onImportBackup && (
            <button
              type="button"
              onClick={onImportBackup}
              className="rb-pixel-btn bg-[#062B66] text-white px-3 py-1.5 inline-flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5 text-[#4ADE80]" />
              RESTORE
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="rb-pixel-btn bg-[#7F1D1D] text-white px-3 py-1.5"
          >
            SWITCH USER
          </button>
        </div>
      </div>

      {backupNotice && (
        <div className="max-w-6xl w-full mx-auto mt-3">
          <div
            className={`px-4 py-2 border-2 text-[9px] ${
              backupNotice.kind === 'ok'
                ? 'bg-[#062B66] border-[#4ADE80] text-[#4ADE80]'
                : 'bg-[#7F1D1D] border-[#F87171] text-white'
            }`}
          >
            {backupNotice.text}
          </div>
        </div>
      )}

      {/* Hero Title */}
      <div className="max-w-6xl w-full mx-auto my-auto py-4 space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-block bg-[#062B66] border-2 border-white px-6 py-2.5 shadow-[4px_4px_0_#000]">
            <span className="text-base sm:text-xl text-[#E8C14B] rb-shadow tracking-wider">
              RETRO BOWL CAREER
            </span>
          </div>
          <div className="text-[10px] sm:text-xs text-white tracking-widest rb-shadow pt-1">
            <span className="text-[#EF4444]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-3">CHOOSE A MODE</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#EF4444]">*</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left 50%: Career Mode */}
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickCareer();
            }}
            className="lg:col-span-6 rb-pixel-btn bg-[#062B66] p-6 sm:p-8 text-left flex flex-col justify-between gap-6 group"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 bg-[#E8C14B] text-black border-2 border-black text-[8px]">
                  HS · COLLEGE · PRO
                </span>
                <Trophy className="w-7 h-7 text-[#E8C14B]" />
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl text-white group-hover:text-[#E8C14B] rb-shadow leading-relaxed">
                  CAREER
                  <br />
                  MODE
                </h2>
                <p className="text-[9px] text-white/85 mt-3 leading-relaxed">
                  50-STATE HIGH SCHOOL, FBS/FCS/D2 COLLEGE &amp; PRO DRAFT. PLAY ALL 12 LOCKED POSITIONS!
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t-2 border-white/30">
              <span className="text-[9px] text-[#4ADE80]">
                {saveCount > 0 ? `${saveCount}/5 SLOTS ACTIVE` : 'START SLOT 1'}
              </span>
              <span className="px-4 py-2 bg-[#16A34A] border-2 border-white text-[9px] text-white inline-flex items-center gap-1.5">
                PLAY <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </button>

          {/* Right 50%: Online Arena, Exhibition, Leagues */}
          <div className="lg:col-span-6 flex flex-col gap-3.5 justify-between">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickOnline();
              }}
              className="flex-1 rb-pixel-btn bg-[#062B66] p-5 text-left flex items-center justify-between gap-4 group"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Swords className="w-5 h-5 text-[#E8C14B]" />
                  <h3 className="text-xs sm:text-sm text-white group-hover:text-[#E8C14B] rb-shadow">
                    ONLINE ARENA (1V1 – 11V11)
                  </h3>
                </div>
                <p className="text-[8px] text-white/80 leading-relaxed">
                  LIVE LOBBIES AT LOCKED POSITIONS &amp; RANKED ELO.
                </p>
              </div>
              <span className="px-3 py-2 bg-[#2855FF] border-2 border-white text-[9px] text-[#E8C14B] shrink-0">
                ENTER &gt;
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickExhibition();
              }}
              className="flex-1 rb-pixel-btn bg-[#062B66] p-5 text-left flex items-center justify-between gap-4 group"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-[#E8C14B]" />
                  <h3 className="text-xs sm:text-sm text-white group-hover:text-[#E8C14B] rb-shadow">
                    EXHIBITION
                  </h3>
                </div>
                <p className="text-[8px] text-white/80 leading-relaxed">
                  PICK ANY HS, COLLEGE OR PRO MATCHUP &amp; KICK OFF.
                </p>
              </div>
              <span className="px-3 py-2 bg-[#2855FF] border-2 border-white text-[9px] text-[#E8C14B] shrink-0">
                KICKOFF &gt;
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickLeagues();
              }}
              className="flex-1 rb-pixel-btn bg-[#062B66] p-4 sm:p-5 text-left flex items-center justify-between gap-4 group"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#E8C14B]" />
                  <h3 className="text-xs sm:text-sm text-white group-hover:text-[#E8C14B] rb-shadow">
                    LEAGUES &amp; TOURNEYS
                  </h3>
                </div>
                <p className="text-[8px] text-white/80 leading-relaxed">
                  ASYNC WEEKLY LEAGUES &amp; 2–256 TEAM BRACKETS.
                </p>
              </div>
              <span className="px-3 py-2 bg-[#2855FF] border-2 border-white text-[9px] text-[#E8C14B] shrink-0">
                PLAY &gt;
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickCustom();
              }}
              className="flex-1 rb-pixel-btn bg-[#062B66] p-4 sm:p-5 text-left flex items-center justify-between gap-4 group"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Hammer className="w-5 h-5 text-[#E8C14B]" />
                  <h3 className="text-xs sm:text-sm text-white group-hover:text-[#E8C14B] rb-shadow">
                    CUSTOM LEAGUES &amp; TEAMS
                  </h3>
                </div>
                <p className="text-[8px] text-white/80 leading-relaxed">
                  BUILD CUSTOM UNIFORMS, ROSTERS &amp; SEASON SCHEDULES.
                </p>
              </div>
              <span className="px-3 py-2 bg-[#2855FF] border-2 border-white text-[9px] text-[#E8C14B] shrink-0">
                BUILD &gt;
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto text-center text-[8px] text-white/75 pt-2">
        RETRO BOWL CAREER EDITION · 12-POSITION LOCK
      </div>
    </div>
  );
};
