/**
 * src/ui/screens/setup/Stepper.tsx: the first-run stepper (Act 6 · RC14; plan docs/plans/6-rightcapital-ui-plan.md, RC14;
 * ref 2.3 and 1.3; `rc-shell/dataentry-03.png` to `-09.png`, `vimeo-family_choose-a-resident-state.jpg`). Draws
 * `stepperView.ts` and decides nothing it can leave there.
 *
 * LAYOUT, as RightCapital draws it: no module nav, only the B9 mark and the two names; a full-width chevron bar of six
 * steps (passed and current filled plum, the rest white; the current carries `aria-current="step"` and medium weight; a
 * passed or current step that owes no fact the household can enter, waits on nothing from Family, and whose own check still
 * passes, a check in place of its number, never colour alone, so a check never stands over the box's "Still needed" or a
 * check Complete would refuse; on the phone the bar scrolls sideways in its own strip, the current step brought into it,
 * each edge with more steps beyond it fading out, so a cut label reads as more that way); the step's title and its
 * sentence; Profile's cards for the step (RC13's, each opening its drawer); Previous and Next at the bottom right, Complete on the last. The settings gear is left out: Settings is a page
 * of the plan's workspace, and during setup there is no plan for it to read (an affordance that changes nothing does not
 * exist, insight 054).
 *
 * THE LAWS IT KEEPS (the walk's, ported; `e2e/intake-fold.spec.ts`'s, now `e2e/rc-screens.spec.ts`'s RC14 arms):
 *  - a step change opens the new step at its own top and moves focus to its title (it names the step; never a field,
 *    which would pop the phone's keyboard), an opacity-only entrance (focus-safe; reduced motion keeps a short fade);
 *  - a drawer names itself and takes focus on its title (`ProfileDrawer`), and while one is open the step nav yields:
 *    it is `inert` (out of the tab order and the accessibility tree), and the kit's drawer is modal, so a press where
 *    Previous or Next sits lands on the drawer's scrim, which is the drawer's own dismiss: over unsaved work it asks
 *    first. A step change can never drop a drawer's typing (insight 112's every-way-out law);
 *  - Next runs the walk's Continue over the step's cards (`checkStep`); a refusal opens that card's drawer with the
 *    refusal under its field. A chevron forward runs each passed step's check; Complete runs them all, then hands the
 *    draft to the store (the reveal's provisional-then-final pair, `IntakeApp`) and lands on Snapshot;
 *  - no live region above the cards (insight 035): what the answer still waits for shows on the last step, below its
 *    cards, as plain text (the provisional answer strip left setup; RightCapital shows no answer during setup), and with
 *    nothing missing the same box says so ("B9 has what it needs"): it never just disappears.
 *
 * SETUP READS NO ANSWER, so a drawer's Save here sends no recompute (the drawers get the store with `recompute` a no-op):
 * Complete's reveal is the first run, as the walk's terminal advance superseded every provisional run before it.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Check } from 'lucide-react'
import type { MemoryModel } from '@store/memoryModel'
import type { KeepStatus } from '@store/setupDraft'
import type { MissingItem } from '../../missingFactDoors'
import type { BalancesYear } from '../../resultSave'
import { currentEpochDay } from '../../scenarioFromDraft'
import { Button, cn } from '../../kit'
import { copy } from '../../copy'
import { CardsPage } from '../profile/CardsPage'
import { NetWorth } from '../profile/NetWorth'
import { useDrawerHost } from '../profile/drawerHost'
import type { DrawerTarget } from '../profile/profileView'
import { movesToYear } from '../profile/drawers/balancesFields'
import { SetupPeriodContext, type SetupPeriod } from '../profile/drawers/setupPeriod'
import { NewPlanDrawer } from './NewPlanDrawer'
import { StillNeeded } from './StillNeeded'
import { checkStep, checkSteps, LEFT_OVER_ITEM, missingBlock, REFUSED_ITEM, SETUP_STEPS, setupNames, setupNavLabel, setupPage, setupTitle, stepBlock, stepFinished, stepsBegun, type StepBlock } from './stepperView'

export interface StepperProps {
  readonly model: MemoryModel
  /** The spending period's provenance: a vault or an applied dev seed answered it (`IntakeApp`'s, as the walk had it). */
  readonly periodConfirmed: boolean
  /** A fresh plan: "Start a new plan" asks the two names first. */
  readonly askNames: boolean
  /** The names drawer dismissed: back where the new plan began (the cold start). */
  readonly onCancelNewPlan?: () => void
  /** Complete, with every step's check passed. */
  readonly onComplete: () => void
  /** What the browser holds of this setup (`setupDraft.ts`); absent once a plan is saved, and for a dev seed. */
  readonly keeping?: KeepStatus
  /** The step to open on (a setup picked up where it was left); the first step where absent or unknown. */
  readonly startAt?: string
  /** Called with each step as it opens. */
  readonly onStep?: (step: string) => void
  /** The balances' year frame (IntakeApp's `balancesYearFor`): on a re-walk of a saved plan, the Income step's
   *  inheritance or gift cards and drawers read it as the shell's do (R15, R17). Absent before any save. */
  readonly balancesYear?: BalancesYear
}

/** The chevron's shape, drawn on a layer under the step's words (never on the button: each button's own box is its cell,
 *  so no two controls overlap): an arrow tip on the right, a notch on the left (the first has no notch, the last no tip),
 *  1rem deep. A later step's layer reaches 14 px back under the step before it, so the tip sits in its notch with a 2 px
 *  stone line between. Hit-testing follows the shape: a press on a tip is that step's. */
function chevron(i: number, last: number): string {
  if (i === 0) return 'left-0 [clip-path:polygon(0_0,calc(100%_-_1rem)_0,100%_50%,calc(100%_-_1rem)_100%,0_100%)]'
  if (i === last) return '-left-3.5 [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,1rem_50%)]'
  return '-left-3.5 [clip-path:polygon(0_0,calc(100%_-_1rem)_0,100%_50%,calc(100%_-_1rem)_100%,0_100%,1rem_50%)]'
}

/** Which edges of the strip have steps beyond them: the edge fades there (a mask, a stylesheet class: CSP-safe). */
function markFade(strip: HTMLElement): void {
  const start = strip.scrollLeft > 1
  const end = strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1
  const fade = start && end ? 'both' : start ? 'start' : end ? 'end' : null
  if (fade === null) delete strip.dataset['fade']
  else strip.dataset['fade'] = fade
}

function StepBar({ index, finished, onGo }: { readonly index: number; readonly finished: readonly boolean[]; readonly onGo: (to: number) => void }) {
  const stripRef = useRef<HTMLElement>(null)
  // The phone's strip scrolls itself (never the page) to bring the current step in.
  useLayoutEffect(() => {
    const strip = stripRef.current
    const here = strip?.querySelector<HTMLElement>('[aria-current="step"]')
    if (strip === null || here === null || here === undefined) return
    strip.scrollLeft = Math.max(0, here.offsetLeft - (strip.clientWidth - here.offsetWidth) / 2)
    markFade(strip)
  }, [index])
  useLayoutEffect(() => {
    const strip = stripRef.current
    if (strip === null) return
    const mark = () => markFade(strip)
    strip.addEventListener('scroll', mark, { passive: true })
    window.addEventListener('resize', mark)
    return () => {
      strip.removeEventListener('scroll', mark)
      window.removeEventListener('resize', mark)
    }
  }, [])
  const last = SETUP_STEPS.length - 1
  return (
    <nav
      ref={stripRef}
      aria-label={copy.setupStepsLabel}
      className={cn(
        'overflow-x-auto',
        'data-[fade=start]:[mask-image:linear-gradient(to_right,transparent,#000_3rem)]',
        'data-[fade=end]:[mask-image:linear-gradient(to_left,transparent,#000_3rem)]',
        'data-[fade=both]:[mask-image:linear-gradient(to_right,transparent,#000_3rem,#000_calc(100%_-_3rem),transparent)]',
      )}
      data-setup-steps=""
    >
      <ol className="flex min-w-max border border-stone-300 bg-stone-300 wide:min-w-0">
        {SETUP_STEPS.map((s, i) => {
          const passed = i < index
          const done = finished[i] === true
          const here = i === index
          return (
            <li key={s} className="flex flex-1">
              <button
                type="button"
                aria-current={here ? 'step' : undefined}
                data-setup-step-state={done ? 'done' : passed ? 'passed' : here ? 'current' : 'next'}
                onClick={() => onGo(i)}
                className={cn(
                  // `relative`: the step's sr-only "done" is positioned inside its own button, so the strip's sideways scroll
                  // clips it (positioned off the page's own box, it widened the phone's page past the window).
                  'relative flex min-h-12 w-full min-w-[9rem] cursor-pointer items-center gap-2 py-2 pr-6 text-body whitespace-nowrap compact:min-h-11',
                  i === 0 ? 'pl-4' : 'pl-8',
                  passed || here ? 'text-bg' : 'text-stone-600 hover:text-stone-900',
                  here ? 'font-semibold' : 'font-regular',
                  'focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-bg',
                  !(passed || here) && 'focus-visible:outline-blue-ink',
                )}
              >
                <span aria-hidden="true" className={cn('absolute inset-y-0 right-0', passed || here ? 'bg-plum' : 'bg-bg', chevron(i, last))} />
                <span aria-hidden="true" className="relative flex size-6 shrink-0 items-center justify-center rounded-full border border-current text-label tabular-nums">
                  {done ? <Check size={14} strokeWidth={2} /> : i + 1}
                </span>
                <span className="relative">{setupNavLabel(s)}</span>
                {done ? <span className="sr-only">{` ${copy.setupStepDone}`}</span> : null}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function Stepper({ model, periodConfirmed, askNames, onCancelNewPlan, onComplete, keeping, startAt, onStep, balancesYear }: StepperProps) {
  const snapshot = useSyncExternalStore(model.subscribe, model.getSnapshot)
  const draft = snapshot.draft
  const [index, setIndex] = useState(() => Math.max(0, SETUP_STEPS.findIndex((id) => id === startAt)))
  // How many steps he has worked on: each names what it still needs under its cards, from its first saved card on, and
  // when he comes back to it (Briggsy's sit-down, note 35). Next still never stops him.
  const [begun, setBegun] = useState(() => stepsBegun(draft, index))
  // Setup reads no answer (the header): the drawers' store sends no recompute. The names drawer gets this one; a card's
  // drawer gets the next, whose every write (a Save, a Delete) marks the step worked on.
  const setupModel = useMemo<MemoryModel>(() => ({ ...model, recompute: async () => true }), [model])
  const cardModel = useMemo<MemoryModel>(
    () => ({
      ...setupModel,
      update: (mutate) => {
        setupModel.update(mutate)
        setBegun((n) => Math.max(n, index + 1))
      },
    }),
    [setupModel, index],
  )
  const step = SETUP_STEPS[index]!
  useEffect(() => onStep?.(step), [onStep, step])
  const [spendPeriodAnswered, setSpendPeriodAnswered] = useState(false)
  const period = useMemo<SetupPeriod>(
    () => ({ periodConfirmed, spendPeriodAnswered, markSpendPeriodAnswered: () => setSpendPeriodAnswered(true) }),
    [periodConfirmed, spendPeriodAnswered],
  )
  const headingRef = useRef<HTMLHeadingElement>(null)
  const host = useDrawerHost(useCallback(() => headingRef.current, []))
  // The names drawer: open on a fresh plan, then gone for good.
  const [names, setNames] = useState<'open' | 'closing' | 'gone'>(askNames ? 'open' : 'gone')
  const blocked = host.isOpen || names !== 'gone'

  // A step change: the new step at its own top, focus on its title (never while a drawer holds it: the drawer's own).
  const shown = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (names !== 'gone' || shown.current === index) return
    shown.current = index
    if (!host.isOpen) headingRef.current?.focus({ preventScroll: true })
    if (typeof window.scrollTo === 'function' && !navigator.userAgent.includes('jsdom')) window.scrollTo(0, 0)
  }, [index, names, host.isOpen])

  /** Once the drawer just opened is up, bring the part of it he was sent for into its view (focus stays on the title,
   *  which names the drawer). */
  const showInDrawer = (selector: string, block: 'center' | 'start') =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const part = document.querySelector(`[role="dialog"] ${selector}`)
        if (part instanceof HTMLElement && typeof part.scrollIntoView === 'function') part.scrollIntoView({ block })
      }),
    )
  /** A card's drawer at the field its check refuses (the refusal is the field's own description, read with it). */
  const openAtRefusal = (target: DrawerTarget, card?: string | null) => {
    host.open(target, card, { checkAtOpen: true })
    showInDrawer('[aria-invalid="true"]', 'center')
  }
  /** A refusal: its step, and its card's drawer opened at it. */
  const land = (block: StepBlock) => {
    const at = SETUP_STEPS.indexOf(block.step)
    if (at !== index) setIndex(at)
    if (block.target !== null) openAtRefusal(block.target, block.card)
  }
  /** A name in the box, opened over the step he is on. */
  const openItem = (item: MissingItem) => {
    if (item.door === null) return
    if (item.id === REFUSED_ITEM) return openAtRefusal(item.door)
    host.open(item.door)
    // The question sits under the whole money picture: at the drawer's top he would not see what he pressed.
    if (item.id === LEFT_OVER_ITEM) showInDrawer('[data-left-over-seat]', 'start')
  }
  const go = (to: number) => {
    // It always moves (Briggsy, 2026-12-19): a blank waits on the last step's list, and a wrong figure was refused in its
    // own drawer.
    if (blocked || to === index || to < 0 || to >= SETUP_STEPS.length) return
    setBegun((n) => Math.max(n, to))
    setIndex(to)
  }
  const complete = () => {
    if (blocked) return
    const block = checkSteps(model, 0, SETUP_STEPS.length, period)
    if (block !== null) {
      land(block)
      return
    }
    onComplete()
  }

  const page = setupPage(draft, step, balancesYear, movesToYear(draft, currentEpochDay()) !== null)
  const names2 = setupNames(draft)
  const last = index === SETUP_STEPS.length - 1
  // Each step so far, checked: Complete opens the plan only past every one, and the box beside it says so only then
  // (stepperView's D2).
  const refusals = SETUP_STEPS.map((s, i) => (i <= index ? checkStep(model, s, period) : null))
  const box = last ? missingBlock(draft, refusals.find((r) => r !== null) ?? null) : index < begun ? stepBlock(draft, step, refusals[index] ?? null) : null
  // The step he is on takes its ✓ the moment it is done, as a passed one does. Not done: a fact of its own missing, Family
  // unanswered so B9 may ask it more, OR its own check now refusing (an edit on a later step can re-arm an earlier one: a
  // switch to working on Goals owes W on Expenses), so a ✓ drops again (the review's D5).
  const finished = SETUP_STEPS.map((s, i) => i <= index && stepFinished(draft, s) && refusals[i] === null)
  return (
    <SetupPeriodContext.Provider value={period}>
      <div className="rc-root flex min-h-svh w-full flex-col bg-bg" data-setup="">
        <header className="w-full border-b border-stone-300 bg-bg">
          <div className="mx-auto flex min-h-12.5 max-w-[90rem] items-stretch gap-4 px-4 wide:px-10 compact:min-h-12">
            <span className="flex shrink-0 items-center gap-1 text-chart-title font-semibold whitespace-nowrap text-plum">
              <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-control bg-plum text-label font-semibold text-bg">
                {copy.shellMark}
              </span>
              <span className="sr-only laptop:not-sr-only">{copy.appTitle}</span>
            </span>
            {names2.length > 0 ? (
              <p className="flex min-w-0 flex-col justify-center text-label text-stone-600" data-setup-names="">
                {names2.map((n, i) => (
                  <span key={i} className="wrap-anywhere">
                    {n}
                  </span>
                ))}
              </p>
            ) : null}
          </div>
        </header>
        <main className="flex flex-1 flex-col" data-setup-step={step}>
          <div className="mx-auto w-full max-w-[90rem] px-4 pt-6 wide:px-10 wide:pt-10 compact:pt-5">
            <StepBar index={index} finished={finished} onGo={go} />
          </div>
          <div key={step} className="flex flex-1 flex-col transition-opacity duration-200 starting:opacity-0 motion-reduce:duration-100">
            {page.kind === 'cards' ? (
              <CardsPage screen={`setup-${step}`} title={setupTitle(step)} headingRef={headingRef} view={page.view} selected={host.selected} onOpen={host.open} />
            ) : (
              <NetWorth screen={`setup-${step}`} title={setupTitle(step)} headingRef={headingRef} view={page.view} selected={host.selected} onOpen={(t) => host.open(t)} />
            )}
          </div>
          {box !== null ? <StillNeeded lead={box.lead} groups={box.steps} lines={box.lines} onOpen={openItem} /> : null}
          <div
            inert={blocked}
            className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center justify-end gap-3 px-4 pt-6 pb-10 wide:px-10"
            data-setup-nav=""
          >
            {keeping !== undefined ? (
              <p
                role="status"
                className={cn('mr-auto max-w-[36rem] text-label', keeping === 'failed' || keeping === 'elsewhere' ? 'font-semibold text-stone-900' : 'text-stone-600')}
                data-setup-keeping={keeping}
              >
                {keeping === 'failed' ? copy.setupKeepFailed : keeping === 'elsewhere' ? copy.setupKeepElsewhere : copy.setupKept}
              </p>
            ) : null}
            {index > 0 ? (
              <Button variant="secondary" onClick={() => go(index - 1)}>
                {copy.setupPrevious}
              </Button>
            ) : null}
            {last ? (
              <Button variant="primary" onClick={complete}>
                {copy.setupComplete}
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => go(index + 1)}>
                {copy.setupNext}
              </Button>
            )}
          </div>
        </main>
        {host.render({ model: cardModel, readOnly: false, ...(balancesYear !== undefined ? { balancesYear } : {}) })}
        {names !== 'gone' ? (
          <NewPlanDrawer
            model={setupModel}
            open={names === 'open'}
            onStart={() => setNames('closing')}
            onCancel={() => {
              setNames('closing')
              onCancelNewPlan?.()
            }}
            onClosed={() => setNames('gone')}
            finalFocus={() => headingRef.current}
          />
        ) : null}
      </div>
    </SetupPeriodContext.Provider>
  )
}
