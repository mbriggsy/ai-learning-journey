# Set withdrawals: the record (lane-setdraw, 2026-12-24)

**What he gets.** In Action items, under the withdrawal order, he sets a yearly figure in today's dollars, the kind of account it comes from (one person's
pre-tax money, all the Roth money, or Taxable), a first calendar year and a number of years. He can hold several. The rest of each year follows his order.

**The rules, and why**
- **A plan with none keeps its bytes on disk and its run to the byte.** No constant, ledger row or solver version moved.
- **Pre-tax:** a person's year is the larger of the required withdrawal still owed after a gift from an IRA and his figure, held to the balance after any market
  drop. It goes through the loop's own required-withdrawal locals, so the conversion, every line, the tax, the marketplace and Medicare see it with no second
  term. The gift comes on top of his figure and still counts toward the required withdrawal once.
- **What a year spends first:** the part his figures add above the law's, then his Taxable figure, then his Roth figure, then the order. A Taxable or Roth figure
  pays only the need past all the forced pre-tax money: more would only refill Taxable.
- **In a year nobody works with income above its spending, savings pay the tax the figure adds,** as they do for a conversion. That income is counted nowhere, so
  the withdrawal looked free (a plan reader found it).
- **Never before 60.** B9 does not charge the early-withdrawal tax. The tray and the what-if refuse it by name. A Roth figure waits for every owner of a Roth
  account, and, on a plan that converts, for everyone with pre-tax money (the fresh reader found that one). A plan entry that lands there after another card changes
  runs without those years, and the tray and Settings say so.
- **A person's pre-tax figure ends when they pass.** Roth and Taxable figures go on.
- **Every strategy keeps them;** the solver's frames count the pre-tax ones, a later year's whole. A set Taxable withdrawal's gain is not in a frame, as no draw's is:
  the full engine scores it.
- **On the row:** what was asked, what was taken and why less, and what the figures added above the required withdrawal. The pages pick their word from
  that: money a set withdrawal moved is never called required.

**Known and left.** With a required withdrawal nearly as large as the figure, a year can sell Taxable while the figure refills it: today's own path, on the gloomy side
(the register's *Under "a little from each", a year whose required withdrawal runs past its need…*).

**Not built:** which single account inside a group; an HSA; an inherited IRA (it has its own pace); a figure that grows other than with prices.
