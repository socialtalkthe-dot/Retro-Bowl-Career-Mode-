import React, { useState } from 'react';
import {
  createOrLoadGuestAccount,
  getOrCreateDefaultGuestHandle,
  loginAccount,
  PlayerAccount,
  registerAccount,
} from '../../services/accountService';
import { PixelPlayArrow, RetroSectionTitle, WireBox } from '../shared/RetroUi';
import { PWAInstallButton } from '../shared/PWAInstallButton';
import { retroAudio } from '../../audio/retroAudio';

interface AccountGateViewProps {
  onAuthenticated: (account: PlayerAccount) => void;
}

export const AccountGateView: React.FC<AccountGateViewProps> = ({ onAuthenticated }) => {
  const [authTab, setAuthTab] = useState<'GUEST' | 'SIGNUP' | 'LOGIN'>('GUEST');
  const [guestHandle, setGuestHandle] = useState(() => getOrCreateDefaultGuestHandle());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGuestPlay = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    retroAudio.play('success');
    const account = createOrLoadGuestAccount(
      guestHandle.trim() || getOrCreateDefaultGuestHandle()
    );
    onAuthenticated(account);
  };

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

  return (
    <div
      className="w-screen h-screen overflow-y-auto bg-[#2855FF] text-white flex items-center justify-center px-4 py-6 select-none"
      style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
    >
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <RetroSectionTitle title="RETRO BOWL" />
          <h1 className="text-lg sm:text-xl text-[#E8C14B] rb-shadow">PLAYER PROFILE</h1>
        </div>

        <WireBox title="SELECT PROFILE" stageBg="#2855FF" className="p-5 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setAuthTab('GUEST');
                setErrorMsg(null);
              }}
              className={`rb-pixel-btn py-2.5 text-[9px] ${
                authTab === 'GUEST' ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
              }`}
              style={authTab === 'GUEST' ? { textShadow: 'none' } : undefined}
            >
              GUEST
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setAuthTab('SIGNUP');
                setErrorMsg(null);
              }}
              className={`rb-pixel-btn py-2.5 text-[9px] ${
                authTab === 'SIGNUP' ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
              }`}
              style={authTab === 'SIGNUP' ? { textShadow: 'none' } : undefined}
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
                authTab === 'LOGIN' ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
              }`}
              style={authTab === 'LOGIN' ? { textShadow: 'none' } : undefined}
            >
              SIGN IN
            </button>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-[#C82323] border-2 border-white text-[8px] text-white">
              {errorMsg}
            </div>
          )}

          {authTab === 'GUEST' ? (
            <form onSubmit={handleGuestPlay} className="space-y-3.5">
              <label className="block space-y-1">
                <span className="text-[8px] text-[#E8C14B] block">GUEST NAME</span>
                <input
                  type="text"
                  maxLength={22}
                  value={guestHandle}
                  onChange={(e) => setGuestHandle(e.target.value)}
                  placeholder="Guest1234"
                  className="w-full bg-[#062B66] border-2 border-white px-3 py-2.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
                />
              </label>

              <button
                type="submit"
                className="rb-pixel-btn w-full py-3.5 px-4 bg-[#39B44A] text-[10px] text-white flex items-center justify-between"
              >
                <span>PLAY AS GUEST</span>
                <PixelPlayArrow color="#E8C14B" size={11} />
              </button>
            </form>
          ) : (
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
                  className="w-full bg-[#062B66] border-2 border-white px-3 py-2.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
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
                  className="w-full bg-[#062B66] border-2 border-white px-3 py-2.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                className="rb-pixel-btn w-full py-3.5 px-4 bg-[#39B44A] text-[10px] text-white flex items-center justify-between disabled:opacity-60"
              >
                <span>
                  {busy ? 'LOADING...' : authTab === 'SIGNUP' ? 'CREATE & PLAY' : 'SIGN IN'}
                </span>
                <PixelPlayArrow color="#E8C14B" size={11} />
              </button>

              <button
                type="button"
                onClick={() => handleGuestPlay()}
                className="rb-pixel-btn w-full py-2.5 px-4 bg-[#2855FF] text-[9px] text-white flex items-center justify-between"
              >
                <span>SKIP LOGIN (GUEST)</span>
                <PixelPlayArrow color="#FFFFFF" size={10} />
              </button>
            </form>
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
  onUpdateDisplayName?: (newName: string) => Promise<void> | void;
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
  onUpdateDisplayName,
  onExportBackup,
  onImportBackup,
  backupNotice,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(account.displayName || account.username);
  const [savingName, setSavingName] = useState(false);

  const commitNameEdit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = nameDraft.trim().slice(0, 40);
    if (!clean || !onUpdateDisplayName) {
      setEditingName(false);
      return;
    }
    setSavingName(true);
    try {
      await onUpdateDisplayName(clean);
      retroAudio.play('success');
      setEditingName(false);
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div
      className="w-screen h-screen overflow-y-auto bg-[#2855FF] text-white flex flex-col justify-between p-4 sm:p-6 select-none"
      style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
    >
      {/* Classic Retro Bowl Top Strip */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-white">
        <div className="flex flex-wrap items-center gap-2">
          {editingName ? (
            <form onSubmit={commitNameEdit} className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={40}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                autoFocus
                className="bg-[#062B66] border-2 border-[#E8C14B] px-2 py-1 text-[9px] text-white w-36 focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingName}
                className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1 text-[8px] disabled:opacity-60"
              >
                {savingName ? '...' : 'SAVE'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingName(false);
                  setNameDraft(account.displayName || account.username);
                }}
                className="rb-pixel-btn bg-[#C82323] text-white px-2 py-1 text-[8px]"
              >
                ✕
              </button>
            </form>
          ) : (
            <>
              <span className="bg-[#E8C14B] text-black px-2.5 py-1.5 border-2 border-white text-[9px]">
                {(account.displayName || account.username).toUpperCase()}
              </span>
              {onUpdateDisplayName && (
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setNameDraft(account.displayName || account.username);
                    setEditingName(true);
                  }}
                  className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-2.5 py-1.5 text-[8px]"
                >
                  EDIT NAME ✎
                </button>
              )}
            </>
          )}
          <span className="bg-[#062B66] text-white px-2.5 py-1.5 border-2 border-white text-[9px]">
            {account.onlineElo} ELO
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[8px]">
          <PWAInstallButton />
          {onExportBackup && (
            <button
              type="button"
              onClick={onExportBackup}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-1.5"
            >
              BACKUP
            </button>
          )}
          {onImportBackup && (
            <button
              type="button"
              onClick={onImportBackup}
              className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-1.5"
            >
              RESTORE
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1.5"
          >
            SWITCH USER
          </button>
        </div>
      </div>

      {backupNotice && (
        <div className="w-full mt-3">
          <div
            className={`px-4 py-2 border-2 border-white text-[9px] ${
              backupNotice.kind === 'ok'
                ? 'bg-[#39B44A] text-white'
                : 'bg-[#C82323] text-white'
            }`}
          >
            {backupNotice.text}
          </div>
        </div>
      )}

      {/* Authentic Retro Bowl Stacked Menu Buttons */}
      <div className="max-w-[560px] w-full mx-auto my-auto py-4 space-y-4">
        <div className="text-center space-y-2">
          <div className="text-lg sm:text-2xl text-[#E8C14B] rb-shadow tracking-wider">
            RETRO BOWL CAREER
          </div>
          <RetroSectionTitle title="MAIN MENU" />
        </div>

        <WireBox title="SELECT GAME MODE" stageBg="#2855FF" className="p-4 sm:p-5 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickCareer();
            }}
            className="rb-pixel-btn w-full bg-[#39B44A] text-white px-4 py-3.5 flex items-center justify-between gap-3 text-left"
          >
            <div>
              <div className="text-xs sm:text-sm text-white">CAREER MODE</div>
              <div className="text-[8px] text-[#E6E682] mt-1">
                HS / COLLEGE / PRO · {saveCount}/5 SLOTS
              </div>
            </div>
            <PixelPlayArrow color="#E8C14B" size={14} />
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickExhibition();
            }}
            className="rb-pixel-btn w-full bg-[#2855FF] text-white px-4 py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-[10px] sm:text-xs">EXHIBITION MATCH</span>
            <PixelPlayArrow color="#E8C14B" size={12} />
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickOnline();
            }}
            className="rb-pixel-btn w-full bg-[#2855FF] text-white px-4 py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-[10px] sm:text-xs">ONLINE ARENA (1V1 - 5V5)</span>
            <PixelPlayArrow color="#E8C14B" size={12} />
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickLeagues();
            }}
            className="rb-pixel-btn w-full bg-[#2855FF] text-white px-4 py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-[10px] sm:text-xs">LEAGUES &amp; TOURNEYS</span>
            <PixelPlayArrow color="#E8C14B" size={12} />
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickCustom();
            }}
            className="rb-pixel-btn w-full bg-[#2855FF] text-white px-4 py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-[10px] sm:text-xs">CUSTOM TEAMS &amp; LEAGUES</span>
            <PixelPlayArrow color="#E8C14B" size={12} />
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickRankings();
            }}
            className="rb-pixel-btn w-full bg-[#062B66] text-[#E8C14B] px-4 py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-[10px] sm:text-xs">GLOBAL RANKINGS</span>
            <PixelPlayArrow color="#E8C14B" size={12} />
          </button>
        </WireBox>
      </div>

      <div className="w-full text-center text-[8px] text-white/80 pt-1">
        RETRO BOWL CAREER EDITION
      </div>
    </div>
  );
};
