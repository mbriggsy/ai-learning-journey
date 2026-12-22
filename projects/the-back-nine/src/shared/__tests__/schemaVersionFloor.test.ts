/**
 * THE VERSION FLOOR — the schema-v4 plan's KTD1 (`docs/plans/features/schema-v4-old-copy-refusal-build-spec.md`),
 * raised to 5 by build 2's U10 (`docs/plans/features/working-year-surplus-build-spec.md`, KTD6).
 *
 * A ONE-WAY DOOR, guarded from OUTSIDE the commit it guards. Once a real save carries a version, a build
 * whose ladder top is lower meets that save with "This plan was saved by a newer version of the app" —
 * and there is no newer version to update to. The vault and every backup cut after it stay intact but
 * unreachable until a forward fix.
 *
 * WHY ITS OWN COMMIT. Every other version pin derives from `CURRENT_SCHEMA_VERSION` (KTD5), so a revert of
 * the bump's commit takes the constant AND those pins back together and stays green; the codec suite's
 * absolute pin for that version goes with the revert too, because it lives in the same commit. A
 * `git revert` of a bump cannot take this file with it, because no bump's commit touches it: the floor
 * was set to 4 in the commit after the schema-v4 bump, and raised to 5 in the commit after build 2's
 * go-live (`a9cacf22`, which wrote 5), and to 6 in the commit after gap 2's U9 (`5953cca9`, which wrote 6), to 7 in the commit after gap 3's U13 (`d55681ab`, which wrote 7), to 8 in the commit after gap 4's U2 (`f3313636`, which wrote 8), to 9 in the commit after gap 5's U1 (`4b59f034`, which wrote 9), to 10 in the commit after gap 5's U7 (`878bb291`, which wrote 10), to 11 in the commit after the one-time what-if build's U3 (which wrote 11), to 12 in the commit after the yearly yield build's U3 (`294de8fe`, which wrote 12), to 13 in the commit after gap 6's U4 (`e3562979`, which wrote 13), to 14 in the commit after gap 4's U14 (`86c96e0b`, which wrote 14), to 15 in the commit after gap 9's U5 schema step (`d1d9562cb`, which wrote 15), to 16 in the commit after the separate-stops build's U4 (`5d89d3fcb`, which wrote 16), to 17 in the commit after the account build (`ea16447d3`, which wrote 17), to 18 in the commit after his sit-down's note 8 (`1aa682685`, which wrote 18), to 19 in the commit after the single-stock what-if (`c03cd77a8`, which wrote 19), to 20 in the commit after his sit-down's notes 17 and 19 (`8ff21b967`, which wrote 20), and to 21 in the commit after his sit-down's note 26 (`7ad34501a`, which wrote 21).
 * Each later bump raises this floor in its own follow-up commit, the same way.
 *
 * The rule (never revert a bump once a real save carries it; never lower the constant; roll forward) is
 * stated once, in `docs/architecture.md` §7.3.
 */
import { describe, expect, it } from 'vitest'

import * as model from '../model'

/** The highest version a real save may already carry. Raise it, in its own commit, after each bump. */
const FLOOR = 21

/** Read through the module namespace, never a named import: a `git revert` of the bump that introduced the
 *  constant DELETES it, and a named import would then fail typecheck (TS2305) and red here on a matcher
 *  TypeError — never on the message below, which is the whole point of this guard. */
const current: unknown = (model as Record<string, unknown>).CURRENT_SCHEMA_VERSION

describe('the schema version floor (a one-way door once a real save exists)', () => {
  it('CURRENT_SCHEMA_VERSION never falls below the floor — lowering it, or reverting the bump that raised it, strands every real save made at the higher version', () => {
    expect(
      typeof current === 'number' && current >= FLOOR,
      `CURRENT_SCHEMA_VERSION is ${String(current)}, below the floor of ${FLOOR}. A real save may already carry ` +
        `version ${FLOOR}, and this build would show it as "saved by a newer version" with no newer version to ` +
        'update to. Never revert a schema bump or lower the constant once a real save exists — roll forward ' +
        '(docs/architecture.md §7.3).',
    ).toBe(true)
  })
})
