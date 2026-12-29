import { describe, it, expect } from 'vitest';
import {
  askPanel, emptyMemory, latestLine, parseMemory, remember, rememberDiscard, trueOption,
  type TalkMemory,
} from '../../../src/client/state/table-talk';
import { possibleClaims, sameClaim } from '../../../src/shared/table-talk';
import type { TableTalkState, TalkAsk } from '../../../src/shared/table-talk';
import type { PublicPlayer } from '../../../src/shared/protocol';
import type { PolicyCard, PolicyType } from '../../../src/shared/types';

const player = (id: string, name: string): PublicPlayer => ({
  id, name, isAlive: true, isMayor: false, isCommissioner: false,
  wasLastMayor: false, wasLastCommissioner: false, isConnected: true,
});
const PLAYERS = [player('me', 'Dana'), player('v', 'Vinnie'), player('s', 'Sal')];
const cards = (...types: PolicyType[]): PolicyCard[] =>
  types.map((type, i) => ({ type, cardId: `c${i}`, name: `Card ${i}` }));
const ask = (kind: TalkAsk['kind'], options: TalkAsk['options'], round = 3): TalkAsk =>
  ({ id: 'a1', kind, round, options });
const words = (a: TalkAsk, m: TalkMemory = emptyMemory()): string[] =>
  askPanel(a, m, PLAYERS).options.map((o) => [o.say, o.then].filter(Boolean).join(' '));

describe('the words on the phone', () => {
  it('Mayor, corrupt policy: every story, flattering or not', () => {
    expect(words(ask('drew', possibleClaims('drew', 'bad')))).toEqual([
      'I drew 3 corrupt. Had no choice.',
      'I drew 2 corrupt and 1 virtuous. I held back the virtuous one.',
      'I drew 2 corrupt and 1 virtuous. I handed over one of each.',
      'I drew 1 corrupt and 2 virtuous. I handed over one of each.',
      'Say nothing',
    ]);
  });

  it('Mayor, virtuous policy', () => {
    expect(words(ask('drew', possibleClaims('drew', 'good')))).toEqual([
      'I drew 2 corrupt and 1 virtuous. I handed over one of each.',
      'I drew 1 corrupt and 2 virtuous. I handed over one of each.',
      'I drew 1 corrupt and 2 virtuous. I handed over 2 virtuous.',
      'I drew 3 virtuous. Couldn\u2019t go wrong.',
      'Say nothing',
    ]);
  });

  it('Commissioner: owns up to the card everyone saw enacted', () => {
    expect(words(ask('handed', possibleClaims('handed', 'bad')))).toEqual([
      'I was handed 2 corrupt. Had no choice.',
      'I was handed one of each. I enacted the corrupt one.',
      'Say nothing',
    ]);
    expect(words(ask('handed', possibleClaims('handed', 'good')))).toEqual([
      'I was handed one of each. I enacted the virtuous one.',
      'I was handed 2 virtuous. Couldn\u2019t go wrong.',
      'Say nothing',
    ]);
  });

  it('an investigation names the player', () => {
    const a = ask('checked', [
      { kind: 'checked', targetId: 'v', says: 'citizen' }, { kind: 'checked', targetId: 'v', says: 'mob' },
    ]);
    expect(words(a)).toEqual([
      'Vinnie is a citizen. I checked. They\u2019re clean.',
      'Vinnie is with the mob. I checked. Don\u2019t trust them.',
      'Say nothing',
    ]);
  });

  it('offers silence once, even if the server lists it too', () => {
    expect(words(ask('peeked', [{ kind: 'peeked', corrupt: 0 }, { kind: 'silent' }]))).toEqual([
      'The next three: 3 virtuous.', 'Say nothing',
    ]);
  });
});

describe('what this player really saw', () => {
  const HANDS: PolicyType[][] = [
    ['bad', 'bad', 'bad'], ['bad', 'good', 'bad'], ['good', 'bad', 'good'], ['good', 'good', 'good'],
  ];

  it('marks exactly the true story for every hand, discard and enactment', () => {
    let cases = 0;
    for (const hand of HANDS) {
      for (let discard = 0; discard < 3; discard++) {
        const seen = remember(emptyMemory(), 3, { mayorCards: cards(...hand) });
        const memory = rememberDiscard(seen, 3, hand[discard]);
        const passed = hand.filter((_, i) => i !== discard);
        for (const enacted of new Set(passed)) {
          const a = ask('drew', possibleClaims('drew', enacted));
          const count = (types: PolicyType[]) => types.filter((t) => t === 'bad').length;
          expect(trueOption(a, memory)).toEqual({ kind: 'drew', corrupt: count(hand), gave: count(passed) });
          expect(askPanel(a, memory, PLAYERS).options.filter((o) => o.isTruth)).toHaveLength(1);

          const asCommissioner = remember(emptyMemory(), 3, { commissionerCards: cards(...passed) });
          expect(trueOption(ask('handed', possibleClaims('handed', enacted)), asCommissioner))
            .toEqual({ kind: 'handed', corrupt: count(passed) });
          cases++;
        }
      }
    }
    expect(cases).toBe(16);
  });

  it('marks nothing it is not sure of', () => {
    // The discard was never noted, and two stories fit the same draw.
    const memory = remember(emptyMemory(), 3, { mayorCards: cards('bad', 'bad', 'good') });
    const panel = askPanel(ask('drew', possibleClaims('drew', 'bad')), memory, PLAYERS);
    expect(panel.options.some((o) => o.isTruth)).toBe(false);
    expect(panel.saw).toBe('You drew 2 corrupt and 1 virtuous.');
  });

  it('says so when it has no note, and never borrows another round', () => {
    const memory = remember(emptyMemory(), 2, { commissionerCards: cards('bad', 'good') });
    expect(askPanel(ask('handed', possibleClaims('handed', 'bad'), 3), memory, PLAYERS).saw).toBeNull();
  });

  it('keeps the discard when the same hand is sent again', () => {
    const priv = { mayorCards: cards('bad', 'bad', 'good') };
    const memory = rememberDiscard(remember(emptyMemory(), 3, priv), 3, 'good');
    expect(remember(memory, 3, priv).mayor[3]).toEqual({ corrupt: 2, gave: 2 });
  });

  it('survives storage, and shrugs off junk', () => {
    const memory = remember(emptyMemory('g1'), 4, {
      peekCards: cards('bad', 'good', 'good'), investigationResult: { targetId: 'v', result: 'mob' },
    });
    expect(parseMemory(JSON.stringify(memory))).toEqual(memory);
    expect(parseMemory('{nope')).toEqual(emptyMemory());
    expect(parseMemory(null)).toEqual(emptyMemory());
  });
});

describe('secrecy', () => {
  it('a citizen and a mobster who saw the same thing get the same panel', () => {
    const a = ask('drew', possibleClaims('drew', 'bad'));
    const mayorCards = cards('bad', 'bad', 'good');
    const citizen = remember(emptyMemory(), 3, { role: 'citizen', knownAllies: [], mayorCards });
    const boss = remember(emptyMemory(), 3, { role: 'mob-boss', knownAllies: ['v'], mayorCards });
    expect(boss).toEqual(citizen);
    expect(askPanel(a, boss, PLAYERS)).toEqual(askPanel(a, citizen, PLAYERS));
  });

  it('the line a neighbour can read says only what the table already knows', () => {
    const a = ask('drew', possibleClaims('drew', 'bad'));
    expect(askPanel(a, emptyMemory(), PLAYERS).reason).toBe('Round 3 \u00B7 You were Mayor');
  });
});

describe('the latest line', () => {
  const talk = (lines: TableTalkState['lines']): TableTalkState => ({ gameKey: 'g', lines, asks: [], canSpeak: false });

  it('is nothing at a table without AI players, or before anyone talks', () => {
    expect(latestLine(null, PLAYERS)).toBeNull();
    expect(latestLine(talk([]), PLAYERS)).toBeNull();
  });

  it('names who said it', () => {
    const line = { id: 7, round: 1, speakerId: 's', text: 'Not me.', claim: null, aboutId: null, isAI: true, holdMs: 1 };
    expect(latestLine(talk([line]), PLAYERS)).toEqual({ id: 7, who: 'Sal', text: 'Not me.' });
  });
});

it('every option can be matched back to the claim it sends', () => {
  const options = possibleClaims('drew', 'bad');
  const panel = askPanel(ask('drew', options), emptyMemory(), PLAYERS);
  options.forEach((o, i) => expect(sameClaim(panel.options[i].claim, o)).toBe(true));
});
