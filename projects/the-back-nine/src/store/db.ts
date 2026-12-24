/**
 * The vault's IndexedDB layer (P1·U4) — record persistence ONLY. No keys, no
 * plaintext, no session state live here: this layer moves the three single-sourced
 * record shapes (src/shared/model.ts — burned/063) in and out of one object store,
 * and its whole contract is ATOMICITY + HONEST CLASSIFICATION.
 *
 * ATOMICITY: every multi-record mutation is ONE IndexedDB transaction — IndexedDB's
 * auto-abort/rollback is the tear guard (a partial first save that wrote the
 * passphrase wrap but not the recovery wrap would strand the survivor, discovered
 * only at recovery time). A save reports success ONLY after `tx.done` resolves.
 * `rewriteModel` is the single-record degenerate case — the model re-written under
 * the EXISTING in-memory DK with a fresh IV, wraps untouched (but for a rotted recovery wrap, healed) — so the U8 v2→v3 vault
 * upgrade (never built) and any later model-only schema upgrade inherit this atomicity instead
 * of re-implementing it. No version bump since (4 on: `CURRENT_SCHEMA_VERSION`'s docblock lists
 * them) has needed one: an older plan is relabeled at decode; the disk changes at the next Save.
 *
 * DURABILITY is best-effort + backstopped: the write COMMITS before
 * `navigator.storage.persist()` is attempted; its boolean is advisory only and never
 * rolls back a successful save. Eviction (Safari ~7-day idle) surfaces on the next
 * load as the clean `no-vault` state — restore is a first-class entry point, and the
 * exported file + phrase are the real durability backstop.
 *
 * QuotaExceededError → a typed `quota` failure (the calm "use your export" state),
 * with the prior vault intact — never a false "saved".
 */
import { openDB, type IDBPDatabase, type IDBPObjectStore } from 'idb'

import {
  BACKUP_NOTE_FIELDS,
  BACKUP_NOTE_KEY,
  MODEL_RECORD_FIELDS,
  SETUP_DRAFT_KEY,
  VAULT_DB_NAME,
  VAULT_KEYS,
  VAULT_STORE_NAME,
  WRAP_RECORD_FIELDS,
  type BackupNoteRecord,
  type ModelRecord,
  type WrapRecord,
} from '@shared/model'

export type VaultDb = IDBPDatabase<unknown>

export interface VaultRecords {
  readonly model: ModelRecord
  readonly passphraseWrap: WrapRecord
  readonly recoveryWrap: WrapRecord
}

export type VaultLoad =
  /** First-run AND post-eviction look identical — both are this clean state. */
  | { readonly kind: 'no-vault' }
  | ({ readonly kind: 'vault' } & VaultRecords)
  /** A partial or shape-invalid record set: on-disk damage. The calm copy points at
   *  restore ("use your export") — never a half-vault handed to the crypto layer. The records
   *  that ARE whole come along, each present only when it is stored and passes its shape test:
   *  with no `model`, nothing on this disk holds the plan; with one, it may still open. */
  | ({ readonly kind: 'damaged'; readonly detail: string } & Partial<VaultRecords>)

export type VaultWrite =
  | { readonly ok: true; readonly persistGranted: boolean | null }
  | { readonly ok: false; readonly reason: 'quota' }
  | { readonly ok: false; readonly reason: 'no-vault' }
  | { readonly ok: false; readonly reason: 'write-failed'; readonly detail: string }

/** `onClosed`: the browser closed the connection itself, so the next use must open another. */
export async function openVaultDb(onClosed?: () => void): Promise<VaultDb> {
  return openDB(VAULT_DB_NAME, 1, {
    terminated: () => onClosed?.(),
    upgrade(db) {
      db.createObjectStore(VAULT_STORE_NAME)
    },
  })
}

// ---------------------------------------------------------------------------
// Vault-write serialization — the ONE primitive every vault mutator runs under
// (the session's saves/wraps AND backup.ts's restore). Two layers compose:
//   - a module-level FIFO chain: serializes every caller in this JS realm (all
//     sessions in one tab share it — the U4 review's same-realm TOCTOU fix);
//   - a cross-tab Web Lock per step (real browsers): serializes across tabs.
// Check-then-write critical sections (firstSave's vault-exists check, restore's
// no-vault check) run their CHECK inside the same serialized fn as their WRITE,
// which is what makes "two tabs both first-saving/restoring" unable to splice a
// mixed vault (one tab's model under another tab's wraps — undecryptable).
// ---------------------------------------------------------------------------

const WEB_LOCK_NAME = 'the-back-nine-vault-write'

/** The Web-Locks branch predicate, EXPORTED so a test can observe the branch the shipped code
 *  actually takes instead of re-deriving it. `e2e/vaultHarness.ts`'s `platformCaps()` imports this:
 *  a hand copy of the condition there would keep reporting `hasWebLocks: true` after a drift in THIS
 *  line, and `e2e/vault.spec.ts`'s "must run under a REAL Web Lock" assertion would go on passing
 *  while the loop actually ran on the bare-`fn()` fallback below. Narrowed from the former truthy
 *  test to `=== 'function'`: the only value that differs is a truthy NON-callable
 *  `navigator.locks.request`, which the truthy branch would have called and thrown on. */
export const hasWebLocks = (): boolean =>
  typeof navigator !== 'undefined' && typeof navigator.locks?.request === 'function'

const underWebLock = <T>(fn: () => Promise<T>): Promise<T> => {
  if (hasWebLocks()) {
    return navigator.locks.request(WEB_LOCK_NAME, fn) as Promise<T>
  }
  return fn()
}

let realmWriteChain: Promise<void> = Promise.resolve()

/** Run `fn` serialized after every previously enqueued vault write (realm-wide),
 *  under the cross-tab Web Lock. The chain swallows rejections (a failed write
 *  never poisons the FIFO); the returned promise carries `fn`'s own outcome. */
export function serializeVaultWrite<T>(fn: () => Promise<T>): Promise<T> {
  const run = realmWriteChain.then(() => underWebLock(fn))
  realmWriteChain = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

/** Strict shape check against the single-sourced field sets: exactly the defined
 *  fields, every one a Uint8Array. An extra field is damage, not tolerance — a field
 *  this gate doesn't know is a field that could carry key material unnoticed. */
function isRecordShape(value: unknown, fields: readonly string[]): boolean {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  if (Object.keys(record).length !== fields.length) return false
  return fields.every((f) => record[f] instanceof Uint8Array)
}
const isModelRecord = (value: unknown): value is ModelRecord => isRecordShape(value, MODEL_RECORD_FIELDS)
const isWrapRecord = (value: unknown): value is WrapRecord => isRecordShape(value, WRAP_RECORD_FIELDS)

const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => a.length === b.length && a.every((byte, i) => byte === b[i])

/** Byte for byte the same record. Both arguments must already have passed the shape test: a missing field throws. */
export const sameModel = (a: ModelRecord, b: ModelRecord): boolean =>
  sameBytes(a.iv, b.iv) && sameBytes(a.ciphertext, b.ciphertext)
const sameWrap = (a: WrapRecord, b: WrapRecord): boolean =>
  sameBytes(a.salt, b.salt) && sameBytes(a.iv, b.iv) && sameBytes(a.wrappedDataKey, b.wrappedDataKey)
/** All three records, byte for byte. Every restore and every new passphrase mints a new passphrase wrap, so a plan that
 *  anything has touched since never matches, even where its model's bytes are the same ones. */
export const sameVault = (a: VaultRecords, b: VaultRecords): boolean =>
  sameModel(a.model, b.model) && sameWrap(a.passphraseWrap, b.passphraseWrap) && sameWrap(a.recoveryWrap, b.recoveryWrap)

/** The backup-note's shape gate (its field is a NUMBER, not bytes — so it needs its own check,
 *  not isRecordShape). A note whose count is missing/non-finite (a torn structured-clone null/NaN,
 *  DND/009) is malformed → the reader treats it as absent (re-offer, the safe direction). */
function isBackupNoteShape(value: unknown): value is BackupNoteRecord {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  if (Object.keys(record).length !== BACKUP_NOTE_FIELDS.length) return false
  return typeof record.exportedCount === 'number' && Number.isFinite(record.exportedCount)
}

const isQuotaError = (e: unknown): boolean =>
  typeof e === 'object' && e !== null && (e as { name?: unknown }).name === 'QuotaExceededError'

/** Commit-then-ask durability: advisory only, never blocks or rolls back a save. */
async function requestPersist(): Promise<boolean | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist()
    }
  } catch {
    // Advisory — a throwing persist() must never turn a committed save into a failure.
  }
  return null
}

export async function loadVault(db: VaultDb): Promise<VaultLoad> {
  const tx = db.transaction(VAULT_STORE_NAME)
  const store = tx.objectStore(VAULT_STORE_NAME)
  const [model, passphraseWrap, recoveryWrap] = await Promise.all([
    store.get('model'),
    store.get('passphraseWrap'),
    store.get('recoveryWrap'),
  ])
  await tx.done

  const present = [model, passphraseWrap, recoveryWrap].filter((r) => r !== undefined).length
  if (present === 0) return { kind: 'no-vault' }
  const damaged = (detail: string): VaultLoad => ({
    kind: 'damaged',
    detail,
    ...(isModelRecord(model) ? { model } : {}),
    ...(isWrapRecord(passphraseWrap) ? { passphraseWrap } : {}),
    ...(isWrapRecord(recoveryWrap) ? { recoveryWrap } : {}),
  })
  if (present < 3) return damaged(`vault holds ${present} of 3 records`)

  if (!isModelRecord(model)) return damaged('model record is malformed')
  if (!isWrapRecord(passphraseWrap)) return damaged('passphraseWrap record is malformed')
  if (!isWrapRecord(recoveryWrap)) return damaged('recoveryWrap record is malformed')
  return { kind: 'vault', model, passphraseWrap, recoveryWrap }
}

/** The stored model alone, or null where it is missing or malformed. A plan whose WRAP is gone may still have a whole
 *  model. */
export async function readStoredModel(db: VaultDb): Promise<ModelRecord | null> {
  const model: unknown = await db.get(VAULT_STORE_NAME, 'model')
  return isModelRecord(model) ? model : null
}

type WritableVaultStore = IDBPObjectStore<
  unknown,
  [typeof VAULT_STORE_NAME],
  typeof VAULT_STORE_NAME,
  'readwrite'
>

/** Run `mutate` inside one readwrite transaction with the quota/abort plumbing shared
 *  by every write op. `mutate` may refuse (returning a failure) — the tx is aborted. */
async function inWriteTransaction(
  db: VaultDb,
  mutate: (store: WritableVaultStore) => Promise<VaultWrite | null>,
): Promise<VaultWrite>
async function inWriteTransaction<R>(
  db: VaultDb,
  mutate: (store: WritableVaultStore) => Promise<VaultWrite | R | null>,
): Promise<VaultWrite | R>
async function inWriteTransaction<R>(
  db: VaultDb,
  mutate: (store: WritableVaultStore) => Promise<VaultWrite | R | null>,
): Promise<VaultWrite | R> {
  const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
  try {
    const refusal = await mutate(tx.objectStore(VAULT_STORE_NAME))
    if (refusal) {
      tx.abort()
      await tx.done.catch(() => undefined)
      return refusal
    }
    await tx.done
  } catch (e) {
    try {
      tx.abort()
    } catch {
      // already aborted/finished — rollback has occurred either way
    }
    await tx.done.catch(() => undefined)
    if (isQuotaError(e)) return { ok: false, reason: 'quota' }
    return { ok: false, reason: 'write-failed', detail: e instanceof Error ? e.message : String(e) }
  }
  return { ok: true, persistGranted: await requestPersist() }
}

/** The full-vault write: first save AND restore both land here — model + both wraps,
 *  all-or-nothing, TOTAL (the store is cleared in the same transaction first, so a
 *  restore over a damaged/partial vault can never leave a stale stray record). */
export async function writeVault(db: VaultDb, records: VaultRecords): Promise<VaultWrite> {
  return inWriteTransaction(db, async (store) => {
    // Per-put promises reject with AbortError if the tx aborts — the transaction's
    // own `done` carries the real outcome, so the per-put rejections are swallowed.
    void store.clear().catch(() => undefined)
    void store.put(records.model, 'model').catch(() => undefined)
    void store.put(records.passphraseWrap, 'passphraseWrap').catch(() => undefined)
    void store.put(records.recoveryWrap, 'recoveryWrap').catch(() => undefined)
    return null
  })
}

/** The two wraps as the caller's session last read or wrote them: its proof that the plan stored now is still its own.
 *  Null for one that was missing or malformed when the session opened the plan by the other credential. */
export interface KnownWraps {
  readonly passphraseWrap: WrapRecord | null
  readonly recoveryWrap: WrapRecord | null
}

/** The stored wraps are not the caller's: a restore put a plan from another first Save here, another tab deleted the
 *  plan, or both wraps went bad at once. The caller's data key cannot be the one they open, so its write would leave a
 *  plan nothing can open. */
export type PlanChangedRefusal = { readonly ok: false; readonly reason: 'plan-changed' }

/**
 * Whether a write under the caller's data key belongs beside the stored wraps. Judged INSIDE the write's own
 * transaction, so a tab that was frozen or never answered a probe is caught too.
 *
 * The recovery wrap names the data key: `writeVault` writes it, and `setRecoveryWrap` where it was lost. A stored one that
 * differs from the caller's has three causes, and the PASSPHRASE wrap tells them apart. Every restore and every new
 * recovery word mints a new passphrase wrap, so beside the caller's own passphrase wrap it is rot, never either of those:
 * `heal` puts the good copy back in the same transaction (refused, he would reload and take the rotted one as his own).
 * Anything else is another plan, a new recovery word, or no plan at all: a tab that slept through the delete of an
 * unreadable plan is told the plan changed, and offered its backup.
 * The caller's own copy is trusted as read: a tab that opened by passphrase AFTER the rot holds the rotted wrap, and
 * nothing can see that without the recovery word.
 *
 * A NULL known wrap proves nothing, and it must never reach the store: `put` takes `unknown`, so no type stops one. With no
 * recovery wrap of its own the caller has nothing to write beside; with no passphrase wrap it can match, never heal.
 */
function judgeWraps(
  stored: { readonly passphraseWrap: unknown; readonly recoveryWrap: unknown },
  known: KnownWraps,
): 'same' | 'heal' | 'plan-changed' {
  if (known.recoveryWrap === null) return 'plan-changed'
  if (isWrapRecord(stored.recoveryWrap) && sameWrap(stored.recoveryWrap, known.recoveryWrap)) return 'same'
  if (known.passphraseWrap === null) return 'plan-changed'
  if (isWrapRecord(stored.passphraseWrap) && sameWrap(stored.passphraseWrap, known.passphraseWrap)) return 'heal'
  return 'plan-changed'
}

/** The one body of both in-place writers: judge the stored wraps, heal a rotted recovery wrap, put `record` at `key`.
 *  Refuses `no-vault` where the record it leaves in place (`beside`) is gone: that would strand a half vault. */
async function rewriteBeside(
  db: VaultDb,
  key: 'model' | 'passphraseWrap',
  record: ModelRecord | WrapRecord,
  beside: 'model' | 'passphraseWrap',
  known: KnownWraps,
): Promise<VaultWrite | PlanChangedRefusal> {
  return inWriteTransaction<PlanChangedRefusal>(db, async (store) => {
    const [model, passphraseWrap, recoveryWrap] = await Promise.all([
      store.get('model'),
      store.get('passphraseWrap'),
      store.get('recoveryWrap'),
    ])
    const stored = { model, passphraseWrap, recoveryWrap }
    const verdict = judgeWraps(stored, known)
    if (verdict === 'plan-changed') return { ok: false, reason: verdict }
    if (stored[beside] === undefined) return { ok: false, reason: 'no-vault' }
    if (verdict === 'heal') void store.put(known.recoveryWrap, 'recoveryWrap').catch(() => undefined)
    void store.put(record, key).catch(() => undefined)
    return null
  })
}

/** The model-only re-encrypt entry point: a fresh box under the EXISTING DK, the passphrase wrap
 *  untouched and the recovery wrap touched only to heal it ({@link judgeWraps}). Refuses against a vault that isn't
 *  fully present — a model record without its wraps is a stranded vault, not a save. */
export function rewriteModel(
  db: VaultDb,
  model: ModelRecord,
  known: KnownWraps,
): Promise<VaultWrite | PlanChangedRefusal> {
  return rewriteBeside(db, 'model', model, 'passphraseWrap', known)
}

/** The passphrase-change record op: swap the passphrase wrap (same key, one put —
 *  the new wrap replaces the old in the same transaction). The recovery wrap as in {@link rewriteModel}. */
export function replacePassphraseWrap(
  db: VaultDb,
  wrap: WrapRecord,
  known: KnownWraps,
): Promise<VaultWrite | PlanChangedRefusal> {
  return rewriteBeside(db, 'passphraseWrap', wrap, 'model', known)
}

/**
 * Put a NEW recovery wrap where the stored one was lost: the only writer of one beside `writeVault`, for a session that
 * opened the plan by its passphrase. Judged inside its one transaction, and refused `plan-changed` with nothing written
 * unless all three hold:
 * - the stored model is the very record the caller's key opened, which proves that key is this plan's;
 * - the stored passphrase wrap is the caller's own, or is missing or malformed too. A whole one that differs is a restore
 *   or a new passphrase;
 * - the stored recovery wrap is missing or malformed. A whole one means another tab put the good one back, or a restore
 *   landed: a recovery word that still opens the plan is never written over.
 *
 * `next.passphraseWrap` must be a FRESH record (the same passphrase, a new iv). An open tab that still holds the old
 * recovery wrap then matches neither stored wrap and is refused; beside its own passphrase wrap it would heal the old
 * word back over the new one. The backup note goes too: no file on record opens with the new word.
 */
export function setRecoveryWrap(
  db: VaultDb,
  next: Pick<VaultRecords, 'recoveryWrap' | 'passphraseWrap'>,
  expect: Pick<VaultRecords, 'model' | 'passphraseWrap'>,
): Promise<VaultWrite | PlanChangedRefusal> {
  return inWriteTransaction<PlanChangedRefusal>(db, async (store) => {
    const [model, passphraseWrap, recoveryWrap] = await Promise.all([
      store.get('model'),
      store.get('passphraseWrap'),
      store.get('recoveryWrap'),
    ])
    const ownModel = isModelRecord(model) && sameModel(model, expect.model)
    const ownPassphrase = !isWrapRecord(passphraseWrap) || sameWrap(passphraseWrap, expect.passphraseWrap)
    if (!ownModel || !ownPassphrase || isWrapRecord(recoveryWrap)) return { ok: false, reason: 'plan-changed' }
    void store.put(next.recoveryWrap, 'recoveryWrap').catch(() => undefined)
    void store.put(next.passphraseWrap, 'passphraseWrap').catch(() => undefined)
    void store.delete(BACKUP_NOTE_KEY).catch(() => undefined)
    return null
  })
}

/** Read the sibling backup-note's export count. Returns 0 for ABSENT or MALFORMED — the safe
 *  direction: a lost/garbled note re-offers a backup, never silently claims one exists. A pure
 *  read (its own readonly transaction); it never touches the three vault records. */
export async function readBackupNote(db: VaultDb): Promise<number> {
  const tx = db.transaction(VAULT_STORE_NAME)
  const note = await tx.objectStore(VAULT_STORE_NAME).get(BACKUP_NOTE_KEY)
  await tx.done
  return isBackupNoteShape(note) ? note.exportedCount : 0
}

/** Record that an off-device backup was saved from this device: increment the sibling note
 *  (absent ⇒ 1) inside ONE readwrite transaction. REFUSES `no-vault` when the three vault
 *  records are not all present — a note without a vault is meaningless (mirrors rewriteModel's
 *  guard). With `known` it also refuses `plan-changed` beside a recovery wrap that is not the caller's: a tab that slept
 *  through a new recovery word can still save a file, and the note would vouch for a file the new word does not open.
 *  Callers serialize this through `serializeVaultWrite`, exactly like the other mutators. */
export async function markBackupMade(db: VaultDb, known?: KnownWraps): Promise<VaultWrite | PlanChangedRefusal> {
  return inWriteTransaction<PlanChangedRefusal>(db, async (store) => {
    // All four reads in ONE Promise.all (the proven rewriteModel/replacePassphraseWrap read-then-put
    // pattern) — no sequential get to risk the transaction auto-closing between awaits.
    const [model, pw, rw, existing] = await Promise.all([
      store.get('model'),
      store.get('passphraseWrap'),
      store.get('recoveryWrap'),
      store.get(BACKUP_NOTE_KEY),
    ])
    if (model === undefined || pw === undefined || rw === undefined) return { ok: false, reason: 'no-vault' }
    if (known !== undefined && judgeWraps({ passphraseWrap: pw, recoveryWrap: rw }, known) !== 'same') {
      return { ok: false, reason: 'plan-changed' }
    }
    const prior = isBackupNoteShape(existing) ? existing.exportedCount : 0
    const next: BackupNoteRecord = { exportedCount: (prior > 0 ? prior : 0) + 1 }
    void store.put(next, BACKUP_NOTE_KEY).catch(() => undefined)
    return null
  })
}

/** The kept setup's raw record, or undefined. `setupDraft.ts` judges it. */
export async function readSetupRecord(db: VaultDb): Promise<unknown> {
  return db.get(VAULT_STORE_NAME, SETUP_DRAFT_KEY)
}

const tokenOf = (record: unknown): unknown => (record as { token?: unknown } | undefined)?.token

/** The kept setup's token, or undefined where none is kept. */
export async function readSetupToken(db: VaultDb): Promise<unknown> {
  return tokenOf(await readSetupRecord(db))
}

export type SetupWriteRefusal = { readonly ok: false; readonly reason: 'vault-exists' | 'moved' }

/** Write the kept setup. Both refusals are judged inside the write's own transaction: `vault-exists` (a Save landed first,
 *  and a late write must never put plain figures back beside the locked plan) and `moved` (the record is not the one this
 *  tab last read or wrote, so another tab changed or cleared it). Callers serialize through `serializeVaultWrite`. */
export async function writeSetupRecord(
  db: VaultDb,
  record: { readonly token: string },
  lastToken: string | undefined,
): Promise<VaultWrite | SetupWriteRefusal> {
  return inWriteTransaction<SetupWriteRefusal>(db, async (store) => {
    const [existing, ...vault] = await Promise.all([store.get(SETUP_DRAFT_KEY), ...VAULT_KEYS.map((k) => store.get(k))])
    if (vault.some((r) => r !== undefined)) return { ok: false, reason: 'vault-exists' }
    if (tokenOf(existing) !== lastToken) return { ok: false, reason: 'moved' }
    void store.put(record, SETUP_DRAFT_KEY).catch(() => undefined)
    return null
  })
}

/** Delete the kept setup ("Start over"). */
export async function clearSetupRecord(db: VaultDb): Promise<void> {
  await db.delete(VAULT_STORE_NAME, SETUP_DRAFT_KEY)
}

/** Wipe the vault, in one transaction. ONE production caller: `session.deleteUnreadablePlan`, which judges the stored
 *  records in the same serialized step and clears only a plan nothing can read. Never call it from a screen, and never
 *  before a restore has proven its file and its word (that pre-clear was council-killed, see `RestoreFlow.tsx`). The
 *  other callers are the dev seed planter, the tests and the e2e harness. */
export async function clearVault(db: VaultDb): Promise<void> {
  const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
  // The failure arrives through `tx.done`; the request's own rejection would go unhandled beside it.
  void tx.objectStore(VAULT_STORE_NAME).clear().catch(() => undefined)
  await tx.done
}
