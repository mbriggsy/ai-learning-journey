/*
 * src/viz/charts/patterns.ts: the colour-blind second cue for filled marks (plan 6-rightcapital-ui-plan.md, 2.1
 * decision 6). In styled mode Highcharts' pattern-fill module sets no fill (it works through colour options, which
 * styled mode ignores), so the patterns are defined ONCE here as a `defs` option, built into each chart's SVG `<defs>`,
 * and referenced from `chartTheme.css` (`fill: url(#b9-hatch)`) on the series and on its legend symbol.
 *
 * Each pattern is a ground tile plus its ink; both are classed, never coloured here, so `chartTheme.css` paints them:
 * each KIND's ink from its own variable (`--b9-ink-hatch`, `--b9-ink-dots`, `--b9-ink-lines`, `--b9-ink-cross`, `--b9-ink-vlines`, `--b9-ink-zigzag`, `--b9-ink-checks`, falling
 * back to `--b9-pattern-ink`), which a chart sets on its container to the patterned series' own colour, so two patterned
 * series in one chart keep their colour difference (RC3); the ground from the chart surface. Highcharts' AST allows no `patternTransform`, so the diagonals are drawn as diagonal paths in the tile.
 * Kinds and uses (ref 3.2): `b9-hatch` (diagonal) the compared plan's bars and pre-tax, and on Odds by stop year the
 * essentials (or, beside a spending style's own curve, the plan without it); `b9-dots` Roth, and the essentials on Odds
 * by stop year beside a spending style's curve (U10); `b9-lines`
 * (horizontal) HSA; `b9-cross` a shortfall, the money-ran-out band and the stress test's Combined bar; `b9-vlines`
 * (vertical) other income beside Social Security (RC17); `b9-zigzag` the inherited IRA, wherever it is drawn (U13: never
 * `b9-hatch`, which pre-tax wears beside it; its rows climb and fall so they never read as a diagonal hatch, a cross or a
 * line); `b9-checks` (filled squares) long-term gains and qualified dividends on Calibration's income chart, taxable blue
 * beside Social Security's solid deep indigo; `b9-stripes` bonds (dark diagonals over the part's own fill, since the light green is too pale to be an ink on
 * white: its ground is `--b9-ground-stripes`, set by the chart).
 */
import type { ASTNode } from 'highcharts/highcharts.src'

/** The ids `chartTheme.css` references as `url(#…)`. */
export const PATTERN_IDS = {
  hatch: 'b9-hatch',
  dots: 'b9-dots',
  lines: 'b9-lines',
  cross: 'b9-cross',
  vlines: 'b9-vlines',
  zigzag: 'b9-zigzag',
  stripes: 'b9-stripes',
  checks: 'b9-checks',
} as const

export type PatternKind = keyof typeof PATTERN_IDS

/** The tile's side in SVG user units. */
const TILE = 8

const ground: ASTNode = {
  tagName: 'rect',
  attributes: { class: 'b9-pattern-ground', x: 0, y: 0, width: TILE, height: TILE },
}

const ink = (tagName: 'path' | 'circle', attributes: ASTNode['attributes']): ASTNode => ({
  tagName,
  attributes: { ...attributes, class: 'b9-pattern-ink' },
})

/** Rising diagonals that tile seamlessly (the main stroke plus the two corner stubs). */
const RISING = `M 0 ${TILE} L ${TILE} 0 M -2 2 L 2 -2 M ${TILE - 2} ${TILE + 2} L ${TILE + 2} ${TILE - 2}`
/** Falling diagonals, for the cross-hatch. */
const FALLING = `M 0 0 L ${TILE} ${TILE} M -2 ${TILE - 2} L 2 ${TILE + 2} M ${TILE - 2} -2 L ${TILE + 2} 2`
/** One row of steep zigzag per tile (the inherited IRA): peaks at x 1 and 5, valleys at 3 and 7, the row crossing each
 *  tile edge at mid-height on a straight run, so the next tile's row carries the same line on and no corner splits. */
const ZIGZAG = `M 0 ${TILE / 2} L 1 2 L 3 ${TILE - 2} L 5 2 L 7 ${TILE - 2} L ${TILE} ${TILE / 2}`

/** Two filled squares per tile, corner to corner: a checkerboard, half ink, so it never reads as a line, a dot or a solid. */
const CHECKS = `M 0 0 H ${TILE / 2} V ${TILE / 2} H 0 Z M ${TILE / 2} ${TILE / 2} H ${TILE} V ${TILE} H ${TILE / 2} Z`

function pattern(kind: PatternKind, inks: readonly ASTNode[]): ASTNode {
  return {
    tagName: 'pattern',
    attributes: {
      id: PATTERN_IDS[kind],
      class: `b9-pattern b9-pattern--${kind}`,
      patternUnits: 'userSpaceOnUse',
      width: TILE,
      height: TILE,
    },
    children: [ground, ...inks],
  }
}

/** The shared `defs` option: one entry per kind, keyed by its id. */
export const PATTERN_DEFS: Record<string, ASTNode> = {
  [PATTERN_IDS.hatch]: pattern('hatch', [ink('path', { d: RISING })]),
  [PATTERN_IDS.dots]: pattern('dots', [ink('circle', { cx: TILE / 2, cy: TILE / 2, r: 1.5 })]),
  [PATTERN_IDS.lines]: pattern('lines', [ink('path', { d: `M 0 ${TILE / 2} L ${TILE} ${TILE / 2}` })]),
  [PATTERN_IDS.cross]: pattern('cross', [ink('path', { d: `${RISING} ${FALLING}` })]),
  [PATTERN_IDS.vlines]: pattern('vlines', [ink('path', { d: `M ${TILE / 2} 0 L ${TILE / 2} ${TILE}` })]),
  [PATTERN_IDS.zigzag]: pattern('zigzag', [ink('path', { d: ZIGZAG })]),
  [PATTERN_IDS.stripes]: pattern('stripes', [ink('path', { d: RISING })]),
  [PATTERN_IDS.checks]: pattern('checks', [ink('path', { d: CHECKS })]),
}

/** The dots of a 14 px square legend key (`KEY_SIDE`), placed from the key's own corner as `Swatch.tsx` places them. The
 *  chart's tile is laid from the drawing's corner, so a key cut through its lower dots. A chart adds this to its `defs`. */
export const KEY_SIDE = 14
export const DOTS_KEY_ID = 'b9-dots-key'
export const DOTS_KEY_DEF: Record<string, ASTNode> = {
  [DOTS_KEY_ID]: {
    tagName: 'pattern',
    attributes: { id: DOTS_KEY_ID, class: 'b9-pattern b9-pattern--dots', patternUnits: 'objectBoundingBox', width: 1, height: 1 },
    children: [
      { tagName: 'rect', attributes: { class: 'b9-pattern-ground', x: 0, y: 0, width: KEY_SIDE, height: KEY_SIDE } },
      ...[KEY_SIDE / 3, (KEY_SIDE * 2) / 3].flatMap((cy) => [KEY_SIDE / 3, (KEY_SIDE * 2) / 3].map((cx) => ink('circle', { cx, cy, r: 1.5 }))),
    ],
  },
}
