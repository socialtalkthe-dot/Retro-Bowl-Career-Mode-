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
      className="w-full h-full overflow-y-auto overflow-x-hidden bg-[#392751] text-white flex items-center justify-center px-4 py-6 select-none"
      style={{ ['--rb-stage-bg' as string]: '#392751' }}
    >
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <RetroSectionTitle title="RETRO BOWL" />
          <h1 className="text-lg sm:text-xl text-[#E8C14B] rb-shadow">PLAYER PROFILE</h1>
        </div>

        <WireBox title="SELECT PROFILE" stageBg="#392751" className="p-5 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setAuthTab('GUEST');
                setErrorMsg(null);
              }}
              className={`rb-pixel-btn py-2.5 text-[9px] ${
                authTab === 'GUEST' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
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
                authTab === 'SIGNUP' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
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
                authTab === 'LOGIN' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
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
                  className="w-full bg-[#2E1A39] border-2 border-white px-3 py-2.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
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
                  className="w-full bg-[#2E1A39] border-2 border-white px-3 py-2.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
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
                  className="w-full bg-[#2E1A39] border-2 border-white px-3 py-2.5 text-[10px] text-white focus:outline-none focus:border-[#E8C14B]"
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
                className="rb-pixel-btn w-full py-2.5 px-4 bg-[#4A325A] text-[9px] text-white flex items-center justify-between"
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
      className="w-full h-full overflow-y-auto overflow-x-hidden bg-[#392751] text-white flex flex-col justify-between select-none"
      style={{ ['--rb-stage-bg' as string]: '#392751' }}
    >
      {/* Slim Retro Bowl Utility Strip */}
      <div className="w-full px-4 sm:px-6 pt-3 pb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {editingName ? (
            <form onSubmit={commitNameEdit} className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={40}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                autoFocus
                className="bg-[#22112C] border-2 border-[#E8C14B] px-2 py-1 text-[9px] text-white w-36 focus:outline-none"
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
              <span className="bg-[#E8C14B] text-black px-2.5 py-1 border-2 border-white text-[9px]">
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
                  className="rb-pixel-btn bg-[#4A325A] text-white px-2 py-1 text-[8px]"
                >
                  ✎
                </button>
              )}
            </>
          )}
          <span className="bg-[#22112C] text-[#E8C14B] px-2.5 py-1 border-2 border-white text-[9px]">
            {account.onlineElo} ELO
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[8px]">
          <PWAInstallButton compact />
          {onExportBackup && (
            <button
              type="button"
              onClick={onExportBackup}
              className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1"
            >
              BACKUP
            </button>
          )}
          {onImportBackup && (
            <button
              type="button"
              onClick={onImportBackup}
              className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1"
            >
              RESTORE
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="rb-pixel-btn bg-[#C82323] text-white px-2.5 py-1"
          >
            EXIT
          </button>
        </div>
      </div>

      {backupNotice && (
        <div className="max-w-[560px] w-full mx-auto px-4">
          <div
            className={`px-3 py-1.5 border-2 border-white text-[8px] ${
              backupNotice.kind === 'ok' ? 'bg-[#39B44A] text-white' : 'bg-[#C82323] text-white'
            }`}
          >
            {backupNotice.text}
          </div>
        </div>
      )}

      {/* Authentic Retro Bowl Turf-Accented Title Stage */}
      <div className="w-full my-auto py-3 space-y-5">
        <div
          className="w-full border-y-4 border-white py-5 px-4 text-center shadow-[0_6px_0_#000]"
          style={{
            background:
              'repeating-linear-gradient(90deg, #277330 0px, #277330 48px, #22662A 48px, #22662A 96px)',
          }}
        >
          <div className="text-xs sm:text-sm text-white rb-shadow tracking-widest">
            <span className="text-[#EF4444]">★</span>
            <span className="text-white mx-1">★</span>
            <span className="text-[#38BDF8]">★</span>
            <span className="mx-3 text-[#E8C14B]">RETRO BOWL</span>
            <span className="text-[#38BDF8]">★</span>
            <span className="text-white mx-1">★</span>
            <span className="text-[#EF4444]">★</span>
          </div>
          <div className="text-xl sm:text-3xl text-white rb-shadow tracking-wider mt-1.5">
            CAREER EDITION
          </div>
        </div>

        <div className="max-w-[520px] w-full mx-auto px-4 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onPickCareer();
            }}
            className="rb-pixel-btn w-full bg-[#E8C14B] text-black px-5 py-4 flex items-center justify-between gap-3 text-left"
            style={{ textShadow: 'none' }}
          >
            <div>
              <div className="text-xs sm:text-sm font-bold">CAREER MODE</div>
              <div className="text-[8px] text-black/75 mt-1">
                PLAYER OR HEAD COACH · HS / COLLEGE / PRO ({saveCount}/5 SLOTS)
              </div>
            </div>
            <PixelPlayArrow color="#000000" size={14} />
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickExhibition();
              }}
              className="rb-pixel-btn bg-[#4A325A] text-white px-4 py-3 flex items-center justify-between gap-2 text-left"
            >
              <span className="text-[10px]">EXHIBITION</span>
              <PixelPlayArrow color="#E8C14B" size={11} />
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickOnline();
              }}
              className="rb-pixel-btn bg-[#39B44A] text-white px-4 py-3 flex items-center justify-between gap-2 text-left"
            >
              <span className="text-[10px]">ONLINE ARENA</span>
              <PixelPlayArrow color="#E8C14B" size={11} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickLeagues();
              }}
              className="rb-pixel-btn bg-[#22112C] text-white px-3 py-2.5 text-[9px] text-center"
            >
              LEAGUES
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickCustom();
              }}
              className="rb-pixel-btn bg-[#22112C] text-white px-3 py-2.5 text-[9px] text-center"
            >
              CUSTOM TEAMS
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onPickRankings();
              }}
              className="rb-pixel-btn bg-[#22112C] text-[#E8C14B] px-3 py-2.5 text-[9px] text-center"
            >
              RANKINGS
            </button>
          </div>
        </div>
      </div>

      <div className="w-full text-center text-[8px] text-white/75 pb-3">
        TAP ANY MODE TO BEGIN
      </div>
    </div>
  );
};
