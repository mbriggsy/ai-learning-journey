/**
 * U8 decrypt-on-return — the Unlock screen (SLICE 2 UI, surface 1). The returning-user's door: the
 * startup probe found an encrypted vault, so this asks for the daily passphrase and opens it.
 *
 * Act 6 · RC19: a RightCapital-style login card (`src/ui/kit/VaultCard.tsx`): a centred white card on `--stone-100`, the
 * wordmark, the passphrase field, the blue Open button and the link to the recovery flow. The same calm contracts as the
 * first-Save ceremony (the ONE polite live region, focus-to-heading, the `aria-pressed` show/hide toggle). It is a
 * RAW-STRING single field (no confirm, no floor gate — unlock derives whatever is typed; the floor only guards a SET
 * path, kdf.ts), distinct from the reused `PassphraseStep`.
 *
 * THE RESTORE DOOR (2026-12-23). On the plain card it stands on ONE face. `unlockDataDamaged` names the backup, so it carries the button to the
 * restore (`onRestoreBackup`), beside the alert and never inside it. It can work there and nowhere else on that card:
 * the passphrase opened the wrap and the plan still failed, and that proof is what lets the store replace it
 * (`restoreVault`'s `replacing`). A refused passphrase gets no door: it cannot tell a typo from damage, and a restore
 * over a healthy plan is refused by the store after the file, the word and a new passphrase (insight 054: a remedy that
 * cannot work is never drawn). A plan this build cannot decode (`unlockDataUnopenable`) is whole, so it gets the door to
 * a newer version instead.
 *
 * THE WAY ON WITH NO BACKUP (2026-12-23) stands under that button: "Start a new plan" (`StartNewPlan.tsx`), which asks, then
 * deletes the saved plan. It is drawn only where the store's answer says no build could ever read the plan (`canStartNew`):
 * a whole plan beside a lost wrap is named damaged too, and it gets the restore alone.
 *
 * THE LAST CREDENTIAL (`lost`, 2026-12-23). The stored recovery wrap was lost, so the passphrase is the only way in: the
 * intro says so, the link to the recovery word is not drawn (that flow could never open), and a refused passphrase no longer
 * sends him to try both. A quiet link to the restore stands from the start (`LostRestoreLink.tsx`). It is safe there: he
 * has no other credential to try, the restore asks before it writes, and it keeps the saved plan where the file opens it.
 *
 * A PLAN THAT OPENED WITH NO RECOVERY WORD (`onNeedsRecoveryWord`) goes to the screen that sets one, never straight to the
 * plan. That hangs on the unlock's RESULT, never on `lost`: the wrap can go while the plain card stands.
 *
 * CRYPTO STAYS OUT OF THE ENTRY BUNDLE. `vaultSession` statically pulls the crypto/KDF/backup graph;
 * App imports THIS component into the entry chunk, so `getVaultSession` is loaded via a DYNAMIC
 * `import()` inside the unlock handler (mirroring UpdateToast) — the form renders instantly for the
 * returning user, and the crypto chunk (already warmed by the startup probe) loads on submit. Only
 * TYPES cross from `@store/session` here (erased at build), so the static graph is entry-safe.
 *
 * HYDRATION LIVES IN IntakeApp, NOT HERE. On a successful unlock the session's `currentModel()` is
 * populated; this calls `onUnlocked()` and App mounts IntakeApp with `hydrateFromVault`, which reads
 * that model and recomputes (provisional-first → final in the background) — the clean split keeps the
 * appModel/engine graph in the lazy intake chunk. `busy` stays true through the unmount so the
 * "Opening your plan…" message bridges seamlessly into IntakeApp's own restoring state.
 *
 * The forgot-passphrase → recovery route is LIVE (App wires `onForgot` → RecoveryFlow); `onForgot`
 * stays optional so a mount without a destination never renders a dead link. The read-only-open
 * caveat (a 2nd tab holds the writer) is threaded through `describeUnlockReadOnly` — the seam owns
 * the decision — and handed up as the notice key App's standing ViewOnlyBanner renders (Fork C ii).
 */
import { useEffect, useId, useRef, useState } from 'react'
import { entryCopy } from './entryCopy'
import { useLiveAnnouncer, focusHeading } from '@intake/a11y'
import { Button } from './kit/Button'
import { FieldNote, PassphraseField, TextLink, VaultCard, VaultHeading, VaultPage, VaultPending } from './kit/VaultCard'
import { describeUnlockFailure, describeUnlockReadOnly, type UnlockCopyKey } from './unlockCopy'
import { NewerVersionDoor } from './NewerVersionDoor'
import { StartNewLink } from './StartNewPlan'
import { LostRestoreLink } from './LostRestoreLink'

export function UnlockScreen({
  onUnlocked,
  onForgot,
  onRestoreBackup,
  onStartNew,
  onNeedsRecoveryWord,
  lost,
  initialPassphrase,
}: {
  /** Called once the vault is open (the session's `currentModel()` is populated); App transitions to
   *  IntakeApp with `hydrateFromVault`. `notice` is the read-only-open caveat key (Fork C ii) — the
   *  `describeUnlockReadOnly` verdict — or null on a normal writable open. */
  readonly onUnlocked: (notice: UnlockCopyKey | null) => void
  /** The forgot-passphrase → recovery route (surface 3). Omitted until built — no dead link. */
  readonly onForgot?: () => void
  /** The restore that may replace a plan proven damaged. Drawn only on that face; omitted, no button. It is told whether
   *  the plan may also be deleted, since its own first step offers that too. */
  readonly onRestoreBackup?: (canStartNew: boolean) => void
  /** The ask that deletes a plan nothing can read. Drawn only where the store said so (`canStartNew`); omitted, no link. */
  readonly onStartNew?: () => void
  /** The plan opened and its stored recovery wrap was lost: a recovery word is set before the plan shows. Called in place
   *  of `onUnlocked`. */
  readonly onNeedsRecoveryWord?: () => void
  /** The stored recovery wrap is already known to be lost (the startup check). */
  readonly lost?: 'recovery-word'
  /** DEV-only: pre-fill the field (the `?vault` plant passes the known dev passphrase so opening a
   *  planted vault is one click). Undefined in prod — the field starts empty. */
  readonly initialPassphrase?: string
}) {
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const passId = useId()
  const errId = useId()
  const [passphrase, setPassphrase] = useState(initialPassphrase ?? '')
  const [reveal, setReveal] = useState(false)
  const [busy, setBusy] = useState(false)
  /** The refusal on the field, with the store's word on whether the plan may be deleted: one state, so they clear together. */
  const [failure, setFailure] = useState<{ readonly key: UnlockCopyKey; readonly canStartNew: boolean } | null>(null)
  const errorKey = failure?.key ?? null

  // The ONE polite live region (mirrors SaveFlow) — a stable announcer that speaks even across
  // the brief busy→form remount (useLiveAnnouncer's callback ref binds late; insight 060).
  const announcer = useLiveAnnouncer()

  // Focus-to-heading on mount AND on the busy→form return: a failed attempt unmounts the form into
  // the pending panel (focus falls to <body>), so the remounted form must re-anchor focus or a
  // keyboard/AT user retries from the top of the page (ultramode review 2026-07-02 — RecoveryFlow
  // had this right; this mirrors it).
  useEffect(() => {
    if (!busy) focusHeading(headingRef.current)
  }, [busy])

  async function handleUnlock() {
    if (busy || passphrase === '') return
    setBusy(true)
    setFailure(null)
    announcer.announce(entryCopy.restoringStatus)
    try {
      const { getVaultSession } = await import('./vaultSession')
      const session = await getVaultSession()
      const result = await session.unlock(passphrase)
      if (result.ok) {
        if (result.needsRecoveryWord) {
          onNeedsRecoveryWord?.()
          return
        }
        // Success — hydration is IntakeApp's job; the read-only caveat rides up as the seam's
        // verdict (the notice key or null) for App's standing banner (Fork C ii). Leave `busy`
        // true: the pending state persists through the unmount into IntakeApp's restoring beat.
        onUnlocked(describeUnlockReadOnly(result))
        return
      }
      const message = describeUnlockFailure(result, lost !== undefined)
      if (message.kind === 'plain') {
        setFailure({ key: message.key, canStartNew: result.reason === 'data-damaged' && result.canStartNew })
        announcer.announce(entryCopy[message.key])
      }
      setBusy(false)
    } catch {
      // unlock rethrows non-CipherAuthError programming errors (session.ts) — surface a calm generic
      // rather than crash the entry surface. Never label an internal bug "data damaged" (the scariest
      // calm-but-wrong direction).
      setFailure({ key: 'unlockGeneric', canStartNew: false })
      announcer.announce(entryCopy.unlockGeneric)
      setBusy(false)
    }
  }

  return (
    <VaultPage>
      <div ref={announcer.ref} className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
      <VaultCard wordmark={{ mark: entryCopy.shellMark, title: entryCopy.appTitle }} busy={busy}>
        {busy ? (
          <VaultPending status={entryCopy.restoringStatus} />
        ) : (
          <section className="flex flex-col gap-6" data-unlock="">
            <div className="flex flex-col gap-2">
              <VaultHeading ref={headingRef}>{entryCopy.unlockHeading}</VaultHeading>
              <p className="text-body text-stone-600">{lost ? entryCopy.unlockLostRecoveryIntro : entryCopy.unlockIntro}</p>
            </div>

            <PassphraseField
              id={passId}
              label={entryCopy.unlockLabel}
              value={passphrase}
              onChange={(v) => {
                setPassphrase(v)
                if (failure !== null) setFailure(null) // forgive on re-edit (design law)
              }}
              autoComplete="current-password"
              reveal={reveal}
              onRevealChange={setReveal}
              showLabel={entryCopy.passphraseShow}
              hideLabel={entryCopy.passphraseHide}
              invalid={errorKey !== null}
              describedBy={errorKey !== null ? errId : undefined}
              enterKeyHint="go"
              onEnter={() => void handleUnlock()}
            >
              {errorKey !== null && <FieldNote id={errId}>{entryCopy[errorKey]}</FieldNote>}
              {(errorKey === 'unlockNewerVersion' || errorKey === 'unlockDataUnopenable') && <NewerVersionDoor />}
              {errorKey === 'unlockStoreChanged' && (
                <Button variant="secondary" className="self-start" onClick={() => window.location.reload()}>
                  {entryCopy.restoreRetry}
                </Button>
              )}
              {errorKey === 'unlockDataDamaged' && onRestoreBackup && (
                <Button variant="secondary" className="self-start" onClick={() => onRestoreBackup(failure?.canStartNew === true)}>
                  {entryCopy.coldStartRestoreAction}
                </Button>
              )}
              {errorKey === 'unlockDataDamaged' && failure?.canStartNew && onStartNew && <StartNewLink onStartNew={onStartNew} />}
            </PassphraseField>

            <div className="flex flex-col gap-2">
              <Button variant="primary" className="w-full" aria-disabled={passphrase === ''} onClick={() => void handleUnlock()}>
                {entryCopy.unlockButton}
              </Button>
              {onForgot && !lost && <TextLink onClick={onForgot}>{entryCopy.unlockForgot}</TextLink>}
            </div>
            {lost && onRestoreBackup && <LostRestoreLink errorKey={errorKey} onRestore={() => onRestoreBackup(false)} />}
          </section>
        )}
      </VaultCard>
    </VaultPage>
  )
}

