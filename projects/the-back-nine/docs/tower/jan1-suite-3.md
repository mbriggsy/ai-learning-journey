# Lane `jan1-suite-3`: the whole unit suite once more in January, on the version that is going live

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-33`. Main is at saved shape 49,
> pricing ledger 37, solver 42. Two promotes at most are planned before New Year, the last on the evening of Wednesday 2026-12-30 (Eastern).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by
> side, as far as the machine's 4 cores and 15 GB allow; never skip a check to save time.

**Why.** The suite was proven at four January clocks on the evening of 12-28, but on a main without saved shape 50, Stress Test's spending style, or the last fixes. Read that lane's report first:
`git log -1 --format=%B origin/ready/jan1-suite-2`: how it moved the clock in every kind of process (`--require` beside `--import`), and what is red on purpose.

**Check out exactly `0faf990583beafb35061d5b925679fd420568169`,** branch `wt-jan1-suite-3`. Change no app code unless a test shows the app wrong in January.

**Do:** the plant first (a worker started from a string included); then the whole unit suite at 2027-01-02 12:00 Eastern and at 2026-12-31 11:59 PM Eastern, sharded, two passes side by side if memory allows;
add the shards' counts and compare with one plain list, each file once. Sort every red as that report does. Then read, in the code, what the commits after `f41174184` print about a year, a "this year" or a
limit, on a plan moved to 2027 and on a 2026 plan shown as it is; say what each says on January 1.

**Wanted by Tuesday 2026-12-29, 10:00 AM Eastern.** Push `ready/jan1-suite-3` with the report, clean or not.
