/** Rules every line and every claim must keep, whoever says it. Returns what's wrong, or nothing. */

import { possibleClaims, sameClaim } from '../../src/shared/table-talk';
import { reasonHolds } from '../../src/server/bots/record';
import type { BotView, SpeechIntent, TalkMoment } from '../../src/server/bots/types';

const NEEDS_REASON = new Set(['accuse', 'vouch', 'back', 'needle', 'defend-self']);
const VIRTUOUS_CARDS = 6;
const CORRUPT_CARDS = 11;

export function auditTalk(view: BotView, moment: TalkMoment, said: SpeechIntent[]): string[] {
  const wrong: string[] = [];
  const { record, meId } = view;
  if (moment.kind === 'asked') {
    if (said.length !== 1 || said[0].act !== 'claim' || !said[0].claim) return ['asked, but no single claim'];
    const claim = said[0].claim;
    const r = record.rounds.find((x) => x.round === moment.round);
    if (claim.kind !== 'silent' && claim.kind !== moment.ask) wrong.push(`asked ${moment.ask}, answered ${claim.kind}`);
    if ((claim.kind === 'drew' || claim.kind === 'handed') && r?.enacted) {
      if (!possibleClaims(claim.kind, r.enacted).some((c) => sameClaim(c, claim))) wrong.push('claim contradicts the policy enacted');
    }
    if (claim.kind === 'drew' || claim.kind === 'peeked') {
      const before = record.rounds.filter((x) => x.round < moment.round || claim.kind === 'peeked');
      const on = (type: 'good' | 'bad') => before.filter((x) => x.enacted === type || x.autoEnacted === type).length;
      if (claim.corrupt > CORRUPT_CARDS - on('bad') || 3 - claim.corrupt > VIRTUOUS_CARDS - on('good')) {
        wrong.push('more cards claimed than the deck holds');
      }
    }
    if (claim.kind === 'checked' && claim.targetId !== r?.powerTargetId) wrong.push('claims to have checked someone else');
  }
  for (const s of said) {
    if (s.speakerId !== meId) wrong.push('speaks for someone else');
    if (s.targetId === meId) wrong.push(`${s.act} aimed at itself`);
    if (!(s.urgency >= 0 && s.urgency <= 1)) wrong.push('urgency out of range');
    if (NEEDS_REASON.has(s.act) && !s.reason) wrong.push(`${s.act} without a reason`);
    if (s.reason && !reasonHolds(s.reason, record)) wrong.push(`${s.act}: ${s.reason.kind} isn't true`);
    if ((s.act === 'accuse' || s.act === 'vouch') && (s.claim?.kind !== s.act || s.claim.targetId !== s.targetId)) {
      wrong.push(`${s.act} without its claim`);
    }
  }
  return wrong;
}
