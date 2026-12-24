/**
 * src/ui/screens/profile/drawers/GoalsDrawers.tsx: Goals' Health care before Medicare and Medicare drawers (Act 6 ·
 * RC13b; ref 2.4, `rc-shell/profile-03.png`). The fields, words and writes are the walk's (the quote step, the
 * employer-coverage step, the Medicare-extras fork and the look-back income step; `goalsFields.ts`), each shown where the
 * walk asks it (`intakeStepIds`' own gates, read off the draft at open); the frame is `ProfileDrawer.tsx`. The Retirement
 * cards open the Family person drawer (one home per fact).
 */
import { useId, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { anyRetiredPre65WhileAnotherWorks, isDateRoute, typicalExtrasMonthlyFor } from '@intake/intakeMap'
import { EXTERNAL_LINKS } from '@intake/links'
import { carriedPrices, listYearAhead, marketplaceAges, marketplaceFigures, marketplacePlaces } from '@intake/marketplaceFigures'
import { formatMoney } from '@intake/moneyFormat'
import { intakeStepIds } from '@intake/steps'
import { acaTableForCoverageYear, fplForHousehold } from '@engine/healthOverlay'
import { cliffMagiFor } from '@engine/magiLandscape'
import { priceShiftFor } from '@engine/priceIndex'
import { Button, ChoiceGroup, DrawerFields, MoneyInput, Select } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { ProfileIcon } from '../profileIcons'
import { marketplacePlaceName, stateLabel } from '../profileView'
import {
  buildHealth,
  buildMedicare,
  healthFormFrom,
  healthPriceReadsLow,
  medicareFormFrom,
  ownHealthField,
  ownMedicareField,
  type ExtrasPick,
  type HealthField,
  type HealthForm,
  type MedicareField,
  type MedicareForm,
} from './goalsFields'
import { openCheck, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { OutLink } from '../../../kit/OutLink'
import { useSetupPeriod } from './setupPeriod'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const COVERAGE_ITEMS = [
  { value: 'covered', label: copy.employerCoverageCovered },
  { value: 'own', label: copy.employerCoverageOwn },
] as const satisfies readonly { value: 'covered' | 'own'; label: string }[]

/** The picker's own first item: no place, he types both prices. */
const OWN_PRICES = 'own'

export function HealthDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const draft = model.getSnapshot().draft
  const [seed] = useState<HealthForm>(() => healthFormFrom(draft))
  const edit = useDrawerEdit<HealthForm, HealthField>(seed, open)
  const { form, check, set } = edit
  // The coverage question is asked where the walk asks it: a member retired before 65 while the other still works.
  const asksCoverage = anyRetiredPre65WhileAnotherWorks(draft)
  const quoteHelpId = useId()
  // Note 26b: a picked county fills both boxes with B9's prices. A blank in the form is B9's, so clearing a typed one gives
  // B9's back, and nothing of B9's is ever saved as if he had typed it.
  const placesHelpId = useId()
  const places = marketplacePlaces(draft.retirementState)
  const priced = marketplaceAges(draft) !== null
  const figures = marketplaceFigures({ ...draft, health: { marketplaceArea: form.area, enrolledPremiumMonthlyToday: form.enrolled, slcspMonthlyToday: form.slcsp } })
  const ofB9 = form.area !== undefined && priced
  // Prices he typed for an earlier year, on a plan that has moved since: the boxes hold this year's, worked out from them, and
  // the line under the boxes says what he typed. A box he changes leaves the line.
  const carriedId = useId()
  const carried = carriedPrices(draft)
  const typedThen = (which: 'enrolled' | 'slcsp', typed: number | undefined): string | null =>
    carried === null || typed === undefined || form[which] !== seed[which] ? null : formatMoney(typed)
  const thenPlan = typedThen('enrolled', draft.health.enrolledPremiumMonthlyToday)
  const thenBenchmark = typedThen('slcsp', draft.health.slcspMonthlyToday)
  const pricesHelp = carried !== null && (thenPlan !== null || thenBenchmark !== null) ? `${quoteHelpId} ${carriedId}` : quoteHelpId
  // The picker opens on no choice (his sit-down's note 38): the two boxes and their help wait for one. A price typed before
  // is one.
  const [typing, setTyping] = useState(() => seed.enrolled !== undefined || seed.slcsp !== undefined)
  const choosing = places !== null && priced && form.area === undefined && !typing
  // Said until a county is picked; an average's line stays, for how it can miss.
  const placeHelp = !ofB9 || places?.kind === 'average'
  // The button's two traps (the review's finding 3): text the benchmark box couldn't read leaves the last good figure in the
  // buffer, and text the plan's box couldn't read hides the figure the press put in, so a press draws that box again.
  const benchmarkRef = useRef<HTMLDivElement>(null)
  const [filled, setFilled] = useState(0)
  const lowId = useId()
  const low = healthPriceReadsLow(form.enrolled, figures.slcsp)
  const placeItems =
    places === null
      ? []
      : [
          { value: OWN_PRICES, label: copy.healthPricesOwn },
          ...(places.kind === 'average'
            ? [{ value: places.state as string, label: slots.healthPricesStateAverage(stateLabel(places.state)) }]
            : places.counties.map((c) => ({ value: c.fips, label: slots.healthPricesCounty(c.name) }))),
        ]
  // The first pick fills both boxes and keeps what was typed, given back when he goes back to typing them. After it, a price
  // typed over is his ("Your price"): another county, or going back to typing, never takes it.
  const typedBefore = useRef<Pick<HealthForm, 'enrolled' | 'slcsp'>>({ enrolled: undefined, slcsp: undefined })
  const pickPlace = (value: string) => {
    const was = edit.read()
    if (value === OWN_PRICES) {
      setTyping(true)
      set('area', { area: undefined, enrolled: was.enrolled ?? typedBefore.current.enrolled, slcsp: was.slcsp ?? typedBefore.current.slcsp })
    } else if (was.area === undefined) {
      typedBefore.current = { enrolled: was.enrolled, slcsp: was.slcsp }
      set('area', { area: value, enrolled: undefined, slcsp: undefined })
    } else set('area', { area: value })
    set('enrolled', {})
    set('slcsp', {})
  }
  // Quotes are already for the next year while the plan starts in this one, so the help says which year's price to type.
  const ahead = listYearAhead(draft)
  const yearHelp = ahead === null ? [] : [slots.healthQuoteYear(draft.startCalendarYear, ahead)]
  const tooYoung = draft.people.some((p) => p.currentAge !== undefined && p.currentAge < 21)
  const priceHelp = (typed: number | undefined) => (ofB9 ? { description: typed === undefined ? copy.healthPriceB9 : copy.healthPriceYours } : {})
  // Note 26a: the discount's limit in today's dollars, from the engine's own table (none under the enhanced what-if).
  const limit = cliffMagiFor(acaTableForCoverageYear(draft.enhancedSubsidies === true, draft.startCalendarYear), fplForHousehold(draft.people.length, draft.startCalendarYear, priceShiftFor(undefined, draft.startCalendarYear)))
  const limitLine =
    limit === null ? copy.healthDiscountFromIncome : `${copy.healthDiscountFromIncome} ${slots.healthQuoteLimit(formatMoney(Math.round(limit / 1000) * 1000), draft.people.length >= 2)}`
  return (
    <ProfileDrawer
      open={open}
      title={copy.profileHealthName}
      icon={<ProfileIcon icon="health" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildHealth(d, seed, edit.read()), ownHealthField)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      {places !== null && priced ? (
        <div className="flex flex-col gap-2" data-health-places="">
          <DrawerFields>
            <Fact stamp="health.marketplaceArea">
              <Select<string>
                label={places.kind === 'average' ? copy.healthPricesAverageLabel : copy.healthPricesCountyLabel}
                items={placeItems}
                value={form.area ?? (typing ? OWN_PRICES : null)}
                placeholder={places.kind === 'average' ? copy.profileChoose : copy.healthPricesChoose}
                disabled={readOnly}
                describedByIds={placeHelp ? [placesHelpId] : []}
                onValueChange={pickPlace}
              />
            </Fact>
          </DrawerFields>
          {placeHelp ? (
            <p id={placesHelpId} className="text-label text-stone-600">
              {places.kind === 'average' ? copy.healthPricesAverageHelp : copy.healthPricesHelp}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-label text-stone-600" data-health-places="">
          {draft.retirementState !== undefined && places === null ? copy.healthPricesElsewhere : tooYoung ? copy.healthPricesTooYoung : copy.healthPricesNeedFamily}
        </p>
      )}
      {choosing ? null : (
        <>
          {/* Above both boxes and across the drawer: what to type comes before typing it (his sit-down's note 21). With B9's prices
              in the boxes there is no quote to get, so the steps for getting one go. */}
          <div id={quoteHelpId} data-health-quote-help="">
            <HelpList
              lead={isDateRoute(draft) ? copy.healthQuoteLeadWorking : copy.healthQuoteLead}
              items={
                ofB9
                  ? [copy.healthQuoteBenchmark, slots.healthPriceChange(draft.startCalendarYear)]
                  : [copy.healthQuoteWho, copy.healthQuoteFullPrice, copy.healthQuoteTaxCredit, ...yearHelp, copy.healthQuoteBenchmark, copy.healthQuoteKff]
              }
            />
          </div>
          <DrawerFields>
            <Fact stamp="health.enrolledPremiumMonthlyToday">
              {/* Keyed by the place: a pick fills the box even over text it couldn't read, which the kit's box would keep. */}
              <div>
                <MoneyInput
                  key={`${form.area ?? OWN_PRICES}-${filled}`}
                  label={copy.enrolledPremiumLabel}
                  describedByIds={low ? `${pricesHelp} ${lowId}` : pricesHelp}
                  value={figures.enrolled}
                  invalidMessage={copy.profileInvalidMoney}
                  readOnly={readOnly}
                  {...priceHelp(form.enrolled)}
                  {...(check.fields.enrolled !== undefined ? { error: check.fields.enrolled } : {})}
                  onCommit={(enrolled) => set('enrolled', { enrolled })}
                />
                {/* Always here: a status that arrives together with its words is often never spoken. */}
                <div role="status">
                  {low ? (
                    <p id={lowId} className="mt-1 flex items-start gap-1.5 text-label text-stone-900" data-health-price-low="">
                      <Info size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
                      {copy.healthPriceLow}
                    </p>
                  ) : null}
                </div>
              </div>
            </Fact>
            <Fact stamp="health.slcspMonthlyToday">
              <div ref={benchmarkRef}>
                <MoneyInput
                  key={form.area ?? OWN_PRICES}
                  label={copy.slcspLabel}
                  describedByIds={pricesHelp}
                  value={figures.slcsp}
                  invalidMessage={copy.profileInvalidMoney}
                  readOnly={readOnly}
                  {...priceHelp(form.slcsp)}
                  {...(check.fields.slcsp !== undefined ? { error: check.fields.slcsp } : {})}
                  onCommit={(slcsp) => set('slcsp', { slcsp })}
                />
              </div>
            </Fact>
          </DrawerFields>
          {carried !== null && (thenPlan !== null || thenBenchmark !== null) ? (
            <p id={carriedId} className="text-label text-stone-900 tabular-nums" data-health-prices-carried="">
              {slots.healthPricesCarried({ from: carried.from, to: draft.startCalendarYear, plan: thenPlan, benchmark: thenBenchmark, readOnly })}
            </p>
          ) : null}
          {figures.b9 !== null ? (
            <p className="text-label text-stone-600 tabular-nums" data-health-b9-list="">
              {slots.healthPriceList({
                place: marketplacePlaceName(draft.retirementState, figures.b9),
                average: figures.b9.county === null,
                year: figures.b9.coverageYear,
                monthly: formatMoney(Math.round(figures.b9.listBenchmarkMonthly)),
                who: draft.people.length < 2 ? 'you' : figures.b9.covers > 1 ? 'both' : 'one',
                agesIn: draft.startCalendarYear,
              })}
              {figures.b9.takenBackTo !== null ? ` ${slots.healthPriceTakenBack(figures.b9.takenBackTo)}` : ''}
            </p>
          ) : null}
          {/* Note 26a: no plan picked yet, the benchmark stands in. Reads the buffer: a click blurs the benchmark box first, so the
              button is never off for an empty one (note 39: a switched-off button never moves the cursor, and the press did
              nothing). Not beside B9's prices, where the plan's box already holds the benchmark plan's own price. */}
          {ofB9 ? null : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1" data-health-same-as-benchmark="">
              <Button
                variant="neutral"
                size="sm"
                disabled={readOnly}
                onClick={() => {
                  // Its own refusal is already showing under it.
                  if (benchmarkRef.current?.querySelector('[data-typed-refused]') != null) return
                  const { slcsp } = edit.read()
                  if (slcsp === undefined) edit.setCheck({ fields: { ...check.fields, slcsp: copy.errHealthBenchmarkFirst }, elsewhere: check.elsewhere })
                  else {
                    set('enrolled', { enrolled: slcsp })
                    setFilled((n) => n + 1)
                  }
                }}
              >
                {copy.healthSameAsBenchmark}
              </Button>
              <p className="text-label text-stone-600">{copy.healthSameAsBenchmarkHelp}</p>
            </div>
          )}
          <p className="text-label text-stone-600">
            {copy.linkGetQuote} <OutLink href={EXTERNAL_LINKS.healthcareGov}>{copy.linkHealthcareGov}</OutLink>
            {' · '}
            <OutLink href={EXTERNAL_LINKS.kffCalculator}>{copy.linkKffCalculator}</OutLink>
          </p>
        </>
      )}
      <p className="text-label text-stone-600" data-health-limit="">
        {limitLine}
      </p>
      {asksCoverage ? (
        <Fact stamp="health.employerPlanCoversRetiredMember">
          <section className="flex flex-col gap-3 border-t border-stone-300 pt-6">
            <h3 className="text-body font-medium text-stone-900">{copy.profileHealthCoverageHeading}</h3>
            <ChoiceGroup<'covered' | 'own'>
              legend={copy.employerCoverageLegend}
              description={copy.employerCoverageHelp}
              name="employer-coverage"
              vertical
              items={COVERAGE_ITEMS}
              value={form.covered === undefined ? null : form.covered ? 'covered' : 'own'}
              disabled={readOnly}
              {...(check.fields.covered !== undefined ? { error: check.fields.covered } : {})}
              onValueChange={(v) => set('covered', { covered: v === 'covered' })}
            />
          </section>
        </Fact>
      ) : null}
    </ProfileDrawer>
  )
}

export function MedicareDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus, checkAtOpen, section }: DrawerBodyProps & {
  /** The section a door opens at: focus lands on the look-back income's heading. */
  readonly section?: 'income'
}) {
  const draft = model.getSnapshot().draft
  const incomeHeading = useRef<HTMLHeadingElement>(null)
  const [seed] = useState<MedicareForm>(() => medicareFormFrom(draft))
  const [initial] = useState(() => (checkAtOpen === true ? openCheck(draft, ownMedicareField) : undefined))
  const edit = useDrawerEdit<MedicareForm, MedicareField>(seed, open, initial)
  const { form, check, set } = edit
  // The look-back income is asked where the walk asks it (anyone 64 or older); the extras of every household.
  const asksSeed = intakeStepIds(draft).includes('irmaa-seed')
  const inSetup = useSetupPeriod() !== null
  const typical = formatMoney(Math.round(typicalExtrasMonthlyFor(draft.startCalendarYear)))
  const extrasItems = [
    { value: 'none', label: copy.medicareExtrasForkNone },
    { value: 'entered', label: copy.medicareExtrasForkEntered },
    { value: 'typical', label: slots.medicareExtrasForkTypical(typical) },
  ] as const satisfies readonly { value: ExtrasPick; label: string }[]
  const pair = <T,>(xs: readonly [T, T], i: 0 | 1, v: T): readonly [T, T] => (i === 0 ? [v, xs[1]] : [xs[0], v])
  return (
    <ProfileDrawer
      open={open}
      title={copy.profileMedicareName}
      icon={<ProfileIcon icon="medicare" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildMedicare(d, seed, edit.read()), ownMedicareField)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      {...(section === 'income' && asksSeed ? { initialFocus: () => incomeHeading.current } : {})}
      errors={check.elsewhere}
    >
      <p className="text-body text-stone-900">{copy.medicareExtrasIntro}</p>
      <Fact stamp="medicareExtrasByPerson">
        {([0, 1] as const).map((i) => {
          const field = i === 0 ? 'extras0' : 'extras1'
          const pick = form.picks[i]
          return (
            <section key={i} className="flex flex-col gap-3" data-extras-person={i}>
              <h3 className="text-body font-medium text-stone-900">{tablePerson(draft, i, 0, 0).label}</h3>
              <ChoiceGroup<ExtrasPick>
                legend={copy.medicareExtrasForkLegend}
                name={`medicare-extras-${i}`}
                vertical
                items={extrasItems}
                value={pick ?? null}
                disabled={readOnly}
                {...(check.fields[field] !== undefined && pick !== 'entered' ? { error: check.fields[field] } : {})}
                onValueChange={(v) => set(field, { picks: pair(form.picks, i, v) })}
              />
              {pick === 'entered' ? (
                <MoneyInput
                  label={copy.medicareExtrasAmountLabel}
                  value={form.amounts[i]}
                  invalidMessage={copy.profileInvalidMoney}
                  readOnly={readOnly}
                  {...(check.fields[field] !== undefined ? { error: check.fields[field] } : {})}
                  onCommit={(v) => set(field, { amounts: pair(form.amounts, i, v) })}
                />
              ) : null}
              {pick === 'typical' ? <p className="text-label text-stone-600">{copy.medicareExtrasTypicalPicked}</p> : null}
              {/* An unanswered fork after setup says what the plan prices meanwhile (the panel's standing line, re-homed by
                  RC14: its last host was the walk's fork). Never in setup: mid-answer, "it's already handled" steers toward
                  inertia, and nothing is checked on the reader's behalf. */}
              {pick === undefined && !inSetup ? (
                <p className="text-label text-stone-600" data-extras-standing="">
                  {slots.medicareExtrasPanelStanding(typical)}
                </p>
              ) : null}
            </section>
          )
        })}
      </Fact>
      {asksSeed ? (
        <Fact stamp="health.irmaaMagiSeed">
          <section className="flex flex-col gap-3 border-t border-stone-300 pt-6">
            <h3 ref={incomeHeading} tabIndex={-1} className="text-body font-medium text-stone-900">
              {copy.profileMedicareIncomeHeading}
            </h3>
            <DrawerFields>
              <MoneyInput
                label={slots.irmaaSeedLabel(draft.startCalendarYear - 2)}
                description={copy.irmaaSeedHelp}
                value={form.seed[0]}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                {...(check.fields.seed0 !== undefined ? { error: check.fields.seed0 } : {})}
                onCommit={(v) => set('seed0', { seed: pair(form.seed, 0, v) })}
              />
              <MoneyInput
                label={slots.irmaaSeedLabel(draft.startCalendarYear - 1)}
                description={slots.irmaaSeedEstimateHelp(draft.startCalendarYear - 1)}
                value={form.seed[1]}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                {...(check.fields.seed1 !== undefined ? { error: check.fields.seed1 } : {})}
                // Its only refusal sits under the older box, and clearing this one answers it.
                onCommit={(v) => set('seed0', { seed: pair(form.seed, 1, v) })}
              />
            </DrawerFields>
          </section>
        </Fact>
      ) : null}
    </ProfileDrawer>
  )
}
