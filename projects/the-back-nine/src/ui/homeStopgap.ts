/**
 * src/ui/homeStopgap.ts: the one line beside an invested total that says what it leaves out: the home, and any account not
 * added. Every page that prints that total reads it here (Snapshot, Net Worth and the two pages on its view, Tax Allocation,
 * Holdings), so none can say a home isn't counted while Balance Sheet's net worth counts it.
 */
import { countsHomeSale } from '@intake/longTermCare'
import { holdsHomeFigure } from '@intake/netWorth'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from './copy'

type HomeAnswers = Pick<ScenarioDraft, 'homeKept' | 'oneTimeInflows' | 'longTermCareByPerson' | 'careHomeChanges' | 'forOne'>

export function homeStopgap(d: HomeAnswers): string {
  if (!holdsHomeFigure(d)) return countsHomeSale(d) ? copy.snapshotInvestedStopgapSale : copy.snapshotInvestedStopgap
  // $0 in the one box and no sale: there is no home to leave out.
  const none = d.homeKept?.worthReal === 0 && !holdsHomeFigure({ ...d, homeKept: undefined } as HomeAnswers)
  return none ? copy.snapshotInvestedStopgapNoHome : `${copy.snapshotInvestedStopgapHome} ${copy.snapshotInvestedStopgapNoHome}`
}
