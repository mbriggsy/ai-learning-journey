---
title: "A state change made in a capture-phase click listener on window re-renders before React delivers the click, in a real browser only, because the browser runs microtasks between listeners: a gesture hold released there (the register's prescription, planted as mutant M3) deleted the held Keep door under its own click in real Chromium while every jsdom test that clicks a held control stayed green; and a scripted PointerEvent defaults isPrimary to false, so the first draft's isPrimary guard dropped every press fireEvent sent"
date: 2026-10-31
phase: the pay check's h2 cure (b9-1). The register's CLOSED Tier 0 on the W period tap, and the Keep door found while building it
modules: [src/intake/gestureHold.ts, src/intake/__tests__/gestureHold.test.tsx, e2e/vertical-fit.spec.ts]
tags: [react, event-order, capture-phase, bubble-phase, microtask, trusted-event, jsdom-vs-browser, pointer-events, isPrimary, label-forwarded-click, gesture-hold, blur-commit, testing-library, playwright, release-after-task, held-label, forwarded-click-live-render, onEdit, live-text, notice-before-save, commit-on-blur, pointer-press, base-ui, FloatingFocusManager, enqueueFocus, hadFocusInside, deferred-on-open, first-await, drawer-focus, flake, flake-proof, pause-probe, ci-red, read-back, statement-check, hold-once, shown-at-press, loan-drawer, loanSaveHolds, save-skips-guard]
---

## Problem

`src/intake/gestureHold.ts` (the h2 cure) holds what the W face drew from a press until that press's click. The working-year figure commits on blur, and the press on the next control is what blurs it. Without the hold, that commit moved the tapped control before the release. For the stale note's own "Keep $84,000 a year" door, it deleted the door. The hook ends the hold from a `window` click listener.

An event travels down to its target first (the CAPTURE phase), then back up (the BUBBLE phase). The register's prescription put the release on the way down. The build put it on the way up from its first draft, and the mutant pass measured what the difference costs. With the release moved to capture (mutant M3), real Chromium lost the Keep door on both of its coordinate-tap arms in `e2e/vertical-fit.spec.ts` (the panel at 1536×791 with a mouse, the walk on a 390×844 phone by touch). The door's click never ran, and the field kept the typed 7,000. The note was gone, exactly as a keep would leave it, and $7,000 a year stood where the household had asked to keep $84,000. In jsdom, 20 of the 22 unit tests stayed green under M3, every test that clicks a held control among them. Only the two that read a listener's capture flag went red.

A second jsdom gap showed up first. The hook's first draft skipped any press with `isPrimary === false`. Its comment allowed for an environment with no `PointerEvent`, where the field would be absent and the press would pass. The first run of the unit file went red on 12 of 15 tests.

## Root Cause

- **A browser-dispatched event runs queued microtasks (small queued jobs) between listeners; a script-dispatched one does not.** For a real click, the browser calls each listener with no script on the stack, so the queue drains as each listener returns. React 19 renders a click-time `setState` in a microtask (`scheduleImmediateRootScheduleTask` → `scheduleMicrotask`, react-dom 19.2.7). A `window` capture listener is the first stop on the click's path, so `setHold(null)` there re-renders before the click reaches React's root listener. The live state no longer draws the door, so React deletes it and lets go of the node (`detachDeletedInstance`). The click then arrives at a node React no longer owns, and its onClick never runs. A `window` bubble listener runs only after React's root listener has delivered the click.
- **jsdom cannot show this.** Testing Library's `fireEvent` is a `dispatchEvent` call from the test's own script, so no microtask runs mid-dispatch. It also wraps each event in `act()`, which holds React's render until the event returns. Either way, the door's click ran under both phases.
- **"After the app's handlers" holds per dispatch, not per gesture.** The event-order review lens measured this in Chromium and WebKit. A label's own click reaches the window bubble listener, and its microtask re-renders, BEFORE the label forwards a second click to its radio. In October no held region held a label, so this was a forecast. Build 2's go-live (`a9cacf22`) made it real: the left-over seat's "All of it" radio is label-wrapped and held with the W row. The forwarded click still finds the radio (it goes to the control directly, never by position), so nothing is deleted. The radio acts from the LIVE render instead and stores a figure the household never saw.

  > **Corrected 2026-11-23:** this bullet used to say that no held region holds a label and that a held label-wrapped control "would be deleted before its forwarded click". Both stopped being true at `a9cacf22`. A held label now exists, and the failure the go-live's mappers found was a wrong stored figure, not a lost click. The release now waits one task (`releaseAfterTask`), so the forwarded click runs from the render the press saw.
- **A scripted `PointerEvent` defaults `isPrimary` to false.** That is the spec's `PointerEventInit` default, alongside `pointerType` "" and `pressure` 0. jsdom 29.1.1 builds `PointerEvent` and applies the default. Testing Library's `fireEvent.pointerDown` (`@testing-library/dom` 10.4.1) sets only `bubbles`, `cancelable` and `composed`. A real browser marks the mouse and the first finger primary. So the guard would have worked on his devices and dropped every press in the tests.

## Fix

- The release is `window.addEventListener('click', release)`: the bubble phase, never `true`. `pointerup` never releases, because on touch the blur has not happened yet. It only arms a 500 ms fallback for a press that never clicks.

  > **Out of date (corrected 2026-11-22):** since `a9cacf22` (build 2's go-live) the click listener is still the bubble phase, but it releases one task later (`releaseAfterTask`), the later-task release this insight's Key Insight names for a label's forwarded click. The current release lives in `src/intake/gestureHold.ts`'s `press` handler and the file's header.
- The unit file pins the phase structurally. H2d spies on `window.addEventListener` and asserts the click listener is not a capture listener. H9 checks that each listener is removed with its own capture flag. The behavior is gated in a real browser: the two Keep-door arms tap by coordinate through `page.mouse` / `page.touchscreen`, which send trusted input, and M3 turns exactly those two red. (Separately, `b9-h2-cure\tapProbe3.mts` measured the hold itself: the door lost 4 of 4 taps with no hold and keeps 4 of 4 with it, on his 1536×791 window and his 448×891 phone.)
- No `isPrimary` filter. The press filter is `e.button !== 0` (the left button, a finger or a pen tip), and a scripted event's default of 0 passes it. A second press during a hold keeps the first press's value anyway. With the guard gone, 2 of 15 tests stayed red. Both came from the test's own focus set-up, which fired fake focus events instead of moving focus, and were fixed in the test.

## Key Insight

When a listener's state change must land AFTER the app has handled an event, the phase is the contract. A capture listener on `window` runs first. In a real browser its re-render lands before the target's own handler, because the browser drains microtasks between listeners. So anything that deletes or swaps DOM on a click belongs in the bubble phase. Bubble is per dispatch, though: a label's forwarded click comes after it. Once held content holds a label-wrapped control (it has since build 2), release in a later task. Otherwise the forwarded click acts from the live render. jsdom cannot judge any of this. Its dispatch is a script call with no microtask checkpoint, and its event fields carry the spec's defaults, not a device's values. Pin the phase structurally in the unit file, and gate the behavior with trusted coordinate input in a real browser. Before trusting a jsdom result on event TIMING or on an event FIELD, ask whether a scripted event can even express what a device sends.

## Also Applies To

- Any "close on the next click" menu or popover, and any hold or freeze hook, whose listener sits on `window` or `document`: in the capture phase it unmounts the region before the clicked item's own handler runs.
- An e2e step that clicks through `locator.evaluate(el => el.click())` or `dispatchEvent` is script-dispatched too, and as blind to this race as jsdom. Coordinate input (`page.mouse`, `page.touchscreen`, `locator.click()`) reproduces it.
- Any guard on a `PointerEvent` field (`isPrimary`, `pointerType`, `pressure`) in code that is unit-tested through `fireEvent`: a scripted event takes the spec default, so the tests run a path no device takes.
- Insight 071's family (jsdom's teardown order is not the browser's), here at the event-dispatch layer. Insight 035's layout race is what the hold cures.

## Extended (2026-11-26): words that must stand before Save cannot be drawn from a box that commits on blur

Milestone 3's review round 2 made the Family drawer name, before Save and never blocking, what a changed birth year would
shift ("Sam's Social Security would start in 2029 instead of 2028, still at age 67"). The notice read the drawer's form,
and the kit's number box commits to the form only on blur or Enter. With a pointer the order is: mousedown on Save blurs
the box, the commit renders the notice, then the click saves and closes the drawer. So the notice showed only while the
button was held down. In WebKit, where a click does not focus the button, the kit's Save blurs and saves in one handler
and the notice never rendered at all. Round 3 found it (`c82ae5cd`); jsdom tests that blurred the box first had passed.

The fix: the kit's number input reports its raw text on every keystroke (`onEdit` in `src/ui/kit/NumberInputs.tsx`,
writes nothing), and the drawer draws the notice from the typed year once it is four digits, so the notice stands
before the pointer reaches Save. Save still reads the committed form.

**What it adds.** This insight's order (the press blurs and re-renders before the click lands) also decides what a
pointer user can read: anything drawn from a commit-on-blur value appears and vanishes inside one press. Words that must
be read before an action (a consequence, a warning, a receipt) come from the live text, never from the commit, and their
test types without blurring.

## Extended (2026-11-26, milestone 4's review, a refuted finding): a click race reproduced in jsdom is not a race in a browser

The vault seat of milestone 4's review (b9-8) filed a race in `SaveFlow.tsx`: its jsdom probe showed a close of the
Save drawer landing between the click handler's resolved promise chain and its `setStep('securing')`. Both refuters
rejected it. In a real browser the promise's continuations run in the microtask checkpoint right after the click
listener returns, while `window.event` is still the click. React 19 takes an update's priority from `window.event`
when nothing else sets it, so a click makes the update discrete and React renders it at once, before any later key or
click can be handled. In the jsdom probe the continuations ran after `fireEvent` had returned, with no event current,
so the update got default priority and the probe's next event could get in first.

**What it adds.** The same gap this insight's key section names (jsdom has no microtask checkpoint mid-dispatch),
from the other side: it can invent a race as well as hide one. Before filing a race found with `fireEvent`, reproduce
it with `window.event` set to the click, or with trusted input in Playwright. A race that exists only under a bare
`fireEvent` is a fact about the test, not the app.

## Extended (2026-11-29, gap 5's CI red, `af1288a7`): a library's deferred work on open runs under jsdom at the test's first await, and a pause proves a flake's cause

CI run 46195776688 went red on the profile drawer's dismiss arm (`profileDrawer.test.tsx`): focus sat on the drawer's
title instead of "Keep editing". It was the first red in 30 suite runs. Base UI's `FloatingFocusManager` queues a
dialog's opening focus in a microtask and then a frame (`enqueueFocus`), and reads `hadFocusInside` in that microtask.
Under jsdom the microtask runs only at the test's first `await`. By then the test had focused the field and the ask had
focused "Keep editing", so `hadFocusInside` read true, a state the browser never has at that moment, and the frame took
focus back to the title. A slow runner let that frame land before the check. A scratch copy with a 50 ms pause before
the check failed the same way every time; the same pause on the fixed test passed. The arm now awaits the title's focus
before typing. Not a product bug: in a browser the microtask runs before any input can.

What it adds: the gap this insight names (jsdom drains microtasks at other moments than a browser) also moves a
library's on-open work to the test's first await. Settle what a component does on open (await its result) before the
test acts. And prove a flake's cause by making it fail every time (a pause where the race lands), then run the same
pause on the fix; a fix that only reruns green proves little about a 1-in-30 failure ([[106]]).

## Extended (2026-12-09, the loan half's review round 2, `578190ed`): a check the household must read before Save needs the press to remember what was on screen

The loan drawer reads back the payoff month for the typed payment and asks the household to check it against their
statement. That is the guard against a payment typed with tax and insurance in it (KTD10): $2,298.65 with escrow on
$300,000 at 6% ends in August 2043, not December 2055. The read-back is drawn from the committed form, and the payment
box commits on blur. Save pressed with focus still in the payment box blurs, commits and saves in one press, so the
read-back for the new payment never showed. This is the 2026-11-26 extension's order again, but its cure (draw the
words from the live text) is not enough here: the check has to be compared with a paper statement, and a Save straight
after the last keystroke leaves no time to read it.

The fix (`src/ui/screens/profile/drawers/LoanDrawer.tsx`; `loanSaveHolds` in `loanFields.ts`): capture-phase
`pointerdown` and `keydown` listeners on `document` record the check that is on screen when each press begins, before
the box's blur commits. On Save, if the loan's figures moved and the check it would save with is not the one that was on
screen at the press, the drawer holds open once, with the prompt and the check in the notice slot, which never scrolls.
A second Save saves. The capture listener only writes a ref, so it causes no re-render and stays clear of this insight's
own trap. jsdom renders nothing between the blur and the click, so the proof is a real-browser fit arm at both sizes.
Harm workflow `wf_62c5f1ad-4b6` split on the finding, and it was verified by hand.

What it adds: for words that must be READ before an action, never just shown, ask what was on screen when the press
began. Record that at the press, in the capture phase, and hold once when the action would save figures whose check the
household never saw.
