/** Every drawer the Profile pages offer over a plan: for the field walk and for the crawl of a plan for one. */
import type { ScenarioDraft } from '@store/memoryModel'
import { expensesView, familyView, goalsView, incomeView, netWorthView, savingsView, type AddItem, type CardsPageView, type DrawerTarget } from '../../screens/profile/profileView'

const addTargets = (items: readonly AddItem[]): DrawerTarget[] =>
  items.flatMap((i) => ('items' in i ? i.items.map((leaf) => leaf.target) : [i.target]))

/** Every drawer the Profile pages offer over `d`: each card's, each Net Worth row's, each Add menu item's, Net Worth's
 *  balances button. */
export function drawerTargets(d: ScenarioDraft): readonly DrawerTarget[] {
  const pages: readonly CardsPageView[] = [familyView(d), incomeView(d, false), savingsView(d, false), expensesView(d), goalsView(d, false)]
  const worth = netWorthView(d, undefined, false)
  const all = [
    ...pages.flatMap((p) => [...p.cards.map((c) => c.target), ...(p.add === null ? [] : addTargets(p.add.items))]),
    ...[...worth.investment.rows, ...worth.home.rows, ...worth.loans.rows].map((r) => r.target),
    ...(worth.add === null ? [] : addTargets(worth.add.items)),
    ...(worth.balances === null ? [] : [worth.balances.target]),
    // Settings' one drawer of its own: every other drawer it opens is a Profile page's.
    { kind: 'own-rates' } as const,
  ]
  const seen = new Set<string>()
  return all.filter((t) => {
    const k = JSON.stringify(t)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
