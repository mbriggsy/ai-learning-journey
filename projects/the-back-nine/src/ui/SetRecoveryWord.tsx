/**
 * Set a recovery word again (2026-12-23): the screen between an unlock and the plan, where the passphrase opened a plan
 * whose stored recovery wrap was lost. The word, one write (`session.setNewRecoveryWord`), then the same mandatory backup
 * step as a first Save, since every file he has needs the word he had then.
 *
 * THE PLAN NEVER OPENS BEFORE THIS IS DONE. Without a recovery wrap every Save is refused, and the plan would read as saved
 * while its only other way in is gone. The word step's Back locks the session and leaves; the backup step has no way out but
 * its Finish, because the store is whole by then and the card he came from is no longer true.
 *
 * THE BACKUP STEP'S TWO GUARDS are `SaveFlow`'s, for its reasons: the update hold runs from before the write until the file is
 * saved, and the leave-page dialog stands on the backup step. The write also drops the old backup note (db.ts
 * `setRecoveryWrap`), so a page closed there is offered the backup again at the next unlock.
 *
 * THE WORD IS NEVER THE PASSPHRASE. This screen never sees the passphrase, so the session makes that check and the refusal
 * comes back to the word step.
 *
 * Lazy (App): it reads `copy.ts` and pulls the passphrase floor, and neither may ride the entry chunk.
 */
import { useEffect, useRef, useState } from 'react'
import { copy } from './copy'
import { useLiveAnnouncer, focusHeading } from '@intake/a11y'
import { Button, FieldNote, VAULT_ACTIONS, VaultCard, VaultHeading, VaultPage, VaultPending } from './kit'
import { ExportConfirm } from './ExportConfirm'
import { PassphraseStep } from './PassphraseStep'
import { useUnloadGuard } from './unloadGuard'
import { holdUpdateApply } from './updateGate'
import type { FloorCheckedPassphrase } from '@crypto/kdf'
import type { SetRecoveryResult } from '@store/session'

type Step = 'word' | 'securing' | 'backup' | 'error'

/** The refusals this screen draws; `cancelled` leaves in silence and `recovery-equals-passphrase` goes back to the field. */
type DrawnReason = Exclude<Extract<SetRecoveryResult, { readonly ok: false }>['reason'], 'cancelled' | 'recovery-equals-passphrase'>

interface Refusal {
  readonly key: 'saveErrorQuota' | 'saveErrorBusy' | 'saveErrorFailed' | 'resetRecoveryPlanChanged'
  /** Whether another try can work, and whether a reload can help. A write that failed gets both: where the browser closed
   *  the connection every try fails until the page is loaded again. */
  readonly retry: boolean
  readonly reload: boolean
}

const WRITE_FAILED: Refusal = { key: 'saveErrorFailed', retry: true, reload: true }

function refusalOf(reason: DrawnReason): Refusal {
  switch (reason) {
    case 'quota':
      return { key: 'saveErrorQuota', retry: true, reload: false }
    case 'write-failed':
      return WRITE_FAILED
    case 'plan-changed':
      return { key: 'resetRecoveryPlanChanged', retry: false, reload: true }
    case 'open-in-another-tab':
      return { key: 'saveErrorBusy', retry: false, reload: true }
    case 'no-session-key':
    case 'op-in-flight':
      return { key: 'saveErrorFailed', retry: false, reload: true }
    default: {
      const _exhaustive: never = reason
      throw new Error(`SetRecoveryWord: unmapped reason ${String(_exhaustive)}`)
    }
  }
}

export function SetRecoveryWord({
  onDone,
  onExit,
}: {
  /** The word is set and a backup file is saved: App opens the plan (`hydrateFromVault`). */
  readonly onDone: () => void
  /** Back to the unlock card. The session is locked and nothing was written. */
  readonly onExit: () => void
}) {
  const [step, setStep] = useState<Step>('word')
  const [wordError, setWordError] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<Refusal>(WRITE_FAILED)
  const errorHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const announcer = useLiveAnnouncer()

  // Focus-to-heading for the one panel this screen owns; the two reused steps own theirs.
  useEffect(() => {
    if (step === 'error') focusHeading(errorHeadingRef.current)
  }, [step])

  useUnloadGuard(step === 'backup')
  const holdingUpdate = step === 'securing' || step === 'backup'
  useEffect(() => {
    if (!holdingUpdate) return
    return holdUpdateApply()
  }, [holdingUpdate])

  async function handleWord(word: FloorCheckedPassphrase) {
    setWordError(null)
    setStep('securing')
    announcer.announce(copy.securingStatus)
    try {
      const { getVaultSession } = await import('./vaultSession')
      const result = await (await getVaultSession()).setNewRecoveryWord(word)
      if (result.ok) {
        setStep('backup')
        return
      }
      if (result.reason === 'cancelled') {
        // A lock landed while it worked: the unlock card is the only place to go on from.
        onExit()
        return
      }
      if (result.reason === 'recovery-equals-passphrase') {
        setWordError(copy.recoveryEqualsError) // PassphraseStep announces it
        setStep('word')
        return
      }
      setRefusal(refusalOf(result.reason))
      setStep('error')
    } catch {
      // The session maps its own failures; a throw here is the dynamic import failing.
      setRefusal(WRITE_FAILED)
      setStep('error')
    }
  }

  /** Lock first: the plan must never stay open behind the unlock card. */
  async function handleBail() {
    try {
      const { getVaultSession } = await import('./vaultSession')
      await (await getVaultSession()).lock()
    } catch {
      // Best effort: the session drops its keys in its own `finally`, and a reload starts clean.
    }
    onExit()
  }

  return (
    <VaultPage>
      <div ref={announcer.ref} className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
      <VaultCard wordmark={{ mark: copy.shellMark, title: copy.appTitle }} busy={step === 'securing'}>
        {step === 'word' && (
          <PassphraseStep
            key="reset-recovery"
            heading={copy.resetRecoveryHeading}
            intro={copy.resetRecoveryIntro}
            secondaryIntro={copy.recoverySteer}
            fieldLabel={copy.recoveryLabel}
            confirmFieldLabel={copy.recoveryConfirmLabel}
            tooShortLine={copy.recoveryTooShort}
            submitLabel={copy.resetRecoveryButton}
            onSubmit={(checked) => void handleWord(checked)}
            onBack={() => void handleBail()}
            announcer={announcer}
            externalError={wordError}
            onFieldEdit={() => setWordError(null)}
          />
        )}

        {step === 'securing' && <VaultPending status={copy.securingStatus} />}

        {step === 'backup' && <ExportConfirm announcer={announcer} lead={copy.resetRecoveryBackupLead} onFinish={onDone} />}

        {step === 'error' && (
          <section className="flex flex-col gap-6" data-set-recovery-step="error">
            <VaultHeading ref={errorHeadingRef}>{copy.resetRecoveryHeading}</VaultHeading>
            <FieldNote>{copy[refusal.key]}</FieldNote>
            <div className={VAULT_ACTIONS}>
              {refusal.retry && (
                <Button variant="primary" onClick={() => setStep('word')}>
                  {copy.exportRetry}
                </Button>
              )}
              {refusal.reload && (
                <Button variant={refusal.retry ? 'neutral' : 'primary'} onClick={() => window.location.reload()}>
                  {copy.restoreRetry}
                </Button>
              )}
            </div>
          </section>
        )}
      </VaultCard>
    </VaultPage>
  )
}
