# Birth months, measured (lane-birth, 2026-12-23)

A measurement, never the build. Nothing here reaches the app: `engine.patch` goes onto a scratch copy outside the repo.

Run it (one line, about a minute at 2,000 futures):

```
PATHS=2000 scripts/birth-month/run.sh /tmp/birth-copy bothwork 'claim+checks|12,12' 'all|1,1|sweep'
```

- `PATHS` is 16,000 when left out: the app's own count for a date. A swept cell then takes one to two minutes.
- A cell is `<rules, + joined, or all, or none>|<month A>,<month B>`, months 1 to 12, or `-` for no month. `|sweep` finds the date again.
- Rules: `claim` (months of the first Social Security year), `checks` (with `claim`: counted when paid, a month later), `heldBack` and
  `creditSooner` (the full retirement age year), `medicare` (the 65th year), `marketplaceAge` (age on January 1, no month needed),
  `hold` (59½), `pa` (Pennsylvania's 59½).
- Households: the made-up ones in `measure.ts`, or `seed:<key>` for a dev seed. `AREA=37119` or `AREA=12103` moves `ownprice`.
- Minus is worse for the household. The odds are at the stop year main finds. The year figures come from the steady market.
- A birthday is mid-month. Known limits: the widow(er)'s first year at 60 is not split, and nobody 65 in the plan's first year is.
- `results.txt` holds every run behind the report.
