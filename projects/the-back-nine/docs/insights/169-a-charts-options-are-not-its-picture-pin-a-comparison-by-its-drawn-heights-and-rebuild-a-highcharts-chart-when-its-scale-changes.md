---
title: A chart's options are not its picture — two balance bars of about $1.1mm and $675k drew the same height, and one shared scale handed to the live Highcharts chart as an update still drew them equal; pin a comparison by its drawn heights, and rebuild the chart when its scale changes
date: 2026-11-25
phase: Act 6, the RightCapital clone (RC4b, b9-5, 2026-11-24)
modules: [src/viz/charts/BalanceBar.tsx, src/viz/charts/balanceBarOptions.ts, src/viz/charts/Chart.tsx, e2e/rc-screens.spec.ts]
tags: [highcharts, chart-update, yaxis, shared-scale, lattice, react-key, rebuild, drawn-heights, options-vs-picture, calm-but-wrong, side-by-side, comparison, pinned-clock, redraw-animation, instrument, deferred-label, data-labels, defer, setFixedTime, unpinned-probe, caddie-harness, reduced-motion, emulateMedia, first-navigation, stale-shape, new-labels-old-chart, false-blocker, live-browser-check, allowance, tolerance, grain, formatDeltaDollar, stepped-grain, assertOneHealthScale, data-range, assertion-order, first-failure-only, hidden-red, rerun-whole-arm, marketplace-cliff, spacingTop, spacing-top, chart-height, plotHeight, plot-height, fixed-height, freed-room, first-frame, caption, HEALTH_SPACING_TOP, HEALTH_PART_HEIGHT, one-scale-allowance, misattributed-red, inverted, bars-across, vertical-axis, label-wrap, getSlotWidth, renderUnsquish, marginLeft, spacingLeft, labels-style-width, label-column, PHONE_NAME_MARGIN, stress-test-phone, per-item-audit, pair-check, word-over-word, overlap, highcharts-credit, plot-line-label, hcTextFailures, labelRows, seatMoments, x-order, drawn-boxes, browser-font-20px, covers-less, leading-allowance, phone-fan, range-ends, draw-order, z-order, hatched-band, ranOutPlotBand, render-first]
---

## Problem

Probability's retired route draws two balance bars side by side, the what-if's and the plan's. In RC4b's screenshots
they stood the same height while printing about $1.1mm and about $675k: the plan looked as good as the what-if. Every
check was green. The first fix gave both bars one shared lattice (axis top and ticks), and the bars still drew equal in
the look instrument's refreshed frame: each bar drawn to its own maximum, and every tick gone except "$0".

## Root Cause

Two causes, one under the other. First, each bar's chart scaled to its own top, so any two figures filled the same
height; a comparison needs one scale. Second, the shared scale reached a chart that was already drawn, as an update
through the `@highcharts/react` wrapper (`Chart.tsx`), and the new `yAxis` maximum and tick positions were seen not to
hold. From the shared lattice on, the options object said the right thing; only the drawn marks were wrong, so a test
reading the options would pass.

Not separated: RC7 (b9-6) later found that the harnesses' pinned page clock (`setFixedTime`, insight 166) freezes
Highcharts' redraw animation at its first frame (`docs/landmines.md`, *The fit gate and e2e*), where it measured "a
stale plot edge and half-drawn ticks". An update frozen at its first frame would still show the old heights, so that
alone could draw this picture; RC4a's columns whose entrance growth "froze at 0.1 px" (put down then to a host
re-render) fit it too. The only evidence `BalanceBar.tsx`'s header names is the look instrument's frame, so whether a
live browser, with its clock running, also drops the update is open. The fix below holds either way.

## Fix

`BalanceBar` keys its chart on the lattice (`key={JSON.stringify(props.lattice)}`), so a new scale builds a new chart
whose axis is the one its options state. `balanceBarOptions.test.ts` pins the shared scale in the options, and
`e2e/rc-screens.spec.ts` pins the picture: the two bars' DRAWN heights must stand in the ratio of their printed
figures, within 5 px.

## Key Insight

For any chart that compares, the claim is the drawn picture, not the options handed to the library. Pin the
comparison where the reader sees it (drawn heights against printed figures), because a correct options object can sit
under a wrong picture. When a chart's scale itself changes, building a fresh chart is the plain way to get the axis the
options state. And when a picture looks wrong only under a test harness, check what the harness changes (a pinned
clock, emulated fonts) before blaming the library.

## Also Applies To

- Any later side-by-side charts (RC6 onward, per the landmine in `docs/landmines.md`, *UI and product*): one scale,
  built not updated, and a drawn-geometry arm.
- [[127]]: an instrument that silently changes the page (a full-page screenshot dropping font emulation) can produce
  a convincing wrong picture.
- [[130]]: a chart's axis ceiling and ticks must come from one derivation, or the picture lies about the numbers.

## Extended (2026-11-25): the pinned clock also holds a DEFERRED data label at opacity 0 for good

Looking at `?seed=healthgap` with motion on, Health Care's cliff counts ("1 of 10", "2 of 10") were missing from every
capture: the bracket drew, the words did not. The DOM had them, dark, opacity 1; their parent group,
`g.highcharts-data-labels`, carried `opacity="0"`. A Highcharts label is deferred by default: its group starts at 0 and
fades in on the series' `afterAnimate`, and the harnesses' pinned clock (`setFixedTime`, `e2e/reviewSurface.ts`) never
lets that timer run. A plain `@playwright/test` page with a real clock read the same old code at 0 just after drawing
and at 1 by 1.5 s: his browser showed the counts after about half a second, never not at all. The near-miss was
calling it a product blank. The fix kept anyway is the fan chart's own rule for printed values, never deferred
(`b3123f8a`), set on the SERIES' `dataLabels`: a point-level `defer` is ignored (tried, still red).

What it adds: when a harness shows a chart word missing, run it once on an unpinned page before naming a product bug;
and with reduced motion on (as most arms run) a deferred label shows at once, so only a motion-on arm can see the fade.

## Extended (2026-11-26, RC17's review): a plot band at a year with no point sits past the axis, and its inside label wraps to the sliver

RC17 marked a year with a plot band where the chart had no column. The x axis ends at the last column plus Highcharts'
default 1% `maxPadding`, so the band fell mostly past the axis and drew as a sliver of about 8 px. Its `inside` label
then wrapped one word per line, because a band label's default width is the band's own drawn width (`PlotLineOrBand.js`
~287 in highcharts 13.1.1: `style.width || bBoxWidth`, then `+ 'px'`). The fix (`5bae2f61`, b9-6) set `xAxis.max` to
the band's year and gave the label a NUMERIC `style.width`: Highcharts appends `px` itself, so a "300px" string becomes
"300pxpx" and is ignored. An arm that asserts only "width > 0 and visible" passes on the broken tree; assert the band
is one slot wide and its label one line.

## Extended (2026-11-26, RC20's review): a minimum mark size in a proportional chart lies the moment it engages

RC20's Sankey floored every link at one label line (`minLinkWidth` 21 in a plot about 222 px tall) so that labels
could not touch. At his window the floor engaged on every year. On `retired`, Expenses (175 px) split into 202 px of
parts; on `datesavedtypedpension` in 2031 every bar drew 21 px, so Pay of about $150,000 stood as tall as about $407.
Every label check passed, because the labels were perfectly spaced. The fix (`e992e9d6`, b9-7) put legibility in the
spacing (`nodePadding` 20, one label line) and took the floor out of the mark (`minLinkWidth` 1). `auditMapsProportion`
in `e2e/rc-screens.spec.ts` guards it by drawn proportion: every bar on one px-per-dollar scale within 1 px, and each
column summing to its total. It was red on the old floor (18.6 px off) and green after (0.55 px).

**What it adds.** In a chart whose marks encode amounts, a floor on mark size is a second scale that silently takes
over for small values, and in a dense chart it can take over for all of them. Make room for labels with padding or
spacing, never by enlarging marks, and pin the picture by drawn proportion, not by label layout.

## Extended (2026-11-29, the one-time what-if build's U5 walk, `d89363fd`): a pinned-clock capture can draw new labels over the old chart, and five cold seats believed it

On the Caddie walk of the tray's "One-time money" row (b9-10), five cold seats, two at blocker, filed Probability's
what-if bar as drawn at the plan's height: about $635k as tall as about $1.2mm. A live browser with motion on drew it
right (57 px against 111 px). The Caddie harness pins the page clock, which freezes a Highcharts redraw at its first
frame, so a chart given new data keeps its old shape under its new labels. Switching reduced motion on with
`emulateMedia({ reducedMotion })` after the chart was built changed nothing. The walk now sets reduced motion before
the first navigation.

What it adds: the question left open in Root Cause above, answered for one more case: the wrong picture was the
harness's, not the product's. A finding that compares drawn pixels with printed figures, taken from a pinned-clock
capture, is settled in a live browser before it counts; and reduced motion goes on before the first page loads.

## Extended (2026-12-03, the yearly yield build's fix round `07a8dd09`): freed spacing in a fixed-height chart goes to its plot, and the one-scale allowance assumed one rounding step

Health Care's four small charts each have a fixed Highcharts `chart.height`: `HEALTH_PART_HEIGHT` 120 px at his window
and `HEALTH_PHONE_HEIGHT` 180 on the phone (`src/ui/screens/retirement/HealthCare.tsx`). Its RC10 arms carry this
insight's drawn-heights pin (`assertOneHealthScale` in `e2e/rc-screens.spec.ts`). It reads each bar's dollars from its
spoken figure ("~$20,000"), draws one height-per-dollar line through the tallest bar, and checks every other bar
against that line. RC10 (`0b044335`) let a bar sit within a flat $60 of the line, room for the $100 step the figures
were printed at, and that held while every marketplace bar sat under $10,000. The yearly yield build's U4 (`e1ac4109`)
charged the yield in every year's income and put `health`, `healthnc` and `healthgap` past the marketplace cliff in
their first year, so a full premium now prints "~$20,000", and `health` drew four cliff stretches inside six years.

CI went red first. Run 47008134239 failed four RC10 arms (the three seeds at his window, `health` on the phone), every
one on the marks audit (the cliff counts printed over each other), which runs before the one-scale check in the same
test. A failed `expect` ends the test, so CI had never run the one-scale check on the new figures, though each red
arm's title still lists "one scale".

The fix round (`07a8dd09`, b9-3) moved the counts out of the space above the brackets into a caption under the
marketplace chart, a longer list than the one-line key it replaced. With no counts above the plot,
`HEALTH_SPACING_TOP` (`src/viz/charts/healthPartsOptions.ts`) dropped from 38 to 16 px and the chart heights stayed
the same. The page got none of the 22 px. Highcharts works out the plot's height as the chart's height minus the room
above and below the plot (`chart.plotHeight = chartHeight - plotTop - marginBottom`, about line 39661 of
`highcharts.src.js` in highcharts 13.1.1). So each plot grew 22 px and each chart's box stayed 120 px tall. The first
local run of the RC10 arms failed `health`, `healthnc` and `healthgap` at his 1440×731 window on "the R13 caveat
inside the first frame": the longer caption pushed the caveat past 731. The fix took the same 22 px off each chart's
height (120 → 98, 180 → 158). Every plot kept its exact height, and the room went to the page. `date65`, which draws
no caption, shows the page's share: its caveat sat at 708.3 of 731 with only the spacing cut, and at 664.3 once the
chart heights came down (two rows of charts, 44 px).

With the counts moved, the one-scale check ran on the new figures at last, and it went red on the phone: a "~$19,000"
bar sat 2.3 px off the scale, and the check allowed about 1.8 px. The session blamed the taller plots. That guess was
wrong: with the plots back at their old height, the check still found a "~$20,000" bar 2.3 px off. The real cause was
the check's own allowance. `formatDeltaDollar` (`src/ui/money.ts`) prints $10,000 to $100,000 to the nearest $1,000,
so such a figure can sit up to $500 from its drawn height, and the flat $60 read the gap as a second scale. The
allowance now reads the formatter's own step at each figure: half the bar's step, plus the tallest bar's half step
scaled to this bar (the tallest bar sets the line, so its rounding tilts every other bar's expected height), plus $10,
plus 1.5 px for the whole pixel Highcharts snaps a column to. A real second scale (one chart's top 20% off) still misses
by more than three times that.

What it adds, four things:
- When a chart's height is fixed, spacing and margins only move the line between the plot and the chart's edge. The
  chart's box, and the page around it, stay the same size. Room taken out of the spacing goes to the plot, which
  changes every bar's pixels per dollar and leaves the page as long as it was. To give that room to something outside
  the chart, take the same pixels off the chart's height. Charts that must share one scale need the same spacing too:
  Health Care keeps one `HEALTH_SPACING_TOP` on all four charts so their plots stay one height. Every chart under
  `src/viz/charts/` sets a fixed `height`, and two switch their top spacing by state (`incomeSourcesOptions.ts`: 28 px
  when it marks the year the money ran out and 16 without; `claimOptions.ts`: 34 for a line chart, whose last figure
  prints above the plot, and 20 for columns). In those two the plot's height changes with the state while the box does
  not.
- A drawn-proportion pin that reads its dollars off printed figures inherits the formatter's rounding, and
  `formatDeltaDollar`'s step grows with the figure ($100, then $1,000, then $10,000). A constant allowance is a bet
  that the data stays on one step; derive it from the step function at each figure. This is [[146]]'s law (every check
  on a money figure reads the screen's grain) inside a test.
- A red test reports only its first failing check; every check after it in the same test went unread, so a red arm is
  the least of what is wrong with it, never the whole. After fixing the first red, rerun the whole arm before pushing,
  and when a data change moves what an arm reads, expect each later check to meet the new data for the first time.
  [[152]] is the same blindness across tests: a cascade hides real kills.
- When one change brings two reds, rerun after fixing the first before giving both the same cause: here the second red
  had a cause of its own.

## Extended (2026-12-09, the engine-stresses plan's U9 `b4aaf56b`): a bars-across chart wraps its names at a width Highcharts takes from the margin, not from the words

At eleven bars the phone's Stress Test columns were 22 px wide, so U9 (b9-45) drew the phone's bars across: an inverted
column chart, each bar's name and size as a label of the category axis, which now runs down the left. That axis is
vertical, and Highcharts sizes a vertical axis's label column in `Axis.getSlotWidth` (highcharts 13.1.1,
`highcharts.src.js`): `labels.style.width` if it is set, else the chart's `marginLeft` less `spacingLeft` if a margin is
set, else a third of the chart's width. `renderUnsquish` then wraps every label to that width less the labels' distance
(15 px by default). With no width and no margin set, the column is a third of the chart whatever the names need, and
wrapping the words by hand on top of that wrap fights Highcharts instead of setting it. The build set the column
once, `PHONE_NAME_MARGIN` (128 px, `src/viz/charts/stressBarsOptions.ts`), as the chart's `marginLeft`, and let Highcharts
wrap every name and size inside it.

What it adds: the options you would reach for (the words, a hand wrap) are not what sizes a vertical axis's labels.
Read the library's rule for the label column first, then set the one value it reads: a fixed `marginLeft` (or
`labels.style.width`) on an inverted chart.

## Extended (2026-12-10, b9-62's overlap checks, `a53e6d38`): an audit that reads each word alone passes a word drawn over another, and a label row fixed by order is not read off the picture

The chart-text audit (`hcTextFailures`, `e2e/hcTextAudit.ts`) read every chart word on its own: present, shown,
unclipped, legible. No check read two words together, so a word printed across another stayed green on every arm:
Stress Test's last bar name ran 20 px into the "Highcharts.com" credit (insight 168's 2026-12-09 extension), and
`retired`'s phone fan printed its outer band's "Eight in ten" across the plan-horizon marker's "Range ends". `a53e6d38`
added a pair check for each pair the audit knows can share a corner of the chart: any shown word against the credit, and
any data label against a plot-line label. Two boxes may share up to 2 px, because a text's box carries leading above the
capitals and below the baseline; the defects shared 15 px and more. Run across the whole fit harness on Windows (276
tests, 13.1 min), the checks found one overlap, `retired`'s phone fan, on three arms (Snapshot, Confidence and a 20 px
browser font), and none on the other charts with a bottom-right credit beside a category axis, which the register entry
had feared.

The cause was a placement rule. A moment's label took one of its seat's two rows by its place in x order, while the
range words sit where the range is widest (`wordSeat`), which moves with the data. An end label leans inward, about a
third of a phone's plot, into the stretch the words sit in. `labelRows` (`src/viz/charts/fanOptions.ts`, pure, read by
`seatMoments` after every draw) now works from the drawn boxes: a label takes its seat's other row when that row covers
less of the words and is clear of the labels already seated. The first rule failed its own gate at the 20 px font until
it became "the row that covers less": at that font the phone's plot is about 120 px tall, the edge row touches the word
by a pixel of leading, and the other row sits on the whole word, so no row is clear. On `retired` at 390 px "Range ends"
now sits 8 px clear; at his window nothing moves. The entry's NEGATIVE bans widening the 2 px allowance to pass a chart.

What it adds: an audit of each item alone cannot see one item drawn over another, so give it a pair check for each pair
that can share a corner (insight 168's extension says to list the pairs the audit skips; this is that list built and
measured). And a position set by a rule in the options (alternate rows in x order) is a guess about the picture. Choose
it from the drawn boxes, after the draw, at every font size the gate reads, and where no position is clear at the
largest font, take the one that covers least.

## Extended (2026-12-19, b9-114, `19c68fb4e`): what a library draws on top is a fact to render, not to reason out

The after-run-out plan said the hatched band over the run-out year was opaque and sat above the area, so a figure drawn
in that year would be hidden. Its cure was to lower the band. Two of the plan check's seats rendered the chart at both
sizes: Highcharts already draws the whole series group after the band, so the point shows and nothing needed curing.
Lowering the band would have run the gridlines through the hatch, on every plain chart, since they all share it
(`ranOutPlotBand`).

What it adds: a drawing order written in a plan is a guess until a render shows it. Render the case first, on a small
page with the project's own options. It costs minutes, and a cure for a fault that is not there breaks charts that were
right.
