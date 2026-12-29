/**
 * What this bot would like to say.
 *
 * Everything here runs on the cover story: what an honest player in this chair,
 * having said what this bot has said, would believe. So citizens and mob speak
 * up in the same spots, for the same kinds of reasons. Mob only lean a little
 * on WHO, when two names are nearly as good.
 */

import type { Claim } from '../../../shared/table-talk';
import { governmentClaims, reasonHolds } from '../record';
import type { Persona, Reason, SaidClaim, SpeechAct, SpeechIntent, TalkMoment } from '../types';
import { roll } from './random';
import { answer } from './stories';
import type { Table } from './table';
import { CITIZEN, mobCount } from './worlds';

interface Voiced {
  act: SpeechAct;
  target?: number;
  reason?: Reason | null;
  claim?: Claim;
  urgency: number;
}

export function speakUp(t: Table, moment: TalkMoment, persona: Persona): SpeechIntent[] {
  const said = say(t, moment, persona);
  return said.map((v): SpeechIntent => {
    const targetId = v.target === undefined ? null : t.ids[v.target];
    // Pointing a finger, or vouching, is itself something the table hears and weighs.
    const claim = v.claim
      ?? (v.act === 'accuse' && targetId ? { kind: 'accuse' as const, targetId } : null)
      ?? (v.act === 'vouch' && targetId ? { kind: 'vouch' as const, targetId } : null);
    return {
      act: v.act,
      speakerId: t.view.meId,
      targetId,
      claim,
      reason: v.reason ?? null,
      urgency: Math.round(Math.min(1, Math.max(0, v.urgency)) * 1000) / 1000,
    };
  });
}

function say(t: Table, moment: TalkMoment, persona: Persona): Voiced[] {
  if (t.me < 0) return [];
  if (moment.kind === 'asked') {
    const claim = answer(t, moment.ask, moment.round);
    return [{ act: 'claim', target: claim.kind === 'checked' ? t.ids.indexOf(claim.targetId) : undefined, claim, urgency: 1 }];
  }
  if (moment.kind === 'game-over') return afterwards(t, persona);
  if (moment.kind === 'executed' && moment.targetId === t.view.meId) return [{ act: 'last-words', urgency: 1 }];
  if (!t.alive[t.me]) return [];

  const lines = (() => {
    switch (moment.kind) {
      case 'policy-enacted': return enacted(t, moment.round);
      case 'claims-in': return claimsIn(t, moment.round);
      case 'nominated': return nominated(t, moment.round);
      case 'election-failed': return idle(t, 0.3);
      case 'heard': return heard(t, moment.said);
      case 'power-used': return powerUsed(t, moment.round);
      case 'executed': return executed(t, t.ids.indexOf(moment.targetId));
    }
  })();
  return lines.map((v) => ({ ...v, urgency: temper(t, moment, persona, v) })).filter((v) => v.urgency >= 0.12);
}

/** Chatty people jump in more, hot-headed ones point fingers more. Nothing here knows my role. */
function temper(t: Table, moment: TalkMoment, persona: Persona, v: Voiced): number {
  const pointed = v.act === 'accuse' || v.act === 'needle' || v.act === 'defend-self';
  const mood = 0.75 + 0.25 * persona.chatty + (pointed ? 0.25 * (persona.hotHeaded - 0.5) : 0);
  const jitter = 0.9 + 0.2 * roll(t.view.seed, 'mood', moment.kind, t.view.state.round, t.view.record.claims.length);
  // What really matters gets said by anyone.
  return v.urgency >= 0.9 ? v.urgency : Math.min(0.89, v.urgency * mood * jitter);
}

// ── Suspicion and reasons ──────────────────────────────────────────

const usual = (t: Table): number => mobCount(t.n) / (t.n - 1);
const suspicion = (t: Table, i: number): number => t.cover.mob[i];
/** Who to go for, when it's close: nobody goes after their own first. */
const appeal = (t: Table, i: number): number => suspicion(t, i) - (t.role === CITIZEN ? 0 : 0.08 * t.mine.mob[i]);

const inGovernment = (t: Table, r: { mayorId: string; nomineeId: string | null }, i: number): boolean =>
  r.mayorId === t.ids[i] || r.nomineeId === t.ids[i];

/** The best true thing to hold against someone, or for them. Newer and stronger first. */
function because(t: Table, i: number, side: 'against' | 'for', prefer?: Reason['kind']): Reason | null {
  const { record, meId } = t.view;
  const id = t.ids[i];
  const found: { reason: Reason; weight: number }[] = [];
  const now = t.view.state.round;
  const add = (reason: Reason, weight: number): void => {
    // Old news fades: arguing about round 2 in round 7 is dull.
    const fresh = 0.12 * Math.min(8, now - reason.round);
    const pet = reason.kind === prefer ? 0.5 : 0;
    found.push({ reason, weight: weight + pet - fresh + 0.15 * roll(t.view.seed, reason.kind, reason.round, id, now) });
  };
  for (const r of record.rounds) {
    const theirs = r.passed === true && inGovernment(t, r, i);
    if (side === 'for') {
      if (theirs && r.enacted === 'good') add({ kind: 'enacted-virtuous', round: r.round }, 0.7);
      continue;
    }
    if (theirs && r.enacted === 'bad') add({ kind: 'enacted-corrupt', round: r.round }, 0.7);
    if (theirs) add({ kind: 'claims-clash', round: r.round }, 1.1);
    if (r.votes?.[id] === 'approve' && !theirs) {
      add({ kind: 'approved-corrupt', round: r.round, playerId: id }, r.votes[meId] === 'approve' ? 0.1 : 0.4);
    }
    if (r.mayorId === id && r.nomineeId && r.nomineeId !== meId) {
      add({ kind: 'nominated-dirty', round: r.round, playerId: id, nomineeId: r.nomineeId }, 0.45);
    }
  }
  for (const { round, speakerId, claim } of record.claims) {
    if (claim.kind === 'checked' && claim.targetId === id) {
      if ((claim.says === 'mob') !== (side === 'against')) continue;
      const by = t.ids.indexOf(speakerId);
      const trusted = speakerId === meId || (by >= 0 && suspicion(t, by) < 0.5);
      add({ kind: 'checked-by', round, byId: speakerId, targetId: id, says: claim.says }, trusted ? 1.3 : 0.2);
    }
    if (side === 'for') continue;
    if (claim.kind === 'checked' && speakerId === id && claim.targetId === meId && claim.says === 'mob') {
      // They said it about me, and I know better.
      add({ kind: 'checked-by', round, byId: id, targetId: meId, says: 'mob' }, 1.4);
    }
    if (claim.kind === 'silent' && speakerId === id && t.view.state.round - round <= 2) add({ kind: 'stayed-silent', round, playerId: id }, 0.75);
    if (claim.kind === 'accuse' && claim.targetId === id && speakerId !== meId) {
      add({ kind: 'accused-by', round, playerId: speakerId, targetId: id }, 0.05);
    }
  }
  const best = found
    .filter((f) => reasonHolds(f.reason, record))
    .sort((a, b) => b.weight - a.weight)[0];
  return best?.reason ?? null;
}

const lately = (t: Table, target: number): boolean =>
  t.view.record.claims.some(
    (c) => c.speakerId === t.view.meId && c.claim.kind === 'accuse' && c.claim.targetId === t.ids[target]
      && c.round >= t.view.state.round - 1,
  );

/** Go after someone as hard as the evidence allows. Null if there's nothing true to say. */
function goFor(t: Table, i: number, base: number, prefer?: Reason['kind']): Voiced | null {
  const reason = because(t, i, 'against', prefer);
  if (!reason) return null;
  const over = suspicion(t, i) - usual(t);
  const sure = over > 0.18 && suspicion(t, i) >= 0.5;
  const urgency = base + Math.max(0, over) * 0.8 - (lately(t, i) ? 0.25 : 0);
  return { act: sure ? 'accuse' : 'needle', target: i, reason, urgency };
}

const only = (...lines: (Voiced | null)[]): Voiced[] => lines.filter((v): v is Voiced => v !== null);

function worst(t: Table, seats?: number[]): number {
  const pool = (seats ?? t.ids.map((_, i) => i)).filter((i) => i >= 0 && i !== t.me && t.alive[i]);
  return pool.length === 0 ? -1 : pool.reduce((a, b) => (appeal(t, b) > appeal(t, a) ? b : a));
}

// ── The moments ────────────────────────────────────────────────────

/** Nothing new on the table: air the strongest suspicion, if it is one. */
function idle(t: Table, base: number): Voiced[] {
  const i = worst(t);
  if (i < 0 || suspicion(t, i) < usual(t) + 0.08) return [];
  return only(goFor(t, i, base));
}

function enacted(t: Table, round: number): Voiced[] {
  const r = t.view.record.rounds.find((x) => x.round === round);
  const policy = r?.enacted ?? r?.autoEnacted;
  if (!r || !policy) return [];
  const mine = inGovernment(t, r, t.me);
  const reason: Reason | null = r.enacted ? { kind: policy === 'good' ? 'enacted-virtuous' : 'enacted-corrupt', round } : null;
  return [{ act: policy === 'good' ? 'react-good' : 'react-bad', reason, urgency: (policy === 'good' ? 0.4 : 0.5) - (mine ? 0.2 : 0) }];
}

function claimsIn(t: Table, round: number): Voiced[] {
  const { record, meId } = t.view;
  const r = record.rounds.find((x) => x.round === round);
  if (!r?.enacted || !r.nomineeId) return [];
  const mayor = t.ids.indexOf(r.mayorId);
  const commissioner = t.ids.indexOf(r.nomineeId);
  const { drew, handed } = governmentClaims(record, r);
  const clash = drew !== null && handed !== null && drew.gave !== handed.corrupt;
  const silent = (i: number) => record.claims.some((c) => c.round === round && c.speakerId === t.ids[i] && c.claim.kind === 'silent');

  if (inGovernment(t, r, t.me)) {
    const partner = mayor === t.me ? commissioner : mayor;
    // One of us is lying about the cards, and I say it isn't me.
    if (clash) return [{ act: 'accuse', target: partner, reason: { kind: 'claims-clash', round }, urgency: 0.98 }];
    const cornered = r.enacted === 'bad' && (mayor === t.me ? drew?.gave === 1 : drew === null);
    if (cornered) {
      const reason: Reason = silent(partner)
        ? { kind: 'stayed-silent', round, playerId: t.ids[partner] }
        : { kind: 'enacted-corrupt', round };
      return [{ act: mayor === t.me ? 'accuse' : 'needle', target: partner, reason, urgency: 0.85 }];
    }
    if (r.enacted === 'good') {
      return suspicion(t, partner) < usual(t)
        ? [{ act: 'vouch', target: partner, reason: { kind: 'enacted-virtuous', round }, urgency: 0.35 }]
        : [];
    }
    return only(goFor(t, partner, 0.2, 'enacted-corrupt'));
  }

  const target = worst(t, [mayor, commissioner]);
  const other = target === mayor ? commissioner : mayor;
  if (clash) {
    const gap = Math.abs(suspicion(t, mayor) - suspicion(t, commissioner));
    const reason: Reason = { kind: 'claims-clash', round };
    if (suspicion(t, target) >= 0.5 || gap > 0.1) {
      const sideWith = roll(t.view.seed, 'side', round) < 0.35;
      return [sideWith
        ? { act: 'back', target: other, reason, urgency: 0.55 + 0.4 * gap }
        : { act: 'accuse', target, reason, urgency: 0.6 + 0.4 * gap }];
    }
    return [{ act: 'needle', target, reason, urgency: 0.55 }];
  }
  const quiet = [mayor, commissioner].find(silent);
  if (quiet !== undefined && r.enacted === 'bad') {
    return only(goFor(t, quiet, 0.5, 'stayed-silent'));
  }
  if (r.enacted === 'bad') return only(goFor(t, target, 0.35, 'enacted-corrupt'));
  if (suspicion(t, other) < usual(t) - 0.1) {
    return [{ act: 'vouch', target: other, reason: { kind: 'enacted-virtuous', round }, urgency: 0.35 }];
  }
  return idle(t, 0.15).filter((v) => v.target === undefined || meId !== t.ids[v.target]);
}

function nominated(t: Table, round: number): Voiced[] {
  const r = t.view.record.rounds.find((x) => x.round === round);
  const nominee = t.ids.indexOf(r?.nomineeId ?? '');
  const mayor = t.ids.indexOf(r?.mayorId ?? '');
  if (!r || nominee < 0) return [];
  if (mayor === t.me) return [{ act: 'nominate', target: nominee, reason: because(t, nominee, 'for'), urgency: 0.7 }];
  const pool = nominee === t.me ? [mayor] : [nominee, mayor];
  const target = worst(t, pool);
  if (target < 0 || suspicion(t, target) < usual(t) + 0.08) {
    const reason = nominee === t.me ? null : because(t, nominee, 'for');
    return reason && suspicion(t, nominee) < usual(t) - 0.12
      ? [{ act: 'vouch', target: nominee, reason, urgency: 0.3 }]
      : [];
  }
  return only(goFor(t, target, 0.35, target === mayor ? 'nominated-dirty' : undefined));
}

function heard(t: Table, { round, speakerId, claim }: SaidClaim): Voiced[] {
  const from = t.ids.indexOf(speakerId);
  if (from < 0 || from === t.me || !('targetId' in claim)) return [];
  const about = t.ids.indexOf(claim.targetId);
  if (about < 0) return [];
  const hostile = claim.kind === 'accuse' || (claim.kind === 'checked' && claim.says === 'mob');

  if (about === t.me) {
    if (!hostile) return [];
    const times = t.view.record.claims.filter(
      (c) => c.speakerId === speakerId && c.claim.kind === 'accuse' && c.claim.targetId === t.view.meId,
    ).length;
    const reason: Reason | null = claim.kind === 'checked'
      ? { kind: 'checked-by', round, byId: speakerId, targetId: t.view.meId, says: 'mob' }
      : because(t, from, 'against')
        ?? because(t, t.me, 'for')
        ?? { kind: 'accused-by', round, playerId: speakerId, targetId: t.view.meId };
    return reasonHolds(reason, t.view.record)
      ? [{ act: 'defend-self', target: from, reason, urgency: claim.kind === 'checked' ? 0.97 : 0.9 - 0.2 * Math.max(0, times - 1) }]
      : [];
  }

  const them = suspicion(t, about);
  const speaker = suspicion(t, from);
  if (hostile) {
    if (them > speaker + 0.1 && them > usual(t)) {
      const reason = because(t, about, 'against');
      return only(reason && { act: 'back', target: from, reason, urgency: 0.3 + 0.4 * (them - speaker) });
    }
    if (speaker > them + 0.1) {
      const defence = because(t, about, 'for');
      if (defence && speaker < usual(t) + 0.15) {
        return [{ act: 'back', target: about, reason: defence, urgency: 0.3 + 0.4 * (speaker - them) }];
      }
      return only(goFor(t, from, 0.25));
    }
    return [];
  }
  // Someone vouched for a player I don't trust at all.
  if (them > usual(t) + 0.2) return only(goFor(t, about, 0.25));
  return [];
}

function powerUsed(t: Table, round: number): Voiced[] {
  const r = t.view.record.rounds.find((x) => x.round === round);
  if (r?.power !== 'special-nomination' || !r.powerTargetId) return [];
  const chosen = t.ids.indexOf(r.powerTargetId);
  if (r.mayorId === t.view.meId || chosen === t.me || suspicion(t, chosen) < usual(t) + 0.08) return [];
  return only(goFor(t, chosen, 0.3));
}

function executed(t: Table, victim: number): Voiced[] {
  const r = [...t.view.record.rounds].reverse().find((x) => x.power === 'execution' && x.powerTargetId === t.ids[victim]);
  const shooter = t.ids.indexOf(r?.mayorId ?? '');
  if (victim < 0 || shooter === t.me) return [];
  // Somebody at this table was just shot: that comes first. Blame can follow.
  if (suspicion(t, victim) > usual(t)) return [{ act: 'react-good', target: victim, urgency: 0.9 }];
  const sendOff: Voiced = { act: 'react-bad', target: victim, urgency: 0.9 };
  return only(sendOff, shooter >= 0 && suspicion(t, shooter) > usual(t) ? goFor(t, shooter, 0.4) : null);
}

function afterwards(t: Table, persona: Persona): Voiced[] {
  const role = t.view.state.players.find((p) => p.id === t.view.meId);
  // The voice has lines for the end of the night that suit either side.
  const wasMob = role && 'role' in role ? role.role !== 'citizen' : t.role !== CITIZEN;
  const wasBoss = role && 'role' in role ? role.role === 'mob-boss' : false;
  const weight = 0.4 + 0.3 * persona.chatty;
  if (wasMob) return [{ act: 'confess', ...(bestLie(t) ?? {}), urgency: wasBoss ? 0.95 : weight + 0.1 }];
  return [{ act: 'confess', reason: grudge(t), urgency: weight }];
}

/** I was innocent, and somebody pointed at me. People first: they enjoy being reminded. */
function grudge(t: Table): Reason | null {
  const { record, meId, state } = t.view;
  const at = record.claims.filter((c) => c.claim.kind === 'accuse' && c.claim.targetId === meId);
  const isAI = (id: string) => state.players.some((p) => p.id === id && p.isAI);
  const last = at.filter((c) => !isAI(c.speakerId)).at(-1) ?? at.at(-1);
  return last ? { kind: 'accused-by', round: last.round, playerId: last.speakerId, targetId: meId } : null;
}

/** The lie of mine worth owning up to now that every role is face up. Null if I got by on the truth. */
function bestLie(t: Table): Pick<Voiced, 'target' | 'claim'> | null {
  const { record, own, meId, state } = t.view;
  const corrupt = (cards: readonly string[]): number => cards.filter((c) => c === 'bad').length;
  const isMob = (id: string): boolean | null => {
    const p = state.players.find((x) => x.id === id);
    return p && 'role' in p ? p.role !== 'citizen' : null;
  };
  /** How good the story is, or 0 if it was true (or I can't tell). */
  const worth = ({ round, claim }: SaidClaim): number => {
    switch (claim.kind) {
      case 'checked': {
        const check = own.checks.find((c) => c.targetId === claim.targetId);
        return check && check.result !== claim.says ? 4 : 0;
      }
      case 'drew': {
        const hand = own.hands.find((h) => h.round === round && h.as === 'mayor');
        if (!hand?.discarded) return 0;
        const saw = corrupt(hand.saw);
        return saw !== claim.corrupt || saw - corrupt([hand.discarded]) !== claim.gave ? 3 : 0;
      }
      case 'handed': {
        const hand = own.hands.find((h) => h.round === round && h.as === 'commissioner');
        return hand && corrupt(hand.saw) !== claim.corrupt ? 3 : 0;
      }
      case 'peeked': {
        const peek = own.peeks.find((p) => p.round === round);
        return peek && corrupt(peek.cards) !== claim.corrupt ? 2 : 0;
      }
      case 'accuse': return isMob(claim.targetId) === false ? 1 : 0;
      case 'vouch': return isMob(claim.targetId) === true ? 1 : 0;
      default: return 0;
    }
  };
  let best: { said: SaidClaim; worth: number } | null = null;
  for (const said of record.claims) {
    if (said.speakerId !== meId) continue;
    const w = worth(said);
    // The latest of the best: it's the one people remember.
    if (w > 0 && w >= (best?.worth ?? 0)) best = { said, worth: w };
  }
  if (!best) return null;
  const { claim } = best.said;
  return { claim, target: 'targetId' in claim ? t.ids.indexOf(claim.targetId) : undefined };
}
