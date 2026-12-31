import React, { useMemo } from 'react';
import { CareerSave } from '../../types/career';
import { buildJobSecurityReport } from '../../engine/coachSecurityEngine';
import { WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface NewsPopupModalProps {
  popup: NonNullable<CareerSave['pendingNewsPopup']>;
  stageBg?: string;
  onContinue: () => void;
  onOpenLeagueNews?: () => void;
}

export const NewsPopupModal: React.FC<NewsPopupModalProps> = ({
  popup,
  stageBg = '#392751',
  onContinue,
  onOpenLeagueNews,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-5 sm:p-10 select-none"
      style={{ backgroundColor: stageBg }}
    >
      <div className="w-full max-w-[780px] flex flex-col gap-6">
        <h1 className="text-center text-xl sm:text-3xl text-white tracking-widest rb-shadow">
          NEWS
        </h1>

        <div className="border-2 border-white px-6 sm:px-10 py-10 sm:py-12 text-center space-y-5 shadow-[4px_4px_0_#000] bg-black/15">
          <div className="text-xs sm:text-sm text-white tracking-widest rb-shadow">
            {popup.category}
          </div>

          <div className="text-sm sm:text-lg text-white tracking-wide leading-relaxed rb-shadow">
            {popup.headline}
          </div>

          {popup.subline && (
            <div className="text-[10px] sm:text-xs text-[#E8C14B] leading-relaxed">
              {popup.subline}
            </div>
          )}

          {popup.scores && popup.scores.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-[10px] text-white/85 tabular-nums">
              {popup.scores.map((sc, i) => (
                <span key={i} className="px-2.5 py-1 bg-black/30 border border-white/25">
                  {sc.away} {sc.awayScore} · {sc.home} {sc.homeScore}
                  {sc.upset ? ' (UPSET)' : ''}
                </span>
              ))}
            </div>
          )}

          <div className="pt-2 text-xs sm:text-sm text-white/90">
            {onOpenLeagueNews ? (
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  onOpenLeagueNews();
                }}
                className="hover:text-[#E8C14B] underline cursor-pointer"
              >
                {popup.moreHint || 'More in League > NEWS.'}
              </button>
            ) : (
              <span>{popup.moreHint || 'More in League > NEWS.'}</span>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onContinue();
            }}
            className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-8 py-3 text-xs sm:text-sm tracking-widest"
          >
            CONTINUE
          </button>
        </div>
      </div>
    </div>
  );
};

interface AdGoalsPopupModalProps {
  save: CareerSave;
  stageBg?: string;
  onContinue: () => void;
  onOpenJobSecurity?: () => void;
}

export const AdGoalsPopupModal: React.FC<AdGoalsPopupModalProps> = ({
  save,
  stageBg = '#392751',
  onContinue,
  onOpenJobSecurity,
}) => {
  const report = useMemo(() => buildJobSecurityReport(save), [save]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-5 sm:p-10 select-none"
      style={{ backgroundColor: stageBg }}
    >
      <div className="w-full max-w-[760px] flex flex-col gap-6">
        <h1 className="text-center text-xl sm:text-3xl text-white tracking-widest rb-shadow">
          {report.bossTitle} GOALS
        </h1>

        <WireBox
          centerLabel={`${report.shortName.toUpperCase()} · YEAR ${report.eraYear} EXPECTATIONS`}
          stageBg={stageBg}
          className="px-6 sm:px-10 pt-6 pb-8 space-y-5 bg-black/15"
        >

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm border-b border-white/25 pb-3 tabular-nums">
            <span className="text-white">
              TARGET: <span className="text-[#E8C14B]">{report.goalTier.replace(/_/g, ' ')}</span>
            </span>
            <span className="text-white/85">
              {report.bossTitle} EXPECTS {report.expectedWins}-{report.expectedLosses}
            </span>
          </div>

          <div className="space-y-3">
            {report.goals.map((g, idx) => (
              <div
                key={g.id}
                className="flex items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <span className="text-white">
                  {idx + 1}. {g.label}
                </span>
                <span className="text-[#E8C14B] shrink-0">{g.status}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center text-[10px] sm:text-xs text-white/75">
            TRACK PROGRESS ANYTIME IN FRONT OFFICE &gt; JOB SECURITY.
          </div>
        </WireBox>

        <div className="flex items-center justify-between gap-3">
          {onOpenJobSecurity ? (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenJobSecurity();
              }}
              className="rb-pixel-btn bg-transparent hover:bg-white/10 text-[#E8C14B] px-5 py-3 text-xs tracking-wider"
            >
              JOB SECURITY
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              onContinue();
            }}
            className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-8 py-3 text-xs sm:text-sm tracking-widest"
          >
            CONTINUE
          </button>
        </div>
      </div>
    </div>
  );
};
