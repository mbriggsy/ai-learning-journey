import { createHash } from 'node:crypto'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate } from '@engine/simulate'
for (const k of ['date', 'date65', 'datetwostops', 'dateloan', 'retired', 'healthgap'] as const) { const d: any = DEV_SEEDS[k]; const i = buildDateInput(d); const p = i ? buildCandidateParams(i, 4, 1000) : { ...buildSpineParams(d)!, paths: 1000 }
 console.log(k, createHash('sha256').update(JSON.stringify(simulate(p, d.seed, { bandFan: true, healthReadout: true }))).digest('hex').slice(0, 16)) }
