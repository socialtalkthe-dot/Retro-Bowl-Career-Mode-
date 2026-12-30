import React, { useMemo, useState } from 'react';
import { CareerSave } from '../../types/career';
import { getTeamByIdForEra } from '../../data/teams';
import { calculateStarRating } from '../../engine/careerEngine';
import { analyzeQuoteTone } from '../../engine/phoneSocialEngine';
import { TeamLogo } from '../shared/TeamLogo';
import { retroAudio } from '../../audio/retroAudio';

interface ContractNegotiationModalProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onClose: () => void;
}

function formatMoney(amount: number, isNfl: boolean): string {
  if (isNfl) return `$${(amount / 1_000_000).toFixed(2)}M`;
  return `$${Math.round(amount).toLocaleString()}`;
}

export const ContractNegotiationModal: React.FC<ContractNegotiationModalProps> = ({
  save,
  onUpdateSave,
  onClose,
}) => {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const isNfl = safeEra === 'NFL';
  const myTeam = useMemo(
    () => getTeamByIdForEra(save.teamId, safeEra, save.selectedState),
    [save.teamId, safeEra, save.selectedState]
  );

  const stars =
    Number(save.player.starRating) ||
    calculateStarRating(save.player.attributes, save.player.position);
  const trust = Math.max(20, Math.min(100, Number(save.player.relationships.coach) || 70));
  const agentBond = Math.max(20, Math.min(100, Number(save.player.relationships.agent) || 60));
  const gamesPlayed = Math.max(1, Number(save.seasonStats.games) || 1);
  const totalTds =
    (Number(save.seasonStats.passTD) || 0) +
    (Number(save.seasonStats.rushTD) || 0) +
    (Number(save.seasonStats.recTD) || 0);
  const prodMult = 1 + Math.min(0.45, (totalTds / gamesPlayed) * 0.11);

  const marketAnnual = useMemo(() => {
    if (isNfl) {
      const base = 1_200_000 + Math.pow(Math.max(1, stars), 2.15) * 2_400_000;
      const trustBoost = 0.88 + (trust / 100) * 0.24;
      const roundTo = 250_000;
      return Math.max(950_000, Math.round((base * prodMult * trustBoost) / roundTo) * roundTo);
    }
    const base = 20_000 + Math.pow(Math.max(1, stars), 2.0) * 58_000;
    const roundTo = 5_000;
    return Math.max(15_000, Math.round((base * prodMult * (0.9 + trust / 500)) / roundTo) * roundTo);
  }, [isNfl, stars, prodMult, trust]);

  const minSalary = isNfl ? 950_000 : 15_000;
  const maxSalary = isNfl
    ? Math.max(48_000_000, Math.round((marketAnnual * 1.65) / 500_000) * 500_000)
    : Math.max(1_200_000, Math.round((marketAnnual * 1.8) / 10_000) * 10_000);
  const stepSalary = isNfl ? 250_000 : 5_000;

  const [years, setYears] = useState<number>(isNfl ? 3 : 2);
  const [annualSalary, setAnnualSalary] = useState<number>(Math.round(marketAnnual * 1.12 / stepSalary) * stepSalary);
  const [bonusPct, setBonusPct] = useState<number>(20);
  const [guaranteedPct, setGuaranteedPct] = useState<number>(isNfl ? 60 : 50);
  const [noTradeClause, setNoTradeClause] = useState<boolean>(false);
  const [pitchNote, setPitchNote] = useState<string>('');
  const [round, setRound] = useState<number>(1);
  const [gmPatience, setGmPatience] = useState<number>(85 + Math.round((agentBond - 60) * 0.25));
  const [gmReply, setGmReply] = useState<string>(
    isNfl
      ? `Front office values you around ${formatMoney(marketAnnual, true)}/yr. Make your opening ask.`
      : `NIL Collective sees your market value near ${formatMoney(marketAnnual, false)}/yr. Pitch your deal.`
  );
  const [counterOffer, setCounterOffer] = useState<{
    years: number;
    annualSalary: number;
    bonusPct: number;
    guaranteedPct: number;
    noTradeClause: boolean;
  } | null>(null);
  const [signedDone, setSignedDone] = useState<boolean>(false);
  const [walkedAway, setWalkedAway] = useState<boolean>(false);

  const signingBonus = Math.round(annualSalary * (bonusPct / 100));
  const totalValue = annualSalary * years;
  const guaranteedValue = Math.round(totalValue * (guaranteedPct / 100));

  const finalizeDeal = (deal: {
    years: number;
    annualSalary: number;
    bonusPct: number;
    guaranteedPct: number;
    noTradeClause: boolean;
  }) => {
    const bonusCash = Math.round(deal.annualSalary * (deal.bonusPct / 100));
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.player.contract = {
      ...next.player.contract,
      salaryPerYear: deal.annualSalary,
      yearsLeft: deal.years,
      tdBonus: Math.max(next.player.contract.tdBonus || 0, Math.round(bonusCash * 0.05)),
      role: stars >= 4.0 ? 'Franchise Star' : stars >= 3.0 ? 'Captain' : 'Starter',
    };
    next.player.cash = Math.max(0, (Number(next.player.cash) || 0) + bonusCash);
    next.player.relationships.agent = Math.min(100, (Number(next.player.relationships.agent) || 60) + 4);
    next.player.morale = Math.min(100, (Number(next.player.morale) || 75) + 8);
    next.newsFeed = next.newsFeed ?? [];
    next.newsFeed.unshift({
      id: `ct_${Date.now()}`,
      week: next.week,
      headline: isNfl
        ? `${next.player.lastName.toUpperCase()} SIGNS ${deal.years}-YR, ${formatMoney(deal.annualSalary * deal.years, true)} EXTENSION!`
        : `${next.player.lastName.toUpperCase()} LOCKS IN ${formatMoney(deal.annualSalary, false)}/YR NIL DEAL!`,
      body: `${deal.years} yr${deal.years > 1 ? 's' : ''} · ${formatMoney(deal.annualSalary, isNfl)}/yr · ${formatMoney(bonusCash, isNfl)} signing bonus (${deal.guaranteedPct}% GTD${deal.noTradeClause ? ' · NTC' : ''}).`,
    });
    retroAudio.playContractSign();
    onUpdateSave(next);
    setSignedDone(true);
    setGmReply(
      `DEAL SIGNED! ${formatMoney(bonusCash, isNfl)} signing bonus wired to your account immediately.`
    );
  };

  const handleSubmitOffer = () => {
    if (signedDone || walkedAway) return;
    const toneInfo = pitchNote.trim()
      ? analyzeQuoteTone(pitchNote)
      : { tone: 'CONFIDENT' as const, spice: 50, mentionsCoach: false, mentionsRefs: false };

    let pitchBonus = 0;
    if (toneInfo.tone === 'HUMBLE') pitchBonus = 0.06;
    else if (toneInfo.tone === 'CONFIDENT') pitchBonus = 0.04;
    else if (toneInfo.tone === 'FUNNY') pitchBonus = 0.03;
    else if (toneInfo.tone === 'CALL_OUT') pitchBonus = -0.05;
    else if (toneInfo.tone === 'TRASH_TALK') pitchBonus = -0.03;

    const agentEdge = (agentBond - 50) * 0.0018;
    const maxWilling =
      marketAnnual *
      (1.06 + pitchBonus + agentEdge + (trust >= 80 ? 0.06 : 0)) *
      (years >= 4 ? 0.96 : 1.0);

    const askEffective =
      annualSalary *
      (1 + (bonusPct - 15) * 0.004 + (guaranteedPct - 50) * 0.003 + (noTradeClause ? 0.04 : 0));

    if (askEffective <= maxWilling) {
      finalizeDeal({ years, annualSalary, bonusPct, guaranteedPct, noTradeClause });
      return;
    }

    const overPct = (askEffective - maxWilling) / Math.max(1, maxWilling);
    const patienceDrop = Math.round(14 + overPct * 75 + (toneInfo.tone === 'CALL_OUT' ? 10 : 0));
    const nextPatience = Math.max(0, gmPatience - patienceDrop);
    setGmPatience(nextPatience);

    if (nextPatience <= 0 || round >= 4) {
      const finalCounter = {
        years: Math.max(1, Math.min(years, isNfl ? 3 : 2)),
        annualSalary: Math.max(minSalary, Math.round((maxWilling * 0.95) / stepSalary) * stepSalary),
        bonusPct: Math.min(20, bonusPct),
        guaranteedPct: Math.min(55, guaranteedPct),
        noTradeClause: false,
      };
      setCounterOffer(finalCounter);
      setGmReply(
        `FINAL TAKE-IT-OR-LEAVE-IT: ${finalCounter.years} yr${finalCounter.years > 1 ? 's' : ''} at ${formatMoney(finalCounter.annualSalary, isNfl)}/yr (${finalCounter.bonusPct}% bonus, ${finalCounter.guaranteedPct}% GTD).`
      );
      setRound(4);
      retroAudio.play('error');
      return;
    }

    const counterAmt = Math.max(
      minSalary,
      Math.round(((marketAnnual * (0.94 + round * 0.03) + maxWilling) / 2) / stepSalary) * stepSalary
    );
    const nextCounter = {
      years: Math.max(1, Math.min(years, isNfl ? 4 : 2)),
      annualSalary: counterAmt,
      bonusPct: Math.min(25, Math.max(10, bonusPct - 5)),
      guaranteedPct: Math.min(70, Math.max(40, guaranteedPct - 10)),
      noTradeClause: noTradeClause && stars >= 4.0,
    };
    setCounterOffer(nextCounter);
    setRound((r) => r + 1);
    retroAudio.play('beep');
    const reactionNote =
      toneInfo.tone === 'CALL_OUT'
        ? 'That aggressive pitch rubbed the front office wrong. '
        : toneInfo.tone === 'HUMBLE'
          ? 'GM loved your team-first attitude. '
          : toneInfo.tone === 'FUNNY'
            ? 'GM laughed at the pitch. '
            : '';
    setGmReply(
      `${reactionNote}Too rich for our cap right now. Counter: ${nextCounter.years} yr${nextCounter.years > 1 ? 's' : ''} at ${formatMoney(nextCounter.annualSalary, isNfl)}/yr (${nextCounter.bonusPct}% bonus, ${nextCounter.guaranteedPct}% GTD).`
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-5 select-none">
      <div className="w-full max-w-2xl bg-[#0B2340] border-2 border-[#E8C14B] shadow-[0_6px_0_#000] text-white overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 py-3 bg-[#06182E] border-b-2 border-[#E8C14B]/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TeamLogo team={myTeam} size="sm" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm text-[#E8C14B] tracking-wider">
                {isNfl ? 'CONTRACT NEGOTIATIONS' : 'NIL DEAL NEGOTIATIONS'}
              </div>
              <div className="text-[10px] text-white/80 truncate">
                {save.player.firstName.toUpperCase()} {save.player.lastName.toUpperCase()} · {stars.toFixed(1)}★ · ROUND {Math.min(round, 4)}/4
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-[#7F1D1D] border border-white text-[10px] cursor-pointer hover:brightness-110"
          >
            CLOSE
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 overflow-y-auto">
          {/* GM Status + Market Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
            <div className="bg-black/35 border border-white/20 p-2.5">
              <div className="text-[9px] text-white/70">CURRENT DEAL</div>
              <div className="text-xs text-white mt-0.5 tabular-nums">
                {formatMoney(save.player.contract.salaryPerYear || 0, isNfl)}/YR
              </div>
              <div className="text-[9px] text-[#E8C14B]">
                {save.player.contract.yearsLeft} YR LEFT
              </div>
            </div>
            <div className="bg-black/35 border border-[#4ADE80]/40 p-2.5">
              <div className="text-[9px] text-white/70">MARKET EST.</div>
              <div className="text-xs text-[#4ADE80] mt-0.5 tabular-nums">
                {formatMoney(marketAnnual, isNfl)}/YR
              </div>
              <div className="text-[9px] text-white/75">
                AGENT {agentBond} · TRUST {trust}
              </div>
            </div>
            <div className="bg-black/35 border border-white/20 p-2.5">
              <div className="text-[9px] text-white/70">GM PATIENCE</div>
              <div className="w-full h-2.5 bg-black/60 border border-white/20 mt-1.5 overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${gmPatience}%`,
                    backgroundColor: gmPatience >= 55 ? '#4ADE80' : gmPatience >= 30 ? '#E8C14B' : '#EF4444',
                  }}
                />
              </div>
              <div className="text-[9px] text-white mt-1 tabular-nums">{gmPatience}%</div>
            </div>
          </div>

          {/* GM Reply Box */}
          <div
            className={`p-3 border-2 text-xs normal-case leading-snug ${
              signedDone
                ? 'bg-[#14532D] border-[#4ADE80] text-white'
                : walkedAway
                  ? 'bg-[#450A0A] border-[#EF4444] text-white'
                  : 'bg-[#102E52] border-[#E8C14B]/70 text-white'
            }`}
          >
            <span className="text-[#E8C14B] font-bold uppercase mr-1.5">
              {isNfl ? 'GM:' : 'COLLECTIVE:'}
            </span>
            {gmReply}
          </div>

          {!signedDone && !walkedAway && (
            <>
              {/* Offer Controls */}
              <div className="bg-black/30 border border-white/20 p-3 space-y-3">
                {/* Years */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] text-[#E8C14B]">CONTRACT LENGTH</span>
                  <div className="flex gap-1.5">
                    {(isNfl ? [1, 2, 3, 4, 5] : [1, 2, 3]).map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setYears(yr);
                        }}
                        className={`px-3 py-1 border text-[10px] cursor-pointer ${
                          years === yr
                            ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                            : 'bg-[#0B2340] text-white border-white/30'
                        }`}
                      >
                        {yr} YR
                      </button>
                    ))}
                  </div>
                </div>

                {/* Annual Salary Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#E8C14B]">{isNfl ? 'ANNUAL SALARY' : 'ANNUAL NIL'}</span>
                    <span className="text-white tabular-nums font-bold">
                      {formatMoney(annualSalary, isNfl)}/YR · {formatMoney(totalValue, isNfl)} TOTAL
                    </span>
                  </div>
                  <input
                    type="range"
                    min={minSalary}
                    max={maxSalary}
                    step={stepSalary}
                    value={annualSalary}
                    onChange={(e) => setAnnualSalary(Number(e.target.value))}
                    className="w-full accent-[#E8C14B] cursor-pointer"
                  />
                </div>

                {/* Signing Bonus + Guaranteed */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px]">
                      <span className="text-white/80">SIGNING BONUS</span>
                      <span className="text-[#4ADE80] tabular-nums">
                        {bonusPct}% ({formatMoney(signingBonus, isNfl)})
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={35}
                      step={5}
                      value={bonusPct}
                      onChange={(e) => setBonusPct(Number(e.target.value))}
                      className="w-full accent-[#4ADE80] cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px]">
                      <span className="text-white/80">GUARANTEED</span>
                      <span className="text-[#38BDF8] tabular-nums">
                        {guaranteedPct}% ({formatMoney(guaranteedValue, isNfl)})
                      </span>
                    </div>
                    <input
                      type="range"
                      min={30}
                      max={90}
                      step={5}
                      value={guaranteedPct}
                      onChange={(e) => setGuaranteedPct(Number(e.target.value))}
                      className="w-full accent-[#38BDF8] cursor-pointer"
                    />
                  </div>
                </div>

                {/* No-Trade Clause (NFL) */}
                {isNfl && (
                  <label className="flex items-center gap-2 text-[10px] text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noTradeClause}
                      onChange={(e) => setNoTradeClause(e.target.checked)}
                      className="accent-[#E8C14B]"
                    />
                    <span>REQUEST NO-TRADE CLAUSE</span>
                  </label>
                )}

                {/* Free-form Pitch */}
                <div className="space-y-1">
                  <label className="block text-[9px] text-[#E8C14B]">
                    YOUR PITCH (OPTIONAL — SAY ANYTHING TO THE GM)
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={pitchNote}
                    onChange={(e) => setPitchNote(e.target.value)}
                    placeholder="e.g. I carried this team all year, pay me! / I want to win rings here..."
                    className="w-full bg-white border-2 border-black px-3 py-2 text-xs text-black font-bold normal-case focus:outline-none"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('error');
                    setWalkedAway(true);
                    setGmReply('Talks paused for now. Come back when you want to play ball.');
                  }}
                  className="px-3.5 py-2 bg-[#450A0A] border border-[#EF4444] text-[10px] text-white cursor-pointer hover:brightness-110"
                >
                  WALK AWAY
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  {counterOffer && (
                    <button
                      type="button"
                      onClick={() => finalizeDeal(counterOffer)}
                      className="px-4 py-2 bg-[#22A84A] border-2 border-white text-[10px] text-white cursor-pointer hover:brightness-110"
                    >
                      ACCEPT COUNTER ({formatMoney(counterOffer.annualSalary, isNfl)}/YR)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSubmitOffer}
                    className="px-5 py-2 bg-[#E8C14B] text-[#0B1E46] border-2 border-white text-[10px] font-bold cursor-pointer hover:brightness-105 rb-no-text-shadow"
                  >
                    SUBMIT OFFER ▶
                  </button>
                </div>
              </div>
            </>
          )}

          {(signedDone || walkedAway) && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 bg-[#E8C14B] text-[#0B1E46] border-2 border-white text-xs font-bold cursor-pointer rb-no-text-shadow"
              >
                DONE
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
