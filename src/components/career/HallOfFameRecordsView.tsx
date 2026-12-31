import React, { useMemo, useState } from 'react';
import { CareerSave, PlayerRecords } from '../../types/career';
import { getDefaultPlayerRecords } from '../../engine/careerEngine';
import { getCareerLegacyBreakdown } from '../../engine/legacyHelper';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelHomeIcon, TrackBar, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface HallOfFameRecordsViewProps {
  save: CareerSave;
  initialTab?: 'ACHIEVEMENTS' | 'RECORDS' | 'HOF' | 'TROPHY_CASE';
  onUpdateSave: (next: CareerSave) => void;
  onBack: () => void;
}

export const HallOfFameRecordsView: React.FC<HallOfFameRecordsViewProps> = ({
  save,
  initialTab = 'RECORDS',
  onUpdateSave,
  onBack,
}) => {
  const [tab, setTab] = useState<'ACHIEVEMENTS' | 'RECORDS' | 'HOF' | 'TROPHY_CASE'>(initialTab);
  const [trophyEraFilter, setTrophyEraFilter] = useState<'ALL' | 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'>('ALL');
  const [confirmReset, setConfirmReset] = useState(false);

  const records: PlayerRecords = useMemo(() => {
    const base = { ...getDefaultPlayerRecords(), ...(save.playerRecords || {}) };
    return {
      ...base,
      longestFg: Math.max(base.longestFg, Math.round(Number(save.careerStats.fgLong) || 0)),
      bestPassSeason: Math.max(base.bestPassSeason, Math.round(Number(save.seasonStats.passYards) || 0)),
      bestPassCareer: Math.max(base.bestPassCareer, Math.round(Number(save.careerStats.passYards) || 0)),
      bestRecSeason: Math.max(base.bestRecSeason, Math.round(Number(save.seasonStats.recYards) || 0)),
      bestRecCareer: Math.max(base.bestRecCareer, Math.round(Number(save.careerStats.recYards) || 0)),
      bestRushSeason: Math.max(base.bestRushSeason, Math.round(Number(save.seasonStats.rushYards) || 0)),
      bestRushCareer: Math.max(base.bestRushCareer, Math.round(Number(save.careerStats.rushYards) || 0)),
    };
  }, [save.playerRecords, save.seasonStats, save.careerStats]);

  const legacyBreakdown = useMemo(() => getCareerLegacyBreakdown(save), [save]);
  const legacyScore = legacyBreakdown.legacyScore;

  const recordRows: Array<{ label: string; value: string }> = [
    { label: 'Longest passing play', value: `${records.longestPassPlay}y` },
    { label: 'Longest rushing play', value: `${records.longestRushPlay}y` },
    { label: 'Longest passing TD', value: `${records.longestPassTd}y` },
    { label: 'Longest rushing TD', value: `${records.longestRushTd}y` },
    { label: 'Longest pass (air)', value: `${records.longestPassAir}y` },
    { label: 'Longest field goal', value: `${records.longestFg}y` },
    { label: 'Best passing game', value: `${records.bestPassGame}y` },
    { label: 'Best passing season', value: `${records.bestPassSeason}y` },
    { label: 'Best passing career', value: `${records.bestPassCareer}y` },
    { label: 'Best receiving game', value: `${records.bestRecGame}y` },
    { label: 'Best receiving season', value: `${records.bestRecSeason}y` },
    { label: 'Best receiving career', value: `${records.bestRecCareer}y` },
    { label: 'Best rushing game', value: `${records.bestRushGame}y` },
    { label: 'Best rushing season', value: `${records.bestRushSeason}y` },
    { label: 'Best rushing career', value: `${records.bestRushCareer}y` },
    { label: 'Most tackles game', value: `${records.mostTacklesGame}` },
    { label: 'Most sacks game', value: `${records.mostSacksGame}` },
    { label: 'Most INTs game', value: `${records.mostIntsGame}` },
  ];

  const handleResetRecords = () => {
    retroAudio.play('click');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.playerRecords = getDefaultPlayerRecords();
    onUpdateSave(next);
    setConfirmReset(false);
  };

  return (
    <div className="flex-1 w-full p-4 sm:p-6 flex flex-col justify-between max-w-[1040px] mx-auto select-none">
      {/* Centered Yearbook / Records Header */}
      <div className="flex items-center justify-center pb-3">
        <div className="text-center text-lg sm:text-2xl text-white tracking-widest rb-shadow">
          {tab === 'ACHIEVEMENTS'
            ? 'YEARBOOK'
            : tab === 'RECORDS'
              ? 'PLAYER RECORDS'
              : tab === 'TROPHY_CASE'
                ? 'TROPHY CASE'
                : 'PLAYER Y\'BOOK'}
        </div>
      </div>

      {/* Main White-Bordered Wireframe Box matching Yearbook screenshot */}
      {tab === 'ACHIEVEMENTS' ? (() => {
        const cs = save.careerStats;
        const wins = (save.history || []).reduce((s, h) => s + (parseInt((h.record || '0').split('-')[0], 10) || 0), 0) + (save.standings?.[save.teamId]?.wins || 0);
        const list = [
          { label: 'Make a pass', done: (cs.passComp || 0) > 0 || (cs.passAtt || 0) > 0 },
          { label: 'Score a touchdown', done: (cs.passTD || 0) + (cs.rushTD || 0) + (cs.recTD || 0) > 0 },
          { label: 'Score 3 touchdowns in a game', done: (save.achievements || []).includes('3+ TD Explosion') },
          { label: 'Score 5 touchdowns in a game', done: (save.achievements || []).includes('5+ TD Game') },
          { label: 'Score a field goal', done: (cs.fgMade || 0) > 0 },
          { label: 'Score a 25 yard field goal', done: (cs.fgLong || 0) >= 25 },
          { label: 'Score a 50 yard field goal', done: (cs.fgLong || 0) >= 50 || (save.achievements || []).includes('50+ Yard Bomb') },
          { label: 'Score a 60 yard field goal', done: (cs.fgLong || 0) >= 60 },
          { label: 'Score a 1 point conversion', done: (cs.xpMade || 0) > 0 },
          { label: 'Win a game', done: wins >= 1 || (save.achievements || []).includes('First Victory') },
          { label: 'Win 5 games', done: wins >= 5 },
          { label: 'Win 10 games', done: wins >= 10 },
          { label: 'Win 25 games', done: wins >= 25 },
          { label: 'Record 2+ INTs in a game', done: (save.achievements || []).includes('Ball Hawk (2+ INT)') },
          { label: 'Record 2+ sacks in a game', done: (save.achievements || []).includes('Sack Artist (2+ Sacks)') },
          { label: 'Win a Championship', done: (save.trophies || []).length > 0 },
        ];
        const doneCount = list.filter((i) => i.done).length;
        const pct = Math.round((doneCount / list.length) * 100);
        return (
          <WireBox
            centerLabel={`ACHIEVEMENTS ${pct}%`}
            className="flex-1 max-w-[780px] w-full mx-auto px-5 sm:px-8 pt-5 pb-5 flex flex-col min-h-0"
          >
            <div className="space-y-2.5 pt-1 overflow-y-auto max-h-[60vh]">
              {list.map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-between gap-3 text-xs sm:text-sm ${
                    item.done ? 'text-[#E8C14B]' : 'text-white/45'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.done && <span className="text-[#4ADE80] shrink-0 text-[10px]">DONE</span>}
                </div>
              ))}
            </div>
          </WireBox>
        );
      })() : tab === 'RECORDS' ? (
        <div className="flex-1 border-2 border-white bg-transparent shadow-[3px_3px_0_#000] p-5 overflow-y-auto max-h-[65vh]">
          <div className="space-y-2.5 max-w-[780px]">
            {recordRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 text-xs sm:text-sm text-white"
              >
                <span className="truncate">{row.label}</span>
                <span className="text-[#E8C14B] tabular-nums shrink-0 w-24 text-left">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'TROPHY_CASE' ? (() => {
        const awardHistory = save.awardHistory ?? [];
        const filteredAwards = awardHistory.filter(
          (a) => trophyEraFilter === 'ALL' || a.era === trophyEraFilter
        );
        return (
          <div className="flex-1 border-2 border-white bg-[#2E1A39]/75 shadow-[3px_3px_0_#000] p-4 overflow-y-auto max-h-[65vh] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/25 pb-2.5">
              <div className="text-[10px] text-[#E8C14B]">
                MULTI-TIER TROPHY CASE · {save.trophies.length} TROPHIES · {awardHistory.length} HONORS
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'ALL', label: 'ALL TIERS' },
                    { id: 'HIGH_SCHOOL', label: 'HIGH SCHOOL' },
                    { id: 'COLLEGE', label: 'COLLEGE' },
                    { id: 'NFL', label: 'PRO NFL' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setTrophyEraFilter(f.id);
                    }}
                    className={`rb-pixel-btn px-2.5 py-1 text-[8px] ${
                      trophyEraFilter === f.id ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                    }`}
                    style={trophyEraFilter === f.id ? { textShadow: 'none' } : undefined}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <WireBox title="CHAMPIONSHIP MILESTONES">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {legacyBreakdown.trophyCase.map((slot) => (
                  <div
                    key={slot.id}
                    className={`border-2 p-2.5 text-center ${
                      slot.earned
                        ? 'bg-[#14532D] border-[#4ADE80] text-white'
                        : 'bg-[#2E1A39] border-white/30 text-white/55'
                    }`}
                  >
                    <div className={`text-[9px] ${slot.earned ? 'text-[#E8C14B]' : 'text-white/60'}`}>
                      {slot.eraTag}
                    </div>
                    <div className="text-[10px] mt-1 leading-tight">{slot.label}</div>
                    <div className="text-[9px] mt-1 text-[#4ADE80]">
                      {slot.earned ? 'EARNED' : 'LOCKED'}
                    </div>
                  </div>
                ))}
              </div>
            </WireBox>

            <WireBox title="TROPHIES & RINGS">
              {save.trophies.length === 0 ? (
                <div className="text-[9px] text-white/70 py-3 text-center">
                  NO MAJOR TROPHIES EARNED YET — COMPLETE SEASONS & WIN TITLES TO FILL YOUR CASE.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {save.trophies.map((tr, i) => (
                    <div
                      key={`${tr}_${i}`}
                      className="border-2 border-[#E8C14B] bg-[#2E1A39] px-3 py-2 text-[9px] text-white flex items-center justify-between gap-2"
                    >
                      <span className="text-[#E8C14B] truncate">{tr.toUpperCase()}</span>
                      <span className="text-[#4ADE80] shrink-0 text-[8px]">TROPHY</span>
                    </div>
                  ))}
                </div>
              )}
            </WireBox>

            <WireBox title={`SEASONAL AWARDS & HONORS (${filteredAwards.length})`}>
              {filteredAwards.length === 0 ? (
                <div className="text-[9px] text-white/70 py-3 text-center">
                  FINISH A SEASON TO RECEIVE ALL-DISTRICT, ALL-STATE, ALL-CONFERENCE, HEISMAN, ALL-PRO & MVP CEREMONY HONORS.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                  {filteredAwards.map((aw) => (
                    <div
                      key={aw.id}
                      className="border-2 border-white/50 bg-[#2E1A39] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[8px]">
                        <span className="text-[#38BDF8]">
                          S{aw.season} · {aw.era.replace('_', ' ')}
                        </span>
                        <span className="px-1.5 py-0.5 bg-[#E8C14B] text-black text-[7px]">
                          {aw.level}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#E8C14B]">{aw.title.toUpperCase()}</div>
                      <div className="text-[8px] text-white/80 leading-relaxed">
                        {aw.teamName.toUpperCase()} · {aw.detail}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </WireBox>
          </div>
        );
      })() : (
        <div className="flex-1 border-2 border-white bg-[#2E1A39]/70 shadow-[3px_3px_0_#000] p-4 overflow-y-auto max-h-[65vh] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <WireBox title="LEGACY SCORE">
              <div className="text-base text-[#E8C14B] pt-1 tabular-nums">{legacyScore}</div>
            </WireBox>
            <WireBox title="MVP AWARDS">
              <div className="text-base text-white pt-1 tabular-nums">
                {Math.round(Number(save.careerStats.mvpAwards) || 0)}
              </div>
            </WireBox>
            <WireBox title="CHAMPIONSHIPS">
              <div className="text-base text-[#4ADE80] pt-1 tabular-nums">{save.trophies.length}</div>
            </WireBox>
          </div>

          <WireBox title={`HALL OF FAME METER · ${legacyBreakdown.hofPct}% (${legacyBreakdown.hofVerdict})`}>
            <div className="pt-1 space-y-2">
              <TrackBar
                value={Math.max(0, Math.round(legacyBreakdown.hofPct / 10))}
                max={10}
                cap={10}
                fillHex={legacyBreakdown.hofPct >= 60 ? '#4ADE80' : '#E8C14B'}
                heightClass="h-5"
              />
            </div>
          </WireBox>

          <WireBox title="CAREER TROPHY CASE">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {legacyBreakdown.trophyCase.map((slot) => (
                <div
                  key={slot.id}
                  className={`border-2 p-2.5 text-center ${
                    slot.earned
                      ? 'bg-[#14532D] border-[#4ADE80] text-white'
                      : 'bg-[#2E1A39] border-white/30 text-white/55'
                  }`}
                >
                  <div className={`text-[10px] ${slot.earned ? 'text-[#E8C14B]' : 'text-white/60'}`}>
                    {slot.eraTag}
                  </div>
                  <div className="text-[11px] mt-1 leading-tight">{slot.label}</div>
                  <div className="text-[10px] mt-1 text-[#4ADE80]">
                    {slot.earned ? 'UNLOCKED' : 'LOCKED'}
                  </div>
                </div>
              ))}
            </div>
          </WireBox>

          <WireBox title="HIGH SCHOOL -> COLLEGE -> NFL TIMELINE">
            <div className="space-y-2.5 pt-1">
              {legacyBreakdown.eraTimeline.map((eraNode) => (
                <div
                  key={eraNode.era}
                  className={`border p-2.5 space-y-1.5 ${
                    eraNode.isCurrent
                      ? 'border-[#E8C14B] bg-[#2E1A39]'
                      : 'border-white/30 bg-[#2E1A39]/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
                    <span className={eraNode.isCurrent ? 'text-[#E8C14B]' : 'text-white'}>
                      {eraNode.label} {eraNode.isCurrent ? '(ACTIVE)' : ''}
                    </span>
                    <span className="text-[#38BDF8] tabular-nums">
                      {Math.round(eraNode.stats?.games || 0)} G ·{' '}
                      {Math.round((eraNode.stats?.passYards || 0) + (eraNode.stats?.rushYards || 0) + (eraNode.stats?.recYards || 0))} YDS ·{' '}
                      {Math.round((eraNode.stats?.passTD || 0) + (eraNode.stats?.rushTD || 0) + (eraNode.stats?.recTD || 0))} TD
                    </span>
                  </div>
                  {eraNode.currentTeam && (
                    <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-white bg-[#2E1A39] px-2 py-1">
                      <div className="flex items-center gap-2">
                        <TeamLogo team={eraNode.currentTeam} size="xs" />
                        <span>{eraNode.currentTeam.name.toUpperCase()}</span>
                      </div>
                      <span className="text-[#E8C14B]">WK {save.week}</span>
                    </div>
                  )}
                  {eraNode.entries.map(({ entry, team }, idx) => (
                    <div
                      key={`${entry.season}_${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-white/90"
                    >
                      <div className="flex items-center gap-2">
                        <TeamLogo team={team} size="xs" />
                        <span>
                          S{entry.season ?? entry.seasonNumber ?? idx + 1} · {entry.teamName.toUpperCase()} ({entry.record})
                        </span>
                      </div>
                      <span className="text-[#E8C14B]">{entry.finish.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </WireBox>
        </div>
      )}

      {/* Bottom Action Row matching clean Yearbook screenshot */}
      <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Home"
            className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white w-12 h-12 flex items-center justify-center"
          >
            <PixelHomeIcon size={22} />
          </button>
          {tab === 'RECORDS' && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="rb-pixel-btn bg-transparent hover:bg-white/10 text-white px-4 py-2.5 text-[10px]"
            >
              RESET
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setTab('ACHIEVEMENTS');
            }}
            className={`rb-pixel-btn px-5 py-2.5 text-[10px] leading-tight ${
              tab === 'ACHIEVEMENTS' ? 'bg-[#E8C14B] text-black' : 'bg-transparent text-white hover:bg-white/10'
            }`}
            style={tab === 'ACHIEVEMENTS' ? { textShadow: 'none' } : undefined}
          >
            ACHIEVE-<br />MENTS
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setTab('RECORDS');
            }}
            className={`rb-pixel-btn px-5 py-2.5 text-[10px] leading-tight ${
              tab === 'RECORDS' ? 'bg-[#E8C14B] text-black' : 'bg-transparent text-white hover:bg-white/10'
            }`}
            style={tab === 'RECORDS' ? { textShadow: 'none' } : undefined}
          >
            PLAYER<br />RECORDS
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setTab('TROPHY_CASE');
            }}
            className={`rb-pixel-btn px-5 py-2.5 text-[10px] leading-tight ${
              tab === 'TROPHY_CASE' || tab === 'HOF' ? 'bg-[#E8C14B] text-black' : 'bg-transparent text-white hover:bg-white/10'
            }`}
            style={tab === 'TROPHY_CASE' || tab === 'HOF' ? { textShadow: 'none' } : undefined}
          >
            PLAYER<br />Y&apos;BOOK
          </button>
        </div>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-5 space-y-4 text-center">
            <div className="text-sm text-[#E8C14B]">RESET PLAYER RECORDS?</div>
            <div className="text-[11px] sm:text-xs text-white leading-relaxed">
              THIS CLEARS YOUR RECORD BOARD MILESTONES TO 0. SEASON STATS REMAIN INTACT.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rb-pixel-btn bg-[#2E1A39] text-white py-2.5 text-[11px] sm:text-xs"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleResetRecords}
                className="rb-pixel-btn bg-[#C82323] text-white py-2.5 text-[11px] sm:text-xs"
              >
                CONFIRM
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
