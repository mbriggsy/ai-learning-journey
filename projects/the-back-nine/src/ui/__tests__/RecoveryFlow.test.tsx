// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { RecoveryFlow } from '../RecoveryFlow'
import { copy } from '../copy'

/**
 * The forgot-passphrase recovery flow (SLICE 2, surface 3). The session is mocked (the crypto is a
 * dynamic import inside the handlers); these tests own the surface behaviour — the word-step chrome
 * with the STANDING both-lost line (Fork C(i)), the failure→copy mapping through the shared seam,
 * the mandatory set-new advance, and above all the NEGATIVE-PAIRING GUARD: on this path the UI is
 * the SOLE gate (the session holds only the recovery KEY, not the plaintext — insight 049's
 * documented residual), so its planted-fail test is the honesty-critical one: equal credentials
 * must bounce WITHOUT the re-mint ever being attempted.
 *
 * The set-new step drives the REAL `PassphraseStep` → `evaluatePassphrase` (zxcvbn floor), so the
 * new-passphrase strings must clear the real floor — the two dev-vault credentials are used because
 * `vaultRoundTrip.test.ts` already proves they do.
 */
const recoveryUnlock = vi.fn()
const setNewPassphrase = vi.fn()
const lock = vi.fn()
vi.mock('../vaultSession', () => ({
  getVaultSession: () => Promise.resolve({ recoveryUnlock, setNewPassphrase, lock }),
}))

afterEach(() => {
  cleanup()
  recoveryUnlock.mockReset()
  setNewPassphrase.mockReset()
  lock.mockReset()
})

// Floor-clearing credentials (proven against the real floor in vaultRoundTrip.test.ts).
const WORD = 'lattice harbor cinder vellum 48 thicket'
const NEW_PASS = 'plinth otter vivid casket 92 lampoon'

const wordField = () => screen.getByLabelText(copy.recoverPassphraseLabel)
const openBtn = () => screen.getByRole('button', { name: copy.recoverButton })

/** Drive the word step to a successful recovery unlock and land on set-new. */
async function reachSetNew() {
  recoveryUnlock.mockResolvedValue({ ok: true })
  fireEvent.change(wordField(), { target: { value: WORD } })
  fireEvent.click(openBtn())
  await screen.findByRole('heading', { name: copy.recoverNewPassHeading })
}

/** Fill the reused PassphraseStep's two fields and submit the set-new step. */
function submitNewPassphrase(value: string) {
  fireEvent.change(screen.getByLabelText(copy.passphraseLabel), { target: { value } })
  fireEvent.change(screen.getByLabelText(copy.passphraseConfirmLabel), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: copy.recoverNewPassButton }))
}

describe('RecoveryFlow — the word step', () => {
  it('renders the calm chrome AND the standing both-lost line (always present, never an alert)', () => {
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    expect(screen.getByRole('heading', { name: copy.recoverHeading })).toBeInTheDocument()
    expect(screen.getByText(copy.recoverIntro)).toBeInTheDocument()
    expect(wordField()).toBeInTheDocument()
    expect(openBtn()).toBeInTheDocument()
    // Fork C(i): the both-lost line is STANDING content on the surface, not conditional error copy.
    const note = screen.getByText(copy.recoverBothLostNote)
    expect(note).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('Back exits to the unlock screen WITHOUT locking (nothing was unlocked yet)', () => {
    const onExit = vi.fn()
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={onExit} />)
    fireEvent.click(screen.getByRole('button', { name: copy.flowBack }))
    expect(onExit).toHaveBeenCalledTimes(1)
    expect(lock).not.toHaveBeenCalled()
  })

  it('does not attempt a recovery unlock on an empty word', () => {
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    fireEvent.click(openBtn())
    expect(recoveryUnlock).not.toHaveBeenCalled()
  })

  it('a wrong recovery word maps through the shared seam to the GCM-ambiguous copy, wired onto the field', async () => {
    recoveryUnlock.mockResolvedValue({ ok: false, reason: 'wrong-recovery-passphrase' })
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    fireEvent.change(wordField(), { target: { value: 'wrong' } })
    fireEvent.click(openBtn())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(copy.unlockWrongCredential) // typo-first, never "corrupt"
    expect(wordField()).toHaveAttribute('aria-invalid', 'true')
    expect(wordField()).toHaveAttribute('aria-describedby', alert.id)
    // Forgiven the instant the field is re-edited (calm law).
    fireEvent.change(wordField(), { target: { value: 'wrong2' } })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a plan saved by a newer build says so on the word field, with the door to that build: never "damaged"', async () => {
    recoveryUnlock.mockResolvedValue({ ok: false, reason: 'newer-version', got: 99 })
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    fireEvent.change(wordField(), { target: { value: WORD } })
    fireEvent.click(openBtn())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockNewerVersion)
    expect(screen.getByRole('button', { name: copy.newerVersionGet })).toBeInTheDocument()
  })

  it.each([
    { face: 'a plan proven damaged', result: { reason: 'data-damaged', remedy: 'restore', detail: '' }, says: copy.unlockDataDamaged, restore: true, newer: false },
    { face: 'PLANTED-FAIL: a plan this build cannot decode', result: { reason: 'data-damaged', remedy: 'newer-version', detail: '' }, says: copy.unlockDataUnopenable, restore: false, newer: true },
    { face: 'PLANTED-FAIL: a refused word', result: { reason: 'wrong-recovery-passphrase' }, says: copy.unlockWrongCredential, restore: false, newer: false },
  ])('$face: the restore door is drawn $restore, the newer version’s $newer', async ({ result, says, restore, newer }) => {
    recoveryUnlock.mockResolvedValue({ ok: false, ...result })
    const onRestoreBackup = vi.fn()
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} onRestoreBackup={onRestoreBackup} />)
    fireEvent.change(wordField(), { target: { value: WORD } })
    fireEvent.click(openBtn())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(says)
    expect(screen.queryByRole('button', { name: copy.newerVersionGet }) !== null).toBe(newer)
    const door = screen.queryByRole('button', { name: copy.coldStartRestoreAction })
    expect(door !== null).toBe(restore)
    if (door === null) return
    expect(alert.contains(door)).toBe(false)
    fireEvent.click(door)
    expect(onRestoreBackup).toHaveBeenCalledTimes(1)
  })

  it.each([
    { face: 'a plan nothing can read', result: { reason: 'data-damaged', remedy: 'restore', canStartNew: true, detail: '' }, says: copy.unlockDataDamaged, link: true },
    { face: 'PLANTED-FAIL: a whole plan beside a lost wrap', result: { reason: 'data-damaged', remedy: 'restore', canStartNew: false, detail: '' }, says: copy.unlockDataDamaged, link: false },
    { face: 'PLANTED-FAIL: a plan this build cannot decode', result: { reason: 'data-damaged', remedy: 'newer-version', canStartNew: false, detail: '' }, says: copy.unlockDataUnopenable, link: false },
    { face: 'PLANTED-FAIL: the same, whatever the store says beside it', result: { reason: 'data-damaged', remedy: 'newer-version', canStartNew: true, detail: '' }, says: copy.unlockDataUnopenable, link: false },
    { face: 'PLANTED-FAIL: a refused word', result: { reason: 'wrong-recovery-passphrase' }, says: copy.unlockWrongCredential, link: false },
  ])('$face: the way on with no backup is drawn $link', async ({ result, says, link }) => {
    recoveryUnlock.mockResolvedValue({ ok: false, ...result })
    const onStartNew = vi.fn()
    const onRestoreBackup = vi.fn()
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} onRestoreBackup={onRestoreBackup} onStartNew={onStartNew} />)
    fireEvent.change(wordField(), { target: { value: WORD } })
    fireEvent.click(openBtn())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(says)
    const drawn = screen.queryByRole('button', { name: copy.coldStartBegin })
    expect(drawn !== null).toBe(link)
    expect(screen.queryByText(copy.startNewPrompt, { exact: false }) !== null).toBe(link)
    if (drawn === null) return
    expect(alert.contains(drawn)).toBe(false)
    fireEvent.click(drawn)
    expect(onStartNew).toHaveBeenCalledTimes(1)
    // The restore is told too: its own first step offers the same way on.
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartRestoreAction }))
    expect(onRestoreBackup).toHaveBeenCalledWith(true)
    fireEvent.change(wordField(), { target: { value: `${WORD}x` } })
    expect(screen.queryByRole('button', { name: copy.coldStartBegin })).toBeNull()
  })

  it('without its destination the restore door is not drawn (never a dead button)', async () => {
    recoveryUnlock.mockResolvedValue({ ok: false, reason: 'data-damaged', remedy: 'restore', detail: '' })
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    fireEvent.change(wordField(), { target: { value: WORD } })
    fireEvent.click(openBtn())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockDataDamaged)
    expect(screen.queryByRole('button', { name: copy.coldStartRestoreAction })).toBeNull()
  })

  it('a THROWN recoveryUnlock (programming error / offline chunk miss) surfaces the calm generic — NEVER "damaged"', async () => {
    // The throw bypasses describeUnlockFailure entirely (session rethrows non-CipherAuthError on
    // purpose), so this catch is the SOLE realization of the never-mislabel law on this path —
    // the one honesty arm the seam's own tests cannot cover (ultramode review 2026-07-02).
    recoveryUnlock.mockRejectedValue(new Error('boom'))
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    fireEvent.change(wordField(), { target: { value: WORD } })
    fireEvent.click(openBtn())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(copy.unlockGeneric)
    expect(alert.textContent).not.toBe(copy.unlockDataDamaged)
  })

  it('the recovery-specific open-in-another-tab refusal gets its own calm copy', async () => {
    recoveryUnlock.mockResolvedValue({ ok: false, reason: 'open-in-another-tab' })
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    fireEvent.change(wordField(), { target: { value: WORD } })
    fireEvent.click(openBtn())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockOpenElsewhere)
  })

  it('a successful recovery unlock passes the raw word and advances to the MANDATORY set-new step', async () => {
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    await reachSetNew()
    expect(recoveryUnlock).toHaveBeenCalledWith(WORD)
    expect(screen.getByText(copy.recoverNewPassIntro)).toBeInTheDocument()
  })
})

describe('RecoveryFlow — the last credential (`lost`): the stored passphrase wrap is gone', () => {
  const restoreControls = () => screen.queryAllByRole('button', { name: copy.coldStartRestoreAction })
  const leadIn = () => screen.queryByText(copy.lostRestorePrompt, { exact: false })
  function mount(over: { onExit?: () => void; onRecovered?: () => void; onRestoreBackup?: () => void } = {}) {
    render(<RecoveryFlow lost="passphrase" onRecovered={over.onRecovered ?? vi.fn()} onExit={over.onExit ?? vi.fn()} onRestoreBackup={over.onRestoreBackup ?? vi.fn()} />)
  }
  async function failWith(result: object) {
    recoveryUnlock.mockResolvedValue({ ok: false, ...result })
    mount()
    fireEvent.change(wordField(), { target: { value: WORD } })
    fireEvent.click(openBtn())
    return screen.findByRole('alert')
  }

  it('its own intro and note, NO Back (there is no card to go back to), and the quiet restore link', () => {
    const onRestoreBackup = vi.fn()
    mount({ onRestoreBackup })
    expect(screen.getByText(copy.recoverLostPassphraseIntro)).toBeInTheDocument()
    expect(screen.queryByText(copy.recoverIntro)).toBeNull()
    expect(screen.getByText(copy.recoverOnlyWordNote)).toBeInTheDocument()
    expect(screen.queryByText(copy.recoverBothLostNote)).toBeNull()
    expect(screen.queryByRole('button', { name: copy.flowBack })).toBeNull()
    expect(leadIn()).toBeInTheDocument()
    fireEvent.click(restoreControls()[0]!)
    expect(onRestoreBackup).toHaveBeenCalledWith(false)
  })

  it.each([
    { face: 'a refused word', result: { reason: 'wrong-recovery-passphrase' }, says: copy.unlockWrongOnlyCredential, controls: 1, link: true },
    { face: 'PLANTED-FAIL: a plan proven damaged', result: { reason: 'data-damaged', remedy: 'restore', canStartNew: false, detail: '' }, says: copy.unlockDataDamaged, controls: 1, link: false },
    { face: 'PLANTED-FAIL: a plan this build cannot decode', result: { reason: 'data-damaged', remedy: 'newer-version', canStartNew: false, detail: '' }, says: copy.unlockDataUnopenable, controls: 0, link: false },
    { face: 'PLANTED-FAIL: the plan open in another tab', result: { reason: 'open-in-another-tab' }, says: copy.unlockOpenElsewhere, controls: 0, link: false },
  ])('$face: $controls restore control(s), the quiet link drawn $link', async ({ result, says, controls, link }) => {
    expect((await failWith(result)).textContent).toBe(says)
    expect(restoreControls()).toHaveLength(controls)
    expect(leadIn() !== null).toBe(link)
  })

  it('PLANTED-FAIL: backing out of set-new locks once and starts THIS flow again, empty; the word then opens the plan again', async () => {
    lock.mockResolvedValue(undefined)
    setNewPassphrase.mockResolvedValue({ ok: true })
    const onExit = vi.fn()
    const onRecovered = vi.fn()
    mount({ onExit, onRecovered })
    await reachSetNew()
    fireEvent.click(screen.getByRole('button', { name: copy.flowBack }))
    expect(await screen.findByLabelText(copy.recoverPassphraseLabel)).toHaveValue('')
    expect(lock).toHaveBeenCalledTimes(1)
    expect(onExit).not.toHaveBeenCalled()
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await waitFor(() => expect(onRecovered).toHaveBeenCalledTimes(1))
  })

  it('PLANTED-FAIL: a cancelled re-mint starts the flow again: never a pending card that stays for good', async () => {
    lock.mockResolvedValue(undefined)
    setNewPassphrase.mockResolvedValue({ ok: false, reason: 'cancelled' })
    const onExit = vi.fn()
    mount({ onExit })
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect(await screen.findByLabelText(copy.recoverPassphraseLabel)).toHaveValue('')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(onExit).not.toHaveBeenCalled()
  })
})

it('RecoveryFlow: the word’s own record was lost while the plain card stood: not damage, and a reload to the card that can open the plan', async () => {
  recoveryUnlock.mockResolvedValue({ ok: false, reason: 'other-credential' })
  render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} onRestoreBackup={vi.fn()} />)
  fireEvent.change(wordField(), { target: { value: WORD } })
  fireEvent.click(openBtn())
  expect((await screen.findByRole('alert')).textContent).toBe(copy.unlockStoreChanged)
  expect(screen.getByRole('button', { name: copy.restoreRetry })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: copy.coldStartRestoreAction })).toBeNull()
})

describe('RecoveryFlow — the set-new step and the negative-pairing gate', () => {
  it('PLANTED-FAIL: a new passphrase equal to the recovery word bounces and the re-mint is NEVER attempted', async () => {
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(WORD) // the word itself clears the floor — only THIS gate can refuse it
    // Query by role: the announcer live region (role=status) echoes the same string, so a text
    // query would match both nodes; the visible bounce is the sole role=alert.
    const bounce = await screen.findByRole('alert')
    expect(bounce.textContent).toBe(copy.recoverEqualsError)
    expect(setNewPassphrase).not.toHaveBeenCalled()
    // The bounce clears on edit (the PassphraseStep onFieldEdit wire).
    fireEvent.change(screen.getByLabelText(copy.passphraseLabel), { target: { value: 'x' } })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('both set-new fields carry their OWN independent Show toggle (field parity — cold-read 2026-07-02)', async () => {
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    await reachSetNew()
    const shows = screen.getAllByRole('button', { name: copy.passphraseShow })
    expect(shows).toHaveLength(2)
    const confirmField = screen.getByLabelText(copy.passphraseConfirmLabel)
    const passField = screen.getByLabelText(copy.passphraseLabel)
    fireEvent.click(shows[1]!) // the confirm field's toggle
    expect(confirmField).toHaveAttribute('type', 'text')
    expect(passField).toHaveAttribute('type', 'password') // independent — field 1 stays masked
  })

  it('a distinct floor-clearing passphrase re-mints and hands off via onRecovered', async () => {
    setNewPassphrase.mockResolvedValue({ ok: true })
    const onRecovered = vi.fn()
    render(<RecoveryFlow onRecovered={onRecovered} onExit={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await waitFor(() => expect(onRecovered).toHaveBeenCalledTimes(1))
    expect(setNewPassphrase).toHaveBeenCalledTimes(1)
    expect(setNewPassphrase).toHaveBeenCalledWith(expect.objectContaining({ value: NEW_PASS }))
  })

  it('a re-mint failure shows the calm operational error; Try again returns to set-new', async () => {
    setNewPassphrase.mockResolvedValue({ ok: false, reason: 'quota' })
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(copy.saveErrorQuota)
    fireEvent.click(screen.getByRole('button', { name: copy.exportRetry }))
    expect(screen.getByRole('heading', { name: copy.recoverNewPassHeading })).toBeInTheDocument()
    expect(screen.getByLabelText(copy.passphraseLabel)).toBeInTheDocument()
  })

  it('another plan is stored here now: its own words, and Reload in place of a retry that would be refused again', async () => {
    setNewPassphrase.mockResolvedValue({ ok: false, reason: 'plan-changed' })
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={vi.fn()} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    expect((await screen.findByRole('alert')).textContent).toBe(copy.recoverPlanChanged)
    expect(screen.getByRole('button', { name: copy.restoreRetry })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.exportRetry })).toBeNull()
  })

  it('a cancelled re-mint (a lock landed mid-op) exits silently to the unlock screen', async () => {
    setNewPassphrase.mockResolvedValue({ ok: false, reason: 'cancelled' })
    const onExit = vi.fn()
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={onExit} />)
    await reachSetNew()
    submitNewPassphrase(NEW_PASS)
    await waitFor(() => expect(onExit).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('backing out of set-new LOCKS the recovery-unlocked session before exiting (never a silent read-only session)', async () => {
    lock.mockResolvedValue(undefined)
    const onExit = vi.fn()
    render(<RecoveryFlow onRecovered={vi.fn()} onExit={onExit} />)
    await reachSetNew()
    fireEvent.click(screen.getByRole('button', { name: copy.flowBack }))
    await waitFor(() => expect(onExit).toHaveBeenCalledTimes(1))
    expect(lock).toHaveBeenCalledTimes(1)
  })
})
