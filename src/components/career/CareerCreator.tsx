import React, { useMemo, useState } from 'react';
import {
  Archetype,
  CareerModeRole,
  CareerSave,
  CfpBracketSize,
  PlayClockSeconds,
  PlayerAttributes,
  Position,
} from '../../types/career';
import {
  COLLEGE_TEAMS,
  formatDivisionTitle,
  getTeamsForEra,
  HIGH_SCHOOL_TEAMS,
  NFL_TEAMS,
  US_STATES,
} from '../../data/teams';
import {
  BuildPotentialTier,
  calculateStarRating,
  createNewCareer,
  generatePlayerBuildPreset,
  getSkillLabel,
  HAIR_COLORS,
  POSITIONS,
  SKIN_TONES,
} from '../../engine/careerEngine';
import { TOTAL_RETRO_COACH_FACES, TOTAL_RETRO_PLAYER_FACES } from '../../engine/retroSprites';
import { getTeamByIdForEra } from '../../data/teams';
import { PixelPortrait } from '../shared/PixelPortrait';
import { PixelSidePlayer } from '../shared/PixelSidePlayer';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelPlayArrow, PixelStars, PixelTrashIcon, RetroSectionTitle, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

function getTeamBackdropColors(rawHex?: string): { bg: string; dark: string; tile: string; borderHi: string } {
  const clean =
    rawHex && /^#[0-9a-fA-F]{6}$/.test(rawHex.trim()) ? rawHex.trim().slice(1) : '7A0019';
  let r = parseInt(clean.slice(0, 2), 16);
  let g = parseInt(clean.slice(2, 4), 16);
  let b = parseInt(clean.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (luma > 0.48) {
    const scale = 0.42 / Math.max(0.1, luma);
    r = Math.max(12, Math.round(r * scale));
    g = Math.max(10, Math.round(g * scale));
    b = Math.max(14, Math.round(b * scale));
  }
  const toHex = (nr: number, ng: number, nb: number) =>
    `#${Math.max(0, Math.min(255, Math.round(nr)))
      .toString(16)
      .padStart(2, '0')}${Math.max(0, Math.min(255, Math.round(ng)))
      .toString(16)
      .padStart(2, '0')}${Math.max(0, Math.min(255, Math.round(nb)))
      .toString(16)
      .padStart(2, '0')}`;
  return {
    bg: toHex(r, g, b),
    dark: toHex(r * 0.62, g * 0.62, b * 0.62),
    tile: toHex(r * 0.85, g * 0.85, b * 0.85),
    borderHi: toHex(r * 1.32 + 24, g * 1.26 + 24, b * 1.26 + 24),
  };
}

interface CareerCreatorProps {
  saves: CareerSave[];
  onSelectSave: (saveId: string) => void;
  onDeleteSave: (saveId: string) => void;
  onCreateSave: (save: CareerSave, targetSlotIndex?: number) => void;
  onOpenModes?: () => void;
  onOpenOptions?: () => void;
}

const DIFFICULTY_OPTIONS: Array<{ id: CareerSave['difficulty']; label: string }> = [
  { id: 'Dynamic', label: 'DYNAMIC' },
  { id: 'Easy', label: 'EASY' },
  { id: 'Medium', label: 'MEDIUM' },
  { id: 'Hard', label: 'HARD' },
  { id: 'Extreme', label: 'EXTREME' },
];

const QUARTER_OPTIONS: Array<{ value: 2 | 2.5 | 3; label: string }> = [
  { value: 2, label: '2:00' },
  { value: 2.5, label: '2:30' },
  { value: 3, label: '3:00' },
];

const PLAY_CLOCK_OPTIONS: Array<{ value: PlayClockSeconds; label: string }> = [
  { value: 25, label: '25S' },
  { value: 20, label: '20S' },
  { value: 30, label: '30S' },
  { value: 0, label: 'OFF' },
];

const COACH_SCHEME_OPTIONS: Array<{
  id: NonNullable<CareerSave['coachScheme']>;
  label: string;
  desc: string;
}> = [
  { id: 'PRO_STYLE', label: 'PRO STYLE', desc: 'BALANCED WEST COAST PASS + ZONE RUN' },
  { id: 'AIR_RAID', label: 'AIR RAID', desc: '4-WIDE VERTICALS · HIGH TEMPO PASSING' },
  { id: 'SMASHMOUTH', label: 'SMASHMOUTH', desc: 'POWER I-FORM · PHYSICAL TRENCH RUNS' },
  { id: 'SPREAD_OPTION', label: 'SPREAD OPTION', desc: 'DUAL-THREAT RPO · EDGE PLAYS & PA' },
];

const FACES_PER_PAGE = 12;

const RANDOM_FIRST_NAMES = ['MARCUS', 'TREVOR', 'JALEN', 'COLE', 'DEVON', 'MALIK', 'BRYCE', 'CARTER'];
const RANDOM_LAST_NAMES = ['VANCE', 'MILLER', 'HARRIS', 'FOSTER', 'BROOKS', 'WALKER', 'SUTTON', 'REID'];
const RANDOM_COACH_FIRST = ['DAN', 'KYLE', 'SEAN', 'KIRBY', 'RYAN', 'MIKE', 'MATT', 'NICK'];
const RANDOM_COACH_LAST = ['CAMPBELL', 'SHANAHAN', 'MCVAY', 'SMART', 'DAY', 'TOMLIN', 'LAFLEUR', 'LANNING'];

export const CareerCreator: React.FC<CareerCreatorProps> = ({
  saves,
  onSelectSave,
  onDeleteSave,
  onCreateSave,
  onOpenModes,
  onOpenOptions,
}) => {
  const [screen, setScreen] = useState<'SLOTS' | 'CHOOSE_TYPE' | 'NEW_SAVE' | 'ROSTER_CHOICE'>('SLOTS');
  const [showTeamPicker, setShowTeamPicker] = useState(false);
  const [showStateGrid, setShowStateGrid] = useState(false);
  const [statePage, setStatePage] = useState(0);
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [targetSlotIndex, setTargetSlotIndex] = useState<number | null>(() =>
    saves.length < 5 ? saves.length : null
  );
  const [slotFullNotice, setSlotFullNotice] = useState(false);

  const [firstName, setFirstName] = useState('Marcus');
  const [lastName, setLastName] = useState('Vance');
  const [jersey, setJersey] = useState(7);
  const [position, setPosition] = useState<Position>('QB');
  const [archetype, setArchetype] = useState<Archetype>('Dual-Threat');
  const [selectedFaceIndex, setSelectedFaceIndex] = useState(0);
  const [facePage, setFacePage] = useState(0);
  const [skinTone] = useState(SKIN_TONES[2]);
  const [hairColor] = useState(HAIR_COLORS[0]);
  const [startEra, setStartEra] = useState<'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'>('HIGH_SCHOOL');
  const [age, setAge] = useState<number>(16);
  const [difficulty, setDifficulty] = useState<CareerSave['difficulty']>('Dynamic');
  const [quarterLength, setQuarterLength] = useState<2 | 2.5 | 3>(2.5);
  const [playClockSeconds, setPlayClockSeconds] = useState<PlayClockSeconds>(25);
  const [careerMode, setCareerMode] = useState<CareerModeRole>('PLAYER');
  const [coachScheme, setCoachScheme] = useState<NonNullable<CareerSave['coachScheme']>>('PRO_STYLE');
  const [rosterSizeChoice, setRosterSizeChoice] = useState<10 | 12 | 30>(12);
  const [cfpPlayoffTeams, setCfpPlayoffTeams] = useState<CfpBracketSize>(12);

  const isCoachMode = careerMode === 'COACH';
  const isCommissionerMode = careerMode === 'COMMISSIONER';
  const isNonPlayerMode = isCoachMode || isCommissionerMode;
  const totalFaces = isNonPlayerMode ? TOTAL_RETRO_COACH_FACES : TOTAL_RETRO_PLAYER_FACES;
  const totalFacePages = Math.ceil(totalFaces / FACES_PER_PAGE); // 8 pages for Player (96 faces), 3 pages for Coach/Commissioner (36 faces)

  const getAgeBounds = (era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL', nonPlayer: boolean): [number, number] =>
    nonPlayer ? [26, 72] : era === 'HIGH_SCHOOL' ? [14, 18] : era === 'COLLEGE' ? [18, 22] : [21, 38];

  const [ageMin, ageMax] = getAgeBounds(startEra, isNonPlayerMode);
  const faceStyle = ((selectedFaceIndex % totalFaces) + totalFaces) % totalFaces;

  const [selectedState, setSelectedState] = useState<string>('Texas');
  const [pickerState, setPickerState] = useState<string>('Texas');
  const [hsDivision, setHsDivision] = useState<string>('ALL');
  const [hsQuery, setHsQuery] = useState<string>('');
  const [hsRenderLimit, setHsRenderLimit] = useState<number>(120);

  const [collegeSub, setCollegeSub] = useState<'FBS' | 'FCS' | 'D2'>('FBS');
  const [collegeConf, setCollegeConf] = useState<string>('ALL');

  const stateSchools = useMemo(
    () => getTeamsForEra('HIGH_SCHOOL', selectedState),
    [selectedState]
  );
  const pickerSchools = useMemo(
    () => getTeamsForEra('HIGH_SCHOOL', pickerState === 'ALL' ? undefined : pickerState),
    [pickerState]
  );
  const stateDivisions = useMemo(() => {
    const divs = Array.from(new Set(pickerSchools.map((s) => s.division)));
    return ['ALL', ...divs];
  }, [pickerSchools]);

  const filteredSchools = useMemo(() => {
    const q = hsQuery.trim().toLowerCase();
    return pickerSchools.filter((s) => {
      if (hsDivision !== 'ALL' && s.division !== hsDivision) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        (s.state ?? '').toLowerCase().includes(q) ||
        s.division.toLowerCase().includes(q)
      );
    });
  }, [pickerSchools, hsDivision, hsQuery]);

  const collegeConferences = useMemo(() => {
    const pool = COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === collegeSub);
    return ['ALL', ...Array.from(new Set(pool.map((t) => t.conference)))];
  }, [collegeSub]);

  const filteredColleges = useMemo(() => {
    return COLLEGE_TEAMS.filter((t) => {
      if ((t.subdivision ?? 'FBS') !== collegeSub) return false;
      if (collegeConf !== 'ALL' && t.conference !== collegeConf) return false;
      return true;
    });
  }, [collegeSub, collegeConf]);

  const [highSchoolId, setHighSchoolId] = useState<string>(stateSchools[0]?.id ?? '');
  const [collegeTeamId, setCollegeTeamId] = useState<string>(COLLEGE_TEAMS[0].id);
  const [nflTeamId, setNflTeamId] = useState<string>(NFL_TEAMS[0].id);

  const [buildTier, setBuildTier] = useState<BuildPotentialTier>('25_45');
  const [buildBaseAttrs, setBuildBaseAttrs] = useState<PlayerAttributes>(
    () => generatePlayerBuildPreset('QB', 'Dual-Threat', '25_45', 'HIGH_SCHOOL').attrs
  );
  const [buildMaxAttrs, setBuildMaxAttrs] = useState<PlayerAttributes>(
    () => generatePlayerBuildPreset('QB', 'Dual-Threat', '25_45', 'HIGH_SCHOOL').max
  );
  const [buildAttrs, setBuildAttrs] = useState<PlayerAttributes>(buildBaseAttrs);
  const [bonusPointsTotal, setBonusPointsTotal] = useState<number>(5);

  const rollBuildPreset = (
    nextPos: Position,
    nextArch: Archetype,
    nextTier: BuildPotentialTier,
    nextEra: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'
  ) => {
    const preset = generatePlayerBuildPreset(nextPos, nextArch, nextTier, nextEra);
    setBuildBaseAttrs({ ...preset.attrs });
    setBuildAttrs({ ...preset.attrs });
    setBuildMaxAttrs({ ...preset.max });
    setBonusPointsTotal(preset.bonusPoints);
  };

  const spentBonusPoints =
    buildAttrs.skill -
    buildBaseAttrs.skill +
    (buildAttrs.speed - buildBaseAttrs.speed) +
    (buildAttrs.strength - buildBaseAttrs.strength) +
    (buildAttrs.stamina - buildBaseAttrs.stamina) +
    (buildAttrs.footballIq - buildBaseAttrs.footballIq) +
    (buildAttrs.clutch - buildBaseAttrs.clutch);
  const bonusPointsLeft = Math.max(0, bonusPointsTotal - spentBonusPoints);

  const adjustBuildAttr = (key: keyof PlayerAttributes, delta: -1 | 1) => {
    retroAudio.play('click');
    if (delta === 1) {
      if (bonusPointsLeft <= 0 || buildAttrs[key] >= buildMaxAttrs[key]) return;
      setBuildAttrs((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    } else {
      if (buildAttrs[key] <= buildBaseAttrs[key]) return;
      setBuildAttrs((prev) => ({ ...prev, [key]: prev[key] - 1 }));
    }
  };

  const currentStarRating = useMemo(
    () => calculateStarRating(buildAttrs, position),
    [buildAttrs, position]
  );
  const maxStarRating = useMemo(
    () => calculateStarRating(buildMaxAttrs, position),
    [buildMaxAttrs, position]
  );

  const posMeta = POSITIONS.find((p) => p.id === position)!;

  const handleStateChange = (st: string) => {
    retroAudio.play('click');
    setPickerState(st);
    setHsDivision('ALL');
    setHsRenderLimit(120);
    if (st !== 'ALL') {
      setSelectedState(st);
      const schools = getTeamsForEra('HIGH_SCHOOL', st);
      if (schools.length > 0 && !schools.some((s) => s.id === highSchoolId)) {
        setHighSchoolId(schools[0].id);
      }
    }
  };

  const handlePositionChange = (pos: Position) => {
    retroAudio.play('click');
    setPosition(pos);
    const meta = POSITIONS.find((p) => p.id === pos)!;
    const nextArch = meta.archetypes[0];
    setArchetype(nextArch);
    rollBuildPreset(pos, nextArch, buildTier, startEra);
  };

  const switchCareerMode = (nextMode: CareerModeRole) => {
    setCareerMode(nextMode);
    setSelectedFaceIndex(0);
    setFacePage(0);
    if (nextMode === 'COACH') {
      setFirstName((prev) => (prev === 'Marcus' || prev === 'Roger' ? 'Dan' : prev));
      setLastName((prev) => (prev === 'Vance' || prev === 'Sterling' ? 'Campbell' : prev));
      setAge((prev) => (prev < 26 ? 38 : Math.min(72, prev)));
    } else if (nextMode === 'COMMISSIONER') {
      setFirstName((prev) => (prev === 'Marcus' || prev === 'Dan' ? 'Roger' : prev));
      setLastName((prev) => (prev === 'Vance' || prev === 'Campbell' ? 'Sterling' : prev));
      setAge((prev) => (prev < 26 ? 48 : Math.min(72, prev)));
    } else {
      setFirstName((prev) => (prev === 'Dan' || prev === 'Roger' ? 'Marcus' : prev));
      setLastName((prev) => (prev === 'Campbell' || prev === 'Sterling' ? 'Vance' : prev));
      const [lo, hi] = getAgeBounds(startEra, false);
      setAge((prev) => (prev > hi ? lo + 2 : Math.max(lo, prev)));
    }
  };

  const handleRandomizeName = () => {
    retroAudio.play('click');
    if (isNonPlayerMode) {
      setFirstName(RANDOM_COACH_FIRST[Math.floor(Math.random() * RANDOM_COACH_FIRST.length)]);
      setLastName(RANDOM_COACH_LAST[Math.floor(Math.random() * RANDOM_COACH_LAST.length)]);
      const [lo, hi] = getAgeBounds(startEra, true);
      setAge(lo + Math.floor(Math.random() * (hi - lo + 1)));
      return;
    }
    setFirstName(RANDOM_FIRST_NAMES[Math.floor(Math.random() * RANDOM_FIRST_NAMES.length)]);
    setLastName(RANDOM_LAST_NAMES[Math.floor(Math.random() * RANDOM_LAST_NAMES.length)]);
    setJersey(Math.floor(Math.random() * 89) + 1);
    const [lo, hi] = getAgeBounds(startEra, false);
    setAge(lo + Math.floor(Math.random() * (hi - lo + 1)));
  };

  const handleRandomizeFace = () => {
    retroAudio.play('click');
    const nextFace = Math.floor(Math.random() * totalFaces);
    setSelectedFaceIndex(nextFace);
    setFacePage(Math.floor(nextFace / FACES_PER_PAGE));
  };

  const handleRandomizeTeam = (eraOverride?: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL') => {
    retroAudio.play('click');
    const targetEra = eraOverride ?? startEra;
    if (targetEra === 'HIGH_SCHOOL') {
      const randSt = US_STATES[Math.floor(Math.random() * US_STATES.length)];
      const pool = getTeamsForEra('HIGH_SCHOOL', randSt);
      const chosen = pool[Math.floor(Math.random() * pool.length)] ?? HIGH_SCHOOL_TEAMS[0];
      if (chosen) {
        setSelectedState(chosen.state || randSt);
        setPickerState(chosen.state || randSt);
        setHighSchoolId(chosen.id);
      }
    } else if (targetEra === 'COLLEGE') {
      const chosen = COLLEGE_TEAMS[Math.floor(Math.random() * COLLEGE_TEAMS.length)];
      if (chosen) {
        setCollegeSub((chosen.subdivision as 'FBS' | 'FCS' | 'D2') || 'FBS');
        setCollegeTeamId(chosen.id);
      }
    } else {
      const chosen = NFL_TEAMS[Math.floor(Math.random() * NFL_TEAMS.length)];
      if (chosen) setNflTeamId(chosen.id);
    }
  };

  const handleRandomizeProfile = () => {
    retroAudio.play('click');
    handleRandomizeName();
    handleRandomizeFace();
    if (isCoachMode) {
      const randScheme = COACH_SCHEME_OPTIONS[Math.floor(Math.random() * COACH_SCHEME_OPTIONS.length)];
      setCoachScheme(randScheme.id);
    } else if (!isCommissionerMode) {
      const randPos = POSITIONS[Math.floor(Math.random() * POSITIONS.length)];
      setPosition(randPos.id);
      const randArch = randPos.archetypes[Math.floor(Math.random() * randPos.archetypes.length)];
      setArchetype(randArch);
      rollBuildPreset(randPos.id, randArch, buildTier, startEra);
    }
    handleRandomizeTeam(startEra);
  };

  const openNewSaveLaunch = (slotIdx?: number) => {
    retroAudio.play('click');
    if (saves.length >= 5) {
      setSlotFullNotice(true);
      return;
    }
    setSlotFullNotice(false);
    setTargetSlotIndex(typeof slotIdx === 'number' ? slotIdx : Math.min(4, saves.length));
    setShowTeamPicker(false);
    setScreen('CHOOSE_TYPE');
  };

  const activeTeam =
    startEra === 'HIGH_SCHOOL'
      ? getTeamByIdForEra(highSchoolId, 'HIGH_SCHOOL', selectedState) ?? stateSchools[0]
      : startEra === 'COLLEGE'
        ? COLLEGE_TEAMS.find((t) => t.id === collegeTeamId) ?? COLLEGE_TEAMS[0]
        : NFL_TEAMS.find((t) => t.id === nflTeamId) ?? NFL_TEAMS[0];

  const finalizeAndCreateSave = (useFantasyDraft: boolean) => {
    retroAudio.play('success');
    const resolvedHs = activeTeam.era === 'HIGH_SCHOOL' ? activeTeam : stateSchools[0];
    const save = createNewCareer({
      firstName,
      lastName,
      jersey: isNonPlayerMode ? 0 : Math.max(0, Math.min(99, jersey)),
      position,
      archetype,
      faceStyle,
      skinTone,
      hairColor,
      state: resolvedHs?.state || selectedState,
      highSchoolId: resolvedHs?.id ?? stateSchools[0].id,
      startEra,
      collegeTeamId,
      nflTeamId,
      difficulty,
      quarterLength,
      playClockSeconds,
      age,
      manualRbControl: isCoachMode || position === 'RB',
      careerMode,
      coachScheme: isCoachMode ? coachScheme : undefined,
      startWithFantasyDraft: !isCommissionerMode && useFantasyDraft,
      cfpPlayoffTeams,
      customBuild: isNonPlayerMode
        ? undefined
        : {
            attrs: buildAttrs,
            max: buildMaxAttrs,
            remainingSkillPoints: bonusPointsLeft,
          },
    });
    save.rosterLimit = rosterSizeChoice;
    save.rosterSetupPrompted = true;
    save.pendingFantasyDraft = !isCommissionerMode && useFantasyDraft;
    onCreateSave(save, targetSlotIndex ?? undefined);
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCommissionerMode) {
      finalizeAndCreateSave(false);
      return;
    }
    retroAudio.play('click');
    setScreen('ROSTER_CHOICE');
  };

  // SCREEN 0: DEDICATED FULL-PAGE ROSTER CHOICE (Current Rosters vs Full-League Fantasy Draft)
  if (screen === 'ROSTER_CHOICE') {
    const eraTeams =
      startEra === 'NFL'
        ? NFL_TEAMS
        : startEra === 'COLLEGE'
          ? COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === (activeTeam.subdivision ?? 'FBS'))
          : stateSchools;
    const leagueLabel =
      startEra === 'NFL'
        ? `${NFL_TEAMS.length} NFL FRANCHISES`
        : startEra === 'COLLEGE'
          ? `${eraTeams.length} ${activeTeam.subdivision ?? 'FBS'} PROGRAMS`
          : `${Math.min(64, Math.max(8, eraTeams.length))} HS SCHOOLS`;
    const uni = activeTeam.uniforms.home;
    const theme = getTeamBackdropColors(uni.shirt);

    return (
      <div
        className="w-full flex-1 min-h-full text-white flex flex-col justify-between select-none"
        style={{ backgroundColor: theme.bg, ['--rb-stage-bg' as string]: theme.bg }}
      >
        <div
          className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3 border-b-2 border-black/45 shrink-0"
          style={{ backgroundColor: theme.dark }}
        >
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setScreen('NEW_SAVE');
            }}
            className="px-3 py-1.5 border-2 border-white/60 bg-black/35 text-[10px] text-white cursor-pointer hover:brightness-110"
          >
            ◀ BACK TO {isCoachMode ? 'COACH' : 'PLAYER'}
          </button>
          <h1 className="text-sm sm:text-xl text-[#E8C14B] rb-shadow tracking-wider">
            CHOOSE STARTING ROSTERS
          </h1>
          <div className="flex items-center gap-2">
            <TeamLogo team={activeTeam} size="xs" />
            <span className="hidden sm:inline text-[10px] text-white/90">{activeTeam.shortName.toUpperCase()}</span>
          </div>
        </div>

        <div className="w-full max-w-4xl mx-auto flex-1 px-4 py-6 flex flex-col justify-center gap-5">
          <div className="text-center space-y-1.5">
            <div className="text-[10px] text-[#38BDF8] tracking-widest">
              {(firstName || 'PLAYER').toUpperCase()} {(lastName || '').toUpperCase()} · {activeTeam.name.toUpperCase()} · {leagueLabel}
            </div>
            <h2 className="text-lg sm:text-2xl text-white rb-shadow">
              HOW DO YOU WANT TO BUILD THE LEAGUE?
            </h2>
            <p className="text-[10px] sm:text-[11px] text-white/85 normal-case max-w-2xl mx-auto leading-relaxed">
              This locks in your Season 1 format. If you choose Current Rosters, Fantasy Draft is disabled. If you choose Fantasy Draft, recruiting and trades unlock after the full draft finishes.
            </p>
          </div>

          {/* Roster Size Selector */}
          <div className="bg-black/35 border-2 border-white/30 p-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] text-[#E8C14B] font-bold">ACTIVE ROSTER LIMIT</div>
              <div className="text-[9px] text-white/75 normal-case">
                Determines how many players each team carries on its full roster.
              </div>
            </div>
            <div className="flex gap-2">
              {([10, 12, 30] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setRosterSizeChoice(sz);
                  }}
                  className={`px-4 py-2 border-2 text-[10px] font-bold cursor-pointer ${
                    rosterSizeChoice === sz
                      ? 'bg-[#E8C14B] text-[#0B1E46] border-white rb-no-text-shadow'
                      : 'bg-black/40 text-white border-white/30 hover:border-white/70'
                  }`}
                >
                  {sz === 30 ? 'FULL 30' : `${sz}-MAN`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => finalizeAndCreateSave(false)}
              className="bg-[#1B1024] border-4 border-white hover:border-[#E8C14B] p-5 text-left space-y-3 cursor-pointer shadow-[5px_5px_0_#000] transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 bg-[#E8C14B] text-[#0B1E46] text-[9px] font-bold rb-no-text-shadow">
                  STANDARD
                </span>
                <span className="text-[9px] text-white/65">IMMEDIATE KICKOFF</span>
              </div>
              <div className="text-base sm:text-lg text-[#E8C14B] rb-shadow">
                CURRENT {startEra === 'NFL' ? 'NFL' : startEra === 'COLLEGE' ? 'COLLEGE' : 'HS'} ROSTERS
              </div>
              <p className="text-[10px] text-white/85 normal-case leading-relaxed">
                Keep real team lineups, real starters, and authentic depth charts across the entire league. Jump straight into Week 1 (and Job Security first if Head Coach).
              </p>
              <div className="pt-2 text-[10px] text-[#E8C14B] font-bold">
                SELECT CURRENT ROSTERS ▶
              </div>
            </button>

            <button
              type="button"
              onClick={() => finalizeAndCreateSave(true)}
              className="bg-[#10291B] border-4 border-[#4ADE80] hover:brightness-110 p-5 text-left space-y-3 cursor-pointer shadow-[5px_5px_0_#000] transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 bg-[#4ADE80] text-[#052E16] text-[9px] font-bold rb-no-text-shadow">
                  SNAKE DRAFT
                </span>
                <span className="text-[9px] text-[#4ADE80]">{leagueLabel}</span>
              </div>
              <div className="text-base sm:text-lg text-[#4ADE80] rb-shadow">
                FULL-LEAGUE FANTASY DRAFT
              </div>
              <p className="text-[10px] text-white/90 normal-case leading-relaxed">
                Your current roster is wiped clean. Every team in {startEra === 'NFL' ? 'the NFL (all 32)' : startEra === 'COLLEGE' ? `${activeTeam.subdivision ?? 'FBS'} (all ${eraTeams.length})` : 'your league'} drafts from scratch in snake order — only the players you draft join your team!
              </p>
              <div className="pt-2 text-[10px] text-[#4ADE80] font-bold">
                START FULL FANTASY DRAFT ▶
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // SCREEN A: CHOOSE TEAM GRID (within New Save Launch)
  if (screen === 'NEW_SAVE' && showTeamPicker) {
    return (
      <div
        className="w-full flex-1 min-h-full bg-[#392751] text-white p-3 sm:p-5 flex flex-col justify-between gap-3"
        style={{ ['--rb-stage-bg' as string]: '#392751' }}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTeamPicker(false)}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-1.5 text-[9px]"
            >
              ◀ BACK
            </button>
            <RetroSectionTitle title="CHOOSE TEAM" />
            <span className="text-[8px] text-[#E8C14B]">
              {startEra === 'HIGH_SCHOOL'
                ? `${HIGH_SCHOOL_TEAMS.length}+ HS`
                : startEra === 'COLLEGE'
                  ? `${COLLEGE_TEAMS.length} NCAA`
                  : '32 PRO'}
            </span>
          </div>

          {startEra === 'COLLEGE' && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(['FBS', 'FCS', 'D2'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setCollegeSub(sub);
                    setCollegeConf('ALL');
                  }}
                  className={`rb-pixel-btn px-4 py-1.5 text-[9px] ${
                    collegeSub === sub ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                  }`}
                  style={collegeSub === sub ? { textShadow: 'none' } : undefined}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {startEra === 'HIGH_SCHOOL' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setShowStateGrid((v) => !v);
                  }}
                  className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                    showStateGrid ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-[#E8C14B]'
                  }`}
                  style={showStateGrid ? { textShadow: 'none' } : undefined}
                >
                  {showStateGrid ? 'HIDE STATE GRID' : `STATE GRID (${pickerState === 'ALL' ? 'ALL' : pickerState.toUpperCase()})`}
                </button>
                <select
                  value={pickerState}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="bg-[#2E1A39] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B]"
                >
                  <option value="ALL">ALL 50 STATES</option>
                  {US_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st.toUpperCase()}
                    </option>
                  ))}
                </select>
                <select
                  value={hsDivision}
                  onChange={(e) => {
                    setHsDivision(e.target.value);
                    setHsRenderLimit(120);
                  }}
                  className="bg-[#2E1A39] border-2 border-white px-2.5 py-1.5 text-[8px] text-white"
                >
                  {stateDivisions.map((d) => (
                    <option key={d} value={d}>
                      {d === 'ALL' ? 'ALL CLASSES' : d.toUpperCase()}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={hsQuery}
                  onChange={(e) => {
                    setHsQuery(e.target.value);
                    setHsRenderLimit(120);
                  }}
                  placeholder="SEARCH SCHOOL OR CITY..."
                  className="bg-white border-2 border-black px-2.5 py-1.5 text-[8px] text-black placeholder:text-black/45 min-w-[190px]"
                />
                <span className="text-[7px] text-white/80">
                  {filteredSchools.length.toLocaleString()} SCHOOLS
                </span>
              </div>

              {showStateGrid && (() => {
                const totalStPages = Math.ceil(US_STATES.length / 16);
                const pageStates = US_STATES.slice(statePage * 16, (statePage + 1) * 16);
                return (
                  <div className="bg-[#2E1A39] border-2 border-white p-3 space-y-2.5 shadow-[3px_3px_0_#000]">
                    <div className="flex items-center justify-between text-[8px]">
                      <span className="text-[#E8C14B]">SELECT STATE ({statePage + 1} / {totalStPages})</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setStatePage((p) => (p - 1 + totalStPages) % totalStPages);
                          }}
                          className="rb-pixel-btn bg-[#4A325A] text-white px-2 py-0.5 text-[8px]"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setStatePage((p) => (p + 1) % totalStPages);
                          }}
                          className="rb-pixel-btn bg-[#4A325A] text-white px-2 py-0.5 text-[8px]"
                        >
                          ▶
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {pageStates.map((st) => {
                        const isPicked = pickerState === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              handleStateChange(st);
                              setShowStateGrid(false);
                            }}
                            className={`rb-pixel-btn py-2 px-2 text-[8px] truncate ${
                              isPicked ? 'bg-[#E8C14B] text-black' : 'bg-[#22112C] text-white'
                            }`}
                            style={isPicked ? { textShadow: 'none' } : undefined}
                          >
                            {st.toUpperCase()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {startEra === 'COLLEGE' && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {collegeConferences.map((cf) => (
                <button
                  key={cf}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setCollegeConf(cf);
                  }}
                  className={`px-2 py-1 border-2 text-[7px] cursor-pointer ${
                    collegeConf === cf
                      ? 'bg-[#E8C14B] text-black border-white'
                      : 'bg-[#2E1A39] text-white border-white/60'
                  }`}
                >
                  {cf.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-[340px] overflow-y-auto pr-1">
            {(startEra === 'HIGH_SCHOOL'
              ? filteredSchools.slice(0, hsRenderLimit)
              : startEra === 'COLLEGE'
                ? filteredColleges
                : NFL_TEAMS
            ).map((team) => {
              const selected =
                (startEra === 'HIGH_SCHOOL' && highSchoolId === team.id) ||
                (startEra === 'COLLEGE' && collegeTeamId === team.id) ||
                (startEra === 'NFL' && nflTeamId === team.id);
              const ovrDisplay = team.ovr ?? Math.round(((team.offense + team.defense) / 2) * 10);
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    if (startEra === 'HIGH_SCHOOL') {
                      setHighSchoolId(team.id);
                      if (team.state) setSelectedState(team.state);
                    } else if (startEra === 'COLLEGE') setCollegeTeamId(team.id);
                    else setNflTeamId(team.id);
                    setShowTeamPicker(false);
                  }}
                  className={`rb-pixel-btn px-2.5 py-2 flex items-center justify-between gap-2 text-left ${
                    selected ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                  }`}
                  style={{
                    borderColor: selected ? '#FFFFFF' : team.uniforms.home.stripe || '#FFFFFF',
                    ...(selected ? { textShadow: 'none' } : {}),
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <TeamLogo team={team} size="xs" />
                    <div className="min-w-0">
                      <div className="text-[8px] truncate">{team.name.toUpperCase()}</div>
                      <div className={`text-[7px] truncate mt-0.5 ${selected ? 'text-black/75' : 'text-[#E8C14B]'}`}>
                        {team.era === 'NFL'
                          ? formatDivisionTitle(team.conference, team.division)
                          : team.era === 'HIGH_SCHOOL'
                            ? `${team.city.toUpperCase()}, ${team.stateCode || ''} · ${team.division.toUpperCase()}`
                            : `${team.conference.toUpperCase()} · ${team.division.toUpperCase()}`}
                      </div>
                    </div>
                  </div>
                  <span className="text-[8px] shrink-0">
                    {team.era === 'HIGH_SCHOOL' ? `${ovrDisplay}` : Math.round(((team.offense + team.defense) / 2) * 10) / 10}
                  </span>
                </button>
              );
            })}
          </div>
          {startEra === 'HIGH_SCHOOL' && filteredSchools.length > hsRenderLimit && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setHsRenderLimit((n) => n + 120)}
                className="rb-pixel-btn bg-[#2E1A39] text-[#E8C14B] px-4 py-1.5 text-[8px]"
              >
                SHOW MORE ({hsRenderLimit} / {filteredSchools.length.toLocaleString()})
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (screen === 'CHOOSE_TYPE') {
    return (
      <div
        className="w-full flex-1 min-h-full bg-[#392751] text-white p-4 sm:p-8 flex flex-col items-center justify-center gap-6"
        style={{ ['--rb-stage-bg' as string]: '#392751' }}
      >
        <div className="max-w-3xl w-full bg-[#2E1A39] border-4 border-white p-6 shadow-[6px_6px_0_#000] space-y-6 text-center">
          <RetroSectionTitle title="CHOOSE CAREER TYPE" />
          <div className="text-[9px] text-[#E8C14B]">
            BUILD AN INDIVIDUAL PLAYER, COACH &amp; RECRUIT A TEAM, OR GOVERN THE ENTIRE LEAGUE AS COMMISSIONER
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                switchCareerMode('PLAYER');
                setScreen('NEW_SAVE');
              }}
              className="rb-pixel-btn bg-[#4A325A] border-2 border-white p-5 flex flex-col items-center gap-2 hover:bg-[#5B406D] cursor-pointer"
            >
              <div className="text-[11px] text-[#E8C14B] font-bold">PLAYER CAREER</div>
              <div className="text-[7px] text-white/85 leading-relaxed">
                CREATE ONE ATHLETE · EARN STARTING SPOT · CONTROL YOUR PLAYER · NIL &amp; DRAFT
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                switchCareerMode('COACH');
                setScreen('NEW_SAVE');
              }}
              className="rb-pixel-btn bg-[#14532D] border-2 border-[#E8C14B] p-5 flex flex-col items-center gap-2 hover:bg-[#166534] cursor-pointer"
            >
              <div className="text-[11px] text-[#E8C14B] font-bold">COACH CAREER</div>
              <div className="text-[7px] text-white/85 leading-relaxed">
                HEAD COACH &amp; GM · CONTROL FULL TEAM · RECRUITING / PORTAL / DRAFT · JOB SECURITY
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                switchCareerMode('COMMISSIONER');
                setScreen('NEW_SAVE');
              }}
              className="rb-pixel-btn bg-[#0C2D57] border-2 border-[#38BDF8] p-5 flex flex-col items-center gap-2 hover:bg-[#12407A] cursor-pointer"
            >
              <div className="text-[11px] text-[#38BDF8] font-bold">COMMISSIONER</div>
              <div className="text-[7px] text-white/85 leading-relaxed">
                WATCH ANY LIVE LEAGUE MATCHUP · FULL STANDINGS &amp; STATS · PASS RULE CHANGES AT LEAGUE MEETINGS
              </div>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setScreen('SLOTS')}
            className="rb-pixel-btn bg-[#22112C] text-white px-4 py-2 text-[8px]"
          >
            ◀ BACK TO SAVES
          </button>
        </div>
      </div>
    );
  }

  // SCREEN B: CLEAN MY-PLAYER-STYLE "CREATE A PLAYER / COACH" SCREEN
  if (screen === 'NEW_SAVE') {
    const uni = activeTeam.uniforms.home;
    const theme = getTeamBackdropColors(uni.shirt);
    const ovrDisplay = Math.min(99, Math.max(52, Math.round(48 + currentStarRating * 10)));
    const potDisplay = Math.min(99, Math.max(ovrDisplay, Math.round(48 + maxStarRating * 10)));
    const eraShort = startEra === 'HIGH_SCHOOL' ? 'HS' : startEra === 'COLLEGE' ? 'FR' : 'RK';
    const eraFull = startEra === 'HIGH_SCHOOL' ? 'HIGH SCHOOL' : startEra === 'COLLEGE' ? 'COLLEGE' : 'PRO NFL';
    const bevelCardStyle: React.CSSProperties = { backgroundColor: theme.dark };
    const bevelTileStyle: React.CSSProperties = {
      backgroundColor: theme.tile,
      borderTopColor: theme.borderHi,
      borderLeftColor: theme.borderHi,
    };

    return (
      <form
        onSubmit={handleStart}
        className="w-full flex-1 min-h-full text-white flex flex-col justify-between select-none"
        style={{ backgroundColor: theme.bg, ['--rb-stage-bg' as string]: theme.bg }}
      >
        {/* Top Bar matching MY CAREER */}
        <div
          className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3 border-b-2 border-black/45 shrink-0"
          style={{ backgroundColor: theme.dark }}
        >
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setScreen('CHOOSE_TYPE');
            }}
            className="px-3 py-1.5 border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] sm:text-xs text-white tracking-wider cursor-pointer hover:brightness-110"
            style={bevelTileStyle}
          >
            ◀ BACK
          </button>

          <h1 className="text-base sm:text-2xl text-white rb-shadow tracking-wider truncate">
            {isCommissionerMode ? 'CREATE COMMISSIONER' : isCoachMode ? 'CREATE COACH' : 'CREATE PLAYER'}
          </h1>

          <button
            type="button"
            onClick={handleRandomizeProfile}
            className="px-3 py-1.5 border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] sm:text-xs text-[#E8C14B] tracking-wider cursor-pointer hover:brightness-110"
            style={bevelTileStyle}
          >
            RANDOMIZE
          </button>
        </div>

        {/* Main 2-Column Hero Layout (mirrors MY PLAYER 4/8 proportions & spacing) */}
        <div className="w-full max-w-[1220px] mx-auto flex-1 px-3 sm:px-6 py-4 sm:py-5 flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT COLUMN: Hero Portrait + Side Sprite + Dark Identity/OVR/Attributes Card */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-3 min-h-0">
              {/* Hero Showcase directly on dynamic team color backdrop */}
              <div className="flex flex-col justify-end pt-1 pb-1">
                <div className="flex items-center justify-between mb-1.5 px-1">
                  <span className="text-sm sm:text-base text-white rb-shadow tracking-wider">
                    {isCommissionerMode ? `COMM · ${eraFull}` : isCoachMode ? `HC ${activeTeam.shortName.toUpperCase()}` : `#${jersey} ${position}`}
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-[#E8C14B] tracking-wider">
                    {eraFull}
                  </span>
                </div>
                <div className="flex items-end justify-center gap-5 px-2 pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setFacePage(Math.floor(faceStyle / FACES_PER_PAGE));
                      setShowFaceModal(true);
                    }}
                    title="Change Face"
                    className="cursor-pointer transition-transform hover:scale-105 bg-transparent border-0 p-0"
                  >
                    <PixelPortrait
                      skinTone={skinTone}
                      hairColor={hairColor}
                      faceStyle={faceStyle}
                      jerseyColor={uni.shirt}
                      sleeveColor={uni.sleeve}
                      helmetColor={uni.helmet}
                      jerseyNumber={isNonPlayerMode ? undefined : jersey}
                      isCoach={isNonPlayerMode}
                      size={96}
                      transparent
                    />
                  </button>
                  {!isNonPlayerMode ? (
                    <PixelSidePlayer uniform={uni} skinTone={skinTone} size={84} />
                  ) : (
                    <div className="pb-2">
                      <TeamLogo team={activeTeam} size="md" />
                    </div>
                  )}
                </div>
              </div>

              {/* Dark Beveled Identity, OVR & Attribute Card */}
              <div
                className="flex-1 p-4 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 flex flex-col gap-3"
                style={bevelCardStyle}
              >
                <div className="text-center">
                  <div className="text-lg sm:text-xl text-white rb-shadow truncate tracking-wide">
                    {(firstName || 'FIRST').toUpperCase()} {(lastName || 'LAST').toUpperCase()}
                  </div>
                  <div className="text-[11px] sm:text-xs text-[#E8C14B] tracking-widest mt-0.5 truncate">
                    {isCommissionerMode
                      ? `${eraFull} COMMISSIONER`
                      : isCoachMode
                        ? coachScheme.replace(/_/g, ' ')
                        : archetype.toUpperCase().replace('TECHNICIAN', 'TECH')}
                  </div>
                </div>

                {/* Team Logo · Big Gold OVR/POT · Era/Role Badge */}
                <div className="flex items-center justify-between gap-3 px-2 py-1">
                  <div className="shrink-0">
                    <TeamLogo team={activeTeam} size="md" />
                  </div>
                  <div className="flex flex-col items-center">
                    {isNonPlayerMode ? (
                      <>
                        <span className="text-2xl sm:text-3xl text-[#E8C14B] leading-none rb-shadow tabular-nums">
                          AGE {age}
                        </span>
                        <span className="text-[10px] text-white/80 mt-1 tracking-wider">
                          {isCommissionerMode ? 'COMMISSIONER' : 'HEAD COACH'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-3xl sm:text-4xl text-[#E8C14B] leading-none rb-shadow tabular-nums">
                          {ovrDisplay}
                        </span>
                        <span className="text-[10px] text-white/85 mt-1 tracking-wider tabular-nums">
                          OVR · {potDisplay} POT
                        </span>
                      </>
                    )}
                  </div>
                  <div className="w-11 h-11 border-2 border-[#E8C14B] bg-black/35 flex items-center justify-center text-sm text-[#E8C14B] rb-shadow shrink-0">
                    {isCommissionerMode ? 'CM' : isCoachMode ? 'HC' : eraShort}
                  </div>
                </div>

                {/* Face Controls */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setFacePage(Math.floor(faceStyle / FACES_PER_PAGE));
                      setShowFaceModal(true);
                    }}
                    className="flex-1 py-2 border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] text-[#E8C14B] tracking-wider cursor-pointer hover:brightness-110"
                    style={bevelTileStyle}
                  >
                    FACE #{faceStyle + 1}/{totalFaces} ▸
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomizeFace}
                    title="Randomize Face"
                    className="px-3.5 py-2 border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] text-white cursor-pointer hover:brightness-110"
                    style={bevelTileStyle}
                  >
                    RND
                  </button>
                </div>

                {/* Player Attributes & Stars OR Coach/Commissioner Summary */}
                {isCommissionerMode ? (
                  <div className="mt-auto bg-black/25 border border-white/15 p-3 space-y-1.5 text-[10px] sm:text-[11px] text-white/90 leading-relaxed">
                    <div className="text-[#38BDF8] tracking-wider">COMMISSIONER OFFICE</div>
                    <p className="normal-case text-white/80">
                      Watch live CPU matchups across the league, inspect standings and stat leaders, and pass rule changes at League Meetings.
                    </p>
                  </div>
                ) : isCoachMode ? (
                  <div className="mt-auto bg-black/25 border border-white/15 p-3 space-y-1.5 text-[10px] sm:text-[11px] text-white/90 leading-relaxed">
                    <div className="text-[#E8C14B] tracking-wider">HEAD COACH DUTIES</div>
                    <p className="normal-case text-white/80">
                      Full offensive playcalling, recruiting / transfer portal / draft, roster depth chart, and job security.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-2 border-t border-white/15">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <span className="inline-flex items-center gap-1.5 text-white/90">
                        <PixelStars rating={currentStarRating} />
                      </span>
                      <span className="px-2 py-0.5 bg-[#E8C14B] text-[#0B1E46] font-bold tracking-wider rb-no-text-shadow tabular-nums">
                        {bonusPointsLeft} PTS LEFT
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: '2_5', title: '2-5★' },
                          { id: '25_45', title: '2.5-4.5★' },
                          { id: '3_4', title: '3-4★' },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setBuildTier(preset.id);
                            rollBuildPreset(position, archetype, preset.id, startEra);
                          }}
                          className={`flex-1 py-1 border text-[9px] cursor-pointer ${
                            buildTier === preset.id
                              ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                              : 'bg-black/35 text-white/85 border-white/25 hover:border-white/60'
                          }`}
                        >
                          {preset.title}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => rollBuildPreset(position, archetype, buildTier, startEra)}
                        className="px-2.5 py-1 bg-black/45 border border-[#E8C14B]/70 text-[#E8C14B] text-[9px] cursor-pointer hover:brightness-110"
                      >
                        ROLL
                      </button>
                    </div>

                    {/* Clean Horizontal Mint-Green Attribute Bars with -/+ */}
                    <div className="space-y-2 pt-0.5">
                      {(
                        [
                          { key: 'skill', label: getSkillLabel(position).toUpperCase().slice(0, 6) },
                          { key: 'speed', label: 'SPEED' },
                          { key: 'strength', label: 'STR' },
                          { key: 'stamina', label: 'STAM' },
                          { key: 'footballIq', label: 'IQ' },
                          { key: 'clutch', label: 'CLUTCH' },
                        ] as { key: keyof PlayerAttributes; label: string }[]
                      ).map((row) => {
                        const cur = buildAttrs[row.key];
                        const baseVal = buildBaseAttrs[row.key];
                        const cap = buildMaxAttrs[row.key];
                        return (
                          <div key={row.key} className="flex items-center gap-2 tabular-nums">
                            <span className="w-14 shrink-0 text-[10px] text-white/90 truncate">
                              {row.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustBuildAttr(row.key, -1)}
                              disabled={cur <= baseVal}
                              className="w-6 h-5 bg-black/40 border border-white/40 text-xs leading-none disabled:opacity-30 cursor-pointer hover:bg-black/65"
                            >
                              -
                            </button>
                            <div className="flex-1 h-2.5 bg-black/55 border border-black/40 overflow-hidden relative">
                              <div
                                className="h-full bg-white/15 absolute left-0 top-0"
                                style={{ width: `${Math.min(100, cap * 10)}%` }}
                              />
                              <div
                                className="h-full relative"
                                style={{
                                  width: `${Math.max(6, Math.min(100, cur * 10))}%`,
                                  backgroundColor: '#7CE8A8',
                                }}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => adjustBuildAttr(row.key, 1)}
                              disabled={bonusPointsLeft <= 0 || cur >= cap}
                              className="w-6 h-5 bg-[#22A84A] border border-white/60 text-xs leading-none disabled:opacity-30 cursor-pointer hover:brightness-110"
                            >
                              +
                            </button>
                            <span className="w-9 text-right text-[10px] text-[#E8C14B] shrink-0">
                              {cur}/{cap}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Spacious Gold-Tabbed Beveled Cards */}
            <div className="lg:col-span-8 flex flex-col gap-4 justify-between">
              {/* Card 1: IDENTITY & MODE */}
              <div
                className="relative pt-5 pb-4 px-4 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 space-y-3"
                style={bevelCardStyle}
              >
                <div className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-[#E8C14B] border border-black text-[10px] text-[#0B1E46] tracking-wider font-bold rb-no-text-shadow">
                  IDENTITY &amp; ROLE
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                  <div className="sm:col-span-4 space-y-1">
                    <label className="block text-[9px] text-white/75 tracking-wider">FIRST NAME</label>
                    <input
                      type="text"
                      maxLength={14}
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="FIRST"
                      className="w-full bg-white border-2 border-black px-3 py-2 text-xs text-black font-bold uppercase shadow-[inset_0_2px_0_rgba(0,0,0,0.14)]"
                    />
                  </div>
                  <div className={`${isNonPlayerMode ? 'sm:col-span-6' : 'sm:col-span-4'} space-y-1`}>
                    <label className="block text-[9px] text-white/75 tracking-wider">LAST NAME</label>
                    <input
                      type="text"
                      maxLength={14}
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="LAST"
                      className="w-full bg-white border-2 border-black px-3 py-2 text-xs text-black font-bold uppercase shadow-[inset_0_2px_0_rgba(0,0,0,0.14)]"
                    />
                  </div>
                  {!isNonPlayerMode && (
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-[9px] text-white/75 tracking-wider">JERSEY #</label>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={jersey}
                        onChange={(e) => setJersey(Number(e.target.value))}
                        className="w-full bg-white border-2 border-black px-2 py-2 text-xs text-black font-bold text-center shadow-[inset_0_2px_0_rgba(0,0,0,0.14)]"
                      />
                    </div>
                  )}
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[9px] text-transparent select-none">RND</label>
                    <button
                      type="button"
                      onClick={handleRandomizeName}
                      className="w-full py-2 border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] text-[#E8C14B] cursor-pointer hover:brightness-110"
                      style={bevelTileStyle}
                    >
                      RND
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2.5 bg-black/30 border border-white/15 px-3 py-1.5">
                    <span className="text-[10px] text-[#E8C14B]">
                      {isCommissionerMode ? 'AGE' : isCoachMode ? 'COACH AGE' : 'AGE'} ({ageMin}-{ageMax})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setAge((prev) => Math.max(ageMin, prev - 1));
                      }}
                      disabled={age <= ageMin}
                      className="w-7 h-6 bg-black/45 border border-white/50 text-xs disabled:opacity-35 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-xs text-white w-7 text-center tabular-nums">{age}</span>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setAge((prev) => Math.min(ageMax, prev + 1));
                      }}
                      disabled={age >= ageMax}
                      className="w-7 h-6 bg-[#22A84A] border border-white/70 text-xs disabled:opacity-35 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['PLAYER', 'COACH', 'COMMISSIONER'] as const).map((cm) => (
                      <button
                        key={cm}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          switchCareerMode(cm);
                        }}
                        className={`px-3 py-2 border-2 text-[9px] tracking-wider cursor-pointer ${
                          careerMode === cm
                            ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                            : 'bg-black/35 text-white border-white/30 hover:border-white/65'
                        }`}
                      >
                        {cm === 'PLAYER' ? 'PLAYER' : cm === 'COACH' ? 'COACH' : 'COMMISH'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Roster choice now lives on its own dedicated full-page screen right after creation */}
              </div>

              {/* Card 2: POSITION & ARCHETYPE (Player) OR COACHING SCHEME (Coach) OR LEAGUE AUTHORITY (Commissioner) */}
              {isCommissionerMode ? (
                <div
                  className="relative pt-5 pb-4 px-4 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 space-y-2"
                  style={bevelCardStyle}
                >
                  <div className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-[#38BDF8] border border-black text-[10px] text-[#0B1E46] tracking-wider font-bold rb-no-text-shadow">
                    LEAGUE GOVERNANCE
                  </div>
                  <div className="text-[10px] text-white/90 leading-relaxed normal-case">
                    You oversee the entire {startEra.replace('_', ' ')} league. Watch any weekly CPU game live, inspect league stats and standings, adjust team power ratings, and pass rule changes at League Meetings.
                  </div>
                </div>
              ) : isCoachMode ? (
                <div
                  className="relative pt-5 pb-4 px-4 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 space-y-2.5"
                  style={bevelCardStyle}
                >
                  <div className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-[#E8C14B] border border-black text-[10px] text-[#0B1E46] tracking-wider font-bold rb-no-text-shadow">
                    COACHING SCHEME
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {COACH_SCHEME_OPTIONS.map((sc) => {
                      const active = coachScheme === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setCoachScheme(sc.id);
                          }}
                          className={`p-3 border-2 text-left cursor-pointer ${
                            active
                              ? 'bg-[#E8C14B] text-[#0B1E46] border-white rb-no-text-shadow'
                              : 'bg-black/30 text-white border-white/25 hover:border-white/65'
                          }`}
                        >
                          <div className="text-[11px] font-bold tracking-wide">{sc.label}</div>
                          <div className={`text-[9px] mt-1 normal-case ${active ? 'text-[#0B1E46]/80' : 'text-white/75'}`}>
                            {sc.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div
                  className="relative pt-5 pb-4 px-4 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 space-y-3"
                  style={bevelCardStyle}
                >
                  <div className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-[#E8C14B] border border-black text-[10px] text-[#0B1E46] tracking-wider font-bold rb-no-text-shadow">
                    POSITION &amp; ARCHETYPE
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {POSITIONS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handlePositionChange(p.id)}
                        className={`py-2 border-2 text-center cursor-pointer transition-colors ${
                          position === p.id
                            ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                            : 'bg-black/35 text-white border-white/25 hover:border-white/70'
                        }`}
                      >
                        <div className="text-xs tracking-wider">{p.id}</div>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-[9px] text-white/70 tracking-wider mr-1">STYLE:</span>
                    {posMeta.archetypes.map((arch) => (
                      <button
                        key={arch}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setArchetype(arch);
                          rollBuildPreset(position, arch, buildTier, startEra);
                        }}
                        className={`px-3 py-1.5 border text-[10px] cursor-pointer ${
                          archetype === arch
                            ? 'bg-white text-[#0B1E46] border-black font-bold rb-no-text-shadow'
                            : 'bg-black/35 text-white/90 border-white/30 hover:border-white/70'
                        }`}
                      >
                        {arch.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Card 3: STARTING TEAM & ERA */}
              <div
                className="relative pt-5 pb-4 px-4 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 space-y-3"
                style={bevelCardStyle}
              >
                <div className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-[#E8C14B] border border-black text-[10px] text-[#0B1E46] tracking-wider font-bold rb-no-text-shadow">
                  STARTING TEAM &amp; ERA
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'HIGH_SCHOOL', label: 'HIGH SCHOOL' },
                      { id: 'COLLEGE', label: 'COLLEGE' },
                      { id: 'NFL', label: 'PRO NFL' },
                    ] as const
                  ).map((era) => (
                    <button
                      key={era.id}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setStartEra(era.id);
                        const [lo, hi] = getAgeBounds(era.id, isNonPlayerMode);
                        setAge((prev) => Math.max(lo, Math.min(hi, prev)));
                        if (!isNonPlayerMode) {
                          rollBuildPreset(position, archetype, buildTier, era.id);
                        }
                      }}
                      className={`py-2 border-2 text-[10px] sm:text-[11px] tracking-wider cursor-pointer ${
                        startEra === era.id
                          ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                          : 'bg-black/35 text-white border-white/25 hover:border-white/65'
                      }`}
                    >
                      {era.label}
                    </button>
                  ))}
                </div>

                {isCommissionerMode ? (
                  <div className="bg-black/30 border-2 border-[#38BDF8]/60 px-3.5 py-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-[#38BDF8] font-bold tracking-wide">
                          {startEra === 'NFL'
                            ? 'NATIONAL FOOTBALL LEAGUE (32 TEAMS)'
                            : startEra === 'COLLEGE'
                              ? `NCAA COLLEGE FOOTBALL (${COLLEGE_TEAMS.length} PROGRAMS)`
                              : `${selectedState.toUpperCase()} HIGH SCHOOL ASSOCIATION`}
                        </div>
                        <div className="text-[9px] text-white/75 normal-case mt-0.5">
                          Commissioner oversees the entire league — no single team required.
                        </div>
                      </div>
                      {startEra === 'HIGH_SCHOOL' && (
                        <button
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setShowStateGrid(true);
                          }}
                          className="px-3 py-1.5 border border-[#38BDF8] bg-[#0B1E46] text-[9px] text-[#38BDF8] cursor-pointer hover:brightness-110"
                        >
                          STATE: {selectedState.toUpperCase()} ▸
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setShowTeamPicker(true);
                      }}
                      className="flex-1 bg-black/35 hover:bg-black/50 border-2 border-white/40 hover:border-[#E8C14B] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <TeamLogo team={activeTeam} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm text-white truncate tracking-wide">
                            {activeTeam.name.toUpperCase()}
                          </div>
                          <div className="text-[10px] text-[#E8C14B] truncate mt-0.5">
                            {activeTeam.era === 'NFL'
                              ? formatDivisionTitle(activeTeam.conference, activeTeam.division)
                              : `${activeTeam.conference.toUpperCase()} · ${activeTeam.division.toUpperCase()}`}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-[#E8C14B] shrink-0 px-2 py-1 bg-black/40 border border-[#E8C14B]/50">
                        CHANGE ▸
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRandomizeTeam(startEra)}
                      className="px-4 py-2.5 border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] text-[#E8C14B] cursor-pointer hover:brightness-110 shrink-0"
                      style={bevelTileStyle}
                    >
                      RND TEAM
                    </button>
                  </div>
                )}
              </div>

              {/* Card 4: GAME OPTIONS */}
              <div
                className="relative pt-5 pb-4 px-4 border-t border-l border-white/15 border-b-2 border-r-2 border-b-black/50 border-r-black/50 space-y-3"
                style={bevelCardStyle}
              >
                <div className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-[#E8C14B] border border-black text-[10px] text-[#0B1E46] tracking-wider font-bold rb-no-text-shadow">
                  GAME OPTIONS
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[9px] text-white/75 tracking-wider mb-1.5">DIFFICULTY</div>
                    <div className="grid grid-cols-5 gap-1">
                      {DIFFICULTY_OPTIONS.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setDifficulty(d.id);
                          }}
                          className={`py-1.5 border text-[9px] cursor-pointer ${
                            difficulty === d.id
                              ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                              : 'bg-black/35 text-white border-white/25 hover:border-white/60'
                          }`}
                        >
                          {d.label.slice(0, 4)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[9px] text-white/75 tracking-wider mb-1.5">QUARTER LENGTH</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {QUARTER_OPTIONS.map((q) => (
                        <button
                          key={q.value}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setQuarterLength(q.value);
                          }}
                          className={`py-1.5 border text-[10px] cursor-pointer ${
                            quarterLength === q.value
                              ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                              : 'bg-black/35 text-white border-white/25 hover:border-white/60'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[9px] text-white/75 tracking-wider mb-1.5">PLAY CLOCK</div>
                    <div className="grid grid-cols-4 gap-1">
                      {PLAY_CLOCK_OPTIONS.map((pc) => (
                        <button
                          key={pc.value}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setPlayClockSeconds(pc.value);
                          }}
                          className={`py-1.5 border text-[9px] cursor-pointer ${
                            playClockSeconds === pc.value
                              ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                              : 'bg-black/35 text-white border-white/25 hover:border-white/60'
                          }`}
                        >
                          {pc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {isCoachMode && startEra === 'COLLEGE' ? (
                    <div>
                      <div className="text-[9px] text-white/75 tracking-wider mb-1.5">CFP PLAYOFF TEAMS</div>
                      <div className="grid grid-cols-5 gap-1">
                        {([2, 4, 8, 12, 24] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              setCfpPlayoffTeams(cnt);
                            }}
                            className={`py-1.5 border text-[10px] cursor-pointer ${
                              cfpPlayoffTeams === cnt
                                ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                                : 'bg-black/35 text-white border-white/25 hover:border-white/60'
                            }`}
                          >
                            {cnt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {!isCoachMode && startEra === 'COLLEGE' && (
                    <div className="sm:col-span-2">
                      <div className="text-[9px] text-white/75 tracking-wider mb-1.5">CFP PLAYOFF TEAMS</div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {([2, 4, 8, 12, 24] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => {
                              retroAudio.play('click');
                              setCfpPlayoffTeams(cnt);
                            }}
                            className={`py-1.5 border text-[10px] cursor-pointer ${
                              cfpPlayoffTeams === cnt
                                ? 'bg-[#E8C14B] text-[#0B1E46] border-white font-bold rb-no-text-shadow'
                                : 'bg-black/35 text-white border-white/25 hover:border-white/60'
                            }`}
                          >
                            {cnt} TEAMS
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Bottom Launch Bar */}
        <div
          className="px-4 sm:px-6 py-3 border-t-2 border-black/45 flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{ backgroundColor: theme.dark }}
        >
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setScreen('SLOTS');
            }}
            className="px-4 py-2 border-t-2 border-l-2 border-b-2 border-r-2 border-b-black/60 border-r-black/60 text-[10px] sm:text-xs text-white cursor-pointer hover:brightness-110"
            style={bevelTileStyle}
          >
            ◀ SAVE SLOTS
          </button>

          <div className="hidden md:block text-[11px] text-white/90 tracking-wide truncate">
            {isCommissionerMode
              ? `COMMISH ${(firstName || 'FIRST').toUpperCase()} ${(lastName || 'LAST').toUpperCase()} · ${eraFull} · ${activeTeam.name.toUpperCase()}`
              : isCoachMode
                ? `HC ${(firstName || 'FIRST').toUpperCase()} ${(lastName || 'LAST').toUpperCase()} · ${coachScheme.replace(/_/g, ' ')} · ${activeTeam.name.toUpperCase()}`
                : `${(firstName || 'FIRST').toUpperCase()} ${(lastName || 'LAST').toUpperCase()} · #${jersey} ${position} · ${ovrDisplay} OVR · ${activeTeam.name.toUpperCase()}`}
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 bg-[#E8C14B] hover:brightness-105 text-[#0B1E46] border-t-2 border-l-2 border-[#FFF1B5] border-b-2 border-r-2 border-b-[#9A7A1C] border-r-[#9A7A1C] text-xs sm:text-sm font-bold tracking-wider inline-flex items-center gap-2 cursor-pointer rb-no-text-shadow"
          >
            <span>
              {isCommissionerMode
                ? 'OPEN LEAGUE OFFICE'
                : 'NEXT: CHOOSE ROSTERS'}
            </span>
            <PixelPlayArrow color="#0B1E46" size={12} />
          </button>
        </div>

        {/* ALL RETRO BOWL FACES GRID MODAL — 8 FULL PAGES (96 PLAYER FACES) OR 3 PAGES (36 COACH FACES), ZERO FILTERS */}
        {showFaceModal && (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl bg-[#115E32] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
              <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
                <div className="text-xs sm:text-sm text-white rb-shadow">
                  <span className="text-[#EF4444]">*</span>
                  <span className="text-white">*</span>
                  <span className="mx-2 text-[#E8C14B]">
                    {isNonPlayerMode ? 'COACH & EXEC FACES' : 'ALL RETRO BOWL FACES'} · PAGE {facePage + 1}/{totalFacePages}
                  </span>
                  <span className="text-white">*</span>
                  <span className="text-[#EF4444]">*</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFaceModal(false)}
                  className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-1 text-[9px]"
                >
                  DONE
                </button>
              </div>

              {/* Pagination Controls: 8 full pages (12 per page = 96 faces) */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B4222] border-2 border-white/60 p-2">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setFacePage((p) => (p - 1 + totalFacePages) % totalFacePages);
                  }}
                  className="rb-pixel-btn bg-[#2E1A39] text-white px-2.5 py-1 text-[8px]"
                >
                  ◀ PREV
                </button>
                <div className="flex flex-wrap items-center gap-1">
                  {Array.from({ length: totalFacePages }).map((_, pg) => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setFacePage(pg);
                      }}
                      className={`px-2 py-1 border text-[8px] cursor-pointer ${
                        facePage === pg
                          ? 'bg-[#E8C14B] text-black border-white font-bold'
                          : 'bg-[#2E1A39] text-white border-white/50'
                      }`}
                    >
                      {pg + 1}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setFacePage((p) => (p + 1) % totalFacePages);
                  }}
                  className="rb-pixel-btn bg-[#2E1A39] text-white px-2.5 py-1 text-[8px]"
                >
                  NEXT ▶
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {Array.from({ length: FACES_PER_PAGE }).map((_, offset) => {
                  const faceIdx = facePage * FACES_PER_PAGE + offset;
                  if (faceIdx >= totalFaces) return null;
                  const selected = faceStyle === faceIdx;
                  return (
                    <button
                      key={faceIdx}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setSelectedFaceIndex(faceIdx);
                        setShowFaceModal(false);
                      }}
                      className={`p-2 border-2 flex flex-col items-center gap-1 cursor-pointer shadow-[3px_3px_0_#000] ${
                        selected
                          ? 'bg-[#39B44A] border-[#E8C14B]'
                          : 'bg-[#0D4A27] border-white/75 hover:border-white'
                      }`}
                    >
                      <PixelPortrait
                        skinTone={skinTone}
                        hairColor={hairColor}
                        faceStyle={faceIdx}
                        jerseyColor={activeTeam.uniforms.home.shirt}
                        sleeveColor={activeTeam.uniforms.home.sleeve}
                        helmetColor={activeTeam.uniforms.home.helmet}
                        jerseyNumber={isNonPlayerMode ? undefined : jersey}
                        isCoach={isNonPlayerMode}
                        size={56}
                      />
                      <span className={`text-[8px] ${selected ? 'text-[#E8C14B]' : 'text-white'}`}>
                        FACE #{faceIdx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </form>
    );
  }

  // SCREEN C: AUTHENTIC RETRO BOWL 5-SLOT SAVE SCREEN (Centered #392751 Box on #24142E Frame)
  return (
    <div
      className="w-full flex-1 min-h-full bg-[#24142E] text-white p-3 sm:p-6 flex items-center justify-center"
      style={{ ['--rb-stage-bg' as string]: '#24142E' }}
    >
      <div
        className="w-full max-w-4xl bg-[#392751] border-4 border-[#9E84B3] shadow-[0_6px_0_#140A1A] p-4 sm:p-6 flex flex-col justify-between gap-4"
        style={{ ['--rb-stage-bg' as string]: '#392751' }}
      >
        <div className="flex items-center justify-between gap-2">
          {onOpenModes ? (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenModes();
              }}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-1.5 text-[9px]"
            >
              ◀ MODES
            </button>
          ) : (
            <div className="w-16" />
          )}

          <div className="text-center text-sm sm:text-base text-white rb-shadow">
            <span className="text-[#EF4444]">★</span>{' '}
            <span className="text-white">★</span>{' '}
            <span className="text-[#E8C14B]">★</span>
            <span className="mx-3">RETRO BOWL</span>
            <span className="text-[#E8C14B]">★</span>{' '}
            <span className="text-white">★</span>{' '}
            <span className="text-[#EF4444]">★</span>
          </div>

          {onOpenOptions ? (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onOpenOptions();
              }}
              className="rb-pixel-btn bg-[#2E1A39] text-white px-3 py-1.5 text-[9px]"
            >
              OPT
            </button>
          ) : (
            <div className="w-16" />
          )}
        </div>

        {slotFullNotice && (
          <div className="bg-[#C82323] border-2 border-[#E8C14B] px-4 py-2 flex items-center justify-between gap-3 text-[8px] text-white shadow-[3px_3px_0_#000]">
            <span>ALL 5 SAVE SLOTS FULL — DELETE A SAVE TO START NEW.</span>
            <button
              type="button"
              onClick={() => setSlotFullNotice(false)}
              className="text-[#E8C14B] cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          {[0, 1, 2, 3, 4].map((slotIdx) => {
            const s = saves[slotIdx];
            if (!s) {
              return (
                <div
                  key={`empty_${slotIdx}`}
                  className="bg-[#4A325A] border-2 border-white px-3 py-2.5 flex items-center justify-between gap-3 shadow-[3px_3px_0_#000]"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-white/85 w-5 text-center">{slotIdx + 1}</span>
                    <span className="text-[10px] text-white/90">EMPTY</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewSaveLaunch(slotIdx)}
                    className="rb-pixel-btn bg-[#E8C14B] text-black px-4 py-1.5 text-[9px] inline-flex items-center gap-2"
                    style={{ textShadow: 'none' }}
                  >
                    <span>NEW GAME</span>
                    <PixelPlayArrow color="#000000" size={9} />
                  </button>
                </div>
              );
            }
            const t = getTeamByIdForEra(s.teamId, s.era, s.selectedState);
            const uni = t.uniforms.home;
            const rec = s.standings?.[s.teamId];
            const recWins = Number(rec?.wins) || 0;
            const recLosses = Number(rec?.losses) || 0;
            const confirmingDelete = confirmDeleteId === s.id;
            const stageBadge =
              s.era === 'HIGH_SCHOOL' ? 'HS' : s.era === 'COLLEGE' ? 'COLL' : 'PRO';
            return (
              <div
                key={s.id}
                className="bg-[#2E1A39] border-2 border-white px-3 py-2 shadow-[3px_3px_0_#000] flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setConfirmDeleteId(confirmingDelete ? null : s.id);
                    }}
                    className="rb-pixel-btn bg-[#C82323] text-white px-2 py-1 text-[8px] shrink-0"
                    aria-label="Delete career save"
                    title="Delete Save"
                  >
                    ✕
                  </button>
                  <TeamLogo team={t} size="xs" />
                  <PixelPortrait
                    skinTone={s.player.skinTone}
                    hairColor={s.player.hairColor}
                    faceStyle={s.player.faceStyle}
                    jerseyColor={uni.shirt}
                    sleeveColor={uni.sleeve}
                    helmetColor={uni.helmet}
                    jerseyNumber={s.careerMode === 'COACH' || s.careerMode === 'COMMISSIONER' ? undefined : s.player.jersey}
                    isCoach={s.careerMode === 'COACH' || s.careerMode === 'COMMISSIONER'}
                    size={36}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[9px] sm:text-[10px] text-white truncate">
                        {s.careerMode === 'COMMISSIONER' ? 'COMM ' : s.careerMode === 'COACH' ? 'HC ' : ''}
                        {s.player.firstName.toUpperCase()} {s.player.lastName.toUpperCase()}
                      </span>
                      <span className={`px-1.5 py-0.5 text-black border border-black text-[7px] ${s.careerMode === 'COMMISSIONER' ? 'bg-[#38BDF8]' : 'bg-[#E8C14B]'}`}>
                        {s.careerMode === 'COMMISSIONER'
                          ? 'COMMISH'
                          : s.careerMode === 'COACH'
                            ? 'COACH'
                            : `${s.player.position} #${s.player.jersey}`}
                      </span>
                      <span className="px-1.5 py-0.5 bg-[#4A325A] text-white border border-white text-[7px]">
                        {stageBadge}
                      </span>
                    </div>
                    <div className="text-[7px] text-[#E8C14B] mt-0.5 truncate">
                      {t.name.toUpperCase()} · Y{s.seasonNumber} WK {s.week} ({recWins}-{recLosses})
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {confirmingDelete ? (
                    <div className="flex items-center gap-1.5 bg-[#2E1A39] border-2 border-[#FF4040] px-2 py-1">
                      <span className="text-[7px] text-[#FF4040]">DELETE?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setSlotFullNotice(false);
                          onDeleteSave(s.id);
                        }}
                        className="rb-pixel-btn bg-[#C82323] text-white px-2 py-1 text-[8px]"
                      >
                        YES
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setConfirmDeleteId(null);
                        }}
                        className="rb-pixel-btn bg-[#4A325A] text-white px-2 py-1 text-[8px]"
                      >
                        NO
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setConfirmDeleteId(null);
                        onSelectSave(s.id);
                      }}
                      className="rb-pixel-btn bg-[#E8C14B] text-black px-4 py-1.5 text-[9px] inline-flex items-center gap-2"
                      style={{ textShadow: 'none' }}
                    >
                      <span>PLAY</span>
                      <PixelPlayArrow color="#000000" size={9} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center text-[7px] text-white/85">
          SELECT A SLOT OR PRESS NEW GAME TO START A PLAYER OR COACH CAREER
        </div>
      </div>
    </div>
  );
};
