import React, { useState } from 'react';
import { CareerSave, StatLine } from '../../types/career';
import { SHOPPING_CATALOG, getLifestylePerks } from '../../data/shopping';
import { getPlayerRank, getTeamRank } from '../../engine/careerEngine';
import { getCareerLegacyBreakdown } from '../../engine/legacyHelper';
import { RetroSprite } from '../shared/RetroSprite';
import { TeamLogo } from '../shared/TeamLogo';
import { TrackBar, WireBox } from '../shared/RetroUi';
import { retroAudio } from '../../audio/retroAudio';

interface LifeAndLegacyViewProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onBack?: () => void;
}

export const LifeAndLegacyView: React.FC<LifeAndLegacyViewProps> = ({
  save,
  onUpdateSave,
  onBack,
}) => {
  const [tab, setTab] = useState<'STATS' | 'SHOP' | 'LEGACY'>('STATS');
  const [shopCat, setShopCat] = useState<'ITEMS' | 'VEHICLES' | 'PROPERTY'>('ITEMS');
  const [notice, setNotice] = useState<string | null>(null);

  const ownedIds = save.player.ownedItemIds ?? [];

  const handleBuyItem = (itemId: number) => {
    const item = SHOPPING_CATALOG.find((i) => i.id === itemId);
    if (!item) return;
    if (ownedIds.includes(itemId)) return;
    if ((Number(save.player.cash) || 0) < item.price) {
      retroAudio.play('error');
      setNotice(`NEED $${item.price.toLocaleString()} TO BUY ${item.name.toUpperCase()}.`);
      return;
    }
    retroAudio.play('purchase');
    const next: CareerSave = JSON.parse(JSON.stringify(save));
    next.player.cash = Math.max(0, (Number(next.player.cash) || 0) - item.price);
    next.player.ownedItemIds = [...(next.player.ownedItemIds ?? []), itemId];
    next.player.morale = Math.min(100, (Number(next.player.morale) || 70) + item.happinessBoost);
    setNotice(`PURCHASED ${item.name.toUpperCase()}! MORALE +${item.happinessBoost}%.`);
    onUpdateSave(next);
  };

  const isCoach = save.careerMode === 'COACH';
  const playerRank = getPlayerRank(save);
  const myTeamRank = getTeamRank(save, save.teamId);
  const perks = getLifestylePerks(ownedIds);
  const legacyBreakdown = getCareerLegacyBreakdown(save);
  const legacyScore = legacyBreakdown.legacyScore;
  const pos = save.player.position;
  const st = save.careerStats;
  const games = Math.max(1, Number(st.games) || 0);

  const histWins = (save.history ?? []).reduce((sum, h) => {
    const parts = String(h.record || '').split('-');
    return sum + (parseInt(parts[0] || '0', 10) || 0);
  }, 0);
  const histLosses = (save.history ?? []).reduce((sum, h) => {
    const parts = String(h.record || '').split('-');
    return sum + (parseInt(parts[1] || '0', 10) || 0);
  }, 0);
  const coachWins = histWins + myTeamRank.wins;
  const coachLosses = histLosses + myTeamRank.losses;
  const coachWinPct = coachWins + coachLosses > 0 ? Math.round((coachWins / (coachWins + coachLosses)) * 100) : 0;

  const statMode: 'COACH' | 'QB' | 'RB' | 'REC' | 'OL' | 'SPEC' | 'DEF' = isCoach
    ? 'COACH'
    : pos === 'QB'
      ? 'QB'
      : pos === 'RB'
        ? 'RB'
        : pos === 'WR' || pos === 'TE' || pos === 'KR' || pos === 'PR'
          ? 'REC'
          : pos === 'OL'
            ? 'OL'
            : pos === 'K' || pos === 'P'
              ? 'SPEC'
              : 'DEF';

  const summaryCards: { label: string; value: string; sub: string }[] = (() => {
    if (isCoach) {
      return [
        { label: 'CAREER RECORD', value: `${coachWins}-${coachLosses}`, sub: `WIN% ${coachWinPct}%` },
        {
          label: 'JOB SECURITY',
          value: `${Math.round(save.coachSecurity ?? 78)}%`,
          sub: `${(save.coachScheme ?? 'PRO_STYLE').replace(/_/g, ' ')}`,
        },
        {
          label: 'TEAM OFFENSE YDS',
          value: `${Math.round((st.passYards || 0) + (st.rushYards || 0)).toLocaleString()}`,
          sub: `${Math.round((st.passTD || 0) + (st.rushTD || 0))} OFF TDS`,
        },
        {
          label: 'CHAMPIONSHIPS',
          value: `${save.trophies.length}`,
          sub: `${save.seasonNumber} SEASONS`,
        },
      ];
    }
    if (pos === 'QB') {
      const compPct = st.passAtt > 0 ? Math.round((st.passComp / st.passAtt) * 100) : 0;
      return [
        { label: 'PASS YDS', value: `${Math.round(st.passYards || 0).toLocaleString()}`, sub: `${Math.round((st.passYards || 0) / games)} YDS/G` },
        { label: 'PASS TD / INT', value: `${Math.round(st.passTD || 0)} / ${Math.round(st.interceptions || 0)}`, sub: `${Math.round(st.passComp || 0)}/${Math.round(st.passAtt || 0)} (${compPct}%)` },
        { label: 'RUSH YDS / TD', value: `${Math.round(st.rushYards || 0)} / ${Math.round(st.rushTD || 0)}`, sub: `${Math.round(st.rushAtt || 0)} ATT` },
        { label: playerRank.label.toUpperCase(), value: `#${playerRank.rank}`, sub: `TEAM #${myTeamRank.rank} (${myTeamRank.wins}-${myTeamRank.losses})` },
      ];
    }
    if (pos === 'RB' || pos === 'WR' || pos === 'TE' || pos === 'KR' || pos === 'PR') {
      const scrim = Math.round((st.rushYards || 0) + (st.recYards || 0));
      const totalTd = Math.round((st.rushTD || 0) + (st.recTD || 0));
      return [
        { label: pos === 'KR' || pos === 'PR' ? 'ALL-PURPOSE' : 'SCRIMMAGE', value: `${scrim.toLocaleString()}`, sub: `${Math.round(scrim / games)} YDS/G` },
        { label: 'TOTAL TDS', value: `${totalTd}`, sub: `${Math.round(st.rushTD || 0)} RUSH · ${Math.round(st.recTD || 0)} REC` },
        { label: 'REC / TGT', value: `${Math.round(st.receptions || 0)} / ${Math.round(st.targets || 0)}`, sub: `LONG ${Math.round(st.longestPlay || 0)}Y · ${Math.round(st.blocks || 0)} BLK` },
        { label: playerRank.label.toUpperCase(), value: `#${playerRank.rank}`, sub: `TEAM #${myTeamRank.rank} (${myTeamRank.wins}-${myTeamRank.losses})` },
      ];
    }
    if (pos === 'OL') {
      return [
        { label: 'KEY BLOCKS', value: `${Math.round(st.blocks || 0)}`, sub: `${Math.round((st.blocks || 0) / games)} PER GAME` },
        { label: 'PANCAKES', value: `${Math.round(st.pancakes || 0)}`, sub: 'DOMINANT BLOCKS' },
        { label: 'SACKS ALLOWED', value: `${Math.round(st.sacksAllowed || 0)}`, sub: `${Math.round(st.games || 0)} GAMES` },
        { label: playerRank.label.toUpperCase(), value: `#${playerRank.rank}`, sub: `TEAM #${myTeamRank.rank} (${myTeamRank.wins}-${myTeamRank.losses})` },
      ];
    }
    if (pos === 'K' || pos === 'P') {
      const fgPct = st.fgAtt > 0 ? Math.round((st.fgMade / st.fgAtt) * 100) : 0;
      return [
        { label: pos === 'P' ? 'PUNTS' : 'FG MADE / ATT', value: `${Math.round(st.fgMade || 0)} / ${Math.round(st.fgAtt || 0)}`, sub: `${fgPct}% ACC` },
        { label: 'CAREER LONG', value: `${Math.round(st.fgLong || 0)} YD`, sub: `${Math.round(st.xpMade || 0)}/${Math.round(st.xpAtt || 0)} PAT` },
        { label: 'TOTAL PTS', value: `${Math.round((st.fgMade || 0) * 3 + (st.xpMade || 0))}`, sub: `${Math.round(st.games || 0)} GAMES` },
        { label: playerRank.label.toUpperCase(), value: `#${playerRank.rank}`, sub: `TEAM #${myTeamRank.rank} (${myTeamRank.wins}-${myTeamRank.losses})` },
      ];
    }
    return [
      { label: 'TACKLES', value: `${Math.round(st.tackles || 0)}`, sub: `${Math.round((st.tackles || 0) / games)}/G (${Math.round(st.tfl || 0)} TFL)` },
      { label: 'SACKS', value: `${Math.round(st.sacks || 0)}`, sub: 'BACKFIELD PRESS' },
      { label: 'INT / PD', value: `${Math.round(st.defInt || 0)} / ${Math.round(st.passDeflections || 0)}`, sub: `${Math.round(st.games || 0)} GAMES` },
      { label: playerRank.label.toUpperCase(), value: `#${playerRank.rank}`, sub: `TEAM #${myTeamRank.rank} (${myTeamRank.wins}-${myTeamRank.losses})` },
    ];
  })();

  const splitHeaders: string[] =
    statMode === 'COACH'
      ? ['SPLIT', 'G', 'TEAM PASS', 'TEAM RUSH', 'DEF TCK/SCK/INT', 'FG/ATT', 'YDS/G']
      : statMode === 'QB'
        ? ['SPLIT', 'G', 'COMP/ATT', 'PASS YDS', 'PASS TD', 'INT', 'RUSH YD/TD']
        : statMode === 'RB'
          ? ['SPLIT', 'G', 'RUSH ATT', 'RUSH YDS', 'RUSH TD', 'REC / YDS', 'FUM']
          : statMode === 'REC'
            ? ['SPLIT', 'G', 'REC / TGT', 'REC YDS', 'REC TD', 'LONG', 'AVG']
            : statMode === 'OL'
              ? ['SPLIT', 'G', 'BLOCKS', 'PANCAKES', 'SACKS ALW', 'BLK/G']
              : statMode === 'SPEC'
                ? ['SPLIT', 'G', 'FG MADE/ATT', 'FG %', 'FG LONG', 'PAT', 'PUNTS/IN20']
                : ['SPLIT', 'G', 'TACKLES', 'TFL', 'SACKS', 'INT', 'PD'];

  return (
    <div className="max-w-[1200px] w-full mx-auto px-4 py-6 flex flex-col gap-5 select-none">
      {/* Header Banner */}
      <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] text-[#E8C14B]">STATS · LIFESTYLE · TROPHIES</div>
          <h1 className="text-base sm:text-lg text-white rb-shadow mt-1.5">
            {isCoach
              ? `HC ${save.player.firstName.toUpperCase()} ${save.player.lastName.toUpperCase()} — TEAM #${myTeamRank.rank} (${myTeamRank.wins}-${myTeamRank.losses})`
              : `${save.player.firstName.toUpperCase()} ${save.player.lastName.toUpperCase()} — #${playerRank.rank} ${pos}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onBack && (
            <button
              type="button"
              onClick={() => {
                retroAudio.play('click');
                onBack();
              }}
              className="rb-pixel-btn bg-[#4A325A] text-white px-3 py-2 text-[11px] sm:text-xs"
            >
              ◀ HUB
            </button>
          )}
          {(['STATS', 'SHOP', 'LEGACY'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setTab(t);
              }}
              className={`rb-pixel-btn px-3.5 py-2 text-[11px] sm:text-xs ${
                tab === t ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
              }`}
            >
              {t === 'STATS' ? 'STATS' : t === 'SHOP' ? 'LIFESTYLE' : 'TROPHIES'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'STATS' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {summaryCards.map((c) => (
              <div
                key={c.label}
                className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4"
              >
                <div className="text-[10px] sm:text-[11px] text-[#E8C14B]">{c.label}</div>
                <div className="text-lg sm:text-xl text-white mt-2 tabular-nums">{c.value}</div>
                <div className="text-[10px] sm:text-[11px] text-white/80 mt-1.5">{c.sub}</div>
              </div>
            ))}
          </div>

          <WireBox title={isCoach ? 'COACH TEAM STAT SPLITS' : `CAREER STAT SPLITS (${pos})`}>
            <div className="bg-[#2E1A39] border-2 border-white/60 overflow-x-auto">
              <table className="w-full text-left text-[11px] sm:text-xs">
                <thead className="border-b-2 border-white text-[#E8C14B] bg-[#2E1A39]">
                  <tr>
                    {splitHeaders.map((hdr, idx) => (
                      <th key={hdr} className={`py-3 px-3 ${idx === 0 ? '' : 'text-right'}`}>
                        {hdr}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/20 tabular-nums">
                  <StatRow label="THIS SEASON" st={save.seasonStats} mode={statMode} highlight />
                  <StatRow label="HIGH SCHOOL" st={save.careerByEra.HIGH_SCHOOL} mode={statMode} />
                  <StatRow label="COLLEGE" st={save.careerByEra.COLLEGE} mode={statMode} />
                  <StatRow label="PRO" st={save.careerByEra.NFL} mode={statMode} />
                  <StatRow label="CAREER TOTAL" st={save.careerStats} mode={statMode} highlight />
                </tbody>
              </table>
            </div>
          </WireBox>
        </div>
      )}

      {tab === 'SHOP' && (
        <div className="flex flex-col gap-5">
          <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <div className="text-[10px] text-white/75">AVAILABLE CASH</div>
              <div className="text-lg sm:text-2xl text-[#4ADE80] mt-1 tabular-nums">
                ${(Number(save.player.cash) || 0).toLocaleString()}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['ITEMS', 'VEHICLES', 'PROPERTY'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    retroAudio.play('click');
                    setShopCat(cat);
                  }}
                  className={`rb-pixel-btn px-3 py-2 text-[10px] sm:text-[11px] ${
                    shopCat === cat ? 'bg-[#E8C14B] text-black' : 'bg-[#2E1A39] text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {notice && (
            <div className="bg-[#2E1A39] border-2 border-[#E8C14B] px-4 py-2.5 text-[11px] sm:text-xs text-[#E8C14B]">
              {notice}
            </div>
          )}

          <div className="bg-[#2E1A39] border-2 border-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[10px] sm:text-[11px] text-[#38BDF8]">
              LIFESTYLE PERKS ({ownedIds.length} OWNED)
            </div>
            <div className="flex flex-wrap gap-3 text-[10px] sm:text-[11px] tabular-nums">
              <span className="text-[#4ADE80]">
                +{perks.attrBoost.speed} SPD · +{perks.attrBoost.strength} STR · +{perks.attrBoost.stamina} STA · +{perks.attrBoost.skill} SKL · +{perks.attrBoost.footballIq} IQ · +{perks.attrBoost.clutch} CLT
              </span>
              <span className="text-[#E8C14B]">+{perks.xpBonusPct}% XP</span>
              <span className="text-[#38BDF8]">+{perks.conditionRegenBonus}% RECOV</span>
              <span className={perks.weeklyNetUpkeep <= 0 ? 'text-[#4ADE80]' : 'text-[#E8C14B]'}>
                {perks.weeklyNetUpkeep <= 0
                  ? `+$${Math.abs(perks.weeklyNetUpkeep).toLocaleString()}/WK`
                  : `-$${perks.weeklyNetUpkeep.toLocaleString()}/WK`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SHOPPING_CATALOG.filter((i) => i.category === shopCat).map((item) => {
              const owned = ownedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs text-white leading-snug">
                        {item.name.toUpperCase()}
                      </span>
                      <span className="text-xs text-[#4ADE80] shrink-0 tabular-nums">
                        ${item.price.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-white/80 mt-2 leading-relaxed">
                      +{item.happinessBoost}% MORALE
                      {item.upkeep < 0
                        ? ` · +$${Math.abs(item.upkeep).toLocaleString()}/YR`
                        : item.upkeep > 0
                          ? ` · -$${item.upkeep.toLocaleString()}/YR`
                          : ''}
                    </div>
                    {item.perkLabel && (
                      <div className="mt-2 inline-block px-2 py-1 bg-[#2E1A39] border border-[#38BDF8] text-[10px] text-[#38BDF8]">
                        {item.perkLabel.toUpperCase()}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={owned}
                    onClick={() => handleBuyItem(item.id)}
                    className={`rb-pixel-btn w-full py-2.5 text-[11px] sm:text-xs ${
                      owned ? 'bg-[#39B44A] text-white opacity-80' : 'bg-[#E8C14B] text-black'
                    }`}
                  >
                    {owned ? 'OWNED' : 'PURCHASE'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'LEGACY' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-[#2E1A39] border-2 border-[#E8C14B] shadow-[3px_3px_0_#000] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] sm:text-[11px] text-[#E8C14B]">CAREER LEGACY SCORE</div>
                  <div className="text-2xl text-white mt-1.5 tabular-nums">
                    {legacyScore.toLocaleString()} <span className="text-xs text-[#4ADE80]">PTS</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-white/75">HOF METER</div>
                  <div className="text-lg text-[#E8C14B] mt-1 tabular-nums">
                    {legacyBreakdown.hofPct}%
                  </div>
                </div>
              </div>
              <TrackBar
                value={Math.max(0, Math.round(legacyBreakdown.hofPct / 10))}
                max={10}
                cap={10}
                fillHex={legacyBreakdown.hofPct >= 60 ? '#4ADE80' : '#E8C14B'}
                heightClass="h-4"
              />
              <div className="text-[10px] sm:text-[11px] text-[#4ADE80] tracking-wide">
                VERDICT: {legacyBreakdown.hofVerdict}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[7px] text-white/80">
                <span className="border border-white/30 px-1.5 py-0.5">
                  DIFF {legacyBreakdown.difficultyMultiplier.toFixed(2)}X
                </span>
                <span className="border border-white/30 px-1.5 py-0.5">
                  SIM {Math.round(legacyBreakdown.simMultiplier * 100)}%
                </span>
                <span className="border border-[#4ADE80]/50 px-1.5 py-0.5 text-[#4ADE80]">
                  LIFE +{legacyBreakdown.lifeBonus}
                </span>
              </div>
            </div>

            <WireBox title="TROPHY CASE">
              <div className="bg-[#2E1A39] border-2 border-white/60 p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  {legacyBreakdown.trophyCase.map((slot) => (
                    <div
                      key={slot.id}
                      className={`border px-3 py-2 flex items-center justify-between gap-2 ${
                        slot.earned
                          ? 'bg-[#14532D] border-[#4ADE80] text-white'
                          : 'bg-[#2E1A39] border-white/25 text-white/55'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className={`text-[10px] sm:text-[11px] ${slot.earned ? 'text-[#E8C14B]' : 'text-white/70'}`}>
                          {slot.eraTag} · {slot.label}
                        </div>
                        <div className="text-[10px] text-white/75 mt-0.5 truncate">{slot.detail}</div>
                      </div>
                      <span className={`text-[10px] shrink-0 ${slot.earned ? 'text-[#4ADE80]' : 'text-white/40'}`}>
                        {slot.earned ? 'WON' : '--'}
                      </span>
                    </div>
                  ))}
                </div>

                {save.trophies.length > 0 && (
                  <div className="pt-2 border-t border-white/25">
                    <div className="flex items-center gap-2 mb-2">
                      <RetroSprite name="spr_trophy" frame={0} scale={1} alt="Trophy" />
                      <span className="text-[10px] sm:text-[11px] text-[#E8C14B]">CHAMPIONSHIP RINGS ({save.trophies.length})</span>
                    </div>
                    <ul className="flex flex-col gap-1.5 text-[10px] sm:text-[11px] text-[#E8C14B]">
                      {save.trophies.map((t, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <RetroSprite name="spr_sb_ring" frame={0} scale={2} />
                          <span>{t.toUpperCase()}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </WireBox>

            <WireBox title="MILESTONES & TRAITS">
              <div className="bg-[#2E1A39] border-2 border-white/60 p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <RetroSprite name="spr_medals" frame={0} scale={2} alt="Medals" />
                  <span className="text-[11px] text-[#4ADE80]">TRAITS</span>
                </div>
                <div className="text-[10px] sm:text-[11px] text-white/85 leading-relaxed">
                  {save.player.traits.length > 0
                    ? save.player.traits.join(' · ').toUpperCase()
                    : 'REACH LEVEL 4 TO UNLOCK TRAIT'}
                </div>
                {save.achievements.length === 0 ? (
                  <p className="text-[10px] sm:text-[11px] text-white/70">PLAY GAMES TO UNLOCK ACHIEVEMENTS.</p>
                ) : (
                  <div className="flex flex-col gap-1 text-[10px] sm:text-[11px] text-[#4ADE80]">
                    {save.achievements.map((a) => (
                      <div key={a}>✓ {a.toUpperCase()}</div>
                    ))}
                  </div>
                )}
              </div>
            </WireBox>
          </div>

          <div className="lg:col-span-7">
            <WireBox title="HIGH SCHOOL -> COLLEGE -> NFL TIMELINE">
              <div className="bg-[#2E1A39] border-2 border-white/60 p-4 space-y-4">
                {legacyBreakdown.eraTimeline.map((eraNode) => {
                  const stEra = eraNode.stats;
                  const eraYds = Math.round((stEra?.passYards || 0) + (stEra?.rushYards || 0) + (stEra?.recYards || 0));
                  const eraTds = Math.round((stEra?.passTD || 0) + (stEra?.rushTD || 0) + (stEra?.recTD || 0));
                  return (
                    <div
                      key={eraNode.era}
                      className={`border-2 p-3.5 space-y-2.5 ${
                        eraNode.isCurrent
                          ? 'bg-[#2E1A39] border-[#E8C14B]'
                          : eraNode.reached
                            ? 'bg-[#2E1A39]/85 border-white/55'
                            : 'bg-[#2E1A39]/40 border-white/20 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 pb-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] sm:text-xs ${eraNode.isCurrent ? 'text-[#E8C14B]' : 'text-white'}`}>
                            {eraNode.label}
                          </span>
                          {eraNode.isCurrent && (
                            <span className="text-[10px] text-[#4ADE80]">ACTIVE ERA</span>
                          )}
                        </div>
                        <span className="text-[10px] sm:text-[11px] text-[#38BDF8] tabular-nums">
                          {Math.round(stEra?.games || 0)} G · {eraYds} YDS · {eraTds} TD · {Math.round(stEra?.tackles || 0)} TCK
                        </span>
                      </div>

                      {eraNode.currentTeam && (
                        <div className="flex items-center justify-between gap-3 bg-[#2E1A39] border border-[#E8C14B]/70 px-3 py-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TeamLogo team={eraNode.currentTeam} size="xs" />
                            <span className="text-[10px] sm:text-[11px] text-white truncate">
                              Y{save.seasonNumber} · {eraNode.currentTeam.name.toUpperCase()}
                            </span>
                          </div>
                          <span className="text-[10px] sm:text-[11px] text-[#E8C14B] shrink-0">IN PROGRESS (WK {save.week})</span>
                        </div>
                      )}

                      {eraNode.entries.length === 0 && !eraNode.currentTeam && (
                        <div className="text-[10px] sm:text-[11px] text-white/65">
                          {eraNode.reached ? 'ERA LOG READY' : 'NOT YET REACHED'}
                        </div>
                      )}

                      {eraNode.entries.map(({ entry, team }, idx) => (
                        <div
                          key={`${entry.season}_${idx}`}
                          className="border border-white/25 bg-[#2E1A39]/70 px-3 py-2 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamLogo team={team} size="xs" />
                              <span className="text-[11px] text-white truncate">
                                S{entry.season ?? entry.seasonNumber ?? idx + 1} · {entry.teamName.toUpperCase()} ({entry.record})
                              </span>
                            </div>
                            <span className="text-[10px] sm:text-[11px] text-[#E8C14B] shrink-0">{entry.finish.toUpperCase()}</span>
                          </div>
                          <div className="text-[10px] text-white/75 pl-8">
                            {entry.highlights.toUpperCase()}
                          </div>
                          {entry.awards.length > 0 && (
                            <div className="text-[10px] text-[#4ADE80] pl-8">
                              AWARDS: {entry.awards.join(', ').toUpperCase()}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </WireBox>
          </div>
        </div>
      )}
    </div>
  );
};

const StatRow: React.FC<{
  label: string;
  st: StatLine;
  mode: 'COACH' | 'QB' | 'RB' | 'REC' | 'OL' | 'SPEC' | 'DEF';
  highlight?: boolean;
}> = ({ label, st, mode, highlight }) => {
  const g = Math.max(0, Math.round(st.games || 0));
  const gDiv = Math.max(1, g);
  let cells: string[] = [];

  if (mode === 'COACH') {
    const offYds = Math.round((st.passYards || 0) + (st.rushYards || 0));
    cells = [
      `${Math.round(st.passYards || 0)}/${Math.round(st.passTD || 0)}`,
      `${Math.round(st.rushYards || 0)}/${Math.round(st.rushTD || 0)}`,
      `${Math.round(st.tackles || 0)}/${Math.round(st.sacks || 0)}/${Math.round(st.defInt || 0)}`,
      `${Math.round(st.fgMade || 0)}/${Math.round(st.fgAtt || 0)}`,
      `${Math.round(offYds / gDiv)}`,
    ];
  } else if (mode === 'QB') {
    cells = [
      `${Math.round(st.passComp || 0)}/${Math.round(st.passAtt || 0)}`,
      `${Math.round(st.passYards || 0)}`,
      `${Math.round(st.passTD || 0)}`,
      `${Math.round(st.interceptions || 0)}`,
      `${Math.round(st.rushYards || 0)}/${Math.round(st.rushTD || 0)}`,
    ];
  } else if (mode === 'RB') {
    cells = [
      `${Math.round(st.rushAtt || 0)}`,
      `${Math.round(st.rushYards || 0)}`,
      `${Math.round(st.rushTD || 0)}`,
      `${Math.round(st.receptions || 0)}/${Math.round(st.recYards || 0)}`,
      `${Math.round(st.fumbles || 0)}`,
    ];
  } else if (mode === 'REC') {
    const rec = Math.round(st.receptions || 0);
    const yds = Math.round(st.recYards || 0);
    const avg = rec > 0 ? (yds / rec).toFixed(1) : '0.0';
    cells = [
      `${rec}/${Math.round(Math.max(st.targets || 0, rec))}`,
      `${yds}`,
      `${Math.round(st.recTD || 0)}`,
      `${Math.round(st.longestPlay || 0)}Y`,
      `${avg}`,
    ];
  } else if (mode === 'OL') {
    cells = [
      `${Math.round(st.blocks || 0)}`,
      `${Math.round(st.pancakes || 0)}`,
      `${Math.round(st.sacksAllowed || 0)}`,
      `${((st.blocks || 0) / gDiv).toFixed(1)}`,
    ];
  } else if (mode === 'SPEC') {
    const fgAtt = Math.round(st.fgAtt || 0);
    const fgMade = Math.round(st.fgMade || 0);
    const pct = fgAtt > 0 ? Math.round((fgMade / fgAtt) * 100) : 0;
    cells = [
      `${fgMade}/${fgAtt}`,
      `${pct}%`,
      `${Math.round(st.fgLong || 0)}Y`,
      `${Math.round(st.xpMade || 0)}/${Math.round(st.xpAtt || 0)}`,
      `${Math.round(st.punts || 0)}/${Math.round(st.puntIn20 || 0)}`,
    ];
  } else {
    cells = [
      `${Math.round(st.tackles || 0)}`,
      `${Math.round(st.tfl || 0)}`,
      `${Math.round(st.sacks || 0)}`,
      `${Math.round(st.defInt || 0)}`,
      `${Math.round(st.passDeflections || 0)}`,
    ];
  }

  return (
    <tr className={highlight ? 'bg-[#2E1A39] text-white' : 'text-white/85'}>
      <td className="py-2.5 px-3">{label}</td>
      <td className="py-2.5 px-3 text-right">{g}</td>
      {cells.map((val, idx) => (
        <td key={`${label}_${idx}`} className="py-2.5 px-3 text-right">
          {val}
        </td>
      ))}
    </tr>
  );
};
