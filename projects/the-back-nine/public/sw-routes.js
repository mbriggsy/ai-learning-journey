/**
 * Loaded by the service worker (`importScripts` in `vite.config.ts`). The white-page net (`late-page.js`) must arrive
 * even when this worker is stuck, so the browser asks the server for it too and takes whichever answers first. Offline,
 * the worker's own copy answers. A browser without `addRoutes` asks the worker alone, as for every other file.
 */
self.addEventListener('install', (event) => {
  event.addRoutes?.({ condition: { urlPattern: { pathname: '/late-page.js' } }, source: 'race-network-and-fetch-handler' })
})
