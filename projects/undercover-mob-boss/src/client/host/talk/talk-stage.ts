import './talk-stage.css';
import { gsap } from 'gsap';
import type { HostState, PublicPlayer, RevealedPlayer } from '../../../shared/protocol';
import type { Claim, TableTalkState, TalkLine } from '../../../shared/table-talk';
import { createPortrait } from '../components/portraits';
import { createTalkPlayer } from './talk-player';
import { noteGovernment, onRecord, type Governments, type Statement } from './on-record';

/**
 * The foot of the TV at a table with gangsters: whoever is talking, and above
 * them what the last government said about its cards. It sits over every overlay,
 * and the overlays leave it room (see talk-stage.css).
 */
export interface TalkStage {
  el: HTMLElement;
  /** Every state update during a game. */
  setState(state: HostState): void;
  receive(talk: TableTalkState): void;
  /** Back to the lobby: nobody is talking. */
  clear(): void;
}

export function createTalkStage(onSpeaker: (speakerId: string | null, aboutId: string | null) => void): TalkStage {
  const el = make('div', 'talk-stage');
  const recordEl = make('div', 'talk-record', make('div', 'talk-record-row', el));
  recordEl.dataset.testId = 'host-talk-record';

  let state: HostState | null = null;
  let talk: TableTalkState | null = null;
  let governments: Governments = new Map();
  let current: HTMLElement | null = null;
  let recordKey = '';

  const player = createTalkPlayer(show);

  function show(line: TalkLine | null): void {
    const leaving = current;
    const sameSpeaker = leaving !== null && leaving.dataset.speakerId === line?.speakerId;
    current = null;
    if (leaving) {
      gsap.killTweensOf(leaving);
      gsap.to(leaving, { opacity: 0, duration: 0.25, ease: 'power2.in', onComplete: () => leaving.remove() });
    }
    el.classList.toggle('talk-stage--speaking', line !== null);
    onSpeaker(line?.speakerId ?? null, line?.aboutId ?? null);
    if (!line || !state) return;

    const speech = createSpeech(line, state);
    el.appendChild(speech);
    current = speech;

    gsap.from(speech.querySelector('.talk-speech__body'), { opacity: 0, x: -24, duration: 0.45, delay: 0.1, ease: 'power3.out' });
    // The same person carrying on doesn't walk in again.
    if (!sameSpeaker) {
      gsap.from(speech.querySelector('.portrait--bust'), { yPercent: 35, opacity: 0, duration: 0.5, ease: 'power3.out' });
    }
  }

  function updateRecord(): void {
    const record = talk && state && state.phase !== 'game-over' ? onRecord(talk.lines, governments, talk.asking) : null;
    const key = JSON.stringify(record);
    if (key === recordKey) return;
    recordKey = key;
    recordEl.replaceChildren();
    recordEl.classList.toggle('talk-record--empty', !record);
    if (!record || !state) return;
    make('span', 'talk-record__title', recordEl, `Round ${record.round}`);
    for (const statement of record.statements) recordEl.appendChild(createStatement(statement, state.players));
  }

  return {
    el,
    setState(next) {
      // A lower round is a new game: last game's governments mean nothing.
      if (state && next.round < state.round) governments = new Map();
      state = next;
      noteGovernment(governments, next);
      updateRecord();
    },
    receive(next) {
      talk = next;
      player.receive(next);
      updateRecord();
    },
    clear() {
      player.stop();
      state = null;
      talk = null;
      governments = new Map();
      updateRecord();
    },
  };
}

// ── One line ───────────────────────────────────────────────────────

/** Longer lines are set smaller, so three rows always hold them. */
const LINE_LENGTHS = { short: 58, medium: 110 };

function createSpeech(line: TalkLine, state: HostState): HTMLElement {
  const speaker = state.players.find((p) => p.id === line.speakerId);
  const about = line.aboutId === line.speakerId ? undefined : state.players.find((p) => p.id === line.aboutId);

  const speech = make('div', 'talk-speech');
  speech.dataset.testId = 'host-talk-line';
  speech.dataset.speakerId = line.speakerId;
  speech.appendChild(createPortrait(speaker ?? { name: '?' }, 'bust'));

  const body = make('div', 'talk-speech__body', speech);
  const who = make('div', 'talk-speech__who', body);
  make('span', 'talk-speech__name', who, speaker?.name ?? '');
  const title = speaker && titleOf(speaker, state);
  if (title) make('span', `talk-speech__title talk-speech__title--${title.tone}`, who, title.text);
  if (about) {
    make('span', 'talk-speech__verb', who, verbFor(line.claim));
    who.appendChild(createPortrait(about, 'face'));
    make('span', 'talk-speech__about', who, about.name);
  }

  const size = line.text.length <= LINE_LENGTHS.short ? 'short' : line.text.length <= LINE_LENGTHS.medium ? 'medium' : 'long';
  make('p', `talk-speech__line talk-speech__line--${size}`, body, `\u201C${curly(line.text)}\u201D`);
  return speech;
}

/** Typeset quotes: 'a quoted bit' gets a pair, and every other mark is an apostrophe. */
function curly(text: string): string {
  return text.replace(/(^|\s)'([^']+)'(?=[\s.,!?]|$)/g, '$1\u2018$2\u2019').replaceAll("'", '\u2019');
}

function verbFor(claim: Claim | null): string {
  if (claim?.kind === 'accuse') return 'accuses';
  if (claim?.kind === 'vouch') return 'vouches for';
  return 'about';
}

/** The office they hold now or, once the cards are up, who they were all along. */
function titleOf(player: PublicPlayer | RevealedPlayer, state: HostState): { text: string; tone: string } | null {
  if (state.phase === 'game-over' && 'role' in player) {
    if (player.role === 'mob-boss') return { text: 'Mob Boss', tone: 'mob' };
    if (player.role === 'mob-soldier') return { text: 'Mob Soldier', tone: 'mob' };
    return { text: 'Citizen', tone: 'citizen' };
  }
  if (player.isMayor) return { text: 'Mayor', tone: 'mayor' };
  if (player.isCommissioner) return { text: 'Commissioner', tone: 'commissioner' };
  return null;
}

// ── The record ─────────────────────────────────────────────────────

function createStatement({ speakerId, office, claims, thinking }: Statement, players: PublicPlayer[]): HTMLElement {
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '';
  const el = make('span', 'talk-record__statement');
  if (office) make('span', `talk-record__office talk-record__office--${office}`, el, office === 'mayor' ? 'Mayor' : 'Commissioner');
  make('span', `talk-record__name talk-record__name--${office ?? 'none'}`, el, nameOf(speakerId));
  for (const claim of claims) {
    switch (claim.kind) {
      case 'drew':
        el.append(word('drew'), cards(claim.corrupt, 3), word('passed'), cards(claim.gave, 2));
        break;
      case 'handed':
        el.append(word('was handed'), cards(claim.corrupt, 2));
        break;
      case 'peeked':
        el.append(word('saw next', true), cards(claim.corrupt, 3));
        break;
      case 'checked':
        el.append(word(`says ${nameOf(claim.targetId)} is ${claim.says === 'mob' ? 'with the mob' : 'a citizen'}`, true));
        break;
      case 'silent':
        el.append(word('wouldn\u2019t say'));
        break;
    }
  }
  if (thinking) {
    el.classList.add('talk-record__statement--thinking');
    el.append(word('is choosing their words\u2026', claims.length > 0));
  }
  return el;
}

const word = (text: string, more = false) =>
  make('span', more ? 'talk-record__word talk-record__word--more' : 'talk-record__word', undefined, text);

/** Little cards, the corrupt ones first. */
function cards(corrupt: number, total: number): HTMLElement {
  const el = make('span', 'talk-record__cards');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${corrupt} corrupt of ${total}`);
  for (let i = 0; i < total; i++) make('span', `talk-record__card talk-record__card--${i < corrupt ? 'bad' : 'good'}`, el);
  return el;
}

function make(tag: string, className: string, parent?: HTMLElement, text?: string): HTMLElement {
  const el = document.createElement(tag);
  el.className = className;
  if (text !== undefined) el.textContent = text;
  parent?.appendChild(el);
  return el;
}
