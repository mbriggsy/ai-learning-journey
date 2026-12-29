/** One bot's reading of the table: what it knows, what it believes, and its cover story. */

import type { BotView, OwnMemory, RoundRecord, SaidClaim, TableRecord } from '../types';
import { believe, nextDraw, NO_FACTS, pairOdds, topCorrupt, type Belief, type Facts } from './belief';
import { enactCorrupt, handOver } from './habits';
import type { SizeTuning, Tuning } from './tuning';
import { BOSS, CITIZEN, SOLDIER, type RoleCode } from './worlds';

export interface Table {
  view: BotView;
  tuning: Tuning;
  size: SizeTuning;
  n: number;
  me: number;
  role: RoleCode;
  ids: string[];
  alive: boolean[];
  good: number;
  corrupt: number;
  tracker: number;
  round: RoundRecord | null;
  /** What I truly believe. */
  readonly mine: Belief;
  /** What an honest player in my chair would believe. For a citizen, the same thing. */
  readonly cover: Belief;
  /** What the table makes of it all, with nobody's private knowledge. */
  readonly table: Belief;
}

/** Work it out the first time it's asked for. Most moves need only one or two beliefs. */
function once<T>(make: () => T): () => T {
  let made: { value: T } | null = null;
  return () => (made ??= { value: make() }).value;
}

export function readTable(view: BotView, tuning: Tuning): Table {
  const { record, state } = view;
  const ids = record.seats.map((s) => s.id);
  const me = ids.indexOf(view.meId);
  const role = roleOf(view);
  const people = new Map(state.players.map((p) => [p.id, p]));
  const { conviction } = tuning.size[ids.length];
  const mine = once(() => believe(record, realFacts(view, me, role), tuning.habits, conviction));
  const cover = role === CITIZEN ? mine : once(() => believe(record, coverFacts(record, view.meId, me), tuning.habits, conviction));
  const table = once(() => believe(record, NO_FACTS, tuning.habits, conviction));
  return {
    view,
    tuning,
    size: tuning.size[ids.length],
    n: ids.length,
    me,
    role,
    ids,
    alive: ids.map((id) => people.get(id)?.isAlive ?? !record.executedIds.includes(id)),
    good: state.goodPoliciesEnacted,
    corrupt: state.badPoliciesEnacted,
    tracker: state.electionTracker,
    round: record.rounds.find((r) => r.round === state.round) ?? null,
    get mine() { return mine(); },
    get cover() { return cover(); },
    get table() { return table(); },
  };
}

function roleOf(view: BotView): RoleCode {
  const role = view.priv.role ?? view.state.myRole;
  return role === 'mob-boss' ? BOSS : role === 'mob-soldier' ? SOLDIER : CITIZEN;
}

function realFacts(view: BotView, me: number, role: RoleCode): Facts {
  const seat = (id: string) => view.record.seats.findIndex((s) => s.id === id);
  const allies = view.priv.knownAllies ?? view.state.myKnownAllies ?? [];
  const knows = role !== CITIZEN && allies.length > 0;
  return {
    me,
    role,
    allies: knows
      ? { seats: allies.map(seat), boss: role === BOSS ? me : view.priv.mobBossId ? seat(view.priv.mobBossId) : -1 }
      : null,
    ...handsHeld(view.own),
    checks: view.own.checks.map((c) => ({ target: seat(c.targetId), mob: c.result === 'mob' })),
    peeks: new Map(
      view.own.peeks.map((p) => [
        p.round,
        { corrupt: p.cards.filter((c) => c === 'bad').length, top: p.cards[0] ?? null },
      ]),
    ),
  };
}

function handsHeld(own: OwnMemory): { drew: Map<number, number>; handed: Map<number, number> } {
  const drew = new Map<number, number>();
  const handed = new Map<number, number>();
  for (const h of own.hands) {
    const corrupt = h.saw.filter((c) => c === 'bad').length;
    if (h.as === 'mayor') {
      drew.set(h.round, corrupt);
      if (h.discarded) handed.set(h.round, corrupt - (h.discarded === 'bad' ? 1 : 0));
    } else handed.set(h.round, corrupt);
  }
  return { drew, handed };
}

/** The story I've told, taken as gospel: an honest player in my chair would be sure of it. */
function coverFacts(record: TableRecord, meId: string, me: number): Facts {
  const drew = new Map<number, number>();
  const handed = new Map<number, number>();
  const peeks = new Map<number, { corrupt: number; top: null }>();
  const checks: Facts['checks'] = [];
  for (const { round, speakerId, claim } of record.claims) {
    if (speakerId !== meId) continue;
    if (claim.kind === 'drew') {
      drew.set(round, claim.corrupt);
      handed.set(round, claim.gave);
    } else if (claim.kind === 'handed') handed.set(round, claim.corrupt);
    else if (claim.kind === 'peeked') peeks.set(round, { corrupt: claim.corrupt, top: null });
    else if (claim.kind === 'checked') {
      const target = record.seats.findIndex((s) => s.id === claim.targetId);
      if (target >= 0 && !checks.some((c) => c.target === target)) checks.push({ target, mob: claim.says === 'mob' });
    }
  }
  return { me, role: CITIZEN, allies: null, drew, handed, checks, peeks };
}

// ── What a board is worth ──────────────────────────────────────────

export function boardOdds(t: Table, good: number, corrupt: number): number {
  if (good >= 5) return 1;
  if (corrupt >= 6) return 0;
  return t.size.odds[good][corrupt];
}

function powerAt(seats: number, corrupt: number): number {
  if (corrupt === 4 || corrupt === 5) return 1.5;
  if (seats >= 9) return corrupt >= 1 && corrupt <= 3 ? 1 : 0;
  if (seats >= 7) return corrupt === 2 || corrupt === 3 ? 1 : 0;
  return corrupt === 3 ? 0.3 : 0;
}

/** Citizens' chance of winning if this government is voted in, as `b` sees it. */
export function governmentOdds(t: Table, b: Belief, mayor: number, nominee: number): number {
  const pairs = pairOdds(b, mayor, nominee);
  const draws = nextDraw(b.deck, t.tuning.habits);
  const ifCorrupt = boardOdds(t, t.good, t.corrupt + 1);
  const ifGood = boardOdds(t, t.good + 1, t.corrupt);
  const swing = t.corrupt < 5 ? t.size.power * powerAt(t.n, t.corrupt + 1) : 0;
  let total = 0;
  for (let mr = 0; mr < 3; mr++) {
    for (let cr = 0; cr < 3; cr++) {
      const p = pairs[mr][cr];
      if (p === 0) continue;
      if (t.corrupt >= 3 && cr === BOSS) continue;
      let bad = 0;
      for (let k = 0; k <= 3; k++) {
        for (let h = Math.max(0, k - 1); h <= Math.min(2, k); h++) {
          bad += draws[k] * handOver(t.tuning.habits, k, h, mr as RoleCode, t.corrupt)
            * enactCorrupt(t.tuning.habits, h, cr as RoleCode, t.corrupt);
        }
      }
      total += p * (bad * Math.max(0, ifCorrupt + (mr === CITIZEN ? swing : -swing)) + (1 - bad) * ifGood);
    }
  }
  return total;
}

/** Who may be nominated by `mayor`, given the last elected government. */
export function eligible(t: Table, mayor: number, lastMayor: number, lastCommissioner: number): number[] {
  const living = t.alive.filter(Boolean).length;
  const all = t.ids.map((_, i) => i).filter((i) => t.alive[i] && i !== mayor);
  const open = all.filter((i) => i !== lastCommissioner && !(i === lastMayor && living > 5));
  return open.length > 0 ? open : all;
}

export function lastElected(t: Table): { mayor: number; commissioner: number } {
  const seat = (test: (p: BotView['state']['players'][number]) => boolean) => {
    const p = t.view.state.players.find(test);
    return p ? t.ids.indexOf(p.id) : -1;
  };
  return { mayor: seat((p) => p.wasLastMayor), commissioner: seat((p) => p.wasLastCommissioner) };
}

/** Who holds the chair next if nothing unusual happens. */
export function nextMayor(t: Table, now: number): number {
  const rounds = t.view.record.rounds;
  const at = rounds.findIndex((r) => r.round === t.view.state.round);
  const before = at > 0 ? rounds[at - 1] : null;
  // After a special nomination the chair goes back to where it was.
  let i = before?.power === 'special-nomination' && before.powerTargetId ? t.ids.indexOf(before.mayorId) : now;
  for (let step = 0; step < t.n; step++) {
    i = (i + 1) % t.n;
    if (t.alive[i]) return i;
  }
  return now;
}

/** Citizens' chance of winning if this government is voted down, as `b` sees it. */
export function failedOdds(t: Table, b: Belief, mayor: number): number {
  if (t.tracker >= 2) {
    const p = topCorrupt(b.deck);
    return p * boardOdds(t, t.good, t.corrupt + 1) + (1 - p) * boardOdds(t, t.good + 1, t.corrupt);
  }
  const next = nextMayor(t, mayor);
  const last = lastElected(t);
  const options = eligible(t, next, last.mayor, last.commissioner).map((x) => governmentOdds(t, b, next, x));
  const mean = options.reduce((a, x) => a + x, 0) / options.length;
  const crooked = b.mob[next];
  const value = (1 - crooked) * (0.6 * Math.max(...options) + 0.4 * mean)
    + crooked * (0.5 * mean + 0.5 * Math.min(...options));
  return value - t.size.failedVote * (t.tracker + 1);
}

// ── The family's side of the ledger ────────────────────────────────

/**
 * The mob's chance of winning, given a board and what the table would then
 * believe. `mayor` is whoever has just seen a corrupt policy through, if anyone:
 * at the fourth and fifth they get a gun, and it matters whose hand it's in.
 */
export function familyOdds(t: Table, after: Belief, good: number, corrupt: number, mayor = -1): number {
  const { heatFamily, heatBoss } = t.size;
  let heat = 0;
  let members = 0;
  let onBoss = 0;
  for (let i = 0; i < t.n; i++) {
    if (!t.alive[i]) continue;
    heat += t.mine.mob[i] * after.mob[i];
    members += t.mine.mob[i];
    onBoss += t.mine.boss[i] * after.mob[i];
  }
  if (members > 0) heat /= members;
  const usual = members / Math.max(1, t.alive.filter(Boolean).length);
  const odds = 1 - boardOdds(t, good, corrupt) - heatFamily * (heat - usual) - heatBoss * (onBoss - usual);
  if (mayor < 0 || (corrupt !== 4 && corrupt !== 5)) return odds;

  // An honest Mayor shoots whoever looks most like the Boss.
  let looks = 0;
  let ours = 0;
  for (let i = 0; i < t.n; i++) {
    if (!t.alive[i] || i === mayor) continue;
    const p = after.boss[i] ** 2;
    looks += p;
    ours += p * t.mine.boss[i];
  }
  const hit = looks > 0 ? ours / looks : 0;
  const crooked = t.mine.mob[mayor];
  return (1 - crooked) * odds * (1 - hit) + crooked * (odds + t.size.gun);
}

/** What the table would believe if this round ended this way, with these things said. */
export function tableAfter(t: Table, change: Partial<RoundRecord> | null, round: number, said: SaidClaim[]): Belief {
  const record: TableRecord = {
    ...t.view.record,
    rounds: change
      ? t.view.record.rounds.map((r) => (r.round === round ? { ...r, ...change } : r))
      : t.view.record.rounds,
    claims: [...t.view.record.claims, ...said],
  };
  return believe(record, NO_FACTS, t.tuning.habits, t.size.conviction);
}
