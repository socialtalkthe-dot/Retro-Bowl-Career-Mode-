import React, { useMemo, useState } from 'react';
import { CareerSave, PlayerRecords } from '../../types/career';
import {
  getDefaultPlayerRecords,
  getPlayerLegacyScore,
} from '../../engine/careerEngine';
import { WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface HallOfFameRecordsViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onBack: () => void;
}

export const HallOfFameRecordsView: React.FC<HallOfFameRecordsViewProps> = ({
  save,
  onUpdateSave,
  onBack,
}) => {
  const [tab, setTab] = useState<'RECORDS' | 'HOF'>('RECORDS');
  const [confirmReset, setConfirmReset] = useState(false);

  const records: PlayerRecords = useMemo(() => {
    const base = { ...getDefaultPlayerRecords(), ...(save.playerRecords || {}) };
    return {
      ...base,
      longestFg: Math.max(base.longestFg, Math.round(Number(save.careerStats.fgLong) || 0)),
      bestPassSeason: Math.max(base.bestPassSeason, Math.round(Number(save.seasonStats.passYards) || 0)),
      bestPassCareer: Math.max(base.bestPassCareer, Math.round(Number(save.careerStats.passYards) || 0)),
      bestRecSeason: Math.max(base.bestRecSeason, Math.round(Number(save.seasonStats.recYards) || 0)),
      bestRecCareer: Math.max(base.bestRecCareer, Math.round(Number(save.careerStats.recYards) || 0)),
      bestRushSeason: Math.max(base.bestRushSeason, Math.round(Number(save.seasonStats.rushYards) || 0)),
      bestRushCareer: Math.max(base.bestRushCareer, Math.round(Number(save.careerStats.rushYards) || 0)),
    };
  }, [save.playerRecords, save.seasonStats, save.careerStats]);

  const legacyScore = useMemo(() => getPlayerLegacyScore(save), [save]);

  const recordRows: Array<{ label: string; value: string }> = [
    { label: 'Longest passing play', value: `${records.longestPassPlay}y` },
    { label: 'Longest rushing play', value: `${records.longestRushPlay}y` },
    { label: 'Longest passing TD', value: `${records.longestPassTd}y` },
    { label: 'Longest rushing TD', value: `${records.longestRushTd}y` },
    { label: 'Longest pass (air)', value: `${records.longestPassAir}y` },
    { label: 'Longest field goal', value: `${records.longestFg}y` },
    { label: 'Best passing game', value: `${records.bestPassGame}y` },
    { label: 'Best passing season', value: `${records.bestPassSeason}y` },
    { label: 'Best passing career', value: `${records.bestPassCareer}y` },
    { label: 'Best receiving game', value: `${records.bestRecGame}y` },
    { label: 'Best receiving season', value: `${records.bestRecSeason}y` },
    { label: 'Best receiving career', value: `${records.bestRecCareer}y` },
    { label: 'Best rushing game', value: `${records.bestRushGame}y` },
    { label: 'Best rushing season', value: `${records.bestRushSeason}y` },
    { label: 'Best rushing career', value: `${records.bestRushCareer}y` },
    { label: 'Most tackles game', value: `${records.mostTacklesGame}` },
    { label: 'Most sacks game', value: `${records.mostSacksGame}` },
    { label: 'Most INTs game', value: `${records.mostIntsGame}` },
  ];

  const handleResetRecords = () => {
    retroAudio.play('click');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.playerRecords = getDefaultPlayerRecords();
    onUpdateSave(next);
    setConfirmReset(false);
  };

  return (
    <div className="flex-1 w-full p-4 sm:p-6 flex flex-col justify-between max-w-[1040px] mx-auto select-none">
      {/* Header Title + Compact Tab Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div className="w-24 hidden sm:block" />
        <div className="text-center text-xs sm:text-base text-white rb-shadow">
          <span className="text-[#EF4444]">*</span>
          <span className="text-white">*</span>
          <span className="text-[#94A3B8]">*</span>
          <span className="mx-3">{tab === 'RECORDS' ? 'PLAYER RECORDS' : 'HALL OF FAME'}</span>
          <span className="text-[#94A3B8]">*</span>
          <span className="text-white">*</span>
          <span className="text-[#EF4444]">*</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('RECORDS')}
            className={`rb-pixel-btn px-2.5 py-1.5 text-[8px] ${
              tab === 'RECORDS' ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
            }`}
          >
            RECORDS
          </button>
          <button
            type="button"
            onClick={() => setTab('HOF')}
            className={`rb-pixel-btn px-2.5 py-1.5 text-[8px] ${
              tab === 'HOF' ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
            }`}
          >
            HOF
          </button>
        </div>
      </div>

      {/* Main White-Bordered Wireframe Box matching image.png */}
      {tab === 'RECORDS' ? (
        <div className="flex-1 border-2 border-white bg-[#2855FF]/35 shadow-[4px_4px_0_#000] p-4 overflow-y-auto max-h-[65vh]">
          <div className="space-y-2.5 max-w-[780px]">
            {recordRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 text-[10px] sm:text-xs text-white"
              >
                <span className="truncate">{row.label}</span>
                <span className="text-[#E8C14B] tabular-nums shrink-0 w-24 text-left">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 border-2 border-white bg-[#062B66]/70 shadow-[4px_4px_0_#000] p-4 overflow-y-auto max-h-[65vh] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <WireBox title="LEGACY SCORE">
              <div className="text-base text-[#E8C14B] pt-1 tabular-nums">{legacyScore}</div>
            </WireBox>
            <WireBox title="MVP AWARDS">
              <div className="text-base text-white pt-1 tabular-nums">
                {Math.round(Number(save.careerStats.mvpAwards) || 0)}
              </div>
            </WireBox>
            <WireBox title="CHAMPIONSHIPS">
              <div className="text-base text-[#4ADE80] pt-1 tabular-nums">{save.trophies.length}</div>
            </WireBox>
          </div>

          <WireBox title="TROPHIES & HONORS">
            {save.trophies.length === 0 ? (
              <div className="text-[9px] text-white/75 py-2">
                NO CHAMPIONSHIP TROPHIES YET. WIN POSTSEASON TITLES TO ENSHRINE YOUR LEGACY.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 pt-1">
                {save.trophies.map((tr, i) => (
                  <span
                    key={`${tr}_${i}`}
                    className="border-2 border-[#E8C14B] bg-[#041D48] px-2.5 py-1 text-[8px] text-[#E8C14B]"
                  >
                    {tr.toUpperCase()}
                  </span>
                ))}
              </div>
            )}
          </WireBox>

          <WireBox title="CAREER TIMELINE">
            {save.history.length === 0 ? (
              <div className="text-[9px] text-white/75 py-2">
                COMPLETE SEASON 1 TO LOG YOUR FIRST CAREER MILESTONE.
              </div>
            ) : (
              <div className="space-y-2 pt-1">
                {save.history.map((m, idx) => (
                  <div
                    key={`${m.season}_${idx}`}
                    className="border border-white/40 bg-[#041D48] p-2.5 text-[8px] text-white flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      S{m.season} ({m.era}) · {m.teamName.toUpperCase()}
                    </span>
                    <span className="text-[#E8C14B]">
                      {m.record} · {m.finish.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </WireBox>
        </div>
      )}

      {/* Bottom Action Row: [<-] | [RESET] */}
      <div className="pt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rb-pixel-btn bg-white text-[#062B66] px-4 py-2.5 text-xs"
        >
          &lt;-
        </button>

        {tab === 'RECORDS' && (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="rb-pixel-btn bg-[#2855FF] text-white px-6 py-2.5 text-[10px]"
          >
            RESET
          </button>
        )}

        <div className="w-16" />
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#062B66] border-2 border-white shadow-[5px_5px_0_#000] p-5 space-y-4 text-center">
            <div className="text-xs text-[#E8C14B]">RESET PLAYER RECORDS?</div>
            <div className="text-[8px] text-white leading-relaxed">
              THIS CLEARS YOUR RECORD BOARD MILESTONES TO 0. SEASON STATS REMAIN INTACT.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rb-pixel-btn bg-[#041D48] text-white py-2.5 text-[9px]"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleResetRecords}
                className="rb-pixel-btn bg-[#7F1D1D] text-white py-2.5 text-[9px]"
              >
                CONFIRM
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
