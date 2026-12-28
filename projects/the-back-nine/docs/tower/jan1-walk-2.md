# Lane `jan1-walk-2`: does the built app read right on January 2, 2027?

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-33`. Main is at saved shape 49,
> pricing ledger 37, solver 42. Two promotes at most are planned before New Year, the last on the evening of Wednesday 2026-12-30 (Eastern).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by
> side, as far as the machine's 4 cores and 15 GB allow; never skip a check to save time.

**Why.** From January 1, 2027 every page of B9 reads a new year, and a plan kept in the browser moves to 2027 by itself the first time it is
opened. The built app was walked once at a January clock, on 2026-12-24 (its report: `git log -1 --format=%B origin/ready/jan1-proof-b21-1`;
read it first). Since then 244 commits under `src/` have landed, with whole new pages. This lane looks at what that walk could not.

**Branch:** `wt-jan1-walk-2`, cut from `origin/main`. Another cloud session, `jan1-suite-2`, runs the unit suite at the same clock. That half is
not yours.

**Do**, on the BUILT app (`pnpm build`, then `scripts/serve-dist-with-headers.ts`, so the real headers apply), in your own Chromium, with
Playwright's clock set to an Eastern time zone, made-up couples, at 1440x731 (device scale 2) and 390x844. Open every picture and look at it.
1. **The move itself.** Type a full plan at 2026-12-28, for a couple who both still work. Leave it unsaved in the browser. Open it at 2027-01-02:
   it must say "Your plan now starts in 2027.", name the figures to check, and keep every entry. Do it again for a retired couple, for one who
   works and one who has stopped, and for a plan that is only half typed.
2. **The same for a SAVED plan** (passphrase, recovery word): save it in December, open it in January, both choices at the gate.
3. **The pages that are new since December 24, each in January, before and after the move:** a plan for the one who is left (one of the two
   marked as passed); a home's worth, Net Worth and the balance sheet; Past Spending (which months it offers, and what it calls "this year");
   the printed page and its PDF; Every age; Summary; savings that step up or stop; a set withdrawal; own rates; heirs and the estate chart;
   long-term care; a purchase; life insurance; a mix that shifts; future dollars; loans, a loan's month; the ones-off incomes and costs dated 2026.
   For each: which year does it call this year, does any figure or list still start in 2026, does an entry dated 2026 say plainly that it is
   past, is any sentence false.
4. **The turn of the year with the app open:** a tab left open from 2026-12-31 11:58 PM to 12:02 AM, on the start page, in the setup, and on a
   finished plan.
5. **January 6 and January 8:** what the pages say once the marketplace check is due and then overdue. True, and calm?
6. Fix each thing that is wrong at its cause, with a unit test that is red first where one can hold it, and walk that page again.

**Must not change:** the engine, the saved shape, the ledger, the solver, or any answer in 2026. A fix that would need one: say so and stop there.

**Ready by Tuesday 2026-12-29, 3:00 PM Eastern.** If you are not done then, push what you have as `ready/jan1-walk-2-part`, with what is left.
Push `ready/jan1-walk-2` with the report the rules ask for: page by page, what January shows. A clean result still gets a report commit.
