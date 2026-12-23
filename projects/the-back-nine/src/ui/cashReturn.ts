/**
 * src/ui/cashReturn.ts: what the run's cash earns a year after inflation, as every page prints it ("0.7%"). One home, off
 * the engine's own figure, so no sentence types it.
 */
import { cashRealReturn } from '@engine/reference/methodology'
import { formatPercent } from '@intake/moneyFormat'

export const cashReturnWords = (): string => `${formatPercent(cashRealReturn.value, 1)}%`
