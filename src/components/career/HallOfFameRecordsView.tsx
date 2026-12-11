import React, { useMemo, useState } from 'react';
import { CareerSave, PlayerRecords } from '../../types/career';
import { getDefaultPlayerRecords } from '../../engine/careerEngine';
import { getCareerLegacyBreakdown } from '../../engine/legacyHelper';
import { TeamLogo } from '../shared/TeamLogo';
import { TrackBar, WireBox } from '../shared/RetroUi';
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

  const legacyBreakdown = useMemo(() => getCareerLegacyBreakdown(save), [save]);
  const legacyScore = legacyBreakdown.legacyScore;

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
              tab === 'RECORDS' ? 'bg-[#D2D20A] text-black' : 'bg-[#05326E] text-white'
            }`}
          >
            RECORDS
          </button>
          <button
            type="button"
            onClick={() => setTab('HOF')}
            className={`rb-pixel-btn px-2.5 py-1.5 text-[8px] ${
              tab === 'HOF' ? 'bg-[#D2D20A] text-black' : 'bg-[#05326E] text-white'
            }`}
          >
            HOF
          </button>
        </div>
      </div>

      {/* Main White-Bordered Wireframe Box matching image.png */}
      {tab === 'RECORDS' ? (
        <div className="flex-1 border-2 border-white bg-[#2C68FF]/35 shadow-[-3px_3px_0_#000] p-4 overflow-y-auto max-h-[65vh]">
          <div className="space-y-2.5 max-w-[780px]">
            {recordRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 text-[10px] sm:text-xs text-white"
              >
                <span className="truncate">{row.label}</span>
                <span className="text-[#D2D20A] tabular-nums shrink-0 w-24 text-left">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 border-2 border-white bg-[#05326E]/70 shadow-[-3px_3px_0_#000] p-4 overflow-y-auto max-h-[65vh] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <WireBox title="LEGACY SCORE">
              <div className="text-base text-[#D2D20A] pt-1 tabular-nums">{legacyScore}</div>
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

          <WireBox title={`HALL OF FAME METER · ${legacyBreakdown.hofPct}% (${legacyBreakdown.hofVerdict})`}>
            <div className="pt-1 space-y-2">
              <TrackBar
                value={Math.max(0, Math.round(legacyBreakdown.hofPct / 10))}
                max={10}
                cap={10}
                fillHex={legacyBreakdown.hofPct >= 60 ? '#4ADE80' : '#D2D20A'}
                heightClass="h-5"
              />
            </div>
          </WireBox>

          <WireBox title="CAREER TROPHY CASE">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {legacyBreakdown.trophyCase.map((slot) => (
                <div
                  key={slot.id}
                  className={`border-2 p-2.5 text-center ${
                    slot.earned
                      ? 'bg-[#14532D] border-[#4ADE80] text-white'
                      : 'bg-[#05326E] border-white/30 text-white/55'
                  }`}
                >
                  <div className={`text-[7px] ${slot.earned ? 'text-[#D2D20A]' : 'text-white/60'}`}>
                    {slot.eraTag}
                  </div>
                  <div className="text-[8px] mt-1 leading-tight">{slot.label}</div>
                  <div className="text-[7px] mt-1 text-[#4ADE80]">
                    {slot.earned ? 'UNLOCKED' : 'LOCKED'}
                  </div>
                </div>
              ))}
            </div>
          </WireBox>

          <WireBox title="HIGH SCHOOL -> COLLEGE -> NFL TIMELINE">
            <div className="space-y-2.5 pt-1">
              {legacyBreakdown.eraTimeline.map((eraNode) => (
                <div
                  key={eraNode.era}
                  className={`border p-2.5 space-y-1.5 ${
                    eraNode.isCurrent
                      ? 'border-[#D2D20A] bg-[#05326E]'
                      : 'border-white/30 bg-[#05326E]/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[8px]">
                    <span className={eraNode.isCurrent ? 'text-[#D2D20A]' : 'text-white'}>
                      {eraNode.label} {eraNode.isCurrent ? '(ACTIVE)' : ''}
                    </span>
                    <span className="text-[#38BDF8] tabular-nums">
                      {Math.round(eraNode.stats?.games || 0)} G ·{' '}
                      {Math.round((eraNode.stats?.passYards || 0) + (eraNode.stats?.rushYards || 0) + (eraNode.stats?.recYards || 0))} YDS ·{' '}
                      {Math.round((eraNode.stats?.passTD || 0) + (eraNode.stats?.rushTD || 0) + (eraNode.stats?.recTD || 0))} TD
                    </span>
                  </div>
                  {eraNode.currentTeam && (
                    <div className="flex items-center justify-between gap-2 text-[8px] text-white bg-[#05326E] px-2 py-1">
                      <div className="flex items-center gap-2">
                        <TeamLogo team={eraNode.currentTeam} size="xs" />
                        <span>{eraNode.currentTeam.name.toUpperCase()}</span>
                      </div>
                      <span className="text-[#D2D20A]">WK {save.week}</span>
                    </div>
                  )}
                  {eraNode.entries.map(({ entry, team }, idx) => (
                    <div
                      key={`${entry.season}_${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-[8px] text-white/90"
                    >
                      <div className="flex items-center gap-2">
                        <TeamLogo team={team} size="xs" />
                        <span>
                          S{entry.season ?? entry.seasonNumber ?? idx + 1} · {entry.teamName.toUpperCase()} ({entry.record})
                        </span>
                      </div>
                      <span className="text-[#D2D20A]">{entry.finish.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </WireBox>
        </div>
      )}

      {/* Bottom Action Row: [<-] | [RESET] */}
      <div className="pt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rb-pixel-btn bg-white text-[#05326E] px-4 py-2.5 text-xs"
        >
          &lt;-
        </button>

        {tab === 'RECORDS' && (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="rb-pixel-btn bg-[#2C68FF] text-white px-6 py-2.5 text-[10px]"
          >
            RESET
          </button>
        )}

        <div className="w-16" />
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#05326E] border-2 border-white shadow-[-3px_3px_0_#000] p-5 space-y-4 text-center">
            <div className="text-xs text-[#D2D20A]">RESET PLAYER RECORDS?</div>
            <div className="text-[8px] text-white leading-relaxed">
              THIS CLEARS YOUR RECORD BOARD MILESTONES TO 0. SEASON STATS REMAIN INTACT.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rb-pixel-btn bg-[#05326E] text-white py-2.5 text-[9px]"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleResetRecords}
                className="rb-pixel-btn bg-[#C82323] text-white py-2.5 text-[9px]"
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
