/**
 * An account kind's display name (copy-routed; the stored value stays the model enum). Moved out of
 * `AccountEntry.tsx` by Act 6's RC0, unchanged.
 */
import { copy, type CopyKey } from '@ui/copy'
import type { AccountKind } from '@shared/model'

const KIND_LABELS: Readonly<Record<AccountKind, CopyKey>> = {
  '401k': 'kind401k',
  '403b': 'kind403b',
  'traditional-ira': 'kindTraditionalIra',
  'roth-401k': 'kindRoth401k',
  'roth-ira': 'kindRothIra',
  brokerage: 'kindBrokerage',
  hsa: 'kindHsa',
  'inherited-ira': 'kindInheritedIra',
}

export const kindLabel = (kind: AccountKind): string => copy[KIND_LABELS[kind]]

/** His sit-down's note 25: a bank account is a brokerage account that holds only cash (the Add menus make one so since
 *  note 13), read from the account and never saved apart, so one saved before this reopens as a bank account. A brokerage
 *  listed by lines with only a cash line (a money market typed as cash) reads as one too. */
export const isBankAccount = (a: { readonly kind: AccountKind; readonly holdings?: readonly { readonly kind: string }[] | undefined }): boolean =>
  a.kind === 'brokerage' && a.holdings !== undefined && a.holdings.length > 0 && a.holdings.every((h) => h.kind === 'cash')

/** An entered account's kind in words: a bank account says so. */
export const accountKindWords = (a: { readonly kind: AccountKind; readonly holdings?: readonly { readonly kind: string }[] | undefined }): string =>
  isBankAccount(a) ? copy.bankAccountName : kindLabel(a.kind)
