import React, { useEffect, useMemo, useState } from 'react';
import { CareerEra, CareerSave, CombineDrillResults, OfferOption, Position, Teammate } from '../../types/career';
import { formatDivisionTitle, getTeamByIdForEra } from '../../data/teams';
import {
  acceptCoachCarouselOffer,
  acceptMidseasonCutOffer,
  calculateStarRating,
  DraftBoardPick,
  evaluateCollegeDraftStock,
  evaluateHighSchoolRecruiting,
  generateDraftOrderBoard,
  generateSeasonAwardsAndRecap,
  getDefaultFrontOffice,
  POSITION_RATING_CAPS,
  proceedFromSeasonRecap,
  signNilDealOption,
  signNflContractExtension,
  startNextSeasonSameTeam,
  transitionRetiredPlayerToCoach,
} from '../../engine/careerEngine';
import { PixelJerseyPreview } from '../shared/PixelJerseyPreview';
import { TeamLogo } from '../shared/TeamLogo';
import { ConferenceEmblem } from '../shared/ConferenceEmblem';
import { PixelStars, WireBox } from '../shared/RetroUi';
import { NflCombineShowcase } from './NflCombineShowcase';
import { retroAudio } from '../../audio/retroAudio';

interface OffseasonViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onReturnHome: () => void;
}

const COLLEGE_NIL_CATALOG = [
  {
    id: 'nil_gridiron',
    name: 'Gridiron Apparel Co.',
    pitch: 'National Cleats & Gear Endorsement',
    annualBoost: 35000,
    signingCash: 15000,
    minStars: 3.0,
  },
  {
    id: 'nil_auto',
    name: 'Statewide Auto Group',
    pitch: 'Local TV Commercial & Appearance Package',
    annualBoost: 22000,
    signingCash: 10000,
    minStars: 2.0,
  },
  {
    id: 'nil_energy',
    name: '8-Bit Fuel Hydration',
    pitch: 'Campus Collective Ambassador Deal',
    annualBoost: 55000,
    signingCash: 25000,
    minStars: 4.0,
  },
];

export const OffseasonView: React.FC<OffseasonViewProps> = ({
  save,
  onUpdateSave,
  onReturnHome,
}) => {
  const [recapStep, setRecapStep] = useState<1 | 2 | 3>(1);
  const [nilNotice, setNilNotice] = useState<string | null>(null);
  const [extDone, setExtDone] = useState<boolean>(false);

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

  useEffect(() => {
    setRecapStep(1);
    setNilNotice(null);
    setExtDone(false);
  }, [save.phase, save.seasonNumber]);

  const currentTeam = getTeamByIdForEra(save.teamId, save.era, save.selectedState);
  const isCoach = save.careerMode === 'COACH';
  const [coachSignedIds, setCoachSignedIds] = useState<string[]>([]);
  const [coachHubNotice, setCoachHubNotice] = useState<string | null>(null);

  useEffect(() => {
    setCoachSignedIds([]);
    setCoachHubNotice(null);
  }, [save.phase, save.seasonNumber]);

  const activeRecap = useMemo(() => {
    if (save.phase !== 'SEASON_RECAP') return null;
    return save.seasonRecap ?? generateSeasonAwardsAndRecap(save, 'Season Complete').recap;
  }, [save]);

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
    const offTeam = getTeamByIdForEra(offer.teamId, 'COLLEGE');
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
      headline: `SIGNED: ${save.player.firstName} ${save.player.lastName} -> ${offTeam.name}`,
      body: `${save.player.recruitingStars}-star ${save.player.position} commits to ${offTeam.name}.`,
    });
    onUpdateSave(next);
  };

  const [draftPromptOpen, setDraftPromptOpen] = useState<boolean>(
    () => save.phase === 'OFFSEASON_PORTAL_OR_DRAFT' && save.era === 'COLLEGE' && save.eraYear === 3
  );

  const earlyDraftProj = useMemo(() => {
    if (save.era !== 'COLLEGE' || save.eraYear < 2) return null;
    return evaluateCollegeDraftStock(save, {
      fortyTime: 4.55,
      shuttleTime: 4.18,
      positionDrillScore: 76,
      overallCombineScore: 74,
    });
  }, [save]);

  useEffect(() => {
    if (save.phase === 'OFFSEASON_PORTAL_OR_DRAFT' && save.era === 'COLLEGE' && save.eraYear === 3) {
      setDraftPromptOpen(true);
    } else {
      setDraftPromptOpen(false);
    }
  }, [save.phase, save.era, save.eraYear]);

  const stayInCollege = () => {
    retroAudio.play('click');
    setDraftPromptOpen(false);
    onUpdateSave(startNextSeasonSameTeam(save));
  };

  const enterCombine = () => {
    retroAudio.play('beep2');
    setDraftPromptOpen(false);
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.phase = 'NFL_COMBINE';
    next.newsFeed.unshift({
      id: `decl_${Date.now()}`,
      week: 1,
      headline:
        save.eraYear < 4
          ? `EARLY ENTRY DECLARES FOR NFL DRAFT: ${save.player.firstName.toUpperCase()} ${save.player.lastName.toUpperCase()}`
          : `NFL DRAFT BOUND: ${save.player.firstName.toUpperCase()} ${save.player.lastName.toUpperCase()}`,
      body: `${save.player.position} out of ${currentTeam.name} enters the NFL Scouting Combine.`,
    });
    onUpdateSave(next);
  };

  const handleCompleteCombineShowcase = (results: CombineDrillResults) => {
    const evalStock = evaluateCollegeDraftStock(save, results);
    retroAudio.play('brass1', 0.7);
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.phase = 'NFL_DRAFT_DAY';
    next.combineScore = {
      fortyYard: evalStock.fortyYard,
      benchReps: evalStock.benchReps,
      shuttle: evalStock.shuttle,
      draftRoundProj: evalStock.round,
      positionDrillScore: evalStock.positionDrillScore,
      overallCombineScore: evalStock.overallCombineScore,
    };
    next.draftInfo = {
      round: evalStock.round,
      pick: evalStock.overall,
      teamId: evalStock.teamId,
      fortyYard: evalStock.fortyYard,
      benchReps: evalStock.benchReps,
      shuttle: evalStock.shuttle,
      report: evalStock.report,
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
    const draftTeam = getTeamByIdForEra(save.draftInfo.teamId, 'NFL');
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

  const hsGradeLabels = ['FRESHMAN', 'SOPHOMORE', 'JUNIOR', 'SENIOR'];
  const hsCurrentGrade = hsGradeLabels[Math.max(0, Math.min(3, save.eraYear - 1))];
  const hsNextGrade = hsGradeLabels[Math.max(0, Math.min(3, save.eraYear))];

  return (
    <div className="max-w-[1100px] w-full mx-auto px-4 py-6 flex flex-col gap-5 select-none">
      {save.phase === 'SEASON_RECAP' && activeRecap && (
        <div className="flex flex-col gap-5">
          <div className="bg-[#062B66] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <TeamLogo team={currentTeam} size="md" />
              <div>
                <div className="text-[10px] text-[#E8C14B]">
                  SEASON {activeRecap.season} WRAP-UP · {activeRecap.era.replace('_', ' ')}
                </div>
                <h1 className="text-base sm:text-xl text-white rb-shadow mt-1">
                  {activeRecap.teamName.toUpperCase()} ({activeRecap.record}) · {activeRecap.finishLabel.toUpperCase()}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[8px]">
              {[
                { step: 1 as const, label: '1. POSTSEASON' },
                { step: 2 as const, label: '2. AWARDS' },
                { step: 3 as const, label: '3. NEXT YEAR' },
              ].map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setRecapStep(s.step);
                  }}
                  className={`rb-pixel-btn px-2.5 py-1.5 ${
                    recapStep === s.step ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                  }`}
                  style={recapStep === s.step ? { textShadow: 'none' } : undefined}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {recapStep === 1 && (
            <WireBox
              title={
                activeRecap.era === 'HIGH_SCHOOL'
                  ? 'STATE PLAYOFF BRACKET & CHAMPIONSHIP RECAP'
                  : activeRecap.era === 'COLLEGE'
                    ? 'CONFERENCE TITLES, BOWLS & CFP RECAP'
                    : 'NFL PLAYOFFS & RETRO BOWL RECAP'
              }
            >
              <div className="space-y-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="border-2 border-white/50 bg-[#062B66] p-3">
                    <div className="text-[8px] text-white/70">FINAL RECORD</div>
                    <div className="text-base text-[#E8C14B] mt-1 tabular-nums">{activeRecap.record}</div>
                  </div>
                  <div className="border-2 border-white/50 bg-[#062B66] p-3">
                    <div className="text-[8px] text-white/70">SEASON FINISH</div>
                    <div className="text-[11px] text-[#4ADE80] mt-1">{activeRecap.finishLabel.toUpperCase()}</div>
                  </div>
                  <div className="border-2 border-[#E8C14B] bg-[#062B66] p-3">
                    <div className="text-[8px] text-[#E8C14B]">TOP CHAMPION</div>
                    <div className="text-[11px] text-white mt-1">{activeRecap.championName.toUpperCase()}</div>
                  </div>
                </div>

                {activeRecap.bracketRounds.length > 0 ? (
                  <div className="space-y-2">
                    <div className="text-[9px] text-[#38BDF8]">YOUR POSTSEASON PATH</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {activeRecap.bracketRounds.map((br, i) => (
                        <div
                          key={`${br.round}_${i}`}
                          className={`border-2 p-3 flex items-center justify-between gap-2 text-[9px] ${
                            br.won ? 'border-[#4ADE80] bg-[#14532D]/60' : 'border-[#EF4444] bg-[#7F1D1D]/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[#E8C14B] truncate">{br.round.toUpperCase()}</div>
                            <div className="text-white truncate mt-0.5">{br.matchup.toUpperCase()}</div>
                          </div>
                          <span className="shrink-0 font-bold tabular-nums text-white">{br.result}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="border border-white/40 bg-[#062B66] p-4 text-[9px] text-white/80 text-center">
                    REGULAR SEASON CONCLUDED ({activeRecap.record}). NO POSTSEASON APPEARANCE THIS YEAR.
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('beep2');
                      setRecapStep(2);
                    }}
                    className="rb-pixel-btn bg-[#E8C14B] text-black px-5 py-2.5 text-[10px]"
                    style={{ textShadow: 'none' }}
                  >
                    NEXT: AWARDS CEREMONY ▶
                  </button>
                </div>
              </div>
            </WireBox>
          )}

          {recapStep === 2 && (
            <WireBox title={`${activeRecap.era.replace('_', ' ')} AWARDS CEREMONY`}>
              <div className="space-y-4 pt-1">
                {activeRecap.awards.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeRecap.awards.map((aw) => (
                      <div
                        key={aw.id}
                        className="border-2 border-[#E8C14B] bg-[#062B66] p-3.5 space-y-1 shadow-[3px_3px_0_#000]"
                      >
                        <div className="flex items-center justify-between text-[8px]">
                          <span className="text-[#38BDF8]">{aw.level} HONOR</span>
                          <span className="text-[#4ADE80]">EARNED</span>
                        </div>
                        <div className="text-xs text-[#E8C14B] rb-shadow">{aw.title.toUpperCase()}</div>
                        <div className="text-[8px] text-white/85 leading-relaxed">{aw.detail}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="border border-white/40 bg-[#062B66] p-4 text-[9px] text-white/80 text-center">
                    NO POSTSEASON HONORS EARNED THIS YEAR — BUILD BIGGER SEASON PRODUCTION TO CLAIM TROPHIES!
                  </div>
                )}

                {activeRecap.heismanFinalists && activeRecap.heismanFinalists.length > 0 && (
                  <div className="border-2 border-white bg-[#041E47] p-4 space-y-2.5">
                    <div className="text-[10px] text-[#E8C14B]">
                      HEISMAN TROPHY BALLOTING (NEW YORK CEREMONY)
                    </div>
                    <div className="space-y-2">
                      {activeRecap.heismanFinalists.map((hf, idx) => (
                        <div
                          key={`${hf.name}_${idx}`}
                          className={`p-2.5 border flex flex-wrap items-center justify-between gap-2 text-[8px] ${
                            hf.isUser
                              ? 'border-[#E8C14B] bg-[#2855FF]/60 text-white'
                              : 'border-white/35 bg-[#062B66] text-white/85'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-[#E8C14B] mr-2">#{idx + 1}</span>
                            <span className="font-bold">
                              {hf.name.toUpperCase()} ({hf.position} · {hf.school})
                            </span>
                            {hf.isUser && (
                              <span className="ml-2 px-1.5 py-0.5 bg-[#E8C14B] text-black text-[7px]">
                                YOU
                              </span>
                            )}
                            <div className="text-[7px] text-white/75 mt-0.5">{hf.statLine}</div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[10px] text-[#4ADE80] tabular-nums">{hf.votesPct}%</div>
                            <div className="text-[7px] text-white/60">1ST PLACE VOTES</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setRecapStep(1)}
                    className="rb-pixel-btn bg-[#062B66] text-white px-4 py-2 text-[9px]"
                  >
                    ◀ BRACKET
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('beep2');
                      setRecapStep(3);
                    }}
                    className="rb-pixel-btn bg-[#E8C14B] text-black px-5 py-2.5 text-[10px]"
                    style={{ textShadow: 'none' }}
                  >
                    NEXT: PROGRESSION &amp; OFFSEASON ▶
                  </button>
                </div>
              </div>
            </WireBox>
          )}

          {recapStep === 3 && (
            <WireBox title={isCoach ? 'HEAD COACH & PROGRAM EVALUATION' : 'GRADE, ROSTER & NEXT-STEP PROGRESSION'}>
              <div className="space-y-4 pt-1">
                {isCoach ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="border-2 border-white bg-[#062B66] p-4 space-y-1.5">
                      <div className="text-[8px] text-[#38BDF8]">COACHING RECORD &amp; SCHEME</div>
                      <div className="text-xs text-[#E8C14B]">
                        {activeRecap.teamName.toUpperCase()} ({activeRecap.record})
                      </div>
                      <div className="text-[8px] text-white/85">
                        SCHEME: {(save.coachScheme ?? 'PRO_STYLE').replace(/_/g, ' ')} · HC LVL {save.player.level}
                      </div>
                    </div>
                    <div className="border-2 border-[#E8C14B] bg-[#062B66] p-4 space-y-1.5">
                      <div className="text-[8px] text-[#E8C14B]">AD / OWNER JOB SECURITY</div>
                      <div
                        className={`text-xs ${
                          (save.coachSecurity ?? 78) < 25
                            ? 'text-[#EF4444]'
                            : (save.coachSecurity ?? 78) >= 75
                              ? 'text-[#4ADE80]'
                              : 'text-[#E8C14B]'
                        }`}
                      >
                        {Math.round(save.coachSecurity ?? 78)}%{' '}
                        {(save.coachSecurity ?? 78) < 25 ? '· HOT SEAT / FIRING RISK' : '· PROGRAM BACKING'}
                      </div>
                      <div className="text-[8px] text-white/85 leading-relaxed">
                        {activeRecap.era === 'HIGH_SCHOOL'
                          ? 'RECRUIT VARSITY CLASS & REVIEW CAROUSEL OFFERS IN THE COACH OFFSEASON HUB.'
                          : activeRecap.era === 'COLLEGE'
                            ? 'SIGN TRANSFER PORTAL & RECRUITS OR REVIEW COACHING CAROUSEL OFFERS.'
                            : 'DRAFT ROOKIES, SIGN FREE AGENTS & MANAGE SALARY CAP IN THE COACH OFFSEASON HUB.'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {activeRecap.era === 'HIGH_SCHOOL' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="border-2 border-white bg-[#062B66] p-4 space-y-1.5">
                          <div className="text-[8px] text-[#38BDF8]">CLASS &amp; AGE PROGRESSION</div>
                          <div className="text-xs text-[#E8C14B]">
                            {save.eraYear < 4 && save.player.age < 17
                              ? `${hsCurrentGrade} (AGE ${save.player.age}) -> ${hsNextGrade} (AGE ${save.player.age + 1})`
                              : `${hsCurrentGrade} GRADUATING -> NATIONAL SIGNING DAY`}
                          </div>
                          <div className="text-[8px] text-white/80">
                            GPA: {(Number(save.player.relationships.gpa) || 3.2).toFixed(2)} · RATING:{' '}
                            {save.player.starRating.toFixed(1)}★
                          </div>
                        </div>
                        <div className="border-2 border-[#E8C14B] bg-[#062B66] p-4 space-y-1.5">
                          <div className="text-[8px] text-[#E8C14B]">COLLEGE RECRUITING STOCK</div>
                          <div className="text-xs text-[#4ADE80]">
                            {activeRecap.recruitingStars ?? save.player.recruitingStars}★ PROSPECT
                          </div>
                          <div className="text-[8px] text-white/85 leading-relaxed">
                            {activeRecap.recruitingNote}
                          </div>
                        </div>
                      </div>
                    )}

                    {activeRecap.era === 'COLLEGE' && (
                      <div className="border-2 border-white bg-[#062B66] p-4 space-y-2 text-[9px]">
                        <div className="text-[#E8C14B]">COLLEGE OFFSEASON STATUS (YEAR {save.eraYear})</div>
                        <div className="text-white/90">
                          {save.eraYear >= 4
                            ? 'SENIOR SEASON COMPLETE — READY FOR THE NFL SCOUTING COMBINE & DRAFT.'
                            : save.eraYear >= 2
                              ? 'ELIGIBLE TO DECLARE EARLY FOR THE NFL DRAFT, SIGN NEW NIL DEALS, OR ENTER THE TRANSFER PORTAL.'
                              : 'OFFSEASON HUB UNLOCKED — SIGN NIL SPONSOR DEALS OR EXPLORE THE TRANSFER PORTAL.'}
                        </div>
                      </div>
                    )}

                    {activeRecap.era === 'NFL' && (
                      <div className="border-2 border-white bg-[#062B66] p-4 space-y-2 text-[9px]">
                        <div className="text-[#E8C14B]">PRO STATUS · AGE {save.player.age}</div>
                        <div className="text-white/90">
                          {save.player.age >= 38
                            ? 'HALL OF FAME RETIREMENT CEREMONY AWAITS.'
                            : save.player.contract.yearsLeft <= 1
                              ? 'CONTRACT EXPIRING — NEGOTIATE RE-SIGNING OR FREE AGENCY OFFERS IN THE PRO OFFSEASON HUB.'
                              : `${save.player.contract.yearsLeft - 1} YEAR(S) REMAINING — REVIEW EXTENSIONS & ROSTER PROGRESSION IN THE PRO OFFSEASON HUB.`}
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setRecapStep(2)}
                    className="rb-pixel-btn bg-[#062B66] text-white px-4 py-2 text-[9px]"
                  >
                    ◀ AWARDS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('starrating');
                      onUpdateSave(proceedFromSeasonRecap(save));
                    }}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-6 py-3 text-[10px]"
                  >
                    {activeRecap.nextStepLabel} ▶
                  </button>
                </div>
              </div>
            </WireBox>
          )}
        </div>
      )}

      {isCoach &&
        (save.phase === 'OFFSEASON_RECRUITING' ||
          save.phase === 'OFFSEASON_PORTAL_OR_DRAFT' ||
          save.phase === 'OFFSEASON_FREE_AGENCY') &&
        (() => {
          const fo = save.frontOffice
            ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
            : getDefaultFrontOffice(save.era);
          const targetEra: Exclude<CareerEra, 'RETIRED'> =
            save.era === 'RETIRED' ? 'NFL' : save.era;
          const coachTitle =
            targetEra === 'HIGH_SCHOOL'
              ? 'HS HEAD COACH OFFSEASON HUB'
              : targetEra === 'COLLEGE'
                ? 'COLLEGE HC RECRUITING & PORTAL HUB'
                : 'NFL COACH DRAFT & FREE AGENCY HUB';
          const prospects: Array<{
            id: string;
            name: string;
            position: Position;
            jersey: number;
            age: number;
            rating: number;
            potential: number;
            costCc: number;
            tag: string;
          }> =
            targetEra === 'HIGH_SCHOOL'
              ? [
                  { id: 'off_hs_1', name: 'D. Morales', position: 'QB', jersey: 9, age: 15, rating: 3.5, potential: 4.5, costCc: 6, tag: '4★ FRESHMAN QB' },
                  { id: 'off_hs_2', name: 'J. Vance', position: 'WR', jersey: 13, age: 16, rating: 3.5, potential: 4.5, costCc: 6, tag: '4★ SPEED WR' },
                  { id: 'off_hs_3', name: 'K. Bell', position: 'RB', jersey: 24, age: 16, rating: 3.0, potential: 4.0, costCc: 5, tag: '3★ WORKHORSE RB' },
                  { id: 'off_hs_4', name: 'T. Mack', position: 'LB', jersey: 52, age: 16, rating: 3.5, potential: 4.5, costCc: 6, tag: '4★ MIKE LB' },
                ]
              : targetEra === 'COLLEGE'
                ? [
                    { id: 'off_col_1', name: 'M. Penix', position: 'QB', jersey: 9, age: 21, rating: 4.0, potential: 5.0, costCc: 8, tag: '4★ PORTAL QB' },
                    { id: 'off_col_2', name: 'L. Burden', position: 'WR', jersey: 3, age: 19, rating: 4.5, potential: 5.0, costCc: 10, tag: '5★ PREP RECRUIT' },
                    { id: 'off_col_3', name: 'O. Gordon', position: 'RB', jersey: 0, age: 20, rating: 4.0, potential: 4.5, costCc: 8, tag: '4★ PORTAL RB' },
                    { id: 'off_col_4', name: 'C. Downs', position: 'DB', jersey: 2, age: 19, rating: 4.5, potential: 5.0, costCc: 9, tag: '5★ PORTAL DB' },
                  ]
                : [
                    { id: 'off_nfl_1', name: 'M. Harrison', position: 'WR', jersey: 18, age: 22, rating: 4.5, potential: 5.0, costCc: 10, tag: '1ST RD DRAFT WR' },
                    { id: 'off_nfl_2', name: 'J. Verse', position: 'DL', jersey: 8, age: 23, rating: 4.0, potential: 4.5, costCc: 9, tag: '1ST RD EDGE' },
                    { id: 'off_nfl_3', name: 'S. Barkley', position: 'RB', jersey: 26, age: 26, rating: 4.5, potential: 4.5, costCc: 11, tag: 'MARQUEE FA RB' },
                    { id: 'off_nfl_4', name: 'C. DeJean', position: 'DB', jersey: 33, age: 22, rating: 4.0, potential: 4.5, costCc: 8, tag: '2ND RD DRAFT DB' },
                  ];

          const signCoachOffseasonProspect = (p: (typeof prospects)[number]) => {
            if (coachSignedIds.includes(p.id)) return;
            if (fo.cc < p.costCc) {
              retroAudio.play('error');
              setCoachHubNotice(`NEED ${p.costCc} CC TO SIGN ${p.name.toUpperCase()}`);
              return;
            }
            retroAudio.play('starrating');
            const caps = POSITION_RATING_CAPS[p.position];
            const ratio = Math.min(1, p.rating / 5);
            const potRatio = Math.min(1, p.potential / 5);
            const attrs = {
              speed: Math.max(3, Math.round(caps.speed * ratio)),
              strength: Math.max(3, Math.round(caps.strength * ratio)),
              stamina: Math.max(3, Math.round(caps.stamina * ratio)),
              skill: Math.max(3, Math.round(caps.skill * ratio)),
              footballIq: Math.max(3, Math.round(caps.footballIq * ratio)),
              clutch: Math.max(3, Math.round(caps.clutch * ratio)),
            };
            const maxAttributes = {
              speed: Math.max(4, Math.round(caps.speed * potRatio)),
              strength: Math.max(4, Math.round(caps.strength * potRatio)),
              stamina: Math.max(4, Math.round(caps.stamina * potRatio)),
              skill: Math.max(4, Math.round(caps.skill * potRatio)),
              footballIq: Math.max(4, Math.round(caps.footballIq * potRatio)),
              clutch: Math.max(4, Math.round(caps.clutch * potRatio)),
            };
            const tm: Teammate = {
              id: `${p.id}_${Date.now()}`,
              name: p.name,
              position: p.position,
              jersey: p.jersey,
              age: p.age,
              rating: calculateStarRating(attrs, p.position),
              potential: p.potential,
              attributes: attrs,
              maxAttributes,
              morale: 88,
              condition: 98,
              faceId: Math.floor(Math.random() * 12),
              skinTone: '#c68642',
              hairColor: '#18181b',
              isStar: true,
              salaryM: targetEra === 'NFL' ? 6 : 0,
              contractYears: 3,
              classYear: targetEra === 'HIGH_SCHOOL' ? 'So' : targetEra === 'COLLEGE' ? 'Fr' : undefined,
              stats: { yards: 0, tds: 0, tackles: 0 },
            };
            const next: CareerSave = JSON.parse(JSON.stringify(save));
            const nextFo = next.frontOffice
              ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
              : getDefaultFrontOffice(next.era);
            nextFo.cc -= p.costCc;
            next.frontOffice = nextFo;
            next.roster.push(tm);
            next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 2);
            onUpdateSave(next);
            setCoachSignedIds((prev) => [...prev, p.id]);
            setCoachHubNotice(`ADDED ${p.position} ${p.name.toUpperCase()} TO ${currentTeam.shortName} ROSTER!`);
          };

          return (
            <div className="flex flex-col gap-5">
              <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] text-[#E8C14B]">
                    {coachTitle} · {fo.cc} CC AVAILABLE · SEC {Math.round(save.coachSecurity ?? 78)}%
                  </div>
                  <h1 className="text-base sm:text-lg text-white rb-shadow mt-1.5">
                    {currentTeam.name.toUpperCase()} ({save.roster.length} ROSTER PLAYERS)
                  </h1>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('starrating');
                      onUpdateSave(startNextSeasonSameTeam(save));
                    }}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-5 py-2.5 text-[10px] sm:text-xs"
                  >
                    CONTINUE WITH {currentTeam.shortName} ▶
                  </button>
                  <button
                    type="button"
                    onClick={retireToHallOfFame}
                    className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-4 py-2.5 text-[10px] sm:text-xs"
                  >
                    RETIRE TO HALL OF FAME
                  </button>
                </div>
              </div>

              {coachHubNotice && (
                <div className="border-2 border-[#4ADE80] bg-[#14532D] px-4 py-2 text-[9px] text-white">
                  {coachHubNotice}
                </div>
              )}

              <WireBox
                title={
                  targetEra === 'HIGH_SCHOOL'
                    ? 'INCOMING VARSITY CLASS & SCOUTING TARGETS'
                    : targetEra === 'COLLEGE'
                      ? 'TRANSFER PORTAL & RECRUITING CLASS'
                      : 'NFL DRAFT PROSPECTS & FREE AGENCY TARGETS'
                }
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {prospects.map((p) => {
                    const signed = coachSignedIds.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        className="bg-[#062B66] border-2 border-white/60 p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-[9px] text-[#38BDF8]">{p.tag}</div>
                          <div className="text-xs text-white mt-1">
                            {p.position} #{p.jersey} {p.name.toUpperCase()}
                          </div>
                          <div className="text-[8px] text-[#E8C14B] mt-1">
                            OVR {p.rating.toFixed(1)}★ · POT {p.potential.toFixed(1)}★
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={signed}
                          onClick={() => signCoachOffseasonProspect(p)}
                          className={`rb-pixel-btn px-3 py-2 text-[9px] ${
                            signed ? 'bg-[#14532D] text-[#4ADE80]' : 'bg-[#E8C14B] text-black'
                          }`}
                          style={signed ? undefined : { textShadow: 'none' }}
                        >
                          {signed ? 'SIGNED ✓' : `SIGN (${p.costCc} CC)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </WireBox>

              <WireBox title="COACHING CAROUSEL OFFERS (MOVE UP, DOWN, OR SWITCH PROGRAMS)">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                  {save.pendingOffers.map((off) => {
                    const offerEra = off.targetEra ?? targetEra;
                    const t = getTeamByIdForEra(off.teamId, offerEra, save.selectedState);
                    const tierLabel =
                      offerEra === 'HIGH_SCHOOL' ? 'HS' : offerEra === 'COLLEGE' ? 'COLLEGE' : 'NFL';
                    return (
                      <div
                        key={off.id}
                        className="bg-[#062B66] border-2 border-white/60 p-3 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <TeamLogo team={t} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1 py-0.5 bg-[#38BDF8] text-black text-[6px] font-bold shrink-0">
                                {tierLabel}
                              </span>
                              <span className="text-[10px] text-white truncate">{t.name.toUpperCase()}</span>
                            </div>
                            <div className="text-[8px] text-[#E8C14B] mt-0.5">
                              {t.conference} · {t.prestige}★
                            </div>
                            <div className="text-[7px] text-white/75 mt-0.5 truncate">{off.pitch}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            retroAudio.play('starrating');
                            onUpdateSave(acceptCoachCarouselOffer(save, off, offerEra));
                          }}
                          className="rb-pixel-btn bg-[#2855FF] text-white w-full py-2 text-[9px]"
                        >
                          ACCEPT {tierLabel} HC JOB ▶
                        </button>
                      </div>
                    );
                  })}
                </div>
              </WireBox>
            </div>
          );
        })()}

      {!isCoach && save.phase === 'OFFSEASON_RECRUITING' &&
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
                  const t = getTeamByIdForEra(off.teamId, 'COLLEGE');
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
                        style={{ textShadow: 'none' }}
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

      {!isCoach && save.phase === 'OFFSEASON_PORTAL_OR_DRAFT' && (
        <div className="flex flex-col gap-5">
          {draftPromptOpen && save.eraYear === 3 && (
            <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-[#062B66] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 border-b-2 border-white/25 pb-3">
                  <div>
                    <div className="text-[10px] text-[#E8C14B]">JUNIOR YEAR DECISION</div>
                    <h2 className="text-base sm:text-lg text-white rb-shadow mt-1">
                      NFL DRAFT ELIGIBLE!
                    </h2>
                  </div>
                  <TeamLogo team={currentTeam} size="sm" />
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
                  {earlyDraftProj && (
                    <div className="flex items-center justify-between">
                      <span className="text-white/75">DRAFT STOCK:</span>
                      <span className="text-[#4ADE80]">
                        PROJ ROUND {earlyDraftProj.round} (PICK #{earlyDraftProj.overall})
                      </span>
                    </div>
                  )}
                  <p className="text-white/85 pt-1 text-[10px] sm:text-[11px]">
                    YOU CAN ENTER THE PRO COMBINE NOW OR RETURN TO COLLEGE TO SIGN NIL DEALS AND CHASE ANOTHER TITLE.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={enterCombine}
                    className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] py-3.5 px-4 text-[11px] sm:text-xs"
                  >
                    DECLARE FOR NFL DRAFT ▶
                  </button>
                  <button
                    type="button"
                    onClick={stayInCollege}
                    className="rb-pixel-btn bg-[#E8C14B] text-black py-3.5 px-4 text-[11px] sm:text-xs"
                    style={{ textShadow: 'none' }}
                  >
                    RETURN FOR NEXT SEASON
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setDraftPromptOpen(false)}
                  className="w-full text-center text-[10px] sm:text-[11px] text-white/80 hover:text-white cursor-pointer"
                >
                  VIEW NIL &amp; TRANSFER PORTAL HUB ▼
                </button>
              </div>
            </div>
          )}

          <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] text-[#E8C14B]">
                COLLEGE OFFSEASON HUB · YEAR {save.eraYear} (
                {save.eraYear === 1
                  ? 'FRESHMAN'
                  : save.eraYear === 2
                    ? 'SOPHOMORE'
                    : save.eraYear === 3
                      ? 'JUNIOR'
                      : 'SENIOR'}
                )
              </div>
              <h1 className="text-base sm:text-lg text-white rb-shadow mt-1.5">
                {save.eraYear >= 4
                  ? 'SENIOR YEAR COMPLETE · ENTER NFL DRAFT'
                  : save.eraYear >= 2
                    ? 'NIL DEALS, TRANSFER PORTAL OR DECLARE FOR NFL DRAFT'
                    : 'NIL COLLECTIVE & TRANSFER PORTAL'}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              {save.eraYear < 4 && (
                <button
                  type="button"
                  onClick={stayInCollege}
                  className="rb-pixel-btn bg-[#2855FF] text-white px-4 py-2.5 text-[10px] sm:text-xs"
                >
                  RETURN TO {currentTeam.shortName}
                </button>
              )}
              {save.eraYear >= 2 && (
                <button
                  type="button"
                  onClick={enterCombine}
                  className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-5 py-2.5 text-[10px] sm:text-xs"
                >
                  DECLARE FOR NFL DRAFT ▶
                </button>
              )}
            </div>
          </div>

          {nilNotice && (
            <div className="border-2 border-[#4ADE80] bg-[#14532D] px-4 py-2 text-[9px] text-white">
              {nilNotice}
            </div>
          )}

          {save.eraYear < 4 && (
            <WireBox title="NIL ENDORSEMENT DEALS">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {COLLEGE_NIL_CATALOG.map((deal) => {
                  const alreadySigned = (save.player.contract.nilDeals ?? []).includes(deal.name);
                  const eligible = save.player.starRating >= deal.minStars;
                  return (
                    <div
                      key={deal.id}
                      className="bg-[#062B66] border-2 border-white/60 p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="text-[10px] text-[#E8C14B]">{deal.name.toUpperCase()}</div>
                        <div className="text-[8px] text-white/80 mt-1">{deal.pitch}</div>
                        <div className="text-[9px] text-[#4ADE80] mt-2 tabular-nums">
                          +${deal.annualBoost.toLocaleString()}/YR · +${deal.signingCash.toLocaleString()} CASH
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={alreadySigned || !eligible}
                        onClick={() => {
                          retroAudio.play('starrating');
                          onUpdateSave(signNilDealOption(save, deal.name, deal.annualBoost, deal.signingCash));
                          setNilNotice(`SIGNED ${deal.name.toUpperCase()} (+$${deal.signingCash.toLocaleString()} BONUS)!`);
                        }}
                        className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2 text-[9px] disabled:opacity-45"
                        style={{ textShadow: 'none' }}
                      >
                        {alreadySigned
                          ? 'SIGNED ✓'
                          : !eligible
                            ? `NEED ${deal.minStars.toFixed(1)}★`
                            : 'SIGN NIL DEAL'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </WireBox>
          )}

          {save.eraYear < 4 && (
            <WireBox title="TRANSFER PORTAL OFFERS">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                {save.pendingOffers.map((off) => {
                  const t = getTeamByIdForEra(off.teamId, 'COLLEGE');
                  const mem = save.teamMemories?.[off.teamId];
                  return (
                    <div
                      key={off.id}
                      className={`bg-[#062B66] border-2 shadow-[3px_3px_0_#000] p-4 flex flex-col justify-between gap-3 ${
                        mem?.stance === 'GRUDGE'
                          ? 'border-[#EF4444]'
                          : mem?.stance === 'LEGEND' || mem?.stance === 'WARM'
                            ? 'border-[#4ADE80]'
                            : mem
                              ? 'border-[#F59E0B]'
                              : 'border-white'
                      }`}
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
                            {mem && (
                              <span
                                className={`px-1.5 py-0.5 text-[7px] font-bold ${
                                  mem.stance === 'GRUDGE'
                                    ? 'bg-[#EF4444] text-white'
                                    : mem.stance === 'SKEPTICAL'
                                      ? 'bg-[#F59E0B] text-black'
                                      : mem.stance === 'LEGEND' || mem.stance === 'WARM'
                                        ? 'bg-[#4ADE80] text-black'
                                        : 'bg-[#38BDF8] text-black'
                                }`}
                              >
                                {mem.stance === 'GRUDGE'
                                  ? 'COACH GRUDGE'
                                  : mem.stance === 'SKEPTICAL'
                                    ? '2ND CHANCE'
                                    : mem.stance === 'LEGEND'
                                      ? 'LEGEND RETURN'
                                      : mem.stance === 'WARM'
                                        ? 'WELCOME BACK'
                                        : 'FORMER TEAM'}
                              </span>
                            )}
                          </div>
                          <div className="text-xs sm:text-sm text-white mt-1 truncate">{t.name.toUpperCase()}</div>
                          <div className="text-[10px] sm:text-[11px] text-[#4ADE80] mt-1 tabular-nums">
                            NIL: ${off.salaryOrNil.toLocaleString()}/YR · {off.role.toUpperCase()}
                          </div>
                          {mem && (
                            <div className="text-[7px] text-[#FDE68A] mt-1 leading-relaxed">
                              {mem.note.toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => acceptCollegeOffer(off)}
                        className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[11px] sm:text-xs"
                        style={{ textShadow: 'none' }}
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
        <NflCombineShowcase
          playerFirstName={save.player.firstName}
          playerLastName={save.player.lastName}
          position={save.player.position}
          attributes={save.player.attributes}
          uniform={currentTeam.uniforms[save.uniformChoice]}
          onComplete={handleCompleteCombineShowcase}
        />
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
                  style={{ textShadow: 'none' }}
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
                uniform={getTeamByIdForEra(save.draftInfo.teamId, 'NFL').uniforms.home}
                jerseyNumber={save.player.jersey}
                skinTone={save.player.skinTone}
                position={save.player.position}
                size={96}
                animate
              />
              <div className="flex items-center justify-center gap-3">
                <TeamLogo team={getTeamByIdForEra(save.draftInfo.teamId, 'NFL')} size="md" />
                <h2 className="text-lg sm:text-2xl text-white rb-shadow">
                  {getTeamByIdForEra(save.draftInfo.teamId, 'NFL').name.toUpperCase()}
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
                  {typeof save.combineScore.overallCombineScore === 'number'
                    ? ` · COMBINE ${save.combineScore.overallCombineScore}/100`
                    : ''}
                </div>
              )}
              <button
                type="button"
                onClick={acceptDraftSelection}
                className="rb-pixel-btn bg-[#E8C14B] text-black px-7 py-3.5 text-xs"
                style={{ textShadow: 'none' }}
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
                    style={draftRoundTab === rd ? { textShadow: 'none' } : undefined}
                  >
                    RD {rd}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                {draftBoard
                  .filter((p) => p.round === draftRoundTab)
                  .map((p) => {
                    const tm = getTeamByIdForEra(p.teamId, 'NFL');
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

      {!isCoach && save.phase === 'OFFSEASON_FREE_AGENCY' && (() => {
        const isExpiring = (Number(save.player.contract.yearsLeft) || 0) <= 0;
        const proposedExtSalary = Math.max(
          2500000,
          Math.round((Number(save.player.starRating) || 3) * 5800000)
        );
        return (
          <div className="flex flex-col gap-5">
            <div className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-[#E8C14B]">
                  {isExpiring
                    ? `PRO FREE AGENCY · YEAR ${save.eraYear}`
                    : `PRO OFFSEASON HUB · YEAR ${save.eraYear} (${save.player.contract.yearsLeft} YR LEFT)`}
                </div>
                <h1 className="text-base sm:text-lg text-white rb-shadow mt-1.5">
                  {isExpiring
                    ? 'FREE AGENCY & CONTRACT OFFERS'
                    : `${currentTeam.name.toUpperCase()} OFFSEASON MANAGEMENT`}
                </h1>
              </div>
              <div className="flex flex-wrap gap-2">
                {!isExpiring ? (
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('starrating');
                      onUpdateSave(startNextSeasonSameTeam(save));
                    }}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-5 py-2.5 text-[10px] sm:text-xs"
                  >
                    ADVANCE TO NEXT SEASON ▶
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={reSignCurrentNfl}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-4 py-2.5 text-[10px] sm:text-xs"
                  >
                    RE-SIGN {currentTeam.shortName}
                  </button>
                )}
                <button
                  type="button"
                  onClick={retireToHallOfFame}
                  className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-4 py-2.5 text-[10px] sm:text-xs"
                >
                  RETIRE TO HALL OF FAME
                </button>
              </div>
            </div>

            {!isExpiring && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <WireBox title="CONTRACT EXTENSION DESK">
                  <div className="space-y-3 pt-1 text-[9px]">
                    <div className="flex justify-between">
                      <span className="text-white/70">CURRENT DEAL:</span>
                      <span className="text-white">
                        ${(save.player.contract.salaryPerYear / 1000000).toFixed(2)}M/YR · {save.player.contract.yearsLeft} YRS
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/70">EXTENSION OFFER:</span>
                      <span className="text-[#4ADE80]">
                        +2 YRS AT ${(proposedExtSalary / 1000000).toFixed(2)}M/YR
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={extDone}
                      onClick={() => {
                        retroAudio.play('starrating');
                        setExtDone(true);
                        onUpdateSave(signNflContractExtension(save, 2, proposedExtSalary));
                      }}
                      className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[9px] disabled:opacity-45"
                      style={{ textShadow: 'none' }}
                    >
                      {extDone ? 'EXTENSION SIGNED ✓' : 'SIGN +2 YR EXTENSION'}
                    </button>
                  </div>
                </WireBox>

                <WireBox title="DEPTH CHART & AGE PROGRESSION PREVIEW">
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 pt-1 text-[8px]">
                    <div className="flex justify-between text-[#E8C14B] border-b border-white/25 pb-1">
                      <span>
                        {save.player.position} {save.player.firstName} {save.player.lastName} (YOU)
                      </span>
                      <span>
                        AGE {save.player.age} -&gt; {save.player.age + 1} · {save.player.starRating.toFixed(1)}★
                      </span>
                    </div>
                    {save.roster.slice(0, 6).map((tm) => (
                      <div key={tm.id} className="flex justify-between text-white/85">
                        <span className="truncate pr-2">
                          {tm.position} {tm.name.toUpperCase()}
                        </span>
                        <span className="shrink-0 tabular-nums text-[#38BDF8]">
                          AGE {tm.age} -&gt; {tm.age + 1} · {tm.rating.toFixed(1)}★
                        </span>
                      </div>
                    ))}
                  </div>
                </WireBox>
              </div>
            )}

            {isExpiring && (
              <>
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
                      style={{ textShadow: 'none' }}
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
                    const t = getTeamByIdForEra(off.teamId, 'NFL');
                    const adjSalary = Math.round(off.salaryOrNil * (1 + negBonusPct / 100));
                    const mem = save.teamMemories?.[off.teamId];
                    return (
                      <div
                        key={off.id}
                        className={`bg-[#062B66] border-2 shadow-[3px_3px_0_#000] p-4 flex flex-col justify-between gap-3 ${
                          mem?.stance === 'GRUDGE'
                            ? 'border-[#EF4444]'
                            : mem?.stance === 'LEGEND' || mem?.stance === 'WARM'
                              ? 'border-[#4ADE80]'
                              : mem
                                ? 'border-[#F59E0B]'
                                : 'border-white'
                        }`}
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
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <TeamLogo team={t} size="xs" />
                              <span className="text-[10px] text-[#E8C14B] truncate">
                                {formatDivisionTitle(t.conference, t.division)}
                              </span>
                              {mem && (
                                <span
                                  className={`px-1.5 py-0.5 text-[7px] font-bold ${
                                    mem.stance === 'GRUDGE'
                                      ? 'bg-[#EF4444] text-white'
                                      : mem.stance === 'SKEPTICAL'
                                        ? 'bg-[#F59E0B] text-black'
                                        : mem.stance === 'LEGEND' || mem.stance === 'WARM'
                                          ? 'bg-[#4ADE80] text-black'
                                          : 'bg-[#38BDF8] text-black'
                                  }`}
                                >
                                  {mem.stance === 'GRUDGE'
                                    ? 'COACH GRUDGE'
                                    : mem.stance === 'SKEPTICAL'
                                      ? '2ND CHANCE'
                                      : mem.stance === 'LEGEND'
                                        ? 'LEGEND RETURN'
                                        : mem.stance === 'WARM'
                                          ? 'WELCOME BACK'
                                          : 'FORMER TEAM'}
                                </span>
                              )}
                            </div>
                            <div className="text-xs sm:text-sm text-white mt-1 truncate">{t.name.toUpperCase()}</div>
                            <div className="text-[10px] sm:text-[11px] text-[#4ADE80] mt-1 tabular-nums">
                              ${(adjSalary / 1000000).toFixed(2)}M/YR · {off.years}Y · {off.role.toUpperCase()}
                            </div>
                            {mem && (
                              <div className="text-[7px] text-[#FDE68A] mt-1 leading-relaxed">
                                {mem.note.toUpperCase()}
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => acceptNflOffer(off)}
                          className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[11px] sm:text-xs"
                          style={{ textShadow: 'none' }}
                        >
                          SIGN CONTRACT ▶
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        );
      })()}

      {(save.phase === 'MIDSEASON_CUT_OFFERS' || save.phase === 'COACH_CAROUSEL_OFFERS') && (
        <div className="flex flex-col gap-5">
          <div className="bg-[#062B66] border-2 border-[#EF4444] shadow-[3px_3px_0_#000] p-5">
            <div className="text-[11px] text-[#EF4444]">
              {save.phase === 'MIDSEASON_CUT_OFFERS'
                ? 'MID-SEASON RELEASE · FREE AGENT / TRANSFER SECOND CHANCE'
                : 'COACHING CAROUSEL · NEW HEAD COACH OFFERS'}
            </div>
            <h1 className="text-base sm:text-xl text-white rb-shadow mt-1.5">
              {save.phase === 'MIDSEASON_CUT_OFFERS'
                ? `RELEASED BY ${currentTeam.name.toUpperCase()} — CHOOSE NEXT TEAM`
                : 'SELECT YOUR NEXT HEAD COACHING PROGRAM'}
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {save.pendingOffers.map((off) => {
              const fallbackEra: Exclude<CareerEra, 'RETIRED'> =
                save.era === 'RETIRED' ? 'NFL' : save.era;
              const targetEra = off.targetEra ?? fallbackEra;
              const t = getTeamByIdForEra(off.teamId, targetEra, save.selectedState);
              const tierLabel =
                targetEra === 'HIGH_SCHOOL' ? 'HS' : targetEra === 'COLLEGE' ? 'COLLEGE' : 'NFL';
              return (
                <div
                  key={off.id}
                  className="bg-[#062B66] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <TeamLogo team={t} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1 py-0.5 bg-[#38BDF8] text-black text-[6px] font-bold shrink-0">
                          {tierLabel}
                        </span>
                        <span className="text-xs text-white truncate">{t.name.toUpperCase()}</span>
                      </div>
                      <div className="text-[8px] text-[#E8C14B] mt-0.5">
                        {t.conference} · {t.division} · {t.prestige}★
                      </div>
                      <div className="text-[8px] text-white/80 mt-1">{off.pitch.toUpperCase()}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('starrating');
                      if (save.phase === 'MIDSEASON_CUT_OFFERS') {
                        onUpdateSave(acceptMidseasonCutOffer(save, off));
                      } else {
                        onUpdateSave(acceptCoachCarouselOffer(save, off, targetEra));
                      }
                    }}
                    className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2.5 text-[10px]"
                    style={{ textShadow: 'none' }}
                  >
                    {save.phase === 'MIDSEASON_CUT_OFFERS' ? 'SIGN WITH TEAM ▶' : `ACCEPT ${tierLabel} HC JOB ▶`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {save.phase === 'HALL_OF_FAME' && (
        <div className="bg-[#062B66] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] p-8 flex flex-col items-center text-center gap-5">
          <div className="text-[11px] text-[#E8C14B]">
            {isCoach ? 'HEAD COACH RETIREMENT · HALL OF FAME' : 'CAREER RETIREMENT · HALL OF FAME'}
          </div>
          <h1 className="text-lg sm:text-2xl text-white rb-shadow">
            {isCoach
              ? `COACH ${save.player.firstName.toUpperCase()} ${save.player.lastName.toUpperCase()}`
              : `${save.player.firstName.toUpperCase()} ${save.player.lastName.toUpperCase()} (#${save.player.jersey})`}
          </h1>
          <p className="text-[11px] sm:text-xs text-white/85 max-w-lg leading-relaxed">
            {save.seasonNumber} SEASONS · {save.trophies.length} CHAMPIONSHIP
            {save.trophies.length === 1 ? '' : 'S'} · {(save.awardHistory ?? []).length} AWARDS.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl">
            <div className="bg-[#062B66] border-2 border-white/60 p-3">
              <div className="text-[10px] text-white/75">GAMES</div>
              <div className="text-base text-white mt-1 tabular-nums">{save.careerStats.games}</div>
            </div>
            <div className="bg-[#062B66] border-2 border-white/60 p-3">
              <div className="text-[10px] text-white/75">{isCoach ? 'TEAM OFF YDS' : 'TOTAL YDS'}</div>
              <div className="text-base text-white mt-1 tabular-nums">
                {Math.round(
                  save.careerStats.passYards + save.careerStats.rushYards + (isCoach ? 0 : save.careerStats.recYards)
                )}
              </div>
            </div>
            <div className="bg-[#062B66] border-2 border-white/60 p-3">
              <div className="text-[10px] text-white/75">{isCoach ? 'TEAM OFF TDS' : 'TOTAL TDS'}</div>
              <div className="text-base text-[#E8C14B] mt-1 tabular-nums">
                {save.careerStats.passTD + save.careerStats.rushTD + (isCoach ? 0 : save.careerStats.recTD)}
              </div>
            </div>
            <div className="bg-[#062B66] border-2 border-white/60 p-3">
              <div className="text-[10px] text-white/75">RINGS</div>
              <div className="text-base text-[#4ADE80] mt-1 tabular-nums">
                {save.trophies.length}
              </div>
            </div>
          </div>

          {!isCoach && (
            <div className="w-full max-w-xl border-2 border-[#38BDF8] bg-[#041E47] p-4 space-y-2.5">
              <div className="text-[10px] text-[#38BDF8]">SECOND ACT · STEP ONTO THE SIDELINES</div>
              <div className="text-[8px] text-white/85">
                CONTINUE THIS SAVE AS A HEAD COACH — KEEP YOUR TROPHIES &amp; CALL YOUR OWN CUSTOM PLAYBOOK!
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('starrating');
                    onUpdateSave(transitionRetiredPlayerToCoach(save, 'HIGH_SCHOOL'));
                  }}
                  className="rb-pixel-btn bg-[#2855FF] text-white py-2 text-[9px]"
                >
                  BECOME HS COACH
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('starrating');
                    onUpdateSave(transitionRetiredPlayerToCoach(save, 'COLLEGE'));
                  }}
                  className="rb-pixel-btn bg-[#39B44A] text-white py-2 text-[9px]"
                >
                  BECOME COLLEGE HC
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('starrating');
                    onUpdateSave(transitionRetiredPlayerToCoach(save, 'NFL'));
                  }}
                  className="rb-pixel-btn bg-[#E8C14B] text-black py-2 text-[9px]"
                  style={{ textShadow: 'none' }}
                >
                  BECOME NFL HEAD COACH
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onReturnHome}
            className="rb-pixel-btn bg-[#062B66] border-2 border-white text-white px-6 py-3 text-xs"
          >
            NEW CAREER ▶
          </button>
        </div>
      )}
    </div>
  );
};
