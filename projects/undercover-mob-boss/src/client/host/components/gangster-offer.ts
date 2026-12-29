import { createPortrait } from './portraits';

const MIN_SEATS = 5;
const MAX_SEATS = 10;
/** The table one press gives you. */
const GOOD_TABLE = 7;

export interface Offer {
  /** 'none': no people yet, or no chairs left. 'main': the obvious next step. 'quiet': an aside. 'dealt': gangsters are in. */
  mode: 'none' | 'main' | 'quiet' | 'dealt';
  headline: string;
  /** Seats in all, people included. */
  seats: number;
  minSeats: number;
  maxSeats: number;
}

const ALONE = ['', 'Just you?', 'Two of you?', 'Three of you?', 'Four of you?'];

export function offerFor(people: number, gangsters: number): Offer {
  const limits = { minSeats: Math.max(MIN_SEATS, people + 1), maxSeats: MAX_SEATS };
  if (gangsters > 0) {
    return { mode: 'dealt', headline: 'At the table', seats: people + gangsters, ...limits };
  }
  if (people === 0 || people >= MAX_SEATS) return { mode: 'none', headline: '', seats: people, ...limits };
  const seats = Math.max(GOOD_TABLE, people + 1);
  if (people < MIN_SEATS) return { mode: 'main', headline: `${ALONE[people]} Deal in the gangsters.`, seats, ...limits };
  return { mode: 'quiet', headline: 'Empty chairs?', seats, ...limits };
}

/** Three of the crew, looking out from the offer. */
const TEASERS = ['Hearse', 'Velvet', 'Scoop'];

/**
 * The lobby's way to fill the table. The stepper counts seats, not gangsters:
 * "seven at the table" is what the host cares about.
 */
export function createGangsterOffer(setGangsters: (count: number) => void): {
  el: HTMLElement;
  update(people: number, gangsters: number): void;
} {
  const el = document.createElement('div');
  el.className = 'lobby__offer';
  el.dataset.testId = 'host-ai-offer';

  const faces = add(el, 'div', 'lobby__offer-faces');
  for (const name of TEASERS) faces.appendChild(createPortrait({ name, isAI: true }, 'face'));

  const words = add(el, 'div', 'lobby__offer-words');
  const headline = add(words, 'div', 'lobby__offer-headline');
  const note = add(words, 'div', 'lobby__offer-note');

  const stepper = add(el, 'div', 'lobby__offer-stepper');
  const fewer = button(stepper, 'lobby__offer-step', '\u2212', 'host-ai-fewer', 'Fewer seats');
  const seatsEl = add(stepper, 'span', 'lobby__offer-seats');
  seatsEl.dataset.testId = 'host-ai-seats';
  const more = button(stepper, 'lobby__offer-step', '+', 'host-ai-more', 'More seats');

  const deal = button(el, 'lobby__offer-deal', '', 'host-ai-deal');

  let people = 0;
  let gangsters = 0;
  /** Seats picked before dealing. Null until the host touches the stepper. */
  let picked: number | null = null;

  function seatsNow(offer: Offer): number {
    if (offer.mode === 'dealt' || picked === null) return offer.seats;
    return Math.min(Math.max(picked, offer.minSeats), offer.maxSeats);
  }

  function step(by: number): void {
    const offer = offerFor(people, gangsters);
    const seats = Math.min(Math.max(seatsNow(offer) + by, offer.minSeats), offer.maxSeats);
    if (offer.mode === 'dealt') {
      if (seats !== offer.seats) setGangsters(seats - people);
      return;
    }
    picked = seats;
    render();
  }

  fewer.addEventListener('click', () => step(-1));
  more.addEventListener('click', () => step(1));
  deal.addEventListener('click', () => {
    const offer = offerFor(people, gangsters);
    if (offer.mode === 'dealt') {
      picked = null;
      setGangsters(0);
    } else {
      setGangsters(seatsNow(offer) - people);
    }
  });

  function render(): void {
    const offer = offerFor(people, gangsters);
    const seats = seatsNow(offer);
    el.className = `lobby__offer lobby__offer--${offer.mode}`;
    headline.textContent = offer.headline;
    note.textContent = 'The computer plays them. They bluff.';
    seatsEl.textContent = `${seats} seats`;
    fewer.disabled = seats <= offer.minSeats;
    more.disabled = seats >= offer.maxSeats;
    if (offer.mode === 'dealt') deal.textContent = 'Send them home';
    else if (offer.mode === 'quiet') deal.textContent = 'Add gangsters';
    else deal.textContent = `Deal in ${seats - people}`;
  }

  render();
  return {
    el,
    update(nextPeople, nextGangsters) {
      people = nextPeople;
      gangsters = nextGangsters;
      render();
    },
  };
}

function add(parent: HTMLElement, tag: string, className: string): HTMLElement {
  const child = document.createElement(tag);
  child.className = className;
  parent.appendChild(child);
  return child;
}

function button(parent: HTMLElement, className: string, text: string, testId: string, label?: string): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = text;
  btn.dataset.testId = testId;
  if (label) btn.setAttribute('aria-label', label);
  parent.appendChild(btn);
  return btn;
}
