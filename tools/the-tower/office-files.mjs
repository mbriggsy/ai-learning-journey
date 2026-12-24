// What the office page is made of, and the header it is served with. board.mjs, door.mjs and office-check.mjs read this
// one list: a path that is not on it is not served, and nothing is ever served by joining a path. A new file in office/
// goes on the list, and the board needs a restart to see it.
const HTML = 'text/html; charset=utf-8', CSS = 'text/css; charset=utf-8', JS = 'text/javascript; charset=utf-8'

// path -> { file, type }, file inside tools/the-tower/office/
export const OFFICE_FILES = new Map([
  ['/office', { file: 'index.html', type: HTML }],
  ['/office/office.css', { file: 'office.css', type: CSS }],
  ...['main', 'facts', 'plan', 'pen', 'people', 'rooms', 'stand', 'clouds', 'building', 'stage', 'motion', 'doors', 'sound', 'demo', 'sheet'].map((name) => [`/office/${name}.mjs`, { file: `${name}.mjs`, type: JS }]),
])

// The board's own policy with two changes: scripts come from files and never from the page itself, and styles may come
// from a file too. Inline style is allowed for the one style element that carries the drawings' moves.
export const OFFICE_POLICY = "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
