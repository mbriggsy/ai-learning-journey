/**
 * src/ui/screens/MissingFactLines.tsx: the lines under a page's "no answer yet" lead (`missingFactDoors.ts` builds them):
 * "Still needed: …" and "Outside what this version can price: …". Where the tab can open a drawer, each still-needed
 * name is a button that opens the drawer that fact is typed in; a name with no drawer, the "N more" count and the whole
 * cannot-price line stay plain words. With no door at all (a read-only tab) the line is the plain paragraph it always was.
 *
 * Each name is a button (it opens a drawer over the page, never a navigation), underlined so colour is never its only
 * cue, at least 24 px tall (WCAG 2.5.8), and it says a dialog opens (`aria-haspopup`, as a Profile card's does). The
 * focus ring is the root's (`theme.css`). The line's words in the page are the plain line's, spaces and separators
 * included, so a reader of either form reads the same sentence. A long name wraps inside its own button; nothing is cut.
 *
 * THE DOT AFTER A NAME RIDES INSIDE THAT NAME'S BUTTON, right after its last word (the review's finding 1). A button is
 * one box however its words wrap, so a dot set after the box sat beside the FIRST line of a wrapped name on the phone
 * ("Benchmark Silver plan, monthly (whole ·" over "household)"), and one fact read as two. Inside the box the dot flows
 * with the words: it and the name share one no-wrap run (the name itself still wraps), so it never starts a line. It is
 * plain grey with no underline (the underline is the name's own span), and hidden from the button's spoken name. The
 * space after the dot, outside the button, is where the line breaks.
 *
 * Keyed by its NAME: the drawer hands focus back to the button that opened it, and once that fact is given the name
 * leaves the line, the button with it, and focus goes to the page's heading (the drawer host's rule). A name two people
 * owe stays for the second, on the same button, and its spoken name says whose (`label`).
 *
 * `MissingFactsWords` is a page's whole "no answer yet" frame where the page has nothing else to show (Health Care,
 * Stress Test, Social Security, Tax → Calibration): the lead, then the lines. Left-set, as Probability's is: the line
 * holds buttons that wrap, and a centred wrap puts each row's first name somewhere new.
 */
import { Fragment, type ReactNode } from 'react'
import { FACT_NAME_SEPARATOR, type MissingFactsView } from '../missingFactDoors'
import type { DrawerTarget } from './profile/profileView'

const LINE = 'text-label text-stone-600'
/** The separator in two parts: what stays with the name before it (" ·"), and the space the line may break at. */
const DOT = FACT_NAME_SEPARATOR.trimEnd()
const GAP = FACT_NAME_SEPARATOR.slice(DOT.length)

export function MissingFactLines({ view, onOpen }: { readonly view: MissingFactsView; readonly onOpen: (door: DrawerTarget) => void }) {
  const { doors } = view
  return (
    <>
      {doors !== undefined ? (
        <p className={LINE} data-still-needed="doors">
          {`${doors.lead} `}
          {doors.names.map((n, i) => {
            const another = i < doors.names.length - 1 || doors.more !== undefined
            // The name, then its dot in the same no-wrap run: the name's own words wrap, the dot never starts a line.
            const run = (name: ReactNode) => (
              <span className="whitespace-nowrap">
                {name}
                {another ? <span aria-hidden={n.door !== null ? 'true' : undefined}>{DOT}</span> : null}
              </span>
            )
            return (
              <Fragment key={n.name}>
                {n.door === null ? (
                  run(<span className="whitespace-normal">{n.name}</span>)
                ) : (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    {...(n.label !== undefined ? { 'aria-label': n.label } : {})}
                    className="group inline-block min-h-6 max-w-full cursor-pointer text-left text-label"
                    data-fact-door={n.key}
                    onClick={() => onOpen(n.door!)}
                  >
                    {run(<span className="whitespace-normal text-blue-ink underline underline-offset-2 group-hover:decoration-2">{n.name}</span>)}
                  </button>
                )}
                {another ? GAP : null}
              </Fragment>
            )
          })}
          {doors.more ?? null}
        </p>
      ) : view.stillNeeded !== null ? (
        <p className={LINE} data-still-needed="plain">
          {view.stillNeeded}
        </p>
      ) : null}
      {view.cannotPrice !== null ? <p className={LINE}>{view.cannotPrice}</p> : null}
    </>
  )
}

/** A page's words while a fact is owed: the lead over the lines. The page passes its own hook on the wrapper. */
export function MissingFactsWords({ view, onOpen, ...hook }: { readonly view: MissingFactsView; readonly onOpen: (door: DrawerTarget) => void } & Record<`data-${string}`, string>) {
  return (
    <div className="flex flex-col gap-2 py-12" {...hook}>
      <p className="text-body font-semibold text-stone-900">{view.lead}</p>
      <MissingFactLines view={view} onOpen={onOpen} />
    </div>
  )
}
