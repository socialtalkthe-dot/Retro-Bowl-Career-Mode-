import React, { useMemo } from 'react';
import { CareerSave } from '../../types/career';
import { buildJobSecurityReport } from '../../engine/coachSecurityEngine';
import { PixelBackArrow } from '../shared/PhonePixelIcons';
import { WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface JobSecurityViewProps {
  save: CareerSave;
  onBack: () => void;
  stageBg?: string;
}

export const JobSecurityView: React.FC<JobSecurityViewProps> = ({
  save,
  onBack,
  stageBg,
}) => {
  const report = useMemo(() => buildJobSecurityReport(save), [save]);
  const bg = stageBg || 'var(--rb-stage-bg, #392751)';

  const toneColor = (tone: 'GOOD' | 'WARN' | 'BAD' | 'NEUTRAL') => {
    if (tone === 'GOOD') return '#4ADE80';
    if (tone === 'WARN') return '#FACC15';
    if (tone === 'BAD') return '#F87171';
    return '#CBD5E1';
  };

  return (
    <div
      className="flex-1 w-full min-h-0 flex flex-col justify-between p-5 sm:p-8 max-w-[1060px] mx-auto select-none"
    >
      {/* Centered clean uppercase pixel title */}
      <div className="text-center pt-1 pb-4">
        <h1 className="text-xl sm:text-3xl text-white tracking-widest rb-shadow">
          JOB SECURITY
        </h1>
      </div>

      {/* Main stacked clean wireframe dashboard matching reference */}
      <div className="flex-1 flex flex-col justify-center gap-6 my-auto">
        {/* Top Meter Box */}
        <WireBox
          centerLabel={`${report.shortName.toUpperCase()} · YEAR ${report.eraYear} AS HEAD COACH`}
          stageBg={bg}
          className="px-5 pt-5 pb-5"
        >
          <div className="flex items-center justify-between gap-3 mb-2.5 text-xs sm:text-sm tracking-wider">
            <span style={{ color: report.statusColor }}>{report.statusLabel}</span>
            <span style={{ color: report.trendColor }}>{report.trendLabel}</span>
          </div>
          <div className="w-full h-7 sm:h-8 bg-black border-2 border-black overflow-hidden">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${Math.max(2, report.securityPct)}%`,
                backgroundColor: report.statusColor,
              }}
            />
          </div>
        </WireBox>

        {/* Bottom 2-Column Split: THIS SEASON | PAST SEASONS */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          <WireBox
            centerLabel="THIS SEASON"
            stageBg={bg}
            className="md:col-span-7 flex flex-col gap-3 px-5 pt-5 pb-5"
          >

            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm tabular-nums">
              <span className="text-white">
                RECORD {report.wins}-{report.losses}
                {report.ties > 0 ? `-${report.ties}` : ''}
              </span>
              <span className="text-white/75">
                {report.bossTitle} EXPECTS {report.expectedWins}-{report.expectedLosses}
              </span>
            </div>

            <div className="text-xs sm:text-sm tracking-wider">
              <span className="text-white/75">{report.bossTitle} GOALS </span>
              <span className="text-[#E8C14B]">{report.goalTier.replace(/_/g, ' ')}</span>
            </div>

            <div className="space-y-2.5 pt-1">
              {report.goals.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <span className="text-white truncate">{g.label}</span>
                  <span
                    className="shrink-0 tracking-wide"
                    style={{ color: toneColor(g.tone) }}
                  >
                    {g.status}
                  </span>
                </div>
              ))}
            </div>
          </WireBox>

          <WireBox
            centerLabel="PAST SEASONS"
            stageBg={bg}
            className="md:col-span-5 flex flex-col px-5 pt-5 pb-5"
          >

            {report.pastSeasons.length === 0 ? (
              <div className="text-xs sm:text-sm text-white/60 tracking-wider pt-1">
                NOTHING YET.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[190px] overflow-y-auto pr-1">
                {report.pastSeasons.map((p, idx) => (
                  <div
                    key={`${p.seasonNumber}_${idx}`}
                    className="flex items-center justify-between gap-2 text-[10px] sm:text-xs border-b border-white/15 pb-1.5 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <div className="text-white truncate">
                        YR {p.seasonNumber} · {p.teamName.toUpperCase()}
                      </div>
                      <div className="text-white/70 tabular-nums mt-0.5">
                        {p.record} · {p.finish.toUpperCase()}
                      </div>
                    </div>
                    <span
                      className="shrink-0 text-[10px]"
                      style={{ color: toneColor(p.tone) }}
                    >
                      {p.verdict}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </WireBox>
        </div>
      </div>

      {/* Bottom-left crisp square back button */}
      <div className="pt-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            retroAudio.play('click');
            onBack();
          }}
          aria-label="Back"
          className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white w-12 h-12 flex items-center justify-center"
        >
          <PixelBackArrow size={22} />
        </button>
      </div>
    </div>
  );
};
