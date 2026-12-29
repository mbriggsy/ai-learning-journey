/** What to say when asked about cards, checks and peeks. */

import type { PolicyType } from '../../../shared/types';
import { possibleClaims, type Claim } from '../../../shared/table-talk';
import type { RoundRecord, SaidClaim, TableRecord } from '../types';
import { softPick, roll } from './random';
import { familyOdds, tableAfter, type Table } from './table';
import { CITIZEN } from './worlds';

type Drew = Extract<Claim, { kind: 'drew' }>;
type Handed = Extract<Claim, { kind: 'handed' }>;
const VIRTUOUS_CARDS = 6;
const CORRUPT_CARDS = 11;

/** Could three cards drawn that round have held this many corrupt, given every card on the board? */
export function drawFits(record: TableRecord, round: number, corrupt: number): boolean {
  let good = 0;
  let bad = 0;
  for (const r of record.rounds) {
    if (r.round >= round) break;
    if (r.enacted === 'good' || r.autoEnacted === 'good') good++;
    if (r.enacted === 'bad' || r.autoEnacted === 'bad') bad++;
  }
  return 3 - corrupt <= VIRTUOUS_CARDS - good && corrupt <= CORRUPT_CARDS - bad;
}

export function mayorStories(record: TableRecord, round: number, enacted: PolicyType): Drew[] {
  return possibleClaims('drew', enacted).filter(
    (c): c is Drew => c.kind === 'drew' && drawFits(record, round, c.corrupt),
  );
}

export function commissionerStories(enacted: PolicyType): Handed[] {
  return possibleClaims('handed', enacted) as Handed[];
}

/** What the other half of a government would say, by whether they're ours. */
function commissionerWouldSay(ours: boolean, h: number, enacted: PolicyType, mayorSaid: Drew | null): Handed {
  if (!ours) return { kind: 'handed', corrupt: h as 0 | 1 | 2 };
  if (enacted === 'bad') return { kind: 'handed', corrupt: 2 };
  return { kind: 'handed', corrupt: mayorSaid ? mayorSaid.gave : (h as 0 | 1) };
}

function mayorWouldSay(ours: boolean, h: number, enacted: PolicyType, record: TableRecord, round: number): Drew {
  const honest: Drew = enacted === 'bad' && h === 2 ? { kind: 'drew', corrupt: 3, gave: 2 }
    : h === 1 ? { kind: 'drew', corrupt: 2, gave: 1 } : { kind: 'drew', corrupt: 1, gave: 0 };
  if (!ours || enacted === 'good') return honest;
  return drawFits(record, round, 3) ? { kind: 'drew', corrupt: 3, gave: 2 } : honest;
}

/** A Mayor who drew corrupt cards and says they discarded none of them has confessed. */
const plausible = (c: Drew): boolean => c.gave === Math.max(0, c.corrupt - 1);

const already = (record: TableRecord, round: number, speakerId: string, kind: Claim['kind']) =>
  record.claims.find((c) => c.round === round && c.speakerId === speakerId && c.claim.kind === kind)?.claim ?? null;

export interface Told<T> { claim: T; worth: number }

/** The best thing a mob Mayor could say, and the family's odds after saying it. */
export function mobMayorStory(t: Table, r: RoundRecord, h: number, enacted: PolicyType, partner: number): Told<Drew> {
  const good = t.good + (r.enacted === null && enacted === 'good' ? 1 : 0);
  const corrupt = t.corrupt + (r.enacted === null && enacted === 'bad' ? 1 : 0);
  const partnerId = t.ids[partner];
  const heard = already(t.view.record, r.round, partnerId, 'handed') ?? already(t.view.record, r.round, partnerId, 'silent');
  const ours = t.mine.mob[partner];
  const told = mayorStories(t.view.record, r.round, enacted).filter(plausible).map((claim) => {
    const me: SaidClaim = { round: r.round, speakerId: t.view.meId, claim };
    const after = (extra: SaidClaim[]) => familyOdds(t, tableAfter(t, { enacted }, r.round, [me, ...extra]), good, corrupt, enacted === 'bad' ? t.me : -1);
    if (heard) return { claim, worth: after([]) };
    let worth = 0;
    for (const [isOurs, p] of [[true, ours], [false, 1 - ours]] as const) {
      if (p < 0.02) continue;
      worth += p * after([{ round: r.round, speakerId: partnerId, claim: commissionerWouldSay(isOurs, h, enacted, claim) }]);
    }
    return { claim, worth };
  });
  return pick(t, told, `drew${r.round}`);
}

/** The same for a mob Commissioner. */
export function mobCommissionerStory(t: Table, r: RoundRecord, h: number, enacted: PolicyType): Told<Handed> {
  const good = t.good + (r.enacted === null && enacted === 'good' ? 1 : 0);
  const corrupt = t.corrupt + (r.enacted === null && enacted === 'bad' ? 1 : 0);
  const mayor = t.ids.indexOf(r.mayorId);
  const heard = already(t.view.record, r.round, r.mayorId, 'drew') ?? already(t.view.record, r.round, r.mayorId, 'silent');
  const ours = t.mine.mob[mayor];
  // "I was handed one of each and enacted the corrupt one" is a confession.
  const told = commissionerStories(enacted).filter((c) => enacted === 'good' || c.corrupt === 2).map((claim) => {
    const me: SaidClaim = { round: r.round, speakerId: t.view.meId, claim };
    const after = (extra: SaidClaim[]) => familyOdds(t, tableAfter(t, { enacted }, r.round, [me, ...extra]), good, corrupt, enacted === 'bad' ? mayor : -1);
    if (heard) return { claim, worth: after([]) };
    let worth = 0;
    for (const [isOurs, p] of [[true, ours], [false, 1 - ours]] as const) {
      if (p < 0.02) continue;
      worth += p * after([{ round: r.round, speakerId: r.mayorId, claim: mayorWouldSay(isOurs, h, enacted, t.view.record, r.round) }]);
    }
    return { claim, worth };
  });
  return pick(t, told, `handed${r.round}`);
}

function pick<T>(t: Table, told: Told<T>[], why: string): Told<T> {
  return told[softPick(told.map((x) => x.worth), t.tuning.loose, roll(t.view.seed, why))];
}

/** Answer a question about my own cards, check or peek. */
export function answer(t: Table, ask: 'drew' | 'handed' | 'checked' | 'peeked', round: number): Claim {
  const { record, own, meId } = t.view;
  const before = already(record, round, meId, ask);
  if (before) return before;
  const r = record.rounds.find((x) => x.round === round);
  if (!r) return { kind: 'silent' };

  if (ask === 'drew' || ask === 'handed') {
    const hand = own.hands.find((x) => x.round === round && x.as === (ask === 'drew' ? 'mayor' : 'commissioner'));
    if (!hand || !r.enacted) return { kind: 'silent' };
    const saw = hand.saw.filter((c) => c === 'bad').length;
    const gave = saw - (hand.discarded === 'bad' ? 1 : 0);
    if (t.role !== CITIZEN) {
      return ask === 'drew'
        ? mobMayorStory(t, r, gave, r.enacted, t.ids.indexOf(r.nomineeId ?? '')).claim
        : mobCommissionerStory(t, r, saw, r.enacted).claim;
    }
    return ask === 'drew'
      ? { kind: 'drew', corrupt: saw as 0 | 1 | 2 | 3, gave: gave as 0 | 1 | 2 }
      : { kind: 'handed', corrupt: saw as 0 | 1 | 2 };
  }

  if (ask === 'checked') {
    const targetId = r.power === 'investigate' ? r.powerTargetId : null;
    const check = own.checks.find((c) => c.targetId === targetId) ?? own.checks.find((c) => c.round === round);
    if (!check) return { kind: 'silent' };
    if (t.role === CITIZEN) return { kind: 'checked', targetId: check.targetId, says: check.result };
    const options = (['citizen', 'mob'] as const).map((says) => ({ kind: 'checked' as const, targetId: check.targetId, says }));
    const worth = options.map((claim) =>
      familyOdds(t, tableAfter(t, null, round, [{ round, speakerId: meId, claim }]), t.good, t.corrupt));
    return options[softPick(worth, t.tuning.loose, roll(t.view.seed, 'checked', round))];
  }

  const peek = own.peeks.find((p) => p.round === round);
  if (!peek) return { kind: 'silent' };
  const real = peek.cards.filter((c) => c === 'bad').length;
  if (t.role === CITIZEN) return { kind: 'peeked', corrupt: real as 0 | 1 | 2 | 3 };
  // A peek is checked by the very next draw, so a lie has to be one card, not three.
  const lie = real + (roll(t.view.seed, 'peek-way', round) < 0.5 ? 1 : -1);
  const lies = roll(t.view.seed, 'peek-lie', round) < 0.3 && lie >= 0 && lie <= 3 && drawFits(record, round + 1, lie);
  return { kind: 'peeked', corrupt: (lies ? lie : real) as 0 | 1 | 2 | 3 };
}
