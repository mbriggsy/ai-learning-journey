# Gap 9: the council's ruling on a chosen spending rule that lowers the count (2026-12-16)

> From council `wf_b8b47c15-255` (21 agents, full: the clerk, nine openers (the six core seats, with the design engineer,
> the motion designer and the accessibility auditor seated by the workflow's own match) with a rebuttal round, the red
> team, the chair; no abstentions; 8 of 10, council-decided, executed). The Honesty Hawk's veto did not fire on the
> ruling; it would have on keeping "the count is lower". It **amends R23** of
> `docs/plans/features/reacting-spending-build-spec.md` and **ruling 2 of `docs/decisions/spending-rule-council-u7-seat.md`**
> (a lower count carries no figure) for two surfaces only: the shared Analysis lead and Snapshot's ring card. **This file
> is the builder's source**: the ruling in short, the measurement, the chair's verdict whole, and what the red team broke.

> **Superseded on both its surfaces, 2026-12-17.** All retired, the shared lead and Snapshot's ring card now read the plan WITH the style at every count
> ([`spending-rule-council-headline.md`](spending-rule-council-headline.md), LEAD and SNAPSHOT; built by the headline plan's U5), so the lead and Snapshot sentences
> below no longer print. What still binds: a lower count gives its size and its own grade, the outcome stands between a grade and a number, it is always "your"
> style, and no line says a lower count buys nothing (measured false).

## The words as they stand (2026-12-16, the pilot, on nine more cold reads; no third sitting)

- **The lead:** "On the line: 7 of 10 futures your plan covers with spending as entered. With your Guardrails, off track: the money lasts in 4 of 10."
- **The ceiling pair:** "More than covered: better than 9 in 10 futures your plan covers with spending as entered. With your Guardrails, it drops to on track: about 14 in 100 more futures run out of money." Under 1 in 100: "…it drops to on track: a few more futures run out of money, fewer than 1 in 100." (b9-112). On Snapshot, "your plan drops to on track", since no sentence before it there names the plan.
- **Snapshot:** "Every figure on this page uses spending as entered, without Guardrails. With your Guardrails, off track: the money lasts in 4 of 10 futures. How much Guardrails changes your spending …".
- **The held form:** the count form under every state but "More than covered", both rules (it measures 1,034.9 to 1,085.4 px of 1,152).

**Why** (the second sitting's words, read by three lenses on `budgetguardrails` at 8% and `healthss` at 6 and 8%, run
`wf_7daaefe5-6f9`). The second sitting's main form held: nobody read "off track: the money lasts in 4 of 10" as four futures
off track. Its ceiling form did not: at 6%, "in fewer futures … about 5 in 100 run out" read as the rule making the plan safer
(two of three), which is its dissent's flip and the red team's fallback ("about 14 in 100 more"). And all nine readers could
not tell the rule was the household's own ("an optional extra", "I took the 7 as ours"), eight of them keeping the higher
count first; the first sitting's named fallback ("with spending as entered; with Guardrails, …") names the rule once and
leaves room for "your". The count of "more" is fact 3's two counts, net: the futures only the rule loses less the few only it
saves. The non-lower lead is unchanged (", without Guardrails.").

**Read cold again the same day** (run `wf_a48c593c-bf6`, the same nine seats): all nine take the rule for "something this
couple chose" (none did before "your") and all nine say it makes the money last in fewer futures. The main form has no
stumble of its own left. **The ceiling form has one, in all six of its reads:** "…run out of money, which reads on track"
sounds as if running out is on track. Its fix is the words above, built the same day (b9-112); six more seats on `healthss` at 8% and 6% all know the rule is theirs and that it lowers the count, and none read the fall as good news or running out as on track. What every household still meets is the big
ring, which shows the count without the rule: that is the Tier 3 entry, and his.

## The second sitting, the same day: the words (council `wf_d078584f-b5d`, 7 of 10, executed)

Seven seats, light (the clerk, the Honesty Hawk, the advocate, the craftsman, the architect, the red team, the chair; no
abstentions). Three cold readers of the first form met its dissent's flip: "last" read as "final", and "4 of 10 last, off
track" read as four futures off track and six fine, the rosy way. Four findings on `healthss`, kept by every refuter, read
"better than 9 in 10 … with it, 9 of 10" as a tie, where the fall is from 100 in 100 to 86. **It replaces items 1, 3, 5, 7 and 8
below; the rest stands.**

1. **The lead:** "On the line: 7 of 10 futures your plan covers with spending as entered, without Guardrails. With it, off track: the money lasts in 4 of 10." The outcome stands between the grade and the count.
2. **The ceiling pair alone** (the plan prints "better than 9 in 10", the rule 9 of 10; keyed on the two printed counts): "… without Guardrails. With it, the money lasts in fewer futures, on track: about 14 in 100 run out of money." The figure is fact 3's own share. Never the lasting share: at a 6% start it is 95 in 100, which beside "better than 9 in 10" reads as no fall.
3. **Snapshot:** the same sentence, "the money lasts in 4 of 10 futures", then "How much Guardrails changes your spending …".
4. **The held form:** the count form for Guardrails outside "More than covered"; everything else holds the as-entered form, and a reached pair brings its line with it.
5. **Its dissent** (the architect; the craftsman on two points): grade last and every count out of 10, "the money lasts in 4 of 10, off track", and at the ceiling "in fewer futures, 9 of 10, on track". It wins if a `healthss` reader cannot square "about 14 in 100 run out" with the row's "9 of 10", or takes it as good news, or a `budgetguardrails` reader takes "off track: the money lasts in 4 of 10" as four futures off track.
6. **Owed before the Tier 0 closes:** cold reads of `budgetguardrails` at 8% and `healthss` at 6% and 8%.

The Honesty Hawk's veto fired on three options, none of which ships: the tie; a lasting count out of 100 with no direction
word; and the grade beside a count with no outcome named ("off track: 4 of 10"). The sitting whole: `council2-result.json` in
the record folder; the widths, `widths.mjs` and `widths.txt` there.

## The first ruling in short, as built (2026-12-16, b9-111)

1. **The lead gives the count and its grade**: "On the line: 7 of 10 futures your plan covers with spending as entered, without Guardrails; with it, 4 of 10 last, off track." Only ever a LOWER count (`planRuleLower` hands out the reading only there). The grade is the engine's own tag, always printed, or "On the line" at the head would grade both counts.
2. **The one ground is that the line already told the direction, so it must give the size.** Never "a lower count buys nothing" (the register's first argument): refuted by measurement below and by the red team. A lower count can still hold futures kept going by cuts, and on some households it is the price of far higher spending.
3. **"Last" is the rule's own test.** Without a verb the count borrows "covers with spending as entered", which a future that lasted on cut spending does not meet.
4. **No clause says what the household gains or gives up**: none is true of every household. The pointer does that work, so in this form it names what is still unread: "What Guardrails does to spending is on the Probability tab." (Retirement Details: "…is on Probability; its chart is in this tab’s menu.", its first clause alone while that chart is open; where neither half reads your plan, "…is on Probability, with Your plan on the right." (the pilot's, by the same reasoning)). Probability's own pointer stays.
5. **Snapshot**: "…without Guardrails; with it, 4 of 10 futures last, off track. How much Guardrails changes your spending, how often it cuts, and how often a future runs out are on Retirement → Analysis, under Probability and Retirement Details." "Changes" first, never "cuts": all 620 lost futures on the walked household had spent above the plan.
6. **Cash Flows** pins that lead over its figures, so its line opens "Apart from the answer pinned at the top, every figure on this page…" on your plan and on Recommended; the downloaded file keeps its words.
7. **The ends**: "0 of 10 last, off track" and "9 of 10 last, on track". Never "about", never "none".
8. **The held form**: one helper (`leadReserveAsEntered`) for both hosts. Floor and Ceiling under "More than covered" holds the as-entered form, since its count form wraps at his window and no seed reaches that pair.
9. **Outside it:** the still-working "your plan’s date is later" (its own register entry); Stress Test, Social Security and every other page stay without a rule count; moving the headline to the rule stays Briggsy's.
10. **The dissent** (the architect, with the minimalist and the motion designer): no verb, "with it, 4 of 10, off track". It wins if a cold reader takes "last" as "previous" or "final" while readers of `healthgap` at 7% do not take 5 of 10 as full planned spending.

**Seen at his window and on the phone** (the Caddie walk `lower:<key>`, Windows): one line on every tab at 1440 by 731 on `budgetguardrails` at 8%, `healthss` at 8% and `healthgap` at 7%; on the phone 3, 4 and 3 lines, each the height its held form takes.

## The measurement the council read

37 all-retired dev seeds by 9 settings (Guardrails at its defaults and with a typed starting rate of 4, 5, 6, 7 and 8%; Floor and Ceiling at 15/20, 10/20 and 5/30), 2,000 futures each, through the app's own `buildSpineParams` and `runEngine` (a plan with no budget holds 60% of its spending): 333 readings, the rule's printed count lower in 15, all 15 Guardrails at a typed rate.

| Household | Typed rate | As entered | With Guardrails | Lost futures that had spent above the plan | Typical spending, share of the plan |
|---|---|---|---|---|---|
| `borderline` | 7% | 7 of 10 (borderline) | 6 of 10 (off-track) | 195 | 0.92 |
| `borderline` | 8% | 7 of 10 (borderline) | 5 of 10 (off-track) | 430 | 0.39 |
| `budget` | 7% | 7 of 10 (borderline) | 5 of 10 (off-track) | 399 | 0.87 |
| `budget` | 8% | 7 of 10 (borderline) | 4 of 10 (off-track) | 620 | 0.37 |
| `order` | 8% | 7 of 10 (borderline) | 6 of 10 (off-track) | 281 | 0.89 |
| `pabudgetone` | 6% | 8 of 10 (borderline) | 7 of 10 (borderline) | 244 | 1.00 |
| `pabudgetone` | 7% | 8 of 10 (borderline) | 5 of 10 (off-track) | 460 | 0.97 |
| `pabudgetone` | 8% | 8 of 10 (borderline) | 4 of 10 (off-track) | 698 | 0.42 |
| `healthgap` | 7% | 6 of 10 (off-track) | 5 of 10 (off-track) | 417 | 0.98 |
| `healthgap` | 8% | 6 of 10 (off-track) | 3 of 10 (off-track) | 704 | 0.93 |
| `healthss` | 6% | better than 9 in 10 (over-funded) | 9 of 10 (on-track) | 104 | 3.06 |
| `healthss` | 7% | better than 9 in 10 (over-funded) | 9 of 10 (on-track) | 186 | 3.32 |
| `healthss` | 8% | better than 9 in 10 (over-funded) | 9 of 10 (on-track) | 277 | 3.54 |
| `budgetguardrails` | 7% | 7 of 10 (borderline) | 5 of 10 (off-track) | 399 | 0.87 |
| `budgetguardrails` | 8% | 7 of 10 (borderline) | 4 of 10 (off-track) | 620 | 0.37 |

The last two columns are what refuted the register's first argument: every lower reading has lost futures that spent above the plan first, and the typical future's spending runs from 0.37 to 3.54 times the plan.

## The chair's verdict (whole)

### Recommendation

Ship in one commit, lower printed count only. No engine change.

(1) YES, on the shared lead and Snapshot's ring card only. Amend R23, spec line 145 and the NEGATIVE at backlog:110. Sole ground: the line already discloses the direction, so it must give the size. Strike the register's "a lower count buys nothing". Stress Test, Social Security and the Winner card stay closed.

(2) LEAD: "On the line: 7 of 10 futures your plan covers with spending as entered, without Guardrails; with it, 4 of 10 last, off track." The state word always prints, from the engine's tag; the count comes from verdictReadingText.

(3) No gain-or-cost clause. In the lower form the pointer becomes "What Guardrails does to spending is on the Probability tab." Retirement Details: "What Guardrails does to spending is on Probability; its chart is in this tab's menu." (first clause alone when that chart is open). Probability's own pointer stays.

(4) SNAPSHOT: "Every figure on this page uses spending as entered, without Guardrails; with it, 4 of 10 futures last, off track. How much Guardrails changes your spending, how often it cuts, and how often a future runs out are on Retirement → Analysis, under Probability and Retirement Details." Drop "left out here because".

(5) "0 of 10 last, off track"; "9 of 10 last, on track". Never "about", never "none".

(6) Outside this ruling. File "your plan's date is later" as its own entry now.

SAME COMMIT:
- Cash Flows, lower form, plan and Recommended lines: open "Apart from the answer pinned at the top, every figure on this page…". The downloaded file keeps today's words.
- planRuleLower returns the rule's reading or null, never a boolean.
- Both reserves (probabilityView.ts, pinnedLines.ts) share one helper holding the "off track" form, except Floor and Ceiling under "More than covered", which holds the as-entered form.

Keep the Tier 0 flag until cold reads of budgetguardrails 8%, healthss 8% and healthgap 7%.

### Rationale

No seat defends "the count is lower", and the red team could not break printing the count. The engine already holds it (D7), and insight 208 wants a correction to a rosy figure to be a figure at that figure's level.

The red team did break the shared ground. On healthgap at 7%, 1,050 of 2,000 futures last, but 718 of those spent below the plan in some year. A lower count can still hold odds bought with cuts, so the amendment rests only on "direction already disclosed".

STATE WORD: all nine seats now agree, the Minimalist having conceded. Without it, "On the line" grades both counts. It also stops false gloom on healthss ("9 of 10 last, on track").

THE VERB was the real fork. "With it, 4 of 10" borrows "covers with spending as entered", a test the rule's count does not meet. "The money lasts in" says the right test but wraps every over-funded plan. "4 of 10 last" (Advocate, Fiduciary) says it in one word, and Probability already uses that verb.

I measured it myself (Figtree 18 px, bare Windows page, cap 1152): walked household 960.8; healthss 1113.8 and 1132.4; order with Floor and Ceiling 1014.5. On the phone it takes the same line count as today on the four pairs I tried. Only Floor and Ceiling under "More than covered" wraps (1167.6 to 1186.2). No seat's probe reached that pair, so it is not reserved; if it ever occurs, the ruled second line applies.

POINTER: today's offers a reading the lead will already have given, which would leave the four facts looking read. The replacement is slightly narrower on every form I measured. "Changes", not "cuts" alone, because all 620 futures lost on the walked household had first spent above the plan.

CASH FLOWS: confirmed in source. cashFlowsRuleScope ignores `file` for the plan run, so "Every figure on this page" would go false under the pinned lead. R12 keeps the date route out.

No seat abstained. No veto is live: the Hawk's stands only against keeping "is lower" or claiming lower odds buy spending.

### Confidence

8 of 10 (high). Every seat, including the Hawk, backs printing the lower count with its state word, and the red team could not break that. Its real hits (the ground, the borrowed verb, the pointer, Cash Flows) are each answered in the ruling, and I measured the chosen words and checked the Cash Flows fault in source. It is not higher because nobody has cold-read these words, "4 of 10 last" could trip a first read, "last" still does not say that many of those futures spent below the plan, and the widths are from a bare Windows page, not CI's ubuntu.

### Tier

council-decided. Council-decided: the count, the state word, the R23 amendment, Snapshot, Cash Flows and the reserve, all reversible and internal. The exact sentence shape is taste: it ships now and is flagged in the digest for his eye. Closing the Tier 0 flag waits on the three cold reads, not on him.

### The veto

Fired: no. None fired against the proposal. The Hawk would veto keeping "the count is lower", because a household would believe its chosen style shaves a little off an On-the-line plan when it reads 4 of 10, off track. It would also veto any clause saying the lower odds buy more spending. This ruling does neither.

### Hard stop

No. Copy and a small composer change inside the app. Reversible, no money, nothing outward, no data loss.

### Dissent

**Who:** Architect, with the Minimalist and the Motion Designer. The Design Engineer also wants no verb, but as two sentences: "With it, off track: 4 of 10."

**Position:** Leave the verb out: "...without Guardrails; with it, 4 of 10, off track." "Both counts are the same engine test (survivalFraction), and 'with it' replaces 'without Guardrails', so the short words are true." A verb also misses its own target, since "the money lasts in 5 of 10" still hides the 718 futures that spent under the plan; the spending pointer carries that.

**What would flip it:** A cold reader stumbles on "4 of 10 last" (taking "last" as "previous" or "final"), while healthgap 7% readers of the short form do not take 5 of 10 as full planned spending. If "last" fails but the verb is still needed, or CI's ubuntu wraps a reached pair, the measured fallback names the rule once: "...with spending as entered; with Guardrails, 4 of 10 last, off track." It fit every pair I tried (874 to 1100 px) but drops the explicit "without Guardrails", and no seat reviewed it.

## What the red team broke, in short

1. **The shared ground.** "A lower count cannot read as free" is false: a lower count is a net. On `healthgap` at a typed 7% it nets 417 futures lost against 304 saved; of the 1,050 that last, 718 had a year under the plan and only 332 last and never spend below it.
2. **The borrowed verb.** "With it, 4 of 10" reads as "4 of 10 futures your plan covers with spending as entered".
3. **"The pointer is enough."** Once the lead prints the reading, a pointer offering that reading leaves the four facts looking read.
4. **The scope.** Nine of ten seats missed Cash Flows, whose "Every figure on this page" goes false under the pinned lead.
5. **The reserve.** The widest Floor and Ceiling form wraps once its digits are measured as tabular; holding it would give such plans an empty second line on five tabs.
6. **Snapshot's drafts that listed cuts first**, right after a lower count, named the wrong cause.

The debate whole (the clerk's dossier, each seat before and after the red team) is kept outside the repo, in the record folder `b9-111-lower-count` (`council-result.json`), with the probe (`reach.ts`, `reach.txt`).
