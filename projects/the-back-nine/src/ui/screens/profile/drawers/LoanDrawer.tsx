/**
 * src/ui/screens/profile/drawers/LoanDrawer.tsx: one mortgage or other loan's drawer (gap 4's U7; R5, R11, R12; KTD7,
 * KTD10), opened from its row on Net Worth or Add account's Loan, in Profile and in the first-run stepper. The fields in
 * RightCapital's order: the name, whose it is, the balance owed today, the yearly rate, the monthly payment of principal
 * and interest, and an optional year it is paid off early. Each refusal shows under the field it names, the walk's
 * included (`loanFields.ts`). Under the fields: the payoff read-back with its statement check and an early payoff's lump,
 * where the payment must be left out, and the two can't-know lines. Delete removes the loan.
 */
import { useState } from 'react'
import type { LoanOwner } from '@shared/model'
import { freshStableId, idsInUse } from '@shared/stableIds'
import { ChoiceGroup, DrawerFields, MoneyInput, PercentInput, TextInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { ProfileIcon } from '../profileIcons'
import {
  buildLoan,
  deleteLoan,
  loanBalanceReadIn,
  loanCandidate,
  loanFormFrom,
  loanLeaveOutWords,
  loanReadBacks,
  storedLoan,
  wallMonth,
  type LoanField,
  type LoanForm,
} from './loanFields'
import { commitEdit, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

/** No rule in `validateDraft` reads a loan's fields (the drawer's own checks and the walk's problems refuse it). */
const NO_RULE_FIELD = () => null

export function LoanDrawer({ at, model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps & { readonly at: { readonly id: string } | 'new' }) {
  const [opened] = useState(() => model.getSnapshot().draft)
  const stored = at === 'new' ? undefined : storedLoan(opened, at.id)
  // A new loan's id, minted once per open (never one the plan holds or a kept what-if names).
  const [id] = useState(() => stored?.id ?? freshStableId(idsInUse(opened)))
  // The stamp's clock, read once at open: the month a new or changed balance is read in (KTD7).
  const [now] = useState(() => wallMonth())
  const [seed] = useState<LoanForm>(() => loanFormFrom(stored))
  const edit = useDrawerEdit<LoanForm, LoanField>(seed, open)
  const { form, check, set } = edit
  const err = (k: LoanField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  const couple = opened.people.length > 1
  const people = ([0, 1] as const).map((i) => tablePerson(opened, i, 0, 0))
  const readIn = loanBalanceReadIn(stored, form, now)
  const readBacks = loanReadBacks(loanCandidate(form, stored, id, now, opened.startCalendarYear), stored, now)
  const leaveOut = loanLeaveOutWords(opened, form.monthlyPayment)
  return (
    <ProfileDrawer
      open={open}
      title={stored !== undefined ? stored.name : copy.loanNewTitle}
      icon={<ProfileIcon icon="loan" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(
          model,
          (d) => buildLoan(d, storedLoan(d, id), id, seed, { ...edit.read(), ...(couple ? {} : { owner: 'first' as const }) }, now),
          NO_RULE_FIELD,
        )
        if (!res.saved) {
          edit.setCheck(res.check)
          return false
        }
        onClose(`loan-${id}`)
        return false
      }}
      {...(stored === undefined || readOnly
        ? {}
        : {
            onDelete: () => {
              const before = model.getSnapshot().draft
              commitEdit(model, before, deleteLoan(before, id))
              onClose(null, { deleted: true })
            },
          })}
      onClose={() => onClose(stored === undefined ? null : undefined)}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <DrawerFields>
        <Fact stamp="loan.name">
          <TextInput
            label={copy.loanNameLabel}
            description={copy.loanNameHelp}
            value={form.name}
            maxLength={80}
            readOnly={readOnly}
            {...err('name')}
            onCommit={(name) => set('name', { name })}
          />
        </Fact>
        {couple ? (
          <Fact stamp="loan.owner">
            <ChoiceGroup<LoanOwner>
              legend={copy.loanOwnerLegend}
              name="loan-owner"
              items={[
                { value: 'first', label: people[0]!.label },
                { value: 'second', label: people[1]!.label },
                { value: 'both', label: copy.blueprintBothOfYou },
              ]}
              value={form.owner ?? null}
              disabled={readOnly}
              required
              {...err('owner')}
              onValueChange={(owner) => set('owner', { owner })}
            />
          </Fact>
        ) : null}
        <Fact stamp="loan.balance">
          <MoneyInput
            cents
            label={copy.loanBalanceLabel}
            description={readIn === null ? copy.loanBalanceHelp : slots.loanBalanceReadIn(readIn)}
            value={form.balance}
            invalidMessage={copy.profileInvalidMoney}
            readOnly={readOnly}
            {...err('balance')}
            onCommit={(balance) => set('balance', { balance })}
          />
        </Fact>
        <Fact stamp="loan.interestRate">
          <PercentInput
            label={copy.loanRateLabel}
            // A statement's rate can carry three decimals (6.875%): shown whole, never "6.88" (b9-56).
            digits={3}
            description={copy.loanRateHelp}
            value={form.interestRate}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...err('interestRate')}
            onCommit={(interestRate) => set('interestRate', { interestRate })}
          />
        </Fact>
        <Fact stamp="loan.monthlyPayment">
          <MoneyInput
            cents
            label={copy.loanPaymentLabel}
            description={copy.loanPaymentHelp}
            value={form.monthlyPayment}
            invalidMessage={copy.profileInvalidMoney}
            readOnly={readOnly}
            {...err('monthlyPayment')}
            onCommit={(monthlyPayment) => set('monthlyPayment', { monthlyPayment })}
          />
        </Fact>
        <Fact stamp="loan.payoffYear">
          <WholeInput
            label={copy.loanPayoffLabel}
            description={copy.loanPayoffHelp}
            value={form.payoffYear}
            invalidMessage={copy.profileInvalidYear}
            readOnly={readOnly}
            {...err('payoffYear')}
            onCommit={(payoffYear) => set('payoffYear', { payoffYear })}
          />
        </Fact>
      </DrawerFields>
      {readBacks.map((line) => (
        <p key={line} className="text-body text-stone-900 tabular-nums" data-loan-readback="">
          {line}
        </p>
      ))}
      {leaveOut.map((line) => (
        <p key={line} className="border-l-2 border-stone-900 pl-3 text-body text-stone-900 tabular-nums" data-loan-leave-out="">
          {line}
        </p>
      ))}
      <p className="text-label text-stone-600" data-loan-unknowable="">
        {copy.loanVariableRate}
      </p>
      <p className="text-label text-stone-600" data-loan-unknowable="">
        {copy.loanFixedDollars}
      </p>
    </ProfileDrawer>
  )
}
