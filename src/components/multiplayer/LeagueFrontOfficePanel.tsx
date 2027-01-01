import React, { useMemo, useState } from 'react';
import {
  CustomLeague,
  cutLeagueRosterPlayer,
  ensureLeagueFrontOfficeData,
  makeLeagueDraftPick,
  proposeLeagueTrade,
  respondToLeagueTrade,
  signLeagueFreeAgent,
  startLeagueDraft,
} from '../../services/leaguesService';
import { retroAudio } from '../../audio/retroAudio';

interface LeagueFrontOfficePanelProps {
  league: CustomLeague;
  accountId: string;
  onLeagueUpdated: (next: CustomLeague, notice: string) => void;
}

type FoTab = 'DRAFT' | 'TRADES' | 'FA' | 'ROSTER';

export const LeagueFrontOfficePanel: React.FC<LeagueFrontOfficePanelProps> = ({
  league,
  accountId,
  onLeagueUpdated,
}) => {
  const readyLeague = useMemo(() => ensureLeagueFrontOfficeData(league), [league]);

  const availableTabs: FoTab[] = useMemo(() => {
    const t: FoTab[] = [];
    if (readyLeague.allowDrafts) t.push('DRAFT');
    if (readyLeague.allowTrades) t.push('TRADES');
    if (readyLeague.allowFreeAgency) t.push('FA');
    t.push('ROSTER');
    return t;
  }, [readyLeague.allowDrafts, readyLeague.allowTrades, readyLeague.allowFreeAgency]);

  const [foTab, setFoTab] = useState<FoTab>(() => availableTabs[0] ?? 'ROSTER');
  const activeFoTab: FoTab = availableTabs.includes(foTab) ? foTab : (availableTabs[0] ?? 'ROSTER');

  const myMember = readyLeague.members.find((m) => m.accountId === accountId) ?? null;
  const otherMembers = readyLeague.members.filter((m) => m.accountId !== accountId);

  const [tradePartnerId, setTradePartnerId] = useState<string>(otherMembers[0]?.accountId ?? '');
  const [offerPlayerId, setOfferPlayerId] = useState<string>('');
  const [wantPlayerId, setWantPlayerId] = useState<string>('');

  const resolvedPartner =
    otherMembers.find((m) => m.accountId === tradePartnerId) ?? otherMembers[0] ?? null;
  const myRoster = myMember?.roster ?? [];
  const partnerRoster = resolvedPartner?.roster ?? [];
  const selectedOfferId = myRoster.some((p) => p.id === offerPlayerId)
    ? offerPlayerId
    : (myRoster[0]?.id ?? '');
  const selectedWantId = partnerRoster.some((p) => p.id === wantPlayerId)
    ? wantPlayerId
    : (partnerRoster[0]?.id ?? '');

  const draft = readyLeague.draft;
  const onClockId =
    draft && draft.active && !draft.completed
      ? draft.orderAccountIds[draft.currentPickIndex]
      : null;
  const onClockMember = onClockId
    ? readyLeague.members.find((m) => m.accountId === onClockId)
    : null;
  const isMyPick = onClockId === accountId;

  const myCap = myMember?.capSpace ?? 25;
  const freeAgents = readyLeague.freeAgents ?? [];
  const tradeOffers = readyLeague.tradeOffers ?? [];

  return (
    <div className="space-y-4">
      <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {availableTabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                retroAudio.play('click');
                setFoTab(t);
              }}
              className={`rb-pixel-btn px-3 py-1.5 text-[8px] ${
                activeFoTab === t ? 'bg-[#E8C14B] text-black' : 'bg-[#4A325A] text-white'
              }`}
            >
              {t === 'FA' ? 'FREE AGENCY' : t === 'ROSTER' ? 'MY ROSTER' : t}
            </button>
          ))}
        </div>
        {myMember && (
          <div className="text-[8px] text-[#4ADE80] tabular-nums">
            CAP: ${myCap}M · OFF {myMember.snapshot.offenseRating} / DEF{' '}
            {myMember.snapshot.defenseRating}
          </div>
        )}
      </div>

      {/* DRAFT */}
      {activeFoTab === 'DRAFT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/25 pb-2">
              <span className="text-[10px] text-[#E8C14B]">LEAGUE SNAKE DRAFT (2 RDS)</span>
              {!draft?.active && (
                <button
                  type="button"
                  onClick={() => {
                    const updated = startLeagueDraft(readyLeague);
                    retroAudio.play('success');
                    onLeagueUpdated(
                      updated,
                      draft?.completed
                        ? 'NEW DRAFT CLASS STARTED!'
                        : 'LEAGUE DRAFT STARTED!'
                    );
                  }}
                  className="rb-pixel-btn px-3 py-1.5 bg-[#39B44A] text-[#E8C14B] text-[8px]"
                >
                  {draft?.completed ? 'START NEW DRAFT' : 'START DRAFT ▶'}
                </button>
              )}
            </div>

            {!draft ? (
              <div className="text-[8px] text-white/75 py-6 text-center">
                {readyLeague.members.length < 2
                  ? 'ADD AT LEAST 2 TEAMS TO RUN A DRAFT.'
                  : 'NO DRAFT ACTIVE YET. PRESS START DRAFT TO BEGIN A 2-ROUND SNAKE DRAFT.'}
              </div>
            ) : draft.completed ? (
              <div className="text-[8px] text-[#4ADE80] py-4 text-center">
                DRAFT COMPLETE ({draft.picks.length} PICKS MADE). ROSTERS UPDATED!
              </div>
            ) : (
              <>
                <div
                  className={`border-2 px-3 py-2 text-[8px] ${
                    isMyPick
                      ? 'bg-[#4A325A] border-[#E8C14B] text-[#E8C14B]'
                      : 'bg-[#2E1A39] border-white/40 text-white/80'
                  }`}
                >
                  PICK #{draft.currentPickIndex + 1} OF {draft.orderAccountIds.length} · ON THE
                  CLOCK: {(onClockMember?.handle ?? 'TEAM').toUpperCase()}
                  {isMyPick ? ' (YOUR PICK!)' : ''}
                </div>

                <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
                  {draft.prospects.map((p) => (
                    <div
                      key={p.id}
                      className="border border-white/30 bg-[#4A325A]/50 px-3 py-2 flex items-center justify-between gap-2 text-[8px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[#E8C14B] w-7 shrink-0">{p.pos}</span>
                        <span className="text-white truncate">{p.name.toUpperCase()}</span>
                        <span className="text-white/60 text-[7px]">AGE {p.age}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-[#4ADE80]">{p.ovr} OVR</span>
                        <span className="text-white/70">${p.salary}M</span>
                        <button
                          type="button"
                          disabled={!isMyPick}
                          onClick={() => {
                            const res = makeLeagueDraftPick(readyLeague, accountId, p.id);
                            if (!res.ok) {
                              retroAudio.play('error');
                              onLeagueUpdated(res.league, res.reason ?? 'PICK FAILED.');
                              return;
                            }
                            retroAudio.play('success');
                            onLeagueUpdated(
                              res.league,
                              `DRAFTED ${p.pos} ${p.name.toUpperCase()} (${p.ovr} OVR)!`
                            );
                          }}
                          className={`rb-pixel-btn px-2.5 py-1 text-[7px] ${
                            isMyPick
                              ? 'bg-[#39B44A] text-[#E8C14B]'
                              : 'bg-[#2E1A39] text-white/40 cursor-not-allowed'
                          }`}
                        >
                          DRAFT
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-2">
            <div className="text-[9px] text-[#E8C14B] border-b-2 border-white/25 pb-2">
              DRAFT BOARD ({draft?.picks.length ?? 0})
            </div>
            {!draft || draft.picks.length === 0 ? (
              <div className="text-[8px] text-white/65 py-6 text-center">
                PICKS WILL APPEAR HERE.
              </div>
            ) : (
              <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
                {draft.picks.map((pk) => (
                  <div
                    key={pk.pickNumber}
                    className={`border px-2.5 py-1.5 flex items-center justify-between text-[7px] ${
                      pk.accountId === accountId
                        ? 'bg-[#4A325A] border-[#E8C14B]'
                        : 'border-white/25'
                    }`}
                  >
                    <span className="truncate">
                      <span className="text-[#E8C14B] mr-1.5">#{pk.pickNumber}</span>
                      {pk.handle.toUpperCase()} → {pk.player.pos}{' '}
                      {pk.player.name.toUpperCase()}
                    </span>
                    <span className="text-[#4ADE80] tabular-nums shrink-0">
                      {pk.player.ovr}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TRADES */}
      {activeFoTab === 'TRADES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
            <div className="text-[10px] text-[#E8C14B] border-b-2 border-white/25 pb-2">
              PROPOSE TRADE
            </div>
            {!myMember || otherMembers.length === 0 ? (
              <div className="text-[8px] text-white/75 py-5 text-center">
                NEED AT LEAST 2 TEAMS TO PROPOSE TRADES.
              </div>
            ) : (
              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-[7px] text-white/70">TRADING PARTNER</span>
                  <select
                    value={resolvedPartner?.accountId ?? ''}
                    onChange={(e) => {
                      setTradePartnerId(e.target.value);
                      setWantPlayerId('');
                    }}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-white"
                  >
                    {otherMembers.map((m) => (
                      <option key={m.accountId} value={m.accountId}>
                        {m.handle.toUpperCase()}
                        {m.isCpu ? ' (CPU)' : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[7px] text-white/70">YOU SEND</span>
                  <select
                    value={selectedOfferId}
                    onChange={(e) => setOfferPlayerId(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-[#E8C14B]"
                  >
                    {myRoster.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.pos} {p.name.toUpperCase()} · {p.ovr} OVR (${p.salary}M)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[7px] text-white/70">YOU RECEIVE</span>
                  <select
                    value={selectedWantId}
                    onChange={(e) => setWantPlayerId(e.target.value)}
                    className="w-full bg-[#2E1A39] border-2 border-white px-2.5 py-2 text-[8px] text-[#4ADE80]"
                  >
                    {partnerRoster.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.pos} {p.name.toUpperCase()} · {p.ovr} OVR (${p.salary}M)
                      </option>
                    ))}
                  </select>
                </label>

                <div className="text-[7px] text-[#38BDF8]">
                  CPU TEAMS ACCEPT FAIR OFFERS (YOUR OVR WITHIN 4 OF THEIRS). HUMAN TEAMS
                  ACCEPT/DECLINE IN THEIR TRADE LOG.
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!resolvedPartner || !selectedOfferId || !selectedWantId) return;
                    const res = proposeLeagueTrade(
                      readyLeague,
                      accountId,
                      resolvedPartner.accountId,
                      selectedOfferId,
                      selectedWantId
                    );
                    if (!res.ok) {
                      retroAudio.play('error');
                      onLeagueUpdated(res.league, res.reason ?? 'TRADE FAILED.');
                      return;
                    }
                    retroAudio.play(res.status === 'DECLINED' ? 'error' : 'success');
                    onLeagueUpdated(
                      res.league,
                      res.status === 'ACCEPTED'
                        ? 'TRADE ACCEPTED — ROSTERS SWAPPED!'
                        : res.status === 'DECLINED'
                          ? 'CPU DECLINED — OFFER A HIGHER OVR PLAYER.'
                          : `TRADE OFFER SENT TO ${resolvedPartner.handle.toUpperCase()}.`
                    );
                  }}
                  className="rb-pixel-btn w-full py-2.5 bg-[#39B44A] text-[#E8C14B] text-[9px]"
                >
                  SEND TRADE OFFER ▶
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-2.5">
            <div className="text-[10px] text-[#E8C14B] border-b-2 border-white/25 pb-2">
              TRADE LOG ({tradeOffers.length})
            </div>
            {tradeOffers.length === 0 ? (
              <div className="text-[8px] text-white/65 py-6 text-center">
                NO TRADES YET.
              </div>
            ) : (
              <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
                {tradeOffers.map((tr) => {
                  const canRespond = tr.status === 'PENDING' && tr.toAccountId === accountId;
                  return (
                    <div
                      key={tr.id}
                      className="border border-white/30 bg-[#4A325A]/45 p-2.5 space-y-1.5 text-[7px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-white">
                          {tr.fromHandle.toUpperCase()} ⇄ {tr.toHandle.toUpperCase()}
                        </span>
                        <span
                          className={
                            tr.status === 'ACCEPTED'
                              ? 'text-[#4ADE80]'
                              : tr.status === 'DECLINED'
                                ? 'text-red-400'
                                : 'text-[#E8C14B]'
                          }
                        >
                          {tr.status}
                        </span>
                      </div>
                      <div className="text-white/80">
                        {tr.offerPlayerPos} {tr.offerPlayerName.toUpperCase()} ({tr.offerPlayerOvr})
                        {' '}FOR{' '}
                        {tr.wantPlayerPos} {tr.wantPlayerName.toUpperCase()} ({tr.wantPlayerOvr})
                      </div>
                      {canRespond && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              const next = respondToLeagueTrade(
                                readyLeague,
                                tr.id,
                                accountId,
                                true
                              );
                              retroAudio.play('success');
                              onLeagueUpdated(next, 'TRADE ACCEPTED!');
                            }}
                            className="rb-pixel-btn px-2.5 py-1 bg-[#39B44A] text-[#E8C14B] text-[7px]"
                          >
                            ACCEPT
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = respondToLeagueTrade(
                                readyLeague,
                                tr.id,
                                accountId,
                                false
                              );
                              retroAudio.play('click');
                              onLeagueUpdated(next, 'TRADE DECLINED.');
                            }}
                            className="rb-pixel-btn px-2.5 py-1 bg-[#2E1A39] text-white text-[7px]"
                          >
                            DECLINE
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* FREE AGENCY */}
      {activeFoTab === 'FA' && (
        <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/25 pb-2">
            <span className="text-[10px] text-[#E8C14B]">
              FREE AGENCY WIRE ({freeAgents.length})
            </span>
            <span className="text-[8px] text-[#4ADE80] tabular-nums">
              AVAILABLE CAP: ${myCap}M
            </span>
          </div>

          {!myMember ? (
            <div className="text-[8px] text-white/75 py-5 text-center">
              JOIN THIS LEAGUE TO SIGN FREE AGENTS.
            </div>
          ) : freeAgents.length === 0 ? (
            <div className="text-[8px] text-white/75 py-5 text-center">
              NO FREE AGENTS LEFT ON THE WIRE.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {freeAgents.map((fa) => {
                const canAfford = myCap >= fa.salary;
                return (
                  <div
                    key={fa.id}
                    className="border border-white/30 bg-[#4A325A]/50 px-3 py-2 flex items-center justify-between gap-2 text-[8px]"
                  >
                    <div className="min-w-0">
                      <div className="text-white truncate">
                        <span className="text-[#E8C14B] mr-1.5">{fa.pos}</span>
                        {fa.name.toUpperCase()}
                      </div>
                      <div className="text-[7px] text-white/65">
                        {fa.side} · AGE {fa.age} · ${fa.salary}M
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[#4ADE80] tabular-nums">{fa.ovr} OVR</span>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          const res = signLeagueFreeAgent(readyLeague, accountId, fa.id);
                          if (!res.ok) {
                            retroAudio.play('error');
                            onLeagueUpdated(res.league, res.reason ?? 'SIGN FAILED.');
                            return;
                          }
                          retroAudio.play('success');
                          onLeagueUpdated(
                            res.league,
                            `SIGNED ${fa.pos} ${fa.name.toUpperCase()} FOR $${fa.salary}M!`
                          );
                        }}
                        className={`rb-pixel-btn px-2.5 py-1 text-[7px] ${
                          canAfford
                            ? 'bg-[#39B44A] text-[#E8C14B]'
                            : 'bg-[#2E1A39] text-white/40 cursor-not-allowed'
                        }`}
                      >
                        SIGN
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MY ROSTER */}
      {activeFoTab === 'ROSTER' && (
        <div className="bg-[#2E1A39] border-2 border-white shadow-[3px_3px_0_#000] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/25 pb-2">
            <span className="text-[10px] text-[#E8C14B]">
              MY LEAGUE ROSTER ({myRoster.length})
            </span>
            <span className="text-[8px] text-[#4ADE80] tabular-nums">
              CAP: ${myCap}M
            </span>
          </div>
          {!myMember ? (
            <div className="text-[8px] text-white/75 py-5 text-center">
              JOIN THIS LEAGUE TO VIEW YOUR ROSTER.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {myRoster.map((pl) => (
                <div
                  key={pl.id}
                  className="border border-white/30 bg-[#4A325A]/50 px-3 py-2 flex items-center justify-between gap-2 text-[8px]"
                >
                  <div className="min-w-0">
                    <div className="text-white truncate">
                      <span className="text-[#E8C14B] mr-1.5">{pl.pos}</span>
                      {pl.name.toUpperCase()}
                    </div>
                    <div className="text-[7px] text-white/65">
                      {pl.side} · AGE {pl.age} · ${pl.salary}M
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[#4ADE80] tabular-nums">{pl.ovr} OVR</span>
                    {readyLeague.allowFreeAgency && myRoster.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = cutLeagueRosterPlayer(readyLeague, accountId, pl.id);
                          if (!res.ok) {
                            retroAudio.play('error');
                            onLeagueUpdated(res.league, res.reason ?? 'CANNOT CUT.');
                            return;
                          }
                          retroAudio.play('click');
                          onLeagueUpdated(
                            res.league,
                            `RELEASED ${pl.pos} ${pl.name.toUpperCase()} (+$${pl.salary}M CAP).`
                          );
                        }}
                        className="rb-pixel-btn px-2 py-1 bg-[#2E1A39] text-red-400 text-[7px]"
                      >
                        CUT
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
