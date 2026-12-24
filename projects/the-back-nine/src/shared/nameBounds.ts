/**
 * THE NAME CEILING: the most characters a person's name may have when it is typed (UTF-16 code units, as maxLength counts).
 *
 * Briggsy's design-ceiling ruling, 2026-11-21 (the register's composites entry, "RULED by Briggsy
 * 2026-11-21"; the frames-outside plan's KTD12, `docs/plans/features/frames-outside-widest-member-build-spec.md`).
 * His words: "$83 billion a month is nuts, let's name a ceiling - we don't need to solve for extremes
 * like that." The one-frame promise is made for names up to this many characters, and the name field
 * stops accepting input here, through the input's own length limit: no error, no new copy. The number is
 * the pilot's proposal under that ruling, put to him the same day. A name is not a figure the math needs,
 * so the cap costs the household nothing.
 *
 * It limits TYPING only. A stored name that is already longer (a restored vault) renders and saves
 * whole: the restore codec never reads this constant, and nothing rewrites stored data to fit it.
 *
 * Its one home is here, in the shared layer, because the shipping name field reads it (the
 * `incomeBounds.ts` precedent). `src/ui/devSeeds.ts` re-exports it for the seeds and the fit gate; a
 * shipping module never imports that DEV-only file.
 */
export const NAME_CEILING = 20

/** The most characters an ACCOUNT's name may have when it is typed (his sit-down, note 5): room for a custodian and a
 *  word or two. Typing only, as above: a longer stored name is kept whole. */
export const ACCOUNT_NAME_CEILING = 40

/** The most characters his notes on the plan may hold, in the box and in the saved plan (UTF-16 code units, as maxLength
 *  counts). Unlike the two above, the codec reads this one: once a plan is saved, the limit may only rise. */
export const PLAN_NOTES_MAX = 20_000

/** Past Spending's limits (schema version 46), read by the page's writer and by the codec, so each may only rise. A category's
 *  name has room for the longest line name a card could hold; a century of months; and no month costs a billion dollars. */
export const PAST_CATEGORIES_MAX = 200
export const PAST_MONTHS_MAX = 1_200
export const PAST_NAME_MAX = 200
export const PAST_DOLLARS_MAX = 1_000_000_000
