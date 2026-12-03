/**
 * src/ui/screens/YieldEstimateLines.tsx: the yield's source lines under a readout (the yearly yield build's KTD11; the U6
 * fix round's M10): one line per entered brokerage account with dollars, on the estimate ("Add them") or on its saved
 * forms ("Change them"), each followed by its link where the tab can open a drawer, which opens that account's drawer at
 * its 1099 form (`yieldEstimateFlag.ts` builds them; a link never comes without its door, and a read-only tab's lines
 * carry none). The link is a button (it opens a drawer over the page, never a navigation), underlined so colour is never
 * its only cue. An estimate line carries `data-yield-estimate`, a typed one `data-yield-typed`.
 */
import type { YieldEstimateFlag } from '../yieldEstimateFlag'
import type { DrawerTarget } from './profile/profileView'

export function YieldEstimateLines({ flags, onOpen }: { readonly flags: readonly YieldEstimateFlag[]; readonly onOpen: (door: DrawerTarget) => void }) {
  return (
    <>
      {flags.map((f, i) => {
        const typed = f.source === 'typed'
        return (
          <p key={`${i}-${f.line}`} className="text-label text-stone-600" {...(typed ? { 'data-yield-typed': '' } : { 'data-yield-estimate': '' })}>
            {f.add === undefined ? (
              f.line
            ) : (
              <>
                {`${f.line} `}
                <button
                  type="button"
                  className="cursor-pointer text-label text-blue-ink underline underline-offset-2"
                  {...(typed ? { 'data-yield-typed-change': f.add.door.index } : { 'data-yield-estimate-add': f.add.door.index })}
                  onClick={() => onOpen(f.add!.door)}
                >
                  {f.add.link}
                </button>
              </>
            )}
          </p>
        )
      })}
    </>
  )
}
