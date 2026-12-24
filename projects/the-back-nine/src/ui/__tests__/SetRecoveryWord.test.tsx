// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SetRecoveryWord } from '../SetRecoveryWord'
import { readyToApplyUpdate, type WriteGate } from '../updateGate'
import { copy } from '../copy'

/**
 * The step between an unlock and a plan whose stored recovery wrap was lost. The session is mocked; the word step is the REAL
 * `PassphraseStep` on the real floor, and the backup step the real `ExportConfirm`. What the store writes is
 * session.test.ts's, "a whole plan beside ONE lost wrap".
 */
const setNewRecoveryWord = vi.fn()
const lock = vi.fn(async () => undefined)
vi.mock('../vaultSession', () => ({
  getVaultSession: () => Promise.resolve({ setNewRecoveryWord, lock }),
  exportVaultFile: () => Promise.resolve({ ok: true, file: '{"stub":"backup"}' }),
  recordBackupMade: () => Promise.resolve(),
}))

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:stub')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  cleanup()
  setNewRecoveryWord.mockReset()
  lock.mockClear()
})

const WORD = 'lattice harbor cinder vellum 48 thicket'
const idleGate: WriteGate = { isWriteInFlight: () => false, whenNoWriteInFlight: async () => {} }
const wouldWarn = (): boolean => {
  const ev = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(ev)
  return ev.defaultPrevented
}

const field = () => screen.getByLabelText(copy.recoveryLabel)
const alert = () => screen.findByRole('alert')
const button = (name: string) => screen.queryByRole('button', { name })
function submit(word: string, again = word) {
  fireEvent.change(field(), { target: { value: word } })
  fireEvent.change(screen.getByLabelText(copy.recoveryConfirmLabel), { target: { value: again } })
  fireEvent.click(screen.getByRole('button', { name: copy.resetRecoveryButton }))
}
function mount() {
  const onDone = vi.fn()
  const onExit = vi.fn()
  return { onDone, onExit, ...render(<SetRecoveryWord onDone={onDone} onExit={onExit} />) }
}

describe('SetRecoveryWord — the word step', () => {
  it('says what happened and what the word opens, with the first Save’s steer', () => {
    mount()
    expect(screen.getByRole('heading', { name: copy.resetRecoveryHeading })).toHaveFocus()
    expect(screen.getByText(copy.resetRecoveryIntro)).toBeInTheDocument()
    expect(screen.getByText(copy.recoverySteer)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a word under the floor, and two that differ, never reach the session', async () => {
    mount()
    submit('short')
    expect((await alert()).textContent).toBe(copy.recoveryTooShort)
    submit(WORD, `${WORD}x`)
    expect(await screen.findByText(copy.passphraseMismatch, { selector: '[role="alert"], [role="alert"] *' })).toBeInTheDocument()
    expect(setNewRecoveryWord).not.toHaveBeenCalled()
  })

  it('the passphrase itself comes back to the field in words, and an edit forgives it', async () => {
    setNewRecoveryWord.mockResolvedValue({ ok: false, reason: 'recovery-equals-passphrase' })
    mount()
    submit(WORD)
    expect((await alert()).textContent).toBe(copy.recoveryEqualsError)
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    fireEvent.change(field(), { target: { value: 'x' } })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('Back locks the session, then leaves', async () => {
    const { onDone, onExit } = mount()
    fireEvent.click(screen.getByRole('button', { name: copy.flowBack }))
    await waitFor(() => expect(onExit).toHaveBeenCalledTimes(1))
    expect(lock).toHaveBeenCalledTimes(1)
    expect(onDone).not.toHaveBeenCalled()
  })
})

describe('SetRecoveryWord — the write’s refusals', () => {
  it.each([
    { result: { reason: 'quota' }, says: copy.saveErrorQuota, retry: true, reload: false },
    { result: { reason: 'write-failed', detail: '' }, says: copy.saveErrorFailed, retry: true, reload: true },
    { result: { reason: 'plan-changed' }, says: copy.resetRecoveryPlanChanged, retry: false, reload: true },
    { result: { reason: 'open-in-another-tab' }, says: copy.saveErrorBusy, retry: false, reload: true },
    { result: { reason: 'no-session-key' }, says: copy.saveErrorFailed, retry: false, reload: true },
    { result: { reason: 'op-in-flight' }, says: copy.saveErrorFailed, retry: false, reload: true },
  ])('$result.reason: its sentence, and only the buttons that can help (a retry: $retry, a reload: $reload)', async ({ result, says, retry, reload }) => {
    setNewRecoveryWord.mockResolvedValue({ ok: false, ...result })
    const { onDone } = mount()
    submit(WORD)
    expect((await alert()).textContent).toBe(says)
    expect(button(copy.exportRetry) !== null).toBe(retry)
    expect(button(copy.restoreRetry) !== null).toBe(reload)
    expect(button(copy.flowBack)).toBeNull()
    expect(onDone).not.toHaveBeenCalled()
    expect(await readyToApplyUpdate(idleGate), 'a failed write never holds an update for good').toBe(true)
    if (!retry) return
    fireEvent.click(button(copy.exportRetry)!)
    expect(field()).toHaveValue('')
  })

  it('a session that will not load: the same words, and Try again', async () => {
    setNewRecoveryWord.mockRejectedValue(new Error('boom'))
    mount()
    submit(WORD)
    expect((await alert()).textContent).toBe(copy.saveErrorFailed)
    expect(button(copy.exportRetry)).toBeInTheDocument()
  })

  it('cancelled (a lock landed) leaves in silence', async () => {
    setNewRecoveryWord.mockResolvedValue({ ok: false, reason: 'cancelled' })
    const { onExit } = mount()
    submit(WORD)
    await waitFor(() => expect(onExit).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('SetRecoveryWord — the backup step stands before the plan', () => {
  it('PLANTED-FAIL: the word is set → the new backup is asked for, with no way past it but a saved file', async () => {
    setNewRecoveryWord.mockResolvedValue({ ok: true })
    const { onDone, onExit } = mount()
    submit(WORD)
    await screen.findByRole('heading', { name: copy.exportHeading })
    expect(setNewRecoveryWord).toHaveBeenCalledWith(expect.objectContaining({ value: WORD }))
    expect(screen.getByText(copy.resetRecoveryBackupLead)).toBeInTheDocument()
    expect(button(copy.flowBack)).toBeNull()
    expect(button(copy.backupNotNow)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: copy.exportFinish }))
    expect(onDone).not.toHaveBeenCalled()
    fireEvent.click(await screen.findByRole('link', { name: copy.exportDownload }))
    fireEvent.click(screen.getByRole('button', { name: copy.exportFinish }))
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(onExit).not.toHaveBeenCalled()
  })

  it('PLANTED-FAIL: an update waits from the write to the saved file, and leaving the backup step warns; both go with the screen', async () => {
    let commit: (v: unknown) => void = () => {}
    setNewRecoveryWord.mockImplementation(() => new Promise((resolve) => (commit = resolve)))
    const { unmount } = mount()
    expect(await readyToApplyUpdate(idleGate)).toBe(true)
    expect(wouldWarn()).toBe(false)
    submit(WORD)
    await waitFor(() => expect(setNewRecoveryWord).toHaveBeenCalledTimes(1))
    expect(await readyToApplyUpdate(idleGate)).toBe(false)
    commit({ ok: true })
    await screen.findByRole('heading', { name: copy.exportHeading })
    expect(await readyToApplyUpdate(idleGate)).toBe(false)
    await waitFor(() => expect(wouldWarn()).toBe(true))
    unmount()
    expect(await readyToApplyUpdate(idleGate)).toBe(true)
    expect(wouldWarn()).toBe(false)
  })
})
