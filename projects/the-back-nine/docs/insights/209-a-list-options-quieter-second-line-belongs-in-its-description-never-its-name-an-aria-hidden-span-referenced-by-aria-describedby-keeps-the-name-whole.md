---
title: A list option's quieter second line belongs in its description, never its name — written inside the option it joins the accessible name, so every test and screen reader that finds the option by its line's name loses it; an aria-hidden span referenced by aria-describedby keeps the name the line's and is still heard
date: 2026-12-08
phase: The tray's line picker (b9-39, `37f6442`; the fill-to-a-line plan's U9 card, (f))
modules: [src/ui/kit/Select.tsx, src/ui/rothLinePlan.ts, e2e/rc-screens.spec.ts]
tags: [accessibility, accessible-name, accessible-description, aria-describedby, aria-hidden, select, option, listbox, second-line, detail, base-ui, ItemText, getByRole, toHaveAccessibleDescription, playwright, screen-reader, line-picker, tray, conversionLineChoice]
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
