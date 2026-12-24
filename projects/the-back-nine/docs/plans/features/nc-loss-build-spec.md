# What lowers federal income lowers North Carolina's tax too

The record of lane `lane-nc-loss`, 2026-12-24. An engine change that moves answers: one pricing-ledger row (reach `state-deductions`), one solver
number, no saved shape. Paths are under `projects/the-back-nine/`.

## What he gets
In North Carolina, three things now lower the state's tax: a loss carried in from past years, giving sent straight from an IRA, and the state's own
itemized list. Every other plan keeps its answer to the bit, Pennsylvania's and Florida's included.

## The law
The tower opened the statute (ncleg.gov) and the state's 2025 Schedule S (ncdor.gov) on 2026-12-24, and the lander read both again before landing. The build
machine could open neither; the one thing still marked (search) is a search engine's excerpt of the official page, read the same day.
- G.S. 105-153.4(a), 105-153.3(1): a resident's base is federal adjusted gross income as changed by 105-153.5 and 105-153.6 (tower).
- Past losses: no addition in 105-153.5(c), (c1) or (c2) names a capital loss carried over (tower). Schedule S, Part A has 14 additions, and none is a capital loss
  or a gift from an IRA (tower).
- Giving from an IRA: added back for 2014 through 2018 alone, 105-153.5(c2)(3) (tower).
- The list, 105-153.5(a)(2). Giving as section 170 allows it, and home-loan interest (163(h)) with property tax on real estate (164), $20,000 at most together,
  joint or single (tower). Medical costs as 213 allows them; income repaid; gambling losses (tower). Section 68 does not apply. State income tax is not on it.
- Section 164's own limit still holds the property tax, $10,000 from 2030, and the property tax has that limit to itself (NCDOR's bulletin and FAQ, search).
- The state's standard deduction and the $20,000 are fixed dollars: both shrink with prices.

## As built
- `stateTax.ts` takes three optional facts, each through a switch on the state's base system: what the loss took this year, the gift, and the year's costs. A state
  whose base starts from federal income takes the loss off and leaves the gift out. Pennsylvania ignores the loss and the costs, and still counts the gift as a
  withdrawal. The state takes the larger of its standard deduction and its list, whatever the federal return took.
- `itemized.ts` holds the state's list. Its giving and medical lines are the federal list's own two helpers.
- One state figure feeds the federal deduction and the year's need. A working year takes the whole loss off the state's two baselines, as the federal half does,
  and each pass adds back what its own gains used.
- **The state's tax can fall as income rises.** While giving sits at its 60% ceiling, a dollar drawn that brings Social Security into tax lifts federal income by
  up to $1.85, and the ceiling with it, while the state's base rises by $1. In a working year the savings' part is then $0, never a credit: tens of dollars over
  the law. The federal half has the same rule now: giving also grows with a gain taxed at 0%, and that stopped a run on main before this lane.
- The 2030 fall of the property tax limit is named in the working-year picture for the state's list too, and Health Care's cents on a converted dollar read the
  same costs for the state as for the federal tax.
- Seed `ncloss`: a couple of 76 and 75 with a home sale, a $60,000 loss, $12,000 of giving from an IRA and $6,000 of property tax.

## Choices
- Giving keeps section 170's 0.5% floor and 60% ceiling for the state: the statute says "as section 170 allows". Cautious.
- Income repaid and gambling losses stay out, and the card says so. B9 holds neither fact.
- The property tax box asks for no kind. North Carolina counts real estate alone, so the card says what a car's tax in that figure does.
- After a run-out nothing is itemized, for the state as for the federal return.

## Proof
`src/engine/__tests__/stateDeductions.test.ts` works Form D-400 by hand for every case; `pricingWitness.test.ts` holds the slice that moved and proves the rest did not.
