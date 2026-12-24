/**
 * src/ui/screens/profile/drawers/HeirsDrawer.tsx: who gets what is left when the last of them passes, opened from Family's "Your
 * heirs" card and from Estate → Flowchart. One row an heir: a name (blank shows "Heir 1") and a share. Shares start equal, with
 * every box blank. No run reads the list, so a Save asks for none.
 */
import { useEffect, useRef, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { ALL_SHARES } from '@shared/heirs'
import { ACCOUNT_NAME_CEILING } from '@shared/nameBounds'
import { idsInUse } from '@shared/stableIds'
import { Button, PercentInput, TextInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { speaksToOne } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { idMinter } from './CopyLines'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { buildHeirs, heirName, heirsFormFrom, percentWords, typedSum, type HeirRow, type HeirsField, type HeirsForm } from './heirsFields'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

/** No rule in `validateDraft` reads the heirs. */
const NO_RULE_FIELD = () => null

export function HeirsDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const [opened] = useState(() => model.getSnapshot().draft)
  const [seed] = useState<HeirsForm>(() => heirsFormFrom(opened))
  const [mint] = useState(() => idMinter(idsInUse(opened)))
  const edit = useDrawerEdit<HeirsForm, HeirsField>(seed, open)
  const { form, check, set, read } = edit
  const { rows } = form
  const list = useRef<HTMLDivElement>(null)
  const add = useRef<HTMLButtonElement>(null)
  // Where focus goes once the list has drawn: a new row's name, the Add button after a Delete, and the first share after
  // "Make them equal" (that button goes with the shares it clears).
  const focusNext = useRef<'new-row' | 'add' | 'first-share' | null>(null)
  useEffect(() => {
    const to = focusNext.current
    focusNext.current = null
    if (to === 'add') add.current?.focus()
    const groups = list.current?.querySelectorAll('[data-heir-row]')
    if (to === 'new-row') groups?.[groups.length - 1]?.querySelector('input')?.focus()
    if (to === 'first-share') groups?.[0]?.querySelectorAll('input')[1]?.focus()
  }, [rows])
  // The latest rows, never the rendered ones: a blur's commit and a press land in one event.
  const setRows = (change: (was: readonly HeirRow[]) => readonly HeirRow[]) => set('shares', { rows: change(read().rows) })
  const patch = (id: string, p: Partial<HeirRow>) => setRows((was) => was.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const sum = typedSum(rows)
  const error = check.fields.shares
  return (
    <ProfileDrawer
      open={open}
      title={copy.heirsTitle}
      icon={<ProfileIcon icon="heirs" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildHeirs(d, read()), NO_RULE_FIELD)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <p className="text-body text-stone-900">{speaksToOne(opened) ? copy.heirsIntroOne : copy.heirsIntro}</p>
      {rows.length > 0 && !readOnly ? <p className="text-body text-stone-900">{copy.heirsShareHelp}</p> : null}
      <Fact stamp="heirs">
        <div className="flex flex-col gap-5" data-heirs-list="">
          {rows.length === 0 ? null : (
            <div ref={list} className="flex flex-col gap-5">
              {rows.map((r, i) => (
                <fieldset key={r.id} data-heir-row="">
                  <legend className="sr-only">{heirName(r, i)}</legend>
                  <div className="grid grid-cols-[minmax(0,1fr)_6.5rem_auto] items-start gap-3">
                    <TextInput
                      label={slots.heirNumbered(i + 1)}
                      value={r.name}
                      maxLength={ACCOUNT_NAME_CEILING}
                      autoComplete="off"
                      readOnly={readOnly}
                      onCommit={(name) => {
                        if (name !== r.name) patch(r.id, { name })
                      }}
                    />
                    <PercentInput
                      label={copy.heirShareLabel}
                      value={r.share}
                      invalidMessage={copy.heirShareInvalid}
                      readOnly={readOnly}
                      onCommit={(share) => {
                        if (share !== r.share) patch(r.id, { share })
                      }}
                    />
                    {readOnly ? null : (
                      <Button
                        type="button"
                        variant="quiet"
                        className="mt-7"
                        aria-label={slots.heirDelete(heirName(r, i))}
                        onClick={() => {
                          focusNext.current = 'add'
                          setRows((was) => was.filter((x) => x.id !== r.id))
                        }}
                      >
                        {copy.holdingRemove}
                      </Button>
                    )}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
          {rows.length === 0 || error !== undefined ? null : (
            <p role="status" className="text-body text-stone-900 tabular-nums" data-heirs-sum="">
              {sum === null ? (rows.length === 1 ? copy.heirsOne : copy.heirsEqual) : slots.heirsSum(percentWords(sum), sum === ALL_SHARES && rows.every((r) => r.share !== undefined))}
            </p>
          )}
          {error !== undefined ? (
            // `data-budget-refused`: the drawer frame scrolls a refused Save to it (`ProfileDrawer.tsx`'s `revealRefusal`).
            <p role="alert" className="flex items-start gap-1.5 text-body font-semibold text-stone-900" data-budget-refused="">
              <CircleAlert size={18} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </p>
          ) : null}
          {readOnly ? null : (
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                ref={add}
                variant="secondary"
                size="sm"
                onClick={() => {
                  focusNext.current = 'new-row'
                  setRows((was) => [...was, { id: mint(), name: undefined, share: undefined }])
                }}
              >
                {rows.length === 0 ? copy.heirAddFirst : copy.heirAdd}
              </Button>
              {sum === null ? null : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    focusNext.current = 'first-share'
                    setRows((was) => was.map((r) => ({ ...r, share: undefined })))
                  }}
                >
                  {copy.heirsMakeEqual}
                </Button>
              )}
            </div>
          )}
        </div>
      </Fact>
      <p className="text-label text-stone-600">{copy.heirsNoRun}</p>
      <p className="text-label text-stone-600">{copy.estateOwnForms}</p>
    </ProfileDrawer>
  )
}
