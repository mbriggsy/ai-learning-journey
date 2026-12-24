/**
 * The ONE vault session for the app (U8) — mirrors `appModel.ts`'s single module-level
 * instance so StrictMode's double-invoke and any number of importers share exactly one
 * `VaultSession` over exactly one open `VaultDb`. The DB is opened LAZILY on first use, so
 * the dev `?seed` / `?preview` paths (which never persist) pay nothing, and a fresh-visit
 * user with no vault opens the DB once for the startup probe.
 *
 * Everything here is dark backend plumbing the UI drives:
 *   - `probeVault()` — the startup has-vault check (App entry: vault → Unlock, else ColdStart).
 *   - `getVaultSession()` — `firstSave` (the ceremony) / `unlock` / `recoveryUnlock` /
 *     `setNewPassphrase` / `setNewRecoveryWord` (decrypt-on-return).
 *   - `exportVaultFile()` — the mandatory backup: the plan the session holds, as last saved (so it runs
 *     AFTER `firstSave`, per the as-built ordering reconciled in the U8 plan).
 */
import { openVaultDb, loadVault, type VaultDb, type VaultLoad } from '@store/db'
import { createSession, type VaultSession } from '@store/session'
import type { ExportResult } from '@store/backup'

let dbPromise: Promise<VaultDb> | undefined
let sessionPromise: Promise<VaultSession> | undefined

/** The one open vault DB (memoized — opened at most once per realm). A failed open is forgotten, so the next use tries
 *  again: kept, it failed every later write of the page's life. */
export function getVaultDb(): Promise<VaultDb> {
  const forget = (): void => {
    dbPromise = undefined
  }
  return (dbPromise ??= openVaultDb(forget).catch((e: unknown) => {
    forget()
    throw e
  }))
}

/** The one vault session (memoized over the one DB). */
export function getVaultSession(): Promise<VaultSession> {
  return (sessionPromise ??= getVaultDb()
    .then(createSession)
    .catch((e: unknown) => {
      sessionPromise = undefined
      throw e
    }))
}

/** The startup has-vault check: `no-vault` (fresh or evicted) → ColdStart; `vault` →
 *  the Unlock screen; `damaged` → the card of the one credential that is left, or the restore-from-backup path. */
export async function probeVault(): Promise<VaultLoad> {
  return loadVault(await getVaultDb())
}

/** Produce the encrypted backup file (a string) of the plan the session holds. It takes the CURRENT connection: the
 *  session keeps the one it was made with, which the browser may since have closed. Where none can be opened, the session
 *  still makes the file from what it holds: this tab may be the last place that plan is. */
export async function exportVaultFile(): Promise<ExportResult> {
  const session = await getVaultSession()
  return session.exportBackup(await getVaultDb().catch(() => undefined))
}

/** Fire-and-forget: record that a backup file was saved from this device (the re-offer sentinel).
 *  Advisory metadata — the underlying session call swallows write failure, and this resolves without
 *  throwing even if opening the session rejects, so a caller can `void` it inside the ceremony. */
export async function recordBackupMade(): Promise<void> {
  await (await getVaultSession()).recordBackupMade()
}
