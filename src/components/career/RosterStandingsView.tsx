import React, { useEffect, useMemo, useState } from 'react';
import { CareerSave, CfpBracketSize, PlayerAttributes, Position, Teammate } from '../../types/career';
import { formatDivisionTitle, getTeamByIdForEra, isKnownTeamId } from '../../data/teams';
import {
  applyCoachTeamPracticeSession,
  calcNextLevelXp,
  calculateStarRating,
  COACH_PRACTICE_SESSIONS,
  computeDepthChart,
  getDefaultFrontOffice,
  getEligibleNonConfOpponents,
  getMoraleInfo,
  getNflConferenceSeeds,
  getSkillLabel,
  getTeamRank,
  MAX_WEEKLY_TRAINING_REPS,
  negotiateNonConfGame,
  NonConfContractType,
  POSITION_RATING_CAPS,
  setCollegeCfpPlayoffTeams,
  sortCollegeTop25Rows,
  sortStandingsRows,
} from '../../engine/careerEngine';
import {
  evaluateEarnedBadgeIds,
  getCatalogBadgesForPosition,
  MAX_EQUIPPED_BADGES,
} from '../../engine/badges';
import {
  BridgeConfigPayload,
  prepareRetroBowlPracticeDrill,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { PixelPortrait } from '../shared/PixelPortrait';
import { TeamLogo } from '../shared/TeamLogo';
import { MoraleFace, PixelStars, TrackBar, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface RosterStandingsViewProps {
  save: CareerSave;
  initialView?: 'ROSTER' | 'LEAGUE' | 'SCHEDULE' | 'PLAYOFFS' | 'NON_CONF';
  initialRosterSubTab?: 'ROSTER' | 'DEPTH_CHART' | 'PLAYER_DRILLS';
  onUpdateSave?: (next: CareerSave) => void;
  onBack?: () => void;
}

const HUB_PRACTICE_DRILLS: Array<{
  sequence: 'ALL' | 'PASS' | 'RUSH' | 'KICK' | 'TWO_MIN';
  drillType: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  xpBase: number;
  condCost: number;
  gpaCost: number;
  btnBg: string;
}> = [
  {
    sequence: 'ALL',
    drillType: 3,
    title: 'FULL TUTORIAL',
    subtitle: 'PASSING + RUSHING/JUKE + KICKING ON LIVE TURF',
    xpBase: 75,
    condCost: 8,
    gpaCost: 0.06,
    btnBg: 'bg-[#E8C14B] text-black',
  },
  {
    sequence: 'PASS',
    drillType: 3,
    title: 'PASSING & BULLET',
    subtitle: 'LEAD RECEIVERS & AVOID MOVING RED DEFENDERS',
    xpBase: 45,
    condCost: 4,
    gpaCost: 0.04,
    btnBg: 'bg-[#4A325A] text-white',
  },
  {
    sequence: 'RUSH',
    drillType: 2,
    title: 'RUSHING & JUKE',
    subtitle: 'DODGE TACKLERS, STIFF-ARM & DIVE TO ENDZONE',
    xpBase: 45,
    condCost: 4,
    gpaCost: 0.04,
    btnBg: 'bg-[#39B44A] text-white',
  },
  {
    sequence: 'KICK',
    drillType: 1,
    title: 'KICKING & WIND',
    subtitle: 'CLASSIC RETRO BOWL ARROW & POWER METER',
    xpBase: 45,
    condCost: 3,
    gpaCost: 0.04,
    btnBg: 'bg-[#2E1A39] text-[#E8C14B]',
  },
  {
    sequence: 'TWO_MIN',
    drillType: 4,
    title: '2-MINUTE DRILL',
    subtitle: 'OWN 25 · Q4 2:00 · DOWN 17-21 · 1 TO · TD WINS +1 CLUTCH',
    xpBase: 65,
    condCost: 5,
    gpaCost: 0.04,
    btnBg: 'bg-[#B91C1C] text-white',
  },
];

type RosterCardItem = {
  kind: 'USER' | 'TEAMMATE';
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  position: Position;
  jersey: number;
  age: number;
  classLabel: string;
  rating: number;
  potential: number;
  condition: number;
  morale: number;
  gpa: number;
  xp: number;
  xpToNext: number;
  level: number;
  skinTone: string;
  hairColor: string;
  faceStyle: number;
  redshirt: boolean;
  reserve: boolean;
  benched: boolean;
  injuryWeeks: number;
  injuryType: string;
  attrs: PlayerAttributes;
  maxAttrs: PlayerAttributes;
  statsSummary: string;
  unlockedBadges: string[];
  equippedBadges: string[];
};

function getFallbackAttrs(tm: Teammate): { attrs: PlayerAttributes; max: PlayerAttributes } {
  if (tm.attributes && tm.maxAttributes) {
    return {
      attrs: {
        ...tm.attributes,
        footballIq: tm.attributes.footballIq ?? 5,
        clutch: tm.attributes.clutch ?? 5,
      },
      max: {
        ...tm.maxAttributes,
        footballIq: tm.maxAttributes.footballIq ?? 8,
        clutch: tm.maxAttributes.clutch ?? 8,
      },
    };
  }
  const caps = POSITION_RATING_CAPS[tm.position];
  const ratio = Math.max(0.35, Math.min(1, (Number(tm.rating) || 3) / 5));
  const potRatio = Math.max(ratio, Math.min(1, (Number(tm.potential) || 4) / 5));
  return {
    attrs: {
      skill: Math.max(2, Math.round(caps.skill * ratio)),
      speed: Math.max(2, Math.round(caps.speed * ratio)),
      strength: Math.max(2, Math.round(caps.strength * ratio)),
      stamina: Math.max(2, Math.round(caps.stamina * ratio)),
      footballIq: Math.max(2, Math.round(caps.footballIq * ratio)),
      clutch: Math.max(2, Math.round(caps.clutch * ratio)),
    },
    max: {
      skill: Math.max(3, Math.round(caps.skill * potRatio)),
      speed: Math.max(3, Math.round(caps.speed * potRatio)),
      strength: Math.max(3, Math.round(caps.strength * potRatio)),
      stamina: Math.max(3, Math.round(caps.stamina * potRatio)),
      footballIq: Math.max(3, Math.round(caps.footballIq * potRatio)),
      clutch: Math.max(3, Math.round(caps.clutch * potRatio)),
    },
  };
}

function getHeaderUnitColor(pos: Position): string {
  if (['QB', 'RB', 'WR', 'TE', 'OL'].includes(pos)) return '#5BC0EB';
  if (['DL', 'LB', 'DB', 'CB', 'S'].includes(pos)) return '#EF4444';
  return '#A16207';
}

function getPosFullName(pos: Position): string {
  const map: Record<Position, string> = {
    QB: 'QUARTERBACK',
    RB: 'RUNNING BACK',
    WR: 'WIDE RECEIVER',
    TE: 'TIGHT END',
    OL: 'OFFENSIVE LINE',
    DL: 'DEFENSIVE LINE',
    LB: 'LINEBACKER',
    DB: 'DEFENSIVE BACK',
    CB: 'CORNERBACK',
    S: 'SAFETY',
    K: 'KICKER',
    P: 'PUNTER',
    KR: 'KICK RETURNER',
    PR: 'PUNT RETURNER',
  };
  return map[pos] || pos;
}

export const RosterStandingsView: React.FC<RosterStandingsViewProps> = ({
  save,
  initialView = 'ROSTER',
  initialRosterSubTab = 'ROSTER',
  onUpdateSave,
  onBack,
}) => {
  const [viewMode, setViewMode] = useState<'ROSTER' | 'LEAGUE' | 'SCHEDULE' | 'PLAYOFFS' | 'NON_CONF'>(initialView);
  const [rosterSubTab, setRosterSubTab] = useState<'ROSTER' | 'DEPTH_CHART' | 'PLAYER_DRILLS'>(initialRosterSubTab);

  useEffect(() => {
    setViewMode(initialView);
    setSelectedCardId(null);
  }, [initialView]);

  useEffect(() => {
    setRosterSubTab(initialRosterSubTab);
  }, [initialRosterSubTab]);

  const [pageIdx, setPageIdx] = useState(0);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [standingsStatView, setStandingsStatView] = useState<'WLT' | 'PFPA'>('WLT');
  const [showRenameInput, setShowRenameInput] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [detailNotice, setDetailNotice] = useState<string | null>(null);
  const [drillBanner, setDrillBanner] = useState<string | null>(null);
  const [livePracticeSession, setLivePracticeSession] = useState<{
    drillType: 1 | 2 | 3 | 4;
    sequence: 'ALL' | 'PASS' | 'RUSH' | 'KICK' | 'TWO_MIN';
    snapshot: RetroBowlSaveSnapshot;
    config: BridgeConfigPayload;
    title: string;
    condCost: number;
    gpaCost: number;
  } | null>(null);

  const [standingsScope, setStandingsScope] = useState<'MY_DIV' | 'OTHER_DIVS' | 'TOP_25'>('MY_DIV');
  const [leagueTab, setLeagueTab] = useState<string>(() => {
    if (save.era === 'HIGH_SCHOOL') return 'HS';
    if (save.era === 'COLLEGE') return getTeamByIdForEra(save.teamId, 'COLLEGE').subdivision ?? 'FBS';
    return 'AFC';
  });
  const [leagueClassFilter, setLeagueClassFilter] = useState<string>('ALL');
  const [selectedDivisionGroup, setSelectedDivisionGroup] = useState<string>('');
  const [leagueSearchQuery, setLeagueSearchQuery] = useState<string>('');

  const [nonConfWeek, setNonConfWeek] = useState<number>(() => {
    const firstOpen = (save.schedule || []).find((g) => g.week <= 3 && !g.played);
    return firstOpen?.week ?? 1;
  });
  const [nonConfSearch, setNonConfSearch] = useState<string>('');
  const [nonConfFilter, setNonConfFilter] = useState<'ALL' | 'POWER' | 'RIVAL' | 'PAYOUT'>('ALL');
  const [selectedNonConfOppId, setSelectedNonConfOppId] = useState<string | null>(null);
  const [nonConfContract, setNonConfContract] = useState<NonConfContractType>('AWAY');
  const [nonConfMsg, setNonConfMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const eligibleNonConfOpps = useMemo(() => {
    if (save.era !== 'HIGH_SCHOOL' && save.era !== 'COLLEGE') return [];
    return getEligibleNonConfOpponents(save);
  }, [save]);

  const filteredNonConfOpps = useMemo(() => {
    const q = nonConfSearch.trim().toLowerCase();
    return eligibleNonConfOpps
      .filter((o) => {
        if (nonConfFilter === 'POWER' && o.ovr < 78) return false;
        if (nonConfFilter === 'RIVAL' && o.rivalryBoost < 5) return false;
        if (nonConfFilter === 'PAYOUT' && o.payoutByContract.AWAY <= 0) return false;
        if (q) {
          return (
            o.team.name.toLowerCase().includes(q) ||
            o.team.shortName.toLowerCase().includes(q) ||
            o.team.conference.toLowerCase().includes(q) ||
            (o.team.state || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .slice(0, 36);
  }, [eligibleNonConfOpps, nonConfSearch, nonConfFilter]);

  const myTeam = getTeamByIdForEra(save.teamId, save.era, save.selectedState);
  const activeUni = myTeam.uniforms[save.uniformChoice];

  const top25Rows = useMemo(() => {
    if (save.era === 'NFL') return [];
    const eraRows = Object.values(save.standings).filter(
      (r) => save.era === 'RETIRED' || (isKnownTeamId(r.teamId) && getTeamByIdForEra(r.teamId, save.era, save.selectedState).era === save.era)
    );
    const hsSameStateCount =
      save.era === 'HIGH_SCHOOL' && save.selectedState
        ? eraRows.filter((r) => getTeamByIdForEra(r.teamId, 'HIGH_SCHOOL', save.selectedState).state === save.selectedState).length
        : 0;
    const rows = eraRows.filter((r) => {
      if (save.era === 'COLLEGE') {
        const mySub = myTeam.subdivision ?? 'FBS';
        const sub = getTeamByIdForEra(r.teamId, 'COLLEGE').subdivision ?? 'FBS';
        if (leagueTab === 'FBS' || leagueTab === 'FCS' || leagueTab === 'D2') {
          return sub === leagueTab;
        }
        return sub === mySub;
      }
      if (save.era === 'HIGH_SCHOOL' && hsSameStateCount >= 8 && save.selectedState) {
        return getTeamByIdForEra(r.teamId, 'HIGH_SCHOOL', save.selectedState).state === save.selectedState;
      }
      return true;
    });
    return save.era === 'COLLEGE'
      ? sortCollegeTop25Rows(rows, save.standings).slice(0, 25)
      : sortStandingsRows(rows).slice(0, 25);
  }, [save.standings, save.era, save.selectedState, leagueTab, myTeam.subdivision]);

  const nflPlayoffPicture = useMemo(() => {
    if (save.era !== 'NFL') return [];
    return (['AFC', 'NFC'] as const).map((conf) => {
      const seeds1to7 = getNflConferenceSeeds(save.standings, conf);
      const seedIds = new Set(seeds1to7.map((t) => t.id));
      const confRowsAll = sortStandingsRows(
        Object.values(save.standings).filter((r) => getTeamByIdForEra(r.teamId, 'NFL').conference === conf)
      );
      const inTheHunt = confRowsAll.filter((r) => !seedIds.has(r.teamId));
      return {
        conf,
        divLeaders: seeds1to7.slice(0, 4).map((t, i) => ({
          seed: i + 1,
          team: t,
          row: save.standings[t.id] ?? { teamId: t.id, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 },
        })),
        wildCards: seeds1to7.slice(4, 7).map((t, i) => ({
          seed: i + 5,
          team: t,
          row: save.standings[t.id] ?? { teamId: t.id, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 },
        })),
        inTheHunt: inTheHunt.map((r, i) => ({
          seed: i + 8,
          team: getTeamByIdForEra(r.teamId, 'NFL'),
          row: r,
        })),
      };
    });
  }, [save.standings, save.era]);

  const userPotential = useMemo(
    () => calculateStarRating(save.player.maxAttributes, save.player.position),
    [save.player.maxAttributes, save.player.position]
  );

  // Unified roster cards array (user first + all teammates)
  const allCards: RosterCardItem[] = useMemo(() => {
    const userCls =
      save.era === 'NFL'
        ? `Y${save.eraYear}`
        : save.eraYear === 1
          ? 'Fr'
          : save.eraYear === 2
            ? 'So'
            : save.eraYear === 3
              ? 'Ju'
              : 'Sr';
    const userTotalYds =
      (Number(save.seasonStats.passYards) || 0) +
      (Number(save.seasonStats.rushYards) || 0) +
      (Number(save.seasonStats.recYards) || 0);
    const userTotalTDs =
      (Number(save.seasonStats.passTD) || 0) +
      (Number(save.seasonStats.rushTD) || 0) +
      (Number(save.seasonStats.recTD) || 0);

    const userUnlocked =
      Array.isArray(save.player.unlockedBadges) && save.player.unlockedBadges.length > 0
        ? save.player.unlockedBadges
        : evaluateEarnedBadgeIds(
            save.player.position,
            save.player.level,
            save.player.attributes as unknown as Record<string, number>,
            save.careerStats
          );
    const userEquipped = Array.isArray(save.player.equippedBadges)
      ? save.player.equippedBadges.filter((id) => userUnlocked.includes(id)).slice(0, MAX_EQUIPPED_BADGES)
      : userUnlocked.slice(0, MAX_EQUIPPED_BADGES);

    const userCard: RosterCardItem = {
      kind: 'USER',
      id: '__USER__',
      firstName: save.player.firstName,
      lastName: save.player.lastName,
      fullName: `${save.player.firstName} ${save.player.lastName}`,
      position: save.player.position,
      jersey: save.player.jersey,
      age: save.player.age,
      classLabel: userCls,
      rating: Number(save.player.starRating) || 3,
      potential: userPotential,
      condition: Number.isFinite(Number(save.player.condition)) ? Math.round(Number(save.player.condition)) : 90,
      morale: Number.isFinite(Number(save.player.morale)) ? Math.round(Number(save.player.morale)) : 80,
      gpa: Number(save.player.relationships.gpa) || 3.0,
      xp: Number(save.player.xp) || 0,
      xpToNext: Number(save.player.xpToNext) || 100,
      level: Number(save.player.level) || 1,
      skinTone: save.player.skinTone,
      hairColor: save.player.hairColor,
      faceStyle: save.player.faceStyle,
      redshirt: false,
      reserve: false,
      benched: (save.coachTrustGrade ?? 78) < 28 && (Number(save.player.injuryWeeks) || 0) === 0,
      injuryWeeks: Math.max(0, Math.round(Number(save.player.injuryWeeks) || 0)),
      injuryType: save.player.injuryType || '',
      attrs: save.player.attributes,
      maxAttrs: save.player.maxAttributes,
      statsSummary: `${userTotalYds} YDS · ${userTotalTDs} TD · ${Math.round(save.seasonStats.tackles)} TCK`,
      unlockedBadges: userUnlocked,
      equippedBadges: userEquipped,
    };

    const tmCards: RosterCardItem[] = save.roster.map((tm, i) => {
      const { attrs, max } = getFallbackAttrs(tm);
      const parts = tm.name.trim().split(/\s+/);
      const computedRating = tm.attributes
        ? calculateStarRating(attrs, tm.position)
        : Number(tm.rating) || 3;
      const computedPot = tm.maxAttributes
        ? calculateStarRating(max, tm.position)
        : Number(tm.potential) || 4;
      const defaultCls = (['Fr', 'So', 'Ju', 'Sr'] as const)[(tm.age + i) % 4];
      const tmLevel = Math.max(1, Math.round(computedRating));
      const tmUnlocked =
        Array.isArray(tm.unlockedBadges) && tm.unlockedBadges.length > 0
          ? tm.unlockedBadges
          : evaluateEarnedBadgeIds(tm.position, tmLevel, attrs as unknown as Record<string, number>);
      const tmEquipped = Array.isArray(tm.equippedBadges)
        ? tm.equippedBadges.filter((id) => tmUnlocked.includes(id)).slice(0, MAX_EQUIPPED_BADGES)
        : tmUnlocked.slice(0, MAX_EQUIPPED_BADGES);
      return {
        kind: 'TEAMMATE',
        id: tm.id,
        firstName: parts[0] || tm.name,
        lastName: parts.slice(1).join(' ') || parts[0] || tm.name,
        fullName: tm.name,
        position: tm.position,
        jersey: tm.jersey,
        age: tm.age,
        classLabel: save.era === 'NFL' ? `Y${Math.max(1, tm.age - 20)}` : tm.classYear || defaultCls,
        rating: computedRating,
        potential: computedPot,
        condition: Number.isFinite(Number(tm.condition)) ? Math.round(Number(tm.condition)) : 85,
        morale: Number.isFinite(Number(tm.morale)) ? Math.round(Number(tm.morale)) : 75,
        gpa: Number(tm.gpa) || 2.8,
        xp: 30 + (tm.age % 5) * 15,
        xpToNext: 100,
        level: tmLevel,
        skinTone: tm.skinTone,
        hairColor: tm.hairColor,
        faceStyle: tm.faceStyle ?? tm.faceId ?? (i % 8),
        redshirt: Boolean(tm.redshirt),
        reserve: Boolean(tm.reserve),
        benched: Boolean(tm.benched),
        injuryWeeks: Math.max(0, Math.round(Number(tm.injuryWeeks) || 0)),
        injuryType: tm.injuryType || '',
        attrs,
        maxAttrs: max,
        statsSummary: `${Number(tm.stats?.yards) || 0} YDS · ${Number(tm.stats?.tds) || 0} TD · ${Number(tm.stats?.tackles) || 0} TCK`,
        unlockedBadges: tmUnlocked,
        equippedBadges: tmEquipped,
      };
    });

    return save.careerMode === 'COACH' ? tmCards : [userCard, ...tmCards];
  }, [save, userPotential]);

  const depthChart = useMemo(() => computeDepthChart(save), [save]);
  const stringByPlayerId = useMemo(() => {
    const map = new Map<string, { stringNum: 1 | 2 | 3; autoPromoted: boolean }>();
    for (const grp of depthChart.groups) {
      for (const c of grp.candidates) {
        map.set(c.id, { stringNum: c.stringNum, autoPromoted: c.autoPromoted });
      }
    }
    return map;
  }, [depthChart]);

  const fo = useMemo(
    () =>
      save.frontOffice
        ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
        : getDefaultFrontOffice(save.era),
    [save.frontOffice, save.era]
  );

  const injuredList = useMemo(
    () => allCards.filter((c) => c.injuryWeeks > 0),
    [allCards]
  );

  const cardsPerPage = 10;
  const totalPages = Math.max(1, Math.ceil(allCards.length / cardsPerPage));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const pageCards = allCards.slice(safePage * cardsPerPage, (safePage + 1) * cardsPerPage);
  const activeCount = allCards.filter((c) => !c.benched && !c.reserve && c.injuryWeeks === 0).length;
  const rosterCap = save.rosterLimit ?? (save.era === 'NFL' ? 12 : 30);

  const selectedIndex = selectedCardId ? allCards.findIndex((c) => c.id === selectedCardId) : -1;
  const selectedCard = selectedIndex >= 0 ? allCards[selectedIndex] : null;

  const updateTeammateField = (tmId: string, updater: (tm: Teammate) => Teammate) => {
    if (!onUpdateSave) return;
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.roster = next.roster.map((t) => (t.id === tmId ? updater(t) : t));
    if (next.careerMode !== 'COACH') {
      next.depthChartString = computeDepthChart(next).userString;
    }
    onUpdateSave(next);
  };

  const handleCutSelected = () => {
    if (!selectedCard || selectedCard.kind === 'USER' || !onUpdateSave) return;
    retroAudio.play('click');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.roster = next.roster.filter((t) => t.id !== selectedCard.id);
    onUpdateSave(next);
    setSelectedCardId(null);
  };

  const handleMeetingSelected = () => {
    if (!selectedCard || !onUpdateSave) return;
    retroAudio.play('success');
    if (selectedCard.kind === 'USER') {
      const next: CareerSave = JSON.parse(JSON.stringify(save));
      next.player.morale = Math.min(100, (next.player.morale || 70) + 12);
      onUpdateSave(next);
    } else {
      updateTeammateField(selectedCard.id, (tm) => ({
        ...tm,
        morale: Math.min(100, (tm.morale || 70) + 12),
      }));
    }
    setDetailNotice('TEAM MEETING BOOSTED MORALE +12%!');
  };

  const handleSaveRename = () => {
    if (!selectedCard || !onUpdateSave) return;
    const clean = renameDraft.trim();
    if (!clean) {
      setShowRenameInput(false);
      return;
    }
    if (selectedCard.kind === 'USER') {
      const parts = clean.split(/\s+/);
      const next: CareerSave = JSON.parse(JSON.stringify(save));
      next.player.firstName = parts[0] || next.player.firstName;
      next.player.lastName = parts.slice(1).join(' ') || next.player.lastName;
      onUpdateSave(next);
    } else {
      updateTeammateField(selectedCard.id, (tm) => ({ ...tm, name: clean }));
    }
    setShowRenameInput(false);
  };

  const handleToggleBadge = (badgeId: string) => {
    if (!selectedCard || !onUpdateSave) return;
    if (!selectedCard.unlockedBadges.includes(badgeId)) return;
    const cur = [...selectedCard.equippedBadges];
    const exists = cur.includes(badgeId);
    let nextEq: string[];
    if (exists) {
      nextEq = cur.filter((id) => id !== badgeId);
    } else if (cur.length < MAX_EQUIPPED_BADGES) {
      nextEq = [...cur, badgeId];
    } else {
      retroAudio.play('error');
      setDetailNotice(`MAX ${MAX_EQUIPPED_BADGES} EQUIPPED BADGES — UNEQUIP ONE FIRST!`);
      return;
    }
    retroAudio.play('click');
    if (selectedCard.kind === 'USER') {
      const next: CareerSave = JSON.parse(JSON.stringify(save));
      next.player.unlockedBadges = selectedCard.unlockedBadges;
      next.player.equippedBadges = nextEq;
      onUpdateSave(next);
    } else {
      updateTeammateField(selectedCard.id, (tm) => ({
        ...tm,
        unlockedBadges: selectedCard.unlockedBadges,
        equippedBadges: nextEq,
      }));
    }
    setDetailNotice(exists ? `UNEQUIPPED BADGE` : `EQUIPPED BADGE (${nextEq.length}/${MAX_EQUIPPED_BADGES})`);
  };

  const myDivisionGroupKey = useMemo(() => {
    if (save.era === 'NFL') return formatDivisionTitle(myTeam.conference, myTeam.division);
    if (save.era === 'HIGH_SCHOOL') {
      return `${myTeam.conference.toUpperCase()} · ${myTeam.division.toUpperCase()}`;
    }
    return myTeam.conference.toUpperCase();
  }, [save.era, myTeam.conference, myTeam.division]);

  const leagueClassOptions = useMemo(() => {
    if (save.era !== 'HIGH_SCHOOL') return ['ALL'];
    const divs = new Set<string>();
    Object.keys(save.standings).forEach((id) => {
      const t = getTeamByIdForEra(id, 'HIGH_SCHOOL', save.selectedState);
      if (!save.selectedState || t.state === save.selectedState) {
        if (t.division) divs.add(t.division);
      }
    });
    return ['ALL', ...Array.from(divs)];
  }, [save.standings, save.era, save.selectedState]);

  // All grouped standings in current era/filter (used for MY_DIV exact match or clean 1-group switcher)
  const groupedStandings = useMemo(() => {
    const q = leagueSearchQuery.trim().toLowerCase();
    const eraRows = Object.values(save.standings).filter(
      (r) => save.era === 'RETIRED' || (isKnownTeamId(r.teamId) && getTeamByIdForEra(r.teamId, save.era, save.selectedState).era === save.era)
    );
    const hsSameStateCount =
      save.era === 'HIGH_SCHOOL' && save.selectedState
        ? eraRows.filter((r) => getTeamByIdForEra(r.teamId, 'HIGH_SCHOOL', save.selectedState).state === save.selectedState).length
        : 0;
    const rows = eraRows.filter((r) => {
      const t = getTeamByIdForEra(r.teamId, save.era, save.selectedState);
      if (save.era === 'NFL') {
        if (standingsScope === 'OTHER_DIVS' && (leagueTab === 'AFC' || leagueTab === 'NFC')) {
          if (t.conference.toUpperCase() !== leagueTab) return false;
        }
      } else if (save.era === 'COLLEGE') {
        if (leagueTab === 'FBS' || leagueTab === 'FCS' || leagueTab === 'D2') {
          if ((t.subdivision ?? 'FBS') !== leagueTab) return false;
        }
      } else if (save.era === 'HIGH_SCHOOL') {
        if (hsSameStateCount >= 8 && save.selectedState && t.state !== save.selectedState) return false;
        if (standingsScope === 'OTHER_DIVS' && leagueClassFilter !== 'ALL' && t.division !== leagueClassFilter) {
          return false;
        }
      }
      if (q) {
        return (
          t.name.toLowerCase().includes(q) ||
          t.city.toLowerCase().includes(q) ||
          t.division.toLowerCase().includes(q) ||
          t.conference.toLowerCase().includes(q)
        );
      }
      return true;
    });
    const groups = new Map<string, typeof rows>();
    rows.forEach((r) => {
      const t = getTeamByIdForEra(r.teamId, save.era, save.selectedState);
      const key =
        save.era === 'NFL'
          ? formatDivisionTitle(t.conference, t.division)
          : save.era === 'HIGH_SCHOOL'
            ? `${t.conference.toUpperCase()} · ${t.division.toUpperCase()}`
            : t.conference.toUpperCase();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(r);
    });
    const divOrder = ['EAST', 'WEST', 'NORTH', 'SOUTH'];
    return Array.from(groups.entries())
      .sort(([a], [b]) => {
        if (a === myDivisionGroupKey) return -1;
        if (b === myDivisionGroupKey) return 1;
        if (save.era === 'NFL') {
          const ia = divOrder.findIndex((d) => a.endsWith(d));
          const ib = divOrder.findIndex((d) => b.endsWith(d));
          if (ia !== -1 && ib !== -1) return ia - ib;
        }
        return a.localeCompare(b);
      })
      .map(([groupName, groupRows]) => ({
        groupName,
        rows: sortStandingsRows(groupRows),
      }));
  }, [save.standings, save.era, save.selectedState, leagueTab, leagueClassFilter, leagueSearchQuery, standingsScope, myDivisionGroupKey]);

  const activeOtherGroup = useMemo(() => {
    if (groupedStandings.length === 0) return null;
    if (selectedDivisionGroup) {
      const exact = groupedStandings.find((g) => g.groupName === selectedDivisionGroup);
      if (exact) return exact;
    }
    return groupedStandings.find((g) => g.groupName !== myDivisionGroupKey) ?? groupedStandings[0];
  }, [groupedStandings, selectedDivisionGroup, myDivisionGroupKey]);

  const myDivisionGroup = useMemo(() => {
    const found = groupedStandings.find((g) => g.groupName === myDivisionGroupKey);
    if (found) return found;
    return groupedStandings[0] ?? null;
  }, [groupedStandings, myDivisionGroupKey]);

  // PLAYER DETAIL SCREEN (Matches exact "RB - AIDEN FLORA" Screenshot!)
  if (viewMode === 'ROSTER' && selectedCard) {
    const attrKeys: Array<{ key: keyof PlayerAttributes; label: string }> = [
      { key: 'skill', label: getSkillLabel(selectedCard.position).toUpperCase() },
      { key: 'strength', label: 'STRENGTH' },
      { key: 'speed', label: 'SPEED' },
      { key: 'stamina', label: 'STAMINA' },
    ];
    const condLabel =
      selectedCard.condition >= 85 ? 'PERFECT' : selectedCard.condition >= 60 ? 'GOOD' : 'TIRED';
    const moraleMeta = getMoraleInfo(selectedCard.morale);

    return (
      <div className="flex-1 w-full p-4 sm:p-6 flex flex-col justify-between max-w-[1040px] mx-auto select-none">
        {/* Top Banner: POS - FULL NAME + Pencil */}
        <div className="flex items-center justify-between gap-3">
          {selectedCard.kind === 'USER' ? (
            <span className="px-2.5 py-1 bg-[#E8C14B] text-black border-2 border-black text-[8px]">
              YOU
            </span>
          ) : (
            <span className="w-8" />
          )}

          <div className="flex items-center gap-3 text-center">
            {showRenameInput ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={24}
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  className="bg-[#2E1A39] border-2 border-white px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={handleSaveRename}
                  className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1 text-[8px]"
                >
                  OK
                </button>
              </div>
            ) : (
              <>
                <h1 className="text-sm sm:text-xl text-white rb-shadow">
                  {selectedCard.position} - {selectedCard.fullName.toUpperCase()}
                </h1>
                {onUpdateSave && (
                  <button
                    type="button"
                    onClick={() => {
                      setRenameDraft(selectedCard.fullName);
                      setShowRenameInput(true);
                    }}
                    className="text-xs text-[#E8C14B] cursor-pointer"
                    title="Edit Name"
                  >
                    ✎
                  </button>
                )}
              </>
            )}
          </div>

          <span className="text-[9px] text-white/80">#{selectedCard.jersey}</span>
        </div>

        {detailNotice && (
          <div className="my-2 border-2 border-[#4ADE80] bg-[#2E1A39] px-3 py-1.5 text-center text-[8px] text-[#4ADE80]">
            {detailNotice}
          </div>
        )}

        {/* Center 2-Box Layout flanked by < and > arrows */}
        <div className="flex items-center gap-2 sm:gap-4 my-auto py-4">
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setDetailNotice(null);
              const prevIdx = (selectedIndex - 1 + allCards.length) % allCards.length;
              setSelectedCardId(allCards[prevIdx].id);
            }}
            className="rb-pixel-btn bg-[#2E1A39] text-white px-2.5 py-6 text-sm shrink-0"
          >
            ◀
          </button>

          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {/* Left WireBox: Bio + Redshirt/Reserve + XP Level */}
            <WireBox
              title={getPosFullName(selectedCard.position)}
              className="flex flex-col justify-between gap-4"
            >
              <div className="space-y-2 text-[9px] sm:text-[10px]">
                <div className="flex justify-between">
                  <span className="text-white/80">YEAR:</span>
                  <span>
                    {save.era === 'NFL'
                      ? `PRO AGE ${selectedCard.age}`
                      : selectedCard.classLabel === 'Fr'
                        ? 'FRESHMAN'
                        : selectedCard.classLabel === 'So'
                          ? 'SOPHOMORE'
                          : selectedCard.classLabel === 'Ju'
                            ? 'JUNIOR'
                            : 'SENIOR'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white/80">MORALE:</span>
                  <span className="inline-flex items-center gap-2">
                    <span>{moraleMeta.label.toUpperCase()}</span>
                    <MoraleFace morale={selectedCard.morale} size={18} />
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/80">CONDITION:</span>
                  <span className={selectedCard.condition < 45 ? 'text-[#EF4444]' : undefined}>
                    {selectedCard.condition}% ({condLabel})
                  </span>
                </div>
                {selectedCard.injuryWeeks > 0 && (
                  <div className="border-2 border-[#EF4444] bg-[#7F1D1D] px-2 py-1 text-[8px] text-white flex items-center justify-between gap-2">
                    <span>INJ: {selectedCard.injuryType.toUpperCase() || 'INJURED'}</span>
                    <span className="text-[#E8C14B]">{selectedCard.injuryWeeks} WK OUT</span>
                  </div>
                )}
                {save.careerMode !== 'COACH' && save.era !== 'NFL' && (
                  <div className="flex justify-between">
                    <span className="text-white/80">GPA:</span>
                    <span>{selectedCard.gpa.toFixed(1)}</span>
                  </div>
                )}
                {selectedCard.kind === 'TEAMMATE' && (() => {
                  const duoList = Array.isArray(save.duoChemistry)
                    ? save.duoChemistry
                    : Object.values(save.duoChemistry ?? {});
                  const duo = duoList.find(
                    (d) => d.teammateId === selectedCard.id || d.teammateName === selectedCard.fullName
                  );
                  return (
                    <>
                      {duo && (
                        <div className="flex justify-between">
                          <span className="text-white/80">DUO CHEM:</span>
                          <span
                            className={
                              duo.tier === 'UNSTOPPABLE'
                                ? 'text-[#4ADE80]'
                                : duo.tier === 'SYNCED'
                                  ? 'text-[#38BDF8]'
                                  : duo.tier === 'WARM'
                                    ? 'text-[#E8C14B]'
                                    : 'text-[#EF4444]'
                            }
                          >
                            {duo.tier} ({duo.score}%)
                          </span>
                        </div>
                      )}
                      {selectedCard.morale <= 38 && (
                        <div className="border border-[#EF4444] bg-[#7F1D1D] px-2 py-1 text-[7px] text-[#FCA5A5]">
                          {save.era === 'NFL'
                            ? 'LOW MORALE: TRADE REQUEST RISK — TARGET ON RED ROUTE!'
                            : 'LOW MORALE: TRANSFER PORTAL RISK — FEED ON RED ROUTE!'}
                        </div>
                      )}
                    </>
                  );
                })()}
                <div className="flex justify-between items-center">
                  <span className="text-white/80">RATING:</span>
                  <PixelStars rating={selectedCard.rating} />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white/80">POTENTIAL:</span>
                  <PixelStars rating={selectedCard.potential} color="#38BDF8" />
                </div>

                {selectedCard.kind === 'TEAMMATE' && (
                  <div className="pt-2 space-y-2 max-w-[210px]">
                    <button
                      type="button"
                      onClick={() =>
                        updateTeammateField(selectedCard.id, (tm) => ({
                          ...tm,
                          redshirt: !tm.redshirt,
                        }))
                      }
                      className={`w-full py-1.5 border-2 text-[8px] cursor-pointer ${
                        selectedCard.redshirt
                          ? 'bg-[#E8C14B] text-black border-white'
                          : 'bg-transparent text-white/75 border-white/60'
                      }`}
                    >
                      {selectedCard.redshirt ? 'REDSHIRTED' : 'NO REDSHIRT'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateTeammateField(selectedCard.id, (tm) => ({
                          ...tm,
                          reserve: !tm.reserve,
                        }))
                      }
                      className={`w-full py-1.5 border-2 text-[8px] cursor-pointer ${
                        selectedCard.reserve
                          ? 'bg-[#E8C14B] text-black border-white'
                          : 'bg-transparent text-white border-white'
                      }`}
                    >
                      {selectedCard.reserve ? 'ON RESERVE' : 'ACTIVE ROSTER'}
                    </button>
                  </div>
                )}
              </div>

              <WireBox title={`XP LEVEL ${selectedCard.level}`}>
                <TrackBar
                  value={Math.max(1, Math.round((selectedCard.xp / Math.max(1, selectedCard.xpToNext)) * 10))}
                  max={10}
                  cap={10}
                  heightClass="h-4"
                />
              </WireBox>
            </WireBox>

            {/* Right WireBox: ATTRIBUTES */}
            <WireBox title="ATTRIBUTES" className="flex flex-col justify-between gap-3">
              <div className="space-y-3.5">
                {attrKeys.map((row) => (
                  <div key={row.key} className="space-y-1.5">
                    <div className="flex justify-between text-[9px]">
                      <span>{row.label}</span>
                      <span className="text-[#E8C14B]">
                        {selectedCard.attrs[row.key]}/{selectedCard.maxAttrs[row.key]}
                      </span>
                    </div>
                    <TrackBar
                      value={selectedCard.attrs[row.key]}
                      cap={selectedCard.maxAttrs[row.key]}
                      max={10}
                      heightClass="h-5"
                    />
                  </div>
                ))}
              </div>
            </WireBox>
          </div>

          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setDetailNotice(null);
              const nextIdx = (selectedIndex + 1) % allCards.length;
              setSelectedCardId(allCards[nextIdx].id);
            }}
            className="rb-pixel-btn bg-[#2E1A39] text-white px-2.5 py-6 text-sm shrink-0"
          >
            ▶
          </button>
        </div>

        {/* Earnable / Equipable Badges Drawer */}
        <WireBox
          title={`BADGES (${selectedCard.equippedBadges.length}/${MAX_EQUIPPED_BADGES} EQUIPPED)`}
          className="mb-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {getCatalogBadgesForPosition(selectedCard.position).map((badge) => {
              const unlocked = selectedCard.unlockedBadges.includes(badge.id);
              const equipped = selectedCard.equippedBadges.includes(badge.id);
              const tierColors =
                badge.tier === 'HOF'
                  ? 'border-[#C084FC] text-[#C084FC]'
                  : badge.tier === 'GOLD'
                    ? 'border-[#E8C14B] text-[#E8C14B]'
                    : 'border-[#CBD5E1] text-[#CBD5E1]';
              return (
                <div
                  key={badge.id}
                  className={`p-2.5 border-2 flex flex-col justify-between gap-2 ${
                    equipped
                      ? 'bg-[#0C3E8F] border-[#4ADE80]'
                      : unlocked
                        ? 'bg-[#2E1A39] border-white/75'
                        : 'bg-[#2E1A39]/60 border-white/25 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[8px] text-white truncate">{badge.name}</div>
                      <div className="text-[7px] text-white/75 mt-0.5 leading-snug">
                        {badge.description}
                      </div>
                    </div>
                    <span className={`px-1.5 py-0.5 border text-[6px] shrink-0 ${tierColors}`}>
                      {badge.tier}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/15">
                    <span className="text-[6px] text-[#E8C14B]">
                      {unlocked ? 'UNLOCKED' : `LOCKED · ${badge.unlockHint}`}
                    </span>
                    {unlocked && onUpdateSave && (
                      <button
                        type="button"
                        onClick={() => handleToggleBadge(badge.id)}
                        className={`px-2 py-1 border text-[7px] cursor-pointer ${
                          equipped
                            ? 'bg-[#39B44A] border-white text-white'
                            : 'bg-[#2E1A39] border-[#E8C14B] text-[#E8C14B]'
                        }`}
                      >
                        {equipped ? 'EQUIPPED ✓' : 'EQUIP'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </WireBox>

        {/* Bottom 5 Action Buttons matching Screenshot */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
          <button
            type="button"
            onClick={() => {
              setSelectedCardId(null);
              setDetailNotice(null);
            }}
            className="rb-pixel-btn bg-[#2E1A39] text-white px-5 py-3 text-xs"
          >
            &lt;-
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {selectedCard.kind === 'TEAMMATE' && (
              <button
                type="button"
                onClick={() => {
                  updateTeammateField(selectedCard.id, (tm) => ({
                    ...tm,
                    benched: !tm.benched,
                  }));
                  setDetailNotice(selectedCard.benched ? 'RETURNED TO STARTER' : 'MOVED TO BENCH');
                }}
                className={`rb-pixel-btn px-5 py-3 text-[10px] ${
                  selectedCard.benched ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                }`}
              >
                {selectedCard.benched ? 'UNBENCH' : 'BENCH'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowStatsModal(true)}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-5 py-3 text-[10px]"
            >
              STATS
            </button>
            <button
              type="button"
              onClick={handleMeetingSelected}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-5 py-3 text-[10px]"
            >
              MEETING
            </button>
            {selectedCard.kind === 'TEAMMATE' && (
              <button
                type="button"
                onClick={handleCutSelected}
                className="rb-pixel-btn bg-[#C82323] text-white px-5 py-3 text-[10px]"
              >
                CUT
              </button>
            )}
          </div>
        </div>

        {showStatsModal && (() => {
          const isUser = selectedCard.kind === 'USER';
          const ss = save.seasonStats;
          const cs = save.careerStats;
          const pos = selectedCard.position;
          const playedGames = save.schedule.filter((g) => g.played);
          const lastPlayed = playedGames.length > 0 ? playedGames[playedGames.length - 1] : null;
          const seaGames = Math.max(isUser ? Number(ss.games) || playedGames.length : playedGames.length, 0);
          const carGames = isUser ? Math.max(Number(cs.games) || 0, seaGames) : seaGames;

          type StatPair = { label: string; game: string; season: string; career: string };
          let rows: StatPair[] = [];
          if (isUser) {
            const perGameDiv = Math.max(1, seaGames);
            if (pos === 'QB') {
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                {
                  label: 'COMP / ATT',
                  game: lastPlayed ? `${Math.round(ss.passComp / perGameDiv)}/${Math.round(ss.passAtt / perGameDiv)}` : '0/0',
                  season: `${Math.round(ss.passComp)}/${Math.round(ss.passAtt)}`,
                  career: `${Math.round(cs.passComp)}/${Math.round(cs.passAtt)}`,
                },
                {
                  label: 'PASS YDS',
                  game: lastPlayed ? String(Math.round(ss.passYards / perGameDiv)) : '0',
                  season: String(Math.round(ss.passYards)),
                  career: String(Math.round(cs.passYards)),
                },
                {
                  label: 'PASS TD',
                  game: lastPlayed ? String(Math.round(ss.passTD / perGameDiv)) : '0',
                  season: String(Math.round(ss.passTD)),
                  career: String(Math.round(cs.passTD)),
                },
                {
                  label: 'INT',
                  game: lastPlayed ? String(Math.round(ss.interceptions / perGameDiv)) : '0',
                  season: String(Math.round(ss.interceptions)),
                  career: String(Math.round(cs.interceptions)),
                },
                {
                  label: 'RUSH YDS',
                  game: lastPlayed ? String(Math.round(ss.rushYards / perGameDiv)) : '0',
                  season: String(Math.round(ss.rushYards)),
                  career: String(Math.round(cs.rushYards)),
                },
                {
                  label: 'LONGEST',
                  game: `${Math.round(ss.longestPlay)} YD`,
                  season: `${Math.round(ss.longestPlay)} YD`,
                  career: `${Math.round(cs.longestPlay)} YD`,
                },
              ];
            } else if (pos === 'RB' || pos === 'WR' || pos === 'TE' || pos === 'KR' || pos === 'PR') {
              const seaYds = Math.round((ss.rushYards || 0) + (ss.recYards || 0));
              const carYds = Math.round((cs.rushYards || 0) + (cs.recYards || 0));
              const seaTds = Math.round((ss.rushTD || 0) + (ss.recTD || 0));
              const carTds = Math.round((cs.rushTD || 0) + (cs.recTD || 0));
              const seaAtt = Math.round((ss.rushAtt || 0) + (ss.receptions || 0));
              const carAtt = Math.round((cs.rushAtt || 0) + (cs.receptions || 0));
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                {
                  label: pos === 'RB' ? 'TOUCHES' : 'RECEPTIONS',
                  game: lastPlayed ? String(Math.round(seaAtt / perGameDiv)) : '0',
                  season: String(seaAtt),
                  career: String(carAtt),
                },
                {
                  label: 'SCRIMMAGE YDS',
                  game: lastPlayed ? String(Math.round(seaYds / perGameDiv)) : '0',
                  season: String(seaYds),
                  career: String(carYds),
                },
                {
                  label: 'TOUCHDOWNS',
                  game: lastPlayed ? String(Math.round(seaTds / perGameDiv)) : '0',
                  season: String(seaTds),
                  career: String(carTds),
                },
                {
                  label: 'FUMBLES',
                  game: lastPlayed ? String(Math.round((ss.fumbles || 0) / perGameDiv)) : '0',
                  season: String(Math.round(ss.fumbles || 0)),
                  career: String(Math.round(cs.fumbles || 0)),
                },
                {
                  label: 'LONGEST',
                  game: `${Math.round(ss.longestPlay)} YD`,
                  season: `${Math.round(ss.longestPlay)} YD`,
                  career: `${Math.round(cs.longestPlay)} YD`,
                },
              ];
            } else if (pos === 'K' || pos === 'P') {
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                {
                  label: 'FG MADE / ATT',
                  game: lastPlayed ? `${Math.round(ss.fgMade / perGameDiv)}/${Math.round(ss.fgAtt / perGameDiv)}` : '0/0',
                  season: `${Math.round(ss.fgMade)}/${Math.round(ss.fgAtt)}`,
                  career: `${Math.round(cs.fgMade)}/${Math.round(cs.fgAtt)}`,
                },
                {
                  label: 'FG LONG',
                  game: `${Math.round(ss.fgLong)} YD`,
                  season: `${Math.round(ss.fgLong)} YD`,
                  career: `${Math.round(cs.fgLong)} YD`,
                },
                {
                  label: 'PAT MADE / ATT',
                  game: lastPlayed ? `${Math.round(ss.xpMade / perGameDiv)}/${Math.round(ss.xpAtt / perGameDiv)}` : '0/0',
                  season: `${Math.round(ss.xpMade)}/${Math.round(ss.xpAtt)}`,
                  career: `${Math.round(cs.xpMade)}/${Math.round(cs.xpAtt)}`,
                },
                {
                  label: 'PUNTS / IN 20',
                  game: lastPlayed ? `${Math.round((ss.punts || 0) / perGameDiv)}/${Math.round((ss.puntIn20 || 0) / perGameDiv)}` : '0/0',
                  season: `${Math.round(ss.punts || 0)}/${Math.round(ss.puntIn20 || 0)}`,
                  career: `${Math.round(cs.punts || 0)}/${Math.round(cs.puntIn20 || 0)}`,
                },
              ];
            } else {
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                {
                  label: pos === 'OL' ? 'BLOCKS' : 'TACKLES',
                  game: lastPlayed ? String(Math.round((pos === 'OL' ? ss.blocks : ss.tackles) / perGameDiv)) : '0',
                  season: String(Math.round(pos === 'OL' ? ss.blocks : ss.tackles)),
                  career: String(Math.round(pos === 'OL' ? cs.blocks : cs.tackles)),
                },
                {
                  label: pos === 'OL' ? 'PANCAKES' : 'SACKS',
                  game: lastPlayed ? String(Math.round((pos === 'OL' ? ss.pancakes : ss.sacks) / perGameDiv)) : '0',
                  season: String(Math.round(pos === 'OL' ? ss.pancakes : ss.sacks)),
                  career: String(Math.round(pos === 'OL' ? cs.pancakes : cs.sacks)),
                },
                {
                  label: pos === 'OL' ? 'SACKS ALLOWED' : 'TFL',
                  game: lastPlayed ? String(Math.round((pos === 'OL' ? ss.sacksAllowed : ss.tfl) / perGameDiv)) : '0',
                  season: String(Math.round(pos === 'OL' ? ss.sacksAllowed : ss.tfl)),
                  career: String(Math.round(pos === 'OL' ? cs.sacksAllowed : cs.tfl)),
                },
                {
                  label: 'DEF INT',
                  game: lastPlayed ? String(Math.round(ss.defInt / perGameDiv)) : '0',
                  season: String(Math.round(ss.defInt)),
                  career: String(Math.round(cs.defInt)),
                },
              ];
            }
          } else {
            const tm = save.roster.find((t) => t.id === selectedCard.id);
            const y = Number(tm?.stats?.yards) || 0;
            const tds = Number(tm?.stats?.tds) || 0;
            const tck = Number(tm?.stats?.tackles) || 0;
            const div = Math.max(1, seaGames);
            const gY = lastPlayed ? Math.round(y / div) : 0;
            const gTd = lastPlayed ? Math.round(tds / div) : 0;
            const gTck = lastPlayed ? Math.round(tck / div) : 0;
            if (pos === 'QB') {
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                { label: 'PASS YARDS', game: String(gY), season: String(y), career: String(y) },
                { label: 'PASS TD', game: String(gTd), season: String(tds), career: String(tds) },
                { label: 'RATING / COMP%', game: '64%', season: '65%', career: '65%' },
              ];
            } else if (pos === 'RB' || pos === 'WR' || pos === 'TE' || pos === 'KR' || pos === 'PR') {
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                { label: 'SCRIMMAGE YDS', game: String(gY), season: String(y), career: String(y) },
                { label: 'TOUCHDOWNS', game: String(gTd), season: String(tds), career: String(tds) },
                { label: 'YDS / GAME', game: String(gY), season: String(Math.round(y / div)), career: String(Math.round(y / div)) },
              ];
            } else if (pos === 'OL') {
              const blks = Math.max(tck, Math.round(seaGames * 6));
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                { label: 'KEY BLOCKS', game: lastPlayed ? String(Math.round(blks / div)) : '0', season: String(blks), career: String(blks) },
                { label: 'PANCAKES', game: lastPlayed ? '1' : '0', season: String(Math.round(blks * 0.25)), career: String(Math.round(blks * 0.25)) },
                { label: 'SACKS ALLOWED', game: '0', season: String(Math.max(0, Math.floor(seaGames * 0.2))), career: String(Math.max(0, Math.floor(seaGames * 0.2))) },
              ];
            } else if (pos === 'K' || pos === 'P') {
              const fgMade = Math.max(tds, Math.floor(y / 38));
              const fgAtt = Math.max(fgMade, Math.round(fgMade * 1.15));
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                { label: 'FG MADE / ATT', game: lastPlayed ? '1/1' : '0/0', season: `${fgMade}/${fgAtt}`, career: `${fgMade}/${fgAtt}` },
                { label: 'FG LONG', game: seaGames > 0 ? '48 YD' : '0 YD', season: seaGames > 0 ? '51 YD' : '0 YD', career: seaGames > 0 ? '51 YD' : '0 YD' },
                { label: 'SPECIAL TEAMS YDS', game: String(gY), season: String(y), career: String(y) },
              ];
            } else {
              const sck = Math.floor(tck * 0.14);
              const ints = Math.floor(tds);
              rows = [
                { label: 'GAMES', game: lastPlayed ? '1' : '0', season: String(seaGames), career: String(carGames) },
                { label: 'TACKLES', game: String(gTck), season: String(tck), career: String(tck) },
                { label: 'SACKS', game: lastPlayed ? String(Math.round(sck / div)) : '0', season: String(sck), career: String(sck) },
                { label: 'DEF INT', game: lastPlayed ? String(Math.round(ints / div)) : '0', season: String(ints), career: String(ints) },
              ];
            }
          }

          const trophies = save.trophies ?? [];
          const ringsCount = isUser
            ? trophies.filter((tr) => /CHAMP|BOWL|NATIONAL|STATE/i.test(tr)).length
            : 0;
          const mvpCount = isUser ? Math.max(Number(cs.mvpAwards) || 0, trophies.filter((tr) => /MVP/i.test(tr)).length) : 0;
          const opoyCount = isUser ? trophies.filter((tr) => /OPOY|OFFENSIVE/i.test(tr)).length : 0;
          const dpoyCount = isUser ? trophies.filter((tr) => /DPOY|DEFENSIVE/i.test(tr)).length : 0;
          const rotyCount = isUser ? trophies.filter((tr) => /ROTY|ROOKIE|FRESHMAN/i.test(tr)).length : 0;
          const rbmvpCount = isUser ? trophies.filter((tr) => /RETRO BOWL MVP|BOWL MVP/i.test(tr)).length : 0;

          return (
            <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
              <div className="w-full max-w-3xl bg-[#042A3A] border-2 border-white shadow-[3px_3px_0_#000] p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/30 pb-2.5">
                  <div className="text-xs sm:text-sm text-[#E8C14B] rb-shadow">
                    {selectedCard.position} - {selectedCard.fullName.toUpperCase()} · #{selectedCard.jersey}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowStatsModal(false)}
                    className="rb-pixel-btn bg-[#C82323] text-white px-3 py-1.5 text-[9px]"
                  >
                    CLOSE
                  </button>
                </div>

                {/* 3-Column Retro Bowl Stats Table: GAME | SEASON | CAREER */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(
                    [
                      { key: 'game', title: 'GAME' },
                      { key: 'season', title: 'SEASON' },
                      { key: 'career', title: 'CAREER' },
                    ] as const
                  ).map((col) => (
                    <WireBox key={col.key} title={col.title} stageBg="#042A3A" className="bg-[#031F2C]">
                      <div className="space-y-1.5 pt-1">
                        {rows.map((r) => (
                          <div key={`${col.key}_${r.label}`} className="flex items-center justify-between text-[8px]">
                            <span className="text-white/75 truncate pr-2">{r.label}</span>
                            <span className="text-[#E8C14B] tabular-nums shrink-0">{r[col.key]}</span>
                          </div>
                        ))}
                      </div>
                    </WireBox>
                  ))}
                </div>

                {/* Bottom Retro Bowl Accomplishments / Medals Strip */}
                <WireBox title="AWARDS & RINGS" stageBg="#042A3A" className="bg-[#031F2C]">
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1 text-center">
                    {[
                      { label: 'RINGS', val: ringsCount, color: '#E8C14B' },
                      { label: 'MVP', val: mvpCount, color: '#FACC15' },
                      { label: 'OPOY', val: opoyCount, color: '#38BDF8' },
                      { label: 'DPOY', val: dpoyCount, color: '#EF4444' },
                      { label: 'ROTY', val: rotyCount, color: '#4ADE80' },
                      { label: 'RBMVP', val: rbmvpCount, color: '#C084FC' },
                    ].map((award) => (
                      <div
                        key={award.label}
                        className="border border-white/40 bg-[#2E1A39] py-2 px-1 flex flex-col items-center gap-1"
                      >
                        <span className="text-[7px] text-white/80">{award.label}</span>
                        <span
                          className="text-xs tabular-nums rb-shadow"
                          style={{ color: award.val > 0 ? award.color : '#64748B' }}
                        >
                          {award.val}
                        </span>
                      </div>
                    ))}
                  </div>
                </WireBox>

                <button
                  type="button"
                  onClick={() => setShowStatsModal(false)}
                  className="rb-pixel-btn bg-[#4A325A] text-white w-full py-2.5 text-[10px]"
                >
                  BACK TO PLAYER
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  // LEAGUE STANDINGS / SCHEDULE / PLAYOFFS SCREEN (Matches exact "* * * LEAGUE * * *" AFC/NFC Screenshot!)
  if (viewMode !== 'ROSTER') {
    const tabsForEra =
      save.era === 'NFL'
        ? ['AFC', 'NFC']
        : save.era === 'COLLEGE'
          ? ['FBS', 'FCS', 'D2', 'TOP 25']
          : ['HS', 'TOP 25'];

    return (
      <div className="flex-1 w-full p-4 sm:p-6 flex flex-col justify-between max-w-[1160px] mx-auto select-none">
        <div className="space-y-4">
          <div className="text-center text-xs sm:text-base text-white rb-shadow">
            <span className="text-[#EF4444]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-3">
              {viewMode === 'LEAGUE'
                ? standingsScope === 'TOP_25'
                  ? 'TOP 25 RANKINGS'
                  : 'STANDINGS'
                : viewMode === 'SCHEDULE'
                  ? 'SCHEDULE'
                  : viewMode === 'NON_CONF'
                    ? save.era === 'HIGH_SCHOOL'
                      ? 'NON-REGION SCHEDULER'
                      : 'NON-CONFERENCE SCHEDULER'
                    : save.era === 'NFL'
                      ? 'NFL PLAYOFF PICTURE'
                      : 'PLAYOFFS'}
            </span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#EF4444]">*</span>
          </div>

          {/* Sleek Division / District-First Header Toggle */}
          {viewMode === 'LEAGUE' && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setStandingsScope('MY_DIV');
                  setLeagueSearchQuery('');
                }}
                className={`rb-pixel-btn px-3.5 py-2 text-[9px] ${
                  standingsScope === 'MY_DIV' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                }`}
              >
                {save.era === 'HIGH_SCHOOL'
                  ? 'MY DISTRICT / CONF'
                  : save.era === 'COLLEGE'
                    ? 'MY CONF'
                    : 'MY DIVISION'}
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setStandingsScope('OTHER_DIVS');
                }}
                className={`rb-pixel-btn px-3.5 py-2 text-[9px] ${
                  standingsScope === 'OTHER_DIVS' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                }`}
              >
                SWITCH DIVISION / CLASS
              </button>
              {save.era !== 'NFL' && (
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setStandingsScope('TOP_25');
                  }}
                  className={`rb-pixel-btn px-3.5 py-2 text-[9px] ${
                    standingsScope === 'TOP_25' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                  }`}
                >
                  TOP 25
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setStandingsStatView((v) => (v === 'WLT' ? 'PFPA' : 'WLT'));
                }}
                className="rb-pixel-btn bg-[#2E1A39] text-[#38BDF8] px-3 py-2 text-[8px]"
              >
                {standingsStatView === 'WLT' ? 'W-L-T' : 'PF-PA'}
              </button>
            </div>
          )}

          {viewMode === 'LEAGUE' && standingsScope === 'TOP_25' && save.era !== 'NFL' && (
            <WireBox
              title={
                save.era === 'HIGH_SCHOOL'
                  ? `${save.selectedState.toUpperCase()} TOP 25 STATE RANKINGS`
                  : `${myTeam.subdivision ?? 'FBS'} NATIONAL TOP 25 RANKINGS`
              }
              rightLabel="W  L  PF-PA"
              className="max-w-4xl mx-auto w-full"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 max-h-[520px] overflow-y-auto pr-1">
                {top25Rows.map((row, idx) => {
                  const t = getTeamByIdForEra(row.teamId, save.era, save.selectedState);
                  const isMine = row.teamId === save.teamId;
                  const diff = (Number(row.pointsFor) || 0) - (Number(row.pointsAgainst) || 0);
                  return (
                    <div
                      key={row.teamId}
                      className={`flex items-center justify-between text-[9px] border-b border-white/15 pb-1 ${
                        isMine ? 'text-[#E8C14B]' : 'text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <span className="w-6 text-[#E8C14B] tabular-nums shrink-0">#{idx + 1}</span>
                        <TeamLogo team={t} size="xs" />
                        <span className="truncate">{t.name.toUpperCase()}</span>
                        <span className="text-[7px] text-white/55 shrink-0">{t.conference}</span>
                      </div>
                      <span className="tabular-nums shrink-0">
                        {row.wins}-{row.losses} ({diff >= 0 ? `+${diff}` : diff})
                      </span>
                    </div>
                  );
                })}
              </div>
            </WireBox>
          )}

          {viewMode === 'LEAGUE' && (standingsScope !== 'TOP_25' || save.era === 'NFL') && (
            <div className="space-y-3 max-w-3xl mx-auto w-full">
              {standingsScope === 'OTHER_DIVS' && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#2E1A39]/70 border-2 border-white/60 p-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {save.era === 'NFL' && (
                      <div className="flex items-center gap-1.5">
                        {(['AFC', 'NFC'] as const).map((cf) => (
                          <button
                            key={cf}
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              setLeagueTab(cf);
                              setSelectedDivisionGroup('');
                            }}
                            className={`rb-pixel-btn px-2.5 py-1 text-[8px] ${
                              leagueTab === cf ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                            }`}
                          >
                            {cf}
                          </button>
                        ))}
                      </div>
                    )}
                    {save.era === 'COLLEGE' && (
                      <div className="flex items-center gap-1.5">
                        {(['FBS', 'FCS', 'D2'] as const).map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              setLeagueTab(sub);
                              setSelectedDivisionGroup('');
                            }}
                            className={`rb-pixel-btn px-2.5 py-1 text-[8px] ${
                              leagueTab === sub ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                            }`}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    )}
                    {save.era === 'HIGH_SCHOOL' && (
                      <select
                        value={leagueClassFilter}
                        onChange={(e) => {
                          retroAudio.play('click');
                          setLeagueClassFilter(e.target.value);
                          setSelectedDivisionGroup('');
                        }}
                        className="bg-[#2E1A39] border-2 border-white px-2.5 py-1 text-[8px] text-[#E8C14B]"
                      >
                        {leagueClassOptions.map((c) => (
                          <option key={c} value={c}>
                            {c === 'ALL' ? 'CLASS: ALL' : c.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    )}

                    {groupedStandings.length > 0 && (
                      <select
                        value={activeOtherGroup?.groupName ?? ''}
                        onChange={(e) => {
                          retroAudio.play('click');
                          setSelectedDivisionGroup(e.target.value);
                        }}
                        className="bg-[#2E1A39] border-2 border-white px-2.5 py-1 text-[8px] text-white max-w-[260px]"
                      >
                        {groupedStandings.map((g) => (
                          <option key={g.groupName} value={g.groupName}>
                            {g.groupName} ({g.rows.length})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {groupedStandings.length > 1 && activeOtherGroup && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            const curIdx = groupedStandings.findIndex((g) => g.groupName === activeOtherGroup.groupName);
                            const prev = groupedStandings[(curIdx - 1 + groupedStandings.length) % groupedStandings.length];
                            setSelectedDivisionGroup(prev.groupName);
                          }}
                          className="rb-pixel-btn bg-[#2E1A39] text-white px-2.5 py-1 text-[8px]"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            const curIdx = groupedStandings.findIndex((g) => g.groupName === activeOtherGroup.groupName);
                            const nextGrp = groupedStandings[(curIdx + 1) % groupedStandings.length];
                            setSelectedDivisionGroup(nextGrp.groupName);
                          }}
                          className="rb-pixel-btn bg-[#2E1A39] text-white px-2.5 py-1 text-[8px]"
                        >
                          ▶
                        </button>
                      </>
                    )}
                    <input
                      type="text"
                      value={leagueSearchQuery}
                      onChange={(e) => setLeagueSearchQuery(e.target.value)}
                      placeholder="FILTER SCHOOL..."
                      className="bg-[#2E1A39] border-2 border-white px-2 py-1 text-[8px] text-white placeholder:text-white/50 w-[140px]"
                    />
                  </div>
                </div>
              )}

              {(() => {
                const displayGroup = standingsScope === 'MY_DIV' ? myDivisionGroup : activeOtherGroup;
                if (!displayGroup) {
                  return (
                    <WireBox title="STANDINGS">
                      <div className="py-6 text-center text-[9px] text-white/75">
                        NO TEAMS FOUND FOR CURRENT FILTER.
                      </div>
                    </WireBox>
                  );
                }
                return (
                  <WireBox
                    title={`${displayGroup.groupName}${standingsScope === 'MY_DIV' ? ' (YOURS)' : ''}`}
                    rightLabel={standingsStatView === 'WLT' ? 'W  L  T' : 'PF  PA  +-'}
                  >
                    <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1 pt-1">
                      {displayGroup.rows.map((row, rIdx) => {
                        const t = getTeamByIdForEra(row.teamId, save.era, save.selectedState);
                        const isMine = row.teamId === save.teamId;
                        const pf = Number(row.pointsFor) || 0;
                        const pa = Number(row.pointsAgainst) || 0;
                        const diff = pf - pa;
                        return (
                          <div
                            key={row.teamId}
                            className={`flex items-center justify-between text-[10px] sm:text-xs py-0.5 border-b border-white/15 last:border-b-0 ${
                              isMine ? 'text-[#E8C14B]' : 'text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 pr-2">
                              <span className="w-5 text-[8px] text-white/60 tabular-nums shrink-0">
                                {rIdx + 1}
                              </span>
                              <TeamLogo team={t} size="xs" />
                              <span className="truncate">{t.name.toUpperCase()}</span>
                            </div>
                            {standingsStatView === 'WLT' ? (
                              <span className="tabular-nums shrink-0 tracking-widest">
                                {String(Number(row.wins) || 0).padStart(2, ' ')} {String(Number(row.losses) || 0).padStart(2, ' ')} {Number(row.ties) || 0}
                              </span>
                            ) : (
                              <span className="tabular-nums shrink-0 text-[9px] tracking-wider">
                                {String(pf).padStart(3, ' ')} {String(pa).padStart(3, ' ')} {diff >= 0 ? `+${diff}` : diff}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </WireBox>
                );
              })()}
            </div>
          )}

          {viewMode === 'SCHEDULE' && (
            <div className="space-y-3">
              {(save.era === 'HIGH_SCHOOL' || save.era === 'COLLEGE') && (
                <div className="bg-[#2E1A39] border-2 border-[#E8C14B] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[8px] text-white">
                    {save.era === 'HIGH_SCHOOL'
                      ? 'WEEKS 1-3 NON-REGION & OUT-OF-STATE SHOWCASE SLOTS'
                      : 'WEEKS 1-3 NON-CONFERENCE OPPONENT NEGOTIATION'}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setViewMode('NON_CONF');
                    }}
                    className="rb-pixel-btn bg-[#E8C14B] text-black px-3 py-1.5 text-[8px]"
                    style={{ textShadow: 'none' }}
                  >
                    SCHEDULE NON-CONF ▶
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {save.schedule.map((g) => {
                  const opp = getTeamByIdForEra(g.opponentId, save.era, save.selectedState);
                  const oppRank = getTeamRank(save, opp.id);
                  const isCurrent = g.week === save.week && !g.played;
                  return (
                    <div
                      key={`${g.week}_${g.opponentId}`}
                      className={`p-3 border-2 flex items-center justify-between gap-2 ${
                        isCurrent ? 'bg-[#2E1A39] border-[#E8C14B]' : 'bg-[#2E1A39]/80 border-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[8px] text-[#E8C14B] w-10 shrink-0">
                          {g.isPlayoff ? 'PO' : `W${g.week}`}
                        </span>
                        <TeamLogo team={opp} size="xs" />
                        <div className="min-w-0">
                          <div className="text-[9px] text-white truncate">
                            {g.isHome ? 'VS' : '@'} {opp.name.toUpperCase()}
                            {g.isNonConf && !g.isPlayoff && (
                              <span className="ml-1.5 text-[7px] text-[#38BDF8]">
                                [{g.scheduleContract ?? 'NON-CONF'}]
                              </span>
                            )}
                          </div>
                          <div className="text-[7px] text-white/70 truncate mt-0.5">
                            {g.playoffRoundName ?? `${oppRank.wins}-${oppRank.losses} · ${g.weather}`}
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] shrink-0">
                        {g.played ? (
                          <span className={(g.playerTeamScore ?? 0) > (g.opponentScore ?? 0) ? 'text-[#4ADE80]' : 'text-[#EF4444]'}>
                            {(g.playerTeamScore ?? 0) > (g.opponentScore ?? 0) ? 'W' : 'L'} {g.playerTeamScore}-{g.opponentScore}
                          </span>
                        ) : isCurrent ? (
                          <span className="text-[#E8C14B]">NEXT</span>
                        ) : (
                          <span className="text-white/50">-</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'NON_CONF' && (save.era === 'HIGH_SCHOOL' || save.era === 'COLLEGE') && (() => {
            const earlySlots = [1, 2, 3].map((wk) => ({
              week: wk,
              game: save.schedule.find((g) => g.week === wk),
            }));
            const selectedSlot = earlySlots.find((s) => s.week === nonConfWeek)?.game;
            const slotEditable = Boolean(selectedSlot && !selectedSlot.played && save.phase === 'REGULAR_SEASON');
            const selectedOpp =
              eligibleNonConfOpps.find((o) => o.team.id === selectedNonConfOppId) ??
              filteredNonConfOpps[0] ??
              null;

            return (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {earlySlots.map(({ week, game }) => {
                    const opp = game ? getTeamByIdForEra(game.opponentId, save.era, save.selectedState) : null;
                    const active = nonConfWeek === week;
                    const locked = !game || game.played || save.phase !== 'REGULAR_SEASON';
                    return (
                      <button
                        key={week}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setNonConfWeek(week);
                          setNonConfMsg(null);
                        }}
                        className={`p-2.5 border-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2E1A39] border-[#E8C14B]'
                            : 'bg-[#2E1A39]/70 border-white/60 hover:border-white'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[8px]">
                          <span className="text-[#E8C14B]">WEEK {week} SLOT</span>
                          <span className={locked ? 'text-white/50' : 'text-[#4ADE80]'}>
                            {locked ? 'PLAYED' : 'OPEN TO BOOK'}
                          </span>
                        </div>
                        {opp && game ? (
                          <div className="flex items-center gap-2 mt-1.5">
                            <TeamLogo team={opp} size="xs" />
                            <div className="min-w-0">
                              <div className="text-[8px] text-white truncate">
                                {game.isHome ? 'VS' : '@'} {opp.shortName.toUpperCase()}
                              </div>
                              <div className="text-[7px] text-[#38BDF8] truncate">
                                {game.scheduleContract ?? (game.isHome ? 'HOME' : 'AWAY')} · SOS +{game.sosBoost ?? 4}
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {nonConfMsg && (
                  <div
                    className={`border-2 px-3 py-2 text-[8px] ${
                      nonConfMsg.ok
                        ? 'bg-[#14532D] border-[#4ADE80] text-white'
                        : 'bg-[#7F1D1D] border-[#EF4444] text-white'
                    }`}
                  >
                    {nonConfMsg.text}
                  </div>
                )}

                {!slotEditable && (
                  <div className="border-2 border-[#E8C14B] bg-[#2E1A39] px-4 py-3 text-[8px] text-[#E8C14B]">
                    WEEK {nonConfWeek} IS ALREADY LOCKED OR COMPLETED. SELECT AN UNPLAYED WEEK 1-3 SLOT TO NEGOTIATE A MATCHUP.
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={nonConfSearch}
                        onChange={(e) => setNonConfSearch(e.target.value)}
                        placeholder={
                          save.era === 'HIGH_SCHOOL'
                            ? 'SEARCH HS SCHOOL, STATE...'
                            : 'SEARCH COLLEGE OR CONF...'
                        }
                        className="flex-1 min-w-[160px] bg-[#2E1A39] border-2 border-white px-2.5 py-1.5 text-[8px] text-white placeholder:text-white/50"
                      />
                      {(
                        [
                          { id: 'ALL', label: 'ALL' },
                          { id: 'POWER', label: 'POWER' },
                          { id: 'RIVAL', label: 'RIVALRY' },
                          { id: 'PAYOUT', label: 'PAYDAY' },
                        ] as const
                      ).map((flt) => (
                        <button
                          key={flt.id}
                          type="button"
                          onClick={() => setNonConfFilter(flt.id)}
                          className={`rb-pixel-btn px-2.5 py-1.5 text-[7px] ${
                            nonConfFilter === flt.id ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                          }`}
                          style={nonConfFilter === flt.id ? { textShadow: 'none' } : undefined}
                        >
                          {flt.label}
                        </button>
                      ))}
                    </div>

                    <WireBox
                      title={`AVAILABLE ${save.era === 'HIGH_SCHOOL' ? 'HIGH SCHOOL' : 'COLLEGE'} OPPONENTS`}
                      rightLabel="OVR / SOS"
                    >
                      <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                        {filteredNonConfOpps.map((o) => {
                          const isSel = selectedOpp?.team.id === o.team.id;
                          return (
                            <button
                              key={o.team.id}
                              type="button"
                              onClick={() => {
                                retroAudio.play('click');
                                setSelectedNonConfOppId(o.team.id);
                                if (!o.allowedContracts.includes(nonConfContract)) {
                                  setNonConfContract(o.allowedContracts[0] ?? 'AWAY');
                                }
                              }}
                              className={`w-full p-2 border-2 flex items-center justify-between gap-2 text-left cursor-pointer ${
                                isSel
                                  ? 'bg-[#4A325A] border-[#E8C14B]'
                                  : 'bg-[#2E1A39]/70 border-white/30 hover:border-white'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <TeamLogo team={o.team} size="xs" />
                                <div className="min-w-0">
                                  <div className="text-[8px] text-white truncate">
                                    {o.team.name.toUpperCase()}
                                  </div>
                                  <div className="text-[7px] text-white/70 truncate">
                                    {o.team.conference} · {o.starRating.toFixed(1)}★ · RIV +{o.rivalryBoost}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-[8px] text-[#E8C14B] tabular-nums">
                                  {o.ovr} OVR
                                </div>
                                <div className="text-[7px] text-[#4ADE80] tabular-nums">
                                  SOS +{o.sosBoost}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </WireBox>
                  </div>

                  <div className="lg:col-span-5">
                    <WireBox title={`NEGOTIATE WEEK ${nonConfWeek} CONTRACT`}>
                      {selectedOpp ? (
                        <div className="space-y-3 pt-1">
                          <div className="flex items-center gap-3 border-b border-white/25 pb-2.5">
                            <TeamLogo team={selectedOpp.team} size="sm" />
                            <div className="min-w-0">
                              <div className="text-[10px] text-white truncate">
                                {selectedOpp.team.name.toUpperCase()}
                              </div>
                              <div className="text-[7px] text-[#E8C14B] mt-0.5">
                                {selectedOpp.ovr} OVR · {selectedOpp.starRating.toFixed(1)}★ · {selectedOpp.team.conference}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[8px]">
                            <div className="border border-white/35 bg-[#2E1A39] p-2">
                              <div className="text-white/70">SOS PRESTIGE BOOST</div>
                              <div className="text-[#4ADE80] text-[10px] mt-0.5">
                                +{selectedOpp.sosBoost}
                              </div>
                            </div>
                            <div className="border border-white/35 bg-[#2E1A39] p-2">
                              <div className="text-white/70">RIVALRY BOOST</div>
                              <div className="text-[#38BDF8] text-[10px] mt-0.5">
                                +{selectedOpp.rivalryBoost}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-[7px] text-[#E8C14B]">SELECT CONTRACT TERMS:</div>
                            {(
                              [
                                { id: 'HOME_AND_HOME', label: 'HOME-AND-HOME SERIES' },
                                { id: 'HOME', label: 'HOME GAME (HOST)' },
                                { id: 'AWAY', label: 'AWAY GAME (ROAD PAYDAY)' },
                                { id: 'NEUTRAL', label: 'NEUTRAL-SITE SHOWDOWN' },
                              ] as const
                            ).map((term) => {
                              const allowed = selectedOpp.allowedContracts.includes(term.id);
                              const payout = selectedOpp.payoutByContract[term.id] ?? 0;
                              const active = nonConfContract === term.id;
                              return (
                                <button
                                  key={term.id}
                                  type="button"
                                  disabled={!allowed}
                                  onClick={() => {
                                    retroAudio.play('click');
                                    setNonConfContract(term.id);
                                  }}
                                  className={`w-full p-2 border-2 text-left text-[8px] flex items-center justify-between gap-2 disabled:opacity-45 ${
                                    active && allowed
                                      ? 'bg-[#4A325A] border-[#E8C14B] text-white'
                                      : 'bg-[#2E1A39] border-white/40 text-white'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div>{term.label}</div>
                                    {!allowed && selectedOpp.lockedReasons[term.id] && (
                                      <div className="text-[6px] text-[#FCA5A5] mt-0.5">
                                        {selectedOpp.lockedReasons[term.id]}
                                      </div>
                                    )}
                                  </div>
                                  <span
                                    className={`shrink-0 tabular-nums ${
                                      payout > 0 ? 'text-[#4ADE80]' : payout < 0 ? 'text-[#FCA5A5]' : 'text-[#E8C14B]'
                                    }`}
                                  >
                                    {payout > 0
                                      ? `+$${payout.toLocaleString()}`
                                      : payout < 0
                                        ? `-$${Math.abs(payout).toLocaleString()}`
                                        : 'SPLIT'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            disabled={!slotEditable || !onUpdateSave}
                            onClick={() => {
                              if (!onUpdateSave || !selectedOpp) return;
                              const res = negotiateNonConfGame(
                                save,
                                nonConfWeek,
                                selectedOpp.team.id,
                                nonConfContract
                              );
                              if (res.ok) {
                                retroAudio.play('starrating');
                                onUpdateSave(res.save);
                                setNonConfMsg({ ok: true, text: res.message });
                              } else {
                                retroAudio.play('error');
                                setNonConfMsg({ ok: false, text: res.message });
                              }
                            }}
                            className="rb-pixel-btn bg-[#39B44A] text-white w-full py-2.5 text-[9px] disabled:opacity-45"
                          >
                            SIGN WEEK {nonConfWeek} MATCHUP ▶
                          </button>
                        </div>
                      ) : (
                        <div className="text-[8px] text-white/75 py-6 text-center">
                          NO MATCHING SAME-TIER OPPONENTS FOUND.
                        </div>
                      )}
                    </WireBox>
                  </div>
                </div>
              </div>
            );
          })()}

          {viewMode === 'PLAYOFFS' && save.era === 'NFL' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {nflPlayoffPicture.map((confData) => (
                <WireBox key={confData.conf} title={`${confData.conf} PLAYOFF PICTURE (SEEDS 1–7)`}>
                  <div className="space-y-3 text-[8px]">
                    <div className="space-y-1">
                      <div className="text-[7px] text-[#E8C14B] pb-0.5 border-b border-white/25">
                        PLAYOFF SEEDS (1–4 · DIVISION LEADERS)
                      </div>
                      {confData.divLeaders.map((entry) => {
                        const isMine = entry.team.id === save.teamId;
                        return (
                          <div
                            key={entry.team.id}
                            className={`flex items-center justify-between py-0.5 ${
                              isMine ? 'text-[#E8C14B]' : 'text-white'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="px-1 bg-[#39B44A] text-white text-[7px] shrink-0">
                                #{entry.seed}
                              </span>
                              <TeamLogo team={entry.team} size="xs" />
                              <span className="truncate">{entry.team.name.toUpperCase()}</span>
                              {entry.seed === 1 && (
                                <span className="px-1 bg-[#E8C14B] text-black text-[6px] shrink-0">
                                  1ST RD BYE
                                </span>
                              )}
                            </div>
                            <span className="tabular-nums shrink-0">
                              {entry.row.wins}-{entry.row.losses}{entry.row.ties ? `-${entry.row.ties}` : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1">
                      <div className="text-[7px] text-[#38BDF8] pb-0.5 border-b border-white/25">
                        WILD CARD (SEEDS 5–7)
                      </div>
                      {confData.wildCards.map((entry) => {
                        const isMine = entry.team.id === save.teamId;
                        return (
                          <div
                            key={entry.team.id}
                            className={`flex items-center justify-between py-0.5 ${
                              isMine ? 'text-[#E8C14B]' : 'text-white'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="px-1 bg-[#4A325A] text-white text-[7px] shrink-0">
                                #{entry.seed}
                              </span>
                              <TeamLogo team={entry.team} size="xs" />
                              <span className="truncate">{entry.team.name.toUpperCase()}</span>
                            </div>
                            <span className="tabular-nums shrink-0">
                              {entry.row.wins}-{entry.row.losses}{entry.row.ties ? `-${entry.row.ties}` : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1">
                      <div className="text-[7px] text-white/65 pb-0.5 border-b border-white/20">
                        IN THE HUNT (SEEDS 8–16)
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                        {confData.inTheHunt.map((entry) => {
                          const isMine = entry.team.id === save.teamId;
                          return (
                            <div
                              key={entry.team.id}
                              className={`flex items-center justify-between py-0.5 ${
                                isMine ? 'text-[#E8C14B]' : 'text-white/75'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-5 text-[7px] text-white/50 shrink-0">
                                  #{entry.seed}
                                </span>
                                <TeamLogo team={entry.team} size="xs" />
                                <span className="truncate">{entry.team.name.toUpperCase()}</span>
                              </div>
                              <span className="tabular-nums shrink-0">
                                {entry.row.wins}-{entry.row.losses}{entry.row.ties ? `-${entry.row.ties}` : ''}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </WireBox>
              ))}
            </div>
          )}

          {viewMode === 'PLAYOFFS' && save.era !== 'NFL' && (() => {
            const cfpSize: CfpBracketSize = save.cfpPlayoffTeams ?? 12;
            const isHs = save.era === 'HIGH_SCHOOL';
            const hsFieldSize = isHs ? (top25Rows.length >= 16 ? 16 : 8) : 0;
            const fieldCut = save.era === 'COLLEGE' ? cfpSize : hsFieldSize;
            const hsStateLabel = (myTeam.state || save.selectedState || 'STATE').toUpperCase();
            const playoffGames = save.schedule.filter((g) => g.isPlayoff);
            const mySeedIdx = top25Rows.findIndex((r) => r.teamId === save.teamId);
            const mySeedNum = mySeedIdx >= 0 ? mySeedIdx + 1 : null;
            const inProjectedField = mySeedNum !== null && mySeedNum <= fieldCut;

            if (isHs) {
              const seeded = top25Rows.slice(0, hsFieldSize);
              const qfPairs =
                hsFieldSize === 16
                  ? [
                      [0, 15], [7, 8], [3, 12], [4, 11],
                      [1, 14], [6, 9], [2, 13], [5, 10],
                    ]
                  : [
                      [0, 7], [3, 4], [2, 5], [1, 6],
                    ];
              return (
                <WireBox title={`${hsStateLabel} HIGH SCHOOL STATE PLAYOFFS (${hsFieldSize}-TEAM BRACKET)`}>
                  <div className="space-y-4 text-[8px] text-white">
                    {/* Live Status Banner */}
                    <div
                      className={`border-2 px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
                        save.phase === 'PLAYOFFS'
                          ? 'bg-[#14532D] border-[#4ADE80] text-[#86EFAC]'
                          : inProjectedField
                            ? 'bg-[#2E1A39] border-[#E8C14B] text-[#E8C14B]'
                            : 'bg-[#3B1822] border-[#F87171] text-[#FCA5A5]'
                      }`}
                    >
                      <span className="font-bold">
                        {save.phase === 'PLAYOFFS'
                          ? `LIVE IN STATE PLAYOFFS · ${playoffGames.find((g) => !g.played)?.playoffRoundName?.toUpperCase() || 'ACTIVE RUN'}`
                          : inProjectedField
                            ? `PROJECTED #${mySeedNum} SEED IN ${hsStateLabel} STATE PLAYOFFS`
                            : `OUTSIDE TOP ${hsFieldSize} — ${mySeedNum ? `CURRENTLY #${mySeedNum}` : 'WIN GAMES TO QUALIFY'}`}
                      </span>
                      <span className="text-white/85 tabular-nums">
                        {hsFieldSize === 16 ? 'FIRST RD → QF → SEMI → STATE FINAL' : 'QF → SEMI → STATE FINAL'}
                      </span>
                    </div>

                    {/* User's Actual Playoff Path (when in/finished playoffs) */}
                    {playoffGames.length > 0 && (
                      <div className="border-2 border-[#E8C14B] bg-[#1A0E24] p-2.5 space-y-1.5">
                        <div className="text-[#E8C14B] text-[8px]">YOUR STATE PLAYOFF RUN</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          {playoffGames.map((pg, idx) => {
                            const opp = getTeamByIdForEra(pg.opponentId, 'HIGH_SCHOOL', myTeam.state || save.selectedState);
                            const myPts = pg.playerTeamScore ?? 0;
                            const oppPts = pg.opponentScore ?? 0;
                            const pgWon = myPts > oppPts;
                            return (
                              <div
                                key={`${pg.week}_${idx}`}
                                className={`border p-2 space-y-1 ${
                                  pg.played
                                    ? pgWon
                                      ? 'border-[#4ADE80] bg-[#12261A]'
                                      : 'border-[#F87171] bg-[#2D1419]'
                                    : 'border-[#E8C14B] bg-[#2E1A39]'
                                }`}
                              >
                                <div className="text-[7px] text-[#38BDF8] truncate">
                                  {(pg.playoffRoundName || 'PLAYOFFS').toUpperCase()}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <TeamLogo team={opp} size="xs" />
                                  <span className="truncate">{pg.isHome ? 'VS' : '@'} {opp.shortName}</span>
                                </div>
                                <div className="text-[7px] tabular-nums text-[#E8C14B]">
                                  {pg.played
                                    ? `${pgWon ? 'WIN' : 'LOSS'} ${myPts}-${oppPts}`
                                    : `UPCOMING · WK ${pg.week}`}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Visual Bracket Matchups */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="border border-white/40 bg-[#1E1027] p-2.5 space-y-2">
                        <div className="text-[#E8C14B] text-[8px] border-b border-white/20 pb-1">
                          {hsFieldSize === 16 ? 'ROUND 1 · STATE FIRST ROUND MATCHUPS' : 'STATE QUARTERFINAL MATCHUPS'}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {qfPairs.map(([idxA, idxB]) => {
                            const rA = seeded[idxA];
                            const rB = seeded[idxB];
                            if (!rA) return null;
                            const tA = getTeamByIdForEra(rA.teamId, 'HIGH_SCHOOL', myTeam.state || save.selectedState);
                            const tB = rB ? getTeamByIdForEra(rB.teamId, 'HIGH_SCHOOL', myTeam.state || save.selectedState) : null;
                            const hasMine = tA.id === save.teamId || tB?.id === save.teamId;
                            return (
                              <div
                                key={`hs_pair_${idxA}_${idxB}`}
                                className={`border p-1.5 space-y-1 ${
                                  hasMine ? 'border-[#E8C14B] bg-[#361E45]' : 'border-white/25 bg-[#160B1E]'
                                }`}
                              >
                                <div className={`flex items-center justify-between gap-1 text-[7px] ${tA.id === save.teamId ? 'text-[#E8C14B]' : 'text-white'}`}>
                                  <div className="flex items-center gap-1 min-w-0">
                                    <span className="px-1 bg-[#39B44A] text-white shrink-0">#{idxA + 1}</span>
                                    <TeamLogo team={tA} size="xs" />
                                    <span className="truncate">{tA.shortName}</span>
                                  </div>
                                  <span className="tabular-nums shrink-0">{rA.wins}-{rA.losses}</span>
                                </div>
                                {tB && rB && (
                                  <div className={`flex items-center justify-between gap-1 text-[7px] ${tB.id === save.teamId ? 'text-[#E8C14B]' : 'text-white/85'}`}>
                                    <div className="flex items-center gap-1 min-w-0">
                                      <span className="px-1 bg-[#4A325A] text-white shrink-0">#{idxB + 1}</span>
                                      <TeamLogo team={tB} size="xs" />
                                      <span className="truncate">{tB.shortName}</span>
                                    </div>
                                    <span className="tabular-nums shrink-0">{rB.wins}-{rB.losses}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Championship Track & Bubble Watch */}
                      <div className="space-y-3">
                        <div className="border-2 border-[#E8C14B] bg-[#24132E] p-2.5 space-y-1.5">
                          <div className="text-[#E8C14B] text-[8px]">ROAD TO {hsStateLabel} STATE TITLE</div>
                          <div className="text-[7px] text-white/85 leading-relaxed">
                            {hsFieldSize === 16
                              ? '1. State First Round (16 Schools) → 2. State Quarterfinal (8) → 3. State Semifinal (4) → 4. State Championship'
                              : '1. State Quarterfinal (8 Schools) → 2. State Semifinal (4) → 3. State Championship'}
                          </div>
                          <div className="text-[7px] text-[#4ADE80]">
                            WIN IT ALL TO EARN THE {hsStateLabel} STATE CHAMPIONSHIP TROPHY &amp; BOOST COLLEGE OFFERS!
                          </div>
                        </div>

                        <div className="border border-white/40 bg-[#1E1027] p-2.5 space-y-1">
                          <div className="text-[#38BDF8] text-[8px] border-b border-white/20 pb-1">
                            BUBBLE WATCH (#{hsFieldSize + 1}–#25)
                          </div>
                          {top25Rows.slice(hsFieldSize, 25).length === 0 ? (
                            <div className="text-[7px] text-white/60">ALL SCHOOLS IN STATE POOL ARE IN THE BRACKET.</div>
                          ) : (
                            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                              {top25Rows.slice(hsFieldSize, 25).map((r, i) => {
                                const t = getTeamByIdForEra(r.teamId, 'HIGH_SCHOOL', myTeam.state || save.selectedState);
                                const isMine = t.id === save.teamId;
                                return (
                                  <div
                                    key={r.teamId}
                                    className={`flex items-center justify-between text-[7px] ${
                                      isMine ? 'text-[#E8C14B]' : 'text-white/80'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="w-5 text-white/55 shrink-0">#{hsFieldSize + i + 1}</span>
                                      <TeamLogo team={t} size="xs" />
                                      <span className="truncate">{t.name.toUpperCase()}</span>
                                    </div>
                                    <span className="tabular-nums shrink-0">{r.wins}-{r.losses}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </WireBox>
              );
            }

            return (
              <WireBox
                title={`${myTeam.subdivision ?? 'FBS'} PLAYOFF BRACKET & TOP 25`}
              >
                <div className="space-y-3 text-[9px] text-white">
                  {save.era === 'COLLEGE' && onUpdateSave && (
                    <div className="border-2 border-white/70 bg-[#2E1A39] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[8px]">
                      <span className="text-[#E8C14B]">CFP PLAYOFF BRACKET SIZE:</span>
                      <div className="flex flex-wrap items-center gap-1">
                        {([2, 4, 8, 12, 24] as CfpBracketSize[]).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              onUpdateSave(setCollegeCfpPlayoffTeams(save, cnt));
                            }}
                            className={`px-2 py-0.5 border text-[7px] cursor-pointer ${
                              cfpSize === cnt
                                ? 'bg-[#E8C14B] text-black border-white'
                                : 'bg-[#4A325A] text-white border-white/40'
                            }`}
                          >
                            {cnt} TEAMS
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="text-[#E8C14B]">
                    {`TOP ${cfpSize} FBS CFP · TOP 16 FCS · TOP 8 D2 PLAYOFFS`}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div className="border border-white/40 p-2.5 space-y-1">
                      <div className="text-[#E8C14B] text-[8px]">
                        PROJECTED SEEDED FIELD (TOP {fieldCut})
                      </div>
                      {top25Rows.slice(0, fieldCut).map((r, i) => {
                        const t = getTeamByIdForEra(r.teamId, save.era, save.selectedState);
                        const isMine = t.id === save.teamId;
                        return (
                          <div
                            key={r.teamId}
                            className={`flex justify-between text-[8px] ${
                              isMine ? 'text-[#E8C14B]' : 'text-white'
                            }`}
                          >
                            <span className="truncate pr-2">
                              #{i + 1} {t.name.toUpperCase()}
                            </span>
                            <span className="tabular-nums shrink-0">
                              {r.wins}-{r.losses}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="border border-white/40 p-2.5 space-y-1">
                      <div className="text-[#38BDF8] text-[8px]">
                        {fieldCut < 25 ? `NEXT IN LINE (#${fieldCut + 1}–#25)` : 'TOP 25 CONTENDERS'}
                      </div>
                      {top25Rows.slice(fieldCut < 25 ? fieldCut : 0, 25).map((r, i) => {
                        const t = getTeamByIdForEra(r.teamId, save.era, save.selectedState);
                        const isMine = t.id === save.teamId;
                        const rankNum = (fieldCut < 25 ? fieldCut : 0) + i + 1;
                        return (
                          <div
                            key={r.teamId}
                            className={`flex justify-between text-[8px] ${
                              isMine ? 'text-[#E8C14B]' : 'text-white/85'
                            }`}
                          >
                            <span className="truncate pr-2">
                              #{rankNum} {t.name.toUpperCase()}
                            </span>
                            <span className="tabular-nums shrink-0">
                              {r.wins}-{r.losses}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </WireBox>
            );
          })()}
        </div>

        {/* Bottom Switcher Bar matching AFC | NFC | SCHEDULE | PLAYOFFS */}
        <div className="pt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
              else setViewMode('ROSTER');
            }}
            className="rb-pixel-btn bg-[#2E1A39] text-white px-4 py-2.5 text-[9px]"
          >
            HOME
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setViewMode('LEAGUE');
                setStandingsScope('MY_DIV');
              }}
              className={`rb-pixel-btn px-4 py-2.5 text-[9px] ${
                viewMode === 'LEAGUE' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
              }`}
            >
              STANDINGS
            </button>
            <button
              type="button"
              onClick={() => setViewMode('ROSTER')}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-4 py-2.5 text-[9px]"
            >
              ROSTER / PLAYER
            </button>
            <button
              type="button"
              onClick={() => setViewMode('SCHEDULE')}
              className={`rb-pixel-btn px-4 py-2.5 text-[9px] ${
                viewMode === 'SCHEDULE' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
              }`}
            >
              SCHEDULE
            </button>
            {(save.era === 'HIGH_SCHOOL' || save.era === 'COLLEGE') && (
              <button
                type="button"
                onClick={() => setViewMode('NON_CONF')}
                className={`rb-pixel-btn px-4 py-2.5 text-[9px] ${
                  viewMode === 'NON_CONF' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                }`}
              >
                SCHEDULE NON-CONF
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode('PLAYOFFS')}
              className={`rb-pixel-btn px-4 py-2.5 text-[9px] ${
                viewMode === 'PLAYOFFS' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
              }`}
            >
              PLAYOFFS
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Live Practice Drill iframe when launched from ROSTER / PLAYER -> PLAYER & DRILLS
  if (livePracticeSession) {
    const oppPracticeTeam = getTeamByIdForEra(
      livePracticeSession.config.oppTeamId,
      save.era,
      save.selectedState
    );
    const qLenText =
      save.quarterLength === 2.5 ? '2:30' : `${save.quarterLength}:00`;
    const gpaSummary =
      livePracticeSession.gpaCost > 0
        ? ` & -${livePracticeSession.gpaCost.toFixed(2)} GPA`
        : '';
    const repsUsedNow =
      typeof save.weeklyTrainingRepsUsed === 'number'
        ? Math.max(0, Math.min(MAX_WEEKLY_TRAINING_REPS, save.weeklyTrainingRepsUsed))
        : save.weeklyTrainingDone
          ? 1
          : 0;
    const repsLeftNow = Math.max(0, MAX_WEEKLY_TRAINING_REPS - repsUsedNow);

    return (
      <RetroBowlEngineFrame
        era={save.era}
        title={livePracticeSession.title}
        eraLabel={`PRACTICE REP ${Math.min(MAX_WEEKLY_TRAINING_REPS, repsUsedNow + 1)}/${MAX_WEEKLY_TRAINING_REPS}`}
        myTeam={myTeam}
        oppTeam={oppPracticeTeam}
        isHome={true}
        uniformChoice={save.uniformChoice}
        replaysMode="OFF"
        practiceMode={livePracticeSession.drillType}
        practiceSequence={livePracticeSession.sequence}
        practiceSummaryText={`THIS REP COSTS -${livePracticeSession.condCost} CONDITION${gpaSummary}. (${Math.max(0, repsLeftNow - 1)}/${MAX_WEEKLY_TRAINING_REPS} WEEKLY REPS LEFT AFTER CLAIMING)`}
        onPracticeComplete={(payload) => {
          if (!onUpdateSave) {
            setLivePracticeSession(null);
            return;
          }
          retroAudio.play('starrating');
          const isCoach = save.careerMode === 'COACH';
          const drillXpBonusPct = Math.max(0, (fo.trainingLevel - 1) * 4);
          const mult = 1 + drillXpBonusPct / 100;
          const isTwoMinWin = payload.sequence === 'TWO_MIN' || Boolean(payload.clutchBonus);
          const bonusCoachXp = isCoach && isTwoMinWin ? 25 : 0;
          const finalXp = Math.round(payload.xpEarned * mult) + bonusCoachXp;
          const condCost = livePracticeSession.condCost ?? 8;
          const gpaCost = livePracticeSession.gpaCost ?? 0;

          const next: CareerSave = JSON.parse(JSON.stringify(save));
          const curReps =
            typeof next.weeklyTrainingRepsUsed === 'number'
              ? Math.max(0, next.weeklyTrainingRepsUsed)
              : next.weeklyTrainingDone
                ? 1
                : 0;
          const nextReps = Math.min(MAX_WEEKLY_TRAINING_REPS, curReps + 1);
          next.weeklyTrainingRepsUsed = nextReps;
          next.weeklyTrainingDone = nextReps >= MAX_WEEKLY_TRAINING_REPS;
          next.player.morale = Math.max(0, Math.min(100, Math.round(next.player.morale + 2)));
          let clutchMsg = '';
          if (!isCoach) {
            next.player.condition = Math.max(0, Math.min(100, Math.round(next.player.condition - condCost)));
            if (next.era !== 'NFL' && gpaCost > 0) {
              next.player.relationships.gpa =
                Math.round(
                  Math.max(1.5, Math.min(4.0, (Number(next.player.relationships.gpa) || 3.0) - gpaCost)) * 100
                ) / 100;
            }
            if (isTwoMinWin) {
              const capClutch = next.player.maxAttributes.clutch ?? 10;
              const prevClutch = next.player.attributes.clutch ?? 5;
              if (prevClutch < capClutch) {
                next.player.attributes.clutch = Math.min(capClutch, prevClutch + (payload.clutchBonus ?? 1));
                next.player.starRating = calculateStarRating(next.player.attributes, next.player.position);
                clutchMsg = ' · +1 CLUTCH!';
              }
            }
          }
          next.player.xp += finalXp;
          let gainedSp = 0;
          while (next.player.xp >= next.player.xpToNext) {
            next.player.xp -= next.player.xpToNext;
            next.player.level += 1;
            if (!isCoach) {
              next.player.skillPoints += 1;
              gainedSp += 1;
            }
            next.player.xpToNext = calcNextLevelXp(next.player.xpToNext);
          }
          if (!isCoach) {
            next.depthChartString = computeDepthChart(next).userString;
          }
          onUpdateSave(next);
          setLivePracticeSession(null);
          setDrillBanner(
            `PRACTICE COMPLETE: +${finalXp} XP${clutchMsg}${gainedSp > 0 ? ` · +${gainedSp} SP!` : ''}`
          );
        }}
        playerName={`${save.player.firstName} ${save.player.lastName}`}
        jersey={save.player.jersey}
        position={save.player.position}
        starRating={save.player.starRating}
        skinTone={save.player.skinTone}
        playerAttributes={save.player.attributes}
        quarterMinutes={save.quarterLength}
        customField={save.customField ?? buildDefaultFieldConfig(myTeam, 'SUN')}
        weatherLabel="CLEAR"
        difficultyLabel="PRACTICE"
        quarterLengthLabel={qLenText}
        preferredNetwork={save.preferredNetwork ?? 'AUTO'}
        onChangeNetwork={() => {}}
        initialSnapshot={livePracticeSession.snapshot}
        onSyncCompletedMatch={() => setLivePracticeSession(null)}
        onAbort={() => setLivePracticeSession(null)}
      />
    );
  }

  const isCoach = save.careerMode === 'COACH';
  const repsUsed =
    typeof save.weeklyTrainingRepsUsed === 'number'
      ? Math.max(0, Math.min(MAX_WEEKLY_TRAINING_REPS, save.weeklyTrainingRepsUsed))
      : save.weeklyTrainingDone
        ? 1
        : 0;
  const repsLeft = Math.max(0, MAX_WEEKLY_TRAINING_REPS - repsUsed);
  const rehabReduction = Math.max(0, Math.floor((fo.rehabLevel - 1) / 3));
  const currentCond = Math.max(0, Math.min(100, Math.round(Number(save.player.condition) || 90)));
  const currentGpa = Number(save.player.relationships.gpa) || 3.0;
  const hasAcademicBlock = save.era !== 'NFL' && currentGpa < 1.85;

  // ROSTER / DEPTH CHART / PLAYER & DRILLS SCREEN
  return (
    <div className="flex-1 w-full p-4 sm:p-5 flex flex-col justify-between max-w-[1160px] mx-auto select-none">
      {/* Top Row: [CC/Cash] | ROSTER / PLAYER + Sub-Tabs | Pagination or Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="border-2 border-white bg-black/45 px-3 py-1.5 text-[9px] text-[#E8C14B] rb-notched-card">
          {isCoach
            ? `${fo.cc} CC · HC ${save.player.lastName.toUpperCase()}`
            : `$${(Number(save.player.cash) || 0).toLocaleString()} · #${depthChart.userString} STR`}
        </div>

        <div className="text-center space-y-2">
          <div className="text-sm sm:text-base text-white rb-shadow">
            {isCoach ? 'ROSTER & DEPTH' : 'ROSTER / PLAYER'} · {allCards.length}/{rosterCap}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {(
              [
                { id: 'ROSTER', label: 'ROSTER' },
                { id: 'DEPTH_CHART', label: 'DEPTH CHART' },
                {
                  id: 'PLAYER_DRILLS',
                  label: !isCoach && save.player.skillPoints > 0
                    ? `PLAYER / DRILLS (${save.player.skillPoints} SP)`
                    : isCoach
                      ? 'TEAM DRILLS'
                      : 'PLAYER / DRILLS',
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setRosterSubTab(t.id);
                }}
                className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                  rosterSubTab === t.id ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {rosterSubTab === 'ROSTER' ? (
          <div className="flex items-center gap-2 text-[10px]">
            <button
              type="button"
              onClick={() => setPageIdx((p) => (p - 1 + totalPages) % totalPages)}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-2.5 py-1"
            >
              &lt;
            </button>
            <span>
              {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPageIdx((p) => (p + 1) % totalPages)}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-2.5 py-1"
            >
              &gt;
            </button>
          </div>
        ) : (
          <div className="border-2 border-white/80 bg-[#2E1A39] px-2.5 py-1.5 text-[8px] text-[#4ADE80]">
            REHAB LVL {fo.rehabLevel}
          </div>
        )}
      </div>

      {/* Injury Report Banner */}
      {injuredList.length > 0 && (
        <div className="mt-2.5 border-2 border-[#EF4444] bg-[#7F1D1D] px-3 py-2 text-[8px] text-white flex flex-wrap items-center justify-between gap-2 rb-notched-card">
          <span>
            INJURY REPORT ({injuredList.length}):{' '}
            {injuredList
              .slice(0, 3)
              .map(
                (p) =>
                  `${p.position} ${p.lastName.toUpperCase()} (${(p.injuryType || 'INJ').toUpperCase()} · INJ ${p.injuryWeeks} WK)`
              )
              .join(' | ')}
          </span>
          <span className="text-[#E8C14B]">REHAB LVL {fo.rehabLevel} ACTIVE</span>
        </div>
      )}

      {drillBanner && (
        <div className="mt-2.5 border-2 border-[#39B44A] bg-[#2E1A39] px-3 py-2 text-[8px] text-[#4ADE80] flex items-center justify-between">
          <span>{drillBanner}</span>
          <button
            type="button"
            onClick={() => setDrillBanner(null)}
            className="text-[#E8C14B] ml-2 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* DEPTH CHART SUB-VIEW */}
      {rosterSubTab === 'DEPTH_CHART' && (
        <div className="my-3 flex-1 space-y-3 overflow-y-auto pr-1">
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-white/60 bg-[#2E1A39]/70 px-3 py-2 text-[8px]">
            <span className="text-[#E8C14B]">
              MERIT DEPTH CHART · HIGHEST RATING &amp; PERFORMANCE STARTS · INJURED/BENCHED AUTO-PROMOTE 2ND STRING
            </span>
            {!isCoach && (
              <span className="text-white">
                YOUR SPOT: {save.player.position} · #{depthChart.userString} STRING
                {depthChart.userAutoPromoted ? ' (NEXT MAN UP!)' : ''}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {depthChart.groups.map((grp) => (
              <WireBox
                key={grp.position}
                title={`${grp.position} · ${getPosFullName(grp.position)}`}
                rightLabel={grp.starterInjuredOrOut ? 'NEXT MAN UP!' : 'MERIT ORDER'}
              >
                <div className="space-y-1.5 pt-1">
                  {([
                    { label: '1ST STRING (STARTER)', candidate: grp.starter, badgeBg: 'bg-[#39B44A] text-white' },
                    { label: '2ND STRING (BACKUP)', candidate: grp.backup, badgeBg: 'bg-[#4A325A] text-white' },
                    { label: '3RD STRING (RESERVE)', candidate: grp.reserve, badgeBg: 'bg-[#2E1A39] text-white/80' },
                  ] as const).map((slot) => {
                    const c = slot.candidate;
                    if (!c) {
                      return (
                        <div
                          key={slot.label}
                          className="flex items-center justify-between text-[8px] text-white/40 border border-white/15 px-2 py-1.5"
                        >
                          <span>{slot.label}</span>
                          <span>VACANT</span>
                        </div>
                      );
                    }
                    const isUser = c.kind === 'USER';
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setSelectedCardId(c.id);
                        }}
                        className={`w-full text-left border-2 px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          c.isInjured || c.isBenched || c.isIneligible
                            ? 'bg-[#450A0A] border-[#EF4444]'
                            : isUser
                              ? 'bg-[#0C3E8F] border-[#E8C14B]'
                              : 'bg-[#2E1A39]/85 border-white/40 hover:border-white'
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span className={`px-1.5 py-0.5 text-[7px] shrink-0 border border-black ${slot.badgeBg}`}>
                            {c.stringNum === 1 ? '1ST' : c.stringNum === 2 ? '2ND' : '3RD'}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[8px] text-white truncate flex items-center gap-1.5">
                              <span>
                                #{c.jersey} {c.name.toUpperCase()}
                              </span>
                              {isUser && (
                                <span className="px-1 bg-[#E8C14B] text-black text-[6px]">YOU</span>
                              )}
                              {c.autoPromoted && (
                                <span className="px-1 bg-[#39B44A] text-white text-[6px]">NEXT MAN UP</span>
                              )}
                            </div>
                            <div className="text-[7px] text-white/70 truncate mt-0.5">
                              {slot.label} · COND {c.condition}%
                              {c.promotedOverName ? ` · FILLING FOR ${c.promotedOverName.toUpperCase()}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {c.isInjured ? (
                            <span className="px-1.5 py-0.5 bg-[#EF4444] text-white text-[7px] border border-white">
                              INJ ({c.injuryWeeks} WK)
                            </span>
                          ) : c.ineligibleReason ? (
                            <span className="px-1.5 py-0.5 bg-[#B91C1C] text-white text-[7px] border border-white">
                              {c.ineligibleReason}
                            </span>
                          ) : null}
                          <span className="text-[8px] text-[#E8C14B] tabular-nums">
                            {c.rating.toFixed(1)}★
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </WireBox>
            ))}
          </div>
        </div>
      )}

      {/* PLAYER ATTRIBUTES / LEVEL UP & PRACTICE DRILLS SUB-VIEW */}
      {rosterSubTab === 'PLAYER_DRILLS' && (
        <div className="my-3 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto pr-1">
          {!isCoach && (
            <WireBox
              title={`PLAYER ATTRIBUTES · ${save.player.skillPoints} SP`}
              rightLabel={`${save.player.starRating.toFixed(1)}★ · #${depthChart.userString} STRING`}
              className="lg:col-span-5"
            >
              <div className="space-y-2.5 pt-1">
                {(['skill', 'speed', 'strength', 'stamina', 'footballIq', 'clutch'] as (keyof PlayerAttributes)[]).map(
                  (attr) => {
                    const val = save.player.attributes[attr] ?? 5;
                    const maxVal = save.player.maxAttributes[attr] ?? 8;
                    const lbl =
                      attr === 'skill'
                        ? getSkillLabel(save.player.position).toUpperCase()
                        : attr === 'footballIq'
                          ? 'IQ'
                          : attr.toUpperCase();
                    return (
                      <div key={attr} className="bg-[#2E1A39] border-2 border-white/50 p-2 flex items-center gap-2.5">
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between text-[8px] text-white">
                            <span>{lbl}</span>
                            <span className="text-[#E8C14B]">
                              {val}/{maxVal}
                            </span>
                          </div>
                          <TrackBar value={val} cap={maxVal} max={10} heightClass="h-4" />
                        </div>
                        <button
                          type="button"
                          disabled={!onUpdateSave || save.player.skillPoints <= 0 || val >= maxVal}
                          onClick={() => {
                            if (!onUpdateSave || save.player.skillPoints <= 0 || val >= maxVal) return;
                            retroAudio.play('starrating');
                            const next: CareerSave = JSON.parse(JSON.stringify(save));
                            next.player.attributes[attr] = (next.player.attributes[attr] ?? 5) + 1;
                            next.player.skillPoints -= 1;
                            next.player.starRating = calculateStarRating(next.player.attributes, next.player.position);
                            next.depthChartString = computeDepthChart(next).userString;
                            onUpdateSave(next);
                          }}
                          className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1.5 text-[9px] disabled:opacity-35"
                        >
                          +1
                        </button>
                      </div>
                    );
                  }
                )}
              </div>
            </WireBox>
          )}

          <WireBox
            title={isCoach ? 'TEAM PRACTICE & 2-MINUTE DRILL' : 'TRAINING FIELD & 2-MINUTE DRILL'}
            rightLabel={`REPS ${repsLeft}/${MAX_WEEKLY_TRAINING_REPS}`}
            className={isCoach ? 'lg:col-span-12' : 'lg:col-span-7'}
          >
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[8px] bg-[#2E1A39] border border-white/40 px-3 py-2">
                <span>
                  {isCoach
                    ? `MORALE ${Math.round(save.player.morale)}% · HC LVL ${save.player.level}`
                    : `COND ${currentCond}%${save.era !== 'NFL' ? ` · GPA ${currentGpa.toFixed(2)}` : ''}`}
                </span>
                <span className="text-[#E8C14B]">
                  {repsLeft > 0 ? `${repsLeft} WEEKLY REPS LEFT` : 'CAP REACHED — PLAY GAME TO RESET'}
                </span>
              </div>

              {isCoach ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {COACH_PRACTICE_SESSIONS.map((cs) => {
                    const locked = repsLeft <= 0 || !onUpdateSave;
                    return (
                      <button
                        key={cs.id}
                        type="button"
                        disabled={locked}
                        onClick={() => {
                          if (!onUpdateSave || repsLeft <= 0) return;
                          if (cs.isLiveScrimmage) {
                            const d = HUB_PRACTICE_DRILLS[4];
                            retroAudio.play('click');
                            const prep = prepareRetroBowlPracticeDrill({
                              teamId: save.teamId,
                              position: save.player.position,
                              drillType: d.drillType,
                              practiceSequence: d.sequence,
                              customField: save.customField,
                              uniformChoice: save.uniformChoice,
                              playerFirstName: save.player.firstName,
                              playerLastName: save.player.lastName,
                              playerJersey: save.player.jersey,
                              playerSkinTone: save.player.skinTone,
                              playerAttributes: {
                                speed: save.player.attributes.speed,
                                strength: save.player.attributes.strength,
                                skill: save.player.attributes.skill,
                                stamina: save.player.attributes.stamina,
                                footballIq: save.player.attributes.footballIq ?? 5,
                                clutch: save.player.attributes.clutch ?? 5,
                              },
                              musicEnabled: save.musicEnabled ?? true,
                              sfxEnabled: save.sfxEnabled ?? true,
                              camZoom: save.camZoom !== 'NORMAL',
                            });
                            setLivePracticeSession({
                              drillType: d.drillType,
                              sequence: d.sequence,
                              snapshot: prep.snapshot,
                              config: prep.config,
                              title: cs.title,
                              condCost: 0,
                              gpaCost: 0,
                            });
                            return;
                          }
                          retroAudio.play('starrating');
                          const drillXpBonusPct = Math.max(0, (fo.trainingLevel - 1) * 4);
                          const { next, summary } = applyCoachTeamPracticeSession(
                            save,
                            cs.id,
                            drillXpBonusPct
                          );
                          onUpdateSave(next);
                          setDrillBanner(summary);
                        }}
                        className={`rb-pixel-btn p-3 text-left flex flex-col justify-between gap-2 disabled:opacity-45 ${cs.btnBg}`}
                      >
                        <div>
                          <div className="text-[9px]">
                            {cs.title} {locked ? '(CAP)' : '▶'}
                          </div>
                          <div className="text-[7px] opacity-85 mt-1 leading-relaxed">{cs.subtitle}</div>
                        </div>
                        <div className="text-[7px] pt-1.5 border-t border-current/25">
                          {cs.effectLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HUB_PRACTICE_DRILLS.map((d) => {
                    const effCondCost = Math.max(2, d.condCost - rehabReduction);
                    const tooTired = currentCond < effCondCost || currentCond < 12;
                    const locked = repsLeft <= 0 || tooTired || hasAcademicBlock;
                    const costText =
                      save.era !== 'NFL'
                        ? `+${d.xpBase} XP · -${effCondCost} COND · -${d.gpaCost.toFixed(2)} GPA`
                        : `+${d.xpBase} XP · -${effCondCost} COND`;
                    return (
                      <button
                        key={d.sequence}
                        type="button"
                        disabled={locked}
                        onClick={() => {
                          retroAudio.play('click');
                          const prep = prepareRetroBowlPracticeDrill({
                            teamId: save.teamId,
                            position: save.player.position,
                            drillType: d.drillType,
                            practiceSequence: d.sequence,
                            customField: save.customField,
                            uniformChoice: save.uniformChoice,
                            playerFirstName: save.player.firstName,
                            playerLastName: save.player.lastName,
                            playerJersey: save.player.jersey,
                            playerSkinTone: save.player.skinTone,
                            playerAttributes: {
                              speed: save.player.attributes.speed,
                              strength: save.player.attributes.strength,
                              skill: save.player.attributes.skill,
                              stamina: save.player.attributes.stamina,
                              footballIq: save.player.attributes.footballIq ?? 5,
                              clutch: save.player.attributes.clutch ?? 5,
                            },
                            musicEnabled: save.musicEnabled ?? true,
                            sfxEnabled: save.sfxEnabled ?? true,
                            camZoom: save.camZoom !== 'NORMAL',
                          });
                          setLivePracticeSession({
                            drillType: d.drillType,
                            sequence: d.sequence,
                            snapshot: prep.snapshot,
                            config: prep.config,
                            title: d.title,
                            condCost: effCondCost,
                            gpaCost: save.era !== 'NFL' ? d.gpaCost : 0,
                          });
                        }}
                        className={`rb-pixel-btn p-3 text-left flex flex-col justify-between gap-2 disabled:opacity-45 ${d.btnBg}`}
                      >
                        <div>
                          <div className="text-[9px]">
                            {d.title} {locked ? '(LOCKED)' : '▶'}
                          </div>
                          <div className="text-[7px] opacity-85 mt-1 leading-relaxed">{d.subtitle}</div>
                        </div>
                        <div className="text-[7px] pt-1.5 border-t border-current/25">
                          {tooTired && repsLeft > 0 && !hasAcademicBlock
                            ? `NEED ${effCondCost}%+ CONDITION`
                            : costText}
                        </div>
                      </button>
                    );
                  })}

                  {/* Condition-Boosting Recovery & Film Sessions */}
                  {(
                    [
                      {
                        id: 'RECOVERY',
                        title: 'RECOVERY & STRETCH',
                        subtitle: 'ICE BATH, MOBILITY WORK & LIGHT RECOVERY TO RECHARGE LEGS',
                        condGain: 16 + rehabReduction * 2,
                        xpGain: 25,
                        moraleGain: 4,
                        trustGain: 0,
                        btnBg: 'bg-[#0F766E] text-white',
                      },
                      {
                        id: 'FILM_WALKTHROUGH',
                        title: 'FILM & WALKTHROUGH',
                        subtitle: 'MENTAL REPS, PLAYBOOK STUDY & LIGHT JOG THROUGH FORMATIONS',
                        condGain: 10 + rehabReduction,
                        xpGain: 45,
                        moraleGain: 2,
                        trustGain: 3,
                        btnBg: 'bg-[#1D4ED8] text-white',
                      },
                    ] as const
                  ).map((rec) => {
                    const locked = repsLeft <= 0 || !onUpdateSave;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        disabled={locked}
                        onClick={() => {
                          if (!onUpdateSave || repsLeft <= 0) return;
                          retroAudio.play('success');
                          const next: CareerSave = JSON.parse(JSON.stringify(save));
                          const curReps =
                            typeof next.weeklyTrainingRepsUsed === 'number'
                              ? Math.max(0, next.weeklyTrainingRepsUsed)
                              : next.weeklyTrainingDone
                                ? 1
                                : 0;
                          const nextReps = Math.min(MAX_WEEKLY_TRAINING_REPS, curReps + 1);
                          next.weeklyTrainingRepsUsed = nextReps;
                          next.weeklyTrainingDone = nextReps >= MAX_WEEKLY_TRAINING_REPS;
                          next.player.condition = Math.min(100, Math.round((Number(next.player.condition) || 90) + rec.condGain));
                          if (next.player.injuryWeeks === 1 && (next.player.injuryType === 'Rest / Soreness' || next.player.injuryType === 'Load Mgmt Rest')) {
                            next.player.injuryWeeks = 0;
                            next.player.injuryType = '';
                          }
                          next.player.morale = Math.min(100, Math.round(next.player.morale + rec.moraleGain));
                          if (rec.trustGain > 0) {
                            next.player.relationships.coach = Math.min(100, next.player.relationships.coach + rec.trustGain);
                          }
                          const drillXpBonusPct = Math.max(0, (fo.trainingLevel - 1) * 4);
                          const finalXp = Math.round(rec.xpGain * (1 + drillXpBonusPct / 100));
                          next.player.xp += finalXp;
                          let gainedSp = 0;
                          while (next.player.xp >= next.player.xpToNext) {
                            next.player.xp -= next.player.xpToNext;
                            next.player.level += 1;
                            next.player.skillPoints += 1;
                            gainedSp += 1;
                            next.player.xpToNext = calcNextLevelXp(next.player.xpToNext);
                          }
                          onUpdateSave(next);
                          setDrillBanner(
                            `${rec.title}: +${rec.condGain} COND · +${finalXp} XP${rec.trustGain ? ` · +${rec.trustGain} TRUST` : ''}${gainedSp > 0 ? ` · +${gainedSp} SP!` : ''}`
                          );
                        }}
                        className={`rb-pixel-btn p-3 text-left flex flex-col justify-between gap-2 disabled:opacity-45 ${rec.btnBg}`}
                      >
                        <div>
                          <div className="text-[9px]">
                            {rec.title} {locked ? '(LOCKED)' : '✚'}
                        </div>
                        <div className="text-[7px] opacity-90 mt-1 leading-relaxed">{rec.subtitle}</div>
                      </div>
                      <div className="text-[7px] pt-1.5 border-t border-current/25 text-[#A7F3D0]">
                        {isCoach
                          ? `+${rec.xpGain} COACH XP · +${rec.moraleGain}% MORALE`
                          : `+${rec.condGain} COND · +${rec.xpGain} XP${rec.trustGain ? ` · +${rec.trustGain} TRUST` : ''}`}
                      </div>
                    </button>
                  );
                })}
              </div>
              )}
            </div>
          </WireBox>
        </div>
      )}

      {/* ROSTER 2x5 TRADING CARD GRID SUB-VIEW */}
      {rosterSubTab === 'ROSTER' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 my-auto py-4 items-center">
          {/* Left Sidebar */}
          <div className="lg:col-span-2 flex lg:flex-col items-center justify-between lg:justify-center gap-4">
            <div className="text-center text-[8px] space-y-1">
              <div className="text-white/80">ACTIVE</div>
              <div className="text-[#E8C14B]">
                {activeCount} / {rosterCap}
              </div>
            </div>

            <div className="flex lg:flex-col gap-2">
              <button
                type="button"
                onClick={() => setRosterSubTab('DEPTH_CHART')}
                className="rb-pixel-btn bg-[#4A325A] text-[#E8C14B] px-3 py-2 text-[8px]"
              >
                DEPTH CHART
              </button>
              <button
                type="button"
                onClick={() => setViewMode('SCHEDULE')}
                className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-2 text-[8px]"
              >
                SCHEDULE
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onBack) onBack();
                }}
                className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-2 text-[8px]"
              >
                HOME
              </button>
            </div>
          </div>

          {/* 2x5 Trading Card Grid */}
          <div className="lg:col-span-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {pageCards.map((card) => {
              const hdrBg = getHeaderUnitColor(card.position);
              const condColor =
                card.condition >= 75 ? '#39B44A' : card.condition >= 45 ? '#E8C14B' : '#EF4444';
              const depthInfo = stringByPlayerId.get(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setSelectedCardId(card.id);
                  }}
                  className={`rb-notched-card ${
                    card.injuryWeeks > 0
                      ? 'border-[#EF4444]'
                      : card.kind === 'USER'
                        ? 'border-[#E8C14B]'
                        : 'border-white'
                  } overflow-hidden flex flex-col text-left cursor-pointer hover:-translate-y-0.5 transition-transform bg-[#52525B]`}
                >
                  {/* Top Colored Unit Header */}
                  <div
                    className="w-full p-2 flex flex-col items-center relative"
                    style={{ backgroundColor: hdrBg }}
                  >
                    <div className="w-full flex items-start justify-between">
                      <div className="flex flex-col gap-1">
                        <span className="text-[9px] text-white rb-shadow leading-none">
                          {card.position}
                        </span>
                        <span className="bg-black/80 border border-white px-1 py-0.5 text-[7px] text-[#E8C14B] leading-none">
                          {card.classLabel} · {depthInfo ? `#${depthInfo.stringNum}` : ''}
                        </span>
                      </div>
                      <MoraleFace morale={card.morale} size={18} />
                    </div>

                    {card.injuryWeeks > 0 && (
                      <div className="mt-1 w-full bg-[#DC2626] border border-white px-1 py-0.5 text-center text-[7px] text-white">
                        INJ ({card.injuryWeeks} WK)
                      </div>
                    )}

                    <div className="mt-1">
                      <PixelPortrait
                        skinTone={card.skinTone}
                        hairColor={card.hairColor}
                        faceStyle={card.faceStyle}
                        jerseyColor={activeUni.shirt}
                        sleeveColor={activeUni.sleeve}
                        helmetColor={activeUni.helmet}
                        jerseyNumber={card.jersey}
                        size={52}
                      />
                    </div>
                  </div>

                  {/* Bottom Dark-Gray Nameplate + Stars + Condition Strip */}
                  <div className="w-full bg-[#52525B] px-2 py-2 flex flex-col items-center gap-1 border-t-2 border-black">
                    <div className="text-[9px] text-white truncate max-w-full rb-shadow">
                      {card.lastName.slice(0, 9)}
                    </div>
                    <PixelStars rating={card.rating} />
                  </div>
                  <div className="w-full h-1.5 bg-black">
                    <div
                      className="h-full"
                      style={{ width: `${Math.max(10, card.condition)}%`, backgroundColor: condColor }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Strip matching Screenshot */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 items-center">
        {onBack && (
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={onBack}
              className="rb-pixel-btn bg-white text-[#062B66] px-4 py-2.5 text-xs w-full"
            >
              ◀ HOME
            </button>
          </div>
        )}
        <WireBox
          title={
            save.era === 'NFL'
              ? `SALARY CAP · $${fo.salaryCapM}M`
              : isCoach
                ? 'RECRUITING & NIL BUDGET'
                : `REHAB LVL ${fo.rehabLevel} · INJ ${injuredList.length}`
          }
          className={onBack ? 'md:col-span-4' : 'md:col-span-6'}
        >
          <TrackBar value={8} max={10} cap={10} heightClass="h-4" />
        </WireBox>

        <WireBox title={isCoach ? 'TEAM MORALE' : 'MORALE'} className="md:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-[#E8C14B]">{Math.round(save.player.morale)}%</span>
            <MoraleFace morale={save.player.morale} size={18} />
          </div>
        </WireBox>

        <WireBox title="OFFENSE" className="md:col-span-2">
          <PixelStars rating={myTeam.offense / 2} color="#38BDF8" />
        </WireBox>

        <WireBox title="DEFENSE" className="md:col-span-2">
          <PixelStars rating={myTeam.defense / 2} color="#EF4444" />
        </WireBox>
      </div>
    </div>
  );
};
