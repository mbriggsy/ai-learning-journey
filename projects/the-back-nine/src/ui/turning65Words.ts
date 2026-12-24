/**
 * src/ui/turning65Words.ts: the year each of them turns 65, in words, where their birth month splits it into marketplace
 * months and then Medicare months (`src/engine/turning65.ts`). That year's premiums are part of a year's, so every page that
 * draws them says the months. Read off what the run priced for each person that year, never off an age alone: cover at work
 * can delay Medicare, and then the year is whole.
 */
import { monthsBeforeMedicare } from '@engine/turning65'
import type { LedgerYearRow, PremiumCover } from '@shared/model'
import { slots } from './copy'
import type { TableMeta, TablePerson } from './workbench/tableRun'

/** The months line for one person in sim year `t`, or null in any other year. `year` opens the sentence; null where the line
 *  already sits under its year. */
export function turning65Line(person: Pick<TablePerson, 'mid' | 'currentAge' | 'birthMonth'>, t: number, cover: PremiumCover, year: number | null): string | null {
  const before = monthsBeforeMedicare(person.birthMonth)
  // The plan's first year stays whole: no marketplace price was asked for someone 65 in it.
  if (t === 0 || person.currentAge + t !== 65 || before === 0) return null
  if (cover === 'marketplace-then-medicare') return slots.healthTurning65Both(year, person.mid, before)
  // Cover at work held them until then, or their price is $0: B9 adds the Medicare alone.
  return cover === 'medicare' ? slots.healthTurning65Medicare(year, person.mid, 12 - before) : null
}

/** A year table's own notes for one of its rows. */
export const turning65Notes = (meta: TableMeta, r: LedgerYearRow): readonly string[] =>
  meta.people.flatMap((p, i) => turning65Line(p, r.t, r.premiumsByPerson[i]?.cover ?? 'none', null) ?? [])
