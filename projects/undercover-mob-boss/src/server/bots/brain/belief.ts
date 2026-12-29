/**
 * Who is mob? Weighs every possible deal of the roles against everything the
 * table saw and said, plus whatever one observer knows for certain.
 *
 * The same code answers three questions, by changing the `Facts`:
 *  - what do I believe?                         (my real private facts)
 *  - what would an honest player in my chair say they believe? (the cover story)
 *  - what does the table think of me?           (no private facts, `me` = -1)
 */

import type { PolicyType } from '../../../shared/types';
import type { RoundRecord, TableRecord } from '../types';
import { commissionerStory, enactCorrupt, handOver, mayorStory, type Habits } from './habits';
import { BOSS, CITIZEN, SOLDIER, worldsFor, type RoleCode, type Worlds } from './worlds';

export interface Facts {
  /** Seat of the observer, or -1 for the table at large. */
  me: number;
  role: RoleCode | null;
  /** Fellow mob this observer was shown, or null if they were shown nothing. */
  allies: { seats: number[]; boss: number } | null;
  /** round -> corrupt cards drawn / handed over, where the observer knows. */
  drew: ReadonlyMap<number, number>;
  handed: ReadonlyMap<number, number>;
  checks: { target: number; mob: boolean }[];
  /** round -> corrupt cards in the next three, and the top card if known. */
  peeks: ReadonlyMap<number, { corrupt: number; top: PolicyType | null }>;
}

export const NO_FACTS: Facts = {
  me: -1, role: null, allies: null, drew: new Map(), handed: new Map(), checks: [], peeks: new Map(),
};

export interface Deck {
  /** Cards left to draw. */
  size: number;
  /** `odds[c]`: chance that `c` of them are corrupt. */
  odds: Float64Array;
  /** The next three cards, if someone looked and nothing was drawn since. */
  next: { by: number; corrupt: number; top: PolicyType | null; certain: boolean } | null;
}

export interface Belief {
  seats: number;
  worlds: Worlds;
  /** Chance of each deal. Sums to 1. */
  weights: Float64Array;
  mob: Float64Array;
  boss: Float64Array;
  deck: Deck;
}

const CORRUPT_CARDS = 11;
const ALL_CARDS = 17;

const CHOOSE: readonly (readonly number[])[] = Array.from({ length: ALL_CARDS + 1 }, (_, n) =>
  [0, 1, 2, 3].map((k) => (k > n ? 0 : k === 0 ? 1 : k === 1 ? n : k === 2 ? (n * (n - 1)) / 2 : (n * (n - 1) * (n - 2)) / 6)),
);

/** Chance of `k` corrupt in three cards from a deck of `size` holding `corrupt`. */
function drawThree(k: number, corrupt: number, size: number): number {
  const good = size - corrupt;
  if (good < 0 || size < 3 || k > corrupt || 3 - k > good) return 0;
  return (CHOOSE[corrupt][k] * CHOOSE[good][3 - k]) / CHOOSE[size][3];
}

/** Chance of each number of corrupt cards in the next Mayor's draw. */
export function nextDraw(deck: Deck, habits: Habits): number[] {
  const out = [0, 0, 0, 0];
  // A short deck may be reshuffled first, but the mix is much the same either way.
  for (let c = 0; c < deck.odds.length; c++) {
    if (deck.odds[c] > 0) for (let k = 0; k <= 3; k++) out[k] += deck.odds[c] * drawThree(k, c, deck.size);
  }
  if (deck.next) {
    const trust = deck.next.certain ? 1 : 0.8 - habits.slip;
    for (let k = 0; k <= 3; k++) out[k] = (k === deck.next.corrupt ? trust : 0) + (1 - trust) * out[k];
  }
  const sum = out[0] + out[1] + out[2] + out[3];
  return sum > 0 ? out.map((p) => p / sum) : [0.03, 0.24, 0.49, 0.24];
}

/** Chance that the top card is corrupt. */
export function topCorrupt(deck: Deck): number {
  if (deck.next?.certain && deck.next.top) return deck.next.top === 'bad' ? 1 : 0;
  let p = 0;
  for (let c = 0; c < deck.odds.length; c++) p += (deck.odds[c] * c) / Math.max(1, deck.size);
  return Math.min(1, p);
}

function freshDeck(corruptEnacted: number, enacted: number): Deck {
  const odds = new Float64Array(CORRUPT_CARDS + 1);
  odds[Math.max(0, CORRUPT_CARDS - corruptEnacted)] = 1;
  return { size: ALL_CARDS - enacted, odds, next: null };
}

/** `conviction` below 1 is a more doubtful player: the same leanings, held less firmly. */
export function believe(record: TableRecord, facts: Facts, habits: Habits, conviction = 1): Belief {
  const seats = record.seats.length;
  const worlds = worldsFor(seats);
  const { count, roles } = worlds;
  const seatOf = new Map(record.seats.map((s, i) => [s.id, i]));
  const seat = (id: string | null): number => (id === null ? -1 : seatOf.get(id) ?? -1);
  const weights = new Float64Array(count);

  // What can't be otherwise.
  const notBoss = [...record.clearedIds, ...record.executedIds].map(seat).filter((i) => i >= 0);
  for (let w = 0, at = 0; w < count; w++, at += seats) {
    let ok = true;
    if (facts.me >= 0 && facts.role !== null && roles[at + facts.me] !== facts.role) ok = false;
    if (ok && facts.allies) {
      for (let i = 0; ok && i < seats; i++) {
        if (i === facts.me) continue;
        const want = i === facts.allies.boss ? BOSS : facts.allies.seats.includes(i) ? SOLDIER : CITIZEN;
        if (roles[at + i] !== want) ok = false;
      }
    }
    for (let j = 0; ok && j < notBoss.length; j++) if (roles[at + notBoss[j]] === BOSS) ok = false;
    for (let j = 0; ok && j < facts.checks.length; j++) {
      if ((roles[at + facts.checks[j].target] !== CITIZEN) !== facts.checks[j].mob) ok = false;
    }
    weights[w] = ok ? 1 : 0;
  }
  normalise(weights);

  let deck = freshDeck(0, 0);
  let corruptEnacted = 0;
  let enactedCount = 0;
  let failed = 0;

  const draw = (cards: number, corruptDrawn: (k: number) => number): void => {
    const odds = new Float64Array(CORRUPT_CARDS + 1);
    let total = 0;
    for (let c = 0; c <= CORRUPT_CARDS; c++) {
      if (deck.odds[c] === 0) continue;
      for (let k = 0; k <= cards && k <= c; k++) {
        const chance = cards === 3 ? drawThree(k, c, deck.size) : k === 1 ? c / deck.size : (deck.size - c) / deck.size;
        const p = deck.odds[c] * chance * corruptDrawn(k);
        odds[c - k] += p;
        total += p;
      }
    }
    if (total > 0) for (let c = 0; c <= CORRUPT_CARDS; c++) odds[c] /= total;
    else {
      const left = Math.max(0, Math.round(((CORRUPT_CARDS - corruptEnacted) * (deck.size - cards)) / Math.max(1, ALL_CARDS - enactedCount)));
      odds[Math.min(CORRUPT_CARDS, left)] = 1;
    }
    deck = { size: deck.size - cards, odds, next: null };
  };

  for (const r of record.rounds) {
    const mayor = seat(r.mayorId);
    const nominee = seat(r.nomineeId);
    if (mayor < 0) continue;

    if (nominee >= 0 && nominee !== mayor) {
      weighNomination(weights, worlds, seats, mayor, nominee, facts.me);
      if (r.votes) weighVotes(weights, worlds, seats, mayor, nominee, r.votes, record, facts.me, failed >= 2, corruptEnacted >= 3, habits);
    }

    const drew = r.passed === true && nominee >= 0 && (r.enacted !== null || r.vetoProposed || facts.drew.has(r.round) || facts.handed.has(r.round));
    if (r.reshuffled || deck.size < (drew ? 3 : 1)) deck = freshDeck(corruptEnacted, enactedCount);
    if (drew) {
      const said = storiesOf(record, r);
      const seen = weighGovernment(weights, worlds, seats, mayor, nominee, r, said, deck, corruptEnacted, facts, habits);
      draw(3, (k) => seen[k]);
      if (r.enacted) {
        enactedCount++;
        if (r.enacted === 'bad') corruptEnacted++;
      }
    }
    if (r.autoEnacted) {
      if (deck.size < 1) deck = freshDeck(corruptEnacted, enactedCount);
      draw(1, (k) => ((k === 1) === (r.autoEnacted === 'bad') ? 1 : 0));
      enactedCount++;
      if (r.autoEnacted === 'bad') corruptEnacted++;
    }

    if (r.enacted || r.autoEnacted) failed = 0;
    else if (r.passed === false || r.vetoed) failed = r.vetoed ? 1 : failed + 1;

    if (r.power === 'policy-peek') {
      const mine = facts.peeks.get(r.round);
      const told = record.claims.find((c) => c.round === r.round && c.speakerId === r.mayorId && c.claim.kind === 'peeked');
      if (mine) deck = { ...deck, next: { by: mayor, ...mine, certain: true } };
      else if (told && told.claim.kind === 'peeked') {
        deck = { ...deck, next: { by: mayor, corrupt: told.claim.corrupt, top: null, certain: false } };
      }
    }
    if (r.power === 'execution' && r.powerTargetId) {
      weighPair(weights, worlds, seats, mayor, seat(r.powerTargetId), facts.me, EXECUTED);
    }
    normalise(weights);
  }

  weighTalk(weights, worlds, seats, record, seat, facts.me, habits);
  // Doubt shades what was inferred. What was known for certain is already 0 or not.
  if (conviction !== 1) for (let w = 0; w < count; w++) if (weights[w] > 0) weights[w] **= conviction;
  normalise(weights);

  return { seats, worlds, weights, deck, ...suspicion(worlds, seats, weights) };
}

/** Each seat's chance of being mob, and of being the Boss. */
function suspicion(worlds: Worlds, seats: number, weights: Float64Array): { mob: Float64Array; boss: Float64Array } {
  const mob = new Float64Array(seats);
  const boss = new Float64Array(seats);
  for (let w = 0, at = 0; w < worlds.count; w++, at += worlds.mob) {
    const p = weights[w];
    if (p === 0) continue;
    boss[worlds.members[at]] += p;
    for (let j = 0; j < worlds.mob; j++) mob[worlds.members[at + j]] += p;
  }
  return { mob, boss };
}

function normalise(weights: Float64Array): void {
  let sum = 0;
  for (let i = 0; i < weights.length; i++) sum += weights[i];
  if (sum <= 0) return;
  for (let i = 0; i < weights.length; i++) weights[i] /= sum;
}

// ── Cards and stories ──────────────────────────────────────────────

interface Stories {
  drew: { corrupt: number; gave: number } | null;
  handed: number | null;
  mayorSilent: boolean;
  commissionerSilent: boolean;
}

function storiesOf(record: TableRecord, r: RoundRecord): Stories {
  const out: Stories = { drew: null, handed: null, mayorSilent: false, commissionerSilent: false };
  for (const { round, speakerId, claim } of record.claims) {
    if (round !== r.round) continue;
    if (speakerId === r.mayorId) {
      if (claim.kind === 'drew') out.drew = claim;
      // The Mayor may also have used a power this round, and a silence doesn't
      // say about what. Either way they wouldn't answer.
      if (claim.kind === 'silent') out.mayorSilent = true;
    } else if (speakerId === r.nomineeId) {
      if (claim.kind === 'handed') out.handed = claim.corrupt;
      if (claim.kind === 'silent') out.commissionerSilent = true;
    }
  }
  return out;
}

/** Update on one government's cards and stories. Returns the weight of each `k` drawn. */
function weighGovernment(
  weights: Float64Array,
  { count, roles }: Worlds,
  seats: number,
  mayor: number,
  nominee: number,
  r: RoundRecord,
  said: Stories,
  deck: Deck,
  corruptSoFar: number,
  facts: Facts,
  habits: Habits,
): number[] {
  const knownK = facts.drew.get(r.round);
  const knownH = facts.handed.get(r.round);
  const corrupt = r.enacted === 'bad';
  const peek = deck.next;

  const base = [0, 0, 0, 0];
  for (let c = 0; c < deck.odds.length; c++) {
    if (deck.odds[c] > 0) for (let k = 0; k <= 3; k++) base[k] += deck.odds[c] * drawThree(k, c, deck.size);
  }

  // like[mayor role][commissioner role][peeker is mob][k]
  const like: number[][][][] = [];
  const blend = habits.slip;
  for (let mr = 0; mr < 3; mr++) {
    like.push([]);
    for (let cr = 0; cr < 3; cr++) {
      like[mr].push([[0, 0, 0, 0], [0, 0, 0, 0]]);
      for (let k = 0; k <= 3; k++) {
        if (knownK !== undefined && knownK !== k) continue;
        let p = 0;
        for (let h = Math.max(0, k - 1); h <= Math.min(2, k); h++) {
          if (knownH !== undefined && knownH !== h) continue;
          let q = mayor === facts.me ? 1 : handOver(habits, k, h, mr as RoleCode, corruptSoFar);
          if (r.enacted !== null) {
            if ((h === 0 && corrupt) || (h === 2 && !corrupt)) continue;
            if (nominee !== facts.me) {
              const bad = enactCorrupt(habits, h, cr as RoleCode, corruptSoFar);
              q *= corrupt ? bad : 1 - bad;
            }
          }
          if (said.drew && mayor !== facts.me) q *= mayorStory(habits, said.drew, k, h, corrupt, mr as RoleCode);
          if (said.handed !== null && nominee !== facts.me) {
            q *= commissionerStory(habits, said.handed, h, corrupt, cr as RoleCode);
          }
          p += q;
        }
        if (said.mayorSilent) p *= mr === CITIZEN ? habits.silentCitizen : habits.silentMob;
        if (said.commissionerSilent) p *= cr === CITIZEN ? habits.silentCitizen : habits.silentMob;
        for (let liar = 0; liar < 2; liar++) {
          let look = base[k];
          if (peek) {
            const match = k === peek.corrupt ? 1 : 0;
            if (peek.certain) look = match;
            else look *= liar ? 0.5 * match + 0.17 : (1 - 2 * blend) * match + blend;
          }
          like[mr][cr][liar][k] = look * p;
        }
      }
    }
  }

  const seen = [0, 0, 0, 0];
  const before = weights.slice();
  let total = 0;
  for (let w = 0, at = 0; w < count; w++, at += seats) {
    const p = weights[w];
    if (p === 0) continue;
    const liar = peek && !peek.certain && peek.by >= 0 && roles[at + peek.by] !== CITIZEN ? 1 : 0;
    const row = like[roles[at + mayor]][roles[at + nominee]][liar];
    weights[w] = p * (row[0] + row[1] + row[2] + row[3]);
    total += weights[w];
    for (let k = 0; k <= 3; k++) seen[k] += p * row[k];
  }
  if (total <= 0) {
    // Someone's story can't be squared with the cards. Keep the old suspicions.
    weights.set(before);
    return [1, 1, 1, 1];
  }
  // `draw` multiplies by the deck odds again, so hand back the evidence alone.
  return seen.map((s, k) => (base[k] > 0 ? s / base[k] : 0));
}

// ── Softer evidence ────────────────────────────────────────────────

/** Multipliers by [acting player is mob][target is mob]. */
type Pair = readonly [readonly [number, number], readonly [number, number]];
const NOMINATED: Pair = [[1, 0.92], [0.9, 1.25]];
const EXECUTED: Pair = [[0.8, 1.15], [1.1, 0.35]];
const ACCUSED: Pair = [[0.9, 1.25], [1.12, 0.7]];
const VOUCHED: Pair = [[1.06, 0.85], [0.95, 1.2]];

function weighPair(
  weights: Float64Array, { count, roles }: Worlds, seats: number,
  actor: number, target: number, me: number, table: Pair,
): void {
  if (actor < 0 || target < 0 || actor === target || actor === me) return;
  for (let w = 0, at = 0; w < count; w++, at += seats) {
    if (weights[w] === 0) continue;
    weights[w] *= table[roles[at + actor] === CITIZEN ? 0 : 1][roles[at + target] === CITIZEN ? 0 : 1];
  }
}

function weighNomination(
  weights: Float64Array, worlds: Worlds, seats: number, mayor: number, nominee: number, me: number,
): void {
  weighPair(weights, worlds, seats, mayor, nominee, me, NOMINATED);
}

/**
 * Mob who know the family know which governments are theirs, so their votes
 * lean. Nobody else does, so for them a vote only says how it looked at the time.
 */
function weighVotes(
  weights: Float64Array, { count, members, mob }: Worlds, seats: number, mayor: number, nominee: number,
  votes: Record<string, 'approve' | 'block'>, record: TableRecord, me: number, lastChance: boolean, winnable: boolean, habits: Habits,
): void {
  const stake = new Uint8Array(count);
  let looksDirty = 0;
  for (let w = 0, at = 0; w < count; w++, at += mob) {
    for (let j = 0; j < mob; j++) {
      if (members[at + j] === mayor || members[at + j] === nominee) stake[w] = 1;
    }
    if (winnable && members[at] === nominee) stake[w] = 2;
    if (stake[w]) looksDirty += weights[w];
  }
  const usual = 1 - ((seats - mob) * (seats - mob - 1)) / (seats * (seats - 1));
  const [average, steep, last] = habits.yes;
  const clamp = (p: number) => Math.min(0.94, Math.max(0.06, p));
  const citizen = clamp(average - steep * (looksDirty - usual) + (lastChance ? last : 0));
  // [what the family had riding on it][voter]: how much likelier this vote is from the family.
  const lean = habits.lean.map(() => new Float64Array(seats).fill(1));
  record.seats.forEach((s, i) => {
    const v = votes[s.id];
    if (!v || i === me || i === mayor || i === nominee) return;
    const said = (p: number) => (v === 'approve' ? p : 1 - p);
    for (let d = 0; d < 3; d++) lean[d][i] = said(clamp(citizen + habits.lean[d])) / said(citizen);
  });
  // At 7 or more the Boss is as blind as anyone.
  const first = seats <= 6 ? 0 : 1;
  for (let w = 0, at = 0; w < count; w++, at += mob) {
    if (weights[w] === 0) continue;
    const by = lean[stake[w]];
    let p = weights[w];
    for (let j = first; j < mob; j++) p *= by[members[at + j]];
    weights[w] = p;
  }
}

/** Checks people report, and who points at whom. Each pair counts once, however often it's said. */
function weighTalk(
  weights: Float64Array, worlds: Worlds, seats: number, record: TableRecord,
  seat: (id: string | null) => number, me: number, habits: Habits,
): void {
  const { count, roles } = worlds;
  const last = new Map<string, { from: number; to: number; kind: 'accuse' | 'vouch' }>();
  const checked = new Set<string>();
  for (const { speakerId, claim } of record.claims) {
    const from = seat(speakerId);
    if (from < 0 || from === me) continue;
    if (claim.kind === 'accuse' || claim.kind === 'vouch') {
      const to = seat(claim.targetId);
      if (to >= 0 && to !== from) last.set(`${from}>${to}`, { from, to, kind: claim.kind });
    } else if (claim.kind === 'checked') {
      const to = seat(claim.targetId);
      const key = `${from}>${to}`;
      if (to < 0 || checked.has(key)) continue;
      checked.add(key);
      const saysMob = claim.says === 'mob';
      for (let w = 0, at = 0; w < count; w++, at += seats) {
        if (weights[w] === 0) continue;
        const mob = roles[at + to] !== CITIZEN;
        let p: number;
        if (roles[at + from] === CITIZEN) p = mob === saysMob ? 1 - habits.slip : habits.slip;
        else if (mob) p = saysMob ? habits.sellOut : 1 - habits.sellOut;
        else p = saysMob ? habits.falseCharge : 1 - habits.falseCharge;
        weights[w] *= p;
      }
    }
  }
  for (const { from, to, kind } of last.values()) {
    weighPair(weights, worlds, seats, from, to, me, kind === 'accuse' ? ACCUSED : VOUCHED);
  }
}

// ── Questions asked of a belief ────────────────────────────────────

/** Chance of each pairing of roles, [first][second]. */
export function pairOdds(b: Belief, first: number, second: number): number[][] {
  const out = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const { count, roles } = b.worlds;
  for (let w = 0, at = 0; w < count; w++, at += b.seats) {
    if (b.weights[w] > 0) out[roles[at + first]][roles[at + second]] += b.weights[w];
  }
  return out;
}
