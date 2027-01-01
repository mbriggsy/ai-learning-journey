import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * A browser keeps a picture for 12 hours (public/_headers), so one that was painted again under its old name isn't seen.
 * Here `/art/x.webp` becomes `/art/<a name made from all the pictures>/x.webp`: change one, and every address is new.
 */
function newArtNewAddress(): Plugin {
  let out = ''
  return {
    name: 'new-art-new-address',
    apply: 'build',
    configResolved: (config) => { out = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const art = join(out, 'art'), hash = createHash('sha256')
      for (const f of (readdirSync(art, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort()) hash.update(f.slice(art.length).replaceAll('\\', '/')).update(readFileSync(f))
      const name = hash.digest('hex').slice(0, 10)
      renameSync(art, join(out, 'art-now'))
      mkdirSync(art)
      renameSync(join(out, 'art-now'), join(art, name))
      const pages = [...readdirSync(out).filter((f) => f.endsWith('.html')), ...readdirSync(join(out, 'assets')).filter((f) => /\.(js|css)$/.test(f)).map((f) => join('assets', f))]
      let found = 0
      for (const f of pages) writeFileSync(join(out, f), readFileSync(join(out, f), 'utf8').replace(/\/art\//g, () => { found++; return `/art/${name}/` }))
      if (!found) throw new Error('no page names a picture: has /art/ moved?')
    },
  }
}

export default defineConfig({
  plugins: [react(), newArtNewAddress()],
  build: {
    rolldownOptions: {
      input: {
        phone: resolve(import.meta.dirname, 'index.html'),
        tv: resolve(import.meta.dirname, 'tv.html'),
      },
    },
  },
})
