import React, { useMemo, useState } from 'react';
import { CareerSave, Coordinator } from '../../types/career';
import { getTeamByIdForEra } from '../../data/teams';
import { getDefaultFrontOffice } from '../../engine/careerEngine';
import {
  COORDINATOR_POOL_SIZE,
  generateCoordinatorMarket,
  StaffCandidate,
} from '../../engine/coordinatorPoolEngine';
import { MoraleFace, PixelStars, WireBox } from '../shared/RetroUi';
import { PixelPortrait } from '../shared/PixelPortrait';
import { PixelBackArrow } from '../shared/PhonePixelIcons';
import { retroAudio } from '../../audio/retroAudio';

interface AvailableStaffViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onBack: () => void;
  stageBg?: string;
}

const REFRESH_HIRES_COST_CC = 5;

export const AvailableStaffView: React.FC<AvailableStaffViewProps> = ({
  save,
  onUpdateSave,
  onBack,
  stageBg,
}) => {
  const bg = stageBg || 'var(--rb-stage-bg, #392751)';
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const myTeam = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);
  const activeUni = myTeam.uniforms[save.uniformChoice];
  const fo = useMemo(
    () =>
      save.frontOffice
        ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
        : getDefaultFrontOffice(save.era),
    [save.frontOffice, save.era]
  );

  const [refreshSeed, setRefreshSeed] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const candidates = useMemo(
    () => generateCoordinatorMarket(refreshSeed, `${save.id}_${save.seasonNumber}_${save.week}`, safeEra),
    [refreshSeed, save.id, save.seasonNumber, save.week, safeEra]
  );

  const handleHire = (cand: StaffCandidate) => {
    if (fo.cc < cand.costCc) {
      retroAudio.play('error');
      setNotice(`NEED ${cand.costCc} CC TO HIRE ${cand.name.toUpperCase()} (${cand.costCc - fo.cc} SHORT)`);
      return;
    }
    retroAudio.play('success');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);
    nextFo.cc -= cand.costCc;
    next.frontOffice = nextFo;
    const hired: Coordinator = {
      name: cand.fullName,
      role: cand.role,
      rating: cand.rating,
      trait: cand.trait,
      age: cand.age,
    };
    if (cand.role === 'OF') next.coaches.of = hired;
    else next.coaches.df = hired;
    onUpdateSave(next);
    setNotice(`HIRED ${cand.role}: ${cand.fullName.toUpperCase()} (${cand.trait.toUpperCase()})!`);
  };

  const handleRefreshHires = () => {
    if (fo.cc < REFRESH_HIRES_COST_CC) {
      retroAudio.play('error');
      setNotice(
        `NEED ${REFRESH_HIRES_COST_CC} CC TO REFRESH HIRES (${REFRESH_HIRES_COST_CC - fo.cc} SHORT)`
      );
      return;
    }
    retroAudio.play('click');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);
    nextFo.cc -= REFRESH_HIRES_COST_CC;
    next.frontOffice = nextFo;
    onUpdateSave(next);
    setRefreshSeed((s) => s + 1);
    setNotice(`STAFF MARKET REFRESHED (-${REFRESH_HIRES_COST_CC} CC)!`);
  };

  const renderStaffCard = (
    role: 'OF' | 'DF',
    name: string,
    rating: number,
    morale: number,
    skinTone: string,
    hairColor: string,
    faceStyle: number,
    isCurrent: boolean,
    costCc?: number,
    trait?: string,
    onClick?: () => void
  ) => {
    const headerBg = role === 'OF' ? '#5BC0EB' : '#EF4444';
    const cardBody = (
      <div className="border-2 border-white bg-[#52525B] overflow-hidden shadow-[3px_3px_0_#000] w-full">
        <div
          className="px-1.5 pt-1.5 pb-1 flex flex-col items-center relative"
          style={{ backgroundColor: headerBg }}
        >
          <div className="w-full flex items-center justify-between">
            <span className="text-[9px] text-white rb-shadow leading-none">{role}</span>
            <MoraleFace morale={morale} size={15} />
          </div>
          <PixelPortrait
            skinTone={skinTone}
            hairColor={hairColor}
            faceStyle={faceStyle}
            jerseyColor={isCurrent ? activeUni.shirt : '#9CA3AF'}
            sleeveColor={isCurrent ? activeUni.sleeve : '#D1D5DB'}
            helmetColor={activeUni.helmet}
            jerseyNumber={0}
            isCoach
            size={42}
          />
        </div>
        <div className="px-1.5 py-2 text-center bg-[#52525B] border-t-2 border-black space-y-1">
          <div className="text-[9px] sm:text-[10px] text-white truncate" title={trait ? `${name} · ${trait}` : name}>
            {name}
          </div>
          <div className="flex justify-center">
            <PixelStars rating={rating} size={10} />
          </div>
          {!isCurrent && typeof costCc === 'number' && (
            <div className="flex items-center justify-center gap-1 text-[9px] sm:text-[10px] text-white tabular-nums pt-0.5">
              <span>{costCc}</span>
              <span className="rb-coin inline-flex w-3.5 h-3.5 bg-[#E8C14B] border border-black text-black text-[5px] items-center justify-center rb-no-text-shadow">
                CC
              </span>
            </div>
          )}
        </div>
      </div>
    );

    if (onClick) {
      return (
        <button
          key={`${role}_${name}_${costCc}`}
          type="button"
          onClick={onClick}
          title={trait ? `${role}: ${name} · ${trait} (${costCc} CC)` : undefined}
          className="w-full text-left cursor-pointer hover:brightness-110 active:translate-y-[1px] transition-transform"
        >
          {cardBody}
        </button>
      );
    }
    return cardBody;
  };

  return (
    <div className="flex-1 w-full min-h-0 flex flex-col justify-between p-4 sm:p-7 max-w-[1100px] mx-auto select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 pb-3">
        <div className="border-2 border-white px-3 py-1.5 flex items-center gap-2 text-xs shadow-[2px_2px_0_#000]">
          <span className="text-white tabular-nums">{fo.cc}</span>
          <span className="rb-coin inline-flex w-4 h-4 bg-[#E8C14B] border border-black text-black text-[6px] items-center justify-center rb-no-text-shadow">
            CC
          </span>
        </div>

        <h1 className="text-lg sm:text-2xl text-white tracking-widest rb-shadow text-center">
          AVAILABLE STAFF
        </h1>

        <div className="hidden sm:block text-[9px] text-white/60 tabular-nums text-right min-w-[64px]">
          {COORDINATOR_POOL_SIZE.toLocaleString()}+ POOL
        </div>
      </div>

      {notice && (
        <div className="mb-2 border-2 border-[#E8C14B] bg-black/35 px-3 py-1.5 text-center text-[10px] text-[#E8C14B]">
          {notice}
        </div>
      )}

      {/* Main Layout: Left CURRENT | Right AVAILABLE 4x2 (notched WireBox matching Athletics Office) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch my-auto py-2">
        <WireBox
          centerLabel="CURRENT"
          stageBg={bg}
          className="md:col-span-3 flex flex-col justify-between gap-3"
        >
          <div className="flex flex-col gap-3 flex-1 justify-center">
            {renderStaffCard(
              'OF',
              save.coaches.of.name.split(' ').slice(-1)[0],
              save.coaches.of.rating,
              64,
              '#f5d0b5',
              '#451a03',
              1,
              true
            )}
            {renderStaffCard(
              'DF',
              save.coaches.df.name.split(' ').slice(-1)[0],
              save.coaches.df.rating,
              62,
              '#c68642',
              '#18181b',
              2,
              true
            )}
          </div>
        </WireBox>

        <WireBox
          centerLabel="AVAILABLE"
          stageBg={bg}
          className="md:col-span-9 flex flex-col justify-center"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {candidates.map((cand) =>
              renderStaffCard(
                cand.role,
                cand.name,
                cand.rating,
                cand.morale,
                cand.skinTone,
                cand.hairColor,
                cand.faceStyle,
                false,
                cand.costCc,
                cand.trait,
                () => handleHire(cand)
              )
            )}
          </div>
        </WireBox>
      </div>

      {/* Bottom Action Bar */}
      <div className="pt-4 flex items-center justify-between gap-3">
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

        <button
          type="button"
          onClick={handleRefreshHires}
          disabled={fo.cc < REFRESH_HIRES_COST_CC}
          className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-6 py-3 text-xs tracking-wider inline-flex items-center gap-2.5 disabled:opacity-50"
        >
          <span>REFRESH HIRES</span>
          <span className="inline-flex items-center gap-1 tabular-nums text-[#E8C14B]">
            <span>{REFRESH_HIRES_COST_CC}</span>
            <span className="rb-coin inline-flex w-4 h-4 bg-[#E8C14B] border border-black text-black text-[6px] items-center justify-center rb-no-text-shadow">
              CC
            </span>
          </span>
        </button>
      </div>
    </div>
  );
};
