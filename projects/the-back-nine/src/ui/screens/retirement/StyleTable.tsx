/** src/ui/screens/retirement/StyleTable.tsx: draws `styleTableView.ts`'s table, and decides nothing. `hook`: whose page it is on. */
import { cn } from '../../kit/cn'
import type { StyleTableView } from './styleTableView'

/** Each row's count with the plan's spending style, without it, and what the style takes off spending there: always open, so no
 *  count with a style stands without its cost. A table at his window; on the phone a block a row, each figure named. */
export function StyleTable({ table, wide, hook }: { readonly table: StyleTableView; readonly wide: boolean; readonly hook: 'stress' | 'claims' | 'winner' }) {
  const at = (part: 'table' | 'table-note') => ({ [`data-${hook}-${part}`]: '' })
  const row = (id: string) => ({ [`data-${hook}-row`]: id })
  const { heads } = table
  const notes = table.notes.map((l) => (
    <p key={l} className="text-label text-stone-600" {...at('table-note')}>
      {l}
    </p>
  ))
  if (!wide) {
    return (
      <section aria-label={table.label} className="mb-3 flex flex-col gap-2" {...at('table')}>
        {table.rows.map((r) => (
          <div key={r.id} className="border-b border-stone-300 pb-2 text-label text-stone-900 tabular-nums" {...row(r.id)}>
            <h3 className="font-semibold">
              {r.name} <span className="font-regular text-stone-600">{r.detail}</span>
            </h3>
            <dl className="flex flex-wrap gap-x-4">
              <div>
                <dt className="inline text-stone-600">{heads.with}</dt> <dd className="inline font-semibold">{r.with}</dd>
              </div>
              <div>
                <dt className="inline text-stone-600">{heads.without}</dt> <dd className="inline font-semibold">{r.without}</dd>
              </div>
              {r.cost !== '' ? (
                <div className="w-full">
                  <dt className="inline text-stone-600">{`${heads.cost}:`}</dt> <dd className="inline">{r.cost}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        ))}
        {notes}
      </section>
    )
  }
  const cell = 'border-b border-stone-300 px-2 py-1 text-left align-top'
  return (
    <div className="mt-2 flex flex-col gap-1" {...at('table')}>
      <table aria-label={table.label} className="w-full border-collapse text-label text-stone-900 tabular-nums">
        <thead>
          <tr>
            {[heads.row, heads.with, heads.without, heads.cost].map((h) => (
              <th key={h} scope="col" className={cn(cell, 'font-semibold whitespace-nowrap')}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r) => (
            <tr key={r.id} {...row(r.id)}>
              <th scope="row" className={cn(cell, 'font-regular whitespace-nowrap')}>
                {r.name} <span className="text-stone-600">{r.detail}</span>
              </th>
              <td className={cn(cell, 'whitespace-nowrap')}>{r.with}</td>
              <td className={cn(cell, 'whitespace-nowrap')}>{r.without}</td>
              <td className={cell}>{r.cost}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {notes}
    </div>
  )
}
