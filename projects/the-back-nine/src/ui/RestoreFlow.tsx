/**
 * U8 decrypt-on-return — the restore-from-backup flow (SLICE 2 UI, surface 4; council Fork A,
 * 2026-06-30). The damaged-vault door: the on-disk records failed the probe, so the backup file +
 * recovery word are the way back. Flow: labelled `<input type=file>` (a REAL input — never a
 * pointer-only dropzone as the sole path) → recovery word (raw-string) → new passphrase (the
 * reused floor-gated `PassphraseStep`) → ONE `session.restore` call → auto-unlock → hydrate.
 *
 * NO pre-`clearVault`, NO refuse-over-damaged — council-killed: `restoreVault` (backup.ts) validates
 * the file, opens its wrap and decrypts and decodes its model BEFORE any write, and `writeVault` clears
 * in-transaction (`writeVault`, db.ts), so a bad file / wrong word attempt leaves a still-recoverable damaged vault
 * untouched. A pre-clear here would DESTROY it — the one data-loss path this surface must never
 * reintroduce.
 *
 * REPLACING A PLAN PROVEN UNREADABLE (`replaces`, 2026-12-23): the unlock and recovery faces open this
 * flow when the credential was right and the stored plan still failed. It is the same flow with one
 * step more: `confirm` stands between the new passphrase and the restore call, asks once, and offers
 * to keep the plan first. The ask is this screen's; the safety is the store's, which replaces only the
 * exact bytes the session proved unreadable, and only after the file and the word are proven (session.ts
 * `restore`, backup.ts `restoreVault`). It asks for another open tab before THAT replace alone; a tab that
 * did not answer, a frozen one included, is stopped later, when its own Save finds another plan's wraps
 * stored here and is refused inside the write (db.ts `judgeWraps`).
 *
 * THE KEPT PLAN (2026-12-23): where the file's key also opens the plan stored here, the store keeps that
 * plan. The `kept` step says so before the plan opens, so he knows which of the two he got. It stands
 * here, never on `onRestored`'s notice: a notice makes the opened plan view-only.
 *
 * FROM A CARD WHERE ONE CREDENTIAL IS LEFT (`lost`, 2026-12-23) it is the `replaces` flow, ask and all, with an intro that
 * does not call the saved plan damaged: the credential that is left may still open it.
 *
 * NO USABLE BACKUP (`onStartNew`, 2026-12-23): the file step then offers "Start a new plan" under its buttons, which leaves
 * this flow for the ask that deletes the plan (`StartNewPlan.tsx`). App passes it only where the store said no build could
 * ever read what is stored, and never on the cold start's mount.
 *
 * FAILURE ROUTING LIVES IN THE SEAM (`describeRestoreFailure`): each failure lands back on the
 * step that can fix it — wrong word re-opens the WORD field, a damaged file re-opens the FILE
 * picker (steering to ANOTHER copy, never "gone"), the negative-pairing bounce lands on set-new.
 * The UI also mirrors the backend's `recovery-equals-passphrase` guard (in `restoreVault`, backup.ts) BEFORE the
 * call, the way SaveFlow mirrors firstSave — instant feedback, backend stays the authority.
 *
 * THE SESSION IS NEVER UNLOCKED MID-FLOW. `session.restore` installs no session state, so Back
 * needs no lock() anywhere (unlike RecoveryFlow's bail). After a committed restore this flow
 * holds the new passphrase and re-enters via `session.unlock` — the one unlock path — then App
 * hydrates exactly as a normal return. If that unlock somehow refuses, the vault is healthy on
 * disk: fall back to the unlock screen, where the passphrase the user just set opens it.
 *
 * Crypto stays out of the entry bundle: dynamic `import('./vaultSession')` in the handlers, and
 * the whole flow is `lazy()`-mounted by App (PassphraseStep pulls the zxcvbn floor seam).
 *
 * Act 6 · RC19: a page before unlock in the login card's style (`src/ui/kit/VaultCard.tsx`). Its file step, on the
 * `damaged` mount, IS the damaged-vault notice: the card says what happened (`restoreIntro`) and offers the way back.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { copy } from './copy'
import { useLiveAnnouncer, focusHeading } from '@intake/a11y'
import { Button, FieldNote, PassphraseField, VAULT_ACTIONS, VaultCard, VaultHeading, VaultPage, VaultPending } from './kit'
import { describeRestoreFailure, describeUnlockReadOnly, type UnlockCopyKey } from './unlockCopy'
import { PassphraseStep } from './PassphraseStep'
import { NewerVersionDoor } from './NewerVersionDoor'
import { StartNewLink } from './StartNewPlan'
import type { FloorCheckedPassphrase } from '@crypto/kdf'

type Step = 'file' | 'word' | 'setNew' | 'confirm' | 'restoring' | 'kept' | 'opening' | 'error'

type FileErrorKey = 'restoreFileReadError' | 'restoreFileDamaged' | 'restoreFileUnopenable' | 'unlockNewerVersion'
type OpErrorKey =
  | 'restoreVaultExists'
  | 'restoreReplaceChanged'
  | 'restoreOpenElsewhere'
  | 'restoreStoredUnopenable'
  | 'saveErrorQuota'
  | 'saveErrorFailed'

export function RestoreFlow({
  onRestored,
  onExitToUnlock,
  onBack,
  replaces = false,
  lost = false,
  onCancel,
  onStartNew,
}: {
  /** The restore committed AND the auto-unlock opened it (`currentModel()` is populated); App
   *  transitions to IntakeApp with `hydrateFromVault`. `notice` is the read-only-open caveat key
   *  (Fork C ii — this auto-unlock is the SAME unlock path as UnlockScreen, so it threads the same
   *  `describeUnlockReadOnly` verdict; insight 020: the second consumer of an invariant gets the
   *  same guard as the first), or null on a normal writable open. */
  readonly onRestored: (notice: UnlockCopyKey | null) => void
  /** The rare post-restore fallback: the vault is healthy on disk but the auto-unlock refused —
   *  the unlock screen finishes the job with the passphrase the user just set. */
  readonly onExitToUnlock: () => void
  /** Provided ONLY by ColdStart's restore door (a wiped/evicted NO-vault device). Its presence is
   *  the cold-vs-damaged signal: it puts a quiet Back on the FILE step (a change-of-mind — "actually
   *  I'm new here" — returns to ColdStart, never trapped) and swaps the file-step intro to the
   *  no-vault opener (the damaged wording would misread a device that starts empty). Omitted on the
   *  `damaged` mount, which stays byte-identical: no Back, the damaged intro. Only the file step —
   *  past it the in-flow Backs already navigate WITHIN the flow. */
  readonly onBack?: () => void
  /** A plan is stored here and this session proved it unreadable: ask once before the restore replaces it. Never
   *  `onBack`, whose presence means a device with NO plan and swaps in that intro. */
  readonly replaces?: boolean
  /** With `replaces`: opened from a card whose other credential was lost, so the saved plan may be whole. */
  readonly lost?: boolean
  /** With `replaces`: the way out that keeps the stored plan (the file step's Back and the ask's first button). */
  readonly onCancel?: () => void
  /** The ask that deletes a stored plan nothing can read. App passes it only over such a plan; omitted, no link. */
  readonly onStartNew?: () => void
}) {
  const [step, setStep] = useState<Step>('file')
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileError, setFileError] = useState<FileErrorKey | null>(null)
  const [word, setWord] = useState('')
  const [reveal, setReveal] = useState(false)
  const [wordError, setWordError] = useState<'restoreWrongCredential' | null>(null)
  const [pairError, setPairError] = useState<string | null>(null)
  const [opError, setOpError] = useState<OpErrorKey>('saveErrorFailed')
  // Transient secrets/inputs held across steps for the ONE restore call (+ its retry): refs, not
  // state — changing them must not re-render (the SaveFlow dailyRef pattern).
  const fileTextRef = useRef<string | null>(null)
  const newPassRef = useRef<FloorCheckedPassphrase | null>(null)

  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const fileId = useId()
  const fileErrId = useId()
  const wordId = useId()
  const wordErrId = useId()
  const askId = useId()
  const warnId = useId()

  const intro = onBack ? 'cold' : lost ? 'lost' : 'damaged'

  // The file step's way out: to the cold start, or back to the unlock screen with the stored plan untouched.
  const leave = onBack ?? (replaces ? onCancel : undefined)

  // The ONE polite live region (the SaveFlow pattern) — a stable announcer (callback ref binds late).
  const announcer = useLiveAnnouncer()

  // Focus-to-heading on every panel this flow owns (PassphraseStep owns its own) — including the
  // routed-back-with-error returns, where the fresh heading focus re-orients the user.
  useEffect(() => {
    if (step === 'file' || step === 'word' || step === 'kept' || step === 'error') focusHeading(headingRef.current)
  }, [step])

  async function handleFilePick(file: File | null) {
    setFileError(null)
    if (!file) return
    try {
      fileTextRef.current = await file.text()
      setFileName(file.name)
    } catch {
      fileTextRef.current = null
      setFileName(null)
      setFileError('restoreFileReadError')
      announcer.announce(copy.restoreFileReadError)
    }
  }

  function handleSetNew(checked: FloorCheckedPassphrase) {
    // UI mirror of the backend's negative-pairing guard (in `restoreVault`, backup.ts) — instant feedback before
    // the ~1s derives; the backend arm stays the authority and routes back here if it ever fires.
    if (checked.value === word) {
      setPairError(copy.recoverEqualsError)
      return
    }
    setPairError(null)
    newPassRef.current = checked
    if (replaces) {
      setStep('confirm')
      return
    }
    void runRestore()
  }

  /** The restore is COMMITTED ON DISK: open the plan through the one unlock path and hand it over. No path out of here
   *  may read "didn't finish" (a committed durable write mis-reported as unfinished is the calm-but-wrong sin; ultramode
   *  review 2026-07-02), so every failure ends at the unlock door, where the passphrase he just set opens the plan. */
  async function openRestored() {
    const newPass = newPassRef.current
    announcer.announce(copy.restoringStatus)
    try {
      const { getVaultSession } = await import('./vaultSession')
      const session = await getVaultSession()
      const opened = newPass === null ? null : await session.unlock(newPass.value)
      if (opened?.ok && !opened.needsRecoveryWord) {
        onRestored(describeUnlockReadOnly(opened))
        return
      }
      // The recovery wrap went bad again in between: the unlock screen owns what comes next, and it needs a locked session.
      if (opened?.ok) await session.lock()
    } catch {
      // A THROWN post-commit unlock (rethrown programming error / transient read) is the same
      // situation as a refused one: the vault is healthy — fall through to the unlock door.
    }
    onExitToUnlock()
  }

  async function runRestore() {
    const fileText = fileTextRef.current
    const newPass = newPassRef.current
    if (fileText === null || newPass === null) {
      // Unreachable by construction (the steps gate on these) — an honest calm error, never a crash.
      setOpError('saveErrorFailed')
      setStep('error')
      return
    }
    setStep('restoring')
    announcer.announce(copy.securingStatus)
    try {
      const { getVaultSession } = await import('./vaultSession')
      const session = await getVaultSession()
      const result = await session.restore(fileText, word, newPass)
      if (result.ok) {
        if (result.kept === 'stored') {
          announcer.announce(copy.restoreKeptStored)
          setStep('kept')
          return
        }
        // The pending panel bridges into the opened plan (UnlockScreen pattern).
        await openRestored()
        return
      }
      const message = describeRestoreFailure(result, replaces)
      switch (message.anchor) {
        case 'file':
          setFileError(message.key)
          announcer.announce(copy[message.key])
          setStep('file')
          return
        case 'word':
          setWordError(message.key)
          announcer.announce(copy[message.key])
          setStep('word')
          return
        case 'setNew':
          // PassphraseStep announces externalError itself; a routed return remounts it fresh.
          setPairError(copy[message.key])
          setStep('setNew')
          return
        case 'operation':
          setOpError(message.key)
          announcer.announce(copy[message.key])
          setStep('error')
          return
        default: {
          // Compile-time exhaustiveness (the house never-default, mirroring the seam's own): a new
          // RestoreMessage anchor fails to compile here until routed. Runtime stays CALM (a
          // retryable panel), never a silent hang on the 'restoring' pending screen.
          const _exhaustive: never = message
          setOpError('saveErrorFailed')
          setStep('error')
          return
        }
      }
    } catch {
      // Pre-commit failures only (the import, session.restore itself): restoreVault rethrows
      // non-CipherAuthError programming errors; the dynamic import can fail offline. A calm
      // operational error with a retry — never a crash, never "damaged".
      setOpError('saveErrorFailed')
      announcer.announce(copy.saveErrorFailed)
      setStep('error')
    }
  }

  return (
    <VaultPage>
      <div ref={announcer.ref} className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
      <VaultCard wordmark={{ mark: copy.shellMark, title: copy.appTitle }} busy={step === 'restoring' || step === 'opening'}>
        {step === 'file' && (
          <section className="flex flex-col gap-6" data-restore-step="file">
            <div className="flex flex-col gap-2">
              <VaultHeading ref={headingRef}>{copy.restoreHeading}</VaultHeading>
              {/* Cold entry (onBack set) serves a no-vault device — the damaged intro would misread it. */}
              <p className="text-body text-stone-600" data-restore-intro={intro}>
                {intro === 'cold' ? copy.restoreColdIntro : intro === 'lost' ? copy.restoreLostIntro : copy.restoreIntro}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-body text-stone-900" htmlFor={fileId}>
                {copy.restoreFileLabel}
              </label>
              {/* A REAL file input (council: labelled, never pointer-only). No `accept` filter — a
                  survivor's renamed/re-extensioned export must never be unpickable. Chromium's own style cuts a long
                  picked name inside the box with an ellipsis (`text-overflow: ellipsis`, which no page style overrides:
                  measured, RC19), so the name prints whole under the box. */}
              <input
                id={fileId}
                className="w-full cursor-pointer rounded-control border border-stone-300 bg-bg p-2 text-body text-stone-900 file:mr-3 file:cursor-pointer file:rounded-control file:border file:border-blue-ink file:bg-bg file:px-3 file:py-1.5 file:text-blue-ink focus:outline-2 focus:outline-offset-2 focus:outline-blue-ink"
                type="file"
                aria-invalid={fileError !== null}
                aria-describedby={fileError !== null ? fileErrId : undefined}
                onChange={(e) => void handleFilePick(e.target.files?.[0] ?? null)}
              />
              {fileName !== null && fileError === null && <p className="text-label break-all text-stone-600">{fileName}</p>}
              {fileError !== null && <FieldNote id={fileErrId}>{copy[fileError]}</FieldNote>}
              {(fileError === 'unlockNewerVersion' || fileError === 'restoreFileUnopenable') && <NewerVersionDoor />}
            </div>

            <div className={VAULT_ACTIONS}>
              <Button
                variant="primary"
                aria-disabled={fileName === null || fileError !== null}
                onClick={() => {
                  if (fileTextRef.current !== null && fileError === null) setStep('word')
                }}
              >
                {copy.flowNext}
              </Button>
              {/* The cold-entry door returns to ColdStart, and a replace returns to the unlock screen. The
                  `damaged` mount passes neither — its file step is the flow's first, with nowhere to go back to. */}
              {leave && (
                <Button variant="neutral" onClick={leave}>
                  {copy.flowBack}
                </Button>
              )}
            </div>
            {/* Below the row, never in it: that row stretches every child to a button's size. */}
            {onStartNew && <StartNewLink onStartNew={onStartNew} />}
          </section>
        )}

        {step === 'word' && (
          <section className="flex flex-col gap-6" data-restore-step="word">
            <div className="flex flex-col gap-2">
              <VaultHeading ref={headingRef}>{copy.recoverHeading}</VaultHeading>
              <p className="text-body text-stone-600">{copy.restoreWordIntro}</p>
            </div>

            <PassphraseField
              id={wordId}
              label={copy.recoverPassphraseLabel}
              value={word}
              onChange={(v) => {
                setWord(v)
                if (wordError !== null) setWordError(null) // forgive on re-edit (design law)
              }}
              autoComplete="off"
              reveal={reveal}
              onRevealChange={setReveal}
              showLabel={copy.passphraseShow}
              hideLabel={copy.passphraseHide}
              invalid={wordError !== null}
              describedBy={wordError !== null ? wordErrId : undefined}
              enterKeyHint="next"
              onEnter={() => {
                if (word !== '') setStep('setNew')
              }}
            >
              {wordError !== null && <FieldNote id={wordErrId}>{copy[wordError]}</FieldNote>}
            </PassphraseField>

            <div className={VAULT_ACTIONS}>
              <Button
                variant="primary"
                aria-disabled={word === ''}
                onClick={() => {
                  if (word !== '') setStep('setNew')
                }}
              >
                {copy.flowNext}
              </Button>
              <Button variant="neutral" onClick={() => setStep('file')}>
                {copy.flowBack}
              </Button>
            </div>

            {/* Fork C(i) on the restore surface: standing, never an alert. */}
            <p className="border-t border-stone-300 pt-4 text-label text-stone-600">{copy.restoreBothLostNote}</p>
          </section>
        )}

        {step === 'setNew' && (
          <PassphraseStep
            key="restore-new"
            heading={copy.recoverNewPassHeading}
            intro={copy.restoreNewPassIntro}
            submitLabel={copy.recoverNewPassButton}
            onSubmit={handleSetNew}
            onBack={() => {
              setPairError(null)
              setStep('word')
            }}
            announcer={announcer}
            externalError={pairError}
            onFieldEdit={() => setPairError(null)}
          />
        )}

        {/* The one ask before a stored plan is replaced (the cold start's "Start over" ask, copied): the button that keeps
            the plan comes first and holds the focus. */}
        {step === 'confirm' && (
          <section className="flex flex-col gap-6" data-restore-step="confirm">
            <VaultHeading>{copy.restoreHeading}</VaultHeading>
            <div role="alertdialog" aria-labelledby={askId} aria-describedby={warnId} className="flex flex-col gap-3">
              <p id={askId} className="text-body font-semibold text-stone-900">
                {copy.restoreReplaceAsk}
              </p>
              <p id={warnId} className="text-body text-stone-600">
                {copy.restoreReplaceWarn}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button variant="primary" autoFocus onClick={() => onCancel?.()}>
                  {copy.restoreReplaceNo}
                </Button>
                <Button variant="secondary" onClick={() => void runRestore()}>
                  {copy.restoreReplaceYes}
                </Button>
              </div>
            </div>
          </section>
        )}

        {step === 'restoring' && <VaultPending status={copy.securingStatus} />}

        {/* A restore that worked, and kept the other plan: news, never a refusal, so no alert. */}
        {step === 'kept' && (
          <section className="flex flex-col gap-6" data-restore-step="kept">
            <div className="flex flex-col gap-2">
              <VaultHeading ref={headingRef}>{copy.restoreKeptHeading}</VaultHeading>
              <p className="text-body text-stone-600">{copy.restoreKeptStored}</p>
            </div>
            <div className={VAULT_ACTIONS}>
              <Button
                variant="primary"
                onClick={() => {
                  setStep('opening')
                  void openRestored()
                }}
              >
                {copy.flowNext}
              </Button>
            </div>
          </section>
        )}

        {step === 'opening' && <VaultPending status={copy.restoringStatus} />}

        {step === 'error' && (
          <section className="flex flex-col gap-6" data-restore-step="error">
            <VaultHeading ref={headingRef}>{copy.restoreHeading}</VaultHeading>
            <FieldNote>{copy[opError]}</FieldNote>
            {/* No retry can change this one: only a newer version may open the plan stored here. */}
            {opError === 'restoreStoredUnopenable' && <NewerVersionDoor variant="primary" />}
            <div className={VAULT_ACTIONS}>
              {opError === 'restoreVaultExists' || opError === 'restoreReplaceChanged' ? (
                // vault-exists is NOT transient — a retry deterministically re-refuses (`refusesRestore`, backup.ts),
                // so the primary action matches the copy's own instruction: reload (re-probes fresh,
                // and the healthy vault routes to the unlock screen). Ultramode review 2026-07-02.
                <Button variant="primary" onClick={() => window.location.reload()}>
                  {copy.restoreRetry}
                </Button>
              ) : opError === 'restoreStoredUnopenable' ? null : (
                <Button variant="primary" onClick={() => void runRestore()}>
                  {copy.exportRetry}
                </Button>
              )}
              {/* A whole stored plan this build can't read: never back to the file step. Its intro calls the plan damaged, and
                  a file from another first Save chosen there would REPLACE it. Back leaves the flow, where there is a way out. */}
              {opError === 'restoreStoredUnopenable' ? (
                leave && (
                  <Button variant="neutral" onClick={leave}>
                    {copy.flowBack}
                  </Button>
                )
              ) : (
                <Button variant="neutral" onClick={() => setStep('file')}>
                  {copy.flowBack}
                </Button>
              )}
            </div>
          </section>
        )}
      </VaultCard>
    </VaultPage>
  )
}
