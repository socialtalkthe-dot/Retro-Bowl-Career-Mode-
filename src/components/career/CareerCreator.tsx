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
import { PixelJerseyPreview } from '../shared/PixelJerseyPreview';
import { TeamLogo } from '../shared/TeamLogo';
import { PixelPlayArrow, PixelStars, PixelTrashIcon, RetroSectionTitle, TrackBar, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface CareerCreatorProps {
  saves: CareerSave[];
  onSelectSave: (saveId: string) => void;
  onDeleteSave: (saveId: string) => void;
  onCreateSave: (save: CareerSave, targetSlotIndex?: number) => void;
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
}) => {
  const [screen, setScreen] = useState<'SLOTS' | 'CHOOSE_TYPE' | 'NEW_SAVE'>('SLOTS');
  const [showTeamPicker, setShowTeamPicker] = useState(false);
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
  const [manualRbControl, setManualRbControl] = useState<boolean>(true);
  const [careerMode, setCareerMode] = useState<CareerModeRole>('PLAYER');
  const [coachScheme, setCoachScheme] = useState<NonNullable<CareerSave['coachScheme']>>('PRO_STYLE');
  const [cfpPlayoffTeams, setCfpPlayoffTeams] = useState<CfpBracketSize>(12);

  const isCoachMode = careerMode === 'COACH';
  const totalFaces = isCoachMode ? TOTAL_RETRO_COACH_FACES : TOTAL_RETRO_PLAYER_FACES;
  const totalFacePages = Math.ceil(totalFaces / FACES_PER_PAGE); // 8 pages for Player (96 faces), 3 pages for Coach (36 faces)

  const getAgeBounds = (era: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL', coach: boolean): [number, number] =>
    coach ? [26, 68] : era === 'HIGH_SCHOOL' ? [14, 18] : era === 'COLLEGE' ? [18, 22] : [21, 38];

  const [ageMin, ageMax] = getAgeBounds(startEra, isCoachMode);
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
      setFirstName((prev) => (prev === 'Marcus' ? 'Dan' : prev));
      setLastName((prev) => (prev === 'Vance' ? 'Campbell' : prev));
      setAge((prev) => (prev < 26 ? 38 : Math.min(68, prev)));
    } else {
      setFirstName((prev) => (prev === 'Dan' ? 'Marcus' : prev));
      setLastName((prev) => (prev === 'Campbell' ? 'Vance' : prev));
      const [lo, hi] = getAgeBounds(startEra, false);
      setAge((prev) => (prev > hi ? lo + 2 : Math.max(lo, prev)));
    }
  };

  const handleRandomizeName = () => {
    retroAudio.play('click');
    if (isCoachMode) {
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
    } else {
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

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    retroAudio.play('success');
    const resolvedHs = activeTeam.era === 'HIGH_SCHOOL' ? activeTeam : stateSchools[0];
    const save = createNewCareer({
      firstName,
      lastName,
      jersey: isCoachMode ? 0 : Math.max(0, Math.min(99, jersey)),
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
      manualRbControl,
      careerMode,
      coachScheme: isCoachMode ? coachScheme : undefined,
      cfpPlayoffTeams,
      customBuild: isCoachMode
        ? undefined
        : {
            attrs: buildAttrs,
            max: buildMaxAttrs,
            remainingSkillPoints: bonusPointsLeft,
          },
    });
    onCreateSave(save, targetSlotIndex ?? undefined);
  };

  // SCREEN A: CHOOSE TEAM GRID (within New Save Launch)
  if (screen === 'NEW_SAVE' && showTeamPicker) {
    return (
      <div
        className="w-full flex-1 bg-[#2855FF] text-white p-3 sm:p-5 flex flex-col justify-between gap-3"
        style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTeamPicker(false)}
              className="rb-pixel-btn bg-[#062B66] text-white px-3 py-1.5 text-[9px]"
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
                    collegeSub === sub ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                  }`}
                  style={collegeSub === sub ? { textShadow: 'none' } : undefined}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {startEra === 'HIGH_SCHOOL' && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <select
                value={pickerState}
                onChange={(e) => handleStateChange(e.target.value)}
                className="bg-[#062B66] border-2 border-white px-2.5 py-1.5 text-[8px] text-[#E8C14B]"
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
                className="bg-[#062B66] border-2 border-white px-2.5 py-1.5 text-[8px] text-white"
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
                className="bg-[#062B66] border-2 border-white px-2.5 py-1.5 text-[8px] text-white placeholder:text-white/50 min-w-[190px]"
              />
              <span className="text-[7px] text-white/80">
                {filteredSchools.length.toLocaleString()} SCHOOLS
              </span>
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
                      : 'bg-[#062B66] text-white border-white/60'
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
                    selected ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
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
                className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-4 py-1.5 text-[8px]"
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
        className="w-full flex-1 bg-[#2855FF] text-white p-4 sm:p-8 flex flex-col items-center justify-center gap-6"
        style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
      >
        <div className="max-w-xl w-full bg-[#062B66] border-4 border-white p-6 shadow-[6px_6px_0_#000] space-y-6 text-center">
          <RetroSectionTitle title="CHOOSE CAREER TYPE" />
          <div className="text-[9px] text-[#E8C14B]">
            SELECT WHETHER YOU WANT TO BUILD AN INDIVIDUAL PLAYER OR TAKE THE REINS AS HEAD COACH
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                switchCareerMode('PLAYER');
                setScreen('NEW_SAVE');
              }}
              className="rb-pixel-btn bg-[#2855FF] border-2 border-white p-5 flex flex-col items-center gap-2 hover:bg-[#1D44DB] cursor-pointer"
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
          </div>
          <button
            type="button"
            onClick={() => setScreen('SLOTS')}
            className="rb-pixel-btn bg-[#041D48] text-white px-4 py-2 text-[8px]"
          >
            ◀ BACK TO SAVES
          </button>
        </div>
      </div>
    );
  }

  // SCREEN B: DEDICATED FULL-SCREEN RETRO BOWL "NEW SAVE LAUNCH" SCREEN
  if (screen === 'NEW_SAVE') {
    return (
      <form
        onSubmit={handleStart}
        className="w-full flex-1 bg-[#2855FF] text-white p-3 sm:p-5 flex flex-col justify-between gap-3"
        style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setScreen('CHOOSE_TYPE');
            }}
            className="rb-pixel-btn bg-[#062B66] text-white px-3 py-1.5 text-[9px]"
          >
            ◀ BACK
          </button>

          <RetroSectionTitle
            title={
              isCoachMode
                ? `NEW COACH CAREER · SLOT ${Math.min(5, (targetSlotIndex ?? saves.length) + 1)}`
                : `NEW PLAYER CAREER · SLOT ${Math.min(5, (targetSlotIndex ?? saves.length) + 1)}`
            }
          />

          <button
            type="button"
            onClick={handleRandomizeProfile}
            className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-3 py-1.5 text-[9px]"
          >
            🎲 RANDOMIZE ALL
          </button>
        </div>

        {/* 2-Column Retro Bowl New Career Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-5 space-y-3 min-w-0">
            <WireBox
              title={isCoachMode ? 'HEAD COACH NAME & AGE' : 'YOUR NAME & AGE'}
              stageBg="#2855FF"
              className="space-y-2"
            >
              <div className="grid grid-cols-6 gap-1.5 items-center">
                <input
                  type="text"
                  maxLength={14}
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="FIRST"
                  className="col-span-2 bg-[#062B66] border-2 border-white px-2 py-1.5 text-[9px] text-white"
                />
                <input
                  type="text"
                  maxLength={14}
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="LAST"
                  className={`${isCoachMode ? 'col-span-3' : 'col-span-2'} bg-[#062B66] border-2 border-white px-2 py-1.5 text-[9px] text-white`}
                />
                {!isCoachMode && (
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={jersey}
                    onChange={(e) => setJersey(Number(e.target.value))}
                    className="bg-[#062B66] border-2 border-white px-1.5 py-1.5 text-[9px] text-[#E8C14B] text-center"
                    title="Jersey #"
                  />
                )}
                <button
                  type="button"
                  onClick={handleRandomizeName}
                  title="Randomize Name & Age"
                  className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] py-1.5 text-[10px] text-center"
                >
                  🎲
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 bg-[#062B66] border-2 border-white px-2.5 py-1.5">
                <span className="text-[7px] text-white/85">
                  AGE ({ageMin}-{ageMax})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setAge((prev) => Math.max(ageMin, prev - 1));
                    }}
                    disabled={age <= ageMin}
                    className="w-6 h-5 bg-[#2855FF] border border-white text-[8px] disabled:opacity-40 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-[9px] text-[#E8C14B] w-7 text-center tabular-nums">
                    {age}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setAge((prev) => Math.min(ageMax, prev + 1));
                    }}
                    disabled={age >= ageMax}
                    className="w-6 h-5 bg-[#39B44A] border border-white text-[8px] disabled:opacity-40 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </WireBox>

            <WireBox
              title={isCoachMode ? 'COACH FACE & ATTIRE' : 'FACE & UNIFORM (ALL 96 FACES)'}
              stageBg="#2855FF"
              className="space-y-2.5"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-[#062B66] border-2 border-white p-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setFacePage(Math.floor(faceStyle / FACES_PER_PAGE));
                      setShowFaceModal(true);
                    }}
                    className="cursor-pointer hover:brightness-110"
                    title="Choose Retro Bowl Face"
                  >
                    <PixelPortrait
                      skinTone={skinTone}
                      hairColor={hairColor}
                      faceStyle={faceStyle}
                      jerseyColor={activeTeam.uniforms.home.shirt}
                      sleeveColor={activeTeam.uniforms.home.sleeve}
                      helmetColor={activeTeam.uniforms.home.helmet}
                      jerseyNumber={isCoachMode ? undefined : jersey}
                      isCoach={isCoachMode}
                      size={56}
                    />
                  </button>
                  {isCoachMode ? (
                    <div className="flex flex-col items-center justify-center px-1.5">
                      <TeamLogo team={activeTeam} size="sm" />
                      <span className="text-[7px] text-[#E8C14B] mt-1">HC</span>
                    </div>
                  ) : (
                    <PixelJerseyPreview
                      uniform={activeTeam.uniforms.home}
                      jerseyNumber={jersey}
                      skinTone={skinTone}
                      position={position}
                      size={50}
                      animate
                    />
                  )}
                </div>

                <div className="flex-1 space-y-2 min-w-0">
                  <div className="text-[7px] text-white/85 leading-relaxed">
                    {isCoachMode
                      ? `BROWSE ALL ${TOTAL_RETRO_COACH_FACES} RETRO BOWL COACH FACES (${totalFacePages} PAGES)`
                      : `BROWSE ALL ${TOTAL_RETRO_PLAYER_FACES} RETRO BOWL FACES (${totalFacePages} PAGES · NO FILTERS)`}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setFacePage(Math.floor(faceStyle / FACES_PER_PAGE));
                        setShowFaceModal(true);
                      }}
                      className="rb-pixel-btn flex-1 bg-[#39B44A] text-white px-2.5 py-2 text-[8px]"
                    >
                      CHOOSE FACE ({faceStyle + 1}/{totalFaces}) ▸
                    </button>
                    <button
                      type="button"
                      onClick={handleRandomizeFace}
                      title="Randomize Face"
                      className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-2.5 py-2 text-[9px]"
                    >
                      🎲
                    </button>
                  </div>
                </div>
              </div>
            </WireBox>

            {isCoachMode ? (
              <WireBox title="COACHING PHILOSOPHY / SCHEME" stageBg="#2855FF" className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {COACH_SCHEME_OPTIONS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setCoachScheme(sc.id);
                      }}
                      className={`p-2 border-2 text-left cursor-pointer ${
                        coachScheme === sc.id
                          ? 'bg-[#E8C14B] text-black border-white'
                          : 'bg-[#062B66] text-white border-white/50 hover:border-white'
                      }`}
                    >
                      <div className="text-[8px] font-bold">{sc.label}</div>
                      <div className={`text-[6px] mt-0.5 ${coachScheme === sc.id ? 'text-black/75' : 'text-white/75'}`}>
                        {sc.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </WireBox>
            ) : (
              <WireBox
                title="ATTRIBUTES & POT"
                rightLabel={`${bonusPointsLeft} PTS`}
                stageBg="#2855FF"
                className="space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 text-[7px]">
                    <span className="inline-flex items-center gap-1">
                      OVR <PixelStars rating={currentStarRating} />
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                      POT <PixelStars rating={maxStarRating} color="#38BDF8" />
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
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
                        className={`px-1.5 py-0.5 border text-[7px] cursor-pointer ${
                          buildTier === preset.id
                            ? 'bg-[#E8C14B] text-black border-white'
                            : 'bg-[#062B66] text-white border-white/40'
                        }`}
                      >
                        {preset.title}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => rollBuildPreset(position, archetype, buildTier, startEra)}
                      className="px-1.5 py-0.5 bg-[#062B66] border border-white text-[#E8C14B] text-[7px] cursor-pointer"
                    >
                      ROLL
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {(
                    [
                      { key: 'skill', label: getSkillLabel(position).toUpperCase() },
                      { key: 'speed', label: 'SPEED' },
                      { key: 'strength', label: 'STRENGTH' },
                      { key: 'stamina', label: 'STAMINA' },
                      { key: 'footballIq', label: 'IQ' },
                      { key: 'clutch', label: 'CLUTCH' },
                    ] as { key: keyof PlayerAttributes; label: string }[]
                  ).map((row) => {
                    const cur = buildAttrs[row.key];
                    const baseVal = buildBaseAttrs[row.key];
                    const cap = buildMaxAttrs[row.key];
                    return (
                      <div key={row.key} className="flex items-center gap-1.5">
                        <span className="w-20 shrink-0 text-[7px] text-white truncate">{row.label}</span>
                        <button
                          type="button"
                          onClick={() => adjustBuildAttr(row.key, -1)}
                          disabled={cur <= baseVal}
                          className="w-5 h-5 bg-[#062B66] border border-white text-[8px] disabled:opacity-35 cursor-pointer"
                        >
                          -
                        </button>
                        <div className="flex-1">
                          <TrackBar value={cur} cap={cap} max={10} heightClass="h-3.5" />
                        </div>
                        <button
                          type="button"
                          onClick={() => adjustBuildAttr(row.key, 1)}
                          disabled={bonusPointsLeft <= 0 || cur >= cap}
                          className="w-5 h-5 bg-[#39B44A] border border-white text-[8px] disabled:opacity-35 cursor-pointer"
                        >
                          +
                        </button>
                        <span className="w-8 text-right text-[7px] text-[#E8C14B] shrink-0">
                          {cur}/{cap}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </WireBox>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="lg:col-span-7 space-y-3 min-w-0">
            <WireBox title="CAREER MODE ROLE" stageBg="#2855FF" className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'PLAYER', label: 'PLAYER CAREER', sub: '1 ATHLETE · DEPTH CHART · NIL/DRAFT' },
                    { id: 'COACH', label: 'COACH CAREER', sub: 'HEAD COACH · FULL TEAM · JOB SECURITY' },
                  ] as const
                ).map((cm) => (
                  <button
                    key={cm.id}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      switchCareerMode(cm.id);
                    }}
                    className={`rb-pixel-btn px-2.5 py-2 text-left ${
                      careerMode === cm.id ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                    }`}
                    style={careerMode === cm.id ? { textShadow: 'none' } : undefined}
                  >
                    <div className="text-[8px] font-bold">{cm.label}</div>
                    <div className={`text-[6px] mt-0.5 ${careerMode === cm.id ? 'text-black/75' : 'text-white/75'}`}>
                      {cm.sub}
                    </div>
                  </button>
                ))}
              </div>
            </WireBox>

            {!isCoachMode && (
              <WireBox title="POSITION LOCK (12)" stageBg="#2855FF" className="space-y-2">
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                  {POSITIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePositionChange(p.id)}
                      className={`py-1.5 border-2 text-center cursor-pointer ${
                        position === p.id
                          ? 'bg-[#E8C14B] text-black border-white'
                          : 'bg-[#062B66] text-white border-white/45 hover:border-white'
                      }`}
                    >
                      <div className="text-[9px]">{p.id}</div>
                      <div className={`text-[6px] mt-0.5 ${position === p.id ? 'text-black' : 'text-white/70'}`}>
                        {p.unit === 'OFFENSE' ? 'OFF' : p.unit === 'DEFENSE' ? 'DEF' : 'ST'}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[7px] text-white/75 mr-1">STYLE:</span>
                  {posMeta.archetypes.map((arch) => (
                    <button
                      key={arch}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setArchetype(arch);
                        rollBuildPreset(position, arch, buildTier, startEra);
                      }}
                      className={`px-2 py-1 border-2 text-[7px] cursor-pointer ${
                        archetype === arch
                          ? 'bg-white text-black border-black'
                          : 'bg-[#062B66] text-white border-white/45'
                      }`}
                    >
                      {arch.toUpperCase()}
                    </button>
                  ))}
                </div>
              </WireBox>
            )}

            <WireBox
              title={isCoachMode ? 'STARTING PROGRAM / TEAM' : 'STARTING TIER & SCHOOL / TEAM'}
              stageBg="#2855FF"
              className="space-y-2.5"
            >
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'HIGH_SCHOOL', label: 'HS' },
                    { id: 'COLLEGE', label: 'COLLEGE' },
                    { id: 'NFL', label: 'PRO' },
                  ] as const
                ).map((era) => (
                  <button
                    key={era.id}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setStartEra(era.id);
                      const [lo, hi] = getAgeBounds(era.id, isCoachMode);
                      setAge((prev) => Math.max(lo, Math.min(hi, prev)));
                      if (!isCoachMode) rollBuildPreset(position, archetype, buildTier, era.id);
                    }}
                    className={`rb-pixel-btn py-2 text-[9px] ${
                      startEra === era.id ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                    }`}
                    style={startEra === era.id ? { textShadow: 'none' } : undefined}
                  >
                    {era.label}
                  </button>
                ))}
              </div>

              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setShowTeamPicker(true);
                  }}
                  className="rb-pixel-btn flex-1 bg-[#062B66] px-3 py-2 flex items-center justify-between gap-2 text-left min-w-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamLogo team={activeTeam} size="sm" />
                    <div className="min-w-0">
                      <div className="text-[9px] text-white truncate">{activeTeam.name.toUpperCase()}</div>
                      <div className="text-[7px] text-[#E8C14B] truncate mt-0.5">
                        {activeTeam.era === 'NFL'
                          ? formatDivisionTitle(activeTeam.conference, activeTeam.division)
                          : `${activeTeam.conference.toUpperCase()} · ${activeTeam.division.toUpperCase()}`}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-1 bg-[#2855FF] border border-white text-[8px] text-[#E8C14B] shrink-0">
                    CHANGE ▸
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRandomizeTeam(startEra)}
                  title="Randomize Team / School"
                  className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-3 py-2 text-[10px] shrink-0"
                >
                  🎲
                </button>
              </div>
            </WireBox>

            <WireBox title="GAME OPTIONS" stageBg="#2855FF" className="space-y-2.5">
              <div>
                <div className="text-[7px] text-white/80 mb-1">DIFFICULTY</div>
                <div className="grid grid-cols-5 gap-1">
                  {DIFFICULTY_OPTIONS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setDifficulty(d.id);
                      }}
                      className={`py-1.5 border-2 text-[7px] cursor-pointer ${
                        difficulty === d.id
                          ? 'bg-[#E8C14B] text-black border-white'
                          : 'bg-[#062B66] text-white border-white/45'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <div className="text-[7px] text-white/80 mb-1">QUARTER LENGTH</div>
                  <div className="grid grid-cols-3 gap-1">
                    {QUARTER_OPTIONS.map((q) => (
                      <button
                        key={q.value}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setQuarterLength(q.value);
                        }}
                        className={`py-1.5 border-2 text-[8px] cursor-pointer ${
                          quarterLength === q.value
                            ? 'bg-[#E8C14B] text-black border-white'
                            : 'bg-[#062B66] text-white border-white/45'
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[7px] text-white/80 mb-1">PLAY CLOCK</div>
                  <div className="grid grid-cols-4 gap-1">
                    {PLAY_CLOCK_OPTIONS.map((pc) => (
                      <button
                        key={pc.value}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setPlayClockSeconds(pc.value);
                        }}
                        className={`py-1.5 border-2 text-[7px] cursor-pointer ${
                          playClockSeconds === pc.value
                            ? 'bg-[#E8C14B] text-black border-white'
                            : 'bg-[#062B66] text-white border-white/45'
                        }`}
                      >
                        {pc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {startEra === 'COLLEGE' && (
                <div>
                  <div className="text-[7px] text-white/80 mb-1">CFP PLAYOFF TEAMS</div>
                  <div className="grid grid-cols-5 gap-1">
                    {([2, 4, 8, 12, 24] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setCfpPlayoffTeams(cnt);
                        }}
                        className={`py-1.5 border-2 text-[8px] cursor-pointer ${
                          cfpPlayoffTeams === cnt
                            ? 'bg-[#E8C14B] text-black border-white'
                            : 'bg-[#062B66] text-white border-white/45'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[7px] text-white/80 mb-1">RB RUN CONTROL</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setManualRbControl(true);
                    }}
                    className={`py-1.5 border-2 text-[7px] cursor-pointer ${
                      manualRbControl
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#062B66] text-white border-white/45'
                    }`}
                  >
                    MANUAL (JUKE/STIFF-ARM)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setManualRbControl(false);
                    }}
                    className={`py-1.5 border-2 text-[7px] cursor-pointer ${
                      !manualRbControl
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#062B66] text-white border-white/45'
                    }`}
                  >
                    CPU AI
                  </button>
                </div>
              </div>
            </WireBox>
          </div>
        </div>

        {/* Bottom Anchor: Bold Gold START CAREER Launch Button */}
        <div className="pt-2 border-t-2 border-white/40 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              setScreen('SLOTS');
            }}
            className="rb-pixel-btn bg-[#062B66] text-white px-4 py-2.5 text-[9px]"
          >
            ◀ SAVE SLOTS
          </button>

          <div className="hidden sm:block text-[8px] text-white/90 truncate">
            {isCoachMode
              ? `HC ${firstName.toUpperCase()} ${lastName.toUpperCase()} · ${coachScheme.replace(/_/g, ' ')} · ${activeTeam.shortName}`
              : `${firstName.toUpperCase()} ${lastName.toUpperCase()} · ${position} #${jersey} · ${activeTeam.shortName}`}
          </div>

          <button
            type="submit"
            className="rb-pixel-btn bg-[#E8C14B] text-black px-6 py-2.5 text-[10px] inline-flex items-center gap-2"
            style={{ textShadow: 'none' }}
          >
            <span>{isCoachMode ? 'HIRE COACH & START' : 'START CAREER'}</span>
            <PixelPlayArrow color="#000000" size={11} />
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
                    {isCoachMode ? 'COACH FACES' : 'ALL RETRO BOWL FACES'} · PAGE {facePage + 1}/{totalFacePages}
                  </span>
                  <span className="text-white">*</span>
                  <span className="text-[#EF4444]">*</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFaceModal(false)}
                  className="rb-pixel-btn bg-[#062B66] text-white px-3 py-1 text-[9px]"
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
                  className="rb-pixel-btn bg-[#062B66] text-white px-2.5 py-1 text-[8px]"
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
                          : 'bg-[#062B66] text-white border-white/50'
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
                  className="rb-pixel-btn bg-[#062B66] text-white px-2.5 py-1 text-[8px]"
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
                        jerseyNumber={isCoachMode ? undefined : jersey}
                        isCoach={isCoachMode}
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

  // SCREEN C: EXACT 5-SLOT RETRO BOWL SAVE SCREEN
  return (
    <div
      className="w-full flex-1 bg-[#2855FF] text-white p-4 sm:p-6 flex flex-col justify-between gap-4"
      style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RetroSectionTitle title="CAREER SAVES (1 - 5)" />
          <button
            type="button"
            onClick={() => openNewSaveLaunch()}
            className="rb-pixel-btn bg-[#E8C14B] text-black px-4 py-2 text-[9px] inline-flex items-center gap-2"
            style={{ textShadow: 'none' }}
          >
            <span>+ NEW SAVE</span>
            <PixelPlayArrow color="#000000" size={9} />
          </button>
        </div>

        {slotFullNotice && (
          <div className="bg-[#C82323] border-2 border-[#E8C14B] px-4 py-2.5 flex items-center justify-between gap-3 text-[8px] text-white shadow-[3px_3px_0_#000]">
            <span>ALL 5 SAVE SLOTS FULL — DELETE AN EXISTING SAVE TO START A NEW SAVE.</span>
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
                <button
                  key={`empty_${slotIdx}`}
                  type="button"
                  onClick={() => openNewSaveLaunch(slotIdx)}
                  className="rb-pixel-btn w-full bg-[#062B66] px-4 py-3.5 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-1 bg-[#2855FF] border border-white text-[8px] text-[#E8C14B]">
                      SLOT {slotIdx + 1}
                    </span>
                    <span className="text-[10px] text-white">EMPTY SAVE SLOT</span>
                  </div>
                  <span className="text-[9px] text-[#E8C14B] inline-flex items-center gap-2">
                    <span>NEW SAVE</span>
                    <PixelPlayArrow color="#E8C14B" size={10} />
                  </span>
                </button>
              );
            }
            const t = getTeamByIdForEra(s.teamId, s.era, s.selectedState);
            const uni = t.uniforms.home;
            const rec = s.standings?.[s.teamId];
            const recWins = Number(rec?.wins) || 0;
            const recLosses = Number(rec?.losses) || 0;
            const confirmingDelete = confirmDeleteId === s.id;
            const stageBadge =
              s.era === 'HIGH_SCHOOL' ? 'HS' : s.era === 'COLLEGE' ? 'COLLEGE' : 'PRO';
            return (
              <div
                key={s.id}
                className="bg-[#062B66] border-2 border-white px-3.5 py-2.5 shadow-[3px_3px_0_#000] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <span className="text-[7px] text-[#E8C14B]">SLOT {slotIdx + 1}</span>
                    <TeamLogo team={t} size="sm" />
                  </div>
                  <PixelPortrait
                    skinTone={s.player.skinTone}
                    hairColor={s.player.hairColor}
                    faceStyle={s.player.faceStyle}
                    jerseyColor={uni.shirt}
                    sleeveColor={uni.sleeve}
                    helmetColor={uni.helmet}
                    jerseyNumber={s.careerMode === 'COACH' ? undefined : s.player.jersey}
                    isCoach={s.careerMode === 'COACH'}
                    size={42}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] sm:text-xs text-white truncate">
                        {s.careerMode === 'COACH' ? 'HC ' : ''}
                        {s.player.firstName.toUpperCase()} {s.player.lastName.toUpperCase()}
                      </span>
                      <span className="px-2 py-0.5 bg-[#E8C14B] text-black border border-black text-[8px]">
                        {s.careerMode === 'COACH' ? 'HEAD COACH' : `${s.player.position} #${s.player.jersey}`}
                      </span>
                      <span className="px-2 py-0.5 bg-[#2855FF] text-white border border-white text-[7px]">
                        {stageBadge}
                      </span>
                    </div>
                    <div className="text-[8px] text-white/90 mt-1 truncate">
                      {t.name.toUpperCase()} · Y{s.seasonNumber} WK {s.week} · {recWins}-{recLosses}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {confirmingDelete ? (
                    <div className="flex items-center gap-1.5 bg-[#062B66] border-2 border-[#FF4040] px-2 py-1">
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
                        className="rb-pixel-btn bg-[#2855FF] text-white px-2 py-1 text-[8px]"
                      >
                        NO
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setConfirmDeleteId(null);
                          onSelectSave(s.id);
                        }}
                        className="rb-pixel-btn bg-[#E8C14B] text-black px-4 py-2 text-[9px] inline-flex items-center gap-2"
                        style={{ textShadow: 'none' }}
                      >
                        <span>PLAY</span>
                        <PixelPlayArrow color="#000000" size={10} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setConfirmDeleteId(s.id);
                        }}
                        className="rb-pixel-btn bg-[#C82323] text-white p-2"
                        aria-label="Delete career save"
                      >
                        <PixelTrashIcon size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="text-center text-[8px] text-white/80 pt-2 border-t border-white/25">
        SELECT A CAREER SLOT TO PLAY OR CLICK NEW SAVE TO CREATE A PLAYER
      </div>
    </div>
  );
};
