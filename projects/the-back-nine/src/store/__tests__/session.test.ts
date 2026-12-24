/**
 * session.ts — the trust-seam battery (P1·U4). These are the R15/R16 evidence tests:
 * the write-gate conjunction (ONE predicate refusing unkeyed, recovery-unlocked-
 * pre-re-mint, AND second-tab writes), the in-place recovery unlock with its
 * MANDATORY new-passphrase gate, the honest lock, the pending-state contract, and
 * the no-write-in-flight producer.
 *
 * fake-indexeddb + node BroadcastChannel here; the real-browser proof (real
 * IndexedDB, real Web Locks, real BroadcastChannel) rides the U4 Playwright e2e.
 */
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CURRENT_SCHEMA_VERSION, VAULT_STORE_NAME, type AnyScenario, type ModelRecord, type Scenario } from '@shared/model'
import { decrypt, unwrapDataKey } from '../../crypto/cipher'
import { checkPassphraseFloor, derivePassphraseKey, type FloorCheckedPassphrase } from '../../crypto/kdf'
import { clearVault, loadVault, markBackupMade, openVaultDb, readStoredModel, writeSetupRecord, type VaultDb } from '../db'

// Pass-through mock: markBackupMade is a spy that DELEGATES to the real implementation, so every
// test behaves identically — except the advisory-swallow tests, which force ONE rejection to prove
// a THROWING note write can neither reject recordBackupMade nor fail a committed restore.
vi.mock('../db', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../db')>()
  return {
    ...actual,
    clearVault: vi.fn(actual.clearVault),
    markBackupMade: vi.fn(actual.markBackupMade),
    openVaultDb: vi.fn(actual.openVaultDb),
  }
})
import { exportVault } from '../backup'
import { createSession as createSessionUnderTest, type VaultSession } from '../session'
// The real hydrate path, for the unanswered-bytes arm (tests are exempt from the layer bans).
import { draftFromScenario } from '@ui/draftFromScenario'
import { scenarioFromDraft } from '@ui/scenarioFromDraft'
// U14's moved predicate (plan U6: "The new staleness predicate is false on that draft") and build 2's moved
// witness, its positive twin.
import { buildSpineParams, missingRequiredFacts } from '@intake/intakeMap'
import { workingYearLeftOverMoved } from '@intake/workingYearLeftOver'
import { DEV_SEEDS } from '@ui/devSeeds'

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
/** The recovery credential — a second user-chosen passphrase, distinct from both dailies
 *  (firstSave rejects recovery == daily). */
const RECOVERY_PASSPHRASE = 'lattice harbor cinder vellum 48 thicket'

const MODEL: Scenario = {
  schemaVersion: 1,
  initialPortfolio: 1_000_000,
  annualSpendingReal: 52_000,
  stockWeight: 0.55,
  people: [
    {
      sex: 'female',
      currentAge: 52,
      retirementAge: 59,
      earnedIncomeReal: 110_000,
      socialSecurityReal: 26_000,
      socialSecurityClaimAge: 67,
    },
  ],
  survivorSpendingRatio: 1,
  drawdownPolicy: 'proportional',
  seed: 0x7eedf00d,
}

async function floorPass(passphrase: string): Promise<FloorCheckedPassphrase> {
  const result = await checkPassphraseFloor(passphrase)
  if (!result.ok) throw new Error('test passphrase unexpectedly below floor')
  return result.passphrase
}

/** A fresh DB + session with a vault already created (the common starting point). */
async function vaultedSession(): Promise<{ db: VaultDb; session: VaultSession }> {
  const db = await openVaultDb()
  const session = createSession(db)
  const saved = await session.firstSave(MODEL, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
  if (!saved.ok) throw new Error(`firstSave failed: ${JSON.stringify(saved)}`)
  return { db, session }
}

/** Raw store surgery to synthesize an on-disk DAMAGED vault (a healthy save is all-or-
 *  nothing, so the partial set can only be made this way). */
async function deleteRecord(db: VaultDb, key: 'model' | 'passphraseWrap' | 'recoveryWrap'): Promise<void> {
  const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
  void tx.objectStore(VAULT_STORE_NAME).delete(key)
  await tx.done
}

/** Rot one byte of the stored model's ciphertext: three whole-shaped records, and a model that fails authentication.
 *  Returns the damaged record now on disk. */
async function rotModel(db: VaultDb): Promise<ModelRecord> {
  const loaded = await loadVault(db)
  if (loaded.kind !== 'vault') throw new Error('expected vault')
  const ciphertext = new Uint8Array(loaded.model.ciphertext)
  ciphertext[0] = ciphertext[0]! ^ 0xff
  const damaged = { iv: loaded.model.iv, ciphertext }
  await db.put(VAULT_STORE_NAME, damaged, 'model')
  return damaged
}

/** A vault whose model decrypts under both credentials and which this build's decoder refuses (firstSave encodes what
 *  it is given and never decodes it). Left locked. */
async function undecodableVault(): Promise<VaultDb> {
  const db = await openVaultDb()
  const session = createSession(db)
  const undecodable = { ...MODEL, people: 'a shape this build does not know' } as unknown as Scenario
  const saved = await session.firstSave(undecodable, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
  if (!saved.ok) throw new Error(`firstSave failed: ${JSON.stringify(saved)}`)
  await session.lock()
  return db
}

/** Every record in the store, byte for byte. */
async function rawStore(db: VaultDb): Promise<Record<string, unknown>> {
  const tx = db.transaction(VAULT_STORE_NAME)
  const store = tx.objectStore(VAULT_STORE_NAME)
  const [keys, values] = await Promise.all([store.getAllKeys(), store.getAll()])
  await tx.done
  return Object.fromEntries(keys.map((k, i) => [String(k), values[i]]))
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})

describe('firstSave → lock → unlock (the happy trust loop)', () => {
  it('round-trips the model byte-identically — including the seed', async () => {
    const { session } = await vaultedSession()

    await session.lock()
    expect(session.status()).toBe('locked')
    expect(session.currentModel()).toBeNull()

    const unlocked = await session.unlock(PASSPHRASE)
    expect(unlocked).toEqual({ ok: true, readOnly: false })
    expect(session.currentModel()).toEqual(MODEL)
    expect(session.currentModel()!.seed).toBe(0x7eedf00d)
    await session.lock()
  })

  it('refuses a second firstSave against an existing vault (never a silent overwrite)', async () => {
    const { db, session } = await vaultedSession()
    await session.lock()
    const second = createSession(db)
    const result = await second.firstSave(MODEL, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
    expect(result).toEqual({ ok: false, reason: 'vault-exists' })
  })
})

describe('wrong passphrase (calm, unlimited retries)', () => {
  it('fails typed, leaves the session locked, and the Nth+1 correct attempt succeeds', async () => {
    const { session } = await vaultedSession()
    await session.lock()

    for (let attempt = 0; attempt < 3; attempt++) {
      const result = await session.unlock('not the passphrase at all')
      expect(result).toEqual({ ok: false, reason: 'wrong-passphrase' })
      expect(session.status()).toBe('locked')
      expect(session.currentModel()).toBeNull()
    }
    expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
    await session.lock()
  })

  it('damaged model ciphertext under a CORRECT passphrase surfaces as data-damaged, NOT wrong-passphrase', async () => {
    const { db, session } = await vaultedSession()
    await session.lock()

    const loaded = await loadVault(db)
    if (loaded.kind !== 'vault') throw new Error('expected vault')
    const corrupted = new Uint8Array(loaded.model.ciphertext)
    corrupted[0] = corrupted[0]! ^ 0xff
    const tx = db.transaction('vault', 'readwrite')
    void tx.objectStore('vault').put({ iv: loaded.model.iv, ciphertext: corrupted }, 'model').catch(() => undefined)
    await tx.done

    const result = await session.unlock(PASSPHRASE)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('data-damaged')
  })

  // The remedy is judged where the cause is known. A plan that DECRYPTS and will not decode is whole: calling it
  // broken would offer to replace good bytes a later build may read.
  describe.each(['unlock', 'recoveryUnlock'] as const)('%s names the one way on from a plan it cannot read', (via) => {
    const open = (session: VaultSession) => session[via](via === 'unlock' ? PASSPHRASE : RECOVERY_PASSPHRASE)

    it('both wraps missing beside a whole model → restore, and never a delete: a backup’s key may still open that plan', async () => {
      const { db, session } = await vaultedSession()
      await session.lock()
      await deleteRecord(db, 'recoveryWrap')
      await deleteRecord(db, 'passphraseWrap')
      expect(await open(session)).toEqual({
        ok: false,
        reason: 'data-damaged',
        remedy: 'restore',
        canStartNew: false,
        detail: 'vault holds 1 of 3 records',
      })
    })

    it('a missing or malformed model → restore, and the plan may be deleted: nothing on the disk holds it', async () => {
      const { db, session } = await vaultedSession()
      await session.lock()
      await db.put(VAULT_STORE_NAME, { iv: new Uint8Array(12) }, 'model')
      expect(await open(session)).toMatchObject({ remedy: 'restore', canStartNew: true, detail: 'model record is malformed' })
      await deleteRecord(db, 'model')
      expect(await open(session)).toMatchObject({ remedy: 'restore', canStartNew: true, detail: 'vault holds 2 of 3 records' })
    })

    it('a model that fails authentication under the right credential → restore', async () => {
      const { db, session } = await vaultedSession()
      await session.lock()
      await rotModel(db)
      expect(await open(session)).toEqual({
        ok: false,
        reason: 'data-damaged',
        remedy: 'restore',
        canStartNew: true,
        detail: 'model ciphertext failed authentication',
      })
    })

    it('a model that decrypts whole and this build cannot decode → newer-version, never restore and never a delete', async () => {
      const session = createSession(await undecodableVault())
      expect(await open(session)).toMatchObject({ ok: false, reason: 'data-damaged', remedy: 'newer-version', canStartNew: false })
    })

    it('PLANTED-FAIL: an older proof falls when the model decrypts after all, even where this build cannot decode it', async () => {
      const db = await undecodableVault()
      const session = createSession(db)
      const model = await readStoredModel(db)
      const real = crypto.subtle.decrypt.bind(crypto.subtle)
      let failures = 0
      const spy = vi.spyOn(crypto.subtle, 'decrypt').mockImplementation(async (algorithm, key, data) => {
        const bytes = data as Uint8Array<ArrayBuffer>
        if (bytes.length === model!.ciphertext.length) {
          failures++
          throw new Error('a fault that lasts one attempt')
        }
        return real(algorithm, key, bytes)
      })
      try {
        expect(await open(session), '[non-vacuity] the plan was proven unreadable').toMatchObject({ remedy: 'restore', canStartNew: true })
      } finally {
        spy.mockRestore()
      }
      expect(failures).toBe(2)
      expect(await open(session)).toMatchObject({ remedy: 'newer-version', canStartNew: false })
      const before = await rawStore(db)
      expect(await session.deleteUnreadablePlan()).toEqual({ ok: false, reason: 'vault-exists' })
      expect(await rawStore(db)).toEqual(before)
    })

    it('PLANTED-FAIL: a decrypt that fails ONCE and then works is no damage: the plan opens', async () => {
      const { db, session } = await vaultedSession()
      await session.lock()
      const model = await readStoredModel(db)
      const real = crypto.subtle.decrypt.bind(crypto.subtle)
      let failures = 0
      const spy = vi.spyOn(crypto.subtle, 'decrypt').mockImplementation(async (algorithm, key, data) => {
        const bytes = data as Uint8Array<ArrayBuffer>
        if (failures === 0 && bytes.length === model!.ciphertext.length) {
          failures++
          throw new Error('a passing fault')
        }
        return real(algorithm, key, bytes)
      })
      try {
        expect((await open(session)).ok).toBe(true)
      } finally {
        spy.mockRestore()
      }
      expect(failures, '[non-vacuity] the model’s own decrypt failed once').toBe(1)
      expect(session.currentModel()).toEqual(MODEL)
    })
  })

  it('an empty store unlocks to the clean no-vault state (restore is a first-class entry)', async () => {
    const db = await openVaultDb()
    const session = createSession(db)
    expect(await session.unlock(PASSPHRASE)).toEqual({ ok: false, reason: 'no-vault' })
  })
})

describe('the write-gate conjunction (contract #4 — ONE predicate, every clause)', () => {
  it('a locked session refuses save (no key ⇒ no write path)', async () => {
    const { session } = await vaultedSession()
    await session.lock()
    expect(await session.save(MODEL)).toEqual({ ok: false, reason: 'not-writable' })
  })

  it('recovery-unlock decrypts the model but the SAME seam refuses every write until the new passphrase is set', async () => {
    const { session } = await vaultedSession()
    await session.lock()

    const recovered = await session.recoveryUnlock(RECOVERY_PASSPHRASE)
    expect(recovered).toEqual({ ok: true })
    expect(session.status()).toBe('recovery-unlocked')
    expect(session.currentModel()).toEqual(MODEL)

    // The planted write: key EXISTS, model decrypted — yet the gate refuses (the
    // missing clause is the current passphraseWrap, not the key).
    expect(await session.save({ ...MODEL, annualSpendingReal: 53_000 })).toEqual({ ok: false, reason: 'not-writable' })

    // The mandatory blocking gate exits ONLY through setNewPassphrase.
    expect((await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).ok).toBe(true)
    expect(session.status()).toBe('unlocked')
    expect((await session.save({ ...MODEL, annualSpendingReal: 53_000 })).ok).toBe(true)
    await session.lock()

    // Afterward: the NEW passphrase unlocks; the recovery passphrase STILL works.
    expect((await session.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    await session.lock()
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
    await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))
    await session.lock()
  })

  it('firstSave rejects a recovery credential equal to the daily passphrase (negative-pairing guard)', async () => {
    const db = await openVaultDb()
    const session = createSession(db)
    // Same string for both credentials — minting would let a guessed daily passphrase
    // also open the cloud-resident export. Refused BEFORE any vault write.
    const result = await session.firstSave(MODEL, await floorPass(PASSPHRASE), await floorPass(PASSPHRASE))
    expect(result).toEqual({ ok: false, reason: 'recovery-equals-passphrase' })
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' }) // nothing landed
  })

  it('a wrong recovery passphrase fails as wrong-recovery-passphrase (GCM, calm)', async () => {
    const { session } = await vaultedSession()
    await session.lock()
    const result = await session.recoveryUnlock('not the recovery passphrase at all')
    expect(result).toEqual({ ok: false, reason: 'wrong-recovery-passphrase' })
  })
})

describe('passphrase change while unlocked', () => {
  it('re-wraps with fresh salt AND iv; recovery wrap unaffected; old passphrase dead', async () => {
    const { db, session } = await vaultedSession()
    const before = await loadVault(db)
    if (before.kind !== 'vault') throw new Error('expected vault')

    expect((await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).ok).toBe(true)
    const after = await loadVault(db)
    if (after.kind !== 'vault') throw new Error('expected vault')

    expect([...after.passphraseWrap.salt]).not.toEqual([...before.passphraseWrap.salt])
    expect([...after.passphraseWrap.iv]).not.toEqual([...before.passphraseWrap.iv])
    expect(after.recoveryWrap).toEqual(before.recoveryWrap)
    expect(after.model).toEqual(before.model)
    await session.lock()

    expect(await session.unlock(PASSPHRASE)).toEqual({ ok: false, reason: 'wrong-passphrase' })
    expect((await session.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    await session.lock()
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
    await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))
    await session.lock()
  })

  it('is refused while locked (available only with a live session key)', async () => {
    const { session } = await vaultedSession()
    await session.lock()
    const result = await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))
    expect(result).toEqual({ ok: false, reason: 'no-session-key' })
  })
})

describe('save (the model-only re-encrypt path)', () => {
  it('rewrites ONLY the model record with a fresh IV; wraps byte-identical; in-memory model updates', async () => {
    const { db, session } = await vaultedSession()
    const before = await loadVault(db)
    if (before.kind !== 'vault') throw new Error('expected vault')

    const updated = { ...MODEL, annualSpendingReal: 55_000 }
    expect((await session.save(updated)).ok).toBe(true)
    expect(session.currentModel()).toEqual(updated)

    const after = await loadVault(db)
    if (after.kind !== 'vault') throw new Error('expected vault')
    expect(after.passphraseWrap).toEqual(before.passphraseWrap)
    expect(after.recoveryWrap).toEqual(before.recoveryWrap)
    expect([...after.model.iv]).not.toEqual([...before.model.iv])
    await session.lock()
  })

  it('two saves of the SAME model produce different iv and ciphertext (freshness)', async () => {
    const { db, session } = await vaultedSession()
    await session.save(MODEL)
    const first = await loadVault(db)
    await session.save(MODEL)
    const second = await loadVault(db)
    if (first.kind !== 'vault' || second.kind !== 'vault') throw new Error('expected vault')
    expect([...first.model.iv]).not.toEqual([...second.model.iv])
    expect([...first.model.ciphertext]).not.toEqual([...second.model.ciphertext])
    await session.lock()
  })
})

describe('the honest lock', () => {
  it('drops the key and model references; the epoch advances (engine-result discard predicate)', async () => {
    const { session } = await vaultedSession()
    const epochBefore = session.lockEpoch()
    await session.lock()
    expect(session.status()).toBe('locked')
    expect(session.currentModel()).toBeNull()
    expect(await session.save(MODEL)).toEqual({ ok: false, reason: 'not-writable' })
    expect(session.lockEpoch()).toBe(epochBefore + 1)
  })

  it('an engine run started before a lock is discardable: the epoch its result carries is stale', async () => {
    const { session } = await vaultedSession()
    const epochAtRunStart = session.lockEpoch()
    await session.lock()
    // The P2 consumer's rule: render only if the epoch is still current.
    expect(session.lockEpoch()).not.toBe(epochAtRunStart)
  })

  it('a lock during an in-flight save commits the save FIRST, then locks (queued, never torn)', async () => {
    const { db, session } = await vaultedSession()
    const updated = { ...MODEL, annualSpendingReal: 61_000 }
    const savePromise = session.save(updated)
    const lockPromise = session.lock() // issued while the save is in flight
    const [saveResult] = await Promise.all([savePromise, lockPromise])
    expect(saveResult.ok).toBe(true)
    expect(session.status()).toBe('locked')

    const loaded = await loadVault(db)
    expect(loaded.kind).toBe('vault')
    const reopened = createSession(db)
    expect((await reopened.unlock(PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()).toEqual(updated)
    await reopened.lock()
  })
})

describe('the pending-state contract (the KDF never silently blocks the UI story)', () => {
  it('status reads "unlocking" synchronously after unlock() is called', async () => {
    const { session } = await vaultedSession()
    await session.lock()
    const pending = session.unlock(PASSPHRASE)
    expect(session.status()).toBe('unlocking')
    await pending
    expect(session.status()).toBe('unlocked')
    await session.lock()
  })

  it('status reads "securing" during a passphrase set', async () => {
    const { session } = await vaultedSession()
    const pending = session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))
    expect(session.status()).toBe('securing')
    await pending
    expect(session.status()).toBe('unlocked')
    await session.lock()
  })

  it('a failed unlock restores the locked state (no pending-state wedge)', async () => {
    const { session } = await vaultedSession()
    await session.lock()
    await session.unlock('definitely not the passphrase')
    expect(session.status()).toBe('locked')
  })
})

describe('isWriteInFlight / whenNoWriteInFlight (the U0 PWA-update signal, produced HERE)', () => {
  it('reads true during an in-flight save, false after commit; the deferral promise resolves only after commit', async () => {
    const { session } = await vaultedSession()
    expect(session.isWriteInFlight()).toBe(false)

    const savePromise = session.save({ ...MODEL, annualSpendingReal: 58_000 })
    expect(session.isWriteInFlight()).toBe(true)

    let deferredFired = false
    void session.whenNoWriteInFlight().then(() => {
      deferredFired = true
    })
    await Promise.resolve()
    expect(deferredFired).toBe(false) // the simulated update event would NOT reload here

    await savePromise
    expect(session.isWriteInFlight()).toBe(false)
    await session.whenNoWriteInFlight()
    expect(deferredFired).toBe(true) // …and reloads only once the write committed
    await session.lock()
  })
})

describe('restore (the thin write-accounting bracket over backup.restoreVault)', () => {
  it('marks a write in flight across the WHOLE restore and clears it after — the PWA update defers across it', async () => {
    const { db, session } = await vaultedSession()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db)
    expect(session.isWriteInFlight()).toBe(false)

    const newPass = await floorPass(NEW_PASSPHRASE)
    const restoreP = session.restore(exported.file, RECOVERY_PASSPHRASE, newPass)
    // In flight SYNCHRONOUSLY on the call — and stays so across restoreVault's derive +
    // validate + write, not just the final transaction (the write-grained signal is blind
    // to the derive; bracketing the whole op is what protects the survivor's recovery).
    expect(session.isWriteInFlight()).toBe(true)

    let deferredFired = false
    void session.whenNoWriteInFlight().then(() => {
      deferredFired = true
    })
    await Promise.resolve()
    expect(deferredFired).toBe(false) // a skipWaiting reload would NOT fire mid-restore

    expect(await restoreP).toEqual({ ok: true })
    expect(session.isWriteInFlight()).toBe(false)
    await session.whenNoWriteInFlight()
    expect(deferredFired).toBe(true) // …and only once the restore fully landed
  })

  it('restores over a DAMAGED vault end-to-end through the session, openable with the new passphrase', async () => {
    const { db, session } = await vaultedSession()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await deleteRecord(db, 'recoveryWrap') // device-rot to a partial set
    expect((await loadVault(db)).kind).toBe('damaged')

    const newPass = await floorPass(NEW_PASSPHRASE)
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: true })

    // restore installs no session state — the caller re-enters via unlock(newPassphrase).
    const reopened = createSession(db)
    expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()).toEqual(MODEL)
    await reopened.lock()
  })
})

describe('restore over a plan this session PROVED unreadable', () => {
  /** A vault, its backup, then one rotted byte in the stored model. The vault's own session is left locked. */
  async function rottedVault(): Promise<{ db: VaultDb; file: string; damaged: ModelRecord }> {
    const { db, session } = await vaultedSession()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    return { db, file: exported.file, damaged: await rotModel(db) }
  }

  it.each(['unlock', 'recoveryUnlock'] as const)('after %s proved it, the restore replaces the plan', async (via) => {
    const { db, file } = await rottedVault()
    const session = createSession(db)
    expect((await session[via](via === 'unlock' ? PASSPHRASE : RECOVERY_PASSPHRASE)).ok).toBe(false)
    expect(await session.restore(file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
    expect(await session.unlock(NEW_PASSPHRASE)).toEqual({ ok: true, readOnly: false })
    expect(session.currentModel()).toEqual(MODEL)
  })

  it('PLANTED-FAIL: a healthy plan is refused on a fresh session, and survives whole', async () => {
    const { db, session } = await vaultedSession()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    const before = await rawStore(db)
    const fresh = createSession(db)
    expect(await fresh.restore(exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({
      ok: false,
      reason: 'vault-exists',
    })
    expect(await rawStore(db)).toEqual(before)
  })

  it('PLANTED-FAIL: a refused credential proves nothing — the damaged plan is replaced only once the right one has failed on it', async () => {
    const { db, file } = await rottedVault()
    const before = await rawStore(db)
    const newPass = await floorPass(NEW_PASSPHRASE)
    const session = createSession(db)
    expect(await session.unlock('not the passphrase at all')).toEqual({ ok: false, reason: 'wrong-passphrase' })
    expect(await session.recoveryUnlock('not the recovery word at all')).toEqual({ ok: false, reason: 'wrong-recovery-passphrase' })
    expect(await session.restore(file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: false, reason: 'vault-exists' })
    expect(await rawStore(db)).toEqual(before)
    // [non-vacuity] The same plan, file and word, once the right passphrase has proved the plan unreadable.
    expect((await session.unlock(PASSPHRASE)).ok).toBe(false)
    expect(await session.restore(file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: true })
  })

  it.each(['unlock', 'recoveryUnlock'] as const)('PLANTED-FAIL: a plan %s decrypted but could not decode is never replaced (its bytes are whole)', async (via) => {
    const { db: healthyDb, session: healthy } = await vaultedSession()
    const exported = await exportVault(healthyDb)
    if (!exported.ok) throw new Error('export failed')
    await healthy.lock()
    globalThis.indexedDB = new IDBFactory()
    const db = await undecodableVault()
    const before = await rawStore(db)
    const session = createSession(db)
    expect(await session[via](via === 'unlock' ? PASSPHRASE : RECOVERY_PASSPHRASE)).toMatchObject({ remedy: 'newer-version' })
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({
      ok: false,
      reason: 'vault-exists',
    })
    expect(await rawStore(db)).toEqual(before)
  })

  it('PLANTED-FAIL: while another tab has the plan open it writes nothing, and that tab’s Save then saves the plan', async () => {
    const { db, session: otherTab } = await vaultedSession() // the writer, holding the good copy
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await rotModel(db)
    const before = await rawStore(db)
    const newPass = await floorPass(NEW_PASSPHRASE)
    const session = createSession(db)
    expect(await session.unlock(PASSPHRASE)).toMatchObject({ reason: 'data-damaged', remedy: 'restore' })
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: false, reason: 'open-in-another-tab' })
    expect(await rawStore(db)).toEqual(before)

    // The good copy lands from that tab, which stays OPEN and goes on answering the probe. The next ask must read the
    // disk and say the plan changed: told again to save there, he could never get past a thing he has already done.
    const kept = { ...MODEL, annualSpendingReal: 54_000 }
    expect((await otherTab.save(kept)).ok).toBe(true)
    const repaired = await rawStore(db)
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: false, reason: 'vault-exists' })
    expect(otherTab.status(), '[non-vacuity] that tab was open when the restore asked').toBe('unlocked')

    // …and with that tab gone the restore asked for against the damaged bytes is still refused.
    await otherTab.lock()
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: false, reason: 'vault-exists' })
    expect(await rawStore(db)).toEqual(repaired)
    expect(await session.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: false })
    expect(session.currentModel()).toEqual(kept)
  })

  it.each(['unlock', 'recoveryUnlock', 'lock'] as const)('PLANTED-FAIL: a later %s that succeeds drops the proof — the very same damaged bytes are refused again', async (via) => {
    const { db, session: first } = await vaultedSession()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await first.lock()
    const loaded = await loadVault(db)
    if (loaded.kind !== 'vault') throw new Error('expected vault')
    const damaged = await rotModel(db)
    const session = createSession(db)
    expect((await session.unlock(PASSPHRASE)).ok).toBe(false)

    if (via === 'lock') await session.lock()
    else {
      await db.put(VAULT_STORE_NAME, loaded.model, 'model') // repaired
      expect((await session[via](via === 'unlock' ? PASSPHRASE : RECOVERY_PASSPHRASE)).ok).toBe(true)
      await db.put(VAULT_STORE_NAME, damaged, 'model') // the exact bytes the dropped proof was about
    }
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({
      ok: false,
      reason: 'vault-exists',
    })
  })
})

/** Another first Save's plan, as a backup file. Made FIRST and its store dropped: `firstSave` asks the shared channel for
 *  an open tab, so this vault cannot be made while a test's own tab is open. */
const FOREIGN = { ...MODEL, annualSpendingReal: 33_000 }
async function foreignBackup(): Promise<string> {
  const db = await openVaultDb()
  const session = createSession(db)
  const saved = await session.firstSave(FOREIGN, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
  if (!saved.ok) throw new Error(`firstSave failed: ${JSON.stringify(saved)}`)
  const exported = await exportVault(db)
  if (!exported.ok) throw new Error('export failed')
  await session.lock()
  globalThis.indexedDB = new IDBFactory()
  return exported.file
}

/** Another tab restores `file` over a store that lost its passphrase wrap (a whole vault would refuse it). */
async function restoredElsewhere(db: VaultDb, file: string): Promise<VaultSession> {
  await deleteRecord(db, 'passphraseWrap')
  const other = createSession(db)
  expect((await other.restore(file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).ok, '[non-vacuity] the restore landed').toBe(true)
  return other
}

/** What `file` and the word bring back on a device that holds nothing. */
async function planIn(file: string, word = RECOVERY_PASSPHRASE): Promise<AnyScenario | null> {
  globalThis.indexedDB = new IDBFactory()
  const db = await openVaultDb()
  const session = createSession(db)
  expect(await session.restore(file, word, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
  expect((await session.unlock(NEW_PASSPHRASE)).ok).toBe(true)
  return session.currentModel()
}

/** Rot one byte of the stored recovery wrap: still whole in shape, and no word opens it. */
async function rotRecoveryWrap(db: VaultDb): Promise<void> {
  const loaded = await loadVault(db)
  if (loaded.kind !== 'vault') throw new Error('expected vault')
  const wrappedDataKey = new Uint8Array(loaded.recoveryWrap.wrappedDataKey)
  wrappedDataKey[0] = wrappedDataKey[0]! ^ 0xff
  await db.put(VAULT_STORE_NAME, { ...loaded.recoveryWrap, wrappedDataKey }, 'recoveryWrap')
}

describe('a tab never writes under a key the stored wraps cannot open', () => {
  const EDITED = { ...MODEL, annualSpendingReal: 54_000 }

  it('PLANTED-FAIL: another first Save’s backup was restored under this tab → its Save is refused `plan-changed`, and nothing is written', async () => {
    const file = await foreignBackup()
    const { db, session: tabA } = await vaultedSession()
    expect((await tabA.save(EDITED)).ok, '[non-vacuity] the same Save lands before that restore').toBe(true)
    const other = await restoredElsewhere(db, file)
    const before = await rawStore(db)
    expect(await tabA.save({ ...EDITED, annualSpendingReal: 57_500 })).toEqual({ ok: false, reason: 'plan-changed' })
    expect(await rawStore(db)).toEqual(before)
    expect(tabA.currentModel(), 'this tab still holds its own plan, as LAST SAVED, not the refused one').toEqual(EDITED)
    // The file he is told to take holds that last saved plan too, never the figures the refused Save carried.
    const exported = await tabA.exportBackup(db)
    if (!exported.ok) throw new Error('the export after a refused Save gave no file')
    // The plan stored here is whole and opens with the passphrase set at that restore.
    expect((await other.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(other.currentModel()).toEqual(FOREIGN)
    // On a device that holds nothing, tab A's file brings back tab A's plan as last saved.
    globalThis.indexedDB = new IDBFactory()
    const reader = createSession(await openVaultDb())
    expect((await reader.restore(exported.file, RECOVERY_PASSPHRASE, await floorPass('zephyr quilt marble 33 onset'))).ok).toBe(true)
    expect((await reader.unlock('zephyr quilt marble 33 onset')).ok).toBe(true)
    expect(reader.currentModel()).toEqual(EDITED)
  })

  it.each(['unlocked', 'recovery-unlocked'] as const)('PLANTED-FAIL: the same for a new passphrase set in a tab that is %s; the refusal leaves the session as it was', async (status) => {
    const file = await foreignBackup()
    const { db, session: tabA } = await vaultedSession()
    if (status === 'recovery-unlocked') {
      await tabA.lock()
      expect((await tabA.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
    }
    await restoredElsewhere(db, file)
    const before = await rawStore(db)
    expect(await tabA.setNewPassphrase(await floorPass('zephyr quilt marble 33 onset'))).toEqual({ ok: false, reason: 'plan-changed' })
    expect(await rawStore(db)).toEqual(before)
    expect(tabA.status()).toBe(status)
  })

  it('the twin: the plan’s OWN older backup was restored under this tab → its Save goes through, and the new passphrase opens what it saved', async () => {
    const { db, session: tabA } = await vaultedSession()
    const older = await exportVault(db)
    if (!older.ok) throw new Error('export failed')
    expect((await tabA.save(EDITED)).ok).toBe(true)
    const other = await restoredElsewhere(db, older.file)
    expect(await other.hasBackupRecord(), 'he has just used a backup file, whichever plan was kept').toBe(true)
    const later = { ...MODEL, annualSpendingReal: 57_500 }
    expect((await tabA.save(later)).ok).toBe(true)
    await tabA.lock()
    expect((await other.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(other.currentModel()).toEqual(later)
  })

  it.each([
    { what: 'rotted', harm: rotRecoveryWrap },
    { what: 'deleted', harm: (db: VaultDb) => deleteRecord(db, 'recoveryWrap') },
  ])('PLANTED-FAIL: the stored recovery wrap $what under an open tab → the Save lands and puts it back: the recovery word opens the plan', async ({ harm }) => {
    const { db, session } = await vaultedSession()
    const before = await loadVault(db)
    if (before.kind !== 'vault') throw new Error('expected vault')
    await harm(db)
    expect((await session.save(EDITED)).ok).toBe(true)
    const after = await loadVault(db)
    if (after.kind !== 'vault') throw new Error('expected vault')
    expect(after.recoveryWrap).toEqual(before.recoveryWrap)
    await session.lock()
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
    expect(session.currentModel()).toEqual(EDITED)
  })

  it('PLANTED-FAIL: the recovery wrap rots between the recovery word and the new passphrase → the passphrase is set, and the word still opens the plan', async () => {
    const { db, session } = await vaultedSession()
    await session.lock()
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
    await rotRecoveryWrap(db)
    expect((await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).ok).toBe(true)
    await session.lock()
    expect((await session.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    await session.lock()
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
  })

  it('a passphrase changed in this tab is the one it knows: a recovery wrap rotted after the change is still put back', async () => {
    const { db, session } = await vaultedSession()
    expect((await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).ok).toBe(true)
    await rotRecoveryWrap(db)
    expect((await session.save(EDITED)).ok).toBe(true)
    await session.lock()
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
  })
})

describe('exportBackup — the file always holds the plan this tab has open', () => {
  const SAVED = { ...MODEL, annualSpendingReal: 54_000 }

  /** An open tab whose last Save is `SAVED`. */
  async function openTab(): Promise<{ db: VaultDb; session: VaultSession }> {
    const opened = await vaultedSession()
    expect((await opened.session.save(SAVED)).ok).toBe(true)
    return opened
  }
  async function fileFrom(session: VaultSession, db: VaultDb): Promise<string> {
    const exported = await session.exportBackup(db)
    if (!exported.ok) throw new Error(`exportBackup refused: ${exported.reason}`)
    return exported.file
  }

  it.each(['firstSave', 'unlock', 'recoveryUnlock', 'save'] as const)('a healthy disk after %s: the file is exportVault’s, byte for byte, and nothing is written', async (via) => {
    const { db, session } = await vaultedSession()
    if (via === 'save') expect((await session.save(SAVED)).ok).toBe(true)
    if (via === 'unlock' || via === 'recoveryUnlock') {
      await session.lock()
      expect((await session[via](via === 'unlock' ? PASSPHRASE : RECOVERY_PASSPHRASE)).ok).toBe(true)
    }
    const before = await rawStore(db)
    expect(await session.exportBackup(db)).toEqual(await exportVault(db))
    expect(await rawStore(db)).toEqual(before)
  })

  it('with no plan open it answers as exportVault does', async () => {
    const { db, session } = await vaultedSession()
    await session.lock()
    expect(await session.exportBackup(db)).toEqual(await exportVault(db))
    await clearVault(db)
    expect(await session.exportBackup(db)).toEqual({ ok: false, reason: 'no-vault' })
  })

  it.each([
    { what: 'rotted', harm: rotModel },
    { what: 'deleted', harm: (db: VaultDb) => deleteRecord(db, 'model') },
  ])('PLANTED-FAIL: the stored model $what → the file restores this tab’s plan, and the disk is repaired', async ({ harm }) => {
    const { db, session } = await openTab()
    await harm(db)
    const file = await fileFrom(session, db)
    expect(await session.exportBackup(db), 'the repaired disk and the file agree').toEqual(await exportVault(db))
    await session.lock()
    expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
    expect(session.currentModel()).toEqual(SAVED)
    expect(await planIn(file)).toEqual(SAVED)
  })

  it('the repair is refused (no passphrase wrap to save beside): the file restores this tab’s plan, and nothing is written', async () => {
    const { db, session } = await openTab()
    await rotModel(db)
    await deleteRecord(db, 'passphraseWrap')
    const before = await rawStore(db)
    const file = await fileFrom(session, db)
    expect(await rawStore(db)).toEqual(before)
    expect(await planIn(file)).toEqual(SAVED)
  })

  it('the store was cleared under the tab: the file restores its plan', async () => {
    const { db, session } = await openTab()
    await clearVault(db)
    const file = await fileFrom(session, db)
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })
    expect(await planIn(file)).toEqual(SAVED)
  })

  it('PLANTED-FAIL: the stored recovery wrap rotted: the file carries the one this tab opened with, so the word opens it', async () => {
    const { db, session } = await openTab()
    await rotRecoveryWrap(db)
    expect(await planIn(await fileFrom(session, db))).toEqual(SAVED)
  })

  it('PLANTED-FAIL: another first Save’s plan is stored here now: the file holds THIS tab’s plan, and the stored one is untouched', async () => {
    const foreign = await foreignBackup()
    const { db, session } = await openTab()
    await restoredElsewhere(db, foreign)
    const before = await rawStore(db)
    const file = await fileFrom(session, db)
    expect(await rawStore(db)).toEqual(before)
    expect(await planIn(file)).toEqual(SAVED)
  })

  it('PLANTED-FAIL: another record under the SAME key is stored (this plan’s older backup, restored elsewhere): the file holds this tab’s plan, and the stored record is not overwritten', async () => {
    const { db, session } = await vaultedSession()
    const older = await exportVault(db)
    if (!older.ok) throw new Error('export failed')
    expect((await session.save(SAVED)).ok).toBe(true)
    await clearVault(db)
    await restoredElsewhere(db, older.file)
    const before = await rawStore(db)
    const file = await fileFrom(session, db)
    expect(await rawStore(db)).toEqual(before)
    expect(await planIn(file)).toEqual(SAVED)
  })

  it('PLANTED-FAIL: a view-only tab after the other tab saved: the file holds the plan as saved now, not as this tab opened it', async () => {
    const { db, session: tabA } = await openTab()
    const tabB = createSession(db)
    expect(await tabB.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: true })
    const newer = { ...MODEL, annualSpendingReal: 57_500 }
    expect((await tabA.save(newer)).ok).toBe(true)
    expect(tabB.currentModel(), '[non-vacuity] this tab still shows the older plan').toEqual(SAVED)
    const before = await rawStore(db)
    const exported = await tabB.exportBackup(db)
    if (!exported.ok) throw new Error('export failed')
    expect(exported.asOpenedHere).toBeUndefined()
    expect(await planIn(exported.file)).toEqual(newer)
    expect(await rawStore(db)).toEqual(before)
  })

  it('PLANTED-FAIL: a view-only tab over a rotted model: a good file, and nothing written, not even the backup note', async () => {
    const { db } = await openTab()
    const tabB = createSession(db)
    expect(await tabB.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: true })
    await rotModel(db)
    const before = await rawStore(db)
    const exported = await tabB.exportBackup(db)
    if (!exported.ok) throw new Error('export failed')
    expect(exported.asOpenedHere, 'the file may be older than the other tab’s last Save, and says so').toBe(true)
    await tabB.recordBackupMade()
    expect(await rawStore(db)).toEqual(before)
    expect(await planIn(exported.file)).toEqual(SAVED)
  })

  it('PLANTED-FAIL: the browser closed the session’s own connection: a fresh one passed in gives the file and the repair', async () => {
    const { db, session } = await openTab()
    db.close()
    expect((await session.save(SAVED)).ok, '[non-vacuity] the session’s own connection is dead').toBe(false)
    const fresh = await openVaultDb()
    await rotModel(fresh)
    const file = await fileFrom(session, fresh)
    const reader = createSession(fresh)
    expect((await reader.unlock(PASSPHRASE)).ok, 'the disk was repaired on the connection passed in').toBe(true)
    expect(reader.currentModel()).toEqual(SAVED)
    expect(await planIn(file)).toEqual(SAVED)
  })

  it.each([
    { what: 'a new one opens', reopens: true },
    { what: 'PLANTED-FAIL: no new one can be opened', reopens: false },
  ])('through the app’s own door, after the browser closed the connection and $what: still this tab’s plan', async ({ reopens }) => {
    vi.resetModules() // the app holds one session for its life: a fresh one for each case
    const { exportVaultFile, getVaultDb, getVaultSession } = await import('@ui/vaultSession')
    const { openVaultDb: opener } = await import('../db')
    const session = await getVaultSession()
    openSessions.push(session)
    const { checkPassphraseFloor: check } = await import('../../crypto/kdf')
    const [pass, word] = [await check(PASSPHRASE), await check(RECOVERY_PASSPHRASE)]
    if (!pass.ok || !word.ok) throw new Error('below the floor')
    expect((await session.firstSave(SAVED, pass.passphrase, word.passphrase)).ok).toBe(true)
    const db = await getVaultDb()
    db.close()
    vi.mocked(opener).mock.calls.at(-1)![0]!() // what the browser calls when it closes the connection itself
    if (!reopens) vi.mocked(opener).mockRejectedValueOnce(new Error('the database would not open'))
    const exported = await exportVaultFile()
    if (!exported.ok) throw new Error(exported.reason)
    expect(await planIn(exported.file)).toEqual(SAVED)
  })

  it('a Save queued ahead of the repair is never undone: the file and the disk hold that Save', async () => {
    const { db, session } = await openTab()
    await rotModel(db)
    const later = { ...MODEL, annualSpendingReal: 57_500 }
    const [saved, file] = await Promise.all([session.save(later), fileFrom(session, db)])
    expect(saved.ok).toBe(true)
    expect(await exportVault(db)).toEqual({ ok: true, file })
    expect(session.currentModel()).toEqual(later)
    expect(await planIn(file)).toEqual(later)
  })
})

describe('a whole plan beside ONE lost wrap opens by the credential that is left', () => {
  const EDITED = { ...MODEL, annualSpendingReal: 54_000 }
  const NEW_WORD = 'saffron anvil turret meadow 71 gondola'
  const NOT_WRITABLE = { ok: false, reason: 'not-writable' } as const
  const NEEDS_WORD = { ok: true, readOnly: false, needsRecoveryWord: true } as const
  const HARMS = [
    { what: 'missing', lose: (db: VaultDb, key: 'passphraseWrap' | 'recoveryWrap') => deleteRecord(db, key) },
    { what: 'malformed', lose: async (db: VaultDb, key: 'passphraseWrap' | 'recoveryWrap') => void (await db.put(VAULT_STORE_NAME, { salt: new Uint8Array(16) }, key)) },
  ]

  async function lockedPlan(): Promise<{ db: VaultDb; session: VaultSession }> {
    const opened = await vaultedSession()
    await opened.session.lock()
    return opened
  }
  async function records(db: VaultDb) {
    const loaded = await loadVault(db)
    if (loaded.kind !== 'vault') throw new Error(`expected vault, got ${loaded.kind}`)
    return loaded
  }

  it.each(HARMS)('the passphrase’s record is $what: the recovery word opens the plan, nothing is written before the new passphrase, and then both open it', async ({ lose }) => {
    const { db, session } = await lockedPlan()
    await lose(db, 'passphraseWrap')
    const before = await rawStore(db)
    expect(await session.recoveryUnlock(RECOVERY_PASSPHRASE)).toEqual({ ok: true })
    expect(session.status()).toBe('recovery-unlocked')
    expect(session.currentModel()).toEqual(MODEL)
    expect(await session.save(EDITED)).toEqual(NOT_WRITABLE)
    expect(await rawStore(db)).toEqual(before)
    expect(await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
    expect((await session.save(EDITED)).ok, 'the new passphrase wrap is the one this tab knows').toBe(true)
    await records(db)
    await session.lock()
    expect(await session.unlock(NEW_PASSPHRASE)).toEqual({ ok: true, readOnly: false })
    expect(session.currentModel()).toEqual(EDITED)
    await session.lock()
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
  })

  it.each(HARMS)('PLANTED-FAIL: the recovery word’s record is $what: the passphrase opens the plan, every write is refused until a word is set, and then both open it', async ({ lose }) => {
    const { db, session } = await vaultedSession()
    await session.recordBackupMade()
    await session.lock()
    const old = await records(db)
    await lose(db, 'recoveryWrap')
    const before = await rawStore(db)
    expect(await session.unlock(PASSPHRASE)).toEqual(NEEDS_WORD)
    expect(session.currentModel()).toEqual(MODEL)
    // Exactly this refusal: the gate itself, never the write's own judge.
    expect(await session.save(EDITED)).toEqual(NOT_WRITABLE)
    expect(await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).toEqual({ ok: false, reason: 'no-session-key' })
    expect(await session.exportBackup(db), 'there is no word this file could open with').toMatchObject({ ok: false, reason: 'damaged' })
    expect(await rawStore(db)).toEqual(before)

    expect(await session.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual({ ok: true })
    const now = await records(db)
    expect(now.model).toEqual(old.model)
    expect(now.passphraseWrap.salt, 'the passphrase is the same').toEqual(old.passphraseWrap.salt)
    expect(now.passphraseWrap.iv, 'and its record is a fresh one').not.toEqual(old.passphraseWrap.iv)
    const fresh = createSession(db)
    expect(await fresh.hasBackupRecord(), 'no file on record opens with the new word').toBe(false)
    expect((await session.save(EDITED)).ok, 'this tab knows both records it wrote').toBe(true)
    const exported = await session.exportBackup(db)
    if (!exported.ok) throw new Error(exported.reason)
    await session.lock()
    expect(await session.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: false })
    await session.lock()
    expect((await session.recoveryUnlock(NEW_WORD)).ok).toBe(true)
    expect(session.currentModel()).toEqual(EDITED)
    await session.lock()
    expect(await session.recoveryUnlock(RECOVERY_PASSPHRASE)).toEqual({ ok: false, reason: 'wrong-recovery-passphrase' })
    expect(await planIn(exported.file, NEW_WORD)).toEqual(EDITED)
  })

  it('PLANTED-FAIL: the passphrase itself is refused as the recovery word, nothing is written, and a good word then lands', async () => {
    const { db, session } = await lockedPlan()
    await deleteRecord(db, 'recoveryWrap')
    expect(await session.unlock(PASSPHRASE)).toEqual(NEEDS_WORD)
    const before = await rawStore(db)
    expect(await session.setNewRecoveryWord(await floorPass(PASSPHRASE))).toEqual({ ok: false, reason: 'recovery-equals-passphrase' })
    expect(await rawStore(db)).toEqual(before)
    expect(session.status()).toBe('unlocked')
    expect(await session.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual({ ok: true })
  })

  it('PLANTED-FAIL: a busy tab that answers after half a second is still heard, so no new word is asked for', async () => {
    const { db, session } = await lockedPlan()
    await deleteRecord(db, 'recoveryWrap')
    const busyTab = new BroadcastChannel('the-back-nine-vault-session')
    busyTab.onmessage = (e: MessageEvent) => {
      if (e.data?.t === 'query') setTimeout(() => busyTab.postMessage({ t: 'active' }), 500)
    }
    try {
      expect(await session.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: true })
    } finally {
      busyTab.close()
    }
  })

  it('the same recovery word may be set again: an older backup file still opens with it', async () => {
    const { db, session } = await lockedPlan()
    const older = await exportVault(db)
    if (!older.ok) throw new Error('export failed')
    await deleteRecord(db, 'recoveryWrap')
    expect(await session.unlock(PASSPHRASE)).toEqual(NEEDS_WORD)
    expect(await session.setNewRecoveryWord(await floorPass(RECOVERY_PASSPHRASE))).toEqual({ ok: true })
    expect(await planIn(older.file)).toEqual(MODEL)
  })

  it('PLANTED-FAIL: a recovery word that works is never replaced: refused on a whole plan, on a locked session and after a recovery unlock', async () => {
    const { db, session } = await vaultedSession()
    const REFUSED = { ok: false, reason: 'no-session-key' } as const
    const before = await rawStore(db)
    expect(await session.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual(REFUSED)
    await session.lock()
    expect(await session.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual(REFUSED)
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
    expect(await session.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual(REFUSED)
    expect(await rawStore(db)).toEqual(before)
  })

  it('a second press while the first works is refused, and a lock cancels the first before anything is written', async () => {
    const { db, session } = await lockedPlan()
    await deleteRecord(db, 'recoveryWrap')
    expect(await session.unlock(PASSPHRASE)).toEqual(NEEDS_WORD)
    const before = await rawStore(db)
    const word = await floorPass(NEW_WORD)
    const first = session.setNewRecoveryWord(word)
    expect(session.status()).toBe('securing')
    expect(await session.setNewRecoveryWord(word)).toEqual({ ok: false, reason: 'op-in-flight' })
    await session.lock()
    expect(await first).toEqual({ ok: false, reason: 'cancelled' })
    expect(session.status()).toBe('locked')
    expect(await rawStore(db)).toEqual(before)
  })

  it('PLANTED-FAIL: beside a tab that has the plan open it opens view-only and asks for no word, and that tab’s Save puts the old one back', async () => {
    const { db, session: tabA } = await vaultedSession()
    await deleteRecord(db, 'recoveryWrap')
    const before = await rawStore(db)
    const tabB = createSession(db)
    expect(await tabB.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: true })
    expect(await tabB.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual({ ok: false, reason: 'open-in-another-tab' })
    expect(await tabB.exportBackup(db)).toMatchObject({ ok: false, reason: 'damaged' })
    expect(await rawStore(db)).toEqual(before)
    expect((await tabA.save(EDITED)).ok).toBe(true)
    await tabA.lock()
    await tabB.lock()
    expect((await tabB.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
  })

  it('PLANTED-FAIL: a tab that never answered still holds the old recovery wrap: its Save is refused, and the new word lives', async () => {
    // Tab A is deaf and dumb on the channel, as a frozen tab is, so tab B hears no writer.
    class Mute {
      postMessage(): void {}
      addEventListener(): void {}
      removeEventListener(): void {}
      close(): void {}
    }
    vi.stubGlobal('BroadcastChannel', Mute)
    let opened: Awaited<ReturnType<typeof vaultedSession>>
    try {
      opened = await vaultedSession()
    } finally {
      vi.unstubAllGlobals()
    }
    const { db, session: tabA } = opened
    await deleteRecord(db, 'recoveryWrap')
    const tabB = createSession(db)
    expect(await tabB.unlock(PASSPHRASE)).toEqual(NEEDS_WORD)
    expect(await tabB.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual({ ok: true })
    const before = await rawStore(db)
    expect(await tabA.save(EDITED)).toEqual({ ok: false, reason: 'plan-changed' })
    // It can still save a file of its plan, which needs the OLD word: no note may say a backup exists.
    expect((await tabA.exportBackup(db)).ok).toBe(true)
    await tabA.recordBackupMade()
    expect(await rawStore(db)).toEqual(before)
    await tabB.lock()
    expect((await tabB.recoveryUnlock(NEW_WORD)).ok).toBe(true)
    expect(tabB.currentModel()).toEqual(MODEL)
  })

  it('PLANTED-FAIL: another tab put the recovery wrap back while the word was typed: refused, and the old word lives', async () => {
    const { db, session } = await lockedPlan()
    const { recoveryWrap } = await records(db)
    await deleteRecord(db, 'recoveryWrap')
    expect(await session.unlock(PASSPHRASE)).toEqual(NEEDS_WORD)
    await db.put(VAULT_STORE_NAME, recoveryWrap, 'recoveryWrap')
    const before = await rawStore(db)
    expect(await session.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual({ ok: false, reason: 'plan-changed' })
    expect(await rawStore(db)).toEqual(before)
    expect(session.status()).toBe('unlocked')
  })

  it.each([
    { via: 'unlock', key: 'passphraseWrap', typed: PASSPHRASE },
    { via: 'recoveryUnlock', key: 'recoveryWrap', typed: RECOVERY_PASSPHRASE },
  ] as const)('$via over a plan whose $key is lost names the other credential, never damage', async ({ via, key, typed }) => {
    const { db, session } = await lockedPlan()
    await deleteRecord(db, key)
    expect(await session[via](typed)).toEqual({ ok: false, reason: 'other-credential' })
    expect(session.status()).toBe('locked')
  })

  it.each([
    { via: 'unlock', key: 'recoveryWrap', typed: PASSPHRASE, wrong: 'wrong-passphrase' },
    { via: 'recoveryUnlock', key: 'passphraseWrap', typed: RECOVERY_PASSPHRASE, wrong: 'wrong-recovery-passphrase' },
  ] as const)('$via with the $key lost still refuses a wrong credential, and a plan this build cannot decode, with nothing written', async ({ via, key, typed, wrong }) => {
    const { db, session } = await lockedPlan()
    await deleteRecord(db, key)
    const before = await rawStore(db)
    expect(await session[via]('not the credential at all')).toEqual({ ok: false, reason: wrong })
    expect(await rawStore(db)).toEqual(before)

    globalThis.indexedDB = new IDBFactory()
    const newer = await undecodableVault()
    await deleteRecord(newer, key)
    const stored = await rawStore(newer)
    expect(await createSession(newer)[via](typed)).toMatchObject({ reason: 'data-damaged', remedy: 'newer-version', canStartNew: false })
    expect(await rawStore(newer)).toEqual(stored)
  })

  it.each([
    { via: 'unlock', key: 'recoveryWrap', typed: PASSPHRASE },
    { via: 'recoveryUnlock', key: 'passphraseWrap', typed: RECOVERY_PASSPHRASE },
  ] as const)('PLANTED-FAIL: the model is rotted too ($via): no proof is set, so the restore asks no other tab, and the delete refuses', async ({ via, key, typed }) => {
    const { db } = await vaultedSession() // left OPEN: a restore that had a proof would refuse beside it
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await rotModel(db)
    await deleteRecord(db, key)
    const session = createSession(db)
    expect(await session[via](typed)).toEqual({
      ok: false,
      reason: 'data-damaged',
      remedy: 'restore',
      canStartNew: false,
      detail: 'model ciphertext failed authentication',
    })
    const before = await rawStore(db)
    expect(await session.deleteUnreadablePlan()).toEqual({ ok: false, reason: 'vault-exists' })
    expect(await rawStore(db)).toEqual(before)
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
  })

  it('a kept restore from an OLDER file puts the older word back: that word opens the plan, and the newer one is refused', async () => {
    const { db, session } = await lockedPlan()
    const older = await exportVault(db)
    if (!older.ok) throw new Error('export failed')
    await deleteRecord(db, 'recoveryWrap')
    expect(await session.unlock(PASSPHRASE)).toEqual(NEEDS_WORD)
    expect(await session.setNewRecoveryWord(await floorPass(NEW_WORD))).toEqual({ ok: true })
    expect((await session.save(EDITED)).ok).toBe(true)
    await session.lock()
    await deleteRecord(db, 'passphraseWrap')
    expect(await session.restore(older.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true, kept: 'stored' })
    expect(await session.recoveryUnlock(NEW_WORD)).toEqual({ ok: false, reason: 'wrong-recovery-passphrase' })
    expect((await session.recoveryUnlock(RECOVERY_PASSPHRASE)).ok).toBe(true)
    expect(session.currentModel()).toEqual(EDITED)
  })
})

describe('deleteUnreadablePlan — the app’s one delete of a saved plan runs only where no build could ever read it', () => {
  const REFUSED = { ok: false, reason: 'vault-exists' } as const
  const OPEN_ELSEWHERE = { ok: false, reason: 'open-in-another-tab' } as const
  const malformModel = (db: VaultDb) => db.put(VAULT_STORE_NAME, { iv: new Uint8Array(12) }, 'model')

  /** A saved plan, its session locked: no tab holds it open. */
  async function savedPlan(): Promise<VaultDb> {
    const { db, session } = await vaultedSession()
    await session.lock()
    return db
  }
  /** A session that has proven the rotted plan unreadable, by the credential named. */
  async function proven(db: VaultDb, via: 'unlock' | 'recoveryUnlock' = 'unlock'): Promise<VaultSession> {
    const session = createSession(db)
    expect(await session[via](via === 'unlock' ? PASSPHRASE : RECOVERY_PASSPHRASE)).toMatchObject({ remedy: 'restore', canStartNew: true })
    return session
  }
  /** The refusal, with one cause: nothing was deleted. */
  async function expectRefused(session: VaultSession, db: VaultDb, refusal: object): Promise<void> {
    const before = await rawStore(db)
    expect(Object.keys(before).length, '[non-vacuity] something is stored').toBeGreaterThan(0)
    expect(await session.deleteUnreadablePlan()).toEqual(refusal)
    expect(await rawStore(db)).toEqual(before)
  }

  it.each(['unlock', 'recoveryUnlock'] as const)('a plan %s proved unreadable is deleted whole, backup note and all, and a first Save then works from the same tab', async (via) => {
    const db = await savedPlan()
    await markBackupMade(db)
    await rotModel(db)
    const session = await proven(db, via)
    const deleting = session.deleteUnreadablePlan()
    expect(session.isWriteInFlight(), 'an app update waits for it').toBe(true)
    expect(await deleting).toEqual({ ok: true })
    expect(session.isWriteInFlight()).toBe(false)
    expect(await rawStore(db)).toEqual({})
    expect(await session.firstSave(MODEL, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))).toEqual({ ok: true })
  })

  it.each([
    { what: 'missing', harm: (db: VaultDb) => deleteRecord(db, 'model') },
    { what: 'malformed', harm: malformModel },
  ])('a store whose model record is $what is deleted: no credential is needed, since nothing there holds the plan', async ({ harm }) => {
    const db = await savedPlan()
    await harm(db)
    expect(await createSession(db).deleteUnreadablePlan()).toEqual({ ok: true })
    expect(await rawStore(db)).toEqual({})
  })

  it.each(['passphraseWrap', 'recoveryWrap'] as const)('PLANTED-FAIL: a whole model whose %s is gone is refused: the other credential may still open it', async (wrap) => {
    const db = await savedPlan()
    await deleteRecord(db, wrap)
    await expectRefused(createSession(db), db, REFUSED)
    // The same with both wraps gone: a backup's key may open that model.
    await deleteRecord(db, wrap === 'passphraseWrap' ? 'recoveryWrap' : 'passphraseWrap')
    await expectRefused(createSession(db), db, REFUSED)
  })

  it('PLANTED-FAIL: a proof does not carry over to a store that has lost a wrap since: the model’s record is whole there', async () => {
    const db = await savedPlan()
    await rotModel(db)
    const session = await proven(db)
    await deleteRecord(db, 'recoveryWrap')
    await expectRefused(session, db, REFUSED)
  })

  it('PLANTED-FAIL: a healthy plan is refused, and so is a damaged one that no credential has proven', async () => {
    const db = await savedPlan()
    await expectRefused(createSession(db), db, REFUSED)
    await rotModel(db)
    const session = createSession(db)
    expect(await session.unlock('not the passphrase at all')).toEqual({ ok: false, reason: 'wrong-passphrase' })
    await expectRefused(session, db, REFUSED)
  })

  it('PLANTED-FAIL: another tab’s Save repaired the plan after the proof: refused while that tab is open, and after it has gone', async () => {
    const { db, session: otherTab } = await vaultedSession()
    await rotModel(db)
    const session = await proven(db)
    expect((await otherTab.save({ ...MODEL, annualSpendingReal: 54_000 })).ok).toBe(true)
    await expectRefused(session, db, REFUSED)
    expect(otherTab.status(), '[non-vacuity] that tab was open').toBe('unlocked')
    await otherTab.lock()
    await expectRefused(session, db, REFUSED)
  })

  it.each(['passphraseWrap', 'recoveryWrap'] as const)('PLANTED-FAIL: the very same model bytes beside another %s are not the plan that was proven: refused', async (wrap) => {
    const db = await savedPlan()
    await rotModel(db)
    const session = await proven(db)
    // What a restore that KEPT these model bytes leaves (backup.ts): the same model under new wraps, and a plan that opens.
    const stored = await loadVault(db)
    if (stored.kind !== 'vault') throw new Error('expected vault')
    await db.put(VAULT_STORE_NAME, { ...stored[wrap], salt: new Uint8Array(16).fill(7) }, wrap)
    await expectRefused(session, db, REFUSED)
    // [non-vacuity] The three records it proved are the three it may delete.
    await db.put(VAULT_STORE_NAME, stored[wrap], wrap)
    expect(await session.deleteUnreadablePlan()).toEqual({ ok: true })
  })

  it.each([
    { arm: 'the proven plan', harm: rotModel, prove: true },
    { arm: 'the store with no model', harm: (db: VaultDb) => deleteRecord(db, 'model'), prove: false },
  ])('PLANTED-FAIL: over $arm, a tab that still has the plan open refuses it; with that tab gone the same call deletes', async ({ harm, prove }) => {
    const { db, session: otherTab } = await vaultedSession() // the writer first, the damage after
    await harm(db)
    const session = prove ? await proven(db) : createSession(db)
    await expectRefused(session, db, OPEN_ELSEWHERE)
    await otherTab.lock()
    expect(await session.deleteUnreadablePlan()).toEqual({ ok: true })
    expect(await rawStore(db)).toEqual({})
  })

  it('PLANTED-FAIL: a busy tab that answers after half a second is still heard', async () => {
    const db = await savedPlan()
    await deleteRecord(db, 'model')
    const busyTab = new BroadcastChannel('the-back-nine-vault-session')
    busyTab.onmessage = (e: MessageEvent) => {
      if (e.data?.t === 'query') setTimeout(() => busyTab.postMessage({ t: 'active' }), 500)
    }
    try {
      await expectRefused(createSession(db), db, OPEN_ELSEWHERE)
    } finally {
      busyTab.close()
    }
  })

  it('PLANTED-FAIL: a session with the plan open never deletes under itself (its own probe cannot hear it)', async () => {
    const { db, session } = await vaultedSession()
    await deleteRecord(db, 'model')
    await expectRefused(session, db, { ok: false, reason: 'write-failed', detail: 'the session is not locked' })
    await session.lock()
    expect(await session.deleteUnreadablePlan(), '[non-vacuity] locked, the same call deletes').toEqual({ ok: true })
  })

  it('PLANTED-FAIL: with no plan stored it answers ok and clears NOTHING: a setup another tab is keeping survives', async () => {
    const db = await openVaultDb()
    expect((await writeSetupRecord(db, { token: 'x' }, undefined)).ok).toBe(true)
    const before = await rawStore(db)
    expect(Object.keys(before), '[non-vacuity] the kept setup is there').toHaveLength(1)
    expect(await createSession(db).deleteUnreadablePlan()).toEqual({ ok: true })
    expect(await rawStore(db)).toEqual(before)
  })

  describe('the store changes while it listens for another tab: what is there at the clear is judged again', () => {
    /** Start the delete, let its first look pass, then change the store while it still waits for an answer. */
    async function changeDuringTheWait(session: VaultSession, change: () => Promise<unknown>): Promise<unknown> {
      let settled = false
      const deleting = session.deleteUnreadablePlan().finally(() => (settled = true))
      await new Promise((resolve) => setTimeout(resolve, 300))
      expect(settled, '[non-vacuity] it was still waiting').toBe(false)
      await change()
      return deleting
    }

    it('PLANTED-FAIL: the plan was repaired → refused, and the repaired plan is whole', async () => {
      const db = await savedPlan()
      const healthy = await rawStore(db)
      await rotModel(db)
      const session = await proven(db)
      expect(await changeDuringTheWait(session, () => db.put(VAULT_STORE_NAME, healthy.model, 'model'))).toEqual(REFUSED)
      expect(await rawStore(db)).toEqual(healthy)
      expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
    })

    it('PLANTED-FAIL: another tab deleted it and began a setup that is kept there → ok, and that setup survives', async () => {
      const db = await savedPlan()
      await deleteRecord(db, 'model')
      const result = await changeDuringTheWait(createSession(db), async () => {
        await clearVault(db)
        expect((await writeSetupRecord(db, { token: 'x' }, undefined)).ok).toBe(true)
      })
      expect(result).toEqual({ ok: true })
      expect(Object.values(await rawStore(db))).toEqual([{ token: 'x' }])
    })
  })

  it.each(['clearVault', 'the first read'] as const)('%s failing maps to write-failed, never a rejection, and the proof stands for the next try', async (what) => {
    const db = await savedPlan()
    await rotModel(db)
    const session = await proven(db)
    const spy = what === 'clearVault' ? null : vi.spyOn(db, 'transaction').mockImplementationOnce(() => { throw new Error('torn') })
    if (what === 'clearVault') vi.mocked(clearVault).mockRejectedValueOnce(new Error('torn'))
    expect(await session.deleteUnreadablePlan()).toEqual({ ok: false, reason: 'write-failed', detail: 'torn' })
    spy?.mockRestore()
    expect((await loadVault(db)).kind, 'nothing was deleted').toBe('vault')
    expect(await session.deleteUnreadablePlan()).toEqual({ ok: true })
  })

  it('a lock drops the proof', async () => {
    const db = await savedPlan()
    await rotModel(db)
    const session = await proven(db)
    await session.lock()
    await expectRefused(session, db, REFUSED)
  })

  it('PLANTED-FAIL: a restore whose key opened the stored model after all (`stored-plan-unopenable`) drops the proof, and the same unlock never proves it again', async () => {
    // Another first Save's passphrase wrap beside this plan's model: that wrap opens, and the model fails under its key.
    const foreign = await savedPlan()
    const foreignVault = await loadVault(foreign)
    if (foreignVault.kind !== 'vault') throw new Error('expected vault')
    globalThis.indexedDB = new IDBFactory()

    const { db, session: first } = await vaultedSession()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    // Whole, and written by a build this one cannot follow.
    expect((await first.save({ ...MODEL, people: 'a shape this build does not know' } as unknown as Scenario)).ok).toBe(true)
    await first.lock()
    await db.put(VAULT_STORE_NAME, foreignVault.passphraseWrap, 'passphraseWrap')

    const session = await proven(db)
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({
      ok: false,
      reason: 'stored-plan-unopenable',
    })
    await expectRefused(session, db, REFUSED)

    // Back at the unlock, the same passphrase fails on it the same way. That is no longer a proof.
    expect(await session.unlock(PASSPHRASE)).toMatchObject({ reason: 'data-damaged', remedy: 'restore', canStartNew: false })
    await expectRefused(session, db, REFUSED)
  })

  it('a tab that slept through the delete is told the plan changed, writes nothing, and its backup still brings the plan back', async () => {
    const { db, session: asleep } = await vaultedSession()
    await clearVault(db) // the delete, from a tab this one never answered
    expect(await asleep.save({ ...MODEL, annualSpendingReal: 54_000 })).toEqual({ ok: false, reason: 'plan-changed' })
    expect(await asleep.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).toEqual({ ok: false, reason: 'plan-changed' })
    expect(asleep.status()).toBe('unlocked')
    expect(await rawStore(db)).toEqual({})
    const exported = await asleep.exportBackup(db)
    if (!exported.ok) throw new Error('export failed')
    await asleep.lock()
    const session = createSession(db)
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })
    expect((await session.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    expect(session.currentModel()).toEqual(MODEL)
  })
})

describe('the backup-made sentinel (U8-tail — advisory metadata + the restore honesty arm)', () => {
  it('a fresh vault has NO backup on record; recordBackupMade flips hasBackupRecord true', async () => {
    const { session } = await vaultedSession()
    expect(await session.hasBackupRecord()).toBe(false) // firstSave writes no note (backup is a later channel)
    await session.recordBackupMade()
    expect(await session.hasBackupRecord()).toBe(true)
    await session.lock()
  })

  it('recordBackupMade REFUSES gracefully over no-vault — resolves without throwing, note stays absent', async () => {
    const db = await openVaultDb()
    const session = createSession(db)
    // No vault: markBackupMade refuses no-vault. recordBackupMade is advisory, so it must resolve
    // (never reject) and never mint a note against an empty store.
    await expect(session.recordBackupMade()).resolves.toBeUndefined()
    expect(await session.hasBackupRecord()).toBe(false)
  })

  it('recordBackupMade SWALLOWS a THROWING note write — resolves; the failure degrades to a re-offer', async () => {
    const { session } = await vaultedSession()
    vi.mocked(markBackupMade).mockRejectedValueOnce(new Error('boom — torn IDB write'))
    await expect(session.recordBackupMade()).resolves.toBeUndefined()
    // The throw pre-empted the write: no note landed → the door re-offers (the safe direction).
    expect(await session.hasBackupRecord()).toBe(false)
    await session.lock()
  })

  it('a THROWING note write can NEVER fail a committed restore — the honesty arm is advisory (insight 052 family)', async () => {
    const { db, session } = await vaultedSession()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db) // a device-wiped survivor: no vault, no note

    vi.mocked(markBackupMade).mockRejectedValueOnce(new Error('boom — torn IDB write'))
    const newPass = await floorPass(NEW_PASSPHRASE)
    // The restore COMMITTED before the note write — a throwing note must not turn it into a failure.
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: true })
    expect((await loadVault(db)).kind).toBe('vault') // the vault is really on disk
    expect(await session.hasBackupRecord()).toBe(false) // the note failed → spurious re-offer, never a lie
  })

  it('restore RECORDS the note — the restored-from file IS the off-device artifact, so a re-offer would be FALSE', async () => {
    const { db, session } = await vaultedSession()
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await session.lock()
    await clearVault(db) // a device-wiped survivor: no vault, no note
    expect(await session.hasBackupRecord()).toBe(false)

    const newPass = await floorPass(NEW_PASSPHRASE)
    expect(await session.restore(exported.file, RECOVERY_PASSPHRASE, newPass)).toEqual({ ok: true })
    // The honesty arm wrote the note as part of the restore flow (AFTER the committed writeVault).
    expect(await session.hasBackupRecord()).toBe(true)

    const reopened = createSession(db)
    expect((await reopened.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    await reopened.lock()
  })
})

describe('lock authority (the U4 boundary-review race folds — each was a live race pre-fix)', () => {
  it('a lock issued during unlock\'s derive window WINS: the unlock is cancelled, nothing resurrects', async () => {
    const { session } = await vaultedSession()
    await session.lock()

    const unlockP = session.unlock(PASSPHRASE) // suspends in the PBKDF2 derive
    expect(session.status()).toBe('unlocking')
    const lockP = session.lock() // issued mid-derive
    const [unlockR] = await Promise.all([unlockP, lockP])

    expect(unlockR).toEqual({ ok: false, reason: 'cancelled' })
    expect(session.status()).toBe('locked')
    expect(session.currentModel()).toBeNull()

    // The session is fully recoverable — no wedge.
    expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
    await session.lock()
  })

  it('a lock during setNewPassphrase\'s derive cancels the re-mint BEFORE disk: the old passphrase survives, no wedge', async () => {
    const { session } = await vaultedSession()

    const setP = session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))
    expect(session.status()).toBe('securing')
    const lockP = session.lock()
    const [setR] = await Promise.all([setP, lockP])

    expect(setR).toEqual({ ok: false, reason: 'cancelled' })
    expect(session.status()).toBe('locked') // never a stale 'unlocked'/'securing' wedge
    expect(session.currentModel()).toBeNull()

    // The wrap never reached disk: the OLD passphrase still unlocks; the new one does not.
    expect(await session.unlock(NEW_PASSPHRASE)).toEqual({ ok: false, reason: 'wrong-passphrase' })
    expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
    await session.lock()
  })

  it('a save issued DURING lock()\'s drain window is refused by the same seam (no post-lock disk write, no model resurrection)', async () => {
    const { db, session } = await vaultedSession()

    const lockP = session.lock() // locking flag raised synchronously
    const saveR = await session.save({ ...MODEL, annualSpendingReal: 77_000 })
    expect(saveR).toEqual({ ok: false, reason: 'not-writable' })
    await lockP

    expect(session.status()).toBe('locked')
    expect(session.currentModel()).toBeNull()

    // Disk holds the ORIGINAL model — nothing landed post-lock.
    const reopened = createSession(db)
    expect((await reopened.unlock(PASSPHRASE)).ok).toBe(true)
    expect(reopened.currentModel()).toEqual(MODEL)
    await reopened.lock()
  })

  it('a save committed before a lock never repopulates the model field after the drop', async () => {
    const { session } = await vaultedSession()
    const savePromise = session.save({ ...MODEL, annualSpendingReal: 61_500 })
    const lockPromise = session.lock() // queues behind the committed save
    const [saveResult] = await Promise.all([savePromise, lockPromise])
    expect(saveResult.ok).toBe(true) // the write committed pre-lock (queue-then-drop)
    expect(session.currentModel()).toBeNull() // …but the dropped model stays dropped
    expect(session.status()).toBe('locked')
  })

  it('a concurrent second setNewPassphrase is refused as op-in-flight (the double-submit cannot race two re-mints)', async () => {
    const { session } = await vaultedSession()
    const first = session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))
    const second = await session.setNewPassphrase(await floorPass('zephyr quilt marble 33 onset'))
    expect(second).toEqual({ ok: false, reason: 'op-in-flight' })
    expect((await first).ok).toBe(true)
    expect(session.status()).toBe('unlocked') // never wedged in 'securing'
    await session.lock()
    expect((await session.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    await session.lock()
  })

  it('two sessions racing firstSave: exactly one wins, the loser is told vault-exists, the vault is self-consistent', async () => {
    const db = await openVaultDb()
    const a = createSession(db)
    const b = createSession(db)
    const [ra, rb] = await Promise.all([
      a.firstSave(MODEL, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE)),
      b.firstSave(
        { ...MODEL, annualSpendingReal: 49_000 },
        await floorPass(NEW_PASSPHRASE),
        await floorPass(RECOVERY_PASSPHRASE),
      ),
    ])
    const winners = [ra, rb].filter((r) => r.ok)
    const losers = [ra, rb].filter((r) => !r.ok)
    expect(winners).toHaveLength(1)
    expect(losers).toHaveLength(1)
    expect(losers[0]).toEqual({ ok: false, reason: 'vault-exists' })

    // The surviving vault opens with the WINNER's credentials end-to-end (never a
    // mixed vault: one session's model under the other's wraps would GCM-fail).
    const probe = createSession(db)
    const winnerWasA = ra.ok
    const result = await probe.unlock(winnerWasA ? PASSPHRASE : NEW_PASSPHRASE)
    expect(result.ok).toBe(true)
    expect(probe.currentModel()).toEqual(winnerWasA ? MODEL : { ...MODEL, annualSpendingReal: 49_000 })
    await probe.lock()
    await a.lock()
    await b.lock()
  })

  it('an unexpected throw inside save maps to the typed write-failed, never a raw rejection', async () => {
    const { session } = await vaultedSession()
    // encodeScenario throws on this hostile object — the typed contract must hold.
    const evil = {
      get schemaVersion(): number {
        throw new Error('boom from a hostile getter')
      },
    } as unknown as Scenario
    const result = await session.save(evil)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('write-failed')
    // The session survives: a normal save still works.
    expect((await session.save({ ...MODEL, annualSpendingReal: 50_500 })).ok).toBe(true)
    await session.lock()
  })
})

describe('single-active-writer (BroadcastChannel second-tab detection)', () => {
  it('a second session unlocking an already-unlocked vault is READ-ONLY; its planted write is refused by the same seam', async () => {
    const { db, session: tabA } = await vaultedSession()

    const tabB = createSession(db)
    const result = await tabB.unlock(PASSPHRASE)
    expect(result).toEqual({ ok: true, readOnly: true })
    expect(tabB.currentModel()).toEqual(MODEL) // reading is fine
    expect(await tabB.save({ ...MODEL, annualSpendingReal: 99_000 })).toEqual({ ok: false, reason: 'not-writable' })

    // The first tab keeps full write access.
    expect((await tabA.save({ ...MODEL, annualSpendingReal: 57_000 })).ok).toBe(true)
    await tabA.lock()
    await tabB.lock()
  })

  it('after the active tab locks, a fresh unlock becomes the writer', async () => {
    const { db, session: tabA } = await vaultedSession()
    await tabA.lock()

    const tabB = createSession(db)
    expect(await tabB.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: false })
    expect((await tabB.save({ ...MODEL, annualSpendingReal: 56_000 })).ok).toBe(true)
    await tabB.lock()
  })

  it('a recovery unlock against a vault active in another tab is refused outright (its only exit is a write)', async () => {
    const { db, session: tabA } = await vaultedSession()
    const tabB = createSession(db)
    const result = await tabB.recoveryUnlock(RECOVERY_PASSPHRASE)
    expect(result).toEqual({ ok: false, reason: 'open-in-another-tab' })
    await tabA.lock()
  })

  it('PLANTED-FAIL: a DAMAGED plan open in another tab is named damaged on the recovery route, never "open elsewhere" (those words say to close the tab that may hold the last good copy)', async () => {
    const { db } = await vaultedSession() // the writer, still open and holding the good copy
    const exported = await exportVault(db)
    if (!exported.ok) throw new Error('export failed')
    await rotModel(db)
    const before = await rawStore(db)
    const tabB = createSession(db)
    expect(await tabB.recoveryUnlock(RECOVERY_PASSPHRASE)).toMatchObject({ reason: 'data-damaged', remedy: 'restore' })
    // [non-vacuity] The other tab is still answering: the restore this face offers is refused for it and writes nothing.
    expect(await tabB.restore(exported.file, RECOVERY_PASSPHRASE, await floorPass(NEW_PASSPHRASE))).toEqual({
      ok: false,
      reason: 'open-in-another-tab',
    })
    expect(await rawStore(db)).toEqual(before)
  })

  it('a read-only second tab is refused setNewPassphrase (it must not hijack the wrap from under the writer)', async () => {
    const { db, session: tabA } = await vaultedSession()
    const tabB = createSession(db)
    expect(await tabB.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: true })
    const result = await tabB.setNewPassphrase(await floorPass(NEW_PASSPHRASE))
    expect(result).toEqual({ ok: false, reason: 'open-in-another-tab' })
    await tabA.lock()
    await tabB.lock()
  })
})

describe('the schema-v4, -v5 and -v6 bumps — a newer plan is refused before anything is installed; an older plan opens as the current one, and the disk keeps what it holds', () => {
  const NEWER = CURRENT_SCHEMA_VERSION + 1
  const newerModel = (): Scenario => ({ ...MODEL, schemaVersion: NEWER }) as unknown as Scenario
  /** A REAL older save, frozen from the build that wrote it (the codec suite's fixtures: the schema-v4
   *  plan's U6 for version 3, build 2's KTD6 for version 4). Read from the committed file, never minted:
   *  today's mint stamps CURRENT_SCHEMA_VERSION, so only a save frozen from an older build can carry an
   *  older label. Cast to `AnyScenario` only to reach the store's write API — no member of that union is
   *  labeled 3 or 4; the codec relabels each at decode. */
  const frozen = (file: string): AnyScenario =>
    JSON.parse(readFileSync(join(process.cwd(), 'src', 'shared', '__tests__', 'fixtures', file), 'utf8')) as AnyScenario
  const frozenV3 = (): AnyScenario => frozen('scenario-v3-date-postw.json')
  /** Every frozen older save, with the label its file holds: the post-W version-3 plan, and the four
   *  version-4 plans (a fresh W, a kept W carrying U5's stamp, a saved recommendation, the maximal plan). */
  const FROZEN_OLDER = [
    { file: 'scenario-v3-date-postw.json', label: 3 },
    { file: 'scenario-v4-date.json', label: 4 },
    { file: 'scenario-v4-datecoststale-kept.json', label: 4 },
    { file: 'scenario-v4-rec.json', label: 4 },
    { file: 'scenario-v4-maximal.json', label: 4 },
  ] as const

  /** A vault holding `model` exactly as given (firstSave encodes, it never decodes), left locked. */
  async function vaultHolding(model: AnyScenario): Promise<VaultDb> {
    const db = await openVaultDb()
    const session = createSession(db)
    const saved = await session.firstSave(model, await floorPass(PASSPHRASE), await floorPass(RECOVERY_PASSPHRASE))
    if (!saved.ok) throw new Error(`firstSave failed: ${JSON.stringify(saved)}`)
    await session.lock()
    return db
  }

  async function storedModelRecord(db: VaultDb): Promise<{ iv: number[]; ciphertext: number[] }> {
    const vault = await loadVault(db)
    if (vault.kind !== 'vault') throw new Error(`expected a vault, got ${vault.kind}`)
    return { iv: Array.from(vault.model.iv), ciphertext: Array.from(vault.model.ciphertext) }
  }

  /** The plan the DISK holds, decrypted with the vault's own key and read with a plain JSON parse —
   *  through the codec an older plan would read as the current version whatever the disk held, and an
   *  absent key could not be told from one the decode left out. */
  async function diskPlaintext(db: VaultDb, passphrase: string): Promise<Record<string, unknown>> {
    const vault = await loadVault(db)
    if (vault.kind !== 'vault') throw new Error(`expected a vault, got ${vault.kind}`)
    const key = await derivePassphraseKey(passphrase, vault.passphraseWrap.salt)
    const dk = await unwrapDataKey(key, {
      iv: vault.passphraseWrap.iv as Uint8Array<ArrayBuffer>,
      ciphertext: vault.passphraseWrap.wrappedDataKey as Uint8Array<ArrayBuffer>,
    })
    const plaintext = await decrypt(dk, {
      iv: vault.model.iv as Uint8Array<ArrayBuffer>,
      ciphertext: vault.model.ciphertext as Uint8Array<ArrayBuffer>,
    })
    return JSON.parse(new TextDecoder().decode(plaintext)) as Record<string, unknown>
  }
  /** The label the DISK holds (read raw, as above). */
  async function diskLabel(db: VaultDb, passphrase: string): Promise<unknown> {
    return (await diskPlaintext(db, passphrase)).schemaVersion
  }

  it('UNLOCK of a plan saved by a newer version → newer-version: nothing installed, no writer claimed', async () => {
    const db = await vaultHolding(newerModel())
    const tabA = createSession(db)
    expect(await tabA.unlock(PASSPHRASE)).toEqual({ ok: false, reason: 'newer-version', got: NEWER })
    expect(tabA.currentModel()).toBeNull()
    expect(tabA.status()).toBe('locked')
    // No writer claimed: a recovery unlock probes for an active writer BEFORE it decodes, so a claimed
    // tab A would turn it into 'open-in-another-tab' (the single-active-writer arm above proves the
    // probe fires). It reaches the codec instead.
    const tabB = createSession(db)
    expect(await tabB.recoveryUnlock(RECOVERY_PASSPHRASE)).toEqual({ ok: false, reason: 'newer-version', got: NEWER })
  })

  it('RECOVERY UNLOCK of a plan saved by a newer version → newer-version: nothing installed, no writer claimed', async () => {
    const db = await vaultHolding(newerModel())
    const tabA = createSession(db)
    expect(await tabA.recoveryUnlock(RECOVERY_PASSPHRASE)).toEqual({ ok: false, reason: 'newer-version', got: NEWER })
    expect(tabA.currentModel()).toBeNull()
    expect(tabA.status()).toBe('locked')
    const tabB = createSession(db)
    expect(await tabB.recoveryUnlock(RECOVERY_PASSPHRASE)).toEqual({ ok: false, reason: 'newer-version', got: NEWER })
  })

  it.each(FROZEN_OLDER)('a VERSION-$label vault ($file) unlocks to the current version in memory, and the unlock writes nothing (the stored model record is byte-identical)', async ({ file, label }) => {
    const db = await vaultHolding(frozen(file))
    expect(await diskLabel(db, PASSPHRASE), `the vault really holds a version-${label} plan`).toBe(label)
    const before = await storedModelRecord(db)
    const session = createSession(db)
    expect(await session.unlock(PASSPHRASE)).toEqual({ ok: true, readOnly: false })
    expect(session.currentModel()?.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect({ ...session.currentModel(), schemaVersion: label }).toEqual(frozen(file))
    expect(await storedModelRecord(db)).toEqual(before)
    await session.lock()
    expect(await diskLabel(db, PASSPHRASE)).toBe(label)
  })

  it.each(FROZEN_OLDER)('a VERSION-$label vault ($file) through RECOVERY: the current version in memory, and the re-key rewrites only the passphrase wrap (the model record is byte-identical)', async ({ file, label }) => {
    const db = await vaultHolding(frozen(file))
    const before = await storedModelRecord(db)
    const session = createSession(db)
    expect(await session.recoveryUnlock(RECOVERY_PASSPHRASE)).toEqual({ ok: true })
    expect(session.currentModel()?.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect({ ...session.currentModel(), schemaVersion: label }).toEqual(frozen(file))
    expect((await session.setNewPassphrase(await floorPass(NEW_PASSPHRASE))).ok).toBe(true)
    expect(await storedModelRecord(db)).toEqual(before)
    await session.lock()
    expect(await diskLabel(db, NEW_PASSPHRASE)).toBe(label)
  })

  it('after the NEXT SAVE the disk holds the current version (read raw with the vault’s own key)', async () => {
    const db = await vaultHolding(frozenV3())
    const session = createSession(db)
    expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
    const model = session.currentModel()
    if (model === null) throw new Error('unlocked without a model')
    expect((await session.save(model)).ok).toBe(true)
    expect(await diskLabel(db, PASSPHRASE)).toBe(CURRENT_SCHEMA_VERSION)
    await session.lock()
  })

  it('THE UNANSWERED BYTES: a version-4 date plan through the real hydrate path (unlock → draftFromScenario → scenarioFromDraft → save) writes the current version with NO left-over key — never a default reply (build 2’s R1, KTD6)', async () => {
    const db = await vaultHolding(frozen('scenario-v4-date.json'))
    const session = createSession(db)
    expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
    const model = session.currentModel()
    if (model === null || model.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('unlocked without a current model')
    const hydrated = draftFromScenario(model)
    if (!hydrated.ok) throw new Error(hydrated.detail)
    expect('workingYearLeftOver' in hydrated.draft, 'the hydrated draft holds no answer').toBe(false)
    // The new staleness predicate is false on that draft (plan U6). The re-entry gate's `leftOverStale` is this
    // core's non-null, read on the hydrated draft (`IntakeApp.tsx`), so an unanswered plan raises no left-over
    // line.
    expect(workingYearLeftOverMoved(hydrated.draft), 'an unanswered plan never reads "moved"').toBeNull()
    // The fixture was saved with its out-of-pocket medical blank, a fact the answer waits for since his sit-down's note 34, so
    // it draws no picture as it stands. The twins below answer it at $0, as `date` does.
    expect(missingRequiredFacts(hydrated.draft).map((m) => m.labelKey)).toEqual(['profileMedicalName'])
    const answered = { ...hydrated.draft, health: { ...hydrated.draft.health, oopMedicalAnnual: 0 } }
    expect(workingYearLeftOverMoved(answered), 'nor with its picture drawn').toBeNull()
    // Its positive twins. The fixture is `date`'s own plan (pay 150,000, a 20,000 deposit, W confirmed at
    // 84,000), so it prints `date`'s year-0 Left over, hand-derived in `workingYearCredit.test.ts`: 150,000 −
    // 11,475 − 17,540 − 20,000 − 84,000 = $16,985. The same draft given a "saved" answer at $16,000, a figure
    // it does not print, reads moved against that $16,985, so the null above comes from the absent answer,
    // never from a missing picture; given one at the $16,985 it prints, it reads not moved, so the moved fact
    // reads the figure, never the kind alone. And `datesavedmoved`, saved at $16,985 and since raised to
    // $165,000 pay, reads moved to its hand-derived $27,537 (`devSeeds.ts`).
    expect(
      workingYearLeftOverMoved({ ...answered, workingYearLeftOver: { kind: 'saved', quotedReal: 16_000 } }),
    ).toEqual({ stored: 16_000, live: 16_985, typedBelow: null })
    expect(
      workingYearLeftOverMoved({ ...answered, workingYearLeftOver: { kind: 'saved', quotedReal: 16_985 } }),
      'saved at the printed figure: not moved',
    ).toBeNull()
    expect(workingYearLeftOverMoved(DEV_SEEDS.datesavedmoved)).toEqual({ stored: 16_985, live: 27_537, typedBelow: null })
    const minted = scenarioFromDraft(hydrated.draft)
    if (!minted.ready) throw new Error(minted.detail)
    expect((await session.save(minted.scenario)).ok).toBe(true)
    const raw = await diskPlaintext(db, PASSPHRASE)
    // The typed literal, read raw (insight 151): the bytes a version-46 build writes (45 until the schema-v46 bump).
    expect(raw.schemaVersion).toBe(46)
    expect(raw.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect('workingYearLeftOver' in raw, 'an unanswered plan is written with no answer key').toBe(false)
    await session.lock()
  })

  // Two saved-shape steps that landed together: each field must come back beside the others, and only the cut reaches a run.
  it('a plan with a Social Security cut, notes, heirs, a home’s worth, past months and a deleted account saves, reloads and opens as typed, twice', async () => {
    const typed = {
      ...DEV_SEEDS.retired,
      socialSecurityCutPct: 20,
      planNotes: 'Pay stub of March.\n\n  The bonus is left out.',
      homeKept: { worthReal: 0, asOf: 20_800 },
      heirs: [{ id: 'heir-1', name: 'Riley', sharePercent: 60 }, { id: 'heir-2', sharePercent: 40 }],
      pastSpending: { categories: [{ n: 1, name: 'Lawn care' }], months: [{ month: '2026-11', finished: true, spent: [[1, 90]] }] },
      deletedAccounts: [{ name: 'Old job', kind: '401k', deletedOn: 20_800, balances: [{ asOf: 20_445, valueToday: 88_000 }] }],
    } as const
    const reopened = async (db: VaultDb) => {
      const session = createSession(db)
      expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
      const model = session.currentModel()
      if (model === null || model.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('unlocked without a current model')
      const opened = draftFromScenario(model)
      if (!opened.ok) throw new Error(opened.detail)
      return { session, draft: opened.draft }
    }
    const { socialSecurityCutPct, planNotes, deletedAccounts, pastSpending } = typed
    const first = scenarioFromDraft(typed)
    if (!first.ready) throw new Error(first.detail)
    const db = await vaultHolding(first.scenario)
    const { session, draft } = await reopened(db)
    expect(draft).toMatchObject({ socialSecurityCutPct, planNotes, deletedAccounts, pastSpending })
    expect(draft.people.map((p) => p.pia), 'the benefits stay as entered').toEqual(typed.people.map((p) => p.pia))
    const { planNotes: _n, deletedAccounts: _d, pastSpending: _p, ...cutOnly } = draft
    const { socialSecurityCutPct: _c, ...uncut } = draft
    expect(buildSpineParams(draft)).toEqual(buildSpineParams(cutOnly))
    expect(buildSpineParams(draft)).not.toEqual(buildSpineParams(uncut))
    const second = scenarioFromDraft({ ...draft, planNotes: 'New words.' })
    if (!second.ready) throw new Error(second.detail)
    expect((await session.save(second.scenario)).ok).toBe(true)
    await session.lock()
    const again = await reopened(db)
    expect(again.draft).toEqual({ ...draft, planNotes: 'New words.' })
    await again.session.lock()
  })

  // The workbench plan's U9: the schema-v6 bump's own bytes. The version-5 plan is MADE UP (a dev seed's save with its
  // ids stripped, written at label 5 — firstSave encodes it as given), never a real plan.
  it('THE VERSION-6 BYTES: a version-5 plan through the real path (unlock → draftFromScenario → scenarioFromDraft → save), read raw, holds the current label (18 since the schema-v18 bump; 6 at that bump), an id on every account and budget line, a day on every balance, and NO other new key', async () => {
    const seeded = scenarioFromDraft(DEV_SEEDS.budget)
    if (!seeded.ready) throw new Error(seeded.detail)
    const v5 = {
      ...seeded.scenario,
      schemaVersion: 5,
      enteredAccounts: seeded.scenario.enteredAccounts.map(({ id: _id, ...a }) => a),
      budget: seeded.scenario.budget!.map(({ id: _id, ...l }) => l),
    } as unknown as AnyScenario
    const db = await vaultHolding(v5)
    expect(await diskLabel(db, PASSPHRASE), 'the vault really holds a version-5 plan').toBe(5)
    const session = createSession(db)
    expect((await session.unlock(PASSPHRASE)).ok).toBe(true)
    const model = session.currentModel()
    if (model === null || model.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('unlocked without a current model')
    const hydrated = draftFromScenario(model)
    if (!hydrated.ok) throw new Error(hydrated.detail)
    const minted = scenarioFromDraft(hydrated.draft)
    if (!minted.ready) throw new Error(minted.detail)
    expect((await session.save(minted.scenario)).ok).toBe(true)
    const raw = await diskPlaintext(db, PASSPHRASE)
    const before = v5 as unknown as Record<string, unknown>
    // The typed literal, read raw (insight 151).
    expect(raw.schemaVersion).toBe(46)
    // An id on every account and line, and on every account the day its balance was entered (schema version 29, the open's
    // fill from the plan's own `savedAt`) — and each entry is otherwise the version-5 entry, key for key.
    const rawAccounts = raw.enteredAccounts as Record<string, unknown>[]
    const rawLines = raw.budget as Record<string, unknown>[]
    const oldAccounts = before.enteredAccounts as Record<string, unknown>[]
    const oldLines = before.budget as Record<string, unknown>[]
    expect(rawAccounts.length, '[non-vacuity] accounts').toBeGreaterThan(1)
    expect(rawLines.length, '[non-vacuity] budget lines').toBeGreaterThan(1)
    for (const [entries, olds, added] of [[rawAccounts, oldAccounts, ['id', 'balanceAsOf']], [rawLines, oldLines, ['id']]] as const) {
      entries.forEach((e, i) => {
        expect(typeof e.id === 'string' && e.id.length > 0, `entry ${i} carries an id`).toBe(true)
        expect(Object.keys(e).sort()).toEqual([...Object.keys(olds[i]!), ...added].sort())
      })
    }
    expect(rawAccounts.map((a) => a.balanceAsOf), 'the day is the old plan’s own save day').toEqual(rawAccounts.map(() => before.savedAt))
    // No other new key: the top-level keys are the version-5 plan's own (the stamps re-mint in place, never a new key).
    expect(Object.keys(raw).sort()).toEqual(Object.keys(before).sort())
    expect('keptWhatIfs' in raw, 'the open writes no kept what-ifs').toBe(false)
    await session.lock()
  })
})
