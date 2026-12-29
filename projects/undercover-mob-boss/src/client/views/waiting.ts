import type { AppState } from '../state/store';
import { createMiniBoard, updateMiniBoard, destroyMiniBoard } from '../components/mini-board';
import { latestLine } from '../state/table-talk';

let root: HTMLElement | null = null;
let messageEl: HTMLElement | null = null;
let miniBoardEl: HTMLElement | null = null;
let contentEl: HTMLElement | null = null;
let lastLineEl: HTMLElement | null = null;

const MESSAGES: Record<string, string> = {
  'nomination-pending': 'The Mayor weighs the options. A Commissioner must be chosen. The city watches.',
  'election-voting': 'Ballots are being cast in silence.\nTrust no one.',
  'policy-mayor-discard': 'The Mayor studies the policies behind closed doors...',
  'policy-commissioner-discard': 'The Commissioner holds the city\'s fate in their hands...',
  'policy-veto-response': 'A veto has been proposed. The Mayor must decide whether to accept.',
  'policy-veto-propose': 'A veto is on the table. The tension builds.',
  'auto-enact': 'The deadlock forces action. A policy is enacted without debate.',
  'role-reveal-waiting': 'Check your phone. Know your allegiance. And whatever you do... don\'t let it show.',
  'election-result': 'The votes are being counted...',
  'policy-enact': 'A policy slides across the table...',
};

/** Messages that need dynamic player names */
function getDynamicMessage(subPhase: string, players: { isMayor?: boolean; name: string }[]): string | null {
  if (subPhase === 'executive-power-pending') {
    const mayor = players.find((p) => p.isMayor);
    const name = mayor?.name ?? 'The Mayor';
    return `${name} has a decision to make.\nThe room holds its breath.`;
  }
  return null;
}

export function mount(container: HTMLElement, state: AppState): void {
  root = document.createElement('div');
  root.className = 'screen';

  const content = document.createElement('div');
  content.className = 'screen-content';

  messageEl = document.createElement('p');
  messageEl.className = 'waiting__message';
  messageEl.dataset.testId = 'waiting-message';
  content.appendChild(messageEl);

  // Mini board — always visible game state
  if (state.serverState && state.serverState.phase !== 'lobby') {
    miniBoardEl = createMiniBoard(state.serverState);
    content.appendChild(miniBoardEl);
  }

  contentEl = content;
  root.appendChild(content);
  container.appendChild(root);

  update(state);
}

export function update(state: AppState): void {
  if (!messageEl || !state.serverState) return;

  const subPhase = state.serverState.subPhase;
  const dynamic = subPhase ? getDynamicMessage(subPhase, state.serverState.players) : null;
  messageEl.textContent = dynamic ?? (subPhase && MESSAGES[subPhase]) ?? 'The city never sleeps...';

  // Update mini board
  if (miniBoardEl) {
    updateMiniBoard(state.serverState);
  }

  updateLastLine(state);
}

/** The last thing said at the table, for anyone who missed it on the TV. */
function updateLastLine(state: AppState): void {
  const line = latestLine(state.talk, state.serverState?.players ?? []);
  if (lastLineEl?.dataset.lineId === (line ? String(line.id) : undefined)) return;
  lastLineEl?.remove();
  lastLineEl = null;
  if (!line || !contentEl) return;

  lastLineEl = document.createElement('p');
  lastLineEl.className = 'waiting__last-line';
  lastLineEl.dataset.testId = 'waiting-last-line';
  lastLineEl.dataset.lineId = String(line.id);
  const who = document.createElement('span');
  who.className = 'waiting__last-line-who';
  who.textContent = line.who;
  lastLineEl.append(who, line.text);
  contentEl.appendChild(lastLineEl);
}

export function unmount(): void {
  root?.remove();
  root = null;
  messageEl = null;
  miniBoardEl = null;
  contentEl = null;
  lastLineEl = null;
  destroyMiniBoard();
}
