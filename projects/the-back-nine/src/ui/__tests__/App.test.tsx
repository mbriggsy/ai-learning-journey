// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { App } from '../App'
import { copy } from '../copy'

/**
 * The App entry-router GLUE that neither seam test can reach on its own: the unlock's read-only
 * verdict (Fork C ii) rides `onUnlocked(notice)` → `entry.notice` → the standing ViewOnlyBanner.
 * UnlockScreen.test proves the seam hands UP the right key; ViewOnlyBanner.test proves the banner
 * renders a given key; this proves App WIRES the two ends together (the mutate-check: drop the
 * `notice` from either the onUnlocked handler or the ViewOnlyBanner prop and the read-only case
 * below times out).
 *
 * The session/probe layer is mocked the way the surface tests mock it — the whole flow is driven
 * REAL (probe → unlock screen → type → open), with only `../vaultSession` (probe + the dynamic
 * unlock session) and the lazy children faked. The `virtual:pwa-register/react` SW hook (pulled by
 * UpdateToast at the App root) is stubbed idle so no service worker is touched. IntakeApp is stubbed
 * to a PROPS-ECHO (it renders its readOnly prop) so the router's OTHER read-only consumer — the
 * `readOnly={entry.notice !== null}` derivation — is pinned too, without the engine graph; the
 * forwarding INSIDE IntakeApp (readOnly → deriveResultSave) is IntakeApp.test.tsx's territory.
 */

const unlock = vi.fn()
const keeper = vi.hoisted(() => ({ probe: vi.fn(async (): Promise<unknown> => ({ kind: 'none' })), startOver: vi.fn(async () => {}) }))
vi.mock('../setupKeeper', () => ({ setupKeeper: keeper }))
// Widened past the default 'vault' so a test can drive the no-vault (ColdStart) and damaged branches. A `damaged` answer
// carries the whole records, as `loadVault` does: `model` present means the plan may still be read.
type Probe = { kind: 'vault' | 'damaged' | 'no-vault'; model?: object; passphraseWrap?: object; recoveryWrap?: object }
const probeVault = vi.fn(async (): Promise<Probe> => ({ kind: 'vault' }))
const deleteUnreadablePlan = vi.fn()
vi.mock('../vaultSession', () => ({
  probeVault,
  // The dynamic unlock session — currentModel is only read by the (stubbed) IntakeApp, kept null-safe.
  getVaultSession: () => Promise.resolve({ unlock, deleteUnreadablePlan, currentModel: () => null }),
}))

// The lazy children — stubbed so the App test stays hermetic (no engine/crypto graph, no real SW).
// PROPS-ECHO stubs (insight 066), never swallowing nulls: the router glue they echo is the
// mutable thing these tests exist to pin.
vi.mock('../IntakeApp', () => ({
  default: ({ readOnly = false, hydrateFromVault = false, resume }: { readOnly?: boolean; hydrateFromVault?: boolean; resume?: { step: string } }) => (
    <div data-read-only={String(readOnly)} data-hydrate={String(hydrateFromVault)} data-resume={resume?.step ?? 'none'}>
      intake stub
    </div>
  ),
}))
// Echoes the recover→began link (ultramode 2026-07-09, the J1 seam): App.tsx maps
// onRecovered → {began, hydrate:true} — the ONE link that arms the U13 re-entry gate for
// the wiped-device survivor. A null-stub left it unpinned at every level: flipping it to
// hydrate:false dropped the survivor into a blank fresh intake and survived the suite.
vi.mock('../RecoveryFlow', () => ({
  RecoveryFlow: ({ onRecovered, onRestoreBackup, onStartNew, lost }: { onRecovered: () => void; onRestoreBackup?: (canStartNew: boolean) => void; onStartNew?: () => void; lost?: string }) => (
    <div data-testid="recovery-flow" data-lost={lost ?? 'none'}>
      <button type="button" onClick={onRecovered}>
        recovery-recovered
      </button>
      <button type="button" onClick={() => onRestoreBackup?.(false)}>
        recovery-restore
      </button>
      <button type="button" onClick={() => onRestoreBackup?.(true)}>
        recovery-restore-unreadable
      </button>
      <button type="button" onClick={onStartNew}>
        recovery-start-new
      </button>
    </div>
  ),
}))
// Echoes its two ways out: `onDone` (the word is set and the backup is saved) and `onExit` (back to the unlock card).
vi.mock('../SetRecoveryWord', () => ({
  SetRecoveryWord: ({ onDone, onExit }: { onDone: () => void; onExit: () => void }) => (
    <div data-testid="set-recovery">
      <button type="button" onClick={onDone}>
        set-recovery-done
      </button>
      <button type="button" onClick={onExit}>
        set-recovery-exit
      </button>
    </div>
  ),
}))
// A PROPS-ECHO stub (insight 066), not a swallowing null: it echoes whether App wired an `onBack`
// (the cold-vs-damaged signal) into a data-attribute, and renders a Back button ONLY when onBack was
// passed — so a test can drive the real App round trip (restore-cold → Back → cold) through it. The
// same for `replaces` and `onCancel` (the mount over a plan proven damaged), for `onStartNew` (over a plan nothing can
// read), and its `onRestored`.
vi.mock('../RestoreFlow', () => ({
  RestoreFlow: ({ onBack, replaces = false, lost = false, onCancel, onStartNew, onRestored, onExitToUnlock }: { onBack?: () => void; replaces?: boolean; lost?: boolean; onExitToUnlock: () => void; onCancel?: () => void; onStartNew?: () => void; onRestored: (notice: null) => void }) => (
    <div data-testid="restore-flow" data-has-onback={String(onBack !== undefined)} data-replaces={String(replaces)} data-lost={String(lost)} data-has-onstartnew={String(onStartNew !== undefined)}>
      {onStartNew && (
        <button type="button" onClick={onStartNew}>
          restore-start-new
        </button>
      )}
      {onBack && (
        <button type="button" onClick={onBack}>
          restore-back
        </button>
      )}
      {onCancel && (
        <button type="button" onClick={onCancel}>
          restore-cancel
        </button>
      )}
      <button type="button" onClick={() => onRestored(null)}>
        restore-restored
      </button>
      <button type="button" onClick={onExitToUnlock}>
        restore-exit-to-unlock
      </button>
    </div>
  ),
}))
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false, () => {}], updateServiceWorker: () => {}, offlineReady: [false, () => {}] }),
}))

const PROBE_DEFAULT = async (): Promise<Probe> => ({ kind: 'vault' })

afterEach(() => {
  cleanup()
  unlock.mockReset()
  deleteUnreadablePlan.mockReset()
  // FULL RESET + RE-SEEDED DEFAULT, never `mockClear()` — this fixed a real CI-only failure
  // (run 30169928294, both restore-door arms red on Linux while Windows ran green twice).
  //
  // THE MECHANISM, proven not guessed. `mockClear()` resets recorded CALLS but does NOT drain the
  // `mockResolvedValueOnce` QUEUE (verified with a two-arm scratch test: queue a one-shot, clear,
  // and the NEXT test still receives it). Meanwhile `App.tsx:162` does `await import('./vaultSession')`
  // BEFORE it calls `probeVault()`, so under load that call can land after its own test has ended —
  // `cleanup()` sets the effect's `cancelled` flag so no state is set, but the CALL still happens and
  // still takes a value off the queue. The two defects compose in both directions: a late call steals
  // the NEXT test's one-shot (that test then sees the default 'vault' and renders the unlock screen —
  // exactly the CI DOM), and a one-shot that is never consumed survives into a later test.
  //
  // Timing-dependent, so it stayed dormant until an unrelated stage grew the suite enough to shift
  // scheduling. Resetting the queue at the boundary makes the leak UNREPRESENTABLE rather than
  // unlikely; the per-test arms below use `mockResolvedValue` (not `…Once`) so an extra probe or a
  // re-run effect can never fall through to a different branch mid-test.
  probeVault.mockReset()
  probeVault.mockImplementation(PROBE_DEFAULT)
})

async function driveToUnlockScreen() {
  render(<App />)
  return screen.findByLabelText(copy.unlockLabel) // waits out the probe hold → unlock screen
}

describe('App — the entry router threads the unlock read-only verdict into the standing banner (Fork C ii)', () => {
  it('a READ-ONLY unlock (a 2nd tab holds the writer) surfaces the view-only banner copy', async () => {
    unlock.mockResolvedValue({ ok: true, readOnly: true })
    const field = await driveToUnlockScreen()
    fireEvent.change(field, { target: { value: 'plinth otter vivid casket 92' } })
    fireEvent.click(screen.getByRole('button', { name: copy.unlockButton }))

    // The banner (the ONLY surface that renders this copy) shows the read-only caveat with its lead word.
    const banner = await screen.findByText(copy.unlockReadOnly)
    expect(banner).toBeInTheDocument()
    expect(screen.getByText(copy.unlockReadOnlyLead)).toBeInTheDocument()
    // A read-only OPEN is a success with a caveat — a status, never an alarm.
    expect(screen.queryByRole('alert')).toBeNull()
    // The router's OTHER read-only consumer: the SAME verdict must reach IntakeApp's readOnly
    // prop (kills the `entry.notice !== null` inversion mutant — the banner alone cannot).
    expect(await screen.findByText('intake stub')).toHaveAttribute('data-read-only', 'true')
  })

  it('a WRITABLE unlock leaves the banner EMPTY — the copy is the verdict, not a constant (kills the always-on mutant)', async () => {
    unlock.mockResolvedValue({ ok: true, readOnly: false })
    const field = await driveToUnlockScreen()
    fireEvent.change(field, { target: { value: 'plinth otter vivid casket 92' } })
    fireEvent.click(screen.getByRole('button', { name: copy.unlockButton }))

    // We DID reach the mounted app (proving the flow ran) — so the absent banner below is meaningful.
    const stub = await screen.findByText('intake stub')
    expect(screen.queryByText(copy.unlockReadOnly)).toBeNull()
    expect(screen.queryByText(copy.unlockReadOnlyLead)).toBeNull()
    expect(stub).toHaveAttribute('data-read-only', 'false')
    // The unlock path HYDRATES (the U13 re-entry gate arms only off this flag).
    expect(stub).toHaveAttribute('data-hydrate', 'true')
  })
})

describe('App — the survivor door composes into the re-entry gate (J1, ultramode 2026-07-09)', () => {
  it('unlock → forgot → RecoveryFlow.onRecovered lands in IntakeApp WITH hydrate=true and writable — the one link (App.tsx onRecovered) that arms the U13 gate for the wiped-device survivor', async () => {
    await driveToUnlockScreen()

    // IT WAS NEVER A TIMEOUT — and three prescriptions in a row treated it as one (1s → 5s → 20s).
    //
    // This arm's intermittent CI red was `vi.mock('../RecoveryFlow')` being BYPASSED: App mounted the
    // REAL `RecoveryFlow`, which carries no `data-testid`, so the wait below could never succeed and
    // burned whatever budget it was given. `App.tsx` imported each lazy chunk from TWO places (the
    // `lazy()` initializer and the warm effect), those calls could overlap, and an overlapping second
    // import of a mocked module is deliberately served `_vitest_original` — see the loader block at
    // the top of `src/ui/App.tsx` for the full chain and its Vite/Vitest citations. `React.lazy` then
    // cached the real component for the rest of the file.
    //
    // THE FIX LIVES IN `App.tsx`, NOT HERE: one memoized loader per chunk, so only one `import()` is
    // ever in flight and the overlap is unrepresentable. Proven with a standalone probe — the
    // two-call-site shape resolves `['STUB','REAL']`, the memoized shape `['STUB','STUB']`.
    //
    // WHAT USED TO SIT HERE, AND WHY IT IS GONE: an `await import('../RecoveryFlow')` added as a
    // "determinism first, not a bigger number" fix. It was neither. `App.tsx:150` already warms this
    // exact chunk the moment `entry.kind === 'unlock'`, and `driveToUnlockScreen()` above awaits that
    // screen — so the module was warm before that line ever ran. It changed nothing, and the only
    // real edit in the commit that added it was the budget raise its own comment forbade.
    fireEvent.click(screen.getByRole('button', { name: copy.unlockForgot }))
    // THE BUDGET MUST STAY STRICTLY BELOW `testTimeout` (vite.config.ts, 20s). At 20s it EQUALLED the
    // outer clock, so the outer always fired first and this wait never got to print its DOM — which
    // suppressed the one diagnostic that ever named this bug. Run 30310885497 is the only red whose
    // inner budget was smaller than the outer, and it is the only one that dumped the real
    // RecoveryFlow's markup. This is a hang guard, not a performance budget: the arm costs
    // milliseconds, and if it ever fails again the DOM must be in the log.
    await screen.findByTestId('recovery-flow', undefined, { timeout: 5_000 })
    expect(screen.queryByLabelText(copy.unlockLabel)).toBeNull()
    // Recovery completes → the began entry must carry hydrate:true (the gate's arming flag —
    // the survivor with the longest gap and the stalest balances is WHO the gate exists for)
    // and writable (recovery re-mints through the writer path; a read-only verdict here
    // would withhold the update affordance from the one household most likely to need it).
    fireEvent.click(screen.getByRole('button', { name: 'recovery-recovered' }))
    const stub = await screen.findByText('intake stub')
    expect(stub).toHaveAttribute('data-hydrate', 'true')
    expect(stub).toHaveAttribute('data-read-only', 'false')
  })
})

describe("App — ColdStart's restore door routes to the shared RestoreFlow and back (the wiped-device door)", () => {
  it('cold → restore-cold mounts RestoreFlow WITH an onBack, and Back returns to the real ColdStart', async () => {
    probeVault.mockResolvedValue({ kind: 'no-vault' }) // whole-test, not a one-shot: see the afterEach note
    render(<App />)
    // The probe resolves no-vault → the REAL ColdStart (unmocked): its Begin + the quiet restore door.
    const begin = await screen.findByRole('button', { name: copy.coldStartBegin })
    expect(begin).toBeInTheDocument()
    expect(screen.queryByTestId('restore-flow')).toBeNull()

    // Tap the whisper → restore-cold mounts the SAME RestoreFlow the damaged branch uses, WITH onBack.
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartRestoreAction }))
    const flow = await screen.findByTestId('restore-flow')
    expect(flow).toHaveAttribute('data-has-onback', 'true')
    expect(flow).toHaveAttribute('data-has-onstartnew', 'false') // no plan is stored here, so there is none to delete
    // ColdStart is gone while the flow is up (kills a mutant that renders both).
    expect(screen.queryByRole('button', { name: copy.coldStartBegin })).toBeNull()

    // Back is never a trap: it returns to ColdStart, the flow unmounts.
    fireEvent.click(screen.getByRole('button', { name: 'restore-back' }))
    expect(await screen.findByRole('button', { name: copy.coldStartBegin })).toBeInTheDocument()
    expect(screen.queryByTestId('restore-flow')).toBeNull()
  })

  it('the damaged branch mounts the SAME RestoreFlow but WITHOUT an onBack (its file step is the flow’s first — nowhere back)', async () => {
    probeVault.mockResolvedValue({ kind: 'damaged' }) // whole-test, not a one-shot: see the afterEach note
    render(<App />)
    const flow = await screen.findByTestId('restore-flow')
    expect(flow).toHaveAttribute('data-has-onback', 'false')
    expect(flow).toHaveAttribute('data-replaces', 'false') // no ask: the store already takes a restore here
    expect(screen.queryByRole('button', { name: 'restore-cancel' })).toBeNull()
    // No Back button, and no ColdStart to return to — the damaged mount stays byte-identical.
    expect(screen.queryByRole('button', { name: 'restore-back' })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.coldStartBegin })).toBeNull()
  })

  /**
   * REGRESSION — CI run 30169928294 (both arms above, red on Linux, green twice on Windows).
   *
   * The two arms above are BRANCH tests: each asserts where a probe verdict routes. Neither can
   * catch the defect that broke them, because the defect is in how the verdict is SUPPLIED — a
   * one-shot mock, drained by a call arriving from outside its own test (App.tsx:162 awaits a
   * dynamic import before probing, so its call can land after `cleanup()`), leaving the queuing
   * test to fall through to the default 'vault' and render the unlock screen.
   *
   * This arm pins the SUPPLY property instead: however many times the probe is called, an active
   * test's branch is what that test asked for. Revert either half of the fix — `mockResolvedValue`
   * back to `…Once`, or the afterEach's `mockReset` back to `mockClear` — and it goes red here, in
   * a second, deterministically, instead of intermittently on a machine none of us is sitting at.
   */
  it('REGRESSION: an extra or late probe call cannot change the branch the active test asked for', async () => {
    probeVault.mockResolvedValue({ kind: 'no-vault' })
    // Stand in for the stray calls the real defect produced: a dynamic-import-delayed probe from a
    // torn-down test, and a re-run of App's own `[seed, planting]` effect. A one-shot queue is
    // drained by these; a whole-test implementation is not.
    await probeVault()
    await probeVault()
    render(<App />)
    // Still ColdStart. Under the old supply this fell through to the default 'vault' → the unlock
    // screen, which is exactly the DOM CI reported.
    expect(await screen.findByRole('button', { name: copy.coldStartBegin })).toBeInTheDocument()
    expect(screen.queryByLabelText(copy.unlockLabel)).toBeNull()
  })

  /**
   * The OTHER half of the same fix, made load-bearing. The arm above pins the per-test supply
   * (`mockResolvedValue` over `…Once`); this one pins the BOUNDARY (`mockReset` + re-seeded default
   * over `mockClear`, which leaves a previous test's implementation installed).
   *
   * It must run AFTER a test that set its own probe implementation, and it must rely on the DEFAULT
   * — otherwise it proves nothing. Every arm before it sets 'no-vault' or 'damaged', so under
   * `mockClear()` this inherits one of those and never reaches the unlock screen. ORDER IS THE
   * ASSERTION here: do not reorder this above its neighbours, and do not give it its own mock.
   */
  it('REGRESSION: the probe default is restored at the test boundary — a prior test’s verdict never leaks forward', async () => {
    unlock.mockResolvedValue({ ok: true, readOnly: false })
    // Deliberately NO probeVault mock: the re-seeded default ('vault') must route to Unlock.
    render(<App />)
    expect(await screen.findByLabelText(copy.unlockLabel)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.coldStartBegin })).toBeNull()
    expect(screen.queryByTestId('restore-flow')).toBeNull()
  })
})

describe('App — a plan proven damaged at the unlock opens the restore that may replace it', () => {
  /** The unlock face over a plan it cannot read; `canStartNew` is the store's word that nothing ever could. */
  async function failTheUnlock(canStartNew: boolean) {
    unlock.mockResolvedValue({ ok: false, reason: 'data-damaged', remedy: 'restore', canStartNew, detail: '' })
    const field = await driveToUnlockScreen()
    fireEvent.change(field, { target: { value: 'plinth otter vivid casket 92' } })
    fireEvent.click(screen.getByRole('button', { name: copy.unlockButton }))
    return screen.findByRole('button', { name: copy.coldStartRestoreAction })
  }
  async function failThenRestore(canStartNew = false) {
    fireEvent.click(await failTheUnlock(canStartNew))
    return screen.findByTestId('restore-flow')
  }

  it('from the unlock face: the mount asks (`replaces`), passes no onBack, and its cancel returns to the unlock', async () => {
    const flow = await failThenRestore()
    expect(flow).toHaveAttribute('data-replaces', 'true')
    expect(flow).toHaveAttribute('data-lost', 'false') // the plan was proven damaged, so the intro says so
    expect(flow).toHaveAttribute('data-has-onstartnew', 'false') // the store never said the plan may be deleted
    expect(flow).toHaveAttribute('data-has-onback', 'false') // onBack would swap in the cold start's words
    expect(screen.getByRole('heading', { level: 1, name: copy.appTitle })).toBeInTheDocument()
    expect(screen.queryByLabelText(copy.unlockLabel)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'restore-cancel' }))
    expect(await screen.findByLabelText(copy.unlockLabel)).toBeInTheDocument()
    expect(screen.queryByTestId('restore-flow')).toBeNull()
  })

  it('a finished restore opens the plan, hydrated and writable', async () => {
    await failThenRestore()
    fireEvent.click(screen.getByRole('button', { name: 'restore-restored' }))
    const stub = await screen.findByText('intake stub')
    expect(stub).toHaveAttribute('data-hydrate', 'true')
    expect(stub).toHaveAttribute('data-read-only', 'false')
  })

  it('from the recovery face: the same mount', async () => {
    await driveToUnlockScreen()
    fireEvent.click(screen.getByRole('button', { name: copy.unlockForgot }))
    await screen.findByTestId('recovery-flow', undefined, { timeout: 5_000 })
    fireEvent.click(screen.getByRole('button', { name: 'recovery-restore' }))
    const flow = await screen.findByTestId('restore-flow')
    expect(flow).toHaveAttribute('data-replaces', 'true')
    expect(flow).toHaveAttribute('data-has-onstartnew', 'false')
  })

  describe('the ask that deletes a plan nothing can read (`start-new`)', () => {
    const link = () => screen.getByRole('button', { name: copy.coldStartBegin })
    const ask = () => screen.findByRole('alertdialog', { name: copy.startNewAsk })
    const keep = () => fireEvent.click(screen.getByRole('button', { name: copy.startNewNo }))
    const unlockCard = () => screen.findByLabelText(copy.unlockLabel)

    afterEach(() => {
      keeper.probe.mockReset()
      keeper.probe.mockImplementation(async () => ({ kind: 'none' }))
    })

    it('from the unlock face: the ask replaces the face under the app’s h1, and keeping the plan returns to the unlock with nothing deleted', async () => {
      await failTheUnlock(true)
      fireEvent.click(link())
      expect(await ask()).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1, name: copy.appTitle })).toBeInTheDocument()
      expect(screen.queryByLabelText(copy.unlockLabel)).toBeNull()
      expect(screen.getAllByRole('main')).toHaveLength(1)
      keep()
      expect(await unlockCard()).toBeInTheDocument()
      expect(deleteUnreadablePlan).not.toHaveBeenCalled()
    })

    it('from the recovery face, and from the restore over the plan it found unreadable: the same ask, and back to the unlock', async () => {
      await driveToUnlockScreen()
      fireEvent.click(screen.getByRole('button', { name: copy.unlockForgot }))
      await screen.findByTestId('recovery-flow', undefined, { timeout: 5_000 })
      fireEvent.click(screen.getByRole('button', { name: 'recovery-start-new' }))
      expect(await ask()).toBeInTheDocument()
      keep()
      await unlockCard()

      fireEvent.click(screen.getByRole('button', { name: copy.unlockForgot }))
      await screen.findByTestId('recovery-flow', undefined, { timeout: 5_000 })
      fireEvent.click(screen.getByRole('button', { name: 'recovery-restore-unreadable' }))
      expect(await screen.findByTestId('restore-flow')).toHaveAttribute('data-has-onstartnew', 'true')
      fireEvent.click(screen.getByRole('button', { name: 'restore-start-new' }))
      expect(await ask()).toBeInTheDocument()
      keep()
      expect(await unlockCard()).toBeInTheDocument()
    })

    it('from the unlock face through the restore: the store’s word travels with it', async () => {
      expect(await failThenRestore(true)).toHaveAttribute('data-has-onstartnew', 'true')
    })

    it('PLANTED-FAIL: the startup mount offers it only where no whole model is stored; keeping the plan returns there, offer and all', async () => {
      probeVault.mockResolvedValue({ kind: 'damaged', model: {} }) // both wraps are gone, and a backup’s key may still open the plan
      render(<App />)
      expect(await screen.findByTestId('restore-flow')).toHaveAttribute('data-has-onstartnew', 'false')
      cleanup()
      probeVault.mockResolvedValue({ kind: 'damaged' })
      render(<App />)
      expect(await screen.findByTestId('restore-flow')).toHaveAttribute('data-has-onstartnew', 'true')
      fireEvent.click(screen.getByRole('button', { name: 'restore-start-new' }))
      expect(await ask()).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1, name: copy.appTitle })).toBeInTheDocument()
      keep()
      const flow = await screen.findByTestId('restore-flow')
      expect(flow).toHaveAttribute('data-has-onstartnew', 'true')
      expect(flow).toHaveAttribute('data-replaces', 'false')
      expect(flow).toHaveAttribute('data-has-onback', 'false')
      expect(screen.queryByLabelText(copy.unlockLabel)).toBeNull()
      expect(deleteUnreadablePlan).not.toHaveBeenCalled()
    })

    it('deleted: on to the cold start, where a new plan begins', async () => {
      deleteUnreadablePlan.mockResolvedValue({ ok: true })
      await failTheUnlock(true)
      fireEvent.click(link())
      await ask()
      fireEvent.click(screen.getByRole('button', { name: copy.startNewYes }))
      expect(await screen.findByRole('heading', { level: 1, name: copy.coldStartQuestion })).toBeInTheDocument()
      expect(deleteUnreadablePlan).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('alertdialog')).toBeNull()
      expect(screen.getByRole('button', { name: copy.coldStartBegin })).toHaveAttribute('data-variant', 'primary')
    })

    it.each([
      { what: 'a setup another tab began there is offered', probe: async () => ({ kind: 'kept', kept: { draft: {}, step: 'income', completed: false } }), says: copy.coldStartResumeNote },
      { what: 'a read that fails names the entries', probe: async () => Promise.reject(new Error('read failed')), says: copy.coldStartUnread },
    ])('PLANTED-FAIL: deleted, and $what: never a new plan over them', async ({ probe, says }) => {
      keeper.probe.mockImplementation(probe)
      deleteUnreadablePlan.mockResolvedValue({ ok: true })
      await failTheUnlock(true)
      fireEvent.click(link())
      await ask()
      fireEvent.click(screen.getByRole('button', { name: copy.startNewYes }))
      expect(await screen.findByText(says)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: copy.coldStartBegin })).toBeNull()
    })
  })
})

describe('App — a whole plan beside one lost wrap: the card of the credential that is left', () => {
  const PASSPHRASE_LOST: Probe = { kind: 'damaged', model: {}, recoveryWrap: {} }
  const WORD_LOST: Probe = { kind: 'damaged', model: {}, passphraseWrap: {} }
  const lostIntro = () => screen.findByText(copy.unlockLostRecoveryIntro)
  async function openThePlan() {
    fireEvent.change(await screen.findByLabelText(copy.unlockLabel), { target: { value: 'plinth otter vivid casket 92' } })
    fireEvent.click(screen.getByRole('button', { name: copy.unlockButton }))
  }

  it('the passphrase’s record is lost: the recovery flow, told so, under the app’s h1', async () => {
    probeVault.mockResolvedValue(PASSPHRASE_LOST)
    render(<App />)
    expect(await screen.findByTestId('recovery-flow')).toHaveAttribute('data-lost', 'passphrase')
    expect(screen.getByRole('heading', { level: 1, name: copy.appTitle })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'recovery-recovered' }))
    expect(await screen.findByText('intake stub')).toHaveAttribute('data-hydrate', 'true')
  })

  it('the recovery word’s record is lost: the unlock card, told so, with no link to the recovery word', async () => {
    probeVault.mockResolvedValue(WORD_LOST)
    render(<App />)
    expect(await lostIntro()).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.unlockForgot })).toBeNull()
  })

  it('PLANTED-FAIL: no whole model, whatever wraps are left: the restore as ever, and the delete', async () => {
    probeVault.mockResolvedValue({ kind: 'damaged', passphraseWrap: {}, recoveryWrap: {} })
    render(<App />)
    expect(await screen.findByTestId('restore-flow')).toHaveAttribute('data-has-onstartnew', 'true')
  })

  it.each([
    { what: 'the startup check already knew', probe: WORD_LOST },
    { what: 'PLANTED-FAIL: the record was lost after a healthy startup check', probe: { kind: 'vault' } as Probe },
  ])('the unlock says a recovery word is needed ($what): it is set before the plan opens', async ({ probe }) => {
    probeVault.mockResolvedValue(probe)
    unlock.mockResolvedValue({ ok: true, readOnly: false, needsRecoveryWord: true })
    render(<App />)
    await openThePlan()
    expect(await screen.findByTestId('set-recovery')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: copy.appTitle })).toBeInTheDocument()
    expect(screen.queryByText('intake stub')).toBeNull()
    // Its Back: the card of the passphrase, which is still the only way in.
    fireEvent.click(screen.getByRole('button', { name: 'set-recovery-exit' }))
    expect(await lostIntro()).toBeInTheDocument()
    await openThePlan()
    fireEvent.click(await screen.findByRole('button', { name: 'set-recovery-done' }))
    const stub = await screen.findByText('intake stub')
    expect(stub).toHaveAttribute('data-hydrate', 'true')
    expect(stub).toHaveAttribute('data-read-only', 'false')
  })

  it('beside a tab that has the plan open it opens view-only, and no word is asked for', async () => {
    probeVault.mockResolvedValue(WORD_LOST)
    unlock.mockResolvedValue({ ok: true, readOnly: true })
    render(<App />)
    await openThePlan()
    expect(await screen.findByText('intake stub')).toHaveAttribute('data-read-only', 'true')
    expect(screen.queryByTestId('set-recovery')).toBeNull()
  })

  it('the quiet restore link: the mount with the ask and its own intro, no delete, and its cancel returns to the SAME card', async () => {
    probeVault.mockResolvedValue(WORD_LOST)
    render(<App />)
    await lostIntro()
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartRestoreAction }))
    const flow = await screen.findByTestId('restore-flow')
    expect(flow).toHaveAttribute('data-replaces', 'true')
    expect(flow).toHaveAttribute('data-lost', 'true')
    expect(flow).toHaveAttribute('data-has-onback', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'restore-cancel' }))
    expect(await lostIntro()).toBeInTheDocument()

    // A committed restore leaves the store whole, so its fallback is the PLAIN unlock card.
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartRestoreAction }))
    fireEvent.click(await screen.findByRole('button', { name: 'restore-exit-to-unlock' }))
    expect(await screen.findByText(copy.unlockIntro)).toBeInTheDocument()
  })

  it('the same from the recovery flow; a `lost` card never carries the delete on, whatever it is told', async () => {
    probeVault.mockResolvedValue(PASSPHRASE_LOST)
    render(<App />)
    await screen.findByTestId('recovery-flow')
    fireEvent.click(screen.getByRole('button', { name: 'recovery-restore-unreadable' }))
    const flow = await screen.findByTestId('restore-flow')
    expect(flow).toHaveAttribute('data-lost', 'true')
    expect(flow).toHaveAttribute('data-has-onstartnew', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'restore-cancel' }))
    expect(await screen.findByTestId('recovery-flow')).toHaveAttribute('data-lost', 'passphrase')
  })
})

describe('App — a setup kept in this browser', () => {
  afterEach(() => {
    keeper.probe.mockReset()
    keeper.probe.mockImplementation(async () => ({ kind: 'none' }))
    keeper.startOver.mockClear()
  })
  const KEPT = { kind: 'kept', kept: { draft: {}, step: 'income', completed: false } }

  it('with no vault, the cold start offers it and hands it to the app as it stands at the press', async () => {
    probeVault.mockResolvedValue({ kind: 'no-vault' })
    keeper.probe.mockResolvedValue(KEPT)
    render(<App />)
    const pick = await screen.findByRole('button', { name: copy.coldStartResume })
    keeper.probe.mockResolvedValue({ kind: 'kept', kept: { ...KEPT.kept, step: 'expenses' } }) // another tab moved it on
    fireEvent.click(pick)
    expect(await screen.findByText('intake stub')).toHaveAttribute('data-resume', 'expenses')
  })

  it('a read that fails still names the entries: it never offers a new plan over them', async () => {
    probeVault.mockResolvedValue({ kind: 'no-vault' })
    keeper.probe.mockRejectedValue(new Error('read failed'))
    render(<App />)
    // A failed read is not "this version can't open them": nothing was read. It gets its own words and a reload.
    expect(await screen.findByText(copy.coldStartUnread)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: copy.restoreRetry })).toBeInTheDocument()
    expect(screen.queryByText(copy.coldStartUnreadable)).toBeNull()
    expect(screen.queryByRole('button', { name: copy.newerVersionGet })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.coldStartBegin })).toBeNull()
  })

  it('a delete that fails says so and keeps the ask open', async () => {
    probeVault.mockResolvedValue({ kind: 'no-vault' })
    keeper.probe.mockResolvedValue(KEPT)
    keeper.startOver.mockRejectedValueOnce(new Error('delete failed'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: copy.coldStartStartOver }))
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartStartOverYes }))
    expect(await screen.findByRole('alert')).toHaveTextContent(copy.coldStartStartOverFailed)
    expect(screen.getByRole('button', { name: copy.coldStartStartOverNo })).toBeInTheDocument()
  })

  it('Start over deletes it and returns to "Start a new plan"; a saved plan always wins over a kept one', async () => {
    probeVault.mockResolvedValue({ kind: 'no-vault' })
    keeper.probe.mockResolvedValue(KEPT)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: copy.coldStartStartOver }))
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartStartOverYes }))
    expect(await screen.findByRole('button', { name: copy.coldStartBegin })).toBeInTheDocument()
    expect(keeper.startOver).toHaveBeenCalledTimes(1)
    cleanup()
    probeVault.mockResolvedValue({ kind: 'vault' })
    render(<App />)
    expect(await screen.findByLabelText(copy.unlockLabel)).toBeInTheDocument()
  })
})
