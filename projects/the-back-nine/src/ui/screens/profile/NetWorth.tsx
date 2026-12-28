/**
 * src/ui/screens/profile/NetWorth.tsx: Profile → Net Worth, master-detail (Act 6 · RC13a; ref 2.5;
 * `rc-shell/planoverview-01.png`, `profile-02.png`, `form-card-01.png`, `bp-networth-22.png`). Draws `profileView.ts`'s
 * view and decides nothing.
 *
 * LAYOUT, as RightCapital draws it: the title, its sentence, B9's own "Enter today’s balances" button (every account's
 * balance on one list) and the blue "Add account >" menu (its flyouts are B9's four
 * tax treatments and, since gap 4's U7, Loan). Left, about a third: the plum band "Invested accounts" and its total (never
 * "Total Net Worth": Balance Sheet prints that, with the home and the loans), then the
 * kinds of record B9 holds, Investment, Home (one figure: a home with no sale in the plan) and Loans, each a button; the one shown is marked by a 4 px blue left edge, a
 * darker fill and `aria-current` (never colour alone). Right: the shown kind's strip ("Investment: $X", "Loans: ($Y)")
 * and its rows (an account: its name, treatment, owner and the day its balance was entered, mix and balance; a loan: its name, whose it is and the month
 * its balance was read, its last payment's year and its balance in parentheses), each opening its drawer. Under the accounts,
 * one line asks what the funds and any adviser cost while he has not said (`costsAsk`). Under them,
 * the balances as entered and the stopgap line.
 *
 * WHICH KIND SHOWS (U7). Investment on open, unless the plan has no invested account and a loan (`opensOn`). A record
 * just added selects its kind in the same render (a new loan selects Loans, a new account Investment), so its row is on
 * the page when the drawer closes and focus goes to it; the last loan deleted falls back to Investment. On the phone the
 * kinds list shows only while a loan or a home's figure exists (with one kind it would repeat the strip below it).
 */
import { useState, type Ref } from 'react'
import { AddMenu, Button, PageFrame, cn } from '../../kit'
import { copy } from '../../copy'
import { addEntries } from './CardsPage'
import { ProfileIcon } from './profileIcons'
import type { DrawerTarget, NetWorthCategoryId, NetWorthCategoryView, NetWorthView } from './profileView'

const KIND_ICON = { investment: 'investment', home: 'home', loans: 'loan' } as const satisfies Record<NetWorthCategoryId, string>

/** The kind shown, kept across renders and moved by what the draft just did (the header's "which kind shows"). */
function useShownKind(view: NetWorthView): readonly [NetWorthCategoryId, (k: NetWorthCategoryId) => void] {
  const [shown, setShown] = useState<NetWorthCategoryId>(view.opensOn)
  const counts = { loans: view.loans.rows.length, accounts: view.investment.rows.length, home: view.home.rows.length }
  const [seen, setSeen] = useState(counts)
  if (seen.loans !== counts.loans || seen.accounts !== counts.accounts || seen.home !== counts.home) {
    // Adjusted during render (React's "storing information from previous renders"), so the new row is in the same commit.
    setSeen(counts)
    if (counts.loans > seen.loans) setShown('loans')
    else if (counts.home > seen.home) setShown('home')
    else if (counts.accounts > seen.accounts) setShown('investment')
    else if ((counts.loans === 0 && shown === 'loans') || (counts.home === 0 && shown === 'home')) setShown('investment')
  }
  return [shown, setShown]
}

export interface NetWorthProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: NetWorthView
  readonly selected: string | null
  readonly onOpen: (target: DrawerTarget) => void
  /** The page title (the stepper's "Step 4 – …"); Profile's own by default. */
  readonly title?: string
  /** The page's screen id (`data-screen`). */
  readonly screen?: string
}

export function NetWorth({ headingRef, view, selected, onOpen, title = copy.shellPageNetWorth, screen = 'profile-net-worth' }: NetWorthProps) {
  const [shownId, setShown] = useShownKind(view)
  const kinds: readonly NetWorthCategoryView[] = [view.investment, view.home, view.loans]
  const shown = view[shownId]
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen={screen}>
      <PageFrame
        bare
        title={title}
        headingRef={headingRef}
        intro={view.intro}
        {...(view.add !== null
          ? {
              headAction: (
                <div className="flex flex-wrap gap-3">
                  {view.balances !== null ? (
                    <Button variant="secondary" aria-haspopup="dialog" onClick={() => onOpen(view.balances!.target)} data-networth-balances="">
                      {view.balances.label}
                    </Button>
                  ) : null}
                  <AddMenu label={view.add.label} items={addEntries(view.add, onOpen)} />
                </div>
              ),
            }
          : {})}
      >
        <div className="flex flex-col gap-8 laptop:grid laptop:grid-cols-[minmax(0,35fr)_minmax(0,65fr)] laptop:items-start" data-networth="">
          <div className="flex flex-col gap-3">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 bg-plum px-6 py-5 text-intro font-semibold text-bg" data-networth-band="">
              <span>{view.bandLabel}</span>
              <span className="tabular-nums" data-networth-total="">
                {view.total}
              </span>
            </p>
            {/* With no loan the list switches nothing a phone reader needs: there it would stack right above the detail strip
                saying the same words, so it is left out (the band and the strip carry the total). Kept while Loans is the
                shown kind, though (its last loan just deleted, or a Loans pick with none): hiding it then would leave
                Investment unreachable until the page is re-entered (b9-56). */}
            <ul aria-label={copy.profileNetWorthCategoriesLabel} className={cn('flex flex-col', !view.hasLoans && !view.hasHome && shownId === 'investment' && 'hidden laptop:flex')}>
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
                      <ProfileIcon icon={KIND_ICON[k.id]} />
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
              <ProfileIcon icon={KIND_ICON[shown.id]} />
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
                        // The balance sits beside the name alone, so on the phone the lines under it keep the whole width.
                        'grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-1 bg-stone-100 px-6 py-4 text-left hover:bg-stone-200',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-ink',
                        selected === r.id && 'outline-2 outline-plum-dark',
                        selected !== null && selected !== r.id && 'opacity-50',
                      )}
                    >
                      <span className="text-intro break-words text-stone-900">{r.name}</span>
                      <span className="text-intro text-stone-900 tabular-nums">{r.balance}</span>
                      <span className="col-span-2 text-label break-words text-stone-600">
                        {r.meta}
                        {r.entered !== undefined ? (
                          <>
                            {' · '}
                            <span className="tabular-nums" data-networth-entered="">
                              {r.entered}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <span className="col-span-2 text-label break-words text-stone-600" data-networth-detail="">
                        {r.detail}
                      </span>
                      {r.leftOut !== undefined ? (
                        <span className="col-span-2 text-label break-words text-stone-600" data-networth-left-out="">
                          {r.leftOut}
                        </span>
                      ) : null}
                      {r.owed !== undefined ? (
                        <span className="col-span-2 text-label break-words text-stone-600" data-networth-owed="">
                          {r.owed}
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {view.costsAsk !== null && shown.id === 'investment' ? (
              <p className="text-label text-stone-600" data-networth-costs-ask="">
                {`${view.costsAsk.line} `}
                <button
                  type="button"
                  aria-haspopup="dialog"
                  className="min-h-6 cursor-pointer text-label text-blue-ink underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-ink"
                  onClick={() => onOpen(view.costsAsk!.target)}
                >
                  {view.costsAsk.link}
                </button>
              </p>
            ) : null}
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
