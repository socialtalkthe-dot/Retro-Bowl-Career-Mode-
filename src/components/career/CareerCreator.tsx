import React, { useMemo, useState } from 'react';
import { Archetype, CareerSave, PlayerAttributes, Position } from '../../types/career';
import {
  COLLEGE_TEAMS,
  formatDivisionTitle,
  getTeamById,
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
import { PixelPortrait } from '../shared/PixelPortrait';
import { PixelJerseyPreview } from '../shared/PixelJerseyPreview';
import { RetroSprite } from '../shared/RetroSprite';
import { TeamLogo } from '../shared/TeamLogo';
import { ConferenceEmblem } from '../shared/ConferenceEmblem';
import { PixelStars, TrackBar, WireBox } from '../shared/RetroUi';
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

const FACES_PER_PAGE = 12;

export const CareerCreator: React.FC<CareerCreatorProps> = ({
  saves,
  onSelectSave,
  onDeleteSave,
  onCreateSave,
}) => {
  const [showCreator, setShowCreator] = useState<boolean>(() => saves.length === 0);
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
  const [faceStyle, setFaceStyle] = useState(0);
  const [facePage, setFacePage] = useState(0);
  const [skinTone, setSkinTone] = useState(SKIN_TONES[2]);
  const [hairColor, setHairColor] = useState(HAIR_COLORS[0]);
  const [startEra, setStartEra] = useState<'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'>('HIGH_SCHOOL');
  const [difficulty, setDifficulty] = useState<CareerSave['difficulty']>('Dynamic');

  const [selectedState, setSelectedState] = useState<string>('Texas');
  const [hsDivision, setHsDivision] = useState<string>('ALL');
  const [hsQuery, setHsQuery] = useState<string>('');

  const [collegeSub, setCollegeSub] = useState<'FBS' | 'FCS' | 'D2'>('FBS');
  const [collegeConf, setCollegeConf] = useState<string>('ALL');

  const totalFaceCount = startEra === 'NFL' ? 96 : 192;
  const totalFacePages = Math.ceil(totalFaceCount / FACES_PER_PAGE);
  const safeFacePage = Math.min(facePage, totalFacePages - 1);
  const pageFaceIndices = useMemo(
    () => Array.from({ length: FACES_PER_PAGE }, (_, i) => safeFacePage * FACES_PER_PAGE + i),
    [safeFacePage]
  );

  const stateSchools = useMemo(
    () => getTeamsForEra('HIGH_SCHOOL', selectedState),
    [selectedState]
  );
  const stateDivisions = useMemo(() => {
    const divs = Array.from(new Set(stateSchools.map((s) => s.division)));
    return ['ALL', ...divs];
  }, [stateSchools]);

  const filteredSchools = useMemo(() => {
    const q = hsQuery.trim().toLowerCase();
    return stateSchools.filter((s) => {
      if (hsDivision !== 'ALL' && s.division !== hsDivision) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.division.toLowerCase().includes(q)
      );
    });
  }, [stateSchools, hsDivision, hsQuery]);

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
    setSelectedState(st);
    setHsDivision('ALL');
    setHsQuery('');
    const schools = getTeamsForEra('HIGH_SCHOOL', st);
    if (schools.length > 0) setHighSchoolId(schools[0].id);
  };

  const handlePositionChange = (pos: Position) => {
    retroAudio.play('click');
    setPosition(pos);
    const meta = POSITIONS.find((p) => p.id === pos)!;
    const nextArch = meta.archetypes[0];
    setArchetype(nextArch);
    rollBuildPreset(pos, nextArch, buildTier, startEra);
  };

  const activeTeam =
    startEra === 'HIGH_SCHOOL'
      ? stateSchools.find((t) => t.id === highSchoolId) ?? stateSchools[0]
      : startEra === 'COLLEGE'
        ? COLLEGE_TEAMS.find((t) => t.id === collegeTeamId) ?? COLLEGE_TEAMS[0]
        : NFL_TEAMS.find((t) => t.id === nflTeamId) ?? NFL_TEAMS[0];

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    retroAudio.play('success');
    const save = createNewCareer({
      firstName,
      lastName,
      jersey: Math.max(0, Math.min(99, jersey)),
      position,
      archetype,
      faceStyle,
      skinTone,
      hairColor,
      state: selectedState,
      highSchoolId: stateSchools.find((t) => t.id === highSchoolId)?.id ?? stateSchools[0].id,
      startEra,
      collegeTeamId,
      nflTeamId,
      difficulty,
      customBuild: {
        attrs: buildAttrs,
        max: buildMaxAttrs,
        remainingSkillPoints: bonusPointsLeft,
      },
    });
    onCreateSave(save, targetSlotIndex ?? undefined);
  };

  // Authentic Retro Bowl Choose Team Grid Screen (with Conference Emblems)
  if (showCreator && showTeamPicker) {
    return (
      <div
        className="w-full min-h-[calc(100vh-3.5rem)] bg-[#2855FF] text-white p-4 sm:p-6 flex flex-col justify-between select-none"
        style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
      >
        <div className="max-w-[1160px] w-full mx-auto space-y-4">
          <div className="text-center space-y-2">
            <div className="text-xs sm:text-sm text-white tracking-wider rb-shadow">
              <span className="text-[#EF4444]">*</span>
              <span className="text-white">*</span>
              <span className="text-[#94A3B8]">*</span>
              <span className="mx-3">CHOOSE TEAM</span>
              <span className="text-[#94A3B8]">*</span>
              <span className="text-white">*</span>
              <span className="text-[#EF4444]">*</span>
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
                    className={`rb-pixel-btn px-5 py-2 text-[10px] ${
                      collegeSub === sub ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}

            {startEra === 'HIGH_SCHOOL' && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <select
                  value={selectedState}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="bg-[#062B66] border-2 border-white px-3 py-2 text-[9px] text-[#E8C14B]"
                >
                  {US_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st.toUpperCase()}
                    </option>
                  ))}
                </select>
                <select
                  value={hsDivision}
                  onChange={(e) => setHsDivision(e.target.value)}
                  className="bg-[#062B66] border-2 border-white px-3 py-2 text-[9px] text-white"
                >
                  {stateDivisions.map((d) => (
                    <option key={d} value={d}>
                      {d === 'ALL' ? 'ALL DIVISIONS' : d.toUpperCase()}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={hsQuery}
                  onChange={(e) => setHsQuery(e.target.value)}
                  placeholder="SEARCH SCHOOL..."
                  className="bg-[#062B66] border-2 border-white px-3 py-2 text-[9px] text-white placeholder:text-white/50"
                />
              </div>
            )}
          </div>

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
                  className={`px-2.5 py-1 border-2 text-[8px] cursor-pointer inline-flex items-center gap-1.5 ${
                    collegeConf === cf
                      ? 'bg-[#E8C14B] text-black border-white'
                      : 'bg-[#062B66] text-white border-white/60'
                  }`}
                >
                  {cf !== 'ALL' && (
                    <ConferenceEmblem conference={cf} era="COLLEGE" subdivision={collegeSub} size={14} />
                  )}
                  <span>{cf.toUpperCase()}</span>
                </button>
              ))}
            </div>
          )}

          {/* 4-Column Retro Bowl Team Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[58vh] overflow-y-auto pr-1">
            {(startEra === 'HIGH_SCHOOL'
              ? filteredSchools
              : startEra === 'COLLEGE'
                ? filteredColleges
                : NFL_TEAMS
            ).map((team) => {
              const selected =
                (startEra === 'HIGH_SCHOOL' && highSchoolId === team.id) ||
                (startEra === 'COLLEGE' && collegeTeamId === team.id) ||
                (startEra === 'NFL' && nflTeamId === team.id);
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    if (startEra === 'HIGH_SCHOOL') setHighSchoolId(team.id);
                    else if (startEra === 'COLLEGE') setCollegeTeamId(team.id);
                    else setNflTeamId(team.id);
                    setShowTeamPicker(false);
                  }}
                  className={`rb-pixel-btn px-3 py-2.5 flex items-center justify-between gap-2 text-left ${
                    selected ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                  }`}
                  style={{
                    borderColor: selected ? '#FFFFFF' : team.uniforms.home.stripe || '#FFFFFF',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <TeamLogo team={team} size="xs" />
                    <div className="min-w-0">
                      <div className="text-[9px] truncate">{team.name.toUpperCase()}</div>
                      <div
                        className={`text-[7px] truncate mt-0.5 inline-flex items-center gap-1 ${
                          selected ? 'text-black/80' : 'text-[#E8C14B]'
                        }`}
                      >
                        <ConferenceEmblem
                          conference={team.conference}
                          era={team.era}
                          subdivision={team.subdivision}
                          size={12}
                        />
                        <span>
                          {team.era === 'NFL'
                            ? formatDivisionTitle(team.conference, team.division)
                            : `${team.conference.toUpperCase()} · ${team.division.toUpperCase()}`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="text-[8px] shrink-0">
                    {Math.round(((team.offense + team.defense) / 2) * 10) / 10}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-w-[1160px] w-full mx-auto pt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowTeamPicker(false)}
            className="rb-pixel-btn bg-[#062B66] text-white px-5 py-2.5 text-xs"
          >
            &lt;- BACK
          </button>
          <span className="text-[8px] text-white/80">
            PICK ANY TEAM (
            {startEra === 'HIGH_SCHOOL'
              ? `${HIGH_SCHOOL_TEAMS.length}+ HS`
              : startEra === 'COLLEGE'
                ? `${COLLEGE_TEAMS.length} NCAA`
                : '32 NFL'}
            )
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full min-h-[calc(100vh-3.5rem)] bg-[#2855FF] text-white p-4 sm:p-6 flex flex-col gap-5 select-none"
      style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
    >
      {/* Exact Retro Bowl rm_master 5-Slot Save Select Screen */}
      <div className="max-w-[1140px] w-full mx-auto space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-white rb-shadow">
            <span className="text-[#EF4444]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-2">CAREER SAVES (SLOT 1 - 5)</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#EF4444]">*</span>
          </div>
          <button
            type="button"
            onClick={() => {
              retroAudio.play('click');
              if (!showCreator && saves.length >= 5) {
                setSlotFullNotice(true);
                return;
              }
              setSlotFullNotice(false);
              if (!showCreator) {
                setTargetSlotIndex(Math.min(4, saves.length));
              }
              setShowCreator((v) => !v);
            }}
            className="rb-pixel-btn bg-[#16A34A] text-[#E8C14B] px-4 py-2 text-[9px] inline-flex items-center gap-2"
          >
            <span>{showCreator ? 'HIDE CREATOR' : '+ NEW CAREER'}</span>
            {!showCreator && <RetroSprite name="spr_arrowR3" scale={1} />}
          </button>
        </div>

        {slotFullNotice && (
          <div className="bg-[#7F1D1D] border-2 border-[#E8C14B] px-4 py-2.5 flex items-center justify-between gap-3 text-[8px] text-white shadow-[3px_3px_0_#000]">
            <span>ALL 5 SAVE SLOTS FULL — DELETE A SAVE SLOT TO START A NEW CAREER.</span>
            <button
              type="button"
              onClick={() => setSlotFullNotice(false)}
              className="text-[#E8C14B] cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* Stacked Horizontal Save Bars matching Retro Bowl rm_master */}
        <div className="space-y-2.5">
          {[0, 1, 2, 3, 4].map((slotIdx) => {
            const s = saves[slotIdx];
            if (!s) {
              return (
                <button
                  key={`empty_${slotIdx}`}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setSlotFullNotice(false);
                    setTargetSlotIndex(slotIdx);
                    setShowCreator(true);
                  }}
                  className="w-full bg-[#062B66]/75 hover:bg-[#062B66] border-2 border-white/75 px-4 py-3 shadow-[3px_3px_0_#000] flex items-center justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-16 text-[9px] text-[#E8C14B]">SAVE {slotIdx + 1}</span>
                    <span className="text-[9px] text-white/75">- EMPTY SLOT -</span>
                  </div>
                  <span className="px-3 py-1 bg-[#2855FF] border-2 border-white text-[8px] text-[#E8C14B] inline-flex items-center gap-1.5">
                    <span>NEW</span>
                    <RetroSprite name="spr_arrowR3" scale={0.8} />
                  </span>
                </button>
              );
            }
            const t = getTeamById(s.teamId);
            const uni = t.uniforms.home;
            const rec = s.standings?.[s.teamId];
            const recWins = Number(rec?.wins) || 0;
            const recLosses = Number(rec?.losses) || 0;
            const recTies = Number(rec?.ties) || 0;
            const confirmingDelete = confirmDeleteId === s.id;
            return (
              <div
                key={s.id}
                className="bg-[#062B66] border-2 border-white px-3 sm:px-4 py-2.5 shadow-[4px_4px_0_#000] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex flex-col items-center justify-center gap-1 shrink-0 w-12">
                    <span className="text-[7px] text-[#E8C14B]">S{slotIdx + 1}</span>
                    <TeamLogo team={t} size="sm" />
                  </div>
                  <RetroSprite
                    name="spr_helmet"
                    frame={0}
                    scale={0.62}
                    portraitColors={{
                      helmet: uni.helmet,
                      shirt: uni.logo,
                      pants: uni.stripe,
                    }}
                    className="hidden sm:block"
                  />
                  <PixelPortrait
                    skinTone={s.player.skinTone}
                    hairColor={s.player.hairColor}
                    faceStyle={s.player.faceStyle}
                    jerseyColor={uni.shirt}
                    sleeveColor={uni.sleeve}
                    jerseyNumber={s.player.jersey}
                    size={42}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] sm:text-xs text-white truncate rb-shadow">
                        {s.player.firstName.toUpperCase()} {s.player.lastName.toUpperCase()}
                      </span>
                      <span className="px-2 py-0.5 bg-[#E8C14B] text-black border border-black text-[8px]">
                        {s.player.position} #{s.player.jersey}
                      </span>
                      <span className="px-2 py-0.5 bg-[#2855FF] text-white border border-white text-[7px]">
                        {s.era === 'HIGH_SCHOOL' ? 'HS' : s.era === 'COLLEGE' ? (t.subdivision ?? 'CFB') : 'PRO'}
                      </span>
                    </div>
                    <div className="text-[8px] text-[#E8C14B] mt-1 truncate flex items-center gap-1.5">
                      <ConferenceEmblem
                        conference={t.conference}
                        era={t.era}
                        subdivision={t.subdivision}
                        size={13}
                      />
                      <span>
                        {t.name.toUpperCase()} · Y{s.seasonNumber} WK {s.week} · {recWins}-{recLosses}
                        {recTies > 0 ? `-${recTies}` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {confirmingDelete ? (
                    <div className="flex items-center gap-1.5 bg-[#041D48] border-2 border-[#EF4444] px-2.5 py-1">
                      <span className="text-[7px] text-[#F87171]">DELETE?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setSlotFullNotice(false);
                          onDeleteSave(s.id);
                        }}
                        className="rb-pixel-btn bg-[#7F1D1D] text-white px-2 py-1 text-[8px]"
                      >
                        YES
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setConfirmDeleteId(null);
                        }}
                        className="rb-pixel-btn bg-[#062B66] text-white px-2 py-1 text-[8px]"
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
                        className="rb-pixel-btn bg-[#16A34A] text-[#E8C14B] px-4 py-2 text-[9px] inline-flex items-center gap-2"
                      >
                        <span>PLAY</span>
                        <RetroSprite name="spr_arrowR3" scale={0.9} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setConfirmDeleteId(s.id);
                        }}
                        className="rb-pixel-btn bg-[#7F1D1D] text-white p-1.5 inline-flex items-center justify-center"
                        aria-label="Delete career save"
                        title="Delete save slot"
                      >
                        <RetroSprite name="spr_cross" scale={0.65} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* NEW CAREER Wireframe Screen */}
      {showCreator && (
        <form onSubmit={handleStart} className="max-w-[1140px] w-full mx-auto space-y-5">
          <div className="text-center text-xs sm:text-sm text-white rb-shadow">
            <span className="text-[#EF4444]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#94A3B8]">*</span>
            <span className="mx-3">
              NEW CAREER · SAVE {Math.min(5, (targetSlotIndex ?? saves.length) + 1)}
            </span>
            <span className="text-[#94A3B8]">*</span>
            <span className="text-white">*</span>
            <span className="text-[#EF4444]">*</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: YOUR NAME, PAGINATED FACE CREATOR, PATH, DIFFICULTY, TEAM */}
            <div className="lg:col-span-5 space-y-4 min-w-0">
              <WireBox title="YOUR NAME" stageBg="#2855FF" className="bg-[#062B66]/80 space-y-3">
                <div className="grid grid-cols-5 gap-2">
                  <input
                    type="text"
                    maxLength={14}
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="FIRST"
                    className="col-span-2 bg-[#041D48] border-2 border-white px-2.5 py-2 text-[9px] text-white"
                  />
                  <input
                    type="text"
                    maxLength={14}
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="LAST"
                    className="col-span-2 bg-[#041D48] border-2 border-white px-2.5 py-2 text-[9px] text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={jersey}
                    onChange={(e) => setJersey(Number(e.target.value))}
                    className="bg-[#041D48] border-2 border-white px-2 py-2 text-[9px] text-[#E8C14B] text-center"
                    title="Jersey #"
                  />
                </div>
              </WireBox>

              <WireBox
                title="FACE & HAIR CREATOR"
                rightLabel={`STYLE #${faceStyle + 1}`}
                stageBg="#2855FF"
                className="bg-[#062B66]/80 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    <PixelPortrait
                      skinTone={skinTone}
                      hairColor={hairColor}
                      faceStyle={faceStyle}
                      jerseyColor={activeTeam.uniforms.home.shirt}
                      sleeveColor={activeTeam.uniforms.home.sleeve}
                      jerseyNumber={jersey}
                      size={74}
                    />
                    <RetroSprite
                      name="spr_helmet"
                      frame={0}
                      scale={0.7}
                      portraitColors={{
                        helmet: activeTeam.uniforms.home.helmet,
                        shirt: activeTeam.uniforms.home.logo,
                        pants: activeTeam.uniforms.home.stripe,
                      }}
                    />
                  </div>
                  <div className="flex-1 space-y-2.5 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[8px] text-white/85 w-10">SKIN</span>
                      {SKIN_TONES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setSkinTone(c);
                          }}
                          className={`w-5 h-5 border-2 cursor-pointer ${
                            skinTone === c ? 'border-[#E8C14B] scale-110' : 'border-white/45'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label="Skin color"
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[8px] text-white/85 w-10">HAIR</span>
                      {HAIR_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setHairColor(c);
                          }}
                          className={`w-5 h-5 border-2 cursor-pointer ${
                            hairColor === c ? 'border-[#E8C14B] scale-110' : 'border-white/45'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label="Hair color"
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setShowFaceModal(true);
                        }}
                        className="rb-pixel-btn bg-[#2855FF] text-[#E8C14B] px-3 py-1.5 text-[8px] flex-1"
                      >
                        CHOOSE FACE ({totalFaceCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          const next = Math.floor(Math.random() * totalFaceCount);
                          setFaceStyle(next);
                          setFacePage(Math.floor(next / FACES_PER_PAGE));
                        }}
                        className="rb-pixel-btn bg-[#041D48] text-white px-2.5 py-1.5 text-[8px] inline-flex items-center gap-1"
                        title="Randomize Face"
                      >
                        <RetroSprite name="spr_dice" scale={0.85} />
                        <span>RAND</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Inline Authentic Paginated Portrait Selector (obj_choose_face style) */}
                <div className="border-t-2 border-white/30 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[7px] text-white/85">
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setFacePage((p) => (p - 1 + totalFacePages) % totalFacePages);
                      }}
                      className="rb-pixel-btn bg-[#041D48] text-[#E8C14B] px-2.5 py-1 text-[8px]"
                    >
                      &lt; PREV
                    </button>
                    <span className="text-[#E8C14B]">
                      PAGE {safeFacePage + 1}/{totalFacePages}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setFacePage((p) => (p + 1) % totalFacePages);
                      }}
                      className="rb-pixel-btn bg-[#041D48] text-[#E8C14B] px-2.5 py-1 text-[8px]"
                    >
                      NEXT &gt;
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {pageFaceIndices.map((idx) => {
                      const active = faceStyle === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            retroAudio.play('click');
                            setFaceStyle(idx);
                          }}
                          className={`p-0.5 border-2 cursor-pointer flex items-center justify-center transition-transform ${
                            active
                              ? 'border-[#E8C14B] bg-[#2855FF] scale-105 shadow-[2px_2px_0_#000]'
                              : 'border-white/40 bg-[#041D48] hover:border-white'
                          }`}
                          aria-label={`Face style ${idx + 1}`}
                        >
                          <PixelPortrait
                            skinTone={skinTone}
                            hairColor={hairColor}
                            faceStyle={idx}
                            jerseyColor={activeTeam.uniforms.home.shirt}
                            sleeveColor={activeTeam.uniforms.home.sleeve}
                            size={38}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </WireBox>

              <WireBox title="PATH & TEAM" stageBg="#2855FF" className="bg-[#062B66]/80 space-y-3">
                <div className="grid grid-cols-3 gap-1.5">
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
                        setFacePage(0);
                        rollBuildPreset(position, archetype, buildTier, era.id);
                      }}
                      className={`rb-pixel-btn py-2 text-[9px] ${
                        startEra === era.id ? 'bg-[#E8C14B] text-black' : 'bg-[#041D48] text-white'
                      }`}
                    >
                      {era.label}
                    </button>
                  ))}
                </div>

                {/* Selected Team Bar + Choose Team Trigger */}
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setShowTeamPicker(true);
                  }}
                  className="rb-pixel-btn w-full bg-[#041D48] p-2.5 flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamLogo team={activeTeam} size="sm" />
                    <div className="min-w-0">
                      <div className="text-[9px] text-white truncate">{activeTeam.name.toUpperCase()}</div>
                      <div className="text-[7px] text-[#E8C14B] truncate mt-0.5 inline-flex items-center gap-1">
                        <ConferenceEmblem
                          conference={activeTeam.conference}
                          era={activeTeam.era}
                          subdivision={activeTeam.subdivision}
                          size={12}
                        />
                        <span>
                          {activeTeam.era === 'NFL'
                            ? formatDivisionTitle(activeTeam.conference, activeTeam.division)
                            : `${activeTeam.conference.toUpperCase()} · ${activeTeam.division.toUpperCase()}`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-1 bg-[#2855FF] border border-white text-[8px] text-[#E8C14B] shrink-0">
                    SELECT TEAM
                  </span>
                </button>

                <div>
                  <div className="text-[8px] text-white/80 mb-1.5">DIFFICULTY</div>
                  <div className="grid grid-cols-5 gap-1">
                    {DIFFICULTY_OPTIONS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          retroAudio.play('click');
                          setDifficulty(d.id);
                        }}
                        className={`py-1.5 border text-[7px] cursor-pointer ${
                          difficulty === d.id
                            ? 'bg-[#E8C14B] text-black border-white'
                            : 'bg-[#041D48] text-white border-white/40'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </WireBox>
            </div>

            {/* Right Column: POSITION (12), ARCHETYPE, BUILD & PREVIEW */}
            <div className="lg:col-span-7 space-y-4 min-w-0">
              <WireBox title="12 POSITION LOCKS" stageBg="#2855FF" className="bg-[#062B66]/80 space-y-3">
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                  {POSITIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePositionChange(p.id)}
                      className={`py-2 border-2 text-center cursor-pointer ${
                        position === p.id
                          ? 'bg-[#E8C14B] text-black border-white'
                          : 'bg-[#041D48] text-white border-white/40 hover:border-white'
                      }`}
                    >
                      <div className="text-[10px]">{p.id}</div>
                      <div className={`text-[7px] mt-0.5 ${position === p.id ? 'text-black' : 'text-white/70'}`}>
                        {p.unit === 'OFFENSE' ? 'OFF' : p.unit === 'DEFENSE' ? 'DEF' : 'ST'}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {posMeta.archetypes.map((arch) => (
                    <button
                      key={arch}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setArchetype(arch);
                        rollBuildPreset(position, arch, buildTier, startEra);
                      }}
                      className={`px-2.5 py-1.5 border-2 text-[8px] cursor-pointer ${
                        archetype === arch
                          ? 'bg-white text-black border-black'
                          : 'bg-[#041D48] text-white border-white/40'
                      }`}
                    >
                      {arch.toUpperCase()}
                    </button>
                  ))}
                </div>
              </WireBox>

              <WireBox
                title="ATTRIBUTES & POTENTIAL"
                rightLabel={`${bonusPointsLeft} PTS LEFT`}
                stageBg="#2855FF"
                className="bg-[#062B66]/80 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-[8px]">
                    <span className="inline-flex items-center gap-1">
                      OVR <PixelStars rating={currentStarRating} />
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                      POT <PixelStars rating={maxStarRating} color="#38BDF8" />
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: '2_5', title: '2->5★' },
                        { id: '25_45', title: '2.5->4.5★' },
                        { id: '3_4', title: '3->4★' },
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
                        className={`px-2 py-1 border text-[7px] cursor-pointer ${
                          buildTier === preset.id
                            ? 'bg-[#E8C14B] text-black border-white'
                            : 'bg-[#041D48] text-white border-white/40'
                        }`}
                      >
                        {preset.title}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        rollBuildPreset(position, archetype, buildTier, startEra);
                      }}
                      className="px-2 py-1 bg-[#041D48] border border-white text-[7px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RetroSprite name="spr_dice" scale={0.85} />
                      <span>ROLL</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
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
                      <div key={row.key} className="flex items-center gap-2">
                        <span className="w-24 shrink-0 text-[8px] text-white truncate">{row.label}</span>
                        <button
                          type="button"
                          onClick={() => adjustBuildAttr(row.key, -1)}
                          disabled={cur <= baseVal}
                          className="w-6 h-6 bg-[#041D48] border border-white text-[9px] disabled:opacity-35 cursor-pointer"
                        >
                          -
                        </button>
                        <div className="flex-1">
                          <TrackBar value={cur} cap={cap} max={10} heightClass="h-4" />
                        </div>
                        <button
                          type="button"
                          onClick={() => adjustBuildAttr(row.key, 1)}
                          disabled={bonusPointsLeft <= 0 || cur >= cap}
                          className="w-6 h-6 bg-[#16A34A] border border-white text-[9px] disabled:opacity-35 cursor-pointer"
                        >
                          +
                        </button>
                        <span className="w-10 text-right text-[8px] text-[#E8C14B] shrink-0">
                          {cur}/{cap}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </WireBox>

              {/* Preview + Start */}
              <div className="bg-[#062B66] border-2 border-white p-3.5 shadow-[4px_4px_0_#000] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <PixelJerseyPreview
                    uniform={activeTeam.uniforms.home}
                    jerseyNumber={jersey}
                    skinTone={skinTone}
                    position={position}
                    size={58}
                    animate
                  />
                  <div className="min-w-0">
                    <div className="text-[9px] text-[#E8C14B] truncate">{activeTeam.name.toUpperCase()}</div>
                    <div className="text-[8px] text-white/80 truncate mt-1">
                      {position} #{jersey} · {difficulty.toUpperCase()} · {activeTeam.stadium ?? 'HOME STADIUM'}
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="rb-pixel-btn bg-[#16A34A] text-[#E8C14B] px-6 py-3 text-[10px] inline-flex items-center gap-2"
                >
                  <span>START CAREER</span>
                  <RetroSprite name="spr_arrowR3" scale={0.95} />
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Full-Screen Authentic Retro Bowl obj_choose_face Portrait Modal */}
      {showFaceModal && (
        <div className="fixed inset-0 z-50 bg-[#2855FF] text-white p-4 sm:p-6 flex flex-col justify-between overflow-y-auto">
          <div className="max-w-4xl w-full mx-auto space-y-4">
            <div className="text-center text-xs sm:text-base text-white rb-shadow">
              <span className="text-[#EF4444]">*</span>
              <span className="text-white">*</span>
              <span className="text-[#94A3B8]">*</span>
              <span className="mx-3">CHOOSE FACE</span>
              <span className="text-[#94A3B8]">*</span>
              <span className="text-white">*</span>
              <span className="text-[#EF4444]">*</span>
            </div>

            <WireBox
              title={`PAGE ${safeFacePage + 1} / ${totalFacePages}`}
              rightLabel={`SELECTED #${faceStyle + 1}`}
              stageBg="#2855FF"
              className="bg-[#062B66] space-y-4"
            >
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 pt-1">
                {pageFaceIndices.map((idx) => {
                  const selected = faceStyle === idx;
                  return (
                    <button
                      key={`modal_face_${idx}`}
                      type="button"
                      onClick={() => {
                        retroAudio.play('click');
                        setFaceStyle(idx);
                        setShowFaceModal(false);
                      }}
                      className={`p-2 border-2 flex flex-col items-center gap-1 cursor-pointer ${
                        selected
                          ? 'bg-[#2855FF] border-[#E8C14B] shadow-[3px_3px_0_#000]'
                          : 'bg-[#041D48] border-white/60 hover:border-white'
                      }`}
                    >
                      <PixelPortrait
                        skinTone={skinTone}
                        hairColor={hairColor}
                        faceStyle={idx}
                        jerseyColor={activeTeam.uniforms.home.shirt}
                        sleeveColor={activeTeam.uniforms.home.sleeve}
                        size={56}
                      />
                      <span className="text-[7px] text-[#E8C14B]">#{idx + 1}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2 border-t-2 border-white/25">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setFacePage((p) => (p - 1 + totalFacePages) % totalFacePages);
                  }}
                  className="rb-pixel-btn bg-[#041D48] text-[#E8C14B] px-5 py-2.5 text-[9px]"
                >
                  &lt; PREV PAGE
                </button>
                <button
                  type="button"
                  onClick={() => setShowFaceModal(false)}
                  className="rb-pixel-btn bg-[#16A34A] text-white px-5 py-2.5 text-[9px]"
                >
                  DONE
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setFacePage((p) => (p + 1) % totalFacePages);
                  }}
                  className="rb-pixel-btn bg-[#041D48] text-[#E8C14B] px-5 py-2.5 text-[9px]"
                >
                  NEXT PAGE &gt;
                </button>
              </div>
            </WireBox>
          </div>
        </div>
      )}
    </div>
  );
};
