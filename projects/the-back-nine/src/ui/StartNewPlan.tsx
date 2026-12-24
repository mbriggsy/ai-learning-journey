import { useId, useState } from 'react'
import type { DeletePlanResult } from '@store/session'
import { entryCopy } from './entryCopy'
import { Button } from './kit/Button'
import { FieldNote, TextLink, VAULT_ACTIONS, VaultCard, VaultHeading, VaultPage } from './kit/VaultCard'

/**
 * The way on from a saved plan nothing can read, when there is no backup to restore (Briggsy's yes, 2026-12-23): a quiet
 * link on the faces that found it, then ONE ask, then the app's only delete of a saved plan.
 *
 * WHO DECIDES. The link is drawn only where the store said the plan can never be read (`canStartNew`), and never on a refused
 * passphrase, a plan a newer version may open, or a whole plan beside a lost wrap. That is a courtesy. The safety is the
 * store's: `session.deleteUnreadablePlan` judges the stored records itself, twice, and refuses anything else.
 *
 * CRYPTO STAYS OUT OF THE ENTRY BUNDLE. App imports this into the first load, so the session is reached by a dynamic
 * `import()` inside the press (as `UnlockScreen.tsx` does) and only types cross from `@store`. The build guard does not
 * catch a static import here.
 */
export function StartNewLink({ onStartNew }: { readonly onStartNew: () => void }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-body text-stone-600" data-start-new-link="">
      {entryCopy.startNewPrompt}
      <TextLink onClick={onStartNew}>{entryCopy.coldStartBegin}</TextLink>
    </p>
  )
}

type Refusal = Extract<DeletePlanResult, { readonly ok: false }>['reason']

/** The ask (the cold start's "Start over" ask, copied): the button that keeps the plan comes first and holds the focus. */
export function StartNewPlan({
  onKeep,
  onDeleted,
}: {
  /** Back to the face that offered this. Nothing was deleted. */
  readonly onKeep: () => void
  /** The stored plan is gone. The buttons stay withheld until the app leaves this screen. */
  readonly onDeleted: () => void
}) {
  const askId = useId()
  const warnId = useId()
  const [state, setState] = useState<'idle' | 'deleting' | Refusal>('idle')
  const deleting = state === 'deleting'

  async function handleDelete() {
    if (deleting) return
    setState('deleting') // an old refusal goes too, so the same words are spoken again if they come back
    let result: DeletePlanResult
    try {
      const { getVaultSession } = await import('./vaultSession')
      result = await (await getVaultSession()).deleteUnreadablePlan()
    } catch {
      // The import or the session itself failed, so nothing was asked of the store.
      setState('write-failed')
      return
    }
    if (result.ok) onDeleted()
    else setState(result.reason)
  }

  return (
    <VaultPage>
      <VaultCard wordmark={{ mark: entryCopy.shellMark, title: entryCopy.appTitle }} busy={deleting}>
        <section className="flex flex-col gap-6" data-start-new="">
          <VaultHeading>{entryCopy.coldStartBegin}</VaultHeading>
          {state === 'vault-exists' ? (
            // The plan is there to open, so the ask is false now and another press would refuse again.
            <>
              <FieldNote>{entryCopy.startNewChanged}</FieldNote>
              <div className={VAULT_ACTIONS}>
                <Button variant="primary" autoFocus onClick={() => window.location.reload()}>
                  {entryCopy.restoreRetry}
                </Button>
              </div>
            </>
          ) : (
            <div role="alertdialog" aria-labelledby={askId} aria-describedby={warnId} className="flex flex-col gap-3">
              <p id={askId} className="text-body font-semibold text-stone-900">
                {entryCopy.startNewAsk}
              </p>
              <p id={warnId} className="text-body text-stone-600">
                {entryCopy.startNewWarn}
              </p>
              {state === 'open-in-another-tab' || state === 'write-failed' ? (
                <p role="alert" className="text-body font-semibold text-stone-900">
                  {state === 'open-in-another-tab' ? entryCopy.startNewOpenElsewhere : entryCopy.startNewFailed}
                </p>
              ) : null}
              {/* Withheld, never `disabled`: a disabled button drops the keyboard focus to the page. */}
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="primary"
                  autoFocus
                  aria-disabled={deleting}
                  onClick={() => {
                    if (!deleting) onKeep()
                  }}
                >
                  {entryCopy.startNewNo}
                </Button>
                {/* A second click of a double-click never deletes: the first one, on the link, put this card under the pointer. */}
                <Button
                  variant="secondary"
                  aria-disabled={deleting}
                  onClick={(e) => {
                    if (e.detail <= 1) void handleDelete()
                  }}
                >
                  {entryCopy.startNewYes}
                </Button>
              </div>
            </div>
          )}
        </section>
      </VaultCard>
    </VaultPage>
  )
}
