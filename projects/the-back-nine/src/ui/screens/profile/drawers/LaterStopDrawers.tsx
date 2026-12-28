/**
 * src/ui/screens/profile/drawers/LaterStopDrawers.tsx: Income's "If one of you works longer" and Goals' "Retirement
 * accounts before 59½" (the separate-stops build's U4). Each opens on what the plan does today: they stop in the same year,
 * and the accounts can be used. The pure half is `laterStopFields.ts`.
 */
import { useId, useState } from 'react'
import { hasOtherCover, KIND_TO_BUCKET } from '@intake/intakeMap'
import { annualOf, periodWords, rereadOrBlank, shownIn } from '@intake/entryPeriod'
import { firstStopSpendingWords, retirementOpensIn } from '@intake/laterStop'
import type { SpendingStart } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { ChoiceGroup, DrawerFields, MoneyInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { lateIn, runsOn, speaksToOne } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { firstToStop } from '../profileView'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { buildHold, buildLaterStop, holdFormFrom, laterStopFormFrom, type HoldField, type HoldForm, type LaterStopField, type LaterStopForm } from './laterStopFields'
import { PeriodChoice } from './PeriodChoice'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const ownNothing = (): null => null

const JOB_ITEMS = [
  { value: 'same', label: copy.laterStopJobSame },
  { value: 'smaller', label: copy.laterStopJobSmaller },
] as const satisfies readonly { value: 'same' | 'smaller'; label: string }[]

const COVER_ITEMS = [
  { value: 'yes', label: copy.laterStopCoversYes },
  { value: 'no', label: copy.laterStopCoversNo },
] as const satisfies readonly { value: 'yes' | 'no'; label: string }[]

const SPEND_ITEMS = [
  { value: 'first-stop', label: copy.laterStopSpendFirst },
  { value: 'second-stop', label: copy.laterStopSpendSecond },
] as const satisfies readonly { value: SpendingStart; label: string }[]

const HOLD_ITEMS = [
  { value: 'held', label: copy.retirementHoldYes },
  { value: 'open', label: copy.retirementHoldNo },
] as const satisfies readonly { value: 'held' | 'open'; label: string }[]

export function LaterStopDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const draft = model.getSnapshot().draft
  const [seed] = useState<LaterStopForm>(() => laterStopFormFrom(draft))
  const edit = useDrawerEdit<LaterStopForm, LaterStopField>(seed, open)
  const { form, check, set } = edit
  const payHelpId = useId()
  const whoItems = [
    { value: 'nobody', label: copy.laterStopNobody },
    { value: '0', label: tablePerson(draft, 0, 0, 0).label },
    { value: '1', label: tablePerson(draft, 1, 0, 0).label },
  ] as const satisfies readonly { value: 'nobody' | '0' | '1'; label: string }[]
  const first = form.who === undefined || form.who === 'nobody' ? copy.laterStopFirst : firstToStop(draft, form.who)
  return (
    <ProfileDrawer
      open={open}
      title={copy.laterStopName}
      icon={<ProfileIcon icon="salary" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildLaterStop(d, seed, edit.read()), ownNothing)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <Fact stamp="laterStop">
        <Fact stamp="stopTogether">
          <ChoiceGroup<'nobody' | '0' | '1'>
            legend={copy.laterStopWhoLegend}
            name="later-stop-who"
            vertical
            items={whoItems}
            value={form.who === undefined ? null : form.who === 'nobody' ? 'nobody' : form.who === 0 ? '0' : '1'}
            disabled={readOnly}
            onValueChange={(v) => set('who', { who: v === 'nobody' ? 'nobody' : v === '0' ? 0 : 1 })}
          />
        </Fact>
        {form.who === undefined || form.who === 'nobody' ? null : (
          <>
            <DrawerFields>
              <WholeInput
                label={copy.laterStopYearsLabel}
                description={slots.laterStopYearsHelp(first)}
                value={form.years}
                invalidMessage={copy.profileInvalidYearOffset}
                readOnly={readOnly}
                {...(check.fields.years !== undefined ? { error: check.fields.years } : {})}
                onCommit={(years) => set('years', { years })}
              />
            </DrawerFields>
            <ChoiceGroup<'same' | 'smaller'>
              legend={copy.laterStopJobLegend}
              name="later-stop-job"
              vertical
              items={JOB_ITEMS}
              value={form.job ?? null}
              disabled={readOnly}
              {...(check.fields.job !== undefined ? { error: check.fields.job } : {})}
              onValueChange={(v) => set('job', { job: v })}
            />
            {form.job === 'smaller' ? (
              <>
                <DrawerFields>
                  <PeriodChoice
                    name="later-stop-pay-period"
                    value={form.payPeriod}
                    readOnly={readOnly}
                    onPeriod={(payPeriod) => {
                      const now = edit.read()
                      if (payPeriod !== now.payPeriod) set('pay', { payPeriod, pay: rereadOrBlank(now.pay, now.payPeriod, payPeriod) })
                    }}
                  />
                  <MoneyInput
                    label={form.payPeriod === 'month' ? copy.laterStopPayLabelMonth : copy.laterStopPayLabel}
                    description={periodWords(form.pay, form.payPeriod)}
                    describedByIds={payHelpId}
                    value={form.pay === undefined ? undefined : shownIn(form.pay, form.payPeriod)}
                    invalidMessage={copy.profileInvalidMoney}
                    readOnly={readOnly}
                    {...(check.fields.pay !== undefined ? { error: check.fields.pay } : {})}
                    onCommit={(v) => set('pay', { pay: v === undefined ? undefined : annualOf(v, edit.read().payPeriod) })}
                  />
                </DrawerFields>
                <p id={payHelpId} className="text-label text-stone-600">
                  {copy.laterStopPayHelp}
                </p>
                {form.payPeriod === 'month' ? <p className="text-label text-stone-600">{copy.accountDepositPaychecks}</p> : null}
              </>
            ) : null}
            <ChoiceGroup<'yes' | 'no'>
              legend={copy.laterStopCoversLegend}
              name="later-stop-covers"
              vertical
              items={COVER_ITEMS}
              value={form.covers === undefined ? null : form.covers ? 'yes' : 'no'}
              disabled={readOnly}
              {...(check.fields.covers !== undefined ? { error: check.fields.covers } : {})}
              onValueChange={(v) => set('covers', { covers: v === 'yes' })}
            />
            {form.covers === false ? <p className="text-label text-stone-600">{slots.laterStopCoversNoNote(first, form.spending === 'first-stop', hasOtherCover(draft))}</p> : null}
            <ChoiceGroup<SpendingStart>
              legend={copy.laterStopSpendLegend}
              name="later-stop-spending"
              vertical
              items={SPEND_ITEMS}
              value={form.spending ?? null}
              disabled={readOnly}
              onValueChange={(v) => set('spending', { spending: v })}
            />
            {form.spending === 'second-stop' ? null : (
              <p className="text-label text-stone-600">{form.spending === undefined ? copy.laterStopSpendBlank : firstStopSpendingWords(draft, form.covers)}</p>
            )}
          </>
        )}
      </Fact>
    </ProfileDrawer>
  )
}

/** What "No: leave them alone" means for this household: when each account opens, what pays until then and what stays open.
 *  The Roth line only where there is Roth money, or a planned conversion that makes some. */
function holdShutLines(draft: ScenarioDraft): readonly string[] {
  if (speaksToOne(draft)) return holdShutLinesForOne(draft)
  const opens = ([0, 1] as const).flatMap((i) => {
    const year = retirementOpensIn(draft, i)
    return year === undefined ? [] : [{ name: tablePerson(draft, i, 0, 0).label, year }]
  })
  const roth = draft.rothConversion !== undefined || draft.enteredAccounts.some((a) => KIND_TO_BUCKET[a.kind] === 'roth')
  return [
    opens.length === 0 ? copy.retirementHoldShutHelp : `${copy.retirementHoldShutHelp} ${slots.retirementHoldOpensIn(opens)}`,
    copy.retirementHoldShutBills,
    ...(roth ? [copy.retirementHoldShutRoth] : []),
    copy.retirementHoldShutStillOpen,
    copy.retirementHoldShutAfterDeath,
  ]
}

/** For the one left: the late one's accounts are theirs in the run, so every account opens in the year they turn 60. */
function holdShutLinesForOne(typed: ScenarioDraft): readonly string[] {
  const draft = runsOn(typed)
  const opens = retirementOpensIn(draft, 0)
  if (opens === undefined && draft.people[0]?.currentAge !== undefined) return [copy.retirementHoldOpenNowOne]
  const held = (a: ScenarioDraft['enteredAccounts'][number]): boolean => KIND_TO_BUCKET[a.kind] === 'pretax' || KIND_TO_BUCKET[a.kind] === 'roth'
  const late = lateIn(typed)
  const heldOf = late !== null && typed.enteredAccounts.some((a) => a.ownerIndex === late && held(a)) ? tablePerson(typed, late, 0, 0).possessive : null
  const roth = draft.rothConversion !== undefined || draft.enteredAccounts.some((a) => KIND_TO_BUCKET[a.kind] === 'roth')
  return [
    slots.retirementHoldShutHelpOne(opens),
    copy.retirementHoldShutBills,
    ...(roth ? [copy.retirementHoldShutRothOne] : []),
    copy.retirementHoldShutStillOpen,
    ...(heldOf !== null ? [slots.retirementHoldLateOne(heldOf)] : []),
  ]
}

export function RetirementHoldDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const draft = model.getSnapshot().draft
  const [seed] = useState<HoldForm>(() => holdFormFrom(draft))
  const edit = useDrawerEdit<HoldForm, HoldField>(seed, open)
  const helpId = useId()
  const help = edit.form.held ? holdShutLines(draft) : [copy.retirementHoldOpenHelp]
  return (
    <ProfileDrawer
      open={open}
      title={copy.retirementHoldName}
      icon={<ProfileIcon icon="retirement" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildHold(d, seed, edit.read()), ownNothing)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={edit.check.elsewhere}
    >
      <Fact stamp="retirementAccountsHeld">
        <ChoiceGroup<'held' | 'open'>
          legend={copy.retirementHoldLegend}
          name="retirement-hold"
          vertical
          items={HOLD_ITEMS}
          value={edit.form.held ? 'held' : 'open'}
          describedByIds={helpId}
          disabled={readOnly}
          onValueChange={(v) => edit.set('held', { held: v === 'held' })}
        />
      </Fact>
      <div id={helpId} className="flex flex-col gap-2 text-label text-stone-600" data-retirement-hold-help="">
        {help.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </ProfileDrawer>
  )
}
