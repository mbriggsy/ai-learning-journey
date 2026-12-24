/** src/ui/benefitCutLine.ts: the one line every page that prints Social Security dollars carries while the household's own cut
 *  is on (`src/intake/benefitCut.ts`), read off the draft the page's figures were run from, never the live one. */
import type { ScenarioDraft } from '@store/memoryModel'
import { slots } from './copy'

export const cutLineOf = (d: Pick<ScenarioDraft, 'socialSecurityCutPct'>): string | null => (d.socialSecurityCutPct === undefined ? null : slots.ssCutOn(d.socialSecurityCutPct))
