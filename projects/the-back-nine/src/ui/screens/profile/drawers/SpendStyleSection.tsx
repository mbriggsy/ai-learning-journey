/**
 * src/ui/screens/profile/drawers/SpendStyleSection.tsx: the Retirement expenses drawer's spending style (map gap 9, the
 * reacting-spending plan's U6; R4, R8, R9, R17; RightCapital's Retirement Expense strategy select and its Models form,
 * read from `docs/research/rightcapital-spending-strategies.md`, never its words).
 *
 * ONE LINE UNTIL HE ASKS (his sit-down's note 41): on a plan with no style the section is "Spending style: Keeps pace with
 * inflation" and a Change button, in setup and in Profile alike; a plan that holds a style opens on its settings. One way,
 * as a budget line's "More options" (note 28): once open it stays open while the drawer does.
 *
 * Open, a choice of three, every one on screen (the kit's ChoiceGroup): keeps pace with inflation (the plan with no style, R3),
 * Guardrails, Floor and Ceiling. The chosen rule's settings follow as one fieldset whose legend is the rule's sentence,
 * each box labelled with its whole clause (RightCapital's form is two sentences with boxes in them; here the cut's and
 * the raise's clauses each sit in their own group). Fields a choice reveals follow the drawer's own reveal: the style's
 * settings appear under the choice with focus left on it (the approach choice's), and the household's own starting rate
 * moves focus into its box (a line's "Goes up by"), whose refusal waits for a Save. Nothing animates (no new motion).
 *
 * The hold question (R8, KTD13, KTD14) shows only on a plan with no budget, once a style is picked, in the spending
 * figure's own period. Every refusal is the drawer's (`expensesFields.ts`' `styleRecordFrom` and its hold checks), shown
 * by its field.
 *
 * U10's walk (b9-100) added, each from the staged form: what "a steady market" means after each rule's help; R9's
 * run-out sentence after the essentials line, and on the budget path what the rule never moves; and the raise's level line with both its ends; Floor and Ceiling's lower limit in dollars on a one-figure
 * plan (`floorCeilingDollars`); and which way a typed starting share pushes.
 *
 * U10's second read (b9-101) added, each from the staged form too: on a budget whose lines do not vary by year, the rule's
 * dollars (the cut from the full lines, the essential lines, Floor and Ceiling's lower limit on the lines); each trigger's
 * distance from the steady market with the start worked out; the hold or the essentials named on whichever side of the
 * lower limit they sit; what a lower limit of 0 does; this year's share beside a typed start's level line; what the skip
 * off costs; and, under the three choices, that keeping pace can run out too.
 *
 * U10's small read (b9-103) added: under the three choices while a rule is picked, where it shows once saved; a typed start's trigger lines from its scale, never the box's multiple; the raise's dollars and Floor and
 * Ceiling's upper limit in dollars; a one-figure couple's blank medical card named; what the rule never moves in its own
 * paragraph.
 */
import type { OneYearCost } from '@shared/model'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { isDateRoute } from '@intake/intakeMap'
import { formatMoney, formatPercent, snapPercentToShown } from '@intake/moneyFormat'
import { oneYearCostsIn } from '@intake/oneYearCosts'
import type { ScenarioDraft } from '@store/memoryModel'
import { epochDayToCalendarYear } from '@store/staleness'
import { Button, Checkbox, ChoiceGroup, DrawerFields, MoneyInput, PercentInput, WholeInput } from '../../../kit'
import { planClockAnchor } from '../../../bandAnnotations'
import { copy, slots } from '../../../copy'
import { floorCeilingBudgetDollars, floorCeilingDollars } from '../../../floorCeilingDollars'
import { currentEpochDay } from '../../../scenarioFromDraft'
import { essentialsStepDown, levelBudgetOf, triggerReadingOf, wholeDollars, type LevelBudget } from '../../../spendStyleFigures'
import { styleName } from '../../../spendingStyleName'
import { tablePerson } from '../../../workbench/tableRun'
import { Fact } from './Fact'
import { holdAsked, stagedAge, stagedShare, type GuardrailsEdit, type LivingField, type LivingForm, type StyleChoice } from './expensesFields'

const STYLE_ITEMS = [
  { value: 'none', label: copy.spendStyleNone },
  { value: 'guardrails', label: copy.spendStyleGuardrails },
  { value: 'floor-and-ceiling', label: copy.spendStyleFloorCeiling },
] as const satisfies readonly { value: StyleChoice; label: string }[]

/** A staged figure as its box shows it: NaN (a blank box) is no figure. */
const shown = (v: number): number | undefined => (Number.isFinite(v) ? v : undefined)

export interface SpendStyleSectionProps {
  /** The plan as the runs read it: where one of the two has passed, the plan for the one left, so the ages are theirs. */
  readonly draft: ScenarioDraft
  readonly form: LivingForm
  readonly fields: Partial<Record<LivingField, string>>
  readonly readOnly: boolean
  readonly set: (field: LivingField, p: Partial<LivingForm>) => void
  /** This year's own share of savings drawn, a fraction, for a household already retired (`DrawerBodyProps.startRateNow`). */
  readonly startRateNow?: number
  /** What this year's starting share leaves out (`DrawerBodyProps.oneTimeNow`). */
  readonly oneTimeNow?: readonly OneYearCost[]
}

/** The style's help as paragraphs (U10's walk, A-W2 and A-W3): the rule's own help with what "a steady market" means
 *  after it; then what a cut never asks for, which ends on R9's sentence, and on the budget path what the rule never
 *  moves (Settings' 1.4, "The rule" for "It"), its own paragraph (U10's small read, L-W3); then `tail` (Guardrails: whose
 *  ages the boxes read). */
function StyleHelp({ help, essentials, budget, tail }: { readonly help: string; readonly essentials: string; readonly budget: boolean; readonly tail?: string }) {
  return (
    <div className="flex flex-col gap-2" data-spend-style-help="">
      <p className="text-label text-stone-600">
        {help} {copy.spendStyleSteady}
      </p>
      <p className="text-label text-stone-600">{essentials}</p>
      {budget ? <p className="text-label text-stone-600">{slots.settingsSpendRuleLivingOnly(false, 'The rule')}</p> : null}
      {tail !== undefined ? <p className="text-label text-stone-600">{tail}</p> : null}
    </div>
  )
}

/** A staged share as a whole-or-tenth percent ("20", "4.2"), or null for a blank box. */
const pctOrNull = (v: number): string | null => (Number.isFinite(v) ? formatPercent(v) : null)
/** A trigger's multiple as a plain number (1.2, 0.8), as Settings prints it. */
const timesOf = (n: number): string => String(Math.round(n * 10_000) / 10_000)

export function SpendStyleSection({ draft, form, fields, readOnly, set, startRateNow, oneTimeNow }: SpendStyleSectionProps) {
  const [opened, setOpened] = useState(form.style !== 'none')
  const [focusChoice, setFocusChoice] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!focusChoice) return
    setFocusChoice(false)
    sectionRef.current?.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.focus()
  }, [focusChoice])
  const budget = form.approach === 'budget'
  const couple = draft.people.length > 1
  // A budget whose staged lines do not vary by year (U10's second read, A-W1 fork (a)): its lines, essential lines and
  // extras are every year's while everyone is living (`spendStyleFigures.ts`), so the rule's dollars can be given.
  const level = budget ? levelBudgetOf(form.lines) : null
  const medical = draft.health.oopMedicalAnnual
  const essentials = slots.spendStyleEssentials(
    budget,
    couple,
    level === null ? null : formatMoney(Math.round(level.essentials)),
    essentialsStepDown(form.lines, form.survivor ?? draft.survivorSpendingRatio),
    // U10's small read, L-H1: the medical card blank, so a one-figure survivor year steps any medical inside the figure too.
    medical === undefined,
  )
  const period = form.period === 'month' ? 'month' : 'year'
  // Floor and Ceiling's lower limit in dollars under its box (U10's walk, A-W4): on a one-figure plan from the staged
  // figures (`floorCeilingDollars`), in the spending's own period, with the hold on whichever side of it it sits (U10's
  // second read, A-H3 (1)); on a level budget on its lines, with the essential lines where they sit (A-W1 fork (a)); none
  // of that at a lower share of 0, where no cut comes and the zero line says what the style does instead (chair row 2).
  const perYear = period === 'month' ? 12 : 1
  const lowerShare = form.floorCeiling.lowerShare
  const canCut = !(lowerShare === 0)
  const inPeriod = (v: number) => wholeDollars(v / perYear)
  const lowerReadBack = ((): string | null => {
    if (form.approach === 'one') {
      if (form.entered === undefined) return null
      const f = floorCeilingDollars(form.entered * perYear, medical, lowerShare, form.floorCeiling.upperShare, form.hold === undefined ? undefined : form.hold * perYear)
      if (f === null) return null
      const low = inPeriod(f.low)
      const stop = f.holdAbove !== null ? { dollars: inPeriod(f.holdAbove).text, above: true } : canCut && f.holdBelow !== null ? { dollars: inPeriod(f.holdBelow).text, above: false } : null
      return slots.spendStyleLowerReadBack({ low: low.text, about: !low.exact, period, couple, stop, lines: null })
    }
    if (level === null) return null
    const b = floorCeilingBudgetDollars(level, lowerShare, form.floorCeiling.upperShare)
    if (b === null) return null
    const low = wholeDollars(b.low)
    return slots.spendStyleLowerReadBack({
      low: low.text,
      about: !low.exact,
      period: 'year',
      couple,
      stop: canCut && b.essentials !== null ? { dollars: formatMoney(Math.round(level.essentials)), above: b.essentials === 'above' } : null,
      lines: { total: formatMoney(Math.round(level.lines)), medical: medical !== undefined && medical > 0 ? formatMoney(Math.round(medical)) : null },
    })
  })()
  const lowerHelp = [lowerReadBack, lowerShare === 0 ? copy.spendStyleLowerZero : null].filter((s): s is string => s !== null).join(' ')
  // The upper limit in dollars under its box (U10's small read, L-W2), the lower read-back's twin from the same figures:
  // `high` reads only the spending (or the lines), the medical and the upper share, so the lower share passed is any
  // finite one and the hold none.
  const upperShare = form.floorCeiling.upperShare
  const upperReadBack = ((): string | null => {
    if (!Number.isFinite(upperShare)) return null
    if (form.approach === 'one') {
      if (form.entered === undefined) return null
      const f = floorCeilingDollars(form.entered * perYear, medical, 0, upperShare, undefined)
      if (f === null) return null
      const high = inPeriod(f.high)
      return slots.spendStyleUpperReadBack({ high: high.text, about: !high.exact, period, couple, lines: null })
    }
    if (level === null) return null
    const b = floorCeilingBudgetDollars(level, 0, upperShare)
    if (b === null) return null
    const high = wholeDollars(b.high)
    return slots.spendStyleUpperReadBack({
      high: high.text,
      about: !high.exact,
      period: 'year',
      couple,
      lines: { total: formatMoney(Math.round(level.lines)), medical: medical !== undefined && medical > 0 ? formatMoney(Math.round(medical)) : null },
    })
  })()
  if (!opened && form.style === 'none')
    return (
      <Fact stamp="spendingStyle">
        <section className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone-300 pt-6" data-spend-style="folded">
          <p className="text-body text-stone-900">{slots.spendStyleFolded(copy.spendStyleNone)}</p>
          {readOnly ? null : (
            <Button
              variant="neutral"
              size="sm"
              aria-label={copy.spendStyleChangeName}
              data-spend-style-change=""
              onClick={() => {
                setOpened(true)
                setFocusChoice(true)
              }}
            >
              {copy.spendStyleChange}
            </Button>
          )}
        </section>
      </Fact>
    )
  return (
    <Fact stamp="spendingStyle">
      <section ref={sectionRef} className="flex flex-col gap-6 border-t border-stone-300 pt-6" data-spend-style="">
        <div className="flex flex-col gap-3">
          <ChoiceGroup<StyleChoice>
            legend={copy.spendStyleLegend}
            description={copy.spendStyleHelp}
            name="living-style"
            items={STYLE_ITEMS}
            value={form.style}
            vertical
            disabled={readOnly}
            onValueChange={(style) => set('style', { style })}
          />
          {/* Keeps pace runs out too (U10's second read, A-H4 fork (b)), said where the two rules say theirs; while a rule is
              picked, where that style shows once saved (U10's small read, L-H2 fork (a)). */}
          {form.style === 'none' ? (
            <p className="text-label text-stone-600" data-spend-style-none-runout="">
              {copy.spendStyleNoneRunOut}
            </p>
          ) : (
            <p className="text-label text-stone-600" data-spend-style-shown="">
              {slots.spendStyleShown(styleName(form.style))}
            </p>
          )}
        </div>
        {form.style === 'guardrails' ? (
          <GuardrailsFields
            draft={draft}
            form={form}
            fields={fields}
            readOnly={readOnly}
            set={set}
            essentials={essentials}
            budget={budget}
            level={level}
            {...(startRateNow !== undefined ? { startRateNow } : {})}
            oneTime={(oneTimeNow ?? oneYearCostsIn(draft, draft.startCalendarYear)).length > 0}
          />
        ) : form.style === 'floor-and-ceiling' ? (
          <fieldset className="flex min-w-0 flex-col gap-4" data-spend-style-settings="floor-and-ceiling">
            <legend className="mb-2 text-body font-medium text-stone-900">{copy.spendStyleFloorCeilingLegend}</legend>
            <StyleHelp help={copy.spendStyleFloorCeilingHelp} essentials={essentials} budget={budget} />
            <DrawerFields rowAligned>
              <PercentInput
                rowAligned
                label={copy.spendStyleLowerLabel}
                {...(lowerHelp !== '' ? { description: lowerHelp } : {})}
                value={shown(form.floorCeiling.lowerShare)}
                invalidMessage={copy.profileInvalidPercent}
                readOnly={readOnly}
                {...(fields.lowerShare !== undefined ? { error: fields.lowerShare } : {})}
                onCommit={(v) => set('lowerShare', { floorCeiling: { ...form.floorCeiling, lowerShare: stagedShare(v) } })}
              />
              <PercentInput
                rowAligned
                label={copy.spendStyleUpperLabel}
                {...(upperReadBack !== null ? { description: upperReadBack } : {})}
                value={shown(form.floorCeiling.upperShare)}
                invalidMessage={copy.profileInvalidPercent}
                readOnly={readOnly}
                {...(fields.upperShare !== undefined ? { error: fields.upperShare } : {})}
                onCommit={(v) => set('upperShare', { floorCeiling: { ...form.floorCeiling, upperShare: stagedShare(v) } })}
              />
            </DrawerFields>
          </fieldset>
        ) : null}
        {holdAsked(form) ? (
          <Fact stamp="holdFigureReal">
            <div data-spend-style-hold="">
              <MoneyInput
                label={slots.spendStyleHoldLabel(period)}
                description={slots.spendStyleHoldHelp(
                  // A typed $0 reads as "any", never "$0 a year ($0 a month)".
                  medical === undefined || medical === 0 ? null : formatMoney(medical),
                  medical === undefined || medical === 0 || period !== 'month' ? null : formatMoney(medical / 12),
                )}
                value={form.hold}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                {...(fields.hold !== undefined ? { error: fields.hold } : {})}
                onCommit={(hold) => set('hold', { hold })}
              />
            </div>
          </Fact>
        ) : null}
      </section>
    </Fact>
  )
}

function GuardrailsFields({
  draft,
  form,
  fields,
  readOnly,
  set,
  essentials,
  budget,
  level,
  startRateNow,
  oneTime,
}: Omit<SpendStyleSectionProps, 'startRateNow' | 'oneTimeNow'> & { readonly oneTime: boolean; readonly essentials: string; readonly budget: boolean; readonly level: LevelBudget | null; readonly startRateNow?: number }) {
  const g = form.guardrails
  const put = (field: LivingField, p: Partial<GuardrailsEdit>) => set(field, { guardrails: { ...g, ...p } })
  const first = tablePerson(draft, 0, 0, 0)
  const second = tablePerson(draft, 1, 0, 0)
  const ageNow = draft.people[0]?.currentAge
  const otherAge = draft.people[1]?.currentAge
  const couple = draft.people.length > 1
  /** The age clause's read-back where the first person is already at or past the age (R5g; the plan's U6), naming the
   *  move, and where the second person's own age is past it too, that it never comes at all (U11 round 2, S1; Settings'
   *  words). Each person's own age against the box's: the view never works out who is left. With one person the move never
   *  comes, and that is all there is to say. */
  const pastLine = (move: 'cut' | 'raise', age: number): { description: string } | Record<string, never> =>
    ageNow !== undefined && Number.isFinite(age) && ageNow >= age
      ? { description: !couple ? slots.spendStyleAgePastOne(move, ageNow, draft.startCalendarYear, aged !== undefined) : slots.spendStyleAgePast(move, first.label, first.you, ageNow, second.mid, second.possessive, otherAge !== undefined && otherAge >= age ? otherAge : null, draft.startCalendarYear, aged !== undefined) }
      : {}
  const typedId = useId()
  const levelLineId = useId()
  const [focusTyped, setFocusTyped] = useState(false)
  useEffect(() => {
    if (!focusTyped) return
    setFocusTyped(false)
    document.getElementById(typedId)?.focus()
  }, [focusTyped, typedId])
  // For a household already retired the rule starts this year, so its first choice quotes this year's own share (the
  // plan's U6); on the date route it starts in each future's first year with no one working.
  // A plan opened in a later year: its first year's share is that year's by name (`WorkingCostDrawer`'s own reading of the day).
  const [aged] = useState(() => (planClockAnchor(draft.startCalendarYear, epochDayToCalendarYear(currentEpochDay())).yearsSincePlanBuilt > 0 ? draft.startCalendarYear : undefined))
  const nowPercent = !isDateRoute(draft) && startRateNow !== undefined ? (startRateNow * 100).toFixed(1) : null
  const workedOut = !isDateRoute(draft) ? slots.spendStyleStartThisYear(nowPercent, oneTime, aged) : copy.spendStyleStartWorkedOut
  // The raise's level line with both its ends (U10's walk, A-W1): the typed start where one is staged, else this year's own
  // share where the rule starts this year; on a plan still working each future starts in its own year, so no figure.
  const raiseTrigger = pctOrNull(g.raiseTriggerShare)
  const under = 1 - g.raiseTriggerShare
  const levelStart =
    raiseTrigger === null
      ? null
      : g.start === 'typed'
        ? Number.isFinite(g.typedRate)
          ? // A typed start is exact; its line "about" only where the box's grain moved it (U11 round 2, S3).
            { percent: formatPercent(g.typedRate), line: formatPercent(under * g.typedRate), lineAbout: snapPercentToShown(under * g.typedRate) !== under * g.typedRate, startAbout: false }
          : null
        : nowPercent !== null && startRateNow !== undefined
          ? { percent: nowPercent, line: (under * startRateNow * 100).toFixed(1), lineAbout: true, startAbout: true }
          : null
  // Beside a typed start, this year's own share and which side of the level line it sits (U10's second read, A-W4): the
  // first year's level test reads that share against the line (`guardrailsDue`).
  const typedLine = g.start === 'typed' && Number.isFinite(g.typedRate) && Number.isFinite(g.raiseTriggerShare) ? under * g.typedRate : undefined
  const levelNow =
    typedLine !== undefined && nowPercent !== null && startRateNow !== undefined && Math.abs(startRateNow - typedLine) > 1e-12
      ? { percent: nowPercent, above: startRateNow > typedLine, ...(aged !== undefined ? { aged } : {}) }
      : null
  const levelLine = slots.spendStyleRaiseTriggerHelp(raiseTrigger, levelStart, levelNow)
  // Each trigger's distance from the steady market while the spending share stands at 100% (U10's second read, A-W1 fork
  // (a)). A typed start scales both share lines by typed ÷ own (U10's small read, L-H4): on a plan already retired, this
  // year's own share known, the scaled multiple and its gap; else (still working, the share not yet known, the box blank)
  // the line's move in words. The box's own multiple never prints on a typed start.
  const start = g.start === 'calculated' ? ('calculated' as const) : g.typedRate
  const own = !isDateRoute(draft) ? startRateNow : undefined
  const readingOf = (kind: 'cut' | 'raise', trigger: number) => triggerReadingOf(kind, trigger, start, own, isDateRoute(draft), oneTime, aged)
  const cutTimes = Number.isFinite(g.cutTriggerShare)
    ? { description: slots.spendStyleTriggerTimes('cut', timesOf(1 + g.cutTriggerShare), readingOf('cut', g.cutTriggerShare)) }
    : {}
  const raiseTimes = Number.isFinite(g.raiseTriggerShare)
    ? { description: slots.spendStyleTriggerTimes('raise', timesOf(1 - g.raiseTriggerShare), readingOf('raise', g.raiseTriggerShare)) }
    : {}
  // A cut's dollars from the full lines on a level budget (A-W1 fork (a)), and the extras where it would take more; a
  // raise's on the same basis (U10's small read, L-W2).
  const raiseDollars =
    level !== null && Number.isFinite(g.raiseSize) && g.raiseSize > 0
      ? { description: slots.spendStyleRaiseDollars(formatMoney(Math.round(level.lines)), formatMoney(Math.round(g.raiseSize * level.lines)), couple) }
      : {}
  const cutDollars =
    level !== null && Number.isFinite(g.cutSize) && g.cutSize > 0
      ? {
          description: slots.spendStyleCutDollars(
            formatMoney(Math.round(level.lines)),
            formatMoney(Math.round(g.cutSize * level.lines)),
            couple,
            Math.round(g.cutSize * level.lines * 100) > Math.round(level.extras * 100) ? formatMoney(Math.round(level.extras)) : null,
          ),
        }
      : {}
  return (
    <fieldset className="flex min-w-0 flex-col gap-6" data-spend-style-settings="guardrails">
      <legend className="mb-2 text-body font-medium text-stone-900">{copy.spendStyleGuardrailsLegend}</legend>
      <StyleHelp help={copy.spendStyleGuardrailsHelp} essentials={essentials} budget={budget} {...(couple ? { tail: slots.spendStyleAgesWhose(first.pronoun, second.mid, second.possessive) } : {})} />
      <div className="grid grid-cols-1 gap-x-6 gap-y-6 wide:grid-cols-2">
        <fieldset className="flex min-w-0 flex-col gap-4" data-spend-style-group="cut">
          <legend className="mb-2 text-body font-medium text-stone-900">{copy.spendStyleCutLegend}</legend>
          <WholeInput
            label={slots.spendStyleCutAgeLabel(first.label, first.you)}
            value={shown(g.cutBeforeAge)}
            invalidMessage={copy.profileInvalidAge}
            readOnly={readOnly}
            {...pastLine('cut', g.cutBeforeAge)}
            {...(fields.cutBeforeAge !== undefined ? { error: fields.cutBeforeAge } : {})}
            onCommit={(v) => put('cutBeforeAge', { cutBeforeAge: stagedAge(v) })}
          />
          <PercentInput
            label={copy.spendStyleCutTriggerLabel}
            {...cutTimes}
            value={shown(g.cutTriggerShare)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.cutTriggerShare !== undefined ? { error: fields.cutTriggerShare } : {})}
            onCommit={(v) => put('cutTriggerShare', { cutTriggerShare: stagedShare(v) })}
          />
          <PercentInput
            label={copy.spendStyleCutSizeLabel}
            {...cutDollars}
            value={shown(g.cutSize)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.cutSize !== undefined ? { error: fields.cutSize } : {})}
            onCommit={(v) => put('cutSize', { cutSize: stagedShare(v) })}
          />
        </fieldset>
        <fieldset className="flex min-w-0 flex-col gap-4" data-spend-style-group="raise">
          <legend className="mb-2 text-body font-medium text-stone-900">{copy.spendStyleRaiseLegend}</legend>
          <WholeInput
            label={slots.spendStyleRaiseAgeLabel(first.label, first.you)}
            value={shown(g.raiseBeforeAge)}
            invalidMessage={copy.profileInvalidAge}
            readOnly={readOnly}
            {...pastLine('raise', g.raiseBeforeAge)}
            {...(fields.raiseBeforeAge !== undefined ? { error: fields.raiseBeforeAge } : {})}
            onCommit={(v) => put('raiseBeforeAge', { raiseBeforeAge: stagedAge(v) })}
          />
          <PercentInput
            label={copy.spendStyleRaiseTriggerLabel}
            describedByIds={levelLineId}
            {...raiseTimes}
            value={shown(g.raiseTriggerShare)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.raiseTriggerShare !== undefined ? { error: fields.raiseTriggerShare } : {})}
            onCommit={(v) => put('raiseTriggerShare', { raiseTriggerShare: stagedShare(v) })}
          />
          <PercentInput
            label={copy.spendStyleRaiseSizeLabel}
            {...raiseDollars}
            value={shown(g.raiseSize)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.raiseSize !== undefined ? { error: fields.raiseSize } : {})}
            onCommit={(v) => put('raiseSize', { raiseSize: stagedShare(v) })}
          />
        </fieldset>
      </div>
      {/* The raise's second test (RightCapital's level line) under both groups, read with the raise's trigger box: under
          that box alone it would push the raise's size below the cut's, and the two groups' boxes would no longer sit
          level. */}
      <p id={levelLineId} className="-mt-2 text-label text-stone-600" data-spend-style-level-line="">
        {levelLine}
      </p>
      {/* With the box off, what having it off costs (U10's second read, A-H5), never the cost of having it on; read with
          the box as its description (U11's A7). */}
      <Checkbox
        label={copy.spendStyleSkipLabel}
        description={g.skipInflationAfterLoss ? copy.spendStyleSkipHelp : copy.spendStyleSkipOffHelp}
        checked={g.skipInflationAfterLoss}
        disabled={readOnly}
        onCheckedChange={(skipInflationAfterLoss) => put('style', { skipInflationAfterLoss })}
        className="items-start"
      />
      <div className="flex flex-col gap-3">
        <ChoiceGroup<GuardrailsEdit['start']>
          legend={copy.spendStyleStartLegend}
          name="guardrails-start"
          items={[
            { value: 'calculated', label: workedOut },
            { value: 'typed', label: copy.spendStyleStartOwn },
          ]}
          value={g.start}
          vertical
          disabled={readOnly}
          onValueChange={(start) => {
            if (start === g.start) return
            put('typedRate', { start })
            if (start === 'typed') setFocusTyped(true)
          }}
        />
        {g.start === 'typed' ? (
          <PercentInput
            id={typedId}
            label={copy.spendStyleStartOwnLabel}
            description={couple ? copy.spendStyleStartOwnHelp : copy.spendStyleStartOwnHelpOne}
            value={shown(g.typedRate)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.typedRate !== undefined ? { error: fields.typedRate } : {})}
            onCommit={(v) => put('typedRate', { typedRate: stagedShare(v) })}
          />
        ) : null}
      </div>
    </fieldset>
  )
}
