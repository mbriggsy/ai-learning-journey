// The five sounds, made in the browser with no files. Off until he turns it on; the choice is kept.
//
//   play(name)   canister drop lift throat switch
//   on()         whether sound is on
//   toggle()     turns it over and gives the new state
//
// STAND-IN (U8): the choice is kept, and nothing sounds yet.
const KEY = 'office-sound'
let loud = false
try { loud = localStorage.getItem(KEY) === 'on' } catch { /* private mode: it just will not be remembered */ }

export const on = () => loud
export function toggle() {
  loud = !loud
  try { localStorage.setItem(KEY, loud ? 'on' : 'off') } catch { /* as above */ }
  return loud
}
export function play(name) {}
