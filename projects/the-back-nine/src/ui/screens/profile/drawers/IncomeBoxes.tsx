/**
 * src/ui/screens/profile/drawers/IncomeBoxes.tsx: the boxes of one Other income record, split from its drawer so the
 * what-if tray's own income form asks the same questions through the same rule (`buildIncomeStream`), never a second set.
 * `types`: the kinds offered (the tray leaves the annuity out: its price would have to come out of savings).
 */
import { useId, type ReactNode } from 'react'
import type { ColaMode, IncomeType } from '@shared/model'
import { INCOME_TYPES } from '@shared/model'
import { annualOf, periodWords, rereadOrBlank, shownIn } from '@intake/entryPeriod'
import { incomeTypeLabel } from '@intake/otherIncome'
import { isContinuingType, type IncomeFormState } from '@intake/incomeForm'
import type { ScenarioDraft } from '@store/memoryModel'
import { DrawerFields, MoneyInput, PercentInput, Select, TextInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { lateIn, speaksToOne } from '../forOne'
import type { OtherIncomeField } from './otherIncomeFields'
import { Fact } from './Fact'
import { PeriodChoice } from './PeriodChoice'
import type { DrawerEdit } from './useDrawerBuffer'

const COLA_ITEMS: readonly { value: ColaMode; label: string }[] = [
  { value: 'real-flat', label: copy.incomeColaReal },
  { value: 'nominal-flat', label: copy.incomeColaNominal },
  { value: 'fixed-pct', label: copy.incomeColaFixed },
]
const ALIMONY_ITEMS = [
  { value: 'pre', label: copy.incomeAlimonyPre2019 },
  { value: 'post', label: copy.incomeAlimonyPost2018 },
] as const
const MODIFIED_ITEMS = [
  { value: 'no', label: copy.incomeAlimonyModifiedNo },
  { value: 'yes', label: copy.incomeAlimonyModifiedYes },
] as const
const ANNUITY_ITEMS = [
  { value: 'qualified', label: copy.incomeAnnuityQualified },
  { value: 'nonqual', label: copy.incomeAnnuityNonQualified },
] as const

export function IncomeBoxes({
  edit,
  opened,
  readOnly,
  types = INCOME_TYPES,
  typeHelp,
  wasLates = false,
}: {
  readonly edit: DrawerEdit<IncomeFormState, OtherIncomeField>
  /** The plan as the drawer opened over it: it names the people. */
  readonly opened: ScenarioDraft
  readonly readOnly: boolean
  readonly types?: readonly IncomeType[]
  readonly typeHelp?: ReactNode
  /** The record is saved under the one who passed: it keeps the question of whose it is. */
  readonly wasLates?: boolean
}) {
  const { form, check, set } = edit
  const amountHelpId = useId()
  const late = lateIn(opened)
  // On a plan for one, only a record of the one who passed is asked whose it is, and its amount and ages are theirs.
  const asksOwner = speaksToOne(opened) ? wasLates : true
  const lateMid = late !== null && form.ownerIndex === late ? tablePerson(opened, late, 0, 0).mid : null
  const err = (k: OtherIncomeField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  const people = ([0, 1] as const).map((i) => ({ value: String(i) as '0' | '1', label: tablePerson(opened, i, 0, 0).label }))
  const directTaxable = form.type === 'pension' || form.type === 'rental' || form.type === 'other'
  return (
    <DrawerFields>
      {asksOwner ? (
      <Fact stamp="income.ownerIndex">
      <Select<'0' | '1'>
        label={copy.incomeOwnerLegend}
        items={people}
        value={String(form.ownerIndex) as '0' | '1'}
        disabled={readOnly}
        onValueChange={(v) => set('owner', { ownerIndex: Number(v) as 0 | 1 })}
      />
      </Fact>
      ) : null}
      <Fact stamp="income.type">
      <Select<IncomeType>
        label={copy.profileIncomeTypeLabel}
        items={types.map((t) => ({ value: t, label: incomeTypeLabel(t) }))}
        value={form.type ?? null}
        placeholder={copy.profileChoose}
        disabled={readOnly}
        {...err('type')}
        onValueChange={(type) => set('type', { type })}
      />
      </Fact>
      {typeHelp}
      <Fact stamp="income.name">
      <TextInput
        label={copy.accountNameLabel}
        value={form.name}
        maxLength={80}
        readOnly={readOnly}
        className="wide:col-span-2"
        onCommit={(name) => set('name', { name })}
      />
      </Fact>
      <Fact stamp="income.amountPeriod">
      <PeriodChoice
        name="income-period"
        value={form.period}
        readOnly={readOnly}
        onPeriod={(to) => {
          const now = edit.read()
          if (to !== now.period) set('amount', { period: to, annualRealToday: rereadOrBlank(now.annualRealToday, now.period, to) })
        }}
      />
      </Fact>
      <Fact stamp="income.annualRealToday">
      <MoneyInput
        label={form.period === 'month' ? copy.incomeAmountLabelMonth : copy.incomeAmountLabel}
        description={periodWords(form.annualRealToday, form.period)}
        describedByIds={amountHelpId}
        value={form.annualRealToday === undefined ? undefined : shownIn(form.annualRealToday, form.period)}
        invalidMessage={copy.profileInvalidMoney}
        readOnly={readOnly}
        {...err('amount')}
        onCommit={(v) => set('amount', { annualRealToday: v === undefined ? undefined : annualOf(v, edit.read().period) })}
      />
      </Fact>
      <div id={amountHelpId} className="flex flex-col gap-1 text-label text-stone-600 wide:col-span-2">
        {form.type === 'rental' ? <p>{copy.incomeAmountHelpRental}</p> : null}
        <p>{copy.incomeAmountHelp}</p>
        {lateMid === null ? null : <p>{form.type === 'alimony' ? slots.incomeLateEnded(lateMid) : slots.incomeLateAmount(lateMid)}</p>}
      </div>
      <Select<'now' | 'later'>
        label={copy.incomeTimingLegend}
        items={[
          { value: 'now', label: slots.incomeTimingNow(opened.startCalendarYear) },
          { value: 'later', label: copy.incomeTimingLater },
        ]}
        value={form.receivingNow === undefined ? null : form.receivingNow ? 'now' : 'later'}
        placeholder={copy.profileChoose}
        disabled={readOnly}
        required
        {...err('timing')}
        onValueChange={(v) => set('timing', { receivingNow: v === 'now' })}
      />
      {form.receivingNow === false ? (
        <Fact stamp="income.startAge">
        <WholeInput
          label={copy.incomeStartAgeLabel}
          description={lateMid === null ? copy.incomeStartAgeHelp : slots.incomeLateAge(lateMid)}
          value={form.startAge}
          invalidMessage={copy.profileInvalidAge}
          readOnly={readOnly}
          {...err('startAge')}
          onCommit={(startAge) => set('startAge', { startAge })}
        />
        </Fact>
      ) : null}
      <Fact stamp="income.endAge">
      <WholeInput
        label={copy.incomeEndAgeLabel}
        {...(lateMid === null ? {} : { description: slots.incomeLateAge(lateMid) })}
        value={form.endAge}
        invalidMessage={copy.profileInvalidAge}
        readOnly={readOnly}
        {...err('endAge')}
        onCommit={(endAge) => set('endAge', { endAge })}
      />
      </Fact>
      <Fact stamp="income.colaMode">
      <Select<ColaMode>
        label={copy.incomeColaLegend}
        items={COLA_ITEMS}
        value={form.colaMode ?? null}
        placeholder={copy.profileChoose}
        disabled={readOnly}
        required
        {...err('colaMode')}
        onValueChange={(colaMode) => set('colaMode', { colaMode })}
      />
      </Fact>
      {form.colaMode === 'fixed-pct' ? (
        <Fact stamp="income.colaPct">
        <PercentInput
          label={copy.incomeColaPctLabel}
          description={copy.incomeColaPctHelp}
          value={form.colaPct}
          invalidMessage={copy.profileInvalidPercent}
          readOnly={readOnly}
          {...err('colaPct')}
          onCommit={(colaPct) => set('colaPct', { colaPct })}
        />
        </Fact>
      ) : null}
      {isContinuingType(form.type) && (lateMid !== null || !speaksToOne(opened)) ? (
        <Fact stamp="income.survivorPct">
        <PercentInput
          label={lateMid === null ? copy.incomeSurvivorLabel : copy.incomeSurvivorLabelOne}
          description={copy.incomeSurvivorHelp}
          value={form.survivorPct}
          invalidMessage={copy.profileInvalidPercent}
          readOnly={readOnly}
          {...err('survivorPct')}
          onCommit={(survivorPct) => set('survivorPct', { survivorPct })}
        />
        </Fact>
      ) : null}
      {directTaxable ? (
        <Fact stamp="income.taxableFraction">
        <PercentInput
          label={copy.incomeTaxableLabel}
          description={copy.incomeTaxableHelp}
          value={form.taxableFraction}
          invalidMessage={copy.profileInvalidPercent}
          readOnly={readOnly}
          {...err('taxableFraction')}
          onCommit={(taxableFraction) => set('taxableFraction', { taxableFraction })}
        />
        </Fact>
      ) : null}
      {form.type === 'alimony' ? (
        <>
          <div className="flex flex-col gap-1">
            <Fact stamp="income.executedAfter2018">
            <Select<'pre' | 'post'>
              label={copy.incomeAlimonyDateLegend}
              items={ALIMONY_ITEMS}
              value={form.executedAfter2018 === undefined ? null : form.executedAfter2018 ? 'post' : 'pre'}
              placeholder={copy.profileChoose}
              disabled={readOnly}
              required
              {...err('alimonyDate')}
              onValueChange={(v) => set('alimonyDate', { executedAfter2018: v === 'post' })}
            />
            </Fact>
            <p className="text-label text-stone-600">{copy.incomeAlimonyDateHelp}</p>
          </div>
          {form.executedAfter2018 === false ? (
            <div className="flex flex-col gap-1">
              <Fact stamp="income.modifiedAdoptsPost2018Rules">
              <Select<'no' | 'yes'>
                label={copy.incomeAlimonyModifiedLegend}
                items={MODIFIED_ITEMS}
                value={form.modifiedAdoptsPost2018Rules ? 'yes' : 'no'}
                disabled={readOnly}
                onValueChange={(v) => set('alimonyDate', { modifiedAdoptsPost2018Rules: v === 'yes' })}
              />
              </Fact>
              <p className="text-label text-stone-600">{copy.incomeAlimonyModifiedHelp}</p>
            </div>
          ) : null}
        </>
      ) : null}
      {form.type === 'annuity' ? (
        <>
          <div className="flex flex-col gap-1">
            <Fact stamp="income.qualified">
            <Select<'qualified' | 'nonqual'>
              label={copy.incomeAnnuityKindLegend}
              items={ANNUITY_ITEMS}
              value={form.annuityQualified === undefined ? null : form.annuityQualified ? 'qualified' : 'nonqual'}
              placeholder={copy.profileChoose}
              disabled={readOnly}
              required
              {...err('annuityKind')}
              onValueChange={(v) => set('annuityKind', { annuityQualified: v === 'qualified' })}
            />
            </Fact>
            <p className="text-label text-stone-600">{copy.incomeAnnuityKindHelp}</p>
          </div>
          {form.annuityQualified === false ? (
            <Fact stamp="income.exclusionFraction">
            <PercentInput
              label={copy.incomeExclusionLabel}
              description={copy.incomeExclusionHelp}
              value={form.exclusionFraction}
              invalidMessage={copy.profileInvalidPercent}
              readOnly={readOnly}
              {...err('exclusionFraction')}
              onCommit={(exclusionFraction) => set('exclusionFraction', { exclusionFraction })}
            />
            </Fact>
          ) : null}
        </>
      ) : null}
    </DrawerFields>
  )
}
