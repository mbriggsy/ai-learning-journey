---
title: A list option's quieter second line belongs in its description, never its name — written inside the option it joins the accessible name, so every test and screen reader that finds the option by its line's name loses it; an aria-hidden span referenced by aria-describedby keeps the name the line's and is still heard
date: 2026-12-08
phase: The tray's line picker (b9-39, `37f6442`; the fill-to-a-line plan's U9 card, (f))
modules: [src/ui/kit/Select.tsx, src/ui/rothLinePlan.ts, e2e/rc-screens.spec.ts]
tags: [accessibility, accessible-name, accessible-description, aria-describedby, aria-hidden, select, option, listbox, second-line, detail, base-ui, ItemText, getByRole, toHaveAccessibleDescription, playwright, screen-reader, line-picker, tray, conversionLineChoice, visible-reference, hidden-children, hidden-descendant, accname, describedby-traversal, separator-dot, doors, held-find, still-needed, textContent, words-become-interactive]
---

## Problem

The tray's line picker needed a second, quieter line under each choice: where the line sits in dollars and what crossing
it costs on the first bill a fill can reach. Text placed inside an option becomes part of its accessible name, because a
listbox option takes its name from its content. Every test and every screen reader that finds an option by its line's
name (`getByRole('option', { name: conversionLineChoice('medicare-4'), exact: true })`) would then miss it, and the name
would carry a sentence of figures.

## Root Cause

The accessible-name algorithm reads an element's whole text content unless the text is hidden. But hiding the detail
from the name with `aria-hidden` also hides it from everyone, unless something refers to it. The algorithm reads hidden
text when an `aria-describedby` (or `aria-labelledby`) reference points at it. Name and description are two separate
channels, and only a reference reaches hidden text.

## Fix

`37f6442` gives `SelectItem` an optional `detail` (`src/ui/kit/Select.tsx`). The option keeps its line inside Base UI's
`Select.ItemText`, which is also what the box shows once picked. The detail sits in a sibling span with its own id and
`aria-hidden="true"`, and the option carries `aria-describedby` pointing at that id. Base UI's `Select.Item` forwards the
attribute. The name stays the line's, so tests find the option by name and the box shows the line alone. A screen reader
still announces the detail as the option's description. Playwright's `toHaveAccessibleDescription` proves it in real
Chromium (`e2e/rc-screens.spec.ts`, the `?seed=healthline` line-picker arm).

## Key Insight

**Content inside a control is its name. Put a secondary line in its description.** Render it `aria-hidden` and refer to
it with `aria-describedby`. A description reference reads hidden text, so the name stays the short label that tests and
readers find it by, and the detail is still heard. Prove the split in a real browser by name and by description, not
only in jsdom.

## Also Applies To

- Any option, menu item, tab or button that grows a subtitle (a price, a date, a count): the subtitle belongs in the
  description, or every name-based locator and the spoken name change with it.
- [[131]]: an ARIA attribute changes who can see a state. Check what jsdom, CSS and Playwright each make of it.
- [[202]]: tests that find a label by its exact words break when the words' make-up changes. Keep the name stable.

## Extended (2026-12-10, b9-62's doors under Tax Strategies' held Find, `6d637338`): a description built from a visible element skips its hidden children

While a plan owes a fact, Tax Strategies' Find button is held, and it was described (`aria-describedby`) by the visible
line under it: "Your answer takes shape as you go. Still needed: …". `6d637338` made each name in that line a door, the
same button the other pages use. Inside each button the separator dot is `aria-hidden`, so it never joins the button's
spoken name (`src/ui/screens/MissingFactLines.tsx`). The accessible-description computation reads a hidden node only
when the node the reference points at is itself hidden; from a visible referenced node it skips every hidden child. So
Find's description lost the dots between the names, and "Birth year Sex" was heard as one fact where the plain sentence
said "Birth year · Sex" (the review's adversary, the P2). Sighted checks read the dots, and so does a `textContent`
assertion, which counts hidden text. Find is now described by a separate `hidden` span holding the whole sentence, the
words a press of Find speaks, and `Strategies.test.tsx` asserts it with `toHaveAccessibleDescription`.

What it adds: the Key Insight's rule has a converse. A reference reaches hidden text only through a node that is hidden
itself; a visible referenced node lends only its visible descendants. So when the words that describe a control become
interactive (buttons that hide their separators, links, doors), the description changes with no visible sign. Point the
reference at one hidden node holding the whole sentence, and compute the description in the test, never the text.
