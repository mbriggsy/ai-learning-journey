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
import { loadVault, serializeVaultWrite, writeVault, type VaultDb, type VaultLoad } from './db'

export type ExportResult =
  | { readonly ok: true; readonly file: string }
  | { readonly ok: false; readonly reason: 'no-vault' }
  | { readonly ok: false; readonly reason: 'damaged'; readonly detail: string }

export type RestoreResult =
  | { readonly ok: true }
  | {
      readonly ok: false
      /** `wrong-recovery-passphrase` is GCM-ambiguous BY NATURE: a bit-rotted recoveryWrap
       *  with the CORRECT credential is cryptographically indistinguishable from a wrong
       *  credential with an intact wrap. The P2 copy must hedge BOTH ways ("that recovery
       *  word doesn't match this backup — or the file is damaged; try another export").
       *  `recovery-equals-passphrase` MIRRORS firstSave (session.ts:336): a new daily
       *  passphrase equal to the recovery credential would let the everyday passphrase open
       *  the cloud-resident backup (the file carries ONLY the recoveryWrap), collapsing the
       *  negative pairing — the exact collision firstSave hard-blocks.
       *  `open-in-another-tab` is returned by `session.restore`, never here: a replace was
       *  asked for while another tab holds the plan open, and that tab may hold its last
       *  good copy. */
      readonly reason:
        | 'vault-exists'
        | 'open-in-another-tab'
        | 'file-damaged'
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

/** Serialize the vault to the BackupFileV1 JSON string (the caller owns the download). */
export async function exportVault(db: VaultDb): Promise<ExportResult> {
  const vault = await loadVault(db)
  if (vault.kind === 'no-vault') return { ok: false, reason: 'no-vault' }
  if (vault.kind === 'damaged') return { ok: false, reason: 'damaged', detail: vault.detail }

  const file: BackupFileV1 = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    model: { iv: toB64(vault.model.iv), ciphertext: toB64(vault.model.ciphertext) },
    recoveryWrap: {
      salt: toB64(vault.recoveryWrap.salt),
      iv: toB64(vault.recoveryWrap.iv),
      wrappedDataKey: toB64(vault.recoveryWrap.wrappedDataKey),
    },
  }
  return { ok: true, file: JSON.stringify(file) }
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

const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => a.length === b.length && a.every((byte, i) => byte === b[i])

/** Whether what is stored stops a restore: a whole vault does, unless its model is still, byte for byte, the
 *  record the caller proved unreadable. `no-vault` and `damaged` never do. `session.restore` asks it too, to tell a
 *  plan another tab has since repaired from one it has not. */
export const refusesRestore = (stored: VaultLoad, replacing: ModelRecord | undefined): boolean =>
  stored.kind === 'vault' &&
  !(
    replacing !== undefined &&
    sameBytes(stored.model.iv, replacing.iv) &&
    sameBytes(stored.model.ciphertext, replacing.ciphertext)
  )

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

  // MIRROR firstSave's negative-pairing guard (session.ts:336): the export file carries ONLY the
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

  // The phrase OPENED the wrap — a GCM failure on the model is file damage; a
  // structurally invalid plaintext is equally a damaged backup; but an intact model
  // written by a NEWER app is its own honest state, never "damaged".
  try {
    const plaintext = await decrypt(dk, { iv: modelIv, ciphertext: modelCiphertext })
    const decoded = decodeScenario(plaintext)
    if (!decoded.ok) {
      if (decoded.reason === 'newer-version') return { ok: false, reason: 'newer-version', got: decoded.got }
      return { ok: false, reason: 'file-damaged' }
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

  const written = await serializeVaultWrite(async () => {
    const check = await loadVault(db)
    if (refusesRestore(check, replacing)) return 'vault-exists' as const
    return writeVault(db, {
      model: { iv: modelIv, ciphertext: modelCiphertext },
      passphraseWrap,
      recoveryWrap: { salt: recoverySalt, iv: recoveryIv, wrappedDataKey: recoveryWrapped },
    })
  })
  if (written === 'vault-exists') return { ok: false, reason: 'vault-exists' }
  if (!written.ok) {
    if (written.reason === 'quota') return { ok: false, reason: 'quota' }
    return { ok: false, reason: 'write-failed', detail: written.reason === 'no-vault' ? 'vault missing' : written.detail }
  }
  return { ok: true }
}
