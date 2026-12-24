/**
 * THE WHITE-PAGE NET. Every load of B9 starts this small file first, on its own. If the app has drawn nothing a few
 * seconds later, it says so in plain words and offers one button that loads B9 again from the server.
 *
 * Why it exists: once, after "Refresh now", the page stayed white for 30 seconds with no error logged (2026-12-23), and
 * the cause was never found. So this net leans on nothing the app needs:
 * - It is a plain script, loaded `async` from the top of `index.html`: no module, no import, no stylesheet.
 * - `sw-routes.js` tells the browser to ask the server for it as well as the service worker, so a stuck worker can't
 *   hold it back.
 * - It is styled through `element.style`, which the page's strict CSP allows (an inline `<style>` it would not).
 * - It draws beside `#root`, never inside it. If the app draws after all, the net leaves.
 *
 * NOTHING HERE CLEARS STORAGE AND NOTHING RELOADS BY ITSELF. The button drops the service worker's registration (its
 * copy of the APP, never the saved plan or the kept entries) so that the reload reads the server. It does that only once
 * the server has answered: with no server, that copy is the only B9 there is, and a plain reload keeps it.
 */
;(() => {
  const WAIT_MS = 6000
  const ANSWER_MS = 4000
  const started = performance.now()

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
      }
    } catch {
      // No server, or no service worker to drop: the reload below is still the best next step.
    }
    location.reload()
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
    const page = make('main', '', {
      position: 'fixed', inset: '0', zIndex: '100', display: 'flex', flexDirection: 'column', alignItems: 'center', boxSizing: 'border-box',
      padding: '64px 16px 24px', overflow: 'auto', background: '#f6f4f1', color: '#1c1917',
      font: "400 16px/1.5 'Figtree Variable', ui-sans-serif, system-ui, sans-serif",
    })
    page.id = 'late-page'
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
      button.disabled = true
      button.textContent = 'Loading B9…'
      button.style.cursor = 'default'
      void loadFromServer()
    })
    const words = make('div', '', {})
    words.setAttribute('role', 'alert')
    words.append(
      make('p', 'B9 has not opened yet.', { margin: '0 0 8px', fontSize: '22px', lineHeight: '1.3', fontWeight: '600' }),
      make('p', 'Reload the page to load B9 again. That deletes nothing you saved or entered.', { margin: '0' }),
    )
    card.append(make('h1', 'The Back Nine', { margin: '0', fontSize: '22px', lineHeight: '1.3', fontWeight: '600', color: '#5c4c64' }), words, button)
    page.append(card)
    document.body.append(page)
    return page
  }

  let page = null
  const watch = setInterval(() => {
    if (drawn() && missingStyles().length === 0) {
      clearInterval(watch)
      page?.remove()
    } else if (page === null && document.body !== null && performance.now() - started > WAIT_MS) page = show()
  }, 250)
})()
