import React from 'react';
import { CareerSave, DilemmaChoice, DilemmaEvent } from '../../types/career';
import { getTeamById } from '../../data/teams';
import { PixelPortrait } from '../shared/PixelPortrait';
import { WireBox } from '../shared/RetroUi';

interface DilemmaModalProps {
  save: CareerSave;
  dilemma: DilemmaEvent;
  onSelectChoice: (choice: DilemmaChoice) => void;
}

function formatEffectsLine(choice: DilemmaChoice): string {
  const e = choice.effects;
  const parts: string[] = [];
  if (e.morale) parts.push(`MORALE ${e.morale > 0 ? `+${e.morale}` : e.morale}%`);
  if (e.fans) parts.push(`FANS ${e.fans > 0 ? `+${e.fans}` : e.fans}%`);
  if (e.coach) parts.push(`COACH ${e.coach > 0 ? `+${e.coach}` : e.coach}%`);
  if (e.teammates) parts.push(`TEAM ${e.teammates > 0 ? `+${e.teammates}` : e.teammates}%`);
  if (e.condition) parts.push(`COND ${e.condition > 0 ? `+${e.condition}` : e.condition}%`);
  if (e.gpa) parts.push(`GPA ${e.gpa > 0 ? `+${e.gpa.toFixed(2)}` : e.gpa.toFixed(2)}`);
  if (e.xp) parts.push(`XP +${e.xp}`);
  if (e.cash) parts.push(`${e.cash > 0 ? '+' : '-'}$${Math.abs(e.cash).toLocaleString()}`);
  return parts.join(' · ') || choice.summary;
}

export const DilemmaModal: React.FC<DilemmaModalProps> = ({
  save,
  dilemma,
  onSelectChoice,
}) => {
  const myTeam = getTeamById(save.teamId);
  const mate = save.roster[0];
  const isCoachEvent =
    dilemma.category === 'DISCIPLINE' ||
    dilemma.category === 'ACADEMICS' ||
    dilemma.category === 'TEAM_CULTURE';
  const isMediaOrSponsor =
    dilemma.category === 'MEDIA' ||
    dilemma.category === 'NIL' ||
    dilemma.category === 'NIL_FINANCE';

  const speakerLabel = isCoachEvent
    ? `COACH ${save.coaches.hc.name.toUpperCase()}`
    : dilemma.category === 'LOCKER_ROOM' && mate
      ? `${mate.position} ${mate.name.toUpperCase()}`
      : isMediaOrSponsor
        ? save.era === 'NFL'
          ? 'LEAGUE PRESS DESK'
          : 'CAMPUS NIL & MEDIA'
        : `CAREER EVENT · WK ${save.week}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-2xl bg-[#062B66] border-2 border-white shadow-[6px_6px_0_#000] p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b-2 border-white/30 pb-2.5">
          <div className="text-xs sm:text-sm text-[#E8C14B] rb-shadow">
            {dilemma.title.toUpperCase()}
          </div>
          <span className="text-[8px] text-white/80 tracking-wide">
            {dilemma.category.replace('_', ' ')}
          </span>
        </div>

        <WireBox title={speakerLabel} stageBg="#062B66">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 pt-1">
            <PixelPortrait
              skinTone={mate?.skinTone ?? save.player.skinTone}
              hairColor={
                isCoachEvent
                  ? myTeam.uniforms.home.helmet
                  : mate?.hairColor ?? save.player.hairColor
              }
              faceStyle={
                isCoachEvent
                  ? 2
                  : mate?.faceStyle ?? save.player.faceStyle
              }
              jerseyColor={
                isMediaOrSponsor
                  ? '#1E293B'
                  : myTeam.uniforms.home.shirt
              }
              sleeveColor={myTeam.uniforms.home.sleeve}
              helmetColor={myTeam.uniforms.home.helmet}
              isCoach={isCoachEvent}
              coachIndex={save.seasonNumber}
              size={72}
            />
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <p className="text-[10px] sm:text-xs text-white leading-relaxed">
                {dilemma.prompt.toUpperCase()}
              </p>
              <div className="text-[8px] text-[#E8C14B]/90">
                CHOOSE YOUR RESPONSE FOR {myTeam.shortName} · WEEK {save.week}
              </div>
            </div>
          </div>
        </WireBox>

        <div className="space-y-2.5">
          {dilemma.choices.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectChoice(ch)}
              className={`rb-pixel-btn w-full px-4 py-3 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
                idx === 0
                  ? 'bg-[#E8C14B] text-black'
                  : 'bg-[#2855FF] text-white hover:bg-[#3B66FF]'
              }`}
            >
              <div className="space-y-1">
                <div className="text-[10px] font-bold">
                  {ch.label.toUpperCase()}
                </div>
                <div
                  className={`text-[8px] leading-snug ${
                    idx === 0 ? 'text-black/80' : 'text-white/85'
                  }`}
                >
                  {ch.summary.toUpperCase()}
                </div>
              </div>
              <span
                className={`text-[8px] shrink-0 tabular-nums ${
                  idx === 0 ? 'text-[#041D48]' : 'text-[#E8C14B]'
                }`}
              >
                {formatEffectsLine(ch)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
