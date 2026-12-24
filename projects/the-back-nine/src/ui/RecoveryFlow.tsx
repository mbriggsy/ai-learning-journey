/**
 * U8 decrypt-on-return — the forgot-passphrase recovery flow (SLICE 2 UI, surface 3). The way back
 * in when the daily passphrase is lost: recovery word (raw-string single field, mirroring the
 * UnlockScreen anatomy) → `recoveryUnlock` → a MANDATORY new passphrase (the reused floor-gated
 * `PassphraseStep`) → `setNewPassphrase` re-mints the wrap → the app hydrates.
 *
 * SET-NEW IS STRUCTURAL, NOT POLISH. `recoveryUnlock` leaves `passphraseWrapCurrent=false` — the
 * on-disk wrap encodes the forgotten passphrase, so the session refuses writes until the re-mint.
 * There is no path from this flow into the app except through `setNewPassphrase`; backing out
 * LOCKS the session (drops the decrypted model + writer claim) and returns to the unlock screen —
 * an honest bail, never a silently read-only session.
 *
 * THE NEGATIVE-PAIRING GUARD LIVES HERE, AND ONLY HERE (insight 049's documented residual, closed).
 * `firstSave` and `restoreVault` reject `recovery == daily` at the backend, but the in-place
 * `recoveryUnlock → setNewPassphrase` path cannot — after unlock the session holds only the derived
 * recovery KEY, never the plaintext. This flow is the single place both plaintexts exist (the word
 * typed in step 1, the new passphrase from step 2), so its check is the SOLE gate on this path —
 * gate the invariant where the invariant is checkable (insight 020), not on the first consumer.
 *
 * CRYPTO STAYS OUT OF THE ENTRY BUNDLE — twice over. `getVaultSession` is a dynamic import inside
 * the handlers (the UnlockScreen pattern), AND the whole flow is `lazy()`-mounted by App (warmed on
 * the unlock screen), because `PassphraseStep` statically pulls the zxcvbn floor seam that must not
 * ride the entry chunk.
 *
 * Act 6 · RC19: a page before unlock in the login card's style (`src/ui/kit/VaultCard.tsx`); the steps, their guards and
 * their order are unchanged.
 *
 * A PLAN THE WORD OPENED AND B9 STILL CANNOT READ (2026-12-23) gets the same two doors as the unlock screen, by the same
 * law (`UnlockScreen.tsx`): the restore on `unlockDataDamaged`, a newer version on `unlockDataUnopenable`, and none on a
 * refused word. The link that deletes a plan nothing can read follows the same law there too (`canStartNew`).
 *
 * THE LAST CREDENTIAL (`lost`, 2026-12-23). The stored passphrase wrap was lost, so App opens this flow at startup: no
 * passphrase can open the plan. Its words say so, a quiet link to the restore stands on the word step (`LostRestoreLink.tsx`
 * has the reason), and there is no unlock screen to go back to. So the word step has no Back, and the two ways out of a
 * later step lock the session and start this flow again HERE. They never call `onExit`: App would set the entry it already
 * has, React would keep this component, and he would sit on a step whose session is gone.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { copy } from './copy'
import { useLiveAnnouncer, focusHeading } from '@intake/a11y'
import { Button, FieldNote, PassphraseField, VAULT_ACTIONS, VaultCard, VaultHeading, VaultPage, VaultPending } from './kit'
import { describeUnlockFailure, type UnlockCopyKey } from './unlockCopy'
import { PassphraseStep } from './PassphraseStep'
import { NewerVersionDoor } from './NewerVersionDoor'
import { StartNewLink } from './StartNewPlan'
import { LostRestoreLink } from './LostRestoreLink'
import type { FloorCheckedPassphrase } from '@crypto/kdf'

type Step = 'word' | 'setNew' | 'securing' | 'error'

type RemintErrorKey = 'saveErrorQuota' | 'saveErrorBusy' | 'saveErrorFailed' | 'recoverPlanChanged'

/** Map a `setNewPassphrase` failure to the ceremony's calm operational-error copy (the SaveFlow
 *  mapping, minus the arms this flow routes elsewhere — `cancelled` exits silently: a lock landed
 *  mid-op, the session is locked again, and the unlock screen is the only honest destination). */
function remintErrorKey(
  reason: 'no-session-key' | 'open-in-another-tab' | 'op-in-flight' | 'quota' | 'plan-changed' | 'write-failed',
): RemintErrorKey {
  if (reason === 'quota') return 'saveErrorQuota'
  if (reason === 'open-in-another-tab') return 'saveErrorBusy'
  if (reason === 'plan-changed') return 'recoverPlanChanged'
  return 'saveErrorFailed'
}

export function RecoveryFlow({
  onRecovered,
  onExit,
  onRestoreBackup,
  onStartNew,
  lost,
}: {
  /** The re-mint committed and the session is unlocked (`currentModel()` is populated by the
   *  recovery decode); App transitions to IntakeApp with `hydrateFromVault`. */
  readonly onRecovered: () => void
  /** Back to the unlock screen. Fired directly from the word step (nothing unlocked yet); the
   *  set-new step routes through {@link handleBail} so the recovery-unlocked session is LOCKED
   *  first (never a silently read-only session left behind). */
  readonly onExit: () => void
  /** The restore that may replace a plan proven damaged. Drawn only on that face; omitted, no button. It is told whether
   *  the plan may also be deleted, since its own first step offers that too. */
  readonly onRestoreBackup?: (canStartNew: boolean) => void
  /** The ask that deletes a plan nothing can read. Drawn only where the store said so (`canStartNew`); omitted, no link. */
  readonly onStartNew?: () => void
  /** The stored passphrase wrap is known to be lost (the startup check): this flow is the only way in. */
  readonly lost?: 'passphrase'
}) {
  const [step, setStep] = useState<Step>('word')
  const [word, setWord] = useState('')
  const [reveal, setReveal] = useState(false)
  const [busy, setBusy] = useState(false)
  /** The refusal on the word, with the store's word on whether the plan may be deleted: one state, so they clear together. */
  const [failure, setFailure] = useState<{ readonly key: UnlockCopyKey; readonly canStartNew: boolean } | null>(null)
  const errorKey = failure?.key ?? null
  const [pairError, setPairError] = useState<string | null>(null)
  const [remintError, setRemintError] = useState<RemintErrorKey>('saveErrorFailed')
  // The accepted recovery word, held across the set-new step for the negative-pairing check.
  // A ref (not state): a transient secret whose life is this flow — mirrors SaveFlow's dailyRef.
  const wordRef = useRef<string | null>(null)

  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const errPanelHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const wordId = useId()
  const errId = useId()

  // The ONE polite live region (the SaveFlow pattern) — a stable announcer that handlers and the
  // reused PassphraseStep hold across step swaps (useLiveAnnouncer's callback ref binds late).
  const announcer = useLiveAnnouncer()

  // Focus-to-heading for the panels this flow owns (PassphraseStep owns its own on mount).
  useEffect(() => {
    if (step === 'word' && !busy) focusHeading(headingRef.current)
    if (step === 'error') focusHeading(errPanelHeadingRef.current)
  }, [step, busy])

  async function handleWord() {
    if (busy || word === '') return
    setBusy(true)
    setFailure(null)
    announcer.announce(copy.restoringStatus)
    try {
      const { getVaultSession } = await import('./vaultSession')
      const session = await getVaultSession()
      const result = await session.recoveryUnlock(word)
      if (result.ok) {
        wordRef.current = word
        setBusy(false)
        setStep('setNew')
        return
      }
      const message = describeUnlockFailure(result, lost !== undefined)
      if (message.kind === 'plain') {
        setFailure({ key: message.key, canStartNew: result.reason === 'data-damaged' && result.canStartNew })
        announcer.announce(copy[message.key])
      }
      setBusy(false)
    } catch {
      // recoveryUnlock rethrows non-CipherAuthError programming errors (session.ts) — calm generic,
      // never "damaged" (the scariest calm-but-wrong mislabel), mirroring UnlockScreen.
      setFailure({ key: 'unlockGeneric', canStartNew: false })
      announcer.announce(copy.unlockGeneric)
      setBusy(false)
    }
  }

  async function handleSetNew(checked: FloorCheckedPassphrase) {
    // THE negative-pairing gate for this path (see the header): the session cannot compare a
    // derived key to a plaintext, so this equality check — both plaintexts in this flow's scope —
    // is the only enforcement point. Refuse BEFORE the ~1s derive, like SaveFlow's mirror.
    if (checked.value === wordRef.current) {
      setPairError(copy.recoverEqualsError)
      return
    }
    setPairError(null)
    setStep('securing')
    announcer.announce(copy.securingStatus)
    try {
      const { getVaultSession } = await import('./vaultSession')
      const session = await getVaultSession()
      const result = await session.setNewPassphrase(checked)
      if (result.ok) {
        // Leave the pending panel mounted — it bridges into IntakeApp's restoring beat, the
        // UnlockScreen handoff pattern. The session is 'unlocked' and writable.
        onRecovered()
        return
      }
      if (result.reason === 'cancelled') {
        // A lock landed mid-re-mint (the insight-030 gen check): the session is locked again, so
        // the unlock screen is the only honest destination. Silent, like a cancelled unlock.
        if (lost) await handleBail()
        else onExit()
        return
      }
      setRemintError(remintErrorKey(result.reason))
      setStep('error')
    } catch {
      // setNewPassphrase maps its own failures to typed results; a throw here is the dynamic
      // import itself failing (offline chunk miss) — the same calm operational error.
      setRemintError('saveErrorFailed')
      setStep('error')
    }
  }

  /** With `lost`, the way out of a later step: this flow from its start, with nothing typed left behind. */
  function startAgain() {
    wordRef.current = null
    setWord('')
    setReveal(false)
    setFailure(null)
    setPairError(null)
    setStep('word')
  }

  /** Bail out of a recovery-unlocked session: LOCK (drop the decrypted model + writer claim, back
   *  to the on-disk wrap that still encodes the forgotten passphrase), then hand off to the unlock
   *  screen. Never leaves the structural write-block half-open. */
  async function handleBail() {
    try {
      const { getVaultSession } = await import('./vaultSession')
      await (await getVaultSession()).lock()
    } catch {
      // lock() is best-effort here — a failed lock still exits; the session's own finally drops
      // secrets, and a reload re-runs the probe against the untouched on-disk vault.
    }
    if (lost) startAgain()
    else onExit()
  }

  return (
    <VaultPage>
      <div ref={announcer.ref} className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
      <VaultCard wordmark={{ mark: copy.shellMark, title: copy.appTitle }} busy={busy || step === 'securing'}>
        {step === 'word' &&
          (busy ? (
            <VaultPending status={copy.restoringStatus} />
          ) : (
            <section className="flex flex-col gap-6" data-recovery-step="word">
              <div className="flex flex-col gap-2">
                <VaultHeading ref={headingRef}>{copy.recoverHeading}</VaultHeading>
                <p className="text-body text-stone-600">{lost ? copy.recoverLostPassphraseIntro : copy.recoverIntro}</p>
              </div>

              <PassphraseField
                id={wordId}
                label={copy.recoverPassphraseLabel}
                value={word}
                onChange={(v) => {
                  setWord(v)
                  if (failure !== null) setFailure(null) // forgive on re-edit (design law)
                }}
                autoComplete="off"
                reveal={reveal}
                onRevealChange={setReveal}
                showLabel={copy.passphraseShow}
                hideLabel={copy.passphraseHide}
                invalid={errorKey !== null}
                describedBy={errorKey !== null ? errId : undefined}
                enterKeyHint="go"
                onEnter={() => void handleWord()}
              >
                {errorKey !== null && <FieldNote id={errId}>{copy[errorKey]}</FieldNote>}
                {(errorKey === 'unlockNewerVersion' || errorKey === 'unlockDataUnopenable') && <NewerVersionDoor />}
                {errorKey === 'unlockStoreChanged' && (
                  <Button variant="secondary" className="self-start" onClick={() => window.location.reload()}>
                    {copy.restoreRetry}
                  </Button>
                )}
                {errorKey === 'unlockDataDamaged' && onRestoreBackup && (
                  <Button variant="secondary" className="self-start" onClick={() => onRestoreBackup(failure?.canStartNew === true)}>
                    {copy.coldStartRestoreAction}
                  </Button>
                )}
                {errorKey === 'unlockDataDamaged' && failure?.canStartNew && onStartNew && <StartNewLink onStartNew={onStartNew} />}
              </PassphraseField>

              <div className={VAULT_ACTIONS}>
                <Button variant="primary" aria-disabled={word === ''} onClick={() => void handleWord()}>
                  {copy.recoverButton}
                </Button>
                {!lost && (
                  <Button variant="neutral" onClick={onExit}>
                    {copy.flowBack}
                  </Button>
                )}
              </div>
              {lost && onRestoreBackup && <LostRestoreLink errorKey={errorKey} onRestore={() => onRestoreBackup(false)} />}

              {/* Fork C(i): the STANDING both-credentials-lost line — always present, never an
                  alert. No-backdoor truth + the export-file steer + the honest no-lockout note. */}
              <p className="border-t border-stone-300 pt-4 text-label text-stone-600">{lost ? copy.recoverOnlyWordNote : copy.recoverBothLostNote}</p>
            </section>
          ))}

        {step === 'setNew' && (
          <PassphraseStep
            key="recover-new"
            heading={copy.recoverNewPassHeading}
            intro={copy.recoverNewPassIntro}
            submitLabel={copy.recoverNewPassButton}
            onSubmit={(checked) => void handleSetNew(checked)}
            onBack={() => void handleBail()}
            announcer={announcer}
            externalError={pairError}
            onFieldEdit={() => setPairError(null)}
          />
        )}

        {step === 'securing' && <VaultPending status={copy.securingStatus} />}

        {step === 'error' && (
          <section className="flex flex-col gap-6" data-recovery-step="error">
            <VaultHeading ref={errPanelHeadingRef}>{copy.recoverNewPassHeading}</VaultHeading>
            <FieldNote>{copy[remintError]}</FieldNote>
            <div className={VAULT_ACTIONS}>
              {remintError === 'recoverPlanChanged' ? (
                // Another plan is stored here now, or none is, so a retry would be refused again: the button is the sentence's own way on.
                <Button variant="primary" onClick={() => window.location.reload()}>
                  {copy.restoreRetry}
                </Button>
              ) : (
                <Button variant="primary" onClick={() => setStep('setNew')}>
                  {copy.exportRetry}
                </Button>
              )}
              <Button variant="neutral" onClick={() => void handleBail()}>
                {copy.flowBack}
              </Button>
            </div>
          </section>
        )}
      </VaultCard>
    </VaultPage>
  )
}
