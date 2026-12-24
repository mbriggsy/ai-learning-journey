/**
 * The vault session (P1·U4) — key lifecycle + lock/unlock + THE WRITE-GATE SEAM.
 *
 * CONTRACT #4, STATED ONCE (the one predicate): a write is permitted iff
 *   (a derived session DK exists) AND (the on-disk passphraseWrap is current or was
 *   just minted this session) AND (this session holds a recovery wrap) AND (this session
 *   is the single active writer) AND (no lock is in progress).
 * The SAME `writable()` seam refuses an unkeyed write, a recovery-unlocked write
 * before the mandatory new-passphrase re-mint, a write of a plan whose recovery wrap was
 * lost before a new one is set, a second-tab write, AND a write
 * issued during a lock's drain window — there is no second hand-enforced rule to
 * drift. This is the structural guarantee that makes the survivor-stranded
 * catastrophe (saving while the on-disk passphraseWrap still encodes a forgotten
 * passphrase) impossible by construction.
 *
 * LOCK AUTHORITY (the U4 boundary-review fold): `lock()` is SYNCHRONOUSLY
 * authoritative. At entry it bumps the session epoch and raises `locking` before
 * any await, so (a) `writable()` refuses new writes immediately, (b) no new
 * unlock/recovery/firstSave can start mid-drain, and (c) every long-running op
 * (unlock / recoveryUnlock / firstSave / setNewPassphrase / save) captures the
 * epoch at entry and re-checks it after each await BEFORE installing any state or
 * restoring any status — a lock that lands during a ~1s PBKDF2 derive cancels the
 * op (typed 'cancelled') instead of being resurrected over. The secret-drop in
 * lock() sits in a `finally`, so even a rejecting Web Locks request (document
 * not fully active during unload — exactly when lock-on-close fires) cannot leave
 * keys resident or the state machine wedged.
 *
 * HONEST LOCK: JS/WebCrypto cannot byte-scrub a CryptoKey or a string. `lock()`
 * drops this session's ONLY references to the keys and the decrypted model (GC-
 * eligible, fresh derivation required for any later decrypt) — we claim reference-
 * drop + mandatory re-derive, never cryptographic zeroization.
 *
 * NO LOCKOUT, BY DESIGN: the meaningful attacker is OFFLINE (they extracted the
 * IndexedDB blob and brute-force PBKDF2 on their own hardware — they never click
 * Unlock). A client-side retry limit adds zero security against them and can only
 * lock the legitimate household out. KDF hardness + the passphrase floor are the
 * defense; do not "harden" this with a rate-limiter.
 *
 * PENDING STATES: every derivation window ('unlocking' / 'securing') is a rendered
 * state owned HERE, set synchronously at entry — the UI contract never relies on
 * the platform off-threading `deriveKey`.
 *
 * SINGLE ACTIVE WRITER: Web Locks serializes individual write transactions, but two
 * tabs could each unlock and race saves (a silent lost save). A BroadcastChannel
 * claim protocol closes the sequential case: a second tab unlocking an already-
 * unlocked vault is told so and stays read-only. (Two tabs unlocking in the SAME
 * ~150 ms probe window can still both claim — a disclosed residual; their writes
 * remain serialized and untorn via Web Locks, and the check-inside-critical-section
 * pattern below keeps firstSave/restore from ever splicing a mixed vault.) A
 * recovery unlock CLAIMS writer-hood immediately (its only exit is the re-mint
 * write) and, for a plan the word opens, is refused outright if another tab is active.
 *
 * WRITE FAILURE CONTRACT: the three write ops (firstSave / setNewPassphrase / save)
 * return typed results for EVERY failure — an unexpected crypto/locks throw maps to
 * 'write-failed', never a raw rejection (the calm "couldn't save, use your export"
 * states are the UI contract). unlock/recoveryUnlock keep loud rethrow for
 * non-CipherAuthError programming errors on purpose: their typed arms all describe
 * the VAULT's condition, and mislabeling an internal bug as "data damaged" would be
 * the calm-but-wrong sin in the scariest direction.
 *
 * RESTORE OVER A DAMAGED PLAN (2026-12-23): a session that has PROVEN the stored model
 * unreadable (its credential opened the wrap, the model still failed authentication, twice)
 * remembers the exact records. `restore` hands the model to `restoreVault`, which replaces the
 * stored plan only while those bytes are still the ones on disk. Nothing else may ask
 * for a replace: a wrong credential proves nothing, and a model that decrypts whole but
 * this build cannot decode is not damage (a later build may read it).
 *
 * THE ONE DELETE (2026-12-23): `deleteUnreadablePlan` is the app's only way to delete a saved plan, and it cannot be
 * undone, so it runs only on a stored plan whose MODEL no key held with it can read. That is THE RULE (`mayDelete`, below):
 * the model record is missing or malformed, or the three stored records are byte for byte the three this session proved
 * unreadable. Never widen it. A whole model beside a bad wrap is refused: another credential, or a backup's key, may
 * still open that plan.
 *
 * ONE WRAP LOST (2026-12-23). A stored plan whose model is whole beside ONE missing or malformed wrap opens by the
 * credential whose wrap is left, and gets the lost one back before it can be written:
 * - the PASSPHRASE wrap is lost: the recovery word opens the plan, and the mandatory `setNewPassphrase` writes a new one;
 * - the RECOVERY wrap is lost: the passphrase opens the plan, `unlock` answers `needsRecoveryWord`, and
 *   `setNewRecoveryWord` writes a new one. No screen may show the plan as saved before that. Beside a tab that has the
 *   plan open it opens view-only and asks nothing: that tab holds the good wrap, and its next Save puts it back (or it
 *   opened after the loss too, and is at the word step itself).
 * Nothing is written before the model has decrypted AND decoded under the opened key. A model that fails there sets no
 * proof: the store has no three whole records to prove, and a restore over it needs none.
 *
 * WHAT THIS SESSION OPENED (2026-12-23): an open session remembers the two wraps and the encrypted model record as it
 * last read or wrote them. The wraps go down with every in-place write, which refuses `plan-changed` where the stored
 * ones are another first Save's (db.ts, `judgeWraps`): this session's key could never be the one they open. The record
 * and the recovery wrap together are a whole backup file, so `exportBackup` answers with this tab's plan, whatever has
 * become of the disk. The one session that cannot is one that opened a plan whose recovery wrap was lost.
 */
import { type AnyScenario, type ModelRecord, type WrapRecord } from '@shared/model'
import { decodeScenario, encodeScenario } from '@shared/scenarioCodec'

import {
  CipherAuthError,
  decrypt,
  encrypt,
  mintWrappedDataKey,
  rewrapDataKey,
  unwrapDataKey,
  type GcmBox,
} from '../crypto/cipher'
import {
  SALT_BYTES,
  deriveNewPassphraseKey,
  derivePassphraseKey,
  type FloorCheckedPassphrase,
} from '../crypto/kdf'
import {
  clearVault,
  loadVault,
  markBackupMade,
  readBackupNote,
  readStoredModel,
  replacePassphraseWrap,
  rewriteModel,
  sameModel,
  sameVault,
  serializeVaultWrite,
  setRecoveryWrap,
  writeVault,
  type KnownWraps,
  type PlanChangedRefusal,
  type VaultDb,
  type VaultLoad,
  type VaultRecords,
  type VaultWrite,
  readSetupToken,
} from './db'
import { backupFileOf, exportVault, refusesRestore, restoreVault, type ExportResult, type RestoreResult } from './backup'

export type SessionStatus = 'locked' | 'unlocking' | 'securing' | 'unlocked' | 'recovery-unlocked'

export type FirstSaveResult =
  | { readonly ok: true }
  | {
      readonly ok: false
      readonly reason:
        | 'not-locked'
        | 'vault-exists'
        | 'open-in-another-tab'
        /** Another tab changed the kept setup since this one read it: saving would clear its entries. */
        | 'setup-moved'
        | 'cancelled'
        | 'quota'
        /** The recovery credential equalled the daily passphrase — minting would let a
         *  guessed daily passphrase also open the cloud-resident export, collapsing the
         *  negative-pairing the two wraps exist to provide. Necessary, not sufficient
         *  (it catches exact collision, never correlation — see kdf.ts). */
        | 'recovery-equals-passphrase'
    }
  | { readonly ok: false; readonly reason: 'write-failed'; readonly detail: string }

/** The one way on from a plan that cannot be read, decided here because only here is the cause known.
 *  `restore`: the records themselves are broken (one is missing or malformed, or the model fails authentication under
 *  a key the credential opened), so a backup may take their place. `newer-version`: the model decrypted WHOLE and this
 *  build's decoder refused it, so a later build may read it and nothing may replace it. */
export type DamageRemedy = 'restore' | 'newer-version'

type DataDamaged = {
  readonly ok: false
  readonly reason: 'data-damaged'
  readonly remedy: DamageRemedy
  /** Whether `deleteUnreadablePlan` would take this plan as it stands (THE RULE): the screens offer to start over only
   *  then. The store judges it again at the press. */
  readonly canStartNew: boolean
  readonly detail: string
}

/** The credential typed is the one whose wrap was lost, and the other one's is whole: that one may open the plan. */
type OtherCredential = { readonly ok: false; readonly reason: 'other-credential' }

export type UnlockResult =
  | {
      readonly ok: true
      readonly readOnly: boolean
      /** Present only where the plan opened writable and its stored recovery wrap was lost: every write is refused until
       *  `setNewRecoveryWord` lands, so the caller asks for the word before it shows the plan. */
      readonly needsRecoveryWord?: true
    }
  | { readonly ok: false; readonly reason: 'not-locked' | 'no-vault' | 'wrong-passphrase' | 'cancelled' }
  | { readonly ok: false; readonly reason: 'newer-version'; readonly got: number }
  | OtherCredential
  | DataDamaged

export type RecoveryUnlockResult =
  | { readonly ok: true }
  | {
      readonly ok: false
      readonly reason: 'not-locked' | 'no-vault' | 'wrong-recovery-passphrase' | 'open-in-another-tab' | 'cancelled'
    }
  | { readonly ok: false; readonly reason: 'newer-version'; readonly got: number }
  | OtherCredential
  | DataDamaged

/** `plan-changed` on either in-place write: the plan stored here is no longer this session's. Another tab restored one from
 *  a different first Save, or the stored plan is gone (deleted, or cleared by the browser). Nothing was written, and this session still holds its own plan. */
export type SaveResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'not-writable' | 'quota' | 'plan-changed' }
  | { readonly ok: false; readonly reason: 'write-failed'; readonly detail: string }

export type SetPassphraseResult =
  | { readonly ok: true }
  | {
      readonly ok: false
      readonly reason: 'no-session-key' | 'open-in-another-tab' | 'op-in-flight' | 'cancelled' | 'quota' | 'plan-changed'
    }
  | { readonly ok: false; readonly reason: 'write-failed'; readonly detail: string }

/** `recovery-equals-passphrase`: the word opens the passphrase's own wrap, so it IS the passphrase. Nothing was written, and
 *  another word may be tried. `plan-changed`: the stored plan is no longer the one this session opened without a recovery
 *  wrap (another tab put the good wrap back, a restore landed, or the plan is gone). */
export type SetRecoveryResult =
  | { readonly ok: true }
  | {
      readonly ok: false
      readonly reason:
        | 'no-session-key'
        | 'open-in-another-tab'
        | 'op-in-flight'
        | 'cancelled'
        | 'quota'
        | 'plan-changed'
        | 'recovery-equals-passphrase'
    }
  | { readonly ok: false; readonly reason: 'write-failed'; readonly detail: string }

/** `vault-exists`: what is stored is not a plan proven unreadable (it was repaired, replaced, or never was one).
 *  `open-in-another-tab`: that tab may hold the last good copy. Every refusal deleted nothing. */
export type DeletePlanResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'vault-exists' | 'open-in-another-tab' }
  | { readonly ok: false; readonly reason: 'write-failed'; readonly detail: string }

export interface VaultSession {
  status(): SessionStatus
  /** The live in-memory model. Typed deeply readonly — treat it as immutable; a
   *  caller mutating through a cast desyncs memory from disk (the readonly types
   *  are this project's enforcement style, same as the engine's). */
  currentModel(): AnyScenario | null
  /** Monotone lock counter, bumped SYNCHRONOUSLY at every lock() entry — the
   *  engine-result discard predicate: a run's result is rendered only if
   *  `lockEpoch()` still equals its value when the run started. The session's own
   *  long ops consult the same counter to cancel across a lock. */
  lockEpoch(): number
  /** The U0 PWA-update signal (true while a vault transaction is in flight). */
  isWriteInFlight(): boolean
  /** Resolves once the write tail AT CALL TIME commits — the deferred-skipWaiting
   *  hook. A write enqueued AFTER this call is not covered: the U0 handler must
   *  re-check `isWriteInFlight()` immediately before applying the update. */
  whenNoWriteInFlight(): Promise<void>
  firstSave(
    scenario: AnyScenario,
    passphrase: FloorCheckedPassphrase,
    recoveryPassphrase: FloorCheckedPassphrase,
    /** The kept setup's token as this tab last saw it. Given, the Save refuses where another tab has moved it on. */
    keptToken?: () => string | undefined,
  ): Promise<FirstSaveResult>
  unlock(passphrase: string): Promise<UnlockResult>
  recoveryUnlock(recoveryPassphrase: string): Promise<RecoveryUnlockResult>
  setNewPassphrase(passphrase: FloorCheckedPassphrase): Promise<SetPassphraseResult>
  /** Give the open plan a recovery word again, after an unlock that answered `needsRecoveryWord`. Refused at any other
   *  time: a recovery word that still works is never replaced here. */
  setNewRecoveryWord(word: FloorCheckedPassphrase): Promise<SetRecoveryResult>
  save(scenario: AnyScenario): Promise<SaveResult>
  /** A backup file of the plan THIS session holds, as last saved. With the plan open it succeeds whatever the disk holds:
   *  the file is built from the session's own record and recovery wrap. The one refusal is `damaged`, from a session that
   *  opened the plan without a recovery wrap: it has no word to give the file. First it repairs the stored model where
   *  that is missing or unreadable, as a best effort whose failure changes nothing. With no plan open it is
   *  `exportVault`. `target` is a live connection, since the session's own may be one the browser has closed. Left out
   *  (no connection could be opened), the repair fails on that dead one and the file still comes. */
  exportBackup(target?: VaultDb): Promise<ExportResult>
  /** Restore a backup file over a no-vault OR damaged vault, minting a fresh passphrase —
   *  the device-wiped survivor's door. A THIN wrapper over backup.restoreVault: it
   *  brackets the op in the write-in-flight accounting so the PWA update defers skipWaiting
   *  across the WHOLE restore (a mid-restore reload must never drop the survivor's recovery).
   *  After an unlock or recovery unlock that proved the stored model unreadable it may also
   *  REPLACE that plan: while another tab is the active writer it refuses, `open-in-another-tab`
   *  (that tab may hold the last good copy) or `vault-exists` once that tab's Save has changed the
   *  stored plan. Otherwise it names the unreadable record to restoreVault, which matches it byte
   *  for byte against the disk.
   *  It installs NO session state — the caller re-enters via unlock(newPassphrase). */
  restore(
    fileText: string,
    recoveryPassphrase: string,
    newPassphrase: FloorCheckedPassphrase,
  ): Promise<RestoreResult>
  /** Delete the stored plan, for good, where THE RULE says no build could ever read it (the header). The app's only
   *  delete of a saved plan. It never rejects, and it refuses from a session that is not locked. Where no plan is stored
   *  it answers ok and clears nothing: another tab may be keeping a new setup there. */
  deleteUnreadablePlan(): Promise<DeletePlanResult>
  /** True iff an off-device backup file was recorded as saved from THIS device (the sibling
   *  backup-note's count > 0). Absent/garbled note ⇒ false ⇒ the caller re-offers a backup (the
   *  safe direction). Advisory metadata — a pure read that never touches the three vault records. */
  hasBackupRecord(): Promise<boolean>
  /** Record that a backup file was saved from this device (increments the sibling note). Serialized
   *  like every vault write; SWALLOWS failure — advisory metadata must never break a flow (a failed
   *  write degrades to a spurious re-offer, the safe direction, never a throw). A view-only tab writes nothing: the plan
   *  stored by then may be another one, and the note would vouch for a file it does not match. */
  recordBackupMade(): Promise<void>
  lock(): Promise<void>
}

const VAULT_SESSION_CHANNEL = 'the-back-nine-vault-session'
/** How long a probing tab waits to hear an active writer before claiming. */
const CLAIM_WAIT_MS = 150
/** The same wait before the delete, which nothing can undo: a busy tab can miss the short one. */
const DELETE_WAIT_MS = 1_000
/** And before a plan opens without its recovery wrap: a tab that has the plan open still holds the good one, and its next
 *  Save puts it back. Missed, he sets a new word here, and that tab's Save is refused. */
const LOST_WRAP_WAIT_MS = 1_000

const freshSalt = (): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(SALT_BYTES))

type WriteFailure =
  | { readonly ok: false; readonly reason: 'quota' }
  | { readonly ok: false; readonly reason: 'write-failed'; readonly detail: string }

const mapWriteFailure = (w: Extract<VaultWrite, { ok: false }>): WriteFailure =>
  w.reason === 'quota'
    ? { ok: false, reason: 'quota' }
    : { ok: false, reason: 'write-failed', detail: w.reason === 'no-vault' ? 'vault missing' : w.detail }

const asWriteFailed = (e: unknown): Extract<WriteFailure, { readonly reason: 'write-failed' }> => ({
  ok: false,
  reason: 'write-failed',
  detail: e instanceof Error ? e.message : String(e),
})

/** Decrypt the stored model under a data key a credential has just opened, or null where it will not authenticate. Tried
 *  TWICE: `decrypt` reports any throw at all as a failed authentication, and null here is the proof that lets a plan be
 *  replaced or deleted, so one passing fault must not be it. */
async function decryptStoredModel(dk: CryptoKey, stored: ModelRecord): Promise<Uint8Array | null> {
  const box: GcmBox = {
    iv: stored.iv as Uint8Array<ArrayBuffer>,
    ciphertext: stored.ciphertext as Uint8Array<ArrayBuffer>,
  }
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await decrypt(dk, box)
    } catch (e) {
      if (!(e instanceof CipherAuthError)) throw e
    }
  }
  return null
}

/** THE RULE (the header): the whole safety of the one delete. `proven` is what this session proved unreadable. */
const mayDelete = (stored: VaultLoad, proven: VaultRecords | null): boolean => {
  if (stored.kind === 'damaged') return stored.model === undefined
  return stored.kind === 'vault' && proven !== null && sameVault(stored, proven)
}

/** What one credential has to work with: the model, its own wrap, and the other wrap (null where it was lost). `whole` is
 *  the three records where all three are there: only those can be proven unreadable. */
interface Openable {
  readonly model: ModelRecord
  readonly wrap: WrapRecord
  readonly otherWrap: WrapRecord | null
  readonly whole: VaultRecords | null
}

export function createSession(db: VaultDb): VaultSession {
  // --- the in-memory secrets (the ONLY references; lock() nulls them) ---
  let dataKey: CryptoKey | null = null
  let credentialKey: CryptoKey | null = null
  let credentialWrap: GcmBox | null = null
  let model: AnyScenario | null = null
  // --- what this session opened: ciphertext, never a secret. Set at every install, dropped with the keys. ---
  /** As read from the store, as firstSave minted it, or as `setNewRecoveryWord` wrote it. Null with the plan open: the
   *  stored one was lost, and nothing may be written until there is one again. */
  let recoveryWrap: WrapRecord | null = null
  /** As read, as minted, or as `setNewPassphrase` or `setNewRecoveryWord` last wrote it. Null after a recovery unlock of a
   *  plan whose stored one was lost. */
  let passphraseWrap: WrapRecord | null = null
  /** The encrypted record of `model`: the one last opened or last written. */
  let modelRecord: ModelRecord | null = null
  let passphraseWrapCurrent = false
  let secondTab = false

  /** The stored records this session PROVED unreadable: what lets `restore` replace a whole-shaped plan, and
   *  `deleteUnreadablePlan` delete one. Ciphertext, never a secret. Set on the two arms where the credential opened the
   *  wrap and the model failed authentication twice; dropped by an unlock, a recovery unlock, a restore or a delete that
   *  succeeds, by any later decrypt of the model that works, by a restore whose file's key opened the stored model after
   *  all, by a delete that finds the store empty, and by a lock. */
  let unreadable: VaultRecords | null = null
  /** A stored model that a backup's key opened and this build could not decode (`stored-plan-unopenable`). The unlock
   *  that failed on it before will fail on it again, and that is no proof any more: a newer build may read this plan. */
  let knownWhole: ModelRecord | null = null

  let status: SessionStatus = 'locked'
  /** The generation token: bumped synchronously at lock() ENTRY. Long ops capture it
   *  and re-check after every await before mutating session state. */
  let epoch = 0
  /** True from lock() entry until its finally — the synchronous-authority flag. */
  let locking = false

  // --- write accounting (serialization itself lives in db.serializeVaultWrite:
  //     one module-level FIFO per realm + a cross-tab Web Lock per step) ---
  let writesInFlight = 0
  let writeTail: Promise<void> = Promise.resolve()
  // Accounting-ONLY bracket: mark a vault-mutating OP in flight (the U0 PWA-update gate
  // reads isWriteInFlight/whenNoWriteInFlight) and track its tail — WITHOUT serializing.
  // enqueueWrite composes this over serializeVaultWrite; restore() uses it BARE, because
  // restoreVault already runs its write under serializeVaultWrite internally (backup.ts) —
  // wrapping that again would deadlock the realm FIFO AND the exclusive per-step Web Lock.
  function trackWrite<T>(fn: () => Promise<T>): Promise<T> {
    writesInFlight++
    const run = fn()
    writeTail = run.then(
      () => undefined,
      () => undefined,
    )
    // .then(onOk, onErr) — NOT .finally(), whose return re-propagates a rejection
    // into a void-ed (hence unhandled) promise. The caller owns run's outcome; this
    // side-channel only does the accounting.
    void run.then(
      () => {
        writesInFlight--
      },
      () => {
        writesInFlight--
      },
    )
    return run
  }
  function enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
    return trackWrite(() => serializeVaultWrite(fn))
  }

  // --- the single-active-writer channel ---
  let channel: BroadcastChannel | null = null
  let respondHandler: ((e: Event) => void) | null = null
  function ensureChannel(): BroadcastChannel {
    if (!channel) {
      channel = new BroadcastChannel(VAULT_SESSION_CHANNEL)
      ;(channel as unknown as { unref?: () => void }).unref?.()
    }
    return channel
  }
  /** Ask the channel whether an active writer exists (bounded wait). */
  function probeActiveWriter(waitMs = CLAIM_WAIT_MS): Promise<boolean> {
    const ch = ensureChannel()
    return new Promise((resolve) => {
      const onMessage = (e: Event): void => {
        if ((e as MessageEvent).data?.t === 'active') {
          clearTimeout(timer)
          ch.removeEventListener('message', onMessage)
          resolve(true)
        }
      }
      const timer = setTimeout(() => {
        ch.removeEventListener('message', onMessage)
        resolve(false)
      }, waitMs)
      ch.addEventListener('message', onMessage)
      ch.postMessage({ t: 'query' })
    })
  }
  /** Become the responder other tabs' probes will hear. */
  function claimWriter(): void {
    const ch = ensureChannel()
    respondHandler = (e: Event): void => {
      if ((e as MessageEvent).data?.t === 'query') ch.postMessage({ t: 'active' })
    }
    ch.addEventListener('message', respondHandler)
  }
  function releaseChannel(): void {
    channel?.close()
    channel = null
    respondHandler = null
  }
  /** A failed/cancelled claim attempt must not strand an open channel: close it
   *  unless this session actually became a responder (lock() owns that close). */
  function releaseChannelIfUnclaimed(): void {
    if (respondHandler === null) releaseChannel()
  }

  /** THE seam — contract #4 as one predicate. Every model save consults exactly this. */
  const writable = (): boolean =>
    dataKey !== null && passphraseWrapCurrent && recoveryWrap !== null && !secondTab && !locking

  function dropSecrets(): void {
    dataKey = null
    credentialKey = null
    credentialWrap = null
    model = null
    recoveryWrap = null
    passphraseWrap = null
    modelRecord = null
    passphraseWrapCurrent = false
    secondTab = false
  }

  /** The one model write, for `save` and for `exportBackup`'s repair. Call it INSIDE an `enqueueWrite` step, so the next
   *  step sees the record it leaves. A lock queued behind this write owns the model field once it drains — never
   *  repopulate after the drop (the write itself committed pre-lock, which is the documented queue-then-drop
   *  semantics). */
  async function writeModel(
    target: VaultDb,
    scenario: AnyScenario,
    dk: CryptoKey,
    known: KnownWraps,
    gen: number,
  ): Promise<VaultWrite | PlanChangedRefusal> {
    const box = await encrypt(dk, encodeScenario(scenario))
    const record: ModelRecord = { iv: box.iv, ciphertext: box.ciphertext }
    const written = await rewriteModel(target, record, known)
    if (written.ok && epoch === gen) {
      model = scenario
      modelRecord = record
    }
    return written
  }

  /** `exportBackup`'s best effort at the disk, inside its own `enqueueWrite` step. It writes only over a model that is
   *  missing, malformed or will not decrypt: a different record this key OPENS may be newer than this tab's. What it
   *  writes is the plan held at this moment, so a Save queued ahead of it is never undone. */
  async function repairStoredModel(target: VaultDb): Promise<void> {
    if (!writable() || dataKey === null || model === null || modelRecord === null) return
    if (recoveryWrap === null || passphraseWrap === null) return
    const stored = await readStoredModel(target)
    if (stored !== null) {
      if (sameModel(stored, modelRecord)) return
      try {
        await decrypt(dataKey, {
          iv: stored.iv as Uint8Array<ArrayBuffer>,
          ciphertext: stored.ciphertext as Uint8Array<ArrayBuffer>,
        })
        return
      } catch (e) {
        if (!(e instanceof CipherAuthError)) throw e
      }
    }
    if (!writable()) return
    await writeModel(target, model, dataKey, { recoveryWrap, passphraseWrap }, epoch)
  }

  /** Whether this key opens that record as a plan this build can read. Anything else, a throw included, is a no. */
  async function opensUnder(dk: CryptoKey, record: ModelRecord): Promise<boolean> {
    try {
      const plaintext = await decrypt(dk, {
        iv: record.iv as Uint8Array<ArrayBuffer>,
        ciphertext: record.ciphertext as Uint8Array<ArrayBuffer>,
      })
      return decodeScenario(plaintext).ok
    } catch {
      return false
    }
  }

  /** What the credential of `mine` can try over the stored records, or the answer where it can try nothing. */
  const openableBy = (
    mine: 'passphraseWrap' | 'recoveryWrap',
    stored: Exclude<VaultLoad, { kind: 'no-vault' }>,
  ): Openable | DataDamaged | OtherCredential => {
    const other = mine === 'passphraseWrap' ? 'recoveryWrap' : 'passphraseWrap'
    if (stored.kind === 'vault') return { model: stored.model, wrap: stored[mine], otherWrap: stored[other], whole: stored }
    const wrap = stored[mine]
    const otherWrap = stored[other]
    if (stored.model === undefined || (wrap === undefined && otherWrap === undefined)) return damagedStore(stored)
    if (wrap === undefined) return { ok: false, reason: 'other-credential' }
    return { model: stored.model, wrap, otherWrap: null, whole: null }
  }

  /** The unlock doors' answer over a store that is broken in shape. No credential was tried. */
  const damagedStore = (stored: Extract<VaultLoad, { kind: 'damaged' }>): DataDamaged => ({
    ok: false,
    reason: 'data-damaged',
    remedy: 'restore',
    canStartNew: mayDelete(stored, null),
    detail: stored.detail,
  })

  /** Their answer where the credential OPENED the wrap and the model still failed: this is where the proof is made. With a
   *  wrap lost (`whole` null) there is none: THE RULE keeps a whole model beside a bad wrap, and `restore` replaces a
   *  damaged store without one. */
  const failedModel = (whole: VaultRecords | null, gen: number): DataDamaged => {
    const proven = whole !== null && (knownWhole === null || !sameModel(whole.model, knownWhole))
    if (proven && epoch === gen) unreadable = whole
    return {
      ok: false,
      reason: 'data-damaged',
      remedy: 'restore',
      canStartNew: proven,
      detail: 'model ciphertext failed authentication',
    }
  }

  return {
    status: () => status,
    currentModel: () => model,
    lockEpoch: () => epoch,
    isWriteInFlight: () => writesInFlight > 0,
    whenNoWriteInFlight: () => writeTail.then(() => undefined),

    async firstSave(scenario, passphrase, recoveryPassphrase, keptToken) {
      if (status !== 'locked' || locking) return { ok: false, reason: 'not-locked' }
      // The recovery credential must DIFFER from the daily passphrase: the export carries
      // only the recoveryWrap, so if the two were equal a guessed daily passphrase would
      // also open the cloud-resident backup, collapsing negative pairing. Cheap synchronous
      // reject BEFORE the pending state and the ~1s derives. (Equality only — two correlated
      // human secrets are honestly weaker than the old independent 128-bit phrase; the
      // ceremony discloses that, this gate just forecloses the exact-collision case.)
      if (recoveryPassphrase.value === passphrase.value) {
        return { ok: false, reason: 'recovery-equals-passphrase' }
      }
      const gen = epoch
      status = 'securing'
      try {
        // Fast-path refusal BEFORE the ~1s derive (UX); the authoritative check
        // re-runs INSIDE the serialized critical section below (correctness — two
        // tabs racing firstSave cannot both pass that one).
        const existing = await loadVault(db)
        if (existing.kind !== 'no-vault') return { ok: false, reason: 'vault-exists' }
        if (await probeActiveWriter()) return { ok: false, reason: 'open-in-another-tab' }

        const passphraseSalt = freshSalt()
        const recoverySalt = freshSalt()
        const passKey = await deriveNewPassphraseKey(passphrase, passphraseSalt)
        const recKey = await deriveNewPassphraseKey(recoveryPassphrase, recoverySalt)
        const minted = await mintWrappedDataKey(passKey, recKey)
        const modelBox = await encrypt(minted.dataKey, encodeScenario(scenario))
        const records = {
          model: { iv: modelBox.iv, ciphertext: modelBox.ciphertext },
          passphraseWrap: {
            salt: passphraseSalt,
            iv: minted.passphraseWrap.iv,
            wrappedDataKey: minted.passphraseWrap.ciphertext,
          },
          recoveryWrap: {
            salt: recoverySalt,
            iv: minted.recoveryWrap.iv,
            wrappedDataKey: minted.recoveryWrap.ciphertext,
          },
        }

        // A lock that landed during the derive cancels BEFORE anything reaches disk.
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }

        let written: VaultWrite | 'vault-exists' | 'setup-moved'
        try {
          written = await enqueueWrite(async () => {
            const check = await loadVault(db)
            if (check.kind !== 'no-vault') return 'vault-exists' as const
            if (keptToken !== undefined && (await readSetupToken(db)) !== keptToken()) return 'setup-moved' as const
            return writeVault(db, records)
          })
        } catch (e) {
          return asWriteFailed(e)
        }
        if (written === 'vault-exists' || written === 'setup-moved') return { ok: false, reason: written }
        if (!written.ok) return mapWriteFailure(written)

        // The vault EXISTS on disk now. Both credentials are USER-CHOSEN (nothing
        // system-minted to strand — the insight-031 hazard the old generated phrase
        // carried is gone), so the only post-commit concern is the in-memory install,
        // which stays gen-gated: a lock that landed mid-derive leaves the committed
        // vault openable by either credential and simply does not install this session.
        if (epoch === gen) {
          dataKey = minted.dataKey
          credentialKey = passKey
          credentialWrap = minted.passphraseWrap
          model = scenario
          recoveryWrap = records.recoveryWrap
          passphraseWrap = records.passphraseWrap
          modelRecord = records.model
          passphraseWrapCurrent = true
          secondTab = false
          claimWriter()
          status = 'unlocked'
        }
        return { ok: true }
      } finally {
        if (status === 'securing' && epoch === gen) status = 'locked'
        if (status !== 'unlocked') releaseChannelIfUnclaimed()
      }
    },

    async unlock(passphrase) {
      if (status !== 'locked' || locking) return { ok: false, reason: 'not-locked' }
      const gen = epoch
      status = 'unlocking'
      try {
        const vault = await loadVault(db)
        if (vault.kind === 'no-vault') return { ok: false, reason: 'no-vault' }
        const stored = openableBy('passphraseWrap', vault)
        if ('ok' in stored) return stored

        // The unlock path derives whatever was typed (NEVER floor-gated — see kdf.ts).
        const passKey = await derivePassphraseKey(passphrase, stored.wrap.salt)
        const passBox: GcmBox = {
          iv: stored.wrap.iv as Uint8Array<ArrayBuffer>,
          ciphertext: stored.wrap.wrappedDataKey as Uint8Array<ArrayBuffer>,
        }
        let dk: CryptoKey
        try {
          dk = await unwrapDataKey(passKey, passBox)
        } catch (e) {
          if (e instanceof CipherAuthError) return { ok: false, reason: 'wrong-passphrase' }
          throw e
        }

        // The credential OPENED the wrap, so a GCM failure on the model is damage,
        // not a wrong passphrase — the context distinction cipher.ts defers to us.
        const plaintext = await decryptStoredModel(dk, stored.model)
        if (plaintext === null) return failedModel(stored.whole, gen)
        // These bytes just opened, so nothing stays proven against them, whatever stops this attempt below.
        unreadable = null
        const decoded = decodeScenario(plaintext)
        if (!decoded.ok) {
          if (decoded.reason === 'newer-version') return { ok: false, reason: 'newer-version', got: decoded.got }
          // The model DECRYPTED: its bytes are whole, and a later build may read them. Never a restore over it.
          return { ok: false, reason: 'data-damaged', remedy: 'newer-version', canStartNew: false, detail: decoded.detail }
        }
        // `decoded.droppedAtoms` IS DELIBERATELY IGNORED HERE — the ruling, not an oversight. The
        // asymmetry is with the WRITE side, and it is REPORT-vs-IGNORE, not refuse-vs-ignore:
        // `scenarioFromDraft` returns `ready: true` ALONGSIDE a non-empty list (scenarioFromDraft.ts:125;
        // draftFromScenario.test.ts:810 pins that a dropped atom never refuses the whole save), and it is
        // S5's save GESTURE that rules on the report. Nothing on the write path refuses by itself.
        // This is the READ side, and the drop's whole charter is this codepath: a household's plan
        // must never become unopenable at unlock because its recommendation MEMORY went bad. The
        // plan is the asset; the record is a note about it. Failing the unlock over a dropped note
        // would cost the household every balance, budget line and date they entered.

        const lostRecovery = stored.otherWrap === null
        const otherTabActive = await probeActiveWriter(lostRecovery ? LOST_WRAP_WAIT_MS : CLAIM_WAIT_MS)

        // A lock that landed during the derive wins: discard the freshly derived
        // keys (they fall out of scope, GC-eligible) instead of resurrecting.
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }

        dataKey = dk
        credentialKey = passKey
        credentialWrap = passBox
        model = decoded.scenario
        recoveryWrap = stored.otherWrap
        passphraseWrap = stored.wrap
        modelRecord = stored.model
        unreadable = null
        passphraseWrapCurrent = true
        secondTab = otherTabActive
        if (!otherTabActive) claimWriter()
        status = 'unlocked'
        return lostRecovery && !otherTabActive
          ? { ok: true, readOnly: false, needsRecoveryWord: true }
          : { ok: true, readOnly: otherTabActive }
      } finally {
        if (status === 'unlocking' && epoch === gen) status = 'locked'
        if (status !== 'unlocked') releaseChannelIfUnclaimed()
      }
    },

    async recoveryUnlock(recoveryPassphrase) {
      if (status !== 'locked' || locking) return { ok: false, reason: 'not-locked' }
      const gen = epoch
      status = 'unlocking'
      try {
        const vault = await loadVault(db)
        if (vault.kind === 'no-vault') return { ok: false, reason: 'no-vault' }
        const stored = openableBy('recoveryWrap', vault)
        if ('ok' in stored) return stored

        // The recovery credential is a user-chosen passphrase: derive it via the UNLOCK
        // path (raw string, NOT floor-gated — a future zxcvbn re-score must never brick a
        // real vault), over the recoveryWrap's own salt.
        const recKey = await derivePassphraseKey(recoveryPassphrase, stored.wrap.salt)
        const recBox: GcmBox = {
          iv: stored.wrap.iv as Uint8Array<ArrayBuffer>,
          ciphertext: stored.wrap.wrappedDataKey as Uint8Array<ArrayBuffer>,
        }
        let dk: CryptoKey
        try {
          dk = await unwrapDataKey(recKey, recBox)
        } catch (e) {
          if (e instanceof CipherAuthError) return { ok: false, reason: 'wrong-recovery-passphrase' }
          throw e
        }

        const plaintext = await decryptStoredModel(dk, stored.model)
        if (plaintext === null) return failedModel(stored.whole, gen)
        // These bytes just opened, so nothing stays proven against them, whatever stops this attempt below.
        unreadable = null
        const decoded = decodeScenario(plaintext)
        if (!decoded.ok) {
          if (decoded.reason === 'newer-version') return { ok: false, reason: 'newer-version', got: decoded.got }
          // The model DECRYPTED: its bytes are whole, and a later build may read them. Never a restore over it.
          return { ok: false, reason: 'data-damaged', remedy: 'newer-version', canStartNew: false, detail: decoded.detail }
        }
        // `decoded.droppedAtoms` DELIBERATELY IGNORED — same ruling as the passphrase unlock above,
        // and it binds harder here: recovery is the LAST door. Refusing to open a vault over a
        // dropped recommendation memory on the recovery path would strand the household entirely.

        // A recovery-unlocked session's ONLY exit is the re-mint WRITE — if another tab is the
        // active writer, refuse rather than open a dead end. Asked only HERE, below the decode (as
        // `unlock` asks it): the refusal's words say to close that tab, and over a damaged plan
        // that tab may hold the last good copy.
        const otherTabActive = await probeActiveWriter()
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }
        if (otherTabActive) return { ok: false, reason: 'open-in-another-tab' }

        dataKey = dk
        credentialKey = recKey
        credentialWrap = recBox
        model = decoded.scenario
        recoveryWrap = stored.wrap
        passphraseWrap = stored.otherWrap
        modelRecord = stored.model
        unreadable = null
        // THE MANDATORY BLOCKING GATE: the on-disk passphraseWrap encodes a forgotten
        // passphrase, or was lost — no write until setNewPassphrase re-mints it. Writer-hood is
        // still claimed NOW so no other tab unlocks underneath the recovery flow.
        passphraseWrapCurrent = false
        secondTab = false
        claimWriter()
        status = 'recovery-unlocked'
        return { ok: true }
      } finally {
        if (status === 'unlocking' && epoch === gen) status = 'locked'
        if (status !== 'recovery-unlocked') releaseChannelIfUnclaimed()
      }
    },

    async setNewPassphrase(passphrase) {
      if (dataKey === null || credentialKey === null || credentialWrap === null) {
        return { ok: false, reason: 'no-session-key' }
      }
      // A null PASSPHRASE wrap goes on: its stored record was lost, and this is what writes a new one.
      if (recoveryWrap === null) return { ok: false, reason: 'no-session-key' }
      if (secondTab) return { ok: false, reason: 'open-in-another-tab' }
      // Reentrancy guard: a double-submit must not race two re-mints (the second
      // failing call would otherwise wedge 'securing' over the first's result).
      if (status === 'securing' || status === 'unlocking' || locking) return { ok: false, reason: 'op-in-flight' }
      const gen = epoch
      const priorStatus = status
      // Local captures: a lock() landing mid-derive nulls the session fields, and this
      // op must fail by the GEN CHECK (a clean 'cancelled'), never by a null-deref
      // surfacing as a bogus crypto error.
      const credKey = credentialKey
      const credWrap = credentialWrap
      const known: KnownWraps = { recoveryWrap, passphraseWrap }
      status = 'securing'
      try {
        const salt = freshSalt()
        const newKey = await deriveNewPassphraseKey(passphrase, salt)
        // A lock that landed during the ~1s derive cancels before any further work.
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }
        const newWrap = await rewrapDataKey(credKey, credWrap, newKey)

        // …and one more checkpoint before the wrap reaches disk.
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }

        const newRecord: WrapRecord = { salt, iv: newWrap.iv, wrappedDataKey: newWrap.ciphertext }
        const written = await enqueueWrite(() => replacePassphraseWrap(db, newRecord, known))
        if (!written.ok) {
          if (epoch === gen) status = priorStatus
          return written.reason === 'plan-changed' ? { ok: false, reason: 'plan-changed' } : mapWriteFailure(written)
        }
        // The wrap re-mint COMMITTED — report ok even if a lock landed during the
        // write (the passphrase DID change); only the in-memory installs are gated.
        if (epoch === gen) {
          credentialKey = newKey
          credentialWrap = newWrap
          passphraseWrap = newRecord
          passphraseWrapCurrent = true
          status = 'unlocked'
        }
        return { ok: true }
      } catch (e) {
        if (epoch === gen) status = priorStatus
        return asWriteFailed(e)
      }
    },

    async setNewRecoveryWord(word) {
      if (dataKey === null || credentialKey === null || credentialWrap === null) {
        return { ok: false, reason: 'no-session-key' }
      }
      if (secondTab) return { ok: false, reason: 'open-in-another-tab' }
      if (status === 'securing' || status === 'unlocking' || locking) return { ok: false, reason: 'op-in-flight' }
      // Only a passphrase unlock that found no recovery wrap gets past here, so `credentialKey` is the passphrase's key.
      if (status !== 'unlocked' || recoveryWrap !== null || passphraseWrap === null || modelRecord === null) {
        return { ok: false, reason: 'no-session-key' }
      }
      const gen = epoch
      const passKey = credentialKey
      const passBox = credentialWrap
      const opened = { model: modelRecord, passphraseWrap }
      status = 'securing'
      try {
        // The session holds the passphrase's key, never its text. A word that opens the passphrase's own wrap is it.
        const wordAsPassphrase = await derivePassphraseKey(word.value, opened.passphraseWrap.salt)
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }
        const isPassphrase = await unwrapDataKey(wordAsPassphrase, passBox).then(
          () => true,
          (e: unknown) => {
            if (e instanceof CipherAuthError) return false
            throw e
          },
        )
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }
        if (isPassphrase) {
          status = 'unlocked' // or every later try would read as an operation still in flight
          return { ok: false, reason: 'recovery-equals-passphrase' }
        }

        const salt = freshSalt()
        const recKey = await deriveNewPassphraseKey(word, salt)
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }
        // The SAME data key under both wraps: a new one would leave the stored model unreadable.
        const newRecovery = await rewrapDataKey(passKey, passBox, recKey)
        const newPass = await rewrapDataKey(passKey, passBox, passKey)
        if (epoch !== gen) return { ok: false, reason: 'cancelled' }

        const next = {
          recoveryWrap: { salt, iv: newRecovery.iv, wrappedDataKey: newRecovery.ciphertext },
          passphraseWrap: { salt: opened.passphraseWrap.salt, iv: newPass.iv, wrappedDataKey: newPass.ciphertext },
        }
        const written = await enqueueWrite(() => setRecoveryWrap(db, next, opened))
        if (!written.ok) {
          if (epoch === gen) status = 'unlocked'
          return written.reason === 'plan-changed' ? { ok: false, reason: 'plan-changed' } : mapWriteFailure(written)
        }
        // COMMITTED: ok even if a lock landed during the write (as in setNewPassphrase). The installs come before ok, so
        // the backup file made next carries the new wrap.
        if (epoch === gen) {
          recoveryWrap = next.recoveryWrap
          passphraseWrap = next.passphraseWrap
          credentialWrap = newPass
          status = 'unlocked'
        }
        return { ok: true }
      } catch (e) {
        if (epoch === gen) status = 'unlocked'
        return asWriteFailed(e)
      }
    },

    async save(scenario) {
      if (!writable()) return { ok: false, reason: 'not-writable' }
      const gen = epoch
      const dk = dataKey!
      const known: KnownWraps = { recoveryWrap, passphraseWrap }
      let result: VaultWrite | PlanChangedRefusal
      try {
        result = await enqueueWrite(() => writeModel(db, scenario, dk, known, gen))
      } catch (e) {
        return asWriteFailed(e)
      }
      if (result.ok) return { ok: true }
      return result.reason === 'plan-changed' ? { ok: false, reason: 'plan-changed' } : mapWriteFailure(result)
    },

    async exportBackup(target = db) {
      if (modelRecord === null) return exportVault(target)
      // Opened without a recovery wrap: there is no word this file could open with, and no retry changes that.
      if (recoveryWrap === null) return { ok: false, reason: 'damaged', detail: 'this session holds no recovery wrap' }
      const gen = epoch
      const held = { model: modelRecord, recoveryWrap }
      const dk = dataKey
      if (secondTab && dk !== null) {
        // A view-only tab read the plan once, at its unlock, and the other tab may have saved since. The stored plan goes in
        // the file where this tab's own key still opens it. Otherwise this tab may hold the last good copy, and says so.
        const stored = await readStoredModel(target).catch(() => null)
        if (stored !== null && (sameModel(stored, held.model) || (await opensUnder(dk, stored)))) {
          return { ok: true, file: backupFileOf({ ...held, model: stored }) }
        }
        return { ok: true, file: backupFileOf(held), asOpenedHere: true }
      }
      try {
        await enqueueWrite(() => repairStoredModel(target))
      } catch {
        // The repair is a best effort. The file below needs nothing from the disk.
      }
      // The repair, or a Save queued ahead of it, may have left a newer record. A lock may have dropped it.
      const latest = epoch === gen && modelRecord !== null ? modelRecord : held.model
      return { ok: true, file: backupFileOf({ ...held, model: latest }) }
    },

    restore(fileText, recoveryPassphrase, newPassphrase) {
      // A thin accounting bracket: restoreVault owns the crypto, the validation, and
      // its own atomic serialized write. trackWrite (not enqueueWrite) marks the op
      // in-flight without re-serializing — re-serializing restoreVault's internal write
      // would deadlock. Session secrets are untouched; unlock(newPassphrase) hydrates after.
      return trackWrite<RestoreResult>(async () => {
        // A REPLACE is being asked for. A tab that opened this plan before the damage still holds a good copy, and its
        // next Save repairs the plan. Replaced under it by a backup from another first Save, that Save is refused
        // `plan-changed` and the good copy lives only in that tab. That tab answers for as long as it is open, saved or
        // not, so the disk says which it is: bytes that no longer match are its Save, and the plan is there to open.
        const replacing = unreadable?.model ?? null
        if (replacing !== null) {
          try {
            if (await probeActiveWriter()) {
              return { ok: false, reason: refusesRestore(await loadVault(db), replacing) ? 'vault-exists' : 'open-in-another-tab' }
            }
          } finally {
            releaseChannelIfUnclaimed()
          }
        }
        const result = await restoreVault(db, fileText, recoveryPassphrase, newPassphrase, replacing ?? undefined)
        if (result.ok) unreadable = null
        else if (result.reason === 'stored-plan-unopenable') {
          // The file's key opened the stored model: those bytes are whole, whatever this session's credential made of them.
          knownWhole = await readStoredModel(db).catch(() => null)
          unreadable = null
        }
        // HONESTY ARM: the file the user JUST RESTORED FROM is itself the off-device artifact —
        // recoveryWrap + model rode in from it — so a post-restore re-offer would be FALSE. (In the
        // KEPT case only the recovery wrap rode in: the kept plan may be in no file. The note is still
        // made, because "B9 has no record of a backup file for this plan" would be false of a file he
        // has just used; the kept step's own words say which plan the file holds.) Record
        // the note NOW, serialized AFTER restoreVault's own committed write (its FIFO step already
        // drained; no nesting, no deadlock). A failed note write degrades to a spurious re-offer
        // (safe) — it must NEVER fail the restore, so it is swallowed.
        if (result.ok) {
          try {
            await serializeVaultWrite(() => markBackupMade(db))
          } catch {
            // advisory — the survivor's restore already committed; the note is a reminder, not the data
          }
        }
        return result
      })
    },

    deleteUnreadablePlan() {
      return trackWrite<DeletePlanResult>(async () => {
        try {
          // This session's own probe cannot hear it, so a plan open HERE is refused before anything is asked.
          if (status !== 'locked' || locking) return { ok: false, reason: 'write-failed', detail: 'the session is not locked' }
          const proven = unreadable
          const seen = await loadVault(db)
          if (seen.kind === 'no-vault') {
            unreadable = null // the plan it was proven against is gone
            return { ok: true }
          }
          if (!mayDelete(seen, proven)) return { ok: false, reason: 'vault-exists' }

          // A tab with this plan open holds a good copy, and its next Save or backup may repair the stored one.
          try {
            if (await probeActiveWriter(DELETE_WAIT_MS)) return { ok: false, reason: 'open-in-another-tab' }
          } finally {
            releaseChannelIfUnclaimed()
          }

          // The authoritative judgement: in the same serialized step as the clear, so no other write lands between them.
          const refused = await serializeVaultWrite(async () => {
            const stored = await loadVault(db)
            if (stored.kind === 'no-vault') return false
            if (!mayDelete(stored, proven)) return true
            await clearVault(db)
            return false
          })
          if (refused) return { ok: false, reason: 'vault-exists' }
          unreadable = null
          return { ok: true }
        } catch (e) {
          return asWriteFailed(e)
        }
      })
    },

    hasBackupRecord: async () => (await readBackupNote(db)) > 0,

    recordBackupMade: async () => {
      if (secondTab) return
      // The file opens with the recovery word this session knows, so the note is made only beside that word's own wrap.
      const known: KnownWraps = { recoveryWrap, passphraseWrap }
      try {
        await serializeVaultWrite(() => markBackupMade(db, known))
      } catch {
        // Advisory metadata — a failed note write degrades to a spurious re-offer (safe), never a throw.
      }
    },

    async lock() {
      // Before the early return: an unlock that proved the plan unreadable leaves the session `locked`.
      unreadable = null
      if (status === 'locked' || locking) return
      // SYNCHRONOUS AUTHORITY: bump the generation + raise the flag before any
      // await, so new writes are refused and in-flight ops cancel at their next
      // checkpoint. Then drain the write tail (a committed in-flight save lands,
      // then the keys drop) — and the drop is in a FINALLY: even a rejecting
      // Web Locks request cannot leave secrets resident or the machine wedged.
      epoch++
      locking = true
      try {
        await enqueueWrite(async () => undefined)
      } catch {
        // the drain's own failure must never block the drop
      } finally {
        dropSecrets()
        releaseChannel()
        status = 'locked'
        locking = false
      }
    },
  }
}
