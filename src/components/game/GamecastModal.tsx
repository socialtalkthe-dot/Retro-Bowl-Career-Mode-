import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CommissionerChatterItem,
  CommissionerOnFieldRules,
  LeagueTeam,
  StatLine,
} from '../../types/career';
import { REAL_ROSTERS_BY_TEAM } from '../../data/realRosters';
import { TeamLogo } from '../shared/TeamLogo';
import { retroAudio } from '../../audio/retroAudio';

export type GamecastMode = 'COMMISSIONER' | 'COACH' | 'PLAYER';
export type CoachBias = 'BALANCED' | 'PASS' | 'RUN' | 'AGGRESSIVE' | 'BLITZ';

interface GamecastPlay {
  id: string;
  quarter: number;
  clockSec: number;
  poss: 'HOME' | 'AWAY';
  fromYd: number; // 0 = away endzone (left), 100 = home endzone (right)
  toYd: number;
  kind: 'PASS' | 'RUSH' | 'TD' | 'FG' | 'PUNT' | 'INT' | 'FUMBLE' | 'FLAG' | 'RETRY' | 'KICKOFF' | 'END';
  yards: number;
  text: string;
  scoringTeam?: 'HOME' | 'AWAY';
  ptsAdded?: number;
  downBefore: number;
  distBefore: number;
  isDefenseHighlight?: boolean;
}

interface GamecastModalProps {
  mode: GamecastMode;
  homeTeam: LeagueTeam;
  awayTeam: LeagueTeam;
  homeRatings?: { offense: number; defense: number };
  awayRatings?: { offense: number; defense: number };
  quarterMinutes?: number;
  weekLabel: string;
  onFieldRules?: CommissionerOnFieldRules;
  scoringBoostPct?: number;
  networkLabel?: string;
  chatterItems?: CommissionerChatterItem[];
  onClose: () => void;
  /** Called when the game finishes and user keeps/saves the final result */
  onSaveFinal: (awayScore: number, homeScore: number, stats: Partial<StatLine>, mvpLine: string) => void;
  /** Optional: jump straight into live Retro Bowl gameplay (Coach/Player/Commissioner watch) */
  onJumpIn?: (opts?: { openRef?: boolean; watchDefense?: boolean }) => void;
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

function pickPlayerName(team: LeagueTeam, pos: string, fallback: string): string {
  const roster = REAL_ROSTERS_BY_TEAM[team.id] ?? [];
  const exact = roster.find((p) => p.p === pos && p.f !== 'TBD');
  if (exact) return `${exact.f[0]}. ${exact.l}`;
  const any = roster.find((p) => p.f !== 'TBD');
  if (any) return `${any.f[0]}. ${any.l}`;
  return `${team.shortName} ${fallback}`;
}

function ordinalDown(d: number): string {
  if (d === 1) return '1ST';
  if (d === 2) return '2ND';
  if (d === 3) return '3RD';
  return '4TH';
}

export const GamecastModal: React.FC<GamecastModalProps> = ({
  mode,
  homeTeam,
  awayTeam,
  homeRatings,
  awayRatings,
  quarterMinutes = 2,
  weekLabel,
  onFieldRules,
  scoringBoostPct = 0,
  networkLabel = 'ESPN',
  chatterItems = [],
  onClose,
  onSaveFinal,
  onJumpIn,
}) => {
  const qLenSec = Math.max(90, Math.round(quarterMinutes * 60));
  const homeOff = homeRatings?.offense ?? homeTeam.offense ?? 6;
  const homeDef = homeRatings?.defense ?? homeTeam.defense ?? 6;
  const awayOff = awayRatings?.offense ?? awayTeam.offense ?? 6;
  const awayDef = awayRatings?.defense ?? awayTeam.defense ?? 6;

  const rosterNames = useMemo(
    () => ({
      HOME: {
        qb: pickPlayerName(homeTeam, 'QB', 'QB1'),
        rb: pickPlayerName(homeTeam, 'RB', 'RB1'),
        wr: pickPlayerName(homeTeam, 'WR', 'WR1'),
        def: pickPlayerName(homeTeam, 'LB', 'LB1'),
      },
      AWAY: {
        qb: pickPlayerName(awayTeam, 'QB', 'QB1'),
        rb: pickPlayerName(awayTeam, 'RB', 'RB1'),
        wr: pickPlayerName(awayTeam, 'WR', 'WR1'),
        def: pickPlayerName(awayTeam, 'LB', 'LB1'),
      },
    }),
    [homeTeam, awayTeam]
  );

  const forcedDown = onFieldRules?.forceDown;
  const forcedYtg = onFieldRules?.forceYardsToGo;
  const maxDownsRule = Math.max(1, Math.min(6, onFieldRules?.maxDowns ?? 4));
  const retryOnFail = Boolean(onFieldRules?.retryOnFail);
  const noTurnoversRule = Boolean(onFieldRules?.noTurnovers);
  const playStyleBan = onFieldRules?.playStyleBan ?? null;
  const noPunts = Boolean(onFieldRules?.noPunts);
  const noFieldGoals = Boolean(onFieldRules?.noFieldGoals);
  const startYard = onFieldRules?.redZoneStart
    ? 80
    : Math.max(5, Math.min(80, onFieldRules?.startingYardLine ?? 25));
  const tdPts = onFieldRules?.pointsPerTd ?? 6;
  const fgPts = onFieldRules?.pointsPerFg ?? 3;
  const mercyDiff = onFieldRules?.mercyRuleDiff;

  const initialBallFor = (poss: 'HOME' | 'AWAY') =>
    poss === 'AWAY' ? startYard : 100 - startYard;
  const initialFirstDownFor = (poss: 'HOME' | 'AWAY', ball: number, dist: number) =>
    poss === 'AWAY' ? Math.min(100, ball + dist) : Math.max(0, ball - dist);

  const initDown = forcedDown ?? 1;
  const initDist = forcedYtg ?? 10;
  const initBall = initialBallFor('AWAY');

  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [quarter, setQuarter] = useState(1);
  const [clockSec, setClockSec] = useState(qLenSec);
  const [poss, setPoss] = useState<'HOME' | 'AWAY'>('AWAY');
  const [down, setDown] = useState<number>(initDown);
  const [dist, setDist] = useState(initDist);
  const [ballYd, setBallYd] = useState(initBall); // 0 = away EZ (left), 100 = home EZ (right)
  const [firstDownYd, setFirstDownYd] = useState(initialFirstDownFor('AWAY', initBall, initDist));
  const [retryOriginYd, setRetryOriginYd] = useState(initBall);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [finished, setFinished] = useState(false);
  const [savedFinal, setSavedFinal] = useState(false);
  const [watchDefenseOnly, setWatchDefenseOnly] = useState(false);
  const [coachBias, setCoachBias] = useState<CoachBias>('BALANCED');
  const [activeFlagBanner, setActiveFlagBanner] = useState<string | null>(null);
  const [ejectedTeam, setEjectedTeam] = useState<'HOME' | 'AWAY' | null>(null);

  const [plays, setPlays] = useState<GamecastPlay[]>([
    {
      id: 'kick_0',
      quarter: 1,
      clockSec: qLenSec,
      poss: 'AWAY',
      fromYd: 35,
      toYd: initBall,
      kind: 'KICKOFF',
      yards: 0,
      text: `KICKOFF: ${homeTeam.shortName} boots it deep. ${awayTeam.shortName} starts at the ${startYard}-yard line.${forcedDown ? ` (${ordinalDown(forcedDown)} & ${forcedYtg ?? 10} RULE ACTIVE)` : ''}`,
      downBefore: initDown,
      distBefore: initDist,
    },
  ]);

  const [stats, setStats] = useState<{
    passYds: number;
    passTd: number;
    rushYds: number;
    rushTd: number;
    ints: number;
    tackles: number;
  }>({
    passYds: 0,
    passTd: 0,
    rushYds: 0,
    rushTd: 0,
    ints: 0,
    tackles: 0,
  });

  const lastPlay = plays[0];
  const stateRef = useRef({
    homeScore,
    awayScore,
    quarter,
    clockSec,
    poss,
    down,
    dist,
    ballYd,
    firstDownYd,
    retryOriginYd,
    finished,
    coachBias,
    ejectedTeam,
  });

  useEffect(() => {
    stateRef.current = {
      homeScore,
      awayScore,
      quarter,
      clockSec,
      poss,
      down,
      dist,
      ballYd,
      firstDownYd,
      retryOriginYd,
      finished,
      coachBias,
      ejectedTeam,
    };
  }, [
    homeScore,
    awayScore,
    quarter,
    clockSec,
    poss,
    down,
    dist,
    ballYd,
    firstDownYd,
    retryOriginYd,
    finished,
    coachBias,
    ejectedTeam,
  ]);

  const resetDriveFor = useCallback(
    (nextPoss: 'HOME' | 'AWAY', spotOverride?: number) => {
      const start =
        typeof spotOverride === 'number'
          ? Math.max(5, Math.min(95, Math.round(spotOverride)))
          : initialBallFor(nextPoss);
      const d = forcedDown ?? 1;
      const ytg = forcedYtg ?? 10;
      setPoss(nextPoss);
      setDown(d);
      setDist(ytg);
      setBallYd(start);
      setRetryOriginYd(start);
      setFirstDownYd(initialFirstDownFor(nextPoss, start, ytg));
      return { start, d, ytg };
    },
    [forcedDown, forcedYtg, startYard]
  );

  const stepPlay = useCallback(
    (silent = false) => {
      const st = stateRef.current;
      if (st.finished) return;

      const curPoss = st.poss;
      const oppPoss: 'HOME' | 'AWAY' = curPoss === 'HOME' ? 'AWAY' : 'HOME';
      const offTeam = curPoss === 'HOME' ? homeTeam : awayTeam;
      const defTeam = curPoss === 'HOME' ? awayTeam : homeTeam;
      const offNames = rosterNames[curPoss];
      const defNames = rosterNames[oppPoss];
      const dir = curPoss === 'AWAY' ? 1 : -1;
      const ydsToGoal = curPoss === 'AWAY' ? 100 - st.ballYd : st.ballYd;

      // Clock tick (scaled to quarter length so 2-3 min quarters fit multiple brisk drives)
      const baseRunoffMin = qLenSec <= 180 ? Math.max(4, Math.round(qLenSec * 0.025)) : Math.max(8, Math.round(qLenSec * 0.02));
      const baseRunoffSpread = qLenSec <= 180 ? 5 : 10;
      const clockBurn = Math.max(3, Math.min(28, baseRunoffMin + Math.floor(Math.random() * baseRunoffSpread)));
      let nextClock = st.clockSec - clockBurn;
      let nextQuarter = st.quarter;

      if (nextClock <= 0) {
        if (st.quarter < 4) {
          nextQuarter = st.quarter + 1;
          nextClock = qLenSec;
          if (st.quarter === 2) {
            const nxt = resetDriveFor('HOME');
            setQuarter(nextQuarter);
            setClockSec(nextClock);
            setPlays((prev) => [
              {
                id: `half_${Date.now()}_${Math.random()}`,
                quarter: nextQuarter,
                clockSec: nextClock,
                poss: 'HOME',
                fromYd: 50,
                toYd: nxt.start,
                kind: 'KICKOFF',
                yards: 0,
                text: `HALFTIME OVER — Q3 KICKOFF: ${homeTeam.shortName} receives at the ${startYard}.`,
                downBefore: nxt.d,
                distBefore: nxt.ytg,
              },
              ...prev.slice(0, 45),
            ]);
            return;
          }
        } else if (st.homeScore === st.awayScore && st.quarter === 4) {
          nextQuarter = 5;
          nextClock = Math.round(qLenSec * 0.75);
        } else {
          setClockSec(0);
          setFinished(true);
          setIsPlaying(false);
          if (!silent) retroAudio.play('success');
          setPlays((prev) => [
            {
              id: `end_${Date.now()}`,
              quarter: st.quarter,
              clockSec: 0,
              poss: curPoss,
              fromYd: st.ballYd,
              toYd: st.ballYd,
              kind: 'END',
              yards: 0,
              text: `FINAL — ${awayTeam.shortName} ${st.awayScore}, ${homeTeam.shortName} ${st.homeScore}.`,
              downBefore: st.down,
              distBefore: st.dist,
            },
            ...prev.slice(0, 45),
          ]);
          return;
        }
      }

      // Mercy rule check
      if (mercyDiff && mercyDiff >= 7 && Math.abs(st.homeScore - st.awayScore) >= mercyDiff) {
        setFinished(true);
        setIsPlaying(false);
        if (!silent) retroAudio.play('success');
        setPlays((prev) => [
          {
            id: `mercy_${Date.now()}`,
            quarter: st.quarter,
            clockSec: Math.max(0, nextClock),
            poss: curPoss,
            fromYd: st.ballYd,
            toYd: st.ballYd,
            kind: 'END',
            yards: 0,
            text: `MERCY RULE (${mercyDiff}+ PT LEAD) — FINAL: ${awayTeam.shortName} ${st.awayScore}, ${homeTeam.shortName} ${st.homeScore}.`,
            downBefore: st.down,
            distBefore: st.dist,
          },
          ...prev.slice(0, 45),
        ]);
        return;
      }

      setQuarter(nextQuarter);
      setClockSec(Math.max(0, nextClock));

      // Handle 4th / max-down punt or FG if allowed (close dead zone & avoid endless 4th-down tries)
      const isFourth = st.down >= maxDownsRule;
      if (isFourth && !retryOnFail && !forcedDown) {
        if (!noFieldGoals && ydsToGoal <= 45 && (st.dist >= 2 || Math.random() < 0.72) && Math.random() < 0.92) {
          const good = Math.random() < 0.8 - ydsToGoal * 0.005;
          if (good) {
            const nxt = resetDriveFor(oppPoss);
            if (curPoss === 'HOME') setHomeScore((s) => s + fgPts);
            else setAwayScore((s) => s + fgPts);
            if (!silent) retroAudio.play('audience_fg');
            setPlays((prev) => [
              {
                id: `fg_${Date.now()}_${Math.random()}`,
                quarter: nextQuarter,
                clockSec: nextClock,
                poss: curPoss,
                fromYd: st.ballYd,
                toYd: curPoss === 'AWAY' ? 100 : 0,
                kind: 'FG',
                yards: ydsToGoal + 17,
                text: `${offTeam.shortName} drills a ${ydsToGoal + 17}-yd FIELD GOAL! (+${fgPts})`,
                scoringTeam: curPoss,
                ptsAdded: fgPts,
                downBefore: st.down,
                distBefore: st.dist,
              },
              ...prev.slice(0, 45),
            ]);
            // reset ball handled by resetDriveFor
            void nxt;
            return;
          }
          const nxt = resetDriveFor(oppPoss);
          setPlays((prev) => [
            {
              id: `fgm_${Date.now()}_${Math.random()}`,
              quarter: nextQuarter,
              clockSec: nextClock,
              poss: curPoss,
              fromYd: st.ballYd,
              toYd: nxt.start,
              kind: 'PUNT',
              yards: 0,
              text: `${offTeam.shortName} misses a ${ydsToGoal + 17}-yd FG wide right! ${defTeam.shortName} takes over.`,
              downBefore: st.down,
              distBefore: st.dist,
              isDefenseHighlight: true,
            },
            ...prev.slice(0, 45),
          ]);
          return;
        }
        if (!noPunts && ydsToGoal > 45 && (st.dist >= 3 || Math.random() < 0.65) && Math.random() < 0.92) {
          const puntLen = 36 + Math.floor(Math.random() * 18);
          const landed = Math.max(10, Math.min(90, st.ballYd + dir * puntLen));
          setPoss(oppPoss);
          setDown(forcedDown ?? 1);
          setDist(forcedYtg ?? 10);
          setBallYd(landed);
          setRetryOriginYd(landed);
          setFirstDownYd(initialFirstDownFor(oppPoss, landed, forcedYtg ?? 10));
          setPlays((prev) => [
            {
              id: `punt_${Date.now()}_${Math.random()}`,
              quarter: nextQuarter,
              clockSec: nextClock,
              poss: curPoss,
              fromYd: st.ballYd,
              toYd: landed,
              kind: 'PUNT',
              yards: puntLen,
              text: `${offTeam.shortName} punts ${puntLen} yds to the ${landed <= 50 ? landed : 100 - landed}.`,
              downBefore: st.down,
              distBefore: st.dist,
            },
            ...prev.slice(0, 45),
          ]);
          return;
        }
      }

      // Compute offensive edge (ratings + scoring boost + coach bias + ejection penalty + decree shift)
      const offRating =
        (curPoss === 'HOME' ? homeOff : awayOff) -
        (st.ejectedTeam === curPoss ? 1.5 : 0) +
        (onFieldRules?.offenseDelta ?? 0);
      const defRating =
        (curPoss === 'HOME' ? awayDef : homeDef) -
        (st.ejectedTeam === oppPoss ? 1.5 : 0) +
        (onFieldRules?.defenseDelta ?? 0);
      const boostFactor = 1 + scoringBoostPct / 100;
      const isUserTeamOffense = mode !== 'COMMISSIONER' && curPoss === 'HOME';
      const isUserTeamDefense = mode !== 'COMMISSIONER' && curPoss === 'AWAY';

      let passProb = playStyleBan === 'NO_PASS' ? 0 : playStyleBan === 'NO_RUSH' ? 1 : 0.56;
      let yardBonus = (offRating - defRating) * 0.9;
      let turnoverProb = noTurnoversRule ? 0 : 0.045;
      if (isUserTeamOffense && !playStyleBan) {
        if (st.coachBias === 'PASS') passProb = 0.8;
        if (st.coachBias === 'RUN') passProb = 0.25;
        if (st.coachBias === 'AGGRESSIVE') {
          passProb = 0.72;
          yardBonus += 2.2;
          turnoverProb += noTurnoversRule ? 0 : 0.03;
        }
      }
      if (isUserTeamDefense && st.coachBias === 'BLITZ') {
        yardBonus -= 2.2;
        turnoverProb += noTurnoversRule ? 0 : 0.035;
      }

      // Turnover roll
      if (Math.random() < turnoverProb) {
        const isInt = Math.random() < 0.65;
        if (retryOnFail) {
          setBallYd(st.retryOriginYd);
          setDown(forcedDown ?? 4);
          setDist(forcedYtg ?? 6);
          setFirstDownYd(initialFirstDownFor(curPoss, st.retryOriginYd, forcedYtg ?? 6));
          setPlays((prev) => [
            {
              id: `rto_${Date.now()}_${Math.random()}`,
              quarter: nextQuarter,
              clockSec: nextClock,
              poss: curPoss,
              fromYd: st.ballYd,
              toYd: st.retryOriginYd,
              kind: 'RETRY',
              yards: 0,
              text: `${isInt ? 'INT' : 'FUMBLE'} by ${defNames.def} — RETRY RULE ACTIVE! ${offTeam.shortName} restarts ${ordinalDown(forcedDown ?? 4)} & ${forcedYtg ?? 6}.`,
              downBefore: st.down,
              distBefore: st.dist,
              isDefenseHighlight: true,
            },
            ...prev.slice(0, 45),
          ]);
          return;
        }
        const nxt = resetDriveFor(oppPoss);
        if (curPoss === 'HOME') setStats((s) => ({ ...s, ints: s.ints + (isInt ? 1 : 0) }));
        if (curPoss === 'AWAY') setStats((s) => ({ ...s, tackles: s.tackles + 1 }));
        setPlays((prev) => [
          {
            id: `to_${Date.now()}_${Math.random()}`,
            quarter: nextQuarter,
            clockSec: nextClock,
            poss: curPoss,
            fromYd: st.ballYd,
            toYd: nxt.start,
            kind: isInt ? 'INT' : 'FUMBLE',
            yards: 0,
            text: isInt
              ? `INTERCEPTED! ${defNames.def} picks off ${offNames.qb} — ${defTeam.shortName} ball!`
              : `FUMBLE! ${defNames.def} recovers loose ball for ${defTeam.shortName}!`,
            downBefore: st.down,
            distBefore: st.dist,
            isDefenseHighlight: true,
          },
          ...prev.slice(0, 45),
        ]);
        return;
      }

      const isPass = Math.random() < passProb;
      let rawGain = isPass
        ? Math.random() < 0.34
          ? 0
          : Math.round((Math.random() * 18 + 3 + yardBonus) * boostFactor)
        : Math.round((Math.random() * 10 - 1 + yardBonus * 0.6) * boostFactor);
      if (isPass && rawGain > 0 && Math.random() < 0.08) rawGain += 18 + Math.floor(Math.random() * 16);
      const gain = Math.max(-6, Math.min(ydsToGoal, rawGain));
      const nextYd = Math.max(0, Math.min(100, st.ballYd + dir * gain));

      // Refund clock runoff slightly on incomplete passes (stopped clock)
      if (isPass && gain === 0 && nextClock > 0) {
        const incBurn = Math.min(clockBurn, qLenSec <= 180 ? 3 : 5);
        nextClock = Math.min(qLenSec, st.clockSec - incBurn);
        setClockSec(Math.max(0, nextClock));
      }

      if (curPoss === 'HOME') {
        setStats((s) => ({
          ...s,
          passYds: isPass && gain > 0 ? s.passYds + gain : s.passYds,
          rushYds: !isPass && gain > 0 ? s.rushYds + gain : s.rushYds,
        }));
      } else {
        setStats((s) => ({ ...s, tackles: s.tackles + (gain <= 5 ? 1 : 0) }));
      }

      // Touchdown!
      if ((curPoss === 'AWAY' && nextYd >= 100) || (curPoss === 'HOME' && nextYd <= 0)) {
        const xpGood = onFieldRules?.alwaysGoForTwo
          ? Math.random() < 0.48
          : Math.random() < 0.9;
        const pts = tdPts + (onFieldRules?.alwaysGoForTwo ? (xpGood ? 2 : 0) : xpGood ? 1 : 0);
        if (curPoss === 'HOME') {
          setHomeScore((s) => s + pts);
          setStats((s) => ({
            ...s,
            passTd: isPass ? s.passTd + 1 : s.passTd,
            rushTd: !isPass ? s.rushTd + 1 : s.rushTd,
          }));
        } else {
          setAwayScore((s) => s + pts);
        }
        if (!silent) retroAudio.play('audience_fg');
        resetDriveFor(oppPoss);
        setPlays((prev) => [
          {
            id: `td_${Date.now()}_${Math.random()}`,
            quarter: nextQuarter,
            clockSec: nextClock,
            poss: curPoss,
            fromYd: st.ballYd,
            toYd: curPoss === 'AWAY' ? 100 : 0,
            kind: 'TD',
            yards: gain,
            text: `TOUCHDOWN ${offTeam.shortName}! ${isPass ? `${offNames.qb} hits ${offNames.wr}` : `${offNames.rb} bursts in`} for ${gain} yds! (+${pts})`,
            scoringTeam: curPoss,
            ptsAdded: pts,
            downBefore: st.down,
            distBefore: st.dist,
          },
          ...prev.slice(0, 45),
        ]);
        return;
      }

      // Check first-down conversion
      const converted =
        curPoss === 'AWAY' ? nextYd >= st.firstDownYd : nextYd <= st.firstDownYd;

      if (converted) {
        const nextD = forcedDown ?? 1;
        const nextYtg = forcedYtg ?? 10;
        setBallYd(nextYd);
        setRetryOriginYd(nextYd);
        setDown(nextD);
        setDist(nextYtg);
        setFirstDownYd(initialFirstDownFor(curPoss, nextYd, nextYtg));
        setPlays((prev) => [
          {
            id: `fd_${Date.now()}_${Math.random()}`,
            quarter: nextQuarter,
            clockSec: nextClock,
            poss: curPoss,
            fromYd: st.ballYd,
            toYd: nextYd,
            kind: isPass ? 'PASS' : 'RUSH',
            yards: gain,
            text: `${isPass ? `${offNames.qb} → ${offNames.wr}` : `${offNames.rb} rush`} for ${gain} yds — FIRST DOWN!${forcedDown ? ` (RESET TO ${ordinalDown(nextD)} & ${nextYtg})` : ''}`,
            downBefore: st.down,
            distBefore: st.dist,
          },
          ...prev.slice(0, 45),
        ]);
        return;
      }

      // Not converted
      if (st.down >= maxDownsRule || forcedDown === 4) {
        if (retryOnFail) {
          const resetD = forcedDown ?? 4;
          const resetYtg = forcedYtg ?? 6;
          setBallYd(st.retryOriginYd);
          setDown(resetD);
          setDist(resetYtg);
          setFirstDownYd(initialFirstDownFor(curPoss, st.retryOriginYd, resetYtg));
          setPlays((prev) => [
            {
              id: `rtry_${Date.now()}_${Math.random()}`,
              quarter: nextQuarter,
              clockSec: nextClock,
              poss: curPoss,
              fromYd: st.ballYd,
              toYd: st.retryOriginYd,
              kind: 'RETRY',
              yards: gain,
              text: `${isPass ? (gain === 0 ? `${offNames.qb} incomplete` : `${offNames.qb} short (+${gain})`) : `${offNames.rb} stopped (${gain >= 0 ? `+${gain}` : gain})`} — SHORT! RETRY ${ordinalDown(resetD)} & ${resetYtg}.`,
              downBefore: st.down,
              distBefore: st.dist,
              isDefenseHighlight: true,
            },
            ...prev.slice(0, 45),
          ]);
          return;
        }
        // Turnover on downs — opposing team takes over at the spot
        const nxt = resetDriveFor(oppPoss, nextYd);
        setPlays((prev) => [
          {
            id: `tod_${Date.now()}_${Math.random()}`,
            quarter: nextQuarter,
            clockSec: nextClock,
            poss: curPoss,
            fromYd: st.ballYd,
            toYd: nxt.start,
            kind: 'INT',
            yards: gain,
            text: `TURNOVER ON DOWNS! ${defNames.def} stops ${offTeam.shortName} short (${gain >= 0 ? `+${gain}` : gain} yds). ${defTeam.shortName} takes over!`,
            downBefore: st.down,
            distBefore: st.dist,
            isDefenseHighlight: true,
          },
          ...prev.slice(0, 45),
        ]);
        return;
      }

      // Advance down normally (or keep forcedDown)
      const nextD = forcedDown ?? st.down + 1;
      const nextYtg = forcedYtg ?? Math.max(1, st.dist - gain);
      setBallYd(nextYd);
      setDown(nextD);
      setDist(nextYtg);
      setPlays((prev) => [
        {
          id: `pl_${Date.now()}_${Math.random()}`,
          quarter: nextQuarter,
          clockSec: nextClock,
          poss: curPoss,
          fromYd: st.ballYd,
          toYd: nextYd,
          kind: isPass ? 'PASS' : 'RUSH',
          yards: gain,
          text: isPass
            ? gain === 0
              ? `${offNames.qb} incomplete pass defended by ${defNames.def}.`
              : `${offNames.qb} completes to ${offNames.wr} for ${gain} yds.`
            : `${offNames.rb} rushes for ${gain >= 0 ? `+${gain}` : gain} yds (tkl ${defNames.def}).`,
          downBefore: st.down,
          distBefore: st.dist,
          isDefenseHighlight: gain <= 2,
        },
        ...prev.slice(0, 45),
      ]);
    },
    [
      awayDef,
      awayOff,
      awayTeam,
      fgPts,
      forcedDown,
      forcedYtg,
      homeDef,
      homeOff,
      homeTeam,
      mercyDiff,
      mode,
      noFieldGoals,
      noPunts,
      onFieldRules?.alwaysGoForTwo,
      qLenSec,
      resetDriveFor,
      retryOnFail,
      rosterNames,
      scoringBoostPct,
      startYard,
      tdPts,
    ]
  );

  // Auto-tick loop when playing
  useEffect(() => {
    if (!isPlaying || finished) return;
    const ms = speed === 4 ? 220 : speed === 2 ? 500 : 950;
    const id = window.setInterval(() => stepPlay(false), ms);
    return () => window.clearInterval(id);
  }, [isPlaying, finished, speed, stepPlay]);

  const handleSkipToEnd = () => {
    retroAudio.play('click');
    setIsPlaying(false);
    let safety = 0;
    let curAway = stateRef.current.awayScore;
    let curHome = stateRef.current.homeScore;
    let q = stateRef.current.quarter;
    while (safety < 260 && !stateRef.current.finished) {
      stepPlay(true);
      safety++;
      if (stateRef.current.quarter > 5) break;
      q = stateRef.current.quarter;
      curAway = stateRef.current.awayScore;
      curHome = stateRef.current.homeScore;
      void q;
      void curAway;
      void curHome;
    }
    if (!stateRef.current.finished) {
      setFinished(true);
      setClockSec(0);
    }
  };

  const applyRefCall = (call: 'HOLDING' | 'FALSE_START' | 'PI' | 'FIRST_DOWN' | 'REDO' | 'EJECT') => {
    if (finished) return;
    retroAudio.play('error');
    const dir = poss === 'AWAY' ? 1 : -1;
    let label = '';
    if (call === 'HOLDING') {
      const nxt = Math.max(2, Math.min(98, ballYd - dir * 10));
      setBallYd(nxt);
      setDist((d) => d + 10);
      label = `FLAG: HOLDING ON ${poss === 'HOME' ? homeTeam.shortName : awayTeam.shortName} (-10 YDS)`;
    } else if (call === 'FALSE_START') {
      const nxt = Math.max(2, Math.min(98, ballYd - dir * 5));
      setBallYd(nxt);
      setDist((d) => d + 5);
      label = `FLAG: FALSE START (-5 YDS)`;
    } else if (call === 'PI') {
      const nxt = Math.max(2, Math.min(98, ballYd + dir * 15));
      setBallYd(nxt);
      setDown(forcedDown ?? 1);
      setDist(forcedYtg ?? 10);
      setFirstDownYd(initialFirstDownFor(poss, nxt, forcedYtg ?? 10));
      label = `FLAG: PASS INTERFERENCE (+15 YDS · AUTO 1ST)`;
    } else if (call === 'FIRST_DOWN') {
      setDown(forcedDown ?? 1);
      setDist(forcedYtg ?? 10);
      setFirstDownYd(initialFirstDownFor(poss, ballYd, forcedYtg ?? 10));
      label = `REF RULING: AUTOMATIC FIRST DOWN`;
    } else if (call === 'REDO') {
      setBallYd(retryOriginYd);
      setDown(forcedDown ?? down);
      setDist(forcedYtg ?? dist);
      label = `REF RULING: REDO ${ordinalDown(forcedDown ?? down)} DOWN`;
    } else if (call === 'EJECT') {
      setEjectedTeam(poss);
      label = `FLAG: EJECTION! ${poss === 'HOME' ? homeTeam.shortName : awayTeam.shortName} LOSES STAR (-1.5 OVR)`;
    }
    setActiveFlagBanner(label);
    setPlays((prev) => [
      {
        id: `ref_${Date.now()}`,
        quarter,
        clockSec,
        poss,
        fromYd: ballYd,
        toYd: ballYd,
        kind: 'FLAG',
        yards: 0,
        text: label,
        downBefore: down,
        distBefore: dist,
      },
      ...prev.slice(0, 45),
    ]);
    window.setTimeout(() => setActiveFlagBanner(null), 2600);
  };

  const handleSaveAndKeep = () => {
    retroAudio.play('success');
    setSavedFinal(true);
    const mvpLine =
      homeScore >= awayScore
        ? `${rosterNames.HOME.qb} · ${stats.passYds}P/${stats.rushYds}R YDS`
        : `${rosterNames.AWAY.qb} · ${awayTeam.shortName} WIN`;
    onSaveFinal(
      awayScore,
      homeScore,
      {
        passYards: stats.passYds,
        passTD: stats.passTd,
        rushYards: stats.rushYds,
        rushTD: stats.rushTd,
        interceptions: stats.ints,
        tackles: stats.tackles,
      },
      mvpLine
    );
  };

  const fromPct = lastPlay ? Math.max(2, Math.min(98, lastPlay.fromYd)) : ballYd;
  const toPct = Math.max(2, Math.min(98, ballYd));
  const segLeft = Math.min(fromPct, toPct);
  const segWidth = Math.max(1.5, Math.abs(toPct - fromPct));
  const isDefenseAlert = watchDefenseOnly && poss === 'AWAY';

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-2 sm:p-4 select-none">
      <div className="w-full max-w-4xl max-h-[94vh] bg-[#161026] border-4 border-[#E8C14B] shadow-[0_12px_0_#000] flex flex-col overflow-hidden">
        {/* Top Broadcast Scoreboard */}
        <div className="bg-[#0B0914] border-b-2 border-[#E8C14B] px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="bg-[#C82323] text-white text-[7px] px-2 py-0.5 tracking-wider shrink-0">
              {finished ? 'FINAL' : `${networkLabel} CAST`}
            </span>
            <span className="text-[7px] sm:text-[8px] text-[#38BDF8] truncate">
              {weekLabel} · {mode === 'COMMISSIONER' ? 'MONITOR & REF' : mode === 'COACH' ? 'COACH CAST' : 'PLAYER CAST'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onJumpIn && !finished && (
              <button
                type="button"
                onClick={() => onJumpIn({ openRef: false, watchDefense: watchDefenseOnly })}
                className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1 text-[7px]"
              >
                {mode === 'COMMISSIONER' ? 'WATCH LIVE ▶' : 'JUMP IN ▶'}
              </button>
            )}
            {onJumpIn && mode === 'COMMISSIONER' && !finished && (
              <button
                type="button"
                onClick={() => onJumpIn({ openRef: true })}
                className="rb-pixel-btn bg-[#E8C14B] text-[#0B1E46] px-2.5 py-1 text-[7px] rb-no-text-shadow"
              >
                REF LIVE ▶
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rb-pixel-btn bg-[#4A325A] text-white px-2.5 py-1 text-[7px]"
            >
              CLOSE
            </button>
          </div>
        </div>

        {/* Live Matchup Score Strip */}
        <div className="bg-[#1F1533] border-b-2 border-white/25 px-3 sm:px-5 py-3 grid grid-cols-3 items-center gap-2 shrink-0">
          <div className={`flex items-center gap-2 ${poss === 'AWAY' ? 'opacity-100' : 'opacity-75'}`}>
            <TeamLogo team={awayTeam} size="sm" />
            <div className="min-w-0">
              <div className="text-[9px] sm:text-[11px] text-white truncate flex items-center gap-1">
                {awayTeam.shortName}
                {poss === 'AWAY' && !finished && <span className="text-[#E8C14B]">●</span>}
              </div>
              <div className="text-[6px] text-white/60">OFF {awayOff} / DEF {awayDef}</div>
            </div>
            <div className="ml-auto text-lg sm:text-2xl text-[#E8C14B] tabular-nums rb-shadow">
              {awayScore}
            </div>
          </div>

          <div className="text-center">
            <div className="text-[10px] sm:text-xs text-[#4ADE80] tabular-nums">
              {finished ? 'FINAL' : `${quarter > 4 ? 'OT' : `Q${quarter}`} · ${fmtClock(clockSec)}`}
            </div>
            <div className="text-[7px] sm:text-[8px] text-white mt-0.5">
              {finished
                ? 'LOCKED SCORE'
                : `${ordinalDown(down)} & ${dist} · ${poss === 'AWAY' ? awayTeam.shortName : homeTeam.shortName}`}
            </div>
            {forcedDown && (
              <div className="text-[6px] text-[#E8C14B] mt-0.5">
                RULE: {ordinalDown(forcedDown)} &amp; {forcedYtg ?? 10}
                {retryOnFail ? ' · RETRY' : ''}
              </div>
            )}
          </div>

          <div className={`flex items-center justify-end gap-2 ${poss === 'HOME' ? 'opacity-100' : 'opacity-75'}`}>
            <div className="mr-auto text-lg sm:text-2xl text-[#E8C14B] tabular-nums rb-shadow">
              {homeScore}
            </div>
            <div className="text-right min-w-0">
              <div className="text-[9px] sm:text-[11px] text-white truncate flex items-center justify-end gap-1">
                {poss === 'HOME' && !finished && <span className="text-[#E8C14B]">●</span>}
                {homeTeam.shortName}
              </div>
              <div className="text-[6px] text-white/60">OFF {homeOff} / DEF {homeDef}</div>
            </div>
            <TeamLogo team={homeTeam} size="sm" />
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* Animated Football Field */}
          <div className={`relative border-4 ${isDefenseAlert ? 'border-[#38BDF8]' : 'border-white'} bg-[#1F6A34] rounded-sm overflow-hidden shadow-[0_6px_0_#000]`}>
            {activeFlagBanner && (
              <div className="absolute inset-x-0 top-1 z-30 flex justify-center px-2">
                <div className="bg-[#E8C14B] text-black border-2 border-black px-3 py-1 text-[7px] sm:text-[8px] font-bold shadow-[2px_2px_0_#000]">
                  {activeFlagBanner}
                </div>
              </div>
            )}

            <div className="relative h-28 sm:h-36 flex items-stretch">
              {/* Away Endzone (Left) */}
              <div
                className="w-[10%] border-r-2 border-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: awayTeam.uniforms?.home?.shirt || '#1E3A8A' }}
              >
                <span className="text-[7px] sm:text-[9px] text-white -rotate-90 font-bold tracking-widest opacity-95">
                  {awayTeam.shortName}
                </span>
              </div>

              {/* 100-yd Playable Field */}
              <div className="relative flex-1 bg-[repeating-linear-gradient(90deg,#1F6A34_0%,#1F6A34_10%,#257A3D_10%,#257A3D_20%)]">
                {/* Yard lines */}
                {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((yd) => (
                  <div
                    key={yd}
                    className="absolute inset-y-0 border-l border-white/55 flex flex-col justify-between py-1 pointer-events-none"
                    style={{ left: `${yd}%` }}
                  >
                    <span className="text-[6px] sm:text-[7px] text-white/80 -translate-x-1/2">
                      {yd <= 50 ? yd : 100 - yd}
                    </span>
                    <span className="text-[6px] sm:text-[7px] text-white/80 -translate-x-1/2">
                      {yd <= 50 ? yd : 100 - yd}
                    </span>
                  </div>
                ))}

                {/* Line of Scrimmage (Blue) */}
                <div
                  className="absolute inset-y-0 w-[3px] bg-[#38BDF8] z-10 transition-all duration-300"
                  style={{ left: `${toPct}%` }}
                />

                {/* First Down Line (Yellow) */}
                {!finished && (
                  <div
                    className="absolute inset-y-0 w-[3px] bg-[#FACC15] z-10 transition-all duration-300"
                    style={{ left: `${Math.max(0, Math.min(100, firstDownYd))}%` }}
                  />
                )}

                {/* Play Movement Bar */}
                {lastPlay && lastPlay.kind !== 'END' && (
                  <div
                    className={`absolute top-1/2 -translate-y-1/2 h-2.5 z-10 transition-all duration-300 ${
                      lastPlay.kind === 'TD'
                        ? 'bg-[#4ADE80]'
                        : lastPlay.kind === 'FLAG'
                          ? 'bg-[#E8C14B]'
                          : lastPlay.kind === 'INT' || lastPlay.kind === 'FUMBLE' || lastPlay.kind === 'RETRY'
                            ? 'bg-red-500'
                            : 'bg-white/85'
                    }`}
                    style={{
                      left: `${segLeft}%`,
                      width: `${segWidth}%`,
                    }}
                  />
                )}

                {/* Animated Football Icon */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 transition-all duration-300 flex flex-col items-center"
                  style={{ left: `${toPct}%` }}
                >
                  <div
                    className={`w-5 h-3.5 rounded-full border-2 border-white shadow-[0_2px_0_#000] ${
                      lastPlay?.kind === 'TD'
                        ? 'bg-[#4ADE80] scale-125'
                        : lastPlay?.kind === 'FLAG'
                          ? 'bg-[#E8C14B]'
                          : 'bg-[#7C3F19]'
                    }`}
                  />
                  {!finished && (
                    <span className="mt-1 px-1 bg-black/75 text-[#E8C14B] text-[6px] whitespace-nowrap">
                      {poss === 'AWAY' ? `${awayTeam.shortName} ▶` : `◀ ${homeTeam.shortName}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Home Endzone (Right) */}
              <div
                className="w-[10%] border-l-2 border-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: homeTeam.uniforms?.home?.shirt || '#991B1B' }}
              >
                <span className="text-[7px] sm:text-[9px] text-white rotate-90 font-bold tracking-widest opacity-95">
                  {homeTeam.shortName}
                </span>
              </div>
            </div>

            {/* Latest Play Banner under Field */}
            <div className="bg-[#0B0914] border-t-2 border-white/30 px-3 py-2 flex items-center justify-between gap-2 text-[8px]">
              <span className={lastPlay?.kind === 'TD' ? 'text-[#4ADE80]' : lastPlay?.kind === 'FLAG' ? 'text-[#E8C14B]' : 'text-white'}>
                {lastPlay?.text}
              </span>
              {watchDefenseOnly && (
                <span className="text-[#38BDF8] text-[6px] shrink-0 border border-[#38BDF8] px-1.5 py-0.5">
                  DEF WATCH
                </span>
              )}
            </div>
          </div>

          {/* Sim Speed & Play Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#23173A] border-2 border-white/35 p-2.5">
            {!finished ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setIsPlaying((p) => !p);
                  }}
                  className={`rb-pixel-btn px-3 py-1.5 text-[7px] ${
                    isPlaying ? 'bg-[#E8C14B] text-[#0B1E46] rb-no-text-shadow' : 'bg-[#39B44A] text-white'
                  }`}
                >
                  {isPlaying ? 'PAUSE ❚❚' : 'RESUME ▶'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    stepPlay(false);
                  }}
                  className="rb-pixel-btn bg-[#2855FF] text-white px-2.5 py-1.5 text-[7px]"
                >
                  NEXT PLAY ▸
                </button>
                {([1, 2, 4] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`rb-pixel-btn px-2 py-1.5 text-[7px] ${
                      speed === sp ? 'bg-[#38BDF8] text-black rb-no-text-shadow' : 'bg-[#170F26] text-white'
                    }`}
                  >
                    {sp}X
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleSkipToEnd}
                  className="rb-pixel-btn bg-[#7C3AED] text-white px-2.5 py-1.5 text-[7px]"
                >
                  SKIP TO FINAL ▸▸
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                <div className="text-[9px] text-[#4ADE80]">
                  FINAL: {awayTeam.name.toUpperCase()} {awayScore} — {homeTeam.name.toUpperCase()} {homeScore}
                </div>
                <button
                  type="button"
                  disabled={savedFinal}
                  onClick={handleSaveAndKeep}
                  className="rb-pixel-btn bg-[#39B44A] text-white px-4 py-2 text-[8px] disabled:opacity-60"
                >
                  {savedFinal ? 'FINAL SAVED ✓' : 'KEEP FINAL & RECORD'}
                </button>
              </div>
            )}

            {!finished && mode !== 'COMMISSIONER' && (
              <button
                type="button"
                onClick={() => setWatchDefenseOnly((w) => !w)}
                className={`rb-pixel-btn px-2.5 py-1.5 text-[7px] ${
                  watchDefenseOnly ? 'bg-[#38BDF8] text-black rb-no-text-shadow' : 'bg-[#170F26] text-[#38BDF8]'
                }`}
              >
                {watchDefenseOnly ? 'WATCHING DEFENSE ★' : 'WATCH DEFENSE'}
              </button>
            )}
          </div>

          {/* Mode-Specific Control Bar */}
          {mode === 'COMMISSIONER' && !finished && (
            <div className="bg-[#1C1408] border-2 border-[#E8C14B] p-2.5 space-y-2">
              <div className="text-[7px] text-[#E8C14B] tracking-wider">
                COMMISSIONER / REFEREE LIVE CONTROL (THROWS FLAG ON CURRENT PLAY)
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyRefCall('HOLDING')}
                  className="rb-pixel-btn bg-[#E8C14B] text-black px-2 py-1 text-[6px] rb-no-text-shadow"
                >
                  HOLDING -10
                </button>
                <button
                  type="button"
                  onClick={() => applyRefCall('FALSE_START')}
                  className="rb-pixel-btn bg-[#E8C14B] text-black px-2 py-1 text-[6px] rb-no-text-shadow"
                >
                  FALSE START -5
                </button>
                <button
                  type="button"
                  onClick={() => applyRefCall('PI')}
                  className="rb-pixel-btn bg-[#38BDF8] text-black px-2 py-1 text-[6px] rb-no-text-shadow"
                >
                  PI +15 / 1ST
                </button>
                <button
                  type="button"
                  onClick={() => applyRefCall('FIRST_DOWN')}
                  className="rb-pixel-btn bg-[#39B44A] text-white px-2 py-1 text-[6px]"
                >
                  AWARD 1ST
                </button>
                <button
                  type="button"
                  onClick={() => applyRefCall('REDO')}
                  className="rb-pixel-btn bg-[#2855FF] text-white px-2 py-1 text-[6px]"
                >
                  REDO DOWN
                </button>
                <button
                  type="button"
                  onClick={() => applyRefCall('EJECT')}
                  className="rb-pixel-btn bg-[#C82323] text-white px-2 py-1 text-[6px]"
                >
                  EJECT STAR
                </button>
              </div>
            </div>
          )}

          {mode === 'COACH' && !finished && (
            <div className="bg-[#0F2433] border-2 border-[#38BDF8] p-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[7px] text-[#38BDF8]">COACH PLAY-CALL BIAS:</span>
              <div className="flex flex-wrap gap-1.5">
                {(['BALANCED', 'PASS', 'RUN', 'AGGRESSIVE', 'BLITZ'] as CoachBias[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      retroAudio.play('click');
                      setCoachBias(b);
                    }}
                    className={`rb-pixel-btn px-2 py-1 text-[6px] ${
                      coachBias === b ? 'bg-[#E8C14B] text-black rb-no-text-shadow' : 'bg-[#1A3142] text-white'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Play-by-Play & Commissioner Monitor-Only Wire */}
          <div className={`grid grid-cols-1 ${mode === 'COMMISSIONER' ? 'md:grid-cols-12' : ''} gap-3`}>
            <div className={`${mode === 'COMMISSIONER' ? 'md:col-span-7' : ''} bg-[#120C1F] border-2 border-white/25 p-2.5 space-y-1.5 max-h-56 overflow-y-auto`}>
              <div className="text-[7px] text-[#E8C14B] border-b border-white/15 pb-1">
                PLAY-BY-PLAY LOG ({plays.length})
              </div>
              {plays
                .filter((p) => !watchDefenseOnly || p.isDefenseHighlight || p.poss === 'AWAY' || p.kind === 'TD' || p.kind === 'END')
                .map((p) => (
                  <div key={p.id} className="text-[7px] flex gap-2 border-b border-white/10 pb-1 last:border-b-0">
                    <span className="text-white/50 tabular-nums shrink-0">
                      Q{p.quarter} {fmtClock(p.clockSec)}
                    </span>
                    <span
                      className={
                        p.kind === 'TD'
                          ? 'text-[#4ADE80]'
                          : p.kind === 'FLAG'
                            ? 'text-[#E8C14B]'
                            : p.kind === 'INT' || p.kind === 'FUMBLE' || p.kind === 'RETRY'
                              ? 'text-red-400'
                              : 'text-white/90'
                      }
                    >
                      {p.text}
                    </span>
                  </div>
                ))}
            </div>

            {mode === 'COMMISSIONER' && (
              <div className="md:col-span-5 bg-[#120C1F] border-2 border-[#38BDF8]/50 p-2.5 space-y-1.5 max-h-56 overflow-y-auto">
                <div className="flex items-center justify-between border-b border-white/15 pb-1">
                  <span className="text-[7px] text-[#38BDF8]">SIDELINE WIRE</span>
                  <span className="text-[6px] text-red-300">MONITOR ONLY</span>
                </div>
                {chatterItems.length === 0 ? (
                  <div className="text-[7px] text-white/60">
                    Teams are focused on the field. Advance a week or click Refresh Wire in the hub to intercept sideline chatter.
                  </div>
                ) : (
                  chatterItems.slice(0, 6).map((c) => (
                    <div key={c.id} className="text-[7px] border-b border-white/10 pb-1 last:border-b-0">
                      <span className="text-[#E8C14B]">{c.speaker}: </span>
                      <span className="text-white/85 normal-case">{c.text}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
