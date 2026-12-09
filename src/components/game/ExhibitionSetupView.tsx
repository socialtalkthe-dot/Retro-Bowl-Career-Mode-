import React, { useMemo, useState } from 'react';
import {
  BroadcastNetwork,
  CareerSave,
  CustomFieldConfig,
  Position,
  StatLine,
} from '../../types/career';
import {
  COLLEGE_TEAMS,
  getTeamById,
  HIGH_SCHOOL_TEAMS,
  NFL_TEAMS,
  US_STATES,
} from '../../data/teams';
import { loadCustomTeams } from '../../services/customLeagueService';
import { POSITIONS } from '../../engine/careerEngine';
import {
  buildDefaultFieldConfig,
  getNetworksForEra,
  saveFieldPreset,
} from '../../engine/fieldDesigner';
import {
  prepareRetroBowlExhibitionMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import { RetroSprite } from '../shared/RetroSprite';
import { TeamLogo } from '../shared/TeamLogo';
import { DifficultyFlag, PixelStars, WireBox } from '../shared/RetroUi';
import { RetroBowlEngineFrame } from './RetroBowlEngineFrame';
import { FieldDesignerModal } from './FieldDesignerModal';
import { retroAudio } from '../../audio/retroAudio';

interface ExhibitionSetupViewProps {
  replaysMode?: 'OFF' | 'BIG_PLAYS' | 'ALL';
  onBack: () => void;
}

const DIFFICULTIES: CareerSave['difficulty'][] = ['Dynamic', 'Easy', 'Medium', 'Hard', 'Extreme'];

export const ExhibitionSetupView: React.FC<ExhibitionSetupViewProps> = ({
  replaysMode = 'BIG_PLAYS',
  onBack,
}) => {
  const customTeams = useMemo(() => loadCustomTeams(), []);
  const [era, setEra] = useState<'HIGH_SCHOOL' | 'COLLEGE' | 'NFL'>('COLLEGE');
  const [hsState, setHsState] = useState<string>('ALL');
  const [collegeSub, setCollegeSub] = useState<'ALL' | 'FBS' | 'FCS' | 'D2'>('ALL');
  const [collegeConf, setCollegeConf] = useState<string>('ALL');
  const [customOnly, setCustomOnly] = useState<boolean>(false);

  const collegeConferences = useMemo(() => {
    const subPool =
      collegeSub === 'ALL'
        ? COLLEGE_TEAMS
        : COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === collegeSub);
    return ['ALL', ...Array.from(new Set(subPool.map((t) => t.conference))).sort()];
  }, [collegeSub]);

  const pool = useMemo(() => {
    const matchingCustom = customTeams.filter((t) => t.era === era);
    if (customOnly && matchingCustom.length > 0) {
      return matchingCustom;
    }
    if (era === 'HIGH_SCHOOL') {
      const base =
        hsState === 'ALL'
          ? HIGH_SCHOOL_TEAMS
          : HIGH_SCHOOL_TEAMS.filter((t) => t.state === hsState);
      return [...matchingCustom, ...base];
    }
    if (era === 'NFL') {
      return [...matchingCustom, ...NFL_TEAMS];
    }
    const baseCollege = COLLEGE_TEAMS.filter((t) => {
      if (collegeSub !== 'ALL' && (t.subdivision ?? 'FBS') !== collegeSub) return false;
      if (collegeConf !== 'ALL' && t.conference !== collegeConf) return false;
      return true;
    });
    return [...matchingCustom, ...baseCollege];
  }, [era, hsState, collegeSub, collegeConf, customOnly, customTeams]);

  const [awayId, setAwayId] = useState<string>(COLLEGE_TEAMS[0].id);
  const [homeId, setHomeId] = useState<string>(COLLEGE_TEAMS[1].id);
  const [position, setPosition] = useState<Position>('QB');
  const [uniformChoice, setUniformChoice] = useState<'home' | 'away' | 'alt'>('home');
  const [quarterMinutes, setQuarterMinutes] = useState<2 | 2.5 | 3>(2.5);
  const [difficulty, setDifficulty] = useState<CareerSave['difficulty']>('Dynamic');
  const [preferredNetwork, setPreferredNetwork] = useState<BroadcastNetwork>('AUTO');
  const [showDesigner, setShowDesigner] = useState(false);

  const safeFirst = pool[0] ?? NFL_TEAMS[0];
  const safeSecond = pool[1] ?? safeFirst;
  const awayTeam = getTeamById(pool.some((t) => t.id === awayId) ? awayId : safeFirst.id);
  const homeTeam = getTeamById(pool.some((t) => t.id === homeId) ? homeId : safeSecond.id);

  const [customField, setCustomField] = useState<CustomFieldConfig>(() =>
    buildDefaultFieldConfig(homeTeam, 'SUN')
  );
  const [liveSnapshot, setLiveSnapshot] = useState<RetroBowlSaveSnapshot | null>(null);
  const [playing, setPlaying] = useState(false);
  const [lastBoxScore, setLastBoxScore] = useState<{
    myScore: number;
    oppScore: number;
    stats: StatLine;
  } | null>(null);

  const handleChangeEra = (nextEra: 'HIGH_SCHOOL' | 'COLLEGE' | 'NFL') => {
    retroAudio.play('click');
    setEra(nextEra);
    setHsState('ALL');
    setCollegeSub('ALL');
    setCollegeConf('ALL');
    setCustomOnly(false);
    const matchingCustom = customTeams.filter((t) => t.era === nextEra);
    const basePool =
      nextEra === 'HIGH_SCHOOL' ? HIGH_SCHOOL_TEAMS : nextEra === 'COLLEGE' ? COLLEGE_TEAMS : NFL_TEAMS;
    const nextPool = [...matchingCustom, ...basePool];
    setAwayId(nextPool[0].id);
    setHomeId(nextPool[1]?.id ?? nextPool[0].id);
    setCustomField(buildDefaultFieldConfig(nextPool[1] ?? nextPool[0], 'SUN'));
  };

  const handleStart = () => {
    retroAudio.play('click');
    const prep = prepareRetroBowlExhibitionMatch({
      teamAId: awayTeam.id,
      teamBId: homeTeam.id,
      position,
      quarterLength: quarterMinutes,
      difficulty,
      isHome: false,
      uniformChoice,
      customField,
      controlMode: 'TEAM_USER',
      playBothSides: true,
      replaysMode,
    });
    saveFieldPreset(homeTeam.id, customField);
    setLiveSnapshot(prep.snapshot);
    setLastBoxScore(null);
    setPlaying(true);
  };

  if (playing && liveSnapshot) {
    return (
      <RetroBowlEngineFrame
        era={era}
        title="EXHIBITION MATCHUP"
        eraLabel={`EXHIBITION · ${era}`}
        myTeam={awayTeam}
        oppTeam={homeTeam}
        isHome={false}
        uniformChoice={uniformChoice}
        playBothSides={true}
        replaysMode={replaysMode}
        playerName="Exhibition Star"
        jersey={7}
        position={position}
        starRating={4.5}
        quarterMinutes={quarterMinutes}
        weatherLabel={customField.atmosphere}
        difficultyLabel={difficulty.toUpperCase()}
        quarterLengthLabel={quarterMinutes === 2 ? '2:00' : quarterMinutes === 3 ? '3:00' : '2:30'}
        customField={customField}
        preferredNetwork={preferredNetwork}
        onChangeNetwork={setPreferredNetwork}
        initialSnapshot={liveSnapshot}
        onSyncCompletedMatch={(myScore, oppScore, _snap, directStats) => {
          setPlaying(false);
          if (directStats) {
            setLastBoxScore({ myScore, oppScore, stats: directStats });
          }
        }}
        onAbort={() => setPlaying(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#2855FF] text-white p-4 sm:p-6 flex flex-col justify-between select-none">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between border-b-2 border-white pb-3">
        <div>
          <div className="text-[9px] text-[#E8C14B]">EXHIBITION QUICK PLAY</div>
          <h1 className="text-base sm:text-xl text-white rb-shadow mt-1">
            EXHIBITION MATCHUP
          </h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="rb-pixel-btn bg-[#062B66] text-white px-4 py-2 text-[10px]"
        >
          ◀ MODES
        </button>
      </div>

      <div className="max-w-5xl w-full mx-auto my-auto py-4 space-y-5">
        {lastBoxScore && (
          <WireBox
            title={`FINAL: ${awayTeam.shortName} ${lastBoxScore.myScore} - ${lastBoxScore.oppScore} ${homeTeam.shortName}`}
            stageBg="#2855FF"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
              <div className="bg-[#062B66] border border-white/60 p-2">
                <div className="text-[7px] text-white/75">PASSING</div>
                <div className="text-[10px] text-[#E8C14B] mt-1 tabular-nums">
                  {lastBoxScore.stats.passComp}/{lastBoxScore.stats.passAtt} · {lastBoxScore.stats.passYards}Y · {lastBoxScore.stats.passTD}TD
                </div>
              </div>
              <div className="bg-[#062B66] border border-white/60 p-2">
                <div className="text-[7px] text-white/75">RUSHING</div>
                <div className="text-[10px] text-[#E8C14B] mt-1 tabular-nums">
                  {lastBoxScore.stats.rushAtt} CAR · {lastBoxScore.stats.rushYards}Y · {lastBoxScore.stats.rushTD}TD
                </div>
              </div>
              <div className="bg-[#062B66] border border-white/60 p-2">
                <div className="text-[7px] text-white/75">RECEIVING</div>
                <div className="text-[10px] text-[#E8C14B] mt-1 tabular-nums">
                  {lastBoxScore.stats.receptions}/{lastBoxScore.stats.targets} REC · {lastBoxScore.stats.recYards}Y · {lastBoxScore.stats.recTD}TD
                </div>
              </div>
              <div className="bg-[#062B66] border border-white/60 p-2">
                <div className="text-[7px] text-white/75">DEF / ST</div>
                <div className="text-[10px] text-[#E8C14B] mt-1 tabular-nums">
                  {lastBoxScore.stats.tackles} TCK · {lastBoxScore.stats.sacks} SCK · FG {lastBoxScore.stats.fgMade}/{lastBoxScore.stats.fgAtt}
                </div>
              </div>
            </div>
          </WireBox>
        )}
        {/* Era Toggle */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'HIGH_SCHOOL', label: 'HIGH SCHOOL' },
              { id: 'COLLEGE', label: 'COLLEGE' },
              { id: 'NFL', label: 'PRO FOOTBALL' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleChangeEra(item.id)}
              className={`rb-pixel-btn py-2.5 text-[9px] ${
                era === item.id ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {era === 'HIGH_SCHOOL' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[8px] text-[#E8C14B]">STATE:</span>
            <select
              value={hsState}
              onChange={(e) => {
                retroAudio.play('click');
                const nextSt = e.target.value;
                setHsState(nextSt);
                const nextPool =
                  nextSt === 'ALL'
                    ? HIGH_SCHOOL_TEAMS
                    : HIGH_SCHOOL_TEAMS.filter((t) => t.state === nextSt);
                if (nextPool.length >= 2) {
                  setAwayId(nextPool[0].id);
                  setHomeId(nextPool[1].id);
                  setCustomField(buildDefaultFieldConfig(nextPool[1], 'SUN'));
                }
              }}
              className="bg-[#062B66] border-2 border-white px-3 py-1.5 text-[8px] text-white"
            >
              <option value="ALL">ALL 50 STATES</option>
              {US_STATES.map((st) => (
                <option key={st} value={st}>
                  {st.toUpperCase()}
                </option>
              ))}
            </select>
            {customTeams.some((t) => t.era === 'HIGH_SCHOOL') && (
              <button
                type="button"
                onClick={() => setCustomOnly((v) => !v)}
                className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                  customOnly ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                }`}
              >
                CUSTOM ONLY
              </button>
            )}
          </div>
        )}

        {era === 'COLLEGE' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[8px] text-[#E8C14B]">DIVISION:</span>
            {(['ALL', 'FBS', 'FCS', 'D2'] as const).map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setCollegeSub(sub);
                  setCollegeConf('ALL');
                  const nextPool =
                    sub === 'ALL'
                      ? COLLEGE_TEAMS
                      : COLLEGE_TEAMS.filter((t) => (t.subdivision ?? 'FBS') === sub);
                  if (nextPool.length >= 2) {
                    setAwayId(nextPool[0].id);
                    setHomeId(nextPool[1].id);
                    setCustomField(buildDefaultFieldConfig(nextPool[1], 'SUN'));
                  }
                }}
                className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                  collegeSub === sub ? 'bg-[#16A34A] text-white' : 'bg-[#062B66] text-white'
                }`}
              >
                {sub}
              </button>
            ))}
            <select
              value={collegeConf}
              onChange={(e) => {
                retroAudio.play('click');
                const nextCf = e.target.value;
                setCollegeConf(nextCf);
                const nextPool = COLLEGE_TEAMS.filter((t) => {
                  if (collegeSub !== 'ALL' && (t.subdivision ?? 'FBS') !== collegeSub) return false;
                  if (nextCf !== 'ALL' && t.conference !== nextCf) return false;
                  return true;
                });
                if (nextPool.length >= 2) {
                  setAwayId(nextPool[0].id);
                  setHomeId(nextPool[1].id);
                  setCustomField(buildDefaultFieldConfig(nextPool[1], 'SUN'));
                }
              }}
              className="bg-[#062B66] border-2 border-white px-3 py-1.5 text-[8px] text-[#E8C14B]"
            >
              {collegeConferences.map((cf) => (
                <option key={cf} value={cf}>
                  {cf === 'ALL' ? 'ALL CONFERENCES' : cf.toUpperCase()}
                </option>
              ))}
            </select>
            {customTeams.some((t) => t.era === 'COLLEGE') && (
              <button
                type="button"
                onClick={() => setCustomOnly((v) => !v)}
                className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                  customOnly ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                }`}
              >
                CUSTOM ONLY
              </button>
            )}
          </div>
        )}

        {era === 'NFL' && customTeams.some((t) => t.era === 'NFL') && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCustomOnly((v) => !v)}
              className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                customOnly ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
              }`}
            >
              CUSTOM PRO TEAMS ONLY
            </button>
          </div>
        )}

        {/* Team Pickers + Sprites + Star Ratings */}
        <WireBox title="MATCHUP PREVIEW" stageBg="#2855FF">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-2">
            <div className="md:col-span-5 flex flex-col items-center gap-2.5 min-w-0">
              <span className="text-[9px] text-[#E8C14B]">YOUR TEAM (AWAY)</span>
              <div className="flex items-center gap-3">
                <TeamLogo team={awayTeam} size="md" />
                <RetroSprite
                  name="spr_stand"
                  frame={0}
                  scale={5}
                  fieldPalette={{ uniform: awayTeam.uniforms[uniformChoice], skin: '#e0ac82' }}
                />
              </div>
              <div className="space-y-1 text-center">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[8px] text-white/85">OFF</span>
                  <PixelStars rating={Math.max(0.5, Math.min(5, awayTeam.offense / 2))} color="#38BDF8" />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[8px] text-white/85">DEF</span>
                  <PixelStars rating={Math.max(0.5, Math.min(5, awayTeam.defense / 2))} color="#EF4444" />
                </div>
              </div>
              <select
                value={awayTeam.id}
                onChange={(e) => setAwayId(e.target.value)}
                className="w-full max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2 text-[9px] text-white"
              >
                {pool.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.subdivision ? `${t.subdivision} · ` : ''}
                    {t.conference})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 flex flex-col items-center gap-2.5 min-w-0">
              <span className="text-base text-[#E8C14B] rb-shadow">AT</span>
              <div className="grid grid-cols-3 gap-1 w-full">
                {(['home', 'away', 'alt'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setUniformChoice(k)}
                    className={`py-1.5 border-2 text-[7px] uppercase cursor-pointer ${
                      uniformChoice === k
                        ? 'bg-[#E8C14B] text-black border-white'
                        : 'bg-[#062B66] text-white border-white/60'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <DifficultyFlag difficulty={difficulty.toUpperCase()} />
            </div>

            <div className="md:col-span-5 flex flex-col items-center gap-2.5 min-w-0">
              <span className="text-[9px] text-white/85">HOME STADIUM</span>
              <div className="flex items-center gap-3">
                <RetroSprite
                  name="spr_stand"
                  frame={0}
                  scale={5}
                  flipX
                  fieldPalette={{ uniform: homeTeam.uniforms.home, skin: '#c68642' }}
                />
                <TeamLogo team={homeTeam} size="md" />
              </div>
              <div className="space-y-1 text-center">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[8px] text-white/85">OFF</span>
                  <PixelStars rating={Math.max(0.5, Math.min(5, homeTeam.offense / 2))} color="#38BDF8" />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[8px] text-white/85">DEF</span>
                  <PixelStars rating={Math.max(0.5, Math.min(5, homeTeam.defense / 2))} color="#EF4444" />
                </div>
              </div>
              <select
                value={homeTeam.id}
                onChange={(e) => {
                  const nt = getTeamById(e.target.value);
                  setHomeId(nt.id);
                  setCustomField(buildDefaultFieldConfig(nt, 'SUN'));
                }}
                className="w-full max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2 text-[9px] text-white"
              >
                {pool.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.subdivision ? `${t.subdivision} · ` : ''}
                    {t.conference})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </WireBox>

        {/* Difficulty Selector */}
        <WireBox title="DIFFICULTY" stageBg="#2855FF">
          <div className="grid grid-cols-5 gap-1.5 pt-1">
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setDifficulty(diff);
                }}
                className={`rb-pixel-btn py-2 text-[8px] uppercase ${
                  difficulty === diff ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </WireBox>

        {/* 12 Position Lock Selector */}
        <WireBox title="POSITION LOCK (12)" stageBg="#2855FF">
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5 pt-1">
            {POSITIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setPosition(p.id);
                }}
                className={`rb-pixel-btn py-2 text-[9px] ${
                  position === p.id ? 'bg-[#E8C14B] text-black' : 'bg-[#062B66] text-white'
                }`}
              >
                {p.id}
              </button>
            ))}
          </div>
        </WireBox>

        {/* Quarter Length + TV Network + Field Designer + KICKOFF */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <select
              value={quarterMinutes}
              onChange={(e) => setQuarterMinutes(Number(e.target.value) as 2 | 2.5 | 3)}
              className="w-full sm:w-auto max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2.5 text-[9px] text-white"
            >
              <option value={2}>2:00 QTRS</option>
              <option value={2.5}>2:30 QTRS</option>
              <option value={3}>3:00 QTRS</option>
            </select>
            <select
              value={preferredNetwork}
              onChange={(e) => setPreferredNetwork(e.target.value as BroadcastNetwork)}
              className="w-full sm:w-auto max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-3 py-2.5 text-[9px] text-[#E8C14B]"
            >
              {getNetworksForEra(era).map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowDesigner(true)}
              className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-4 py-2.5 text-[9px]"
            >
              CUSTOMIZE FIELD
            </button>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="rb-pixel-btn bg-[#16A34A] text-[#E8C14B] px-7 py-3 text-xs"
          >
            KICKOFF ▶
          </button>
        </div>
      </div>

      {showDesigner && (
        <FieldDesignerModal
          homeTeam={homeTeam}
          initialConfig={customField}
          onSave={setCustomField}
          onClose={() => setShowDesigner(false)}
        />
      )}
    </div>
  );
};
