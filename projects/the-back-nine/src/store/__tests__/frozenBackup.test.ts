/**
 * A backup file made by a real build of the app, frozen, and opened by today's code.
 *
 * Every other test here encrypts a plan with today's code and opens it with today's code, so a change to the wrap, the
 * key derivation or the file's envelope would still pass its own round trip while a file written last month stopped
 * opening. A backup file and its recovery word are the only way back to a real plan after a lost device, so this file
 * is the witness: it was written by the built app itself, through its own Save screens, and it never changes.
 *
 * `fixtures/backup-v23.json` was downloaded from the Save drawer of the build at the commit that added this test
 * (`e2e/vault-screens.spec.ts`, run with `MINT_BACKUP=<path>`), saved shape 23, with made-up figures: the plan
 * `e2e/intakeDrive.ts` types. NEVER regenerate it to make this test pass. A later shape gets a file of its own beside
 * it, minted by that shape's build, and this one stays.
 */
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { checkPassphraseFloor, type FloorCheckedPassphrase } from '../../crypto/kdf'
import { loadVault, openVaultDb } from '../db'
import { restoreVault } from '../backup'
import { createSession, type VaultSession } from '../session'

const FILE = readFileSync(join(import.meta.dirname, 'fixtures', 'backup-v23.json'), 'utf8')
/** The recovery word the walk typed at the Save that made the file (`e2e/vault-screens.spec.ts`). */
const RECOVERY_WORD = 'lattice harbor cinder vellum 48 thicket'
const NEW_PASSPHRASE = 'ember walnut fjord canopy 64 trellis'

async function floorPass(passphrase: string): Promise<FloorCheckedPassphrase> {
  const result = await checkPassphraseFloor(passphrase)
  if (!result.ok) throw new Error('test passphrase unexpectedly below floor')
  return result.passphrase
}

const open: VaultSession[] = []
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})
afterEach(async () => {
  await Promise.all(open.splice(0).map((s) => s.lock()))
})

describe('a backup file written by the built app at saved shape 23', () => {
  it('restores with its recovery word and opens as the plan that was saved', async () => {
    const db = await openVaultDb()
    expect(await restoreVault(db, FILE, RECOVERY_WORD, await floorPass(NEW_PASSPHRASE))).toEqual({ ok: true })

    const session = createSession(db)
    open.push(session)
    expect((await session.unlock(NEW_PASSPHRASE)).ok).toBe(true)
    // The plan the walk typed: Pat, born 1961, and Sam, born 1963.
    const model = session.currentModel()
    expect((model as unknown as { readonly people: ReadonlyArray<{ readonly birthYear: number }> }).people.map((p) => p.birthYear)).toEqual([1961, 1963])
    const saved = JSON.stringify(model)
    for (const name of ['"Pat"', '"Sam"']) expect(saved).toContain(name)
  })

  it('PLANTED-FAIL: the wrong recovery word opens nothing and writes nothing', async () => {
    const db = await openVaultDb()
    const refused = await restoreVault(db, FILE, 'not the recovery word at all', await floorPass(NEW_PASSPHRASE))
    expect(refused).toEqual({ ok: false, reason: 'wrong-recovery-passphrase' })
    expect(await loadVault(db)).toEqual({ kind: 'no-vault' })
  })
})
