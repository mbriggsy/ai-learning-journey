/**
 * src/ui/screens/profile/drawers/CareDrawer.tsx: Goals' Long-term care drawer (the build menu's Build 1, 2026-12-23;
 * RightCapital's Long-Term Care card). One section per person: the kind of care, its cost each year and the years it
 * lasts (`careFields.ts`). A drawer nobody has answered opens with RightCapital's default filled in, and nothing counts
 * until Save. The frame is `ProfileDrawer.tsx`.
 */
import { useState } from 'react'
import { longTermCareTrend } from '@engine/constants'
import { LONG_TERM_CARE_TYPICAL } from '@intake/referenceData'
import { DrawerFields, MoneyInput, Select } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { ProfileIcon } from '../profileIcons'
import {
  CARE_YEARS,
  buildCare,
  careFormFrom,
  careNeverAnswered,
  ownCareField,
  withCareKind,
  type CareField,
  type CareForm,
  type CarePersonForm,
  type CarePick,
} from './careFields'
import { saveEdit } from './drawerSave'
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
  const [seed] = useState<CareForm>(() => careFormFrom(draft, readOnly))
  // The default is on screen and counts nothing yet: say so, once, until the first Save.
  const [showsDefault] = useState(() => careNeverAnswered(draft) && !readOnly)
  const hasHsa = draft.enteredAccounts.some((a) => a.kind === 'hsa')
  const stillWorks = draft.people.some((p) => p.workStatus === 'working')
  const edit = useDrawerEdit<CareForm, CareField>(seed, open)
  const { form, check, set } = edit
  const withPerson = (i: 0 | 1, person: CarePersonForm): CareForm => ({ people: i === 0 ? [person, form.people[1]] : [form.people[0], person] })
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
      <p className="text-body text-stone-900">{copy.careIntro}</p>
      {showsDefault ? (
        <p className="text-body text-stone-900" data-care-default="">
          {copy.careDefaultNote}
        </p>
      ) : null}
      <Fact stamp="longTermCareByPerson">
        {([0, 1] as const).map((i) => {
          const field = i === 0 ? 'cost0' : 'cost1'
          const person = form.people[i]
          return (
            <section key={i} className="flex flex-col gap-3" data-care-person={i}>
              <h3 className="text-body font-medium text-stone-900">{tablePerson(draft, i, 0, 0).label}</h3>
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
      <div className="flex flex-col gap-3 border-t border-stone-300 pt-6">
        <p className="text-label text-stone-600">{copy.careNoDoubleCount}</p>
        <p className="text-label text-stone-600">{slots.careSurveyHelp(LONG_TERM_CARE_TYPICAL.surveyYear, draft.startCalendarYear)}</p>
        <p className="text-label text-stone-600">{slots.careGrowthHelp(GROWTH_PERCENT)}</p>
        {stillWorks ? <p className="text-label text-stone-600">{copy.careWorkingNote}</p> : null}
        <p className="text-label text-stone-600">{copy.careMedicare}</p>
        <HelpList lead={copy.careNotCountedLead} items={[copy.careNotCountedMedicaid, copy.careNotCountedDeduction, copy.careNotCountedPolicy, ...(hasHsa ? [copy.careNotCountedHsa] : [])]} />
      </div>
    </ProfileDrawer>
  )
}
