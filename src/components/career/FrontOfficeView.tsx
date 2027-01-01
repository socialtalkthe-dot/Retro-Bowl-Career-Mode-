import React, { useMemo, useState } from 'react';
import {
  CareerSave,
  Coordinator,
  FrontOfficeState,
  Position,
  Teammate,
} from '../../types/career';
import { getTeamByIdForEra } from '../../data/teams';
import {
  calculateStarRating,
  evaluateCollegeDraftStock,
  evaluateHighSchoolRecruiting,
  generateCollegeOffers,
  generateTransferPortalOffers,
  getDefaultFrontOffice,
  POSITION_RATING_CAPS,
} from '../../engine/careerEngine';
import { MoraleFace, PixelHomeIcon, PixelStars, TrackBar, WireBox } from '../shared/RetroUi';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelPortrait } from '../shared/PixelPortrait';
import { retroAudio } from '../../audio/retroAudio';
import { CoachGmModal, CoachGmTab } from './CoachGmModal';
import {
  COORDINATOR_POOL_SIZE,
  generateCoordinatorMarket,
  StaffCandidate,
} from '../../engine/coordinatorPoolEngine';

const REFRESH_HIRES_COST_CC = 5;

interface FrontOfficeViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onGoHome: () => void;
  onOpenOnlineArena?: () => void;
  onOpenNonConfScheduler?: () => void;
  onOpenJobSecurity?: () => void;
  onOpenYearbook?: () => void;
  onOpenCoachDev?: () => void;
  onOpenAvailableStaff?: () => void;
  initialSection?: 'PORTAL' | 'FREE_AGENTS' | 'STAFF' | null;
}

const FREE_AGENT_POOL: Array<{
  id: string;
  name: string;
  position: Position;
  jersey: number;
  age: number;
  rating: number;
  potential: number;
  salaryM: number;
  costCc: number;
}> = [
  { id: 'fa_wr_1', name: 'D. Hopkins', position: 'WR', jersey: 10, age: 27, rating: 4.0, potential: 4.5, salaryM: 18, costCc: 12 },
  { id: 'fa_rb_1', name: 'T. Pollard', position: 'RB', jersey: 20, age: 26, rating: 3.5, potential: 4.0, salaryM: 12, costCc: 9 },
  { id: 'fa_dl_1', name: 'M. Judon', position: 'DL', jersey: 99, age: 28, rating: 4.0, potential: 4.0, salaryM: 16, costCc: 11 },
  { id: 'fa_db_1', name: 'C. Ward', position: 'DB', jersey: 21, age: 25, rating: 4.0, potential: 4.5, salaryM: 15, costCc: 11 },
  { id: 'fa_ol_1', name: 'Z. Martin', position: 'OL', jersey: 70, age: 28, rating: 4.5, potential: 4.5, salaryM: 17, costCc: 13 },
  { id: 'fa_k_1', name: 'B. Aubrey', position: 'K', jersey: 17, age: 27, rating: 4.0, potential: 4.5, salaryM: 6, costCc: 7 },
];

export const FrontOfficeView: React.FC<FrontOfficeViewProps> = ({
  save,
  onUpdateSave,
  onGoHome,
  onOpenOnlineArena,
  onOpenNonConfScheduler,
  onOpenJobSecurity,
  onOpenYearbook,
  onOpenCoachDev,
  onOpenAvailableStaff,
  initialSection = null,
}) => {
  const myTeam = getTeamByIdForEra(save.teamId, save.era, save.selectedState);
  const fo: FrontOfficeState = useMemo(
    () =>
      save.frontOffice
        ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
        : getDefaultFrontOffice(save.era),
    [save.frontOffice, save.era]
  );

  const [showInfo, setShowInfo] = useState(false);
  const [showFreeAgents, setShowFreeAgents] = useState(initialSection === 'FREE_AGENTS');
  const [showStaffHires, setShowStaffHires] = useState(initialSection === 'STAFF');
  const [staffRefreshSeed, setStaffRefreshSeed] = useState(0);
  const [showEraMarket, setShowEraMarket] = useState(initialSection === 'PORTAL');
  const [gmModalTab, setGmModalTab] = useState<CoachGmTab | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const staffCandidates = useMemo(
    () =>
      generateCoordinatorMarket(
        staffRefreshSeed,
        `${save.id}_${save.seasonNumber}_${save.week}`,
        save.era
      ),
    [staffRefreshSeed, save.id, save.seasonNumber, save.week, save.era]
  );

  const isNfl = save.era === 'NFL';
  const isHs = save.era === 'HIGH_SCHOOL';
  const isCollege = save.era === 'COLLEGE';
  const isCoach = save.careerMode === 'COACH';
  const coachSec = Math.max(0, Math.min(100, Math.round(save.coachSecurity ?? 78)));
  const hasOpenNonConfSlot =
    (isHs || isCollege) &&
    save.phase === 'REGULAR_SEASON' &&
    (save.schedule || []).some((g) => g.week <= 3 && !g.played);

  const COACH_RECRUIT_POOL: Array<{
    id: string;
    name: string;
    position: Position;
    jersey: number;
    age: number;
    rating: number;
    potential: number;
    costCc: number;
    stars: number;
  }> = isHs
    ? [
        { id: 'hs_rec_qb', name: 'M. Carter', position: 'QB', jersey: 7, age: 16, rating: 3.5, potential: 4.5, costCc: 8, stars: 4 },
        { id: 'hs_rec_wr', name: 'T. Brooks', position: 'WR', jersey: 4, age: 16, rating: 3.5, potential: 4.5, costCc: 8, stars: 4 },
        { id: 'hs_rec_rb', name: 'J. Hayes', position: 'RB', jersey: 22, age: 16, rating: 3.0, potential: 4.0, costCc: 7, stars: 3 },
        { id: 'hs_rec_dl', name: 'D. Simmons', position: 'DL', jersey: 94, age: 17, rating: 3.5, potential: 4.5, costCc: 8, stars: 4 },
        { id: 'hs_rec_db', name: 'K. Jenkins', position: 'DB', jersey: 1, age: 16, rating: 3.5, potential: 4.0, costCc: 7, stars: 3 },
      ]
    : [
        { id: 'col_por_qb', name: 'C. Daniels', position: 'QB', jersey: 5, age: 20, rating: 4.0, potential: 5.0, costCc: 10, stars: 4 },
        { id: 'col_por_wr', name: 'A. Mitchell', position: 'WR', jersey: 11, age: 20, rating: 4.0, potential: 4.5, costCc: 10, stars: 4 },
        { id: 'col_por_rb', name: 'R. Henderson', position: 'RB', jersey: 32, age: 20, rating: 3.5, potential: 4.5, costCc: 9, stars: 4 },
        { id: 'col_por_lb', name: 'B. Perkins', position: 'LB', jersey: 40, age: 21, rating: 4.0, potential: 4.5, costCc: 10, stars: 4 },
        { id: 'col_por_db', name: 'T. Hunter', position: 'DB', jersey: 12, age: 20, rating: 4.5, potential: 5.0, costCc: 12, stars: 5 },
      ];

  const handleCoachSignProspect = (p: (typeof COACH_RECRUIT_POOL)[number]) => {
    if (fo.cc < p.costCc) {
      retroAudio.play('error');
      setNotice(`NEED ${p.costCc} CC TO SIGN ${p.name.toUpperCase()}`);
      return;
    }
    retroAudio.play('success');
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
    const newTeammate: Teammate = {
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
      salaryM: 0,
      contractYears: isHs ? 2 : 3,
      classYear: isHs ? 'Jr' : 'So',
      stats: { yards: 0, tds: 0, tackles: 0 },
    };
    commitFrontOffice((next, nextFo) => {
      nextFo.cc -= p.costCc;
      next.roster.push(newTeammate);
      next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 2);
    });
    setShowEraMarket(false);
    setNotice(`SIGNED ${p.stars}★ ${p.position} ${p.name.toUpperCase()} TO ROSTER!`);
  };

  const handleCoachCultureBoost = () => {
    const cost = isHs ? 8 : 12;
    if (fo.cc < cost) {
      retroAudio.play('error');
      setNotice(`NEED ${cost} CC FOR PROGRAM BOOST`);
      return;
    }
    retroAudio.play('starrating');
    commitFrontOffice((next, nextFo) => {
      nextFo.cc -= cost;
      next.player.morale = Math.min(100, (next.player.morale || 70) + 6);
      next.player.relationships.fans = Math.min(100, (next.player.relationships.fans || 70) + 6);
      next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 5);
    });
    setNotice(isHs ? 'TEAM FILM & CULTURE BOOST (+5% AD SECURITY)!' : 'NIL COLLECTIVE PUSH (+5% AD SECURITY, +6% MORALE)!');
  };

  const usedCapM = useMemo(() => {
    const rosterSalary = save.roster.reduce(
      (sum, tm) => sum + (Number(tm.salaryM) || Math.round((Number(tm.rating) || 2.5) * 4)),
      0
    );
    const playerM = isCoach
      ? 0
      : isNfl
        ? Math.max(2, Math.round((Number(save.player.contract.salaryPerYear) || 1400000) / 1000000))
        : 5;
    return Math.min(fo.salaryCapM, rosterSalary + playerM);
  }, [save.roster, save.player.contract.salaryPerYear, isNfl, isCoach, fo.salaryCapM]);

  const hsRecruiting = useMemo(
    () => (isHs && !isCoach ? evaluateHighSchoolRecruiting(save) : null),
    [isHs, isCoach, save]
  );

  const hsOffers = useMemo(() => {
    if (!isHs) return [];
    return generateCollegeOffers(save).slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHs, save.id, save.seasonNumber, save.week, save.player.starRating, save.player.relationships.gpa]);

  const portalOffers = useMemo(() => {
    if (!isCollege) return [];
    return generateTransferPortalOffers(save).slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCollege, save.id, save.seasonNumber, save.week, save.player.starRating]);

  const collegeDraftProj = useMemo(() => {
    if (!isCollege || save.eraYear < 2) return null;
    return evaluateCollegeDraftStock(save, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCollege, save.eraYear, save.id, save.seasonNumber, save.week, save.player.starRating]);

  const stadiumCost = Math.min(18, Math.max(2, fo.stadiumLevel + 1));
  const trainingCost = Math.min(18, Math.max(2, fo.trainingLevel + 1));
  const rehabCost = Math.min(18, Math.max(2, fo.rehabLevel + 1));
  const capCost = 25;
  const hsGpaCost = 8;
  const hsExposureCost = 10;
  const nilBoostCost = 12;

  const commitFrontOffice = (updater: (next: CareerSave, nextFo: FrontOfficeState) => void) => {
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo: FrontOfficeState = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);
    updater(next, nextFo);
    next.frontOffice = nextFo;
    onUpdateSave(next);
  };

  const handleUpgradeFacility = (key: 'stadiumLevel' | 'trainingLevel' | 'rehabLevel', cost: number, label: string) => {
    if (fo[key] >= 10) {
      retroAudio.play('error');
      setNotice(`${label} ALREADY MAXED!`);
      return;
    }
    if (fo.cc < cost) {
      retroAudio.play('error');
      setNotice(`NEED ${cost} CC FOR ${label}`);
      return;
    }
    retroAudio.play('starrating');
    commitFrontOffice((next, nextFo) => {
      nextFo.cc -= cost;
      nextFo[key] = Math.min(10, nextFo[key] + 1);
      if (key === 'stadiumLevel') {
        next.player.relationships.fans = Math.min(100, next.player.relationships.fans + 6);
      }
    });
    setNotice(`${label} UPGRADED TO LVL ${fo[key] + 1}!`);
  };

  const handleIncreaseCap = () => {
    if (fo.cc < capCost) {
      retroAudio.play('error');
      setNotice(`NEED ${capCost} CC TO RAISE CAP`);
      return;
    }
    retroAudio.play('starrating');
    commitFrontOffice((_next, nextFo) => {
      nextFo.cc -= capCost;
      nextFo.salaryCapM += 25;
    });
    setNotice(`SALARY CAP RAISED TO $${fo.salaryCapM + 25}M!`);
  };

  const handleStudyHallGpa = () => {
    const curGpa = save.player.relationships.gpa;
    if (curGpa >= 4.0) {
      retroAudio.play('error');
      setNotice('GPA ALREADY AT 4.00!');
      return;
    }
    if (fo.cc < hsGpaCost) {
      retroAudio.play('error');
      setNotice(`NEED ${hsGpaCost} CC FOR STUDY HALL`);
      return;
    }
    retroAudio.play('starrating');
    commitFrontOffice((next, nextFo) => {
      nextFo.cc -= hsGpaCost;
      next.player.relationships.gpa = Math.min(4.0, Math.round((next.player.relationships.gpa + 0.25) * 100) / 100);
    });
    setNotice(`ACADEMIC GPA BOOSTED TO ${Math.min(4.0, curGpa + 0.25).toFixed(2)}!`);
  };

  const handleRecruitingExposure = () => {
    if (fo.cc < hsExposureCost) {
      retroAudio.play('error');
      setNotice(`NEED ${hsExposureCost} CC FOR FILM CAMP`);
      return;
    }
    retroAudio.play('success');
    commitFrontOffice((next, nextFo) => {
      nextFo.cc -= hsExposureCost;
      next.player.relationships.fans = Math.min(100, next.player.relationships.fans + 10);
      next.player.relationships.coach = Math.min(100, next.player.relationships.coach + 6);
      next.player.recruitingStars = Math.min(5, Math.max(next.player.recruitingStars, hsRecruiting?.stars ?? 3));
    });
    setNotice('CAMP FILM SENT TO TOP COLLEGE RECRUITERS (+10 EXPOSURE)!');
  };

  const handleNilCollectiveBoost = () => {
    if (fo.cc < nilBoostCost) {
      retroAudio.play('error');
      setNotice(`NEED ${nilBoostCost} CC FOR NIL CAMPAIGN`);
      return;
    }
    retroAudio.play('success');
    const brandList = ['Local Auto Group', 'Varsity Apparel', 'Campus Energy Co', 'Pixel Sports Gear', 'State Credit Union'];
    const existing = new Set(save.player.contract.nilDeals || []);
    const nextDeal = brandList.find((b) => !existing.has(b)) || `NIL Collective Tier ${(save.player.contract.nilDeals?.length ?? 0) + 1}`;
    commitFrontOffice((next, nextFo) => {
      nextFo.cc -= nilBoostCost;
      const curNil = Number(next.player.contract.salaryPerYear) || 45000;
      next.player.contract.salaryPerYear = Math.round(curNil * 1.15 + 12000);
      next.player.contract.nilDeals = [...(next.player.contract.nilDeals || []), nextDeal].slice(-4);
      next.player.relationships.fans = Math.min(100, next.player.relationships.fans + 6);
      next.player.cash += 8500;
    });
    setNotice(`SIGNED NIL DEAL: ${nextDeal.toUpperCase()}!`);
  };

  const handleRefreshStaffModal = () => {
    if (fo.cc < REFRESH_HIRES_COST_CC) {
      retroAudio.play('error');
      setNotice(`NEED ${REFRESH_HIRES_COST_CC} CC TO REFRESH HIRES`);
      return;
    }
    retroAudio.play('purchase');
    commitFrontOffice((_next, nextFo) => {
      nextFo.cc -= REFRESH_HIRES_COST_CC;
    });
    setStaffRefreshSeed((s) => s + 1);
    setNotice(`STAFF MARKET REFRESHED (-${REFRESH_HIRES_COST_CC} CC)!`);
  };

  const handleHireStaff = (cand: StaffCandidate) => {
    if (fo.cc < cand.costCc) {
      retroAudio.play('error');
      setNotice(`NEED ${cand.costCc} CC TO HIRE ${cand.lastName.toUpperCase()}`);
      return;
    }
    retroAudio.play('success');
    commitFrontOffice((next, nextFo) => {
      nextFo.cc -= cand.costCc;
      const newCoach: Coordinator = {
        name: cand.fullName,
        role: cand.role,
        rating: cand.rating,
        trait: cand.trait,
        age: cand.age,
      };
      if (cand.role === 'OF') next.coaches.of = newCoach;
      else next.coaches.df = newCoach;
    });
    setShowStaffHires(false);
    setNotice(`HIRED ${cand.role}: ${cand.fullName.toUpperCase()}!`);
  };

  const handleSignFreeAgent = (fa: (typeof FREE_AGENT_POOL)[number]) => {
    if (fo.cc < fa.costCc) {
      retroAudio.play('error');
      setNotice(`NEED ${fa.costCc} CC TO SIGN ${fa.name.toUpperCase()}`);
      return;
    }
    if (usedCapM + fa.salaryM > fo.salaryCapM) {
      retroAudio.play('error');
      setNotice('OVER SALARY CAP! INCREASE CAP FIRST');
      return;
    }
    retroAudio.play('success');
    const caps = POSITION_RATING_CAPS[fa.position];
    const ratio = Math.min(1, fa.rating / 5);
    const potRatio = Math.min(1, fa.potential / 5);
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
    const newTeammate: Teammate = {
      id: `${fa.id}_${Date.now()}`,
      name: fa.name,
      position: fa.position,
      jersey: fa.jersey,
      age: fa.age,
      rating: calculateStarRating(attrs, fa.position),
      potential: fa.potential,
      attributes: attrs,
      maxAttributes,
      morale: 85,
      condition: 96,
      faceId: Math.floor(Math.random() * 5),
      skinTone: '#c68642',
      hairColor: '#18181b',
      isStar: true,
      salaryM: fa.salaryM,
      contractYears: 2,
      stats: { yards: 0, tds: 0, tackles: 0 },
    };

    commitFrontOffice((next, nextFo) => {
      nextFo.cc -= fa.costCc;
      next.roster.push(newTeammate);
    });
    setShowFreeAgents(false);
    setNotice(`SIGNED ${fa.position} ${fa.name.toUpperCase()}!`);
  };

  const activeUni = myTeam.uniforms[save.uniformChoice];
  const capPctBars = Math.max(1, Math.min(10, Math.round((usedCapM / Math.max(1, fo.salaryCapM)) * 10)));

  return (
    <div className="flex-1 w-full p-4 sm:p-6 flex flex-col justify-between max-w-[1100px] mx-auto select-none">
      {/* Top Header: [CC Pill] | *** FRONT OFFICE *** | [i] */}
      <div className="flex items-center justify-between gap-3">
        <div className="border-2 border-white bg-black/45 px-3 py-1.5 flex items-center gap-2 text-[10px]">
          <span className="text-white tabular-nums">{fo.cc}</span>
          <span className="inline-block w-4 h-4 bg-[#E8C14B] border border-black text-black text-[6px] flex items-center justify-center">
            CC
          </span>
        </div>

        <div className="text-center text-base sm:text-2xl text-white rb-shadow tracking-widest">
          {isNfl ? 'FRONT OFFICE' : 'ATHLETICS OFFICE'}
        </div>

        <button
          type="button"
          onClick={() => setShowInfo((v) => !v)}
          className="rb-pixel-btn bg-[#2E1A39] text-white w-8 h-8 text-[10px] flex items-center justify-center"
          title="Front Office Guide"
        >
          i
        </button>
      </div>

      {showInfo && (
        <div className="my-2 border-2 border-[#E8C14B] bg-[#2E1A39] p-3 text-[8px] text-white leading-relaxed">
          STADIUM BOOSTS FAN SUPPORT · TRAINING BOOSTS XP GAIN · REHAB SPEEDS CONDITION RECOVERY · EARN CC EVERY GAME!
        </div>
      )}

      {notice && (
        <div className="my-2 border-2 border-[#4ADE80] bg-[#2E1A39] px-3 py-1.5 text-center text-[8px] text-[#4ADE80]">
          {notice}
        </div>
      )}

      {/* Main 2-Column Layout matching Retro Bowl Front Office */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 my-auto py-4 items-stretch">
        {/* Left Side: Era Top Bar (Cap / GPA / NIL) + 3 Facilities with CC buttons */}
        <div className="lg:col-span-7 flex flex-col gap-3.5 justify-between">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            {isCoach ? (
              <WireBox
                title={
                  isNfl
                    ? `SALARY CAP ${usedCapM}M / ${fo.salaryCapM}M · JOB SEC ${coachSec}%`
                    : isHs
                      ? `AD JOB SECURITY ${coachSec}% · ${coachSec < 35 ? 'HOT SEAT' : coachSec >= 75 ? 'SAFE' : 'STEADY'}`
                      : `AD SECURITY ${coachSec}% · NIL & PORTAL OPS`
                }
                className="sm:col-span-9"
              >
                <TrackBar
                  value={isNfl ? capPctBars : Math.max(1, Math.min(10, Math.round(coachSec / 10)))}
                  max={10}
                  cap={10}
                  fillHex={coachSec < 35 ? '#EF4444' : coachSec >= 75 ? '#4ADE80' : '#E8C14B'}
                  heightClass="h-5"
                />
              </WireBox>
            ) : isNfl ? (
              <WireBox
                title={`SALARY CAP ${usedCapM}M / ${fo.salaryCapM}M`}
                className="sm:col-span-9"
              >
                <TrackBar value={capPctBars} max={10} cap={10} heightClass="h-5" />
              </WireBox>
            ) : isHs ? (
              <WireBox
                title={`GPA ${save.player.relationships.gpa.toFixed(2)} · ${hsRecruiting?.stars ?? 3}★ RECRUIT`}
                className="sm:col-span-9"
              >
                <TrackBar
                  value={Math.max(1, Math.min(10, Math.round((save.player.relationships.gpa / 4.0) * 10)))}
                  max={10}
                  cap={10}
                  fillHex={save.player.relationships.gpa >= 2.2 ? '#4ADE80' : '#EF4444'}
                  heightClass="h-5"
                />
              </WireBox>
            ) : (
              <WireBox
                title={`NIL VALUE $${Math.round((save.player.contract.salaryPerYear || 35000) / 1000)}K/YR`}
                className="sm:col-span-9"
              >
                <TrackBar
                  value={Math.max(1, Math.min(10, Math.round(((save.player.contract.salaryPerYear || 35000) / 250000) * 10)))}
                  max={10}
                  cap={10}
                  fillHex="#38BDF8"
                  heightClass="h-5"
                />
              </WireBox>
            )}
            <WireBox title="MORALE" className="sm:col-span-3">
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[10px] text-[#E8C14B]">{Math.round(save.player.morale)}%</span>
                <MoraleFace morale={save.player.morale} size={20} />
              </div>
            </WireBox>
          </div>

          {/* STADIUM */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <WireBox title="STADIUM" className="sm:col-span-9">
              <TrackBar
                value={fo.stadiumLevel}
                max={10}
                cap={10}
                fillHex={fo.stadiumLevel <= 1 ? '#EF4444' : '#E8C14B'}
                heightClass="h-5"
              />
            </WireBox>
            <button
              type="button"
              onClick={() => handleUpgradeFacility('stadiumLevel', stadiumCost, 'STADIUM')}
              disabled={fo.stadiumLevel >= 10}
              className="sm:col-span-3 rb-pixel-btn bg-[#4A325A] text-white flex items-center justify-center gap-2 py-3 text-[10px] disabled:opacity-45"
            >
              <span>{fo.stadiumLevel >= 10 ? 'MAX' : stadiumCost}</span>
              {fo.stadiumLevel < 10 && (
                <span className="w-4 h-4 bg-[#E8C14B] border border-black text-black text-[6px] flex items-center justify-center">
                  CC
                </span>
              )}
            </button>
          </div>

          {/* TRAINING FACILITIES */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <WireBox title="TRAINING FACILITIES" className="sm:col-span-9">
              <TrackBar
                value={fo.trainingLevel}
                max={10}
                cap={10}
                fillHex={fo.trainingLevel <= 1 ? '#EF4444' : '#E8C14B'}
                heightClass="h-5"
              />
            </WireBox>
            <button
              type="button"
              onClick={() => handleUpgradeFacility('trainingLevel', trainingCost, 'TRAINING')}
              disabled={fo.trainingLevel >= 10}
              className="sm:col-span-3 rb-pixel-btn bg-[#4A325A] text-white flex items-center justify-center gap-2 py-3 text-[10px] disabled:opacity-45"
            >
              <span>{fo.trainingLevel >= 10 ? 'MAX' : trainingCost}</span>
              {fo.trainingLevel < 10 && (
                <span className="w-4 h-4 bg-[#E8C14B] border border-black text-black text-[6px] flex items-center justify-center">
                  CC
                </span>
              )}
            </button>
          </div>

          {/* REHAB FACILITIES */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <WireBox title="REHAB FACILITIES" className="sm:col-span-9">
              <TrackBar
                value={fo.rehabLevel}
                max={10}
                cap={10}
                fillHex={fo.rehabLevel <= 1 ? '#EF4444' : '#E8C14B'}
                heightClass="h-5"
              />
            </WireBox>
            <button
              type="button"
              onClick={() => handleUpgradeFacility('rehabLevel', rehabCost, 'REHAB')}
              disabled={fo.rehabLevel >= 10}
              className="sm:col-span-3 rb-pixel-btn bg-[#4A325A] text-white flex items-center justify-center gap-2 py-3 text-[10px] disabled:opacity-45"
            >
              <span>{fo.rehabLevel >= 10 ? 'MAX' : rehabCost}</span>
              {fo.rehabLevel < 10 && (
                <span className="w-4 h-4 bg-[#E8C14B] border border-black text-black text-[6px] flex items-center justify-center">
                  CC
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Right Side: COORDINATORS + DRAFT PICKS */}
        <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
          <WireBox title="STAFF" className="flex-1 flex flex-col justify-between gap-3">
            {/* HC centered card matching Athletics Office screenshot */}
            <div className="flex justify-center">
              <div className="w-[48%] min-w-[120px] border-2 border-white bg-[#52525B] overflow-hidden shadow-[3px_3px_0_#000]">
                <div className="bg-[#39B44A] px-2 pt-1.5 pb-1 flex flex-col items-center relative">
                  <div className="w-full flex items-center justify-between">
                    <span className="text-[8px] text-white rb-shadow">HC</span>
                    <MoraleFace morale={isCoach ? coachSec : (save.coachTrustGrade ?? save.player.morale)} size={15} />
                  </div>
                  <PixelPortrait
                    skinTone={save.player.skinTone}
                    hairColor={save.player.hairColor}
                    faceStyle={save.player.faceStyle}
                    jerseyColor={activeUni.shirt}
                    sleeveColor={activeUni.sleeve}
                    helmetColor={activeUni.helmet}
                    jerseyNumber={0}
                    isCoach
                    size={40}
                  />
                </div>
                <div className="p-1.5 text-center bg-[#52525B] border-t-2 border-black">
                  <div className="text-[8px] text-white truncate">
                    {isCoach ? save.player.lastName : save.coaches.hc.name.split(' ').slice(-1)[0]}
                  </div>
                  <div className="mt-0.5 flex justify-center">
                    <PixelStars rating={isCoach ? Math.max(1, save.player.starRating) : save.coaches.hc.rating} size={10} />
                  </div>
                </div>
              </div>
            </div>

            {/* OF & DF side by side */}
            <div className="grid grid-cols-2 gap-3">
              {/* OF Card */}
              <div className="border-2 border-white bg-[#52525B] overflow-hidden shadow-[3px_3px_0_#000]">
                <div className="bg-[#5BC0EB] px-2 pt-1.5 pb-1 flex flex-col items-center relative">
                  <div className="w-full flex items-center justify-between">
                    <span className="text-[8px] text-white rb-shadow">OF</span>
                    <MoraleFace morale={72} size={15} />
                  </div>
                  <PixelPortrait
                    skinTone="#f5d0b5"
                    hairColor="#451a03"
                    faceStyle={1}
                    jerseyColor={activeUni.shirt}
                    sleeveColor={activeUni.sleeve}
                    helmetColor={activeUni.helmet}
                    jerseyNumber={0}
                    isCoach
                    size={40}
                  />
                </div>
                <div className="p-1.5 text-center bg-[#52525B] border-t-2 border-black">
                  <div className="text-[8px] text-white truncate">
                    {save.coaches.of.name.split(' ').slice(-1)[0]}
                  </div>
                  <div className="mt-0.5 flex justify-center">
                    <PixelStars rating={save.coaches.of.rating} size={10} />
                  </div>
                </div>
              </div>

              {/* DF Card */}
              <div className="border-2 border-white bg-[#52525B] overflow-hidden shadow-[3px_3px_0_#000]">
                <div className="bg-[#EF4444] px-2 pt-1.5 pb-1 flex flex-col items-center relative">
                  <div className="w-full flex items-center justify-between">
                    <span className="text-[8px] text-white rb-shadow">DF</span>
                    <MoraleFace morale={68} size={15} />
                  </div>
                  <PixelPortrait
                    skinTone="#c68642"
                    hairColor="#18181b"
                    faceStyle={2}
                    jerseyColor={activeUni.shirt}
                    sleeveColor={activeUni.sleeve}
                    helmetColor={activeUni.helmet}
                    jerseyNumber={0}
                    isCoach
                    size={40}
                  />
                </div>
                <div className="p-1.5 text-center bg-[#52525B] border-t-2 border-black">
                  <div className="text-[8px] text-white truncate">
                    {save.coaches.df.name.split(' ').slice(-1)[0]}
                  </div>
                  <div className="mt-0.5 flex justify-center">
                    <PixelStars rating={save.coaches.df.rating} size={10} />
                  </div>
                </div>
              </div>
            </div>
          </WireBox>

          {isCoach ? (
            isNfl ? (
              <WireBox title={`DRAFT PICKS · OWNER SEC ${coachSec}%`} rightLabel="RD 1-2-3">
                <div className="space-y-1.5 py-0.5">
                  <div className="text-center text-xs text-[#E8C14B]">
                    {fo.draftPicks[0]} - {fo.draftPicks[1]} - {fo.draftPicks[2]}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => { retroAudio.play('click'); setGmModalTab('DRAFT_BOARD'); }}
                      className="rb-pixel-btn bg-[#2563EB] text-white py-1 text-[7px]"
                    >
                      BOARD
                    </button>
                    <button
                      type="button"
                      onClick={() => { retroAudio.play('click'); setGmModalTab('TRADES'); }}
                      className="rb-pixel-btn bg-[#B45309] text-white py-1 text-[7px]"
                    >
                      TRADES
                    </button>
                    <button
                      type="button"
                      onClick={() => { retroAudio.play('click'); setGmModalTab('FANTASY'); }}
                      className="rb-pixel-btn bg-[#39B44A] text-white py-1 text-[7px]"
                    >
                      FANTASY
                    </button>
                  </div>
                </div>
              </WireBox>
            ) : isHs ? (
              <WireBox title="PROGRAM RECRUITING & CULTURE" rightLabel={`SEC ${coachSec}%`}>
                <div className="space-y-1.5 py-0.5 text-[7px]">
                  <div className="text-[#4ADE80]">
                    HS VARSITY ROSTER: {save.roster.length} · {(save.coachScheme ?? 'PRO_STYLE').replace(/_/g, ' ')}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => { retroAudio.play('click'); setGmModalTab('DRAFT_BOARD'); }}
                      className="rb-pixel-btn bg-[#2563EB] text-white py-1.5 text-[7px]"
                    >
                      SCOUTING
                    </button>
                    <button
                      type="button"
                      onClick={() => { retroAudio.play('click'); setGmModalTab('FANTASY'); }}
                      className="rb-pixel-btn bg-[#39B44A] text-white py-1.5 text-[7px]"
                    >
                      FANTASY
                    </button>
                  </div>
                </div>
              </WireBox>
            ) : (
              <WireBox title="RECRUITING CLASS & PORTAL" rightLabel={`SEC ${coachSec}%`}>
                <div className="space-y-1.5 py-0.5 text-[7px]">
                  <div className="text-[#E8C14B]">
                    COLLEGE ROSTER: {save.roster.length} · {(save.committedRecruits?.length ?? 0)} COMMITS
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => { retroAudio.play('click'); setGmModalTab('DRAFT_BOARD'); }}
                      className="rb-pixel-btn bg-[#2563EB] text-white py-1.5 text-[7px]"
                    >
                      RECRUITING
                    </button>
                    <button
                      type="button"
                      onClick={() => { retroAudio.play('click'); setGmModalTab('FANTASY'); }}
                      className="rb-pixel-btn bg-[#39B44A] text-white py-1.5 text-[7px]"
                    >
                      FANTASY
                    </button>
                  </div>
                </div>
              </WireBox>
            )
          ) : isNfl ? (
            <WireBox title="DRAFT PICKS" rightLabel="RD 1-2-3">
              <div className="text-center text-xs text-[#E8C14B] py-1">
                {fo.draftPicks[0]} - {fo.draftPicks[1]} - {fo.draftPicks[2]}
              </div>
            </WireBox>
          ) : isHs ? (
            <WireBox title="RECRUITING & OFFERS" rightLabel={`${hsRecruiting?.stars ?? 3}★`}>
              <div className="space-y-1.5 py-0.5">
                <div className="text-[7px] text-[#4ADE80] truncate">
                  {hsRecruiting?.tierLabel.toUpperCase()}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {hsOffers.slice(0, 4).map((off) => {
                    const t = getTeamByIdForEra(off.teamId, 'COLLEGE');
                    return (
                      <div
                        key={off.id}
                        className="flex items-center gap-1 bg-black/40 border border-white/40 px-1.5 py-0.5"
                      >
                        <TeamLogo team={t} size="xs" />
                        <span className="text-[7px] text-white">{t.shortName}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </WireBox>
          ) : (
            <WireBox
              title="NIL & PORTAL"
              rightLabel={collegeDraftProj ? `RD ${collegeDraftProj.round} PROJ` : `TRUST ${Math.round(save.player.relationships.coach)}%`}
            >
              <div className="space-y-1 py-0.5">
                <div className="text-[7px] text-[#E8C14B] truncate">
                  {save.player.contract.nilDeals && save.player.contract.nilDeals.length > 0
                    ? `DEALS: ${save.player.contract.nilDeals.join(', ').toUpperCase()}`
                    : 'COLLECTIVE: BASE SCHOLARSHIP + NIL'}
                </div>
                <div className="flex items-center justify-between text-[7px] text-white/85">
                  <span>PORTAL INTEREST: {portalOffers.length} SCHOOLS</span>
                  {collegeDraftProj && (
                    <span className="text-[#4ADE80]">PICK #{collegeDraftProj.overall}</span>
                  )}
                </div>
              </div>
            </WireBox>
          )}
        </div>
      </div>

      {/* Bottom Action Bar matching clean Athletics Office screenshot */}
      <div className="pt-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGoHome}
            className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white w-12 h-12 flex items-center justify-center"
            title="Home"
            aria-label="Home"
          >
            <PixelHomeIcon size={22} />
          </button>

          {isCoach && onOpenJobSecurity && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenJobSecurity();
              }}
              className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-4 py-2.5 text-[9px] leading-tight"
            >
              JOB<br />SECURITY
            </button>
          )}

          {onOpenYearbook && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenYearbook();
              }}
              className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-4 py-3 text-[9px]"
            >
              YEARBOOK
            </button>
          )}

          {isCoach && onOpenCoachDev && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenCoachDev();
              }}
              className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-4 py-2.5 text-[9px] leading-tight"
            >
              COACH<br />DEVELOPMENT
            </button>
          )}

          {isCoach && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                if (onOpenAvailableStaff) onOpenAvailableStaff();
                else setShowStaffHires(true);
              }}
              className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-4 py-2.5 text-[9px] leading-tight"
            >
              STAFF<br />HIRES
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isNfl ? (
            <>
              <button
                type="button"
                onClick={handleIncreaseCap}
                className="rb-pixel-btn bg-[#4A325A] text-white px-3 py-2.5 text-[8px]"
              >
                +CAP ({capCost} CC)
              </button>
              <button
                type="button"
                onClick={() => setShowFreeAgents(true)}
                className="rb-pixel-btn bg-[#4A325A] text-white px-3 py-2.5 text-[8px]"
              >
                FREE AGENTS
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowEraMarket(true)}
              className="rb-pixel-btn bg-[#4A325A] text-white px-3 py-2.5 text-[8px]"
            >
              {isCoach ? (isHs ? 'SCOUTING' : 'PORTAL') : isHs ? 'OFFERS' : 'PORTAL'}
            </button>
          )}
          {isCoach && (
            <>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setGmModalTab('DRAFT_BOARD');
                }}
                className="rb-pixel-btn bg-[#2563EB] text-white px-3 py-2.5 text-[8px]"
              >
                {isNfl ? 'DRAFT BOARD' : isHs ? 'SCOUTING' : 'RECRUITING'}
              </button>
              {isNfl && (
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setGmModalTab('TRADES');
                  }}
                  className="rb-pixel-btn bg-[#B45309] text-white px-3 py-2.5 text-[8px]"
                >
                  TRADES
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setGmModalTab('FANTASY');
                }}
                className="rb-pixel-btn bg-[#39B44A] text-white px-3 py-2.5 text-[8px]"
              >
                FANTASY
              </button>
            </>
          )}
        </div>
      </div>

      {/* HS RECRUITING OFFERS / COLLEGE TRANSFER PORTAL MODAL */}
      {showEraMarket && !isNfl && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-5 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <span className="text-xs text-[#E8C14B]">
                {isCoach
                  ? isHs
                    ? `HS PROSPECT SCOUTING · ${fo.cc} CC`
                    : `SIGN TRANSFER PORTAL & RECRUITS · ${fo.cc} CC`
                  : isHs
                    ? `RECRUITING BOARD (${hsRecruiting?.stars ?? 3}★) · ${fo.cc} CC`
                    : `NIL & TRANSFER PORTAL · ${fo.cc} CC`}
              </span>
              <button
                type="button"
                onClick={() => setShowEraMarket(false)}
                className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1 text-[9px]"
              >
                X
              </button>
            </div>
            {isCoach ? (
              <div className="space-y-2 max-h-[340px] overflow-y-auto">
                {COACH_RECRUIT_POOL.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#2E1A39] border-2 border-white/50 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-[9px] text-white">
                        {p.position} #{p.jersey} {p.name.toUpperCase()} ({p.stars}★)
                      </div>
                      <div className="text-[7px] text-[#E8C14B] mt-1">
                        OVR {p.rating.toFixed(1)}★ · POT {p.potential.toFixed(1)}★ · AGE {p.age}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCoachSignProspect(p)}
                      className="rb-pixel-btn bg-[#39B44A] text-white px-3 py-2 text-[8px]"
                    >
                      SIGN ({p.costCc} CC)
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {isHs && hsRecruiting && (
                  <div className="bg-black/40 border border-white/40 p-2.5 space-y-1">
                    <div className="text-[8px] text-[#4ADE80]">
                      {hsRecruiting.tierLabel.toUpperCase()} · SCORE {hsRecruiting.score}/100
                    </div>
                    <div className="text-[7px] text-white/85 leading-relaxed">
                      {hsRecruiting.productionNote.toUpperCase()}
                    </div>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={handleRecruitingExposure}
                        className="rb-pixel-btn bg-[#39B44A] text-white px-3 py-1.5 text-[8px]"
                      >
                        SEND CAMP FILM ({hsExposureCost} CC)
                      </button>
                    </div>
                  </div>
                )}
                {isCollege && (
                  <div className="bg-black/40 border border-white/40 p-2.5 space-y-1">
                    <div className="text-[8px] text-[#E8C14B]">
                      NIL VALUATION: ${(save.player.contract.salaryPerYear || 35000).toLocaleString()}/YR · COACH TRUST {Math.round(save.player.relationships.coach)}%
                    </div>
                    {collegeDraftProj ? (
                      <div className="text-[7px] text-[#4ADE80]">
                        EARLY NFL SCOUTING: PROJ ROUND {collegeDraftProj.round} (PICK #{collegeDraftProj.overall})
                      </div>
                    ) : (
                      <div className="text-[7px] text-white/75">
                        NFL DRAFT PROJECTION UNLOCKS IN SOPHOMORE+ SEASON
                      </div>
                    )}
                  </div>
                )}
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {(isHs ? hsOffers : portalOffers).map((off) => {
                    const tm = getTeamByIdForEra(off.teamId, 'COLLEGE');
                    return (
                      <div
                        key={off.id}
                        className="bg-[#2E1A39] border-2 border-white/50 p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <TeamLogo team={tm} size="sm" />
                          <div className="min-w-0">
                            <div className="text-[9px] text-white truncate">
                              {tm.name.toUpperCase()} ({tm.conference})
                            </div>
                            <div className="text-[7px] text-[#E8C14B] mt-1 truncate">
                              {off.role.toUpperCase()} · NIL ${off.salaryOrNil.toLocaleString()}/YR
                            </div>
                          </div>
                        </div>
                        <span className="text-[7px] text-[#4ADE80] shrink-0">
                          {isHs ? 'OFFERED' : 'INTERESTED'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* FREE AGENTS MODAL */}
      {showFreeAgents && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-5 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <span className="text-xs text-[#E8C14B]">FREE AGENTS · {fo.cc} CC</span>
              <button
                type="button"
                onClick={() => setShowFreeAgents(false)}
                className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1 text-[9px]"
              >
                X
              </button>
            </div>
            <div className="space-y-2 max-h-[340px] overflow-y-auto">
              {FREE_AGENT_POOL.map((fa) => (
                <div
                  key={fa.id}
                  className="bg-[#2E1A39] border-2 border-white/50 p-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-[9px] text-white">
                      {fa.position} #{fa.jersey} {fa.name.toUpperCase()}
                    </div>
                    <div className="text-[7px] text-[#E8C14B] mt-1">
                      {fa.rating.toFixed(1)}★ · AGE {fa.age} · ${fa.salaryM}M CAP
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSignFreeAgent(fa)}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-3 py-2 text-[8px]"
                  >
                    SIGN ({fa.costCc} CC)
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STAFF HIRES MODAL */}
      {showStaffHires && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <WireBox
            centerLabel={`STAFF HIRES · ${fo.cc} CC`}
            stageBg="#2E1A39"
            className="w-full max-w-lg bg-[#2E1A39] p-5 space-y-3"
          >
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2 gap-2">
              <span className="text-[8px] text-[#D8D8D8]">
                {COORDINATOR_POOL_SIZE.toLocaleString()}+ POOL
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRefreshStaffModal}
                  disabled={fo.cc < REFRESH_HIRES_COST_CC}
                  className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1 text-[8px] disabled:opacity-50"
                >
                  REFRESH ({REFRESH_HIRES_COST_CC} CC)
                </button>
                <button
                  type="button"
                  onClick={() => setShowStaffHires(false)}
                  className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1 text-[9px]"
                >
                  X
                </button>
              </div>
            </div>
            <div className="space-y-2 max-h-[340px] overflow-y-auto">
              {staffCandidates.map((cand) => (
                <div
                  key={cand.id}
                  className="bg-[#2E1A39] border-2 border-white/50 p-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-[9px] text-white">
                      {cand.role} · {cand.fullName.toUpperCase()} ({cand.rating.toFixed(1)}★)
                    </div>
                    <div className="text-[7px] text-[#E8C14B] mt-1">
                      TRAIT: {cand.trait.toUpperCase()} · AGE {cand.age}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleHireStaff(cand)}
                    className="rb-pixel-btn bg-[#4A325A] text-white px-3 py-2 text-[8px]"
                  >
                    HIRE ({cand.costCc} CC)
                  </button>
                </div>
              ))}
            </div>
          </WireBox>
        </div>
      )}

      {/* COACH GM WAR ROOM MODAL (Draft Board / Trades / Fantasy Draft) */}
      {gmModalTab && (
        <CoachGmModal
          save={save}
          initialTab={gmModalTab}
          onUpdateSave={onUpdateSave}
          onClose={() => setGmModalTab(null)}
        />
      )}
    </div>
  );
};
