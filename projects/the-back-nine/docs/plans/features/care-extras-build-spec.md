# Long-term care's three extras: the record

Three things RightCapital has on its long-term care card, built on 2026-12-23 and 2026-12-24.

- **The odds with and without the care cost**, on Retirement → Health Care: `useCareOdds.ts`, `careOddsView.ts`, `CareOdds.tsx`.
- **A box that stops retirement expenses when care begins**: `careHomeStart` (`src/engine/longTermCare.ts`), read by `cashTermsForYear`.
- **A box that sells the home when care begins**: `careHomeSaleItem`, handed to the tax loop as one more one-time item.

The contract of both boxes is in [`docs/architecture.md`](../../architecture.md), the *Long-term care's boxes* rows. The saved field is
`careHomeChanges` (schema version 34). `src/intake/longTermCare.ts` holds the one reader of each question a screen asks.

## What was decided

| Question | Answer |
|---|---|
| When | The first year everyone still living is in a care home, worked out per future. Only the first to die in care: never |
| Home care, or an amount of his own | Starts neither box. The drawer says why |
| What stops | Every retirement expense but the medical costs he pays himself. Loans, premiums, purchases, care and tax go on |
| A working year | Keeps its cost. One between two stops that already charges retirement expenses stops them too. The home sells all the same |
| The exclusion | The single amount where anyone's care home years began four or more before the sale |
| The sale's money | At the year's end, after its costs and its tax, as every dated sale's. None in a future that has run out |
| A second home sale | Refused, both ways |
| A spending style's yearly middles | Leave out a year care has stopped |
| Income above a stopped year's need | Not saved, as in every retired year, so the box helps less than the dollars it stops |

## What it did on a made-up couple

`?seed=retired`, a nursing home for one and assisted living for the other, a $600,000 home with $450,000 kept. Of 2,000 futures, those
that last: no care 84.5 in 100. Two years of care each: 40.7, with expenses stopped 50.7, with the home sold 47.0, both 53.0. Five
years each: 6.1, 13.3, 15.4 and 27.2. No future that lasted ran out because of that sale. A $1,650,000 gain with $0 kept did run out
438 of the 2,000, since the tax comes before any money.
