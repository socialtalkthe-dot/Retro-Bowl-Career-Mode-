import React, { useMemo, useRef, useState } from 'react';
import { BroadcastNetwork, LeagueTeam, PlayerAttributes, Position } from '../../types/career';
import {
  COLLEGE_TEAMS,
  getTeamById,
  HIGH_SCHOOL_TEAMS,
  NFL_TEAMS,
  resolveNormalizedTeamLogoUrl,
} from '../../data/teams';
import { HAIR_COLORS, POSITIONS, SKIN_TONES } from '../../engine/careerEngine';
import { buildDefaultFieldConfig, saveFieldPreset } from '../../engine/fieldDesigner';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import {
  buildCustomUniforms,
  createCustomLeague,
  CustomLeagueDef,
  CustomRosterPlayer,
  CustomTeamRecord,
  deleteCustomLeague,
  deleteCustomTeam,
  generateDefaultCustomRoster,
  getCustomPlayersForTeam,
  getCustomTeamLogo,
  insertCustomPlayerIntoCareerSave,
  insertCustomPlayerOntoTeam,
  listCareerSavesSummary,
  loadCustomLeagues,
  loadCustomTeamRecords,
  recordCustomLeagueResult,
  removeCustomPlayerFromTeam,
  resizeImageFileToLogoDataUrl,
  setCustomTeamLogo,
  upsertCustomTeam,
} from '../../services/customLeagueService';
import { RetroSprite } from '../shared/RetroSprite';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelPortrait } from '../shared/PixelPortrait';
import { PixelStars, WireBox } from '../shared/RetroUi';
import { RetroBowlEngineFrame } from '../game/RetroBowlEngineFrame';
import { retroAudio } from '../../audio/retroAudio';

interface CustomLeagueBuilderViewProps {
  onBack: () => void;
}

const DIFFICULTIES: Array<'Dynamic' | 'Easy' | 'Medium' | 'Hard' | 'Extreme'> = [
  'Dynamic',
  'Easy',
  'Medium',
  'Hard',
  'Extreme',
];

export const CustomLeagueBuilderView: React.FC<CustomLeagueBuilderViewProps> = ({ onBack }) => {
  const [subTab, setSubTab] = useState<'TEAMS' | 'LEAGUES'>('TEAMS');
  const [teamSubView, setTeamSubView] = useState<'TEAM_EDITOR' | 'PLAYER_CREATOR'>('TEAM_EDITOR');
  const [teamRecords, setTeamRecords] = useState<CustomTeamRecord[]>(() => loadCustomTeamRecords());
  const [leagues, setLeagues] = useState<CustomLeagueDef[]>(() => loadCustomLeagues());
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);

  // Team Editor Form State
  const [editingTeamId, setEditingTeamId] = useState<string | undefined>(undefined);
  const [teamName, setTeamName] = useState('METRO TITANS');
  const [shortName, setShortName] = useState('MTR');
  const [mascot, setMascot] = useState('TITANS');
  const [city, setCity] = useState('METRO');
  const [conference, setConference] = useState('CUSTOM');
  const [division, setDivision] = useState('NORTH');
  const [teamEra, setTeamEra] = useState<'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'>('NFL');
  const [offense, setOffense] = useState(8);
  const [defense, setDefense] = useState(8);
  const [roof, setRoof] = useState<0 | 1>(0);
  const [stadium, setStadium] = useState('TITANS DOME');
  const [helmetColor, setHelmetColor] = useState('#1D4ED8');
  const [jerseyColor, setJerseyColor] = useState('#1D4ED8');
  const [pantsColor, setPantsColor] = useState('#FFFFFF');
  const [trimColor, setTrimColor] = useState('#E8C14B');
  const [endzoneColor, setEndzoneColor] = useState('#0F172A');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [roster, setRoster] = useState<CustomRosterPlayer[]>(() =>
    generateDefaultCustomRoster('METRO TITANS')
  );
  const [teamNotice, setTeamNotice] = useState<string | null>(null);

  // Custom Player Creator State (inside Teams)
  const [cpFirstName, setCpFirstName] = useState('ACE');
  const [cpLastName, setCpLastName] = useState('MERCER');
  const [cpPosition, setCpPosition] = useState<Position>('QB');
  const [cpJersey, setCpJersey] = useState(1);
  const [cpAge, setCpAge] = useState(21);
  const [cpSkinTone, setCpSkinTone] = useState(SKIN_TONES[2]);
  const [cpHairColor, setCpHairColor] = useState(HAIR_COLORS[0]);
  const [cpFaceStyle, setCpFaceStyle] = useState(2);
  const [cpAttrs, setCpAttrs] = useState<PlayerAttributes>({
    speed: 8,
    strength: 7,
    skill: 9,
    stamina: 8,
    footballIq: 8,
    clutch: 8,
  });
  const [cpTargetMode, setCpTargetMode] = useState<'EDITOR' | 'TEAM' | 'CAREER'>('TEAM');
  const [cpTeamPoolEra, setCpTeamPoolEra] = useState<'CUSTOM' | 'NFL' | 'COLLEGE' | 'HIGH_SCHOOL'>('NFL');
  const [cpTargetTeamId, setCpTargetTeamId] = useState<string>(() => NFL_TEAMS[0].id);
  const [cpCareerSaves, setCpCareerSaves] = useState(() => listCareerSavesSummary());
  const [cpTargetSaveId, setCpTargetSaveId] = useState<string>(() => listCareerSavesSummary()[0]?.id ?? '');
  const [cpNotice, setCpNotice] = useState<string | null>(null);
  const [cpRev, setCpRev] = useState(0);

  // League Builder & Active League State
  const [selectedLeagueId, setSelectedLeagueId] = useState<string | null>(
    () => loadCustomLeagues()[0]?.id ?? null
  );
  const [leagueName, setLeagueName] = useState('SUNDAY CUSTOM BOWL');
  const [leagueEra, setLeagueEra] = useState<'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'>('NFL');
  const [leaguePoolFilter, setLeaguePoolFilter] = useState<'CUSTOM' | 'NFL' | 'COLLEGE' | 'HS'>('CUSTOM');
  const [selectedLeagueTeamIds, setSelectedLeagueTeamIds] = useState<string[]>(() => {
    const c = loadCustomTeamRecords().map((r) => r.team.id);
    if (c.length >= 4) return c.slice(0, 6);
    return [...c, ...NFL_TEAMS.slice(0, Math.max(0, 6 - c.length)).map((t) => t.id)];
  });
  const [leagueMyTeamId, setLeagueMyTeamId] = useState<string>(() => NFL_TEAMS[0].id);
  const [leaguePosition, setLeaguePosition] = useState<Position>('QB');
  const [leagueQuarterMins, setLeagueQuarterMins] = useState<2 | 2.5 | 3>(2.5);
  const [leagueDifficulty, setLeagueDifficulty] = useState<'Dynamic' | 'Easy' | 'Medium' | 'Hard' | 'Extreme'>('Dynamic');
  const [preferredNetwork, setPreferredNetwork] = useState<BroadcastNetwork>('AUTO');

  // Active Live Match inside Custom League
  const [activeMatchState, setActiveMatchState] = useState<{
    leagueId: string;
    matchId: string;
    myTeam: LeagueTeam;
    oppTeam: LeagueTeam;
    isHome: boolean;
    position: Position;
    quarterMinutes: 2 | 2.5 | 3;
    difficulty: 'Dynamic' | 'Easy' | 'Medium' | 'Hard' | 'Extreme';
    era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL';
    snapshot: RetroBowlSaveSnapshot;
  } | null>(null);

  const previewUniforms = useMemo(
    () =>
      buildCustomUniforms({
        helmet: helmetColor,
        shirt: jerseyColor,
        pants: pantsColor,
        stripe: trimColor,
        endzone: endzoneColor,
      }),
    [helmetColor, jerseyColor, pantsColor, trimColor, endzoneColor]
  );

  const previewTeam: LeagueTeam = useMemo(
    () => ({
      id: editingTeamId || 'custom_preview',
      name: teamName || 'CUSTOM TEAM',
      shortName: (shortName || 'CST').toUpperCase().slice(0, 4),
      mascot: mascot || 'HAWKS',
      city: city || 'CITY',
      conference: conference || 'CUSTOM',
      division: division || 'NORTH',
      era: teamEra,
      offense,
      defense,
      prestige: Math.round(((offense + defense) / 4) * 2) / 2,
      roof,
      rainfall: 20,
      snowfall: 10,
      uniforms: previewUniforms,
      stadium: stadium || 'STADIUM',
      logoUrl: logoUrl.trim() || undefined,
    }),
    [
      editingTeamId,
      teamName,
      shortName,
      mascot,
      city,
      conference,
      division,
      teamEra,
      offense,
      defense,
      roof,
      previewUniforms,
      stadium,
      logoUrl,
    ]
  );

  const handleLoadRecordIntoEditor = (rec: CustomTeamRecord) => {
    retroAudio.play('click');
    const t = rec.team;
    setEditingTeamId(t.id);
    setTeamName(t.name);
    setShortName(t.shortName);
    setMascot(t.mascot);
    setCity(t.city);
    setConference(t.conference);
    setDivision(t.division);
    setTeamEra(t.era);
    setOffense(t.offense);
    setDefense(t.defense);
    setRoof(t.roof === 1 ? 1 : 0);
    setStadium(t.stadium || `${t.name} Field`);
    setHelmetColor(t.uniforms.home.helmet);
    setJerseyColor(t.uniforms.home.shirt);
    setPantsColor(t.uniforms.home.pants);
    setTrimColor(t.uniforms.home.stripe);
    setEndzoneColor(t.uniforms.endzone);
    setLogoUrl(t.logoUrl || getCustomTeamLogo(t.id) || '');
    setRoster(rec.roster.length > 0 ? rec.roster : generateDefaultCustomRoster(t.name));
    setTeamNotice(null);
  };

  const handleResetEditor = () => {
    retroAudio.play('click');
    setEditingTeamId(undefined);
    setTeamName('NEW FRANCHISE');
    setShortName('NEW');
    setMascot('HAWKS');
    setCity('METRO');
    setLogoUrl('');
    setTeamNotice(null);
  };

  const handleSaveTeam = () => {
    if (!teamName.trim()) return;
    retroAudio.play('success');
    const saved = upsertCustomTeam({
      id: editingTeamId,
      name: teamName,
      shortName,
      mascot,
      city,
      conference,
      division,
      era: teamEra,
      offense,
      defense,
      roof,
      stadium,
      helmetColor,
      jerseyColor,
      pantsColor,
      trimColor,
      endzoneColor,
      logoUrl,
      roster,
    });
    setCustomTeamLogo(saved.team.id, logoUrl.trim() || null);
    const nextRecords = loadCustomTeamRecords();
    setTeamRecords(nextRecords);
    setEditingTeamId(saved.team.id);
    if (!selectedLeagueTeamIds.includes(saved.team.id)) {
      setSelectedLeagueTeamIds((prev) => [saved.team.id, ...prev].slice(0, 16));
    }
    setTeamNotice(`SAVED ${saved.team.name.toUpperCase()}!`);
  };

  const handleDeleteCustomTeam = (id: string) => {
    retroAudio.play('click');
    const next = deleteCustomTeam(id);
    setTeamRecords(next);
    if (editingTeamId === id) {
      setEditingTeamId(undefined);
    }
    setSelectedLeagueTeamIds((prev) => prev.filter((x) => x !== id));
  };

  const cpTeamChoices = useMemo(() => {
    if (cpTeamPoolEra === 'CUSTOM') return teamRecords.map((r) => r.team);
    if (cpTeamPoolEra === 'NFL') return NFL_TEAMS;
    if (cpTeamPoolEra === 'COLLEGE') return COLLEGE_TEAMS;
    return HIGH_SCHOOL_TEAMS.slice(0, 150);
  }, [cpTeamPoolEra, teamRecords]);

  const cpStarRating = useMemo(() => {
    const avg =
      (cpAttrs.speed +
        cpAttrs.strength +
        cpAttrs.skill +
        cpAttrs.stamina +
        cpAttrs.footballIq +
        cpAttrs.clutch) /
      6;
    return Math.max(1, Math.min(5, Math.round(avg) / 2));
  }, [cpAttrs]);

  const cpInsertedForSelectedTeam = useMemo(() => {
    void cpRev;
    return getCustomPlayersForTeam(cpTargetTeamId);
  }, [cpTargetTeamId, cpRev]);

  const handleCreateAndInsertPlayer = () => {
    const fullName = `${cpFirstName.trim() || 'Custom'} ${cpLastName.trim() || 'Star'}`.trim();
    const newPlayer: CustomRosterPlayer = {
      id: `cp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: fullName,
      position: cpPosition,
      jersey: Math.max(0, Math.min(99, Math.round(Number(cpJersey) || 1))),
      rating: cpStarRating,
      age: Math.max(14, Math.min(38, Math.round(Number(cpAge) || 21))),
      skinTone: cpSkinTone,
      hairColor: cpHairColor,
      faceStyle: cpFaceStyle,
      attributes: { ...cpAttrs },
    };

    if (cpTargetMode === 'EDITOR') {
      setRoster((prev) => [newPlayer, ...prev]);
      if (editingTeamId) {
        insertCustomPlayerOntoTeam(editingTeamId, newPlayer);
        setTeamRecords(loadCustomTeamRecords());
      }
      retroAudio.play('success');
      setCpNotice(`ADDED ${fullName.toUpperCase()} (${cpPosition}) TO ${teamName.toUpperCase()}!`);
      return;
    }

    if (cpTargetMode === 'CAREER') {
      if (!cpTargetSaveId) {
        setCpNotice('SELECT A SAVED CAREER FILE FIRST.');
        return;
      }
      const res = insertCustomPlayerIntoCareerSave(cpTargetSaveId, newPlayer);
      if (res.ok) {
        retroAudio.play('success');
        setCpNotice(`INSERTED ${fullName.toUpperCase()} INTO CAREER ROSTER!`);
        setCpCareerSaves(listCareerSavesSummary());
      } else {
        setCpNotice('COULD NOT FIND CAREER SAVE.');
      }
      return;
    }

    if (!cpTargetTeamId) {
      setCpNotice('PICK A TARGET TEAM FIRST.');
      return;
    }
    insertCustomPlayerOntoTeam(cpTargetTeamId, newPlayer);
    setTeamRecords(loadCustomTeamRecords());
    setCpRev((v) => v + 1);
    retroAudio.play('success');
    const targetName = getTeamById(cpTargetTeamId).name.toUpperCase();
    setCpNotice(`INSERTED ${fullName.toUpperCase()} (${cpPosition}) ONTO ${targetName}!`);
  };

  const candidateTeams = useMemo(() => {
    if (leaguePoolFilter === 'CUSTOM') return teamRecords.map((r) => r.team);
    if (leaguePoolFilter === 'NFL') return NFL_TEAMS;
    if (leaguePoolFilter === 'COLLEGE') return COLLEGE_TEAMS.slice(0, 48);
    return HIGH_SCHOOL_TEAMS.slice(0, 48);
  }, [leaguePoolFilter, teamRecords]);

  const toggleTeamInLeague = (tid: string) => {
    retroAudio.play('click');
    setSelectedLeagueTeamIds((prev) => {
      if (prev.includes(tid)) {
        return prev.filter((x) => x !== tid);
      }
      if (prev.length >= 16) return prev;
      return [...prev, tid];
    });
  };

  const handleCreateCustomLeague = () => {
    if (selectedLeagueTeamIds.length < 4) return;
    retroAudio.play('success');
    const myId = selectedLeagueTeamIds.includes(leagueMyTeamId)
      ? leagueMyTeamId
      : selectedLeagueTeamIds[0];
    const created = createCustomLeague({
      name: leagueName,
      era: leagueEra,
      teamIds: selectedLeagueTeamIds,
      myTeamId: myId,
      position: leaguePosition,
      quarterMinutes: leagueQuarterMins,
      difficulty: leagueDifficulty,
    });
    setLeagues(loadCustomLeagues());
    setSelectedLeagueId(created.id);
  };

  const activeLeague = leagues.find((l) => l.id === selectedLeagueId) ?? leagues[0] ?? null;

  const activeStandings = useMemo(() => {
    if (!activeLeague) return [];
    return Object.values(activeLeague.standings).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.pf - b.pa - (a.pf - a.pa);
    });
  }, [activeLeague]);

  const nextLeagueMatch = useMemo(() => {
    if (!activeLeague) return null;
    return (
      activeLeague.schedule.find(
        (m) =>
          !m.played &&
          (m.awayTeamId === activeLeague.myTeamId || m.homeTeamId === activeLeague.myTeamId)
      ) ?? null
    );
  }, [activeLeague]);

  const handleLaunchLeagueMatch = () => {
    if (!activeLeague || !nextLeagueMatch) return;
    retroAudio.play('click');
    const isHome = nextLeagueMatch.homeTeamId === activeLeague.myTeamId;
    const myTeam = getTeamById(activeLeague.myTeamId);
    const oppTeam = getTeamById(isHome ? nextLeagueMatch.awayTeamId : nextLeagueMatch.homeTeamId);
    const hostTeam = isHome ? myTeam : oppTeam;
    const customField = buildDefaultFieldConfig(hostTeam, 'SUN');
    saveFieldPreset(hostTeam.id, customField);

    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: myTeam.id,
      teamBId: oppTeam.id,
      position: activeLeague.position,
      quarterLength: activeLeague.quarterMinutes,
      difficulty: activeLeague.difficulty,
      isHome,
      uniformChoice: isHome ? 'home' : 'away',
      customField,
    });

    setActiveMatchState({
      leagueId: activeLeague.id,
      matchId: nextLeagueMatch.id,
      myTeam,
      oppTeam,
      isHome,
      position: activeLeague.position,
      quarterMinutes: activeLeague.quarterMinutes,
      difficulty: activeLeague.difficulty,
      era: activeLeague.era,
      snapshot: prep.snapshot,
    });
  };

  if (activeMatchState) {
    const hostTeam = activeMatchState.isHome ? activeMatchState.myTeam : activeMatchState.oppTeam;
    const customField = buildDefaultFieldConfig(hostTeam, 'SUN');
    return (
      <RetroBowlEngineFrame
        era={activeMatchState.era}
        title="CUSTOM LEAGUE MATCH"
        eraLabel={`CUSTOM · ${activeMatchState.era}`}
        myTeam={activeMatchState.myTeam}
        oppTeam={activeMatchState.oppTeam}
        isHome={activeMatchState.isHome}
        uniformChoice={activeMatchState.isHome ? 'home' : 'away'}
        playerName="Franchise Star"
        jersey={12}
        position={activeMatchState.position}
        starRating={4.5}
        quarterMinutes={activeMatchState.quarterMinutes}
        weatherLabel={customField.atmosphere}
        difficultyLabel={activeMatchState.difficulty.toUpperCase()}
        quarterLengthLabel={
          activeMatchState.quarterMinutes === 2
            ? '2:00'
            : activeMatchState.quarterMinutes === 3
              ? '3:00'
              : '2:30'
        }
        customField={customField}
        preferredNetwork={preferredNetwork}
        onChangeNetwork={setPreferredNetwork}
        initialSnapshot={activeMatchState.snapshot}
        onSyncCompletedMatch={(myScore, oppScore) => {
          recordCustomLeagueResult({
            leagueId: activeMatchState.leagueId,
            matchId: activeMatchState.matchId,
            awayScore: activeMatchState.isHome ? oppScore : myScore,
            homeScore: activeMatchState.isHome ? myScore : oppScore,
            getTeamStrength: (tid) => {
              const t = getTeamById(tid);
              return (t.offense + t.defense) / 2;
            },
          });
          setLeagues(loadCustomLeagues());
          setActiveMatchState(null);
        }}
        onAbort={() => setActiveMatchState(null)}
      />
    );
  }

  return (
    <div
      className="min-h-full w-full bg-[#4A325A] text-white p-4 sm:p-6 flex flex-col gap-5 select-none"
      style={{ ['--rb-stage-bg' as string]: '#392751' }}
    >
      <div className="max-w-[1160px] w-full mx-auto flex flex-wrap items-center justify-between gap-3 border-b-2 border-white pb-3">
        <div>
          <div className="text-[9px] text-[#E8C14B]">FRANCHISE &amp; LEAGUE STUDIO</div>
          <h1 className="text-sm sm:text-xl text-white rb-shadow mt-1">
            CUSTOM TEAMS &amp; LEAGUES
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setSubTab('TEAMS');
            }}
            className={`rb-pixel-btn px-4 py-2 text-[9px] ${
              subTab === 'TEAMS' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
            }`}
          >
            TEAM BUILDER ({teamRecords.length})
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setSubTab('LEAGUES');
            }}
            className={`rb-pixel-btn px-4 py-2 text-[9px] ${
              subTab === 'LEAGUES' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
            }`}
          >
            LEAGUE BUILDER ({leagues.length})
          </button>
          <button
            type="button"
            onClick={onBack}
            className="rb-pixel-btn bg-[#2E1A39] text-white px-4 py-2 text-[9px]"
          >
            ◀ MODES
          </button>
        </div>
      </div>

      {subTab === 'TEAMS' ? (
        <div className="max-w-[1160px] w-full mx-auto space-y-4">
          <div className="flex flex-wrap items-center gap-2 border-b border-white/25 pb-3">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setTeamSubView('TEAM_EDITOR');
              }}
              className={`rb-pixel-btn px-4 py-2 text-[9px] ${
                teamSubView === 'TEAM_EDITOR' ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
              }`}
            >
              CUSTOM TEAM BUILDER
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setCpCareerSaves(listCareerSavesSummary());
                setTeamSubView('PLAYER_CREATOR');
              }}
              className={`rb-pixel-btn px-4 py-2 text-[9px] ${
                teamSubView === 'PLAYER_CREATOR' ? 'bg-[#39B44A] text-white' : 'bg-[#2E1A39] text-white'
              }`}
            >
              + CUSTOM PLAYER CREATOR
            </button>
          </div>

          {teamSubView === 'PLAYER_CREATOR' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 space-y-4">
                <WireBox
                  title="CUSTOM PLAYER CREATOR"
                  stageBg="#392751"
                  className="bg-[#2E1A39]/85 space-y-3"
                >
                  {cpNotice && (
                    <div className="border-2 border-[#4ADE80] bg-[#2E1A39] px-3 py-1.5 text-[8px] text-[#4ADE80]">
                      {cpNotice}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 border-2 border-white/40 bg-[#2E1A39] p-3">
                    <PixelPortrait
                      skinTone={cpSkinTone}
                      hairColor={cpHairColor}
                      faceStyle={cpFaceStyle}
                      jerseyColor={jerseyColor}
                      sleeveColor={trimColor}
                      jerseyNumber={cpJersey}
                      size={64}
                    />
                    <div className="space-y-1.5 flex-1 min-w-[180px]">
                      <div className="text-[11px] text-white">
                        {`${cpFirstName} ${cpLastName}`.toUpperCase()} · #{cpJersey}
                      </div>
                      <div className="flex items-center gap-3 text-[8px] text-[#E8C14B]">
                        <span>POS: {cpPosition}</span>
                        <span>AGE: {cpAge}</span>
                        <PixelStars rating={cpStarRating} color="#E8C14B" />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setCpFaceStyle((f) => (f + 1) % 8)}
                          className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1 text-[7px]"
                        >
                          FACE #{cpFaceStyle + 1}
                        </button>
                        {SKIN_TONES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setCpSkinTone(st)}
                            style={{ backgroundColor: st }}
                            className={`w-4 h-4 border cursor-pointer ${
                              cpSkinTone === st ? 'border-[#E8C14B] scale-110' : 'border-white/60'
                            }`}
                            aria-label="Skin tone"
                          />
                        ))}
                        {HAIR_COLORS.map((hc) => (
                          <button
                            key={hc}
                            type="button"
                            onClick={() => setCpHairColor(hc)}
                            style={{ backgroundColor: hc }}
                            className={`w-4 h-4 border cursor-pointer ${
                              cpHairColor === hc ? 'border-[#E8C14B] scale-110' : 'border-white/60'
                            }`}
                            aria-label="Hair color"
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <label className="space-y-1">
                      <span className="text-[8px] text-[#E8C14B] block">FIRST NAME</span>
                      <input
                        type="text"
                        maxLength={14}
                        value={cpFirstName}
                        onChange={(e) => setCpFirstName(e.target.value)}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2 py-1.5 text-[9px] text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[8px] text-[#E8C14B] block">LAST NAME</span>
                      <input
                        type="text"
                        maxLength={16}
                        value={cpLastName}
                        onChange={(e) => setCpLastName(e.target.value)}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2 py-1.5 text-[9px] text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[8px] text-white/80 block">POSITION</span>
                      <select
                        value={cpPosition}
                        onChange={(e) => setCpPosition(e.target.value as Position)}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2 py-1.5 text-[9px] text-[#E8C14B]"
                      >
                        {POSITIONS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} ({p.label.toUpperCase()})
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="space-y-1">
                        <span className="text-[8px] text-white/80 block">#</span>
                        <input
                          type="number"
                          min={0}
                          max={99}
                          value={cpJersey}
                          onChange={(e) => setCpJersey(Number(e.target.value))}
                          className="w-full bg-[#2E1A39] border-2 border-white px-1.5 py-1.5 text-[9px] text-white text-center"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[8px] text-white/80 block">AGE</span>
                        <input
                          type="number"
                          min={14}
                          max={38}
                          value={cpAge}
                          onChange={(e) => setCpAge(Number(e.target.value))}
                          className="w-full bg-[#2E1A39] border-2 border-white px-1.5 py-1.5 text-[9px] text-white text-center"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                    {([
                      { key: 'speed', label: 'SPEED' },
                      { key: 'strength', label: 'STRENGTH' },
                      { key: 'skill', label: 'SKILL / TECH' },
                      { key: 'stamina', label: 'STAMINA' },
                      { key: 'footballIq', label: 'FOOTBALL IQ' },
                      { key: 'clutch', label: 'CLUTCH' },
                    ] as const).map((stat) => (
                      <label key={stat.key} className="space-y-1">
                        <div className="flex justify-between text-[8px]">
                          <span className="text-white/85">{stat.label}</span>
                          <span className="text-[#E8C14B] tabular-nums">{cpAttrs[stat.key]}/10</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={10}
                          value={cpAttrs[stat.key]}
                          onChange={(e) =>
                            setCpAttrs((prev) => ({
                              ...prev,
                              [stat.key]: Number(e.target.value),
                            }))
                          }
                          className="w-full cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateAndInsertPlayer}
                    className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] w-full py-2.5 text-[10px] rb-no-text-shadow"
                  >
                    CREATE &amp; INSERT PLAYER ▶
                  </button>
                </WireBox>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <WireBox
                  title="DESTINATION TEAM / SAVE"
                  stageBg="#392751"
                  className="bg-[#2E1A39]/85 space-y-3"
                >
                  <div className="grid grid-cols-3 gap-1.5">
                    {([
                      { id: 'TEAM', label: 'ANY TEAM' },
                      { id: 'EDITOR', label: 'EDITOR TEAM' },
                      { id: 'CAREER', label: 'CAREER SAVE' },
                    ] as const).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCpTargetMode(m.id)}
                        className={`rb-pixel-btn py-2 text-[8px] ${
                          cpTargetMode === m.id ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {cpTargetMode === 'TEAM' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-4 gap-1">
                        {([
                          { id: 'NFL', label: 'NFL' },
                          { id: 'COLLEGE', label: 'COLLEGE' },
                          { id: 'HIGH_SCHOOL', label: 'HS' },
                          { id: 'CUSTOM', label: 'CUSTOM' },
                        ] as const).map((eraOpt) => (
                          <button
                            key={eraOpt.id}
                            type="button"
                            onClick={() => {
                              setCpTeamPoolEra(eraOpt.id);
                              const list =
                                eraOpt.id === 'CUSTOM'
                                  ? teamRecords.map((r) => r.team)
                                  : eraOpt.id === 'NFL'
                                    ? NFL_TEAMS
                                    : eraOpt.id === 'COLLEGE'
                                      ? COLLEGE_TEAMS
                                      : HIGH_SCHOOL_TEAMS;
                              if (list[0]) setCpTargetTeamId(list[0].id);
                            }}
                            className={`py-1.5 border text-[8px] cursor-pointer ${
                              cpTeamPoolEra === eraOpt.id
                                ? 'bg-[#E8C14B] text-black border-white'
                                : 'bg-[#2E1A39] text-white border-white/40'
                            }`}
                          >
                            {eraOpt.label}
                          </button>
                        ))}
                      </div>
                      <select
                        value={cpTargetTeamId}
                        onChange={(e) => setCpTargetTeamId(e.target.value)}
                        className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[9px] text-white"
                      >
                        {cpTeamChoices.length === 0 ? (
                          <option value="">NO CUSTOM TEAMS SAVED YET</option>
                        ) : (
                          cpTeamChoices.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name.toUpperCase()} ({t.shortName})
                            </option>
                          ))
                        )}
                      </select>

                      {cpTargetTeamId && (
                        <div className="border-2 border-white/40 bg-[#2E1A39] p-2.5 space-y-2">
                          <div className="flex items-center gap-2 border-b border-white/20 pb-2">
                            <TeamLogo team={getTeamById(cpTargetTeamId)} size="sm" />
                            <div className="text-[9px] text-[#E8C14B]">
                              CUSTOM PLAYERS ON {getTeamById(cpTargetTeamId).shortName}
                            </div>
                          </div>
                          {cpInsertedForSelectedTeam.length === 0 ? (
                            <div className="text-[8px] text-white/65 py-2">
                              NO CUSTOM PLAYERS ADDED TO THIS TEAM YET.
                            </div>
                          ) : (
                            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                              {cpInsertedForSelectedTeam.map((p) => (
                                <div
                                  key={p.id}
                                  className="flex items-center justify-between gap-2 text-[8px] border border-white/25 px-2 py-1"
                                >
                                  <span className="text-white truncate">
                                    {p.position} #{p.jersey} {p.name.toUpperCase()} ({p.rating.toFixed(1)}★)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      removeCustomPlayerFromTeam(cpTargetTeamId, p.id);
                                      setCpRev((v) => v + 1);
                                      setTeamRecords(loadCustomTeamRecords());
                                    }}
                                    className="text-[#F87171] hover:underline cursor-pointer shrink-0"
                                  >
                                    DEL
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {cpTargetMode === 'EDITOR' && (
                    <div className="border-2 border-white/40 bg-[#2E1A39] p-3 text-[8px] text-white/85 space-y-1">
                      <div className="text-[#E8C14B]">INSERTING INTO ACTIVE TEAM EDITOR:</div>
                      <div>{teamName.toUpperCase()} ({shortName})</div>
                      <div className="text-white/65">
                        CLICK CREATE &amp; INSERT PLAYER ON THE LEFT TO ADD DIRECTLY TO THIS TEAM&apos;S ROSTER.
                      </div>
                    </div>
                  )}

                  {cpTargetMode === 'CAREER' && (
                    <div className="space-y-2">
                      {cpCareerSaves.length === 0 ? (
                        <div className="text-[8px] text-white/70 py-3">
                          NO CAREER SAVES FOUND YET. START A CAREER FIRST OR INSERT ONTO ANY TEAM!
                        </div>
                      ) : (
                        <select
                          value={cpTargetSaveId}
                          onChange={(e) => setCpTargetSaveId(e.target.value)}
                          className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[9px] text-white"
                        >
                          {cpCareerSaves.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label.toUpperCase()}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </WireBox>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Team Editor */}
          <div className="lg:col-span-7 space-y-4">
            <WireBox
              title={editingTeamId ? 'EDIT CUSTOM TEAM' : 'CREATE CUSTOM TEAM'}
              stageBg="#392751"
              className="bg-[#2E1A39]/85 space-y-3"
            >
              {teamNotice && (
                <div className="border-2 border-[#4ADE80] bg-[#2E1A39] px-3 py-1.5 text-[8px] text-[#4ADE80]">
                  {teamNotice}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[8px] text-[#E8C14B] block">TEAM NAME</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[9px] text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[8px] text-[#E8C14B] block">TAG (3-4)</span>
                  <input
                    type="text"
                    maxLength={4}
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value.toUpperCase())}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[9px] text-white"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <label className="space-y-1">
                  <span className="text-[8px] text-white/80 block">CITY</span>
                  <input
                    type="text"
                    maxLength={20}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-1.5 text-[8px] text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[8px] text-white/80 block">MASCOT</span>
                  <input
                    type="text"
                    maxLength={18}
                    value={mascot}
                    onChange={(e) => setMascot(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-1.5 text-[8px] text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[8px] text-white/80 block">CONFERENCE</span>
                  <input
                    type="text"
                    maxLength={16}
                    value={conference}
                    onChange={(e) => setConference(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-1.5 text-[8px] text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[8px] text-white/80 block">DIVISION</span>
                  <input
                    type="text"
                    maxLength={16}
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-1.5 text-[8px] text-white"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="space-y-1">
                  <span className="text-[8px] text-white/80 block">TIER / LEVEL</span>
                  <select
                    value={teamEra}
                    onChange={(e) => setTeamEra(e.target.value as 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL')}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-white"
                  >
                    <option value="NFL">PRO FOOTBALL</option>
                    <option value="COLLEGE">COLLEGE</option>
                    <option value="HIGH_SCHOOL">HIGH SCHOOL</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <span className="text-[8px] text-white/80 block">STADIUM</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={stadium}
                    onChange={(e) => setStadium(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-white"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[8px] text-white/80 block">ROOF</span>
                  <button
                    type="button"
                    onClick={() => setRoof((r) => (r === 1 ? 0 : 1))}
                    className="rb-pixel-btn w-full py-2 text-[8px] bg-[#2E1A39] text-[#E8C14B]"
                  >
                    {roof === 1 ? 'DOME / INDOOR' : 'OUTDOOR TURF'}
                  </button>
                </div>
              </div>

              {/* Ratings + Uniform Color Pickers */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="flex justify-between text-[8px]">
                    <span>OFFENSE</span>
                    <PixelStars rating={offense / 2} color="#38BDF8" />
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    value={offense}
                    onChange={(e) => setOffense(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[8px]">
                    <span>DEFENSE</span>
                    <PixelStars rating={defense / 2} color="#EF4444" />
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    value={defense}
                    onChange={(e) => setDefense(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2 pt-1 text-[7px]">
                {[
                  { label: 'HELMET', val: helmetColor, set: setHelmetColor },
                  { label: 'JERSEY', val: jerseyColor, set: setJerseyColor },
                  { label: 'PANTS', val: pantsColor, set: setPantsColor },
                  { label: 'TRIM', val: trimColor, set: setTrimColor },
                  { label: 'ENDZONE', val: endzoneColor, set: setEndzoneColor },
                ].map((c) => (
                  <label key={c.label} className="flex flex-col items-center gap-1">
                    <span>{c.label}</span>
                    <input
                      type="color"
                      value={c.val}
                      onChange={(e) => c.set(e.target.value)}
                      className="w-full h-7 border-2 border-white bg-transparent cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              {/* Live Preview Strip */}
              <div
                className="border-2 border-white p-3 flex items-center justify-between gap-3"
                style={{ backgroundColor: endzoneColor }}
              >
                <div className="flex items-center gap-3">
                  <TeamLogo team={previewTeam} size="md" />
                  <RetroSprite
                    name="spr_stand"
                    frame={0}
                    scale={4}
                    fieldPalette={{ uniform: previewUniforms.home, skin: '#e0ac82' }}
                  />
                  <RetroSprite
                    name="spr_stand"
                    frame={0}
                    scale={4}
                    flipX
                    fieldPalette={{ uniform: previewUniforms.away, skin: '#c68642' }}
                  />
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-white rb-shadow">{previewTeam.name.toUpperCase()}</div>
                  <div className="text-[8px] text-[#E8C14B] mt-1">HOME &amp; AWAY PREVIEW</div>
                </div>
              </div>

              {/* Logo Import (File Upload / URL / Reset) */}
              <div className="border-2 border-white/50 bg-[#2E1A39] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[8px] text-[#E8C14B]">TEAM &amp; MIDFIELD LOGO IMPORT</span>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoUrl('');
                        if (editingTeamId) setCustomTeamLogo(editingTeamId, null);
                        setTeamNotice('CLEARED CUSTOM LOGO.');
                      }}
                      className="text-[7px] text-[#F87171] hover:underline cursor-pointer"
                    >
                      CLEAR LOGO
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={logoFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      try {
                        const dataUrl = await resizeImageFileToLogoDataUrl(file);
                        setLogoUrl(dataUrl);
                        if (editingTeamId) setCustomTeamLogo(editingTeamId, dataUrl);
                        setTeamNotice('LOGO UPLOADED! SAVE TEAM TO KEEP.');
                        retroAudio.play('success');
                      } catch (err) {
                        setTeamNotice(err instanceof Error ? err.message.toUpperCase() : 'LOGO IMPORT FAILED');
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => logoFileInputRef.current?.click()}
                    className="rb-pixel-btn bg-[#2855FF] text-white px-3 py-1.5 text-[8px]"
                  >
                    UPLOAD LOGO
                  </button>
                  <input
                    type="text"
                    placeholder="OR PASTE LOGO IMAGE URL"
                    value={logoUrl.startsWith('data:') ? '' : logoUrl}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLogoUrl(v);
                      if (editingTeamId) setCustomTeamLogo(editingTeamId, v.trim() || null);
                    }}
                    className="flex-1 min-w-[150px] bg-[#1E1027] border border-white/60 px-2 py-1.5 text-[8px] text-white"
                  />
                  {resolveNormalizedTeamLogoUrl(previewTeam) && (
                    <img
                      src={resolveNormalizedTeamLogoUrl(previewTeam)}
                      alt="Team logo"
                      className="w-8 h-8 object-contain border border-white/50 bg-[#1E1027]"
                    />
                  )}
                </div>
              </div>

              {/* Quick Roster Editor (Editable Starters + Shortcut to Custom Player Creator) */}
              <div className="border-2 border-white/60 bg-[#2E1A39] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[8px] text-[#E8C14B]">CUSTOM ROSTER STARS</span>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setCpTargetMode('EDITOR');
                      setTeamSubView('PLAYER_CREATOR');
                    }}
                    className="text-[7px] text-[#4ADE80] hover:underline cursor-pointer"
                  >
                    + CREATE CUSTOM PLAYER
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {roster.map((rp, idx) => (
                    <div key={rp.id} className="flex items-center gap-1.5 text-[8px]">
                      <span className="w-7 text-[#E8C14B] shrink-0">{rp.position}</span>
                      <input
                        type="text"
                        maxLength={18}
                        value={rp.name}
                        onChange={(e) =>
                          setRoster((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                          )
                        }
                        className="flex-1 min-w-0 bg-[#2E1A39] border border-white/50 px-1.5 py-1 text-[8px] text-white"
                      />
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={rp.jersey}
                        onChange={(e) =>
                          setRoster((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, jersey: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="w-10 bg-[#2E1A39] border border-white/50 px-1 py-1 text-[8px] text-[#E8C14B] text-center"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {editingTeamId && (
                  <button
                    type="button"
                    onClick={handleResetEditor}
                    className="rb-pixel-btn bg-[#2E1A39] text-white px-4 py-2 text-[8px]"
                  >
                    + NEW TEAM
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveTeam}
                  className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-6 py-2.5 text-[9px] ml-auto"
                >
                  {editingTeamId ? 'UPDATE TEAM' : 'SAVE CUSTOM TEAM'}
                </button>
              </div>
            </WireBox>
          </div>

          {/* Right: Saved Custom Teams Library */}
          <div className="lg:col-span-5 space-y-3">
            <WireBox title="SAVED CUSTOM TEAMS" stageBg="#392751" className="bg-[#2E1A39]/85 space-y-2.5">
              {teamRecords.length === 0 ? (
                <div className="text-[8px] text-white/75 leading-relaxed py-6 text-center">
                  NO CUSTOM TEAMS YET. DESIGN YOUR TEAM ON THE LEFT AND CLICK SAVE!
                </div>
              ) : (
                <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
                  {teamRecords.map((rec) => (
                    <div
                      key={rec.team.id}
                      className={`border-2 p-2.5 flex items-center justify-between gap-2 ${
                        editingTeamId === rec.team.id
                          ? 'bg-[#2E1A39] border-[#E8C14B]'
                          : 'bg-[#2E1A39]/75 border-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamLogo team={rec.team} size="sm" />
                        <div className="min-w-0">
                          <div className="text-[9px] text-white truncate">
                            {rec.team.name.toUpperCase()}
                          </div>
                          <div className="text-[7px] text-[#E8C14B] mt-0.5">
                            {rec.team.era} · OFF {rec.team.offense} / DEF {rec.team.defense}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadRecordIntoEditor(rec)}
                          className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1.5 text-[8px]"
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTeam(rec.team.id)}
                          className="rb-pixel-btn bg-[#C82323] text-white px-2.5 py-1.5 text-[8px]"
                        >
                          DEL
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </WireBox>
          </div>
        </div>
          )}
        </div>
      ) : (
        <div className="max-w-[1160px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Create Custom League */}
          <div className="lg:col-span-5 space-y-4">
            <WireBox title="NEW CUSTOM LEAGUE" stageBg="#392751" className="bg-[#2E1A39]/85 space-y-3">
              <label className="space-y-1 block">
                <span className="text-[8px] text-[#E8C14B] block">LEAGUE NAME</span>
                <input
                  type="text"
                  maxLength={28}
                  value={leagueName}
                  onChange={(e) => setLeagueName(e.target.value)}
                  className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[9px] text-white"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[8px] text-white/80 block">RULESET</span>
                  <select
                    value={leagueEra}
                    onChange={(e) => setLeagueEra(e.target.value as 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL')}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-white"
                  >
                    <option value="NFL">PRO FOOTBALL</option>
                    <option value="COLLEGE">COLLEGE</option>
                    <option value="HIGH_SCHOOL">HIGH SCHOOL</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[8px] text-white/80 block">LOCK POSITION</span>
                  <select
                    value={leaguePosition}
                    onChange={(e) => setLeaguePosition(e.target.value as Position)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-[#E8C14B]"
                  >
                    {POSITIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} - {p.label.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[8px] text-white/80 block">QUARTER LENGTH</span>
                  <select
                    value={leagueQuarterMins}
                    onChange={(e) => setLeagueQuarterMins(Number(e.target.value) as 2 | 2.5 | 3)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-white"
                  >
                    <option value={2}>2:00 QTRS</option>
                    <option value={2.5}>2:30 QTRS</option>
                    <option value={3}>3:00 QTRS</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[8px] text-white/80 block">DIFFICULTY</span>
                  <select
                    value={leagueDifficulty}
                    onChange={(e) => setLeagueDifficulty(e.target.value as typeof leagueDifficulty)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2 py-2 text-[8px] text-white"
                  >
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {d.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Team Picker Pool */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[8px]">
                  <span className="text-[#E8C14B]">TEAMS ({selectedLeagueTeamIds.length}/16, MIN 4)</span>
                  <div className="flex gap-1">
                    {(['CUSTOM', 'NFL', 'COLLEGE', 'HS'] as const).map((pf) => (
                      <button
                        key={pf}
                        type="button"
                        onClick={() => setLeaguePoolFilter(pf)}
                        className={`px-2 py-0.5 border text-[7px] cursor-pointer ${
                          leaguePoolFilter === pf
                            ? 'bg-[#E8C14B] text-black border-white'
                            : 'bg-[#2E1A39] text-white border-white/50'
                        }`}
                      >
                        {pf}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {candidateTeams.length === 0 ? (
                    <div className="col-span-2 text-[8px] text-white/70 py-4 text-center">
                      NO CUSTOM TEAMS SAVED YET — SWITCH TO TEAM BUILDER OR PICK NFL/COLLEGE/HS!
                    </div>
                  ) : (
                    candidateTeams.map((t) => {
                      const picked = selectedLeagueTeamIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleTeamInLeague(t.id)}
                          className={`px-2 py-1.5 border text-left text-[8px] flex items-center gap-1.5 cursor-pointer ${
                            picked
                              ? 'bg-[#39B44A] text-white border-white'
                              : 'bg-[#2E1A39] text-white/85 border-white/40'
                          }`}
                        >
                          <TeamLogo team={t} size="xs" />
                          <span className="truncate">{t.name.toUpperCase()}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {selectedLeagueTeamIds.length > 0 && (
                <label className="space-y-1 block">
                  <span className="text-[8px] text-[#E8C14B] block">YOUR FRANCHISE</span>
                  <select
                    value={
                      selectedLeagueTeamIds.includes(leagueMyTeamId)
                        ? leagueMyTeamId
                        : selectedLeagueTeamIds[0]
                    }
                    onChange={(e) => setLeagueMyTeamId(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-white"
                  >
                    {selectedLeagueTeamIds.map((tid) => {
                      const t = getTeamById(tid);
                      return (
                        <option key={tid} value={tid}>
                          {t.name.toUpperCase()}
                        </option>
                      );
                    })}
                  </select>
                </label>
              )}

              <button
                type="button"
                disabled={selectedLeagueTeamIds.length < 4}
                onClick={handleCreateCustomLeague}
                className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] w-full py-2.5 text-[9px] disabled:opacity-40"
              >
                CREATE &amp; START SEASON ▶
              </button>
            </WireBox>
          </div>

          {/* Right: Active Custom League Standings & Schedule */}
          <div className="lg:col-span-7 space-y-4">
            {leagues.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {leagues.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSelectedLeagueId(l.id)}
                    className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                      activeLeague?.id === l.id ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                    }`}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
            )}

            {activeLeague ? (
              <WireBox
                title={`${activeLeague.name} · WK ${Math.min(activeLeague.week, activeLeague.totalWeeks)}/${activeLeague.totalWeeks}`}
                stageBg="#392751"
                className="bg-[#2E1A39]/85 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/30">
                  <div className="text-[8px] text-[#E8C14B]">
                    PLAYING AS: {getTeamById(activeLeague.myTeamId).name.toUpperCase()} ({activeLeague.position})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = deleteCustomLeague(activeLeague.id);
                      setLeagues(next);
                      setSelectedLeagueId(next[0]?.id ?? null);
                    }}
                    className="rb-pixel-btn bg-[#C82323] text-white px-2.5 py-1 text-[7px]"
                  >
                    DELETE LEAGUE
                  </button>
                </div>

                {/* Standings Table */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[8px] text-white/75 pb-1 border-b border-white/25">
                    <span>TEAM</span>
                    <span>W - L - T (PF/PA)</span>
                  </div>
                  {activeStandings.map((row, idx) => {
                    const t = getTeamById(row.teamId);
                    const isMine = row.teamId === activeLeague.myTeamId;
                    return (
                      <div
                        key={row.teamId}
                        className={`flex items-center justify-between text-[8px] py-0.5 ${
                          isMine ? 'text-[#E8C14B]' : 'text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-4 text-white/70">{idx + 1}.</span>
                          <TeamLogo team={t} size="xs" />
                          <span className="truncate">{t.name.toUpperCase()}</span>
                        </div>
                        <span className="tabular-nums shrink-0">
                          {row.wins}-{row.losses}-{row.ties} ({row.pf}/{row.pa})
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Next Matchup / Play Button */}
                {nextLeagueMatch ? (
                  <div className="border-2 border-[#E8C14B] bg-[#2E1A39] p-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-[8px] space-y-1">
                      <div className="text-[#E8C14B]">WEEK {nextLeagueMatch.week} MATCHUP</div>
                      <div className="text-white">
                        {getTeamById(nextLeagueMatch.awayTeamId).name.toUpperCase()} @{' '}
                        {getTeamById(nextLeagueMatch.homeTeamId).name.toUpperCase()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleLaunchLeagueMatch}
                      className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-5 py-2.5 text-[9px]"
                    >
                      PLAY WEEK {nextLeagueMatch.week} ▶
                    </button>
                  </div>
                ) : (
                  <div className="border-2 border-[#4ADE80] bg-[#2E1A39] p-3 text-center text-[9px] text-[#4ADE80]">
                    SEASON COMPLETE! CHAMPION: {getTeamById(activeStandings[0]?.teamId || activeLeague.myTeamId).name.toUpperCase()}
                  </div>
                )}
              </WireBox>
            ) : (
              <WireBox title="CUSTOM LEAGUE HUB" stageBg="#392751" className="bg-[#2E1A39]/85 py-8 text-center">
                <p className="text-[8px] text-white/80 leading-relaxed">
                  SELECT 4 TO 16 TEAMS ON THE LEFT TO GENERATE A CUSTOM SEASON SCHEDULE AND PLAY LIVE GAMES!
                </p>
              </WireBox>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
