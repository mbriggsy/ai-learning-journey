/** src/intake/heirs.ts: the saved facts no run reads, taken off a draft for the key of a run. */
import type { Heir } from '@shared/model'
import { withoutHomeWorth, type NetWorthDraft } from './netWorth'

type Unread = Omit<NetWorthDraft, 'startCalendarYear'> & { readonly heirs?: readonly Heir[] }

/** The draft less its heirs, its two home figures and its past months (`withoutHomeWorth`): typing one then asks for no run. */
export function withoutUnread<D extends Unread>(draft: D): D {
  if (draft.heirs === undefined) return withoutHomeWorth(draft)
  const { heirs: _heirs, ...rest } = draft
  return withoutHomeWorth(rest as unknown as D)
}
