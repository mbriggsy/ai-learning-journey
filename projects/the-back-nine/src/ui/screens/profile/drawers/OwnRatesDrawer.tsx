/**
 * src/ui/screens/profile/drawers/OwnRatesDrawer.tsx: his own growth and inflation, and what his funds and any adviser cost, opened
 * from Settings → Return assumptions, and at the cost from Net Worth's line under the accounts. Never in setup, never owed: a
 * blank rate keeps B9's own figure, and a blank cost takes nothing off. Before inflation and costs in, with the figure after
 * them under each box as he types. The pure half is `ownRatesFields.ts`.
 */
import { useEffect, useRef, useState } from 'react'
import { afterCosts, afterInflation, beforeInflation, inflationTakenOff, marketFor, withoutMinusZero } from '@intake/ownRates'
import { formatPercent } from '@intake/moneyFormat'
import { Button, DrawerFields, PercentInput } from '../../../kit'
import { cashReturnWords } from '../../../cashReturn'
import { copy, slots } from '../../../copy'
import { afterCostsPct } from '../../../ownRatesLine'
import { ProfileIcon } from '../profileIcons'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { BLANK_RATES, buildOwnRates, costOf, HISTORY_YEARS, ownRatesFormFrom, ratesOf, type OwnRatesBox, type OwnRatesForm } from './ownRatesFields'
import type { OwnRateField } from '@intake/ownRates'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const NO_REFUSALS = { fields: {}, elsewhere: [] } as const
const HELP = 'text-label text-stone-600'
const pct = (fraction: number, digits = 1): string => `${formatPercent(withoutMinusZero(fraction), digits)}%`

export function OwnRatesDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus, section }: DrawerBodyProps & { readonly section?: 'costs' }) {
  const [seed] = useState<OwnRatesForm>(() => ownRatesFormFrom(model.getSnapshot().draft))
  const edit = useDrawerEdit<OwnRatesForm, OwnRatesBox>(seed, open)
  const { form, check, set } = edit
  const inflation = inflationTakenOff(ratesOf(form))
  const own = marketFor({})
  // Clear draws the boxes afresh, so text a box could not read goes too, and focus lands on the first one.
  const [clears, setClears] = useState(0)
  const boxes = useRef<HTMLDivElement>(null)
  const costsHeading = useRef<HTMLHeadingElement>(null)
  const cost = costOf(form)
  useEffect(() => {
    if (clears > 0) boxes.current?.querySelector('input')?.focus()
  }, [clears])
  // Focus alone brings only the heading into view, at the foot of a laptop's drawer with its box still below the fold.
  const costsFirst = () => {
    costsHeading.current?.scrollIntoView?.({ block: 'start' })
    return costsHeading.current
  }
  const clear = () => {
    edit.patch(BLANK_RATES)
    edit.setCheck(NO_REFUSALS)
    setClears((n) => n + 1)
  }
  const growth = (field: 'stockPct' | 'bondPct', b9: number): string => {
    const entered = form[field]
    const after = entered === undefined ? b9 : afterInflation(entered * 100, inflation)
    const net = cost === undefined || cost <= 0 ? undefined : afterCostsPct(afterCosts(after, cost))
    return entered === undefined ? slots.ownRatesBlank(pct(beforeInflation(b9, inflation) / 100, 2), pct(b9), net) : slots.ownRatesAfter(pct(after), pct(b9), net)
  }
  const box = (field: OwnRateField, label: string, description: string) => (
    <PercentInput
      label={label}
      description={description}
      value={form[field]}
      invalidMessage={copy.ownRatesInvalid}
      readOnly={readOnly}
      {...(check.fields[field] !== undefined ? { error: check.fields[field] } : {})}
      onCommit={(v) => {
        // Growth's limits move with the inflation beside it, so a new inflation forgives every refusal, not only its own.
        if (field === 'inflationPct' && v !== form.inflationPct) edit.setCheck(NO_REFUSALS)
        set(field, { [field]: v })
      }}
    />
  )
  return (
    <ProfileDrawer
      open={open}
      title={copy.ownRatesTitle}
      icon={<ProfileIcon icon="mix-path" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildOwnRates(d, edit.read()), () => null)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
      {...(section === 'costs' ? { initialFocus: costsFirst } : {})}
    >
      <p className="text-body text-stone-900">{copy.ownRatesIntro}</p>
      <Fact stamp="ownRates">
        <div key={clears} ref={boxes}>
          <DrawerFields>
            {box('stockPct', copy.ownRatesStockLabel, growth('stockPct', own.stock.mean))}
            {box('bondPct', copy.ownRatesBondLabel, growth('bondPct', own.bond.mean))}
            {box('inflationPct', copy.ownRatesInflationLabel, form.inflationPct === undefined ? copy.ownRatesInflationBlank : copy.ownRatesInflationHeld)}
          </DrawerFields>
        </div>
      </Fact>
      {!readOnly && ratesOf(form) !== undefined ? (
        <div>
          <Button variant="secondary" size="sm" onClick={clear} data-own-rates-clear="">
            {copy.ownRatesClear}
          </Button>
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        {[copy.ownRatesAverage, slots.ownRatesHistory(HISTORY_YEARS.from, HISTORY_YEARS.to), copy.ownRatesSwings, slots.ownRatesCash(cashReturnWords()), copy.ownRatesHealth].map((line) => (
          <p key={line} className={HELP}>
            {line}
          </p>
        ))}
      </div>
      <section className="flex flex-col gap-4 border-t border-stone-300 pt-6" data-own-costs="">
        <h3 ref={costsHeading} tabIndex={-1} className="text-body font-semibold text-stone-900">
          {copy.ownCostsHeading}
        </h3>
        <Fact stamp="investingCostPct">
          <DrawerFields>
            <PercentInput
              label={copy.ownCostsLabel}
              description={cost === undefined ? copy.ownCostsBlank : cost > 0 ? copy.ownCostsHeld : copy.ownCostsZero}
              value={form.costPct}
              invalidMessage={copy.ownCostsInvalid}
              readOnly={readOnly}
              {...(check.fields.costPct !== undefined ? { error: check.fields.costPct } : {})}
              onCommit={(v) => set('costPct', { costPct: v })}
            />
          </DrawerFields>
        </Fact>
        <div className="flex flex-col gap-1.5">
          {[copy.ownCostsWhere, copy.ownCostsExample, copy.ownCostsCash].map((line) => (
            <p key={line} className={HELP}>
              {line}
            </p>
          ))}
        </div>
      </section>
    </ProfileDrawer>
  )
}
