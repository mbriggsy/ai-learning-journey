/**
 * The R13 caveat's one id and the verdict's description list that names it (the kit's `Caveat` carries the id; every
 * figured page builds its `aria-describedby` here). Moved out of `Disclaimer.tsx` by Act 6's RC0, unchanged; RC19
 * deleted `Disclaimer.tsx` (App's trailing mount is the kit's Caveat). Not named `disclaimer.ts`: on Windows's
 * case-blind disk `./Disclaimer` resolved to it before `Disclaimer.tsx` while that file lived.
 */

/** The in-frame mount's element id — the verdict elements name it in `aria-describedby`, so the
 *  screen-reader reads the caveat as the verdict's own description (council 2026-09-10). */
export const IN_FRAME_DISCLAIMER_ID = 'r13-caveat'

/** A verdict's `aria-describedby` list: whatever must be heard WITH the verdict first (on Snapshot's ring, what the
 *  household's spending style costs, where the count is read with it; on Probability's, the half's rule row), then the
 *  caveat, which is always named. Every host builds its list here, so the caveat's id is never re-typed. */
export function verdictDescribedBy(leadId?: string): string {
  return leadId === undefined ? IN_FRAME_DISCLAIMER_ID : `${leadId} ${IN_FRAME_DISCLAIMER_ID}`
}
