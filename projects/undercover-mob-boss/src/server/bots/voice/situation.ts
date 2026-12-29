/**
 * Works out, from an intent and the public record, which lines fit and what
 * goes in their blanks. Nothing here knows or asks what the speaker's role is.
 */

import type { Claim } from '../../../shared/table-talk';
import { sameClaim } from '../../../shared/table-talk';
import type { RoundRecord, SpeechIntent, TableRecord } from '../types';
import type { PoolKey } from './lines';

export type Slots = Readonly<Record<string, string | undefined>>;

export interface Situation {
  /** Best fit first. A later tier is used only when the earlier ones have run dry. */
  tiers: PoolKey[][];
  slots: Slots;
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const numberWord = (n: number): string => WORDS[n] ?? String(n);

const aboutPlayer = (claim: Claim | null): string | null =>
  claim && 'targetId' in claim ? claim.targetId : null;

export function readSituation(intent: SpeechIntent, record: TableRecord): Situation {
  const me = intent.speakerId;
  const { claim, reason } = intent;
  // A check or a confession is about whoever the claim names; the rest is about the intent's target.
  const claimFirst = intent.act === 'claim' || intent.act === 'confess';
  const target = claimFirst
    ? aboutPlayer(claim) ?? intent.targetId
    : intent.targetId ?? aboutPlayer(claim);

  const nameOf = (id: string | null | undefined): string | undefined =>
    // Nobody talks about themselves by name, so a line that would is skipped.
    id && id !== me ? record.seats.find((s) => s.id === id)?.name : undefined;

  const round = roundInQuestion(intent, record);
  const gov = round === null ? undefined : governmentOf(record, round);
  const inGov = (id: string | null) => !!gov && !!id && (gov.mayorId === id || gov.nomineeId === id);
  const partnerOf = (id: string | null) =>
    !gov || !inGov(id) ? null : gov.mayorId === id ? gov.nomineeId : gov.mayorId;

  const said = <K extends Claim['kind']>(id: string | null | undefined, kind: K) =>
    record.claims.filter((c) => c.round === round && c.speakerId === id && c.claim.kind === kind)
      .map((c) => c.claim as Extract<Claim, { kind: K }>).at(-1);

  const approvals = gov?.votes ? Object.values(gov.votes).filter((v) => v === 'approve').length : 0;
  const reactingTo = intent.act === 'react-good' ? 'good' : intent.act === 'react-bad' ? 'bad' : null;
  const tally = record.rounds.filter((r) => (r.enacted ?? r.autoEnacted) === reactingTo).length;
  const mayorSaid = said(gov?.mayorId, 'drew');
  const commissionerSaid = said(gov?.nomineeId, 'handed');

  const slots: Slots = {
    T: nameOf(target),
    r: round === null ? undefined : String(round),
    M: nameOf(gov?.mayorId),
    C: nameOf(gov?.nomineeId),
    O: nameOf(opponent()),
    N: reason?.kind === 'nominated-dirty' ? nameOf(reason.nomineeId) : undefined,
    B: reason?.kind === 'checked-by' ? nameOf(reason.byId) : undefined,
    P: reason?.kind === 'accused-by' ? nameOf(reason.playerId) : undefined,
    X: reason?.kind === 'accused-by' ? nameOf(reason.targetId) : undefined,
    A: approvals >= 2 ? numberWord(approvals) : undefined,
    K: tally >= 2 ? numberWord(tally) : undefined,
    gave: mayorSaid && numberWord(mayorSaid.gave),
    got: commissionerSaid && numberWord(commissionerSaid.corrupt),
    d: claim && 'corrupt' in claim ? numberWord(claim.corrupt) : undefined,
  };

  return { tiers: tiersFor().filter((t) => t.length > 0), slots };

  function opponent(): string | null {
    if (intent.act === 'back') {
      if (reason?.kind === 'accused-by') return reason.playerId === target ? reason.targetId : reason.playerId;
      if (reason?.kind === 'checked-by') return reason.byId === target ? reason.targetId : reason.byId;
    }
    return partnerOf(intent.act === 'defend-self' ? me : target);
  }

  function tiersFor(): PoolKey[][] {
    switch (intent.act) {
      case 'claim': return claimTiers();
      case 'accuse': return [accusation(), ['accHunch']];
      case 'defend-self': return [defence(), ['defend']];
      case 'vouch': return [support('vouch'), ['vouch']];
      case 'nominate': return [support('nom'), ['nom']];
      case 'back': return [nameOf(opponent()) ? ['back', 'backAgainst'] : ['back']];
      case 'needle': return [jab(), ['needle']];
      // A reaction to somebody is to their execution. Otherwise it's to a policy.
      case 'react-good': return [[slots.T ? 'gone' : 'good']];
      case 'react-bad': return [[slots.T ? 'gone' : 'bad']];
      case 'last-words': return [['last']];
      case 'confess': return [confession(), ['conGrumble']];
    }
  }

  function claimTiers(): PoolKey[][] {
    if (!claim) return [['silent']];
    switch (claim.kind) {
      case 'drew': {
        const key = `drew${claim.corrupt}${claim.gave}` as PoolKey;
        // Two of three corrupt and one of each passed: what the partner did next is the story.
        if (key === 'drew21' && gov?.enacted) return [[key, gov.enacted === 'bad' ? 'drew21bad' : 'drew21good']];
        return [[key]];
      }
      case 'handed':
        if (claim.corrupt === 1 && gov?.enacted) {
          return [[gov.enacted === 'bad' ? 'handed1bad' : 'handed1good'], ['handed1']];
        }
        return [[`handed${claim.corrupt}` as PoolKey]];
      case 'checked': return [[claim.says === 'mob' ? 'checkedMob' : 'checkedCitizen']];
      case 'peeked': return [[`peeked${claim.corrupt}` as PoolKey]];
      case 'accuse': return [accusation(), ['accHunch']];
      case 'vouch': return [support('vouch'), ['vouch']];
      case 'silent': return [['silent']];
    }
  }

  function accusation(): PoolKey[] {
    switch (reason?.kind) {
      case 'enacted-corrupt': {
        if (!inGov(target)) return [];
        const keys: PoolKey[] = ['accCorrupt'];
        if (!inGov(me)) keys.push(gov!.mayorId === target ? 'accCorruptMayor' : 'accCorruptComm');
        // "You handed me two" only if that's the story I already told the table.
        else if (gov!.mayorId === target && said(me, 'handed')?.corrupt === 2) keys.push('accHandedMe');
        else if (gov!.nomineeId === target && said(me, 'drew')?.gave === 1) keys.push('accGaveOne');
        return keys;
      }
      case 'enacted-virtuous': return inGov(target) ? ['accCover'] : [];
      case 'claims-clash': return !inGov(target) ? [] : [inGov(me) ? 'accClashMe' : 'accClash'];
      case 'approved-corrupt':
        if (reason.playerId !== target) return [];
        return gov?.votes?.[me] === 'block' ? ['accApproved', 'accIBlocked'] : ['accApproved'];
      case 'nominated-dirty': return reason.playerId === target ? ['accDirty'] : [];
      case 'stayed-silent': return reason.playerId === target ? ['accSilent'] : [];
      case 'accused-by':
        if (reason.playerId !== target) return [];
        return [reason.targetId === me ? 'accPointedMe' : 'accPointed'];
      case 'checked-by':
        if (reason.byId === target) return ['accChecker'];
        if (reason.targetId !== target || reason.says !== 'mob') return [];
        return [reason.byId === me ? 'accIChecked' : 'accCheckedMob'];
      default: return [];
    }
  }

  function defence(): PoolKey[] {
    switch (reason?.kind) {
      case 'enacted-corrupt':
        if (said(me, 'drew')?.corrupt === 3) return ['defDrew3'];
        return said(me, 'handed')?.corrupt === 2 ? ['defHanded2'] : [];
      case 'enacted-virtuous': return inGov(me) ? ['defVirtuous'] : [];
      case 'claims-clash': return inGov(me) ? ['defClash'] : [];
      case 'checked-by': return reason.targetId === me && reason.says === 'mob' ? ['defChecked'] : [];
      case 'approved-corrupt': return reason.playerId === me ? ['defApproved'] : [];
      default: return [];
    }
  }

  function support(kind: 'vouch' | 'nom'): PoolKey[] {
    const cleared: PoolKey[] = target && record.clearedIds.includes(target) ? [`${kind}Cleared`] : [];
    switch (reason?.kind) {
      case 'enacted-virtuous': return inGov(target) ? [`${kind}Virtuous`] : [];
      case 'enacted-corrupt': return kind === 'nom' && inGov(target) ? ['nomCorrupt'] : [];
      case 'checked-by':
        if (reason.targetId !== target || reason.says !== 'citizen') return [];
        if (kind === 'nom') return ['nomChecked'];
        return [reason.byId === me ? 'vouchIChecked' : 'vouchChecked'];
      default: return cleared.length ? [kind, ...cleared] : [];
    }
  }

  function jab(): PoolKey[] {
    switch (reason?.kind) {
      case 'enacted-corrupt': return inGov(target) ? ['needleCorrupt'] : [];
      case 'approved-corrupt': return reason.playerId === target ? ['needleApproved'] : [];
      case 'stayed-silent': return reason.playerId === target ? ['needleSilent'] : [];
      default: return [];
    }
  }

  /** A claim here is one the speaker made and is now taking back. */
  function confession(): PoolKey[] {
    switch (claim?.kind) {
      case 'drew': return ['conDrew'];
      case 'handed': return ['conHanded'];
      case 'checked': return [claim.says === 'mob' ? 'conCheckedMob' : 'conCheckedCitizen'];
      case 'peeked': return ['conPeeked'];
      case 'accuse': return ['conAccuse'];
      case 'vouch': return ['conVouch'];
      case 'silent': return ['conSilent'];
      default: return reason?.kind === 'accused-by' && reason.targetId === me ? ['conAccused'] : [];
    }
  }
}

/** A round number can hold failed votes too; the government that enacted something is the one meant. */
function governmentOf(record: TableRecord, round: number): RoundRecord | undefined {
  const rounds = record.rounds.filter((r) => r.round === round);
  return rounds.find((r) => r.enacted) ?? rounds.find((r) => r.passed) ?? rounds.at(-1);
}

/** The round a line is about: the reason's, or the one the speaker's claim belongs to. */
function roundInQuestion(intent: SpeechIntent, record: TableRecord): number | null {
  if (intent.reason) return intent.reason.round;
  const { claim, speakerId } = intent;
  if (!claim) return null;
  if (intent.act === 'confess') {
    return record.claims.filter((c) => c.speakerId === speakerId && sameClaim(c.claim, claim)).at(-1)?.round ?? null;
  }
  if (claim.kind !== 'drew' && claim.kind !== 'handed') return null;
  const seat = claim.kind === 'drew' ? 'mayorId' : 'nomineeId';
  return record.rounds.filter((r) => r.enacted && r[seat] === speakerId).at(-1)?.round ?? null;
}
