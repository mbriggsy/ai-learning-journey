import { describe, expect, it } from 'vitest';
import { voice } from '../../../src/server/bots/voice';
import { scripts } from '../../../src/server/bots/voice/cast';
import { shared } from '../../../src/server/bots/voice/shared';
import type { PoolKey, Script } from '../../../src/server/bots/voice/lines';
import type { Persona, Reason, RoundRecord, SpeechAct, SpeechIntent, TableRecord } from '../../../src/server/bots/types';
import { possibleClaims, type Claim, type Count2, type Count3 } from '../../../src/shared/table-talk';

// Seven letters each: the longest names the game allows, so lengths are worst case.
const NAMES = ['Annabel', 'Bertram', 'Clement', 'Desmond', 'Eleanor', 'Fredric', 'Gilbert', 'Harriet'];
const [ME, TARGET, OTHER, THIRD] = ['p0', 'p1', 'p2', 'p3'];
const seats = NAMES.map((name, i) => ({ id: `p${i}`, name }));
const nameOf = (id: string) => seats.find((s) => s.id === id)!.name;
const NONE: ReadonlySet<string> = new Set();

function round(n: number, mayorId: string, nomineeId: string, enacted: 'good' | 'bad' | null, extra: Partial<RoundRecord> = {}): RoundRecord {
  return {
    round: n, mayorId, nomineeId, passed: enacted !== null, enacted, autoEnacted: null, vetoProposed: false, vetoed: false,
    votes: Object.fromEntries(seats.map((s, i) => [s.id, i < 6 ? 'approve' : 'block'])),
    power: null, powerTargetId: null, reshuffled: false, ...extra,
  };
}
const tableWith = (rounds: RoundRecord[], claims: TableRecord['claims'] = [], clearedIds: string[] = []): TableRecord =>
  ({ seats, rounds, claims, clearedIds, executedIds: [] });

const intent = (act: SpeechAct, over: Partial<SpeechIntent> = {}): SpeechIntent =>
  ({ act, speakerId: ME, targetId: null, claim: null, reason: null, urgency: 1, ...over });

/** Every line this situation can produce, near enough: many seeds, nothing used yet. */
function linesFor(words: SpeechIntent, persona: Persona, record: TableRecord, seeds = 60): Set<string> {
  const out = new Set<string>();
  for (let seed = 0; seed < seeds; seed++) out.add(voice.speak(words, persona, record, NONE, seed));
  return out;
}

const allScripts: [string, Script][] = [...Object.entries(scripts), ['shared', shared]];
const allLines = allScripts.flatMap(([who, script]) =>
  (Object.entries(script) as [PoolKey, readonly string[]][]).flatMap(([key, lines]) => lines.map((line) => ({ who, key, line }))));

const DRAWS: [Count3, Count2][] = [[3, 2], [2, 2], [2, 1], [1, 1], [1, 0], [0, 0]];
const ALL_CLAIMS: Claim[] = [
  ...DRAWS.map(([corrupt, gave]): Claim => ({ kind: 'drew', corrupt, gave })),
  ...([0, 1, 2] as const).map((corrupt): Claim => ({ kind: 'handed', corrupt })),
  ...([0, 1, 2, 3] as const).map((corrupt): Claim => ({ kind: 'peeked', corrupt })),
  { kind: 'checked', targetId: TARGET, says: 'mob' },
  { kind: 'checked', targetId: TARGET, says: 'citizen' },
  { kind: 'accuse', targetId: TARGET },
  { kind: 'vouch', targetId: TARGET },
  { kind: 'silent' },
];
const ACTS: SpeechAct[] = ['claim', 'accuse', 'vouch', 'defend-self', 'back', 'needle', 'react-good', 'react-bad', 'nominate', 'last-words', 'confess'];

function reasonsFor(r: number, target: string): (Reason | null)[] {
  const ids = [ME, target, OTHER];
  return [
    null,
    { kind: 'enacted-corrupt', round: r },
    { kind: 'enacted-virtuous', round: r },
    { kind: 'claims-clash', round: r },
    ...ids.flatMap((playerId): Reason[] => [
      { kind: 'approved-corrupt', round: r, playerId },
      { kind: 'stayed-silent', round: r, playerId },
      ...ids.filter((id) => id !== playerId).flatMap((id): Reason[] => [
        { kind: 'nominated-dirty', round: r, playerId, nomineeId: id },
        { kind: 'accused-by', round: r, playerId, targetId: id },
        { kind: 'checked-by', round: r, byId: playerId, targetId: id, says: 'mob' },
        { kind: 'checked-by', round: r, byId: playerId, targetId: id, says: 'citizen' },
      ]),
    ]),
  ];
}

describe('the cast', () => {
  it('has nine people with short, distinct names', () => {
    expect(voice.cast).toHaveLength(9);
    for (const field of ['id', 'name', 'tagline'] as const) {
      expect(new Set(voice.cast.map((p) => p[field].toLowerCase())).size).toBe(9);
    }
    expect(new Set(voice.cast.map((p) => p.name[0])).size).toBe(9);
    for (const p of voice.cast) {
      expect(p.name.length).toBeLessThanOrEqual(7);
      expect(p.tagline.length).toBeLessThanOrEqual(60);
      expect(scripts[p.id]).toBeDefined();
    }
  });

  it('has temperaments that really differ', () => {
    for (const trait of ['chatty', 'hotHeaded', 'nerve'] as const) {
      const values = voice.cast.map((p) => p[trait]);
      expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...values)).toBeLessThanOrEqual(1);
      expect(Math.max(...values) - Math.min(...values)).toBeGreaterThanOrEqual(0.7);
    }
  });
});

describe('the script', () => {
  it('gives every character their own words for every situation', () => {
    for (const [who, script] of allScripts) {
      for (const [key, lines] of Object.entries(script)) expect(lines.length, `${who}.${key}`).toBeGreaterThan(0);
    }
    for (const script of Object.values(scripts)) {
      for (const key of ['drew32', 'handed2', 'accCorrupt', 'defend', 'needle', 'good', 'bad'] as const) {
        expect(script[key].length, key).toBeGreaterThanOrEqual(5);
      }
      expect(script.drew21.length + script.drew21bad.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('never gives two people the same line', () => {
    const own = allLines.filter((l) => l.who !== 'shared').map((l) => l.line);
    expect(own.filter((line, i) => own.indexOf(line) !== i)).toEqual([]);
  });

  it('keeps every line short enough to read from the couch, even with the longest names', () => {
    for (const { who, key, line } of allLines) {
      const full = line.replace(/\{r\}/g, '12').replace(/\{(gave|got|d|g|A|K)\}/g, 'three').replace(/\{\w\}/g, 'Annabel');
      expect(full.length, `${who}.${key}: ${full}`).toBeLessThanOrEqual(93);
      // Two sentences at most. A one- or two-word beat ("Mob.") doesn't count.
      const sentences = full.replace(/\.\.\./g, '').split(/(?<=[.!?]['"]?)\s+/).filter((s) => s.split(' ').length > 2);
      expect(sentences.length, `${who}.${key}: ${full}`).toBeLessThanOrEqual(2);
    }
  });

  it('uses the house words and never guesses at anyone\'s gender', () => {
    for (const { line } of allLines) {
      expect(line).not.toMatch(/\b(president|chancellor|liberal|fascist|hitler)\b/i);
      expect(line).not.toMatch(/\{\w+\}[^.!?]*\b(he|she|his|him|herself|himself)\b/i);
      expect(line).not.toMatch(/\b(AI|bot|robot|computer|algorithm|code)\b/);
    }
  });

  it('states no role as fact about the speaker, beyond an ordinary denial', () => {
    for (const { who, key, line } of allLines) {
      if (key.startsWith('con')) continue;
      const claimsARole = /\b(I'm|I am|I was|makes me) (a |the |your )?(mob|citizen|boss|innocent|soldier)\b/i;
      // "{B} says I'm mob" reports what someone else said.
      const own = line.replace(/\{B\} says (I'm|I am) mob/, '');
      expect(own, `${who}.${key}`).not.toMatch(claimsARole);
      if (key === 'last') expect(line).not.toMatch(/\b(mob|citizen|boss|innocent|wrong one|mistake)\b/i);
    }
  });
});

describe('claims', () => {
  // The pools are checked whole, so no line can slip through on an unlucky seed.
  const says: Partial<Record<PoolKey, RegExp[]>> = {
    drew32: [/three/i, /corrupt/i, /\btwo\b/i],
    drew22: [/two corrupt/i, /\b(both|the pair)\b|two corrupt.*two corrupt/i],
    drew21: [/two corrupt/i, /one of each|one corrupt (and|,) ?one virtuous|one corrupt, one virtuous/i],
    drew21bad: [/two corrupt/i, /one of each/i],
    drew21good: [/two corrupt/i, /one of each/i],
    drew11: [/one corrupt/i, /one of each/i],
    drew10: [/one corrupt/i, /two virtuous/i],
    drew00: [/(no|zero) corrupt|three virtuous|all three was virtuous|corrupt cards drawn: zero/i, /\btwo\b/i],
    handed2: [/two corrupt|both( cards were| were)? corrupt/i],
    handed1: [/one corrupt|one of each/i],
    handed1good: [/one corrupt|one of each/i],
    handed1bad: [/one corrupt|one of each/i, /corrupt/i],
    handed0: [/two (lovely )?virtuous/i],
    checkedCitizen: [/\{T\}/, /citizen/i],
    checkedMob: [/\{T\}/, /\bmob\b/i],
    peeked0: [/three/i, /all virtuous|no corrupt|zero corrupt/i],
    peeked1: [/three/i, /one corrupt/i],
    peeked2: [/three/i, /two corrupt/i],
    peeked3: [/three/i, /corrupt/i],
  };

  it('say exactly how many, in every line of every pool', () => {
    const unclear = allLines.filter(({ key, line }) => (says[key] ?? []).some((pattern) => !pattern.test(line)));
    expect(unclear).toEqual([]);
    // And none of them says a number the claim doesn't.
    const never: Partial<Record<PoolKey, RegExp>> = {
      drew32: /one of each|one virtuous|two virtuous/i,
      drew22: /one of each|three corrupt/i,
      drew21: /three corrupt|two virtuous|passed two/i,
      drew11: /two corrupt|three corrupt/i,
      drew10: /two corrupt|one of each|three/i,
      drew00: /one corrupt|two corrupt|one of each/i,
      handed2: /one of each|one corrupt|two virtuous/i,
      handed0: /one of each|one corrupt|two corrupt/i,
      peeked1: /two corrupt|all corrupt/i,
      peeked2: /one corrupt|all corrupt/i,
      checkedCitizen: /\bmob\b/i,
      checkedMob: /citizen/i,
    };
    expect(allLines.filter(({ key, line }) => never[key]?.test(line))).toEqual([]);
  });

  it('talk about what the Commissioner did only as it happened', () => {
    for (const persona of voice.cast) {
      for (const enacted of ['bad', 'good'] as const) {
        const record = tableWith([round(2, ME, OTHER, enacted)]);
        const claim: Claim = { kind: 'drew', corrupt: 2, gave: 1 };
        const lines = linesFor(intent('claim', { claim }), persona, record, 200);
        const script = scripts[persona.id];
        const fill = (l: string) => l.replaceAll('{C}', nameOf(OTHER));
        const wrong = script[enacted === 'bad' ? 'drew21good' : 'drew21bad'].map(fill);
        const right = script[enacted === 'bad' ? 'drew21bad' : 'drew21good'].map(fill);
        expect(wrong.some((l) => lines.has(l))).toBe(false);
        expect(right.some((l) => lines.has(l))).toBe(true);
      }
    }
  });

  it('cover everything a government could say, for everyone', () => {
    for (const persona of voice.cast) {
      for (const enacted of ['good', 'bad'] as const) {
        for (const kind of ['drew', 'handed'] as const) {
          const record = tableWith([kind === 'drew' ? round(4, ME, OTHER, enacted) : round(4, OTHER, ME, enacted)]);
          for (const claim of possibleClaims(kind, enacted)) {
            expect(linesFor(intent('claim', { claim }), persona, record, 40).size).toBeGreaterThanOrEqual(2);
          }
        }
      }
    }
  });
});

describe('speak', () => {
  it('has a clean line for every act, reason, claim, character and seat', () => {
    // The speaker as Mayor, as Commissioner, and as a bystander, with the target on either side.
    const governments: [string, string][] = [[ME, TARGET], [TARGET, ME], [TARGET, OTHER], [OTHER, TARGET], [OTHER, THIRD]];
    let checked = 0;
    for (const persona of voice.cast) {
      for (const [mayor, commissioner] of governments) {
        const record = tableWith(
          [round(1, THIRD, OTHER, 'bad'), round(3, mayor, commissioner, 'bad')],
          [
            { round: 3, speakerId: mayor, claim: { kind: 'drew', corrupt: 2, gave: 1 } },
            { round: 3, speakerId: commissioner, claim: { kind: 'handed', corrupt: 2 } },
          ],
          [TARGET],
        );
        for (const act of ACTS) {
          for (const reason of reasonsFor(3, TARGET)) {
            for (const claim of [null, ...ALL_CLAIMS]) {
              // Only a claim or a confession carries every kind; the others carry their own or none.
              if (claim && act !== 'claim' && act !== 'confess' && claim.kind !== act) continue;
              for (const targetId of claim ? [TARGET] : [TARGET, null]) {
                const line = voice.speak(intent(act, { reason, claim, targetId }), persona, record, NONE, checked++);
                const where = `${persona.id} ${act} ${reason?.kind} ${claim?.kind}: ${line}`;
                expect(line.length, where).toBeGreaterThan(1);
                expect(line.length, where).toBeLessThanOrEqual(93);
                expect(line, where).not.toMatch(/[{}]|undefined|null|NaN|\s{2}|^\s|\s$/);
                expect(line, where).toMatch(/[.!?]['"]?$/);
                // People don't refer to themselves by name.
                expect(line, where).not.toContain(nameOf(ME));
                if (targetId && ['accuse', 'vouch', 'needle', 'nominate', 'back'].includes(act)) {
                  expect(line, where).toContain(nameOf(TARGET));
                }
              }
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(20_000);
  }, 60_000);

  it('puts the round in when there is a fact to point at', () => {
    const record = tableWith([round(1, THIRD, OTHER, 'bad'), round(3, TARGET, OTHER, 'bad')], [
      { round: 3, speakerId: TARGET, claim: { kind: 'drew', corrupt: 2, gave: 1 } },
      { round: 3, speakerId: OTHER, claim: { kind: 'handed', corrupt: 2 } },
    ]);
    const reasons: Reason[] = [
      { kind: 'enacted-corrupt', round: 3 },
      { kind: 'claims-clash', round: 3 },
      { kind: 'approved-corrupt', round: 3, playerId: TARGET },
      { kind: 'nominated-dirty', round: 3, playerId: TARGET, nomineeId: OTHER },
      { kind: 'stayed-silent', round: 3, playerId: TARGET },
      { kind: 'accused-by', round: 3, playerId: TARGET, targetId: OTHER },
    ];
    for (const persona of voice.cast) {
      for (const reason of reasons) {
        for (const line of linesFor(intent('accuse', { targetId: TARGET, reason }), persona, record)) {
          expect(line).toMatch(/round 3/i);
        }
      }
    }
  });

  it('only says "you handed me two" if the speaker told the table so', () => {
    const says = (corrupt: Count2) => tableWith([round(3, TARGET, ME, 'bad')], [{ round: 3, speakerId: ME, claim: { kind: 'handed', corrupt } }]);
    const words = intent('accuse', { targetId: TARGET, reason: { kind: 'enacted-corrupt', round: 3 } });
    for (const persona of voice.cast) {
      const told = scripts[persona.id].accHandedMe.map((l) => l.replaceAll('{T}', nameOf(TARGET)).replaceAll('{r}', '3'));
      expect(told.some((l) => linesFor(words, persona, says(2)).has(l))).toBe(true);
      expect(told.some((l) => linesFor(words, persona, says(1)).has(l))).toBe(false);
    }
  });

  it('quotes both halves of a clash correctly', () => {
    const record = tableWith([round(5, TARGET, OTHER, 'bad')], [
      { round: 5, speakerId: TARGET, claim: { kind: 'drew', corrupt: 2, gave: 1 } },
      { round: 5, speakerId: OTHER, claim: { kind: 'handed', corrupt: 2 } },
    ]);
    const words = intent('accuse', { targetId: TARGET, reason: { kind: 'claims-clash', round: 5 } });
    let quoted = 0;
    for (const persona of voice.cast) {
      for (const line of linesFor(words, persona, record)) {
        if (!/corrupt/.test(line)) continue;
        quoted++;
        expect(line).toMatch(new RegExp(`${nameOf(TARGET)} says one corrupt.*${nameOf(OTHER)} says two`));
      }
    }
    expect(quoted).toBeGreaterThanOrEqual(8);
  });

  it('counts the board and the votes correctly', () => {
    const bad = [1, 2, 3].map((n) => round(n, OTHER, THIRD, 'bad'));
    const record = tableWith([...bad, round(4, OTHER, THIRD, null, { autoEnacted: 'bad' }), round(5, OTHER, THIRD, 'good')]);
    for (const persona of voice.cast) {
      const counted = [...linesFor(intent('react-bad'), persona, record)].filter((l) => /That (is|'s) \w+ corrupt|That's \w+ corrupt/.test(l));
      expect(counted.length).toBeGreaterThan(0);
      for (const line of counted) expect(line).toMatch(/four corrupt/);
      // One virtuous policy isn't worth counting.
      expect([...linesFor(intent('react-good'), persona, record)].join()).not.toMatch(/That('s| is) one virtuous/);
    }
    const defence = intent('defend-self', { targetId: TARGET, reason: { kind: 'approved-corrupt', round: 1, playerId: ME } });
    const all = voice.cast.flatMap((p) => [...linesFor(defence, p, record)]).join('\n');
    expect(all).toMatch(/six/i);
    expect(all).not.toMatch(/\b(five|seven|eight) (of us|people)/i);
  });

  it('owns up to the lie that was told, in the round it was told', () => {
    const lie: Claim = { kind: 'drew', corrupt: 3, gave: 2 };
    const record = tableWith([round(2, ME, OTHER, 'bad'), round(6, OTHER, THIRD, 'bad')], [{ round: 2, speakerId: ME, claim: lie }]);
    for (const persona of voice.cast) {
      for (const line of linesFor(intent('confess', { claim: lie }), persona, record)) {
        expect(line).toMatch(/round 2/i);
        if (/corrupt/.test(line)) expect(line).toMatch(/three corrupt/);
      }
    }
  });

  it('says the same thing for the same seed, and different things for different ones', () => {
    const record = tableWith([round(3, TARGET, OTHER, 'bad')]);
    const words = intent('accuse', { targetId: TARGET, reason: { kind: 'enacted-corrupt', round: 3 } });
    for (const persona of voice.cast) {
      for (const seed of [0, 1, 99, 2 ** 31, 4294967295]) {
        expect(voice.speak(words, persona, record, NONE, seed)).toBe(voice.speak(words, persona, record, NONE, seed));
      }
      expect(linesFor(words, persona, record).size).toBeGreaterThanOrEqual(6);
    }
  });

  it('gives no tell: the wording depends on what is said, not on who says it', () => {
    // Two bystanders with the same public position, whatever their hidden roles.
    const record = tableWith([round(3, TARGET, OTHER, 'bad')]);
    for (const persona of voice.cast) {
      for (const act of ACTS.filter((a) => a !== 'confess')) {
        for (const reason of [null, { kind: 'enacted-corrupt', round: 3 } as Reason]) {
          for (let seed = 0; seed < 20; seed++) {
            const claim: Claim | null = act === 'claim' ? { kind: 'handed', corrupt: 2 } : null;
            const as = (speakerId: string) => voice.speak(intent(act, { speakerId, targetId: TARGET, reason, claim }), persona, record, NONE, seed);
            expect(as('p3')).toBe(as('p4'));
          }
        }
      }
    }
  });
});

describe('never repeating', () => {
  /** A long, talkative game: eight AI players, twelve rounds, five or more lines a round. */
  function playOut(seed: number): string[] {
    const bots = voice.cast.slice(seed % 2, (seed % 2) + 8);
    const at = (i: number) => seats[i % 8].id;
    let record = tableWith([]);
    const used = new Set<string>();
    const lines: string[] = [];
    const say = (who: number, words: Partial<SpeechIntent> & { act: SpeechAct }) => {
      const line = voice.speak({ ...intent(words.act), ...words, speakerId: at(who) }, bots[who % 8], record, used, seed * 1000 + lines.length);
      if (words.claim) record = { ...record, claims: [...record.claims, { round: record.rounds.length, speakerId: at(who), claim: words.claim }] };
      used.add(line);
      lines.push(line);
    };
    for (let n = 1; n <= 12; n++) {
      const enacted = (seed + n) % 3 ? 'bad' : 'good';
      say(n, { act: 'nominate', targetId: at(n + 3) });
      record = { ...record, rounds: [...record.rounds, round(n, at(n), at(n + 3), enacted)] };
      say(n, { act: 'claim', claim: { kind: 'drew', corrupt: enacted === 'bad' ? 3 : 1, gave: enacted === 'bad' ? 2 : 0 } });
      say(n + 3, { act: 'claim', claim: { kind: 'handed', corrupt: enacted === 'bad' ? 2 : 0 } });
      say(n + 1, { act: enacted === 'bad' ? 'react-bad' : 'react-good' });
      if (enacted === 'bad') {
        say(n + 5, { act: 'accuse', targetId: at(n), reason: { kind: 'enacted-corrupt', round: n } });
        say(n, { act: 'defend-self', targetId: at(n + 5) });
      } else {
        say(n + 5, { act: 'vouch', targetId: at(n), reason: { kind: 'enacted-virtuous', round: n } });
        say(n + 6, { act: 'needle', targetId: at(n + 1) });
      }
    }
    return lines;
  }

  it('gets through long games without telling the same joke twice', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const lines = playOut(seed);
      expect(lines.length).toBeGreaterThanOrEqual(60);
      // Blank out names and numbers: the same line about someone else is still a repeat.
      const jokes = lines.map((l) => l.replace(new RegExp(NAMES.join('|'), 'g'), '_').replace(/round \d+/gi, 'round _'));
      expect(jokes.filter((j, i) => jokes.indexOf(j) !== i)).toEqual([]);
    }
  });

  it('keeps the plain spare lines for emergencies', () => {
    const spare = new Set(Object.values(shared).flat().map((l) => l.replace(/\{\w+\}/g, '_')));
    const lines = Array.from({ length: 25 }, (_, i) => playOut(i + 1)).flat()
      .map((l) => l.replace(new RegExp(NAMES.join('|'), 'g'), '_').replace(/round \d+/gi, 'round _'));
    expect(lines.filter((l) => spare.has(l)).length / lines.length).toBeLessThan(0.02);
  });

  it('still says something when every line has been used', () => {
    const record = tableWith([round(3, TARGET, OTHER, 'bad')]);
    const words = intent('accuse', { targetId: TARGET, reason: { kind: 'enacted-corrupt', round: 3 } });
    for (const persona of voice.cast) {
      const used = new Set<string>();
      let fresh = 0;
      for (let i = 0; i < 80; i++) {
        const line = voice.speak(words, persona, record, used, i);
        expect(line).toContain(nameOf(TARGET));
        if (!used.has(line)) fresh++;
        used.add(line);
      }
      // Its own lines, then the spares, then hunches: everything there is before any repeat.
      expect(fresh).toBeGreaterThanOrEqual(15);
      expect(used.size).toBe(fresh);
    }
  });
});

describe('humanLine', () => {
  const record = tableWith([]);
  const line = (claim: Claim) => voice.humanLine(claim, 'Sam', record);

  it('says plainly what was tapped', () => {
    expect(line({ kind: 'drew', corrupt: 3, gave: 2 })).toBe('I drew three corrupt and handed over two corrupt.');
    expect(line({ kind: 'drew', corrupt: 2, gave: 2 })).toBe('I drew two corrupt and one virtuous, and I held back the virtuous one.');
    expect(line({ kind: 'drew', corrupt: 2, gave: 1 })).toBe('I drew two corrupt and handed over one of each.');
    expect(line({ kind: 'drew', corrupt: 1, gave: 1 })).toBe('I drew one corrupt and handed over one of each.');
    expect(line({ kind: 'drew', corrupt: 1, gave: 0 })).toBe('I drew one corrupt and handed over two virtuous.');
    expect(line({ kind: 'drew', corrupt: 0, gave: 0 })).toBe('I drew no corrupt cards and handed over two virtuous.');
    expect(line({ kind: 'handed', corrupt: 2 })).toBe('I was handed two corrupt cards.');
    expect(line({ kind: 'handed', corrupt: 1 })).toBe('I was handed one corrupt and one virtuous.');
    expect(line({ kind: 'handed', corrupt: 0 })).toBe('I was handed two virtuous cards.');
    expect(line({ kind: 'checked', targetId: TARGET, says: 'mob' })).toBe('I checked Bertram. Mob.');
    expect(line({ kind: 'checked', targetId: TARGET, says: 'citizen' })).toBe('I checked Bertram. Citizen.');
    expect(line({ kind: 'peeked', corrupt: 0 })).toBe('The next three cards are all virtuous.');
    expect(line({ kind: 'peeked', corrupt: 1 })).toBe('The next three cards: one corrupt, two virtuous.');
    expect(line({ kind: 'peeked', corrupt: 2 })).toBe('The next three cards: two corrupt, one virtuous.');
    expect(line({ kind: 'peeked', corrupt: 3 })).toBe('The next three cards are all corrupt.');
    expect(line({ kind: 'accuse', targetId: TARGET })).toBe('I think Bertram is mob.');
    expect(line({ kind: 'vouch', targetId: TARGET })).toBe('I trust Bertram.');
    expect(line({ kind: 'silent' })).toBe("I'd rather not say.");
  });
});
