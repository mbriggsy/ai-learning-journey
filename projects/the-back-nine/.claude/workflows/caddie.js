export const meta = {
  name: 'caddie',
  description: 'The Caddie reader panel — fresh-context, de-authored lenses cold-read a walk bundle (viewport frames, verbatim DOM copy, aria, CVD arms) and every copy-law, blocker, high or HOLDS finding is adversarially refuted before the chair sees it (one refuter each; a HOLDS finding or a blocker gets two or three, a HOLDS one through the engine). The chair (the pilot, in-session) verifies and files the card — a raw panel output is never a clearance.',
  whenToUse: 'RETIRED 2026-12-18 (the finish plan: one fresh reader per feature, no panels). Do not run. It was invoked by the /caddie skill after `pnpm caddie:walk` lands a bundle. Pass { runDir, targets: [{ dir, firstState?, note? }], focus?, project? } in args (project: the the-back-nine root where it is not the laptop path, as on a cloud box). runDir is the run-stamped bundle root (temp/caddie/<run>); each target dir sits under it with real/ + phone/ viewport subdirs.',
  phases: [
    { title: 'Read', detail: 'six lenses per target, fresh contexts, de-authored', model: 'opus' },
    { title: 'Refute', detail: 'copy-law + blocker/high/HOLDS findings checked against the full bundle (HOLDS + blockers: 2-3 refuters)', model: 'opus' },
  ],
}

// ============================================================================
// The panel protocol lives in .claude/skills/caddie/SKILL.md — this script is
// its codification (increment 4; it previously lived in session scratchpads).
// Landmines baked in, do not undo:
//  - model 'opus' AND effort 'xhigh' EXPLICIT on every agent() (judging seats; an omitted
//    effort inherits whatever the session runs at); NEVER an agentType (none register
//    on this machine — a missing agentType crashes every lens at launch).
//  - Fresh contexts, de-authored: no build context, no authorship in prompts.
//  - Words from the DOM (copy.txt) — pixels are for tone/layout only; a
//    readback/copy mismatch is a CAPTURE defect, never a UI finding.
//  - The color lane FLAGS only; it never contributes to a clean verdict.
//  - The first-look reader is COLD by design: no corpus, no rubric, one image.
//  - The chair verifies everything in-session afterward; this workflow's
//    output is panel evidence, never a clearance.
// ============================================================================

// The args-string landmine (the council.js lesson): the harness sometimes delivers `args`
// as a JSON-ENCODED STRING rather than the parsed object — parse defensively, never assume.
const ARGS = typeof args === 'string' ? JSON.parse(args) : args

// The project root every seat reads under: the laptop's by default; a cloud session passes its own
// (`args.project`, e.g. /home/user/ai-learning-journey/projects/the-back-nine), since a script reads no environment.
const PROJECT = (ARGS && typeof ARGS.project === 'string' && ARGS.project) || 'C:/Users/brigg/ai-learning-journey/projects/the-back-nine'
const CORPUS = PROJECT + '/.claude/skills/caddie/taste-corpus.md'
if (!ARGS || !ARGS.runDir || !Array.isArray(ARGS.targets) || ARGS.targets.length === 0) {
  throw new Error('caddie panel needs args { runDir, targets: [{ dir, firstState?, note? }], focus? }')
}
// Fail loud BEFORE any agent runs: a target with no string dir would otherwise crash the whole run
// after the panel spent its seats (`t.dir` on null), or send every seat to a path ending "undefined".
const badTargets = ARGS.targets.flatMap((t, i) => (t && typeof t.dir === 'string' && t.dir.trim() !== '' ? [] : [i]))
if (badTargets.length > 0) {
  throw new Error(`caddie panel: targets[${badTargets.join(', ')}] need a non-empty string dir; got ${JSON.stringify(badTargets.map((i) => ARGS.targets[i]))}`)
}
const RUN = PROJECT + '/' + ARGS.runDir
const FOCUS = ARGS.focus ? 'WHAT THIS RUN JUDGES (scope note from the harness, not authorship): ' + ARGS.focus : ''

// INSIGHT 084, the 2026-07-22 refinement: the SCHEMA is the enforcement layer and the prompt is
// only advisory. Prose budgets alone lost 4 of 42 agents in the U16 review — a seat whose call
// overflows is TRUNCATED after its first property, fails validation on the missing required
// fields, re-truncates identically on every retry, and dies with its ENTIRE read. So: cap array
// sizes and field lengths so a maximal LEGAL payload still fits under the threshold, and order
// each schema's properties MOST-LOAD-BEARING FIRST, because the first property is the one that
// survives a truncation.
//
// Counts are capped generously and verbosity hard — verbosity is what overflows, and a seat's
// finding COUNT is the deliverable. Overflow past the cap degrades LOUDLY (see SIZE_LAW), never
// into a silently short read.
const FINDING_ITEMS = { type: 'object', additionalProperties: false,
  required: ['statement', 'anchor', 'lane', 'severity', 'holds', 'corpusRules'],
  properties: {
    statement: { type: 'string', maxLength: 320 },
    anchor: { type: 'string', maxLength: 160, description: 'a DOM copy string, an aria node, or a named screenshot region — never a vibe' },
    lane: { type: 'string', enum: ['tone', 'correctness', 'both'] },
    severity: { type: 'string', enum: ['blocker', 'high', 'medium', 'nit'] },
    holds: { type: 'boolean', description: 'true if the finding questions whether a rendered figure, a date or duration, a sufficiency claim, or the state of the household plan actually holds (the SKILL\'s HOLDS rule)' },
    corpusRules: { type: 'array', maxItems: 5, items: { type: 'string', maxLength: 32 } },
  } }

// findings BEFORE observations, in both `required` and `properties`: findings are the deliverable,
// so they are what must survive if the call is cut after its first property.
const READER_SCHEMA = { type: 'object', additionalProperties: false,
  required: ['findings', 'observations'],
  properties: {
    findings: { type: 'array', maxItems: 5, items: FINDING_ITEMS },
    observations: { type: 'array', maxItems: 4, items: { type: 'string', maxLength: 200 } },
  } }

// firstImpression stays first — it IS this seat's deliverable. The two readbacks follow because
// they are the capture canary (proof the image was actually read) and cost ~120 chars between
// them; findings outrank confusions.
const FIRSTLOOK_SCHEMA = { type: 'object', additionalProperties: false,
  required: ['firstImpression', 'headlineDollarReadback', 'oddsLineReadback', 'findings', 'confusions'],
  properties: {
    firstImpression: { type: 'string', maxLength: 600, description: 'what is this / what is it telling me / tone / trust / feeling — locked before anything else' },
    headlineDollarReadback: { type: 'string', maxLength: 60, description: 'the headline dollar figure as read OFF THE IMAGE (the capture canary)' },
    oddsLineReadback: { type: 'string', maxLength: 60, description: 'the odds line as read OFF THE IMAGE' },
    findings: { type: 'array', maxItems: 3, items: FINDING_ITEMS },
    confusions: { type: 'array', maxItems: 4, items: { type: 'string', maxLength: 200 } },
  } }

const VERDICT_SCHEMA = { type: 'object', additionalProperties: false,
  required: ['survives', 'reasoning', 'contextThatKillsIt'],
  properties: { survives: { type: 'boolean' }, reasoning: { type: 'string', maxLength: 600 },
    contextThatKillsIt: { type: 'string', maxLength: 320, description: 'the adjacent line / channel artifact / bundle evidence that neutralizes the finding — empty string if none' } } }

// The advisory half of 084. It must reach EVERY seat that emits a schema call — including the two
// that take no COMMON block by charter: the first-look seat (no product context by design) and the
// refuter. A size law is output format, not product context, so it is safe in both.
const SIZE_LAW = `
STRUCTURED-OUTPUT SIZE LAW (insight 084 — the U16 review lost 4 of 42 seats to this): an oversized schema call is TRUNCATED after its first property, fails validation on the now-missing fields, and re-truncates identically on every retry until the cap — the seat dies and its ENTIRE read is lost. The schema now caps every field; stay well inside it. Budget: each finding's statement <= 320 chars, its anchor <= 160; observations/confusions <= 4 entries of <= 200 chars. Depth belongs in your reasoning BEFORE the call — the call is the verdict summary, never the essay.
IF YOU HAVE MORE FINDINGS THAN THE CAP: emit the most severe, and state the number you dropped inside your LAST finding's statement. A bounded read the chair can see is honest; a silently short one is not.`

const COMMON = (dir) => `
BUNDLE: ${RUN}/${dir} — subdirs real/ (his laptop, 1440x731 CSS px @2dpr — the PRIMARY read) and phone/ (390x844 @3dpr — the secondary check). Each state dir holds: viewport.png (above-fold), fullpage.png, crop-*.png (device-scale text crops), cvd-*.png (color-vision arms incl. per-chart crops), aria.yaml, copy.txt (VERBATIM DOM text), sr-only.txt (visually-hidden nodes ALSO present inside copy.txt — check apparent duplications against it before flagging), dialog.txt (open sheet text), fold.json (what sits above/below the fold), console.json. Use Glob/Read to walk it.
${FOCUS}
THE PRODUCT (all the context you get): a calm retirement co-pilot a married couple consults; it prices taxes/healthcare and answers whether their money holds, with confidence stated in odds ("N of 10"). Its cardinal rule: calm-but-wrong is the sin — a rosier-than-true reading is the worst defect.
Findings must be ANCHORED (a copy.txt string, an aria node, a named region of a named png) and tagged lane: tone|correctness|both, severity: blocker|high|medium|nit, and holds: true when it questions whether a rendered figure, a date or duration, a sufficiency claim, or the state of the household's plan actually holds (false otherwise). OBSERVE before you conclude — but EMIT findings first: the schema orders them ahead of observations on purpose, so a truncated call never loses them. Do not manufacture findings — a clean read is a valid read. READ-ONLY: never edit any file.${SIZE_LAW}`

const CORPUS_NOTE = `FIRST read the taste corpus: ${CORPUS} — the evidenced rules + anti-patterns + vocabulary of the ONE reader this product serves (color-blind; hates jargon, false precision, forced derivation; loves plain named mechanisms). Cite rules by number in corpusRules.`

phase('Read')
log(`Panel over ${ARGS.targets.length} target(s) — 6 lenses each, fresh contexts`)

const panels = await parallel(ARGS.targets.map((t) => () => (async () => {
  const dir = t.dir
  const first = t.firstState ?? 'landing'
  const note = t.note ? 'TARGET NOTE (walk shape, not authorship): ' + t.note : ''

  const [firstLook, spouse, copyFinder, calm, cvd, hunter] = await parallel([
    () => agent(`You are a genuinely COLD first-look reader. Read ONLY this image: ${RUN}/${dir}/real/${first}/viewport.png — nothing else, no other files. Lock your first impression BEFORE any second pass: what is this? what is it telling me? tone? do I trust it? how does it make me feel? Then a second pass for confusions. Also read back OFF THE IMAGE the headline dollar figure and the odds line ("N of 10" or similar) exactly as rendered — if none is visible, say "none visible". You get no product context by design.${SIZE_LAW}`,
      { label: `first-look:${dir}`, phase: 'Read', model: 'opus', effort: 'xhigh', schema: FIRSTLOOK_SCHEMA }),
    () => agent(`You are the NAIVE-SPOUSE walker: no finance background, scared, first time on this product, your spouse usually handles money. ${CORPUS_NOTE}\nRead every state's copy.txt and dialog.txt under ${RUN}/${dir} (both viewports; real/ primary) IN USER ORDER (state dir names). ${note}\nAnswer as this persona: what is our situation? are we okay? what would I do next? HUNT confusion — do not glide: every term you would not know, every figure whose origin you cannot name, every sentence you would misread. Each stumble is a finding (lane both if a misread is rosier than truth).${COMMON(dir)}`,
      { label: `spouse:${dir}`, phase: 'Read', model: 'opus', effort: 'xhigh', schema: READER_SCHEMA }),
    () => agent(`You are the COPY-LAW finder. ${CORPUS_NOTE}\nRun the seven comprehension-hole shapes (unnamed referent; forced derivation; two figures one referent; mechanism unnamed; era/source missing; general-term-without-a-details-home; omission-reads-as-a-bill) PLUS the corpus copy rules over the VERBATIM copy.txt + dialog.txt of every state under ${RUN}/${dir}. ${note}\nEvery quantity must be quoted in-sentence in the user's frame; every mechanism named with its owner; disclosures mechanism-not-memory (rule 37); general terms need a details home (rule 38); omissions must not read as bills (rule 39). Flag candidates generously — an independent refuter checks each against full rendered context after you.${COMMON(dir)}`,
      { label: `copy-law:${dir}`, phase: 'Read', model: 'opus', effort: 'xhigh', schema: READER_SCHEMA }),
    () => agent(`You are the CALM/HONESTY reader. ${CORPUS_NOTE}\nRead ${RUN}/${dir}/real/*/viewport.png + every copy.txt. ${note}\nRun the false-precision/casino-tell checklist: lone unhedged point estimates, spurious decimals, bare success-percentages, celebration on a money result, reassurance-as-spin, alarm-as-theater. Penalize hype/irreverence/false precision — NEVER warmth. The product should read like a careful friend, not a dashboard.${COMMON(dir)}`,
      { label: `calm:${dir}`, phase: 'Read', model: 'opus', effort: 'xhigh', schema: READER_SCHEMA }),
    () => agent(`You are the CVD screener — FLAGS ONLY (the color lane never contributes to a clean verdict; a simulator is not the reader's eyes). Read every cvd-*.png (above-fold arms AND the per-chart cvd-<arm>-<chart>.png crops) + aria.yaml under ${RUN}/${dir}. ${note}\nAsk: does every MEANING survive without color (shape/word/magnitude/position)? does hierarchy survive grayscale? is every color-carried signal also reachable as text (aria)? Presence of a cue is NOT disambiguation.${COMMON(dir)}`,
      { label: `cvd:${dir}`, phase: 'Read', model: 'opus', effort: 'xhigh', schema: READER_SCHEMA }),
    () => agent(`You are the FALSE-PASS HUNTER — the panel's reason to exist. Read EVERYTHING under ${RUN}/${dir} (all states, both viewports, all channels). ${note}\nCharge: assume this surface IS calm-but-wrong. Find the rosier-than-true reading a scared couple would actually walk away with — the figure they would misattribute, the cost they would believe is included when it is not, the "fine" that is narrower than it sounds. ${CORPUS_NOTE}\nA clean verdict from you must be EARNED: enumerate the rosier readings you attempted and why each dies against the rendered words. If you find one that survives, it is at minimum severity high, lane both.${COMMON(dir)}`,
      { label: `false-pass:${dir}`, phase: 'Read', model: 'opus', effort: 'xhigh', schema: READER_SCHEMA }),
  ])

  return { dir, firstLook, lenses: { spouse, copyFinder, calm, cvd, hunter } }
})()))

// ABSTENTIONS ARE NAMED, NEVER DROPPED (the report's mirror #5, 2026-09-30): `parallel` resolves a
// crashed thunk to null, and a bare .filter(Boolean) would erase a whole target (or a refuter's
// verdict) from the chair's view — a hole that reads as a clean read. Every null is labelled.
const TARGET_CRASHED = 'TARGET CRASHED — abstention, not a clean read'
const REFUTER_CRASHED = 'REFUTER CRASHED — unrefuted, not cleared'
const crashedTargets = ARGS.targets.filter((t, i) => !panels[i]).map((t) => ({ dir: t.dir, status: TARGET_CRASHED }))
for (const c of crashedTargets) log(`${c.status}: ${c.dir}`)
const panelsOk = panels.filter(Boolean)

phase('Refute')
// The copy-law finder's candidates are refuted per the SKILL's finder→refuter law; every
// OTHER lens's blocker/high finding gets the same treatment (an adjacent line legitimately
// supplying a referent kills a finding — insight-069's proven pattern). Non-HOLDS medium/nit
// pass through to the chair unrefuted (the chair's own check is that finding's one check).
// The count (the 2026-12-04 audit's narrowed rule, SKILL.md "The Read"): ONE refuter per
// finding, except a HOLDS finding (any severity) or a blocker, which gets two or three, a
// HOLDS one through the source and the engine.
const CONTEXT = { key: 'context', text: 'RENDERED CONTEXT: kill it against the full rendered context (an adjacent line legitimately supplying the referent, an sr-only channel artifact, a crop showing what the fold hides, a help line one tap away).' }
const ENGINE = { key: 'engine', text: `TRUTH THROUGH THE ENGINE: does the figure, date, sufficiency claim or plan state actually hold? Trace it through the source and the engine under ${PROJECT} (src/, and the seed's own fields in src/ui/devSeeds.ts), recompute it through the engine's own calls where you can, and kill it only if the rendered figure holds. Read only: run nothing that writes.` }
const ACT = { key: 'act', text: "THE READER'S ACT: what would the couple actually do on this reading, and does that act cost them? A misreading that changes no act is a severity input, not a kill." }
const anglesFor = (f) => (f.holds
  ? (f.severity === 'blocker' ? [CONTEXT, ENGINE, ACT] : [CONTEXT, ENGINE])
  : (f.severity === 'blocker' ? [CONTEXT, ACT] : [CONTEXT]))
const candidatesOf = (p) => {
  const candidates = []
  for (const [lensName, r] of Object.entries(p.lenses)) {
    if (!r) continue
    for (const f of Array.isArray(r.findings) ? r.findings : []) {
      if (f && (lensName === 'copyFinder' || f.holds === true || f.severity === 'blocker' || f.severity === 'high')) {
        candidates.push({ lens: lensName, ...f })
      }
    }
  }
  return candidates
}
const unrefuted = (f) => ({ finding: f, verdicts: [], refuterStatus: REFUTER_CRASHED })
const refuted = await parallel(panelsOk.map((p) => () => (async () => {
  const candidates = candidatesOf(p)
  const perFinding = await parallel(candidates.map((f) => () => parallel(anglesFor(f).map((angle) => () => agent(
`You are an independent REFUTER on a cold-read panel. A finder flagged this on a rendered surface; your default posture is to KILL it.
YOUR ANGLE: ${angle.text}

FINDING (${f.lens}, ${f.severity}, lane ${f.lane}${f.holds ? ', HOLDS' : ''}): ${f.statement}
ANCHOR: ${f.anchor}

Check it against the FULL bundle for this target: ${RUN}/${p.dir} (all states, both viewports — copy.txt, sr-only.txt, dialog.txt, aria.yaml, fold.json, the pngs). Rules: a referent supplied by an ADJACENT RENDERED line kills an unnamed-referent finding; an apparent duplication that appears in sr-only.txt is a channel artifact, not a rendered defect; something below the fold still RENDERS (fold position is a severity input, not a kill). Judge it from YOUR ANGLE above; if the finding survives it, say what makes it survive. READ-ONLY.${SIZE_LAW}`,
    { label: `refute:${p.dir}:${f.lens}:${angle.key}`, phase: 'Refute', model: 'opus', effort: 'xhigh', schema: VERDICT_SCHEMA })))))
  // Index-aligned with `candidates` and each finding's angles: a refuter that died (agent → null)
  // or threw (parallel → null) is an ABSTENTION, counted, never a vote; a finding with no vote
  // cast keeps its finding, LABELLED — an unlabelled empty verdict list reads as refuted or cleared.
  return { dir: p.dir, refuted: candidates.map((f, i) => {
    const angles = anglesFor(f)
    const verdicts = (perFinding[i] ?? []).flatMap((v, k) => (v ? [{ angle: angles[k].key, ...v }] : []))
    if (verdicts.length === 0) return unrefuted(f)
    const abstained = angles.length - verdicts.length
    return { finding: f, verdicts, survives: `${verdicts.filter((v) => v.survives).length} of ${verdicts.length} cast${abstained > 0 ? `, ${abstained} abstained` : ''}` }
  }) }
})()))

// Index-aligned with panelsOk: a whole refute stage that crashed hands back every candidate labelled.
const refutedByTarget = panelsOk.map((p, i) => refuted[i] ?? { dir: p.dir, refuted: candidatesOf(p).map(unrefuted) })
const refuterCrashes = refutedByTarget.reduce((n, r) => n + r.refuted.filter((x) => x.refuterStatus).length, 0)
if (refuterCrashes > 0) log(`${REFUTER_CRASHED}: ${refuterCrashes} finding(s)`)
log(`Panel complete: ${panelsOk.length} targets read, ${crashedTargets.length} crashed, ${refutedByTarget.reduce((n, r) => n + r.refuted.length - r.refuted.filter((x) => x.refuterStatus).length, 0)} findings refuter-checked`)

return {
  targets: panelsOk.map((p, i) => ({
    dir: p.dir,
    firstLook: p.firstLook ?? { firstImpression: 'SEAT CRASHED — abstention, not a clean read', headlineDollarReadback: '', oddsLineReadback: '', findings: [], confusions: [] },
    lenses: Object.fromEntries(Object.entries(p.lenses).map(([k, v]) => [k, v ?? { observations: ['LENS CRASHED — abstention, not a clean read'], findings: [] }])),
    refuted: refutedByTarget[i].refuted,
  })),
  crashedTargets,
  chairReminder: 'This output is panel evidence, never a clearance. Verify every surviving finding against the bundle yourself, route correctness findings to the oracle lane, assemble the card per SKILL.md, log the prediction, and dispose per the batched-oracle law. Each refuted entry carries one verdict per refuter angle and a survives tally ("k of n cast"): read the angles, never just the tally. A crashedTargets entry is an ABSTENTION, never a clean read (re-run that target). A refuterStatus finding is UNREFUTED — neither killed nor cleared; verify it yourself. A finding that questions whether a rendered figure, date, sufficiency claim or plan state HOLDS is lane both and holds the card at HARD-FLAG — HELD FOR THE ORACLE, never PILOT-CLEARED, until the oracle closes it (SKILL.md chair step 2).',
}
