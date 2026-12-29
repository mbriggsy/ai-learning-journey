// ── Table Talk ──────────────────────────────────────────────────────
// How a player speaks to the gangsters: answer what the table asks, or
// point a finger. Lives outside #app so it survives screen changes.
//
// A sheet slides up from the bottom. Put away, it waits as a bar in a strip
// that every screen leaves free, so it never sits on top of a button.
//
// Phones are in view of the next player: nothing here is coloured by what's
// at stake, and nothing here knows the player's role.

import type { AppState } from '../state/store';
import type { ScreenId } from '../router';
import type { Claim, TableTalkState, TalkAsk } from '../../shared/table-talk';
import type { ErrorCode } from '../../shared/protocol';
import { askPanel, type AskPanel } from '../state/table-talk';
import { send } from '../connection';
import { hapticPeek, hapticTap } from '../haptics';

/** Screens with a move to make. An ask waits in the strip until it's made. */
const MOVE_FIRST: Partial<Record<ScreenId, string>> = {
  'vote': 'Vote first',
  'mayor-nomination': 'Nominate first',
  'mayor-hand': 'Cards first',
  'commissioner-hand': 'Cards first',
  'veto-response': 'Veto first',
  'power-investigate': 'Power first',
  'power-nominate': 'Power first',
  'power-peek': 'Power first',
  'power-execute': 'Power first',
};

/** An unopened investigation file must not be spoiled by the question about it. */
const NO_ASKS: readonly ScreenId[] = ['lobby', 'role-reveal', 'investigation-result', 'spectator', 'game-over'];
/** Screens with a quiet moment and room for the button. */
const CAN_POINT: readonly ScreenId[] = ['waiting', 'vote', 'mayor-nomination'];
const NO_STRIP: readonly ScreenId[] = ['lobby', 'role-reveal', 'game-over'];

/** Lets the screen underneath settle, and the cards behind an ask arrive. */
const OPEN_DELAY_MS = 700;
/** A tap meant for the screen below must not land on a sheet sliding over it. */
const TAP_GUARD_MS = 400;
/** If the server still has the ask after this long, the answer never got there. */
const ANSWER_TIMEOUT_MS = 4000;

type Open = { kind: 'ask'; askId: string } | { kind: 'point' } | null;

let app: AppState | null = null;
let screen: ScreenId = 'lobby';
let open: Open = null;
let openedAt = 0;
let openTimer: ReturnType<typeof setTimeout> | null = null;
let chosen: number | string | null = null;
/** Asks the player put away with "Later". They stay in the strip. */
let putAway = new Set<string>();
/** Asks answered but not yet cleared by the server. */
let answered = new Map<string, ReturnType<typeof setTimeout>>();
let lastSay: { at: number; askId: string | null } | null = null;
/** What the strip and the sheet show now, so an unrelated update leaves them alone. */
let stripShows = '';
let sheetShows = '';

let rootEl: HTMLElement | null = null;
let scrimEl: HTMLElement | null = null;
let sheetEl: HTMLElement | null = null;
let stripEl: HTMLElement | null = null;

// ── Called by the store ────────────────────────────────────────────

/** Keep the bottom strip free on every in-game screen, so nothing jumps when it fills. */
export function reserveTalkSpace(talk: TableTalkState | null, shown: ScreenId): void {
  document.body.classList.toggle('has-talk', talk !== null && !NO_STRIP.includes(shown));
}

export function updateTableTalk(state: AppState, target: ScreenId): void {
  app = state;
  screen = target;
  if (!state.talk) {
    if (rootEl) tearDown();
    return;
  }
  if (!rootEl) build();
  refresh();
}

/**
 * Was that error about something we just said? The table moves fast, and a
 * line that came too late needs no red box. Puts the ask back if it's still open.
 */
export function takeSayRefusal(code: ErrorCode): boolean {
  if (!lastSay || Date.now() - lastSay.at > 3000) return false;
  if (code !== 'INVALID_ACTION' && code !== 'WRONG_PHASE' && code !== 'NOT_YOUR_TURN') return false;
  const { askId } = lastSay;
  lastSay = null;
  if (askId) forgetAnswer(askId);
  refresh();
  return true;
}

// ── What should be showing ─────────────────────────────────────────

function currentAsk(): TalkAsk | null {
  if (NO_ASKS.includes(screen)) return null;
  return app?.talk?.asks.find((a) => !answered.has(a.id)) ?? null;
}

function mayPoint(): boolean {
  return (app?.talk?.canSpeak ?? false) && CAN_POINT.includes(screen);
}

function refresh(): void {
  if (!app?.talk) return;

  // The server has let go of these; stop tracking them.
  const live = new Set(app.talk.asks.map((a) => a.id));
  for (const id of [...answered.keys()]) if (!live.has(id)) forgetAnswer(id);
  putAway = new Set([...putAway].filter((id) => live.has(id)));

  const ask = currentAsk();
  if (open?.kind === 'ask' && open.askId !== ask?.id) closeSheet();
  if (open?.kind === 'point' && !CAN_POINT.includes(screen)) closeSheet();

  if (open) {
    renderSheet();
  } else if (ask && opensByItself(ask)) {
    openTimer ??= setTimeout(() => {
      openTimer = null;
      const now = currentAsk();
      if (!open && now && opensByItself(now)) openSheet({ kind: 'ask', askId: now.id });
      refresh();
    }, OPEN_DELAY_MS);
  }
  renderStrip(ask);
}

function opensByItself(ask: TalkAsk): boolean {
  return !putAway.has(ask.id) && !(screen in MOVE_FIRST);
}

// ── Saying it ──────────────────────────────────────────────────────

function say(claim: Claim, ask: TalkAsk | null): void {
  hapticTap();
  send({ type: 'say', payload: ask ? { claim, askId: ask.id } : { claim } });
  lastSay = { at: Date.now(), askId: ask?.id ?? null };
  if (ask) {
    answered.set(ask.id, setTimeout(() => {
      forgetAnswer(ask.id);
      refresh();
    }, ANSWER_TIMEOUT_MS));
  }
  closeSheet();
  refresh();
}

function forgetAnswer(askId: string): void {
  const timer = answered.get(askId);
  if (timer) clearTimeout(timer);
  answered.delete(askId);
}

// ── Opening and closing ────────────────────────────────────────────

function openSheet(next: NonNullable<Open>): void {
  open = next;
  openedAt = Date.now();
  chosen = null;
  sheetShows = '';
  if (next.kind === 'ask') hapticPeek();
  renderSheet();
  rootEl!.classList.add('table-talk--open');
  sheetEl!.inert = false;
}

function closeSheet(): void {
  open = null;
  chosen = null;
  rootEl?.classList.remove('table-talk--open');
  if (sheetEl) sheetEl.inert = true;
}

/** "Later", "Vote first", or a tap above the sheet. */
function putSheetAway(): void {
  if (Date.now() - openedAt < TAP_GUARD_MS) return;
  if (open?.kind === 'ask' && !(screen in MOVE_FIRST)) putAway.add(open.askId);
  closeSheet();
  refresh();
}

function whenSettled(action: () => void): () => void {
  return () => {
    if (open && Date.now() - openedAt >= TAP_GUARD_MS) action();
  };
}

// ── DOM ────────────────────────────────────────────────────────────

function make<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function build(): void {
  rootEl = make('div', 'table-talk');
  stripEl = make('div', 'table-talk__strip');
  scrimEl = make('div', 'table-talk__scrim');
  scrimEl.addEventListener('click', putSheetAway);
  sheetEl = make('section', 'table-talk__sheet');
  sheetEl.setAttribute('role', 'dialog');
  sheetEl.dataset.testId = 'talk-sheet';
  sheetEl.inert = true;
  rootEl.append(stripEl, scrimEl, sheetEl);
  document.body.appendChild(rootEl);
}

function tearDown(): void {
  if (openTimer) clearTimeout(openTimer);
  openTimer = null;
  for (const id of [...answered.keys()]) forgetAnswer(id);
  putAway.clear();
  open = null;
  lastSay = null;
  stripShows = '';
  sheetShows = '';
  rootEl?.remove();
  rootEl = scrimEl = sheetEl = stripEl = null;
}

function renderStrip(ask: TalkAsk | null): void {
  let shows = '';
  if (!open && ask && !openTimer) shows = 'ask';
  else if (!open && !ask && mayPoint()) shows = 'point';
  if (shows === stripShows) return;
  stripShows = shows;

  stripEl!.replaceChildren();
  if (shows === 'ask') {
    const bar = make('button', 'table-talk__waiting', 'The table wants an answer');
    bar.dataset.testId = 'talk-ask-bar';
    bar.addEventListener('click', () => {
      const now = currentAsk();
      if (!open && now) {
        putAway.delete(now.id);
        openSheet({ kind: 'ask', askId: now.id });
      }
      refresh();
    });
    stripEl!.appendChild(bar);
  } else if (shows === 'point') {
    const btn = make('button', 'table-talk__point', 'Point a finger');
    btn.dataset.testId = 'talk-point-btn';
    btn.addEventListener('click', () => {
      if (!open && mayPoint()) openSheet({ kind: 'point' });
      refresh();
    });
    stripEl!.appendChild(btn);
  }
}

function renderSheet(): void {
  if (open?.kind === 'ask') renderAsk();
  else if (open?.kind === 'point') renderPoint();
}

function sheetHead(kicker: string, question: string, away: string): HTMLElement {
  const head = make('header', 'table-talk__head');
  const awayBtn = make('button', 'table-talk__away', away);
  awayBtn.dataset.testId = 'talk-away';
  awayBtn.addEventListener('click', putSheetAway);
  head.append(make('p', 'table-talk__kicker', kicker), awayBtn, make('h2', 'table-talk__question', question));
  sheetEl!.setAttribute('aria-label', question);
  return head;
}

function renderAsk(): void {
  const ask = currentAsk();
  if (!ask || !app?.serverState) return;
  const panel = askPanel(ask, app.talkMemory, app.serverState.players);
  const away = MOVE_FIRST[screen] ?? 'Later';

  const shows = JSON.stringify([panel, away]);
  if (shows === sheetShows) return;
  sheetShows = shows;
  sheetEl!.replaceChildren(sheetHead(panel.reason, 'What do you tell the table?', away), ...askBody(ask, panel));
}

function askBody(ask: TalkAsk, panel: AskPanel): HTMLElement[] {
  const saw = make('p', 'table-talk__saw');
  saw.dataset.testId = 'talk-saw';
  if (panel.saw) {
    if (panel.options.some((o) => o.isTruth)) saw.append(truthMark(), ' ');
    saw.append(`The truth: ${panel.saw.replace(/^You/, 'you')}`);
  } else {
    saw.textContent = 'This phone has no note of what you saw.';
  }

  const list = make('div', 'table-talk__options screen-content--scrollable');
  const sayBtn = make('button', 'action-btn table-talk__say', 'Tell the table');
  sayBtn.dataset.testId = 'talk-say';

  const buttons = panel.options.map((option, i) => {
    const btn = make('button', 'table-talk__option');
    if (option.claim.kind === 'silent') btn.classList.add('table-talk__option--silent');
    btn.dataset.testId = 'talk-option';
    btn.dataset.claim = option.claim.kind;
    const words = make('span', 'table-talk__option-words');
    words.append(make('span', 'table-talk__option-say', option.say));
    if (option.then) words.append(' ', make('span', 'table-talk__option-then', option.then));
    btn.append(words);
    if (option.isTruth) btn.append(truthMark());
    btn.addEventListener('click', whenSettled(() => {
      hapticTap();
      chosen = i;
      showChosen();
    }));
    return btn;
  });

  const showChosen = (): void => {
    buttons.forEach((btn, i) => {
      btn.classList.toggle('table-talk__option--chosen', i === chosen);
      btn.setAttribute('aria-pressed', String(i === chosen));
    });
    sayBtn.disabled = chosen === null;
    const silent = typeof chosen === 'number' && panel.options[chosen]?.claim.kind === 'silent';
    sayBtn.textContent = silent ? 'Keep quiet' : 'Tell the table';
  };
  showChosen();

  sayBtn.addEventListener('click', whenSettled(() => {
    if (typeof chosen === 'number') say(panel.options[chosen].claim, ask);
  }));

  list.append(...buttons);
  return [saw, list, sayBtn];
}

/** Small and wordless: it means something only to whoever read the line above. */
function truthMark(): HTMLElement {
  const mark = make('span', 'table-talk__truth', '\u25C6');
  mark.dataset.testId = 'talk-truth-mark';
  mark.setAttribute('aria-hidden', 'true');
  return mark;
}

function renderPoint(): void {
  const others = (app?.serverState?.players ?? []).filter((p) => p.isAlive && p.id !== app!.playerId);
  if (!others.some((p) => p.id === chosen)) chosen = null;
  const mayPointNow = mayPoint();

  const shows = JSON.stringify([others.map((p) => [p.id, p.name]), chosen, mayPointNow]);
  if (shows === sheetShows) return;
  sheetShows = shows;

  const grid = make('div', 'table-talk__people screen-content--scrollable');
  for (const p of others) {
    const btn = make('button', 'table-talk__person', p.name);
    btn.dataset.testId = 'talk-person';
    btn.dataset.playerId = p.id;
    btn.classList.toggle('table-talk__option--chosen', p.id === chosen);
    btn.setAttribute('aria-pressed', String(p.id === chosen));
    btn.addEventListener('click', whenSettled(() => {
      hapticTap();
      chosen = p.id;
      renderPoint();
    }));
    grid.appendChild(btn);
  }

  const name = others.find((p) => p.id === chosen)?.name;
  const verdicts = make('div', 'table-talk__verdicts');
  const verdict = (kind: 'accuse' | 'vouch', text: string): void => {
    const btn = make('button', 'table-talk__verdict', text);
    btn.dataset.testId = `talk-${kind}`;
    btn.disabled = !name || !mayPointNow;
    btn.addEventListener('click', whenSettled(() => {
      if (typeof chosen === 'string' && mayPoint()) say({ kind, targetId: chosen }, null);
    }));
    verdicts.appendChild(btn);
  };
  verdict('accuse', `I don\u2019t trust ${name ?? 'them'}`);
  verdict('vouch', name ? `${name} is clean` : 'They\u2019re clean');

  sheetEl!.replaceChildren(
    sheetHead('Speak up', mayPointNow ? 'Who\u2019s on your mind?' : 'Let the table finish\u2026', 'Never mind'),
    grid,
    verdicts,
  );
}
