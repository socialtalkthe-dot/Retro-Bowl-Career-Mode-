import React, { useMemo, useState } from 'react';
import {
  BroadcastNetwork,
  CareerSave,
  CfpBracketSize,
  CommissionerFixture,
  PlayClockSeconds,
} from '../../types/career';
import {
  COLLEGE_TEAMS,
  formatDivisionTitle,
  getTeamById,
  getTeamByIdForEra,
  getTeamsForEra,
  NFL_TEAMS,
} from '../../data/teams';
import { REAL_ROSTERS_BY_TEAM } from '../../data/realRosters';
import {
  advanceCommissionerWeek,
  generateCommissionerWeekFixtures,
  recordCommissionerLiveGame,
  updateCommissionerRules,
} from '../../engine/careerEngine';
import { buildDefaultFieldConfig } from '../../engine/fieldDesigner';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelPortrait } from '../shared/PixelPortrait';
import { WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface CommissionerHubViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onOpenOptions: () => void;
  onSaveAndExit: () => void;
  onOpenSaveSlots: () => void;
}

type CommTab = 'WATCH_GAMES' | 'STANDINGS_STATS' | 'LEAGUE_MEETINGS';

export const CommissionerHubView: React.FC<CommissionerHubViewProps> = ({
  save,
  onUpdateSave,
  onOpenOptions,
  onSaveAndExit,
  onOpenSaveSlots,
}) => {
  const [commTab, setCommTab] = useState<CommTab>('WATCH_GAMES');
  const [standingsSearch, setStandingsSearch] = useState('');
  const [selectedConfFilter, setSelectedConfFilter] = useState<string>('ALL');
  const [statLeaderFilter, setStatLeaderFilter] = useState<'PASS' | 'RUSH' | 'REC'>('PASS');
  const [liveWatch, setLiveWatch] = useState<{
    fixture: CommissionerFixture;
    snapshot: RetroBowlSaveSnapshot;
  } | null>(null);
  const [preferredNetwork, setPreferredNetwork] = useState<BroadcastNetwork>(
    save.preferredNetwork || 'ESPN'
  );

  const era = save.era === 'RETIRED' ? 'NFL' : save.era;
  const cfg = save.commissionerConfig ?? {
    injuryRate: 'NORMAL' as const,
    weatherRate: 'NORMAL' as const,
    capMultiplier: 1.0,
    overtimeMode: era === 'COLLEGE' ? ('COLLEGE' as const) : ('NFL' as const),
    pointSpreadsEnabled: era !== 'HIGH_SCHOOL',
    teamOvrOverrides: {},
    rulesLog: [],
  };
  const overrides = cfg.teamOvrOverrides ?? {};
  const fixtures = save.commissionerFixtures ?? [];
  const anchorTeam = getTeamByIdForEra(save.teamId, era, save.selectedState);

  const eraTeamsPool = useMemo(() => {
    if (era === 'NFL') return NFL_TEAMS;
    if (era === 'COLLEGE') return COLLEGE_TEAMS;
    return getTeamsForEra('HIGH_SCHOOL', save.selectedState);
  }, [era, save.selectedState]);

  const conferences = useMemo(() => {
    const list = Array.from(new Set(eraTeamsPool.map((t) => t.conference))).filter(Boolean);
    return ['ALL', ...list.slice(0, 14)];
  }, [eraTeamsPool]);

  const standingsList = useMemo(() => {
    const q = standingsSearch.trim().toLowerCase();
    return eraTeamsPool
      .filter((t) => {
        if (selectedConfFilter !== 'ALL' && t.conference !== selectedConfFilter) return false;
        if (q && !t.name.toLowerCase().includes(q) && !t.shortName.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .map((t) => {
        const row = save.standings?.[t.id] ?? {
          teamId: t.id,
          wins: 0,
          losses: 0,
          ties: 0,
          pointsFor: 0,
          pointsAgainst: 0,
        };
        const effOff = overrides[t.id]?.offense ?? t.offense;
        const effDef = overrides[t.id]?.defense ?? t.defense;
        return {
          team: t,
          row,
          effOff,
          effDef,
          ovr: Math.round(((effOff + effDef) / 2) * 10) / 10,
        };
      })
      .sort((a, b) => {
        if (b.row.wins !== a.row.wins) return b.row.wins - a.row.wins;
        const diffA = a.row.pointsFor - a.row.pointsAgainst;
        const diffB = b.row.pointsFor - b.row.pointsAgainst;
        if (diffB !== diffA) return diffB - diffA;
        return b.ovr - a.ovr;
      });
  }, [eraTeamsPool, standingsSearch, selectedConfFilter, save.standings, overrides]);

  // Deterministic League Stat Leaders driven by actual team pointsFor + real roster stars
  const leagueStatLeaders = useMemo(() => {
    const posTarget = statLeaderFilter === 'PASS' ? 'QB' : statLeaderFilter === 'RUSH' ? 'RB' : 'WR';
    const weeksPlayed = Math.max(1, save.week - 1);
    return standingsList.slice(0, 18).map((entry, idx) => {
      const realRoster = REAL_ROSTERS_BY_TEAM[entry.team.id] ?? [];
      const star =
        realRoster.find((p) => p.p === posTarget && p.f !== 'TBD') ??
        realRoster[0];
      const playerName = star ? `${star.f} ${star.l}` : `${entry.team.shortName} ${posTarget}1`;
      const ratingBoost = star ? star.r : Math.max(3, Math.round(entry.effOff / 2));
      const pf = Math.max(weeksPlayed * 14, entry.row.pointsFor);
      const yards =
        statLeaderFilter === 'PASS'
          ? Math.round(pf * 11.4 + ratingBoost * 110 + weeksPlayed * 95)
          : statLeaderFilter === 'RUSH'
            ? Math.round(pf * 4.8 + ratingBoost * 62 + weeksPlayed * 42)
            : Math.round(pf * 4.5 + ratingBoost * 58 + weeksPlayed * 40);
      const tds =
        statLeaderFilter === 'PASS'
          ? Math.max(weeksPlayed, Math.round(pf / 11.5 + ratingBoost * 0.7))
          : Math.max(1, Math.round(pf / 24 + ratingBoost * 0.4));
      return {
        rank: idx + 1,
        playerName,
        team: entry.team,
        yards,
        tds,
      };
    });
  }, [standingsList, statLeaderFilter, save.week]);

  const handleLaunchWatchGame = (fixture: CommissionerFixture) => {
    retroAudio.play('click');
    const homeTeam = getTeamByIdForEra(fixture.homeTeamId, era, save.selectedState);
    const awayTeam = getTeamByIdForEra(fixture.awayTeamId, era, save.selectedState);
    const customField = buildDefaultFieldConfig(homeTeam, 'SUN');
    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: homeTeam.id,
      teamBId: awayTeam.id,
      position: 'QB',
      quarterLength: save.quarterLength,
      playClockSeconds: save.playClockSeconds ?? 25,
      difficulty: save.difficulty,
      isHome: true,
      uniformChoice: 'home',
      controlMode: 'CPU_VS_CPU',
      playBothSides: false,
      customField,
    });
    if (fixture.network) {
      setPreferredNetwork(fixture.network);
    }
    setLiveWatch({
      fixture,
      snapshot: prep.snapshot,
    });
  };

  if (liveWatch) {
    const homeTeam = getTeamByIdForEra(liveWatch.fixture.homeTeamId, era, save.selectedState);
    const awayTeam = getTeamByIdForEra(liveWatch.fixture.awayTeamId, era, save.selectedState);
    const homeRow = save.standings?.[homeTeam.id];
    const awayRow = save.standings?.[awayTeam.id];
    const customField = buildDefaultFieldConfig(homeTeam, 'SUN');
    return (
      <RetroBowlEngineFrame
        era={era}
        title="COMMISSIONER BROADCAST"
        eraLabel={`COMMISSIONER WATCH · WK ${save.week}`}
        myTeam={homeTeam}
        oppTeam={awayTeam}
        awayRecord={awayRow ? `${awayRow.wins}-${awayRow.losses}` : '0-0'}
        homeRecord={homeRow ? `${homeRow.wins}-${homeRow.losses}` : '0-0'}
        isHome
        uniformChoice="home"
        controlMode="CPU_VS_CPU"
        playBothSides={false}
        playerName={`${save.player.firstName} ${save.player.lastName}`}
        jersey={0}
        position="QB"
        starRating={5}
        quarterMinutes={save.quarterLength}
        playClockSeconds={save.playClockSeconds ?? 25}
        weatherLabel={customField.atmosphere}
        difficultyLabel={save.difficulty.toUpperCase()}
        quarterLengthLabel={
          save.quarterLength === 2 ? '2:00' : save.quarterLength === 3 ? '3:00' : '2:30'
        }
        customField={customField}
        preferredNetwork={preferredNetwork}
        onChangeNetwork={setPreferredNetwork}
        week={save.week}
        initialSnapshot={liveWatch.snapshot}
        initialSidelineWatch
        onSyncCompletedMatch={(homePts, awayPts) => {
          const updated = recordCommissionerLiveGame(save, liveWatch.fixture.id, awayPts, homePts);
          onUpdateSave(updated);
          setLiveWatch(null);
        }}
        onAbort={() => setLiveWatch(null)}
      />
    );
  }

  const handleRuleVote = (
    ruleTitle: string,
    ruleSummary: string,
    savePatch: Partial<CareerSave>,
    configPatch?: Partial<NonNullable<CareerSave['commissionerConfig']>>
  ) => {
    retroAudio.play('success');
    onUpdateSave(
      updateCommissionerRules(save, {
        savePatch,
        configPatch,
        ruleTitle,
        ruleSummary,
      })
    );
  };

  const adjustTeamStrength = (teamId: string, dOff: number, dDef: number) => {
    retroAudio.play('click');
    const t = getTeamByIdForEra(teamId, era, save.selectedState);
    const curOff = overrides[teamId]?.offense ?? t.offense;
    const curDef = overrides[teamId]?.defense ?? t.defense;
    const nextOff = Math.max(2, Math.min(10, curOff + dOff));
    const nextDef = Math.max(2, Math.min(10, curDef + dDef));
    onUpdateSave(
      updateCommissionerRules(save, {
        configPatch: {
          teamOvrOverrides: {
            ...overrides,
            [teamId]: { offense: nextOff, defense: nextDef },
          },
        },
        ruleTitle: `COMPETITION COMMITTEE: ${t.shortName} RATINGS`,
        ruleSummary: `Adjusted ${t.name} to OFF ${nextOff} / DEF ${nextDef}.`,
      })
    );
  };

  return (
    <div
      className="min-h-full w-full bg-[#24142E] text-white p-4 sm:p-6 flex flex-col gap-5 select-none"
      style={{ ['--rb-stage-bg' as string]: '#392751' }}
    >
      {/* Top Commissioner Header */}
      <div className="max-w-[1180px] w-full mx-auto bg-[#392751] border-4 border-[#9E84B3] p-4 shadow-[0_6px_0_#140A1A] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <PixelPortrait
            skinTone={save.player.skinTone}
            hairColor={save.player.hairColor}
            faceStyle={save.player.faceStyle}
            jerseyColor={anchorTeam.uniforms.home.shirt}
            sleeveColor={anchorTeam.uniforms.home.sleeve}
            helmetColor={anchorTeam.uniforms.home.helmet}
            isCoach
            size={56}
          />
          <div className="min-w-0">
            <div className="text-[9px] text-[#38BDF8] tracking-wider">
              COMMISSIONER OFFICE · {era.replace('_', ' ')}
            </div>
            <h1 className="text-sm sm:text-xl text-white rb-shadow truncate">
              {save.player.firstName.toUpperCase()} {save.player.lastName.toUpperCase()}
            </h1>
            <div className="text-[8px] text-[#E8C14B] mt-0.5 tabular-nums">
              SEASON {save.seasonNumber} · WEEK {save.week}/{save.totalWeeks} · OVERTIME: {cfg.overtimeMode}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenOptions}
            className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-2 text-[9px]"
          >
            OPTIONS
          </button>
          <button
            type="button"
            onClick={onOpenSaveSlots}
            className="rb-pixel-btn bg-[#2E1A39] text-[#E8C14B] px-3 py-2 text-[9px]"
          >
            SAVES
          </button>
          <button
            type="button"
            onClick={onSaveAndExit}
            className="rb-pixel-btn bg-[#C82323] text-white px-3 py-2 text-[9px]"
          >
            ◀ EXIT
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="max-w-[1180px] w-full mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'WATCH_GAMES', label: 'WATCH GAMES' },
              { id: 'STANDINGS_STATS', label: 'STANDINGS & STATS' },
              { id: 'LEAGUE_MEETINGS', label: 'LEAGUE MEETINGS' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setCommTab(t.id);
              }}
              className={`rb-pixel-btn px-4 py-2 text-[9px] ${
                commTab === t.id
                  ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                  : 'bg-[#2E1A39] text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            retroAudio.play('success');
            onUpdateSave(advanceCommissionerWeek(save));
          }}
          className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-5 py-2 text-[9px] rb-no-text-shadow"
        >
          {save.week < save.totalWeeks ? `SIM & ADVANCE TO WK ${save.week + 1} ▶` : 'CROWN CHAMPION & NEXT SEASON ▶'}
        </button>
      </div>

      {/* TAB 1: WATCH LIVE LEAGUE GAMES */}
      {commTab === 'WATCH_GAMES' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8">
            <WireBox
              title={`WEEK ${save.week} LEAGUE SLATE (${fixtures.length} MATCHUPS)`}
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/20">
                <span className="text-[8px] text-white/80">
                  SELECT ANY GAME TO WATCH LIVE BROADCAST (CPU VS CPU) OR SIM THE WEEK
                </span>
                {fixtures.every((f) => !f.played) && (
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      onUpdateSave({
                        ...save,
                        commissionerFixtures: generateCommissionerWeekFixtures(save, save.week),
                      });
                    }}
                    className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1 text-[7px]"
                  >
                    SHUFFLE SLATE
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {fixtures.map((fix) => {
                  const away = getTeamByIdForEra(fix.awayTeamId, era, save.selectedState);
                  const home = getTeamByIdForEra(fix.homeTeamId, era, save.selectedState);
                  const aRow = save.standings?.[away.id];
                  const hRow = save.standings?.[home.id];
                  return (
                    <div
                      key={fix.id}
                      className={`border-2 p-2.5 space-y-2 ${
                        fix.played
                          ? 'bg-[#1F1228] border-white/35'
                          : 'bg-[#392751] border-white shadow-[3px_3px_0_#000]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[7px]">
                        <span className="text-[#38BDF8]">{fix.network || 'ESPN'} BROADCAST</span>
                        <span className={fix.played ? 'text-[#4ADE80]' : 'text-[#E8C14B]'}>
                          {fix.played ? 'FINAL' : `WK ${fix.week} · READY`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[8px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <TeamLogo team={away} size="xs" />
                          <span className="truncate">{away.name.toUpperCase()}</span>
                          <span className="text-white/60 text-[7px] shrink-0">
                            ({aRow?.wins ?? 0}-{aRow?.losses ?? 0})
                          </span>
                        </div>
                        <span className="text-[#E8C14B] font-bold tabular-nums shrink-0">
                          {fix.played ? fix.awayScore : '@'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[8px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <TeamLogo team={home} size="xs" />
                          <span className="truncate">{home.name.toUpperCase()}</span>
                          <span className="text-white/60 text-[7px] shrink-0">
                            ({hRow?.wins ?? 0}-{hRow?.losses ?? 0})
                          </span>
                        </div>
                        <span className="text-[#E8C14B] font-bold tabular-nums shrink-0">
                          {fix.played ? fix.homeScore : ''}
                        </span>
                      </div>
                      {!fix.played && (
                        <button
                          type="button"
                          onClick={() => handleLaunchWatchGame(fix)}
                          className="rb-pixel-btn bg-[#39B44A] text-white w-full py-1.5 text-[8px]"
                        >
                          WATCH LIVE ▶
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <WireBox
              title="LEAGUE WIRE & NEWS"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-2.5"
            >
              {(save.newsFeed ?? []).slice(0, 6).map((item) => (
                <div key={item.id} className="border-b border-white/20 pb-2 last:border-b-0">
                  <div className="text-[8px] text-[#E8C14B]">
                    WK {item.week} · {item.headline.toUpperCase()}
                  </div>
                  <div className="text-[8px] text-white/80 mt-0.5 leading-relaxed normal-case">
                    {item.body}
                  </div>
                </div>
              ))}
            </WireBox>

            <WireBox
              title="CHAMPIONSHIP HISTORY"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-2"
            >
              {(save.history ?? []).length === 0 ? (
                <div className="text-[8px] text-white/70">
                  COMPLETE SEASON {save.seasonNumber} TO CROWN YOUR FIRST LEAGUE CHAMPION.
                </div>
              ) : (
                save.history.map((h) => (
                  <div key={`ch_${h.seasonNumber}`} className="text-[8px] flex justify-between gap-2">
                    <span className="text-[#E8C14B]">S{h.seasonNumber}</span>
                    <span className="truncate">{h.teamName.toUpperCase()}</span>
                    <span className="tabular-nums text-white/75">
                      {h.wins}-{h.losses}
                    </span>
                  </div>
                ))
              )}
            </WireBox>
          </div>
        </div>
      )}

      {/* TAB 2: STANDINGS, STAT LEADERS & RATING CONTROLS */}
      {commTab === 'STANDINGS_STATS' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <WireBox
              title="LEAGUE STANDINGS & TEAM OVERRIDE"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="SEARCH TEAM..."
                  value={standingsSearch}
                  onChange={(e) => setStandingsSearch(e.target.value)}
                  className="flex-1 min-w-[140px] bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-white"
                />
                <select
                  value={selectedConfFilter}
                  onChange={(e) => setSelectedConfFilter(e.target.value)}
                  className="bg-[#1D0F26] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B]"
                >
                  {conferences.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
                <div className="grid grid-cols-12 text-[7px] text-[#E8C14B] pb-1 border-b border-white/25">
                  <span className="col-span-5">RK · TEAM</span>
                  <span className="col-span-2 text-center">W-L</span>
                  <span className="col-span-2 text-center">PF/PA</span>
                  <span className="col-span-3 text-right">OFF / DEF</span>
                </div>
                {standingsList.slice(0, 60).map((entry, idx) => (
                  <div
                    key={entry.team.id}
                    className="grid grid-cols-12 items-center text-[8px] py-1 border-b border-white/10"
                  >
                    <div className="col-span-5 flex items-center gap-1.5 min-w-0">
                      <span className="w-5 text-white/65 tabular-nums">{idx + 1}</span>
                      <TeamLogo team={entry.team} size="xs" />
                      <div className="min-w-0">
                        <div className="truncate text-white">{entry.team.name.toUpperCase()}</div>
                        <div className="text-[6px] text-white/55 truncate">
                          {era === 'NFL'
                            ? formatDivisionTitle(entry.team.conference, entry.team.division)
                            : entry.team.conference}
                        </div>
                      </div>
                    </div>
                    <div className="col-span-2 text-center tabular-nums text-[#E8C14B]">
                      {entry.row.wins}-{entry.row.losses}
                    </div>
                    <div className="col-span-2 text-center tabular-nums text-white/80 text-[7px]">
                      {entry.row.pointsFor}/{entry.row.pointsAgainst}
                    </div>
                    <div className="col-span-3 flex items-center justify-end gap-1 tabular-nums text-[7px]">
                      <button
                        type="button"
                        onClick={() => adjustTeamStrength(entry.team.id, -1, 0)}
                        className="px-1 border border-white/40 bg-[#1D0F26] cursor-pointer"
                        title="Lower Offense"
                      >
                        -
                      </button>
                      <span className="text-[#38BDF8] w-4 text-center">{entry.effOff}</span>
                      <button
                        type="button"
                        onClick={() => adjustTeamStrength(entry.team.id, 1, 0)}
                        className="px-1 border border-white/40 bg-[#1D0F26] cursor-pointer"
                        title="Boost Offense"
                      >
                        +
                      </button>
                      <span className="text-white/40">/</span>
                      <button
                        type="button"
                        onClick={() => adjustTeamStrength(entry.team.id, 0, -1)}
                        className="px-1 border border-white/40 bg-[#1D0F26] cursor-pointer"
                        title="Lower Defense"
                      >
                        -
                      </button>
                      <span className="text-[#F87171] w-4 text-center">{entry.effDef}</span>
                      <button
                        type="button"
                        onClick={() => adjustTeamStrength(entry.team.id, 0, 1)}
                        className="px-1 border border-white/40 bg-[#1D0F26] cursor-pointer"
                        title="Boost Defense"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-5">
            <WireBox
              title="LEAGUE STAT LEADERS"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-3"
            >
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'PASS', label: 'PASSING' },
                    { id: 'RUSH', label: 'RUSHING' },
                    { id: 'REC', label: 'RECEIVING' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatLeaderFilter(st.id)}
                    className={`rb-pixel-btn py-1.5 text-[8px] ${
                      statLeaderFilter === st.id
                        ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                        : 'bg-[#1D0F26] text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 max-h-[55vh] overflow-y-auto pr-1">
                {leagueStatLeaders.map((ld) => (
                  <div
                    key={`${ld.team.id}_${ld.rank}`}
                    className="flex items-center justify-between gap-2 text-[8px] py-1 border-b border-white/15"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-4 text-[#E8C14B] tabular-nums">{ld.rank}.</span>
                      <TeamLogo team={ld.team} size="xs" />
                      <div className="min-w-0">
                        <div className="text-white truncate">{ld.playerName.toUpperCase()}</div>
                        <div className="text-[6px] text-white/60">{ld.team.shortName}</div>
                      </div>
                    </div>
                    <span className="tabular-nums text-[#4ADE80] shrink-0">
                      {ld.yards.toLocaleString()} YDS · {ld.tds} TD
                    </span>
                  </div>
                ))}
              </div>
            </WireBox>
          </div>
        </div>
      )}

      {/* TAB 3: LEAGUE MEETINGS & RULE VOTING */}
      {commTab === 'LEAGUE_MEETINGS' && (
        <div className="max-w-[1180px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <WireBox
              title="OWNER & COMMISSIONER LEAGUE MEETINGS"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-4"
            >
              <div className="text-[8px] text-[#E8C14B] leading-relaxed">
                PASS RULE CHANGES BELOW. ALL VOTES APPLY IMMEDIATELY TO LEAGUE GAMES, STANDINGS &amp; PLAYOFFS.
              </div>

              {/* Quarter Length */}
              <div className="space-y-1.5 border-b border-white/20 pb-3">
                <div className="text-[8px] text-white">QUARTER LENGTH RULE</div>
                <div className="grid grid-cols-3 gap-2">
                  {([2, 2.5, 3] as const).map((ql) => (
                    <button
                      key={ql}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          `QUARTER LENGTH SET TO ${ql === 2 ? '2:00' : ql === 3 ? '3:00' : '2:30'}`,
                          `All live broadcast games updated to ${ql} minute quarters.`,
                          { quarterLength: ql }
                        )
                      }
                      className={`rb-pixel-btn py-2 text-[8px] ${
                        save.quarterLength === ql
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {ql === 2 ? '2:00' : ql === 3 ? '3:00' : '2:30'} QTRS
                    </button>
                  ))}
                </div>
              </div>

              {/* Play Clock */}
              <div className="space-y-1.5 border-b border-white/20 pb-3">
                <div className="text-[8px] text-white">PLAY CLOCK TEMPO</div>
                <div className="grid grid-cols-4 gap-2">
                  {([20, 25, 30, 0] as PlayClockSeconds[]).map((pc) => (
                    <button
                      key={pc}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          pc === 0 ? 'NO PLAY CLOCK ADOPTED' : `${pc}-SECOND PLAY CLOCK`,
                          pc === 0
                            ? 'League abolished the play clock for fast-break pacing.'
                            : `Snap clock standardized to ${pc} seconds.`,
                          { playClockSeconds: pc }
                        )
                      }
                      className={`rb-pixel-btn py-2 text-[8px] ${
                        (save.playClockSeconds ?? 25) === pc
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {pc === 0 ? 'OFF' : `${pc}S`}
                    </button>
                  ))}
                </div>
              </div>

              {/* College CFP Bracket Expansion */}
              {era === 'COLLEGE' && (
                <div className="space-y-1.5 border-b border-white/20 pb-3">
                  <div className="text-[8px] text-white">CFP PLAYOFF BRACKET EXPANSION</div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {([2, 4, 8, 12, 24] as CfpBracketSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `${sz}-TEAM CFP BRACKET PASSED`,
                            `Postseason bracket updated to ${sz} qualifying teams.`,
                            { cfpPlayoffTeams: sz }
                          )
                        }
                        className={`rb-pixel-btn py-2 text-[8px] ${
                          (save.cfpPlayoffTeams ?? 12) === sz
                            ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {sz} TEAMS
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Overtime Format & Point Spreads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-white/20 pb-3">
                <div className="space-y-1.5">
                  <div className="text-[8px] text-white">OVERTIME FORMAT</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['NFL', 'COLLEGE'] as const).map((ot) => (
                      <button
                        key={ot}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `${ot} OVERTIME FORMAT`,
                            `League adopted ${ot === 'COLLEGE' ? 'college alternating shootout' : 'NFL guaranteed possession'} OT rules.`,
                            {},
                            { overtimeMode: ot }
                          )
                        }
                        className={`rb-pixel-btn py-2 text-[8px] ${
                          cfg.overtimeMode === ot
                            ? 'bg-[#38BDF8] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {ot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[8px] text-white">POINT SPREADS &amp; ODDS</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([true, false] as const).map((enabled) => (
                      <button
                        key={String(enabled)}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `POINT SPREADS ${enabled ? 'ENABLED' : 'DISABLED'}`,
                            enabled
                              ? 'Matchup pregame spreads enabled on broadcast cards.'
                              : 'Pregame point spreads hidden league-wide.',
                            { useMaxPrepsSpreads: enabled },
                            { pointSpreadsEnabled: enabled }
                          )
                        }
                        className={`rb-pixel-btn py-2 text-[8px] ${
                          cfg.pointSpreadsEnabled === enabled
                            ? 'bg-[#39B44A] text-white'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Weather & Injury Frequency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-white/20 pb-3">
                <div className="space-y-1.5">
                  <div className="text-[8px] text-white">WEATHER FREQUENCY</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['LOW', 'NORMAL', 'HIGH'] as const).map((wr) => (
                      <button
                        key={wr}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `WEATHER RATE: ${wr}`,
                            `Stadium weather volatility tuned to ${wr}.`,
                            { weatherEnabled: wr !== 'LOW' },
                            { weatherRate: wr }
                          )
                        }
                        className={`rb-pixel-btn py-1.5 text-[7px] ${
                          cfg.weatherRate === wr
                            ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {wr}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[8px] text-white">INJURY / SAFETY PROTOCOL</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['LOW', 'NORMAL', 'HIGH'] as const).map((ir) => (
                      <button
                        key={ir}
                        type="button"
                        onClick={() =>
                          handleRuleVote(
                            `INJURY RATE: ${ir}`,
                            `Player health & targeting enforcement set to ${ir}.`,
                            {},
                            { injuryRate: ir }
                          )
                        }
                        className={`rb-pixel-btn py-1.5 text-[7px] ${
                          cfg.injuryRate === ir
                            ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                            : 'bg-[#1D0F26] text-white'
                        }`}
                      >
                        {ir}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cap / NIL Scaling */}
              <div className="space-y-1.5">
                <div className="text-[8px] text-white">
                  {era === 'NFL' ? 'SALARY CAP MULTIPLIER' : era === 'COLLEGE' ? 'NIL BUDGET MULTIPLIER' : 'PROGRAM BUDGET'}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[0.85, 1.0, 1.25, 1.5].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() =>
                        handleRuleVote(
                          `FINANCE CAP SET TO ${mult}X`,
                          `Approved ${mult}x league-wide spending cap scale.`,
                          {},
                          { capMultiplier: mult }
                        )
                      }
                      className={`rb-pixel-btn py-2 text-[8px] ${
                        cfg.capMultiplier === mult
                          ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow'
                          : 'bg-[#1D0F26] text-white'
                      }`}
                    >
                      {mult}X
                    </button>
                  ))}
                </div>
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-5">
            <WireBox
              title="MEETING MINUTES & PASSED RULES"
              stageBg="#392751"
              className="bg-[#2E1A39]/90 space-y-2.5 max-h-[65vh] overflow-y-auto"
            >
              {(cfg.rulesLog ?? []).map((r) => (
                <div key={r.id} className="border-2 border-white/25 bg-[#1D0F26] p-2.5 space-y-1">
                  <div className="text-[8px] text-[#E8C14B]">
                    S{r.season} WK {r.week} · {r.title}
                  </div>
                  <div className="text-[8px] text-white/85 normal-case leading-relaxed">
                    {r.summary}
                  </div>
                </div>
              ))}
            </WireBox>
          </div>
        </div>
      )}
    </div>
  );
};
