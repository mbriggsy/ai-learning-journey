/**
 * THE WHITE-PAGE NET. Every load of B9 starts this small file first, on its own. Whenever the app has shown nothing for
 * a few seconds, it says so in plain words and offers one button that loads B9 again from the server.
 *
 * Why it exists: once, after "Refresh now", the page stayed white for 30 seconds with no error logged (2026-12-23), and
 * the cause was never found. So this net leans on nothing the app needs:
 * - It is a plain script, loaded `async` from the top of `index.html`: no module, no import, no stylesheet.
 * - `sw-routes.js` tells the browser to ask the server for it as well as the service worker, so a stuck worker can't
 *   hold it back.
 * - It is styled through `element.style`, which the page's strict CSP allows (an inline `<style>` it would not).
 * - It draws beside `#root`, never inside it. If the app draws after all, the net leaves.
 *
 * NOTHING HERE TOUCHES THE SAVED PLAN OR THE KEPT ENTRIES (IndexedDB), AND NOTHING RELOADS BY ITSELF. The button drops
 * the service worker and its copy of the APP's own files, so that the reload reads the server and a bad copy can't come
 * back. It does that only once the server has answered: with no server, that copy is the only B9 there is. If the app
 * draws while the button works, the reload is off: he may be typing.
 *
 * WHAT IT CAN'T COVER: a worker that never answers for the page itself. Then no page arrives to carry this file. After
 * "Refresh now" the old page stays on the screen; a new tab waits until the browser gives up on the worker.
 */
;(() => {
  const TICK_MS = 250
  /** Six seconds, counted in ticks: a sleeping laptop or a background tab must not count as time spent white. */
  const WAIT_TICKS = 24
  const ANSWER_MS = 4000
  const BACK_MS = 1000
  let page = null
  let opened = false
  let blankTicks = 0

  const missingStyles = () => [...document.querySelectorAll('link[rel="stylesheet"]')].filter((link) => link.sheet === null)

  /** Whether the app shows any words. The app's hidden title does not count: it can stand over an empty page. */
  const drawn = () => {
    const root = document.getElementById('root')
    if (root === null) return false
    const words = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (words.nextNode()) {
      const at = words.currentNode.parentElement
      if (words.currentNode.data.trim() !== '' && at.closest('.sr-only') === null && at.getClientRects().length > 0) return true
    }
    return false
  }

  /** A promise, or a rejection when it takes too long. */
  const within = (ms, promise) => Promise.race([promise, new Promise((_, no) => setTimeout(no, ms))])

  const loadFromServer = async () => {
    try {
      // The query keeps the worker's stored copy from answering: this asks the server.
      const answer = await within(ANSWER_MS, fetch('/late-page.js?server', { cache: 'no-store' }))
      if (answer.ok) {
        const all = await within(ANSWER_MS, navigator.serviceWorker.getRegistrations())
        await within(ANSWER_MS, Promise.all(all.map((r) => r.unregister())))
        // Cache Storage holds the app's own files alone; his entries live in IndexedDB.
        const kept = await within(ANSWER_MS, caches.keys())
        await within(ANSWER_MS, Promise.all(kept.map((name) => caches.delete(name))))
      }
    } catch {
      // No server, or no service worker to drop: the reload below is still the best next step.
    }
    if (page !== null) location.reload()
  }

  const make = (tag, text, style) => {
    const el = document.createElement(tag)
    el.textContent = text
    Object.assign(el.style, style)
    return el
  }

  const show = () => {
    // A stylesheet that never arrives stops the browser from painting anything, this net included. Asking for it as a
    // print sheet lifts that hold; it goes back to the screen when it lands.
    // The app may then draw with no styles, so the net stays until they are in (`missingStyles`).
    for (const link of missingStyles()) {
      link.addEventListener('load', () => { link.media = 'all' }, { once: true })
      link.media = 'print'
    }
    const main = make('main', '', {
      position: 'fixed', inset: '0', zIndex: '100', display: 'flex', flexDirection: 'column', alignItems: 'center', boxSizing: 'border-box',
      padding: '64px 16px 24px', overflow: 'auto', background: '#f6f4f1', color: '#1c1917',
      font: "400 16px/1.5 'Figtree Variable', ui-sans-serif, system-ui, sans-serif",
    })
    main.id = 'late-page'
    const card = make('div', '', {
      display: 'flex', flexDirection: 'column', gap: '24px', boxSizing: 'border-box', width: '100%', maxWidth: '480px',
      padding: '32px', background: '#ffffff', border: '1px solid #d8d2c8', borderRadius: '12px',
    })
    const button = make('button', 'Reload the page', {
      minHeight: '44px', padding: '8px 20px', font: 'inherit', color: '#ffffff', background: '#3d57d9', border: '1px solid #3d57d9',
      borderRadius: '4px', cursor: 'pointer',
    })
    button.type = 'button'
    button.addEventListener('click', () => {
      // Never `disabled`: that would drop a keyboard's place on the page.
      if (button.getAttribute('aria-disabled') === 'true') return
      const asked = title.textContent
      button.setAttribute('aria-disabled', 'true')
      Object.assign(button.style, { cursor: 'default', opacity: '0.6' })
      title.textContent = 'Loading B9…'
      // Over unsaved work the browser asks before it reloads (`useUnloadGuard`). After Cancel this page is still here,
      // so the button must work again.
      void loadFromServer().then(() => setTimeout(() => {
        title.textContent = asked
        Object.assign(button.style, { cursor: 'pointer', opacity: '' })
        button.removeAttribute('aria-disabled')
      }, BACK_MS))
    })
    const title = make('p', opened ? 'This page has not opened yet.' : 'B9 has not opened yet.', { margin: '0 0 8px', fontSize: '22px', lineHeight: '1.3', fontWeight: '600' })
    const words = make('div', '', {})
    words.setAttribute('role', 'alert')
    words.append(
      title,
      // Before B9 opens, the page holds nothing of his. After that it can: the setup is kept as he types it, but a change
      // to a saved plan lives in this page alone until he saves it, and the reload drops it.
      make('p', opened
        ? 'Reload the page to load B9 again. B9 keeps your saved plan and your setup entries. If you changed a saved plan, you can lose the changes you haven’t saved.'
        : 'Reload the page to load B9 again. That deletes nothing you saved or entered.', { margin: '0' }),
    )
    card.append(make('h1', 'The Back Nine', { margin: '0', fontSize: '22px', lineHeight: '1.3', fontWeight: '600', color: '#5c4c64' }), words, button)
    main.append(card)
    document.body.append(main)
    // The app may be drawn under the net with no styles: only the net takes the keyboard.
    document.getElementById('root')?.setAttribute('inert', '')
    return main
  }

  setInterval(() => {
    // Once it has opened, a later screen may bring a stylesheet of its own: its words are enough.
    if (drawn() && (opened || missingStyles().length === 0)) {
      opened = true
      blankTicks = 0
      if (page === null) return
      page.remove()
      page = null
      document.getElementById('root')?.removeAttribute('inert')
    } else if (page === null && document.body !== null && ++blankTicks >= WAIT_TICKS) page = show()
  }, TICK_MS)
})()
