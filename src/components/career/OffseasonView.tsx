import React, { useEffect, useMemo, useState } from 'react';
import { CareerSave, OfferOption } from '../../types/career';
import { formatDivisionTitle, getTeamById } from '../../data/teams';
import {
  DraftBoardPick,
  evaluateCollegeDraftStock,
  evaluateHighSchoolRecruiting,
  generateDraftOrderBoard,
  startNextSeasonSameTeam,
} from '../../engine/careerEngine';
import { PixelJerseyPreview } from '../shared/PixelJerseyPreview';
import { TeamLogo } from '../shared/TeamLogo';
import { ConferenceEmblem } from '../shared/ConferenceEmblem';
import { PixelStars, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface OffseasonViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onReturnHome: () => void;
}

export const OffseasonView: React.FC<OffseasonViewProps> = ({
  save,
  onUpdateSave,
  onReturnHome,
}) => {
  const [combineReps, setCombineReps] = useState(0);
  const [combineClicks, setCombineClicks] = useState(0);
  const [combineActive, setCombineActive] = useState(false);

  const [negTarget, setNegTarget] = useState<number>(() => Math.floor(Math.random() * 11) + 1);
  const [negCurrent, setNegCurrent] = useState<number>(() => Math.floor(Math.random() * 11) + 1);
  const [negMsg, setNegMsg] = useState<string>(
    'GUESS IF HIDDEN VALUE (1-11) IS HIGHER OR LOWER FOR +20% OFFER!'
  );
  const [negBonusPct, setNegBonusPct] = useState<number>(0);
  const [negDone, setNegDone] = useState(false);

  const [draftPickIdx, setDraftPickIdx] = useState<number>(1);
  const [draftRoundTab, setDraftRoundTab] = useState<number>(1);
  const [draftAuto, setDraftAuto] = useState<boolean>(false);
  const [draftReport, setDraftReport] = useState<string>('');

  const draftBoard: DraftBoardPick[] = useMemo(() => {
    if (save.phase !== 'NFL_DRAFT_DAY' || !save.draftInfo) return [];
    return generateDraftOrderBoard(save, save.draftInfo);
  }, [save]);

  const isOnTheClockUser =
    save.phase === 'NFL_DRAFT_DAY' && !!save.draftInfo && draftPickIdx >= save.draftInfo.pick;

  useEffect(() => {
    if (save.phase !== 'NFL_DRAFT_DAY' || !save.draftInfo || !draftAuto || isOnTheClockUser) {
      return;
    }
    const timer = setInterval(() => {
      setDraftPickIdx((prev) => {
        const target = save.draftInfo!.pick;
        const nextVal = Math.min(target, prev + 1);
        const nextRd = Math.floor((nextVal - 1) / 32) + 1;
        setDraftRoundTab(nextRd);
        if (nextVal >= target) {
          retroAudio.play('starrating');
        } else {
          retroAudio.play('click', 0.25);
        }
        return nextVal;
      });
    }, 320);
    return () => clearInterval(timer);
  }, [save.phase, save.draftInfo, draftAuto, isOnTheClockUser]);

  const acceptCollegeOffer = (offer: OfferOption) => {
    retroAudio.play('starrating');
    const next = startNextSeasonSameTeam(save, offer.teamId, 'COLLEGE');
    next.player.contract = {
      salaryPerYear: offer.salaryOrNil,
      tdBonus: offer.tdBonus,
      yearsLeft: offer.years,
      role: offer.role,
      nilDeals: ['Campus Collective NIL'],
    };
    next.newsFeed.unshift({
      id: `sign_${Date.now()}`,
      week: 1,
      headline: `SIGNED: ${save.player.firstName} ${save.player.lastName} -> ${getTeamById(offer.teamId).name}`,
      body: `${save.player.recruitingStars}-star ${save.player.position} commits to ${getTeamById(offer.teamId).name}.`,
    });
    onUpdateSave(next);
  };

  const [juniorModalOpen, setJuniorModalOpen] = useState<boolean>(
    () => save.phase === 'OFFSEASON_PORTAL_OR_DRAFT' && save.era === 'COLLEGE' && save.eraYear === 3
  );

  const juniorDraftProj = useMemo(() => {
    if (save.era !== 'COLLEGE' || save.eraYear < 3) return null;
    return evaluateCollegeDraftStock(save, 14);
  }, [save]);

  useEffect(() => {
    if (save.phase === 'OFFSEASON_PORTAL_OR_DRAFT' && save.era === 'COLLEGE' && save.eraYear === 3) {
      setJuniorModalOpen(true);
    } else {
      setJuniorModalOpen(false);
    }
  }, [save.phase, save.era, save.eraYear]);

  const stayInCollege = () => {
    retroAudio.play('click');
    setJuniorModalOpen(false);
    onUpdateSave(startNextSeasonSameTeam(save));
  };

  const enterCombine = () => {
    retroAudio.play('beep2');
    setJuniorModalOpen(false);
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.phase = 'NFL_COMBINE';
    next.newsFeed.unshift({
      id: `decl_${Date.now()}`,
      week: 1,
      headline:
        save.eraYear === 3
          ? `JUNIOR DECLARES FOR PRO DRAFT: ${save.player.firstName.toUpperCase()} ${save.player.lastName.toUpperCase()}`
          : `PRO DRAFT BOUND: ${save.player.firstName.toUpperCase()} ${save.player.lastName.toUpperCase()}`,
      body: `${save.player.position} out of ${getTeamById(save.teamId).name} enters the NFL Scouting Combine.`,
    });
    onUpdateSave(next);
  };

  const runCombineDrill = () => {
    if (combineActive) {
      setCombineClicks((c) => c + 1);
      retroAudio.play('click', 0.4);
      return;
    }
    setCombineActive(true);
    setCombineClicks(1);
    setTimeout(() => {
      setCombineActive(false);
      setCombineReps((r) => r + 1);
      retroAudio.play('success');
    }, 2600);
  };

  const submitCombineToDraft = () => {
    const evalStock = evaluateCollegeDraftStock(save, combineClicks);
    retroAudio.play('brass1', 0.7);
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.phase = 'NFL_DRAFT_DAY';
    next.combineScore = {
      fortyYard: evalStock.fortyYard,
      benchReps: evalStock.benchReps,
      shuttle: evalStock.shuttle,
      draftRoundProj: evalStock.round,
    };
    next.draftInfo = {
      round: evalStock.round,
      pick: evalStock.overall,
      teamId: evalStock.teamId,
    };
    setDraftPickIdx(1);
    setDraftRoundTab(1);
    setDraftAuto(false);
    setDraftReport(evalStock.report);
    onUpdateSave(next);
  };

  const acceptDraftSelection = () => {
    if (!save.draftInfo) return;
    retroAudio.play('starrating');
    const draftTeam = getTeamById(save.draftInfo.teamId);
    const salary = Math.max(950000, Math.round((8 - save.draftInfo.round) * 1250000));
    const next = startNextSeasonSameTeam(save, draftTeam.id, 'NFL');
    next.player.contract = {
      salaryPerYear: salary,
      tdBonus: 15000 + (8 - save.draftInfo.round) * 4000,
      yearsLeft: 4,
      role: save.draftInfo.round <= 2 ? 'Starter' : 'Backup',
      nilDeals: [],
    };
    next.newsFeed.unshift({
      id: `draft_${Date.now()}`,
      week: 1,
      headline: `DRAFT: ${draftTeam.name} SELECT ${save.player.position} ${save.player.lastName} (#${save.draftInfo.pick})`,
      body: `RD ${save.draftInfo.round} PICK #${save.draftInfo.pick}. $${(salary / 1000000).toFixed(2)}M/YR.`,
    });
    onUpdateSave(next);
  };

  const guessContract = (dir: 'HIGHER' | 'LOWER') => {
    if (negDone) return;
    const win =
      (dir === 'HIGHER' && negTarget >= negCurrent) ||
      (dir === 'LOWER' && negTarget <= negCurrent);
    if (win) {
      retroAudio.play('success');
      setNegBonusPct(20);
      setNegMsg(`CORRECT! NUMBER WAS ${negTarget}. +20% ON ALL OFFERS!`);
    } else {
      retroAudio.play('error');
      setNegMsg(`MISSED — NUMBER WAS ${negTarget}. STANDARD OFFERS APPLY.`);
    }
    setNegDone(true);
    setNegCurrent(negTarget);
    setNegTarget(Math.floor(Math.random() * 11) + 1);
  };

  const acceptNflOffer = (offer: OfferOption) => {
    retroAudio.play('starrating');
    const salary = Math.round(offer.salaryOrNil * (1 + negBonusPct / 100));
    const next = startNextSeasonSameTeam(save, offer.teamId, 'NFL');
    next.player.contract = {
      salaryPerYear: salary,
      tdBonus: offer.tdBonus,
      yearsLeft: offer.years,
      role: offer.role,
      nilDeals: [],
    };
    onUpdateSave(next);
  };

  const reSignCurrentNfl = () => {
    retroAudio.play('starrating');
    const salary = Math.round(
      Math.max(2000000, (Number(save.player.starRating) || 3) * 5500000) * (1 + negBonusPct / 100)
    );
    const next = startNextSeasonSameTeam(save);
    next.player.contract = {
      salaryPerYear: salary,
      tdBonus: 30000,
      yearsLeft: 3,
      role: 'Franchise Star',
      nilDeals: [],
    };
    onUpdateSave(next);
  };

  const retireToHallOfFame = () => {
    retroAudio.play('brass1', 0.8);
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.era = 'RETIRED';
    next.phase = 'HALL_OF_FAME';
    onUpdateSave(next);
  };

  return (
    <div className="max-w-[1100px] w-full mx-auto px-4 py-6 flex flex-col gap-5 select-none">
      {save.phase === 'OFFSEASON_RECRUITING' &&
        (() => {
          const hsEval = evaluateHighSchoolRecruiting(save);
          return (
            <div className="flex flex-col gap-5">
              <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="text-[11px] text-[#E8C14B]">NATIONAL SIGNING DAY</div>
                  <h1 className="text-base sm:text-xl text-white rb-shadow mt-1.5">
                    CHOOSE COLLEGE PROGRAM
                  </h1>
                  <p className="text-[10px] sm:text-[11px] text-white/85 mt-2 leading-relaxed">
                    {hsEval.productionNote.toUpperCase()}
                  </p>
                </div>
                <div className="bg-[#062B66] border-2 border-[#E8C14B] px-4 py-2.5 flex items-center gap-4">
                  <div>
                    <div className="text-[10px] text-[#E8C14B]">SCOUT GRADE</div>
                    <div className="text-sm text-white mt-1">{hsEval.tierLabel.toUpperCase()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg text-[#4ADE80] tabular-nums">{hsEval.score}</div>
                    <div className="text-[10px] text-white/80">
                      GPA {(Number(save.player.relationships?.gpa) || 3.2).toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {save.pendingOffers.map((off) => {
                  const t = getTeamById(off.teamId);
                  return (
                    <div
                      key={off.id}
                      className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <PixelJerseyPreview
                          uniform={t.uniforms.home}
                          jerseyNumber={save.player.jersey}
                          skinTone={save.player.skinTone}
                          position={save.player.position}
                          size={64}
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] text-[#E8C14B] flex items-center gap-1.5 flex-wrap">
                            <ConferenceEmblem
                              conference={t.conference}
                              era={t.era}
                              subdivision={t.subdivision}
                              size={16}
                            />
                            <span className="px-1.5 py-0.5 bg-[#062B66] border border-white/50 text-[#38BDF8]">
                              {t.subdivision ?? 'FBS'}
                            </span>
                            <span>{t.conference.toUpperCase()}</span>
                          </div>
                          <div className="text-sm text-white mt-1 truncate">{t.name.toUpperCase()}</div>
                          <div className="mt-1">
                            <PixelStars rating={Math.max(1, Math.min(5, t.prestige))} />
                          </div>
                        </div>
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-white/85 leading-relaxed">
                        {off.pitch.toUpperCase()} · NIL{' '}
                        <span className="text-[#4ADE80] tabular-nums">
                          ${off.salaryOrNil.toLocaleString()}/YR
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => acceptCollegeOffer(off)}
                        className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[11px] sm:text-xs"
                      >
                        SIGN LETTER ▶
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

      {save.phase === 'OFFSEASON_PORTAL_OR_DRAFT' && (
        <div className="flex flex-col gap-5">
          {juniorModalOpen && save.eraYear === 3 && (
            <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-[#062B66] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 border-b-2 border-white/25 pb-3">
                  <div>
                    <div className="text-[10px] text-[#E8C14B]">JUNIOR YEAR DECISION</div>
                    <h2 className="text-base sm:text-lg text-white rb-shadow mt-1">
                      NFL DRAFT ELIGIBLE!
                    </h2>
                  </div>
                  <TeamLogo team={getTeamById(save.teamId)} size="sm" />
                </div>

                <div className="bg-[#062B66] border-2 border-white p-4 space-y-2.5 text-[11px] sm:text-xs leading-relaxed">
                  <div className="flex items-center justify-between">
                    <span className="text-white/75">PLAYER:</span>
                    <span className="text-white">
                      {save.player.firstName.toUpperCase()} {save.player.lastName.toUpperCase()} · {save.player.position}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/75">STAR RATING:</span>
                    <span className="text-[#E8C14B]">{save.player.starRating.toFixed(1)}★</span>
                  </div>
                  {juniorDraftProj && (
                    <div className="flex items-center justify-between">
                      <span className="text-white/75">DRAFT STOCK:</span>
                      <span className="text-[#4ADE80]">
                        PROJ ROUND {juniorDraftProj.round} (PICK #{juniorDraftProj.overall})
                      </span>
                    </div>
                  )}
                  <p className="text-white/85 pt-1 text-[10px] sm:text-[11px]">
                    AS A JUNIOR, YOU CAN ENTER THE PRO COMBINE NOW OR RETURN FOR YOUR SENIOR SEASON TO BOOST YOUR DRAFT GRADE AND CHASE ANOTHER TITLE.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={enterCombine}
                    className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] py-3.5 px-4 text-[11px] sm:text-xs"
                  >
                    DECLARE FOR PRO DRAFT ▶
                  </button>
                  <button
                    type="button"
                    onClick={stayInCollege}
                    className="rb-pixel-btn bg-[#E8C14B] text-black py-3.5 px-4 text-[11px] sm:text-xs"
                  >
                    RETURN FOR SENIOR YEAR
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setJuniorModalOpen(false)}
                  className="w-full text-center text-[10px] sm:text-[11px] text-white/80 hover:text-white cursor-pointer"
                >
                  VIEW TRANSFER PORTAL OFFERS FIRST ▼
                </button>
              </div>
            </div>
          )}

          <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] text-[#E8C14B]">
                COLLEGE OFFSEASON · YEAR {save.eraYear} {save.eraYear === 3 ? '(JUNIOR)' : save.eraYear >= 4 ? '(SENIOR)' : ''}
              </div>
              <h1 className="text-base sm:text-lg text-white rb-shadow mt-1.5">
                {save.eraYear >= 4
                  ? 'SENIOR YEAR COMPLETE · ENTER PRO DRAFT'
                  : save.eraYear === 3
                    ? 'JUNIOR DECLARATION OR TRANSFER PORTAL'
                    : 'TRANSFER PORTAL'}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              {save.eraYear < 4 && (
                <button
                  type="button"
                  onClick={stayInCollege}
                  className="rb-pixel-btn bg-[#062B66] text-white px-4 py-2.5 text-[11px] sm:text-xs"
                >
                  {save.eraYear === 3 ? 'RETURN FOR SENIOR YEAR' : `STAY AT ${getTeamById(save.teamId).shortName}`}
                </button>
              )}
              {save.eraYear >= 3 && (
                <button
                  type="button"
                  onClick={enterCombine}
                  className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-5 py-2.5 text-[11px] sm:text-xs"
                >
                  DECLARE FOR PRO DRAFT ▶
                </button>
              )}
            </div>
          </div>

          {save.eraYear < 4 && (
            <WireBox title="TRANSFER PORTAL OFFERS">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                {save.pendingOffers.map((off) => {
                  const t = getTeamById(off.teamId);
                  return (
                    <div
                      key={off.id}
                      className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <PixelJerseyPreview
                          uniform={t.uniforms.home}
                          jerseyNumber={save.player.jersey}
                          skinTone={save.player.skinTone}
                          position={save.player.position}
                          size={58}
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] text-[#E8C14B] flex items-center gap-1.5">
                            <ConferenceEmblem
                              conference={t.conference}
                              era={t.era}
                              subdivision={t.subdivision}
                              size={16}
                            />
                            <span className="px-1.5 py-0.5 bg-[#062B66] border border-white/50 text-[#38BDF8]">
                              {t.subdivision ?? 'FBS'}
                            </span>
                            <span>{t.conference.toUpperCase()}</span>
                          </div>
                          <div className="text-xs sm:text-sm text-white mt-1 truncate">{t.name.toUpperCase()}</div>
                          <div className="text-[10px] sm:text-[11px] text-[#4ADE80] mt-1 tabular-nums">
                            NIL: ${off.salaryOrNil.toLocaleString()}/YR
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => acceptCollegeOffer(off)}
                        className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[11px] sm:text-xs"
                      >
                        TRANSFER TO {t.shortName}
                      </button>
                    </div>
                  );
                })}
              </div>
            </WireBox>
          )}
        </div>
      )}

      {save.phase === 'NFL_COMBINE' && (
        <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-8 flex flex-col items-center text-center gap-5">
          <div className="text-[11px] text-[#E8C14B]">INDIANAPOLIS · PRO SCOUTING COMBINE</div>
          <h1 className="text-lg sm:text-2xl text-white rb-shadow">40-YARD &amp; SHUTTLE BURST</h1>
          <p className="text-[11px] sm:text-xs text-white/85 max-w-md leading-relaxed">
            TAP SPRINT FAST FOR 2.6 SECONDS TO BOOST YOUR DRAFT STOCK!
          </p>
          <div className="text-2xl text-[#E8C14B] tabular-nums">
            {combineClicks} <span className="text-[11px] text-white/80">BURST PTS</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!combineActive && combineReps > 0}
              onClick={runCombineDrill}
              className="rb-pixel-btn bg-[#E8C14B] text-black px-7 py-3.5 disabled:opacity-40 text-xs"
            >
              {combineActive ? 'TAP FAST!' : combineReps > 0 ? 'DRILL COMPLETE' : 'START DRILL'}
            </button>
            {combineReps > 0 && !combineActive && (
              <button
                type="button"
                onClick={submitCombineToDraft}
                className="rb-pixel-btn bg-[#39B44A] text-white px-6 py-3.5 text-xs"
              >
                ENTER DRAFT ▶
              </button>
            )}
          </div>
        </div>
      )}

      {save.phase === 'NFL_DRAFT_DAY' && save.draftInfo && (
        <div className="flex flex-col gap-5">
          <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] text-[#E8C14B]">
                PRO DRAFT LIVE · PROJ RD {save.draftInfo.round}
              </div>
              <h1 className="text-base sm:text-xl text-white rb-shadow mt-1.5">
                {isOnTheClockUser
                  ? 'THE PICK IS IN!'
                  : `PICK #${draftPickIdx} (RD ${Math.floor((draftPickIdx - 1) / 32) + 1})`}
              </h1>
            </div>

            {!isOnTheClockUser && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    const nextVal = Math.min(save.draftInfo!.pick, draftPickIdx + 1);
                    setDraftPickIdx(nextVal);
                    setDraftRoundTab(Math.floor((nextVal - 1) / 32) + 1);
                    if (nextVal >= save.draftInfo!.pick) retroAudio.play('starrating');
                  }}
                  className="rb-pixel-btn bg-[#062B66] text-white px-3.5 py-2.5 text-[11px] sm:text-xs"
                >
                  NEXT PICK
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setDraftAuto((v) => !v);
                  }}
                  className={`rb-pixel-btn px-3.5 py-2.5 text-[11px] sm:text-xs ${
                    draftAuto ? 'bg-[#39B44A] text-white' : 'bg-[#062B66] text-white'
                  }`}
                >
                  {draftAuto ? 'PAUSE SIM' : 'AUTO-SIM'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('starrating');
                    setDraftAuto(false);
                    setDraftPickIdx(save.draftInfo!.pick);
                    setDraftRoundTab(save.draftInfo!.round);
                  }}
                  className="rb-pixel-btn bg-[#E8C14B] text-black px-4 py-2.5 text-[11px] sm:text-xs"
                >
                  SKIP TO PICK
                </button>
              </div>
            )}
          </div>

          {isOnTheClockUser && (
            <div className="bg-[#062B66] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] p-6 flex flex-col items-center text-center gap-4">
              <div className="text-[11px] text-[#E8C14B]">
                RD {save.draftInfo.round} · PICK #{save.draftInfo.pick} OVERALL
              </div>
              <PixelJerseyPreview
                uniform={getTeamById(save.draftInfo.teamId).uniforms.home}
                jerseyNumber={save.player.jersey}
                skinTone={save.player.skinTone}
                position={save.player.position}
                size={96}
                animate
              />
              <div className="flex items-center justify-center gap-3">
                <TeamLogo team={getTeamById(save.draftInfo.teamId)} size="md" />
                <h2 className="text-lg sm:text-2xl text-white rb-shadow">
                  {getTeamById(save.draftInfo.teamId).name.toUpperCase()}
                </h2>
              </div>
              {draftReport && (
                <p className="text-[10px] sm:text-[11px] text-[#4ADE80] max-w-lg leading-relaxed">
                  {draftReport.toUpperCase()}
                </p>
              )}
              {save.combineScore && (
                <div className="text-[10px] sm:text-[11px] text-white/85 tabular-nums">
                  {save.combineScore.fortyYard}S 40-YD · {save.combineScore.benchReps} REPS ·{' '}
                  {save.combineScore.shuttle}S SHUTTLE
                </div>
              )}
              <button
                type="button"
                onClick={acceptDraftSelection}
                className="rb-pixel-btn bg-[#E8C14B] text-black px-7 py-3.5 text-xs"
              >
                SIGN ROOKIE DEAL ▶
              </button>
            </div>
          )}

          <WireBox title="DRAFT BOARD (ROUNDS 1-7)">
            <div className="bg-[#062B66] border-2 border-white/60 p-4 flex flex-col gap-3">
              <div className="flex flex-wrap gap-1.5 border-b-2 border-white/25 pb-3">
                {[1, 2, 3, 4, 5, 6, 7].map((rd) => (
                  <button
                    key={rd}
                    type="button"
                    onClick={() => setDraftRoundTab(rd)}
                    className={`rb-pixel-btn px-3 py-1.5 text-[10px] sm:text-[11px] ${
                      draftRoundTab === rd ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                    }`}
                  >
                    RD {rd}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                {draftBoard
                  .filter((p) => p.round === draftRoundTab)
                  .map((p) => {
                    const tm = getTeamById(p.teamId);
                    const announced = p.overall <= draftPickIdx;
                    const showUserBadge = p.isUserPick && announced;
                    return (
                      <div
                        key={p.overall}
                        className={`px-3 py-2 border-2 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] ${
                          showUserBadge
                            ? 'bg-[#2855FF] border-[#E8C14B] text-white'
                            : p.overall === draftPickIdx
                              ? 'bg-[#0C3E8F] border-[#38BDF8] text-white'
                              : 'bg-[#062B66] border-white/30 text-white/85'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[#E8C14B] w-9 shrink-0 tabular-nums">
                            #{p.overall}
                          </span>
                          <TeamLogo team={tm} size="xs" />
                          <div className="min-w-0">
                            <div className="truncate">
                              {tm.shortName} ·{' '}
                              {announced
                                ? p.isUserPick
                                  ? `${p.prospectName.toUpperCase()} (YOU)`
                                  : `${p.prospectPos} ${p.prospectName.toUpperCase()}`
                                : 'ON DECK'}
                            </div>
                            <div className="text-[10px] text-white/70 truncate mt-0.5">
                              {announced
                                ? `${p.prospectPos} · ${p.prospectSchool.toUpperCase()}`
                                : `RD ${p.round} PK ${p.pickInRound}`}
                            </div>
                          </div>
                        </div>
                        {showUserBadge && (
                          <span className="px-1.5 py-0.5 bg-[#E8C14B] text-black text-[10px]">
                            YOU
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          </WireBox>
        </div>
      )}

      {save.phase === 'OFFSEASON_FREE_AGENCY' && (
        <div className="flex flex-col gap-5">
          <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] text-[#E8C14B]">PRO FREE AGENCY</div>
              <h1 className="text-base sm:text-lg text-white rb-shadow mt-1.5">
                CONTRACT OFFERS
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={reSignCurrentNfl}
                className="rb-pixel-btn bg-[#39B44A] text-white px-4 py-2.5 text-[11px] sm:text-xs"
              >
                RE-SIGN {getTeamById(save.teamId).shortName}
              </button>
              <button
                type="button"
                onClick={retireToHallOfFame}
                className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-4 py-2.5 text-[11px] sm:text-xs"
              >
                HALL OF FAME
              </button>
            </div>
          </div>

          <div className="bg-[#062B66] border-2 border-white p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="text-[10px] sm:text-[11px] text-[#E8C14B]">AGENT NEGOTIATION (1-11)</div>
              <div className="text-[11px] sm:text-xs text-white mt-1.5 leading-relaxed">{negMsg}</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-base text-white bg-[#062B66] px-4 py-2 border-2 border-white tabular-nums">
                {negCurrent}
              </div>
              <button
                type="button"
                disabled={negDone}
                onClick={() => guessContract('HIGHER')}
                className="rb-pixel-btn bg-[#E8C14B] text-black px-3.5 py-2 disabled:opacity-40 text-[11px] sm:text-xs"
              >
                HIGHER
              </button>
              <button
                type="button"
                disabled={negDone}
                onClick={() => guessContract('LOWER')}
                className="rb-pixel-btn bg-[#062B66] text-white px-3.5 py-2 disabled:opacity-40 text-[11px] sm:text-xs"
              >
                LOWER
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {save.pendingOffers.map((off) => {
              const t = getTeamById(off.teamId);
              const adjSalary = Math.round(off.salaryOrNil * (1 + negBonusPct / 100));
              return (
                <div
                  key={off.id}
                  className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <PixelJerseyPreview
                      uniform={t.uniforms.home}
                      jerseyNumber={save.player.jersey}
                      skinTone={save.player.skinTone}
                      position={save.player.position}
                      size={58}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <TeamLogo team={t} size="xs" />
                        <span className="text-[10px] text-[#E8C14B] truncate">
                          {t.era === 'NFL' ? formatDivisionTitle(t.conference, t.division) : t.division.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm text-white mt-1 truncate">{t.name.toUpperCase()}</div>
                      <div className="text-[10px] sm:text-[11px] text-[#4ADE80] mt-1 tabular-nums">
                        ${(adjSalary / 1000000).toFixed(2)}M/YR · {off.years}Y
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => acceptNflOffer(off)}
                    className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[11px] sm:text-xs"
                  >
                    SIGN CONTRACT ▶
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {save.phase === 'HALL_OF_FAME' && (
        <div className="bg-[#062B66] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] p-8 flex flex-col items-center text-center gap-5">
          <div className="text-[11px] text-[#E8C14B]">CAREER RETIREMENT · HALL OF FAME</div>
          <h1 className="text-lg sm:text-2xl text-white rb-shadow">
            {save.player.firstName.toUpperCase()} {save.player.lastName.toUpperCase()} (#{save.player.jersey})
          </h1>
          <p className="text-[11px] sm:text-xs text-white/85 max-w-lg leading-relaxed">
            {save.seasonNumber} SEASONS · {save.trophies.length} CHAMPIONSHIP
            {save.trophies.length === 1 ? '' : 'S'}.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl">
            <div className="bg-[#062B66] border-2 border-white/60 p-3">
              <div className="text-[10px] text-white/75">GAMES</div>
              <div className="text-base text-white mt-1 tabular-nums">{save.careerStats.games}</div>
            </div>
            <div className="bg-[#062B66] border-2 border-white/60 p-3">
              <div className="text-[10px] text-white/75">TOTAL YDS</div>
              <div className="text-base text-white mt-1 tabular-nums">
                {Math.round(
                  save.careerStats.passYards + save.careerStats.rushYards + save.careerStats.recYards
                )}
              </div>
            </div>
            <div className="bg-[#062B66] border-2 border-white/60 p-3">
              <div className="text-[10px] text-white/75">TOTAL TDS</div>
              <div className="text-base text-[#E8C14B] mt-1 tabular-nums">
                {save.careerStats.passTD + save.careerStats.rushTD + save.careerStats.recTD}
              </div>
            </div>
            <div className="bg-[#062B66] border-2 border-white/60 p-3">
              <div className="text-[10px] text-white/75">RINGS</div>
              <div className="text-base text-[#4ADE80] mt-1 tabular-nums">
                {save.trophies.length}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onReturnHome}
            className="rb-pixel-btn bg-[#E8C14B] text-black px-6 py-3 text-xs"
          >
            NEW CAREER ▶
          </button>
        </div>
      )}
    </div>
  );
};
