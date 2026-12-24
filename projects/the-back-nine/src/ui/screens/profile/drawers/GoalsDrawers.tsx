/**
 * src/ui/screens/profile/drawers/GoalsDrawers.tsx: Goals' Health care before Medicare and Medicare drawers (Act 6 ·
 * RC13b; ref 2.4, `rc-shell/profile-03.png`). The fields, words and writes are the walk's (the quote step, the
 * employer-coverage step, the Medicare-extras fork and the look-back income step; `goalsFields.ts`), each shown where the
 * walk asks it (`intakeStepIds`' own gates, read off the draft at open); the frame is `ProfileDrawer.tsx`. The Retirement
 * cards open the Family person drawer (one home per fact).
 */
import { savingForOne, cardOpenedForOne } from '@intake/applyForOne'
import { livingIn, runsOn, speaksToOne, spoken } from '../forOne'
import { passedNotes } from '../passedNotes'
import { useId, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { cobraIsOver, anyRetiredPre65WhileAnotherWorks, hasOtherCover, isDateRoute, ownCoverPerson, ownMarketplaceCover, typicalExtrasMonthlyFor } from '@intake/intakeMap'
import { EXTERNAL_LINKS } from '@intake/links'
import { carriedCover, carriedPrices, listYearAhead, marketplaceAges, marketplaceFigures, marketplacePlaces, monthsBefore65ThisYear, needsMarketplacePrice, onRunQuote, tooYoungForList } from '@intake/marketplaceFigures'
import { formatMoney } from '@intake/moneyFormat'
import { intakeStepIds } from '@intake/steps'
import { acaTableForCoverageYear, fplForHousehold } from '@engine/healthOverlay'
import { cliffMagiFor } from '@engine/magiLandscape'
import { priceFrameOf } from '@intake/ownRates'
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
  quotedPeople,
  withHealthForm,
  type ExtrasPick,
  type HealthCover,
  type HealthField,
  type HealthForm,
  type MedicareField,
  type MedicareForm,
} from './goalsFields'
import type { PreMedicareCoverKind } from '@shared/model'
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

const COVER_ITEMS = [
  { value: 'marketplace', label: copy.healthCoverMarketplace },
  { value: 'former-employer', label: copy.healthCoverFormer },
  { value: 'cobra', label: copy.healthCoverCobra },
  { value: 'full-price', label: copy.healthCoverFull },
] as const satisfies readonly { value: PreMedicareCoverKind; label: string }[]
const COVER_HELP: Record<Exclude<PreMedicareCoverKind, 'marketplace'>, string> = {
  'former-employer': copy.healthCoverFormerHelp,
  cobra: copy.healthCoverCobraHelp,
  'full-price': copy.healthCoverFullHelp,
}
const JOIN_ITEMS = [
  { value: 'yes', label: copy.healthCouldJoinYes },
  { value: 'no', label: copy.healthCouldJoinNo },
] as const satisfies readonly { value: 'yes' | 'no'; label: string }[]

/** The picker's own first item: no place, he types both prices. */
const OWN_PRICES = 'own'

export function HealthDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  // With one of the two passed, all of it is asked of the plan for the one left, the one the run prices (`buildHealth` writes the
  // answers back on the stored plan). With no mark, the plan itself.
  const draft = runsOn(cardOpenedForOne(model.getSnapshot().draft, 'health'))
  const one = speaksToOne(draft)
  const [seed] = useState<HealthForm>(() => healthFormFrom(draft))
  const edit = useDrawerEdit<HealthForm, HealthField>(seed, open)
  const { form, check, set } = edit
  // The coverage question is asked where the walk asks it: a member retired before 65 while the other still works.
  // Someone who turns 65 in the plan's first year, with months before the birthday: the questions stay open to them, and none is owed.
  const months65 = (i: number) => monthsBefore65ThisYear(draft.people[i]) > 0
  const asksCoverage = anyRetiredPre65WhileAnotherWorks(draft) || (isDateRoute(draft) && draft.people.some((p, i) => p.workStatus === 'retired' && months65(i)))
  const quoteHelpId = useId()
  // Note 26b: a picked county fills both boxes with B9's prices. A blank in the form is B9's, so clearing a typed one gives
  // B9's back, and nothing of B9's is ever saved as if he had typed it.
  const placesHelpId = useId()
  const places = marketplacePlaces(draft.retirementState)
  // Every question below is asked of the plan as the form has it, never of the saved one.
  const shown = withHealthForm(draft, form)
  const quoted = quotedPeople(draft, form)
  const needsQuote = quoted !== ''
  // One of the two on another plan: the quote is for the other alone.
  const everyone = quotedPeople(draft, { area: form.area, covers: [{ kind: 'marketplace', price: undefined }, { kind: 'marketplace', price: undefined }] })
  // The quote holds someone who turns 65 this year too, for the months before their Medicare.
  const with65 = quoted.split(',').some((i) => i !== '' && draft.people[Number(i)]?.currentAge === 65)
  const quoteWho =
    with65 && quoted.includes(',') ? slots.healthQuoteWhoBoth(draft.startCalendarYear) : quoted === everyone && !with65 && !one ? slots.healthQuoteWho(draft.startCalendarYear) : slots.healthQuoteWhoOnly(tablePerson(draft, Number(quoted) as 0 | 1, 0, 0), draft.startCalendarYear)
  // Their own cover's two questions come before B9 can price it, so they are asked on the covers alone.
  const own65 = isDateRoute(draft) && form.covered === false ? draft.people.findIndex((p, i) => p.workStatus === 'retired' && months65(i)) : -1
  const own = own65 >= 0 ? own65 : ownCoverPerson(shown)
  const ownMarketplace = own65 >= 0 && needsMarketplacePrice(form.covers[own65]!.kind) ? own65 : ownMarketplaceCover(shown)
  const priced = marketplaceAges(shown) !== null
  const figures = marketplaceFigures(shown)
  // Whom B9's own price is for: the run's people, who can be fewer than the ones a typed quote is asked for.
  const priced9 = ([0, 1] as const).filter((i) => onRunQuote(shown, i))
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
  const low = healthPriceReadsLow(form.enrolled, form.slcsp ?? figures.slcsp)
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
      // A price typed over B9's can be for the two of them where the ones typed before were for one: then those come back whole, so
      // no pair holds one of each.
      const same = quotedPeople(draft, was) === quotedPeople(draft, { covers: was.covers })
      const mine = same ? was : { enrolled: undefined, slcsp: undefined }
      set('area', { area: undefined, enrolled: mine.enrolled ?? typedBefore.current.enrolled, slcsp: mine.slcsp ?? typedBefore.current.slcsp })
    } else if (was.area === undefined) {
      typedBefore.current = { enrolled: was.enrolled, slcsp: was.slcsp }
      set('area', { area: value, enrolled: undefined, slcsp: undefined })
    } else set('area', { area: value })
    set('enrolled', {})
    set('slcsp', {})
  }
  // The two prices are one quote for named people: with other people in it a typed one is wrong, so the boxes empty, and
  // each group's own typed prices come back with it while the drawer is open.
  const quotesOf = useRef<Record<string, Pick<HealthForm, 'enrolled' | 'slcsp'>>>({})
  const pickCover = (i: 0 | 1, change: Partial<HealthCover>) => {
    const was = edit.read()
    const covers = was.covers.map((c, j) => (j === i ? { ...c, ...change } : c)) as unknown as HealthForm['covers']
    const before = quotedPeople(draft, was)
    const after = quotedPeople(draft, { area: was.area, covers })
    if (before === after) return set('covers', { covers })
    // Nor may going back to typing bring a price typed for the other group.
    typedBefore.current = { enrolled: undefined, slcsp: undefined }
    quotesOf.current[before] = { enrolled: was.enrolled, slcsp: was.slcsp }
    set('covers', { covers, ...(quotesOf.current[after] ?? { enrolled: undefined, slcsp: undefined }) })
    set('enrolled', {})
    set('slcsp', {})
    setFilled((n) => n + 1)
  }
  // Quotes are already for the next year while the plan starts in this one, so the help says which year's price to type.
  const ahead = listYearAhead(draft)
  const yearHelp = ahead === null ? [] : [slots.healthQuoteYear(draft.startCalendarYear, ahead)]
  const tooYoung = draft.people.some((p) => p.currentAge !== undefined && tooYoungForList(p.currentAge))
  const priceHelp = (typed: number | undefined) => (ofB9 ? { description: typed === undefined ? copy.healthPriceB9 : copy.healthPriceYours } : {})
  // Note 26a: the discount's limit in today's dollars, from the engine's own table (none under the enhanced what-if).
  const limit = cliffMagiFor(acaTableForCoverageYear(draft.enhancedSubsidies === true, draft.startCalendarYear), fplForHousehold(draft.people.length, draft.startCalendarYear, priceFrameOf(draft)))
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
        const res = saveEdit(model, savingForOne('health', (d) => buildHealth(d, seed, edit.read())), ownHealthField)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      note={readOnly ? [] : passedNotes(model.getSnapshot().draft, 'health')}
      errors={check.elsewhere}
    >
      {asksCoverage ? (
        <Fact stamp="health.employerPlanCoversRetiredMember">
          <section className="flex flex-col gap-3">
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
            {own !== null && draft.workingYearCost !== undefined ? (
              <p className="flex items-start gap-1.5 text-label text-stone-900" data-health-check-working-cost="">
                <Info size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
                {copy.healthOwnCheckWorkingCost}
              </p>
            ) : null}
          </section>
        </Fact>
      ) : null}
      {draft.people.map((p, n) => {
        const i = n as 0 | 1
        if (p.currentAge !== undefined && p.currentAge >= 65 && !months65(i)) return null
        const cover = form.covers[i]
        const name = tablePerson(draft, i, 0, 0).label
        // The two marketplace prices' own rule (`carried`, above), for this person's plan.
        const was = carriedCover(draft, i)
        const priceThen = was !== null && cover.price === seed.covers[i].price ? was : null
        return (
          <section key={i} className="flex flex-col gap-3 border-t border-stone-300 pt-6 first:border-t-0 first:pt-0" data-health-cover={i}>
            <h3 className="text-body font-medium text-stone-900">{slots.healthCoverHeadingOf(name)}</h3>
            <Fact stamp="health.preMedicareCoverByPerson">
              <ChoiceGroup<PreMedicareCoverKind>
                legend={copy.healthCoverLegend}
                {...(isDateRoute(draft) && own !== i ? { description: copy.healthCoverAfterWork } : {})}
                name={`health-cover-${i}`}
                vertical
                items={COVER_ITEMS}
                value={cover.kind}
                disabled={readOnly}
                onValueChange={(kind) => pickCover(i, { kind })}
              />
              {cover.kind !== 'marketplace' ? (
                <div className="mt-3 flex flex-col gap-3">
                  <p className="text-label text-stone-600">{one && cover.kind === 'cobra' ? copy.healthCoverCobraHelpOne : COVER_HELP[cover.kind]}</p>
                  {cobraIsOver(shown, i) ? <p className="text-label text-stone-900">{one ? copy.healthCoverCobraOverOne : copy.healthCoverCobraOver}</p> : null}
                  <DrawerFields>
                    <MoneyInput
                      label={copy.healthOtherPriceLabel}
                      description={[copy.healthOtherPriceHelp, ...yearHelp].join(' ')}
                      value={cover.price}
                      invalidMessage={copy.profileInvalidMoney}
                      readOnly={readOnly}
                      {...(priceThen !== null ? { describedByIds: `${carriedId}-${i}` } : {})}
                      onCommit={(price) => pickCover(i, { price })}
                    />
                  </DrawerFields>
                  {priceThen !== null ? (
                    <p id={`${carriedId}-${i}`} className="text-label text-stone-900 tabular-nums" data-health-cover-price-carried="">
                      {slots.healthCoverPriceCarried({ from: priceThen.from, to: draft.startCalendarYear, price: formatMoney(priceThen.typed), readOnly })}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </Fact>
            {ownMarketplace === i ? (
              <>
                <Fact stamp="health.couldJoinPlanAtWork">
                  <ChoiceGroup<'yes' | 'no'>
                    legend={copy.healthCouldJoinLegend}
                    description={copy.healthCouldJoinHelp}
                    name="health-could-join"
                    items={JOIN_ITEMS}
                    value={form.couldJoin === undefined ? null : form.couldJoin ? 'yes' : 'no'}
                    disabled={readOnly}
                    onValueChange={(v) => set('couldJoin', { couldJoin: v === 'yes' })}
                  />
                </Fact>
                {form.couldJoin === false ? (
                  <Fact stamp="health.stoppedInvestmentIncome">
                    <DrawerFields>
                      <MoneyInput
                        label={copy.healthStoppedIncomeLabel}
                        description={copy.healthStoppedIncomeHelp}
                        value={form.stoppedIncome}
                        invalidMessage={copy.profileInvalidMoney}
                        readOnly={readOnly}
                        onCommit={(stoppedIncome) => set('stoppedIncome', { stoppedIncome })}
                      />
                    </DrawerFields>
                  </Fact>
                ) : null}
              </>
            ) : null}
          </section>
        )
      })}
      {needsQuote ? (
        <section className="flex flex-col gap-4 border-t border-stone-300 pt-6 first:border-t-0 first:pt-0" data-health-quote="">
          <h3 className="text-body font-medium text-stone-900">{copy.healthQuoteHeading}</h3>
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
              {places.kind === 'average' ? (one ? copy.healthPricesAverageHelpOne : copy.healthPricesAverageHelp) : one ? copy.healthPricesHelpOne : copy.healthPricesHelp}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-label text-stone-600" data-health-places="">
          {draft.retirementState !== undefined && places === null ? copy.healthPricesElsewhere : tooYoung ? (one ? slots.healthPricesTooYoungOne : slots.healthPricesTooYoung)(draft.startCalendarYear) : one ? copy.healthPricesNeedFamilyOne : copy.healthPricesNeedFamily}
        </p>
      )}
      {choosing ? null : (
        <>
          {/* Above both boxes and across the drawer: what to type comes before typing it (his sit-down's note 21). With B9's prices
              in the boxes there is no quote to get, so the steps for getting one go. */}
          <div id={quoteHelpId} data-health-quote-help="">
            <HelpList
              lead={own !== null || hasOtherCover(shown) ? copy.healthQuoteLeadOtherCover : isDateRoute(draft) ? (one ? copy.healthQuoteLeadWorkingOne : copy.healthQuoteLeadWorking) : one ? copy.healthQuoteLeadOne : copy.healthQuoteLead}
              items={
                ofB9
                  ? [copy.healthQuoteBenchmark, slots.healthPriceChange(draft.startCalendarYear)]
                  : [quoteWho, copy.healthQuoteFullPrice, copy.healthQuoteTaxCredit, ...yearHelp, copy.healthQuoteBenchmark, (one ? slots.healthQuoteKffOne : slots.healthQuoteKff)(draft.startCalendarYear)]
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
                  value={form.enrolled ?? figures.enrolled}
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
                  key={`${form.area ?? OWN_PRICES}-${quoted}`}
                  label={copy.slcspLabel}
                  describedByIds={pricesHelp}
                  value={form.slcsp ?? figures.slcsp}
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
              {carried.part === true ? slots.healthPricesCarriedPart(carried.from, draft.startCalendarYear, thenPlan === null ? 'benchmark' : thenBenchmark === null ? 'plan' : 'both', readOnly) : slots.healthPricesCarried({ from: carried.from, to: draft.startCalendarYear, plan: thenPlan, benchmark: thenBenchmark, readOnly })}
            </p>
          ) : null}
          {figures.b9 !== null ? (
            <p className="text-label text-stone-600 tabular-nums" data-health-b9-list="">
              {slots.healthPriceList({
                place: marketplacePlaceName(draft.retirementState, figures.b9),
                average: figures.b9.county === null,
                year: figures.b9.coverageYear,
                monthly: formatMoney(Math.round(figures.b9.listBenchmarkMonthly)),
                only: priced9.length > 1 ? null : tablePerson(draft, priced9[0] ?? 0, 0, 0),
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
        </section>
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
  // The look-back income is asked where the walk asks it (anyone living 64 or older); the extras of every household.
  const asksSeed = intakeStepIds(runsOn(draft)).includes('irmaa-seed')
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
      <p className="text-body text-stone-900">{speaksToOne(draft) ? copy.medicareExtrasIntroOne : copy.medicareExtrasIntro}</p>
      <Fact stamp="medicareExtrasByPerson">
        {livingIn(draft).map((i) => {
          const field = i === 0 ? 'extras0' : 'extras1'
          const pick = form.picks[i]
          return (
            <section key={i} className="flex flex-col gap-3" data-extras-person={i}>
              <h3 className="text-body font-medium text-stone-900">{tablePerson(spoken(draft), i, 0, 0).label}</h3>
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
