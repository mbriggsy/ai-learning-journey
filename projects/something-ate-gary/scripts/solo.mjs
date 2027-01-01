// One person plays every seat: opens the TV and all the phones on one page, in a Chrome window of its own.
// The game must be running already (pnpm start).
//   pnpm solo          four players
//   pnpm solo 3        one to ten players; computer players take the other chairs
//   pnpm solo 4 8788   when the game is on another port
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const [phones = '4', port = '8787'] = process.argv.slice(2)

const up = await fetch(`http://127.0.0.1:${port}/tv`).then((r) => r.ok, () => false)
if (!up) {
  console.error(`The game is not running on port ${port}. Start it first, in another window: pnpm start`)
  process.exit(1)
}

const chrome = [
  process.env.CHROME,
  ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).map((p) => join(p, 'Google/Chrome/Application/chrome.exe')),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p))

const page = pathToFileURL(join(here, 'solo.html'))
page.search = new URLSearchParams({ phones, port }).toString()
if (!chrome) {
  console.log(`Chrome wasn't found. Open this in any browser:\n${page}`)
  process.exit(0)
}
// A profile of its own, so everyday tabs and settings stay out of it. Sound is let through: a key pressed on this page
// never reaches the board's frame, so the board could wait for one all evening.
spawn(chrome, [`--user-data-dir=${resolve(here, '../.chrome-solo')}`, '--no-first-run', '--no-default-browser-check', '--start-maximized', '--autoplay-policy=no-user-gesture-required', `--app=${page}`],
  { detached: true, stdio: 'ignore' }).unref()
console.log(`Opened: one TV and ${phones} phones. Type a name in each.`)
