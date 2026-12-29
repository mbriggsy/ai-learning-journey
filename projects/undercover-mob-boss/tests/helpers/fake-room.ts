/**
 * A pretend PartyKit room on a pretend clock, for playing whole games through the
 * real `room.ts` in milliseconds.
 *
 *   const table = new FakeTable({ seed: 1 });          // real brain and voice
 *   const ann = table.join('Ann');                     // the TV is already there
 *   table.tv.send({ type: 'set-ai-players', payload: { count: 6 } });
 *   new ScriptedHuman(table, ann, { answers: 0.5 });   // plays Ann from here on
 *   table.tv.send({ type: 'start-game', payload: {} });
 *   table.playToEnd();
 */

import UMBRoom, { type RoomParts } from '../../src/server/room';
import { mulberry32 } from '../../src/server/game/rng';
import { possibleMoves } from '../../src/server/bots/director-fallback';
import type { Clock } from '../../src/server/bots/director-timers';
import type { Brain, Persona, SpeechIntent, Voice } from '../../src/server/bots/types';
import type {
  ClientMessage, HostState, LobbyState, PlayerState, PrivateData, ServerMessage,
} from '../../src/shared/protocol';
import type { TableTalkState } from '../../src/shared/table-talk';

// ── Clock ──────────────────────────────────────────────────────────

export class FakeClock implements Clock {
  private time = 1_800_000_000_000;
  private waits = new Map<number, { at: number; fn: () => void }>();
  private nextId = 1;

  now = (): number => this.time;

  setTimeout = (fn: () => void, ms: number): unknown => {
    const id = this.nextId++;
    this.waits.set(id, { at: this.time + ms, fn });
    return id;
  };

  clearTimeout = (id: unknown): void => {
    this.waits.delete(id as number);
  };

  /** Timers still waiting to fire. */
  get pending(): number {
    return this.waits.size;
  }

  /** Jump to the next timer and run it. False when there is none (or none by `until`). */
  step(until = Infinity): boolean {
    let next: [number, { at: number; fn: () => void }] | null = null;
    for (const entry of this.waits) {
      if (!next || entry[1].at < next[1].at) next = entry;
    }
    if (!next || next[1].at > until) return false;
    this.waits.delete(next[0]);
    this.time = Math.max(this.time, next[1].at);
    next[1].fn();
    return true;
  }

  advance(ms: number): void {
    const until = this.time + ms;
    while (this.step(until));
    this.time = until;
  }
}

// ── Connections ────────────────────────────────────────────────────

/** One phone, or the TV. Remembers everything it was sent. */
export class FakeClient {
  readonly id: string;
  state: { playerId: string; sessionToken: string; isHost: boolean } | null = null;
  readyState = 1;
  readonly inbox: ServerMessage[] = [];
  onmessage: ((msg: ServerMessage) => void) | null = null;

  constructor(private readonly table: FakeTable, readonly name: string, n: number) {
    this.id = `conn-${n}`;
  }

  setState(state: FakeClient['state']): void {
    this.state = state;
  }

  /** Called by the room. */
  private receive(raw: string): void {
    const msg = JSON.parse(raw) as ServerMessage;
    this.inbox.push(msg);
    this.onmessage?.(msg);
  }

  /** What the room sees as this connection. */
  readonly connection = ((): unknown => {
    const client = this;
    return {
      get id() { return client.id; },
      get state() { return client.state; },
      get readyState() { return client.readyState; },
      setState: (s: FakeClient['state']) => client.setState(s),
      send: (raw: string) => client.receive(raw),
      close: () => client.drop(),
    };
  })();

  /** Send to the room, as a phone would. */
  send(msg: ClientMessage | Record<string, unknown>): void {
    this.table.room.onMessage(JSON.stringify(msg), this.connection as never);
  }

  /** The phone locks, or the tab closes. */
  drop(): void {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.table.connections.delete(this);
    this.table.room.onClose(this.connection as never);
  }

  /** The same person comes back with their saved session. */
  reconnect(): FakeClient {
    const token = this.state?.sessionToken;
    return this.table.connect(this.name, token);
  }

  get playerId(): string {
    return this.state?.playerId ?? '';
  }

  last<T extends ServerMessage['type']>(type: T): Extract<ServerMessage, { type: T }>['payload'] | null {
    for (let i = this.inbox.length - 1; i >= 0; i--) {
      if (this.inbox[i].type === type) return this.inbox[i].payload as never;
    }
    return null;
  }

  get game(): PlayerState | HostState {
    return this.last('state-update') as PlayerState;
  }

  get lobby(): LobbyState {
    return this.last('state-update') as LobbyState;
  }

  get talk(): TableTalkState | null {
    return this.last('table-talk');
  }

  get errors(): string[] {
    return this.inbox.flatMap((m) => (m.type === 'error' ? [m.payload.code] : []));
  }
}

// ── The table ──────────────────────────────────────────────────────

export interface TableOptions {
  seed?: number;
  brain?: Brain;
  voice?: Voice;
  /** 'true' behaves like the live server. */
  production?: boolean;
}

export class FakeTable {
  readonly clock = new FakeClock();
  readonly random: () => number;
  readonly connections = new Set<FakeClient>();
  readonly alarms: number[] = [];
  readonly room: UMBRoom;
  readonly tv: FakeClient;
  private made = 0;

  constructor(options: TableOptions = {}) {
    const table = this;
    this.random = mulberry32(options.seed ?? 1);
    const parts: Partial<RoomParts> = { clock: this.clock, random: this.random };
    if (options.brain) parts.brain = options.brain;
    if (options.voice) parts.voice = options.voice;
    const party = {
      id: 'TEST',
      env: options.production ? { UMB_PRODUCTION: 'true' } : {},
      getConnections: function* () { for (const c of [...table.connections]) yield c.connection; },
      storage: { setAlarm: (at: number) => { table.alarms.push(at); } },
    };
    this.room = new UMBRoom(party as never, parts);
    this.tv = this.join('TV');
  }

  /** Someone new. The first to join is the TV. */
  join(name: string): FakeClient {
    return this.connect(name);
  }

  connect(name: string, sessionToken?: string): FakeClient {
    const client = new FakeClient(this, name, this.made++);
    this.connections.add(client);
    this.room.onConnect(client.connection as never, {} as never);
    client.send({ type: 'join', payload: { name, sessionToken } });
    return client;
  }

  get ai(): { id: string; name: string }[] {
    return (this.tv.lobby.players as { id: string; name: string; isAI?: true }[]).filter((p) => p.isAI);
  }

  /** Run until the game is over. Throws with the scene if it never is. */
  playToEnd(maxMinutes = 240): HostState {
    const until = this.clock.now() + maxMinutes * 60_000;
    while (this.tv.game.phase !== 'game-over') {
      if (this.clock.step(until)) continue;
      const { round, subPhase, waitingOnPlayerIds, players } = this.tv.game;
      const names = waitingOnPlayerIds.map((id) => players.find((p) => p.id === id)?.name);
      throw new Error(`stalled in round ${round} at ${subPhase}, waiting on ${names.join(', ') || 'nobody'}`);
    }
    return this.tv.game;
  }
}

// ── A person, played by a script ───────────────────────────────────

export interface HumanHabits {
  /** How often they answer a question. 0 never says a word. */
  answers?: number;
  /** How often, per state change, they point a finger or vouch unasked. */
  speaksUp?: number;
  /** Thinking time, in ms. */
  thinks?: readonly [number, number];
  /** Chance per state change that their phone drops for `awayFor` ms. */
  drops?: number;
  awayFor?: number;
  /** Walks out for good once this round starts. */
  leavesInRound?: number;
}

export class ScriptedHuman {
  private busy = false;
  private gone = false;
  private readonly answered = new Set<string>();

  constructor(private readonly table: FakeTable, public client: FakeClient, private readonly habits: HumanHabits = {}) {
    this.attach(client);
  }

  private attach(client: FakeClient): void {
    this.client = client;
    client.onmessage = (msg) => {
      if (msg.type === 'state-update') this.onState();
      if (msg.type === 'table-talk') this.onTalk(msg.payload);
    };
  }

  private onState(): void {
    const { habits, table } = this;
    const state = this.client.game as PlayerState;
    if (state.phase === 'lobby' || state.phase === 'game-over' || this.gone) return;
    if (habits.leavesInRound !== undefined && state.round >= habits.leavesInRound) {
      this.gone = true;
      table.clock.setTimeout(() => this.client.drop(), 0);
      return;
    }
    if (habits.drops && table.random() < habits.drops) {
      table.clock.setTimeout(() => this.blink(), 0);
      return;
    }
    if (state.isMyTurn && !this.busy) {
      this.busy = true;
      table.clock.setTimeout(() => this.act(), this.think());
    }
    if (habits.speaksUp && table.random() < habits.speaksUp) {
      table.clock.setTimeout(() => this.speakUp(), this.think());
    }
  }

  private think(): number {
    const [min, max] = this.habits.thinks ?? [1000, 6000];
    return min + (max - min) * this.table.random();
  }

  private act(): void {
    this.busy = false;
    const state = this.client.game as PlayerState;
    if (this.client.readyState === 3 || !state.isMyTurn) return;
    const priv: PrivateData = this.client.last('private-update') ?? {};
    for (const move of possibleMoves(this.client.playerId, state, priv, this.table.random)) {
      const refused = this.client.errors.length;
      this.client.send({ type: 'action', payload: move });
      if (this.client.errors.length === refused) return;
    }
    throw new Error(`${this.client.name} has no legal move at ${state.subPhase}`);
  }

  private onTalk(talk: TableTalkState): void {
    for (const ask of talk.asks) {
      if (this.answered.has(ask.id)) continue;
      this.answered.add(ask.id);
      if (this.table.random() >= (this.habits.answers ?? 1)) continue;
      this.table.clock.setTimeout(() => {
        if (this.client.readyState === 3) return;
        const claim = ask.options[Math.floor(this.table.random() * ask.options.length)];
        this.client.send({ type: 'say', payload: { claim, askId: ask.id } });
      }, this.think());
    }
  }

  private speakUp(): void {
    if (this.client.readyState === 3 || !this.client.talk?.canSpeak) return;
    const others = this.client.game.players.filter((p) => p.isAlive && p.id !== this.client.playerId);
    const targetId = others[Math.floor(this.table.random() * others.length)].id;
    const kind = this.table.random() < 0.6 ? 'accuse' : 'vouch';
    this.client.send({ type: 'say', payload: { claim: { kind, targetId } } });
  }

  private blink(): void {
    if (this.client.readyState === 3) return;
    this.client.drop();
    this.table.clock.setTimeout(() => this.attachAndLook(this.client.reconnect()), this.habits.awayFor ?? 20_000);
  }

  private attachAndLook(client: FakeClient): void {
    this.busy = false;
    this.attach(client);
    this.onState();
  }
}

// ── Stand-in brain and voice, so room tests don't depend on the real ones ──

export function castOf(count: number): Persona[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i}`, name: `Bot${i}`, tagline: `Tagline ${i}`, chatty: 0.5, hotHeaded: 0.5, nerve: 0.5,
  }));
}

/** Plays at random and always has something to say. */
export function noisyBrain(seed = 1): Brain {
  const random = mulberry32(seed);
  return {
    decideAction: (view) => {
      const moves = possibleMoves(view.meId, view.state, view.priv, random);
      const { players } = view.state;
      const alive = players.filter((p) => p.isAlive).length;
      const legal = moves.filter((m) => {
        const target = 'targetId' in m ? players.find((p) => p.id === m.targetId)! : null;
        if (m.type === 'nominate') return !target!.wasLastCommissioner && !(target!.wasLastMayor && alive > 5);
        if (m.type !== 'investigate') return true;
        return !view.record.rounds.some((r) => r.power === 'investigate' && r.powerTargetId === m.targetId);
      });
      return legal[0] ?? moves[0];
    },
    decideTalk: (view, moment) => {
      const say = (act: SpeechIntent['act'], extra: Partial<SpeechIntent> = {}): SpeechIntent => ({
        act, speakerId: view.meId, targetId: null, claim: null, reason: null, urgency: random(), ...extra,
      });
      const others = view.state.players.filter((p) => p.isAlive && p.id !== view.meId);
      const someone = others[Math.floor(random() * others.length)]?.id ?? null;
      const enacted = view.record.rounds.at(-1)?.enacted;
      switch (moment.kind) {
        case 'asked':
          if (moment.ask === 'drew') return [say('claim', { claim: { kind: 'drew', corrupt: 1, gave: 1 } })];
          if (moment.ask === 'handed') return [say('claim', { claim: { kind: 'handed', corrupt: 1 } })];
          if (moment.ask === 'peeked') return [say('claim', { claim: { kind: 'peeked', corrupt: 2 } })];
          return view.own.checks.slice(-1).map((c) =>
            say('claim', { targetId: c.targetId, claim: { kind: 'checked', targetId: c.targetId, says: c.result } }));
        case 'nominated': return [say('nominate', { targetId: view.state.nominatedCommissionerId })];
        case 'claims-in': return [say('accuse', { targetId: someone })];
        case 'policy-enacted': return [say(enacted === 'good' ? 'react-good' : 'react-bad')];
        case 'heard': return [say('defend-self', { targetId: moment.said.speakerId })];
        case 'executed': return [say(moment.targetId === view.meId ? 'last-words' : 'needle', { targetId: moment.targetId })];
        case 'game-over': return [say('confess')];
        default: return [say('needle', { targetId: someone })];
      }
    },
  };
}

export function plainVoice(castSize = 14): Voice {
  const nameOf = (id: string | null, seats: { id: string; name: string }[]) => seats.find((s) => s.id === id)?.name ?? '';
  return {
    cast: castOf(castSize),
    speak: (intent, persona, record, used) =>
      `${persona.name} ${intent.act} ${nameOf(intent.targetId, record.seats)} (${used.size})`,
    humanLine: (claim, speaker, record) =>
      `${speaker}: ${claim.kind} ${nameOf('targetId' in claim ? claim.targetId : null, record.seats)}`,
  };
}

/** A table with people seated, AI players dealt in, and the game not yet started. */
export function seat(people: number, ai: number, options: TableOptions = {}): { table: FakeTable; people: FakeClient[] } {
  const seed = options.seed ?? 1;
  const table = new FakeTable({ brain: noisyBrain(seed), voice: plainVoice(), ...options });
  const clients = Array.from({ length: people }, (_, i) => table.join(`Hum${i}`));
  table.tv.send({ type: 'set-ai-players', payload: { count: ai } });
  return { table, people: clients };
}
