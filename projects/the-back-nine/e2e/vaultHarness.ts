/**
 * The U4 vault e2e harness — bundled at spec time (vite JS API, IIFE) and injected into a
 * REAL browser page (Chromium; also WebKit, for the spec's @cross-browser arms) on the
 * no-CSP control origin. Everything the vitest suite proved against shims (fake-indexeddb,
 * node BroadcastChannel, no Web Locks) re-runs here against the real platform: real
 * IndexedDB transactions/rollback, real Web Locks, real cross-TAB BroadcastChannel.
 *
 * Each exported function returns plain JSON-able data (the spec asserts node-side).
 */
import { checkPassphraseFloor, derivePassphraseKey } from '../src/crypto/kdf'
import { clearVault, hasWebLocks, loadVault, openVaultDb } from '../src/store/db'
import { exportVault, restoreVault } from '../src/store/backup'
import { createSession, type VaultSession } from '../src/store/session'
import { profileDateSearch } from '../src/engine/dateSearchProfile'
import { validationMarket } from '../src/engine/reference/methodology'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, buildCandidateParams, type DateSearchInput } from '../src/engine/dateSearch'
import { personOffsetsFor, priceShiftOfRun } from '../src/engine/simulate'
import { earningsTestSchedule } from '../src/engine/earningsTest'
import { scenarioIdentityKey, type CurrentScenario, type OverlayParams, type PersonInputs, type Scenario, type SimulationParams } from '../src/shared/model'
import { DEV_SEEDS } from '../src/ui/devSeeds'
import { draftFromScenario } from '../src/ui/draftFromScenario'
import { currentEpochDay, scenarioFromDraft } from '../src/ui/scenarioFromDraft'

const MODEL: Scenario = {
  schemaVersion: 1,
  initialPortfolio: 1_100_000,
  annualSpendingReal: 50_000,
  stockWeight: 0.6,
  people: [
    {
      sex: 'female',
      currentAge: 53,
      retirementAge: 58,
      earnedIncomeReal: 95_000,
      socialSecurityReal: 27_000,
      socialSecurityClaimAge: 67,
    },
  ],
  survivorSpendingRatio: 1,
  drawdownPolicy: 'bracket-fill',
  seed: 0x0ddba11,
}

const PASSPHRASE = 'plinth otter vivid casket 92 lampoon'
const NEW_PASSPHRASE = 'gallant mosaic thunder eel 7 parquet'
/** The recovery credential — a second user-chosen passphrase, distinct from both dailies. */
const RECOVERY_PASSPHRASE = 'lattice harbor cinder vellum 48 thicket'

async function floor(passphrase: string) {
  const checked = await checkPassphraseFloor(passphrase)
  if (!checked.ok) throw new Error('harness passphrase below floor')
  return checked.passphrase
}

const modelsEqual = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

// Held open across calls so a second page can probe against a live writer.
let heldSession: VaultSession | null = null

export interface TrustLoopReport {
  readonly firstSaveOk: boolean
  readonly lockedStatus: string
  readonly wrongPassphraseReason: string
  readonly unlockOk: boolean
  readonly unlockReadOnly: boolean
  readonly modelRoundTripped: boolean
  readonly seedRoundTripped: boolean
  readonly saveOk: boolean
  readonly exportOk: boolean
  readonly vaultClearedToNoVault: boolean
  readonly restoreOk: boolean
  readonly reopenWithNewPassphraseOk: boolean
  readonly restoredModelEqual: boolean
  /** WHICH platform storage capabilities the engine running this loop actually exposes —
   *  measured, never assumed. Both of the first two are DEGRADABLE in `src/store/db.ts`:
   *  `underWebLock` falls through to a bare `fn()` when Web Locks is absent, and
   *  `requestPersist` returns null on absence and swallows a throw. So every boolean above
   *  can be true in an engine that has neither, and a cross-browser green would prove less
   *  than `vault.spec.ts`'s docblock claims. That spec records all three per project. */
  readonly caps: PlatformCaps
}

export interface PlatformCaps {
  readonly hasWebLocks: boolean
  readonly hasPersist: boolean
  readonly hasBroadcastChannel: boolean
}

/** Read in the page, at the end of the loop the report describes.
 *  `hasWebLocks` is IMPORTED from src/store/db.ts, never re-typed here: it is the very predicate
 *  `underWebLock` branches on, so `vault.spec.ts`'s "REAL Web Lock" assertion observes the
 *  production branch. A hand copy would survive a drift in that branch and keep the assertion green
 *  on the bare-`fn()` fallback — which is exactly the claim the assertion exists to refute. */
function platformCaps(): PlatformCaps {
  return {
    hasWebLocks: hasWebLocks(),
    hasPersist: typeof navigator.storage?.persist === 'function',
    hasBroadcastChannel: typeof BroadcastChannel === 'function',
  }
}

/** The full save → lock → unlock → export → wipe → restore loop on REAL IndexedDB. */
export async function runTrustLoop(): Promise<TrustLoopReport> {
  const db = await openVaultDb()
  await clearVault(db) // a clean slate even if a prior run leaked state

  const session = createSession(db)
  const saved = await session.firstSave(MODEL, await floor(PASSPHRASE), await floor(RECOVERY_PASSPHRASE))

  await session.lock()
  const lockedStatus = session.status()
  const wrong = await session.unlock('definitely not the passphrase')
  const wrongPassphraseReason = wrong.ok ? 'unexpected-ok' : wrong.reason

  const unlocked = await session.unlock(PASSPHRASE)
  const model = session.currentModel()
  const saveResult = await session.save({ ...MODEL, annualSpendingReal: 51_000 })

  const exported = await exportVault(db)
  await session.lock()

  await clearVault(db) // the wipe (models eviction / a new device)
  const afterClear = await loadVault(db)

  // Restore with the RECOVERY passphrase (the export carries only the recoveryWrap).
  const restored = exported.ok
    ? await restoreVault(db, exported.file, RECOVERY_PASSPHRASE, await floor(NEW_PASSPHRASE))
    : { ok: false as const, reason: 'export-failed' }

  const reopened = createSession(db)
  const reopenResult = await reopened.unlock(NEW_PASSPHRASE)
  const restoredModel = reopened.currentModel()
  await reopened.lock()

  return {
    firstSaveOk: saved.ok,
    lockedStatus,
    wrongPassphraseReason,
    unlockOk: unlocked.ok,
    unlockReadOnly: unlocked.ok ? unlocked.readOnly : true,
    modelRoundTripped: modelsEqual(model, MODEL),
    seedRoundTripped: (model as Scenario | null)?.seed === MODEL.seed,
    saveOk: saveResult.ok,
    exportOk: exported.ok,
    vaultClearedToNoVault: afterClear.kind === 'no-vault',
    restoreOk: restored.ok,
    reopenWithNewPassphraseOk: reopenResult.ok,
    restoredModelEqual: modelsEqual(restoredModel, { ...MODEL, annualSpendingReal: 51_000 }),
    caps: platformCaps(),
  }
}

/** Page-1 setup for the cross-tab test: create the vault and HOLD the writer session open. */
export async function setupActiveWriter(): Promise<{ ok: boolean }> {
  const db = await openVaultDb()
  await clearVault(db)
  heldSession = createSession(db)
  const saved = await heldSession.firstSave(MODEL, await floor(PASSPHRASE), await floor(RECOVERY_PASSPHRASE))
  return { ok: saved.ok }
}

/** Page-2 probe: unlock the same vault from a REAL second tab. */
export async function unlockFromSecondTab(): Promise<{ ok: boolean; readOnly: boolean; saveRefused: boolean }> {
  const db = await openVaultDb()
  const session = createSession(db)
  const unlocked = await session.unlock(PASSPHRASE)
  const save = await session.save({ ...MODEL, annualSpendingReal: 99_999 })
  await session.lock()
  return {
    ok: unlocked.ok,
    readOnly: unlocked.ok ? unlocked.readOnly : false,
    saveRefused: !save.ok && save.reason === 'not-writable',
  }
}

/** Release page-1's writer (the lock that frees the next unlock to claim writer-hood). */
export async function releaseActiveWriter(): Promise<{ ok: boolean }> {
  await heldSession?.lock()
  heldSession = null
  return { ok: true }
}

export interface KdfSpikeReport {
  /** Wall-clock of one PBKDF2-600k deriveKey. */
  readonly deriveMs: number
  /** Largest main-thread heartbeat gap WHILE deriving — the jank measurement. */
  readonly maxGapDuringDeriveMs: number
  /** Largest heartbeat gap during an idle control window (the baseline). */
  readonly controlMaxGapMs: number
  readonly ticksDuringDerive: number
}

/**
 * THE U4 KDF-LOCATION SPIKE: does a 600k-iteration deriveKey BLOCK the main thread?
 * A setTimeout(0) heartbeat runs through both an idle control window and the
 * derivation; if the platform runs PBKDF2 off-thread, the derive-window gaps match
 * the control baseline. If it blocks, one gap ≈ the whole derivation.
 */
export async function kdfSpike(): Promise<KdfSpikeReport> {
  const measureWindow = async (work: () => Promise<void>): Promise<{ maxGap: number; ticks: number }> => {
    const gaps: number[] = []
    let last = performance.now()
    let running = true
    const tick = (): void => {
      if (!running) return
      const now = performance.now()
      gaps.push(now - last)
      last = now
      setTimeout(tick, 0)
    }
    setTimeout(tick, 0)
    await work()
    running = false
    return { maxGap: gaps.length > 0 ? Math.max(...gaps) : 0, ticks: gaps.length }
  }

  const control = await measureWindow(() => new Promise((r) => setTimeout(r, 250)))

  let deriveMs = 0
  const derive = await measureWindow(async () => {
    const t0 = performance.now()
    await derivePassphraseKey('the spike measurement passphrase', new Uint8Array(16))
    deriveMs = performance.now() - t0
  })

  return {
    deriveMs,
    maxGapDuringDeriveMs: derive.maxGap,
    controlMaxGapMs: control.maxGap,
    ticksDuringDerive: derive.ticks,
  }
}

// ---------------------------------------------------------------------------
// U8 decrypt-on-return: the recompute wall-clock ("restoring…" design gate).
// ---------------------------------------------------------------------------

/** A representative full-overlay fuck-off-date household — MIRRORS the engine's own
 *  dateSearch.test.ts `coupleInput` (a 55/58 couple; tax + healthcare + accumulation ON), so
 *  the measured 16k cost reflects the REAL production overlay machinery, not a bare spine. */
const PROFILE_A: PersonInputs = {
  sex: 'male', currentAge: 55, birthYear: 1971, retirementAge: 60,
  earnedIncomeReal: 90_000, pia: 0, socialSecurityClaimAge: 70,
}
const PROFILE_B: PersonInputs = {
  sex: 'female', currentAge: 58, birthYear: 1968, retirementAge: 63,
  earnedIncomeReal: 70_000, pia: 0, socialSecurityClaimAge: 70,
}
const PROFILE_OVERLAY: OverlayParams = {
  taxEnabled: true, rmdEnabled: false, startCalendarYear: 2026,
  buckets: { taxable: 0, pretax: 1_000_000, roth: 0 }, filing: 'mfj',
  healthcareEnabled: true,
  enrolledPremium: Array.from({ length: 12 }, (_, t) => 10_000 + 100 * t),
  slcsp: Array.from({ length: 12 }, (_, t) => 9_000 + 100 * t),
  oopMedical: Array.from({ length: 12 }, (_, t) => 500 + 10 * t),
}
const PROFILE_PARAMS: SimulationParams = {
  initialPortfolio: 1_000_000, annualSpendingReal: 60_000, stockWeight: 0.6,
  people: [PROFILE_A, PROFILE_B], survivorSpendingRatio: 0.75,
  drawdownPolicy: 'pre-tax-first', market: validationMarket.value,
  paths: 2_000, maxHorizonYears: 40, longevityMode: 'fixed-horizon', overlay: PROFILE_OVERLAY,
}
const PROFILE_INPUT: DateSearchInput = {
  params: {
    ...PROFILE_PARAMS,
    overlay: {
      ...PROFILE_OVERLAY,
      accumulation: {
        contributionsByPerson: [
          { pretax: Array.from({ length: 12 }, () => 20_000) },
          { pretax: Array.from({ length: 12 }, () => 15_000) },
        ],
      },
    },
  },
  workingYearIrmaaMagiByPerson: [90_000, 70_000],
}

/** The working-year pay check's twin (U5): the same household answering W — set as a `DateSearchInput` field,
 *  never on `params.overlay.accumulation` (`buildCandidateParams` rebuilds that construct and would drop it) —
 *  with its second member claiming a $24,000 PIA at 62, below their entered stop at 63, so the earnings-test
 *  schedule runs on every candidate that keeps them at work past 62. */
const PROFILE_INPUT_W: DateSearchInput = {
  ...PROFILE_INPUT,
  params: { ...PROFILE_INPUT.params, people: [PROFILE_A, { ...PROFILE_B, pia: 24_000, socialSecurityClaimAge: 62 }] },
  workingYearCostReal: 60_000,
}
/** The W twin's control: the SAME household (the claiming second member included) without W, so the spike's
 *  percentage measures W's cost alone, never the PIA change that comes with the twin. */
const { workingYearCostReal: _w, ...PROFILE_INPUT_W_CONTROL } = PROFILE_INPUT_W

export interface RecomputeSpikeReport {
  /** ONE 16k-path `simulate` — the SPINE (already-retired) decrypt-on-return recompute cost. */
  readonly finalSingleSimulateMs: number
  /** The full 16k date sweep (window+1 candidates) — the DATE-route recompute cost (worst case). */
  readonly finalSweepMs: number
  readonly finalCandidateCount: number
  readonly finalRatioVsSingle: number
  /** The 2k provisional sweep — the interactive-refire tier, for contrast. */
  readonly provisionalSweepMs: number
  readonly outcomeKind: string
  /** The W-present twin's sweep (the pay check, U5), measured beside the W-absent one above — with the
   *  non-vacuity read the spec asserts before it records the time. */
  readonly withW: {
    readonly finalSweepMs: number
    readonly provisionalSweepMs: number
    /** The same twin household without W, at both tiers — the denominator of W's own cost. */
    readonly controlFinalSweepMs: number
    readonly controlProvisionalSweepMs: number
    readonly outcomeKind: string
    /** Every final-tier candidate's construct carried W (the twin really ran the check). */
    readonly everyCandidateCarriesW: boolean
    /** What the earnings test held back on the top candidate's no-death path, real $ (> 0: the schedule ran). */
    readonly topCandidateWithheldReal: number
  }
}

/**
 * THE U8 "restoring…" DESIGN GATE: the real decrypt-on-return recompute wall-clock on THIS
 * (reference) device's real JS engine. Fork D forces a tier:'final' (16k) recompute on
 * hydrate; this measures both shapes it can take — the spine single-run (retired household)
 * and the full date sweep (working household). Combine with kdfSpike().deriveMs for the total
 * unlock→answer wait. Pure-engine timing (no worker round-trip) — a slight UNDER-estimate vs
 * production (structured-clone + postMessage), same order of magnitude.
 */
export async function recomputeSpike(): Promise<RecomputeSpikeReport> {
  const now = (): number => performance.now()
  const seed = 0x0ddba11
  const final = await profileDateSearch(PROFILE_INPUT, seed, 'final', now)
  const provisional = await profileDateSearch(PROFILE_INPUT, seed, 'provisional', now)
  const finalW = await profileDateSearch(PROFILE_INPUT_W, seed, 'final', now)
  const provisionalW = await profileDateSearch(PROFILE_INPUT_W, seed, 'provisional', now)
  const finalControl = await profileDateSearch(PROFILE_INPUT_W_CONTROL, seed, 'final', now)
  const provisionalControl = await profileDateSearch(PROFILE_INPUT_W_CONTROL, seed, 'provisional', now)
  const candidates = Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) =>
    buildCandidateParams(PROFILE_INPUT_W, y, DATE_SEARCH_PATHS.final),
  )
  const top = candidates[DATE_OFFSET_WINDOW_TOP]!
  const { offsets, higherClaimOffset } = personOffsetsFor(top.people)
  const topSchedule = earningsTestSchedule({
    people: top.people,
    offsets,
    deathOffsets: top.people.map(() => top.maxHorizonYears),
    higherClaimOffset,
    horizonYears: top.maxHorizonYears,
    priceShift: priceShiftOfRun(top),
    startCalendarYear: top.overlay?.startCalendarYear, pretaxPremium: undefined })
  return {
    finalSingleSimulateMs: final.singleSimulateMs,
    finalSweepMs: final.sweepMs,
    finalCandidateCount: final.candidateCount,
    finalRatioVsSingle: final.ratioVsSingle,
    provisionalSweepMs: provisional.sweepMs,
    outcomeKind: final.outcomeKind,
    withW: {
      finalSweepMs: finalW.sweepMs,
      provisionalSweepMs: provisionalW.sweepMs,
      controlFinalSweepMs: finalControl.sweepMs,
      controlProvisionalSweepMs: provisionalControl.sweepMs,
      outcomeKind: finalW.outcomeKind,
      everyCandidateCarriesW: candidates.every((c) => c.overlay?.accumulation?.workingYearCostReal === PROFILE_INPUT_W.workingYearCostReal),
      topCandidateWithheldReal: topSchedule.tested ? topSchedule.withheld.reduce((a, b) => a + b, 0) : 0,
    },
  }
}

export interface KeptRoundTripReport {
  readonly firstSaveOk: boolean
  readonly unlockOk: boolean
  readonly resaveOk: boolean
  readonly reopenOk: boolean
  /** The kept what-ifs' bytes as planted, after the unlock, and after a re-save and a second reopen. */
  readonly planted: string
  readonly afterUnlock: string
  readonly afterReopen: string
  /** The whole plan reads the same on the identity compare (the wall-clock stamp aside: insight 073). */
  readonly identityEqual: boolean
  /** The re-save wrote today's stamp over the aged one (the fixture really was aged, and the save really wrote). */
  readonly stampMoved: boolean
  readonly keptCount: number
}

/** Act 6 · RC5: a plan holding kept what-ifs, saved AGE_DAYS ago (time never passes inside a run, so the age is written
 *  into the fixture), opened, run through the app's own hydrate and re-encode, saved again and reopened, on REAL
 *  IndexedDB: the list's bytes never move. */
export async function runKeptRoundTrip(): Promise<KeptRoundTripReport> {
  const AGE_DAYS = 40
  const db = await openVaultDb()
  await clearVault(db)
  const ready = scenarioFromDraft(DEV_SEEDS.retiredkept)
  if (!ready.ready) throw new Error('harness: the kept seed does not save')
  const savedAt = currentEpochDay() - AGE_DAYS
  // Each balance carries its day, as a save by this build does: the open dates one without (`draftFromScenario`), and the
  // identity compare below would read that as a change.
  const aged: CurrentScenario = {
    ...ready.scenario,
    savedAt,
    enteredAccounts: ready.scenario.enteredAccounts.map((a) => ({ ...a, balanceAsOf: savedAt })),
  }
  const session = createSession(db)
  const saved = await session.firstSave(aged, await floor(PASSPHRASE), await floor(RECOVERY_PASSPHRASE))
  await session.lock()
  const unlocked = await session.unlock(PASSPHRASE)
  const opened = session.currentModel() as CurrentScenario | null
  const hydrated = opened === null ? null : draftFromScenario(opened)
  const again = hydrated !== null && hydrated.ok ? scenarioFromDraft(hydrated.draft) : null
  const resave = again !== null && again.ready ? await session.save(again.scenario) : { ok: false as const }
  await session.lock()
  const reopened = createSession(db)
  const second = await reopened.unlock(PASSPHRASE)
  const back = reopened.currentModel() as CurrentScenario | null
  await reopened.lock()
  await clearVault(db)
  return {
    firstSaveOk: saved.ok,
    unlockOk: unlocked.ok,
    resaveOk: resave.ok,
    reopenOk: second.ok,
    planted: JSON.stringify(aged.keptWhatIfs),
    afterUnlock: JSON.stringify(opened?.keptWhatIfs),
    afterReopen: JSON.stringify(back?.keptWhatIfs),
    identityEqual: back !== null && scenarioIdentityKey(back) === scenarioIdentityKey(aged),
    stampMoved: back !== null && back.savedAt !== aged.savedAt,
    keptCount: aged.keptWhatIfs?.length ?? 0,
  }
}
