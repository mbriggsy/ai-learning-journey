/**
 * What setup still needs (2026-12-19): the last step's whole list, under each step's title, and the short one under a step
 * he has worked on; with nothing missing, the last step's word that B9 has it all (`stepperView.ts` picks which). Each
 * name is a button that opens the drawer it is typed in, over the step he is on, so closing it brings him back to the
 * list. It is underlined, so colour is never its only cue; a name no drawer answers stays plain.
 */
import type { MissingItem } from '../../missingFactDoors'
import type { DrawerTarget } from '../profile/profileView'

export function StillNeeded({
  lead,
  groups,
  lines,
  onOpen,
}: {
  readonly lead: string
  readonly groups: readonly { readonly step: string; readonly title: string | null; readonly items: readonly MissingItem[] }[]
  readonly lines: readonly string[]
  readonly onOpen: (door: DrawerTarget) => void
}) {
  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 pt-6 wide:px-10">
      <div className="flex flex-col gap-3 rounded-card border border-stone-300 bg-stone-100 p-4" data-setup-missing="">
        <p className="text-body font-medium text-stone-900">{lead}</p>
        {/* Side by side where there is room: one tall column pushed Complete two screens down. */}
        {groups.length > 0 ? (
          <div className="flex flex-col gap-x-10 gap-y-4 wide:flex-row wide:flex-wrap">
            {groups.map((g) => (
              <div key={g.step} data-setup-missing-step={g.step}>
                {g.title !== null ? <h3 className="text-label font-semibold text-stone-900">{g.title}</h3> : null}
                <ul className="flex flex-col">
                  {g.items.map((m) => (
                    <li key={m.id}>
                      {m.door === null ? (
                        <span className="text-body text-stone-600">{m.name}</span>
                      ) : (
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          className="min-h-11 cursor-pointer py-1 text-left text-body text-blue-ink underline underline-offset-2 hover:decoration-2 wide:min-h-8"
                          data-fact-door={m.key}
                          onClick={() => onOpen(m.door!)}
                        >
                          {m.name}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
        {lines.map((l) => (
          <p key={l} className="text-label text-stone-600">
            {l}
          </p>
        ))}
      </div>
    </div>
  )
}
