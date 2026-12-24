/**
 * src/ui/screens/profile/drawers/OwnRatesDrawer.tsx: his own growth and inflation, opened from Settings → Return assumptions
 * alone. Never in setup, never owed: a blank box keeps B9's own figure. Before inflation in, with the figure after it under
 * each box as he types. The pure half is `ownRatesFields.ts`.
 */
import { useEffect, useRef, useState } from 'react'
import { afterInflation, beforeInflation, inflationTakenOff, marketFor, withoutMinusZero } from '@intake/ownRates'
import { formatPercent } from '@intake/moneyFormat'
import { Button, DrawerFields, PercentInput } from '../../../kit'
import { cashReturnWords } from '../../../cashReturn'
import { copy, slots } from '../../../copy'
import { ProfileIcon } from '../profileIcons'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { BLANK_RATES, buildOwnRates, HISTORY_YEARS, ownRatesFormFrom, ratesOf, type OwnRatesForm } from './ownRatesFields'
import type { OwnRateField } from '@intake/ownRates'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const NO_REFUSALS = { fields: {}, elsewhere: [] } as const
const HELP = 'text-label text-stone-600'
const pct = (fraction: number, digits = 1): string => `${formatPercent(withoutMinusZero(fraction), digits)}%`

export function OwnRatesDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const [seed] = useState<OwnRatesForm>(() => ownRatesFormFrom(model.getSnapshot().draft))
  const edit = useDrawerEdit<OwnRatesForm, OwnRateField>(seed, open)
  const { form, check, set } = edit
  const inflation = inflationTakenOff(ratesOf(form))
  const own = marketFor({})
  // Clear draws the boxes afresh, so text a box could not read goes too, and focus lands on the first one.
  const [clears, setClears] = useState(0)
  const boxes = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (clears > 0) boxes.current?.querySelector('input')?.focus()
  }, [clears])
  const clear = () => {
    edit.patch(BLANK_RATES)
    edit.setCheck(NO_REFUSALS)
    setClears((n) => n + 1)
  }
  const growth = (field: 'stockPct' | 'bondPct', b9: number): string => {
    const entered = form[field]
    return entered === undefined ? slots.ownRatesBlank(pct(beforeInflation(b9, inflation) / 100, 2), pct(b9)) : slots.ownRatesAfter(pct(afterInflation(entered * 100, inflation)), pct(b9))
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
    </ProfileDrawer>
  )
}
