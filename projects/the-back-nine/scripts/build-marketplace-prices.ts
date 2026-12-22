/**
 * `node scripts/build-marketplace-prices.ts [year] [folder]`: rebuild `src/engine/constants/marketplacePrices.data.ts`, the
 * benchmark marketplace price for every county HealthCare.gov serves (note 26b, 2026-12-21). Run it each November or
 * December, when CMS publishes the next year's files. `folder` keeps the two downloads and reuses any already there.
 *
 * SOURCES (CMS, data.healthcare.gov): the QHP Landscape, individual market medical (every plan in every county, priced at
 * ages 21, 27, 30, 40, 50 and 60), and the Service Area file (which insurers cover only some ZIP codes of a county).
 *
 * THE BENCHMARK (26 CFR 1.36B-3): the second-lowest-cost silver plan in the county (f)(1), ranked and priced on the part of
 * the premium that pays for essential health benefits ((j)(1): "Premiums are allocated to additional benefits before
 * determining the applicable benchmark plan"), and the only silver plan where there is one (f)(8). Children's dental (f)(3)
 * adds nothing for adults (its Example 4), and B9 prices adults. One plan is one row: the file prints no cost-sharing or
 * tribal variants, and every plan in it takes adults.
 *
 * A SPLIT COUNTY is one whose benchmark would change without the insurers that serve only part of it.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { createInflateRaw, inflateRawSync } from 'node:zlib'

const year = Number(process.argv[2] ?? 2027)
const folder = resolve(process.argv[3] ?? mkdtempSync(join(tmpdir(), 'marketplace-')))
const BASE = `https://data.healthcare.gov/datafile/py${year}`
const OUT = resolve(import.meta.dirname, '../src/engine/constants/marketplacePrices.data.ts')

function need(ok: boolean, why: string): asserts ok {
  if (!ok) throw new Error(`[marketplace-prices] ${why}`)
}

async function download(name: string): Promise<Buffer> {
  mkdirSync(folder, { recursive: true })
  const at = join(folder, `py${year}-${name}`)
  if (!existsSync(at)) {
    const res = await fetch(`${BASE}/${name}`, { signal: AbortSignal.timeout(180_000) })
    need(res.ok, `${BASE}/${name} answered ${res.status}: is ${year} published yet?`)
    writeFileSync(at, Buffer.from(await res.arrayBuffer()))
  }
  return readFileSync(at)
}

/** Each file in a zip, still compressed, read from the zip's own directory. */
function zipEntries(zip: Buffer): Map<string, { method: number; data: Buffer }> {
  const end = zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'))
  need(end >= 0, 'not a zip file')
  const out = new Map<string, { method: number; data: Buffer }>()
  let at = zip.readUInt32LE(end + 16)
  for (let n = zip.readUInt16LE(end + 10); n > 0; n -= 1) {
    const [nameLen, extraLen, commentLen] = [zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32)]
    const local = zip.readUInt32LE(at + 42)
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
    const name = zip.toString('utf8', at + 46, at + 46 + nameLen)
    out.set(name, { method: zip.readUInt16LE(at + 10), data: zip.subarray(start, start + zip.readUInt32LE(at + 20)) })
    at += 46 + nameLen + extraLen + commentLen
  }
  return out
}

function unzip(entries: ReturnType<typeof zipEntries>, name: string): Buffer {
  const e = entries.get(name)
  need(e !== undefined, `the zip holds no ${name}`)
  return e.method === 0 ? e.data : inflateRawSync(e.data)
}

const unescapeXml = (s: string): string =>
  s.replace(/&(lt|gt|quot|apos|amp);/g, (_, n: string) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[n]!)

/** The first sheet's rows, one at a time, as column letter to text. */
async function* sheetRows(xlsx: Buffer): AsyncGenerator<Map<string, string>> {
  const entries = zipEntries(xlsx)
  const strings = [...unzip(entries, 'xl/sharedStrings.xml').toString('utf8').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
    unescapeXml([...m[1]!.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join('')),
  )
  const sheet = entries.get('xl/worksheets/sheet1.xml')
  need(sheet !== undefined && sheet.method === 8, 'the workbook holds no compressed first sheet')
  let rest = ''
  for await (const chunk of Readable.from([sheet.data]).pipe(createInflateRaw()).setEncoding('utf8')) {
    const rows = (rest + String(chunk)).split('</row>')
    rest = rows.pop()!
    for (const row of rows) {
      const cells = new Map<string, string>()
      for (const c of row.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const text = /<(?:v|t)[^>]*>([^<]*)<\/(?:v|t)>/.exec(c[3] ?? '')?.[1]
        if (text !== undefined) cells.set(c[1]!, c[2]!.includes('t="s"') ? strings[Number(text)]! : unescapeXml(text))
      }
      yield cells
    }
  }
}

function csvRows(text: string): Record<string, string>[] {
  const rows: string[][] = [[]]
  for (const m of text.replace(/^\uFEFF/, '').matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows[rows.length - 1]!.push(m[1]?.replaceAll('""', '"') ?? m[2] ?? '')
    if (m[3] !== ',') rows.push([])
  }
  const [head, ...body] = rows
  return body.filter((r) => r.length === head!.length).map((r) => Object.fromEntries(head!.map((h, i) => [h, r[i]!])))
}

interface Silver {
  readonly issuer: string
  /** The age-21 price, and the part of it that pays for essential health benefits. */
  readonly full: number
  readonly essential: number
}

const CENT = 0.01
function benchmark(plans: readonly Silver[]): Silver {
  const ranked = [...plans].sort((a, b) => a.essential - b.essential)
  const second = ranked[1] ?? ranked[0]!
  // A plan and its twin with adult dental or vision share an essential price: name the twin that costs less in full.
  return ranked.filter((p) => Math.abs(p.essential - second.essential) <= 2 * CENT).sort((a, b) => a.full - b.full)[0]!
}
const cents = (n: number): number => Math.round(n * 100) / 100

const landscape = await download('individual_market_medical.zip')
const serviceAreas = await download('service_area_PUF.csv')

const outer = zipEntries(landscape)
const columns = new Map<string, string>()
const counties = new Map<string, { state: string; name: string; plans: Silver[] }>()
let rows = 0
for await (const cells of sheetRows(unzip(outer, 'individual_market_medical.xlsx'))) {
  if (columns.size === 0) {
    if (cells.get('A') === 'State Code') for (const [letter, title] of cells) columns.set(title.trim(), letter)
    continue
  }
  const get = (title: string): string => {
    const letter = columns.get(title)
    need(letter !== undefined, `the file has no "${title}" column`)
    return cells.get(letter)?.trim() ?? ''
  }
  const fips = get('FIPS County Code')
  if (fips === '') continue
  rows += 1
  if (get('Metal Level') !== 'Silver') continue
  // Both go into the generated source as they are, so nothing but a county and a state code may pass.
  need(/^\d{5}$/.test(fips), `not a FIPS county code: ${JSON.stringify(fips)}`)
  need(/^[A-Z]{2}$/.test(get('State Code')), `not a state code: ${JSON.stringify(get('State Code'))}`)
  need(get('Child Only Offering') === 'Allows Adult and Child-Only', `a plan in ${fips} does not take adults: rank without it`)
  const full = Number(get('Premium Adult Individual Age 21').replace(/[$,]/g, ''))
  const share = Number(get('EHB Percent of Total Premium').replace('%', '')) / 100
  need(full > 0 && share > 0 && share <= 1, `an unreadable price in ${fips}`)
  const county = counties.get(fips) ?? { state: get('State Code'), name: get('County Name'), plans: [] }
  county.plans.push({ issuer: get('HIOS Issuer ID'), full, essential: full * share })
  counties.set(fips, county)
}
need(counties.size > 1500, `only ${counties.size} counties read: the file's shape has changed`)

/** By county, whether every service area an insurer files there is partial. */
const partial = new Map<string, Map<string, boolean>>()
for (const r of csvRows(serviceAreas.toString('utf8'))) {
  if (r.MarketCoverage !== 'Individual' || r.DentalOnlyPlan !== 'No' || r.County === '') continue
  const here = partial.get(r.County!) ?? new Map<string, boolean>()
  here.set(r.IssuerId!, (here.get(r.IssuerId!) ?? true) && r.PartialCounty === 'Yes')
  partial.set(r.County!, here)
}

const byState = new Map<string, string[]>()
const split: string[] = []
for (const [fips, { state, name, plans }] of [...counties].sort(([a], [b]) => a.localeCompare(b))) {
  const pick = benchmark(plans)
  const everywhere = plans.filter((p) => partial.get(fips)?.get(p.issuer) !== true)
  if (everywhere.length === 0 || Math.abs(benchmark(everywhere).essential - pick.essential) > CENT) split.push(fips)
  const lines = byState.get(state) ?? []
  lines.push(`    ['${fips}', ${JSON.stringify(name)}, ${cents(pick.essential)}, ${cents(pick.full)}],`)
  byState.set(state, lines)
}

const sha = (b: Buffer): string => createHash('sha256').update(b).digest('hex')
const now = new Date()
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
writeFileSync(
  OUT,
  `/**
 * GENERATED by \`scripts/build-marketplace-prices.ts\`, which says how each price is picked. Do not hand-edit.
 *
 * Read ${today} from CMS's plan year ${year} files:
 *   ${BASE}/individual_market_medical.zip (${rows.toLocaleString('en-US')} plan rows, sha256 ${sha(landscape)})
 *   ${BASE}/service_area_PUF.csv (sha256 ${sha(serviceAreas)})
 *
 * Each row: the county's FIPS code and name, then the benchmark silver plan's monthly price for one adult aged 21, first
 * the part the discount reads (essential health benefits), then the plan's full price.
 */
import type { MarketplaceCountyPrices } from './types'

export const marketplaceCountyPricesData: MarketplaceCountyPrices = {
  coverageYear: ${year},
  readOn: '${today}',
  /** Counties where the benchmark differs by ZIP code: an insurer near the bottom of the list serves only part of them. */
  splitCounties: [${split.map((f) => `'${f}'`).join(', ')}],
  states: {
${[...byState]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([s, lines]) => `    ${s}: [\n${lines.map((l) => `  ${l}`).join('\n')}\n    ],`)
  .join('\n')}
  },
}
`,
)
console.log(`[marketplace-prices] ${year}: ${rows} plan rows, ${counties.size} counties in ${byState.size} states, split: ${split.join(' ') || 'none'}`)
console.log(`[marketplace-prices] wrote ${OUT}`)
