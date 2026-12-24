# Planning on, for the one of a couple who is left: Part 2, the mark, the pages, the words

**Built 2026-12-24**, saved shape 49. Part 1 is [`one-person-engine.md`](one-person-engine.md). Here **left** is the one who is left, **late** the one who passed, **typed** the stored plan of two, **plan for one** what every run and results page reads.

## What he gets
At the foot of each person's drawer on Profile → Family, one quiet line: "Sam has passed". It asks the year, whether Sam had started Social Security, and when the one left starts the survivor benefit. After a Save the odds, the date, the taxes and every page are for one person. Everything typed stays, and Undo gives the couple's plan back to the byte.

Not here: someone who was always single (the register's *Intake shape — no single-person household…*, open), marrying again, benefits for a child, the best age for the survivor benefit.

## How it holds together
- **Saved:** one optional key, `passed` (`PassedRecordV49`). Marking writes this key and nothing else. `savedSince` holds, for each of four cards (`retirement`, `working`, `deductions`, `health`), the couple's figures that card's Save replaced, a half-filled "Expenses while you work" included. A kept what-if made for one carries `madeForOne`, and runs only on a plan for one.
- **One function, `planForOne`** (`src/intake/planForOne.ts`), turns the typed plan into the plan for one. With no mark it returns the same object. It runs inside the param builders and at the store, so a test or a script that calls a builder with the typed plan gets one person too.
- **Three plans, kept apart** (`src/ui/screens/profile/forOne.ts`): the typed plan for a Save, the typed plan with the left one called "you" for words, the plan for one for figures. The shell hands pages the plan for one as `snapshot.draft` and the typed plan as `typedDraft`: Profile, the plan list, Past Spending and the entered half of the printed page read that one.
- **Writing back** (`src/intake/applyForOne.ts`): a what-if's Apply maps people and owners to their places in the typed plan.

## The rules, each once
| What | For one |
|---|---|
| Accounts | All theirs, at their age for a required withdrawal; the late one's deposits stop. An inherited IRA or gift answered "goes to someone else" is left out, and its card says so |
| Pay, care, Medicare premiums, life insurance | The late one's go. Their own policy pays nobody here |
| Other income | The late one's: the share typed for the other one |
| Social Security | The larger of their own and the survivor benefit. In the plan's first year, where the passing was in it, no survivor benefit until January |
| Retirement expenses, Expenses while you work, giving | One person's share, medical whole, until that card is saved again. A past loss: half |
| A marketplace price typed for two; cover that may have come from the late one's job | Owed again |
| Tax | Single, the year of the passing too: B9 doesn't hold what the late one was paid in it, and the tax pages say so. Medicare's look-back reads a joint year on the couple's lines |
| A home sold for care | Theirs, where they have a care home of their own. Where only the late one's care sold it, the plan never sells it and net worth counts it to the end (`ForOne.homeNotSold`) |
| What was paid for a home | As typed. The drawers say the late one's share can count at its value on that day (26 U.S.C. §1014, §2040(b)) |
| The strategy search | The same, less one check: a run of one person has no first death to cross (`rankingStability.ts`) |

## What holds it
- Words: `src/ui/shell/__tests__/passedWords.test.tsx` reads every page, tab and drawer of four marked households and fails on a word for two people. `summaryPageView.test.ts` reads the printed page of every dev household with either one passed.
- Figures: `src/intake/__tests__/passedFirstYear.test.ts` (one year from the statutes), `src/engine/__tests__/lateSpouse.test.ts`, and the pages' own `…ForOne` files.
- To look at it: `?seed=passed` (both had stopped work), `?vault=passedworking` (the one left still works, and the page that reopens a plan).

## Forks taken
1. The late one's outside interest and dividends count as the left one's: leaving them out would show too little tax.
2. COBRA counts 18 months from the passing. The law allows 36, and the Health card says so.
3. A dated home sale added where the late one's care sale is stored replaces it, since a plan holds one. Undo does not bring that one back.
4. Cost basis: every brokerage account says part of it may reset, since B9 holds no joint owners.
