/**
 * src/ui/screens/profile/drawers/CareDrawer.tsx: Goals' Long-term care drawer (the build menu's Build 1, 2026-12-23;
 * RightCapital's Long-Term Care card). One section per person: the kind of care, its cost each year and the years it
 * lasts (`careFields.ts`). A drawer nobody has answered opens with RightCapital's default filled in, and nothing counts
 * until Save. Where someone's care is in a care home, the card's boxes say what changes once everyone still living is in one. The frame is `ProfileDrawer.tsx`.
 */
import { useId, useState } from 'react'
import { longTermCareTrend } from '@engine/constants'
import { homeSaleExclusion } from '@engine/constants/tax'
import { spendsFromFirstStop } from '@intake/laterStop'
import { LONG_TERM_CARE_TYPICAL } from '@intake/referenceData'
import { Checkbox, ChoiceGroup, DrawerFields, MoneyInput, Select } from '../../../kit'
import { copy, slots } from '../../../copy'
import { formatMoney } from '@intake/moneyFormat'
import type { ScenarioDraft } from '@store/memoryModel'
import { tablePerson } from '../../../workbench/tableRun'
import { livingIn, runsOn, speaksToOne, spoken } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import {
  CARE_YEARS,
  boxesOfLate,
  buildCare,
  careBoxesShown,
  careFormFrom,
  careNeverAnswered,
  ownCareField,
  sellsHomeOnIncome,
  withCareKind,
  type CareField,
  type CareForm,
  type CarePersonForm,
  type CarePick,
  type CareSaleForm,
} from './careFields'
import { saveEdit } from './drawerSave'
import { careSaleStateLine, homeAlsoKept, paidLateLine } from './oneTimeFields'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const KIND_ITEMS = [
  { value: 'home', label: copy.careKindHome },
  { value: 'assisted-living', label: copy.careKindAssisted },
  { value: 'nursing-home', label: copy.careKindNursing },
  { value: 'own', label: copy.careKindOwn },
  { value: 'none', label: copy.careKindNone },
] as const satisfies readonly { value: CarePick; label: string }[]

const YEAR_ITEMS = CARE_YEARS.map((years) => ({ value: String(years), label: slots.careYearsItem(years) }))

/** The growth rate as the help prints it: "1.14". */
const GROWTH_PERCENT = (longTermCareTrend.value.overPrices * 100).toFixed(2)

export function CareDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const draft = model.getSnapshot().draft
  const living = livingIn(draft)
  const one = speaksToOne(draft)
  const [seed] = useState<CareForm>(() => careFormFrom(draft, readOnly))
  // The default is on screen and counts nothing yet: say so, once, until the first Save.
  const [showsDefault] = useState(() => careNeverAnswered(draft) && !readOnly)
  const hasHsa = draft.enteredAccounts.some((a) => a.kind === 'hsa')
  // The yes on the Tax deductions card is about these same costs, so it stands while the kind and the cost are being typed.
  const careDeducted = draft.taxDeductions?.medical === true && draft.taxDeductions.care === true
  const stillWorks = living.some((i) => draft.people[i]?.workStatus === 'working')
  const boxesTitleId = useId()
  const edit = useDrawerEdit<CareForm, CareField>(seed, open)
  const { form, check, set } = edit
  const withPerson = (i: 0 | 1, person: CarePersonForm): Pick<CareForm, 'people'> => ({ people: i === 0 ? [person, form.people[1]] : [form.people[0], person] })
  const boxes = careBoxesShown(form)
  const stops = boxes && form.stopsLiving
  const sells = boxes && form.sellsHome && !sellsHomeOnIncome(draft)
  const anyKind = (kind: CarePick): boolean => living.some((i) => form.people[i].kind === kind)
  // A box that was on goes with the last care home: said before Save, never found after it.
  const dropped = boxes || readOnly || boxesOfLate(draft) ? [] : [...(form.sellsHome ? [copy.careSaleDropped] : []), ...(form.stopsLiving ? [copy.careStopDropped] : [])]
  // Why a kind on screen starts no box, beside the boxes or in their place.
  const kindNotes = [...(anyKind('home') ? [copy.careBoxesHomeCare] : []), ...(anyKind('own') ? [copy.careBoxesOwn] : [])]
  return (
    <ProfileDrawer
      open={open}
      title={copy.profileCareName}
      icon={<ProfileIcon icon="health" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildCare(d, edit.read()), ownCareField)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <p className="text-body text-stone-900">{`${one ? copy.careIntroOne : copy.careIntro} ${!stops ? copy.careExpensesGoOn : one ? copy.careExpensesStopOne : copy.careExpensesStop}`}</p>
      {showsDefault ? (
        <p className="text-body text-stone-900" data-care-default="">
          {copy.careDefaultNote}
        </p>
      ) : null}
      <Fact stamp="longTermCareByPerson">
        {living.map((i) => {
          const field = i === 0 ? 'cost0' : 'cost1'
          const person = form.people[i]
          return (
            <section key={i} className="flex flex-col gap-3" data-care-person={i}>
              <h3 className="text-body font-medium text-stone-900">{tablePerson(spoken(draft), i, 0, 0).label}</h3>
              <DrawerFields>
                <Select<CarePick>
                  label={copy.careKindLabel}
                  items={KIND_ITEMS}
                  value={person.kind}
                  disabled={readOnly}
                  onValueChange={(kind) => set(field, withPerson(i, withCareKind(person, kind, draft.startCalendarYear)))}
                />
                {person.kind !== 'none' ? (
                  <>
                    <MoneyInput
                      label={copy.careCostLabel}
                      value={person.yearlyCost}
                      invalidMessage={copy.profileInvalidMoney}
                      readOnly={readOnly}
                      {...(check.fields[field] !== undefined ? { error: check.fields[field] } : {})}
                      onCommit={(v) => set(field, withPerson(i, { ...person, yearlyCost: v }))}
                    />
                    <Select<string>
                      label={copy.careYearsLabel}
                      items={YEAR_ITEMS}
                      value={String(person.years)}
                      disabled={readOnly}
                      onValueChange={(years) => set(field, withPerson(i, { ...person, years: Number(years) }))}
                    />
                  </>
                ) : null}
              </DrawerFields>
            </section>
          )
        })}
      </Fact>
      {boxes ? (
        <section className="flex flex-col gap-3 border-t border-stone-300 pt-6" data-care-boxes="" role="group" aria-labelledby={boxesTitleId}>
          <h3 id={boxesTitleId} className="text-body font-medium text-stone-900">{one ? copy.careBoxesTitleOne : copy.careBoxesTitle}</h3>
          <Fact stamp="careHomeChanges">
            <Checkbox
              label={copy.careStopLabel}
              description={copy.careStopHelp}
              checked={form.stopsLiving}
              disabled={readOnly}
              onCheckedChange={(stopsLiving) => set('stopsLiving', { stopsLiving })}
              className="items-start"
            />
            {sellsHomeOnIncome(draft) ? (
              <p className="text-label text-stone-600">{copy.careSaleAlready}</p>
            ) : (
              <Checkbox
                label={copy.careSaleLabel}
                // For one these boxes are drawn only where that one is in a care home, so the home always sells.
                {...(one ? {} : { description: copy.careSaleHelp })}
                checked={form.sellsHome}
                disabled={readOnly}
                onCheckedChange={(sellsHome) => set('sellsHome', { sellsHome })}
                className="items-start"
              />
            )}
            {sells ? <CareSaleFields draft={draft} sale={form.sale} readOnly={readOnly} errors={check.fields} onSet={(field, p) => set(field, { sale: { ...form.sale, ...p } })} /> : null}
          </Fact>
          {[...(sells ? [copy.careSaleLate, ...(stops ? [] : [copy.careSaleGoesOn])] : []), ...(stops ? [...(sells ? [] : [copy.careStopLean]), ...(stillWorks ? [one ? copy.careStopWorkingOne : spendsFromFirstStop(draft) ? copy.careStopWorkingFirst : copy.careStopWorking] : [])] : []), ...kindNotes].map((line) => (
            <p key={line} className="text-label text-stone-600">
              {line}
            </p>
          ))}
        </section>
      ) : kindNotes.length > 0 || dropped.length > 0 ? (
        <div className="flex flex-col gap-3 border-t border-stone-300 pt-6" data-care-boxes-none="">
          {[...dropped, copy.careBoxesNone, ...kindNotes].map((line) => (
            <p key={line} className="text-label text-stone-600">
              {line}
            </p>
          ))}
        </div>
      ) : null}
      <div className="flex flex-col gap-3 border-t border-stone-300 pt-6">
        <p className="text-label text-stone-600">{copy.careNoDoubleCount}</p>
        <p className="text-label text-stone-600">{slots.careSurveyHelp(LONG_TERM_CARE_TYPICAL.surveyYear, draft.startCalendarYear)}</p>
        <p className="text-label text-stone-600">{slots.careGrowthHelp(GROWTH_PERCENT)}</p>
        {stillWorks ? <p className="text-label text-stone-600">{copy.careWorkingNote}</p> : null}
        <p className="text-label text-stone-600">{copy.careMedicare}</p>
        <HelpList lead={copy.careNotCountedLead} items={[copy.careNotCountedMedicaid, ...(careDeducted ? [] : [copy.careNotCountedDeduction]), copy.careNotCountedPolicy, ...(hasHsa ? [copy.careNotCountedHsa] : [])]} />
      </div>
    </ProfileDrawer>
  )
}

type YesNo = 'yes' | 'no'
const YES_NO = [
  { value: 'yes', label: copy.profileYes },
  { value: 'no', label: copy.profileNo },
] as const
const yesNo = (v: boolean | undefined): YesNo | null => (v === undefined ? null : v ? 'yes' : 'no')

/** What a main home's sale leaves out of tax. For the one left it is the couple's amount through the year after the passing
 *  (`homeSaleDeathOffsets`), and one person's after it, or in every year where the late one had four years or more in a care home. */
function careSaleLeftOut(draft: ScenarioDraft): string {
  const joint = formatMoney(homeSaleExclusion.value.joint)
  const single = formatMoney(homeSaleExclusion.value.single)
  if (!speaksToOne(draft)) return slots.careSaleMain(joint, single)
  const passed = runsOn(draft).forOne
  const through = passed === undefined || passed.lateLongInCare || passed.year + 1 < draft.startCalendarYear ? null : passed.year + 1
  return slots.careSaleMainOne(joint, single, through)
}

/** The sale's own questions, the home sale drawer's less the name and the year, in its refusals' order. */
function CareSaleFields({ draft, sale, readOnly, errors, onSet }: {
  readonly draft: ScenarioDraft
  readonly sale: CareSaleForm
  readonly readOnly: boolean
  readonly errors: Partial<Record<CareField, string>>
  readonly onSet: (field: keyof CareSaleForm, p: Partial<CareSaleForm>) => void
}) {
  const err = (k: keyof CareSaleForm) => (errors[k] !== undefined ? { error: errors[k] } : {})
  const paidHelpId = useId()
  const money = { invalidMessage: copy.profileInvalidMoney, readOnly }
  return (
    <DrawerFields>
      {homeAlsoKept(draft).map((line) => (
        <p key={line} className="text-body text-stone-900 tabular-nums wide:col-span-2">
          {line}
        </p>
      ))}
      <MoneyInput label={copy.homeSaleSoldForLabel} description={copy.careSaleSoldForHelp} value={sale.soldForReal} {...money} {...err('soldForReal')} onCommit={(soldForReal) => onSet('soldForReal', { soldForReal })} />
      <MoneyInput label={copy.homeSaleKeptLabel} description={copy.careSaleKeptHelp} value={sale.amountReal} {...money} {...err('amountReal')} onCommit={(amountReal) => onSet('amountReal', { amountReal })} />
      <div className="flex flex-col gap-1 wide:col-span-2">
        <MoneyInput label={copy.homeSalePaidLabel} describedByIds={paidHelpId} value={sale.paidDollars} {...money} {...err('paidDollars')} onCommit={(paidDollars) => onSet('paidDollars', { paidDollars })} />
        <div id={paidHelpId}>
          <HelpList lead={copy.homeSalePaidHelp} items={[copy.homeSalePaidOffCredit, copy.homeSalePaidOffDamage, copy.homeSalePaidOffRolled]} />
          {paidLateLine(draft) === null ? null : <p className="text-label text-stone-600">{paidLateLine(draft)}</p>}
        </div>
      </div>
      <ChoiceGroup<YesNo>
        legend={speaksToOne(draft) ? copy.careSaleMainHomeLegendOne : copy.careSaleMainHomeLegend}
        name="care-sale-main-home"
        items={YES_NO}
        value={yesNo(sale.mainHome)}
        className="wide:col-span-2"
        disabled={readOnly}
        required
        {...err('mainHome')}
        onValueChange={(v) => onSet('mainHome', { mainHome: v === 'yes' })}
      />
      <ChoiceGroup<YesNo>
        legend={copy.homeSaleRentedLegend}
        name="care-sale-rented"
        items={YES_NO}
        value={yesNo(sale.rentedOrDepreciated)}
        className="wide:col-span-2"
        disabled={readOnly}
        required
        {...(sale.rentedOrDepreciated === true ? { error: copy.careSaleRentedYes } : err('rentedOrDepreciated'))}
        onValueChange={(v) => onSet('rentedOrDepreciated', { rentedOrDepreciated: v === 'yes' })}
      />
      {sale.mainHome === undefined ? null : (
        <p className="text-label text-stone-600 wide:col-span-2">
          {`${sale.mainHome ? careSaleLeftOut(draft) : copy.careSaleNotMain} ${careSaleStateLine(draft, sale.mainHome)}`}
        </p>
      )}
    </DrawerFields>
  )
}
