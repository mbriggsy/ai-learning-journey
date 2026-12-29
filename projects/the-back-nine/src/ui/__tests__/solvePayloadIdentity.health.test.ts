/**
 * The solve-payload identity gate's ACA household — its own file only so vitest runs it in parallel
 * with `solvePayloadIdentity.test.ts`, whose header carries the gate's law.
 *
 * F2 `healthnc` at 208 paths: pre-65 ACA years + NC, the household whose named-driver probe is LIVE —
 * at this path count the probe FLIPS the crown (`aca-enhanced-subsidies`), so the arm exercises the
 * probe's flip branch, not only its no-flip one (pinned below: a seam that silently skipped this
 * probe would name the sentinel instead, and the pin reds before the identity does).
 *
 * RE-DERIVED 2026-10-09 (the survivor-medical lean, SOLVER_CODE_VERSION 11): this arm ran at 128 paths,
 * where the lean's survivor-year spend (`healthnc` enters M $4,000) takes the flip away — the driver read
 * `sampling-noise-near-tie` (measured; the pre-lean engine flipped there). Swept 96–192: the flip sits at
 * 128 and 160 pre-lean, at 144 and 160 under the lean. 160 flips under BOTH, so the arm is not a knife
 * edge on that change.
 *
 * RE-DERIVED 2026-12-02 (the taxable basis follows prices, SOLVER_CODE_VERSION 16, b9-2): at 160 paths the
 * shrinking basis takes the flip away (the driver read `sampling-noise-near-tie`, CI run 46968431742).
 * Swept 96–192 under solver 16: the flip sits at 96, 128, 176 and 192. 176 flips under solver 15 too
 * (measured on a frozen copy of `dea53b6a`), so the arm moves to 176, again not a knife edge on the change.
 *
 * RE-DERIVED 2026-12-19 (medical costs outgrow prices, SOLVER_CODE_VERSION 31, b9-142): at 176 paths the growth takes the flip
 * away. Swept 96 to 224 under solver 31: 144, 160, 176 and 192 read `sampling-noise-near-tie`; 96 and 224 flip. 96 flipped under
 * solver 16 too, and it is the cheaper of the two, so the arm moves to 96. (Re-checked 2026-12-23 on the 2027 figures,
 * SOLVER_CODE_VERSION 34: 96 still flips.)
 *
 * RE-DERIVED 2026-12-23 (cash earns a cash return, before the 2027 figures): 96 no longer flips. Swept 112 to 224:
 * 112 reads `sampling-noise-near-tie`; 128, 144, 160, 176, 192, 208 and 224 all flip. The arm moves to 144, inside that run.
 *
 * RE-DERIVED 2026-12-29 (deaths before 65, SOLVER_CODE_VERSION 44): 144 no longer flips. Swept 96 to 224: 96, 112, 128, 144 and 176 read
 * `sampling-noise-near-tie`; 160, 192, 208 and 224 flip. The arm moves to 208, inside that last run.
 *
 * THE CAP, RE-DECLARED 2026-12-07 (b9-cloud-27): 180 s → 300 s, because the arm's real cost grew, measured. Alone
 * on one quiet 4-CPU machine, a frozen copy of U4's `54d9e87e` ran it in 97.4 s and 101.1 s, the tree at
 * `29c495a` in 125.2 s and 128.4 s (+27 %, the solver's own growth since U4); CI's 4-vCPU runner, where the late
 * project runs it alone, read 141–155 s on four green runs and 182 s on `78d461a`'s red (run 47903888741), the
 * same solve code. 300 s keeps the ~1.65× over the worst reading this cap had when 180 s was set (CI 98–122 s);
 * it is still a hang guard (the register's *The solve-payload identity gates time out under the laptop's
 * full-suite load…*, whose NEGATIVE rested on the cap declaring the real cost).
 */
import { describe, expect, it } from 'vitest'
import { assertSolveIdentical, identityRequest } from './solveIdentityFixtures'

describe('the solve-payload identity gate — the ACA household', () => {
  it('F2 healthnc · pay-less-tax — pre-65 ACA + NC: the live probe that flips the crown', () => {
    const req = identityRequest('healthnc', 'pay-less-tax', { paths: 208 })
    expect(req.base.overlay?.enrolledPremium?.some((p) => p > 0), 'F2: an ACA enrolled premium is priced').toBe(true)
    const out = assertSolveIdentical('F2', req, 'recommended')
    if (out.kind !== 'recommended') throw new Error('unreachable')
    expect(out.namedDriver, 'F2: the ACA probe must flip this crown').toBe('aca-enhanced-subsidies')
  }, 300_000)
})
