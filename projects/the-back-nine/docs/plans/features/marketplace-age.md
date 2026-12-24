# The marketplace price by the right age (built 2026-12-24)

B9 priced a marketplace plan by the age someone reaches in the year. The law uses the age on January 1, a year less for everyone not born
that day. Ledger row v31, solver 36, no saved shape.

## The law (opened 2026-12-24)
- 45 CFR 147.102(a)(1)(iii), October 1, 2025 edition: "the enrollee's age as of the date of policy issuance or renewal must be used."
- 45 CFR 144.103, *Policy year* (2): "a calendar year for which health insurance coverage provides coverage for health benefits."
- CMS's enrollment manual (October 1, 2026), section 2.5.1: "Issuers must use the annual renewal date of January 1 to age rate enrollees when
  coverage continues into the next plan year." Nobody's own birthday re-rates a plan in between.
- The benchmark follows the same age: 26 CFR 1.36B-3(e). No later rule amends 147.102 or 144.103 (Federal Register text on govinfo.gov).
- Bands: one for 0 to 14, one a year from 15 to 20 and from 21 to 63, one for 64 and older. The curve already holds them.

## The rule in the code
- `healthOverlay.marketplaceAge(ageReached)` is its one home. `marketplaceAgeFactor` takes the age REACHED and applies it, so the yearly price
  (`escalateQuote`), a moved plan's price (`ageStep`) and the split by person (`premiumsByPerson`) all read one age.
- `marketplaceAges` hands B9's two price lists the age on January 1, for whoever will be on the marketplace, now or once COBRA runs out (health
  cover before 65). Never pass its result to `escalateQuote`: that would go back a year twice.
- Who is priced did not change. The year someone reaches 65 is Medicare's, whole, while their birth month is blank. With one in, the months before
  it are marketplace months (`turning65.ts`), priced at the 64 row: their age that January 1.
- Another plan at full price rises on the same curve from the price he typed, in the run and when the plan moves to a new year
  (`marketplaceFigures.otherPlanAgeStep`; 147.102(a) covers "health insurance coverage offered in the individual or small group market", on
  healthcare.gov or not). COBRA and a former employer's plan are group plans: no change. A short-term plan or a health-sharing plan is outside
  the rule; B9 raises it all the same, the cautious side.
- A typed price is this year's quote at this year's January 1 ages. Year one reads it as typed; later years follow the curve from there.

## Known leans
- Born on January 1: priced a year too young (rosy). One birthday in 365, and B9 asks no day of birth.
- Cover first bought after a birthday in mid-year costs that older age (rosy). B9 works in whole years.
- The older one leaves a shared policy for Medicare in mid-year: the younger is priced again, at their age that day (rosy, small).
- A price typed under the old help ("at your ages today") after that year's birthday reads high (cautious).
- A multi-year catastrophic plan (from 2027) keeps its first age for its whole term. B9 prices no such plan.
