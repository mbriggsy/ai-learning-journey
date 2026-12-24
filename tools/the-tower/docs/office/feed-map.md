# The Tower: feed map for a second page

`B` = board.mjs, `I` = index.html, `D` = door.mjs, `R` = README.md, `C` = check.mjs, `P` = page-check.mjs, `DC` = door-check.mjs. Line numbers are as of 2026-12-23 (HEAD d806452f6). "Seen" = present in the real frame captured then; "code" = read from the code only. All times are epoch ms. Optional fields are absent, never null; only `hub` can be null. All examples are made up.

## 1. GET /events

`retry: 2000`, then one `snapshot` at once (B1232-1238). After that:
- **`snapshot`**: the whole picture, on a 1 s tick, only when its JSON changed (B1108-1112). About 19 KB with 10 sessions and 38 cloud lamps. No deltas, no SSE ids.
- **`sent`** `{id, from, to}`: one per message first seen after the server started, after that tick's snapshot (B1114-1131). `from`/`to` are session ids; `to` may be a cloud lamp id (`c:...`). Only when both ends are open; dropped once 60 s old. Look the summary up by `id` in `snapshot.feed`.
- `: still here` every 20 s (B1161): an SSE comment, invisible to page script.

**Top level** (B1056-1068): `sessions[]`, `hub` (session id or null: most messages in the last 3 h, else today, B1009-1018), `pairs[]`, `total` (messages today), `feed[]` (newest 12), `cloud[]`, `ties[]`, `week?`, `look`. Before the first good tick, `week` and `look` are both absent (B1075).

**sessions[]** (B1026-1054), sorted by name, numbers in natural order
| field | type | meaning |
|---|---|---|
| id, name | string | id is a uuid; name falls back to its first 8 characters |
| status | string | `busy` `idle` `waiting` `unknown`, or any new word Claude Code writes. Raw `shell` is sent as `idle` (B1037) |
| waitingFor? | string | `it asked a question` when `asked`; else Claude Code's own words, e.g. `permission prompt` |
| asked? | true | its closing words held a question (B1032) |
| since | ms | start of this state; for `asked`, when it asked |
| started | ms | session opened |
| wrote? | ms, floored to the minute | it or a helper last wrote to a transcript (B1025) |
| said? | int | messages today, sent plus received, cloud included |
| folder? | string | last part of its working folder |
| pct? | 0-100, one decimal | context window used |
| ready | bool | open, never given a turn, no messages, no cloud tie |
| talked | bool | a message today, or a cloud tie |
| unread? | int | sent to it today, arrival not seen |
| asking? / owes? | `[{of, at}]` / `[{by, at}]` | open questions it put / was put. `of` and `by` are NAMES, not ids |
| crew? | `{helpers: string[], flows: [{name, working: string[], done: int}]}` | labels only (B804, B830) |

`{"id":"0000...01","name":"build-1","status":"busy","since":1700000000000,"started":1699990000000,"wrote":1700000040000,"said":4,"folder":"my-app","pct":41.5,"ready":false,"talked":true,"crew":{"helpers":["Map the files"],"flows":[{"name":"review","working":["review:bugs"],"done":2}]}}`

**pairs[]** (B974-980): `a`, `b` (ids, a < b), `n` (messages today), `last` ms. Both ends open. `{"a":"0000...01","b":"0000...02","n":3,"last":1700000000000}`

**feed[]** (B1062): `id`, `at`, `from`, `to` (NAMES; may be closed sessions), `summary?`, `read` bool (always true for cloud), `asks?` `open`|`answered`. `{"id":"m-1","at":1700000000000,"from":"build-1","to":"lead-1","summary":"Tests pass","read":false,"asks":"open"}`

**cloud[]** (B907-963)
| field | meaning |
|---|---|
| id | `c:trig_...` (scheduled task) or `c:n:<name>` (known by name only) |
| name, state | state is `running` `idle` `due` `unknown` |
| at? | when that state was last checked, NOT when it began |
| due? / stopped? | start time while `due` / last activity while `idle` |
| link? | its claude.ai page |
| verdict? | only while `idle`: `done` `asked` `paused` `stuck` (B916 filters out `unread` and `working`) |
| whom? | with `asked` only: `you` or `tower`; absent = not clear |
| gist?, read? | one sentence; when the words were read |
| by? | NAME of the open session that runs it, only when `whom` is `tower` |

`{"id":"c:trig_x1","name":"cloud-1","state":"idle","at":1700000300000,"stopped":1700000000000,"link":"https://claude.ai/code/session_x1","verdict":"asked","whom":"tower","gist":"Asks which wording to keep.","read":1700000310000,"by":"lead-1"}`

**ties[]** (B899-906): `a` session id (open), `b` cloud id, `n` messages, `last` ms, `made?` true = it scheduled it. `{"a":"0000...01","b":"c:trig_x1","n":2,"last":1700000000000,"made":true}`

**week** (B844-864): `used` percent, `resets` ms, `at?` ms, `up` points risen over the last `over` minutes (at most 60). `{"used":38,"resets":1700400000000,"at":1700000000000,"up":3,"over":42}`

**look** (B1067): `busy?` true, `at?` last answer, `failed?` true|`"guard"`, `any?` true = something to ask about, `every?` ms (600000). `{"at":1700000000000,"any":true,"every":600000}`

## 2. Derived in the browser

"Pure" = depends only on its argument and the clock.
| fact | where | rule | pure? |
|---|---|---|---|
| Look | `lookOf` I529, `KNOWN` I478 | `ready` first, then busy/idle/waiting, else `unknown` | yes |
| Needs you (session) | `lookOf` = waiting | `status === 'waiting'` | yes |
| Needs you (cloud) | `asksYou` I600 | idle, verdict `asked`, `whom !== 'tower'` (absent whom counts) | yes |
| State words | `stateWords` I530, `howLong` I523 | minutes floored | yes |
| Waiting on X | `heldWords` I541, `STALL_MS` I540 | oldest `asking` at least 5 min old | yes |
| Time to wrap | `windowWords` I570, `paint` I581-583 | RAW `pct >= 60`; 59.6 prints 60% and is not "wrap" | yes |
| Helpers | `crewCount` I553, `crewLines` I546 | helpers + all `flows[].working`; beads cap at 16 (I559) | yes |
| Cloud done | `isDone` I601 | idle and verdict `done` | yes |
| Cloud words | `cloudWords` I610, `cloudLead` I1037, `VERDICT` I609, `CLOUD_LOOK` I596, `clock` I597 | see code | yes |
| Done chip | `FOLD_AT` I604, in `apply` I914-915 | 4 or more done: ALL done ones fold; 3 or fewer: none | copy the 2 lines |
| Header counts, tab count | `head` I844-873 | needs you = waiting + asksYou; cloud idle = all - running - due - asked-you - done, so stuck, paused and unknown count as idle | copy (mixed with DOM) |
| Line weight and fade | `join` in `place` I827-829 | width `1 + min(2.5, log2(n+1)/2)`; opacity .85 under 10 min, .45 under 60, else .2 | copy |
| Talks with | `sessionCard` I1005 | pairs holding the id, by `n` | copy |
| Started by / Written to by | `cloudCard` I1082-1086 | ties with `made` / with `n > 0` | copy |
| Week pace | `weekGone` I1103, `weekFullAt` I1105 | past the mark = `used > gone`; forecast only when `over >= 20` and `up > 0` | yes |
| Check now line | `paintLook` I1047-1058 | busy, guard, failed, at, never; in that order | copy |

**There is no stale rule.** Age is only words: `checked N ago` (cloud) and `Last wrote` (session, I997). A threshold in the office would be new.

**Copy these; do not share a file.** A `<script src>` in index.html would change the board page, be blocked by the CSP (B1182), get a 404 at the door (D130) and a 404 in page-check (P80). To hold the two pages together, a check can load both and compare results: these are top-level names in a classic script, so `page.evaluate` reaches them, as P already does with `apply`, `snap` and `stand`.

## 3. Routes

`handle` B1206-1246, in order: Host must be localhost, 127.0.0.1 or [::1] with the port (421); a foreign Origin is 403; `POST /go`, `POST /look` (Origin required); other methods 405; `/` and `/index.html`; `/events` (GET only); all else 404. `/office` answers 404 today (seen).
- **CSP** (B1182): `default-src 'none'`, inline style and script only, `connect-src 'self'`, `img-src data:`. So external scripts, stylesheets, image files, `<audio>`, web fonts, workers and framing are all blocked.
- **Least change:** one self-contained `office.html` (inline CSS, JS, SVG), a path constant beside B30, and one branch after B1231 that copies B1228-1230. `SAFE` stays as it is. Synthesized Web Audio needs no CSP change.
- **With asset files:** a fixed name-to-type list (never a joined path; `nosniff` needs the right type), and a CSP override on the `/office` response only: `script-src 'self'`, `style-src 'self'`, `img-src 'self'`, `media-src 'self'` as needed, beside `'unsafe-inline'` if inline code stays. Sound fetched and passed to `decodeAudioData` needs only the present `connect-src 'self'`.
- The page file is read per request, so page edits show on reload. A route needs the live board restarted (R13-21).
- `/go` and `/look` work from `/office` unchanged (same origin).
- **Door** passes `/`, `/index.html` (both as `/`) and `/events`; all else 404 (D124-130), at most 6 streams (D74). `/office` would not work from the phone until D125 passes it. The door is built, not switched on (R212-214).
- **Checks:** C reads only `/events`, `/go`, `/look`; it never fetches a page or reads the CSP, so nothing would notice a broken `/office`. C would notice a changed feed. P serves index.html itself with NO CSP header, so it cannot catch a CSP block. DC fails if the door passes a new path without DC194 being changed; its refused list is DC144.

## 4. Demo

`DEMO` I479; `demo()` I1350-1398 runs INSTEAD of EventSource (I1340). It builds a state object and drives the page only through `apply(state)` and `sent({from,to})`, one message every 2.6 s. A second page with those two functions can take it verbatim. Gaps for an office: nobody opens, closes, is renamed or changes state; ids are `t1`, `b1`, `c1` (not uuid or `c:`); its `sent` has no `id`; it fires `sent` for its first four messages at load. `full` (I1372) adds cloud-5 to 18: 18 cloud sessions in all: 13 done, one each running, due, asked, paused and stuck. P hands crews in through `apply` too, but its helpers are objects (P38) where the feed sends strings.

## 5. Page behaviour

- **Reconnect:** EventSource retries by itself; `onerror` shows `#lost`, `onopen` hides it (I1342-1346). The last picture stays. The next snapshot is applied as a normal update; `sent` events missed in the gap are never replayed.
- **First frame:** nothing special is needed for flights: only `sent` makes one, and history never does (C146 checks it). But lamps and list rows do play their entrance on the first frame (`@starting-style`, I105, I323).
- **Flights:** `sent()` drops everything while the tab is hidden (I1312); otherwise it queues and retries every 250 ms, about 3 s, until both spots exist and lamps have landed (I1288-1318).
- **Open and close:** diff by id in `apply` (I911-950). Gone = `data-leaving`, removed after 220 ms; new = appears on its spot, no fly-in (I781-786).
- **Rename:** same id, text updated in place, list rows too (I898-900). Sort order changes, so its place can move.
- **Clock:** a 15 s timer repaints ages, stalls, week and lines (I1331-1338), since a quiet board sends no frame.
- **Door:** `dblclick`, or Enter on the focused lamp, calls `go(id)` (I1264-1285). Cloud: opens `link`. Session: POST `/go?id=`; reply `{ok, why?, open?}`; `open` = claude.ai page to open instead. 404 not open, 429 one already on the way (B1191-1203). About 2 s.
- **Check now:** POST `/look`; reply `{ok, why?}`, 202 started or 200 not (I1059-1070, B1221-1225). It spends tokens. Hidden when away or nothing to ask.
- **Away:** `AWAY` I482 (hostname is not the laptop's): no Check now, no `/go`.
- **Access:** each lamp has `tabIndex=0`, `role=listitem` and a full `aria-label` (I507, I586, I927). Card opens on hover after 140 ms, at once on keyboard focus or tap; Escape or a second tap closes (I1201-1251). `#note` and `#lookSaid` are `role=status`.
- **Reduced motion:** CSS I414-421 stops loops; JS `calm` I477: no glide, no streak, the receiver still rings (I1301).
- **Tab count:** `(n) The Tower`, n = sessions waiting + `asksYou` clouds (I873).

## 6. Traps

1. **Colour is never the only sign:** each state has its own shape and words (I9-10, R40). Briggsy is colour blind.
2. **An idle session can carry a crew, and so can a waiting one.** Crew is skipped only for raw `idle` (B1097); raw `shell` is sent as `idle`, and `asked` turns a busy one into `waiting` with helpers still out (B1031, R51).
3. **Join on ids, not names.** `asking.of`, `owes.by`, `feed.from/to` and `cloud.by` are names; names can repeat or belong to closed sessions.
4. **Most cloud lamps have no owner in the feed** (31 of 38 seen): a tie needs its session still open (B900).
5. **Cloud state is only as new as `at`.** Always print the age (R91). A stopped one with no verdict may be finished or waiting; do not call it done.
6. **A cloud lamp's id can change** from `c:n:<name>` to `c:trig_...` when its task becomes known (from code): one leaves, one arrives.
7. **Busy is not proof of progress:** a long turn and a stuck one look alike; `wrote` is the sign (R304).
8. **`read` false means the arrival was not seen**; cloud messages can never be unread (R153).
9. **Repeat snapshots must not restart motion:** frames can come every second; the page moves a DOM node only when order really changed (I934-943) and redraws the card only when its words change (I1147).
10. **Never run a second board against the real `~/.claude`** (from code): its own 10-minute lookout timer (B1164) spends tokens again, both write the same file (B466), and each would show the other's lookout run as a session (`lookoutPids` is per process, B95, B352). Use `?demo`, a static server as P does, or `--home <made-up folder>` as C does.
11. **Open pages use up connections:** each holds one stream, and a browser allows about 6 per host over HTTP/1.1 (general browser limit, not tested here). Few asset files is safer.
12. **EventSource gives up for good on a non-200 answer** (web standard), e.g. the door's 502 or 503, while `#lost` still says it is trying.
13. **No message body may reach a page** (B13, C184): only the sender's short summary. Put names, summaries and gists in with `textContent`, as the board does; they are text written by sessions.

## 7. What the feed does not carry

| wanted | in board.mjs memory? |
|---|---|
| Handoff predecessor | No, anywhere. Best guess: the sender of the first message a fresh session received (`msgs`, B110), or the name's number. A guess, not a fact |
| When a session closed, or that one did | No. `registry` is overwritten each tick (B1079). A page can see an id vanish while it is open; the server could compare old and new there. `files` keeps the closed one's title and last write |
| Project folder | Sent as `folder`, last part only (10 sessions, 2 folders seen). Full path in `registry` `cwd`; do not send it whole |
| Session ids on feed rows | Yes, `today` holds `from`/`to` (B969); mapped to names at B1062 |
| Messages past the newest 12 | Yes, `today` and `msgs`, about a day more |
| When a message was read | No. `deliveredAt` carries the SENDING time (B985-986) |
| Who started a cloud session, if closed | Yes, `tasks` `.by` (B255); dropped at B900 |
| Helper identity, type, start, finish | Mostly no: ids and `agentType` are read and dropped (B787-804); workflow agents keep key and label (B766). Two helpers with one label look the same |
| Model, effort, current tool | No |
| Session's claude.ai page | Yes, `bridgeSessionId`; sent only as `/go`'s fallback |
| Name set when, and how | In the status file (`nameSince`, `nameSource`), held in `registry`, unused |
| Five-hour limit | In the meters file (null when seen), not read (B854) |

Adding a field is safe for the board page: it ignores ones it does not know. It does need the restart.
