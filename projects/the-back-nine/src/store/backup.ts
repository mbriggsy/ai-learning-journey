/**
 * Export / restore (P1·U4) — ONE mechanism, the durability backstop.
 *
 * EXPORT = the encrypted vault as a JSON file: the model box + the recoveryWrap
 * (with its KDF salt), under an explicit format + formatVersion checked BEFORE any
 * decrypt. Deliberately NO passphraseWrap (src/shared/model.ts BackupFileV1 doc):
 * the spec'd restore path re-mints a fresh passphrase wrap, and a file that the old
 * passphrase could open would hole the negative-pairing guarantee for every export
 * sitting in cloud storage. The file is exactly as protected as the vault itself —
 * AES-GCM under DK, recoverable only with the recovery passphrase. Note the export's
 * at-rest strength is now that of a memorable user-chosen credential (the 2026-06-30
 * council rework), not the old 128-bit phrase — the ceremony discloses that downgrade.
 *
 * RESTORE = file + recovery passphrase → set NEW passphrase. Mirrors the in-place
 * recovery unlock's gate (the new passphraseWrap is minted as part of the SAME
 * atomic write that lands the vault — there is never a restored vault whose
 * passphrase wrap encodes anything but the fresh passphrase). Refuses over a
 * HEALTHY vault: silently overwriting live data is the one thing a durability
 * mechanism must never do.
 *
 * REPLACE, AFTER PROOF (2026-12-23). A stored plan whose three records are whole in
 * shape but whose model fails authentication reads as a `vault` here, so it was
 * refused like a healthy one. `replacing` is the one way past that refusal: the exact
 * model record the session proved unreadable (session.ts, a credential that OPENED the
 * wrap and a model that still failed authentication). It is honoured only while the
 * stored model's bytes still equal it, at both checks, so a healthy plan, or one
 * another tab has since repaired, can never be overwritten whatever a screen does.
 * There is no clear before the proof: the file and the word are proven first, and the
 * damaged plan goes only in the one write that puts the restored one in.
 *
 * A STORED PLAN THE FILE'S OWN KEY OPENS IS KEPT (2026-12-23). A store that reads as `damaged` may still hold a whole
 * model beside a lost wrap. One data key lives from the first Save on, so where the file's key opens that model, the
 * write puts it back under the new wraps instead of the file's own. B9 cannot tell which of the two is newer (a second
 * browser may hold later work), and keeping the stored one destroys nothing: the file still holds the other. A stored
 * model that opens and that this build cannot decode is whole too, so the restore writes nothing at all.
 *
 * The raw DK bytes never surface here: the new wrap is minted via
 * `rewrapDataKey(recoveryKey, fileWrap, newPassphraseKey)` (function-scoped bytes,
 * cipher.ts), and the model plaintext is decrypted only to VALIDATE it (codec)
 * before the encrypted records — unchanged — are written.
 */
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  type BackupFileV1,
  type ModelRecord,
  type WrapRecord,
} from '@shared/model'
import { decodeScenario } from '@shared/scenarioCodec'

import { CipherAuthError, decrypt, rewrapDataKey, unwrapDataKey } from '../crypto/cipher'
import { SALT_BYTES, deriveNewPassphraseKey, derivePassphraseKey, type FloorCheckedPassphrase } from '../crypto/kdf'
import {
  loadVault,
  readStoredModel,
  sameModel,
  serializeVaultWrite,
  writeVault,
  type VaultDb,
  type VaultLoad,
  type VaultRecords,
} from './db'

export type ExportResult =
  /** `asOpenedHere`: a view-only tab could not read the plan stored now, so the file holds the plan as that tab opened it,
   *  and the other tab may have saved since. Present ONLY then. */
  | { readonly ok: true; readonly file: string; readonly asOpenedHere?: true }
  | { readonly ok: false; readonly reason: 'no-vault' }
  | { readonly ok: false; readonly reason: 'damaged'; readonly detail: string }

export type RestoreResult =
  /** `kept`: the file's key also opened the plan stored here, and that plan is the one kept (the header). Present ONLY
   *  then. */
  | { readonly ok: true; readonly kept?: 'stored' }
  | {
      readonly ok: false
      /** `wrong-recovery-passphrase` is GCM-ambiguous BY NATURE: a bit-rotted recoveryWrap
       *  with the CORRECT credential is cryptographically indistinguishable from a wrong
       *  credential with an intact wrap. The P2 copy must hedge BOTH ways ("that recovery
       *  word doesn't match this backup — or the file is damaged; try another export").
       *  `recovery-equals-passphrase` MIRRORS firstSave (its `recovery-equals-passphrase` guard in session.ts): a new daily
       *  passphrase equal to the recovery credential would let the everyday passphrase open
       *  the cloud-resident backup (the file carries ONLY the recoveryWrap), collapsing the
       *  negative pairing — the exact collision firstSave hard-blocks.
       *  `open-in-another-tab` is returned by `session.restore`, never here: a replace was
       *  asked for while another tab holds the plan open, and that tab may hold its last
       *  good copy.
       *  `file-unopenable`: the file's model DECRYPTED whole and this build's decoder refused it, so it is not
       *  damaged and a later build may read it.
       *  `stored-plan-unopenable`: the same of the plan stored HERE, under the file's own key. Nothing was written. */
      readonly reason:
        | 'vault-exists'
        | 'open-in-another-tab'
        | 'file-damaged'
        | 'file-unopenable'
        | 'stored-plan-unopenable'
        | 'newer-format'
        | 'wrong-recovery-passphrase'
        | 'recovery-equals-passphrase'
        | 'quota'
    }
  /** The backup's MODEL was written by a newer app (schemaVersion above this build's
   *  ladder) — intact data, wrong app vintage. NEVER 'file-damaged' (telling a
   *  survivor their good backup is corrupt is the calm-but-wrong sin). Distinct from
   *  'newer-format' (the file ENVELOPE version). */
  | { readonly ok: false; readonly reason: 'newer-version'; readonly got: number }
  | { readonly ok: false; readonly reason: 'write-failed'; readonly detail: string }

const toB64 = (bytes: Uint8Array): string => {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

const fromB64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

/** The BackupFileV1 JSON string of a model record and the recovery wrap whose data key opens it. */
export function backupFileOf({ model, recoveryWrap }: Pick<VaultRecords, 'model' | 'recoveryWrap'>): string {
  const file: BackupFileV1 = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    model: { iv: toB64(model.iv), ciphertext: toB64(model.ciphertext) },
    recoveryWrap: {
      salt: toB64(recoveryWrap.salt),
      iv: toB64(recoveryWrap.iv),
      wrappedDataKey: toB64(recoveryWrap.wrappedDataKey),
    },
  }
  return JSON.stringify(file)
}

/** Serialize the STORED vault to a backup file (the caller owns the download). It checks shapes only: a session that
 *  holds the plan open answers through `session.exportBackup`, which never trusts the disk. */
export async function exportVault(db: VaultDb): Promise<ExportResult> {
  const vault = await loadVault(db)
  if (vault.kind === 'no-vault') return { ok: false, reason: 'no-vault' }
  if (vault.kind === 'damaged') return { ok: false, reason: 'damaged', detail: vault.detail }
  return { ok: true, file: backupFileOf(vault) }
}

/** Parse + format-gate the file BEFORE any cryptography. Returns null on damage. */
function parseBackupFile(text: string): BackupFileV1 | 'damaged' | 'newer-format' {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return 'damaged'
  }
  if (typeof parsed !== 'object' || parsed === null) return 'damaged'
  const obj = parsed as Record<string, unknown>
  if (obj.format !== BACKUP_FORMAT) return 'damaged'
  if (typeof obj.formatVersion !== 'number' || !Number.isInteger(obj.formatVersion)) return 'damaged'
  if (obj.formatVersion > BACKUP_FORMAT_VERSION) return 'newer-format'
  if (obj.formatVersion !== BACKUP_FORMAT_VERSION) return 'damaged'

  const model = obj.model as Record<string, unknown> | undefined
  const wrap = obj.recoveryWrap as Record<string, unknown> | undefined
  const isB64Field = (v: unknown): v is string => typeof v === 'string' && v.length > 0
  if (!model || !isB64Field(model.iv) || !isB64Field(model.ciphertext)) return 'damaged'
  if (!wrap || !isB64Field(wrap.salt) || !isB64Field(wrap.iv) || !isB64Field(wrap.wrappedDataKey)) return 'damaged'
  return obj as unknown as BackupFileV1
}

/** Whether what is stored stops a restore: a whole vault does, unless its model is still, byte for byte, the
 *  record the caller proved unreadable. `no-vault` and `damaged` never do. `session.restore` asks it too, to tell a
 *  plan another tab has since repaired from one it has not. */
export const refusesRestore = (stored: VaultLoad, replacing: ModelRecord | undefined): boolean =>
  stored.kind === 'vault' && !(replacing !== undefined && sameModel(stored.model, replacing))

/** What a restore owes the model already stored, judged with the file's own data key (the header's KEPT rule).
 *  `replace`: that key does not open it. `keep`: it opens and decodes. `unopenable`: it opens, and this build's decoder
 *  refuses it or throws on it; the bytes are whole, so nothing may take their place. */
async function judgeStoredModel(dataKey: CryptoKey, stored: ModelRecord): Promise<'replace' | 'keep' | 'unopenable'> {
  let plaintext: Uint8Array
  try {
    plaintext = await decrypt(dataKey, {
      iv: stored.iv as Uint8Array<ArrayBuffer>,
      ciphertext: stored.ciphertext as Uint8Array<ArrayBuffer>,
    })
  } catch (e) {
    if (e instanceof CipherAuthError) return 'replace'
    throw e
  }
  try {
    return decodeScenario(plaintext).ok ? 'keep' : 'unopenable'
  } catch {
    return 'unopenable'
  }
}

/**
 * Restore a backup file with the recovery phrase, setting a NEW (floor-checked)
 * passphrase — the device-wiped survivor's door. One atomic vault write; nothing
 * lands on any failure path. `replacing` (the header's "replace, after proof") is the
 * unreadable model record this restore may overwrite.
 */
export async function restoreVault(
  db: VaultDb,
  fileText: string,
  recoveryPassphrase: string,
  newPassphrase: FloorCheckedPassphrase,
  replacing?: ModelRecord,
): Promise<RestoreResult> {
  // Fast-path refusal before any crypto (UX); the AUTHORITATIVE check re-runs inside
  // the serialized critical section with the write (two no-vault tabs racing restores
  // cannot both pass that one — the U4 boundary-review TOCTOU fold).
  const existing = await loadVault(db)
  if (refusesRestore(existing, replacing)) return { ok: false, reason: 'vault-exists' }

  // MIRROR firstSave's negative-pairing guard (in session.ts): the export file carries ONLY the
  // recoveryWrap, so a new daily passphrase equal to the recovery credential would let the everyday
  // passphrase open the cloud-resident backup — the exact collision firstSave hard-blocks. Restore is
  // the survivor's re-entry door, where reusing the one memorable recovery word as the daily is most
  // tempting. Both plaintexts are in scope here (unlike the in-place setNewPassphrase re-mint, which
  // holds only the recovery KEY), so this is one cheap synchronous compare BEFORE the ~1s derives.
  // Equality only — two correlated human secrets stay a disclosed residual (see kdf.ts).
  if (newPassphrase.value === recoveryPassphrase) return { ok: false, reason: 'recovery-equals-passphrase' }

  const file = parseBackupFile(fileText)
  if (file === 'damaged') return { ok: false, reason: 'file-damaged' }
  if (file === 'newer-format') return { ok: false, reason: 'newer-format' }

  let modelIv: Uint8Array<ArrayBuffer>
  let modelCiphertext: Uint8Array<ArrayBuffer>
  let recoverySalt: Uint8Array<ArrayBuffer>
  let recoveryIv: Uint8Array<ArrayBuffer>
  let recoveryWrapped: Uint8Array<ArrayBuffer>
  try {
    modelIv = fromB64(file.model.iv)
    modelCiphertext = fromB64(file.model.ciphertext)
    recoverySalt = fromB64(file.recoveryWrap.salt)
    recoveryIv = fromB64(file.recoveryWrap.iv)
    recoveryWrapped = fromB64(file.recoveryWrap.wrappedDataKey)
  } catch {
    return { ok: false, reason: 'file-damaged' } // invalid base64 is file damage
  }

  // The recovery credential is a user-chosen passphrase: derive via the UNLOCK path
  // (raw string, never floor-gated — a future zxcvbn re-score must not brick a real
  // backup) over the file's own recoveryWrap salt.
  const recoveryKey = await derivePassphraseKey(recoveryPassphrase, recoverySalt)
  const fileWrap = { iv: recoveryIv, ciphertext: recoveryWrapped }

  let dk: CryptoKey
  try {
    dk = await unwrapDataKey(recoveryKey, fileWrap)
  } catch (e) {
    if (e instanceof CipherAuthError) return { ok: false, reason: 'wrong-recovery-passphrase' }
    throw e
  }

  // The phrase OPENED the wrap — a GCM failure on the model is file damage. A model that DECRYPTS is
  // exactly what some build of the app wrote: refused by this build's decoder, it is never "damaged".
  try {
    const plaintext = await decrypt(dk, { iv: modelIv, ciphertext: modelCiphertext })
    const decoded = decodeScenario(plaintext)
    if (!decoded.ok) {
      if (decoded.reason === 'newer-version') return { ok: false, reason: 'newer-version', got: decoded.got }
      return { ok: false, reason: 'file-unopenable' }
    }
    // `decoded.droppedAtoms` DELIBERATELY IGNORED — the third READ-side site, same ruling as both
    // session.ts unlock paths: a restore must not be refused because the backup's recommendation
    // MEMORY went bad. (Note this probe decodes only to VALIDATE; the bytes restored are the
    // originals, so a dropped atom here is not even removed from the file.)
  } catch (e) {
    if (e instanceof CipherAuthError) return { ok: false, reason: 'file-damaged' }
    throw e
  }

  // Mint the fresh passphrase wrap (raw DK stays function-scoped in cipher.ts) and
  // land everything in ONE atomic write, with the authoritative check INSIDE the same
  // serialized critical section (check-then-write is atomic realm-wide + cross-tab). The
  // byte match is judged again here: the plan may have been repaired during the derives.
  const newSalt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const newPassKey = await deriveNewPassphraseKey(newPassphrase, newSalt)
  const newWrapBox = await rewrapDataKey(recoveryKey, fileWrap, newPassKey)
  const passphraseWrap: WrapRecord = { salt: newSalt, iv: newWrapBox.iv, wrappedDataKey: newWrapBox.ciphertext }
  const fileModel: ModelRecord = { iv: modelIv, ciphertext: modelCiphertext }

  const written = await serializeVaultWrite(async () => {
    const check = await loadVault(db)
    if (refusesRestore(check, replacing)) return 'vault-exists' as const
    // Judged in this step, so no other write lands between the look and the write.
    const stored = await readStoredModel(db)
    const verdict = stored === null || sameModel(stored, fileModel) ? 'replace' : await judgeStoredModel(dk, stored)
    if (verdict === 'unopenable') return 'stored-plan-unopenable' as const
    const kept = verdict === 'keep' ? stored : null
    const result = await writeVault(db, {
      model: kept ?? fileModel,
      passphraseWrap,
      recoveryWrap: { salt: recoverySalt, iv: recoveryIv, wrappedDataKey: recoveryWrapped },
    })
    return result.ok && kept !== null ? ('kept' as const) : result
  })
  if (written === 'kept') return { ok: true, kept: 'stored' }
  if (written === 'vault-exists' || written === 'stored-plan-unopenable') return { ok: false, reason: written }
  if (!written.ok) {
    if (written.reason === 'quota') return { ok: false, reason: 'quota' }
    return { ok: false, reason: 'write-failed', detail: written.reason === 'no-vault' ? 'vault missing' : written.detail }
  }
  return { ok: true }
}
