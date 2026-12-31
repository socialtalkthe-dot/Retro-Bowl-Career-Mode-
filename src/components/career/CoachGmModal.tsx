import React, { useEffect, useMemo, useState } from 'react';
import {
  CareerSave,
  FrontOfficeState,
  Position,
  Teammate,
} from '../../types/career';
import { getTeamByIdForEra, getTeamsForEra } from '../../data/teams';
import {
  advanceCpuFantasyPicks,
  advanceRecruitingBoardWeek,
  applyFantasyDraftRoster,
  DraftProspect,
  FANTASY_DRAFT_ROUND_OPTIONS,
  FantasyDraftState,
  generateCpuTradeAssets,
  generateDraftBoard,
  generateIncomingTradeOffers,
  generateRecruitingBoard,
  generateTransferPortalTargets,
  getFantasyDraftLeagueTeams,
  getFantasyRosterTargets,
  getFullRosterRoundDefault,
  getTeamIndexForSnakePick,
  IncomingTradeOffer,
  initFantasyDraft,
  makeFantasyDraftPick,
  prospectToTeammate,
  RecruitProspect,
  recruitToTeammate,
  TradeAssetPlayer,
  tradePickValue,
  tradePlayerValue,
} from '../../engine/coachGmEngine';
import { getDefaultFrontOffice } from '../../engine/careerEngine';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelStars } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

export type CoachGmTab = 'DRAFT_BOARD' | 'TRADES' | 'FANTASY';

interface CoachGmModalProps {
  save: CareerSave;
  initialTab: CoachGmTab;
  onUpdateSave: (next: CareerSave) => void;
  onClose: () => void;
}

const POS_FILTERS: Array<'ALL' | Position> = [
  'ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P',
];

export const CoachGmModal: React.FC<CoachGmModalProps> = ({
  save,
  initialTab,
  onUpdateSave,
  onClose,
}) => {
  const safeEra = save.era === 'RETIRED' ? 'NFL' : save.era;
  const isNfl = safeEra === 'NFL';
  const isHs = safeEra === 'HIGH_SCHOOL';
  const fo: FrontOfficeState = useMemo(
    () =>
      save.frontOffice
        ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
        : getDefaultFrontOffice(save.era),
    [save.frontOffice, save.era]
  );

  const isMidFantasyDraft = Boolean(save.pendingFantasyDraft);
  const optedOutOfFantasyDraft = !isMidFantasyDraft && Boolean(save.rosterSetupPrompted);
  // Trades are NFL-only; College & High School route straight to Recruiting/Scouting or Fantasy
  const safeInitialTab: CoachGmTab = isMidFantasyDraft
    ? 'FANTASY'
    : optedOutOfFantasyDraft && initialTab === 'FANTASY'
      ? 'DRAFT_BOARD'
      : !isNfl && initialTab === 'TRADES'
        ? 'DRAFT_BOARD'
        : initialTab;
  const [tab, setTab] = useState<CoachGmTab>(safeInitialTab);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isMidFantasyDraft && tab !== 'FANTASY') {
      setTab('FANTASY');
    } else if (optedOutOfFantasyDraft && tab === 'FANTASY') {
      setTab('DRAFT_BOARD');
    }
  }, [isMidFantasyDraft, optedOutOfFantasyDraft, tab]);

  const leagueTeams = useMemo(
    () => getTeamsForEra(safeEra, save.selectedState).filter((t) => t.id !== save.teamId),
    [safeEra, save.selectedState, save.teamId]
  );
  const myTeam = getTeamByIdForEra(save.teamId, safeEra, save.selectedState);

  // ---------- NFL DRAFT BOARD STATE ----------
  const [boardPos, setBoardPos] = useState<'ALL' | Position>('ALL');
  const [prospects, setProspects] = useState<DraftProspect[]>(() =>
    generateDraftBoard(safeEra, save.seasonNumber * 503 + save.teamId.length * 17 + 77, 36)
  );
  const [selectedProspectId, setSelectedProspectId] = useState<string | null>(null);

  const visibleProspects = useMemo(
    () => prospects.filter((p) => boardPos === 'ALL' || p.position === boardPos),
    [prospects, boardPos]
  );

  const focusedProspect = useMemo(
    () =>
      (selectedProspectId ? prospects.find((p) => p.id === selectedProspectId) : null) ??
      visibleProspects.find((p) => !p.draftedByTeamId) ??
      visibleProspects[0] ??
      null,
    [prospects, selectedProspectId, visibleProspects]
  );

  // ---------- COLLEGE / HS MID-SEASON RECRUITING STATE ----------
  const [recruitSubTab, setRecruitSubTab] = useState<'BOARD' | 'CLASS' | 'PORTAL'>('BOARD');
  const [recruitBoard, setRecruitBoard] = useState<RecruitProspect[]>(() => {
    if (Array.isArray(save.recruitingBoard) && save.recruitingBoard.length > 0) {
      return save.recruitingBoard as RecruitProspect[];
    }
    return generateRecruitingBoard(
      safeEra,
      save.seasonNumber * 613 + save.teamId.length * 29 + 11,
      myTeam,
      save.selectedState,
      32
    );
  });
  const [portalTargets, setPortalTargets] = useState<RecruitProspect[]>(() =>
    generateTransferPortalTargets(
      safeEra,
      save.seasonNumber * 809 + save.week * 19 + 41,
      myTeam,
      save.selectedState
    )
  );
  const [selectedRecruitId, setSelectedRecruitId] = useState<string | null>(null);

  const committedClass = useMemo<RecruitProspect[]>(() => {
    const saved = Array.isArray(save.committedRecruits)
      ? (save.committedRecruits as RecruitProspect[])
      : [];
    const fromBoard = recruitBoard.filter((r) => r.committedTeamId === save.teamId);
    const seen = new Set(saved.map((x) => x.id));
    return [...saved, ...fromBoard.filter((x) => !seen.has(x.id))];
  }, [save.committedRecruits, recruitBoard, save.teamId]);

  const visibleRecruits = useMemo(
    () =>
      recruitBoard.filter((r) => boardPos === 'ALL' || r.position === boardPos),
    [recruitBoard, boardPos]
  );

  const focusedRecruit = useMemo(
    () =>
      (selectedRecruitId ? recruitBoard.find((r) => r.id === selectedRecruitId) : null) ??
      visibleRecruits.find((r) => !r.committedTeamId) ??
      visibleRecruits[0] ??
      null,
    [recruitBoard, selectedRecruitId, visibleRecruits]
  );

  const persistRecruitingUpdate = (
    nextBoard: RecruitProspect[],
    extraCommitted: RecruitProspect[] = [],
    ccCost = 0,
    headline?: string,
    body?: string
  ) => {
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo: FrontOfficeState = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);
    if (ccCost > 0) nextFo.cc = Math.max(0, nextFo.cc - ccCost);
    next.frontOffice = nextFo;
    next.recruitingBoard = nextBoard;
    const prevCommits = Array.isArray(next.committedRecruits)
      ? (next.committedRecruits as RecruitProspect[])
      : [];
    const seenIds = new Set(prevCommits.map((c) => c.id));
    const mergedCommits = [
      ...prevCommits,
      ...extraCommitted.filter((c) => !seenIds.has(c.id)),
    ];
    next.committedRecruits = mergedCommits;
    if (headline && body) {
      next.newsFeed.unshift({
        id: `rec_${Date.now()}`,
        week: next.week,
        headline,
        body,
      });
    }
    setRecruitBoard(nextBoard);
    onUpdateSave(next);
  };

  const handleScoutRecruit = (r: RecruitProspect) => {
    if (r.scouted) return;
    const cost = 2;
    if (fo.cc < cost) {
      retroAudio.play('error');
      setNotice(`NEED ${cost} CC TO SCOUT FILM ON ${r.name.toUpperCase()}.`);
      return;
    }
    retroAudio.play('click');
    const nextBoard = recruitBoard.map((x) =>
      x.id === r.id ? { ...x, scouted: true, interestPct: Math.min(99, x.interestPct + 6) } : x
    );
    persistRecruitingUpdate(nextBoard, [], cost);
    setNotice(`SCOUTED ${r.name.toUpperCase()}: TRUE POT ${r.potential.toFixed(1)}★ · GRADE ${r.scoutGrade} (+6% INTEREST)`);
  };

  const handleOfferScholarship = (r: RecruitProspect) => {
    if (r.committedTeamId) return;
    if (r.offered) {
      setNotice(`ALREADY EXTENDED ${isHs ? 'VARSITY SPOT' : 'SCHOLARSHIP OFFER'} TO ${r.name.toUpperCase()}.`);
      return;
    }
    const cost = 2;
    if (fo.cc < cost) {
      retroAudio.play('error');
      setNotice(`NEED ${cost} CC TO SEND OFFICIAL OFFER TO ${r.name.toUpperCase()}.`);
      return;
    }
    const nextInterest = Math.min(99, r.interestPct + 28);
    const autoCommits = nextInterest >= 88;
    const updated: RecruitProspect = {
      ...r,
      offered: true,
      scouted: true,
      interestPct: autoCommits ? 100 : nextInterest,
      ...(autoCommits ? { committedTeamId: save.teamId, committedTeamName: myTeam.shortName } : {}),
    };
    const nextBoard = recruitBoard.map((x) => (x.id === r.id ? updated : x));
    persistRecruitingUpdate(
      nextBoard,
      autoCommits ? [updated] : [],
      cost,
      autoCommits ? `COMMITMENT: ${r.stars}★ ${r.position} ${r.name.toUpperCase()}!` : undefined,
      autoCommits
        ? `${r.name} (${r.origin}) verbally committed to ${myTeam.name} for next season's signing class.`
        : undefined
    );
    retroAudio.play(autoCommits ? 'starrating' : 'success');
    setNotice(
      autoCommits
        ? `BOOM! ${r.stars}★ ${r.position} ${r.name.toUpperCase()} COMMITTED TO YOUR CLASS!`
        : `OFFER SENT TO ${r.name.toUpperCase()}! INTEREST JUMPED TO ${nextInterest}%.`
    );
  };

  const handleOfficialVisit = (r: RecruitProspect) => {
    if (r.committedTeamId) return;
    if (r.visited) {
      setNotice(`${r.name.toUpperCase()} ALREADY TOOK AN OFFICIAL CAMPUS VISIT.`);
      return;
    }
    const cost = 3;
    if (fo.cc < cost) {
      retroAudio.play('error');
      setNotice(`NEED ${cost} CC TO HOST ${r.name.toUpperCase()} ON AN OFFICIAL VISIT.`);
      return;
    }
    const nextInterest = Math.min(100, r.interestPct + 32);
    const commitsNow = nextInterest >= 82;
    const updated: RecruitProspect = {
      ...r,
      offered: true,
      visited: true,
      scouted: true,
      interestPct: commitsNow ? 100 : nextInterest,
      ...(commitsNow ? { committedTeamId: save.teamId, committedTeamName: myTeam.shortName } : {}),
    };
    const nextBoard = recruitBoard.map((x) => (x.id === r.id ? updated : x));
    persistRecruitingUpdate(
      nextBoard,
      commitsNow ? [updated] : [],
      cost,
      commitsNow ? `VISIT COMMIT: ${r.stars}★ ${r.position} ${r.name.toUpperCase()}!` : undefined,
      commitsNow
        ? `After an electric official visit, ${r.stars}★ ${r.position} ${r.name} locked in his commitment to ${myTeam.name}!`
        : undefined
    );
    retroAudio.play(commitsNow ? 'starrating' : 'success');
    setNotice(
      commitsNow
        ? `OFFICIAL VISIT SEALED IT — ${r.name.toUpperCase()} COMMITTED TO ${myTeam.shortName.toUpperCase()}!`
        : `HOSTED ${r.name.toUpperCase()} FOR OFFICIAL VISIT — INTEREST NOW ${nextInterest}%!`
    );
  };

  const handleAdvanceRecruitWeek = () => {
    const res = advanceRecruitingBoardWeek(recruitBoard, myTeam);
    retroAudio.play(res.newCommits.length > 0 ? 'starrating' : 'click');
    persistRecruitingUpdate(
      res.nextBoard,
      res.newCommits,
      0,
      res.newCommits.length > 0
        ? `RECRUITING UPDATE: ${res.newCommits.length} NEW COMMIT${res.newCommits.length > 1 ? 'S' : ''}!`
        : undefined,
      res.newCommits.length > 0
        ? `${myTeam.name} landed ${res.newCommits.map((c) => `${c.stars}★ ${c.position} ${c.name}`).join(', ')}.`
        : undefined
    );
    if (res.newCommits.length > 0) {
      setNotice(`RECRUITING WEEK: LANDED ${res.newCommits.map((c) => c.name.toUpperCase()).join(', ')}!`);
    } else if (res.lostToRivals.length > 0) {
      setNotice(`RIVALS LANDED ${res.lostToRivals.length} TARGET(S). SEND OFFERS & VISITS TO PROTECT YOUR BOARD!`);
    } else {
      setNotice('ADVANCED RECRUITING WEEK — INTEREST METERS & RIVAL SCHOOL BATTLES UPDATED.');
    }
  };

  const handleSignPortalTransfer = (target: RecruitProspect) => {
    if (target.committedTeamId) return;
    if (fo.cc < target.costCc) {
      retroAudio.play('error');
      setNotice(`NEED ${target.costCc} CC TO SIGN ${target.name.toUpperCase()} FROM THE ${isHs ? 'TRANSFER POOL' : 'PORTAL'}.`);
      return;
    }
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo: FrontOfficeState = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);
    nextFo.cc -= target.costCc;
    next.frontOffice = nextFo;
    next.roster.push(recruitToTeammate(target, next.era));
    next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 2);
    next.newsFeed.unshift({
      id: `portal_${Date.now()}`,
      week: next.week,
      headline: `${isHs ? 'TRANSFER ADDED' : 'PORTAL COMMIT'}: ${target.position} ${target.name.toUpperCase()}`,
      body: `${myTeam.name} added ${target.position} ${target.name} (${target.rating.toFixed(1)}★) from ${target.origin} directly to the active roster.`,
    });
    onUpdateSave(next);
    setPortalTargets((prev) =>
      prev.map((x) =>
        x.id === target.id ? { ...x, committedTeamId: save.teamId, committedTeamName: myTeam.shortName } : x
      )
    );
    retroAudio.play('starrating');
    setNotice(`ADDED ${target.position} ${target.name.toUpperCase()} TO ACTIVE ROSTER (-${target.costCc} CC)!`);
  };

  // ---------- NFL DRAFT HANDLERS ----------
  const handleScoutProspect = (p: DraftProspect) => {
    if (p.scouted) return;
    const cost = 2;
    if (fo.cc < cost) {
      retroAudio.play('error');
      setNotice(`NEED ${cost} CC TO SCOUT ${p.name.toUpperCase()}.`);
      return;
    }
    retroAudio.play('click');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo: FrontOfficeState = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);
    nextFo.cc -= cost;
    next.frontOffice = nextFo;
    onUpdateSave(next);
    setProspects((prev) =>
      prev.map((x) => (x.id === p.id ? { ...x, scouted: true } : x))
    );
    setNotice(`SCOUTED ${p.name.toUpperCase()}: TRUE POT ${p.potential.toFixed(1)}★ · GRADE ${p.scoutGrade}`);
  };

  const handleDraftProspect = (p: DraftProspect) => {
    if (p.draftedByTeamId) return;
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo: FrontOfficeState = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);

    let usedPickRound: number | null = null;
    const preferredIdx = p.roundProj - 1;
    let useIdx = -1;
    if (nextFo.draftPicks[preferredIdx] > 0) useIdx = preferredIdx;
    else useIdx = nextFo.draftPicks.findIndex((n) => n > 0);

    if (useIdx >= 0) {
      const updatedPicks: [number, number, number] = [...nextFo.draftPicks] as [number, number, number];
      updatedPicks[useIdx] -= 1;
      nextFo.draftPicks = updatedPicks;
      usedPickRound = useIdx + 1;
    } else if (nextFo.cc >= p.costCc) {
      nextFo.cc -= p.costCc;
    } else {
      retroAudio.play('error');
      setNotice(`NO DRAFT PICKS LEFT & NEED ${p.costCc} CC TO SIGN ${p.name.toUpperCase()}.`);
      return;
    }

    const newTm = prospectToTeammate(p, next.era);
    next.roster.push(newTm);
    next.frontOffice = nextFo;
    next.coachSecurity = Math.min(100, (Number(next.coachSecurity ?? 78) || 78) + 2);
    next.newsFeed.unshift({
      id: `draft_${Date.now()}`,
      week: next.week,
      headline: `DRAFTED: ${p.position} ${p.name.toUpperCase()} (${p.stars}★)`,
      body: `${myTeam.name} landed #${p.rank} prospect ${p.name} (${p.archetype}, ${p.rating.toFixed(1)}★ OVR / ${p.potential.toFixed(1)}★ POT)${usedPickRound ? ` using a Round ${usedPickRound} pick` : ''}.`,
    });
    onUpdateSave(next);
    setProspects((prev) =>
      prev.map((x) =>
        x.id === p.id ? { ...x, scouted: true, draftedByTeamId: save.teamId, draftedByName: myTeam.shortName } : x
      )
    );
    retroAudio.play('starrating');
    setNotice(
      `DRAFTED #${p.rank} ${p.position} ${p.name.toUpperCase()}${usedPickRound ? ` (RD ${usedPickRound} PICK)` : ` (-${p.costCc} CC)`}!`
    );
  };

  const handleSimCpuDraftPick = () => {
    const avail = prospects.filter((p) => !p.draftedByTeamId);
    if (avail.length === 0 || leagueTeams.length === 0) return;
    const picked = avail[0];
    const team = leagueTeams[Math.floor(Math.random() * leagueTeams.length)];
    retroAudio.play('click');
    setProspects((prev) =>
      prev.map((x) =>
        x.id === picked.id ? { ...x, draftedByTeamId: team.id, draftedByName: team.shortName } : x
      )
    );
    setNotice(`${team.shortName.toUpperCase()} SELECTED #${picked.rank} ${picked.position} ${picked.name.toUpperCase()}`);
  };

  // ---------- NFL TRADES STATE ----------
  const [incomingOffers, setIncomingOffers] = useState<IncomingTradeOffer[]>(() =>
    isNfl ? generateIncomingTradeOffers(save) : []
  );
  const [partnerTeamId, setPartnerTeamId] = useState<string>(
    () => leagueTeams[0]?.id ?? ''
  );
  const [myGivePlayerIds, setMyGivePlayerIds] = useState<string[]>([]);
  const [myGivePickRound, setMyGivePickRound] = useState<null | 1 | 2 | 3>(null);
  const [cpuGetPlayerId, setCpuGetPlayerId] = useState<string | null>(null);
  const [cpuGetPickRound, setCpuGetPickRound] = useState<null | 1 | 2 | 3>(null);

  const selectedPartnerTeam = useMemo(
    () => leagueTeams.find((t) => t.id === partnerTeamId) ?? leagueTeams[0] ?? null,
    [leagueTeams, partnerTeamId]
  );

  const partnerAssets = useMemo(
    () =>
      isNfl && selectedPartnerTeam
        ? generateCpuTradeAssets(selectedPartnerTeam, safeEra, save.seasonNumber * 89 + save.week * 13)
        : [],
    [isNfl, selectedPartnerTeam, safeEra, save.seasonNumber, save.week]
  );

  const userTradeValue = useMemo(() => {
    const playerSum = myGivePlayerIds.reduce((acc, id) => {
      const tm = save.roster.find((r) => r.id === id);
      return acc + (tm ? tradePlayerValue(tm.rating, tm.potential, tm.age) : 0);
    }, 0);
    const pickSum = myGivePickRound ? tradePickValue(myGivePickRound) : 0;
    return playerSum + pickSum;
  }, [myGivePlayerIds, myGivePickRound, save.roster]);

  const cpuTradeValue = useMemo(() => {
    const targetPlayer = cpuGetPlayerId ? partnerAssets.find((a) => a.id === cpuGetPlayerId) : null;
    const pVal = targetPlayer ? targetPlayer.valuePts : 0;
    const pickVal = cpuGetPickRound ? tradePickValue(cpuGetPickRound) : 0;
    return pVal + pickVal;
  }, [cpuGetPlayerId, cpuGetPickRound, partnerAssets]);

  const tradeRatio = cpuTradeValue > 0 ? Math.round((userTradeValue / cpuTradeValue) * 100) : 0;
  const cpuWouldAccept = userTradeValue > 0 && cpuTradeValue > 0 && tradeRatio >= 90;

  const handleAcceptIncomingOffer = (offer: IncomingTradeOffer) => {
    if (!isNfl) return;
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo: FrontOfficeState = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);

    next.roster = next.roster.filter((tm) => tm.id !== offer.givePlayer.id);
    if (offer.receivePickRound) {
      const picks: [number, number, number] = [...nextFo.draftPicks] as [number, number, number];
      picks[offer.receivePickRound - 1] += 1;
      nextFo.draftPicks = picks;
    }
    if (offer.receivePlayer) {
      const r = offer.receivePlayer;
      const newTm: Teammate = {
        id: `tr_${r.id}_${Date.now()}`,
        name: r.name,
        position: r.position,
        jersey: r.jersey,
        age: r.age,
        rating: r.rating,
        potential: r.potential,
        salaryM: r.salaryM,
        contractYears: 3,
        morale: 84,
        condition: 96,
        skinTone: r.skinTone,
        hairColor: r.hairColor,
        faceId: r.faceId,
        attributes: r.attributes,
        maxAttributes: r.maxAttributes,
        isStar: r.rating >= 3.5,
        stats: { yards: 0, tds: 0, tackles: 0 },
      };
      next.roster.push(newTm);
    }
    next.frontOffice = nextFo;
    next.newsFeed.unshift({
      id: `trade_${Date.now()}`,
      week: next.week,
      headline: `BLOCKBUSTER TRADE WITH ${offer.teamShort.toUpperCase()}!`,
      body: `Sent ${offer.givePlayer.position} ${offer.givePlayer.name} for ${
        offer.receivePlayer
          ? `${offer.receivePlayer.position} ${offer.receivePlayer.name} (${offer.receivePlayer.rating.toFixed(1)}★)`
          : `a Round ${offer.receivePickRound} draft pick`
      }.`,
    });
    onUpdateSave(next);
    setIncomingOffers((prev) => prev.filter((o) => o.id !== offer.id));
    retroAudio.play('starrating');
    setNotice(`TRADE COMPLETED WITH ${offer.teamShort.toUpperCase()}!`);
  };

  const handleProposeCustomTrade = () => {
    if (!isNfl || !selectedPartnerTeam) return;
    if (userTradeValue === 0 || cpuTradeValue === 0) {
      retroAudio.play('error');
      setNotice('SELECT ASSETS ON BOTH SIDES TO PROPOSE A TRADE.');
      return;
    }
    if (myGivePickRound && fo.draftPicks[myGivePickRound - 1] <= 0) {
      retroAudio.play('error');
      setNotice(`YOU DO NOT HAVE A ROUND ${myGivePickRound} PICK.`);
      return;
    }
    if (!cpuWouldAccept) {
      retroAudio.play('error');
      setNotice(`${selectedPartnerTeam.shortName.toUpperCase()} DECLINED (${tradeRatio}% VALUE — NEED 90%+).`);
      return;
    }
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    const nextFo: FrontOfficeState = next.frontOffice
      ? { ...getDefaultFrontOffice(next.era), ...next.frontOffice }
      : getDefaultFrontOffice(next.era);

    next.roster = next.roster.filter((tm) => !myGivePlayerIds.includes(tm.id));
    const picks: [number, number, number] = [...nextFo.draftPicks] as [number, number, number];
    if (myGivePickRound) picks[myGivePickRound - 1] = Math.max(0, picks[myGivePickRound - 1] - 1);
    if (cpuGetPickRound) picks[cpuGetPickRound - 1] += 1;
    nextFo.draftPicks = picks;

    const targetPlayer = cpuGetPlayerId ? partnerAssets.find((a) => a.id === cpuGetPlayerId) : null;
    if (targetPlayer) {
      next.roster.push({
        id: `tr_${targetPlayer.id}_${Date.now()}`,
        name: targetPlayer.name,
        position: targetPlayer.position,
        jersey: targetPlayer.jersey,
        age: targetPlayer.age,
        rating: targetPlayer.rating,
        potential: targetPlayer.potential,
        salaryM: targetPlayer.salaryM,
        contractYears: 3,
        morale: 86,
        condition: 96,
        skinTone: targetPlayer.skinTone,
        hairColor: targetPlayer.hairColor,
        faceId: targetPlayer.faceId,
        attributes: targetPlayer.attributes,
        maxAttributes: targetPlayer.maxAttributes,
        isStar: targetPlayer.rating >= 3.5,
        stats: { yards: 0, tds: 0, tackles: 0 },
      });
    }
    next.frontOffice = nextFo;
    next.newsFeed.unshift({
      id: `ctrade_${Date.now()}`,
      week: next.week,
      headline: `TRADE DONE: ${myTeam.shortName.toUpperCase()} & ${selectedPartnerTeam.shortName.toUpperCase()}`,
      body: `Acquired ${targetPlayer ? `${targetPlayer.position} ${targetPlayer.name}` : ''}${
        targetPlayer && cpuGetPickRound ? ' + ' : ''
      }${cpuGetPickRound ? `RD ${cpuGetPickRound} Pick` : ''} in a custom GM trade.`,
    });
    onUpdateSave(next);
    setMyGivePlayerIds([]);
    setMyGivePickRound(null);
    setCpuGetPlayerId(null);
    setCpuGetPickRound(null);
    retroAudio.play('starrating');
    setNotice(`${selectedPartnerTeam.shortName.toUpperCase()} ACCEPTED THE TRADE!`);
  };

  // ---------- FANTASY DRAFT STATE (FULL LEAGUE · FULL ROSTER) ----------
  const fantasyLeagueTeams = useMemo(() => getFantasyDraftLeagueTeams(save), [save]);
  const fullLeagueCount = fantasyLeagueTeams.length;
  const [fdSlotChoice, setFdSlotChoice] = useState<number>(-1); // -1 = Random across ALL league teams
  const [fdRoundsChoice, setFdRoundsChoice] = useState<number>(() => getFullRosterRoundDefault(save));
  const [fantasyState, setFantasyState] = useState<FantasyDraftState | null>(null);
  const [fdPosFilter, setFdPosFilter] = useState<'ALL' | Position>('ALL');
  const [fdSearchQuery, setFdSearchQuery] = useState<string>('');

  const fantasyRosterGuide = useMemo(() => {
    const rounds = fantasyState?.numRounds ?? fdRoundsChoice;
    const targets = getFantasyRosterTargets(rounds);
    const counts = new Map<Position, number>();
    if (fantasyState) {
      for (const p of fantasyState.userPicks) {
        counts.set(p.position, (counts.get(p.position) ?? 0) + 1);
      }
    }
    const rows = targets.map(({ pos, target }) => {
      const count = counts.get(pos) ?? 0;
      const needed = Math.max(0, target - count);
      return { pos, target, count, needed, filled: target > 0 ? count >= target : true };
    });
    const totalTarget = rows.reduce((sum, r) => sum + r.target, 0);
    const totalFilled = rows.reduce((sum, r) => sum + Math.min(r.count, r.target), 0);
    const remainingNeeds = rows.filter((r) => r.needed > 0);
    return { rows, totalTarget, totalFilled, remainingNeeds };
  }, [fantasyState, fdRoundsChoice]);

  const filteredFantasyPool = useMemo(() => {
    if (!fantasyState) return [];
    const q = fdSearchQuery.trim().toLowerCase();
    return fantasyState.pool.filter((p) => {
      if (p.draftedByTeamId) return false;
      if (fdPosFilter !== 'ALL' && p.position !== fdPosFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q) ||
        p.position.toLowerCase().includes(q) ||
        p.archetype.toLowerCase().includes(q)
      );
    });
  }, [fantasyState, fdPosFilter, fdSearchQuery]);

  const handleStartFantasyDraft = () => {
    retroAudio.play('starrating');
    const slot = fdSlotChoice < 0 ? Math.floor(Math.random() * fullLeagueCount) : Math.min(fullLeagueCount - 1, fdSlotChoice);
    const initial = initFantasyDraft(save, slot, fullLeagueCount, fdRoundsChoice);
    const advanced = advanceCpuFantasyPicks(initial);
    setFantasyState(advanced);
    setFdPosFilter('ALL');
    setFdSearchQuery('');
    setNotice(
      `FULL ${fullLeagueCount}-TEAM (${fdRoundsChoice}-ROUND) FANTASY DRAFT LIVE! YOU PICK #${slot + 1} IN ROUND 1 (SNAKE ORDER).`
    );
  };

  const handleUserFantasyPick = (prospectId: string) => {
    if (!fantasyState || fantasyState.complete) return;
    const afterUser = makeFantasyDraftPick(fantasyState, prospectId);
    const afterCpu = advanceCpuFantasyPicks(afterUser);
    setFantasyState(afterCpu);
    retroAudio.play(afterCpu.complete ? 'starrating' : 'click');
    if (afterCpu.complete) {
      setNotice('FANTASY DRAFT COMPLETE! LOCK IN YOUR NEW ROSTER BELOW.');
    }
  };

  const handleAutoPickFantasy = () => {
    if (!fantasyState || fantasyState.complete) return;
    const avail = fantasyState.pool.filter((p) => !p.draftedByTeamId);
    if (avail.length === 0) return;
    const neededPosSet = new Set<Position>(fantasyRosterGuide.remainingNeeds.map((r) => r.pos));
    const needCandidate = neededPosSet.size > 0
      ? avail.find((p) => neededPosSet.has(p.position))
      : undefined;
    const picksLeft = fantasyState.numRounds - fantasyState.userPicks.length;
    const totalNeeded = fantasyRosterGuide.remainingNeeds.reduce((s, r) => s + r.needed, 0);
    const chosen = picksLeft <= totalNeeded && needCandidate ? needCandidate : avail[0];
    handleUserFantasyPick(chosen.id);
  };

  const handleApplyFantasyRoster = () => {
    if (!fantasyState || fantasyState.userPicks.length === 0) return;
    const updated = applyFantasyDraftRoster(save, fantasyState.userPicks);
    onUpdateSave(updated);
    retroAudio.play('starrating');
    setNotice(`LOCKED IN ${fantasyState.userPicks.length} FANTASY DRAFT STARS!`);
    setFantasyState(null);
    setFdPosFilter('ALL');
    setFdSearchQuery('');
    onClose();
  };

  const onTheClockTeam =
    fantasyState && !fantasyState.complete
      ? fantasyState.teams[getTeamIndexForSnakePick(fantasyState.currentPickIdx, fantasyState.numTeams)]
      : null;

  const headerTabs: Array<{ id: CoachGmTab; label: string }> = isMidFantasyDraft
    ? [{ id: 'FANTASY', label: 'FANTASY DRAFT (IN PROGRESS)' }]
    : isNfl
      ? [
          { id: 'DRAFT_BOARD', label: 'DRAFT BOARD' },
          { id: 'TRADES', label: 'TRADES' },
          ...(!optedOutOfFantasyDraft ? [{ id: 'FANTASY' as CoachGmTab, label: 'FANTASY DRAFT' }] : []),
        ]
      : [
          { id: 'DRAFT_BOARD', label: isHs ? 'SCOUTING' : 'RECRUITING' },
          ...(!optedOutOfFantasyDraft ? [{ id: 'FANTASY' as CoachGmTab, label: 'FANTASY DRAFT' }] : []),
        ];

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-2 sm:p-4 select-none">
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#24132E] border-2 border-white shadow-[5px_5px_0_#000] flex flex-col overflow-hidden">
        {/* Top War Room Header */}
        <div className="bg-[#180C20] border-b-2 border-[#715586] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamLogo team={myTeam} size="xs" />
            <div>
              <div className="text-xs sm:text-sm text-[#E8C14B] rb-shadow">
                {myTeam.shortName.toUpperCase()} {isNfl ? 'GM WAR ROOM' : isHs ? 'VARSITY SCOUTING' : 'RECRUITING ROOM'}
              </div>
              <div className="text-[7px] sm:text-[8px] text-white/75">
                {fo.cc} CC ·{' '}
                {isNfl
                  ? `PICKS: RD1 (${fo.draftPicks[0]}) · RD2 (${fo.draftPicks[1]}) · RD3 (${fo.draftPicks[2]})`
                  : `CLASS COMMITS: ${committedClass.length} · WK ${save.week}`}{' '}
                · ROSTER {save.roster.length}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {headerTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setTab(t.id);
                  setNotice(null);
                }}
                className={`rb-pixel-btn px-3 py-1.5 text-[8px] sm:text-[9px] ${
                  tab === t.id ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
                }`}
                style={tab === t.id ? { textShadow: 'none' } : undefined}
              >
                {t.label}
              </button>
            ))}
            {!isMidFantasyDraft && (
              <button
                type="button"
                onClick={onClose}
                className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1.5 text-[9px]"
              >
                X
              </button>
            )}
          </div>
        </div>

        {notice && (
          <div className="bg-[#12261A] border-b-2 border-[#4ADE80] px-4 py-1.5 text-[8px] sm:text-[9px] text-[#4ADE80] flex items-center justify-between gap-2 shrink-0">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-white cursor-pointer">
              OK
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
          {/* ================= NFL DRAFT BOARD ================= */}
          {tab === 'DRAFT_BOARD' && isNfl && (
            <div className="space-y-3">
              {/* Top 3 Prospects Spotlight */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {prospects.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProspectId(p.id)}
                    className={`text-left p-2.5 border-2 transition-colors cursor-pointer ${
                      p.draftedByTeamId
                        ? 'bg-[#1D1524] border-white/25 opacity-60'
                        : 'bg-[#361E45] border-[#E8C14B] hover:bg-[#442657]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[8px]">
                      <span className="text-[#E8C14B]">#{p.rank} BIG BOARD</span>
                      <span className="text-white/75">{p.draftedByName ? `→ ${p.draftedByName}` : `PROJ RD ${p.roundProj}`}</span>
                    </div>
                    <div className="text-xs text-white mt-0.5 truncate">
                      {p.position} {p.name.toUpperCase()}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <PixelStars rating={p.rating} size={11} />
                      <span className="text-[8px] text-[#4ADE80]">
                        {p.scouted ? `POT ${p.potential.toFixed(1)}★ · ${p.scoutGrade}` : 'SCOUT TO REVEAL'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Filters + Sim CPU pick */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {POS_FILTERS.map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setBoardPos(pos)}
                      className={`px-2 py-1 text-[8px] border cursor-pointer ${
                        boardPos === pos
                          ? 'bg-[#E8C14B] text-black border-white font-bold'
                          : 'bg-[#3D254B] text-white border-white/30'
                      }`}
                      style={boardPos === pos ? { textShadow: 'none' } : undefined}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSimCpuDraftPick}
                  className="rb-pixel-btn bg-[#2563EB] text-white px-3 py-1 text-[8px]"
                >
                  SIM NEXT CPU PICK ▶
                </button>
              </div>

              {/* Main List + Scouting Card */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-7 space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                  {visibleProspects.map((p) => {
                    const active = focusedProspect?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedProspectId(p.id)}
                        className={`w-full text-left p-2 border-2 flex items-center justify-between gap-2 cursor-pointer ${
                          active
                            ? 'bg-[#5B406D] border-[#E8C14B]'
                            : p.draftedByTeamId
                              ? 'bg-[#1D1524] border-white/15 opacity-55'
                              : 'bg-[#2E1A39] border-white/35 hover:border-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 text-center text-[9px] text-[#E8C14B] tabular-nums">
                            #{p.rank}
                          </span>
                          <span className="px-1.5 py-0.5 bg-black/50 border border-white/30 text-[8px] text-white w-8 text-center">
                            {p.position}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[10px] text-white truncate">{p.name}</div>
                            <div className="text-[7px] text-white/65 truncate">
                              {p.origin} · {p.archetype} · 40YD {p.fortyYard}s
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <div className="text-[8px] text-[#E8C14B] tabular-nums">{p.rating.toFixed(1)}★</div>
                            <div className="text-[7px] text-[#4ADE80]">
                              {p.draftedByName ? `TO ${p.draftedByName.toUpperCase()}` : p.scouted ? `POT ${p.potential.toFixed(1)}★` : `RD ${p.roundProj}`}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right Scouting Report Panel */}
                <div className="lg:col-span-5 bg-[#1B0E24] border-2 border-[#E8C14B]/70 p-3.5 flex flex-col justify-between gap-3">
                  {focusedProspect ? (
                    <>
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2 border-b border-white/20 pb-2">
                          <div>
                            <div className="text-[9px] text-[#E8C14B]">
                              RANK #{focusedProspect.rank} · PROJ RD {focusedProspect.roundProj} (PK {focusedProspect.pickProj})
                            </div>
                            <div className="text-sm text-white mt-0.5">
                              {focusedProspect.position} #{focusedProspect.jersey} {focusedProspect.name.toUpperCase()}
                            </div>
                            <div className="text-[8px] text-white/75 mt-0.5">
                              {focusedProspect.origin} · AGE {focusedProspect.age} · {focusedProspect.archetype.toUpperCase()}
                            </div>
                          </div>
                          <span className="px-2 py-1 bg-[#E8C14B] text-black text-xs font-bold rb-no-text-shadow">
                            {focusedProspect.scouted ? focusedProspect.scoutGrade : '??'}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="bg-black/40 border border-white/20 p-1.5">
                            <div className="text-[7px] text-white/65">40-YD</div>
                            <div className="text-[10px] text-[#38BDF8]">{focusedProspect.fortyYard}s</div>
                          </div>
                          <div className="bg-black/40 border border-white/20 p-1.5">
                            <div className="text-[7px] text-white/65">BENCH</div>
                            <div className="text-[10px] text-[#E8C14B]">{focusedProspect.benchReps} REPS</div>
                          </div>
                          <div className="bg-black/40 border border-white/20 p-1.5">
                            <div className="text-[7px] text-white/65">POTENTIAL</div>
                            <div className="text-[10px] text-[#4ADE80]">
                              {focusedProspect.scouted ? `${focusedProspect.potential.toFixed(1)}★` : 'HIDDEN'}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {(
                            [
                              ['SKILL', focusedProspect.attributes.skill, focusedProspect.maxAttributes.skill],
                              ['SPEED', focusedProspect.attributes.speed, focusedProspect.maxAttributes.speed],
                              ['STR', focusedProspect.attributes.strength, focusedProspect.maxAttributes.strength],
                              ['STAM', focusedProspect.attributes.stamina, focusedProspect.maxAttributes.stamina],
                              ['IQ', focusedProspect.attributes.footballIq ?? 5, focusedProspect.maxAttributes.footballIq ?? 7],
                            ] as const
                          ).map(([label, val, cap]) => (
                            <div key={label} className="flex items-center gap-2 text-[8px]">
                              <span className="w-10 text-white/75">{label}</span>
                              <div className="flex-1 h-2.5 bg-black/60 border border-white/25 relative">
                                <div
                                  className="h-full bg-[#38BDF8]/40 absolute left-0 top-0"
                                  style={{ width: `${focusedProspect.scouted ? cap * 10 : val * 10}%` }}
                                />
                                <div
                                  className="h-full bg-[#7CE8A8] absolute left-0 top-0"
                                  style={{ width: `${val * 10}%` }}
                                />
                              </div>
                              <span className="w-9 text-right text-white tabular-nums">
                                {focusedProspect.scouted ? `${val}/${cap}` : val}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="bg-black/35 border-l-2 border-[#E8C14B] px-2.5 py-2 text-[9px] text-white/85 normal-case leading-snug">
                          {focusedProspect.scouted
                            ? focusedProspect.scoutingNote
                            : 'Scout this prospect (2 CC) to unlock full scouting report, true potential ceiling, and grade.'}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {!focusedProspect.scouted && !focusedProspect.draftedByTeamId && (
                          <button
                            type="button"
                            onClick={() => handleScoutProspect(focusedProspect)}
                            className="flex-1 rb-pixel-btn bg-[#2563EB] text-white py-2.5 text-[9px]"
                          >
                            SCOUT (2 CC)
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={Boolean(focusedProspect.draftedByTeamId)}
                          onClick={() => handleDraftProspect(focusedProspect)}
                          className="flex-1 rb-pixel-btn bg-[#39B44A] text-white py-2.5 text-[9px] disabled:opacity-40"
                        >
                          {focusedProspect.draftedByTeamId
                            ? `TAKEN BY ${focusedProspect.draftedByName?.toUpperCase()}`
                            : fo.draftPicks.some((n) => n > 0)
                              ? `DRAFT PLAYER (PICK)`
                              : `SIGN (${focusedProspect.costCc} CC)`}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-white/60">SELECT A PROSPECT</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= COLLEGE / HS MID-SEASON RECRUITING & SCOUTING ================= */}
          {tab === 'DRAFT_BOARD' && !isNfl && (
            <div className="space-y-3">
              {/* Recruiting Sub-Tabs + Weekly Recruiting Advance */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#180C20] border border-white/25 p-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'BOARD', label: 'RECRUITING BOARD' },
                      { id: 'CLASS', label: `MY CLASS (${committedClass.length})` },
                      { id: 'PORTAL', label: isHs ? 'TRANSFERS' : 'TRANSFER PORTAL' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setRecruitSubTab(st.id);
                      }}
                      className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                        recruitSubTab === st.id ? 'bg-[#E8C14B] text-black' : 'bg-[#3D254B] text-white'
                      }`}
                      style={recruitSubTab === st.id ? { textShadow: 'none' } : undefined}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAdvanceRecruitWeek}
                  className="rb-pixel-btn bg-[#2563EB] text-white px-3 py-1.5 text-[8px]"
                >
                  ADVANCE RECRUIT WEEK ▶
                </button>
              </div>

              {recruitSubTab === 'BOARD' && (
                <>
                  <div className="flex flex-wrap gap-1">
                    {POS_FILTERS.map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setBoardPos(pos)}
                        className={`px-2 py-1 text-[8px] border cursor-pointer ${
                          boardPos === pos
                            ? 'bg-[#E8C14B] text-black border-white font-bold'
                            : 'bg-[#3D254B] text-white border-white/30'
                        }`}
                        style={boardPos === pos ? { textShadow: 'none' } : undefined}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                    <div className="lg:col-span-7 space-y-1.5 max-h-[390px] overflow-y-auto pr-1">
                      {visibleRecruits.map((r) => {
                        const active = focusedRecruit?.id === r.id;
                        const committedToUs = r.committedTeamId === save.teamId;
                        const committedElsewhere = Boolean(r.committedTeamId && !committedToUs);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setSelectedRecruitId(r.id)}
                            className={`w-full text-left p-2 border-2 flex items-center justify-between gap-2 cursor-pointer ${
                              active
                                ? 'bg-[#5B406D] border-[#E8C14B]'
                                : committedToUs
                                  ? 'bg-[#12261A] border-[#4ADE80]'
                                  : committedElsewhere
                                    ? 'bg-[#1D1524] border-white/15 opacity-55'
                                    : 'bg-[#2E1A39] border-white/35 hover:border-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="px-1.5 py-0.5 bg-black/50 border border-[#E8C14B]/50 text-[8px] text-[#E8C14B] w-9 text-center">
                                {r.stars}★
                              </span>
                              <span className="px-1.5 py-0.5 bg-black/50 border border-white/30 text-[8px] text-white w-8 text-center">
                                {r.position}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[10px] text-white truncate">
                                  {r.name} {r.offered && !r.committedTeamId ? '• OFFERED' : ''}
                                </div>
                                <div className="text-[7px] text-white/65 truncate">
                                  {r.origin} · {r.archetype} · 40YD {r.fortyYard}s
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-[8px] text-[#38BDF8] tabular-nums">
                                {committedToUs
                                  ? 'COMMITTED ✓'
                                  : committedElsewhere
                                    ? `→ ${r.committedTeamName?.toUpperCase()}`
                                    : `INT ${r.interestPct}%`}
                              </div>
                              <div className="text-[7px] text-white/70">
                                {r.scouted ? `POT ${r.potential.toFixed(1)}★` : 'UNSCOUTED'}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Right Recruiting Card */}
                    <div className="lg:col-span-5 bg-[#1B0E24] border-2 border-[#E8C14B]/70 p-3.5 flex flex-col justify-between gap-3">
                      {focusedRecruit ? (
                        <>
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2 border-b border-white/20 pb-2">
                              <div>
                                <div className="text-[9px] text-[#E8C14B]">
                                  {focusedRecruit.stars}★ NATIONAL RECRUIT · RANK #{focusedRecruit.rank}
                                </div>
                                <div className="text-sm text-white mt-0.5">
                                  {focusedRecruit.position} #{focusedRecruit.jersey} {focusedRecruit.name.toUpperCase()}
                                </div>
                                <div className="text-[8px] text-white/75 mt-0.5">
                                  {focusedRecruit.origin} · {focusedRecruit.archetype.toUpperCase()} · 40YD {focusedRecruit.fortyYard}s
                                </div>
                              </div>
                              <span className="px-2 py-1 bg-[#E8C14B] text-black text-xs font-bold rb-no-text-shadow">
                                {focusedRecruit.scouted ? focusedRecruit.scoutGrade : '??'}
                              </span>
                            </div>

                            {/* Interest Meter */}
                            <div className="bg-black/40 border border-white/25 p-2 space-y-1">
                              <div className="flex justify-between text-[8px]">
                                <span className="text-white/80">{myTeam.shortName.toUpperCase()} INTEREST</span>
                                <span className="text-[#4ADE80] tabular-nums">{focusedRecruit.interestPct}%</span>
                              </div>
                              <div className="h-2.5 bg-black/70 border border-white/25">
                                <div
                                  className="h-full bg-[#4ADE80] transition-all"
                                  style={{ width: `${Math.min(100, focusedRecruit.interestPct)}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap gap-1.5 pt-1 text-[7px] text-white/70">
                                <span>TOP RIVALS:</span>
                                {focusedRecruit.topSchools.map((s) => (
                                  <span key={s.teamId} className="px-1 bg-white/10 border border-white/20">
                                    {s.shortName} {s.pct}%
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-1">
                              {(
                                [
                                  ['SKILL', focusedRecruit.attributes.skill, focusedRecruit.maxAttributes.skill],
                                  ['SPEED', focusedRecruit.attributes.speed, focusedRecruit.maxAttributes.speed],
                                  ['STR', focusedRecruit.attributes.strength, focusedRecruit.maxAttributes.strength],
                                  ['STAM', focusedRecruit.attributes.stamina, focusedRecruit.maxAttributes.stamina],
                                ] as const
                              ).map(([label, val, cap]) => (
                                <div key={label} className="flex items-center gap-2 text-[8px]">
                                  <span className="w-10 text-white/75">{label}</span>
                                  <div className="flex-1 h-2 bg-black/60 border border-white/25 relative">
                                    <div
                                      className="h-full bg-[#38BDF8]/40 absolute left-0 top-0"
                                      style={{ width: `${focusedRecruit.scouted ? cap * 10 : val * 10}%` }}
                                    />
                                    <div
                                      className="h-full bg-[#7CE8A8] absolute left-0 top-0"
                                      style={{ width: `${val * 10}%` }}
                                    />
                                  </div>
                                  <span className="w-9 text-right text-white tabular-nums">
                                    {focusedRecruit.scouted ? `${val}/${cap}` : val}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="bg-black/35 border-l-2 border-[#E8C14B] px-2.5 py-2 text-[8px] text-white/85 normal-case leading-snug">
                              {focusedRecruit.committedTeamId === save.teamId
                                ? `Committed! ${focusedRecruit.name} will officially enroll onto your active roster at the start of next season.`
                                : focusedRecruit.scouted
                                  ? `${focusedRecruit.scoutingNote} Build interest to 85%+ via Offer & Visit to secure a verbal commit.`
                                  : 'Scout film (2 CC) to uncover true ceiling, boost interest, and prep a scholarship offer.'}
                            </div>
                          </div>

                          {focusedRecruit.committedTeamId ? (
                            <div className="text-center py-2.5 bg-black/50 border border-white/30 text-[9px] text-[#E8C14B]">
                              {focusedRecruit.committedTeamId === save.teamId
                                ? `COMMITTED TO ${myTeam.shortName.toUpperCase()} (NEXT SEASON CLASS)`
                                : `SIGNED WITH ${focusedRecruit.committedTeamName?.toUpperCase()}`}
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {!focusedRecruit.scouted && (
                                <button
                                  type="button"
                                  onClick={() => handleScoutRecruit(focusedRecruit)}
                                  className="flex-1 rb-pixel-btn bg-[#2563EB] text-white py-2 text-[8px]"
                                >
                                  SCOUT FILM (2 CC)
                                </button>
                              )}
                              {!focusedRecruit.offered && (
                                <button
                                  type="button"
                                  onClick={() => handleOfferScholarship(focusedRecruit)}
                                  className="flex-1 rb-pixel-btn bg-[#D97706] text-white py-2 text-[8px]"
                                >
                                  {isHs ? 'OFFER SPOT (2 CC)' : 'OFFER SCHOL (2 CC)'}
                                </button>
                              )}
                              {!focusedRecruit.visited && (
                                <button
                                  type="button"
                                  onClick={() => handleOfficialVisit(focusedRecruit)}
                                  className="flex-1 rb-pixel-btn bg-[#39B44A] text-white py-2 text-[8px]"
                                >
                                  OFFICIAL VISIT (3 CC)
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-xs text-white/60">SELECT A RECRUIT</div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {recruitSubTab === 'CLASS' && (
                <div className="bg-[#1B0E24] border-2 border-[#4ADE80]/70 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/20 pb-2">
                    <span className="text-xs text-[#4ADE80]">
                      INCOMING SIGNING CLASS ({committedClass.length} COMMITS)
                    </span>
                    <span className="text-[8px] text-white/75">
                      ENROLLS AUTOMATICALLY NEXT SEASON
                    </span>
                  </div>
                  {committedClass.length === 0 ? (
                    <div className="text-[10px] text-white/70 py-4 normal-case">
                      No verbal commits yet. Scout targets on the Recruiting Board, send Scholarship Offers, and host Official Visits to reach 85%+ interest!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {committedClass.map((c) => (
                        <div
                          key={c.id}
                          className="bg-[#2E1A39] border border-[#4ADE80]/60 p-2.5 flex items-center justify-between"
                        >
                          <div>
                            <div className="text-[10px] text-white">
                              {c.stars}★ {c.position} {c.name}
                            </div>
                            <div className="text-[7px] text-[#E8C14B]">
                              {c.origin} · OVR {c.rating.toFixed(1)}★ · POT {c.potential.toFixed(1)}★
                            </div>
                          </div>
                          <span className="text-[8px] text-[#4ADE80] px-2 py-0.5 bg-[#14532D] border border-[#4ADE80]">
                            COMMITTED ✓
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {recruitSubTab === 'PORTAL' && (
                <div className="bg-[#1B0E24] border-2 border-[#38BDF8]/70 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/20 pb-2">
                    <span className="text-xs text-[#38BDF8]">
                      {isHs ? 'ELIGIBLE VARSITY TRANSFERS' : 'LIVE TRANSFER PORTAL'}
                    </span>
                    <span className="text-[8px] text-[#E8C14B]">
                      JOIN ACTIVE ROSTER IMMEDIATELY
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[360px] overflow-y-auto pr-1">
                    {portalTargets.map((t) => (
                      <div
                        key={t.id}
                        className="bg-[#2E1A39] border border-white/35 p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] text-white truncate">
                            {t.position} #{t.jersey} {t.name} ({t.rating.toFixed(1)}★)
                          </div>
                          <div className="text-[7px] text-white/70 truncate">
                            {t.origin} · {t.classYear} · POT {t.potential.toFixed(1)}★
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(t.committedTeamId)}
                          onClick={() => handleSignPortalTransfer(t)}
                          className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1.5 text-[8px] shrink-0 disabled:opacity-40"
                        >
                          {t.committedTeamId ? 'SIGNED ✓' : `ADD (${t.costCc} CC)`}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= NFL TRADES TAB ================= */}
          {tab === 'TRADES' && isNfl && (
            <div className="space-y-4">
              {/* Incoming Trade Offers */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-[#E8C14B]">INCOMING TRADE OFFERS ({incomingOffers.length})</span>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setIncomingOffers(generateIncomingTradeOffers({ ...save, week: save.week + Math.floor(Math.random() * 5) + 1 }));
                      setNotice('REFRESHED TRADE BLOCK OFFERS.');
                    }}
                    className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1 text-[8px]"
                  >
                    REFRESH
                  </button>
                </div>
                {incomingOffers.length === 0 ? (
                  <div className="bg-[#1B0E24] border border-white/25 p-3 text-[9px] text-white/65">
                    No active incoming offers right now — hit REFRESH or build a custom trade below!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {incomingOffers.map((offer) => {
                      const t = getTeamByIdForEra(offer.teamId, safeEra, save.selectedState);
                      return (
                        <div key={offer.id} className="bg-[#2E1A39] border-2 border-white/50 p-2.5 flex flex-col justify-between gap-2">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <TeamLogo team={t} size="xs" />
                                <span className="text-[9px] text-white truncate">{offer.teamShort.toUpperCase()}</span>
                              </div>
                              <span
                                className={`text-[7px] px-1.5 py-0.5 border ${
                                  offer.fairnessPct >= 100
                                    ? 'bg-[#14532D] border-[#4ADE80] text-[#4ADE80]'
                                    : offer.fairnessPct >= 85
                                      ? 'bg-[#422006] border-[#E8C14B] text-[#E8C14B]'
                                      : 'bg-[#450A0A] border-[#EF4444] text-[#FCA5A5]'
                                }`}
                              >
                                {offer.fairnessPct}% VAL
                              </span>
                            </div>
                            <div className="text-[8px] text-[#FCA5A5]">
                              SEND: {offer.givePlayer.position} {offer.givePlayer.name} ({offer.givePlayer.rating.toFixed(1)}★)
                            </div>
                            <div className="text-[8px] text-[#4ADE80]">
                              GET:{' '}
                              {offer.receivePlayer
                                ? `${offer.receivePlayer.position} ${offer.receivePlayer.name} (${offer.receivePlayer.rating.toFixed(1)}★)`
                                : `ROUND ${offer.receivePickRound} PICK`}
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAcceptIncomingOffer(offer)}
                              className="flex-1 rb-pixel-btn bg-[#39B44A] text-white py-1.5 text-[8px]"
                            >
                              ACCEPT
                            </button>
                            <button
                              type="button"
                              onClick={() => setIncomingOffers((prev) => prev.filter((o) => o.id !== offer.id))}
                              className="rb-pixel-btn bg-[#7F1D1D] text-white px-2.5 py-1.5 text-[8px]"
                            >
                              NO
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Custom Trade Machine */}
              <div className="bg-[#1B0E24] border-2 border-[#E8C14B]/80 p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 pb-2">
                  <span className="text-[10px] text-[#E8C14B]">CUSTOM TRADE MACHINE</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] text-white/75">TRADE PARTNER:</span>
                    <select
                      value={partnerTeamId}
                      onChange={(e) => {
                        setPartnerTeamId(e.target.value);
                        setCpuGetPlayerId(null);
                        setCpuGetPickRound(null);
                      }}
                      className="bg-black/60 border border-white/50 text-white text-[9px] px-2 py-1"
                    >
                      {leagueTeams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Your Assets */}
                  <div className="space-y-1.5">
                    <div className="text-[9px] text-[#FCA5A5]">
                      YOU SEND (VALUE: {userTradeValue} PTS)
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {([1, 2, 3] as const).map((rd) => {
                        const has = fo.draftPicks[rd - 1] > 0;
                        const active = myGivePickRound === rd;
                        return (
                          <button
                            key={rd}
                            type="button"
                            disabled={!has}
                            onClick={() => setMyGivePickRound(active ? null : rd)}
                            className={`px-2 py-1 text-[8px] border cursor-pointer disabled:opacity-30 ${
                              active ? 'bg-[#EF4444] text-white border-white' : 'bg-[#2E1A39] text-[#E8C14B] border-white/30'
                            }`}
                          >
                            + RD {rd} PICK ({fo.draftPicks[rd - 1]})
                          </button>
                        );
                      })}
                    </div>
                    <div className="max-h-[210px] overflow-y-auto space-y-1 pr-1">
                      {save.roster.slice(0, 18).map((tm) => {
                        const checked = myGivePlayerIds.includes(tm.id);
                        const val = tradePlayerValue(tm.rating, tm.potential, tm.age);
                        return (
                          <button
                            key={tm.id}
                            type="button"
                            onClick={() =>
                              setMyGivePlayerIds((prev) =>
                                checked ? prev.filter((id) => id !== tm.id) : prev.length < 3 ? [...prev, tm.id] : prev
                              )
                            }
                            className={`w-full text-left px-2 py-1.5 border flex items-center justify-between text-[8px] cursor-pointer ${
                              checked ? 'bg-[#7F1D1D] border-[#FCA5A5] text-white' : 'bg-[#2E1A39] border-white/25 text-white/90'
                            }`}
                          >
                            <span className="truncate">
                              {tm.position} #{tm.jersey} {tm.name} ({tm.rating.toFixed(1)}★)
                            </span>
                            <span className="text-[#E8C14B] shrink-0">{val} PTS</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* CPU Team Assets */}
                  <div className="space-y-1.5">
                    <div className="text-[9px] text-[#4ADE80]">
                      YOU RECEIVE FROM {selectedPartnerTeam?.shortName.toUpperCase()} (VALUE: {cpuTradeValue} PTS)
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {([1, 2, 3] as const).map((rd) => {
                        const active = cpuGetPickRound === rd;
                        return (
                          <button
                            key={rd}
                            type="button"
                            onClick={() => setCpuGetPickRound(active ? null : rd)}
                            className={`px-2 py-1 text-[8px] border cursor-pointer ${
                              active ? 'bg-[#39B44A] text-white border-white' : 'bg-[#2E1A39] text-[#4ADE80] border-white/30'
                            }`}
                          >
                            + RD {rd} PICK
                          </button>
                        );
                      })}
                    </div>
                    <div className="max-h-[210px] overflow-y-auto space-y-1 pr-1">
                      {partnerAssets.map((a: TradeAssetPlayer) => {
                        const active = cpuGetPlayerId === a.id;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => setCpuGetPlayerId(active ? null : a.id)}
                            className={`w-full text-left px-2 py-1.5 border flex items-center justify-between text-[8px] cursor-pointer ${
                              active ? 'bg-[#14532D] border-[#4ADE80] text-white' : 'bg-[#2E1A39] border-white/25 text-white/90'
                            }`}
                          >
                            <span className="truncate">
                              {a.position} #{a.jersey} {a.name} ({a.rating.toFixed(1)}★ · POT {a.potential.toFixed(1)}★)
                            </span>
                            <span className="text-[#4ADE80] shrink-0">{a.valuePts} PTS</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Live Value Bar + Propose */}
                <div className="pt-2 border-t border-white/20 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[180px] space-y-1">
                    <div className="flex justify-between text-[8px]">
                      <span className="text-white/80">CPU INTEREST METER</span>
                      <span className={cpuWouldAccept ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}>
                        {userTradeValue === 0 || cpuTradeValue === 0
                          ? 'PICK ASSETS'
                          : cpuWouldAccept
                            ? `LIKELY ACCEPT (${tradeRatio}%)`
                            : `TOO LOW (${tradeRatio}% / NEED 90%)`}
                      </span>
                    </div>
                    <div className="h-3 bg-black/60 border border-white/30">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${Math.min(100, tradeRatio)}%`,
                          backgroundColor: cpuWouldAccept ? '#4ADE80' : '#EF4444',
                        }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleProposeCustomTrade}
                    className="rb-pixel-btn bg-[#E8C14B] text-black px-4 py-2.5 text-[9px] font-bold"
                    style={{ textShadow: 'none' }}
                  >
                    PROPOSE TRADE ▶
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= FANTASY DRAFT TAB ================= */}
          {tab === 'FANTASY' && (
            <>
              {!fantasyState ? (
                <div className="bg-[#1B0E24] border-2 border-[#E8C14B] p-5 max-w-xl mx-auto text-center space-y-4">
                  {save.pendingFantasyDraft && (
                    <div className="bg-[#12261A] border border-[#4ADE80] px-3 py-1.5 text-[9px] text-[#4ADE80]">
                      {myTeam.shortName.toUpperCase()} ROSTER WIPED CLEAN — DRAFT YOUR ENTIRE SQUAD FROM SCRATCH BEFORE WEEK 1.
                    </div>
                  )}
                  <div className="text-base text-[#E8C14B] rb-shadow">
                    {isNfl
                      ? `FULL ${fullLeagueCount}-TEAM NFL FANTASY DRAFT`
                      : safeEra === 'COLLEGE'
                        ? `FULL ${fullLeagueCount}-TEAM ${myTeam.subdivision ?? 'FBS'} FANTASY DRAFT`
                        : `FULL ${fullLeagueCount}-TEAM VARSITY FANTASY DRAFT`}
                  </div>
                  <p className="text-[10px] text-white/85 normal-case leading-relaxed">
                    {isNfl
                      ? `Every single NFL franchise (${fullLeagueCount} teams) drafts a complete roster from the full real NFL player database in snake order. Elite stars fly off the board immediately — pick wisely!`
                      : safeEra === 'COLLEGE'
                        ? `Every ${myTeam.subdivision ?? 'FBS'} program (${fullLeagueCount} teams) drafts a complete roster from the real CFB database in snake order (${fullLeagueCount * fdRoundsChoice} total picks). Not every star will be there when you're on the clock!`
                        : `All ${fullLeagueCount} schools in your league draft full varsity rosters from scratch in snake order.`}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                    <div className="bg-black/40 border border-white/25 p-3 space-y-1.5">
                      <div className="text-[8px] text-[#E8C14B]">
                        YOUR DRAFT SLOT (1–{fullLeagueCount})
                      </div>
                      <select
                        value={fdSlotChoice}
                        onChange={(e) => setFdSlotChoice(Number(e.target.value))}
                        className="w-full bg-[#2E1A39] border border-white/50 text-white text-[9px] px-2 py-1.5"
                      >
                        <option value={-1}>Random (1–{fullLeagueCount})</option>
                        {Array.from({ length: fullLeagueCount }, (_, i) => (
                          <option key={i} value={i}>
                            Pick #{i + 1} of {fullLeagueCount} (Snake)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="bg-black/40 border border-white/25 p-3 space-y-1.5">
                      <div className="text-[8px] text-[#E8C14B]">ROSTER SIZE / ROUNDS</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {FANTASY_DRAFT_ROUND_OPTIONS.map((rounds) => {
                          const isSelected = fdRoundsChoice === rounds;
                          const isCareerSize = (save.rosterLimit ?? 12) === rounds;
                          return (
                            <button
                              key={rounds}
                              type="button"
                              onClick={() => setFdRoundsChoice(rounds)}
                              className={`py-2 px-1 border text-center cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#E8C14B] text-black border-white font-bold'
                                  : 'bg-[#2E1A39] text-white border-white/40 hover:bg-[#3D254B]'
                              }`}
                              style={isSelected ? { textShadow: 'none' } : undefined}
                            >
                              <div className="text-[10px] leading-tight">{rounds}</div>
                              <div className="text-[6px] opacity-85 leading-tight mt-0.5">
                                {isCareerSize ? 'YOUR SIZE' : 'ROUNDS'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="text-[8px] text-[#38BDF8] tabular-nums">
                    TOTAL PICKS: {(fullLeagueCount * fdRoundsChoice).toLocaleString()} · REAL STARS + DEPTH POOL
                  </div>
                  <button
                    type="button"
                    onClick={handleStartFantasyDraft}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-6 py-3 text-xs"
                  >
                    START {fullLeagueCount}-TEAM DRAFT ▶
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Live Clock Banner */}
                  <div className="bg-[#180C20] border-2 border-[#E8C14B] p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-[#E8C14B]">
                        {fantasyState.complete
                          ? 'DRAFT COMPLETE!'
                          : `ROUND ${Math.floor(fantasyState.currentPickIdx / fantasyState.numTeams) + 1}/${fantasyState.numRounds} · PICK #${fantasyState.currentPickIdx + 1} OF ${fantasyState.numTeams * fantasyState.numRounds} (${fantasyState.numTeams} TEAMS)`}
                      </div>
                      <div className="text-xs text-white">
                        {fantasyState.complete
                          ? `YOUR NEW SQUAD: ${fantasyState.userPicks.length} PLAYERS DRAFTED`
                          : onTheClockTeam?.isUser
                            ? `YOU ARE ON THE CLOCK! (${fantasyState.pool.filter((p) => !p.draftedByTeamId).length} LEFT)`
                            : `${onTheClockTeam?.name.toUpperCase()} PICKING...`}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {!fantasyState.complete ? (
                        <>
                          <button
                            type="button"
                            onClick={handleAutoPickFantasy}
                            className="rb-pixel-btn bg-[#2563EB] text-white px-3 py-1.5 text-[8px]"
                          >
                            AUTO-PICK BEST
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFantasyState(null);
                              setFdPosFilter('ALL');
                              setFdSearchQuery('');
                            }}
                            className="rb-pixel-btn bg-[#7F1D1D] text-white px-3 py-1.5 text-[8px]"
                          >
                            CANCEL
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyFantasyRoster}
                          className="rb-pixel-btn bg-[#39B44A] text-white px-4 py-2 text-[9px]"
                        >
                          LOCK IN FANTASY ROSTER ✓
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Roster Needs Guide */}
                  <div className="bg-[#1B0E24] border border-[#38BDF8]/60 p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[9px] text-[#38BDF8]">
                        ROSTER GUIDE ({fantasyRosterGuide.totalFilled}/{fantasyRosterGuide.totalTarget} TARGET SPOTS FILLED)
                      </div>
                      <div
                        className={`text-[7px] ${
                          fantasyRosterGuide.remainingNeeds.length === 0
                            ? 'text-[#4ADE80]'
                            : 'text-[#FCD34D]'
                        }`}
                      >
                        {fantasyRosterGuide.remainingNeeds.length === 0
                          ? 'ALL TARGET POSITIONS FILLED ✓'
                          : `STILL NEEDED: ${fantasyRosterGuide.remainingNeeds
                              .map((r) => `${r.pos} (${r.needed})`)
                              .join(', ')}`}
                      </div>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
                      {fantasyRosterGuide.rows.map((row) => {
                        const isActiveFilter = fdPosFilter === row.pos;
                        const isOptional = row.target === 0;
                        return (
                          <button
                            key={row.pos}
                            type="button"
                            onClick={() => setFdPosFilter(isActiveFilter ? 'ALL' : row.pos)}
                            title={
                              isOptional
                                ? `${row.pos}: optional (${row.count} drafted)`
                                : `${row.pos}: ${row.count}/${row.target} drafted${row.needed > 0 ? ` — need ${row.needed} more` : ' — filled'}`
                            }
                            className={`px-1 py-1 border text-center cursor-pointer transition-colors ${
                              isActiveFilter
                                ? 'bg-[#E8C14B] text-black border-white font-bold'
                                : isOptional
                                  ? 'bg-black/35 text-white/55 border-white/20 hover:border-white/45'
                                  : row.filled
                                    ? 'bg-[#12261A] text-[#4ADE80] border-[#4ADE80]/70 hover:bg-[#193524]'
                                    : 'bg-[#3B1822] text-[#FCD34D] border-[#F59E0B]/70 hover:bg-[#4F212E]'
                            }`}
                            style={isActiveFilter ? { textShadow: 'none' } : undefined}
                          >
                            <div className="text-[8px] leading-none">{row.pos}</div>
                            <div className="text-[7px] leading-none mt-1 tabular-nums">
                              {isOptional ? `${row.count}/OPT` : `${row.count}/${row.target}${row.filled ? '✓' : ''}`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                    {/* Available Players */}
                    <div className="lg:col-span-7 space-y-2">
                      {/* Search Bar */}
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={fdSearchQuery}
                            onChange={(e) => setFdSearchQuery(e.target.value)}
                            placeholder="SEARCH PLAYER, TEAM, OR POS..."
                            aria-label="Search available players"
                            className="w-full bg-[#180C20] border border-white/45 focus:border-[#E8C14B] outline-none text-white placeholder-white/40 text-[9px] px-2.5 py-1.5 pr-7"
                          />
                          {fdSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setFdSearchQuery('')}
                              aria-label="Clear search"
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] text-white/65 hover:text-white cursor-pointer px-1"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        <div className="text-[7px] text-white/70 shrink-0 tabular-nums">
                          {filteredFantasyPool.length} AVAIL
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {POS_FILTERS.map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => setFdPosFilter(pos)}
                            className={`px-2 py-0.5 text-[7px] border cursor-pointer ${
                              fdPosFilter === pos
                                ? 'bg-[#E8C14B] text-black border-white font-bold'
                                : 'bg-[#3D254B] text-white border-white/25'
                            }`}
                            style={fdPosFilter === pos ? { textShadow: 'none' } : undefined}
                          >
                            {pos}
                          </button>
                        ))}
                      </div>
                      <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
                        {filteredFantasyPool.length === 0 ? (
                          <div className="bg-[#2E1A39]/70 border border-white/25 p-4 text-center space-y-2">
                            <div className="text-[9px] text-white/75">
                              NO AVAILABLE PLAYERS MATCH YOUR SEARCH.
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setFdSearchQuery('');
                                setFdPosFilter('ALL');
                              }}
                              className="rb-pixel-btn bg-[#3D254B] text-white px-3 py-1 text-[7px]"
                            >
                              CLEAR FILTERS
                            </button>
                          </div>
                        ) : (
                          filteredFantasyPool.slice(0, 80).map((p) => {
                            const needRow = fantasyRosterGuide.rows.find((r) => r.pos === p.position);
                            const isNeed = Boolean(needRow && needRow.needed > 0);
                            return (
                              <div
                                key={p.id}
                                className={`bg-[#2E1A39] border p-2 flex items-center justify-between gap-2 ${
                                  isNeed ? 'border-[#F59E0B]/70' : 'border-white/35'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-[9px] text-white truncate flex items-center gap-1.5">
                                    <span className="truncate">
                                      #{p.rank} {p.position} {p.name} ({p.rating.toFixed(1)}★ · POT {p.potential.toFixed(1)}★)
                                    </span>
                                    {isNeed && (
                                      <span className="text-[6px] bg-[#78350F] text-[#FCD34D] border border-[#F59E0B]/70 px-1 py-0.5 shrink-0">
                                        NEED
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[7px] text-white/65 truncate">
                                    {p.origin} · {p.archetype} · 40YD {p.fortyYard}s
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={fantasyState.complete}
                                  onClick={() => handleUserFantasyPick(p.id)}
                                  className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1.5 text-[8px] shrink-0 disabled:opacity-40"
                                >
                                  DRAFT
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Your Picks & Live Draft Ticker */}
                    <div className="lg:col-span-5 space-y-2.5">
                      <div className="bg-[#1B0E24] border border-[#4ADE80]/60 p-2.5 space-y-1">
                        <div className="text-[9px] text-[#4ADE80]">
                          YOUR TEAM ({fantasyState.userPicks.length}/{fantasyState.numRounds})
                        </div>
                        <div className="max-h-[150px] overflow-y-auto space-y-1 pr-1">
                          {fantasyState.userPicks.length === 0 ? (
                            <div className="text-[8px] text-white/50">No picks yet.</div>
                          ) : (
                            fantasyState.userPicks.map((p, idx) => (
                              <div key={p.id} className="flex justify-between text-[8px] bg-black/35 px-2 py-1">
                                <span className="text-white">
                                  RD {idx + 1}: {p.position} {p.name}
                                </span>
                                <span className="text-[#E8C14B]">{p.rating.toFixed(1)}★</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="bg-[#1B0E24] border border-white/25 p-2.5 space-y-1">
                        <div className="text-[9px] text-[#E8C14B]">LIVE DRAFT LOG</div>
                        <div className="max-h-[155px] overflow-y-auto space-y-1 pr-1">
                          {fantasyState.log.slice(0, 24).map((e) => (
                            <div
                              key={e.pickNumber}
                              className={`text-[7px] px-2 py-1 flex justify-between ${
                                e.isUser ? 'bg-[#14532D] text-[#A7F3D0]' : 'bg-black/35 text-white/80'
                              }`}
                            >
                              <span className="truncate">
                                #{e.pickNumber} {e.teamShort.toUpperCase()}: {e.position} {e.playerName}
                              </span>
                              <span className="shrink-0 ml-1">{e.rating.toFixed(1)}★</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
