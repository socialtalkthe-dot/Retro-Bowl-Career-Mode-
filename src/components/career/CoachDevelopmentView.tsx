import React, { useMemo, useState } from 'react';
import { CareerSave } from '../../types/career';
import { getDefaultFrontOffice } from '../../engine/careerEngine';
import { PixelBackArrow } from '../shared/PhonePixelIcons';
import { WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface CoachDevelopmentViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onBack: () => void;
  stageBg?: string;
}

interface ArchetypeRankDef {
  roman: string;
  title: string;
  cost: number;
  desc: string;
}

interface ArchetypeDef {
  id: string;
  label: string;
  ranks: ArchetypeRankDef[];
}

const ARCHETYPES: ArchetypeDef[] = [
  {
    id: 'RECRUITER',
    label: 'RECRUITER',
    ranks: [
      { roman: 'I', title: 'LOCAL PIPELINE', cost: 10, desc: 'Boost starting interest with local & in-state prospects.' },
      { roman: 'II', title: 'CLOSER', cost: 16, desc: 'Gain +15% bonus scouting & pitch power on top targets.' },
      { roman: 'III', title: 'NATIONAL BRAND', cost: 24, desc: 'Unlock higher prestige appeal for 4-star and 5-star talent.' },
      { roman: 'IV', title: 'EVALUATOR', cost: 32, desc: 'Reveal prospect traits and ceiling faster on the board.' },
      { roman: 'V', title: 'DYNASTY PIPELINE', cost: 44, desc: 'Top recruits and transfers give your program priority.' },
    ],
  },
  {
    id: 'DEVELOPER',
    label: 'DEVELOPER',
    ranks: [
      { roman: 'I', title: 'FOCUS PLAYERS', cost: 10, desc: 'Choose two roster players each season for bonus weekly XP.' },
      { roman: 'II', title: 'FASTER GROWTH', cost: 16, desc: 'All players gain +15% practice and game XP.' },
      { roman: 'III', title: 'OFFSEASON PLAN', cost: 24, desc: 'In Week 1, award +30 XP to one returning player.' },
      { roman: 'IV', title: 'BREAKTHROUGH', cost: 32, desc: 'Young players develop their attributes faster after wins.' },
      { roman: 'V', title: 'BUILD DEPTH', cost: 44, desc: 'Backups and reserves gain full starter XP from practice.' },
    ],
  },
  {
    id: 'CULTURE',
    label: 'CULTURE BUILDER',
    ranks: [
      { roman: 'I', title: 'OPEN DOOR', cost: 10, desc: 'Player meetings restore extra morale and cut toxicity.' },
      { roman: 'II', title: 'LOCKER ROOM', cost: 16, desc: 'Reduce morale drops after close losses by 50%.' },
      { roman: 'III', title: 'BOUNCE BACK', cost: 24, desc: 'Extra team stamina recovery after bye or rest weeks.' },
      { roman: 'IV', title: 'TEAM FIRST', cost: 32, desc: 'Lower injury chance across the roster by 20%.' },
      { roman: 'V', title: 'BROTHERHOOD', cost: 44, desc: 'Team morale stays elevated during postseason runs.' },
    ],
  },
  {
    id: 'TACTICIAN',
    label: 'TACTICIAN',
    ranks: [
      { roman: 'I', title: 'FILM STUDY', cost: 10, desc: 'Slight game-day awareness boost on 3rd down.' },
      { roman: 'II', title: 'HALFTIME ADJ.', cost: 16, desc: 'Second-half offense and defense play sharper.' },
      { roman: 'III', title: 'RED ZONE EDGE', cost: 24, desc: 'Improved touchdown efficiency inside the 20.' },
      { roman: 'IV', title: 'MATCHUP MASTER', cost: 32, desc: 'Extra edge against ranked and playoff opponents.' },
      { roman: 'V', title: 'CHESS MASTER', cost: 44, desc: 'Maximize coordinator rating synergy every week.' },
    ],
  },
  {
    id: 'PROGRAM',
    label: 'PROGRAM BUILDER',
    ranks: [
      { roman: 'I', title: 'BOOSTER APPEAL', cost: 10, desc: 'Earn +1 bonus CC after every home victory.' },
      { roman: 'II', title: 'FAN ENERGY', cost: 16, desc: 'Boost stadium attendance and fan rating gains.' },
      { roman: 'III', title: 'ADMIN TRUST', cost: 24, desc: 'Soften AD/Owner job security drops after tough weeks.' },
      { roman: 'IV', title: 'MEDIA DARLING', cost: 32, desc: 'Postgame press conferences generate extra hype.' },
      { roman: 'V', title: 'BLUE BLOOD', cost: 44, desc: 'Command lasting job security and maximum facility value.' },
    ],
  },
  {
    id: 'PEDIGREE',
    label: 'CHAMP. PEDIGREE',
    ranks: [
      { roman: 'I', title: 'BIG STAGE', cost: 10, desc: 'Team stays composed in rivalry and primetime matchups.' },
      { roman: 'II', title: 'CLUTCH GENE', cost: 16, desc: 'Boost late 4th-quarter performance.' },
      { roman: 'III', title: 'POSTSEASON PREP', cost: 24, desc: 'Extra XP and conditioning entering playoff weeks.' },
      { roman: 'IV', title: 'GOLD STANDARD', cost: 32, desc: 'Bonus coach security and prestige after bowl/playoff wins.' },
      { roman: 'V', title: 'HALL OF FAME', cost: 44, desc: 'Legacy score multiplier for every championship earned.' },
    ],
  },
];

export const CoachDevelopmentView: React.FC<CoachDevelopmentViewProps> = ({
  save,
  onUpdateSave,
  onBack,
  stageBg,
}) => {
  const bg = stageBg || 'var(--rb-stage-bg, #392751)';
  const fo = useMemo(
    () =>
      save.frontOffice
        ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
        : getDefaultFrontOffice(save.era),
    [save.frontOffice, save.era]
  );

  const devState = useMemo(
    () => ({
      ranks: save.coachDev?.ranks ?? { DEVELOPER: 1 },
      focusPlayerIds: save.coachDev?.focusPlayerIds ?? [],
    }),
    [save.coachDev]
  );

  const [selectedArchId, setSelectedArchId] = useState<string>('DEVELOPER');
  const [selectedRankIdx, setSelectedRankIdx] = useState<number>(() => {
    const owned = devState.ranks.DEVELOPER ?? 1;
    return Math.min(4, owned);
  });
  const [showFocusPicker, setShowFocusPicker] = useState(false);
  const [focusPage, setFocusPage] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const activeArch = ARCHETYPES.find((a) => a.id === selectedArchId) ?? ARCHETYPES[1];
  const ownedRankCount = Math.max(0, Math.min(5, devState.ranks[activeArch.id] ?? 0));
  const nextBuyIdx = ownedRankCount < 5 ? ownedRankCount : -1;
  const focusedRank = activeArch.ranks[Math.max(0, Math.min(4, selectedRankIdx))];
  const canBuyTarget = nextBuyIdx >= 0 && selectedRankIdx === nextBuyIdx;
  const buyCost = canBuyTarget ? activeArch.ranks[nextBuyIdx].cost : 0;
  const ccShort = Math.max(0, buyCost - fo.cc);

  const focusRoster = useMemo(() => save.roster ?? [], [save.roster]);
  const perPage = 5;
  const totalPages = Math.max(1, Math.ceil(focusRoster.length / perPage));
  const pageSlice = focusRoster.slice(focusPage * perPage, focusPage * perPage + perPage);

  const handleSelectArchetype = (id: string) => {
    retroAudio.play('click');
    setSelectedArchId(id);
    setShowFocusPicker(false);
    const owned = Math.max(0, Math.min(5, devState.ranks[id] ?? 0));
    setSelectedRankIdx(owned < 5 ? owned : 4);
    setNotice(null);
  };

  const handleBuyRank = () => {
    if (!canBuyTarget || ccShort > 0) {
      retroAudio.play('error');
      return;
    }
    retroAudio.play('starrating');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);
    nextFo.cc -= buyCost;
    next.frontOffice = nextFo;
    next.coachDev = {
      ranks: {
        ...(next.coachDev?.ranks ?? { DEVELOPER: 1 }),
        [activeArch.id]: ownedRankCount + 1,
      },
      focusPlayerIds: next.coachDev?.focusPlayerIds ?? [],
    };
    onUpdateSave(next);
    setSelectedRankIdx(Math.min(4, ownedRankCount + 1));
    setNotice(`UNLOCKED ${activeArch.label} ${activeArch.ranks[nextBuyIdx].roman}!`);
  };

  const handleToggleFocus = (playerId: string) => {
    const cur = devState.focusPlayerIds;
    const exists = cur.includes(playerId);
    let nextIds: string[];
    if (exists) {
      nextIds = cur.filter((id) => id !== playerId);
    } else if (cur.length >= 2) {
      nextIds = [cur[1], playerId];
    } else {
      nextIds = [...cur, playerId];
    }
    retroAudio.play('click');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.coachDev = {
      ranks: next.coachDev?.ranks ?? { DEVELOPER: 1 },
      focusPlayerIds: nextIds,
    };
    onUpdateSave(next);
  };

  return (
    <div className="flex-1 w-full min-h-0 flex flex-col justify-between p-4 sm:p-7 max-w-[1100px] mx-auto select-none">
      {/* Top Bar: [CC] | COACH DEVELOPMENT | [YEAR X] */}
      <div className="flex items-center justify-between gap-3 pb-3">
        <div className="border-2 border-white px-3 py-1.5 flex items-center gap-2 text-xs shadow-[2px_2px_0_#000]">
          <span className="text-white tabular-nums">{fo.cc}</span>
          <span className="rb-coin inline-flex w-4 h-4 bg-[#E8C14B] border border-black text-black text-[6px] items-center justify-center rb-no-text-shadow">
            CC
          </span>
        </div>

        <h1 className="text-lg sm:text-2xl text-white tracking-widest rb-shadow text-center">
          COACH DEVELOPMENT
        </h1>

        <div className="border-2 border-white px-3 py-1.5 text-xs text-white tabular-nums shadow-[2px_2px_0_#000]">
          YEAR {Math.max(1, save.eraYear || 1)}
        </div>
      </div>

      {notice && (
        <div className="mb-2 border-2 border-[#4ADE80] bg-black/35 px-3 py-1.5 text-center text-[10px] text-[#4ADE80]">
          {notice}
        </div>
      )}

      {/* Main 2-Column Layout matching reference screenshots */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch my-auto py-2">
        {/* Left: ARCHETYPES */}
        <WireBox
          centerLabel="ARCHETYPES"
          stageBg={bg}
          className="md:col-span-4 flex flex-col gap-2"
        >

          {ARCHETYPES.map((arch) => {
            const rank = Math.max(0, Math.min(5, devState.ranks[arch.id] ?? 0));
            const isSelected = arch.id === selectedArchId;
            return (
              <button
                key={arch.id}
                type="button"
                onClick={() => handleSelectArchetype(arch.id)}
                className={`w-full text-left px-3 py-2 border-2 cursor-pointer shadow-[2px_2px_0_#000] transition-colors ${
                  isSelected
                    ? 'bg-[#8E9AAF] border-white text-white'
                    : 'bg-transparent border-white/80 text-white hover:bg-white/10'
                }`}
              >
                <div className="text-[11px] sm:text-xs tracking-wide truncate">
                  {arch.label}
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span
                    className={`text-[9px] ${
                      rank > 0 ? 'text-[#4ADE80]' : 'text-white/60'
                    }`}
                  >
                    {rank > 0 ? `RANK ${rank} OF 5` : 'LOCKED'}
                  </span>
                  {rank > 0 && (
                    <div className="w-12 h-2.5 bg-black border border-black overflow-hidden">
                      <div
                        className="h-full bg-[#E8C14B]"
                        style={{ width: `${(rank / 5) * 100}%` }}
                      />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </WireBox>

        {/* Right: Rank List OR Focus Players Picker */}
        <WireBox
          centerLabel={activeArch.label}
          stageBg={bg}
          className="md:col-span-8 flex flex-col justify-between gap-3"
        >

          {showFocusPicker ? (
            <div className="flex-1 flex flex-col justify-between gap-3">
              <div className="text-[10px] sm:text-xs text-[#E8C14B] tracking-wider">
                CHOOSE TWO FOR THIS SEASON ({devState.focusPlayerIds.length}/2)
              </div>

              <div className="space-y-2">
                {pageSlice.map((p) => {
                  const isFocused = devState.focusPlayerIds.includes(p.id);
                  const parts = p.name.split(' ');
                  const shortName =
                    parts.length > 1
                      ? `${parts[0][0]}. ${parts.slice(1).join(' ')}`.toUpperCase()
                      : p.name.toUpperCase();
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleToggleFocus(p.id)}
                      className={`w-full py-2.5 px-4 border-2 text-xs sm:text-sm text-center cursor-pointer shadow-[2px_2px_0_#000] ${
                        isFocused
                          ? 'bg-[#E8C14B] border-white text-black rb-no-text-shadow'
                          : 'bg-transparent border-white text-white hover:bg-white/10'
                      }`}
                    >
                      {shortName} {isFocused ? '✓' : ''}
                    </button>
                  );
                })}
                {pageSlice.length === 0 && (
                  <div className="py-6 text-center text-xs text-white/60">
                    NO ROSTER PLAYERS AVAILABLE.
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    if (focusPage > 0) setFocusPage((p) => p - 1);
                    else setShowFocusPicker(false);
                  }}
                  className="rb-pixel-btn bg-transparent text-white px-6 py-2 text-xs"
                >
                  BACK
                </button>
                <span className="text-[10px] text-white/75 tabular-nums">
                  {focusPage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    if (focusPage + 1 < totalPages) setFocusPage((p) => p + 1);
                    else setShowFocusPicker(false);
                  }}
                  className="rb-pixel-btn bg-transparent text-white px-6 py-2 text-xs"
                >
                  {focusPage + 1 < totalPages ? 'NEXT' : 'DONE'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                {activeArch.ranks.map((rk, idx) => {
                  const isOwned = idx < ownedRankCount;
                  const isNext = idx === nextBuyIdx;
                  const isSelected = idx === selectedRankIdx;
                  return (
                    <button
                      key={rk.roman}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setSelectedRankIdx(idx);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 border-2 text-xs sm:text-sm cursor-pointer shadow-[2px_2px_0_#000] ${
                        isSelected
                          ? 'bg-[#8E9AAF] border-white text-white'
                          : isOwned
                            ? 'bg-transparent border-white/90 text-white hover:bg-white/10'
                            : 'bg-transparent border-white/75 text-white/90 hover:bg-white/10'
                      }`}
                    >
                      <span className="truncate">
                        {rk.roman} {rk.title}
                      </span>
                      <span
                        className={`shrink-0 tabular-nums text-[10px] sm:text-xs ${
                          isOwned
                            ? 'text-[#4ADE80]'
                            : isNext && ccShort === 0
                              ? 'text-[#E8C14B]'
                              : 'text-[#E8C14B]/80'
                        }`}
                      >
                        {isOwned ? 'OWNED' : `${rk.cost} CC`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-white/40 pt-3 text-[10px] sm:text-xs text-white/90 leading-relaxed min-h-[44px]">
                {focusedRank.desc}
              </div>
            </div>
          )}
        </WireBox>
      </div>

      {/* Bottom Action Bar */}
      <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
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

          {(devState.ranks.DEVELOPER ?? 0) >= 1 && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setFocusPage(0);
                setShowFocusPicker((v) => !v);
              }}
              className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-5 py-3 text-xs tracking-wider"
            >
              {showFocusPicker ? 'VIEW RANKS' : 'FOCUS PLAYERS'}
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!canBuyTarget || ccShort > 0}
          onClick={handleBuyRank}
          className={`rb-pixel-btn px-7 py-3 text-xs sm:text-sm tracking-wider min-w-[200px] ${
            canBuyTarget && ccShort === 0
              ? 'bg-[#E8C14B] text-black'
              : 'bg-[#262626] text-white/55 border-white/45'
          }`}
          style={canBuyTarget && ccShort === 0 ? { textShadow: 'none' } : undefined}
        >
          {ownedRankCount >= 5
            ? 'MAXED OUT'
            : !canBuyTarget
              ? 'LOCKED'
              : ccShort > 0
                ? `${ccShort} CC SHORT`
                : `UNLOCK (${buyCost} CC)`}
        </button>
      </div>
    </div>
  );
};
