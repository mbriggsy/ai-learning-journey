// Starts the game: builds the pages, finds this laptop's Wi-Fi address, runs the server.
//   pnpm start                    port 8787, address found by itself
//   pnpm start 9000               another port
//   pnpm start 192.168.1.20       another address (or set GARY_IP)
//   GARY_CARD=copycat pnpm start  only rounds with that card on the list
// Plain Node, no shell, so it runs the same on Windows, Mac and Linux.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { networkInterfaces } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const port = Number(args.find((a) => /^\d+$/.test(a)) ?? process.env.GARY_PORT ?? 8787)
const chosenIp = args.find((a) => /^\d+\.\d+\.\d+\.\d+$/.test(a)) ?? process.env.GARY_IP

/** Only for tests and for an evening with that card. swap.ps1 clears it, so the family's copy never gets it by accident. */
const card = process.env.GARY_CARD

const VIRTUAL = /docker|veth|^br-|bridge|vmnet|vmware|virtualbox|vbox|vethernet|wsl|hyper-v|tailscale|zerotier|^tun|^tap|^wg|utun|vpn|nord|wireguard|bluetooth|loopback|llw|awdl/i
const HOME = [/^192\.168\./, /^10\./, /^172\.(1[6-9]|2\d|3[01])\./]

/** Wi-Fi first, whatever its numbers, then addresses that look like a home. */
function addresses() {
  const rank = ({ name, address }) => {
    const home = HOME.findIndex((r) => r.test(address))
    return (/wi-?fi|wlan|^wl|^en0$/i.test(name) ? 0 : 10) + (home < 0 ? 9 : home)
  }
  return Object.entries(networkInterfaces())
    .flatMap(([name, list]) => (list ?? []).map((a) => ({ ...a, name })))
    .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.') && !VIRTUAL.test(a.name))
    .sort((a, b) => rank(a) - rank(b))
    .map((a) => a.address)
}

// Both addresses, one at a time: Windows lets one program take 0.0.0.0 while another already has 127.0.0.1, and then
// each phone that joins gets one game or the other.
const taken = (address) => new Promise((done) => {
  const probe = createServer()
  probe.once('error', () => done(true))
  probe.once('listening', () => probe.close(() => done(false)))
  probe.listen(port, address)
})
const isBusy = async () => await taken('0.0.0.0') || await taken('127.0.0.1')

if (!(port > 0 && port < 65536)) {
  console.error(`"${port}" is not a port number. Try: pnpm start 8788`)
  process.exit(1)
}
if (await isBusy()) {
  console.error(`Port ${port} is busy: something else is using it, maybe this game in another window.\nClose that, or pick another port: pnpm start ${port === 8787 ? 8788 : port + 1}`)
  process.exit(1)
}

console.log('Waking the station up...')
// Tests that run side by side share one build: pnpm build first, then set GARY_BUILT for each.
if (!process.env.GARY_BUILT) await build({ root, logLevel: 'warn' })

const found = addresses()
const ip = chosenIp ?? found[0]
const wranglerPackage = createRequire(import.meta.url).resolve('wrangler/package.json')
const server = spawn(process.execPath, [
  resolve(dirname(wranglerPackage), 'bin/wrangler.js'), 'dev',
  // Tests stay on this computer, so a copy in a new folder never makes Windows ask about its firewall.
  '--ip', process.env.GARY_STATE ? '127.0.0.1' : '0.0.0.0', '--port', String(port), '--log-level', 'error', '--show-interactive-dev-session=false',
  ...(ip ? ['--var', `GARY_IP:${ip}`] : []),
  ...(card ? ['--var', `GARY_CARD:${card}`] : []),
  // Tests keep their rooms somewhere else. And each has a debug port of its own: Wrangler takes 9229 when it looks free, and
  // of two servers started in the same second, one then dies with "Address already in use".
  ...(process.env.GARY_STATE ? ['--persist-to', process.env.GARY_STATE, '--inspector-port', String(port + 1000)] : []),
], {
  cwd: root,
  stdio: ['ignore', 'inherit', 'inherit'],
  // Quiet: no usage reports, no banner, and no trip to the internet. The game runs without one.
  env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', CLOUDFLARE_CF_FETCH_ENABLED: 'false',
    // Wrangler's own debug page would be open to the whole Wi-Fi, and one bad query there freezes the game.
    X_LOCAL_EXPLORER: 'false' },
})
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => server.kill('SIGTERM'))
server.on('exit', (code) => process.exit(code ?? 0))

const isUp = async () => {
  try { return (await fetch(`http://127.0.0.1:${port}/tv`)).ok } catch { return false }
}
while (!(await isUp())) await new Promise((r) => setTimeout(r, 200))

const phones = `http://${ip ?? 'localhost'}:${port}`
console.log(`\n  On this laptop, plugged into the TV:  http://localhost:${port}/tv\n  On phones:                            ${phones}   (or scan the code on the TV)\n`)
if (card) console.log(`  Only rounds with "${card}" on the card list, where a table size has any.\n`)
if (!ip) console.log('  No Wi-Fi address found, so phones can’t join yet. Is this laptop on the Wi-Fi?\n')
else if (!chosenIp && found.length > 1) console.log(`  If phones can’t connect, stop with Ctrl+C and try: pnpm start ${found[1]}\n`)
