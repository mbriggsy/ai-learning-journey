/**
 * Runs the AI players' side of one game: when each bot moves, who has the
 * floor, what people are asked, and who gets to argue.
 *
 * One Director per game, thrown away at the end of it. It never sees GameState:
 * the room (the Stage) hands it the same views the TV and the phones get, and
 * every move goes back through the room's one door.
 */

import type { GameAction, PolicyType } from '../../shared/types';
import type { HostState, PlayerState, PrivateData } from '../../shared/protocol';
import { possibleClaims, sameClaim } from '../../shared/table-talk';
import type { AskKind, Claim, Count3, TableTalkState, TalkAsk, TalkLine } from '../../shared/table-talk';
import type {
  BotView, Brain, OwnMemory, Persona, SaidClaim, SpeechIntent, TableRecord, TalkMoment, Voice,
} from './types';
import { addClaim, newOwnMemory, newRecord, observeOwn, observeTable } from './record';
import { possibleMoves, shuffled } from './director-fallback';
import { Floor } from './director-floor';
import { HUMAN_LINES_PER_ROUND, PACE, holdFor, holdForHuman, type Span } from './director-pace';
import { Timers, type Clock } from './director-timers';

export type MoveResult = 'done' | 'stale' | 'illegal';

/** What the room offers the director. */
export interface Stage {
  /** What the TV sees. */
  table(): HostState | null;
  /** What one player sees. */
  look(playerId: string): { state: PlayerState; priv: PrivateData } | null;
  /** Names the exact turn this player is facing. A move made for any other turn is refused. */
  token(playerId: string): string;
  /** The one door: checked, authorized and dispatched like a phone's message. */
  act(playerId: string, token: string, action: GameAction): MoveResult;
  /** Lines, questions or who may speak may have changed. */
  talkChanged(): void;
}

export interface DirectorParts {
  gameKey: string;
  /** Every AI seat at this table. */
  seats: ReadonlyMap<string, Persona>;
  stage: Stage;
  brain: Brain;
  voice: Voice;
  clock: Clock;
  random: () => number;
  /** Lines this table heard in its last games. A joke isn't told twice in one evening if it can be helped. */
  heardBefore?: readonly string[];
}

interface Bot {
  persona: Persona;
  seed: number;
  own: OwnMemory;
}

interface Question {
  ask: TalkAsk;
  playerId: string;
  /** Bots are 'open' while they think. */
  status: 'waiting' | 'open' | 'answered' | 'settled';
}

/** One policy or power being explained: who is asked, then a round of argument. */
interface Exchange {
  round: number;
  questions: Question[];
  then: TalkMoment;
  /** Most lines of argument to follow. */
  lines: number;
  heard: SaidClaim | null;
  timers: number[];
}

interface Argument {
  /** What everyone may comment on. Null: only the claim just heard. */
  moment: TalkMoment | null;
  heard: SaidClaim | null;
  left: number;
  spoke: Map<string, number>;
  /** Someone has already groaned or cheered. Once is a reaction, twice is a queue. */
  reacted: boolean;
}

/** A pending move. No timer: waiting for the talk to finish. */
interface Move {
  token: string;
  timer: number | null;
}

/** Below this, a bot had nothing worth the table's time. Later lines must earn it more. */
const WORTH_SAYING = { first: 0.15, later: 0.35 };

/** Plays for someone whose phone is gone. No quirks: it is their chair, not a character. */
const STAND_IN: Persona = { id: 'stand-in', name: '', tagline: '', chatty: 0, hotHeaded: 0.5, nerve: 0.5 };

export class Director {
  private readonly timers: Timers;
  private readonly floor: Floor;
  private readonly bots = new Map<string, Bot>();
  private record: TableRecord = newRecord([]);
  private table: HostState | null = null;
  private news: { prev: HostState | null; next: HostState } | null = null;

  private readonly lines: TalkLine[] = [];
  private readonly said: Set<string>;
  private nextAskId = 1;
  private exchanges: Exchange[] = [];
  private argument: Argument | null = null;
  /** Fingers people pointed at bots that the bot hasn't answered yet, oldest first. */
  private owed: SaidClaim[] = [];
  /** Accusations the accused has already replied to. */
  private readonly answered = new WeakSet<SaidClaim>();
  /** Who volunteered a line lately, so one bot can't own the evening. */
  private readonly volunteers: string[] = [];
  private readonly humanLines = new Map<string, { round: number; count: number; at: number }>();

  private readonly moves = new Map<string, Move>();
  private readonly covered = new Set<string>();
  private stopped = false;

  constructor(private readonly parts: DirectorParts) {
    this.said = new Set(parts.heardBefore);
    this.timers = new Timers(parts.clock);
    this.floor = new Floor(this.timers, () => this.settle());
    for (const [id, persona] of parts.seats) {
      this.bots.set(id, { persona, seed: Math.floor(parts.random() * 0xffffffff), own: newOwnMemory() });
    }
  }

  // ── What the room calls ──────────────────────────────────────────

  /**
   * After every dispatch, before anyone is told: take in what happened.
   * `actorId` and `action` are what caused it; null for a display timer.
   */
  observe(actorId: string | null, action: GameAction | null): void {
    const next = this.parts.stage.table();
    if (!next || this.stopped) return;
    if (!this.table) this.record = newRecord(next.players);
    this.record = observeTable(this.record, this.table, next);
    for (const [id, bot] of this.bots) {
      const seen = this.parts.stage.look(id);
      if (!seen) continue;
      const mine = actorId === id && action ? action : undefined;
      bot.own = observeOwn(bot.own, id, seen.state, seen.priv, mine);
    }
    this.news = { prev: this.table, next };
    this.table = next;
  }

  /** After everyone has been told: talk about it, and line up the next moves. */
  proceed(): void {
    if (this.stopped) return;
    const news = this.news;
    this.news = null;
    if (news?.prev) this.react(news.prev, news.next);
    this.lineUpMoves();
    this.settle();
    this.parts.stage.talkChanged();
  }

  /** Someone's phone came or went. */
  connectionsChanged(): void {
    if (!this.stopped) this.lineUpMoves();
  }

  /** Nobody is watching. Hold everything until someone is. */
  pause(): void {
    this.timers.pause();
  }

  resume(): void {
    this.timers.resume();
  }

  stop(): void {
    this.stopped = true;
    this.timers.stop();
    this.exchanges = [];
    this.argument = null;
    this.moves.clear();
  }

  /** Everything the bots have said this game. */
  get spoken(): string[] {
    return this.lines.filter((l) => l.isAI).map((l) => l.text);
  }

  talkFor(playerId: string | null): TableTalkState {
    const { gameKey } = this.parts;
    if (playerId === null) {
      const asking = this.exchanges.flatMap((e) => e.questions)
        .filter((q) => q.status === 'open' && !this.bots.has(q.playerId))
        .map((q) => ({ playerId: q.playerId, kind: q.ask.kind, round: q.ask.round }));
      return { gameKey, lines: this.lines, asks: [], canSpeak: false, asking };
    }
    return {
      gameKey,
      lines: this.lines,
      asks: this.openQuestions(playerId).map((q) => q.ask),
      canSpeak: this.canSpeak(playerId),
    };
  }

  /** A person tapped something to say. Returns why not, or null if it was taken. */
  say(playerId: string, claim: unknown, askId: unknown): string | null {
    const table = this.table;
    if (this.stopped || !table) return 'Nobody is listening yet';
    if (typeof claim !== 'object' || claim === null) return 'Say what?';
    const tapped = claim as Claim;

    if (askId !== undefined) {
      const question = this.openQuestions(playerId).find((q) => q.ask.id === askId);
      // A second tap, or one that crossed with time running out. Not worth a warning.
      if (!question) return null;
      const answer: Claim | undefined =
        tapped.kind === 'silent' ? { kind: 'silent' } : question.ask.options.find((o) => sameClaim(o, tapped));
      if (!answer) return "That can't be what you held";
      this.answer(question, answer);
      return null;
    }

    if (tapped.kind !== 'accuse' && tapped.kind !== 'vouch') return 'Nobody asked';
    if (!this.canSpeak(playerId)) return 'Give the others a moment';
    const target = table.players.find((p) => p.id === tapped.targetId);
    if (!target?.isAlive || target.id === playerId) return 'Pick someone at the table';

    const before = this.humanLines.get(playerId);
    const count = before?.round === table.round ? before.count : 0;
    this.humanLines.set(playerId, { round: table.round, count: count + 1, at: this.parts.clock.now() });
    this.timers.after(PACE.humanGap, () => this.parts.stage.talkChanged());

    const round = table.round;
    const words: Claim = { kind: tapped.kind, targetId: target.id };
    this.floor.add({
      first: true,
      beat: 0,
      say: () => this.sayForHuman(playerId, words, round),
      done: () => this.argueAbout({ round, speakerId: playerId, claim: words }),
    });
    this.parts.stage.talkChanged();
    return null;
  }

  // ── Reacting to the game ─────────────────────────────────────────

  private react(prev: HostState, next: HostState): void {
    if (next.phase === 'game-over') {
      if (prev.phase === 'game-over') return;
      this.exchanges.forEach((e) => this.dropTimers(e));
      this.exchanges = [];
      this.owed = [];
      this.windDown();
      this.timers.after(PACE.beforeConfess, () => this.argue({ kind: 'game-over' }, 3));
      return;
    }

    if (prev.subPhase === 'nomination-pending' && next.subPhase === 'election-voting') {
      const quiet = this.clear;
      // Only a person nominates over the talk. The vote is theirs to start.
      this.windDown();
      if (quiet && this.chance(0.75)) this.argue({ kind: 'nominated', round: next.round }, 1);
    }

    // Using a power also starts the next round, so those belong to `prev`.
    const formerMayor = prev.players.find((p) => p.isMayor);
    for (const e of next.events) {
      switch (e.type) {
        case 'policy-enacted':
          if (!e.autoEnacted) this.discussPolicy(next, e.policy);
          else if (this.chance(0.6)) this.argueAfter(PACE.beforeCardTalk, { kind: 'policy-enacted', round: next.round });
          break;
        case 'election-failed':
          if (next.subPhase !== 'auto-enact' && this.chance(0.5)) {
            this.argue({ kind: 'election-failed', round: prev.round }, 1);
          }
          break;
        case 'investigation-result':
          if (formerMayor) this.discussPower('checked', prev.round, formerMayor.id, e.targetId);
          break;
        case 'policy-peek-completed':
          if (formerMayor) this.discussPower('peeked', prev.round, formerMayor.id, null);
          break;
        case 'special-mayor-chosen':
          this.windDown();
          if (this.chance(0.5)) this.argue({ kind: 'power-used', round: prev.round }, 1);
          break;
        case 'player-executed':
          this.mourn(e.playerId);
          break;
        default:
          break;
      }
    }
  }

  private discussPolicy(table: HostState, enacted: PolicyType): void {
    const mayor = table.players.find((p) => p.isMayor);
    const commissioner = table.players.find((p) => p.isCommissioner);
    if (!mayor || !commissioner) return;
    // Anything still open is two policies old by now.
    this.exchanges.forEach((e) => this.dropTimers(e));
    this.exchanges = [];
    this.windDown();
    const lines = 1 + (this.chance(0.75) ? 1 : 0) + (this.chance(0.35) ? 1 : 0);
    this.open({
      round: table.round,
      questions: [
        this.question(mayor.id, 'drew', table.round, possibleClaims('drew', enacted)),
        this.question(commissioner.id, 'handed', table.round, possibleClaims('handed', enacted)),
      ],
      then: { kind: 'claims-in', round: table.round },
      lines,
      heard: null,
      timers: [],
    }, PACE.beforeCardTalk);
  }

  private discussPower(kind: 'checked' | 'peeked', round: number, mayorId: string, targetId: string | null): void {
    this.windDown();
    const options: Claim[] = targetId !== null
      ? [{ kind: 'checked', targetId, says: 'citizen' }, { kind: 'checked', targetId, says: 'mob' }]
      : ([0, 1, 2, 3] as Count3[]).map((corrupt) => ({ kind: 'peeked', corrupt }));
    this.open({
      round,
      questions: [this.question(mayorId, kind, round, options)],
      then: { kind: 'power-used', round },
      lines: this.chance(0.5) ? 2 : 1,
      heard: null,
      timers: [],
    }, PACE.beforePowerTalk);
  }

  private mourn(targetId: string): void {
    this.windDown();
    // The dead aren't asked anything more.
    for (const exchange of [...this.exchanges]) {
      const theirs = exchange.questions.filter((q) => q.playerId === targetId && q.status !== 'settled');
      theirs.forEach((q) => { q.status = 'settled'; });
      if (theirs.length > 0) this.carryOn(exchange);
    }
    if (this.bots.has(targetId)) {
      this.floor.add({
        beat: PACE.beforePowerTalk,
        say: () => {
          const words = this.think(targetId, { kind: 'executed', targetId })[0];
          return words ? this.sayForBot(words) : null;
        },
      });
    } else {
      this.floor.add({
        beat: PACE.beforePowerTalk,
        say: () => this.sendOff(targetId),
        done: () => {
          if (this.table?.phase === 'game-over' || !this.chance(0.6)) return;
          this.argue({ kind: 'executed', targetId }, 1);
          if (this.argument) this.argument.reacted = true;
        },
      });
    }
  }

  /** A person at this table was just shot. Somebody has to say something about it. */
  private sendOff(targetId: string): number | null {
    if (this.table?.phase === 'game-over') return null;
    for (const id of shuffled([...this.bots.keys()], this.parts.random)) {
      const words = this.think(id, { kind: 'executed', targetId }).find((w) => isReaction(w) && w.targetId === targetId);
      if (!words) continue;
      this.volunteers.push(id);
      return this.sayForBot(words);
    }
    return null;
  }

  // ── Questions and answers ────────────────────────────────────────

  private question(playerId: string, kind: AskKind, round: number, options: Claim[]): Question {
    return { ask: { id: `ask-${this.nextAskId++}`, kind, round, options }, playerId, status: 'waiting' };
  }

  private openQuestions(playerId: string): Question[] {
    if (this.bots.has(playerId)) return [];
    return this.exchanges.flatMap((e) => e.questions).filter((q) => q.playerId === playerId && q.status === 'open');
  }

  private open(exchange: Exchange, wait: number): void {
    this.exchanges.push(exchange);
    const askFor = exchange.questions[0].ask.kind === 'checked' ? PACE.askForCheck : PACE.askFor;
    exchange.timers.push(this.timers.after(wait, () => {
      exchange.timers.push(
        this.timers.after(PACE.askNextAfter, () => this.askNext(exchange)),
        this.timers.after(askFor, () => this.timeUp(exchange)),
      );
      this.askNext(exchange);
    }));
  }

  private askNext(exchange: Exchange): void {
    const question = exchange.questions.find((q) => q.status === 'waiting');
    if (!question) return;
    question.status = 'open';
    if (this.bots.has(question.playerId)) {
      exchange.timers.push(this.timers.after(this.between(PACE.botAnswers), () => this.botAnswers(question)));
    } else {
      this.parts.stage.talkChanged();
    }
  }

  private botAnswers(question: Question): void {
    if (question.status !== 'open') return;
    question.status = 'answered';
    const { ask, playerId } = question;
    this.floor.add({
      say: () => {
        // Shot while waiting to speak, or the game ended first.
        if (question.status !== 'answered' || this.table?.phase === 'game-over') return null;
        const words = this.think(playerId, { kind: 'asked', ask: ask.kind, round: ask.round }).find(
          ({ claim }) => claim && (claim.kind === 'silent' || ask.options.some((o) => sameClaim(o, claim))),
        );
        if (words) return this.sayForBot(words, ask.round);
        console.error(`[bots] no usable answer to '${ask.kind}'; giving any answer the facts allow`);
        const claim = ask.options[Math.floor(this.parts.random() * ask.options.length)];
        const targetId = claim.kind === 'checked' ? claim.targetId : null;
        return this.sayForBot({ act: 'claim', speakerId: playerId, targetId, claim, reason: null, urgency: 1 }, ask.round);
      },
      done: () => this.settled(question),
    });
  }

  private answer(question: Question, claim: Claim): void {
    question.status = 'answered';
    this.floor.add({
      first: true,
      beat: 0,
      say: () => this.sayForHuman(question.playerId, claim, question.ask.round),
      done: () => this.settled(question),
    });
    this.parts.stage.talkChanged();
  }

  private settled(question: Question): void {
    if (question.status === 'settled') return;
    question.status = 'settled';
    const exchange = this.exchanges.find((e) => e.questions.includes(question));
    if (exchange) this.carryOn(exchange);
  }

  private timeUp(exchange: Exchange): void {
    for (const question of exchange.questions) {
      if (question.status === 'open' && !this.bots.has(question.playerId)) this.answer(question, { kind: 'silent' });
    }
  }

  private carryOn(exchange: Exchange): void {
    if (exchange.questions.some((q) => q.status !== 'settled')) {
      this.askNext(exchange);
      return;
    }
    this.dropTimers(exchange);
    this.exchanges = this.exchanges.filter((e) => e !== exchange);
    this.argue(exchange.then, exchange.lines, exchange.heard);
  }

  private dropTimers(exchange: Exchange): void {
    exchange.timers.forEach((t) => this.timers.cancel(t));
  }

  // ── Arguing ──────────────────────────────────────────────────────

  private argueAfter(wait: number, moment: TalkMoment): void {
    this.floor.add({ idle: true, beat: wait, say: () => null, done: () => this.argue(moment, 1) });
  }

  private argue(moment: TalkMoment | null, lines: number, heard: SaidClaim | null = null): void {
    if (this.argument) {
      // Something newer to talk about. Whoever is speaking finishes first.
      this.argument.moment = moment ?? this.argument.moment;
      this.argument.heard = heard ?? this.argument.heard;
      this.argument.left = Math.max(this.argument.left, lines);
      return;
    }
    this.argument = { moment, heard, left: lines, spoke: new Map(), reacted: false };
    this.nextVoice();
  }

  /** Someone just pointed a finger or vouched. It should get an answer. */
  private argueAbout(said: SaidClaim): void {
    if (this.table?.phase === 'game-over') return;
    const target = 'targetId' in said.claim ? said.claim.targetId : null;
    const aBot = target !== null && this.bots.has(target);
    this.argue(null, Math.max(1, this.owed.length) + (aBot && this.chance(0.4) ? 1 : 0), said);
  }

  private nextVoice(): void {
    const argument = this.argument;
    if (!argument) return;
    let reply = false;
    this.floor.add({
      idle: true,
      say: () => {
        if (this.argument !== argument || (argument.left <= 0 && this.owed.length === 0)) return null;
        const words = this.choose(argument);
        if (!words) {
          argument.left = 0;
          return null;
        }
        for (const said of [argument.heard, ...this.owed]) {
          if (said && accusedIn(said.claim) === words.speakerId) this.answered.add(said);
        }
        // Answering a person isn't taking a turn: what this one had to say about the cards can still follow.
        const stillOwed = this.owed.filter((said) => words.act !== 'defend-self' || accusedIn(said.claim) !== words.speakerId);
        reply = stillOwed.length < this.owed.length;
        this.owed = stillOwed;
        if (!reply) argument.spoke.set(words.speakerId, (argument.spoke.get(words.speakerId) ?? 0) + 1);
        argument.reacted ||= isReaction(words);
        this.volunteers.push(words.speakerId);
        return this.sayForBot(words);
      },
      done: () => {
        if (this.argument !== argument) return;
        if (!reply) argument.left--;
        if (argument.left > 0 || (reply && this.owed.length > 0)) {
          this.nextVoice();
        } else {
          this.argument = null;
          this.settle();
        }
      },
    });
  }

  /** The most pressing thing any bot wants to say, with the quieter ones given their turn. */
  private choose(argument: Argument): SpeechIntent | null {
    const { moment, spoke } = argument;
    // A person who points at a bot gets an answer from that bot, whatever else
    // it would rather do, and even if someone else has spoken since.
    this.owed = this.owed.filter((said) => this.isAlive(accusedIn(said.claim)));
    const owed = this.owed[0] ?? null;
    const heard = owed ?? argument.heard;
    const accused = heard ? accusedIn(heard.claim) : null;
    const mustAnswer = owed !== null;
    const first = spoke.size === 0;
    const recent = this.volunteers.slice(-8);
    let best: { words: SpeechIntent; score: number } | null = null;

    for (const id of this.bots.keys()) {
      const answered = id === accused && heard !== null && this.answered.has(heard) && !mustAnswer;
      const answering = id === accused && !answered;
      // One line each, and one more to answer a new accusation.
      if (!(answering && mustAnswer) && (spoke.get(id) ?? 0) > (answering ? 1 : 0)) continue;

      const wanted: SpeechIntent[] = [];
      if (heard && heard.speakerId !== id && !answered) wanted.push(...this.think(id, { kind: 'heard', said: heard }));
      if (moment) wanted.push(...this.think(id, moment));
      // "Finally, some good news" means nothing once the next vote is on.
      if (moment?.kind === 'claims-in' && this.table?.phase !== 'election') wanted.push(...this.think(id, { kind: 'policy-enacted', round: moment.round }));
      if (answering && mustAnswer && !wanted.some((w) => w.act === 'defend-self')) {
        wanted.push({ act: 'defend-self', speakerId: id, targetId: heard!.speakerId, claim: null, reason: null, urgency: 1 });
      }
      // A person stuck up for this one. It says so, unless someone has something better.
      if (heard?.claim.kind === 'vouch' && heard.claim.targetId === id && !this.bots.has(heard.speakerId)) {
        wanted.push({ act: 'back', speakerId: id, targetId: heard.speakerId, claim: null, reason: null, urgency: 0.35 });
      }

      for (const words of wanted) {
        const forced = answering && mustAnswer && words.act === 'defend-self';
        if (argument.reacted && isReaction(words)) continue;
        if (!forced && words.urgency < (first || answering ? WORTH_SAYING.first : WORTH_SAYING.later)) continue;
        const score =
          words.urgency +
          (forced ? 2 : answering ? 0.6 : 0) +
          0.15 * this.parts.random() -
          0.12 * recent.filter((v) => v === id).length -
          (recent.at(-1) === id && !answering ? 0.3 : 0);
        if (!best || score > best.score) best = { words, score };
      }
    }
    return best?.words ?? null;
  }

  /** The game has moved on: finish the current line, skip the rest. */
  private windDown(): void {
    this.argument = null;
    this.floor.dropIdle();
    for (const exchange of this.exchanges) exchange.lines = Math.min(exchange.lines, 1);
    if (this.owed.length > 0) this.argue(null, this.owed.length);
  }

  // ── Speaking ─────────────────────────────────────────────────────

  private think(id: string, moment: TalkMoment): SpeechIntent[] {
    const bot = this.bots.get(id);
    const view = this.viewOf(id);
    if (!bot || !view) return [];
    // The dead get their last words, and their say once it's all over.
    const allowed = moment.kind === 'game-over' || (moment.kind === 'executed' && moment.targetId === id);
    if (!allowed && !view.state.players.some((p) => p.id === id && p.isAlive)) return [];
    try {
      return this.parts.brain.decideTalk(view, moment, bot.persona).filter((w) => w.speakerId === id);
    } catch (err) {
      console.error(`[bots] decideTalk failed at '${moment.kind}':`, err);
      return [];
    }
  }

  private sayForBot(words: SpeechIntent, round = this.table?.round ?? 0): number | null {
    const bot = this.bots.get(words.speakerId);
    if (!bot) return null;
    const seed = (bot.seed ^ Math.imul(this.lines.length + 1, 0x9e3779b1)) >>> 0;
    let text = '';
    try {
      text = this.parts.voice.speak(words, bot.persona, this.record, this.said, seed);
    } catch (err) {
      console.error(`[bots] no words for '${words.act}':`, err);
    }
    return this.put(words.speakerId, text, claimIn(words), words.targetId, round, true);
  }

  private sayForHuman(playerId: string, claim: Claim, round: number): number | null {
    const name = this.record.seats.find((s) => s.id === playerId)?.name ?? '';
    let text = '';
    try {
      text = this.parts.voice.humanLine(claim, name, this.record);
    } catch (err) {
      console.error(`[bots] no words for a person's '${claim.kind}':`, err);
    }
    return this.put(playerId, text, claim, 'targetId' in claim ? claim.targetId : null, round, false);
  }

  /** Put a line on the TV and in the record. The table knows it from this moment on. */
  private put(
    speakerId: string, text: string, claim: Claim | null, aboutId: string | null, round: number, isAI: boolean,
  ): number | null {
    if (claim) {
      const said: SaidClaim = { round, speakerId, claim };
      this.record = addClaim(this.record, said);
      if (claim.kind === 'accuse' || claim.kind === 'vouch' || claim.kind === 'checked') {
        if (this.argument) this.argument.heard = said;
        for (const e of this.exchanges) if (e.round === round) e.heard = said;
        const accused = accusedIn(claim);
        if (!isAI && accused !== null && this.bots.has(accused)) this.owed.push(said);
      }
    }
    if (!text) return null;
    const holdMs = isAI ? holdFor(text) : holdForHuman(text);
    this.lines.push({ id: this.lines.length + 1, round, speakerId, text, claim, aboutId, isAI, holdMs });
    this.said.add(text);
    this.parts.stage.talkChanged();
    return holdMs;
  }

  private isAlive(playerId: string | null): boolean {
    return this.table?.players.some((p) => p.id === playerId && p.isAlive) ?? false;
  }

  private canSpeak(playerId: string): boolean {
    const table = this.table;
    if (this.stopped || !table || this.bots.has(playerId)) return false;
    if (table.phase === 'lobby' || table.phase === 'role-reveal' || table.phase === 'game-over') return false;
    if (!table.players.some((p) => p.id === playerId && p.isAlive)) return false;
    const last = this.humanLines.get(playerId);
    if (!last) return true;
    if (this.parts.clock.now() - last.at < PACE.humanGap) return false;
    return last.round !== table.round || last.count < HUMAN_LINES_PER_ROUND;
  }

  // ── Moving ───────────────────────────────────────────────────────

  /** Nobody is speaking, being asked, or about to answer. */
  private get clear(): boolean {
    return !this.floor.busy && this.argument === null && this.exchanges.length === 0;
  }

  /** If the table has gone quiet, whoever was waiting for that may move. */
  private settle(): void {
    if (this.stopped || !this.clear) return;
    for (const [id, move] of this.moves) {
      if (move.timer === null) this.moveAfter(id, move.token, this.between(PACE.afterTalk));
    }
  }

  private lineUpMoves(): void {
    const { stage, random } = this.parts;
    const table = stage.table();
    if (!table) return;
    const connected = new Set(table.players.filter((p) => p.isConnected).map((p) => p.id));
    const due = new Set(table.waitingOnPlayerIds);
    for (const id of this.covered) if (connected.has(id)) this.covered.delete(id);

    for (const [id, move] of this.moves) {
      const cameBack = !this.bots.has(id) && connected.has(id);
      if (due.has(id) && !cameBack && move.token === stage.token(id)) continue;
      this.timers.cancel(move.timer);
      this.moves.delete(id);
    }

    const up = shuffled([...due].filter((id) => this.bots.has(id) && !this.moves.has(id)), random);
    up.forEach((id, i) => {
      // Spread over the span, so votes land one by one and not in a clump.
      const [min, max] = paceOf(table);
      const wait = min + ((max - min) * (i + random())) / up.length;
      this.moveAfter(id, stage.token(id), wait);
    });

    const someoneWaiting = this.someoneElseHere(table);
    for (const id of due) {
      if (this.bots.has(id) || this.moves.has(id) || connected.has(id) || !someoneWaiting) continue;
      this.moveAfter(id, stage.token(id), this.covered.has(id) ? PACE.coverAgain : PACE.coverAbsent);
    }
  }

  /** A person who is actually here. An empty table can wait for its players. */
  private someoneElseHere(table: HostState): boolean {
    return table.players.some((p) => p.isConnected && !this.bots.has(p.id));
  }

  private moveAfter(id: string, token: string, wait: number): void {
    this.moves.set(id, { token, timer: this.timers.after(wait, () => this.move(id, token)) });
  }

  private move(id: string, token: string): void {
    const { stage, brain, random } = this.parts;
    this.moves.delete(id);
    if (token !== stage.token(id)) return;
    const view = this.viewOf(id);
    if (!view?.state.isMyTurn) return;
    const isBot = this.bots.has(id);
    if (!isBot && !this.someoneElseHere(view.state)) return;

    if (waitsForQuiet(view.state) && !this.clear) {
      this.moves.set(id, { token, timer: null });
      return;
    }
    if (!isBot) this.covered.add(id);

    if (view.state.subPhase === 'role-reveal-waiting') {
      stage.act(id, token, { type: 'acknowledge-role', playerId: id });
      return;
    }

    let result: MoveResult = 'illegal';
    try {
      const action = brain.decideAction(view, this.bots.get(id)?.persona ?? STAND_IN);
      result = stage.act(id, token, action);
      if (result === 'illegal') console.error(`[bots] illegal move at ${view.state.subPhase}:`, action);
    } catch (err) {
      console.error(`[bots] decideAction failed at ${view.state.subPhase}:`, err);
    }
    if (result !== 'illegal') return;
    for (const action of possibleMoves(id, view.state, view.priv, random)) {
      if (stage.act(id, token, action) !== 'illegal') return;
    }
    console.error(`[bots] no legal move found at ${view.state.subPhase}`);
  }

  private viewOf(id: string): BotView | null {
    const seen = this.parts.stage.look(id);
    if (!seen) return null;
    const bot = this.bots.get(id);
    return {
      meId: id,
      seed: bot?.seed ?? 1,
      state: seen.state,
      priv: seen.priv,
      record: this.record,
      own: bot?.own ?? newOwnMemory(),
    };
  }

  // ── Small helpers ────────────────────────────────────────────────

  private chance(p: number): boolean {
    return this.parts.random() < p;
  }

  private between([min, max]: Span): number {
    return min + (max - min) * this.parts.random();
  }
}

/** What a bot's words assert, for the record. */
function claimIn(words: SpeechIntent): Claim | null {
  // The game is over and this takes an old claim back. It isn't a new one.
  if (words.act === 'confess') return null;
  if (words.claim) return words.claim;
  if (words.act === 'accuse' && words.targetId) return { kind: 'accuse', targetId: words.targetId };
  if (words.act === 'vouch' && words.targetId) return { kind: 'vouch', targetId: words.targetId };
  return null;
}

const isReaction = (words: SpeechIntent): boolean => words.act === 'react-good' || words.act === 'react-bad';

function accusedIn(claim: Claim): string | null {
  if (claim.kind === 'accuse') return claim.targetId;
  return claim.kind === 'checked' && claim.says === 'mob' ? claim.targetId : null;
}

function paceOf(table: HostState): Span {
  switch (table.subPhase) {
    case 'role-reveal-waiting': return PACE.acknowledgeRole;
    case 'election-voting': return PACE.vote;
    case 'nomination-pending':
    case 'executive-power-pending': return PACE.mayorPick;
    default: return PACE.cards;
  }
}

/** A Mayor hears people out before naming a name. Votes and cards don't wait. */
function waitsForQuiet(table: HostState): boolean {
  return (
    table.subPhase === 'nomination-pending' ||
    table.subPhase === 'executive-power-pending' ||
    table.subPhase === 'policy-peek-viewing'
  );
}
