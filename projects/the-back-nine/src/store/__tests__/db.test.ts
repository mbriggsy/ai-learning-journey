/**
 * db.ts — the vault's IndexedDB battery (fake-indexeddb here; the REAL-browser
 * IndexedDB proof rides the U4 Playwright e2e — a shim green is a map, not Earth).
 *
 * The trust-load-bearing assertions:
 *  - every multi-record mutation is ONE transaction (counted at the native
 *    IDBDatabase.prototype seam — not assumed from the API shape);
 *  - a torn/aborted transaction leaves the PRIOR vault intact (platform rollback,
 *    proven against the same DB the production code writes);
 *  - quota failure reports failure with the prior vault intact — never a false "saved";
 *  - the no-key-leak gate (burned/063): every stored record carries EXACTLY the
 *    single-sourced field sets, and no planted raw secret (passphrase utf8 bytes,
 *    recovery entropy, model plaintext) appears anywhere in the stored bytes.
 */
import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BACKUP_NOTE_KEY,
  MODEL_RECORD_FIELDS,
  VAULT_KEYS,
  VAULT_STORE_NAME,
  WRAP_RECORD_FIELDS,
  type ModelRecord,
  type WrapRecord,
} from '@shared/model'
import {
  clearVault,
  loadVault,
  markBackupMade,
  openVaultDb,
  readBackupNote,
  readStoredModel,
  replacePassphraseWrap,
  rewriteModel,
  setRecoveryWrap,
  writeVault,
  type KnownWraps,
  type VaultDb,
} from '../db'

const bytes = (...vals: number[]): Uint8Array<ArrayBuffer> => new Uint8Array(vals)

function fixtureVault(): { model: ModelRecord; passphraseWrap: WrapRecord; recoveryWrap: WrapRecord } {
  return {
    model: { iv: bytes(1, 2, 3), ciphertext: bytes(10, 11, 12, 13) },
    passphraseWrap: { salt: bytes(21, 22), iv: bytes(23, 24), wrappedDataKey: bytes(25, 26, 27) },
    recoveryWrap: { salt: bytes(31, 32), iv: bytes(33, 34), wrappedDataKey: bytes(35, 36, 37) },
  }
}

beforeEach(() => {
  // A fresh factory per test — full isolation without cross-test deleteDB choreography.
  globalThis.indexedDB = new IDBFactory()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('loadVault classification', () => {
  it('an empty store → the clean no-vault state (first-run AND post-eviction; never a throw)', async () => {
    const db = await openVaultDb()
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })
  })

  it('a full write → vault with all three records byte-intact', async () => {
    const db = await openVaultDb()
    const v = fixtureVault()
    expect((await writeVault(db, v)).ok).toBe(true)
    const loaded = await loadVault(db)
    expect(loaded.kind).toBe('vault')
    if (loaded.kind === 'vault') {
      expect(loaded.model).toEqual(v.model)
      expect(loaded.passphraseWrap).toEqual(v.passphraseWrap)
      expect(loaded.recoveryWrap).toEqual(v.recoveryWrap)
    }
  })

  it('a PARTIAL record set → damaged (the restore pointer), never no-vault and never a half-vault', async () => {
    const db = await openVaultDb()
    const v = fixtureVault()
    // Plant a torn vault directly (bypassing the API on purpose — this models on-disk damage).
    const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
    await tx.objectStore(VAULT_STORE_NAME).put(v.model, 'model')
    await tx.done
    const loaded = await loadVault(db)
    expect(loaded.kind).toBe('damaged')
  })

  it('a shape-invalid record → damaged (a record with a missing field is corruption, not data)', async () => {
    const db = await openVaultDb()
    const v = fixtureVault()
    await writeVault(db, v)
    const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
    await tx.objectStore(VAULT_STORE_NAME).put({ salt: bytes(1), iv: bytes(2) }, 'recoveryWrap')
    await tx.done
    const loaded = await loadVault(db)
    expect(loaded.kind).toBe('damaged')
  })
})

describe('loadVault over a damaged store hands over the records that ARE whole, and only those', () => {
  const MALFORMED_WRAP = { salt: bytes(1), iv: bytes(2) }
  it.each([
    { what: 'a wrap missing', key: 'passphraseWrap', put: undefined },
    { what: 'the other wrap missing', key: 'recoveryWrap', put: undefined },
    { what: 'a wrap malformed', key: 'passphraseWrap', put: MALFORMED_WRAP },
    { what: 'the other wrap malformed', key: 'recoveryWrap', put: MALFORMED_WRAP },
    { what: 'the model missing', key: 'model', put: undefined },
    { what: 'the model malformed', key: 'model', put: { iv: bytes(1) } },
    { what: 'a model with a field this build does not know', key: 'model', put: { ...fixtureVault().model, extra: bytes(1) } },
  ] as const)('$what', async ({ key, put }) => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    if (put === undefined) await db.delete(VAULT_STORE_NAME, key)
    else await db.put(VAULT_STORE_NAME, put, key)
    const { [key]: _bad, ...whole } = fixtureVault()
    // Exact: the bad record's own key is absent, never present and undefined.
    expect(await loadVault(db)).toStrictEqual({ kind: 'damaged', detail: expect.any(String), ...whole })
  })

  it('two bad records leave the third: a wrap missing beside a malformed model', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    await db.delete(VAULT_STORE_NAME, 'recoveryWrap')
    await db.put(VAULT_STORE_NAME, { iv: bytes(1) }, 'model')
    expect(await loadVault(db)).toStrictEqual({ kind: 'damaged', detail: expect.any(String), passphraseWrap: fixtureVault().passphraseWrap })
  })
})

describe('atomicity', () => {
  it('writeVault commits all three records in EXACTLY ONE transaction (counted at the native seam)', async () => {
    const db = await openVaultDb()
    const spy = vi.spyOn(IDBDatabase.prototype, 'transaction')
    await writeVault(db, fixtureVault())
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('an aborted multi-write rolls back COMPLETELY — the prior vault stays intact', async () => {
    const db = await openVaultDb()
    const original = fixtureVault()
    await writeVault(db, original)

    // A torn replacement: write a new model + new passphraseWrap, then abort.
    const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
    const store = tx.objectStore(VAULT_STORE_NAME)
    void store.put({ iv: bytes(9), ciphertext: bytes(9, 9) }, 'model').catch(() => undefined)
    void store
      .put({ salt: bytes(9), iv: bytes(9), wrappedDataKey: bytes(9) }, 'passphraseWrap')
      .catch(() => undefined)
    tx.abort()
    await tx.done.catch(() => undefined)

    const loaded = await loadVault(db)
    expect(loaded.kind).toBe('vault')
    if (loaded.kind === 'vault') {
      expect(loaded.model).toEqual(original.model)
      expect(loaded.passphraseWrap).toEqual(original.passphraseWrap)
    }
  })

  it('an interrupted FIRST save leaves NO partial vault', async () => {
    const db = await openVaultDb()
    const v = fixtureVault()
    const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
    const store = tx.objectStore(VAULT_STORE_NAME)
    void store.put(v.model, 'model').catch(() => undefined)
    void store.put(v.passphraseWrap, 'passphraseWrap').catch(() => undefined)
    tx.abort() // dies before the recoveryWrap lands
    await tx.done.catch(() => undefined)
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })
  })

  it('a quota failure mid-write reports failure, and the PRIOR vault is untouched (never a false saved)', async () => {
    const db = await openVaultDb()
    const original = fixtureVault()
    await writeVault(db, original)

    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('quota exceeded', 'QuotaExceededError')
    })
    const replacement = {
      model: { iv: bytes(9), ciphertext: bytes(9) },
      passphraseWrap: { salt: bytes(9), iv: bytes(9), wrappedDataKey: bytes(9) },
      recoveryWrap: { salt: bytes(9), iv: bytes(9), wrappedDataKey: bytes(9) },
    }
    const result = await writeVault(db, replacement)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('quota')
    vi.restoreAllMocks()

    const loaded = await loadVault(db)
    expect(loaded.kind).toBe('vault')
    if (loaded.kind === 'vault') expect(loaded.model).toEqual(original.model)
  })
})

describe('writeVault is TOTAL (clears stale strays in the same transaction)', () => {
  it('a stray record beyond the three defined keys does not survive a full-vault write', async () => {
    const db = await openVaultDb()
    const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
    void tx.objectStore(VAULT_STORE_NAME).put({ junk: bytes(1) }, 'strayKey').catch(() => undefined)
    await tx.done

    await writeVault(db, fixtureVault())
    const keys = await db.getAllKeys(VAULT_STORE_NAME)
    expect([...keys].sort()).toEqual(['model', 'passphraseWrap', 'recoveryWrap'])
  })
})

describe('rewriteModel (the model-only re-encrypt entry point — the P3/P4 vault-upgrade primitive)', () => {
  it('replaces ONLY the model record; both wraps stay byte-identical', async () => {
    const db = await openVaultDb()
    const v = fixtureVault()
    await writeVault(db, v)
    const newModel: ModelRecord = { iv: bytes(40, 41, 42), ciphertext: bytes(50, 51) }
    expect((await rewriteModel(db, newModel, v)).ok).toBe(true)
    const loaded = await loadVault(db)
    expect(loaded.kind).toBe('vault')
    if (loaded.kind === 'vault') {
      expect(loaded.model).toEqual(newModel)
      expect(loaded.passphraseWrap).toEqual(v.passphraseWrap)
      expect(loaded.recoveryWrap).toEqual(v.recoveryWrap)
    }
  })

  it('refuses to write into a vault that does not exist (a model without wraps is a stranded vault): the plan was deleted under this tab', async () => {
    const db = await openVaultDb()
    const result = await rewriteModel(db, { iv: bytes(1), ciphertext: bytes(2) }, fixtureVault())
    expect(result).toEqual({ ok: false, reason: 'plan-changed' })
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })
  })
})

describe('replacePassphraseWrap (the passphrase-change record op)', () => {
  it('swaps the passphrase wrap; model + recoveryWrap untouched', async () => {
    const db = await openVaultDb()
    const v = fixtureVault()
    await writeVault(db, v)
    const newWrap: WrapRecord = { salt: bytes(61), iv: bytes(62), wrappedDataKey: bytes(63, 64) }
    expect((await replacePassphraseWrap(db, newWrap, v)).ok).toBe(true)
    const loaded = await loadVault(db)
    expect(loaded.kind).toBe('vault')
    if (loaded.kind === 'vault') {
      expect(loaded.passphraseWrap).toEqual(newWrap)
      expect(loaded.model).toEqual(v.model)
      expect(loaded.recoveryWrap).toEqual(v.recoveryWrap)
    }
  })

  it('refuses against a missing vault (nothing to re-key)', async () => {
    const db = await openVaultDb()
    const result = await replacePassphraseWrap(db, { salt: bytes(1), iv: bytes(2), wrappedDataKey: bytes(3) }, fixtureVault())
    expect(result).toEqual({ ok: false, reason: 'plan-changed' })
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })
  })
})

describe('both in-place writers judge the stored wraps inside their own transaction', () => {
  const NEW_MODEL: ModelRecord = { iv: bytes(40), ciphertext: bytes(41, 42) }
  const NEW_WRAP: WrapRecord = { salt: bytes(61), iv: bytes(62), wrappedDataKey: bytes(63, 64) }
  const WRITERS = [
    { writer: 'rewriteModel', write: (db: VaultDb, known: KnownWraps = fixtureVault()) => rewriteModel(db, NEW_MODEL, known), landed: { model: NEW_MODEL }, beside: 'passphraseWrap' },
    { writer: 'replacePassphraseWrap', write: (db: VaultDb, known: KnownWraps = fixtureVault()) => replacePassphraseWrap(db, NEW_WRAP, known), landed: { passphraseWrap: NEW_WRAP }, beside: 'model' },
  ] as const

  /** The fixture vault with the given records put over it (`undefined` deletes one). */
  async function stored(over: Record<string, unknown>): Promise<VaultDb> {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    for (const [key, value] of Object.entries(over)) {
      if (value === undefined) await db.delete(VAULT_STORE_NAME, key)
      else await db.put(VAULT_STORE_NAME, value, key)
    }
    return db
  }
  async function rawStore(db: VaultDb): Promise<Record<string, unknown>> {
    const keys = await db.getAllKeys(VAULT_STORE_NAME)
    const values: unknown[] = await db.getAll(VAULT_STORE_NAME)
    return Object.fromEntries(keys.map((k, i) => [String(k), values[i]]))
  }

  const good = fixtureVault().recoveryWrap
  const OTHER_WRAP: WrapRecord = { salt: bytes(71, 72), iv: bytes(73, 74), wrappedDataKey: bytes(75, 76, 77) }
  const RECOVERY_WRAPS = [
    { what: 'another salt', recoveryWrap: { ...good, salt: bytes(31, 99) } },
    { what: 'another iv', recoveryWrap: { ...good, iv: bytes(33, 99) } },
    { what: 'another wrapped key', recoveryWrap: { ...good, wrappedDataKey: bytes(35, 36, 99) } },
    { what: 'a missing field', recoveryWrap: { salt: good.salt, iv: good.iv } },
    { what: 'no record at all', recoveryWrap: undefined },
  ]

  describe.each(WRITERS)('$writer', ({ write, landed, beside }) => {
    it.each(RECOVERY_WRAPS)('a stored recovery wrap with $what beside the caller’s own passphrase wrap is rot: the good one goes back, byte for byte, and the write lands', async ({ recoveryWrap }) => {
      const db = await stored({ recoveryWrap })
      expect(await write(db)).toMatchObject({ ok: true })
      expect(await rawStore(db)).toEqual({ ...fixtureVault(), ...landed })
    })

    it.each(RECOVERY_WRAPS)('PLANTED-FAIL: a stored recovery wrap with $what beside ANOTHER passphrase wrap is another plan: refused, and nothing is written', async ({ recoveryWrap }) => {
      const db = await stored({ recoveryWrap, passphraseWrap: OTHER_WRAP })
      const before = await rawStore(db)
      expect(await write(db)).toEqual({ ok: false, reason: 'plan-changed' })
      expect(await rawStore(db)).toEqual(before)
    })

    it('the caller’s own recovery wrap beside another passphrase wrap goes on (a restore of the plan’s own backup)', async () => {
      const db = await stored({ passphraseWrap: OTHER_WRAP })
      expect(await write(db)).toMatchObject({ ok: true })
      expect(await rawStore(db)).toEqual({ ...fixtureVault(), passphraseWrap: OTHER_WRAP, ...landed })
    })

    it('the record it would leave in place is gone → no-vault, as ever: nothing is written', async () => {
      const db = await stored({ [beside]: undefined })
      const before = await rawStore(db)
      expect(await write(db)).toEqual({ ok: false, reason: 'no-vault' })
      expect(await rawStore(db)).toEqual(before)
    })

    // `put` takes `unknown`, so only the judge stands between a null and the store. Exactly `plan-changed`: a
    // `write-failed` here would be a throw on the null.
    it.each([
      { what: 'whole', over: {} },
      { what: 'missing', over: { recoveryWrap: undefined } },
      { what: 'malformed', over: { recoveryWrap: { salt: bytes(1) } } },
    ])('PLANTED-FAIL: a caller with no recovery wrap of its own is refused, the stored one $what: a null is never written', async ({ over }) => {
      const db = await stored(over)
      const before = await rawStore(db)
      expect(await write(db, { ...fixtureVault(), recoveryWrap: null })).toEqual({ ok: false, reason: 'plan-changed' })
      expect(await rawStore(db)).toEqual(before)
    })

    it.each(RECOVERY_WRAPS)('PLANTED-FAIL: a caller with no passphrase wrap of its own never heals a recovery wrap with $what', async ({ recoveryWrap }) => {
      const db = await stored({ recoveryWrap })
      const before = await rawStore(db)
      expect(await write(db, { ...fixtureVault(), passphraseWrap: null })).toEqual({ ok: false, reason: 'plan-changed' })
      expect(await rawStore(db)).toEqual(before)
    })
  })

  it.each([
    { what: 'missing', passphraseWrap: undefined },
    { what: 'malformed', passphraseWrap: { salt: bytes(1) } },
  ])('a new passphrase wrap lands where the stored one is $what, for a caller that never had it', async ({ passphraseWrap }) => {
    const db = await stored({ passphraseWrap })
    expect(await replacePassphraseWrap(db, NEW_WRAP, { ...fixtureVault(), passphraseWrap: null })).toMatchObject({ ok: true })
    expect(await rawStore(db)).toEqual({ ...fixtureVault(), passphraseWrap: NEW_WRAP })
  })

  describe('setRecoveryWrap — a new recovery wrap only where the stored one was lost', () => {
    const NEXT = { recoveryWrap: OTHER_WRAP, passphraseWrap: NEW_WRAP }
    const set = (db: VaultDb) => setRecoveryWrap(db, NEXT, fixtureVault())

    it.each([
      { what: 'the recovery wrap missing', over: { recoveryWrap: undefined } },
      { what: 'the recovery wrap malformed', over: { recoveryWrap: { salt: bytes(1) } } },
      { what: 'the passphrase wrap missing too', over: { recoveryWrap: undefined, passphraseWrap: undefined } },
      { what: 'the passphrase wrap malformed too', over: { recoveryWrap: undefined, passphraseWrap: { salt: bytes(1) } } },
    ])('$what: both wraps land beside the untouched model, and the backup note goes', async ({ over }) => {
      const db = await stored({ backupNote: { exportedCount: 2 }, ...over })
      expect(await readBackupNote(db), '[non-vacuity] a backup was on record').toBe(2)
      expect(await set(db)).toMatchObject({ ok: true })
      expect(await rawStore(db)).toEqual({ model: fixtureVault().model, ...NEXT })
      expect(await readBackupNote(db)).toBe(0)
    })

    it.each([
      { what: 'another model', over: { recoveryWrap: undefined, model: NEW_MODEL } },
      { what: 'a malformed model', over: { recoveryWrap: undefined, model: { iv: bytes(1) } } },
      { what: 'no model', over: { recoveryWrap: undefined, model: undefined } },
      { what: 'another WHOLE passphrase wrap', over: { recoveryWrap: undefined, passphraseWrap: OTHER_WRAP } },
      { what: 'a whole recovery wrap', over: {} },
      { what: 'nothing at all', over: { recoveryWrap: undefined, passphraseWrap: undefined, model: undefined } },
    ])('PLANTED-FAIL: $what stored → `plan-changed`, and nothing is written', async ({ over }) => {
      const db = await stored({ backupNote: { exportedCount: 2 }, ...over })
      const before = await rawStore(db)
      expect(await set(db)).toEqual({ ok: false, reason: 'plan-changed' })
      expect(await rawStore(db)).toEqual(before)
    })
  })
})

describe('readStoredModel (the model alone, whatever the wraps are)', () => {
  it('gives the stored model of a damaged vault, and null for a missing or malformed one', async () => {
    const db = await openVaultDb()
    expect(await readStoredModel(db)).toBeNull()
    await writeVault(db, fixtureVault())
    await db.delete(VAULT_STORE_NAME, 'passphraseWrap')
    expect((await loadVault(db)).kind).toBe('damaged')
    expect(await readStoredModel(db)).toEqual(fixtureVault().model)
    await db.put(VAULT_STORE_NAME, { iv: bytes(1) }, 'model')
    expect(await readStoredModel(db)).toBeNull()
  })
})

describe('the backup-made sentinel (U8-tail — a plaintext sibling note, OUTSIDE VAULT_KEYS)', () => {
  it('mark → read roundtrip: absent reads 0, first mark → 1, a second mark → 2 (monotone)', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    expect(await readBackupNote(db)).toBe(0) // absent by construction — no note is written by writeVault
    expect((await markBackupMade(db)).ok).toBe(true)
    expect(await readBackupNote(db)).toBe(1)
    expect((await markBackupMade(db)).ok).toBe(true)
    expect(await readBackupNote(db)).toBe(2)
  })

  it('a MALFORMED note reads 0 (a torn count / wrong shape re-offers, never a false "backup exists")', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    // A structured-clone-torn count (null) and a wrong-shape blob are BOTH malformed → 0 (the safe
    // direction: readBackupNote > 0 gates the door, so 0 means "re-offer", never "claim one exists").
    for (const planted of [{ exportedCount: null }, { exportedCount: Number.NaN }, { nope: 1 }]) {
      const tx = db.transaction(VAULT_STORE_NAME, 'readwrite')
      void tx.objectStore(VAULT_STORE_NAME).put(planted, BACKUP_NOTE_KEY).catch(() => undefined)
      await tx.done
      expect(await readBackupNote(db)).toBe(0)
    }
  })

  it('markBackupMade REFUSES no-vault (a note without a vault is meaningless) and writes nothing', async () => {
    const db = await openVaultDb()
    expect(await markBackupMade(db)).toEqual({ ok: false, reason: 'no-vault' })
    expect(await readBackupNote(db)).toBe(0) // the refusal aborts its own transaction — nothing landed
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })
  })

  it('PLANTED-FAIL: beside a recovery wrap that is not the caller’s, markBackupMade writes nothing: that word does not open the file', async () => {
    const db = await openVaultDb()
    const { passphraseWrap, recoveryWrap } = fixtureVault()
    await writeVault(db, fixtureVault())
    const slept: KnownWraps = { passphraseWrap, recoveryWrap: { ...recoveryWrap, iv: bytes(99, 98) } }
    expect(await markBackupMade(db, slept)).toEqual({ ok: false, reason: 'plan-changed' })
    expect(await readBackupNote(db)).toBe(0)
    expect((await markBackupMade(db, { passphraseWrap, recoveryWrap })).ok, '[non-vacuity] its own wrap').toBe(true)
    expect(await readBackupNote(db)).toBe(1)
  })

  it('the note lives OUTSIDE VAULT_KEYS — a fourth stored key that never flips loadVault off "vault"', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    await markBackupMade(db)
    const keys = await db.getAllKeys(VAULT_STORE_NAME)
    expect([...keys].sort()).toEqual(['backupNote', 'model', 'passphraseWrap', 'recoveryWrap'])
    expect((await loadVault(db)).kind).toBe('vault') // the note is not one of loadVault's three records
  })

  it('writeVault CLEARS the note in the same transaction — a re-minted/restored vault starts note-less', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    await markBackupMade(db)
    expect(await readBackupNote(db)).toBe(1)
    await writeVault(db, fixtureVault()) // the first-save/restore full write clears the store first
    expect(await readBackupNote(db)).toBe(0)
    const keys = await db.getAllKeys(VAULT_STORE_NAME)
    expect([...keys].sort()).toEqual(['model', 'passphraseWrap', 'recoveryWrap']) // the keys==VAULT_KEYS invariant holds
  })

  it('clearVault CLEARS the note too (the wipe path leaves nothing behind)', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    await markBackupMade(db)
    expect(await readBackupNote(db)).toBe(1)
    await clearVault(db)
    expect(await readBackupNote(db)).toBe(0)
  })

  it('a clearVault that fails rejects once, and the store keeps every record', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    const clear = IDBObjectStore.prototype.clear
    vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementation(function (this: IDBObjectStore) {
      const request = clear.call(this)
      this.transaction.abort() // the request fails with the transaction, as it does on a failing disk
      return request
    })
    await expect(clearVault(db)).rejects.toThrow()
    vi.restoreAllMocks()
    expect(await loadVault(db)).toEqual({ kind: 'vault', ...fixtureVault() })
  })

  // The insight-058 audit's OTHER half: the two identity writers that deliberately KEEP the note.
  // Pinning the keeps (not just the clears) guards the honesty reasoning against a future
  // "make every write clear the note" refactor that would falsely re-nag.
  it('replacePassphraseWrap KEEPS the note — the recoveryWrap-based backup file still restores, so it stays honest', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    await markBackupMade(db)
    expect((await replacePassphraseWrap(db, fixtureVault().passphraseWrap, fixtureVault())).ok).toBe(true)
    expect(await readBackupNote(db)).toBe(1)
  })

  it('rewriteModel KEEPS the note — the older-model file is still an off-device artifact (presence-only; staleness is U13)', async () => {
    const db = await openVaultDb()
    await writeVault(db, fixtureVault())
    await markBackupMade(db)
    expect((await rewriteModel(db, fixtureVault().model, fixtureVault())).ok).toBe(true)
    expect(await readBackupNote(db)).toBe(1)
  })
})

describe('the no-key-leak gate (burned/063 — single-sourced shapes, planted secrets)', () => {
  it('the store holds EXACTLY the three defined keys with EXACTLY the defined field sets, and no planted secret byte-pattern appears anywhere', async () => {
    // Build a REAL vault through the real crypto layer so the test plants true secrets.
    const { derivePassphraseKey } = await import('../../crypto/kdf')
    const { mintWrappedDataKey, encrypt } = await import('../../crypto/cipher')

    const passphrase = 'a genuinely load-bearing passphrase'
    const passphraseBytes = new TextEncoder().encode(passphrase)
    const recoveryPassphrase = 'a different recovery secret entirely'
    const recoveryBytes = new TextEncoder().encode(recoveryPassphrase)
    const modelPlaintext = new TextEncoder().encode('{"schemaVersion":1,"secret":"the plan"}')

    const passSalt = new Uint8Array(16).fill(1)
    const recSalt = new Uint8Array(16).fill(2)
    const passKey = await derivePassphraseKey(passphrase, passSalt)
    const recKey = await derivePassphraseKey(recoveryPassphrase, recSalt)
    const minted = await mintWrappedDataKey(passKey, recKey)
    const modelBox = await encrypt(minted.dataKey, modelPlaintext)

    const db = await openVaultDb()
    await writeVault(db, {
      model: { iv: modelBox.iv, ciphertext: modelBox.ciphertext },
      passphraseWrap: { salt: passSalt, iv: minted.passphraseWrap.iv, wrappedDataKey: minted.passphraseWrap.ciphertext },
      recoveryWrap: { salt: recSalt, iv: minted.recoveryWrap.iv, wrappedDataKey: minted.recoveryWrap.ciphertext },
    })

    // 1. Exactly the three defined keys — nothing extra can carry key material unnoticed.
    const tx = db.transaction(VAULT_STORE_NAME)
    const keys = await tx.objectStore(VAULT_STORE_NAME).getAllKeys()
    expect([...keys].sort()).toEqual([...VAULT_KEYS].sort())

    // 2. Exactly the single-sourced field sets — the shape the serializer writes IS the
    //    shape this gate asserts (adding a field fails here until the gate learns it).
    const records = new Map<string, Record<string, unknown>>()
    for (const key of VAULT_KEYS) {
      records.set(key, (await db.get(VAULT_STORE_NAME, key)) as Record<string, unknown>)
    }
    expect(Object.keys(records.get('model')!).sort()).toEqual([...MODEL_RECORD_FIELDS].sort())
    expect(Object.keys(records.get('passphraseWrap')!).sort()).toEqual([...WRAP_RECORD_FIELDS].sort())
    expect(Object.keys(records.get('recoveryWrap')!).sort()).toEqual([...WRAP_RECORD_FIELDS].sort())

    // 3. No planted secret appears in ANY stored byte field (subsequence scan).
    const contains = (haystack: Uint8Array, needle: Uint8Array): boolean => {
      outer: for (let i = 0; i + needle.length <= haystack.length; i++) {
        for (let j = 0; j < needle.length; j++) {
          if (haystack[i + j] !== needle[j]) continue outer
        }
        return true
      }
      return false
    }
    const allStoredBytes: Uint8Array[] = []
    for (const record of records.values()) {
      for (const value of Object.values(record)) {
        expect(value).toBeInstanceOf(Uint8Array)
        allStoredBytes.push(value as Uint8Array)
      }
    }
    for (const blob of allStoredBytes) {
      expect(contains(blob, passphraseBytes)).toBe(false)
      expect(contains(blob, recoveryBytes)).toBe(false)
      expect(contains(blob, modelPlaintext)).toBe(false)
    }
  })
})
