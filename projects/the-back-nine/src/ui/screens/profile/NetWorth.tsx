/**
 * src/ui/screens/profile/NetWorth.tsx: Profile → Net Worth, master-detail (Act 6 · RC13a; ref 2.5;
 * `rc-shell/planoverview-01.png`, `profile-02.png`, `form-card-01.png`, `bp-networth-22.png`). Draws `profileView.ts`'s
 * view and decides nothing.
 *
 * LAYOUT, as RightCapital draws it: the title, its sentence and the blue "Add account >" menu (its flyouts are B9's four
 * tax treatments and, since gap 4's U7, Loan). Left, about a third: the plum band "Invested accounts" and its total (never
 * "Total Net Worth": B9 holds no home or bank accounts, critique 4, and a loan is never netted out of it, R9), then the
 * kinds of record B9 holds, Investment and Loans, each a button; the one shown is marked by a 4 px blue left edge, a
 * darker fill and `aria-current` (never colour alone). Right: the shown kind's strip ("Investment: $X", "Loans: ($Y)")
 * and its rows (an account: its name, treatment and owner, mix and balance; a loan: its name, whose it is and the month
 * its balance was read, its last payment's year and its balance in parentheses), each opening its drawer. Under them,
 * the balances as entered and the two stopgap lines. The R13 caveat closes the page: the band prints a figure, tied to
 * the caveat by `aria-describedby` (plan 4.0's R13 rule).
 *
 * WHICH KIND SHOWS (U7). Investment on open, unless the plan has no invested account and a loan (`opensOn`). A record
 * just added selects its kind in the same render (a new loan selects Loans, a new account Investment), so its row is on
 * the page when the drawer closes and focus goes to it; the last loan deleted falls back to Investment. On the phone the
 * kinds list shows only while a loan exists (with one kind it would repeat the strip below it).
 */
import { useState, type Ref } from 'react'
import { AddMenu, Caveat, PageFrame, cn } from '../../kit'
import { copy } from '../../copy'
import { verdictDescribedBy } from '../../disclaimerId'
import { addEntries } from './CardsPage'
import { ProfileIcon } from './profileIcons'
import type { DrawerTarget, NetWorthCategoryId, NetWorthCategoryView, NetWorthView } from './profileView'

/** The kind shown, kept across renders and moved by what the draft just did (the header's "which kind shows"). */
function useShownKind(view: NetWorthView): readonly [NetWorthCategoryId, (k: NetWorthCategoryId) => void] {
  const [shown, setShown] = useState<NetWorthCategoryId>(view.opensOn)
  const counts = { loans: view.loans.rows.length, accounts: view.investment.rows.length }
  const [seen, setSeen] = useState(counts)
  if (seen.loans !== counts.loans || seen.accounts !== counts.accounts) {
    // Adjusted during render (React's "storing information from previous renders"), so the new row is in the same commit.
    setSeen(counts)
    if (counts.loans > seen.loans) setShown('loans')
    else if (counts.accounts > seen.accounts) setShown('investment')
    else if (counts.loans === 0 && shown === 'loans') setShown('investment')
  }
  return [shown, setShown]
}

export interface NetWorthProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: NetWorthView
  readonly selected: string | null
  readonly onOpen: (target: DrawerTarget) => void
  /** The R13 caveat's lines; absent on the first-run stepper's Net Worth step (Act 6 · RC14), which is outside the shell
   *  and keeps the app's trailing mount (plan 4.0: every screen outside the shell does). */
  readonly caveat?: readonly string[]
  /** The page title (the stepper's "Step 4 – …"); Profile's own by default. */
  readonly title?: string
  /** The page's screen id (`data-screen`). */
  readonly screen?: string
}

export function NetWorth({ headingRef, view, selected, onOpen, caveat, title = copy.shellPageNetWorth, screen = 'profile-net-worth' }: NetWorthProps) {
  const [shownId, setShown] = useShownKind(view)
  const kinds: readonly NetWorthCategoryView[] = [view.investment, view.loans]
  const shown = shownId === 'loans' ? view.loans : view.investment
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen={screen}>
      <PageFrame
        bare
        title={title}
        headingRef={headingRef}
        intro={view.intro}
        {...(view.add !== null ? { headAction: <AddMenu label={view.add.label} items={addEntries(view.add, onOpen)} /> } : {})}
        {...(caveat !== undefined ? { caveat: <Caveat lines={caveat} /> } : {})}
      >
        <div className="flex flex-col gap-8 laptop:grid laptop:grid-cols-[minmax(0,35fr)_minmax(0,65fr)] laptop:items-start" data-networth="">
          <div className="flex flex-col gap-3">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 bg-plum px-6 py-5 text-intro font-semibold text-bg" data-networth-band="">
              <span>{view.bandLabel}</span>
              <span className="tabular-nums" aria-describedby={caveat !== undefined ? verdictDescribedBy() : undefined} data-networth-total="">
                {view.total}
              </span>
            </p>
            {/* With no loan the list switches nothing a phone reader needs: there it would stack right above the detail strip
                saying the same words, so it is left out (the band and the strip carry the total). Kept while Loans is the
                shown kind, though (its last loan just deleted, or a Loans pick with none): hiding it then would leave
                Investment unreachable until the page is re-entered (b9-56). */}
            <ul aria-label={copy.profileNetWorthCategoriesLabel} className={cn('flex flex-col', !view.hasLoans && shownId !== 'loans' && 'hidden laptop:flex')}>
              {kinds.map((k) => (
                <li key={k.id}>
                  <button
                    type="button"
                    aria-current={k.id === shownId ? 'true' : undefined}
                    onClick={() => setShown(k.id)}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between gap-4 border-l-4 px-5 py-4 text-left text-intro text-stone-900 [&_svg]:size-9',
                      'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-ink',
                      k.id === shownId ? 'border-l-blue bg-stone-200 font-semibold' : 'border-l-transparent bg-stone-100 hover:bg-stone-200',
                    )}
                    data-networth-category={k.id}
                  >
                    <span className="flex items-center gap-4">
                      <ProfileIcon icon={k.id === 'loans' ? 'loan' : 'investment'} />
                      <span className="font-semibold">{k.label}</span>
                    </span>
                    <span className="tabular-nums">{k.total}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            <p className="flex items-center justify-center gap-3 bg-stone-200 px-6 py-4 text-intro font-semibold text-stone-900 [&_svg]:size-8" data-networth-header={shown.id}>
              <ProfileIcon icon={shown.id === 'loans' ? 'loan' : 'investment'} />
              <span className="tabular-nums">{shown.header}</span>
            </p>
            {shown.empty !== null ? (
              <p className="px-6 py-4 text-body text-stone-600" data-networth-empty="">
                {shown.empty}
              </p>
            ) : (
              <ul aria-label={shown.listLabel} className="flex flex-col gap-3">
                {shown.rows.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-current={selected === r.id ? 'true' : undefined}
                      onClick={() => onOpen(r.target)}
                      data-profile-card={r.id}
                      className={cn(
                        'flex w-full cursor-pointer items-start justify-between gap-6 bg-stone-100 px-6 py-4 text-left hover:bg-stone-200',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-ink',
                        selected === r.id && 'outline-2 outline-plum-dark',
                        selected !== null && selected !== r.id && 'opacity-50',
                      )}
                    >
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="text-intro break-words text-stone-900">{r.name}</span>
                        <span className="text-label break-words text-stone-600">{r.meta}</span>
                        <span className="text-label break-words text-stone-600" data-networth-detail="">
                          {r.detail}
                        </span>
                      </span>
                      <span className="shrink-0 text-intro text-stone-900 tabular-nums">{r.balance}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-1" data-networth-notes="">
          {view.notes.map((l) => (
            <p key={l} className="text-label text-stone-600" data-networth-note="">
              {l}
            </p>
          ))}
        </div>
      </PageFrame>
    </div>
  )
}
