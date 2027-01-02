/**
 * src/ui/screens/profile/drawers/LaterStopDrawers.tsx: Income's "Retirement age" (`docs/plans/features/typed-stop-ages.md`, U5; it
 * holds the separate-stops build's question of who works longer) and Goals' "Retirement accounts before 59½" (that build's U4).
 * Each opens on what the plan does today. The pure half is `laterStopFields.ts`.
 */
import { useId, useRef, useState } from 'react'
import { useGestureHold } from '@intake/gestureHold'
import { hasOtherCover, KIND_TO_BUCKET } from '@intake/intakeMap'
import { annualOf, periodWords, rereadOrBlank, shownIn } from '@intake/entryPeriod'
import { bothWork, firstStopSpendingWords, retirementOpensIn, typedStopsFor, workingPeople } from '@intake/laterStop'
import type { SpendingStart } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { Button, ChoiceGroup, DrawerFields, MoneyInput, Select, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { lateIn, runsOn, speaksToOne, spoken } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { firstToStop } from '../profileView'
import { laterJobNotes, lastToStop, stopWords } from '../stopWords'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import {
  buildHold,
  buildRetirementAge,
  holdFormFrom,
  laterAnswers,
  noStops,
  NO_STOP,
  retirementAgeFormFrom,
  stopWaysFrom,
  switchStopWay,
  withStops,
  type HoldField,
  type HoldForm,
  type LaterStopField,
  type LaterStopForm,
  type RetirementAgeField,
  type RetirementAgeForm,
  type StopBoxes,
  type StopField,
  type StopWay,
  type StopWays,
} from './laterStopFields'
import { MONTH_ITEMS } from './loanFields'
import { PeriodChoice } from './PeriodChoice'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit, type DrawerEdit } from './useDrawerBuffer'

const ownNothing = (): null => null

const JOB_ITEMS = [
  { value: 'same', label: copy.laterStopJobSame },
  { value: 'smaller', label: copy.laterStopJobSmaller },
] as const satisfies readonly { value: 'same' | 'smaller'; label: string }[]

const COVER_ITEMS = [
  { value: 'yes', label: copy.laterStopCoversYes },
  { value: 'no', label: copy.laterStopCoversNo },
] as const satisfies readonly { value: 'yes' | 'no'; label: string }[]

const SPEND_ITEMS = [
  { value: 'first-stop', label: copy.laterStopSpendFirst },
  { value: 'second-stop', label: copy.laterStopSpendSecond },
] as const satisfies readonly { value: SpendingStart; label: string }[]

const HOLD_ITEMS = [
  { value: 'held', label: copy.retirementHoldYes },
  { value: 'open', label: copy.retirementHoldNo },
] as const satisfies readonly { value: 'held' | 'open'; label: string }[]

const WAY_ITEMS = [
  { value: 'age', label: copy.stopWayAge },
  { value: 'month', label: copy.stopWayMonth },
] as const satisfies readonly { value: StopWay; label: string }[]

const STOP_FIELDS = ['age0', 'month0', 'year0', 'age1', 'month1', 'year1'] as const satisfies readonly StopField[]

/** Income's Retirement age. Each person who works says when they plan to stop, by age or by month and year. With none entered it
 *  asks who works longer, as it always has; with stops in two different years, only what those two stops can't say. */
export function RetirementAgeDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const draft = model.getSnapshot().draft
  const [seed] = useState<RetirementAgeForm>(() => retirementAgeFormFrom(draft))
  const [ways, setWays] = useState<StopWays>(() => stopWaysFrom(draft))
  // Each Clear draws the boxes afresh, so text a box could not read goes too.
  const [clears, setClears] = useState(0)
  const stopsRef = useRef<HTMLDivElement>(null)
  const edit = useDrawerEdit<RetirementAgeForm, RetirementAgeField>(seed, open)
  const { form, check, set } = edit
  const said = spoken(draft)
  const working = workingPeople(draft).map((i) => (i === 0 ? 0 : 1))
  const two = bothWork(draft)
  const none = noStops(draft, form)
  const entered = withStops(said, form.stops)
  const typed = none ? undefined : typedStopsFor(entered)
  const whoItems = [
    { value: 'nobody', label: copy.laterStopNobody },
    { value: '0', label: tablePerson(draft, 0, 0, 0).label },
    { value: '1', label: tablePerson(draft, 1, 0, 0).label },
  ] as const satisfies readonly { value: 'nobody' | '0' | '1'; label: string }[]
  const err = (field: RetirementAgeField) => (check.fields[field] !== undefined ? { error: check.fields[field] } : {})
  // The two stops are held to each other (both or neither, and how far apart), so an edit to either forgives every box's refusal.
  const putStop = (i: 0 | 1, boxes: StopBoxes, kept: StopBoxes | undefined): void => {
    const now = edit.read()
    for (const field of STOP_FIELDS) set(field, {})
    edit.patch({ stops: i === 0 ? [boxes, now.stops[1]] : [now.stops[0], boxes], kept: i === 0 ? [kept, now.kept[1]] : [now.kept[0], kept] })
  }
  const enter = (i: 0 | 1, box: Partial<StopBoxes>): void => putStop(i, { ...edit.read().stops[i], ...box }, undefined)
  const switchWay = (i: 0 | 1, to: StopWay): void => {
    if (to === ways[i]) return
    const now = edit.read()
    const next = switchStopWay(draft.people[i]!, now.stops[i], now.kept[i])
    setWays(i === 0 ? [to, ways[1]] : [ways[0], to])
    putStop(i, next.boxes, next.kept)
  }
  const only = working.length === 1 ? tablePerson(said, working[0]!, 0, 0) : null
  const later = typed?.later?.personIndex
  const until = lastToStop(entered)?.until ?? ''
  // A press on the second person's choices commits the first one's box, whose line then lands above those choices: held until the
  // press has landed, or the choices move from under it and the first press is lost.
  const lines = useGestureHold(stopsRef, ([0, 1] as const).map((i) => stopWords(entered, i)))
  const notes = none || later !== undefined ? [] : laterJobNotes(entered)
  return (
    <ProfileDrawer
      open={open}
      title={copy.profileRetirementAgeName}
      icon={<ProfileIcon icon="salary" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        // A stop already passed on an untouched box saves: `own` names no box, and the plan runs with it (`RUNS_ANYWAY`, `drawerSave.ts`).
        const res = saveEdit(model, (d) => buildRetirementAge(d, seed, edit.read(), ways), ownNothing)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <div ref={stopsRef} tabIndex={-1} className="flex flex-col gap-6 outline-none" data-stops="">
        <p className="text-body text-stone-900">{only === null ? copy.stopIntroBoth : slots.stopIntroOne(only.mid, only.you)}</p>
        <Fact stamp="person.plannedStop">
          {working.map((i) => {
            const who = tablePerson(said, i, 0, 0)
            const boxes = form.stops[i]
            const words = lines[i]
            return (
              <div key={`${i}-${clears}`} role="group" aria-label={who.label} className="flex flex-col gap-3" data-stop-person={i}>
                <ChoiceGroup<StopWay> legend={slots.stopWhenLegend(who.mid, who.you)} name={`stop-way-${i}`} items={WAY_ITEMS} value={ways[i]} disabled={readOnly} onValueChange={(to) => switchWay(i, to)} />
                <DrawerFields>
                  {ways[i] === 'age' ? (
                    <WholeInput label={copy.stopBoxAge} value={boxes.age} invalidMessage={copy.profileInvalidAge} readOnly={readOnly} {...err(`age${i}`)} onCommit={(age) => enter(i, { age })} />
                  ) : (
                    <>
                      <Select<string>
                        label={copy.stopBoxMonth}
                        items={MONTH_ITEMS}
                        value={boxes.month === undefined ? null : String(boxes.month)}
                        placeholder={copy.profileChoose}
                        disabled={readOnly}
                        {...err(`month${i}`)}
                        onValueChange={(m) => enter(i, { month: Number(m) })}
                      />
                      <WholeInput label={copy.stopBoxYear} value={boxes.year} invalidMessage={copy.profileInvalidStopYear} readOnly={readOnly} {...err(`year${i}`)} onCommit={(year) => enter(i, { year })} />
                    </>
                  )}
                </DrawerFields>
                {words === undefined ? null : (
                  <p className="text-body text-stone-900" data-stop-line="">
                    {[words.sentence, ...(words.blankMonth !== undefined ? [words.blankMonth] : [])].join(' ')}
                  </p>
                )}
              </div>
            )
          })}
        </Fact>
        {readOnly || none ? null : (
          <Button
            variant="neutral"
            size="sm"
            className="self-start"
            onClick={() => {
              putStop(0, NO_STOP, undefined)
              putStop(1, NO_STOP, undefined)
              setClears((n) => n + 1)
              stopsRef.current?.focus()
            }}
          >
            {two ? copy.stopClearBoth : copy.stopClearOne}
          </Button>
        )}
      </div>
      {!two || (!none && later === undefined) ? (
        notes.map((line) => (
          <p key={line} className="text-body text-stone-900" data-stop-note="">
            {line}
          </p>
        ))
      ) : none ? (
        <Fact stamp="laterStop">
          <Fact stamp="stopTogether">
            <ChoiceGroup<'nobody' | '0' | '1'>
              legend={copy.laterStopWhoLegend}
              name="later-stop-who"
              vertical
              items={whoItems}
              value={form.who === undefined ? null : form.who === 'nobody' ? 'nobody' : form.who === 0 ? '0' : '1'}
              disabled={readOnly}
              onValueChange={(v) => set('who', { who: v === 'nobody' ? 'nobody' : v === '0' ? 0 : 1 })}
            />
          </Fact>
          {form.who === undefined || form.who === 'nobody' ? null : <LaterJob draft={draft} edit={edit} about={form.who} stopsSayWho={false} readOnly={readOnly} />}
        </Fact>
      ) : later === undefined ? null : (
        <Fact stamp="laterStop">
          <p className="border-t border-stone-300 pt-6 text-body text-stone-900" data-stop-later="">
            {laterLine(said, later, until)}
          </p>
          <LaterJob draft={draft} edit={edit} about={later} stopsSayWho readOnly={readOnly} />
        </Fact>
      )}
    </ProfileDrawer>
  )
}

/** "After Alex stops, Sam works until January 2034." */
function laterLine(d: ScenarioDraft, later: 0 | 1, until: string): string {
  const [first, last] = [tablePerson(d, later === 0 ? 1 : 0, 0, 0), tablePerson(d, later, 0, 0)]
  return slots.stopsLater(first.mid, first.you, last.mid, last.you, until)
}

/** What the later job is, for the one who keeps working (`about`). `stopsSayWho`: the two stops say who that is and for how long, so
 *  the years are not asked, and the job, its pay and its cover are about that person alone: saved about the other, they read as not
 *  answered. When Retirement expenses start is the household's, so it stays. */
function LaterJob({ draft, edit, about, stopsSayWho, readOnly }: { readonly draft: ScenarioDraft; readonly edit: DrawerEdit<RetirementAgeForm, RetirementAgeField>; readonly about: 0 | 1; readonly stopsSayWho: boolean; readonly readOnly: boolean }) {
  const payHelpId = useId()
  const { check } = edit
  const answersOf = (f: RetirementAgeForm): LaterStopForm => (stopsSayWho ? laterAnswers(f, about) : f)
  const form = answersOf(edit.form)
  const answer = (field: LaterStopField, p: Partial<LaterStopForm>): void => edit.set(field, stopsSayWho ? { ...answersOf(edit.read()), who: about, ...p } : p)
  const first = firstToStop(draft, about)
  return (
    <>
      {stopsSayWho ? null : (
        <DrawerFields>
          <WholeInput
            label={copy.laterStopYearsLabel}
            description={slots.laterStopYearsHelp(first)}
            value={form.years}
            invalidMessage={copy.profileInvalidYearOffset}
            readOnly={readOnly}
            {...(check.fields.years !== undefined ? { error: check.fields.years } : {})}
            onCommit={(years) => answer('years', { years })}
          />
        </DrawerFields>
      )}
      <ChoiceGroup<'same' | 'smaller'>
        legend={copy.laterStopJobLegend}
        name="later-stop-job"
        vertical
        items={JOB_ITEMS}
        value={form.job ?? null}
        disabled={readOnly}
        {...(check.fields.job !== undefined ? { error: check.fields.job } : {})}
        onValueChange={(v) => answer('job', { job: v })}
      />
      {form.job === 'smaller' ? (
        <>
          <DrawerFields>
            <PeriodChoice
              name="later-stop-pay-period"
              value={form.payPeriod}
              readOnly={readOnly}
              onPeriod={(payPeriod) => {
                const now = answersOf(edit.read())
                if (payPeriod !== now.payPeriod) answer('pay', { payPeriod, pay: rereadOrBlank(now.pay, now.payPeriod, payPeriod) })
              }}
            />
            <MoneyInput
              label={form.payPeriod === 'month' ? copy.laterStopPayLabelMonth : copy.laterStopPayLabel}
              description={periodWords(form.pay, form.payPeriod)}
              describedByIds={payHelpId}
              value={form.pay === undefined ? undefined : shownIn(form.pay, form.payPeriod)}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              {...(check.fields.pay !== undefined ? { error: check.fields.pay } : {})}
              onCommit={(v) => answer('pay', { pay: v === undefined ? undefined : annualOf(v, answersOf(edit.read()).payPeriod) })}
            />
          </DrawerFields>
          <p id={payHelpId} className="text-label text-stone-600">
            {copy.laterStopPayHelp}
          </p>
          {form.payPeriod === 'month' ? <p className="text-label text-stone-600">{copy.accountDepositPaychecks}</p> : null}
        </>
      ) : null}
      <ChoiceGroup<'yes' | 'no'>
        legend={copy.laterStopCoversLegend}
        name="later-stop-covers"
        vertical
        items={COVER_ITEMS}
        value={form.covers === undefined ? null : form.covers ? 'yes' : 'no'}
        disabled={readOnly}
        {...(check.fields.covers !== undefined ? { error: check.fields.covers } : {})}
        onValueChange={(v) => answer('covers', { covers: v === 'yes' })}
      />
      {form.covers === false ? <p className="text-label text-stone-600">{slots.laterStopCoversNoNote(first, form.spending === 'first-stop', hasOtherCover(draft))}</p> : null}
      <ChoiceGroup<SpendingStart>
        legend={copy.laterStopSpendLegend}
        name="later-stop-spending"
        vertical
        items={SPEND_ITEMS}
        value={form.spending ?? null}
        disabled={readOnly}
        onValueChange={(v) => answer('spending', { spending: v })}
      />
      {form.spending === 'second-stop' ? null : (
        <p className="text-label text-stone-600">{form.spending === undefined ? copy.laterStopSpendBlank : firstStopSpendingWords(draft, form.covers)}</p>
      )}
    </>
  )
}

/** What "No: leave them alone" means for this household: when each account opens, what pays until then and what stays open.
 *  The Roth line only where there is Roth money, or a planned conversion that makes some. */
function holdShutLines(draft: ScenarioDraft): readonly string[] {
  if (speaksToOne(draft)) return holdShutLinesForOne(draft)
  const opens = ([0, 1] as const).flatMap((i) => {
    const year = retirementOpensIn(draft, i)
    return year === undefined ? [] : [{ name: tablePerson(draft, i, 0, 0).label, year }]
  })
  const roth = draft.rothConversion !== undefined || draft.enteredAccounts.some((a) => KIND_TO_BUCKET[a.kind] === 'roth')
  return [
    opens.length === 0 ? copy.retirementHoldShutHelp : `${copy.retirementHoldShutHelp} ${slots.retirementHoldOpensIn(opens)}`,
    copy.retirementHoldShutBills,
    ...(roth ? [copy.retirementHoldShutRoth] : []),
    copy.retirementHoldShutStillOpen,
    copy.retirementHoldShutAfterDeath,
  ]
}

/** For the one left: the late one's accounts are theirs in the run, so every account opens in the year they turn 60. */
function holdShutLinesForOne(typed: ScenarioDraft): readonly string[] {
  const draft = runsOn(typed)
  const opens = retirementOpensIn(draft, 0)
  if (opens === undefined && draft.people[0]?.currentAge !== undefined) return [copy.retirementHoldOpenNowOne]
  const held = (a: ScenarioDraft['enteredAccounts'][number]): boolean => KIND_TO_BUCKET[a.kind] === 'pretax' || KIND_TO_BUCKET[a.kind] === 'roth'
  const late = lateIn(typed)
  const heldOf = late !== null && typed.enteredAccounts.some((a) => a.ownerIndex === late && held(a)) ? tablePerson(typed, late, 0, 0).possessive : null
  const roth = draft.rothConversion !== undefined || draft.enteredAccounts.some((a) => KIND_TO_BUCKET[a.kind] === 'roth')
  return [
    slots.retirementHoldShutHelpOne(opens),
    copy.retirementHoldShutBills,
    ...(roth ? [copy.retirementHoldShutRothOne] : []),
    copy.retirementHoldShutStillOpen,
    ...(heldOf !== null ? [slots.retirementHoldLateOne(heldOf)] : []),
  ]
}

export function RetirementHoldDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const draft = model.getSnapshot().draft
  const [seed] = useState<HoldForm>(() => holdFormFrom(draft))
  const edit = useDrawerEdit<HoldForm, HoldField>(seed, open)
  const helpId = useId()
  const help = edit.form.held ? holdShutLines(draft) : [copy.retirementHoldOpenHelp]
  return (
    <ProfileDrawer
      open={open}
      title={copy.retirementHoldName}
      icon={<ProfileIcon icon="retirement" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildHold(d, seed, edit.read()), ownNothing)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={edit.check.elsewhere}
    >
      <Fact stamp="retirementAccountsHeld">
        <ChoiceGroup<'held' | 'open'>
          legend={copy.retirementHoldLegend}
          name="retirement-hold"
          vertical
          items={HOLD_ITEMS}
          value={edit.form.held ? 'held' : 'open'}
          describedByIds={helpId}
          disabled={readOnly}
          onValueChange={(v) => edit.set('held', { held: v === 'held' })}
        />
      </Fact>
      <div id={helpId} className="flex flex-col gap-2 text-label text-stone-600" data-retirement-hold-help="">
        {help.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </ProfileDrawer>
  )
}
