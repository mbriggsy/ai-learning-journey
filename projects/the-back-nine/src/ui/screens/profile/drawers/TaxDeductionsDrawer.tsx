/**
 * src/ui/screens/profile/drawers/TaxDeductionsDrawer.tsx: Income's Tax deductions drawer (lane tax-b5): the loss carried into
 * the plan's first year, then the costs their tax return may deduct, each with what B9 does with it. Every fact is what the
 * engine does (`src/engine/capitalLoss.ts`, `itemized.ts`, `taxOverlay.ts`), and one shows only where the plan holds what it
 * is about. The pure half is `taxDeductionsFields.ts`.
 */
import { savingForOne, cardOpenedForOne } from '@intake/applyForOne'
import { passedNotes } from '../passedNotes'
import { useId, useRef, useState, type ReactNode } from 'react'
import { capitalLossLimit, homeLoanInterestLimit, medicalDeductionFloor, saltCap } from '@engine/constants'
import { isPricedState, ncItemizedHomeCostsCap } from '@engine/constants/stateTax'
import { saltCapPrinted } from '@engine/itemized'
import { useGestureHold } from '@intake/gestureHold'
import { formatMoney } from '@intake/moneyFormat'
import { careHomeSaleOf, careStopsLiving } from '@intake/longTermCare'
import { lossFromAnotherYear } from '@intake/lossCarryover'
import { countedDeductions } from '@intake/taxDeductions'
import type { ScenarioDraft } from '@store/memoryModel'
import { Checkbox, ChoiceGroup, DrawerFields, MoneyInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { runsOn, speaksToOne } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { stateLabel } from '../profileView'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { ProfileDrawer } from './ProfileDrawer'
import {
  buildTaxDeductions,
  ownTaxDeductionsField,
  taxDeductionsAsks,
  taxDeductionsFormFrom,
  type TaxDeductionsAsks,
  type TaxDeductionsField,
  type TaxDeductionsForm,
} from './taxDeductionsFields'
import { useDrawerEdit } from './useDrawerBuffer'

type YesNo = 'yes' | 'no'
const YES_NO = [
  { value: 'yes', label: copy.profileYes },
  { value: 'no', label: copy.profileNo },
] as const satisfies readonly { value: YesNo; label: string }[]

/** What B9 does with the costs, in the plan's own terms: a line about loans, medical costs or an IRA only once they count. */
function costFacts(d: ScenarioDraft, form: TaxDeductionsForm, asks: TaxDeductionsAsks): readonly string[] {
  const salt = saltCap.value
  const state = d.retirementState
  const taxedBy = state !== undefined && state !== 'FL' && isPricedState(state) ? state : null
  const fromIra = asks.fromIra && form.fromIra && asks.hasIra
  const { homeUntil } = countedDeductions(d)
  const saltNow = saltCapPrinted(d.startCalendarYear)
  const run = runsOn(d)
  return [
    ...(taxedBy !== null ? [copy.taxDeductionsFactStateTax] : []),
    slots.taxDeductionsFactSaltCap(formatMoney(saltNow.cap), saltNow.year, formatMoney(salt.capAfter), salt.lastRisingYear + 1),
    ...(form.homeLoanIds.length > 0 ? [slots.taxDeductionsFactLoans(formatMoney(homeLoanInterestLimit.value))] : []),
    ...(homeUntil !== undefined ? [slots.taxDeductionsFactHomeSold(homeUntil)] : []),
    ...(careHomeSaleOf(run)?.mainHome === true ? [copy.taxDeductionsFactCareSale] : []),
    ...(careStopsLiving(run) ?[copy.taxDeductionsFactCareStops] : []),
    ...(form.medical ? [slots.taxDeductionsFactMedical(String(medicalDeductionFloor.value * 100)), copy.taxDeductionsFactMedicalOut] : []),
    ...(fromIra ? [copy.taxDeductionsFactFromIra, copy.taxDeductionsFactFromIraNone, copy.taxDeductionsFactWorkplace] : []),
    ...(taxedBy === 'PA' ? [slots.taxDeductionsFactState(stateLabel(taxedBy))] : []),
    // North Carolina's own list, whatever the federal return took (`stateTax.ts`).
    ...(taxedBy === 'NC'
      ? [
          copy.taxDeductionsFactStateOwn,
          ...((form.propertyTax ?? 0) > 0 || form.homeLoanIds.length > 0 ? [slots.taxDeductionsFactStateHome(formatMoney(ncItemizedHomeCostsCap.value))] : []),
          ...((form.propertyTax ?? 0) > 0 ? [copy.taxDeductionsFactStateRealEstate] : []),
          ...(fromIra ? [copy.taxDeductionsFactStateFromIra] : []),
          copy.taxDeductionsFactStateLeftOut,
        ]
      : []),
  ]
}

/** The home's loans as a set of boxes under one question. */
function HomeLoans({ loans, chosen, readOnly, onChange }: { readonly loans: TaxDeductionsAsks['loans']; readonly chosen: readonly string[]; readonly readOnly: boolean; readonly onChange: (ids: readonly string[]) => void }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3" data-home-loans="">
      <legend className="mb-3 text-body text-stone-900">{copy.taxDeductionsLoans}</legend>
      {loans.map((loan) => (
        <Checkbox
          key={loan.id}
          label={slots.taxDeductionsLoanItem(loan.name, formatMoney(loan.balance))}
          checked={chosen.includes(loan.id)}
          disabled={readOnly}
          onCheckedChange={(on) => onChange(loans.map((l) => l.id).filter((id) => (id === loan.id ? on : chosen.includes(id))))}
        />
      ))}
    </fieldset>
  )
}

export function TaxDeductionsDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  // Read once, at open: a Save closes the drawer, and its words never change on the way out.
  const costsId = useId()
  const [{ draft, seed, year, old }] = useState(() => {
    const typed = model.getSnapshot().draft
    const d = cardOpenedForOne(typed, 'deductions')
    // The old year's figure is quoted as he typed it, never the half.
    return { draft: d, seed: taxDeductionsFormFrom(d), year: d.startCalendarYear, old: lossFromAnotherYear(typed) ? typed.lossCarryover! : null }
  })
  const homeCosts = (draft.purchases ?? []).some((p) => p.saleSide === 'before')
  const inNc = draft.retirementState === 'NC'
  const edit = useDrawerEdit<TaxDeductionsForm, TaxDeductionsField>(seed, open)
  const { form, set } = edit
  // A figure commits on the press that leaves its box, and its question then opens above the boxes below it: hold what is on
  // screen until that press has landed, or the press is lost (`src/intake/gestureHold.ts`, insight 149).
  const costsRef = useRef<HTMLElement>(null)
  const asks = useGestureHold(costsRef, taxDeductionsAsks(draft, form))
  // A figure beside its question, which waits for one above $0.
  const cost = (field: 'propertyTax' | 'giving', label: string, question: string, description?: string): ReactNode => {
    const answer = field === 'propertyTax' ? 'propertyTaxIn' : 'givingIn'
    const said = form[answer]
    return (
      <DrawerFields>
        <MoneyInput
          label={label}
          {...(description !== undefined ? { description } : {})}
          value={form[field]}
          invalidMessage={copy.profileInvalidMoney}
          readOnly={readOnly}
          onCommit={(v) => set(field, { [field]: v })}
        />
        {asks[answer] ? (
          <ChoiceGroup<YesNo>
            legend={question}
            name={`tax-deductions-${field}-in`}
            items={YES_NO}
            value={said === undefined ? null : said ? 'yes' : 'no'}
            {...(said === true ? {} : { description: said === false ? copy.taxDeductionsInNo : copy.taxDeductionsInUnsaid })}
            disabled={readOnly}
            onValueChange={(v) => set(answer, { [answer]: v === 'yes' })}
          />
        ) : null}
      </DrawerFields>
    )
  }
  return (
    <ProfileDrawer
      open={open}
      title={copy.taxDeductionsName}
      icon={<ProfileIcon icon="tax-deductions" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, savingForOne('deductions', (d) => buildTaxDeductions(d, seed, edit.read())), ownTaxDeductionsField)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      note={readOnly ? [] : passedNotes(model.getSnapshot().draft, 'deductions')}
      errors={edit.check.elsewhere}
    >
      <p className="text-body text-stone-900">{inNc ? copy.taxDeductionsLossIntroNC : copy.taxDeductionsLossIntro}</p>
      {old !== null ? (
        <p className="text-body text-stone-900" data-loss-old="">
          {slots.taxDeductionsLossOldDrawer(formatMoney(old.amount), old.year, year)}
        </p>
      ) : null}
      <Fact stamp="lossCarryover">
        <DrawerFields>
          <div className="wide:col-span-2">
            <MoneyInput
              label={slots.taxDeductionsLoss(year)}
              description={slots.taxDeductionsLossHelp(year)}
              value={form.loss}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              onCommit={(loss) => set('loss', { loss })}
            />
          </div>
        </DrawerFields>
      </Fact>
      <div className="flex flex-col gap-3 border-t border-stone-300 pt-6">
        <HelpList
          lead={inNc ? copy.taxDeductionsLossLeadNC : copy.taxDeductionsLossLead}
          items={[
            copy.taxDeductionsLossGains,
            slots.taxDeductionsLossOther(formatMoney(capitalLossLimit.value)),
            ...(speaksToOne(draft) ? [] : [copy.taxDeductionsLossPasses]),
            // North Carolina's lead names its tax already, and B9 charges no other state's.
            ...(draft.retirementState === 'PA' ? [copy.taxDeductionsLossStates] : []),
            copy.taxDeductionsLossOwnSales,
          ]}
        />
      </div>
      <section ref={costsRef} aria-labelledby={costsId} className="flex flex-col gap-6 border-t border-stone-300 pt-6" data-tax-costs="">
        <div className="flex flex-col gap-1">
          <h3 id={costsId} className="text-body font-medium text-stone-900">
            {copy.taxDeductionsCostsTitle}
          </h3>
          <p className="text-body text-stone-900">{copy.taxDeductionsCostsIntro}</p>
        </div>
        <Fact stamp="taxDeductions">
          {cost('propertyTax', copy.taxDeductionsPropertyTax, homeCosts ? copy.taxDeductionsPropertyTaxInSale : copy.taxDeductionsPropertyTaxIn)}
          {cost('giving', copy.taxDeductionsGiving, copy.taxDeductionsGivingIn, copy.taxDeductionsGivingHelp)}
          {asks.loans.length > 0 ? <HomeLoans loans={asks.loans} chosen={form.homeLoanIds} readOnly={readOnly} onChange={(homeLoanIds) => set('homeLoanIds', { homeLoanIds })} /> : null}
          <Checkbox
            label={copy.taxDeductionsMedical}
            description={asks.hasHsa ? copy.taxDeductionsMedicalHelpHsa : copy.taxDeductionsMedicalHelp}
            checked={form.medical}
            disabled={readOnly}
            onCheckedChange={(medical) => set('medical', { medical })}
          />
          {asks.care ? (
            <Checkbox
              label={copy.taxDeductionsCare}
              description={copy.taxDeductionsCareHelp}
              checked={form.care}
              disabled={readOnly}
              onCheckedChange={(care) => set('care', { care })}
            />
          ) : null}
          {asks.fromIra ? (
            <Checkbox
              label={copy.taxDeductionsFromIra}
              description={asks.hasIra ? copy.taxDeductionsFromIraHelp : `${copy.taxDeductionsFromIraNone} ${copy.taxDeductionsFactWorkplace}`}
              checked={form.fromIra}
              disabled={readOnly}
              onCheckedChange={(fromIra) => set('fromIra', { fromIra })}
            />
          ) : null}
        </Fact>
        <HelpList lead={copy.taxDeductionsCostsLead} items={costFacts(draft, form, asks)} />
      </section>
    </ProfileDrawer>
  )
}
