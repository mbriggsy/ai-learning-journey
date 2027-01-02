/**
 * src/ui/screens/profile/drawers/IncomeDrawers.tsx: Income's person drawers (Act 6 · RC13a): a working person's Salary
 * (pay, by the month or the year, and the changes to it from later years), each person's Social Security (the statement's monthly figure at
 * full retirement age and the year it starts, with the walk's own help: full retirement age echoed, the claim window, the
 * spousal note), and a working person's investment income while working. Fields, words and writes are the walk's
 * (`incomeFields.ts`).
 */
import { useId, useMemo, useState } from 'react'
import { fraMonthsForBirthYear } from '@engine/constants/socialSecurity'
import { annualOf, periodWords, rereadOrBlank, shownIn } from '@intake/entryPeriod'
import { formatMoney } from '@intake/moneyFormat'
import { SS_CLAIM_MAX, SS_CLAIM_MIN } from '@intake/sanity'
import { ChoiceGroup, DrawerFields, MoneyInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { lateIn, speaksToOne, spoken } from '../forOne'
import { changeNeverHappens, laterJobPayNote } from '../stopWords'
import { ProfileIcon } from '../profileIcons'
import {
  asksStartAge,
  buildSalary,
  buildSocialSecurity,
  buildWorkInvest,
  lateWorkInvest,
  ownSocialSecurityField,
  salaryFormFrom,
  socialSecurityFormFrom,
  workInvestFormFrom,
  type SalaryField,
  type SalaryForm,
  type SocialSecurityField,
  type SocialSecurityForm,
  type WorkInvestField,
  type WorkInvestForm,
  type WorkInvestPick,
} from './incomeFields'
import { payStepErrors, payStepNotes, payStepsReread } from './payStepFields'
import { PayStepsFields, PayStepsNotes } from './PayStepsFields'
import { openCheck, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { useSetupPeriod } from './setupPeriod'
import { OutLink } from '../../../kit/OutLink'
import { EXTERNAL_LINKS } from '@intake/links'
import { PeriodChoice } from './PeriodChoice'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const ownNothing = (): null => null

export function SalaryDrawer({ index, model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps & { readonly index: 0 | 1 }) {
  const [seed] = useState<SalaryForm>(() => salaryFormFrom(model.getSnapshot().draft, index))
  const edit = useDrawerEdit<SalaryForm, SalaryField>(seed, open)
  const { pay, period, steps } = edit.form
  const helpId = useId()
  const [opened] = useState(() => spoken(model.getSnapshot().draft))
  const whose = tablePerson(opened, index, 0, 0).possessive
  // The plan this Save would write, where it would: a half-typed change says nothing yet.
  const after = useMemo(() => buildSalary(opened, index, seed, { pay, period, steps }), [opened, index, seed, pay, period, steps])
  const laterPay = laterJobPayNote(opened, index)
  const notes = useMemo(() => (after.ok && Object.keys(payStepErrors(opened, steps, period)).length === 0 ? payStepNotes(after.draft, index) : null), [after, opened, steps, period, index])
  return (
    <ProfileDrawer
      open={open}
      title={slots.profileSalaryOf(whose)}
      icon={<ProfileIcon icon="salary" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildSalary(d, index, seed, edit.read()), ownNothing)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={edit.check.elsewhere}
    >
      <DrawerFields>
        <Fact stamp="person.payPeriod">
        <PeriodChoice
          name="salary-period"
          value={period}
          readOnly={readOnly}
          onPeriod={(to) => {
            const now = edit.read()
            if (to !== now.period) edit.set('pay', { period: to, pay: rereadOrBlank(now.pay, now.period, to), steps: payStepsReread(now.steps, now.period, to) })
          }}
        />
        </Fact>
        <Fact stamp="person.earnedIncomeReal">
        <MoneyInput
          label={period === 'month' ? copy.salaryLabelMonth : copy.salaryLabel}
          description={periodWords(pay, period)}
          describedByIds={helpId}
          value={pay === undefined ? undefined : shownIn(pay, period)}
          invalidMessage={copy.profileInvalidMoney}
          readOnly={readOnly}
          onCommit={(v) => edit.set('pay', { pay: v === undefined ? undefined : annualOf(v, edit.read().period) })}
        />
        </Fact>
      </DrawerFields>
      <p id={helpId} className="text-label text-stone-600">
        {copy.salaryHelp}
      </p>
      {laterPay !== null ? <p className="text-label text-stone-600">{`${laterPay} ${copy.salaryLaterJobEdit}`}</p> : null}
      {period === 'month' ? <p className="text-label text-stone-600">{copy.accountDepositPaychecks}</p> : null}
      <p className="text-label text-stone-600">{copy.salaryBonusMedicare}</p>
      <p className="text-label text-stone-600" data-profile-stopgap="">
        {copy.profileSalaryStopgap}
      </p>
      <Fact stamp="person.paySteps">
        <PayStepsFields
          rows={steps}
          period={period}
          onRows={(next) => edit.set('steps', { steps: next(edit.read().steps) })}
          readOnly={readOnly}
          rowErrors={edit.check.fields.steps !== undefined ? payStepErrors(opened, steps, period) : {}}
          planYear={opened.startCalendarYear}
          neverWords={(year) => changeNeverHappens(spoken(opened), index, year)}
        />
      </Fact>
      {notes !== null ? <PayStepsNotes notes={notes} whose={whose} /> : null}
    </ProfileDrawer>
  )
}

export function SocialSecurityDrawer({ index, model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus, checkAtOpen }: DrawerBodyProps & { readonly index: 0 | 1 }) {
  const [seed] = useState<SocialSecurityForm>(() => socialSecurityFormFrom(model.getSnapshot().draft, index))
  const [asksAge] = useState(() => asksStartAge(model.getSnapshot().draft, index))
  const [initial] = useState(() => (checkAtOpen === true ? openCheck(model.getSnapshot().draft, ownSocialSecurityField(index, asksAge)) : undefined))
  const edit = useDrawerEdit<SocialSecurityForm, SocialSecurityField>(seed, open, initial)
  const { form, check } = edit
  // Setup never asks for a cut; one already saved still shows there.
  const inSetup = useSetupPeriod() !== null
  const asksCut = !inSetup || seed.cut !== undefined
  const draft = spoken(model.getSnapshot().draft)
  const person = tablePerson(draft, index, 0, 0)
  // The one who passed: this is their record, which the one left's survivor benefit is worked out from.
  const late = lateIn(draft) === index
  const birthYear = draft.people[index]!.birthYear
  // Full retirement age is a fact of the birth year (the SSA table), echoed so the figure copied is the at-FRA one; the
  // engine's function throws out of its domain, so a bad birth year shows no echo (the walk's own guard).
  const fraMonths = birthYear !== undefined && Number.isInteger(birthYear) && birthYear >= 1900 && birthYear <= 2200 ? fraMonthsForBirthYear(birthYear, 'retirement') : undefined
  // The year the typed age lands on, where the birth year is known. An age outside the window has none: the window's own
  // line stays, so a year typed here (2030) is never read back as one (3995).
  const claimYear =
    form.claimAge !== undefined && form.claimAge >= SS_CLAIM_MIN && form.claimAge <= SS_CLAIM_MAX && birthYear !== undefined ? birthYear + form.claimAge : undefined
  return (
    <ProfileDrawer
      open={open}
      title={slots.profileSocialSecurityOf(person.possessive)}
      icon={<ProfileIcon icon="social-security" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildSocialSecurity(d, index, seed, edit.read()), ownSocialSecurityField(index, asksAge))
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <DrawerFields>
        <Fact stamp="person.pia">
        <MoneyInput
          label={copy.ssAmountLabel}
          description={[late ? copy.ssLateAmountHelp : copy.ssAmountHelp, ...(fraMonths === undefined ? [] : [late ? slots.ssLateFullAge(person.possessive, fraMonths) : slots.fraEcho(fraMonths)])].join(' ')}
          value={form.monthly}
          invalidMessage={copy.profileInvalidMoney}
          readOnly={readOnly}
          {...(check.fields.monthly !== undefined ? { error: check.fields.monthly } : {})}
          onCommit={(monthly) => edit.set('monthly', { monthly })}
        />
        </Fact>
        {asksAge ? (
        <Fact stamp="person.socialSecurityClaimAge">
        <WholeInput
          label={late ? slots.ssLateStartedAge(person.possessive) : copy.ssClaimLabel}
          description={claimYear === undefined ? slots.ssClaimWindow(SS_CLAIM_MIN, SS_CLAIM_MAX) : slots.ssClaimYear(claimYear)}
          value={form.claimAge}
          invalidMessage={copy.profileInvalidAge}
          readOnly={readOnly}
          {...(check.fields.claimAge !== undefined ? { error: check.fields.claimAge } : {})}
          onCommit={(claimAge) => edit.set('claimAge', { claimAge })}
        />
        </Fact>
        ) : null}
        {asksCut ? (
          <Fact stamp="socialSecurityCutPct">
            <WholeInput
              label={copy.ssCutLabel}
              description={speaksToOne(draft) ? copy.ssCutHelpOne : copy.ssCutHelp}
              suffix="%"
              value={form.cut}
              invalidMessage={copy.errSsCutRange}
              readOnly={readOnly}
              {...(check.fields.cut !== undefined ? { error: check.fields.cut } : {})}
              onCommit={(cut) => edit.set('cut', { cut })}
            />
          </Fact>
        ) : null}
      </DrawerFields>
      {asksCut ? (
        <>
          <p className="text-label text-stone-600">{copy.ssCutEveryYear}</p>
          <p className="text-label text-stone-600">{copy.ssCutNobodyKnows}</p>
        </>
      ) : null}
      <p className="text-label text-stone-600">{late ? copy.ssLateNote : speaksToOne(draft) ? copy.ssSpousalNoteOne : copy.ssSpousalNote}</p>
      {late ? null : (
        <>
          <p className="text-label text-stone-600">{copy.ssStopEarlyNote}</p>
          <p className="text-label text-stone-600">
            <OutLink href={EXTERNAL_LINKS.ssaMyAccount}>{copy.linkFindSsStatement}</OutLink>
          </p>
        </>
      )}
    </ProfileDrawer>
  )
}

export function WorkInvestDrawer({ index, model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps & { readonly index: 0 | 1 }) {
  const [seed] = useState<WorkInvestForm>(() => workInvestFormFrom(model.getSnapshot().draft, index))
  const edit = useDrawerEdit<WorkInvestForm, WorkInvestField>(seed, open)
  const [opened] = useState(() => spoken(model.getSnapshot().draft))
  const person = tablePerson(opened, index, 0, 0)
  // Money outside these accounts that was the one who passed's is the one left's now, and the run counts what it pays.
  const [lates] = useState(() => lateWorkInvest(opened, index))
  const late = lateIn(opened)
  const pick =edit.form.pick ?? null
  const { amount, period } = edit.form
  const helpId = useId()
  // No stores 0; Yes keeps a figure already above 0 and otherwise opens the box blank (a 0 typed there reopens on No).
  const choose = (v: WorkInvestPick) =>
    edit.set('amount', { pick: v, amount: v === 'no' ? 0 : seed.amount !== undefined && seed.amount > 0 ? seed.amount : undefined })
  return (
    <ProfileDrawer
      open={open}
      title={slots.profileWorkInvestOf(person.possessive)}
      icon={<ProfileIcon icon="work-invest" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildWorkInvest(d, index, seed, edit.read()), ownNothing)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={edit.check.elsewhere}
    >
      <DrawerFields>
        <Fact stamp="health.workingYearInvestmentByPerson">
          {/* His sit-down's note 24: one Yes or No, the examples under it; the amount only under Yes. Both span the drawer
              at the wide grid (M29). */}
          <div className="flex flex-col gap-4 wide:col-span-2" data-work-invest-help="">
            <ChoiceGroup<WorkInvestPick>
              legend={copy.workInvestmentQuestion}
              description={copy.workInvestmentExamples}
              name="work-invest"
              items={[
                { value: 'no', label: copy.profileNo },
                { value: 'yes', label: copy.profileYes },
              ]}
              value={pick}
              disabled={readOnly}
              onValueChange={choose}
            />
            {pick === 'yes' ? (
              <>
                <DrawerFields>
                  <Fact stamp="person.workInvestPeriod">
                    <PeriodChoice
                      name="work-invest-period"
                      value={period}
                      readOnly={readOnly}
                      onPeriod={(to) => {
                        const now = edit.read()
                        if (to !== now.period) edit.set('amount', { period: to, amount: rereadOrBlank(now.amount, now.period, to) })
                      }}
                    />
                  </Fact>
                  <MoneyInput
                    label={period === 'month' ? copy.workInvestmentAmountLabelMonth : copy.workInvestmentAmountLabel}
                    description={periodWords(amount, period)}
                    describedByIds={helpId}
                    value={amount === undefined ? undefined : shownIn(amount, period)}
                    invalidMessage={copy.profileInvalidMoney}
                    readOnly={readOnly}
                    {...(edit.check.fields.amount !== undefined ? { error: edit.check.fields.amount } : {})}
                    onCommit={(v) => edit.set('amount', { amount: v === undefined ? undefined : annualOf(v, edit.read().period) })}
                  />
                </DrawerFields>
                <p id={helpId} className="text-label text-stone-600">
                  {late === null ? copy.workInvestmentJoint : copy.workInvestmentJointOne} {slots.workInvestOnlyWhileWorks(person.mid, person.you)}
                </p>
              </>
            ) : null}
            {late !== null && lates > 0 ? <p className="text-label text-stone-600">{slots.workInvestLate(`$${formatMoney(Math.round(lates))}`, tablePerson(opened, late, 0, 0).mid)}</p> : null}
          </div>
        </Fact>
      </DrawerFields>
    </ProfileDrawer>
  )
}
