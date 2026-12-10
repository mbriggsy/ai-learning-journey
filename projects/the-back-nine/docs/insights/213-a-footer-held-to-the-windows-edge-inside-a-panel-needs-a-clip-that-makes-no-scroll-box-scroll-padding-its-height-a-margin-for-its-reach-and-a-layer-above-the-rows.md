---
title: "A footer held to the window's edge inside a panel needs four things no jsdom test can see: the panel's `overflow: hidden` made a scroll box that captured the sticky footer (`clip` makes none), a control tabbed to under the footer stayed hidden until the document's scroll padding was the footer's height, the footer's own margin is how near the panel's top it may rise, and a focused slider thumb's `z-index: 1` drew over it and took a button's press"
date: 2026-12-10
phase: The RightCapital mandate, Stress Test's whole-file review leftovers (i), parts (2) and (3) (b9-69, `5f54324e1`)
modules: [src/ui/kit/Tray.tsx, src/ui/kit/__tests__/Tray.test.tsx, e2e/rc-screens.spec.ts]
tags: [sticky, position-sticky, sticky-footer, overflow-hidden, overflow-clip, scroll-container, scroll-box, scroll-padding, scrollPaddingBottom, ResizeObserver, focus-obscured, keyboard, tab-order, margin, sticky-reach, z-index, stacking, base-ui, slider-thumb, hit-test, elementFromPoint, jsdom-vs-browser, tray, action-items, kit, collapsible, WideFoot, footer, refresh, edit, reset, phone-sheet, stress-test, probability]
---

## Problem

The Action Items tray's footer holds Reset, Edit and Refresh. Measured first on `?seed=health`: at 1440×731 the opened
tray stood 919 px tall, with Edit and Refresh 168 px under the window; in the phone's sheet (390×844) they sat at the end
of a 1,936 px scroll, 1,085 px under the fold. Part (3) of the register's *Stress Test's whole-file review leftovers…*
(i) asked for the footer to stay in view. In the phone's sheet it became the sheet's foot, outside the rows' scroll. On
a wide window it holds to the window's bottom edge while the tray runs past it (`position: sticky` at `bottom: 0`,
`WideFoot` in `src/ui/kit/Tray.tsx`). That wide footer took four fixes, and none of the four failures could show in a
unit test.

## Root Cause

A sticky footer rests on browser layout that jsdom does not do: which ancestor is the scroll box, what the browser
counts as in view, how far a sticky box may travel, and which layer takes a press.

1. **`overflow: hidden` makes a scroll box.** The panel clips its height animation. A hidden overflow still makes the
   panel a scroll container, and a sticky child holds to its nearest scroll container, so the footer would hold to the
   panel, not the window. `overflow: clip` clips the same and makes no scroll box (Tray.tsx: "`clip`, never `hidden`").
2. **A control under the footer counts as in view.** The browser sees a focused control inside the window as visible,
   so tabbing to a slider that sat under the stuck footer scrolled nothing and left it hidden. Probed both ways in the
   browser: with the document's scroll padding set to the footer's height, a slider tabbed to under the footer landed
   above it; with that stripped, the focused slider stayed hidden at 707 px under a footer whose top was at 658.
3. **A sticky box keeps its own margin inside its container.** That margin is how near the panel's top the footer may
   rise. With 32 px, Probability at his window, its page at the top and its tray open, showed a sliver of the buttons at
   the window's bottom edge while a run was in flight.
4. **A library's own layer can sit above it.** Base UI gives a focused slider's thumb `z-index: 1`. With no layer of its
   own, the footer was drawn under a thumb scrolled beneath it, and the thumb took a press meant for a button (the
   adversary's P2, proved both ways by a hit test: with the footer's layer stripped the thumb took the hit; as built the
   footer takes it).

## Fix

`5f54324e1`, in the kit, so Stress Test's and Probability's trays both have it:

- The panel clips with `overflow-clip`.
- While the footer stands, `WideFoot` sets the document's `scrollPaddingBottom` to the footer's height plus a gap, kept
  current by a `ResizeObserver` and cleared when the footer leaves. A focus move or a scroll into view then brings its
  target clear of the footer.
- The footer carries `mt-24`: it never rises nearer the tray's top than 96 px (the rows give 64 of them back, so 32
  stand between the two at rest).
- The footer sits at `z-10`, above the rows' own layers.

The fit arms hold it with hit tests: RC11's tray arm checks Reset, Edit and Refresh inside the window, and RC11's phone
arm checks each footer button in the sheet's first frame. The five new unit tests (`src/ui/kit/__tests__/Tray.test.tsx`)
cover what jsdom can see, the buttons and the landing, and none of the four facts above.

## Key Insight

**A sticky footer is a set of browser facts, and each needs a real browser and a hit test.** Before trusting one: find
which ancestor is its scroll container (a hidden overflow makes one; `clip` does not), give the document scroll padding
the footer's height so a keyboard reader's focus never lands under it, treat the footer's margin as the limit of how
high it rides, and put it on a layer above every layer a library can give the rows. Prove each with a hit test at the
footer's buttons, and probe the scroll padding both ways: a rect says where a box is, never what takes the press.

## Also Applies To

- [[124]]: `scrollIntoView` scrolls an `overflow: hidden` ancestor, the same scroll box seen from the other side. A
  hidden overflow is a scroll container whether or not anything draws a scrollbar.
- [[187]]: in a box that scrolls sideways, content can spill where no scroll reaches; the check there is a hit test too.
- The kit Drawer's footer, and any sticky header: the web-design-guidelines rule that a sticky header never covers the
  focused element is the same scroll padding, at the top.
- [[206]]'s 2026-12-10 extension (the same unit's Refresh landing) and [[071]]'s 2026-12-10 extension (its focus on the
  phone), both also seen only in a browser.
