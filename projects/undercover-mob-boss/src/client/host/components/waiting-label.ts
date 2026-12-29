import type { HostState } from '../../../shared/protocol';

const MAX_VISIBLE_WAITING = 4;

/** "Waiting on ...". People by name; several gangsters as one group. */
export function getWaitingLabel(state: Pick<HostState, 'players' | 'waitingOnPlayerIds'>): string {
  const waiting = (state.waitingOnPlayerIds ?? [])
    .map((id) => state.players.find((p) => p.id === id))
    .filter((p) => p !== undefined);
  if (!waiting.length) return '';

  const gangsters = waiting.filter((p) => p.isAI);
  const people = waiting.filter((p) => !p.isAI).map((p) => p.name);
  if (!people.length) {
    return gangsters.length === 1 ? `Waiting on ${gangsters[0].name}` : 'Waiting on the gangsters';
  }

  let label = `Waiting on ${people.slice(0, MAX_VISIBLE_WAITING).join(', ')}`;
  if (people.length > MAX_VISIBLE_WAITING) label += ` +${people.length - MAX_VISIBLE_WAITING} more`;
  return label;
}
