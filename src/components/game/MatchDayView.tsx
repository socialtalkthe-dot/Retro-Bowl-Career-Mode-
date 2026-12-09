import React, { useMemo, useState } from 'react';
import {
  BroadcastNetwork,
  CareerSave,
  CustomFieldConfig,
  PlayerAttributes,
  ScheduleGame,
  StatLine,
} from '../../types/career';
import { getTeamById } from '../../data/teams';
import {
  calcMatchXp,
  calculatePointSpread,
  calculateStarRating,
  generateCoachObjective,
  getDefaultFrontOffice,
  getSkillLabel,
  getTeamRank,
} from '../../engine/careerEngine';
import { getLifestylePerks } from '../../data/shopping';
import { getWeatherMeta } from '../../engine/weatherEngine';
import {
  buildPositionStatsFromMatchScore,
  LiveMatchTelemetry,
  prepareRetroBowlCareerMatch,
  RetroBowlSaveSnapshot,
} from '../../engine/retroBowlBridge';
import {
  buildDefaultFieldConfig,
  getNetworksForEra,
  loadSavedFieldPreset,
  saveFieldPreset,
} from '../../engine/fieldDesigner';
import { RetroSprite } from '../shared/RetroSprite';
import { TeamLogo } from '../shared/TeamLogo';
import { ConferenceEmblem } from '../shared/ConferenceEmblem';
import {
  DifficultyFlag,
  getStageBgColor,
  PixelStars,
  TrackBar,
  WireBox,
} from '../shared/RetroUi';
import { RetroBowlEngineFrame } from './RetroBowlEngineFrame';
import { FieldDesignerModal } from './FieldDesignerModal';
import { retroAudio } from '../../audio/retroAudio';

interface MatchDayViewProps {
  save: CareerSave;
  game: ScheduleGame;
  onSaveMatchResult: (
    myScore: number,
    oppScore: number,
    matchStats: StatLine,
    gameRating: number
  ) => void;
  onFinishGame: (
    myScore: number,
    oppScore: number,
    matchStats: StatLine,
    gameRating: number,
    alreadySaved?: boolean
  ) => void;
  onAbortMatch: () => void;
  onUpdateSave?: (next: CareerSave) => void;
  onOpenOptions?: () => void;
}

type MatchStage = 'PREGAME' | 'ENGINE_LIVE' | 'POSTGAME';

const REALISTIC_SCORES = [
  0, 3, 6, 7, 10, 13, 14, 17, 20, 21, 24, 27, 28, 30, 31, 34, 35, 38, 41, 42, 45,
];

function pickRealisticScore(expected: number): number {
  const jitter = (Math.random() - 0.5) * 18;
  const raw = Math.max(0, Math.min(45, expected + jitter));
  let best = REALISTIC_SCORES[0];
  let bestDist = Infinity;
  for (const s of REALISTIC_SCORES) {
    const d = Math.abs(s - raw);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export const MatchDayView: React.FC<MatchDayViewProps> = ({
  save,
  game,
  onSaveMatchResult,
  onFinishGame,
  onAbortMatch,
  onUpdateSave,
  onOpenOptions,
}) => {
  const [lockedGame] = useState(() => game);
  const myTeam = useMemo(() => getTeamById(save.teamId), [save.teamId]);
  const oppTeam = useMemo(() => getTeamById(lockedGame.opponentId), [lockedGame.opponentId]);
  const myRank = useMemo(() => getTeamRank(save, save.teamId), [save, save.teamId]);
  const oppRank = useMemo(() => getTeamRank(save, lockedGame.opponentId), [save, lockedGame.opponentId]);

  const homeTeam = lockedGame.isHome ? myTeam : oppTeam;
  const awayTeam = lockedGame.isHome ? oppTeam : myTeam;
  const awayRank = lockedGame.isHome ? oppRank : myRank;
  const homeRank = lockedGame.isHome ? myRank : oppRank;
  const venueIsDome = homeTeam.roof === 1;
  const weatherMeta = useMemo(
    () => getWeatherMeta(lockedGame.weather, venueIsDome),
    [lockedGame.weather, venueIsDome]
  );

  const stageBg = useMemo(() => getStageBgColor(save, 'HUB'), [save]);

  const [uniformChoice, setUniformChoice] = useState<'home' | 'away' | 'alt'>(save.uniformChoice);
  const [ballIndex, setBallIndex] = useState<number>(1);
  const [preferredNetwork, setPreferredNetwork] = useState<BroadcastNetwork>(
    save.preferredNetwork ?? 'AUTO'
  );
  const [showHsSpreads, setShowHsSpreads] = useState<boolean>(
    save.useMaxPrepsSpreads ?? save.era !== 'HIGH_SCHOOL'
  );
  const [customField, setCustomField] = useState<CustomFieldConfig>(() => {
    return (
      save.customField ??
      loadSavedFieldPreset(homeTeam.id) ??
      buildDefaultFieldConfig(homeTeam, lockedGame.weather)
    );
  });
  const [showFieldDesigner, setShowFieldDesigner] = useState(false);

  const [stage, setStage] = useState<MatchStage>('PREGAME');
  const [initialSnapshot, setInitialSnapshot] = useState<RetroBowlSaveSnapshot | null>(null);
  const [finalResult, setFinalResult] = useState<{
    myScore: number;
    oppScore: number;
    stats: StatLine;
    gameRating: number;
  } | null>(null);

  const spreadInfo = useMemo(
    () => calculatePointSpread(myTeam, oppTeam, lockedGame.isHome, save.standings),
    [myTeam, oppTeam, lockedGame.isHome, save.standings]
  );

  const rawMyRec = save.standings?.[myTeam.id];
  const rawOppRec = save.standings?.[oppTeam.id];
  const myRecord = {
    wins: Number(rawMyRec?.wins) || 0,
    losses: Number(rawMyRec?.losses) || 0,
    ties: Number(rawMyRec?.ties) || 0,
  };
  const oppRecord = {
    wins: Number(rawOppRec?.wins) || 0,
    losses: Number(rawOppRec?.losses) || 0,
    ties: Number(rawOppRec?.ties) || 0,
  };
  const awayRecord = lockedGame.isHome ? oppRecord : myRecord;
  const homeRecord = lockedGame.isHome ? myRecord : oppRecord;
  const awaySpread = lockedGame.isHome ? spreadInfo.oppSpread : spreadInfo.mySpread;
  const homeSpread = lockedGame.isHome ? spreadInfo.mySpread : spreadInfo.oppSpread;

  const isConferenceGame = myTeam.conference === oppTeam.conference;

  const eraLabel =
    save.era === 'HIGH_SCHOOL'
      ? `HS · ${save.selectedState.toUpperCase()} YR ${save.eraYear}`
      : save.era === 'COLLEGE'
        ? `COLLEGE · ${myTeam.conference.toUpperCase()} YR ${save.eraYear}`
        : `PRO · SEASON YR ${save.eraYear}`;

  const qtrLenText =
    save.quarterLength === 2 ? '2:00' : save.quarterLength === 3 ? '3:00' : '2:30';

  const handleLaunchPlay = () => {
    retroAudio.play('click');
    const updatedSave: CareerSave = {
      ...save,
      uniformChoice,
      preferredNetwork,
      useMaxPrepsSpreads: showHsSpreads,
      customField,
    };
    onUpdateSave?.(updatedSave);
    saveFieldPreset(homeTeam.id, customField);
    const prep = prepareRetroBowlCareerMatch(updatedSave, lockedGame);
    setInitialSnapshot(prep.snapshot);
    setStage('ENGINE_LIVE');
  };

  const handleQuickSim = () => {
    retroAudio.play('click');
    const myPow =
      (Number(myTeam.offense) || 6) +
      (Number(myTeam.defense) || 6) +
      (Number(save.player.starRating) || 2.5) * 1.1;
    const oppPow = (Number(oppTeam.offense) || 6) + (Number(oppTeam.defense) || 6) + 3.5;
    const diff = myPow - oppPow;

    let myScore = pickRealisticScore(19 + diff * 0.9);
    let oppScore = pickRealisticScore(18 - diff * 0.85);

    if (myScore === oppScore) {
      const otPool = [3, 6, 7];
      const otPts = otPool[Math.floor(Math.random() * otPool.length)];
      if (Math.random() < 0.5 + diff * 0.03) {
        myScore += otPts;
      } else {
        oppScore += otPts;
      }
    }

    const built = buildPositionStatsFromMatchScore(save, myScore, oppScore);
    onSaveMatchResult(myScore, oppScore, built.stats, built.gameRating);
    setFinalResult({
      myScore,
      oppScore,
      stats: built.stats,
      gameRating: built.gameRating,
    });
    setStage('POSTGAME');
  };

  const handleSyncCompletedMatch = (
    myScore: number,
    oppScore: number,
    latestSnapshot: RetroBowlSaveSnapshot,
    directStats?: StatLine,
    rawTelemetry?: LiveMatchTelemetry
  ) => {
    const built = buildPositionStatsFromMatchScore(
      save,
      myScore,
      oppScore,
      latestSnapshot,
      rawTelemetry ?? (directStats ? {
        passAtt: directStats.passAtt,
        passComp: directStats.passComp,
        passYds: directStats.passYards,
        passTd: directStats.passTD,
        ints: directStats.interceptions,
        receptions: directStats.receptions,
        targets: directStats.targets,
        recYds: directStats.recYards,
        recTd: directStats.recTD,
        rushAtt: directStats.rushAtt,
        rushYds: directStats.rushYards,
        rushTd: directStats.rushTD,
        tackles: directStats.tackles,
        sacks: directStats.sacks,
        defInts: directStats.defInt,
        blocks: directStats.blocks,
        fgMade: directStats.fgMade,
        fgAtt: directStats.fgAtt,
        fgLong: directStats.fgLong,
        xpMade: directStats.xpMade,
        xpAtt: directStats.xpAtt,
        punts: directStats.punts,
        puntYds: directStats.puntYards,
        puntIn20: directStats.puntIn20,
        retYds: directStats.returnYards,
        longestPlay: directStats.longestPlay,
      } : undefined)
    );
    onSaveMatchResult(myScore, oppScore, built.stats, built.gameRating);
    setFinalResult({
      myScore,
      oppScore,
      stats: built.stats,
      gameRating: built.gameRating,
    });
    setStage('POSTGAME');
  };

  const handleUpgradeAttr = (attr: keyof PlayerAttributes) => {
    if (save.player.skillPoints <= 0 || !onUpdateSave) return;
    const cur = save.player.attributes[attr] ?? 5;
    const cap = save.player.maxAttributes[attr] ?? 8;
    if (cur >= cap) return;
    retroAudio.play('starrating');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.player.skillPoints -= 1;
    next.player.attributes[attr] = cur + 1;
    next.player.starRating = calculateStarRating(next.player.attributes);
    onUpdateSave(next);
  };

  if (stage === 'ENGINE_LIVE' && initialSnapshot) {
    const awayRecStr = `${awayRecord.wins}-${awayRecord.losses}`;
    const homeRecStr = `${homeRecord.wins}-${homeRecord.losses}`;
    const awayRankNum = awayRank?.hasGames && awayRank.rank <= 25 ? awayRank.rank : null;
    const homeRankNum = homeRank?.hasGames && homeRank.rank <= 25 ? homeRank.rank : null;

    return (
      <RetroBowlEngineFrame
        era={save.era}
        title={
          lockedGame.isPlayoff
            ? lockedGame.playoffRoundName?.toUpperCase() || 'PLAYOFF MATCHUP'
            : `WEEK ${lockedGame.week}`
        }
        eraLabel={eraLabel}
        myTeam={myTeam}
        oppTeam={oppTeam}
        awayRank={awayRankNum}
        homeRank={homeRankNum}
        awayRecord={awayRecStr}
        homeRecord={homeRecStr}
        isHome={lockedGame.isHome}
        uniformChoice={uniformChoice}
        replaysMode={save.replaysMode ?? 'BIG_PLAYS'}
        playerName={`${save.player.firstName} ${save.player.lastName}`}
        jersey={save.player.jersey}
        position={save.player.position}
        starRating={save.player.starRating}
        skinTone={save.player.skinTone}
        playerAttributes={save.player.attributes}
        quarterMinutes={save.quarterLength}
        weatherLabel={weatherMeta.label}
        difficultyLabel={save.difficulty.toUpperCase()}
        quarterLengthLabel={qtrLenText}
        customField={customField}
        preferredNetwork={preferredNetwork}
        onChangeNetwork={(net) => {
          setPreferredNetwork(net);
          onUpdateSave?.({ ...save, preferredNetwork: net });
        }}
        initialSnapshot={initialSnapshot}
        onSyncCompletedMatch={handleSyncCompletedMatch}
        onAbort={onAbortMatch}
        onOpenOptions={onOpenOptions}
      />
    );
  }

  if (stage === 'POSTGAME' && finalResult) {
    const won = finalResult.myScore > finalResult.oppScore;
    const st = finalResult.stats;
    const perks = getLifestylePerks(save.player.ownedItemIds ?? []);
    const fo = save.frontOffice
      ? { ...getDefaultFrontOffice(save.era), ...save.frontOffice }
      : getDefaultFrontOffice(save.era);
    const facilityXpPct = Math.max(0, (fo.trainingLevel - 1) * 4);
    const objResult = save.lastObjectiveResult;
    const xpGained =
      calcMatchXp(finalResult.gameRating, won, perks.xpBonusPct + facilityXpPct) +
      (objResult?.achieved ? objResult.xpBonus : 0);
    const xpBarVal = Math.max(
      1,
      Math.round((save.player.xp / Math.max(1, save.player.xpToNext)) * 10)
    );

    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ backgroundColor: stageBg }}
      >
        <div className="w-full max-w-2xl bg-[#062B66] border-2 border-white shadow-[5px_5px_0_#000] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/30 pb-3">
            <div className="flex items-center gap-3">
              <TeamLogo team={myTeam} size="sm" />
              <div>
                <div className="text-[9px] text-[#E8C14B] rb-shadow">
                  {won ? 'VICTORY · FINAL SCORE' : 'FINAL SCORE'}
                </div>
                <h1 className="text-base sm:text-xl text-white rb-shadow mt-1 tabular-nums">
                  {myTeam.shortName} {Math.round(finalResult.myScore)} - {Math.round(finalResult.oppScore)} {oppTeam.shortName}
                </h1>
              </div>
              <TeamLogo team={oppTeam} size="sm" />
            </div>
            <div className="bg-[#041D48] border-2 border-[#E8C14B] px-4 py-2 text-center shadow-[3px_3px_0_#000]">
              <div className="text-[8px] text-white/75">GAME GRADE</div>
              <div className="text-base text-[#E8C14B] mt-0.5 tabular-nums">
                {Math.round(finalResult.gameRating)}/10
              </div>
            </div>
          </div>

          {objResult && (
            <div
              className={`border-2 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[8px] ${
                objResult.achieved
                  ? 'bg-[#14532D] border-[#4ADE80] text-white'
                  : 'bg-[#041D48] border-white/50 text-white/80'
              }`}
            >
              <div>
                <span className={objResult.achieved ? 'text-[#4ADE80]' : 'text-[#E8C14B]'}>
                  COACH OBJECTIVE ({objResult.achieved ? 'COMPLETE' : 'MISSED'}):{' '}
                </span>
                <span>{objResult.label}</span>
              </div>
              <div className="text-[#E8C14B] shrink-0">
                {objResult.achieved
                  ? `+${objResult.xpBonus} XP · +${objResult.coinBonus} CC`
                  : 'NEXT WEEK GOAL READY'}
                {objResult.promotedRole ? ` · PROMOTED: ${objResult.promotedRole.toUpperCase()}!` : ''}
              </div>
            </div>
          )}

          <WireBox title="BOX SCORE STATS" stageBg="#062B66">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {st.passAtt > 0 && (
                <>
                  <StatTile label="PASS" value={`${Math.round(st.passComp)}/${Math.round(st.passAtt)}`} />
                  <StatTile label="PASS YDS" value={String(Math.round(st.passYards))} />
                  <StatTile label="PASS TD" value={String(Math.round(st.passTD))} />
                  <StatTile label="INT" value={String(Math.round(st.interceptions))} />
                </>
              )}
              {st.rushAtt > 0 && (
                <>
                  <StatTile label="RUSH ATT" value={String(Math.round(st.rushAtt))} />
                  <StatTile label="RUSH YDS" value={String(Math.round(st.rushYards))} />
                  <StatTile label="RUSH TD" value={String(Math.round(st.rushTD))} />
                  <StatTile label="LONG" value={`${Math.round(st.longestPlay)} YD`} />
                </>
              )}
              {(st.receptions > 0 || st.targets > 0) && (
                <>
                  <StatTile
                    label="REC / TGT"
                    value={`${Math.round(st.receptions)}/${Math.round(Math.max(st.targets, st.receptions))}`}
                  />
                  <StatTile label="REC YDS" value={String(Math.round(st.recYards))} />
                  <StatTile label="REC TD" value={String(Math.round(st.recTD))} />
                  <StatTile label="LONG" value={`${Math.round(st.longestPlay)} YD`} />
                </>
              )}
              {st.blocks > 0 && (
                <>
                  <StatTile label="BLOCKS" value={String(Math.round(st.blocks))} />
                  <StatTile label="PANCAKES" value={String(Math.round(st.pancakes))} />
                </>
              )}
              {st.tackles > 0 && (
                <>
                  <StatTile label="TACKLES" value={String(Math.round(st.tackles))} />
                  <StatTile label="TFL" value={String(Math.round(st.tfl))} />
                  <StatTile label="SACKS" value={String(Math.round(st.sacks))} />
                  <StatTile label="DEF INT" value={String(Math.round(st.defInt))} />
                </>
              )}
              {(st.fgAtt > 0 || st.xpAtt > 0) && (
                <>
                  <StatTile label="FG" value={`${Math.round(st.fgMade)}/${Math.round(st.fgAtt)}`} />
                  <StatTile label="FG LONG" value={`${Math.round(st.fgLong)} YD`} />
                  {st.xpAtt > 0 && (
                    <StatTile label="PAT" value={`${Math.round(st.xpMade)}/${Math.round(st.xpAtt)}`} />
                  )}
                </>
              )}
              {(st.punts ?? 0) > 0 && (
                <>
                  <StatTile label="PUNTS" value={String(Math.round(st.punts ?? 0))} />
                  <StatTile label="PUNT YDS" value={String(Math.round(st.puntYards ?? 0))} />
                  <StatTile label="IN 20" value={String(Math.round(st.puntIn20 ?? 0))} />
                </>
              )}
              {(st.returnYards ?? 0) > 0 && (
                <StatTile label="RET YDS" value={String(Math.round(st.returnYards ?? 0))} />
              )}
              {st.passAtt === 0 &&
                st.rushAtt === 0 &&
                st.receptions === 0 &&
                st.blocks === 0 &&
                st.tackles === 0 &&
                st.fgAtt === 0 &&
                st.xpAtt === 0 &&
                (st.punts ?? 0) === 0 && (
                  <StatTile label="SNAPS" value="PLAYED" />
                )}
            </div>
          </WireBox>

          <WireBox title={`XP GAINED +${xpGained} · LVL ${save.player.level}`} stageBg="#062B66">
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex-1">
                <TrackBar value={xpBarVal} cap={10} max={10} fillHex="#4ADE80" heightClass="h-5" />
              </div>
              <span className="text-[9px] text-[#E8C14B] tabular-nums shrink-0">
                {Math.round(save.player.xp)}/{Math.round(save.player.xpToNext)} XP
              </span>
            </div>
          </WireBox>

          {save.player.skillPoints > 0 && onUpdateSave && (
            <WireBox
              title={`LEVEL UP · ${save.player.skillPoints} SKILL PT AVAILABLE`}
              stageBg="#062B66"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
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
                      <div key={attr} className="bg-[#041D48] border-2 border-white/50 p-2 flex items-center gap-2.5">
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between text-[7px] text-white">
                            <span>{lbl}</span>
                            <span className="text-[#E8C14B]">
                              {val}/{maxVal}
                            </span>
                          </div>
                          <TrackBar value={val} cap={maxVal} max={10} heightClass="h-3.5" />
                        </div>
                        <button
                          type="button"
                          disabled={save.player.skillPoints <= 0 || val >= maxVal}
                          onClick={() => handleUpgradeAttr(attr)}
                          className="rb-pixel-btn bg-[#16A34A] text-white px-2.5 py-1.5 text-[8px] disabled:opacity-35"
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-white/25">
            <div className="text-[9px] text-[#4ADE80]">
              {save.player.contract.role.toUpperCase()} · {save.player.starRating.toFixed(1)}★
            </div>
            <button
              type="button"
              onClick={() =>
                onFinishGame(
                  finalResult.myScore,
                  finalResult.oppScore,
                  finalResult.stats,
                  finalResult.gameRating,
                  true
                )
              }
              className="rb-pixel-btn bg-[#16A34A] text-white px-6 py-3 text-xs"
            >
              CONTINUE ▶
            </button>
          </div>
        </div>
      </div>
    );
  }

  const awayKit = lockedGame.isHome ? awayTeam.uniforms.away : awayTeam.uniforms[uniformChoice];
  const homeKit = lockedGame.isHome ? homeTeam.uniforms[uniformChoice] : homeTeam.uniforms.home;
  const networks = getNetworksForEra(save.era);

  return (
    <div
      className="min-h-screen w-full text-white flex flex-col justify-between p-4 sm:p-6 select-none overflow-x-hidden"
      style={{ backgroundColor: stageBg }}
    >
      {/* Top Header: WEEK X flanked by team logos */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-center gap-5 pt-1">
        <TeamLogo team={awayTeam} size="md" />
        <h1 className="text-lg sm:text-2xl text-white rb-shadow tracking-wider text-center">
          {lockedGame.isPlayoff
            ? lockedGame.playoffRoundName?.toUpperCase() || `WEEK ${lockedGame.week}`
            : `WEEK ${lockedGame.week}`}
        </h1>
        <TeamLogo team={homeTeam} size="md" />
      </div>

      {/* Main Center Stage */}
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-4 items-center my-auto py-3">
        {/* AWAY COLUMN */}
        <div className="md:col-span-4 flex flex-col items-center text-center">
          <div className="relative h-36 sm:h-44 w-full flex items-center justify-center">
            <div className="opacity-70 scale-125 pointer-events-none select-none -translate-x-7 -translate-y-2">
              <TeamLogo team={awayTeam} size="xl" />
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <RetroSprite
                name="spr_stand"
                frame={0}
                scale={6}
                fieldPalette={{ uniform: awayKit, skin: save.player.skinTone }}
                className="drop-shadow-[0_6px_0_rgba(0,0,0,0.65)]"
              />
              <div className="w-24 h-4 bg-[#041D48] border-2 border-black -mt-1" />
            </div>
          </div>

          <div className="text-[10px] text-white/90 uppercase mt-2">
            {awayRank?.hasGames && awayRank.rank <= 25 ? `#${awayRank.rank} ` : ''}
            {awayTeam.city}
          </div>
          <div className="text-base sm:text-xl text-white rb-shadow uppercase mt-1 tracking-tight">
            {awayTeam.mascot}
          </div>
          <div className="text-[9px] text-white mt-2 flex flex-wrap items-center justify-center gap-3 tabular-nums">
            <span>
              CNF {awayRecord.wins}-{awayRecord.losses}
            </span>
            <span>
              OVR {awayRecord.wins}-{awayRecord.losses}
            </span>
            {(save.era !== 'HIGH_SCHOOL' || showHsSpreads) && (
              <span className="text-[#E8C14B]">{awaySpread}</span>
            )}
          </div>
          <div className="mt-2.5 space-y-1.5 text-center">
            <div className="flex items-center justify-center gap-2">
              <span className="text-[8px] text-white/85">OFFENSE</span>
              <PixelStars rating={Math.max(0.5, Math.min(5, awayTeam.offense / 2))} color="#38BDF8" />
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-[8px] text-white/85">DEFENSE</span>
              <PixelStars rating={Math.max(0.5, Math.min(5, awayTeam.defense / 2))} color="#EF4444" />
            </div>
          </div>
        </div>

        {/* CENTER CONTROLS: UNIFORMS + BALL + DIFFICULTY + FIELD DESIGNER */}
        <div className="md:col-span-4 flex flex-col items-center gap-3">
          <WireBox title="UNIFORMS" stageBg={stageBg} className="w-full max-w-[270px]">
            <div className="grid grid-cols-3 gap-1.5 mt-1">
              {(['away', 'home', 'alt'] as const).map((kit) => {
                const kitColors = myTeam.uniforms[kit];
                const selected = uniformChoice === kit;
                return (
                  <button
                    key={kit}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setUniformChoice(kit);
                    }}
                    className={`py-2 px-1 border-2 flex flex-col items-center gap-1.5 cursor-pointer ${
                      selected
                        ? 'bg-[#062B66] border-[#E8C14B]'
                        : 'bg-[#041D48] border-white/60 hover:border-white'
                    }`}
                  >
                    <span className="text-[8px] text-white uppercase">{kit}</span>
                    <div className="flex h-2.5 w-10 border border-black">
                      <span className="flex-1" style={{ backgroundColor: kitColors.helmet }} />
                      <span className="flex-1" style={{ backgroundColor: kitColors.shirt }} />
                      <span className="flex-1" style={{ backgroundColor: kitColors.pants }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </WireBox>

          <WireBox title={`BALL #${ballIndex} · FIELD`} stageBg={stageBg} className="w-full max-w-[270px]">
            <div className="grid grid-cols-2 gap-2 mt-1">
              <button
                type="button"
                onClick={() => {
                  retroAudio.play('click');
                  setBallIndex((b) => (b % 8) + 1);
                }}
                className="rb-pixel-btn bg-[#062B66] py-2 flex flex-col items-center justify-center gap-1"
              >
                <span className="w-7 h-4 bg-[#92400E] border border-[#E8C14B]" />
                <span className="text-[8px] text-[#E8C14B]">BALL #{ballIndex}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFieldDesigner(true)}
                className="rb-pixel-btn bg-[#041D48] py-2 flex flex-col items-center justify-center gap-1"
              >
                <span className="text-[8px] text-[#E8C14B]">FIELD</span>
                <span className="text-[7px] text-white truncate max-w-[100px]">
                  {customField.atmosphere}
                </span>
              </button>
            </div>
          </WireBox>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <DifficultyFlag difficulty={save.difficulty.toUpperCase()} />
            <div className="border-2 border-white bg-[#062B66] px-2.5 py-1 text-[8px] text-[#E8C14B]">
              {save.player.position} #{save.player.jersey}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-1.5 text-[9px] text-white text-center tracking-wide">
            <ConferenceEmblem
              conference={homeTeam.conference}
              era={homeTeam.era}
              subdivision={homeTeam.subdivision}
              size={24}
            />
            <span>
              {lockedGame.isPlayoff
                ? 'POSTSEASON GAME'
                : isConferenceGame
                  ? `${myTeam.conference.toUpperCase()} GAME`
                  : 'NON-CONFERENCE GAME'}
            </span>
          </div>

          <WireBox title="COACH OBJECTIVE" stageBg={stageBg} className="w-full max-w-[270px]">
            {(() => {
              const goal =
                save.activeObjective ??
                generateCoachObjective({ era: save.era, week: lockedGame.week, player: save.player });
              return (
                <div className="text-center space-y-1 pt-0.5">
                  <div className="text-[8px] text-[#E8C14B] leading-snug">{goal.label}</div>
                  <div className="text-[7px] text-[#4ADE80]">
                    REWARD: +{goal.xpBonus} XP · +{goal.coinBonus} CC
                  </div>
                </div>
              );
            })()}
          </WireBox>
        </div>

        {/* HOME COLUMN */}
        <div className="md:col-span-4 flex flex-col items-center text-center">
          <div className="relative h-36 sm:h-44 w-full flex items-center justify-center">
            <div className="opacity-70 scale-125 pointer-events-none select-none translate-x-7 -translate-y-2">
              <TeamLogo team={homeTeam} size="xl" />
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <RetroSprite
                name="spr_stand"
                frame={0}
                scale={6}
                flipX
                fieldPalette={{ uniform: homeKit, skin: save.player.skinTone }}
                className="drop-shadow-[0_6px_0_rgba(0,0,0,0.65)]"
              />
              <div className="w-24 h-4 bg-[#041D48] border-2 border-black -mt-1" />
            </div>
          </div>

          <div className="text-[10px] text-white/90 uppercase mt-2">
            {homeRank?.hasGames && homeRank.rank <= 25 ? `#${homeRank.rank} ` : ''}
            {homeTeam.city}
          </div>
          <div className="text-base sm:text-xl text-white rb-shadow uppercase mt-1 tracking-tight">
            {homeTeam.mascot}
          </div>
          <div className="text-[9px] text-white mt-2 flex flex-wrap items-center justify-center gap-3 tabular-nums">
            <span>
              CNF {homeRecord.wins}-{homeRecord.losses}
            </span>
            <span>
              OVR {homeRecord.wins}-{homeRecord.losses}
            </span>
            {(save.era !== 'HIGH_SCHOOL' || showHsSpreads) && (
              <span className="text-[#E8C14B]">{homeSpread}</span>
            )}
          </div>
          <div className="mt-2.5 space-y-1.5 text-center">
            <div className="flex items-center justify-center gap-2">
              <span className="text-[8px] text-white/85">OFFENSE</span>
              <PixelStars rating={Math.max(0.5, Math.min(5, homeTeam.offense / 2))} color="#38BDF8" />
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-[8px] text-white/85">DEFENSE</span>
              <PixelStars rating={Math.max(0.5, Math.min(5, homeTeam.defense / 2))} color="#EF4444" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 pb-2 pt-3 border-t-2 border-white/25">
        <button
          type="button"
          onClick={onAbortMatch}
          className="rb-pixel-btn bg-[#062B66] text-white px-4 py-3 text-xs"
          aria-label="Back"
        >
          ◀
        </button>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <select
            value={preferredNetwork}
            onChange={(e) => setPreferredNetwork(e.target.value as BroadcastNetwork)}
            className="w-full sm:w-auto max-w-full min-w-0 truncate px-3 py-3 bg-[#062B66] border-2 border-white text-[9px] text-[#E8C14B] cursor-pointer"
          >
            {networks.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>

          {save.era === 'HIGH_SCHOOL' && (
            <button
              type="button"
              onClick={() => setShowHsSpreads((v) => !v)}
              className="rb-pixel-btn bg-[#062B66] text-white px-3 py-3 text-[8px]"
            >
              SPREADS: {showHsSpreads ? 'ON' : 'OFF'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowFieldDesigner(true)}
            className="rb-pixel-btn bg-[#062B66] text-white px-3 py-3 text-[9px]"
          >
            {weatherMeta.label}
          </button>

          <button
            type="button"
            onClick={handleQuickSim}
            className="rb-pixel-btn bg-[#062B66] text-white px-4 py-3 text-[10px]"
          >
            QUICK SIM ▶
          </button>

          <button
            type="button"
            onClick={handleLaunchPlay}
            className="rb-pixel-btn bg-[#16A34A] text-[#E8C14B] px-7 py-3 text-xs"
          >
            PLAY ▶
          </button>
        </div>
      </div>

      {showFieldDesigner && (
        <FieldDesignerModal
          homeTeam={homeTeam}
          initialConfig={customField}
          onSave={(cfg) => {
            setCustomField(cfg);
            saveFieldPreset(homeTeam.id, cfg);
          }}
          onClose={() => setShowFieldDesigner(false)}
        />
      )}
    </div>
  );
};

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#041D48] border-2 border-white/50 p-2.5 text-center">
      <div className="text-[7px] text-white/75">{label}</div>
      <div className="text-[11px] text-[#E8C14B] mt-1 tabular-nums">{value}</div>
    </div>
  );
}
