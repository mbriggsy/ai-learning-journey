/**
 * src/ui/screens/tax/Form1040.tsx: Tax → Tax Estimate → Details (tax by year; ref §2.18): any plan year on the lines of
 * Form 1040, drawn as the form is (its lockup, its pale ground, bold line numbers, white cells for figures, grey for a
 * line left blank). Draws what `form1040View.ts` returns. The form runs down the page: the year slider, the form's head
 * and its first lines are in the first frame.
 */
import { LoadingVeil } from '../../kit'
import { copy, slots } from '../../copy'
import { YearScrubber } from '../retirement/Maps'
import type { DrawerTarget } from '../profile/profileView'
import { YieldEstimateLines } from '../YieldEstimateLines'
import type { YieldEstimateFlag } from '../../yieldEstimateFlag'
import type { Form1040View, FormLine } from './form1040View'

function Row({ row }: { readonly row: FormLine }) {
  const total = row.role === 'total'
  const part = row.role === 'part'
  return (
    <tr className="border-b border-stone-300 text-body text-stone-900" data-form-line={row.line} data-form-blank={row.amount === null ? '' : undefined}>
      <td className="w-16 py-1.5 pr-2 pl-3 align-top font-semibold wide:w-20 wide:pl-5">{row.line}</td>
      <th scope="row" className={`py-1.5 pr-3 text-left align-top ${total ? 'font-semibold' : 'font-regular'} ${part ? 'pl-4 text-stone-600' : ''}`}>
        {row.label}
        {row.why !== undefined ? <span className="block text-label font-regular text-stone-600">{row.why}</span> : null}
      </th>
      <td className={`w-28 px-3 py-1.5 text-right align-top wide:w-44 wide:px-5 ${row.amount === null ? 'bg-stone-250' : 'bg-bg'} ${total ? 'font-semibold' : ''} ${part ? 'text-stone-600' : ''}`}>
        {row.amount ?? <span className="sr-only">{copy.form1040Blank}</span>}
      </td>
    </tr>
  )
}

export function Form1040Panel({
  view,
  onYear,
  estimate,
  onOpenDoor,
}: {
  readonly view: Form1040View
  readonly onYear: (year: number) => void
  readonly estimate: readonly YieldEstimateFlag[]
  readonly onOpenDoor: (door: DrawerTarget) => void
}) {
  if (view.kind !== 'form') {
    return (
      <p className="py-12 text-center text-body text-stone-900" data-tax-estimate-words="">
        {view.words}
      </p>
    )
  }
  return (
    <div className="flex w-full flex-col gap-6" data-form-1040={view.year}>
      <YearScrubber
        scrubber={view.scrubber}
        heading={view.heading}
        keyLine={null}
        onYear={(t) => {
          const at = view.scrubber.years.find((y) => y.t === t)
          if (at !== undefined) onYear(at.year)
        }}
      />
      <LoadingVeil loading={view.updating} label={copy.calibrationWaiting}>
        <section aria-labelledby="form-1040-title" className="border-2 border-stone-900 bg-mint">
          <header className="flex items-center gap-4 border-b-2 border-stone-900 px-3 py-3 wide:px-5">
            <p aria-hidden="true" className="border-r-2 border-stone-900 pr-4 text-page-title font-semibold text-stone-900">
              {copy.form1040Number}
            </p>
            <div className="min-w-0 flex-1">
              <h2 id="form-1040-title" className="text-body font-semibold text-stone-900">
                {slots.form1040Title(view.year)}
              </h2>
              <p className="text-label text-stone-600">
                {view.filing} {copy.form1040NotAReturn}
              </p>
            </div>
          </header>
          <table aria-labelledby="form-1040-title" className="w-full border-collapse tabular-nums" data-ready-table="">
            <thead className="sr-only">
              <tr>
                <th scope="col">{copy.form1040ColLine}</th>
                <th scope="col">{copy.form1040ColWhat}</th>
                <th scope="col">{copy.taxEstimateColAmount}</th>
              </tr>
            </thead>
            {view.sections.map((s) => (
              <tbody key={s.id} data-form-section={s.id}>
                {s.title !== null ? (
                  <tr className="border-y border-stone-900 bg-stone-900">
                    <th scope="rowgroup" colSpan={3} className="px-3 py-1.5 text-left text-label font-semibold text-bg wide:px-5">
                      {s.title}
                    </th>
                  </tr>
                ) : null}
                {s.lines.map((l) => (
                  <Row key={`${l.line}-${l.label}`} row={l} />
                ))}
              </tbody>
            ))}
          </table>
        </section>
      </LoadingVeil>
      <div className="flex flex-col gap-1.5">
        {view.notes.map((n) => (
          <p key={n} className="text-label text-stone-600" data-tax-note="">
            {n}
          </p>
        ))}
      </div>
      {estimate.length > 0 ? <YieldEstimateLines flags={estimate} onOpen={onOpenDoor} /> : null}
    </div>
  )
}
