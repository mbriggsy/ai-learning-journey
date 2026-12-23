/**
 * src/ui/screens/profile/drawers/LoanBoxes.tsx: the boxes of one loan, split from its drawer so the what-if tray's own loan
 * form asks the same questions through the same rule (`buildLoan`), never a second set. The balance's label and help are
 * the caller's: a loan not yet taken has an amount to borrow, not a balance on a statement.
 */
import type { LoanOwner } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { ChoiceGroup, DrawerFields, MoneyInput, PercentInput, TextInput, WholeInput } from '../../../kit'
import { copy } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { Fact } from './Fact'
import type { LoanField, LoanForm } from './loanFields'
import type { DrawerEdit } from './useDrawerBuffer'

export function LoanBoxes({
  edit,
  opened,
  readOnly,
  balanceLabel = copy.loanBalanceLabel,
  balanceHelp,
}: {
  readonly edit: DrawerEdit<LoanForm, LoanField>
  /** The plan as the drawer opened over it: it names the people. */
  readonly opened: ScenarioDraft
  readonly readOnly: boolean
  readonly balanceLabel?: string
  readonly balanceHelp?: string
}) {
  const { form, check, set } = edit
  const err = (k: LoanField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  const couple = opened.people.length > 1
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
          label={balanceLabel}
          {...(balanceHelp !== undefined ? { description: balanceHelp } : {})}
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
