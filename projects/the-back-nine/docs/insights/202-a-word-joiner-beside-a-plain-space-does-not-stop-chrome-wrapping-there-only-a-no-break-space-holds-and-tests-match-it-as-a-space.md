---
title: A word joiner either side of a plain space does not stop Chrome wrapping there — the 1099 labels' "box 1a" still broke after "box" until a no-break space replaced the space, and every test that finds that label by its words then has to match it with a plain space
date: 2026-12-03
phase: Act 5 · U23 the yearly yield build, U6's fix round (b9-5, `31f20815`)
modules: [src/ui/copy.ts, src/ui/screens/profile/drawers/__tests__/accountFields.test.tsx, e2e/caddie-walk.spec.ts, src/ui/screens/retirement/cashFlowsView.ts]
tags: [line-break, wrap, word-split, no-break-space, nbsp, U+00A0, word-joiner, U+2060, hyphen, chrome, min-content, character-test, testing-library, getByLabelText, getByText, normalizer, collapseWhitespace, accessible-name, playwright, getByRole, normalizeWhiteSpace, textContent, csv, 1099-labels, yield-form, caddie-walk, M43]
---

## Problem

U6's Caddie panel (b9-5) found the brokerage drawer's 1099 boxes out of level where a label wrapped (finding M43). The
fix round lined the rows up and also set out to keep each code a household matches against its paper form on one line:
"1099-DIV", "1099-INT", "box 1a". Its first try at "box 1a" put a word joiner (U+2060, an invisible character whose job
is to forbid a line break where it sits) on each side of the plain space. The fix round's walk showed the label still
breaking after "box". A no-break space (U+00A0) in place of the plain space held it (`31f20815`; the measurement is
recorded in the comment over the labels in `src/ui/copy.ts`).

Re-measured for this insight in Playwright 1.63.0's Chromium (153.0.8010.12), each string in a box set to
`width: min-content`, where every place the browser may break becomes a new line: the plain "box 1a", the same with a
joiner on each side of the space, and the same with a joiner after the space only all take two lines. With a no-break
space it takes one.
"1099-DIV" takes two lines (it breaks after the hyphen); with a joiner on each side of the hyphen it takes one.

## Root Cause

Chrome lets a line end after a plain space whatever sits next to it. The word joiner's promise holds at the hyphen but
not at the space. The no-break space is the character made for this: it draws exactly like a space and is never a place
to end a line.

The test side has its own catch. A no-break space reads as a space to the testing tools, but not on both sides of a
compare. Testing Library's text queries (`getByText`, `getByLabelText`) clean the page's text before comparing, turning
every run of white space into one plain space, and JavaScript's `\s` counts U+00A0 as white space. The string you pass
is compared as it stands (`normalizedText === String(matcher)` in `@testing-library/dom` 10.4.1's `matches`). So a
label taken straight from `copy.ts`, no-break space and all, never matches the same label on the page. Playwright's
`getByRole` cleans both sides (1.63.0's role engine runs `normalizeWhiteSpace` on the page's name and on the string
passed), so there either form matches: on a page holding the label, both found 1 element. A raw `textContent` read
keeps the U+00A0 as itself.

## Fix

`31f20815` holds each "box 1a" with a no-break space, and each "1099-DIV" and "1099-INT" with a word joiner on each side
of the ordinary hyphen (which keeps Figtree's own hyphen glyph, the commit's reason), in the six box labels and box 1b's
help line in `src/ui/copy.ts`. The M42 and M43 test in
`src/ui/screens/profile/drawers/__tests__/accountFields.test.tsx` pins the characters: no plain "box " and no bare
"1099-" left in any label. Where a test finds a label by its words, it turns U+00A0 back into a plain space first:
`plain()` in that test file, and `typeBox` in `e2e/caddie-walk.spec.ts` (belt and braces under Playwright, as above).

## Key Insight

To keep two words on one line in Chrome, replace the space between them with a no-break space. A word joiner holds a
hyphen, not a space. Prove the hold in the browser at a width where it would break, because a test that the characters
are present passes whichever character you chose: it would have passed the word-joiner label that still broke. And once
a label holds a no-break space, every test that finds it by its words turns that space back into a plain one before
matching: Testing Library cleans only the page's side, so the copy string as written never matches, and `textContent`
and a plain `toBe` see the U+00A0 as itself.

## Also Applies To

- `cashFlowsColPayIncomeTax` ("Pay check’s income tax", two no-break spaces): the CSV download turns them back into
  plain spaces (`cashFlowsCsv` in `src/ui/screens/retirement/cashFlowsView.ts`), and the e2e check that reads the
  header's `textContent` replaces them itself (`e2e/rc-screens.spec.ts`). A file or a raw text read gets the character as
  it is.
- [[168]]: its 2026-11-27 extension holds a number to its unit with a no-break space ("every 5 years"); this is which
  character holds, and what the tests see once it is in.
- [[191]]: a no-break space looks like a space, so write it as its escape text and count the bytes.
- Any code a household matches against paper: form and box numbers, an account's last digits, a plan's name.
