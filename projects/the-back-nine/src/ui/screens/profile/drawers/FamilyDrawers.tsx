/**
 * src/ui/screens/profile/drawers/FamilyDrawers.tsx: Family's drawers (Act 6 · RC13a): a person (first name, birth year,
 * sex, still working or retired, and the age they stopped if retired) and the home state. The fields are the walk's
 * names, work and state steps' own, in their order and words; the writes are `familyFields.ts`'s, the frame's
 * `ProfileDrawer.tsx`. Every field the engine reads, and no other (D7).
 */
import { useState } from 'react'
import { isPricedState } from '@engine/constants/stateTax'
import { spendsFromFirstStop } from '@intake/laterStop'
import { stateTaxBelongsInW } from '@intake/workingYearQuote'
import { NAME_CEILING } from '@shared/nameBounds'
import type { RetirementState, Sex, WorkStatus } from '@shared/model'
import { DrawerFields, Select, TextInput, WholeInput } from '../../../kit'
import { copy } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { lateIn, runsOn, speaksToOne } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { stateLabel } from '../profileView'
import { birthYearMoves, buildPerson, buildState, jobMoves, ownNothing, ownPersonField, personFormFrom, stateFormFrom, type PersonField, type PersonForm, type StateForm } from './familyFields'
import { MONTH_ITEMS } from './loanFields'
import { openCheck, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { canMarkPassed } from './passedFields'
import { PassedSection } from './PassedSection'
import { ProfileDrawer } from './ProfileDrawer'
import { useSetupPeriod } from './setupPeriod'
import { useDrawerEdit } from './useDrawerBuffer'

const SEX_ITEMS = [
  { value: 'male', label: copy.sexMale },
  { value: 'female', label: copy.sexFemale },
] as const satisfies readonly { value: Sex; label: string }[]

const WORK_ITEMS = [
  { value: 'working', label: copy.workStatusWorking },
  { value: 'retired', label: copy.workStatusRetired },
] as const satisfies readonly { value: WorkStatus; label: string }[]

/** The kit's list can't be cleared, so its first choice is no month at all: a month he picked by mistake can go. */
const NO_MONTH = 'none'
const BIRTH_MONTH_ITEMS = [{ value: NO_MONTH, label: copy.birthMonthNone }, ...MONTH_ITEMS]

/** The priced roster and the honest "somewhere else" (the walk's picker's own arms, `questions.tsx`). */
const STATE_ITEMS: readonly { value: RetirementState; label: string }[] = (['NC', 'PA', 'FL', 'elsewhere'] as const).map((s) => ({ value: s, label: stateLabel(s) }))

export function PersonDrawer({ index, model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus, checkAtOpen, balancesYear }: DrawerBodyProps & { readonly index: 0 | 1 }) {
  const [seed] = useState<PersonForm>(() => personFormFrom(model.getSnapshot().draft, index))
  const [initial] = useState(() => (checkAtOpen === true ? openCheck(model.getSnapshot().draft, ownPersonField(index)) : undefined))
  const edit = useDrawerEdit<PersonForm, PersonField>(seed, open, initial)
  const { form, check, set } = edit
  const setup = useSetupPeriod()
  const opened = model.getSnapshot().draft
  // The birth year as typed, before its box commits (milestone 3's review, round 3): the box commits on blur, and a
  // pointer's press on Save blurs it in that same press, so a notice drawn from the committed year alone rendered under
  // the pressed button and closed with the drawer, never read. Drawn from the text as typed (once it is four digits),
  // the notice stands before the pointer reaches Save. Never written: Save reads the committed form, as before.
  const [typedBirthYear, setTypedBirthYear] = useState<number | undefined>(undefined)
  const noticeForm = typedBirthYear === undefined ? form : { ...form, birthYear: typedBirthYear }
  const title = tablePerson(model.getSnapshot().draft, index, 0, 0).label
  return (
    <ProfileDrawer
      open={open}
      title={title}
      icon={<ProfileIcon icon="person" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildPerson(d, index, seed, edit.read(), new Date().getFullYear(), setup === null ? 'profile' : balancesYear === undefined ? 'first-setup' : 'setup-again'), ownPersonField(index))
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
      note={readOnly ? [] : [...birthYearMoves(model.getSnapshot().draft, index, seed, noticeForm), ...jobMoves(model.getSnapshot().draft, index, seed, form)]}
    >
      <DrawerFields>
        {/* The name takes the row, so the birth year and month sit side by side. */}
        <div className="wide:col-span-2">
        <Fact stamp="person.name">
        <TextInput
          label={copy.nameLabel}
          value={form.name}
          maxLength={NAME_CEILING}
          autoComplete={index === 0 ? 'given-name' : 'off'}
          readOnly={readOnly}
          onCommit={(name) => set('name', { name })}
        />
        </Fact>
        </div>
        <Fact stamp="person.birthYear">
        <WholeInput
          label={copy.birthYearLabel}
          value={form.birthYear}
          invalidMessage={copy.profileInvalidYear}
          readOnly={readOnly}
          {...(check.fields.birthYear !== undefined ? { error: check.fields.birthYear } : {})}
          onEdit={(text) => setTypedBirthYear(/^\s*\d{4}\s*$/.test(text) ? Number(text.trim()) : undefined)}
          onCommit={(birthYear) => {
            setTypedBirthYear(undefined)
            set('birthYear', { birthYear })
          }}
        />
        </Fact>
        <div className="flex flex-col gap-1">
          <Fact stamp="person.birthMonth">
          <Select<string>
            label={copy.birthMonthLabel}
            items={BIRTH_MONTH_ITEMS}
            value={form.birthMonth === undefined ? NO_MONTH : String(form.birthMonth)}
            disabled={readOnly}
            onValueChange={(m) => set('birthMonth', { birthMonth: m === NO_MONTH ? undefined : Number(m) })}
          />
          </Fact>
          <p className="text-label text-stone-600">{copy.birthMonthHelp}</p>
        </div>
        <div className="flex flex-col gap-1">
          <Fact stamp="person.sex">
          <Select<Sex>
            label={copy.sexLegend}
            items={SEX_ITEMS}
            value={form.sex ?? null}
            placeholder={copy.profileChoose}
            disabled={readOnly}
            onValueChange={(sex) => set('sex', { sex })}
          />
          </Fact>
          {/* The lifespans are the living's: with one of them passed, only the one left has one. */}
          {lateIn(opened) === index ? null : <p className="text-label text-stone-600">{speaksToOne(opened) ? copy.sexHelpOne : copy.sexHelp}</p>}
        </div>
        <Fact stamp="person.workStatus">
        <Select<WorkStatus>
          label={copy.workStatusLegend}
          items={WORK_ITEMS}
          value={form.workStatus ?? null}
          placeholder={copy.profileChoose}
          disabled={readOnly}
          onValueChange={(workStatus) => set('workStatus', { workStatus })}
        />
        </Fact>
        {form.workStatus === 'retired' && model.getSnapshot().draft.people[index]?.paySteps !== undefined ? <p className="text-label text-stone-600">{copy.payStepsLostByStopping}</p> : null}
        {form.workStatus === 'retired' ? (
          <Fact stamp="person.retirementAge">
          <WholeInput
            label={copy.stopAgeLabel}
            description={copy.stopAgeHelp}
            value={form.retirementAge}
            invalidMessage={copy.profileInvalidAge}
            readOnly={readOnly}
            {...(check.fields.retirementAge !== undefined ? { error: check.fields.retirementAge } : {})}
            onCommit={(retirementAge) => set('retirementAge', { retirementAge })}
          />
          </Fact>
        ) : null}
      </DrawerFields>
      {/* First-run setup is for a couple: the line waits for the plan. */}
      {setup === null && canMarkPassed(opened, index) ? (
        <PassedSection
          draft={opened}
          index={index}
          form={form.passed}
          marked={seed.passed !== undefined}
          readOnly={readOnly}
          errors={check.fields}
          onChange={(field, passed) => set(field, { passed })}
        />
      ) : null}
    </ProfileDrawer>
  )
}

export function StateDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const [seed] = useState<StateForm>(() => stateFormFrom(model.getSnapshot().draft))
  const edit = useDrawerEdit<StateForm, 'state'>(seed, open)
  // The pay the run counts: with one of them passed, only the one left can work.
  const draft = runsOn(model.getSnapshot().draft)
  const state = edit.form.state
  const payTaxException =
    state !== undefined && isPricedState(state) && draft.people.some((p) => p.workStatus === 'working') && stateTaxBelongsInW({ ...draft, retirementState: state })
  return (
    <ProfileDrawer
      open={open}
      title={copy.profileHomeStateName}
      icon={<ProfileIcon icon="state" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildState(d, seed, edit.read()), ownNothing)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={edit.check.elsewhere}
    >
      <p className="text-body text-stone-900">{copy.stateResidenceLead}</p>
      <Fact stamp="retirementState">
      <Select<RetirementState>
        label={copy.profileStateLabel}
        items={STATE_ITEMS}
        // A recognised-but-unpriced state rides "somewhere else" until built, as the picker shows it (`stateLabel`).
        value={edit.form.state === undefined ? null : STATE_ITEMS.some((s) => s.value === edit.form.state) ? edit.form.state : 'elsewhere'}
        placeholder={copy.profileNotAnswered}
        disabled={readOnly}
        onValueChange={(state) => edit.set('state', { state })}
      />
      </Fact>
      {payTaxException ? (
        <p role="status" className="text-body text-stone-900" data-state-pay-tax="">
          {spendsFromFirstStop(draft) ? copy.statePayTaxExceptionFirst : copy.statePayTaxException}
        </p>
      ) : null}
      <p className="text-label text-stone-600">{copy.stateResidenceHelp}</p>
    </ProfileDrawer>
  )
}
