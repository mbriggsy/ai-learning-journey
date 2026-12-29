/**
 * src/ui/screens/profile/drawers/BalancesDrawer.tsx: every account's balance on one list (the build menu's "Fresh balances,
 * and moving your plan to the new year", 2026-12-23), opened from Net Worth, the line beside an answer that uses old
 * balances, and the re-entry gate's Update. Draws `balancesFields.ts`'s rows and decides nothing: each account's name, its
 * last balance with the day it was entered, and a BLANK box (one for each line and one for cash where the account lists
 * what it holds). In the plan's own year a blank box keeps its balance and its date. Under an inherited IRA's name, a move
 * to a later year says B9 asks for its yearly figures after it: those have their own questions, in its own drawer.
 *
 * IN A LATER YEAR THAN THE PLAN'S FIRST, Save moves the plan, and owes every box first. The title, Save's own word and a
 * short block at the top say so before he presses it: what moves, what stays as he entered it, what the new year puts
 * against another card (`moveChecks`), which costs have ended, and what is asked again. A read-only tab saves nothing, so
 * it says none of this.
 *
 * TODAY IS READ ONCE, at open: the year the title names is the year Save moves the plan to, and the day it dates by.
 */
import { useId, useState } from 'react'
import { lineDisplayName } from '@intake/budgetLines'
import { formatMoney } from '@intake/moneyFormat'
import { accountName } from '../../investment/investmentView'
import { depositChangesReachedBy, keptDepositsPassedBy, linesPassedBy, payChangesReachedBy } from '@store/setupDraft'
import { MoneyInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { currentEpochDay } from '../../../scenarioFromDraft'
import { capFirst, tablePerson } from '../../../workbench/tableRun'
import { lateIn, runsOn, spoken } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { balanceRows, balancesNotes, buildBalancesEdit, formatEpochDay, moveChecks, movesToYear, type BalanceBox, type BalanceBoxId, type BalanceRow, type BalancesForm } from './balancesFields'
import { figuresToCheck } from '../../../planMove'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

/** Every box blank: what the drawer opens on, always. */
const BLANK: BalancesForm = {}

/** No rule in `validateDraft` reads a balance; the account's own rule tree refuses it (`buildBalancesEdit`). */
const NO_RULE_FIELD = () => null

/** An account's last balance and its day, in words. */
const wasWords = (row: BalanceRow): string =>
  row.was === undefined ? copy.profileNotAnswered : slots.balancesRowWas(formatMoney(row.was), row.asOf === undefined ? null : formatEpochDay(row.asOf))

export function BalancesDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus, balancesYear }: DrawerBodyProps) {
  const [opened] = useState(() => spoken(model.getSnapshot().draft))
  const late = lateIn(opened)
  const [today] = useState(() => currentEpochDay())
  const [rows] = useState(() => balanceRows(opened))
  const edit = useDrawerEdit<BalancesForm, BalanceBoxId>(BLANK, open)
  const { form, check, set } = edit
  const ids = useId()
  const moveTo = readOnly ? null : movesToYear(opened, today)
  // Read once, on the plan at open: the drawer is modal, so nothing moves it underneath.
  const [move] = useState(() => (moveTo === null ? null : { checks: moveChecks(opened, moveTo), passed: linesPassedBy(opened, moveTo).map(lineDisplayName), whatIfs: keptDepositsPassedBy(opened, moveTo), deposits: depositChangesReachedBy(opened, moveTo).map((a) => accountName(opened, a)), pay: payChangesReachedBy(opened, moveTo).map((i) => tablePerson(opened, i, 0, 0).possessive) }))
  const [notes] = useState(() => (readOnly ? [] : balancesNotes(opened, moveTo ?? opened.startCalendarYear)))

  const enter = (row: BalanceRow, box: BalanceBox, value: number | undefined) => {
    set(box.id, { [box.id]: value })
    // The account's own refusal stands on its first filled box, so an edit beside it answers it. "Every line" stands on
    // the blank ones, and once the whole account is blank again nothing there is owed (a move owes every box, always).
    const now = edit.read()
    const blank = moveTo === null && row.boxes.every((b) => now[b.id] === undefined)
    for (const b of row.boxes) if (b.id !== box.id && (blank || now[b.id] !== undefined)) set(b.id, {})
  }
  const boxOf = (row: BalanceRow, box: BalanceBox) => (
    <MoneyInput
      key={box.id}
      label={box.label}
      {...(row.how === 'lines' && box.was !== undefined ? { description: slots.balancesBoxWas(formatMoney(box.was)) } : {})}
      describedByIds={`${ids}-was-${row.index}`}
      value={form[box.id]}
      invalidMessage={copy.profileInvalidMoney}
      readOnly={readOnly}
      {...(check.fields[box.id] !== undefined ? { error: check.fields[box.id] } : {})}
      onCommit={(value) => enter(row, box, value)}
    />
  )

  return (
    <ProfileDrawer
      open={open}
      title={moveTo === null ? copy.balancesDrawerTitle : slots.balancesMoveTitle(moveTo)}
      icon={<ProfileIcon icon="investment" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildBalancesEdit(d, edit.read(), today, balancesYear), NO_RULE_FIELD)
        if (!res.saved) {
          edit.setCheck(res.check)
          return false
        }
        return true
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      {...(moveTo === null ? {} : { saveLabel: slots.balancesMoveSave(moveTo) })}
      errors={check.elsewhere}
    >
      {moveTo === null || move === null ? null : (
        <div className="flex flex-col gap-2 border-l-4 border-plum pl-4 text-body text-stone-900" data-balances-move="">
          <p>{slots.balancesMoveIntro(opened.startCalendarYear, moveTo)}</p>
          <p>{slots.balancesMoveCheck(moveTo, figuresToCheck(runsOn(opened), false))}</p>
          {move.checks.map((line) => (
            <p key={line} data-balances-check="">
              {line}
            </p>
          ))}
          {move.passed.length > 0 ? <p data-balances-passed="">{slots.balancesMovePassed(move.passed, moveTo)}</p> : null}
          {move.pay.length > 0 ? <p data-balances-pay-changed="">{slots.balancesMovePay(move.pay, moveTo)}</p> : null}
          {move.deposits.length > 0 ? <p data-balances-deposits-changed="">{slots.balancesMoveDeposits(move.deposits, moveTo)}</p> : null}
          {move.whatIfs.length > 0 ? <p data-balances-whatifs-passed="">{slots.balancesMoveWhatIfs(move.whatIfs, moveTo)}</p> : null}
          <p>{copy.balancesMoveAsks}</p>
          {opened.savedRecommendation !== undefined ? <p>{copy.balancesMoveRecommendation}</p> : null}
        </div>
      )}
      {rows.length === 0 ? (
        <p className="text-body text-stone-600">{moveTo === null ? copy.balancesNoAccounts : copy.balancesNoAccountsMove}</p>
      ) : (
        <>
          {readOnly || (moveTo !== null && notes.length === 0) ? null : (
            <div className="flex flex-col gap-1 text-body text-stone-600" data-balances-notes="">
              {moveTo === null ? <p>{copy.balancesDrawerIntro}</p> : null}
              {notes.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
          <ul className="flex flex-col divide-y divide-stone-300 border-y border-stone-300">
            {rows.map((row) => (
              <li key={row.index}>
                <div
                  role="group"
                  aria-labelledby={`${ids}-name-${row.index}`}
                  className={row.how === 'one' ? 'grid grid-cols-1 items-center gap-x-6 gap-y-3 py-4 wide:grid-cols-2' : 'flex flex-col gap-3 py-4'}
                  data-balance-row={row.index}
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <h3 id={`${ids}-name-${row.index}`} className="text-body font-semibold break-words text-stone-900">
                      {late === null ? row.name : capFirst(row.name)}
                    </h3>
                    <p id={`${ids}-was-${row.index}`} className="text-label text-stone-600 tabular-nums" data-balance-was="">
                      {wasWords(row)}
                    </p>
                    {row.gone === true && late !== null ? <p className="text-label text-stone-600">{slots.leftElsewhere(tablePerson(opened, late, 0, 0).mid)}</p> : null}
                    {moveTo !== null && row.gone !== true && row.yearlyFor !== undefined && row.yearlyFor < moveTo ? (
                      <p className="text-label text-stone-600" data-balance-yearly="">
                        {copy.balancesYearlyAfterMove}
                      </p>
                    ) : null}
                  </div>
                  {row.how === 'one' ? (
                    <Fact stamp="account.valueToday">{row.boxes.map((box) => boxOf(row, box))}</Fact>
                  ) : (
                    <Fact stamp="account.valueToday account.holdings">
                      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-4 wide:grid-cols-2">{row.boxes.map((box) => boxOf(row, box))}</div>
                    </Fact>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </ProfileDrawer>
  )
}
