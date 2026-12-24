// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { RestoreFlow } from '../RestoreFlow'
import { copy } from '../copy'

/**
 * The restore-from-backup flow (SLICE 2, surface 4 — council Fork A). The session is mocked (the
 * crypto is a dynamic import); these tests own the surface behaviour — the REAL labelled file
 * input, the step machine, the seam-routed failure returns (each failure re-opens the step that
 * can fix it), the UI mirror of the negative-pairing guard (planted-fail: equal credentials never
 * reach `session.restore`), the happy path's restore → auto-unlock → onRestored handoff, and the
 * retry that re-attempts with the held inputs.
 */
const restore = vi.fn()
const unlock = vi.fn()
const lock = vi.fn(async () => undefined)
vi.mock('../vaultSession', () => ({
  getVaultSession: () => Promise.resolve({ restore, unlock, lock }),
}))

afterEach(() => {
  cleanup()
  restore.mockReset()
  unlock.mockReset()
  lock.mockClear()
})

// Floor-clearing credentials (proven against the real floor in vaultRoundTrip.test.ts).
const WORD = 'lattice harbor cinder vellum 48 thicket'
const NEW_PASS = 'plinth otter vivid casket 92 lampoon'
const FILE_TEXT = '{"format":"backnine-backup","formatVersion":1}'

const fileInput = () => screen.getByLabelText(copy.restoreFileLabel)
const nextBtn = () => screen.getByRole('button', { name: copy.flowNext })

/** Pick a backup file and wait for its name to render (file.text() is async). */
async function pickFile(text = FILE_TEXT, name = 'backup.json') {
  fireEvent.change(fileInput(), { target: { files: [new File([text], name)] } })
  await screen.findByText(name)
}

/** Drive file → word → set-new. */
async function reachSetNew() {
  await pickFile()
  fireEvent.click(nextBtn())
  await screen.findByText(copy.restoreWordIntro)
  fireEvent.change(screen.getByLabelText(copy.recoverPassphraseLabel), { target: { value: WORD } })
  fireEvent.click(nextBtn())
  await screen.findByRole('heading', { name: copy.recoverNewPassHeading })
}

/** Fill the reused PassphraseStep's two fields and submit. */
function submitNewPassphrase(value: string) {
  fireEvent.change(screen.getByLabelText(copy.passphraseLabel), { target: { value } })
  fireEvent.change(screen.getByLabelText(copy.passphraseConfirmLabel), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: copy.recoverNewPassButton }))
}

describe('RestoreFlow — the file and word steps', () => {
  it('renders a REAL labelled file input (never pointer-only), the honest damaged intro, and no premature error', () => {
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    expect(screen.getByRole('heading', { name: copy.restoreHeading })).toBeInTheDocument()
    expect(screen.getByText(copy.restoreIntro)).toBeInTheDocument()
    const input = fileInput()
    expect(input).toHaveAttribute('type', 'file')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('picking a file shows its name and Next advances to the word step with the standing C(i) line', async () => {
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await pickFile()
    fireEvent.click(nextBtn())
    await screen.findByText(copy.restoreWordIntro)
    expect(screen.getByRole('heading', { name: copy.recoverHeading })).toBeInTheDocument()
    expect(screen.getByText(copy.restoreBothLostNote)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('does not advance past the file step before a file is picked', () => {
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    fireEvent.click(nextBtn())
    expect(screen.getByRole('heading', { name: copy.restoreHeading })).toBeInTheDocument()
  })

  it('Back from the word step returns to the file step with the picked file intact', async () => {
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await pickFile()
    fireEvent.click(nextBtn())
    await screen.findByText(copy.restoreWordIntro)
    fireEvent.click(screen.getByRole('button', { name: copy.flowBack }))
    expect(screen.getByRole('heading', { name: copy.restoreHeading })).toBeInTheDocument()
    expect(screen.getByText('backup.json')).toBeInTheDocument()
  })
})

describe('RestoreFlow — the cold-entry restore door (optional onBack; the ColdStart wiped-device path)', () => {
  it('WITH onBack: the FILE step shows a quiet Back that fires onBack, and swaps to the no-vault intro', () => {
    const onBack = vi.fn()
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} onBack={onBack} />)
    // A cold entry serves a wiped/evicted NO-vault device — the honest opener, not the damaged wording.
    expect(screen.getByText(copy.restoreColdIntro)).toBeInTheDocument()
    expect(screen.queryByText(copy.restoreIntro)).toBeNull()
    // The file step is the flow's first, but the door gives it a way back to ColdStart.
    const back = screen.getByRole('button', { name: copy.flowBack })
    fireEvent.click(back)
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('WITHOUT onBack (the damaged mount): the FILE step has NO Back and keeps the damaged intro (byte-identical)', () => {
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    expect(screen.getByText(copy.restoreIntro)).toBeInTheDocument()
    expect(screen.queryByText(copy.restoreColdIntro)).toBeNull()
    // No Back on the file step (the word step's Back is a different step, reached only after a pick).
    expect(screen.queryByRole('button', { name: copy.flowBack })).toBeNull()
  })
})

describe('RestoreFlow — the way on with no backup (`onStartNew`): on the file step, and only when App passes it', () => {
  const link = () => screen.queryByRole('button', { name: copy.coldStartBegin })

  it('the link stands under the file step’s buttons, outside their row, and leaves by onStartNew', () => {
    const onStartNew = vi.fn()
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} onStartNew={onStartNew} />)
    expect(screen.getByText(copy.startNewPrompt, { exact: false })).toBeInTheDocument()
    expect(nextBtn().parentElement!.contains(link()), 'the row stretches its children to a button’s size').toBe(false)
    expect(nextBtn().compareDocumentPosition(link()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    fireEvent.click(link()!)
    expect(onStartNew).toHaveBeenCalledTimes(1)
    expect(restore).not.toHaveBeenCalled()
  })

  it('PLANTED-FAIL: without it there is no link: not over a damaged plan, not on the cold start’s mount, not over a replace', () => {
    const { rerender } = render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    expect(link()).toBeNull()
    expect(screen.queryByText(copy.startNewPrompt, { exact: false })).toBeNull()
    rerender(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} onBack={vi.fn()} />)
    expect(link()).toBeNull()
    rerender(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} replaces onCancel={vi.fn()} />)
    expect(link()).toBeNull()
  })

  it.each([
    { mount: 'the startup mount', replaces: false },
    { mount: 'the replace mount', replaces: true },
  ])('PLANTED-FAIL: on $mount, a stored plan the backup’s key opened ends that offer: its panel has no link and no way to the file step’s', async ({ replaces }) => {
    restore.mockResolvedValue({ ok: false, reason: 'stored-plan-unopenable' })
    const onCancel = vi.fn()
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} onStartNew={vi.fn()} {...(replaces ? { replaces, onCancel } : {})} />)
    expect(link(), '[non-vacuity] the file step offered it').not.toBeNull()
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    if (replaces) fireEvent.click(await screen.findByRole('button', { name: copy.restoreReplaceYes }))
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreStoredUnopenable)
    expect(link()).toBeNull()
    const back = screen.queryByRole('button', { name: copy.flowBack })
    expect(back !== null).toBe(replaces)
    if (back !== null) {
      fireEvent.click(back)
      expect(onCancel).toHaveBeenCalledTimes(1) // out of the flow
    }
    expect(document.querySelector('[data-restore-step="file"]')).toBeNull()
    expect(link()).toBeNull()
  })
})

describe('RestoreFlow — the one restore call and its seam-routed failures', () => {
  it('PLANTED-FAIL: a new passphrase equal to the recovery word bounces and session.restore is NEVER called', async () => {
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(WORD)
    const bounce = await screen.findByRole('alert')
    expect(bounce.textContent).toBe(copy.recoverEqualsError)
    expect(restore).not.toHaveBeenCalled()
  })

  it('the happy path: restore(fileText, word, checked) → unlock(newPass) → onRestored with NO notice', async () => {
    restore.mockResolvedValue({ ok: true })
    unlock.mockResolvedValue({ ok: true, readOnly: false })
    const onRestored = vi.fn()
    render(<RestoreFlow onRestored={onRestored} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1))
    expect(restore).toHaveBeenCalledWith(FILE_TEXT, WORD, expect.objectContaining({ value: NEW_PASS }))
    expect(unlock).toHaveBeenCalledWith(NEW_PASS)
    expect(onRestored).toHaveBeenCalledWith(null) // writable open — the banner stays empty
  })

  it('a READ-ONLY auto-unlock threads the unlockReadOnly notice (Fork C ii — the second consumer of the same unlock path, insight 020)', async () => {
    restore.mockResolvedValue({ ok: true })
    unlock.mockResolvedValue({ ok: true, readOnly: true })
    const onRestored = vi.fn()
    render(<RestoreFlow onRestored={onRestored} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1))
    expect(onRestored).toHaveBeenCalledWith('unlockReadOnly')
  })

  it('a wrong recovery word routes BACK TO THE WORD STEP with the GCM-ambiguous hedge on the field', async () => {
    restore.mockResolvedValue({ ok: false, reason: 'wrong-recovery-passphrase' })
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(copy.restoreWrongCredential)
    const wordField = screen.getByLabelText(copy.recoverPassphraseLabel)
    expect(wordField).toHaveAttribute('aria-invalid', 'true')
    expect(wordField).toHaveAttribute('aria-describedby', alert.id)
    // Forgiven the instant the word is re-edited (calm law).
    fireEvent.change(wordField, { target: { value: `${WORD}x` } })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a damaged file routes BACK TO THE FILE STEP steering to another copy; a newer file reads "newer app", never damaged', async () => {
    restore.mockResolvedValue({ ok: false, reason: 'file-damaged' })
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreFileDamaged)
    expect(screen.getByRole('heading', { name: copy.restoreHeading })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.newerVersionGet })).toBeNull() // a newer build is no cure for damage

    cleanup()
    restore.mockReset()
    restore.mockResolvedValue({ ok: false, reason: 'newer-version', got: 9 })
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockNewerVersion)
    expect(screen.getByRole('button', { name: copy.newerVersionGet })).toBeInTheDocument() // the door to that newer build
  })

  it('a file whose plan this build cannot read routes BACK TO THE FILE STEP in its own words, with the door to a newer version', async () => {
    restore.mockResolvedValue({ ok: false, reason: 'file-unopenable' })
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreFileUnopenable)
    expect(fileInput()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: copy.newerVersionGet })).toBeInTheDocument()
  })

  it('a STORED plan this build cannot read: the panel says nothing changed, with the newer version’s door and no Try again', async () => {
    restore.mockResolvedValue({ ok: false, reason: 'stored-plan-unopenable' })
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreStoredUnopenable)
    expect(screen.getByRole('button', { name: copy.newerVersionGet })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.exportRetry })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.restoreRetry })).toBeNull()
    // PLANTED-FAIL: no way back to the file step. The plan is whole, that step calls it damaged, and another first Save's
    // file chosen there would replace it.
    expect(screen.queryByRole('button', { name: copy.flowBack })).toBeNull()
  })

  it('the same refusal where the flow can be left: Back leaves it, never to the file step', async () => {
    restore.mockResolvedValue({ ok: false, reason: 'stored-plan-unopenable' })
    const onCancel = vi.fn()
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} replaces onCancel={onCancel} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    fireEvent.click(await screen.findByRole('button', { name: copy.restoreReplaceYes }))
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreStoredUnopenable)
    fireEvent.click(screen.getByRole('button', { name: copy.flowBack }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(document.querySelector('input[type="file"]')).toBeNull()
  })

  it('an operational failure lands on the error panel; Try again RE-ATTEMPTS with the held inputs', async () => {
    restore.mockResolvedValueOnce({ ok: false, reason: 'quota' })
    restore.mockResolvedValueOnce({ ok: true })
    unlock.mockResolvedValue({ ok: true, readOnly: false })
    const onRestored = vi.fn()
    render(<RestoreFlow onRestored={onRestored} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect((await screen.findByRole('alert')).textContent).toBe(copy.saveErrorQuota)
    fireEvent.click(screen.getByRole('button', { name: copy.exportRetry }))
    await waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1))
    expect(restore).toHaveBeenCalledTimes(2)
  })

  it('a vault-exists TOCTOU refusal gets its own calm copy AND a reload CTA — never a futile Try-again loop', async () => {
    restore.mockResolvedValue({ ok: false, reason: 'vault-exists' })
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreVaultExists)
    // vault-exists is deterministic (a retry re-refuses forever) — the primary action must match
    // the copy's own "Reload the page" instruction, not offer a retry that cannot succeed.
    expect(screen.getByRole('button', { name: copy.restoreRetry })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.exportRetry })).toBeNull()
  })

  it('transient operational arms (quota) keep the Try-again CTA — only vault-exists swaps to reload', async () => {
    restore.mockResolvedValue({ ok: false, reason: 'quota' })
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect((await screen.findByRole('alert')).textContent).toBe(copy.saveErrorQuota)
    expect(screen.getByRole('button', { name: copy.exportRetry })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.restoreRetry })).toBeNull()
  })

  it('a committed restore whose auto-unlock refuses falls back to the unlock screen (the vault is healthy)', async () => {
    restore.mockResolvedValue({ ok: true })
    unlock.mockResolvedValue({ ok: false, reason: 'not-locked' })
    const onExitToUnlock = vi.fn()
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={onExitToUnlock} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await waitFor(() => expect(onExitToUnlock).toHaveBeenCalledTimes(1))
  })

  it('PLANTED-FAIL: an auto-unlock that needs a recovery word again never opens the plan: the session is locked, then the unlock screen', async () => {
    restore.mockResolvedValue({ ok: true })
    unlock.mockResolvedValue({ ok: true, readOnly: false, needsRecoveryWord: true })
    const onRestored = vi.fn()
    const onExitToUnlock = vi.fn()
    render(<RestoreFlow onRestored={onRestored} onExitToUnlock={onExitToUnlock} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await waitFor(() => expect(onExitToUnlock).toHaveBeenCalledTimes(1))
    expect(lock, 'an unlocked session refuses the next unlock').toHaveBeenCalledTimes(1)
    expect(onRestored).not.toHaveBeenCalled()
  })

  it('a committed restore whose auto-unlock THROWS also falls back to the unlock screen — NEVER "Saving didn’t finish"', async () => {
    // The restore COMMITTED; a thrown post-commit unlock (rethrown programming error / transient
    // read) must not be misbucketed into the pre-commit catch and mislabel a durable write as
    // unfinished (the calm-but-wrong durability claim — ultramode review 2026-07-02).
    restore.mockResolvedValue({ ok: true })
    unlock.mockRejectedValue(new Error('transient read'))
    const onExitToUnlock = vi.fn()
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={onExitToUnlock} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await waitFor(() => expect(onExitToUnlock).toHaveBeenCalledTimes(1))
    expect(screen.queryByText(copy.saveErrorFailed)).toBeNull()
  })
})

describe('RestoreFlow — the store kept the plan already saved here (`kept`): he is told before it opens', () => {
  async function reachKept(onRestored = vi.fn(), onExitToUnlock = vi.fn()) {
    restore.mockResolvedValue({ ok: true, kept: 'stored' })
    render(<RestoreFlow onRestored={onRestored} onExitToUnlock={onExitToUnlock} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await screen.findByRole('heading', { name: copy.restoreKeptHeading })
  }

  it('PLANTED-FAIL: the sentence stands with the focus on its heading, as news and not an alert, and the plan is NOT opened yet', async () => {
    const onRestored = vi.fn()
    await reachKept(onRestored)
    expect(screen.getByRole('heading', { name: copy.restoreKeptHeading })).toHaveFocus()
    // Drawn on the card, and spoken by the live region.
    expect(screen.getAllByText(copy.restoreKeptStored).length).toBeGreaterThan(0)
    expect(document.querySelector('[data-restore-step="kept"]')).toHaveTextContent(copy.restoreKeptStored)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(unlock).not.toHaveBeenCalled()
    expect(onRestored).not.toHaveBeenCalled()
  })

  it('the press opens the plan ONCE, under "Opening your plan…", and hands it over with no notice (a notice makes it view-only)', async () => {
    let open = (_: unknown): void => undefined
    unlock.mockReturnValue(new Promise((resolve) => (open = resolve)))
    const onRestored = vi.fn()
    await reachKept(onRestored)
    fireEvent.click(nextBtn())
    await waitFor(() => expect(unlock).toHaveBeenCalledTimes(1))
    expect(unlock).toHaveBeenCalledWith(NEW_PASS)
    expect(screen.queryByRole('button', { name: copy.flowNext }), 'no second press while it opens').toBeNull()
    expect(screen.getAllByText(copy.restoringStatus).length).toBeGreaterThan(0)
    expect(screen.queryByText(copy.securingStatus)).toBeNull()
    open({ ok: true, readOnly: false })
    await waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1))
    expect(onRestored).toHaveBeenCalledWith(null)
    expect(restore).toHaveBeenCalledTimes(1)
  })

  it('an open that throws ends at the unlock screen, never "Saving didn’t finish"', async () => {
    unlock.mockRejectedValue(new Error('transient read'))
    const onExitToUnlock = vi.fn()
    await reachKept(vi.fn(), onExitToUnlock)
    fireEvent.click(nextBtn())
    await waitFor(() => expect(onExitToUnlock).toHaveBeenCalledTimes(1))
    expect(screen.queryByText(copy.saveErrorFailed)).toBeNull()
  })
})

describe('RestoreFlow — over a plan found damaged (`replaces`): one ask before anything is replaced', () => {
  const ask = () => screen.queryByRole('alertdialog', { name: copy.restoreReplaceAsk })
  const keep = () => screen.getByRole('button', { name: copy.restoreReplaceNo })
  const replace = () => screen.getByRole('button', { name: copy.restoreReplaceYes })

  async function reachAsk(onCancel = vi.fn(), onRestored = vi.fn()) {
    render(<RestoreFlow replaces onRestored={onRestored} onExitToUnlock={vi.fn()} onCancel={onCancel} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await screen.findByRole('alertdialog')
  }

  it('the file step keeps the damaged intro and its Back leaves by onCancel', () => {
    const onCancel = vi.fn()
    render(<RestoreFlow replaces onRestored={vi.fn()} onExitToUnlock={vi.fn()} onCancel={onCancel} />)
    expect(screen.getByText(copy.restoreIntro)).toBeInTheDocument()
    expect(screen.queryByText(copy.restoreColdIntro)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: copy.flowBack }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('PLANTED-FAIL: from a card where one credential is left (`lost`) the intro never calls the saved plan damaged, and the ask still stands', async () => {
    render(<RestoreFlow replaces lost onRestored={vi.fn()} onExitToUnlock={vi.fn()} onCancel={vi.fn()} />)
    expect(screen.getByText(copy.restoreLostIntro)).toBeInTheDocument()
    expect(screen.queryByText(copy.restoreIntro)).toBeNull()
    expect(copy.restoreLostIntro).not.toMatch(/damag|can’t read/i)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect(await screen.findByRole('alertdialog', { name: copy.restoreReplaceAsk })).toBeInTheDocument()
    expect(restore).not.toHaveBeenCalled()
  })

  it('PLANTED-FAIL: the ask stands before any restore call; it says what goes, and the button that keeps the plan comes first and holds the focus', async () => {
    await reachAsk()
    expect(restore).not.toHaveBeenCalled()
    expect(ask()).toHaveAccessibleDescription(copy.restoreReplaceWarn)
    expect(within(ask()!).getAllByRole('button')).toEqual([keep(), replace()])
    expect(keep()).toHaveFocus()
  })

  it('PLANTED-FAIL: "Keep the saved plan" leaves by onCancel and restore is NEVER called', async () => {
    const onCancel = vi.fn()
    await reachAsk(onCancel)
    fireEvent.click(keep())
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(restore).not.toHaveBeenCalled()
  })

  it('"Replace the saved plan" calls restore ONCE with the held inputs, then opens the plan', async () => {
    restore.mockResolvedValue({ ok: true })
    unlock.mockResolvedValue({ ok: true, readOnly: false })
    const onRestored = vi.fn()
    await reachAsk(vi.fn(), onRestored)
    fireEvent.click(replace())
    await waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1))
    expect(restore).toHaveBeenCalledTimes(1)
    expect(restore).toHaveBeenCalledWith(FILE_TEXT, WORD, expect.objectContaining({ value: NEW_PASS }))
  })

  it('open in another tab: its own words (save a change THERE), and Try again re-runs the held inputs until that Save lands', async () => {
    // The store's own order (session.test.ts, "while another tab has the plan open"): that tab stays open throughout, so
    // it is asked about first every time, and the answer changes only once its Save has changed the stored plan.
    restore.mockResolvedValueOnce({ ok: false, reason: 'open-in-another-tab' })
    restore.mockResolvedValueOnce({ ok: false, reason: 'open-in-another-tab' }) // tried again with nothing saved there
    restore.mockResolvedValueOnce({ ok: false, reason: 'vault-exists' }) // saved there, and that tab is still open
    await reachAsk()
    fireEvent.click(replace())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreOpenElsewhere)
    fireEvent.click(screen.getByRole('button', { name: copy.exportRetry }))
    await waitFor(() => expect(restore).toHaveBeenCalledTimes(2))
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreOpenElsewhere)
    fireEvent.click(screen.getByRole('button', { name: copy.exportRetry }))
    await waitFor(() => expect(restore).toHaveBeenCalledTimes(3))
    // The plan is there to open: this flow's own words for it, and a reload in place of a retry that would refuse again.
    expect((await screen.findByRole('alert')).textContent).toBe(copy.restoreReplaceChanged)
    expect(screen.getByRole('button', { name: copy.restoreRetry })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.exportRetry })).toBeNull()
  })

  it('WITHOUT `replaces` there is no ask: the new passphrase goes straight to the restore', async () => {
    restore.mockResolvedValue({ ok: false, reason: 'quota' })
    render(<RestoreFlow onRestored={vi.fn()} onExitToUnlock={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await screen.findByRole('alert')
    expect(ask()).toBeNull()
    expect(restore).toHaveBeenCalledTimes(1)
  })
})
