// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { UnlockScreen } from '../UnlockScreen'
import { copy } from '../copy'
import { CURRENT_SCHEMA_VERSION } from '@shared/model'

/**
 * The decrypt-on-return Unlock screen (SLICE 2, surface 1). The crypto is a DYNAMIC import inside the
 * handler, so the whole session is mocked; these tests own the pure surface behaviour — the calm
 * chrome, the show/hide toggle, the honesty-critical failure→copy mapping (via describeUnlockFailure),
 * the non-dangling error association (insight 051 — the unlock field has NO help text, so its
 * aria-describedby is a single id and exact equality is the right assertion), and the success handoff.
 */
const unlock = vi.fn()
vi.mock('../vaultSession', () => ({
  getVaultSession: () => Promise.resolve({ unlock }),
}))

afterEach(() => {
  cleanup()
  unlock.mockReset()
})

const field = () => screen.getByLabelText(copy.unlockLabel)
const openBtn = () => screen.getByRole('button', { name: copy.unlockButton })

describe('UnlockScreen — the returning-user door', () => {
  it('renders the calm chrome: welcome heading, intro, passphrase field, open button', () => {
    render(<UnlockScreen onUnlocked={vi.fn()} />)
    expect(screen.getByRole('heading', { name: copy.unlockHeading })).toBeInTheDocument()
    expect(screen.getByText(copy.unlockIntro)).toBeInTheDocument()
    expect(field()).toBeInTheDocument()
    expect(openBtn()).toBeInTheDocument()
  })

  it('the passphrase is masked by default; the show/hide toggle flips the input type + aria-pressed', () => {
    render(<UnlockScreen onUnlocked={vi.fn()} />)
    expect(field()).toHaveAttribute('type', 'password')
    fireEvent.click(screen.getByRole('button', { name: copy.passphraseShow }))
    expect(field()).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: copy.passphraseHide })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: copy.passphraseHide }))
    expect(field()).toHaveAttribute('type', 'password')
  })

  it('a successful WRITABLE unlock passes the raw passphrase to the session and hands off with NO notice', async () => {
    unlock.mockResolvedValue({ ok: true, readOnly: false })
    const onUnlocked = vi.fn()
    render(<UnlockScreen onUnlocked={onUnlocked} />)
    fireEvent.change(field(), { target: { value: 'plinth otter vivid casket 92' } })
    fireEvent.click(openBtn())
    await waitFor(() => expect(onUnlocked).toHaveBeenCalledTimes(1))
    expect(unlock).toHaveBeenCalledWith('plinth otter vivid casket 92')
    expect(onUnlocked).toHaveBeenCalledWith(null) // writable open — the banner stays empty
  })

  it('a READ-ONLY open (2nd tab holds the writer) is a SUCCESS that hands off the unlockReadOnly notice (Fork C ii)', async () => {
    unlock.mockResolvedValue({ ok: true, readOnly: true })
    const onUnlocked = vi.fn()
    render(<UnlockScreen onUnlocked={onUnlocked} />)
    fireEvent.change(field(), { target: { value: 'plinth otter vivid casket 92' } })
    fireEvent.click(openBtn())
    await waitFor(() => expect(onUnlocked).toHaveBeenCalledTimes(1))
    // The seam's verdict rides up for App's standing banner — never dropped, never an error.
    expect(onUnlocked).toHaveBeenCalledWith('unlockReadOnly')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a wrong passphrase shows the GCM-ambiguous copy, reachable ON the field (aria-invalid + non-dangling describedby)', async () => {
    unlock.mockResolvedValue({ ok: false, reason: 'wrong-passphrase' })
    render(<UnlockScreen onUnlocked={vi.fn()} />)
    fireEvent.change(field(), { target: { value: 'wrong' } })
    fireEvent.click(openBtn())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(copy.unlockWrongCredential) // typo-first, never "corrupt"
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    // No help text on this field ⇒ describedby is exactly the alert id (a dangling ref would fail here).
    expect(field()).toHaveAttribute('aria-describedby', alert.id)
  })

  it('maps the honesty-critical arms through the seam: data-damaged and newer-version get their OWN calm copy (never conflated)', async () => {
    unlock.mockResolvedValue({ ok: false, reason: 'data-damaged', remedy: 'restore', detail: 'model ciphertext failed authentication' })
    render(<UnlockScreen onUnlocked={vi.fn()} />)
    fireEvent.change(field(), { target: { value: 'x' } })
    fireEvent.click(openBtn())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockDataDamaged)
    expect(screen.queryByRole('button', { name: copy.newerVersionGet })).toBeNull() // a newer build is no cure for damage

    cleanup()
    unlock.mockReset()
    unlock.mockResolvedValue({ ok: false, reason: 'newer-version', got: CURRENT_SCHEMA_VERSION + 1 })
    render(<UnlockScreen onUnlocked={vi.fn()} />)
    fireEvent.change(field(), { target: { value: 'x' } })
    fireEvent.click(openBtn())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockNewerVersion)
    // The face names a newer version, so it carries the door to one (insight 054), beside the alert and never inside it.
    expect(screen.getByRole('button', { name: copy.newerVersionGet })).toBeInTheDocument()
    // Forgiven on re-edit, and the door goes with the sentence.
    fireEvent.change(field(), { target: { value: 'xy' } })
    expect(screen.queryByRole('button', { name: copy.newerVersionGet })).toBeNull()
  })

  describe('the restore door — on the proven-damaged face only', () => {
    const restoreDoor = () => screen.queryByRole('button', { name: copy.coldStartRestoreAction })
    const newerDoor = () => screen.queryByRole('button', { name: copy.newerVersionGet })
    async function failWith(result: object, onRestoreBackup?: () => void) {
      unlock.mockResolvedValue({ ok: false, ...result })
      render(<UnlockScreen onUnlocked={vi.fn()} {...(onRestoreBackup ? { onRestoreBackup } : {})} />)
      expect(restoreDoor(), 'no door before an attempt').toBeNull()
      fireEvent.change(field(), { target: { value: 'x' } })
      fireEvent.click(openBtn())
      return screen.findByRole('alert')
    }

    it('a plan proven damaged carries it, beside the alert and never inside it; a re-edit takes it away', async () => {
      const onRestoreBackup = vi.fn()
      const alert = await failWith({ reason: 'data-damaged', remedy: 'restore', detail: '' }, onRestoreBackup)
      expect(alert.textContent).toBe(copy.unlockDataDamaged)
      const door = restoreDoor()!
      expect(alert.contains(door)).toBe(false)
      expect(newerDoor()).toBeNull()
      fireEvent.click(door)
      expect(onRestoreBackup).toHaveBeenCalledTimes(1)
      expect(onRestoreBackup).toHaveBeenCalledWith(false) // the store never said the plan may be deleted
      fireEvent.change(field(), { target: { value: 'xy' } })
      expect(restoreDoor()).toBeNull()
    })

    it('without its destination the door is not drawn (never a dead button)', async () => {
      expect((await failWith({ reason: 'data-damaged', remedy: 'restore', detail: '' })).textContent).toBe(copy.unlockDataDamaged)
      expect(restoreDoor()).toBeNull()
    })

    it('PLANTED-FAIL: a plan this build cannot decode gets the newer version’s door and NO restore', async () => {
      const alert = await failWith({ reason: 'data-damaged', remedy: 'newer-version', detail: '' }, vi.fn())
      expect(alert.textContent).toBe(copy.unlockDataUnopenable)
      expect(newerDoor()).toBeInTheDocument()
      expect(restoreDoor()).toBeNull()
    })

    it('PLANTED-FAIL: a refused passphrase gets neither door (it cannot tell a typo from damage)', async () => {
      const alert = await failWith({ reason: 'wrong-passphrase' }, vi.fn())
      expect(alert.textContent).toBe(copy.unlockWrongCredential)
      expect(restoreDoor()).toBeNull()
      expect(newerDoor()).toBeNull()
    })
  })

  describe('the way on with no backup — only where the store says no build could ever read the plan', () => {
    const link = () => screen.queryByRole('button', { name: copy.coldStartBegin })
    /** Every face here HAS the destination, so an absent link is the face's own refusal to draw it. */
    async function failWith(result: object) {
      unlock.mockResolvedValue({ ok: false, ...result })
      const onStartNew = vi.fn()
      const onRestoreBackup = vi.fn()
      render(<UnlockScreen onUnlocked={vi.fn()} onRestoreBackup={onRestoreBackup} onStartNew={onStartNew} />)
      expect(link(), 'no link before an attempt').toBeNull()
      fireEvent.change(field(), { target: { value: 'x' } })
      fireEvent.click(openBtn())
      return { alert: await screen.findByRole('alert'), onStartNew, onRestoreBackup }
    }

    it('a plan nothing can read: the lead-in and a quiet link under the restore button, outside the alert; a re-edit takes both away', async () => {
      const { alert, onStartNew, onRestoreBackup } = await failWith({ reason: 'data-damaged', remedy: 'restore', canStartNew: true, detail: '' })
      expect(alert.textContent).toBe(copy.unlockDataDamaged)
      expect(screen.getByText(copy.startNewPrompt, { exact: false })).toBeInTheDocument()
      expect(alert.contains(link())).toBe(false)
      expect(link()).not.toHaveAttribute('data-variant') // a link, never a peer of the restore button
      const restoreButton = screen.getByRole('button', { name: copy.coldStartRestoreAction })
      expect(restoreButton.compareDocumentPosition(link()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      fireEvent.click(link()!)
      expect(onStartNew).toHaveBeenCalledTimes(1)
      expect(onRestoreBackup).not.toHaveBeenCalled()
      fireEvent.click(restoreButton)
      expect(onRestoreBackup).toHaveBeenCalledWith(true)
      fireEvent.change(field(), { target: { value: 'xy' } })
      expect(link()).toBeNull()
      expect(screen.queryByText(copy.startNewPrompt, { exact: false })).toBeNull()
    })

    it.each([
      { face: 'a whole plan beside a lost wrap', result: { reason: 'data-damaged', remedy: 'restore', canStartNew: false, detail: '' }, says: copy.unlockDataDamaged },
      { face: 'a plan this build cannot decode', result: { reason: 'data-damaged', remedy: 'newer-version', canStartNew: false, detail: '' }, says: copy.unlockDataUnopenable },
      // The store never answers this; the face refuses it by its own words too.
      { face: 'the same, whatever the store says beside it', result: { reason: 'data-damaged', remedy: 'newer-version', canStartNew: true, detail: '' }, says: copy.unlockDataUnopenable },
      { face: 'a refused passphrase', result: { reason: 'wrong-passphrase' }, says: copy.unlockWrongCredential },
      { face: 'a plan a newer version saved', result: { reason: 'newer-version', got: CURRENT_SCHEMA_VERSION + 1 }, says: copy.unlockNewerVersion },
    ])('PLANTED-FAIL: $face gets no link', async ({ result, says }) => {
      const { alert } = await failWith(result)
      expect(alert.textContent).toBe(says)
      expect(link()).toBeNull()
      expect(screen.queryByText(copy.startNewPrompt, { exact: false })).toBeNull()
    })

    it('without its destination the link is not drawn (never a dead link)', async () => {
      unlock.mockResolvedValue({ ok: false, reason: 'data-damaged', remedy: 'restore', canStartNew: true, detail: '' })
      render(<UnlockScreen onUnlocked={vi.fn()} />)
      fireEvent.change(field(), { target: { value: 'x' } })
      fireEvent.click(openBtn())
      expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockDataDamaged)
      expect(link()).toBeNull()
    })
  })

  describe('the last credential (`lost`): the stored recovery wrap is gone', () => {
    const restoreControls = () => screen.queryAllByRole('button', { name: copy.coldStartRestoreAction })
    const leadIn = () => screen.queryByText(copy.lostRestorePrompt, { exact: false })
    async function failWith(result: object) {
      unlock.mockResolvedValue({ ok: false, ...result })
      const onRestoreBackup = vi.fn()
      render(<UnlockScreen lost="recovery-word" onUnlocked={vi.fn()} onForgot={vi.fn()} onRestoreBackup={onRestoreBackup} />)
      fireEvent.change(field(), { target: { value: 'x' } })
      fireEvent.click(openBtn())
      return { alert: await screen.findByRole('alert'), onRestoreBackup }
    }

    it('says so, draws no link to the recovery word, and offers the restore quietly from the start', () => {
      const onRestoreBackup = vi.fn()
      render(<UnlockScreen lost="recovery-word" onUnlocked={vi.fn()} onForgot={vi.fn()} onRestoreBackup={onRestoreBackup} />)
      expect(screen.getByText(copy.unlockLostRecoveryIntro)).toBeInTheDocument()
      expect(screen.queryByText(copy.unlockIntro)).toBeNull()
      expect(screen.queryByRole('button', { name: copy.unlockForgot })).toBeNull()
      expect(leadIn()).toBeInTheDocument()
      expect(restoreControls()).toHaveLength(1)
      expect(restoreControls()[0]).not.toHaveAttribute('data-variant') // a link, never a peer of Open
      fireEvent.click(restoreControls()[0]!)
      expect(onRestoreBackup).toHaveBeenCalledWith(false)
    })

    it('a refused passphrase never sends him to the recovery word, drawn or spoken; the link stays', async () => {
      const { alert } = await failWith({ reason: 'wrong-passphrase' })
      expect(alert.textContent).toBe(copy.unlockWrongOnlyCredential)
      expect(screen.queryByText(copy.unlockWrongCredential)).toBeNull()
      expect(restoreControls()).toHaveLength(1)
      expect(leadIn()).toBeInTheDocument()
    })

    it('PLANTED-FAIL: a plan proven damaged draws ONE restore control: the alert’s own button', async () => {
      const { alert } = await failWith({ reason: 'data-damaged', remedy: 'restore', canStartNew: false, detail: '' })
      expect(alert.textContent).toBe(copy.unlockDataDamaged)
      expect(restoreControls()).toHaveLength(1)
      expect(restoreControls()[0]).toHaveAttribute('data-variant', 'secondary')
      expect(leadIn()).toBeNull()
    })

    it.each([
      { face: 'a plan this build cannot decode', result: { reason: 'data-damaged', remedy: 'newer-version', canStartNew: false, detail: '' }, says: copy.unlockDataUnopenable },
      { face: 'a plan a newer version saved', result: { reason: 'newer-version', got: CURRENT_SCHEMA_VERSION + 1 }, says: copy.unlockNewerVersion },
    ])('PLANTED-FAIL: $face gets no restore: it cannot work there', async ({ result, says }) => {
      expect((await failWith(result)).alert.textContent).toBe(says)
      expect(restoreControls()).toHaveLength(0)
      expect(leadIn()).toBeNull()
    })
  })

  it('PLANTED-FAIL: a plan that opened with no recovery word goes to `onNeedsRecoveryWord`, never `onUnlocked`, on the plain card too', async () => {
    unlock.mockResolvedValue({ ok: true, readOnly: false, needsRecoveryWord: true })
    const onUnlocked = vi.fn()
    const onNeedsRecoveryWord = vi.fn()
    render(<UnlockScreen onUnlocked={onUnlocked} onNeedsRecoveryWord={onNeedsRecoveryWord} />)
    fireEvent.change(field(), { target: { value: 'plinth otter vivid casket 92' } })
    fireEvent.click(openBtn())
    await waitFor(() => expect(onNeedsRecoveryWord).toHaveBeenCalledTimes(1))
    expect(onUnlocked).not.toHaveBeenCalled()
  })

  it('this credential’s record was lost while the card stood: not damage, and a reload to the card that can open the plan', async () => {
    unlock.mockResolvedValue({ ok: false, reason: 'other-credential' })
    render(<UnlockScreen onUnlocked={vi.fn()} onRestoreBackup={vi.fn()} />)
    fireEvent.change(field(), { target: { value: 'x' } })
    fireEvent.click(openBtn())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockStoreChanged)
    expect(screen.getByRole('button', { name: copy.restoreRetry })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.coldStartRestoreAction })).toBeNull()
  })

  it('a THROWN unlock surfaces the calm generic — never "damaged" — and the remounted form regains heading focus', async () => {
    unlock.mockRejectedValue(new Error('boom'))
    render(<UnlockScreen onUnlocked={vi.fn()} />)
    fireEvent.change(field(), { target: { value: 'x' } })
    fireEvent.click(openBtn())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(copy.unlockGeneric)
    // The busy→form return re-anchors focus on the heading (the form unmounted into the pending
    // panel, dropping focus to <body>) — a keyboard retry must not start from the top of the page.
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: copy.unlockHeading })),
    )
  })

  it('forgives the error the instant the field is re-edited (calm: silent while typing)', async () => {
    unlock.mockResolvedValue({ ok: false, reason: 'wrong-passphrase' })
    render(<UnlockScreen onUnlocked={vi.fn()} />)
    fireEvent.change(field(), { target: { value: 'wrong' } })
    fireEvent.click(openBtn())
    await screen.findByRole('alert')
    fireEvent.change(field(), { target: { value: 'wrong2' } })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(field()).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('shows the forgot-passphrase route ONLY when its destination exists (never a dead link)', () => {
    const { rerender } = render(<UnlockScreen onUnlocked={vi.fn()} />)
    expect(screen.queryByRole('button', { name: copy.unlockForgot })).toBeNull()
    const onForgot = vi.fn()
    rerender(<UnlockScreen onUnlocked={vi.fn()} onForgot={onForgot} />)
    fireEvent.click(screen.getByRole('button', { name: copy.unlockForgot }))
    expect(onForgot).toHaveBeenCalledTimes(1)
  })

  it('does not attempt an unlock on an empty passphrase', () => {
    render(<UnlockScreen onUnlocked={vi.fn()} />)
    fireEvent.click(openBtn())
    expect(unlock).not.toHaveBeenCalled()
  })
})
