/**
 * src/ui/screens/profile/drawers/HomeSaleDrawer.tsx: one home sale's drawer (gap 5's U11; R1, R4, R11, R14, R15, R17;
 * KTD11), opened from its Income card, its Blueprint tile, or Add income's "Home sale". The fields in the decision tree's
 * order (`buildHomeSale`): a name, the year it closes, R17's question for a year in or before the balances' save year,
 * what it would sell for and, unless closed, what is kept to invest (the two today's-dollars figures, one row), what was
 * paid (its own dollars, its own row), whether it was the main home, and whether it was ever rented out or depreciated (a
 * yes is refused in place, at once: the tool can't price that sale). Each refusal shows under the field it names. Under the fields: R15's tax words where they stand,
 * the read-back in the household's own numbers (the money, the gain and its parts, the state, the housing sentence) and
 * the estimate line. Delete removes the sale.
 *
 * A closed sale (R17) hides the kept question: its money is in the balances. Answering yes clears any kept figure, so
 * answering no again, or moving the year past the save year, brings the question back blank (the plan's U11, step 3).
 */
import { useId, useState } from 'react'
import { freshStableId, idsInUse } from '@shared/stableIds'
import { asksSaleClosedBySave, homeSaleFormFrom, type HomeSaleForm } from '@intake/oneTimeInflow'
import { saleCostsOf } from '@intake/saleCosts'
import { ChoiceGroup, DrawerFields, MoneyInput, TextInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { speaksToOne } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import {
  beforePlanWords,
  buildSale,
  countedCareSale,
  paidLateLine,
  deleteOneTime,
  homeAlsoKept,
  homeSaleDrawerFlag,
  homeSaleFormClosed,
  homeSaleReadBackLines,
  asksSaleCosts,
  saleDeleteNote,
  nextHomeGap,
  nextHomeWords,
  oneTimeContext,
  storedSaleAt,
  type HomeSaleDrawerField,
} from './oneTimeFields'
import { commitEdit, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

/** No rule in `validateDraft` reads a sale's fields (U10: every sale bound is its tree's), so no rule field maps here. */
const NO_RULE_FIELD = () => null

type YesNo = 'yes' | 'no'
const yesNo = (v: boolean | undefined): YesNo | null => (v === undefined ? null : v ? 'yes' : 'no')

export function HomeSaleDrawer({
  at,
  model,
  open,
  readOnly,
  leaveAsk,
  onClose,
  onClosed,
  finalFocus,
  balancesYear,
}: DrawerBodyProps & { readonly at: { readonly index: number } | 'new' }) {
  const [opened] = useState(() => model.getSnapshot().draft)
  const index = at === 'new' ? ('new' as const) : at.index
  const stored = storedSaleAt(opened, index)
  const ctx = oneTimeContext(opened, balancesYear)
  const [seed] = useState<HomeSaleForm>(() => homeSaleFormFrom(stored, stored === undefined ? undefined : saleCostsOf(opened, stored.id)))
  // A new sale's id, minted once per open (never shared with any id the plan holds).
  const [id] = useState(() => stored?.id ?? freshStableId(idsInUse(opened)))
  const edit = useDrawerEdit<HomeSaleForm, HomeSaleDrawerField>(seed, open)
  const { form, check, set } = edit
  const paidHelpId = useId()
  const err = (k: HomeSaleDrawerField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  const title = stored !== undefined ? stored.name : copy.homeSaleNewTitle
  // A saved sale the plan has moved past can't be kept, closed or not: its two ways on are said, and nothing is asked.
  const passed = stored === undefined || form.year === undefined ? null : beforePlanWords(opened, { ...stored, year: form.year })
  const asked = passed === null && asksSaleClosedBySave(form.year, ctx.saveYear)
  const closed = homeSaleFormClosed(form, ctx)
  const flag = passed ?? homeSaleDrawerFlag(form, ctx)
  const deleteNote = index === 'new' ? null : saleDeleteNote(opened, index)
  const lines = homeSaleReadBackLines(opened, form, ctx, id)
  // R4's last question refuses a yes in place, at once: no answer below can make such a sale's tax right.
  const cantAdd = form.rentedOrDepreciated === true
  const rentedError = cantAdd ? { error: copy.errOneTimeRentedYes } : err('rentedOrDepreciated')
  return (
    <ProfileDrawer
      open={open}
      title={title}
      icon={<ProfileIcon icon="home-sale" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        // A new sale lands at the list's end: its card takes focus when the drawer closes.
        const landing = index === 'new' ? (model.getSnapshot().draft.oneTimeInflows?.length ?? 0) : index
        const res = saveEdit(model, (d) => buildSale(d, index, edit.read(), oneTimeContext(d, balancesYear), id), NO_RULE_FIELD)
        if (!res.saved) {
          edit.setCheck(res.check)
          return false
        }
        onClose(`one-time-${landing}`)
        return false
      }}
      {...(index === 'new' || readOnly
        ? {}
        : {
            ...(deleteNote !== null ? { deleteNote } : {}),
            onDelete: () => {
              const before = model.getSnapshot().draft
              commitEdit(model, before, deleteOneTime(before, index))
              onClose(null, { deleted: true })
            },
          })}
      onClose={() => onClose(index === 'new' ? null : undefined)}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      {/* The care card's box already sells the home: said before he fills in a sale Save would refuse. */}
      {countedCareSale(opened) ? <p className="text-body text-stone-900">{speaksToOne(opened) ? copy.errSaleBesideCareOne : copy.errSaleBesideCare}</p> : null}
      {homeAlsoKept(opened).map((line) => (
        <p key={line} className="text-body text-stone-900" data-home-sale-also-kept="">
          {line}
        </p>
      ))}
      <DrawerFields>
        <Fact stamp="inflow.name">
          <TextInput
            label={copy.oneTimeNameLabel}
            description={copy.homeSaleNameHelp}
            value={form.name}
            maxLength={80}
            readOnly={readOnly}
            {...err('name')}
            onCommit={(name) => set('name', { name })}
          />
        </Fact>
        <Fact stamp="inflow.year">
          <WholeInput
            label={copy.homeSaleYearFieldLabel}
            description={slots.oneTimeYearHelp(ctx.range.first, ctx.range.last)}
            value={form.year}
            invalidMessage={copy.profileInvalidYear}
            readOnly={readOnly}
            {...err('year')}
            // A year past the save year asks no R17 question: an earlier "closed" answer goes, so returning asks afresh.
            onCommit={(year) => set('year', !asksSaleClosedBySave(year, ctx.saveYear) && form.arrivedBySave !== undefined ? { year, arrivedBySave: undefined } : { year })}
          />
        </Fact>
        {asked ? (
          <Fact stamp="inflow.closed">
            <ChoiceGroup<YesNo>
              // Balances entered now (a plan never saved, or balances changed since its save): asked in the present tense.
              legend={ctx.balancesNow ? copy.homeSaleClosedLegendNow : slots.homeSaleClosedLegend(ctx.saveYear)}
              description={ctx.balancesNow ? copy.homeSaleClosedHelpNow : copy.homeSaleClosedHelp}
              name="home-sale-closed"
              items={[
                { value: 'yes', label: ctx.balancesNow ? copy.homeSaleClosedYesNow : copy.homeSaleClosedYes },
                { value: 'no', label: copy.homeSaleClosedNo },
              ]}
              value={yesNo(form.arrivedBySave)}
              className="wide:col-span-2"
              disabled={readOnly}
              required
              {...err('arrivedBySave')}
              // A yes clears any kept figure: a closed sale keeps nothing new, and a later "no" asks it afresh.
              onValueChange={(v) => set('arrivedBySave', v === 'yes' ? { arrivedBySave: true, amountReal: undefined, nextHomeReal: undefined } : { arrivedBySave: false })}
            />
          </Fact>
        ) : null}
        <Fact stamp="inflow.soldForReal">
          <MoneyInput
            label={copy.homeSaleSoldForLabel}
            description={copy.homeSaleSoldForHelp}
            value={form.soldForReal}
            invalidMessage={copy.profileInvalidMoney}
            readOnly={readOnly}
            {...err('soldForReal')}
            onCommit={(soldForReal) => set('soldForReal', { soldForReal })}
          />
        </Fact>
        {/* The two today's-dollars figures side by side, then the next home on its own row (net worth's alone); the price paid, in its own dollars with its long help, its own row. */}
        {closed ? null : (
          <Fact stamp="inflow.amountReal">
            <MoneyInput
              label={copy.homeSaleKeptLabel}
              description={lines.keptHelp}
              value={form.amountReal}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              {...err('amountReal')}
              onCommit={(amountReal) => set('amountReal', { amountReal })}
            />
          </Fact>
        )}
        {closed ? <p className="text-body text-stone-900 wide:col-span-2">{nextHomeWords(opened)}</p> : (
          <Fact stamp="inflow.nextHomeReal">
            <MoneyInput
              label={copy.homeSaleNextLabel}
              description={copy.homeSaleNextHelp}
              value={form.nextHomeReal}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              className="wide:col-span-2"
              {...err('nextHomeReal')}
              onCommit={(nextHomeReal) => set('nextHomeReal', { nextHomeReal })}
            />
          </Fact>
        )}
        {/* The two homes' yearly costs, saved as purchases that follow the sale's year (`saleCosts.ts`). */}
        {!asksSaleCosts(opened, form, ctx, id) ? null : (
          <>
            <Fact stamp="purchase.amount">
              <MoneyInput
                label={copy.homeSaleCostBeforeLabel}
                description={copy.homeSaleCostBeforeHelp}
                value={form.costBeforeReal}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                {...err('costBeforeReal')}
                onCommit={(costBeforeReal) => set('costBeforeReal', { costBeforeReal })}
              />
            </Fact>
            <Fact stamp="purchase.amount">
              <MoneyInput
                label={copy.homeSaleCostAfterLabel}
                description={copy.homeSaleCostAfterHelp}
                value={form.costAfterReal}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                {...err('costAfterReal')}
                onCommit={(costAfterReal) => set('costAfterReal', { costAfterReal })}
              />
            </Fact>
          </>
        )}
        <Fact stamp="inflow.paidDollars">
          <div className="flex flex-col gap-1 wide:col-span-2">
            <MoneyInput
              label={copy.homeSalePaidLabel}
              describedByIds={paidHelpId}
              value={form.paidDollars}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              {...err('paidDollars')}
              onCommit={(paidDollars) => set('paidDollars', { paidDollars })}
            />
            <div id={paidHelpId}>
              <HelpList lead={copy.homeSalePaidHelp} items={[copy.homeSalePaidOffCredit, copy.homeSalePaidOffDamage, copy.homeSalePaidOffRolled]} />
              {paidLateLine(opened) === null ? null : <p className="text-label text-stone-600">{paidLateLine(opened)}</p>}
            </div>
          </div>
        </Fact>
        <Fact stamp="inflow.mainHome">
          <ChoiceGroup<YesNo>
            legend={speaksToOne(opened) ? copy.homeSaleMainHomeLegend : copy.homeSaleMainHomeLegendCouple}
            description={copy.homeSaleMainHomeHelp}
            name="home-sale-main-home"
            items={[
              { value: 'yes', label: copy.profileYes },
              { value: 'no', label: copy.profileNo },
            ]}
            value={yesNo(form.mainHome)}
            className="wide:col-span-2"
            disabled={readOnly}
            required
            {...err('mainHome')}
            onValueChange={(v) => set('mainHome', { mainHome: v === 'yes' })}
          />
        </Fact>
        <ChoiceGroup<YesNo>
          legend={copy.homeSaleRentedLegend}
          name="home-sale-rented"
          items={[
            { value: 'yes', label: copy.profileYes },
            { value: 'no', label: copy.profileNo },
          ]}
          value={yesNo(form.rentedOrDepreciated)}
          className="wide:col-span-2"
          disabled={readOnly}
          required
          {...rentedError}
          onValueChange={(v) => set('rentedOrDepreciated', { rentedOrDepreciated: v === 'yes' })}
        />
      </DrawerFields>
      {/* Every line below says what the plan does with this sale. A sale B9 can't add draws none of them: it said the tax
          can't be worked out, then printed one (his sit-down's note 42). */}
      {cantAdd ? null : (
        <>
          {flag !== null ? (
            <p className="border-l-2 border-stone-900 pl-3 text-body text-stone-900" data-one-time-flag="">
              {flag}
            </p>
          ) : null}
          {/* A sale the plan has moved past: only its two ways on. What this home and the next one cost, and what paid for them,
              is in the balances he entered since, and a new year brings each line back. */}
          {passed !== null ? null : (
            <>
              {lines.money !== null ? (
                <p className="text-body text-stone-900 tabular-nums" data-home-sale-money="">
                  {lines.money}
                </p>
              ) : null}
              {nextHomeGap(form).map((line) => (
                <p key={line} className="text-body text-stone-900 tabular-nums" data-home-sale-next-gap="">
                  {line}
                </p>
              ))}
              {/* A loan still charging after the sale year (b9-56): never ended by the sale, so it is named here. */}
              {lines.loans.map((line, k) => (
                <p key={k} className="text-body text-stone-900 tabular-nums" data-home-sale-loan="">
                  {line}
                </p>
              ))}
              {lines.gain.map((line, k) => (
                <p key={k} className="text-body text-stone-900 tabular-nums" data-home-sale-gain="">
                  {line}
                </p>
              ))}
              {lines.state.map((line, k) => (
                <p key={k} className="text-body text-stone-900" data-home-sale-state="">
                  {line}
                </p>
              ))}
              <p className="text-body text-stone-900" data-home-sale-housing="">
                {lines.housing}
              </p>
              {/* D7's unknowable is a sale still ahead: a closed sale's price is known (U11's Caddie pre-walk). */}
              {closed ? null : (
                <p className="text-label text-stone-600" data-one-time-estimate="">
                  {copy.homeSaleEstimateNote}
                </p>
              )}
            </>
          )}
        </>
      )}
    </ProfileDrawer>
  )
}
