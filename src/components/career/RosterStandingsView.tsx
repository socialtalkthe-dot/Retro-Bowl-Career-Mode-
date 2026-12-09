import React, { useEffect, useMemo, useState } from 'react';
import { CareerSave, PlayerAttributes, Position, Teammate } from '../../types/career';
import { formatDivisionTitle, getTeamById } from '../../data/teams';
import {
  calculateStarRating,
  getMoraleInfo,
  getSkillLabel,
  getTeamRank,
  POSITION_RATING_CAPS,
  sortStandingsRows,
} from '../../engine/careerEngine';
import { PixelPortrait } from '../shared/PixelPortrait';
import { TeamLogo } from '../shared/TeamLogo';
import { MoraleFace, PixelStars, TrackBar, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface RosterStandingsViewProps {
  save: CareerSave;
  initialView?: 'ROSTER' | 'LEAGUE' | 'SCHEDULE' | 'PLAYOFFS';
  onUpdateSave?: (next: CareerSave) => void;
  onBack?: () => void;
}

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
  attrs: PlayerAttributes;
  maxAttrs: PlayerAttributes;
  statsSummary: string;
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
  onUpdateSave,
  onBack,
}) => {
  const [viewMode, setViewMode] = useState<'ROSTER' | 'LEAGUE' | 'SCHEDULE' | 'PLAYOFFS'>(initialView);

  useEffect(() => {
    setViewMode(initialView);
    setSelectedCardId(null);
  }, [initialView]);
  const [pageIdx, setPageIdx] = useState(0);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showRenameInput, setShowRenameInput] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [detailNotice, setDetailNotice] = useState<string | null>(null);

  const [leagueTab, setLeagueTab] = useState<string>(() => {
    if (save.era === 'HIGH_SCHOOL') return 'HS';
    if (save.era === 'COLLEGE') return getTeamById(save.teamId).subdivision ?? 'FBS';
    return 'AFC';
  });

  const myTeam = getTeamById(save.teamId);
  const activeUni = myTeam.uniforms[save.uniformChoice];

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
      benched: false,
      attrs: save.player.attributes,
      maxAttrs: save.player.maxAttributes,
      statsSummary: `${userTotalYds} YDS · ${userTotalTDs} TD · ${Math.round(save.seasonStats.tackles)} TCK`,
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
        level: Math.max(1, Math.round(computedRating)),
        skinTone: tm.skinTone,
        hairColor: tm.hairColor,
        faceStyle: tm.faceStyle ?? tm.faceId ?? (i % 8),
        redshirt: Boolean(tm.redshirt),
        reserve: Boolean(tm.reserve),
        benched: Boolean(tm.benched),
        attrs,
        maxAttrs: max,
        statsSummary: `${Number(tm.stats?.yards) || 0} YDS · ${Number(tm.stats?.tds) || 0} TD · ${Number(tm.stats?.tackles) || 0} TCK`,
      };
    });

    return [userCard, ...tmCards];
  }, [save, userPotential]);

  const cardsPerPage = 10;
  const totalPages = Math.max(1, Math.ceil(allCards.length / cardsPerPage));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const pageCards = allCards.slice(safePage * cardsPerPage, (safePage + 1) * cardsPerPage);
  const activeCount = allCards.filter((c) => !c.benched && !c.reserve).length;
  const rosterCap = save.rosterLimit ?? (save.era === 'NFL' ? 12 : 30);

  const selectedIndex = selectedCardId ? allCards.findIndex((c) => c.id === selectedCardId) : -1;
  const selectedCard = selectedIndex >= 0 ? allCards[selectedIndex] : null;

  const updateTeammateField = (tmId: string, updater: (tm: Teammate) => Teammate) => {
    if (!onUpdateSave) return;
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.roster = next.roster.map((t) => (t.id === tmId ? updater(t) : t));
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

  // Standings grouped by division/conference for the 2-column LEAGUE wireframe screenshot
  const groupedStandings = useMemo(() => {
    const rows = Object.values(save.standings).filter((r) => {
      const t = getTeamById(r.teamId);
      if (save.era === 'NFL') {
        return t.conference.toUpperCase() === leagueTab;
      }
      if (save.era === 'COLLEGE') {
        if (leagueTab === 'FBS' || leagueTab === 'FCS' || leagueTab === 'D2') {
          return (t.subdivision ?? 'FBS') === leagueTab;
        }
        return true;
      }
      return true;
    });
    const groups = new Map<string, typeof rows>();
    rows.forEach((r) => {
      const t = getTeamById(r.teamId);
      const key =
        save.era === 'NFL'
          ? formatDivisionTitle(t.conference, t.division)
          : t.conference.toUpperCase();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(r);
    });
    const divOrder = ['EAST', 'WEST', 'NORTH', 'SOUTH'];
    return Array.from(groups.entries())
      .sort(([a], [b]) => {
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
  }, [save.standings, save.era, leagueTab]);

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
                  className="bg-[#062B66] border-2 border-white px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={handleSaveRename}
                  className="rb-pixel-btn bg-[#16A34A] text-white px-2.5 py-1 text-[8px]"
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
          <div className="my-2 border-2 border-[#4ADE80] bg-[#062B66] px-3 py-1.5 text-center text-[8px] text-[#4ADE80]">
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
            className="rb-pixel-btn bg-[#062B66] text-white px-2.5 py-6 text-sm shrink-0"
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
                  <span>{condLabel}</span>
                </div>
                {save.era !== 'NFL' && (
                  <div className="flex justify-between">
                    <span className="text-white/80">GPA:</span>
                    <span>{selectedCard.gpa.toFixed(1)}</span>
                  </div>
                )}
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
            className="rb-pixel-btn bg-[#062B66] text-white px-2.5 py-6 text-sm shrink-0"
          >
            ▶
          </button>
        </div>

        {/* Bottom 5 Action Buttons matching Screenshot */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
          <button
            type="button"
            onClick={() => {
              setSelectedCardId(null);
              setDetailNotice(null);
            }}
            className="rb-pixel-btn bg-[#062B66] text-white px-5 py-3 text-xs"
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
                  selectedCard.benched ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                }`}
              >
                {selectedCard.benched ? 'UNBENCH' : 'BENCH'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowStatsModal(true)}
              className="rb-pixel-btn bg-[#062B66] text-white px-5 py-3 text-[10px]"
            >
              STATS
            </button>
            <button
              type="button"
              onClick={handleMeetingSelected}
              className="rb-pixel-btn bg-[#062B66] text-white px-5 py-3 text-[10px]"
            >
              MEETING
            </button>
            {selectedCard.kind === 'TEAMMATE' && (
              <button
                type="button"
                onClick={handleCutSelected}
                className="rb-pixel-btn bg-[#7F1D1D] text-white px-5 py-3 text-[10px]"
              >
                CUT
              </button>
            )}
          </div>
        </div>

        {showStatsModal && (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[#062B66] border-2 border-white p-5 space-y-3">
              <div className="text-xs text-[#E8C14B]">{selectedCard.fullName.toUpperCase()}</div>
              <div className="border-2 border-white bg-[#041D48] p-3 text-[9px] text-white leading-relaxed">
                SEASON LINE: {selectedCard.statsSummary}
              </div>
              <button
                type="button"
                onClick={() => setShowStatsModal(false)}
                className="rb-pixel-btn bg-[#2855FF] text-white w-full py-2.5 text-[9px]"
              >
                CLOSE
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // LEAGUE STANDINGS / SCHEDULE / PLAYOFFS SCREEN (Matches exact "* * * LEAGUE * * *" AFC/NFC Screenshot!)
  if (viewMode !== 'ROSTER') {
    const tabsForEra =
      save.era === 'NFL'
        ? ['AFC', 'NFC']
        : save.era === 'COLLEGE'
          ? ['FBS', 'FCS', 'D2']
          : ['HS'];

    return (
      <div className="flex-1 w-full p-4 sm:p-6 flex flex-col justify-between max-w-[1160px] mx-auto select-none">
        <div className="space-y-4">
          <div className="text-center text-xs sm:text-base text-white rb-shadow">
            <span className="text-[#EF4444]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-3">
              {viewMode === 'LEAGUE' ? 'LEAGUE' : viewMode === 'SCHEDULE' ? 'SCHEDULE' : 'PLAYOFFS'}
            </span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#EF4444]">*</span>
          </div>

          {viewMode === 'LEAGUE' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {groupedStandings.map((grp) => (
                <WireBox key={grp.groupName} title={grp.groupName} rightLabel="W  L  T">
                  <div className="space-y-1.5">
                    {grp.rows.slice(0, 8).map((row) => {
                      const t = getTeamById(row.teamId);
                      const isMine = row.teamId === save.teamId;
                      return (
                        <div
                          key={row.teamId}
                          className={`flex items-center justify-between text-[9px] sm:text-[10px] ${
                            isMine ? 'text-[#E8C14B]' : 'text-white'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0 pr-2">
                            <TeamLogo team={t} size="xs" />
                            <span className="truncate">{t.name.toUpperCase()}</span>
                          </div>
                          <span className="tabular-nums shrink-0 tracking-widest">
                            {String(Number(row.wins) || 0).padStart(2, ' ')} {String(Number(row.losses) || 0).padStart(2, ' ')} {Number(row.ties) || 0}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </WireBox>
              ))}
            </div>
          )}

          {viewMode === 'SCHEDULE' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {save.schedule.map((g) => {
                const opp = getTeamById(g.opponentId);
                const oppRank = getTeamRank(save, opp.id);
                const isCurrent = g.week === save.week && !g.played;
                return (
                  <div
                    key={`${g.week}_${g.opponentId}`}
                    className={`p-3 border-2 flex items-center justify-between gap-2 ${
                      isCurrent ? 'bg-[#062B66] border-[#E8C14B]' : 'bg-[#041D48]/80 border-white'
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
          )}

          {viewMode === 'PLAYOFFS' && (
            <WireBox title="POSTSEASON PICTURE">
              <div className="space-y-2 text-[9px] text-white">
                <div className="text-[#E8C14B]">
                  {save.era === 'NFL'
                    ? 'TOP 7 PER CONFERENCE QUALIFY FOR PLAYOFFS (#1 SEED BYE)'
                    : save.era === 'COLLEGE'
                      ? 'TOP 12 FBS CFP · TOP 16 FCS · TOP 8 D2 PLAYOFFS'
                      : 'TOP 8 STATE TEAMS ADVANCE TO PLAYOFF BRACKET'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {groupedStandings.slice(0, 2).map((g) => (
                    <div key={g.groupName} className="border border-white/40 p-2.5 space-y-1">
                      <div className="text-[#E8C14B] text-[8px]">{g.groupName} LEADERS</div>
                      {g.rows.slice(0, 4).map((r, i) => {
                        const t = getTeamById(r.teamId);
                        return (
                          <div key={r.teamId} className="flex justify-between text-[8px]">
                            <span>#{i + 1} {t.shortName}</span>
                            <span>{r.wins}-{r.losses}</span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </WireBox>
          )}
        </div>

        {/* Bottom Switcher Bar matching AFC | NFC | SCHEDULE | PLAYOFFS */}
        <div className="pt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
              else setViewMode('ROSTER');
            }}
            className="rb-pixel-btn bg-[#062B66] text-white px-4 py-2.5 text-[9px]"
          >
            HOME
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {tabsForEra.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setLeagueTab(t);
                  setViewMode('LEAGUE');
                }}
                className={`rb-pixel-btn px-4 py-2.5 text-[9px] ${
                  viewMode === 'LEAGUE' && leagueTab === t
                    ? 'bg-[#E8C14B] text-black'
                    : 'bg-[#062B66] text-white'
                }`}
              >
                {t}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setViewMode('ROSTER')}
              className="rb-pixel-btn bg-[#062B66] text-white px-4 py-2.5 text-[9px]"
            >
              ROSTER
            </button>
            <button
              type="button"
              onClick={() => setViewMode('SCHEDULE')}
              className={`rb-pixel-btn px-4 py-2.5 text-[9px] ${
                viewMode === 'SCHEDULE' ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
              }`}
            >
              SCHEDULE
            </button>
            <button
              type="button"
              onClick={() => setViewMode('PLAYOFFS')}
              className={`rb-pixel-btn px-4 py-2.5 text-[9px] ${
                viewMode === 'PLAYOFFS' ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
              }`}
            >
              PLAYOFFS
            </button>
          </div>
        </div>
      </div>
    );
  }

  // AUTHENTIC 2x5 ROSTER TRADING CARD GRID SCREEN (Matches RBC 27 Roster Screenshot!)
  return (
    <div className="flex-1 w-full p-4 sm:p-5 flex flex-col justify-between max-w-[1160px] mx-auto select-none">
      {/* Top Row: [CC Pill] | ROSTER (PLAYERS X / CAP) | < 1 / 3 > */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="border-2 border-white bg-black/45 px-3 py-1.5 text-[9px] text-[#E8C14B]">
          ${(Number(save.player.cash) || 0).toLocaleString()}
        </div>

        <div className="text-center">
          <div className="text-sm sm:text-base text-white rb-shadow">ROSTER</div>
          <div className="text-[9px] text-white/90 mt-0.5">
            PLAYERS {allCards.length} / {rosterCap}
          </div>
        </div>

        <div className="flex items-center gap-3 text-[10px]">
          <button
            type="button"
            onClick={() => setPageIdx((p) => (p - 1 + totalPages) % totalPages)}
            className="rb-pixel-btn bg-[#062B66] text-white px-2.5 py-1"
          >
            &lt;
          </button>
          <span>
            {safePage + 1} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPageIdx((p) => (p + 1) % totalPages)}
            className="rb-pixel-btn bg-[#062B66] text-white px-2.5 py-1"
          >
            &gt;
          </button>
        </div>
      </div>

      {/* Main Content: Left Sidebar + 2x5 Trading Card Grid */}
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
              onClick={() => setViewMode('SCHEDULE')}
              className="rb-pixel-btn bg-[#062B66] text-white px-3 py-2 text-[8px]"
            >
              SCHEDULE
            </button>
            <button
              type="button"
              onClick={() => {
                if (onBack) onBack();
              }}
              className="rb-pixel-btn bg-[#062B66] text-white px-3 py-2 text-[8px]"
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
              card.condition >= 75 ? '#16A34A' : card.condition >= 45 ? '#E8C14B' : '#EF4444';
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setSelectedCardId(card.id);
                }}
                className={`border-2 ${
                  card.kind === 'USER' ? 'border-[#E8C14B]' : 'border-white'
                } shadow-[4px_4px_0_#000] overflow-hidden flex flex-col text-left cursor-pointer hover:-translate-y-0.5 transition-transform bg-[#52525B]`}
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
                        {card.classLabel}
                      </span>
                    </div>
                    <MoraleFace morale={card.morale} size={18} />
                  </div>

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

      {/* Bottom Strip matching Screenshot */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2">
        <WireBox
          title={save.era === 'NFL' ? `SALARY CAP · $255M` : `RECRUITING HOURS · 790H`}
          className="md:col-span-6"
        >
          <TrackBar value={8} max={10} cap={10} heightClass="h-4" />
        </WireBox>

        <WireBox title="MORALE" className="md:col-span-2">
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
