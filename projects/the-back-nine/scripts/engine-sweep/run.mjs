/* global process */
/**
 * `pnpm engine:identity`: the per-seed identity check an engine or `intakeMap` commit carries (the Act 5 plan's
 * Verification Contract). Freezes the base commit, records it, records the tree, compares key by key.
 *
 *   pnpm engine:identity [--base=<commit>=HEAD] [--strip=<arm prefix>,…] [--keys=a,b] [--plant=<key>] [--dir=<dir>] [--jobs=4]
 *   pnpm engine:identity --clean [--dir=<dir>]
 *
 * 1. Freeze (insight 148): `git archive <sha>:projects/the-back-nine src scripts tsconfig.json package.json
 *    vite-env.d.ts`, run from the repo root (the project-relative form fails), unpacked to `<dir>/frozen-<sha7>/`
 *    outside the repo, with `node_modules` junctioned to the project's. The tree's `scripts/engine-sweep/` is copied
 *    over the archive's, so both sides run one recorder (the record's `meta.recorder` proves it; a recorder that
 *    calls a function the base lacks fails loudly, which is right).
 * 2. Record the copy (cached as `<dir>/base-<sha7>-<recorder>.json`, so a second check against one base records the
 *    tree alone), then record the tree. `--plant` reaches the tree side only: the vacuity witness. A full tree record
 *    is also saved under its inputs' fingerprint (`fp-<recorder>-<inputs>.json`; `inputsFingerprint` below), and a
 *    base whose frozen copy has the same fingerprint reuses it instead of recording: after a unit's commit, the next
 *    unit's base is usually that unit's tree. The tree is fingerprinted before and after it records; a tree whose code
 *    moved meanwhile gets no result. Each side runs `--jobs` recorder processes at once (default 4) over a round-robin
 *    split of the sorted keys, merged into exactly the record one process writes (`--jobs=1` runs one).
 * 3. Compare (`compare.mjs`): the first printed line is the result line for the commit message.
 *
 * `<dir>` defaults to `<home>/.b9-engine-sweep`, never inside the repo (Grep, `doc:reanchor` and the collectors would
 * see a second `src`) and never in the temp folder (Windows Storage Sense emptied the frozen copies there on 2026-12-27). `--clean` removes the frozen copies and cached records, each junction first. Run it
 * alone, never beside the suite, a fit run or a mutant run: the date keys run the full search, about a minute each,
 * so a side takes about half an hour. `--keys` is for a quick partial read, never a commit's proof.
 */
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareRecords } from './compare.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const projectDir = resolve(here, '..', '..')
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const list = (s) => (s === undefined ? [] : s.split(',').filter((x) => x !== ''))
const fail = (msg) => {
  process.stderr.write(`[engine:identity] ${msg}\n`)
  process.exit(2)
}

function git(args, cwd) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (r.status !== 0) fail(`git ${args.join(' ')} failed: ${r.stderr.trim()}`)
  return r.stdout.trim()
}

const repoRoot = resolve(git(['rev-parse', '--show-toplevel'], projectDir))
const prefix = git(['rev-parse', '--show-prefix'], projectDir).replace(/\/$/, '')
const dir = resolve(arg('dir') ?? join(homedir(), '.b9-engine-sweep'))
if (!relative(repoRoot, dir).startsWith('..')) fail(`--dir must be outside the repo (got ${dir})`)
mkdirSync(dir, { recursive: true })

/** Remove a frozen copy: the junction alone first, never through it (`docs/landmines.md`), then the folder. */
function removeFrozen(frozen) {
  const link = join(frozen, 'node_modules')
  let st
  try {
    st = lstatSync(link)
  } catch {
    st = undefined
  }
  if (st !== undefined) {
    if (!st.isSymbolicLink()) fail(`${link} is a real folder, not the junction: not removing ${frozen}`)
    try {
      unlinkSync(link)
    } catch {
      rmdirSync(link)
    }
  }
  if (!existsSync(join(projectDir, 'node_modules', 'tsx'))) fail('the project node_modules looks damaged after removing a junction: stopped')
  rmSync(frozen, { recursive: true, force: true })
}

if (process.argv.includes('--clean')) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (name.startsWith('frozen-')) removeFrozen(p)
    else if (/^(base|tree|fp)-.*\.json(?:\.part\d+of\d+)?$/.test(name) || /^tree\.json(?:\.part\d+of\d+)?$/.test(name)) rmSync(p)
  }
  process.stdout.write(`[engine:identity] cleaned ${dir}\n`)
  process.exit(0)
}

const sweepFiles = readdirSync(here).filter((f) => /\.(ts|mjs)$/.test(f))
const recorderHash = createHash('sha256')
  .update(readFileSync(join(here, 'record.ts'), 'utf8').replace(/\r\n/g, '\n'))
  .digest('hex')
  .slice(0, 8)
const keys = arg('keys')
const plant = arg('plant')
const keysTag = keys === undefined ? '' : `-k${createHash('sha256').update(keys).digest('hex').slice(0, 8)}`
const sha = git(['rev-parse', '--verify', `${arg('base') ?? 'HEAD'}^{commit}`], projectDir)
const sha7 = sha.slice(0, 7)
const projectRequire = createRequire(join(projectDir, 'package.json'))
const tsxCli = projectRequire.resolve('tsx/cli')
const jobs = Number(arg('jobs') ?? 4)
if (!Number.isInteger(jobs) || jobs < 1 || jobs > 16) fail(`--jobs must be a whole number from 1 to 16 (got ${arg('jobs')})`)

/**
 * The recorder's inputs as one fingerprint, comments and types aside: every file under `<root>/src` outside a
 * `__tests__` folder and not a `*.test.ts(x)` (TypeScript through `ts.transpileModule` with comments removed, so a
 * comment-only or type-only edit is the same input; anything else, `.d.ts` included, by its bytes), plus the root's
 * tsconfig.json, package.json and vite-env.d.ts, and the PROJECT's pnpm-lock.yaml (both sides run on the project's
 * node_modules). The engine reads no clock or environment and the recorder pins every plant's day (record.ts), so equal
 * fingerprints under one recorder record byte-equal: the key a tree record is saved under, and a base is looked up by.
 * An untracked file in the tree counts too, so the tree's fingerprint can only miss a base, never match a wrong one.
 */
function inputsFingerprint(root) {
  const ts = projectRequire('typescript')
  const files = []
  const walk = (rel) => {
    for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
      const p = `${rel}/${e.name}`
      if (e.isDirectory()) {
        if (e.name !== '__tests__') walk(p)
      } else if (!/\.test\.tsx?$/.test(e.name)) files.push(p)
    }
  }
  walk('src')
  files.sort()
  const h = createHash('sha256')
  for (const rel of files) {
    const abs = join(root, rel)
    const body = /\.[cm]?tsx?$/.test(rel) && !rel.endsWith('.d.ts')
      ? ts.transpileModule(readFileSync(abs, 'utf8').replace(/\r\n/g, '\n'), {
          fileName: rel,
          compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.Preserve, removeComments: true, newLine: ts.NewLineKind.LineFeed },
        }).outputText
      : readFileSync(abs)
    h.update(`${rel}\0`).update(body).update('\0')
  }
  for (const [label, abs] of [
    ['tsconfig.json', join(root, 'tsconfig.json')],
    ['package.json', join(root, 'package.json')],
    ['vite-env.d.ts', join(root, 'vite-env.d.ts')],
    ['pnpm-lock.yaml', join(projectDir, 'pnpm-lock.yaml')],
  ]) {
    h.update(`${label}\0`).update(existsSync(abs) ? readFileSync(abs) : 'absent').update('\0')
  }
  return h.digest('hex').slice(0, 16)
}

/**
 * Merge `jobs` shard records (record.ts `--shard=k/N`) into exactly the record one process writes: the same meta in
 * the same field order, the keys in the side's sorted order. Refused unless every shard agrees on the recorder, the
 * Node version, the filter, the plant and the side's full key list, and their keys together are that list once each
 * (a lost shard must never read as "new, not compared" in `compare.mjs`).
 */
function mergeShards(parts) {
  const first = parts[0]
  const all = first.meta.shard?.all
  if (all === undefined) fail('a shard record carries no shard meta')
  for (const p of parts) {
    const s = p.meta.shard
    if (s === undefined || s.n !== parts.length || JSON.stringify(s.all) !== JSON.stringify(all)) fail('the shards disagree on the split or the key list')
    for (const f of ['recorder', 'node', 'plant']) if (p.meta[f] !== first.meta[f]) fail(`the shards disagree on meta.${f}`)
    if (JSON.stringify(p.meta.filter) !== JSON.stringify(first.meta.filter)) fail('the shards disagree on meta.filter')
    for (const k of p.meta.keys) if (!Object.hasOwn(p.keys, k)) fail(`a shard names key ${k} but holds no record for it`)
  }
  const got = parts.flatMap((p) => p.meta.keys)
  if (got.length !== all.length || [...got].sort().join('\n') !== [...all].sort().join('\n')) {
    fail(`the shards' keys are not the side's full list once each (${got.length} recorded, ${all.length} expected)`)
  }
  const held = Object.assign({}, ...parts.map((p) => p.keys))
  const keysOut = {}
  for (const k of all) keysOut[k] = held[k]
  const merged = { meta: { recorder: first.meta.recorder, node: first.meta.node, keys: all, filter: first.meta.filter, plant: first.meta.plant }, keys: keysOut }
  return `${JSON.stringify(merged, null, 1)}\n`
}

/** Record one side: one recorder process, or `jobs` of them at once over a round-robin split of the sorted keys. */
async function record(cwd, out, extra) {
  const args = [tsxCli, join('scripts', 'engine-sweep', 'record.ts')]
  if (keys !== undefined) args.push(`--keys=${keys}`)
  args.push(...extra)
  if (jobs === 1) {
    const r = spawnSync(process.execPath, [...args, `--out=${out}`], { cwd, stdio: ['ignore', 'inherit', 'inherit'] })
    if (r.status !== 0) fail(`the recorder failed in ${cwd} (exit ${r.status})`)
    return
  }
  const parts = Array.from({ length: jobs }, (_, i) => `${out}.part${i + 1}of${jobs}`)
  const exits = await Promise.all(
    parts.map(
      (part, i) =>
        new Promise((done) => {
          const child = spawn(process.execPath, [...args, `--out=${part}`, `--shard=${i + 1}/${jobs}`], { cwd, stdio: ['ignore', 'inherit', 'inherit'] })
          child.on('error', () => done(-1))
          child.on('exit', (code) => done(code))
        }),
    ),
  )
  if (exits.some((c) => c !== 0)) fail(`a recorder shard failed in ${cwd} (exits ${exits.join(', ')})`)
  writeFileSync(out, mergeShards(parts.map((p) => JSON.parse(readFileSync(p, 'utf8')))))
  for (const p of parts) rmSync(p)
}

// 1–2. The base: frozen and recorded, unless this recorder already recorded it, or recorded a tree of the same inputs.
const baseFile = join(dir, `base-${sha7}-${recorderHash}${keysTag}.json`)
if (existsSync(baseFile)) {
  process.stderr.write(`[engine:identity] base ${sha7}: cached record ${baseFile}\n`)
} else {
  const frozen = join(dir, `frozen-${sha7}`)
  if (existsSync(frozen) && !existsSync(join(frozen, '.complete'))) removeFrozen(frozen)
  if (!existsSync(frozen)) {
    process.stderr.write(`[engine:identity] freezing ${sha7} into ${frozen}\n`)
    mkdirSync(frozen, { recursive: true })
    const tar = join(frozen, 'frozen.tar')
    git(['archive', '--format=tar', '-o', tar, `${sha}:${prefix}`, 'src', 'scripts', 'tsconfig.json', 'package.json', 'vite-env.d.ts'], repoRoot)
    // Relative names and the copy as the working folder: GNU tar reads a drive letter as a remote host.
    const x = spawnSync('tar', ['-xf', 'frozen.tar'], { cwd: frozen, encoding: 'utf8' })
    if (x.status !== 0) fail(`tar failed: ${x.stderr}`)
    rmSync(tar)
    symlinkSync(join(projectDir, 'node_modules'), join(frozen, 'node_modules'), 'junction')
    writeFileSync(join(frozen, '.complete'), `${sha}\n`)
  }
  const target = join(frozen, 'scripts', 'engine-sweep')
  mkdirSync(target, { recursive: true })
  for (const f of sweepFiles) copyFileSync(join(here, f), join(target, f))
  // A full tree record saved by an earlier run under the same inputs IS this base's record (the fingerprint's
  // docblock says why): the previous unit's tree is usually this commit, comment edits after its run included.
  const saved = keys === undefined ? join(dir, `fp-${recorderHash}-${inputsFingerprint(frozen)}.json`) : undefined
  if (saved !== undefined && existsSync(saved)) {
    copyFileSync(saved, baseFile)
    process.stderr.write(`[engine:identity] base ${sha7}: the same inputs as a recorded tree, reused (${saved})\n`)
  } else {
    process.stderr.write(`[engine:identity] recording the base ${sha7}${jobs > 1 ? ` (${jobs} recorders at once)` : ''}\n`)
    await record(frozen, baseFile, [])
  }
}

// 2. The tree, fingerprinted before and after: a tree whose code moved while it was recorded is a mix of two trees,
// and a result line about it would describe neither (insight 148's live-side incident; a sibling session's edit).
const treeFile = join(dir, `tree${plant === undefined ? '' : `-plant-${plant}`}${keysTag}.json`)
const treeInputs = inputsFingerprint(projectDir)
process.stderr.write(`[engine:identity] recording the tree${plant === undefined ? '' : ` with $1 planted on ${plant}`}${jobs > 1 ? ` (${jobs} recorders at once)` : ''}\n`)
await record(projectDir, treeFile, plant === undefined ? [] : [`--plant=${plant}`])
if (inputsFingerprint(projectDir) !== treeInputs) {
  fail('the tree\'s code changed while it was being recorded (an edit to src, tsconfig, package.json or the lockfile): no result. Re-run with the tree still.')
}
if (plant === undefined && keys === undefined) copyFileSync(treeFile, join(dir, `fp-${recorderHash}-${treeInputs}.json`))

// 3. The compare.
const before = JSON.parse(readFileSync(baseFile, 'utf8'))
const after = JSON.parse(readFileSync(treeFile, 'utf8'))
const { ok, lines } = compareRecords(before, after, { strip: list(arg('strip')), baseLabel: sha7 })
process.stdout.write(`${lines.join('\n')}\n`)
process.stderr.write(`[engine:identity] records: ${baseFile} ${treeFile}\n`)
process.exit(ok ? 0 : 1)
