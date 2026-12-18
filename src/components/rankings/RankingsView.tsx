import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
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
  resolveFirestoreActorUid,
} from '../../services/rankingsService';
import {
  fetchServerRankingsPage,
  getOrCreateDefaultGuestHandle,
  PlayerAccount,
  updateServerAccountProfile,
} from '../../services/accountService';
import { RetroSectionTitle, WireBox } from '../shared/RetroUi';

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
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [usedFallbackQuery, setUsedFallbackQuery] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const nextCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(
    account?.displayName ||
      (activeSave
        ? `${activeSave.player.firstName} ${activeSave.player.lastName}`
        : getOrCreateDefaultGuestHandle())
  );
  const [region, setRegion] = useState<GlobalRegion>(account?.region ?? 'US');
  const [countryCode, setCountryCode] = useState(account?.countryCode ?? 'US');
  const [editingHeaderName, setEditingHeaderName] = useState(false);
  const [headerNameDraft, setHeaderNameDraft] = useState(
    account?.displayName || account?.username || ''
  );
  const [savingHeaderName, setSavingHeaderName] = useState(false);

  const localLegacy = useMemo(() => calculateLegacyScore(activeSave), [activeSave]);

  useEffect(() => {
    if (account) {
      setDisplayName(account.displayName || account.username);
      setRegion(account.region);
      setCountryCode(account.countryCode);
    }
  }, [account?.id, account?.displayName, account?.region, account?.countryCode]);

  const loadRankings = async (reg: 'ALL' | GlobalRegion, activeBoard: LeaderboardBoard = board) => {
    setLoading(true);
    nextCursorRef.current = null;
    try {
      const page = await fetchServerRankingsPage({
        region: reg,
        board: activeBoard,
        pageSize: 100,
        cursor: null,
        myUidHint: account?.id,
      });
      setProfiles(page.profiles);
      nextCursorRef.current = page.nextCursor;
      setHasMore(page.hasMore);
      setUsedFallbackQuery(page.usedFallback);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || !nextCursorRef.current) return;
    setLoadingMore(true);
    try {
      const page = await fetchServerRankingsPage({
        region: regionFilter,
        board,
        pageSize: 100,
        cursor: nextCursorRef.current,
        forceFallbackQuery: usedFallbackQuery,
        myUidHint: account?.id,
      });
      setProfiles((prev) => {
        const byUid = new Map<string, RankingProfile>();
        for (const p of prev) byUid.set(p.uid, p);
        for (const p of page.profiles) byUid.set(p.uid, p);
        return Array.from(byUid.values());
      });
      nextCursorRef.current = page.nextCursor;
      setHasMore(page.hasMore);
      setUsedFallbackQuery(page.usedFallback);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadRankings(regionFilter, board);
  }, [regionFilter, board, account?.id]);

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
      await loadRankings(regionFilter, board);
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

  const indexedProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedProfiles
      .map((profile, idx) => ({ profile, rank: idx + 1 }))
      .filter(({ profile }) =>
        !q
          ? true
          : (profile.displayName || '').toLowerCase().includes(q) ||
            (profile.countryCode || '').toLowerCase().includes(q)
      );
  }, [sortedProfiles, searchQuery]);

  const myUid = account?.id ? resolveFirestoreActorUid(account.id) || account.id : null;
  const myRankIndex = useMemo(() => {
    if (!myUid) return -1;
    return sortedProfiles.findIndex((p) => p.uid === myUid || p.uid === account?.id);
  }, [sortedProfiles, myUid, account?.id]);

  const displayedElo = Number(account?.onlineElo) || 1000;
  const displayedLegacy = Math.max(Number(account?.legacyScore) || 0, localLegacy);
  const tiers = board === 'ELO' ? ELO_TIERS : LEGACY_TIERS;

  return (
    <div
      className="min-h-full w-full bg-[#2855FF] text-white p-4 sm:p-6 select-none"
      style={{ ['--rb-stage-bg' as string]: '#2855FF' }}
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {statusMsg && (
          <div className="bg-[#062B66] p-3 border-2 border-[#39B44A] text-[9px] text-[#4ADE80]">
            {statusMsg}
          </div>
        )}

        {/* Header */}
        <div className="rb-wire-box p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <RetroSectionTitle title="RANKINGS · ELO & LEGACY" className="text-left" />
            <p className="text-[8px] text-white/90 max-w-2xl leading-relaxed">
              COMPETE ACROSS US &amp; GLOBAL TIERS IN ONLINE ELO AND ALL-TIME CAREER LEGACY.
            </p>
          </div>

          {account && (
            <div className="flex flex-wrap items-center gap-2">
              {editingHeaderName ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const clean = headerNameDraft.trim().slice(0, 40);
                    if (!clean) {
                      setEditingHeaderName(false);
                      return;
                    }
                    setSavingHeaderName(true);
                    try {
                      const updated = await updateServerAccountProfile({
                        displayName: clean,
                        countryCode,
                        region: countryCode.toUpperCase() === 'US' ? 'US' : region,
                      });
                      if (updated) {
                        onAccountUpdated?.(updated);
                        setDisplayName(clean);
                        setStatusMsg('LEADERBOARD NAME UPDATED.');
                      }
                      setEditingHeaderName(false);
                      await loadRankings(regionFilter, board);
                    } finally {
                      setSavingHeaderName(false);
                    }
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    maxLength={40}
                    value={headerNameDraft}
                    onChange={(e) => setHeaderNameDraft(e.target.value)}
                    autoFocus
                    className="bg-[#062B66] border-2 border-[#E8C14B] px-2.5 py-1 text-[9px] text-white w-36 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={savingHeaderName}
                    className="rb-pixel-btn bg-[#39B44A] text-white px-2.5 py-1 text-[8px] disabled:opacity-60"
                  >
                    {savingHeaderName ? '...' : 'SAVE'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingHeaderName(false)}
                    className="rb-pixel-btn bg-[#C82323] text-white px-2 py-1 text-[8px]"
                  >
                    ✕
                  </button>
                </form>
              ) : (
                <>
                  <span className="px-3 py-1.5 bg-[#E8C14B] border-2 border-white text-[9px] text-black">
                    {(account.displayName || account.username).toUpperCase()}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderNameDraft(account.displayName || account.username);
                      setEditingHeaderName(true);
                    }}
                    className="rb-pixel-btn bg-[#062B66] text-[#E8C14B] px-2.5 py-1.5 text-[8px]"
                  >
                    EDIT NAME ✎
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Player Personal Card & Tiers */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <WireBox
            title="COMPETITOR CARD"
            rightLabel={myRankIndex >= 0 ? `RANK #${myRankIndex + 1}` : undefined}
            stageBg="#2855FF"
            className="lg:col-span-5 space-y-3"
          >
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-[#062B66] border-2 border-white p-3 space-y-1.5">
                <div className="text-[7px] text-white/80">ONLINE ELO</div>
                <div className="text-base text-white tabular-nums">{displayedElo}</div>
                <span
                  className={`inline-block px-2 py-0.5 text-[7px] border-2 ${getLeagueBadgeColor(
                    getEloLeague(displayedElo)
                  )}`}
                >
                  {getEloLeague(displayedElo).toUpperCase()}
                </span>
              </div>

              <div className="bg-[#062B66] border-2 border-white p-3 space-y-1.5">
                <div className="text-[7px] text-white/80">CAREER LEGACY</div>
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
                    <span className="text-white/85 text-[7px] block">DISPLAY NAME</span>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value.slice(0, 40))}
                      className="w-full bg-[#062B66] border-2 border-white px-2.5 py-1.5 text-[9px] text-white"
                    />
                  </label>

                  <label className="space-y-1 min-w-0">
                    <span className="text-white/85 text-[7px] block">COUNTRY</span>
                    <select
                      value={countryCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setCountryCode(code);
                        setRegion(code === 'US' ? 'US' : 'INTL');
                      }}
                      className="w-full max-w-full min-w-0 truncate bg-[#062B66] border-2 border-white px-2 py-1.5 text-[9px] text-white"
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
                  className="rb-pixel-btn w-full bg-[#39B44A] text-white py-2 text-[8px] disabled:opacity-50"
                >
                  {syncing ? 'UPDATING...' : 'UPDATE PROFILE'}
                </button>
              </form>
            )}
          </WireBox>

          {/* Rank League Tiers Breakdown */}
          <WireBox
            title={board === 'ELO' ? 'ELO DIVISIONS' : 'LEGACY DIVISIONS'}
            rightLabel="7 TIERS"
            stageBg="#2855FF"
            className="lg:col-span-7 flex flex-col justify-between gap-3"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1">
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
            <div className="text-[8px] text-white/90 leading-relaxed">
              ONLINE ARENA WINS AGAINST TOP OPPONENTS BOOST ELO; CAREER LEGACY TRACKS YARDS, TDS, AND CHAMPIONSHIPS.
            </div>
          </WireBox>
        </div>

        {/* Board & Filter Table */}
        <WireBox
          title="GLOBAL STANDINGS"
          rightLabel={`SHOWING ${sortedProfiles.length}${hasMore ? '+' : ''} PLAYERS`}
          stageBg="#2855FF"
        >
          <div className="bg-[#062B66] border-2 border-white p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBoard('ELO')}
                  className={`rb-pixel-btn px-3.5 py-2 text-[9px] ${
                    board === 'ELO' ? 'bg-[#E8C14B] text-black' : 'bg-[#2855FF] text-white'
                  }`}
                  style={board === 'ELO' ? { textShadow: 'none' } : undefined}
                >
                  ONLINE ELO
                </button>
                <button
                  type="button"
                  onClick={() => setBoard('LEGACY')}
                  className={`rb-pixel-btn px-3.5 py-2 text-[9px] ${
                    board === 'LEGACY' ? 'bg-[#E8C14B] text-black' : 'bg-[#2855FF] text-white'
                  }`}
                  style={board === 'LEGACY' ? { textShadow: 'none' } : undefined}
                >
                  LEGACY
                </button>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="SEARCH PLAYER..."
                  className="bg-[#031A40] border-2 border-white/70 px-2.5 py-1.5 text-[8px] text-white placeholder:text-white/50 w-36 sm:w-44 focus:outline-none focus:border-[#E8C14B]"
                />
              </div>

              <div className="flex items-center gap-2">
                {(['ALL', 'US', 'INTL'] as const).map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                      regionFilter === reg ? 'bg-[#E8C14B] text-black' : 'bg-[#2855FF] text-white'
                    }`}
                    style={regionFilter === reg ? { textShadow: 'none' } : undefined}
                  >
                    {reg === 'ALL' ? 'GLOBAL' : reg === 'US' ? 'USA' : 'INTL'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => void loadRankings(regionFilter, board)}
                  className="rb-pixel-btn bg-[#2855FF] text-white px-2.5 py-1.5 text-[8px]"
                >
                  {loading ? '...' : 'SYNC'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[8px] border-collapse">
                <thead>
                  <tr className="border-b-2 border-white text-[#E8C14B] bg-[#062B66]">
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
                  {indexedProfiles.length === 0 ? (
                    <tr>
                      <td
                        colSpan={board === 'ELO' ? 6 : 7}
                        className="py-10 px-4 text-center text-[9px] text-white/75"
                      >
                        {searchQuery.trim()
                          ? 'NO MATCHING PLAYERS IN LOADED STANDINGS.'
                          : 'NO PLAYERS REGISTERED YET — PLAY A MATCH TO POST YOUR RANK!'}
                      </td>
                    </tr>
                  ) : (
                    indexedProfiles.map(({ profile: p, rank }) => {
                      const isMe = myUid === p.uid || account?.id === p.uid;
                      const league = board === 'ELO' ? p.onlineLeague : p.careerLeague;
                      const favTeam = getTeamById(p.favoriteTeamId);
                      return (
                        <tr
                          key={p.uid}
                          className={`border-b border-white/20 ${
                            isMe ? 'bg-[#39B44A]/35' : 'hover:bg-[#062B66]'
                          }`}
                        >
                          <td className="py-2.5 px-2 text-[#E8C14B] tabular-nums">#{rank}</td>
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

            {hasMore ? (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t-2 border-white/25">
                <span className="text-[8px] text-white/75">
                  LOADED TOP {sortedProfiles.length} RANKED PLAYERS — MORE BEYOND #{sortedProfiles.length}
                </span>
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void handleLoadMore()}
                  className="rb-pixel-btn bg-[#39B44A] text-[#E8C14B] px-4 py-2 text-[8px] disabled:opacity-60"
                >
                  {loadingMore ? 'LOADING MORE...' : `LOAD NEXT 100 (PAST #${sortedProfiles.length})`}
                </button>
              </div>
            ) : (
              sortedProfiles.length > 100 && (
                <div className="pt-2 text-center text-[8px] text-[#E8C14B] border-t-2 border-white/25">
                  ALL {sortedProfiles.length} RANKED PLAYERS LOADED
                </div>
              )
            )}
          </div>
        </WireBox>
      </div>
    </div>
  );
};
