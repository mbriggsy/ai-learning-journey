/**
 * `pnpm home:promote [commit]`: put a commit's build at the app's permanent address, http://localhost:9009 (Briggsy,
 * 2026-12-19; U24 of `docs/plans/5-workbench-plan.md`). HEAD where no commit is given.
 *
 * THE ADDRESS IS FOR GOOD. A browser keeps what he typed by address, so a new port would strand it.
 * THE SERVER STAYS UP. It reads each file as it is asked for, so an update is a copy: the new hashed files land beside the
 * old ones (a page he has open still finds its own), then `index.html`, then `sw.js`, each by rename. The server restarts
 * only where its own two files changed.
 * ONLY FORWARD. It refuses a commit that isn't ahead of the one at home, and a build that reads an older saved plan than
 * the one there: it could not open what he has.
 *
 * `--start-with-windows` also adds the one sign-in entry that starts the server (his yes, 2026-12-19). To remove it, delete
 * the `TheBackNine` value under HKCU\Software\Microsoft\Windows\CurrentVersion\Run.
 */
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const PORT = 9009
const ADDRESS = `http://localhost:${PORT}/`
const PROJECT = resolve(import.meta.dirname, '..')
const HOME = join(homedir(), 'the-back-nine')
const SERVER_FILES = ['scripts/serve-dist-with-headers.ts', 'vercel.json']
const START = `conhost.exe --headless "${process.execPath}" "${join(HOME, SERVER_FILES[0]!)}" --home ${PORT}`

interface HomeRecord {
  readonly commit: string
  readonly schemaVersion: number
}

const git = (...args: string[]): string => execFileSync('git', args, { cwd: PROJECT, encoding: 'utf8' }).trim()
const powershell = (command: string): string =>
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { encoding: 'utf8' }).trim()
const refuse = (why: string): never => {
  console.error(`[home] refused: ${why}`)
  process.exit(1)
}

/** Replace one file at home in a single step, so no request ever reads half of it. */
function put(from: string, to: string): void {
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(from, `${to}.new`)
  renameSync(`${to}.new`, to)
}
const filesUnder = (dir: string, at = ''): string[] =>
  readdirSync(join(dir, at)).flatMap((n) => (statSync(join(dir, at, n)).isDirectory() ? filesUnder(dir, join(at, n)) : [join(at, n)]))

const served = async (): Promise<string | null> => {
  try {
    return await (await fetch(ADDRESS, { signal: AbortSignal.timeout(2_000) })).text()
  } catch {
    return null
  }
}

const args = process.argv.slice(2)
const commit = git('rev-parse', '--verify', `${args.find((a) => !a.startsWith('--')) ?? 'HEAD'}^{commit}`)
const recordPath = join(HOME, 'home.json')
const at = existsSync(recordPath) ? (JSON.parse(readFileSync(recordPath, 'utf8')) as HomeRecord) : null
if (at !== null) {
  try {
    git('merge-base', '--is-ancestor', at.commit, commit)
  } catch {
    refuse(`${commit.slice(0, 9)} is not ahead of ${at.commit.slice(0, 9)}, the build at home`)
  }
}

const work = mkdtempSync(join(tmpdir(), 'b9-home-'))
try {
  // The commit alone, never the working tree: an unfinished edit can't reach his plan. Run from this folder, git archives
  // this folder and nothing else (naming the folder too gives an empty archive).
  execFileSync('git', ['archive', '--format=tar', '-o', join(work, 'b9.tar'), commit], { cwd: PROJECT })
  const build = join(work, 'b9')
  mkdirSync(build)
  execFileSync('tar', ['-xf', '../b9.tar'], { cwd: build })
  const version = Number(/export const CURRENT_SCHEMA_VERSION = (\d+)/.exec(readFileSync(join(build, 'src/shared/model.ts'), 'utf8'))?.[1])
  if (!Number.isInteger(version)) refuse('the build names no saved-plan version')
  if (at !== null && version < at.schemaVersion) refuse(`it reads saved plans up to version ${version}; the one at home writes version ${at.schemaVersion}`)
  console.log(`[home] building ${commit.slice(0, 9)} (saved-plan version ${version})`)
  for (const step of ['pnpm install --offline --frozen-lockfile', 'pnpm build']) execFileSync(step, { cwd: build, stdio: 'inherit', shell: true })

  const dist = join(build, 'dist')
  const last = ['index.html', 'sw.js']
  for (const f of [...filesUnder(dist).filter((n) => !last.includes(n)), ...last]) put(join(dist, f), join(HOME, 'dist', f))
  writeFileSync(join(HOME, 'package.json'), '{ "private": true, "type": "module" }\n')
  writeFileSync(recordPath, `${JSON.stringify({ commit, schemaVersion: version } satisfies HomeRecord)}\n`)

  // The server's own files go in right before its restart: a run that died between the two would leave the old server up,
  // and the next run would see nothing to restart for.
  const serverMoved = SERVER_FILES.filter((f) => !existsSync(join(HOME, f)) || readFileSync(join(HOME, f), 'utf8') !== readFileSync(join(build, f), 'utf8'))
  for (const f of serverMoved) put(join(build, f), join(HOME, f))
  if (serverMoved.length > 0) {
    // Only this server, found by its own command line, and gone before the next one asks for the port.
    powershell(
      `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*${join(HOME, 'scripts')}*--home ${PORT}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; Wait-Process -Id $_.ProcessId -Timeout 10 -ErrorAction SilentlyContinue }; exit 0`,
    )
  }
  if (serverMoved.length > 0 || (await served()) === null) {
    // Started as sign-in starts it, outside this process, so it outlives the session that promoted it.
    powershell(`Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = '${START}' } | Out-Null`)
  }
  const built = readFileSync(join(dist, 'index.html'), 'utf8')
  const deadline = Date.now() + 20_000
  while ((await served()) !== built) {
    if (Date.now() > deadline) refuse(`${ADDRESS} does not serve the new build`)
    await new Promise((r) => setTimeout(r, 250))
  }
  console.log(`[home] ${commit.slice(0, 9)} is at ${ADDRESS}`)

  if (args.includes('--start-with-windows')) {
    powershell(`Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'TheBackNine' -Value '${START}'`)
    console.log('[home] it starts with Windows')
  }
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5 })
}
