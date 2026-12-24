/**
 * backup.ts — export/restore (one mechanism) battery.
 *
 * The trust assertions: the export↔restore cycle reproduces the model through a wipe;
 * the recovery credential is IMMUTABLE (an old export restores after a daily-passphrase
 * change); the format gate runs BEFORE any decrypt (foreign/corrupt files surface calm,
 * typed — never a GCM stack trace); and the NEGATIVE PAIRING is structural — the file
 * carries no passphrase wrap, so the file without the recovery passphrase recovers
 * nothing, and the recovery passphrase without the file has nothing to open.
 */
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  BACKUP_FORMAT,
  CURRENT_SCHEMA_VERSION,
  VAULT_STORE_NAME,
  type AnyScenario,
  type BackupFileV1,
  type ModelRecord,
  type Scenario,
} from '@shared/model'
import { checkPassphraseFloor, type FloorCheckedPassphrase } from '../../crypto/kdf'
import { clearVault, loadVault, openVaultDb, serializeVaultWrite, type VaultDb } from '../db'
import { exportVault, restoreVault } from '../backup'
import { createSession as createSessionUnderTest, type VaultSession } from '../session'

// Every session a test opens is locked after it, pass or fail. A FAILED test's unlocked session keeps
// answering the single-writer probe (the BroadcastChannel outlives the test), so the next test's
// firstSave read "open-in-another-tab" — a cascade red the schema-v4 mutant pass first read as kills.
const openSessions: VaultSession[] = []
const createSession: typeof createSessionUnderTest = (...args) => {
  const session = createSessionUnderTest(...args)
  openSessions.push(session)
  return session
}
afterEach(async () => {
  await Promise.all(openSessions.splice(0).map((s) => s.lock()))
})

const PASSPHRASE = 'plinth otter vivid casket 92 lampoon'
const NEW_PASSPHRASE = 'gallant mosaic thunder eel 7 parquet'
/** The recovery credential — a second user-chosen passphrase, distinct from both dailies. */
const RECOVERY_PASSPHRASE = 'lattice harbor cinder vellum 48 thicket'

const MODEL: Scenario = {
  schemaVersion: 1,
  initialPortfolio: 900_000,
  annualSpendingReal: 48_000,
  stockWeight: 0.5,
  people: [
    {
      sex: 'male',
      currentAge: 55,
      retirementAge: 60,
      earnedIncomeReal: 80_000,
      socialSecurityReal: 30_000,
      socialSecurityClaimAge: 70,
    },
  ],
  survivorSpendingRatio: 1,
  drawdownPolicy: 'taxable-first',
  seed: 42,
}

/** A plan this build's decoder refuses as `corrupt`. A Save encodes it as given and never decodes it. */
const UNDECODABLE = { ...MODEL, people: 'a shape this build does not know' } as unknown as Scenario

async function floorPass(passphrase: string): Promise<FloorCheckedPassphrase> {
  const result = await checkPassphraseFloor(passphrase)
  if (!result.ok) throw new Error('test passphrase unexpectedly below floor')
  return result.passphrase
}

async function vaulted(): Promise<{ db: VaultDb; session: VaultSession }> {
  const db = await openVaultDb()
  const session = createSession(db)
  const saved = await session.firstSave(MODEL, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
  if (!saved.ok) throw new Error('firstSave failed')
  return { db, session }
}

/** Raw store surgery — the ONLY way to synthesize an on-disk DAMAGED vault (writeVault
 *  is all-or-nothing, so a healthy save can never produce a partial set). Drops one of
 *  the three records → loadVault reports `damaged` (2 of 3). */
async function deleteRecord(db: VaultDb, key: 'model' | 'passphraseWrap' | 'recoveryWrap'): Promise<void> {
  const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
  void tx.objectStore(VAULT_STORE_NAME).delete(key)
  await tx.done
}

/** Plant an out-of-band stray record (a stale key from an older/partial write). */
async function putStray(db: VaultDb, key: string): Promise<void> {
  const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
  void tx.objectStore(VAULT_STORE_NAME).put({ junk: new Uint8Array([1, 2, 3]) }, key)
  await tx.done
}

async function storeKeys(db: VaultDb): Promise<string[]> {
  const tx = db.transaction(VAULT_STORE_NAME)
  const keys = await tx.objectStore(VAULT_STORE_NAME).getAllKeys()
  await tx.done
  return keys.map(String).sort()
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})

describe('the export → wipe → restore cycle (models Safari eviction / device wipe)', () => {
  it('reproduces the model exactly, unlockable with the NEW passphrase', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    expect(exported.ok).toBe(true)
    if (!exported.ok) return
    await session.lock()

    await clearVault(db) // the wipe
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })

    const restored = await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(restored).toEqual({ ok: true })

    const reopened = createSession(db)
    expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()).toEqual(MODEL)
    expect(reopened.currentModel()!.seed).toBe(42)
    await reopened.lock()
  })

  it('an EARLIER export restores after a passphrase change — the recovery credential is immutable', async () => {
    const { db, session } = await vaulted()
    const earlyExport = await exportVault(db)
    if (!earlyExport.ok) throw new Error('export failed')

    // The daily passphrase changes; the recovery credential (and the recovery wrap in the
    // old export) do not.
    expect((await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).ok).toBe(true)
    await session.lock()

    await clearVault(db)
    const restored = await restoreVault(db, earlyExport.file, RECOVERY_PASSPHRASE, await floorPass(PASSPHRASE))
    expect(restored).toEqual({ ok: true })

    const reopened = createSession(db)
    expect((await reopened.unlock(PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()).toEqual(MODEL)
    await reopened.lock()
  })

  it('refuses to restore over a HEALTHY vault (a destructive overwrite is never silent)', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()

    const result = await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(result).toEqual({ ok: false, reason: 'vault-exists' })
  })
})

describe('restore OVER a damaged vault (the survivor device-rot path — was uncovered)', () => {
  // Every other restore test wipes to no-vault (clearVault) first. The REAL survivor
  // scenario is a device whose on-disk vault bit-rotted to a partial/damaged set — the
  // `damaged` arm restore actually flows through. restoreVault refuses only `kind:'vault'`
  // (both `refusesRestore` checks in `restoreVault`), so it proceeds over `damaged`; writeVault clears the store IN the
  // same transaction before writing (`writeVault`, db.ts), so no pre-clearVault is needed and none
  // is called — a pre-clear would destroy this recoverable vault if the restore then failed.
  it('restores a partial (2-of-3) damaged vault to a clean vault, openable with the new passphrase', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()

    await deleteRecord(db, 'recoveryWrap') // device-rot: the vault loses a record
    const damaged = await loadVault(db)
    expect(damaged.kind).toBe('damaged')

    const restored = await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(restored).toEqual({ ok: true })

    // Self-consistent + openable by the freshly-minted passphrase, model intact.
    expect((await loadVault(db)).kind).toBe('vault')
    expect(await storeKeys(db)).toEqual(['model', 'passphraseWrap', 'recoveryWrap'])
    const reopened = createSession(db)
    expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()).toEqual(MODEL)
    await reopened.lock()
  })

  it('wipes a stray stale record on restore — writeVault clears in-transaction, so no pre-clearVault', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()

    await deleteRecord(db, 'model') // damaged (2 of 3)…
    await putStray(db, 'legacy-orphan') // …carrying a stale out-of-band key
    expect(await storeKeys(db)).toContain('legacy-orphan')
    expect((await loadVault(db)).kind).toBe('damaged')

    const restored = await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(restored).toEqual({ ok: true })

    // The stray is GONE — the in-transaction clear (`writeVault`, db.ts) is what makes a
    // pre-clearVault redundant AND harmful (it would destroy a recoverable vault on failure).
    expect(await storeKeys(db)).toEqual(['model', 'passphraseWrap', 'recoveryWrap'])
    const reopened = createSession(db)
    expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()).toEqual(MODEL)
    await reopened.lock()
  })
})

describe('REPLACE a plan proven unreadable (three whole-shaped records, a model that fails authentication)', () => {
  /** Every record in the store, byte for byte. */
  async function rawStore(db: VaultDb): Promise<Record<string, unknown>> {
    const tx = db.transaction(VAULT_STORE_NAME)
    const store = tx.objectStore(VAULT_STORE_NAME)
    const [keys, values] = await Promise.all([store.getAllKeys(), store.getAll()])
    await tx.done
    return Object.fromEntries(keys.map((k, i) => [String(k), values[i]]))
  }

  async function storedModel(db: VaultDb): Promise<ModelRecord> {
    const loaded = await loadVault(db)
    if (loaded.kind !== 'vault') throw new Error(`expected a vault, got ${loaded.kind}`)
    return loaded.model
  }

  async function putModel(db: VaultDb, record: ModelRecord): Promise<void> {
    await db.put(VAULT_STORE_NAME, record, 'model')
  }

  const flipped = (bytes: Uint8Array): Uint8Array => bytes.map((b, i) => (i === 0 ? b ^ 0xff : b))

  /** A backup taken, one more Save after it, then the vault locked: the stored plan is newer than the file. */
  async function backedUpThenChanged(): Promise<{ db: VaultDb; file: string }> {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    expect((await session.save({ ...MODEL, annualSpendingReal: 51_000 })).ok).toBe(true)
    await session.lock()
    return { db, file: exported.file }
  }

  /** The same, with one byte of the stored model's ciphertext rotted. `damaged` is the record now on disk. */
  async function rotted(): Promise<{ db: VaultDb; file: string; healthy: ModelRecord; damaged: ModelRecord }> {
    const { db, file } = await backedUpThenChanged()
    const healthy = await storedModel(db)
    await putModel(db, { iv: healthy.iv, ciphertext: flipped(healthy.ciphertext) })
    const damaged = await storedModel(db)
    expect(damaged.ciphertext, '[non-vacuity] the byte really flipped').not.toEqual(healthy.ciphertext)
    return { db, file, healthy, damaged }
  }

  it('replaces the damaged plan with the backup’s, openable with the new passphrase; unnamed, the same plan is refused', async () => {
    const { db, file, damaged } = await rotted()
    const newPass = await floorPass(NEW_PASSPHRASE)
    const reader = createSession(db)
    expect((await reader.unlock(PASSPHRASE)).ok, '[non-vacuity] the damaged plan does not open').toBe(false)

    // PLANTED-FAIL: a restore that does not name the record it may replace is refused, damaged or not.
    const before = await rawStore(db)
    expect(await restoreVault(db, file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: false, reason: 'vault-exists' })
    expect(await rawStore(db)).toEqual(before)

    expect(await restoreVault(db, file, RECOVERY_PASSPHRASE, newPass, damaged)).toEqual({ ok: true })
    expect(await storeKeys(db)).toEqual(['model', 'passphraseWrap', 'recoveryWrap'])
    const reopened = createSession(db)
    expect(await reopened.unlock(PASSPHRASE)).toEqual({ ok: false, reason: 'wrong-passphrase' })
    expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()).toEqual(MODEL) // the backup's plan, not the later Save
    await reopened.lock()
  })

  it.each([
    { what: 'its ciphertext', other: (m: ModelRecord): ModelRecord => ({ iv: m.iv, ciphertext: flipped(m.ciphertext) }) },
    { what: 'its iv', other: (m: ModelRecord): ModelRecord => ({ iv: flipped(m.iv), ciphertext: m.ciphertext }) },
    // Every stored byte matches and the named record runs one byte longer: only the length can refuse it.
    { what: 'its length', other: (m: ModelRecord): ModelRecord => ({ iv: m.iv, ciphertext: new Uint8Array([...m.ciphertext, 0]) }) },
  ])('PLANTED-FAIL: a named record that differs from the stored one in $what replaces nothing (a healthy plan survives whole)', async ({ other }) => {
    const { db, file } = await backedUpThenChanged()
    const stored = await storedModel(db)
    const before = await rawStore(db)
    const newPass = await floorPass(NEW_PASSPHRASE)
    expect(await restoreVault(db, file, RECOVERY_PASSPHRASE, newPass, other(stored))).toEqual({ ok: false, reason: 'vault-exists' })
    expect(await rawStore(db)).toEqual(before)
    // [non-vacuity] The stored record itself, named, goes through: the byte match alone refused the call above. The
    // file's own key opens that record, so the plan it holds is the one kept.
    expect(await restoreVault(db, file, RECOVERY_PASSPHRASE, newPass, stored)).toEqual({ ok: true, kept: 'stored' })
  })

  it('PLANTED-FAIL: a plan repaired DURING the restore is not replaced (the byte match is judged again inside the write)', async () => {
    const { db, file, healthy, damaged } = await rotted()
    const newPass = await floorPass(NEW_PASSPHRASE)
    // Hold the write queue, so the restore passes its first check and then waits to write.
    let release = (): void => undefined
    const held = serializeVaultWrite(() => new Promise<void>((resolve) => (release = resolve)))
    let settled = false
    const pending = restoreVault(db, file, RECOVERY_PASSPHRASE, newPass, damaged).finally(() => {
      settled = true
    })
    await loadVault(db) // queued behind the restore's own first read
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(settled, '[non-vacuity] the first check let it by').toBe(false)

    await putModel(db, healthy) // another tab's Save, holding the good copy, lands now
    const repaired = await rawStore(db)
    release()
    await held
    expect(await pending).toEqual({ ok: false, reason: 'vault-exists' })
    expect(await rawStore(db)).toEqual(repaired)
  })

  it.each([
    { what: 'a wrong recovery word', word: 'not the recovery passphrase at all', tamper: false, reason: 'wrong-recovery-passphrase' },
    { what: 'a tampered file', word: RECOVERY_PASSPHRASE, tamper: true, reason: 'file-damaged' },
  ])('PLANTED-FAIL: $what writes nothing over the damaged plan (proof comes before the write)', async ({ word, tamper, reason }) => {
    const { db, file, damaged } = await rotted()
    const parsed = JSON.parse(file) as { model: { ciphertext: string } }
    const bytes = flipped(Uint8Array.from(atob(parsed.model.ciphertext), (c) => c.charCodeAt(0)))
    parsed.model.ciphertext = btoa(String.fromCharCode(...bytes))
    const before = await rawStore(db)
    const newPass = await floorPass(NEW_PASSPHRASE)
    expect(await restoreVault(db, tamper ? JSON.stringify(parsed) : file, word, newPass, damaged)).toEqual({ ok: false, reason })
    expect(await rawStore(db)).toEqual(before)
    // [non-vacuity] The right word and the whole file replace that same plan.
    expect(await restoreVault(db, file, RECOVERY_PASSPHRASE, newPass, damaged)).toEqual({ ok: true })
  })

  // A lost wrap beside a whole model: the file's own key may open what is stored.
  describe('a stored plan that the file’s own key opens is KEPT', () => {
    const LATER = { ...MODEL, annualSpendingReal: 51_000 } // what `backedUpThenChanged` saved after the backup

    it.each(['passphraseWrap', 'recoveryWrap'] as const)('PLANTED-FAIL: %s lost, the stored plan whole → the STORED plan stays, under the new passphrase and the recovery word', async (lost) => {
      const { db, file } = await backedUpThenChanged()
      const model = await storedModel(db)
      await deleteRecord(db, lost)
      expect((await loadVault(db)).kind).toBe('damaged')
      expect(await restoreVault(db, file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true, kept: 'stored' })
      expect(await storedModel(db)).toEqual(model)
      const byPassphrase = createSession(db)
      expect((await byPassphrase.unlock(NEW_PASSPHRASE)).ok).toBe(true)
      expect(byPassphrase.currentModel()).toEqual(LATER)
      await byPassphrase.lock()
      const byWord = createSession(db)
      expect((await byWord.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
      expect(byWord.currentModel()).toEqual(LATER)
    })

    it('the stored plan IS the file’s → a plain ok, with no `kept`', async () => {
      const { db, session } = await vaulted()
      const exported = await exportVault(db)
      if (!exported.ok) throw new Error('export failed')
      await session.lock()
      await deleteRecord(db, 'passphraseWrap')
      expect(await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
    })

    it('a stored plan the file’s key does NOT open (rotted) → the file’s plan', async () => {
      const { db, file } = await rotted()
      await deleteRecord(db, 'passphraseWrap')
      expect(await restoreVault(db, file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
      const reopened = createSession(db)
      expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
      expect(reopened.currentModel()).toEqual(MODEL)
    })

    it('a stored plan from a DIFFERENT first Save → the file’s plan', async () => {
      const { file } = await backedUpThenChanged()
      globalThis.indexedDB = new IDBFactory()
      const other = await vaulted()
      expect((await other.session.save({ ...MODEL, annualSpendingReal: 77_000 })).ok).toBe(true)
      await other.session.lock()
      await deleteRecord(other.db, 'passphraseWrap')
      expect(await restoreVault(other.db, file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
      const reopened = createSession(other.db)
      expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
      expect(reopened.currentModel()).toEqual(MODEL)
    })

    it.each([
      { what: 'no shape it knows', model: UNDECODABLE },
      { what: 'a later version’s label', model: { ...MODEL, schemaVersion: CURRENT_SCHEMA_VERSION + 1 } as unknown as Scenario },
    ])('PLANTED-FAIL: a stored plan that decrypts and this build cannot decode ($what) is whole → refused, and nothing is written', async ({ model }) => {
      const { db, session } = await vaulted()
      const exported = await exportVault(db)
      if (!exported.ok) throw new Error('export failed')
      expect((await session.save(model)).ok).toBe(true)
      await session.lock()
      await deleteRecord(db, 'passphraseWrap')
      const before = await rawStore(db)
      expect(await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({
        ok: false,
        reason: 'stored-plan-unopenable',
      })
      expect(await rawStore(db)).toEqual(before)
    })
  })
})

describe('the format gate (checked BEFORE decrypt)', () => {
  it('a non-JSON file → file-damaged, never a crash', async () => {
    const { db, session } = await vaulted()
    await session.lock()
    await clearVault(db)
    const result = await restoreVault(db, 'not json at all {', RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('file-damaged')
  })

  it('a foreign JSON file (wrong format marker) → file-damaged', async () => {
    const { db, session } = await vaulted()
    await session.lock()
    await clearVault(db)
    const foreign = JSON.stringify({ format: 'some-other-app', formatVersion: 1 })
    const result = await restoreVault(db, foreign, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('file-damaged')
  })

  it('a NEWER format version → the calm newer-format state (never a mis-parse)', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)
    const bumped = JSON.stringify({ ...JSON.parse(exported.file), formatVersion: 2 })
    const result = await restoreVault(db, bumped, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(result).toEqual({ ok: false, reason: 'newer-format' })
  })
})

describe('negative pairing (proven, not believed)', () => {
  it('the exported file structurally carries NO passphrase wrap — exactly format/formatVersion/model/recoveryWrap', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    const parsed = JSON.parse(exported.file) as Record<string, unknown>
    expect(Object.keys(parsed).sort()).toEqual(['format', 'formatVersion', 'model', 'recoveryWrap'])
    expect(parsed.format).toBe(BACKUP_FORMAT)
  })

  it('the file WITHOUT the right recovery passphrase recovers nothing (wrong credential → typed fail, nothing written)', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)

    const wrongRecovery = 'not the recovery passphrase at all'
    const result = await restoreVault(db, exported.file, wrongRecovery, await floorPass(NEW_PASSPHRASE))
    expect(result).toEqual({ ok: false, reason: 'wrong-recovery-passphrase' })
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' }) // nothing partial landed
  })

  it('refuses when the NEW daily passphrase equals the recovery credential — mirrors firstSave on the survivor door', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)

    // The survivor reuses their one memorable recovery word as the new daily passphrase — the exact
    // collision firstSave hard-blocks (in session.ts). The export file (recoveryWrap only) would then
    // be openable by the everyday passphrase, so restore must refuse it just as firstSave does — and
    // nothing may land on disk (a rejected restore leaves the wiped state untouched).
    const restored = await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(RECOVERY_PASSPHRASE))
    expect(restored).toEqual({ ok: false, reason: 'recovery-equals-passphrase' })
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })
  })

  it('a tampered MODEL ciphertext with the CORRECT recovery passphrase → file-damaged (context distinguishes damage from a wrong credential)', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)

    const parsed = JSON.parse(exported.file) as { model: { ciphertext: string } }
    const bytes = Uint8Array.from(atob(parsed.model.ciphertext), (c) => c.charCodeAt(0))
    bytes[0] = bytes[0]! ^ 0xff
    parsed.model.ciphertext = btoa(String.fromCharCode(...bytes))
    const result = await restoreVault(db, JSON.stringify(parsed), RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('file-damaged')
  })
})

describe('export failure modes', () => {
  it('exporting an absent vault fails typed', async () => {
    const db = await openVaultDb()
    const result = await exportVault(db)
    expect(result).toEqual({ ok: false, reason: 'no-vault' })
  })
})

describe('the U4 boundary-review folds', () => {
  it('a backup whose MODEL was saved by a newer app is told so — never "file-damaged" (the survivor with intact data)', async () => {
    // Build a vault whose plaintext claims one past the version this build writes (the untyped
    // boundary lets a future app write it; this build must classify it honestly through restore).
    // DERIVED from the constant (the schema-v4 plan's KTD5): the typed 4 this arm carried broke at
    // that bump, and the next bump would break a typed 5 the same way.
    const newer = CURRENT_SCHEMA_VERSION + 1
    const db = await openVaultDb()
    const session = createSession(db)
    const futureScenario = { ...MODEL, schemaVersion: newer } as unknown as Scenario
    const saved = await session.firstSave(futureScenario, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
    if (!saved.ok) throw new Error('firstSave failed')
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)

    const result = await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))
    expect(result).toEqual({ ok: false, reason: 'newer-version', got: newer })
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' }) // nothing landed
  })

  it('PLANTED-FAIL: a backup whose model decrypts whole and will not decode is `file-unopenable`, never "file-damaged"', async () => {
    const db = await openVaultDb()
    const session = createSession(db)
    const saved = await session.firstSave(UNDECODABLE, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
    if (!saved.ok) throw new Error('firstSave failed')
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)
    expect(await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({
      ok: false,
      reason: 'file-unopenable',
    })
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' }) // nothing landed
  })

  it.each([
    { file: 'scenario-v3-date-postw.json', label: 3 },
    { file: 'scenario-v4-date.json', label: 4 },
    { file: 'scenario-v4-maximal.json', label: 4 },
  ] as const)('a VERSION-$label backup ($file) restores as the FILE’S OWN BYTES (the stored model record is byte-identical to the file’s), then unlocks as the current version', async ({ file: fixture, label }) => {
    // A REAL older save, frozen from the build that wrote it (the codec suite's fixtures: the schema-v4
    // plan's U6 for version 3, build 2's KTD6 for version 4), read from the committed file, never
    // minted: today's mint stamps CURRENT_SCHEMA_VERSION, so only a save frozen from an older build can
    // carry an older label. A backup keeps the version of the save it was cut from forever, so this is
    // the restore an older backup file meets in every later build.
    const older = JSON.parse(
      readFileSync(join(process.cwd(), 'src', 'shared', '__tests__', 'fixtures', fixture), 'utf8'),
    ) as AnyScenario
    const db = await openVaultDb()
    const session = createSession(db)
    const saved = await session.firstSave(older, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
    if (!saved.ok) throw new Error('firstSave failed')
    const stored = await loadVault(db) // firstSave encodes the plan as given, so this record holds the older label
    if (stored.kind !== 'vault') throw new Error(`expected a vault, got ${stored.kind}`)
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)

    const file = JSON.parse(exported.file) as BackupFileV1
    const fromB64 = (s: string): number[] => Array.from(atob(s), (c) => c.charCodeAt(0))
    // Export copies the STORED ciphertext (D1), so the file carries the older save itself — never a
    // re-encoding of the relabeled plan.
    expect(fromB64(file.model.ciphertext)).toEqual(Array.from(stored.model.ciphertext))
    expect(await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
    const landed = await loadVault(db)
    if (landed.kind !== 'vault') throw new Error(`expected a vault, got ${landed.kind}`)
    // Restore probes the plaintext through the codec (which relabels) but writes the FILE's bytes —
    // never a re-encoded copy of what it decoded.
    expect(Array.from(landed.model.iv)).toEqual(fromB64(file.model.iv))
    expect(Array.from(landed.model.ciphertext)).toEqual(fromB64(file.model.ciphertext))

    const reopened = createSession(db)
    expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()?.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect({ ...reopened.currentModel(), schemaVersion: label }).toEqual(older)
    await reopened.lock()
  })

  it('two concurrent restores from a wiped state: exactly one lands (the TOCTOU critical section)', async () => {
    const { db, session } = await vaulted()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)

    const [r1, r2] = await Promise.all([
      restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE)),
      restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floorPass('zephyr quilt marble 33 onset')),
    ])
    const oks = [r1, r2].filter((r) => r.ok)
    const refusals = [r1, r2].filter((r) => !r.ok)
    expect(oks).toHaveLength(1)
    expect(refusals).toEqual([{ ok: false, reason: 'vault-exists' }])

    // The surviving vault is self-consistent: it opens with the winner's passphrase.
    const winnerPassphrase = r1.ok ? NEW_PASSPHRASE : 'zephyr quilt marble 33 onset'
    const probe = createSession(db)
    expect((await probe.unlock(winnerPassphrase)).ok).toBe(true)
    expect(probe.currentModel()).toEqual(MODEL)
    await probe.lock()
  })
})
