/**
 * src/ui/screens/profile/drawers/AccountDrawer.tsx: one account's drawer (Act 6 · RC13a). One account is one record on
 * two cards: Savings opens it on what goes in and into which account (its name, owner and kind, then its deposits each
 * year while its owner still works: the deposit, an employer plan's match, an HSA's employer money, and this year's legal
 * limits, computed from the one ceiling table); Net Worth opens it on what it holds (its name, owner, kind, balance, a
 * brokerage account's cost basis, and its mix: typed in, by its one ticker, or by its list of holdings,
 * `HoldingsFields.tsx`).
 * A new account from Net Worth's Add menu shows both. Savings asks a new account and a saved one the same fields, and no
 * balance or mix (his sit-down's notes 27 and 36): Save keeps a new one with its balance owed, which Net Worth asks. The
 * first-run stepper's pre-made 401(k) card saved with every box blank adds no account. A bank account keeps its one
 * balance box on Savings, since its cash is what says it is a bank account. An inherited IRA (U13) shows who inherited it, its balance and mix,
 * and its questions (`InheritedIraFields.tsx`), with its kind locked and no deposits. A brokerage account shows, under its
 * mix, what it would pay in a year and its optional 1099 form, behind one button until it holds a figure
 * (`YieldFormFields.tsx`, the yearly yield build's U5, his note 41); a
 * readout's "Add them" opens it there (the target's `section`, focus on the form's heading; the host finds the account by
 * its id in the live list first, `liveDoor`). Built by the walk's one decision tree (`accountFields.ts`); a
 * refusal on a field this facet doesn't show (a kind changed on Net Worth that puts the deposits over the new kind's
 * limit) is named in the drawer's line at the top. A balance entered here is dated today. On a saved plan whose
 * first year is behind the calendar a new one is refused (`buildAccountSave`: the balances drawer moves the plan, with every
 * balance), and the balance says where to go before he types it. Delete, on both pages, removes the account from both, and Savings says so.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { AccountKind, SpendEntryPeriod } from '@shared/model'
import { ACCOUNT_KINDS } from '@shared/model'
import { isBankAccount, kindLabel } from '@intake/accountKinds'
import { laterStopSaved } from '@intake/laterStop'
import { isEmployerPlanKind, takesDeposits } from '@intake/sanity'
import { annualOf, periodWords, shownIn } from '@intake/entryPeriod'
import { formatMoney } from '@intake/moneyFormat'
import { takesYieldForm } from '@intake/accountForm'
import { INHERITED_QUESTION_IDS, type InheritedQuestionId } from '@intake/inheritedIraQuestions'
import { isWorkingOwner } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { ChoiceGroup, DrawerFields, MoneyInput, Select, TextInput } from '../../../kit'
import { ACCOUNT_NAME_CEILING } from '@shared/nameBounds'
import { copy, slots } from '../../../copy'
import { currentEpochDay } from '../../../scenarioFromDraft'
import { tablePerson } from '../../../workbench/tableRun'
import { lateIn, livingIn, spoken } from '../forOne'
import { changeNeverHappens } from '../stopWords'
import { ProfileIcon } from '../profileIcons'
import { accountCardName, limitLines, rothCatchUpTyped, rothCatchUpWords, treatmentIdOf, type RothStepOne } from '../profileView'
import {
  asksDeductedOf,
  accountBalanceOf,
  accountBasisOf,
  accountFormFromDraft,
  accountYieldSentence,
  bankYieldShort,
  deleteAccount,
  depositStepShortYears,
  dropsWithKind,
  FACET_FIELDS,
  holdingsBlank,
  holdsOtherYieldFigure,
  inheritedFieldErrors,
  inheritedWalkOf,
  intoBank,
  knownFund,
  NO_DEPOSITS,
  otherHasHsa,
  outOfBank,
  ownAccountField,
  starterBlank,
  tickerAnswerFor,
  takesBasis,
  tickerMoved,
  withBankYieldZeros,
  withDepositPeriod,
  YIELD_BOXES,
  YIELD_FORM_FIELDS,
  yieldBoxLabel,
  yieldField,
  yieldFormStarted,
  type AccountDrawerForm,
  type AccountFacet,
  type AccountField,
  type HeldBeforeBank,
  type TickerAnswer,
  type YieldFormField,
} from './accountFields'
import { buildAccountSave, movesToYear } from './balancesFields'
import { commitEdit, openCheck, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { depositStepErrors, someStepLowers, stepLimitLine } from './depositStepFields'
import { DepositStepsFields } from './DepositStepsFields'
import { Fact } from './Fact'
import { HoldingsFields, LegsFields, UnknownTicker } from './HoldingsFields'
import { InheritedIraFields } from './InheritedIraFields'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'
import { YieldFormFields } from './YieldFormFields'

// An inherited IRA is never one an ordinary account can become, or the other way (U13: its kind is locked, and it is added
// from its own Add entry), so the kind select offers it to no account.
// A bank account (note 25) sits beside Brokerage: a brokerage account holding only cash, picked by its own name.
type KindPick = AccountKind | 'bank'
const KIND_ITEMS: readonly { value: KindPick; label: string }[] = ACCOUNT_KINDS.filter((k) => k !== 'inherited-ira').flatMap(
  (k): { value: KindPick; label: string }[] => (k === 'brokerage' ? [{ value: k, label: kindLabel(k) }, { value: 'bank', label: copy.bankAccountAdd }] : [{ value: k, label: kindLabel(k) }]),
)
/** An inherited IRA's kind, shown locked. */
const INHERITED_KIND_ITEMS: readonly { value: KindPick; label: string }[] = [{ value: 'inherited-ira', label: kindLabel('inherited-ira') }]
const PERIOD_ITEMS = [
  { value: 'month', label: copy.periodMonth },
  { value: 'year', label: copy.periodYear },
] as const satisfies readonly { value: SpendEntryPeriod; label: string }[]
const DEDUCTED_ITEMS = [
  { value: 'yes', label: copy.profileYes },
  { value: 'no', label: copy.profileNo },
] as const satisfies readonly { value: 'yes' | 'no'; label: string }[]
const MIX_ITEMS = [
  { value: 'hand', label: copy.profileMixByHand },
  { value: 'fund', label: copy.profileMixByTicker },
  { value: 'lines', label: copy.profileMixByLines },
] as const

/** The field each refusal names, in the field's own label (for a refusal on a field this facet doesn't show). The 1099
 *  form's labels name its tax year, so the record is built for the form's year. */
const fieldLabels = (taxYear: number): Readonly<Record<AccountField, string>> => ({
  name: copy.accountNameLabel,
  owner: copy.profileOwnerLabel,
  kind: copy.profileKindLabel,
  value: copy.accountValueLabel,
  basis: copy.accountBasisLabel,
  mixHow: copy.profileMixHow,
  mix: copy.classifierLegend,
  ticker: copy.profileTickerLabel,
  tickerMix: copy.profileTickerUnknownLegend,
  holdings: copy.holdingsLabel,
  deposit: copy.accountContributionLabel,
  match: copy.accountMatchLabel,
  hsaEmployer: copy.accountHsaEmployerLabel,
  steps: copy.depositStepsLabel,
  deducted: copy.depositDeductedQuestion,
  'yield.taxYear': copy.yieldFormTaxYearLabel,
  ...(Object.fromEntries(YIELD_BOXES.map((b) => [yieldField(b), yieldBoxLabel(b, taxYear)])) as Record<Exclude<YieldFormField, 'yield.taxYear'>, string>),
  // An inherited IRA's questions show on both facets that open it, so a refusal on one is never named from the top.
  ...(Object.fromEntries(INHERITED_QUESTION_IDS.map((id) => [id, copy.inheritedSectionHeading])) as Record<InheritedQuestionId, string>),
})

/** A ticker's answer as the one-ticker entry's own two fields. */
const oneTicker = (a: TickerAnswer) => ({ tickerWhat: a.what, tickerLegs: a.legs })

export function AccountDrawer({
  at,
  model,
  open,
  readOnly,
  leaveAsk,
  onClose,
  onClosed,
  finalFocus,
  checkAtOpen,
  balancesYear,
}: DrawerBodyProps & {
  readonly at:
    | { readonly index: number; readonly facet: Exclude<AccountFacet, 'all'>; readonly section?: 'yield-form' }
    | { readonly kind: AccountKind; readonly ownerIndex?: 0 | 1; readonly bank?: true; readonly onSavings?: true }
}) {
  // The plan at open, its people as this drawer names them. A Save builds on the model's own.
  const [opened] = useState(() => spoken(model.getSnapshot().draft))
  // The account's place in the live list: a readout's door that names an id was resolved by the host (`liveDoor`), and
  // one whose account is gone opened no drawer at all.
  const index: number | 'new' = 'index' in at ? at.index : 'new'
  const bank = 'kind' in at && at.bank === true
  // A new inherited IRA's figures are asked for the year it is entered (KTD25): today's, from the wall clock. The 1099
  // form's tax years count back from the year the balances are entered (the shell's frame).
  const [seed] = useState<AccountDrawerForm>(() =>
    accountFormFromDraft(
      opened,
      'index' in at ? { index: at.index } : { kind: at.kind, ownerIndex: at.ownerIndex === undefined || at.ownerIndex === lateIn(opened) ? firstWorking(opened) : at.ownerIndex, ...(bank ? { bank } : {}) },
      new Date().getFullYear(),
      balancesYear,
    ),
  )
  // The day a balance entered here is dated, read once at open, so the note below and Save can't disagree. A saved plan
  // behind the calendar takes no new balance here (`buildAccountSave`): the balance says where to go before he types one.
  const [today] = useState(() => currentEpochDay())
  const saved = balancesYear !== undefined
  const needsMove = !readOnly && saved && movesToYear(opened, today) !== null ? slots.accountBalanceNeedsMove(opened.startCalendarYear) : null
  const facet: AccountFacet = 'index' in at ? at.facet : at.onSavings === true ? 'saving' : 'all'
  const onSavings = facet === 'saving' || facet === 'deposits'
  // The first-run stepper's pre-made card is the one new account on Savings whose target names its owner: the Add menu's
  // names a kind alone.
  const starter = 'kind' in at && at.onSavings === true && at.ownerIndex !== undefined
  const yieldHeading = useRef<HTMLHeadingElement>(null)
  // Note 29: a bank account's 1099 section shows two boxes until asked for the rest. One way only: a full form whose other
  // boxes are typed down to 0 stays full. Never a field of the form, so showing the boxes alone changes nothing to save.
  const [yieldShownAll, setYieldShownAll] = useState(false)
  const [initial] = useState(() => (checkAtOpen === true && index !== 'new' ? openCheck(opened, ownAccountField(index)) : undefined))
  const edit = useDrawerEdit<AccountDrawerForm, AccountField>(seed, open, initial)
  const late = lateIn(opened)
  /** The rules a Save here answers for. The deposits of the one who passed are off the screen, so none of theirs. */
  const ownField = (landing: number) => (late !== null && edit.read().ownerIndex === late ? () => null : ownAccountField(landing))
  const { form, check, set } = edit
  // What the account held when its kind was changed to a bank account in this drawer: changed back, it holds it again.
  const heldBeforeBank = useRef<HeldBeforeBank | null>(null)
  // Note 41: the 1099 boxes wait behind one button until asked for, or until any of them holds a figure (a saved form's, or
  // a bank's two carried into another kind). One way only, as the other fold above.
  const [yieldOpened, setYieldOpened] = useState('index' in at && at.section === 'yield-form')
  const yieldStarted = yieldFormStarted(form.yieldForm)
  useEffect(() => {
    if (yieldStarted) setYieldOpened(true)
  }, [yieldStarted])
  const needsAllBoxes = holdsOtherYieldFigure(form.yieldForm)
  useEffect(() => {
    if (needsAllBoxes) setYieldShownAll(true)
  }, [needsAllBoxes])
  const yieldShort = bankYieldShort(form, yieldShownAll)
  /** The form as Save and the dollar sentence read it: the boxes a bank account doesn't show are 0 once one of its two is typed. */
  const asRead = (f: AccountDrawerForm): AccountDrawerForm => (bankYieldShort(f, yieldShownAll) ? { ...f, yieldForm: withBankYieldZeros(f.yieldForm) } : f)
  // A bank account's one balance box shows on Savings too (`FACET_FIELDS`): it is the account's cash. So does a balance
  // typed there before the kind was changed: Save would keep it, so it is never kept out of sight.
  const balanceOnSavings = onSavings && (form.bank === true || form.valueToday !== seed.valueToday)
  const shows = (k: AccountField) => FACET_FIELDS[facet].includes(k) || (balanceOnSavings && (k === 'value' || (k === 'holdings' && form.bank === true)))
  const err = (k: AccountField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  // A refused Save says the same words under the box, so the standing note is gone while they stand there.
  const moves = needsMove === null || check.fields.value === needsMove ? {} : { description: needsMove }
  const account = index === 'new' ? undefined : opened.enteredAccounts[index]
  // A new account's title names the kind picked in the drawer (milestone 3's review, A7), never only the one it opened on.
  const title = account !== undefined ? accountCardName(opened, account) : slots.profileNewAccountTitle(form.bank === true ? copy.bankAccountName : kindLabel(form.kind ?? seed.kind ?? 'brokerage'))
  const ownerStatus = opened.people[form.ownerIndex]?.workStatus
  const lates = late !== null && form.ownerIndex === late
  const ownerWorking = isWorkingOwner(opened, form.ownerIndex)
  // Once one of them has passed, only an account saved as theirs is asked whose it is.
  const asksOwner = late === null || account?.ownerIndex === late
  const people = ([0, 1] as const).map((i) => ({ value: String(i) as '0' | '1', label: tablePerson(opened, i, 0, 0).label }))
  const fund = form.mixHow === 'fund' ? knownFund(form.ticker) : undefined
  // A refusal on a field this facet doesn't draw, named with the field's label at the top (never pointing at nothing).
  const kind = form.kind
  const hsaTaken = otherHasHsa(opened, index, form)
  const kindDrops = onSavings && account !== undefined ? dropsWithKind(account, form) : []
  // A saved bank account made another kind: its cash was what it held, so the mix is asked, on Net Worth.
  const leftBank = onSavings && account !== undefined && isBankAccount(account) && form.bank !== true
  const jointHelpId = useId()
  // Which of them to choose for an account they own together matters only for its deposits, so it is said only while
  // somebody's pay can go into it.
  const jointHelp = late === null && kind !== undefined && treatmentIdOf(kind) === 'taxable' && opened.people.some((p) => p.workStatus === 'working')
  const hasBasis = takesBasis(kind)
  // The law sets the part that was theirs to its value that day (26 U.S.C. §1014). B9 holds no joint owners, so every one says it.
  const basisLate = late !== null && hasBasis && form.bank !== true ? slots.accountBasisLate(tablePerson(opened, late, 0, 0).mid) : null
  const yieldShown = takesYieldForm(kind) && YIELD_FORM_FIELDS.some(shows)
  const isYieldField = (k: AccountField) => (YIELD_FORM_FIELDS as readonly AccountField[]).includes(k)
  // A 1099 box's refusal under a kind that takes no form is moot, never listed (U8's review): Save reads no form for that
  // kind (`buildAccountEdit`, the one keep-and-drop rule), so a kind changed away from brokerage after a refused Save
  // leaves no stale refusal at the top. The refusal itself is kept: changed back, the boxes still hold what was refused.
  const hidden = (Object.keys(check.fields) as AccountField[]).filter(
    (k) =>
      !(isYieldField(k) && !takesYieldForm(kind)) &&
      (!shows(k) || (k === 'deposit' || k === 'match' || k === 'hsaEmployer' || k === 'steps' ? !ownerWorking : false) || (isYieldField(k) && !yieldShown) || (k === 'owner' && !asksOwner)),
  )
  const labels = fieldLabels(form.yieldForm.taxYear)
  // With no question of whose it is, the one refusal there (a birth year still owed) speaks for itself.
  const errors = [...hidden.map((k) => (k === 'owner' ? check.fields[k]! : slots.profileRefusedHidden(labels[k], check.fields[k]!))), ...check.elsewhere]
  const byMonth = form.depositPeriod === 'month'
  const isHsa = kind === 'hsa'
  const twoDepositBoxes = isHsa || (kind !== undefined && isEmployerPlanKind(kind))
  /** One deposit box: the year's figure as its period shows it, and always one line under it, the other way round. */
  const depositBox = (annual: number | undefined) => ({
    value: annual === undefined ? undefined : shownIn(annual, form.depositPeriod),
    description: periodWords(annual, form.depositPeriod),
    invalidMessage: copy.profileInvalidMoney,
    readOnly,
  })
  const typedDeposit = (v: number | undefined) => (v === undefined ? undefined : annualOf(v, edit.read().depositPeriod))
  // The last Save's refusals of the later deposits, each on its own box, until one of them is edited.
  const stepErrors = check.fields.steps !== undefined ? depositStepErrors(opened, form) : {}
  const stepShort = useMemo(() => depositStepShortYears(opened, index, seed, form), [opened, index, seed, form])
  // The part of a deposit at work that must be Roth. What this deposit last owed is held while the drawer is open, on this kind and
  // owner: once it comes down to where the first step puts it, the line says the second.
  const rothOwed = rothCatchUpTyped(opened, index, form)
  const rothKey = `${kind ?? ''}-${form.ownerIndex}`
  const [rothBefore, setRothBefore] = useState<(RothStepOne & { readonly key: string }) | null>(null)
  if (rothOwed?.steps === true && (rothBefore?.key !== rothKey || rothBefore.part !== rothOwed.part)) {
    setRothBefore({ key: rothKey, part: rothOwed.part, landsAt: form.annualContribution! - rothOwed.over, holdsRoth: rothOwed.holdsRoth })
  }
  // A new Roth 401(k) has a balance. A saved plan behind the calendar refuses one until it moves, and a setup moves with it, to a year
  // whose limits are others. Its deposit would also run on past a dated change here. In each, the line says what the law asks and stops.
  const rothSteps = !readOnly && movesToYear(opened, today) === null && form.steps.length === 0
  const rothPart = rothCatchUpWords(rothOwed, rothBefore?.key === rothKey ? rothBefore : null, form.annualContribution, rothSteps)
  const inherited = kind === 'inherited-ira'
  // The inherited IRA's questions, walked on every render: a refusal or an impossible figure shows on its question as
  // soon as it is answered, in the words Save refuses with; Save's own refusals (a blank answer) stand under the rest.
  const walk = inherited ? inheritedWalkOf(opened, form) : null
  const live = walk === null ? {} : inheritedFieldErrors(opened, form, walk)
  return (
    <ProfileDrawer
      open={open}
      title={title}
      icon={<ProfileIcon icon={kind === 'hsa' ? 'hsa' : facet === 'holdings' ? 'investment' : 'savings'} />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        // Nothing filled in on the pre-made card: no account, and the card stays as it was (note 36).
        if (starter && starterBlank(edit.read(), seed)) {
          onClose(null)
          return false
        }
        const accounts = model.getSnapshot().draft.enteredAccounts
        const landing = index === 'new' ? accounts.length : index
        // Savings shows no balance box, so an account there may still owe its balance (note 27). Net Worth refuses a new one
        // without it, and lets an account already in the plan without one save again, so he can rename it (note 36).
        const balanceMayWait = onSavings || (index !== 'new' && accounts[index] !== undefined && accounts[index].valueToday === undefined)
        const res = saveEdit(model, (d) => buildAccountSave(d, index, seed, asRead(edit.read()), today, { balanceMayWait, saved }), ownField(landing))
        if (!res.saved) {
          edit.setCheck(res.check)
          return false
        }
        onClose(`account-${landing}`)
        return false
      }}
      {...(index === 'new' || readOnly
        ? {}
        : {
            ...(onSavings ? { deleteNote: copy.accountDeleteAlsoNetWorth } : {}),
            onDelete: () => {
              const before = model.getSnapshot().draft
              commitEdit(model, before, deleteAccount(before, index, today))
              onClose(null, { deleted: true })
            },
          })}
      onClose={() => onClose(index === 'new' ? null : undefined)}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={errors}
      {...('index' in at && at.section === 'yield-form' && takesYieldForm(seed.kind) ? { initialFocus: () => yieldHeading.current } : {})}
    >
      {shows('kind') ? (
        <section className="flex flex-col gap-4" data-profile-section="holdings">
          {facet === 'all' ? <h3 className="text-body font-semibold text-stone-900">{copy.profileHoldingsHeading}</h3> : null}
          <DrawerFields>
            <Fact stamp="account.name">
            <TextInput
              label={copy.accountNameLabel}
              value={form.name}
              maxLength={ACCOUNT_NAME_CEILING}
              readOnly={readOnly}
              {...err('name')}
              onCommit={(name) => set('name', { name })}
            />
            </Fact>
            {asksOwner ? (
            <Fact stamp="account.ownerIndex">
            <div className="flex min-w-0 flex-col gap-1">
              <Select<'0' | '1'>
                label={inherited ? copy.inheritedHeirLabel : copy.profileOwnerLabel}
                items={people}
                value={String(form.ownerIndex) as '0' | '1'}
                // An inherited IRA of the one who passed keeps their schedule, so who inherited it stays.
                disabled={readOnly || (late !== null && inherited)}
                {...(jointHelp ? { describedByIds: [jointHelpId] } : {})}
                {...err('owner')}
                onValueChange={(v) => {
                  const ownerIndex = Number(v) as 0 | 1
                  set('owner', { ownerIndex, ...(late !== null && ownerIndex !== late ? NO_DEPOSITS : {}) })
                }}
              />
              {jointHelp ? (
                <p id={jointHelpId} className="text-label text-stone-600">
                  {copy.accountOwnerHelp}
                </p>
              ) : null}
            </div>
            </Fact>
            ) : null}
            <Fact stamp="account.kind">
            <Select<KindPick>
              label={copy.profileKindLabel}
              items={inherited ? INHERITED_KIND_ITEMS : KIND_ITEMS}
              value={form.bank === true ? 'bank' : (kind ?? null)}
              placeholder={copy.profileChoose}
              disabled={readOnly || inherited}
              required
              {...err('kind')}
              onValueChange={(k) => {
                const was = edit.read()
                if (k === 'bank') {
                  if (was.bank !== true) heldBeforeBank.current = { mixHow: was.mixHow, lines: was.lines, cash: was.cash, valueToday: was.valueToday }
                  set('kind', intoBank(was))
                } else if (was.bank === true) set('kind', outOfBank(was, k, heldBeforeBank.current))
                else set('kind', { kind: k })
                set('value', {})
                // Into a bank account or out of one the 1099 section changes size, so a refusal from before names a box or a
                // rule that no longer stands. Any other change keeps it (`hidden`, above).
                if (k === 'bank' || was.bank === true) for (const f of YIELD_FORM_FIELDS) set(f, {})
              }}
            />
            </Fact>
            {form.bank === true ? (
              <Fact stamp="account.valueToday account.holdings">
              <MoneyInput
                label={copy.accountValueLabel}
                {...moves}
                value={form.cash}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                {...err('value')}
                onCommit={(cash) => set('value', { cash })}
              />
              </Fact>
            ) : null}
            {shows('value') && form.mixHow !== 'lines' ? (
              <Fact stamp="account.valueToday">
              <MoneyInput
                label={copy.accountValueLabel}
                {...moves}
                value={form.valueToday}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                {...err('value')}
                onCommit={(valueToday) => set('value', { valueToday })}
              />
              </Fact>
            ) : null}
            {shows('basis') && hasBasis && form.mixHow !== 'lines' ? (
              <Fact stamp="account.basis">
              <MoneyInput
                label={copy.accountBasisLabel}
                description={basisLate === null ? copy.accountBasisHelp : `${copy.accountBasisHelp} ${basisLate}`}
                value={form.basis}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                onCommit={(basis) => set('basis', { basis })}
              />
              </Fact>
            ) : null}
            {form.bank === true || !shows('mixHow') ? null : (
            // A row of its own: in half of one, its label and its answer both wrap.
            <div className="min-w-0 wide:col-span-2">
            <Select<AccountDrawerForm['mixHow']>
              label={copy.profileMixHow}
              items={MIX_ITEMS}
              value={form.mixHow}
              disabled={readOnly}
              onValueChange={(mixHow) => {
                const was = edit.read()
                // The one ticker already typed opens the list, with the balance as its dollars.
                const carry = mixHow === 'lines' && was.mixHow === 'fund' && was.ticker.trim() !== '' && holdingsBlank({ lines: was.lines, cash: undefined }, hasBasis)
                // Its cost basis stays the typed total: carried onto the line, it would stay whole once he splits the dollars.
                // Leaving the list puts what its lines add up to in the account's own boxes, the balance and the cost basis.
                set('mixHow', {
                  mixHow,
                  ...(carry ? { lines: [{ key: '0', ticker: was.ticker, valueToday: was.valueToday, basis: undefined, what: was.tickerWhat, legs: was.tickerLegs }] } : {}),
                  ...(was.mixHow === 'lines' && mixHow !== 'lines' ? { basis: accountBasisOf(was), valueToday: accountBalanceOf(was) ?? was.valueToday } : {}),
                })
                // The balance box comes or goes with the list, so its last refusal goes too.
                set('value', {})
              }}
            />
            </div>
            )}
            {shows('ticker') && form.mixHow === 'fund' ? (
              <Fact stamp="account.ticker">
              <TextInput
                label={copy.profileTickerLabel}
                description={fund === undefined ? copy.profileTickerHelp : slots.profileFundKnown(fund.name, fund.stock, fund.bond, fund.cash)}
                value={form.ticker === '' ? undefined : form.ticker}
                readOnly={readOnly}
                {...err('ticker')}
                onCommit={(t) => {
                  const ticker = (t ?? '').toUpperCase()
                  // A different fund brings its own mix boxes: the plan's mix for it, or blank (`tickerAnswerFor`).
                  set('ticker', tickerMoved(edit.read().ticker, ticker) ? { ticker, ...oneTicker(tickerAnswerFor(model.getSnapshot().draft, ticker)) } : { ticker })
                }}
              />
              </Fact>
            ) : null}
            {shows('mix') && form.mixHow === 'hand' ? (
              <Fact stamp="account.manualBlend">
              <LegsFields legs={form.legs} onLegs={(legs) => set('mix', { legs })} onEdit={() => set('mix', {})} readOnly={readOnly} legend={copy.classifierLegend} {...err('mix')} />
              </Fact>
            ) : null}
            {shows('tickerMix') && form.mixHow === 'fund' && form.ticker.trim() !== '' && fund === undefined ? (
              <Fact stamp="tickerClassifications">
              <UnknownTicker
                ticker={form.ticker}
                answer={{ what: form.tickerWhat, legs: form.tickerLegs }}
                onAnswer={(a) => set('tickerMix', oneTicker(a))}
                onEdit={() => set('tickerMix', {})}
                readOnly={readOnly}
                {...err('tickerMix')}
              />
              </Fact>
            ) : null}
            {shows('holdings') && form.mixHow === 'lines' && form.bank !== true && needsMove !== null && check.fields.holdings !== needsMove ? (
              <p className="text-label text-stone-600 wide:col-span-2" data-profile-balance-moves="">
                {needsMove}
              </p>
            ) : null}
            {shows('holdings') && form.mixHow === 'lines' && form.bank !== true ? (
              <Fact stamp={`account.valueToday account.holdings ${hasBasis ? 'account.basis ' : ''}tickerClassifications`}>
              <HoldingsFields
                lines={form.lines}
                cash={form.cash}
                balance={accountBalanceOf(form)}
                was={form.valueToday}
                brokerage={hasBasis}
                typedBasis={form.basis}
                answerFor={(t) => tickerAnswerFor(model.getSnapshot().draft, t)}
                onLines={(next) => set('holdings', { lines: next(edit.read().lines) })}
                onCash={(cash) => set('holdings', { cash })}
                onEdit={() => set('holdings', {})}
                readOnly={readOnly}
                {...err('holdings')}
              />
              </Fact>
            ) : null}
            {shows('holdings') && form.mixHow === 'lines' && basisLate !== null ? <p className="text-label text-stone-600 wide:col-span-2">{basisLate}</p> : null}
          </DrawerFields>
          {hsaTaken ? (
            <p role="status" className="border-l-2 border-stone-900 pl-3 text-body text-stone-900" data-profile-hsa-taken="">
              {slots.accountHsaTaken(tablePerson(opened, form.ownerIndex === 0 ? 1 : 0, 0, 0).possessive)}
            </p>
          ) : null}
          {kindDrops.length > 0 ? (
            <p role="status" className="border-l-2 border-stone-900 pl-3 text-body text-stone-900" data-profile-kind-drops="">
              {slots.accountKindDrops(kindDrops, account?.valueToday !== undefined)}
            </p>
          ) : null}
          {leftBank ? <p className="text-label text-stone-600">{copy.accountHoldsOnNetWorth}</p> : null}
          {shows('mixHow') ? (
            <p className="text-label text-stone-600">{copy.accountDividendsKept}</p>
          ) : balanceOnSavings || account?.valueToday !== undefined ? null : (
            <p className="text-label text-stone-600" data-profile-balance-later="">
              {copy.accountBalanceOnNetWorth}
            </p>
          )}
        </section>
      ) : null}
      {yieldShown ? (
        <YieldFormFields
          yieldForm={form.yieldForm}
          taxYears={form.yieldTaxYears}
          sentence={accountYieldSentence(opened, index, seed, asRead(form))}
          short={yieldShort}
          // A bank account's two boxes are short enough to stand open (note 29).
          folded={!yieldOpened && !yieldStarted && !yieldShort && !readOnly}
          onUnfold={() => setYieldOpened(true)}
          onShowAll={() => {
            // The boxes it brings back show the 0s they were counting as.
            edit.patch({ yieldForm: withBankYieldZeros(edit.read().yieldForm) })
            setYieldShownAll(true)
            setYieldOpened(true)
          }}
          readOnly={readOnly}
          errorOf={(f) => (yieldShort && check.fields[f] === copy.errYieldFormBoxBlank ? copy.errYieldFormBankBoxBlank : check.fields[f])}
          onTaxYear={(taxYear) => set(yieldField('taxYear'), { yieldForm: { ...edit.read().yieldForm, taxYear } })}
          onBox={(box, v) => {
            const was = edit.read().yieldForm
            set(yieldField(box), { yieldForm: { ...was, boxes: { ...was.boxes, [box]: v } } })
          }}
          headingRef={yieldHeading}
        />
      ) : null}
      {walk !== null && shows('treatment') ? (
        <InheritedIraFields
          draft={opened}
          heirIndex={form.ownerIndex}
          answers={form.inherited}
          walk={walk}
          readOnly={readOnly}
          isNew={index === 'new'}
          errorOf={(id) => live[id] ?? check.fields[id]}
          onAnswers={(id, next) => set(id, { inherited: next })}
        />
      ) : null}
      {shows('deposit') && (kind === undefined || takesDeposits(kind)) ? (
        <section className="flex flex-col gap-4 border-t border-stone-300 pt-6 first:border-t-0 first:pt-0" data-profile-section="deposits">
          <h3 className="text-body font-semibold text-stone-900">{copy.profileDepositsHeading}</h3>
          {!ownerWorking ? (
            // "Stopped working" only for a person marked retired (milestone 3's review, X9); a blank work status says it is
            // still needed, on Family, and opens no deposit box.
            <p className="text-body text-stone-600" data-profile-deposits-closed={lates ? 'late' : ownerStatus === 'retired' ? 'retired' : 'unanswered'}>
              {lates ? slots.profileDepositsLate(tablePerson(opened, form.ownerIndex, 0, 0).mid) : ownerStatus === 'retired' ? copy.profileDepositsRetired : copy.profileDepositsWorkUnanswered}
            </p>
          ) : (
            <>
              <DrawerFields>
                {/* How often comes before the boxes it reads, so on the phone he meets it first; on the laptop it keeps a
                    row of its own over them. */}
                <div className="wide:col-span-2">
                  <Fact stamp="account.depositPeriod">
                  <ChoiceGroup<SpendEntryPeriod>
                    legend={twoDepositBoxes ? copy.periodLegendBoth : copy.periodLegend}
                    name="account-deposit-period"
                    items={PERIOD_ITEMS}
                    value={form.depositPeriod}
                    disabled={readOnly}
                    onValueChange={(period) => {
                      // A press on the choice already checked is reported too (the kit's): it changes nothing.
                      const now = edit.read()
                      if (period === now.depositPeriod) return
                      // Every box is read anew, so every box's refusal goes with it until the next Save.
                      set('deposit', withDepositPeriod(now, period))
                      set('match', {})
                      set('hsaEmployer', {})
                      set('steps', {})
                    }}
                  />
                  </Fact>
                </div>
                <Fact stamp="account.annualContribution">
                <MoneyInput
                  label={byMonth ? copy.accountContributionLabelMonth : copy.accountContributionLabel}
                  {...depositBox(form.annualContribution)}
                  {...err('deposit')}
                  onCommit={(v) => set('deposit', { annualContribution: typedDeposit(v) })}
                />
                </Fact>
                {kind !== undefined && isEmployerPlanKind(kind) ? (
                  <Fact stamp="account.employerMatchAnnual">
                  <MoneyInput
                    label={byMonth ? copy.accountMatchLabelMonth : copy.accountMatchLabel}
                    {...depositBox(form.employerMatchAnnual)}
                    {...err('match')}
                    onCommit={(v) => set('match', { employerMatchAnnual: typedDeposit(v) })}
                  />
                  </Fact>
                ) : null}
                {isHsa ? (
                  <Fact stamp="account.hsaEmployerAnnual">
                  <MoneyInput
                    label={byMonth ? copy.accountHsaEmployerLabelMonth : copy.accountHsaEmployerLabel}
                    {...depositBox(form.hsaEmployerAnnual)}
                    {...err('hsaEmployer')}
                    onCommit={(v) => set('hsaEmployer', { hsaEmployerAnnual: typedDeposit(v) })}
                  />
                  </Fact>
                ) : null}
              </DrawerFields>
              {byMonth ? <p className="text-label text-stone-600">{copy.accountDepositPaychecks}</p> : null}
              <Fact stamp="account.depositSteps">
                <DepositStepsFields
                  form={form}
                  period={form.depositPeriod}
                  onRows={(next) => set('steps', { steps: next(edit.read().steps) })}
                  readOnly={readOnly}
                  rowErrors={stepErrors}
                  {...(check.fields.steps !== undefined && Object.keys(stepErrors).length === 0 ? { error: check.fields.steps } : {})}
                  limitWords={(row) => stepLimitLine(opened, form.ownerIndex, kind, row)}
                  planYear={opened.startCalendarYear}
                  neverWords={(year) => changeNeverHappens(spoken(opened), form.ownerIndex, year)}
                />
              </Fact>
              {someStepLowers(form) ? <p className="text-label text-stone-600">{copy.depositStepSpent}</p> : null}
              {/* The picture ends at the first stop, so on a plan where one of them works on it can't speak for the years after. */}
              {late === null && form.steps.length > 0 && laterStopSaved(opened) !== undefined ? <p className="text-label text-stone-600">{copy.depositStepBothOnly}</p> : null}
              {stepShort !== null ? (
                <p role="status" className="border-l-2 border-stone-900 pl-3 text-body text-stone-900 tabular-nums" data-deposit-step-short="">
                  {stepShort.count === 1
                    ? slots.depositStepShortOne(stepShort.first, formatMoney(stepShort.worst))
                    : slots.depositStepShortMany(stepShort.first, stepShort.last, stepShort.count, formatMoney(stepShort.worst))}{' '}
                  {copy.depositStepShortWhy}
                </p>
              ) : null}
              {/* Last of the section's controls, so a deposit typed on the press that leaves its box moves nothing below it. */}
              {asksDeductedOf(opened, form) ? (
                <Fact stamp="account.depositDeducted">
                  <ChoiceGroup<'yes' | 'no'>
                    legend={copy.depositDeductedQuestion}
                    name="account-deposit-deducted"
                    items={DEDUCTED_ITEMS}
                    value={form.depositDeducted === undefined ? null : form.depositDeducted ? 'yes' : 'no'}
                    description={form.depositDeducted === undefined ? copy.depositDeductedUnsaid : form.depositDeducted ? copy.depositDeductedYes : copy.depositDeductedNo}
                    disabled={readOnly}
                    onValueChange={(v) => set('deducted', { depositDeducted: v === 'yes' })}
                  />
                </Fact>
              ) : null}
              {rothPart !== null ? (
                <p role="status" className="border-l-2 border-stone-900 pl-3 text-body text-stone-900 tabular-nums" data-deposit-roth-part="">
                  {rothPart}
                </p>
              ) : null}
              {/* A deposit joins the account's dollars as a whole, and the engine grows every dollar at the one household mix
                  (`householdStockWeight`): no line of a list ever gets it (his sit-down's note 14). */}
              {form.mixHow === 'lines' && form.lines.length > 0 ? <p className="text-label text-stone-600">{copy.accountDepositWhole}</p> : null}
              {kind !== undefined
                ? limitLines(opened, { kind, ownerIndex: form.ownerIndex }).map((l) => (
                    <p key={l} className="text-label text-stone-600" data-profile-limit="">
                      {l}
                    </p>
                  ))
                : null}
            </>
          )}
        </section>
      ) : null}
    </ProfileDrawer>
  )
}

/** A new account's first owner: the first person still working (deposits can go in), else the first person; of the living. */
function firstWorking(d: ScenarioDraft): 0 | 1 {
  const living = livingIn(d)
  return living.find((i) => d.people[i]?.workStatus === 'working') ?? living[0]!
}
