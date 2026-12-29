import type { HostState } from '../../../shared/protocol';
import type { Claim, TableTalkState, TalkLine } from '../../../shared/table-talk';

export type Office = 'mayor' | 'commissioner';
/** Who governed in each round, as seen on this screen. */
export type Governments = Map<number, Record<Office, string>>;

export interface Statement {
  speakerId: string;
  office: Office | null;
  claims: Claim[];
  /** A person who has been asked and is still picking their words. */
  thinking?: true;
}

/** Note the government in office, so "wouldn't say" can be filed under the right chair later. */
export function noteGovernment(govs: Governments, state: HostState): void {
  const mayor = state.players.find((p) => p.isMayor);
  const commissioner = state.players.find((p) => p.isCommissioner);
  if (mayor && commissioner) govs.set(state.round, { mayor: mayor.id, commissioner: commissioner.id });
}

const ON_RECORD: ReadonlySet<Claim['kind']> = new Set(['drew', 'handed', 'checked', 'peeked', 'silent']);

/**
 * What the last government to be questioned said: Mayor first, then Commissioner.
 * It only repeats their words. Whether the stories fit is for the table to judge.
 */
export function onRecord(
  lines: TalkLine[], govs: Governments, asking: NonNullable<TableTalkState['asking']> = [],
): { round: number; statements: Statement[] } | null {
  const said = lines.filter((l) => l.claim && ON_RECORD.has(l.claim.kind));
  if (said.length + asking.length === 0) return null;
  const round = Math.max(...said.map((l) => l.round), ...asking.map((a) => a.round));
  const gov = govs.get(round);

  const statements: Statement[] = [];
  for (const { round: r, speakerId, claim } of said) {
    if (r !== round || !claim) continue;
    let entry = statements.find((s) => s.speakerId === speakerId);
    if (!entry) {
      entry = { speakerId, office: null, claims: [] };
      statements.push(entry);
    }
    entry.claims.push(claim);
    if (claim.kind === 'handed' || gov?.commissioner === speakerId) entry.office = 'commissioner';
    else if (claim.kind !== 'silent' || gov?.mayor === speakerId) entry.office = 'mayor';
  }
  for (const { playerId, kind, round: r } of asking) {
    if (r !== round) continue;
    const entry = statements.find((s) => s.speakerId === playerId);
    if (entry) entry.thinking = true;
    else statements.push({ speakerId: playerId, office: kind === 'handed' ? 'commissioner' : 'mayor', claims: [], thinking: true });
  }
  const rank = (s: Statement) => (s.office === 'mayor' ? 0 : s.office === 'commissioner' ? 1 : 2);
  return { round, statements: statements.sort((a, b) => rank(a) - rank(b)) };
}
