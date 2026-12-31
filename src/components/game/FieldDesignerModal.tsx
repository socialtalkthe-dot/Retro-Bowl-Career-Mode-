import React, { useEffect, useRef, useState } from 'react';
import {
  CustomFieldConfig,
  FieldAtmosphere,
  FieldCommemorativeStamp,
  FieldMidfieldType,
  LeagueTeam,
} from '../../types/career';
import {
  buildDefaultFieldConfig,
  CONFERENCE_BADGE_OPTIONS,
  SPONSOR_PRESETS,
} from '../../engine/fieldDesigner';
import { getConferenceEmblemCanvas } from '../../engine/conferenceEmblems';
import { resolveNormalizedTeamLogoUrl } from '../../data/teams';
import {
  getCustomTeamLogo,
  resizeImageFileToLogoDataUrl,
  setCustomTeamLogo,
} from '../../services/customLeagueService';
import { retroAudio } from '../../audio/retroAudio';

interface FieldDesignerModalProps {
  homeTeam: LeagueTeam;
  initialConfig: CustomFieldConfig;
  onSave: (config: CustomFieldConfig) => void;
  onClose: () => void;
}

const STAMP_OPTIONS: { id: FieldCommemorativeStamp; label: string }[] = [
  { id: 'NONE', label: 'NONE' },
  { id: 'AMERICA_250', label: 'AMERICA 250' },
  { id: 'STATE_FINALS', label: 'STATE FINALS' },
  { id: 'CFP', label: 'PLAYOFF BOWL' },
  { id: 'SUPER_BOWL', label: 'CHAMPIONSHIP' },
];

const ATMOSPHERE_OPTIONS: { id: FieldAtmosphere; label: string }[] = [
  { id: 'DAY', label: 'DAYLIGHT' },
  { id: 'FRIDAY_NIGHT', label: 'FRIDAY NIGHT' },
  { id: 'RAIN', label: 'RAIN' },
  { id: 'SNOW', label: 'SNOW' },
  { id: 'FOG', label: 'FOG' },
];

export const FieldDesignerModal: React.FC<FieldDesignerModalProps> = ({
  homeTeam,
  initialConfig,
  onSave,
  onClose,
}) => {
  const [cfg, setCfg] = useState<CustomFieldConfig>(initialConfig);
  const [customLogoUrl, setCustomLogoUrl] = useState<string>(() => getCustomTeamLogo(homeTeam.id) ?? '');
  const [logoStatus, setLogoStatus] = useState<string | null>(null);
  const [loadedLogoImg, setLoadedLogoImg] = useState<HTMLImageElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveLogoUrl = customLogoUrl.trim() || resolveNormalizedTeamLogoUrl(homeTeam) || '';

  useEffect(() => {
    if (!effectiveLogoUrl) {
      setLoadedLogoImg(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setLoadedLogoImg(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedLogoImg(null);
    };
    img.src = effectiveLogoUrl;
    return () => {
      cancelled = true;
    };
  }, [effectiveLogoUrl]);

  useEffect(() => {
    const cvs = previewRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    const W = cvs.width;
    const H = cvs.height;

    ctx.imageSmoothingEnabled = false;
    const ezW = 36;
    const fieldW = W - ezW * 2;
    const stripeW = fieldW / 10;

    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = cfg.mowedStripes
        ? i % 2 === 0
          ? cfg.turfPrimary
          : cfg.turfSecondary
        : cfg.turfPrimary;
      ctx.fillRect(Math.round(ezW + i * stripeW), 0, Math.ceil(stripeW), H);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const lx = Math.round(ezW + i * stripeW) + 0.5;
      ctx.beginPath();
      ctx.moveTo(lx, 4);
      ctx.lineTo(lx, H - 4);
      ctx.stroke();
    }

    // Inner college/pro hash marks along every yard step
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    const hashTopY = Math.round(H * 0.36);
    const hashBotY = Math.round(H * 0.64);
    for (let yd = 1; yd < 100; yd++) {
      if (yd % 5 === 0) continue;
      const hx = Math.round(ezW + (yd / 100) * fieldW);
      ctx.fillRect(hx, hashTopY, 1, 3);
      ctx.fillRect(hx, hashBotY - 3, 1, 3);
    }

    ctx.fillStyle = cfg.endzoneBg;
    ctx.fillRect(0, 0, ezW, H);
    ctx.fillRect(W - ezW, 0, ezW, H);
    ctx.strokeStyle = cfg.endzoneBorderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, ezW - 2, H - 2);
    ctx.strokeRect(W - ezW + 1, 1, ezW - 2, H - 2);

    ctx.save();
    ctx.fillStyle = cfg.endzoneTextColor;
    ctx.font = 'bold 9px "8-bit Operator+ 8", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(ezW / 2, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText((cfg.endzoneText || homeTeam.shortName).slice(0, 14), 0, 0);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = cfg.endzoneTextColor;
    ctx.font = 'bold 9px "8-bit Operator+ 8", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(W - ezW / 2, H / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText((cfg.endzoneText || homeTeam.shortName).slice(0, 14), 0, 0);
    ctx.restore();

    const midX = W / 2;
    const midY = H / 2;
    const showBlockLetters =
      cfg.midfieldType === 'LETTER' ||
      cfg.midfieldType === 'CUSTOM_TEXT' ||
      (homeTeam.era === 'HIGH_SCHOOL' && !effectiveLogoUrl && cfg.midfieldType !== 'STATE_OUTLINE');

    if (cfg.midfieldType === 'TEAM_LOGO' && loadedLogoImg) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      const maxSz = 42;
      const sc = maxSz / Math.max(loadedLogoImg.naturalWidth || maxSz, loadedLogoImg.naturalHeight || maxSz);
      const dw = Math.max(16, Math.round((loadedLogoImg.naturalWidth || maxSz) * sc));
      const dh = Math.max(16, Math.round((loadedLogoImg.naturalHeight || maxSz) * sc));
      ctx.drawImage(loadedLogoImg, Math.round(midX - dw * 0.5), Math.round(midY - dh * 0.5), dw, dh);
      ctx.restore();
    } else if (showBlockLetters) {
      ctx.font = 'bold 12px "8-bit Operator+ 8", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const mfLbl = (cfg.midfieldText || homeTeam.shortName).slice(0, 5);
      ctx.fillStyle = '#090d16';
      ctx.fillText(mfLbl, midX + 1, midY + 1);
      ctx.strokeStyle = cfg.endzoneBorderColor;
      ctx.lineWidth = 3;
      ctx.strokeText(mfLbl, midX, midY);
      ctx.fillStyle = cfg.endzoneBg;
      ctx.fillText(mfLbl, midX, midY);
    } else {
      ctx.fillStyle = cfg.endzoneBg;
      if (cfg.midfieldType === 'STATE_OUTLINE') {
        ctx.fillRect(midX - 14, midY - 12, 28, 24);
        ctx.strokeStyle = cfg.endzoneBorderColor;
        ctx.strokeRect(midX - 14, midY - 12, 28, 24);
      } else {
        ctx.beginPath();
        ctx.arc(midX, midY, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = cfg.endzoneBorderColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px "8-bit Operator+ 8", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((cfg.midfieldText || homeTeam.shortName).slice(0, 5), midX, midY);
    }

    if (cfg.sponsorText) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 7px "8-bit Operator+ 8", monospace';
      ctx.fillText(cfg.sponsorText.slice(0, 22), midX, H - 14);
    }

    // Dual 25-yard line Conference Emblems (COLLEGE ONLY — blank in NFL & High School)
    if (homeTeam.era === 'COLLEGE') {
      const confSource =
        cfg.conferenceBadge && cfg.conferenceBadge !== 'AUTO'
          ? cfg.conferenceBadge
          : homeTeam.conference;
      const emblemCanvas = getConferenceEmblemCanvas(
        confSource,
        homeTeam.era,
        homeTeam.subdivision
      );
      const left25X = Math.round(ezW + fieldW * 0.25);
      const right25X = Math.round(ezW + fieldW * 0.75);
      if (emblemCanvas) {
        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.drawImage(emblemCanvas, left25X - 13, midY - 13, 26, 26);
        ctx.drawImage(emblemCanvas, right25X - 13, midY - 13, 26, 26);
        ctx.restore();
      }
    }
    if (cfg.commemorativeStamp !== 'NONE') {
      const sx = Math.round(midX);
      const sy = 20;
      if (cfg.commemorativeStamp === 'AMERICA_250') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 16, sy - 10, 32, 20);
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(sx - 14, sy - 8, 28, 9);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(sx - 14, sy + 2, 28, 3);
        ctx.fillRect(sx - 14, sy + 6, 28, 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 7px "8-bit Operator+ 8", monospace';
        ctx.fillText('250', sx, sy - 3);
      } else if (cfg.commemorativeStamp === 'STATE_FINALS') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx - 13, sy - 11, 26, 22);
        ctx.strokeStyle = '#E8C14B';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx - 13, sy - 11, 26, 22);
        ctx.fillStyle = '#E8C14B';
        ctx.fillRect(sx - 6, sy - 7, 12, 6);
        ctx.fillRect(sx - 2, sy - 1, 4, 5);
        ctx.fillRect(sx - 7, sy + 4, 14, 3);
      } else if (cfg.commemorativeStamp === 'CFP') {
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(sx - 15, sy - 10, 30, 20);
        ctx.strokeStyle = '#E8C14B';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx - 15, sy - 10, 30, 20);
        ctx.fillStyle = '#E8C14B';
        ctx.font = 'bold 7px "8-bit Operator+ 8", monospace';
        ctx.fillText('CFP', sx, sy);
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx - 15, sy - 11, 30, 22);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx - 15, sy - 11, 30, 22);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx - 5, sy - 8, 10, 5);
        ctx.fillRect(sx - 2, sy - 3, 4, 8);
        ctx.fillStyle = '#E8C14B';
        ctx.fillRect(sx - 6, sy + 5, 12, 3);
      }
    }

    if (cfg.atmosphere === 'FRIDAY_NIGHT') {
      ctx.fillStyle = 'rgba(6, 10, 28, 0.34)';
      ctx.fillRect(0, 0, W, H);
    }
  }, [cfg, homeTeam, loadedLogoImg, effectiveLogoUrl]);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 select-none">
      <div className="w-full max-w-2xl bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b-2 border-white/30 pb-2 mb-3">
          <div>
            <h2 className="text-sm sm:text-base text-[#E8C14B] rb-shadow">
              STADIUM FIELD DESIGNER
            </h2>
            <p className="text-[10px] sm:text-[11px] text-white/85 mt-1">
              {homeTeam.name.toUpperCase()} · TURF, ENDZONE &amp; LIGHTS
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1.5 text-[11px]"
          >
            CLOSE
          </button>
        </div>

        <div className="bg-[#062B66] border-2 border-white p-2 mb-3 flex flex-col items-center">
          <canvas
            ref={previewRef}
            width={420}
            height={148}
            className="w-full max-w-[420px] h-auto pixelated border border-white/30"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] sm:text-[11px] text-[#E8C14B] mb-1.5">SURFACE &amp; STRIPES</label>
            <div className="flex gap-2">
              {(['TURF', 'GRASS'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setCfg({ ...cfg, surface: s });
                  }}
                  className={`rb-pixel-btn flex-1 py-1.5 text-[10px] sm:text-[11px] ${
                    cfg.surface === s ? 'bg-[#E8C14B] text-black' : 'bg-[#2855FF] text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setCfg({ ...cfg, mowedStripes: !cfg.mowedStripes });
                }}
                className={`rb-pixel-btn flex-1 py-1.5 text-[10px] sm:text-[11px] ${
                  cfg.mowedStripes ? 'bg-[#39B44A] text-white' : 'bg-[#062B66] text-white/75'
                }`}
              >
                STRIPES: {cfg.mowedStripes ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] sm:text-[11px] text-[#E8C14B] mb-1.5">MIDFIELD EMBLEM</label>
            <div className="flex gap-1.5">
              {(['TEAM_LOGO', 'STATE_OUTLINE', 'LETTER'] as FieldMidfieldType[]).map((m) => {
                const isActive =
                  cfg.midfieldType === m ||
                  (m === 'LETTER' && cfg.midfieldType === 'CUSTOM_TEXT');
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCfg({ ...cfg, midfieldType: m })}
                    className={`rb-pixel-btn flex-1 py-1.5 text-[10px] sm:text-[11px] ${
                      isActive ? 'bg-[#E8C14B] text-black' : 'bg-[#2855FF] text-white'
                    }`}
                  >
                    {m === 'TEAM_LOGO' ? 'LOGO' : m === 'STATE_OUTLINE' ? 'STATE' : 'LETTERS'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2 border-2 border-white/35 bg-[#041D48] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] text-[#E8C14B]">
                IMPORT MIDFIELD / TEAM LOGO
              </span>
              {logoStatus && (
                <span className="text-[9px] text-[#4ADE80]">{logoStatus}</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  try {
                    const dataUrl = await resizeImageFileToLogoDataUrl(file);
                    setCustomLogoUrl(dataUrl);
                    setCustomTeamLogo(homeTeam.id, dataUrl);
                    setCfg((prev) => ({ ...prev, midfieldType: 'TEAM_LOGO' }));
                    setLogoStatus('LOGO IMPORTED!');
                    retroAudio.play('success');
                  } catch (err) {
                    setLogoStatus(err instanceof Error ? err.message.toUpperCase() : 'UPLOAD FAILED');
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-1.5 text-[10px]"
              >
                UPLOAD PNG/JPG
              </button>
              <input
                type="text"
                placeholder="OR PASTE IMAGE URL (HTTPS://...)"
                value={customLogoUrl.startsWith('data:') ? '' : customLogoUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomLogoUrl(val);
                  setCustomTeamLogo(homeTeam.id, val.trim() || null);
                  if (val.trim()) {
                    setCfg((prev) => ({ ...prev, midfieldType: 'TEAM_LOGO' }));
                    setLogoStatus('LOGO URL UPDATED');
                  }
                }}
                className="flex-1 min-w-[160px] px-2 py-1.5 bg-[#062B66] border border-white text-white text-[10px]"
              />
              {customLogoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomLogoUrl('');
                    setCustomTeamLogo(homeTeam.id, null);
                    setLogoStatus('RESET TO DEFAULT');
                    retroAudio.play('click');
                  }}
                  className="rb-pixel-btn bg-[#C82323] text-white px-2.5 py-1.5 text-[10px]"
                >
                  CLEAR
                </button>
              )}
              {effectiveLogoUrl && (
                <img
                  src={effectiveLogoUrl}
                  alt="Field logo preview"
                  className="w-8 h-8 object-contain border border-white/50 bg-[#062B66]"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-[10px] sm:text-[11px] text-[#E8C14B] mb-1.5">ENDZONE WORDMARK</label>
            <input
              type="text"
              maxLength={16}
              value={cfg.endzoneText}
              onChange={(e) => setCfg({ ...cfg, endzoneText: e.target.value.toUpperCase() })}
              className="w-full px-2.5 py-2 bg-[#062B66] border-2 border-white text-white text-[11px]"
            />
          </div>

          <div>
            <label className="block text-[10px] sm:text-[11px] text-[#E8C14B] mb-1.5">25-YD SPONSOR</label>
            <input
              type="text"
              maxLength={24}
              value={cfg.sponsorText}
              onChange={(e) => setCfg({ ...cfg, sponsorText: e.target.value.toUpperCase() })}
              className="w-full px-2.5 py-2 bg-[#062B66] border-2 border-white text-white text-[11px]"
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {SPONSOR_PRESETS.slice(0, 3).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setCfg({ ...cfg, sponsorText: sp })}
                  className="px-2 py-1 bg-[#062B66] border border-white/60 text-[10px] text-white hover:bg-[#2855FF] cursor-pointer"
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <label className="block text-[10px] sm:text-[11px] text-[#E8C14B] mb-1.5">CONFERENCE LOGO</label>
            <select
              value={cfg.conferenceBadge}
              onChange={(e) => setCfg({ ...cfg, conferenceBadge: e.target.value })}
              className="w-full max-w-full min-w-0 truncate px-2 py-2 bg-[#062B66] border-2 border-white text-white text-[11px]"
            >
              {CONFERENCE_BADGE_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-[10px] sm:text-[11px] text-[#E8C14B] mb-1.5">FIELD STAMP</label>
            <select
              value={cfg.commemorativeStamp}
              onChange={(e) =>
                setCfg({ ...cfg, commemorativeStamp: e.target.value as FieldCommemorativeStamp })
              }
              className="w-full max-w-full min-w-0 truncate px-2 py-2 bg-[#062B66] border-2 border-white text-white text-[11px]"
            >
              {STAMP_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] sm:text-[11px] text-[#E8C14B] mb-1.5">COLORS (TURF / EZ / TRIM)</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={cfg.turfPrimary}
                onChange={(e) => setCfg({ ...cfg, turfPrimary: e.target.value })}
                className="w-9 h-8 border-2 border-white bg-transparent cursor-pointer"
                title="Turf Primary"
              />
              <input
                type="color"
                value={cfg.turfSecondary}
                onChange={(e) => setCfg({ ...cfg, turfSecondary: e.target.value })}
                className="w-9 h-8 border-2 border-white bg-transparent cursor-pointer"
                title="Turf Secondary"
              />
              <input
                type="color"
                value={cfg.endzoneBg}
                onChange={(e) => setCfg({ ...cfg, endzoneBg: e.target.value })}
                className="w-9 h-8 border-2 border-white bg-transparent cursor-pointer"
                title="Endzone Fill"
              />
              <input
                type="color"
                value={cfg.endzoneBorderColor}
                onChange={(e) => setCfg({ ...cfg, endzoneBorderColor: e.target.value })}
                className="w-9 h-8 border-2 border-white bg-transparent cursor-pointer"
                title="Endzone Trim"
              />
            </div>
          </div>

          <div className="min-w-0">
            <label className="block text-[10px] sm:text-[11px] text-[#E8C14B] mb-1.5">ATMOSPHERE</label>
            <select
              value={cfg.atmosphere}
              onChange={(e) => setCfg({ ...cfg, atmosphere: e.target.value as FieldAtmosphere })}
              className="w-full max-w-full min-w-0 truncate px-2 py-2 bg-[#062B66] border-2 border-white text-white text-[11px]"
            >
              {ATMOSPHERE_OPTIONS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 mt-4 pt-3 border-t-2 border-white/25">
          <button
            type="button"
            onClick={() => setCfg(buildDefaultFieldConfig(homeTeam, 'SUN'))}
            className="rb-pixel-btn px-3 py-2 bg-[#2855FF] text-white text-[11px] sm:text-xs"
          >
            RESET
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onSave(cfg);
              onClose();
            }}
            className="rb-pixel-btn px-5 py-2 bg-[#39B44A] text-white text-[11px] sm:text-xs"
          >
            SAVE FIELD ▶
          </button>
        </div>
      </div>
    </div>
  );
};
