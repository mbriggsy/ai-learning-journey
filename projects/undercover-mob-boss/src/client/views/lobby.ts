import { gsap } from 'gsap';
import type { AppState } from '../state/store';

let root: HTMLElement | null = null;
let codeEl: HTMLElement | null = null;
let listEl: HTMLElement | null = null;
let flavorEl: HTMLElement | null = null;
let rosterLabel: HTMLElement | null = null;
let headcountEl: HTMLElement | null = null;
let tl: gsap.core.Timeline | null = null;

function clearChildren(el: HTMLElement): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

function el(tag: string, cls: string, text?: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
}

/** A fedora marks an AI player. People keep their connection light. */
function hat(): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'ploby__hat');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'AI gangster');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('fill', 'currentColor');
  // Crown with a pinch, a gap for the band, then the brim.
  path.setAttribute('d', 'M7 12.5 8 6.6C8.2 5.4 9.4 4.7 10.5 5.2L12 5.9l1.5-.7c1.1-.5 2.3.2 2.5 1.4l1 5.9ZM6.8 14h10.4l.2 1.3c1.9-.3 3.4-.8 4.4-1.4.5-.3 1 .2.8.7-.9 2.4-5.2 4.1-10.6 4.1S2.3 17 1.4 14.6c-.2-.5.3-1 .8-.7 1 .6 2.5 1.1 4.4 1.4Z');
  svg.appendChild(path);
  return svg;
}

export function mount(container: HTMLElement, state: AppState): void {
  root = document.createElement('div');
  root.className = 'screen';

  // ── Golden glow orb (behind content) ──
  const glow = el('div', 'ploby__glow');
  root.appendChild(glow);

  // ── Art deco corners ──
  for (const pos of ['tl', 'tr', 'bl', 'br']) {
    root.appendChild(el('div', `ploby__deco ploby__deco--${pos}`));
  }

  const content = document.createElement('div');
  content.className = 'screen-content';

  // ── Title treatment ──
  flavorEl = el('div', 'ploby__tagline');
  content.appendChild(flavorEl);

  const title = document.createElement('h1');
  title.className = 'ploby__title';
  title.appendChild(document.createTextNode('Undercover'));
  title.appendChild(document.createElement('br'));
  title.appendChild(document.createTextNode('Mob Boss'));
  content.appendChild(title);

  // ── Art deco divider ──
  const divider = el('div', 'ploby__divider');
  divider.appendChild(el('span', 'ploby__divider-line'));
  divider.appendChild(el('span', 'ploby__divider-text', 'Est. 1947'));
  divider.appendChild(el('span', 'ploby__divider-line'));
  content.appendChild(divider);

  // ── Room code pill ──
  const codePill = el('div', 'ploby__code-pill');
  codePill.appendChild(el('span', 'ploby__code-label', 'Room'));
  codeEl = el('span', 'ploby__code');
  codeEl.dataset.testId = 'lobby-room-code';
  codePill.appendChild(codeEl);
  content.appendChild(codePill);

  // ── Player roster ──
  rosterLabel = el('div', 'ploby__roster-label');
  content.appendChild(rosterLabel);

  listEl = document.createElement('ul');
  listEl.className = 'ploby__roster';
  listEl.dataset.testId = 'lobby-player-list';
  content.appendChild(listEl);

  // ── How to Play ──
  const htpLink = document.createElement('a');
  htpLink.className = 'ploby__htp';
  htpLink.href = '/how-to-play.html';
  htpLink.target = '_blank';
  htpLink.rel = 'noopener';
  htpLink.textContent = 'How to Play';
  content.appendChild(htpLink);

  root.appendChild(content);
  container.appendChild(root);

  update(state);

  // ── Cinematic GSAP entrance ──
  tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from(glow, { opacity: 0, scale: 0.6, duration: 1.2, ease: 'power2.out' })
    .from(flavorEl, { opacity: 0, y: -12, duration: 0.5 }, 0.2)
    .from(title, { opacity: 0, scale: 0.85, duration: 0.6, ease: 'back.out(1.3)' }, 0.35)
    .from(divider, { opacity: 0, scaleX: 0, duration: 0.4 }, 0.6)
    .from(codePill, { opacity: 0, y: 15, duration: 0.4 }, 0.75)
    .from(rosterLabel!, { opacity: 0, duration: 0.3 }, 0.9);

  const chips = listEl.querySelectorAll('.ploby__chip');
  if (chips.length > 0) {
    tl.from(chips, { opacity: 0, y: 10, stagger: 0.05, duration: 0.25 }, 0.95);
  }
  tl.from(htpLink, { opacity: 0, duration: 0.4 }, '-=0.1');

  // Deco corners fade in
  const corners = root.querySelectorAll('.ploby__deco');
  tl.from(corners, { opacity: 0, duration: 0.6 }, 0.3);
}

export function update(state: AppState): void {
  if (!codeEl || !listEl || !state.lobbyState) return;

  const ss = state.lobbyState;
  codeEl.textContent = ss.roomCode;

  const players = ss.players;

  // Update tagline based on player count
  if (flavorEl) {
    if (players.length < 5) {
      flavorEl.textContent = 'The streets grow restless\u2026';
    } else {
      flavorEl.textContent = 'The syndicate assembles.';
    }
  }

  // Update roster label
  if (rosterLabel) {
    rosterLabel.textContent = `Assembling the Crew \u00B7 ${players.length}/10`;
  }

  // At a table with AI players, say who's who
  const gangsters = players.filter((p) => p.isAI).length;
  if (gangsters > 0) {
    if (!headcountEl) {
      headcountEl = el('div', 'ploby__headcount');
      headcountEl.dataset.testId = 'lobby-headcount';
      rosterLabel?.after(headcountEl);
    }
    const people = players.length - gangsters;
    headcountEl.textContent =
      `${people} ${people === 1 ? 'person' : 'people'}, ${gangsters} AI gangster${gangsters === 1 ? '' : 's'}`;
  } else {
    headcountEl?.remove();
    headcountEl = null;
  }

  // Rebuild player chips
  const prevCount = listEl.children.length;
  clearChildren(listEl);
  for (const p of players) {
    const li = document.createElement('li');
    li.className = 'ploby__chip';
    li.dataset.testId = 'lobby-player-item';

    const dot = document.createElement('span');
    dot.className = p.isConnected ? 'ploby__dot' : 'ploby__dot ploby__dot--off';

    const name = document.createElement('span');
    name.className = 'ploby__name';
    name.textContent = p.name ?? p.id;

    li.appendChild(p.isAI ? hat() : dot);
    li.appendChild(name);
    listEl.appendChild(li);
  }

  // Animate newly added players
  if (players.length > prevCount && prevCount > 0) {
    const newItems = Array.from(listEl.children).slice(prevCount);
    gsap.from(newItems, { opacity: 0, y: 10, stagger: 0.05, duration: 0.25, ease: 'power2.out' });
  }
}

export function unmount(): void {
  tl?.kill();
  tl = null;
  root?.remove();
  root = null;
  codeEl = null;
  listEl = null;
  flavorEl = null;
  rosterLabel = null;
  headcountEl = null;
}
