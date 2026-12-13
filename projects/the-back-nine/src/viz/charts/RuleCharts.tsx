/*
 * src/viz/charts/RuleCharts.tsx: Retirement Details' spending-rule charts through the one `Chart` (map gap 9's U8): the
 * rule's yearly check (`yearBarsOptions`' `rule` extras) and the living spending (`ruleSpendOptions`).
 *
 * KEYED ON ITS SCALE, never on its data (insight 169, and the ruling's item 6): the key is the axis (ticks, the year
 * range, the ran-out year), the height and the legend's names, so a new scale builds a fresh chart whose axis is the one
 * its options state, while a change of future on the same scale (each side's tops are fixed across both futures, and
 * the lines' data is both futures' together) updates the live chart in place: the bars and the area morph (the shared
 * 250 ms default; none under reduced motion), the marks are placed at once (the register's *On the Guardrails pair, the
 * cut, raise and skipped-raise marks jump to place…*) and the lines hold still.
 */
import { useRef } from 'react'
import type { Options } from 'highcharts/highcharts.src'
import { Chart } from './Chart'
import { yearBarsOptions, type YearBarsInput } from './incomeSourcesOptions'
import { RULE_CLASSES, ruleSpendOptions, type RuleSpendInput } from './ruleChartsOptions'

export function RuleCheckChart(props: YearBarsInput & { readonly chartId: string }) {
  const { chartId, ...input } = props
  const key = JSON.stringify([input.ticks, input.rule?.years, input.ranOut, input.height, input.axisTitle, input.axisOffset, input.rule?.lines.map((l) => l.name), input.rule?.marks.map((m) => m.name)])
  const json = JSON.stringify([input.sources, input.rule, input.words])
  // Rebuilt on the picture's data (the words and figures change with the future); the chart itself is keyed on the scale.
  const held = useRef<{ readonly at: string; readonly options: Options } | null>(null)
  if (held.current === null || held.current.at !== `${key}|${json}`) held.current = { at: `${key}|${json}`, options: yearBarsOptions(input) }
  const options = held.current.options
  return <Chart key={key} options={options} chartId={chartId} className={`b9-years ${RULE_CLASSES.check}`} />
}

export function RuleSpendChart(props: RuleSpendInput & { readonly chartId: string }) {
  const { chartId, ...input } = props
  const key = JSON.stringify([input.ticks, input.years, input.ranOut, input.height, input.axisTitle, input.axisOffset, input.taken.name, input.lines.map((l) => l.name), input.marks.map((m) => m.name)])
  const json = JSON.stringify([input.taken, input.lines, input.marks, input.words])
  const held = useRef<{ readonly at: string; readonly options: Options } | null>(null)
  if (held.current === null || held.current.at !== `${key}|${json}`) held.current = { at: `${key}|${json}`, options: ruleSpendOptions(input) }
  const options = held.current.options
  return <Chart key={key} options={options} chartId={chartId} className={`b9-years ${RULE_CLASSES.spend}`} />
}
