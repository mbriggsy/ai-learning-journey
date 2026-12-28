/**
 * src/ui/screens/profile/drawers/LoanBoxes.tsx: the boxes of one loan, split from its drawer so the what-if tray's own loan
 * form asks the same questions through the same rule (`buildLoan`), never a second set. The balance's label and help are
 * the caller's; a loan not yet taken has an amount to borrow and a first payment, not a balance on a statement.
 */
import type { LoanOwner } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { ChoiceGroup, DrawerFields, MoneyInput, PercentInput, Select, TextInput, WholeInput } from '../../../kit'
import { copy } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { speaksToOne } from '../forOne'
import { Fact } from './Fact'
import { MONTH_ITEMS, type LoanField, type LoanForm } from './loanFields'
import type { DrawerEdit } from './useDrawerBuffer'

export function LoanBoxes({
  edit,
  opened,
  readOnly,
  balanceHelp,
  asksWhen = false,
  wasLates = false,
}: {
  readonly edit: DrawerEdit<LoanForm, LoanField>
  /** The plan as the drawer opened over it: it names the people. */
  readonly opened: ScenarioDraft
  readonly readOnly: boolean
  readonly balanceHelp?: string
  /** Ask whether he has the loan now: a loan new to the plan. A saved one keeps its answer. */
  readonly asksWhen?: boolean
  /** The loan is saved under the one who passed: it keeps the question of whose it is, which a plan for one asks of no other. */
  readonly wasLates?: boolean
}) {
  const { form, check, set } = edit
  const err = (k: LoanField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  const couple = !speaksToOne(opened)
  const later = form.later === true
  // The month and the year are one date: a change to either takes both boxes' refusals.
  const startEdit = (p: Partial<LoanForm>) => {
    set('start', p)
    set('startYear', {})
  }
  const people = ([0, 1] as const).map((i) => tablePerson(opened, i, 0, 0))
  return (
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
      {couple || wasLates ? (
        <Fact stamp="loan.owner">
          <ChoiceGroup<LoanOwner>
            legend={copy.loanOwnerLegend}
            name="loan-owner"
            items={[
              { value: 'first', label: people[0]!.label },
              { value: 'second', label: people[1]!.label },
              ...(couple ? [{ value: 'both' as const, label: copy.blueprintBothOfYou }] : []),
            ]}
            value={form.owner ?? null}
            disabled={readOnly}
            required
            {...err('owner')}
            onValueChange={(owner) => set('owner', { owner })}
          />
        </Fact>
      ) : null}
      {asksWhen ? (
        <ChoiceGroup<'now' | 'later'>
          legend={copy.loanHaveLegend}
          name="loan-have"
          items={[
            { value: 'now', label: copy.loanHaveNow },
            { value: 'later', label: copy.loanHaveLater },
          ]}
          value={later ? 'later' : 'now'}
          disabled={readOnly}
          onValueChange={(v) => {
            // The amount's box and its refusal change their words with the answer.
            set('balance', { later: v === 'later' })
            startEdit({})
          }}
        />
      ) : null}
      {later ? (
        <>
          <Fact stamp="loan.startsThen">
            <Select<string>
              label={copy.loanStartMonth}
              items={MONTH_ITEMS}
              value={form.startMonth === undefined ? null : String(form.startMonth)}
              disabled={readOnly}
              {...err('start')}
              onValueChange={(m) => startEdit({ startMonth: Number(m) })}
            />
          </Fact>
          <Fact stamp="loan.startsThen">
            <WholeInput label={copy.loanStartYear} value={form.startYear} invalidMessage={copy.profileInvalidYear} readOnly={readOnly} {...err('startYear')} onCommit={(startYear) => startEdit({ startYear })} />
          </Fact>
        </>
      ) : null}
      <Fact stamp="loan.balance">
        <MoneyInput
          cents
          label={later ? copy.trayLoanBorrow : copy.loanBalanceLabel}
          {...(balanceHelp !== undefined && !later ? { description: balanceHelp } : {})}
          value={form.balance}
          invalidMessage={copy.profileInvalidMoney}
          readOnly={readOnly}
          {...err('balance')}
          onEdit={() => set('balance', { balanceTyped: true })}
          onCommit={(balance) => set('balance', { balance })}
        />
      </Fact>
      <Fact stamp="loan.interestRate">
        <PercentInput
          label={copy.loanRateLabel}
          // A statement's rate can carry three decimals (6.875%): shown whole, never "6.88" (b9-56).
          digits={3}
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
  )
}
