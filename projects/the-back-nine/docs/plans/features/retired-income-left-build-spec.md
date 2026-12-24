# Income a retired year does not spend: the record (lane G, built 2026-12-23)

In a year nobody works, income above the year's spending used to be dropped, while savings still paid that income's tax and the year's
health premiums. So a larger pension could make the money last in fewer futures. Measured on `datetwostops`, with a new income from age
65, real-flat and fully taxable, at 16,000 futures with the stop year held:

| New income a year | Before | Income pays its own bills first |
|---|---|---|
| none | 86.6 of 100 | 86.6 |
| $12,000 | 91.9 | 95.6 |
| $60,000 | 88.5 | 99.3 |
| $144,000 | 67.2 | 99.4 |
| $144,000, survivor keeps all | 62.4 | 100.0 |

## The repair (priced: pricing-ledger row 29, solver 34)

- That income pays the year's health premiums and income tax first. Savings pay only the rest.
- `cashTermsForYear` gives each year's income above its spending, once for the full spending and once for the essentials alone. Each
  track hands its own to the overlay (`TaxYearInputs.incomeAboveSpending`). The overlay's need may go under 0; its gross never does.
- The ledger row carries `incomeLeft` in such a year. The run-out year's shortfall already counts that income, so no reader takes it off again.
- **Guardrails keeps R5n, R5s and R5t, as a choice.** The rule's pass takes its income above spending from the spending it recorded, so a
  dollar the record calls spent never pays a bill or lands in savings too. Letting it pay the bills would save 0 to 23 of 2,000 futures and lose
  none (`budgetguardrails` with $25,000 to $80,000 a year added). Floor and Ceiling takes no give-back.
- A year that income pays in full has no Guardrails check, and a first year like that gives no raise until a first death. Those rules are
  older than this repair.

**A Roth conversion pays its own way (2026-12-24).** The income pays the bills the year would have with no conversion. Savings pay the tax
and premium the conversion adds that year, where an open account can. Its Medicare surcharge, two years on, is one of that later
year's own bills, so the income pays it. Without this the ranking saw that tax as free and leaned toward converting.

## The question (saved shape 33; no priced step)

- Profile → Income, *Income you don’t spend*: "In years with no one working, where does the income left over go?" Two answers, optional, and
  an answer can be cleared. Blank runs as "Spent, or kept as cash" does, to the byte: only `'saved'` writes an engine field
  (`overlay.retiredIncomeSaved`).
- "Saved" adds what is left to the taxable account once, at year end, at full basis and with no growth that year. A year the money runs
  out saves nothing. In a year with a conversion, savings pay what the conversion adds, and the same income as with no conversion is
  saved; where savings are held shut the income steps in, and less is saved. It holds after a death. The essentials reading saves its own, larger, left over.
- The first-run setup shows the card too. It says "Not answered yet: B9 counts it as spent" and owes nothing.
- Cash Flows, Maps, Retirement Details and the year notes read the row's `incomeSaved`. The what-if tray's first added income says what the
  plan does with such income.
- It says nothing about a working year, whose left over has its own question.
- **The solver on a plan that saves.** `surpluswidest` picks $178,917 a year against $87,376 blank (4,000 futures). That is not the old lean:
  savings pay the whole of what a conversion adds, and with the old rule (income pays it) a plan that saves gives the same pick, grade and
  order. A conversion lowers the taxes of later years. A blank plan drops that relief with the rest of the income left over; a plan that saves
  keeps it.
