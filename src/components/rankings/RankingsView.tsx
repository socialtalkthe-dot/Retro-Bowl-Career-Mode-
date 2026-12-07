import React, { useEffect, useMemo, useState } from 'react';
import { Award, Globe, RefreshCw, Shield, Trophy, UserCheck } from 'lucide-react';
import { CareerSave } from '../../types/career';
import { getTeamById } from '../../data/teams';
import {
  calculateLegacyScore,
  getCareerLeague,
  getEloLeague,
  getLeagueBadgeColor,
  GlobalRegion,
  RankLeague,
  RankingProfile,
} from '../../services/rankingsService';
import {
  fetchServerRankings,
  PlayerAccount,
  updateServerAccountProfile,
} from '../../services/accountService';
import { WireBox } from '../shared/RetroUi';

interface RankingsViewProps {
  activeSave: CareerSave | null;
  account?: PlayerAccount | null;
  onAccountUpdated?: (account: PlayerAccount) => void;
}

type LeaderboardBoard = 'ELO' | 'LEGACY';

const ELO_TIERS: { league: RankLeague; min: string }[] = [
  { league: 'Bronze', min: '<1050' },
  { league: 'Silver', min: '1050+' },
  { league: 'Gold', min: '1200+' },
  { league: 'Platinum', min: '1400+' },
  { league: 'Diamond', min: '1650+' },
  { league: 'All-Pro', min: '1900+' },
  { league: 'Retro Legend', min: '2200+' },
];

const LEGACY_TIERS: { league: RankLeague; min: string }[] = [
  { league: 'Bronze', min: '<1500' },
  { league: 'Silver', min: '1500+' },
  { league: 'Gold', min: '4000+' },
  { league: 'Platinum', min: '8000+' },
  { league: 'Diamond', min: '15000+' },
  { league: 'All-Pro', min: '28000+' },
  { league: 'Retro Legend', min: '45000+' },
];

const COUNTRY_PRESETS = ['US', 'CA', 'GB', 'DE', 'MX', 'AU', 'JP', 'FR', 'BR', 'KR'];

export const RankingsView: React.FC<RankingsViewProps> = ({
  activeSave,
  account,
  onAccountUpdated,
}) => {
  const [board, setBoard] = useState<LeaderboardBoard>('ELO');
  const [regionFilter, setRegionFilter] = useState<'ALL' | GlobalRegion>('ALL');
  const [profiles, setProfiles] = useState<RankingProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(
    account?.displayName ||
      (activeSave ? `${activeSave.player.firstName} ${activeSave.player.lastName}` : 'Player')
  );
  const [region, setRegion] = useState<GlobalRegion>(account?.region ?? 'US');
  const [countryCode, setCountryCode] = useState(account?.countryCode ?? 'US');

  const localLegacy = useMemo(() => calculateLegacyScore(activeSave), [activeSave]);

  useEffect(() => {
    if (account) {
      setDisplayName(account.displayName || account.username);
      setRegion(account.region);
      setCountryCode(account.countryCode);
    }
  }, [account?.id, account?.displayName, account?.region, account?.countryCode]);

  const loadRankings = async (reg: 'ALL' | GlobalRegion) => {
    setLoading(true);
    try {
      const list = await fetchServerRankings(reg);
      setProfiles(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRankings(regionFilter);
  }, [regionFilter]);

  const handleSyncProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    setSyncing(true);
    setStatusMsg(null);
    try {
      const nextRegion: GlobalRegion = countryCode.toUpperCase() === 'US' ? 'US' : region;
      const updated = await updateServerAccountProfile({
        displayName,
        countryCode,
        region: nextRegion,
      });
      if (updated) {
        onAccountUpdated?.(updated);
        setStatusMsg('COMPETITOR PROFILE UPDATED.');
      }
      await loadRankings(regionFilter);
    } finally {
      setSyncing(false);
    }
  };

  const sortedProfiles = useMemo(() => {
    return [...profiles].sort((a, b) =>
      board === 'ELO'
        ? (Number(b.onlineElo) || 0) - (Number(a.onlineElo) || 0)
        : (Number(b.legacyScore) || 0) - (Number(a.legacyScore) || 0)
    );
  }, [profiles, board]);

  const myUid = account?.id ?? null;
  const myRankIndex = useMemo(() => {
    if (!myUid) return -1;
    return sortedProfiles.findIndex((p) => p.uid === myUid);
  }, [sortedProfiles, myUid]);

  const displayedElo = Number(account?.onlineElo) || 1000;
  const displayedLegacy = Math.max(Number(account?.legacyScore) || 0, localLegacy);
  const tiers = board === 'ELO' ? ELO_TIERS : LEGACY_TIERS;

  return (
    <div className="min-h-screen bg-[#2855FF] text-white p-4 sm:p-6 select-none">
      <div className="max-w-[1200px] mx-auto space-y-5">
        {statusMsg && (
          <div className="bg-[#062B66] p-3 border-2 border-[#4ADE80] text-[9px] text-[#4ADE80]">
            {statusMsg}
          </div>
        )}

        {/* Header */}
        <div className="bg-[#062B66] border-2 border-white shadow-[4px_4px_0_#000] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-[#E8C14B]" />
              <h1 className="text-xs sm:text-base text-[#E8C14B] rb-shadow">
                RANKINGS · ELO &amp; LEGACY
              </h1>
            </div>
            <p className="text-[8px] text-white/80 max-w-2xl leading-relaxed">
              COMPETE ACROSS US &amp; GLOBAL TIERS IN ONLINE ELO AND ALL-TIME CAREER LEGACY.
            </p>
          </div>

          {account && (
            <span className="px-3 py-1.5 bg-[#041D48] border-2 border-white text-[9px] text-[#E8C14B]">
              {account.username.toUpperCase()}
            </span>
          )}
        </div>

        {/* Player Personal Card & Tiers */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 bg-[#062B66] border-2 border-white shadow-[4px_4px_0_#000] p-4 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <span className="text-[9px] text-[#E8C14B] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" /> COMPETITOR CARD
              </span>
              {myRankIndex >= 0 && (
                <span className="text-[9px] text-[#4ADE80]">RANK #{myRankIndex + 1}</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#041D48] border-2 border-white/50 p-3 space-y-1.5">
                <div className="text-[7px] text-white/75">ONLINE ELO</div>
                <div className="text-base text-white tabular-nums">{displayedElo}</div>
                <span
                  className={`inline-block px-2 py-0.5 text-[7px] border-2 ${getLeagueBadgeColor(
                    getEloLeague(displayedElo)
                  )}`}
                >
                  {getEloLeague(displayedElo).toUpperCase()}
                </span>
              </div>

              <div className="bg-[#041D48] border-2 border-white/50 p-3 space-y-1.5">
                <div className="text-[7px] text-white/75">CAREER LEGACY</div>
                <div className="text-base text-white tabular-nums">
                  {displayedLegacy.toLocaleString()}
                </div>
                <span
                  className={`inline-block px-2 py-0.5 text-[7px] border-2 ${getLeagueBadgeColor(
                    getCareerLeague(displayedLegacy)
                  )}`}
                >
                  {getCareerLeague(displayedLegacy).toUpperCase()}
                </span>
              </div>
            </div>

            {account && (
              <form onSubmit={handleSyncProfile} className="space-y-2.5 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="sm:col-span-2 space-y-1">
                    <span className="text-white/75 text-[7px] block">DISPLAY NAME</span>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value.slice(0, 40))}
                      className="w-full bg-[#041D48] border-2 border-white px-2.5 py-1.5 text-[9px] text-white"
                    />
                  </label>

                  <label className="space-y-1 min-w-0">
                    <span className="text-white/75 text-[7px] block">COUNTRY</span>
                    <select
                      value={countryCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setCountryCode(code);
                        setRegion(code === 'US' ? 'US' : 'INTL');
                      }}
                      className="w-full max-w-full min-w-0 truncate bg-[#041D48] border-2 border-white px-2 py-1.5 text-[9px] text-white"
                    >
                      {COUNTRY_PRESETS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={syncing}
                  className="rb-pixel-btn w-full bg-[#16A34A] text-white py-2 text-[8px] disabled:opacity-50"
                >
                  {syncing ? 'UPDATING...' : 'UPDATE PROFILE'}
                </button>
              </form>
            )}
          </div>

          {/* Rank League Tiers Breakdown */}
          <div className="lg:col-span-7 bg-[#062B66] border-2 border-white shadow-[4px_4px_0_#000] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between border-b-2 border-white/30 pb-2">
              <span className="text-[9px] text-[#E8C14B] flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                {board === 'ELO' ? 'ELO DIVISIONS' : 'LEGACY DIVISIONS'}
              </span>
              <span className="text-[8px] text-white/75">7 TIERS</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {tiers.map((t) => (
                <div
                  key={t.league}
                  className={`p-2.5 border-2 text-center flex flex-col justify-center gap-1 ${getLeagueBadgeColor(
                    t.league
                  )}`}
                >
                  <div className="text-[7px] leading-tight">{t.league.toUpperCase()}</div>
                  <div className="text-[7px] opacity-90 tabular-nums">{t.min}</div>
                </div>
              ))}
            </div>
            <div className="text-[8px] text-white/80 leading-relaxed">
              ONLINE ARENA WINS AGAINST TOP OPPONENTS BOOST ELO; CAREER LEGACY TRACKS YARDS, TDS, AND CHAMPIONSHIPS.
            </div>
          </div>
        </div>

        {/* Board & Filter Table */}
        <WireBox title="GLOBAL STANDINGS" stageBg="#2855FF">
          <div className="bg-[#062B66] border-2 border-white/60 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/25 pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBoard('ELO')}
                  className={`rb-pixel-btn px-3.5 py-2 text-[9px] flex items-center gap-1.5 ${
                    board === 'ELO' ? 'bg-[#E8C14B] text-black' : 'bg-[#041D48] text-white'
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  ONLINE ELO
                </button>
                <button
                  type="button"
                  onClick={() => setBoard('LEGACY')}
                  className={`rb-pixel-btn px-3.5 py-2 text-[9px] flex items-center gap-1.5 ${
                    board === 'LEGACY' ? 'bg-[#E8C14B] text-black' : 'bg-[#041D48] text-white'
                  }`}
                >
                  <Trophy className="w-3 h-3" />
                  LEGACY
                </button>
              </div>

              <div className="flex items-center gap-2">
                {(['ALL', 'US', 'INTL'] as const).map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                      regionFilter === reg ? 'bg-[#E8C14B] text-black' : 'bg-[#041D48] text-white'
                    }`}
                  >
                    {reg === 'ALL' ? 'GLOBAL' : reg === 'US' ? 'USA' : 'INTL'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => void loadRankings(regionFilter)}
                  className="rb-pixel-btn bg-[#041D48] text-white px-2.5 py-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[8px] border-collapse">
                <thead>
                  <tr className="border-b-2 border-white text-[#E8C14B] bg-[#041D48]">
                    <th className="py-2.5 px-2">RNK</th>
                    <th className="py-2.5 px-2">PLAYER</th>
                    <th className="py-2.5 px-2">REG</th>
                    <th className="py-2.5 px-2">TIER</th>
                    {board === 'ELO' ? (
                      <>
                        <th className="py-2.5 px-2 text-right">W-L</th>
                        <th className="py-2.5 px-2 text-right">ELO</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2.5 px-2 text-right">POS / RINGS</th>
                        <th className="py-2.5 px-2 text-right">YDS / TD</th>
                        <th className="py-2.5 px-2 text-right">LEGACY</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {sortedProfiles.length === 0 ? (
                    <tr>
                      <td
                        colSpan={board === 'ELO' ? 6 : 7}
                        className="py-10 px-4 text-center text-[9px] text-white/75"
                      >
                        NO PLAYERS REGISTERED YET — PLAY A MATCH TO POST YOUR RANK!
                      </td>
                    </tr>
                  ) : (
                    sortedProfiles.map((p, idx) => {
                      const isMe = myUid === p.uid;
                      const league = board === 'ELO' ? p.onlineLeague : p.careerLeague;
                      const favTeam = getTeamById(p.favoriteTeamId);
                      return (
                        <tr
                          key={p.uid}
                          className={`border-b border-white/20 ${
                            isMe ? 'bg-[#16A34A]/35' : 'hover:bg-[#041D48]'
                          }`}
                        >
                          <td className="py-2.5 px-2 text-[#E8C14B] tabular-nums">#{idx + 1}</td>
                          <td className="py-2.5 px-2">
                            <div className="text-white flex items-center gap-2">
                              <span>{(p.displayName || 'PLAYER').toUpperCase()}</span>
                              {isMe && (
                                <span className="px-1.5 py-0.5 bg-[#E8C14B] text-black border border-white text-[7px]">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="text-[7px] text-white/65 mt-0.5">{favTeam.shortName}</div>
                          </td>
                          <td className="py-2.5 px-2 text-white/85">
                            {p.countryCode} ({p.region})
                          </td>
                          <td className="py-2.5 px-2">
                            <span
                              className={`px-2 py-0.5 border-2 text-[7px] ${getLeagueBadgeColor(
                                league
                              )}`}
                            >
                              {league.toUpperCase()}
                            </span>
                          </td>
                          {board === 'ELO' ? (
                            <>
                              <td className="py-2.5 px-2 text-right text-white tabular-nums">
                                {p.onlineWins}-{p.onlineLosses}
                              </td>
                              <td className="py-2.5 px-2 text-right text-[#E8C14B] tabular-nums">
                                {p.onlineElo}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="py-2.5 px-2 text-right text-white">
                                {p.position} · {p.careerTitles}R
                              </td>
                              <td className="py-2.5 px-2 text-right text-white/80 tabular-nums">
                                {(p.careerYards || 0).toLocaleString()} / {p.careerTDs || 0}
                              </td>
                              <td className="py-2.5 px-2 text-right text-[#E8C14B] tabular-nums">
                                {(p.legacyScore || 0).toLocaleString()}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </WireBox>
      </div>
    </div>
  );
};
