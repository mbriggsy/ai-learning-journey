/**
 * The shape of a script: every situation a line can be written for.
 *
 * Slots, filled from the public record. A line whose slot has no value, or would
 * make the speaker name themselves, is skipped.
 *   {T} who the line is about      {r} the round it's about
 *   {M} {C} that round's Mayor and Commissioner
 *   {O} the other side: the target's partner in that round, or their opponent
 *   {N} the nominee   {B} who did the check   {X} who was checked or accused
 *   {P} who accused   {A} how many approved   {K} policies of that kind so far
 *   {gave} {got} what that round's Mayor and Commissioner each say changed hands
 *   {d} how many corrupt the speaker's own claim said
 */

export type PoolKey =
  // Claims: drew<corrupt drawn><corrupt handed over>, handed<corrupt received>.
  // -bad and -good: only when that policy was enacted.
  | 'drew32' | 'drew22' | 'drew21' | 'drew21bad' | 'drew21good' | 'drew11' | 'drew10' | 'drew00'
  | 'handed2' | 'handed1' | 'handed1good' | 'handed1bad' | 'handed0'
  | 'checkedCitizen' | 'checkedMob'
  | 'peeked0' | 'peeked1' | 'peeked2' | 'peeked3'
  | 'silent'
  // Accusations. HandedMe and GaveOne: the speaker was the partner, and said so out loud.
  | 'accCorrupt' | 'accCorruptMayor' | 'accCorruptComm' | 'accHandedMe' | 'accGaveOne'
  | 'accClash' | 'accClashMe' | 'accCheckedMob' | 'accIChecked' | 'accChecker'
  | 'accApproved' | 'accIBlocked' | 'accDirty' | 'accSilent' | 'accPointed' | 'accPointedMe'
  | 'accCover' | 'accHunch'
  | 'defend' | 'defDrew3' | 'defHanded2' | 'defClash' | 'defChecked' | 'defApproved' | 'defVirtuous'
  | 'vouch' | 'vouchVirtuous' | 'vouchChecked' | 'vouchIChecked' | 'vouchCleared'
  | 'back' | 'backAgainst'
  | 'needle' | 'needleCorrupt' | 'needleApproved' | 'needleSilent'
  | 'good' | 'bad'
  // {T} has just been executed. The same words whether the speaker is glad or sorry.
  | 'gone'
  | 'nom' | 'nomVirtuous' | 'nomChecked' | 'nomCleared' | 'nomCorrupt'
  | 'last'
  // After the game. con<claim>: owning up to that claim. The last two fit either side.
  | 'conDrew' | 'conHanded' | 'conCheckedMob' | 'conCheckedCitizen' | 'conPeeked'
  | 'conAccuse' | 'conVouch' | 'conSilent' | 'conAccused' | 'conGrumble';

/** Every persona writes for every situation, so nobody falls back to stock lines early. */
export type Script = Readonly<Record<PoolKey, readonly string[]>>;
