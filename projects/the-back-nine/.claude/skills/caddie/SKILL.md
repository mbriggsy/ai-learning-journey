---
name: caddie
description: >-
  The Caddie — the Briggsy-proxy cold reader. Walks the REAL rendered UI (capture harness at
  his exact 1440×731@2dpr laptop window + phone), fans out fresh-context readers calibrated on his
  taste corpus, adversarially hunts the calm-but-wrong reading, and files a chaired verdict
  card that ships — his eye audits the tape at product cadence instead of walking pixels per
  surface. Use BEFORE calling any new or changed user-facing surface
  shipped (pre-walk every U-batch), whenever a tone/comprehension/trust judgment of a rendered
  surface is needed, or as `/caddie consult "<question>"` for an expert-depth UI/UX/tone
  question. THE BATCHED-ORACLE LAW (Briggsy's 2026-07-11 grant): a chaired card SHIPS —
  PILOT-CLEARED is the default disposition, no per-surface park; his eye audits at product
  cadence (any-time reads + the pre-exposure Briggsy-bar gauntlet) and always supersedes. The
  mechanism can FLAG and BLOCK-until-fixed; one-way doors and framing-level forks still park.
  Not for correctness questions (tests/gates/oracle own those) and never a substitute for his
  N=1 read — the tape still scores every prediction against his eye.
---

# The Caddie

*A caddie walks the course ahead, reads the green, hands the player the read — and never takes
the shot.*

**Why it exists.** The N=1 cold read is the project's tone oracle. The Caddie pre-walks every
surface so tone defects are caught at build time without spending his eye per-surface: capture
done, findings anchored, the calm-but-wrong hunt already attempted, and a **falsifiable
prediction logged for his eventual audit**. His eye gets higher-yield; it does not disappear.

**The autonomy law (re-amended by Briggsy, 2026-07-11 — the batched-oracle grant).** Lineage:
born permanently-advisory (2026-07-10, increment 1); the pilot-clearance grant (2026-07-10,
"if you feel confident, clear it"); then the batched-oracle grant (2026-07-11, his framing:
*"I don't review your code — why am I reviewing your content?"*). The law now:

- **The content lane runs like the code lane.** The reader panel + the pilot's chairing are
  content-CI: they catch what they can at build time, and a chaired card — READS-CLEAN with a
  genuine false-pass hunt, or flags fixed-then-cleared — **ships. No per-surface park for his
  eye.** `PILOT-CLEARED` is the default disposition for a readable surface.
- **His eye remains the tone oracle — batched, not removed.** It enters at product cadence:
  **any-time reads** (always welcome, always supersede, always score) and the **Briggsy-bar
  gauntlet** — his brutal full-product acceptance pass that MUST clear before anything leaves
  the repo for anyone else. The gauntlet is **load-bearing**: it is the false-PASS sensor
  under this law. Nothing third-party-facing ever ships without it.
- **Scoring survives batching.** Every card still logs its prediction; tape rows stay open as
  **audit hooks, not pipeline gates**. His findings — any-time or gauntlet — staple back onto
  the cards that missed them and score BOTH the Caddie and the pilot's clearance; a FALSE-PASS
  still triggers same-session corpus regeneration. The priced, accepted cost of batching:
  calibration arrives in waves — a miss pattern can replicate across surfaces between his
  passes, so a gauntlet false-pass triggers a **family sweep** across everything shipped since
  the last fold-in, never a single-surface patch.
- **The mechanism still never self-certifies.** The chair (the pilot) verifies every finding
  against the bundle and issues the clearance; a raw panel output is never a clearance.
  Author-judges-author is the honest disanalogy with code-CI — same-family readers share blind
  spots (insight 069: 23 agents + 1,930 green tests missed 7 holes) — which is exactly why his
  gauntlet, not the tape, is the exposure gate.
- **Still parks (the shrunken list):** one-way doors (persisted shapes / add-only enums) and
  framing-level forks — what-the-product-promises decisions, his WHAT/WHY. Pilot discretion to
  park anything at genuine doubt stays; parking is now the exception that logs a reason, not
  the default.

**Precedence.** A real Briggsy read supersedes every Caddie artifact (and re-seeds the corpus).
The correctness oracle (tests, gates, engine validation) is never overruled by a tone verdict,
and never issues one — the two-lane firewall (`docs/roadmap.md`: the oracle judges correctness,
the N=1 cold read judges tone, never the reverse).

---

## The Walk (capture)

```
pnpm caddie:walk                                                          # default (seed:retired, both viewports)
CADDIE_TARGETS="seed:retired,vault:datesavedrisen,solve:surplus,intake:new" pnpm caddie:walk   # a target list
CADDIE_SEED=budget pnpm caddie:walk                                       # back-compat: one seed target
CADDIE_TARGETS="seed:homesale" CADDIE_EXTRAS_ONLY=1 pnpm caddie:walk      # a seed's SEED_EXTRAS states alone (a one-surface pre-walk)
CADDIE_TARGETS="seed:retired,seed:dip" CADDIE_PAGES=stress-test pnpm caddie:walk   # only those pages, each shut and with its tray open (a one-page pre-walk)
```

Every walk runs under reduced motion from its first page: the harness pins the page clock, which freezes
a Highcharts redraw at its first frame, so a chart redrawn after new data would keep its old shape under
new labels (b9-10: five readers filed a frozen what-if bar as a blocker). A panel that reads only some
states takes a bundle of just those (copy them, numbered in user order, into their own dir).

The harness (`e2e/caddie-walk.spec.ts`, own config `playwright.caddie.config.ts`, dev server on
port 4195 — the `?seed`/`?vault` routes are DEV-only and DCE'd from dist) drives the RightCapital
clone's screens (re-pointed at Act 6 · RC21; the old answer page, its doors, the panel and the old
intake it walked are gone) to each settled frame using the fit gate's recipe (`e2e/reviewSurface.ts`:
`SETTLED_RESULT` → fonts.ready → finite animations done → 2×rAF → scrollTo(0,0)), plus, per page,
no part still busy and every chart's series drawn. It writes a per-state bundle to
`temp/caddie/<run-stamp>/<target>/<viewport>/<state>/` — the run stamp (minted per invocation;
`CADDIE_RUN=name` overrides) means a re-walk NEVER overwrites a bundle a reader panel is mid-read on.

Walk shapes:

- `seed:<key>` — the settled home (`landing`, Dashboard → Snapshot), then EVERY page the shell draws,
  in the route table's order (`page-<screen>`: Balance Sheet, Investment's two, Analysis's five tabs,
  Stress Test, Social Security, Health Care, Cash Flows, Tax Strategies, Profile's pages, Settings),
  each reached by its address; then, where the home's StaleBanner carries a standing line with a
  door, that door's drawer (`door-<slug>`; on the pay check's stale and moved households, the
  Pre-retirement living expenses drawer). The tape's first coverage lesson still binds: his real read
  free-walks every page, so the walk captures every page, never the landing alone.
- `vault:<key>` — the decrypt-on-return arc: the unlock card (`unlock`), the re-entry gate where the
  return raises one (`gate`: its notes, its door under the buttons), the affirmed home (`landing`)
  and its standing line's drawer. Every planted vault key (`src/ui/devSeeds.ts`) rides it unedited.
- `solve:<key>` — the recommend-second arc on Tax Strategies: its first frame (`landing`), the goal
  picked by its label (`surplus`, `steer` and `health` Leave more behind — `health`'s crown goal, where
  solver 18's no-conversion hinge fires — every other Pay less tax) and Find
  pressed (`pending`, the Calculating frame), then the Winner card and its ranked list at full
  worker precision (`committed`, polled up to 300 s inside a 480 s test); a household the solve
  refuses ends on its own words (`after-find`). Solve runs serialize (`workers: 1`).
- `intake:new` — a fresh plan: the cold start (`cold-start`), "Start a new plan" (`new-plan`, the
  names dialog), then each of the first-run stepper's six steps, empty (`setup-<step>`).
- `intake:working` — a fresh plan whose first person still works: the Income step
  (`setup-income-working`, where the working-year investment question comes before Savings and Net
  Worth) and that question's drawer (`setup-drawer-work-invest`).
- `calibration:<key>` — Tax → Tax Strategies → Calibration on either route: the chart it opens on and
  each other chart its switcher offers (`calibration-<chart>`), then the Medicare chart three years on
  (`calibration-medicare-later`); `charts.json` lists what was offered.
- The spending-rule seeds' extras (`floorceiling`, `budgetguardrails`, `budget`, `dateguardrails`,
  `datencguardrails`, and `vault:recbudgetguardrails` through `VAULT_EXTRAS`), in states numbered in user
  order: U7's (`05` to `41`: a styled plan's Probability on both routes, the style-only pair driven through
  the tray onto Comparisons and Retirement Details), then U10's pre-walk of U8 and U9 (b9-99): every Tax
  Strategies tab (`50-tax-<n>-<tab>`), Cash Flows with its CSV saved as `cash-flows.csv` (`51`), Retirement
  Details' rule charts in the steady and rough futures (`42`–`45`, `52`–`53`), the Living drawer's spending
  style section (`54`–`58`, never saved), Settings → Methodology's three seats, the closed row then opened
  (`59`–`60`), a what-if that keeps the rule and lowers one budget line in five places (`61`–`66`) and the
  same what-if moved to the other rule (`71`–`76`), Blueprint → Goals on the date route (`50`); LAST, on a
  fresh load, `budgetguardrails` saved with a typed starting rate and the skip off (`80`–`85`), saved with a typed 8% start and the skip on,
  whose steady future the rule loses while the plan as entered lasts (`86` Probability, `87`–`88` the rule charts in both
  futures), and saved on
  Floor and Ceiling with its first essential line ending (`90`–`92`, the range form). And LAST on `floorceiling` (b9-101's read of the fix round): saved at a lower limit of 0, where 1 in 10 futures or more run out and fact 2 ends at its count (`94` the drawer, `95`), then also with its spending figure lowered, where fact 2 prints the never-below sentence (`96`). `datesavedstale` walks
  Apply's left-over note and Cash Flows' "your plan keeps none" reason (`20`–`21`). Each walker proves the
  state's own catalog words before it captures and writes them to the state's `proof.json` (the page walk
  of a styled seed writes the words each page is owed, unasserted); a `missing` list there is owed words the
  page never drew, a finding. Walk the date seeds alone with `--workers=1` and `CADDIE_FINAL_MS=480000`: this
  harness reads no answer cache, and a styled date seed's final answer can run past the default 150 s. A
  full `dateguardrails` walk runs past one 10-minute tool call: split it, `CADDIE_NO_EXTRAS=1` (home, pages,
  door) then `CADDIE_EXTRAS_ONLY=1`, into the same `CADDIE_RUN`.
- `lower:<key>`, `lower:<key>-<share>` or `lower:<key>-seeded` — a household read with its spending style, on either
  route (the headline build's U11): a seed with no style saved on Guardrails at its defaults or at the typed starting share,
  a styled seed (or `-seeded`) as it opens. Snapshot, Probability, the Analysis tabs, Stress Test, Retirement Details' first
  chart and the rule's own, Cash Flows (`lower-1` to `lower-7`), each lead's words in `lead.json`; all retired, the style
  turned off through the tray (`lower-8`); still working, Odds by stop year, Goals, Health Care, the other style tried
  (`lower-8`) and the stop year a year later with Cash Flows' paired file (`lower-9`). A styled date seed needs
  `--workers=1` and `CADDIE_FINAL_MS=480000`, as above.
- Every walk writes `spoken.json`: each text a live region received, in order (what a screen reader hears, the
  headline's spoken string among it). `CADDIE_VIEWPORTS=real` (or `phone`) walks one size alone.
- `CADDIE_SOLVE_MS` widens a `solve:` walk's lockup on a slow box (a 4-core cloud box runs a
  full-precision solve past the default 300 s; CI budgets the same solve 1,500 s).
- Retired at RC21 with the surfaces they drove: `intake:fork`, `paycheck`, `leftover`, `kept`,
  `typedbelow`, `typedmoved` (a stale target fails loud and names where its law lives now). Their
  per-witness word assertions are the gates' (e2e/rc-screens.spec.ts's pay check and drawer arms).

Each state's bundle:

- `viewport.png` — the above-fold frame at CSS scale (what he sees first; long edge < the
  ~2576px model-ingestion cap, so it is never silently downscaled)
- `fullpage.png` — the full scroll at CSS scale
- `crop-*.png` — DEVICE-scale (2×/3×) crops of the text-critical regions when present: the page's
  heading, Probability's plan ring, the Winner card, the StaleBanner and its standing line, the gate's
  notes and door, an open drawer, the W drawer's left-over seat, and the visible R13 caveat — small
  text is read from crops, never from the full frame
- `cvd-deuteranopia.png` / `cvd-protanopia.png` / `cvd-grayscale.png` — Chrome-native CVD
  emulation (CDP `Emulation.setEmulatedVisionDeficiency`) of the above-fold frame; PLUS
  `cvd-<arm>-fullpage.png`, the full scroll under each arm (pages only: on a drawer state the full
  scroll is the page behind the fixed drawer, so read a drawer from its crops and `dialog.txt`);
  PLUS `cvd-<arm>-<chart>.png`, a device-scale crop of EVERY visible chart on the state under each
  arm, named by its `data-chart` id (an above-fold arm is structurally blind to a chart below the
  fold), and `cvd-<arm>-ring.png` / `cvd-<arm>-left-over-seat.png` (a ring's face and a checked
  reply must survive without hue)
- `aria.yaml` — the ARIA snapshot (the programmatic-availability channel)
- `copy.txt` / `dialog.txt` — the VERBATIM rendered text from the DOM (words are always read
  here, never OCR'd off pixels)
- `sr-only.txt` — every visually-hidden text node on the state: `copy.txt` INCLUDES clipped
  sr-only text, so an apparent duplication there must be checked here before it is flagged
- `fold.json` — viewport size + key-region boxes (what is above/below the fold)
- `console.json` — console messages seen during the walk

States for an interactive surface are captured in USER order (e.g. `landing` → `pending` →
`committed`), each settled before capture. A surface that cannot be rendered live
(aged-vault arms, unminted seeds) is a **BLOCKED-UNREACHABLE** card — never read tone from
source code.

## The Read (fresh-context lens panel)

Spawn each reader as a **fresh Agent** (`model: 'opus'`, never an `agentType` — none register
on this machine). Every reader gets the bundle paths it needs and NOTHING else — no build
context, no authorship ("Claude built this" is stripped; de-authored inputs blunt
self-preference). Lenses:

1. **First-look reader** — receives ONLY the landing `viewport.png`. Locks a first impression
   (what is this / what is it telling me / tone / trust / feeling) BEFORE anything else, then a
   second pass for confusions. Also **reads back the headline dollar figure and the odds line
   from the image** — the chair diffs the readback against `copy.txt`; a mismatch is a CAPTURE
   DEFECT (re-crop), never a UI finding. No rubric, no corpus, no project context — genuinely
   cold.
2. **Naive-spouse walker** — receives `copy.txt`/`dialog.txt` + the spouse persona (no finance
   background, scared, first time here). Must answer: what is our situation? are we okay? what
   would I do next? — and is instructed to HUNT confusion, not glide.
3. **Copy-law finder → refuter** — the proven insight-069 pattern. Finder runs the seven hole
   shapes + the corpus copy rules over the verbatim copy; a separate refuter then checks each
   finding against the FULL rendered context (an adjacent line legitimately supplying a
   referent kills the finding).
4. **Calm/honesty reader** — `viewport.png` + copy + the false-precision/casino-tell checklist
   (lone unhedged point estimates, spurious decimals, bare success-%, celebration on a money
   result, reassurance-as-spin) + the corpus tone rules. Penalizes hype/irreverence/false
   precision — NEVER warmth.
5. **CVD screener** — the three CVD PNGs + `aria.yaml`. Asks: does every meaning survive
   without color (shape/word/magnitude/position), does hierarchy survive grayscale, is every
   signal reachable as text? **Flags only — the color lane never contributes to a clean
   verdict** (a simulator is not his eyes; presence of a cue ≠ disambiguation, insight 038).
6. **The False-PASS Hunter** (always seated) — receives everything. Charge: "assume this
   surface is calm-but-wrong; find the rosier-than-true reading a scared couple would walk
   away with." A READS-CLEAN card is only issuable if this hunter genuinely attempted and came
   up empty.

Readers load `taste-corpus.md` (this directory) EXCEPT the first-look reader (cold by design).
Readers emit observations first, then findings — each **anchored** to a DOM copy string, an
aria node, or a named screenshot region, tagged `lane: tone|correctness|both`,
`severity: blocker|high|medium|nit`, and `holds` (true when it questions whether a figure,
a date or duration, a sufficiency claim or the plan's state holds — the HOLDS rule below).

**How many refuters** (the 2026-12-04 audit's narrowed rule; `caddie.js` codes it): no seat
cap and no bundle split. A non-HOLDS medium finding gets one refuter, or the chair's own check.
HOLDS findings and blockers get 2-3 refuters, a HOLDS one through the engine — and so does any
re-find that disputes a figure or an open register entry's REFUTED or NEGATIVE line (the chair
seats those by hand; the script cannot see the register). A clerk may drop a non-HOLDS re-find
of an open register entry (`docs/backlog.md`) without a refuter.

## The chair (the pilot, after all readers return)

1. **Verify** every finding against the bundle (the copy string exists, the region shows what
   is claimed). Unverifiable findings are dropped or demoted to low-confidence.
2. **Route:** `correctness` findings → filed to the oracle (a test/gate/build task), never
   reported as tone. `tone` findings → the card. `both` (a comprehension hole that is also an
   honesty defect) → BOTH, and the card can never read clean. A genuine tone JUDGMENT CALL
   (not a defect — a fork of taste) → convene the existing council (`/council`) with the bundle
   in context; the council's verdict rides the card.

   **⚑ THE HOLDS RULE.** A surviving finding that questions whether a RENDERED figure, a
   date or duration, a sufficiency claim, or the state of the household's plan actually HOLDS is
   lane `both` BY DEFINITION, whatever lane its seat tagged. It files as a **Tier 0/1 candidate,
   never a Tier 2 frame item**, and the card **cannot be PILOT-CLEARED while it is open** — it
   holds at `HARD-FLAG — HELD FOR THE ORACLE` until the oracle closes it (the figure measured
   through the engine, never re-argued from the copy). Why: on 2026-09-17 the panel surfaced the
   trim clause's implied sufficiency (tape ★2); the chair filed it as a Tier 2 frame item and
   PILOT-CLEARED the card over it, though this step already said `both`. His 2026-09-25 read
   took "\$2,800" as "they'd be ok", and measurement found the figure ~2× wrong (`b2b77b69`).
3. **Assemble the verdict card** and append it to `docs/caddie/cold-read-log.md`:

```
surface | seed/vault + states + viewports | date
firstImpression   — verbatim from the locked field (never edited after)
toneVerdict       — READS-CLEAN | SOFT-FLAG | HARD-FLAG | BLOCKED-UNREACHABLE
findings[]        — anchored, lane-tagged, severity-tagged; corpus rules cited by number
falsePassHunt     — attempted: yes/no; rosier-reading found: what, or "came up empty"
colorBlindCheck   — grayscale/CVD survival + programmatic availability (flags only)
comprehension     — the spouse walker's answers + stumbles (hole shapes named)
routedToOracle[]  — correctness findings filed, with where
prediction        — "would Briggsy flag it?" — the tape's scoring hook, in his vocabulary
disposition       — PILOT-CLEARED (the default for a readable surface — ships; the row stays
                    open for his audit) | HARD-FLAG — HELD FOR THE ORACLE (an open ⚑ holds finding,
                    chair step 2; PILOT-CLEARED when the oracle closes it) | PARKED-FOR-BRIGGSY
                    (one-way door · framing fork · pilot doubt — reason logged) | BLOCKED-UNREACHABLE
evidence          — bundle path + which exemplars/rules were pinned for this run
```

No numeric taste scores ("7/10 as Briggsy" tested out near coin-flip) and no self-rated
confidence (decorative per the verification literature) — enums + anchored evidence only.

## The tape (`docs/caddie/tape.md`)

Every card's `prediction` is a falsifiable claim about his verdict. Scoring events (the
batched-oracle law): his **any-time read** of a surface, and every **Briggsy-bar gauntlet**
pass — each gauntlet finding is traced back to the card(s) that covered that surface and
staples on retroactively. Score rows: **HIT** · **FALSE-PASS** (the Caddie read clean, he
flagged a real defect — the cardinal miss) · **FALSE-FLAG** (safe noise) · **PARTIAL**. A
FALSE-PASS triggers a corpus/rubric regeneration in the same session — never a shrug — plus,
after a gauntlet, a family sweep over everything shipped since the last fold-in. An open
"awaiting his read" row is an **audit state, never a pipeline gate** — a pilot clearance never
scores a row. The tape is diagnostic only; it never expands autonomy by itself (both grants
were Briggsy's own decisions made over the tape, never a mechanism earned by a streak).

## Consult mode

`/caddie consult "<question>"` — an expert-depth UI/UX/tone answer, no surface review. Convene
the EXISTING council (`Workflow({name:'council'})`, unchanged) with the question framed as the
issue and `taste-corpus.md` + the design-skill precedence (back-nine-design > emil-design-eng >
frontend-design > web-design-guidelines) named in the context. If the question names a live
surface, run the Walk first so the answer is grounded in the real render. Output follows his
presentation law: ONE educated recommendation, his frame, jargon-free close. Consult answers
are advisory, touch no tape, and carry no PASS.

## Landmines

- **DPR:** capture through the Playwright harness (deviceScaleFactor 2/3: his laptop window is
  1440×731 @ 2, the phone 390×844 @ 3), never Playwright-MCP `browser_resize` (it cannot set
  DPR). Never tune a fit against the harness's 1871×917 SHOWCASE: it is a tall test arm, not any
  screen of his.
- **Downscaling:** a full frame at device scale (2880px long edge) exceeds the model-ingestion
  cap and is silently downscaled — text-critical reads come from the device-scale CROPS, and
  the first-look readback is the canary.
- **Words from the DOM, never OCR.** `copy.txt` is ground truth for what the surface says;
  pixels are for tone/layout/hierarchy only. Cross-channel disagreement (DOM says X, pixels
  show truncation) is itself a high-value finding.
- **The color lane never passes anything.** CVD sims and VLM color judgment screen and flag;
  the deterministic oracle (the palette probe, the never-color-alone assertions) and Briggsy's
  own eyes own color verdicts.
- **Dev server only.** `?seed`/`?vault` are DCE'd from dist — the Caddie cannot cold-read a
  seeded scenario on a production build, and must say so rather than fake it.
- **Fresh contexts or nothing.** A reader that saw the build session is contaminated; the
  pilot's own impression is NOT a cold read. The pilot chairs; the readers read.
- **The corpus is stale the moment a real Briggsy read isn't folded in** (event-keyed, not
  calendar-keyed). Check before every run; fold-in is part of the read, not homework.
- **Orphan hygiene:** the harness owns the dev-server lifecycle (webServer config); never bare
  `browser.launch` — a mid-walk failure must not orphan Chrome (squeaky discipline).
