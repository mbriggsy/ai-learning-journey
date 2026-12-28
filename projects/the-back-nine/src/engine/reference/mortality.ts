/**
 * Sex-specific COHORT survival table — l(age) / l(65), so P(alive at age | alive at 65) from 65 and above 1 below it — derived
 * from the SSA 2024 Trustees Report cohort life tables (Alternative 2 /
 * intermediate assumptions): the P1-exit PIN replacing the Gompertz directional
 * fit (2026-06-11).
 *
 * SOURCE (committed snapshot, DND/012 — the values come straight from SSA's
 * published l(x), never an engine formula): reference/ssa-snapshot/
 * CohLifeTables_{M,F}_Alt2_TR2024.csv + SHA256SUMS, fetched 2026-06-11 from
 * ssa.gov/oact/HistEst/CohLifeTables/2024/ (the WAF wants a full browser header
 * set + a retry loop — plain curl 403s intermittently). S(age|65) = l(age)/l(65).
 *
 * COHORT CHOICE (Briggsy-ratified 2026-06-11): male = the 1969 birth
 * cohort, female = the 1972 birth cohort — the primary household of
 * this personal tool. l(65): male 78,885 / female 87,002 per 100,000
 * births. Anchors: S(90|65) male 0.3209 / female 0.4348 → couple
 * at-least-one-to-90 0.6162. The retired Gompertz fit said 0.2799 /
 * 0.3800 / 0.554 — it UNDERSTATED longevity, i.e. was OPTIMISTIC about portfolio
 * survival; this swap moves every headline the honest (conservative) direction.
 * For households born in other years the baked curve errs: older cohorts →
 * longevity slightly overstated (conservative); younger → slightly understated.
 * Per-person birth-year keying is open in docs/backlog.md ("Mortality is keyed to the primary household's 1969/1972 cohorts …"); the committed
 * snapshot holds every cohort 1900–2100, so it re-derives with no re-fetch.
 *
 * NAMING CORRECTION (was wrong here + in three plan docs): there is NO
 * `table4c7.html` on ssa.gov — "4.C7" is Trustees-Report TABLE numbering, not a
 * filename. The period table at /STATS/table4c6.html is real; its cohort
 * sibling lives only in the HistEst downloadables used here.
 *
 * The table runs 0..119 (full SSA support; ages 0 to 64 since the early-death build: until then nobody could die before 65). Tail facts for THESE cohorts
 * (review-corrected 2026-06-11): the male integer l(x) first hits 0 at age 118
 * (117 is his last NONZERO row, S=0.000013); the FEMALE cohort is still nonzero
 * at the 119 terminus (l(119)=1, S=0.000011) — her terminal value is NOT the
 * data's own zero; survival past 119 is clamped to 0 by SURVIVAL_MAX_AGE (a
 * deliberate conservative truncation of her off-table age-120 death). Women
 * survive materially longer at every age — the reason the engine MUST key on
 * sex, never one blended rate.
 */
import type { Sex } from '@shared/model'

export interface SurvivalRow {
  readonly age: number
  /** l(age)/l(65) for a MALE of the 1969 birth cohort: from 65, P(a 65-year-old is alive at this age). */
  readonly male: number
  /** l(age)/l(65) for a FEMALE of the 1972 birth cohort: from 65, P(a 65-year-old is alive at this age). */
  readonly female: number
}

/** The age the table is divided by (S(65)=1). Not a floor on deaths: a reader conditions on a person's own age by dividing by its
 *  row, below 65 as above. */
export const SURVIVAL_BASE_AGE = 65
/** Oldest age in the table (the end of SSA's published support); survival past it
 *  is treated as 0 (a hard cap). Extended 115→119 at the pin (2026-06-11): the
 *  sampler is inverse-CDF on one uniform per person, so the extension changes the
 *  tail mapping only — never the draw schedule (CRN-safe, verified). */
export const SURVIVAL_MAX_AGE = 119

/** Ascending by age, 0..119, a row's index its age. S(65)=1 for both sexes, above 1 before it, monotone decreasing to 0. */
export const COHORT_SURVIVAL: readonly SurvivalRow[] = [
  { age: 0, male: 1.267668, female: 1.149399 },
  { age: 1, male: 1.237891, female: 1.131100 },
  { age: 2, male: 1.236255, female: 1.129882 },
  { age: 3, male: 1.235152, female: 1.129158 },
  { age: 4, male: 1.234227, female: 1.128583 },
  { age: 5, male: 1.233441, female: 1.128135 },
  { age: 6, male: 1.232807, female: 1.127779 },
  { age: 7, male: 1.232262, female: 1.127457 },
  { age: 8, male: 1.231793, female: 1.127181 },
  { age: 9, male: 1.231349, female: 1.126917 },
  { age: 10, male: 1.230956, female: 1.126698 },
  { age: 11, male: 1.230576, female: 1.126491 },
  { age: 12, male: 1.230209, female: 1.126284 },
  { age: 13, male: 1.229790, female: 1.126066 },
  { age: 14, male: 1.229321, female: 1.125802 },
  { age: 15, male: 1.228725, female: 1.125491 },
  { age: 16, male: 1.227901, female: 1.125089 },
  { age: 17, male: 1.226773, female: 1.124583 },
  { age: 18, male: 1.225214, female: 1.124020 },
  { age: 19, male: 1.223465, female: 1.123445 },
  { age: 20, male: 1.221512, female: 1.122859 },
  { age: 21, male: 1.219624, female: 1.122331 },
  { age: 22, male: 1.217595, female: 1.121767 },
  { age: 23, male: 1.215542, female: 1.121193 },
  { age: 24, male: 1.213615, female: 1.120629 },
  { age: 25, male: 1.211688, female: 1.120078 },
  { age: 26, male: 1.209786, female: 1.119503 },
  { age: 27, male: 1.207898, female: 1.118940 },
  { age: 28, male: 1.206136, female: 1.118354 },
  { age: 29, male: 1.204475, female: 1.117733 },
  { age: 30, male: 1.202903, female: 1.117055 },
  { age: 31, male: 1.201293, female: 1.116331 },
  { age: 32, male: 1.199632, female: 1.115584 },
  { age: 33, male: 1.197845, female: 1.114779 },
  { age: 34, male: 1.195956, female: 1.113905 },
  { age: 35, male: 1.193991, female: 1.112986 },
  { age: 36, male: 1.191963, female: 1.111986 },
  { age: 37, male: 1.189859, female: 1.110940 },
  { age: 38, male: 1.187602, female: 1.109791 },
  { age: 39, male: 1.185232, female: 1.108572 },
  { age: 40, male: 1.182798, female: 1.107262 },
  { age: 41, male: 1.180174, female: 1.105848 },
  { age: 42, male: 1.177524, female: 1.104285 },
  { age: 43, male: 1.174647, female: 1.102538 },
  { age: 44, male: 1.171617, female: 1.100653 },
  { age: 45, male: 1.168321, female: 1.098561 },
  { age: 46, male: 1.164784, female: 1.096343 },
  { age: 47, male: 1.160892, female: 1.093940 },
  { age: 48, male: 1.156570, female: 1.091377 },
  { age: 49, male: 1.151892, female: 1.088124 },
  { age: 50, male: 1.146859, female: 1.084067 },
  { age: 51, male: 1.141421, female: 1.080343 },
  { age: 52, male: 1.134246, female: 1.076630 },
  { age: 53, male: 1.125474, female: 1.072826 },
  { age: 54, male: 1.117538, female: 1.068780 },
  { age: 55, male: 1.109527, female: 1.064378 },
  { age: 56, male: 1.101350, female: 1.059608 },
  { age: 57, male: 1.092717, female: 1.054447 },
  { age: 58, male: 1.083451, female: 1.048884 },
  { age: 59, male: 1.073563, female: 1.042930 },
  { age: 60, male: 1.063016, female: 1.036597 },
  { age: 61, male: 1.051784, female: 1.029896 },
  { age: 62, male: 1.039843, female: 1.022862 },
  { age: 63, male: 1.027204, female: 1.015528 },
  { age: 64, male: 1.013906, female: 1.007919 },
  { age: 65, male: 1.000000, female: 1.000000 },
  { age: 66, male: 0.985511, female: 0.991701 },
  { age: 67, male: 0.970527, female: 0.982977 },
  { age: 68, male: 0.955112, female: 0.973771 },
  { age: 69, male: 0.939241, female: 0.963978 },
  { age: 70, male: 0.922824, female: 0.953438 },
  { age: 71, male: 0.905673, female: 0.942047 },
  { age: 72, male: 0.887583, female: 0.929634 },
  { age: 73, male: 0.868340, female: 0.916082 },
  { age: 74, male: 0.847804, female: 0.901336 },
  { age: 75, male: 0.825936, female: 0.885370 },
  { age: 76, male: 0.802725, female: 0.868175 },
  { age: 77, male: 0.778158, female: 0.849682 },
  { age: 78, male: 0.752184, female: 0.829774 },
  { age: 79, male: 0.724777, female: 0.808280 },
  { age: 80, male: 0.695886, female: 0.785062 },
  { age: 81, male: 0.665475, female: 0.759937 },
  { age: 82, male: 0.633555, female: 0.732799 },
  { age: 83, male: 0.600038, female: 0.703501 },
  { age: 84, male: 0.564746, female: 0.671893 },
  { age: 85, male: 0.527413, female: 0.637732 },
  { age: 86, male: 0.487862, female: 0.600802 },
  { age: 87, male: 0.446752, female: 0.561596 },
  { age: 88, male: 0.404804, female: 0.520609 },
  { age: 89, male: 0.362654, female: 0.478230 },
  { age: 90, male: 0.320872, female: 0.434841 },
  { age: 91, male: 0.280041, female: 0.390922 },
  { age: 92, male: 0.240768, female: 0.347038 },
  { age: 93, male: 0.203638, female: 0.303855 },
  { age: 94, male: 0.169272, female: 0.262132 },
  { age: 95, male: 0.138239, female: 0.222696 },
  { age: 96, male: 0.110934, female: 0.186260 },
  { age: 97, male: 0.087494, female: 0.153376 },
  { age: 98, male: 0.067884, female: 0.124376 },
  { age: 99, male: 0.051860, female: 0.099377 },
  { age: 100, male: 0.039082, female: 0.078320 },
  { age: 101, male: 0.029030, female: 0.060815 },
  { age: 102, male: 0.021221, female: 0.046470 },
  { age: 103, male: 0.015263, female: 0.034919 },
  { age: 104, male: 0.010788, female: 0.025758 },
  { age: 105, male: 0.007492, female: 0.018632 },
  { age: 106, male: 0.005096, female: 0.013195 },
  { age: 107, male: 0.003397, female: 0.009138 },
  { age: 108, male: 0.002206, female: 0.006172 },
  { age: 109, male: 0.001407, female: 0.004057 },
  { age: 110, male: 0.000875, female: 0.002586 },
  { age: 111, male: 0.000520, female: 0.001598 },
  { age: 112, male: 0.000304, female: 0.000954 },
  { age: 113, male: 0.000177, female: 0.000552 },
  { age: 114, male: 0.000089, female: 0.000310 },
  { age: 115, male: 0.000051, female: 0.000161 },
  { age: 116, male: 0.000025, female: 0.000080 },
  { age: 117, male: 0.000013, female: 0.000046 },
  { age: 118, male: 0.000000, female: 0.000023 },
  { age: 119, male: 0.000000, female: 0.000011 },
]

export const MORTALITY_SOURCE =
  'SSA 2024 Trustees Report cohort life tables (Alt2/intermediate), committed sha256-pinned snapshot at reference/ssa-snapshot/; male 1969 / female 1972 birth cohorts (the primary household), S(age|65)=l(age)/l(65); PINNED 2026-06-11 — a TR-vintage bump is a deliberate re-pin, never a silent refresh'

/** Helper for the curve as a function of (sex, age) — holds the first row below age 0 and
 *  0 past the table; linearly interpolates between integer ages (whole-year ages are
 *  the common case, so interpolation is a convenience, not a precision claim). */
export function survivalProbability(sex: Sex, age: number): number {
  if (age >= SURVIVAL_MAX_AGE) return 0
  const lowerIdx = Math.max(0, Math.floor(age))
  const lower = COHORT_SURVIVAL[lowerIdx]
  const upper = COHORT_SURVIVAL[lowerIdx + 1]
  if (lower === undefined || upper === undefined) return 0
  const frac = age - Math.floor(age)
  const s = (r: SurvivalRow) => r[sex]
  return s(lower) + (s(upper) - s(lower)) * frac
}
