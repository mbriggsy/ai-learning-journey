---
title: The Office - Plan
type: feat
date: 2026-12-23
deepened: 2026-12-23
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# The Office - Plan

**Built and live since 2026-12-23** at `http://localhost:9010/office`. "The interface", "Sizes" and "The movement model" describe the code as it is; read them before changing it.

## Goal Capsule

- **Objective:** Briggsy can open `http://localhost:9010/office` and see, as a cartoon he would leave on a screen and show people, the same facts The Tower shows: who needs him, who is working, who is idle, who is waiting, and every message as it is sent.
- **Means:** a second page over the board's own feed, drawn in plain JavaScript modules from look A (KTD1 to KTD3).
- **Authority:** the Requirements, then "The interface", then the unit text. The board page wins on every state word and rule.
- **Stop and ask the lead session if:** a requirement cannot be met as written, or Briggsy picks another look before U4 to U6 start.
- **Execution profile:** one builder does U1. Then six lanes run side by side in separate files. The builder of lane E goes on to U10. Then one builder does U11 to U13. It ships as one piece of work.
- **Who finishes:** the lead session commits, pushes and restarts the live board in U13.

---

## Product Contract

### Summary

The Office is a 1960s cartoon building with its front wall cut off. Each open session is a person in a room. Messages travel in canisters through tubes and one copper mail machine. A session that needs Briggsy walks up and stands in line at his door. Cloud sessions sit on clouds outside.

### Problem Frame

The board of lamps is exact but plain. He asked for something "crazy creative and funny". Every joke must carry a real fact.

### Requirements

**The page**

- R1. `GET /office` serves the page and `tools/the-tower/index.html` does not change by one byte.
- R2. At 1440 x 731 the page fits with no scroll for up to 24 rooms. At 390 x 844 it scrolls down only.
- R3. Every fact has its own silhouette and its own printed words. Color is never the only sign.
- R4. Names and state words are at least 12 px as rendered, on both screens. Nothing is ever drawn over a name.
- R5. The count of who needs him, `2 need you`, is the largest text on the page. At zero it says `Nobody needs you`.

**Same truth as the board**

- R6. Every state word, threshold and count follows the board page's own rules, copied, and a check compares the two pages on the same facts.
- R7. The slab under each person prints the state and its extras: `time to wrap`, `1 not read yet`, `waits for lead-1, 7 min`, `6 agents helping`, `1 helper`, `ready, first day`, `busiest lately`.
- R8. The window figure says what it is, `48% full`, in every room at least 200 px wide. In narrower rooms the busiest session's slab says it, `busiest, 48% full`; with no busiest, the first room that has a figure does.
- R9. All twelve messages of the feed can be read, each with its time.
- R10. A state the page does not know still draws, and never stops the page.

**What moves**

- R11. A session keeps its room and its face, by session id, until it closes, also across page loads. A closed session's room goes up for rent and the next arrival takes it.
- R12. A session that starts to need him gets up, walks to the lift, rides up and joins the line. Answered, it goes back. Its room meanwhile is dark, the chair still swinging, and says `gone up to you`.
- R13. The landing's height never depends on how many are in line.
- R14. A `sent` event is one canister, once, on its real route: sender's pipe, shaft, machine, receiver's pipe, basket. History is never replayed.
- R15. A new session comes out of the lift with a box. A closing one carries its box out and its light clicks off. Both only when seen live.
- R16. A repeated snapshot, even one a second, never restarts a pose.
- R17. At most eight cloud pictures show at once. More than three done go to one pool party. A cloud that asks him counts in the number that need him and waves at his window.

**What he can do**

- R18. Resting the pointer, Tab or a tap on a person opens a card with the facts of the board's strip. Double-click or Enter goes to the session's tab (`POST /go`) or opens the cloud's page. `Check now` works (`POST /look`) and is hidden when away.
- R19. Sound is off until he turns it on, and the choice is remembered. Short effects only: canister, drop, lift, throat clearing for each new person in line, light switch.

**Living with it**

- R20. When the feed is lost the lights go out, only blinking eyes stay, and a sign says `THE TUBES ARE DOWN`. The page comes back by itself, also after the browser's stream has given up.
- R21. With reduced motion, poses change and nothing travels. A hidden tab draws nothing.
- R22. The target is under 15% of one core on this laptop with the crowded day, measured as in "Verification Contract". Up to 20% is accepted.
- R23. Code, demo, pictures and docs use made-up names only.

### Key Decisions

- **Look A is the base, with look C's mail machine in its mail room.** Judges ranked four looks; Briggsy has not picked yet. A different pick changes only the drawing files (`people`, `rooms`, `stand`, `clouds`, `building`). Governs R3, R12, R14.
- **This is a second page, not a change to the first.** Governs R1, R6.

### Scope Boundaries

Not built, on purpose:

- No code shared between the two pages and no link from the board to the office: both would change `index.html`. U10 holds the words together. The office's roof sign links to the board.
- No message bodies. The feed carries only the sender's summary.
- No partial folding of a cloud state ("3 shown, 4 more"). Revisit if he misses one.
- No agreement between two office tabs open at once. Both deal rooms by the same rule.
- No lift that carries two people, no sound files, no clock or calendar on his office wall.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One SVG at real pixel size, with a thin HTML layer on top.** The SVG's units are screen pixels, so a 13 px name is 13 px. The HTML layer holds what is pressed, scrolled or focused: one invisible spot per person, the buttons, the message log, the card. The SVG is hidden from screen readers and the spots carry the board's labels.
- KTD2. **Drawing functions return markup and never put a session's text in it.** From a `Person`, a `Picture` or `Facts` they read kinds, counts, minutes and flags only, never `name`, `status`, `slab`, `up`, `lines` or `label`. Only `stage` and `doors` write names, states and summaries, with `textContent`. No text from a session can then become markup.
- KTD3. **Keep look A's CSS animations, pause every one, and let one clock set their time 8 times a second.** Measured on this laptop's graphics, look A without its canister, share of one core:

  | Way | Page and graphics together |
  |---|---|
  | CSS animations left running | 20 to 29% |
  | **Paused, one clock steps them all** | **12.5 to 13%** |
  | `el.animate()` for each part, stepped the same way | 16 to 17% |
  | Code sets `transform` on the parts that changed | 36% |

  An animated part has its own layer. Without one, the big drawing is painted again at each change. So never move a held pose by writing `transform`. The clock gives every animation the page's own time, so a part drawn again lands on the frame it was on (R16).

  At rest the cost follows the number of pose changes in a second. When the page was put together, rain drawn as one move and not seven, and a slower step for the interns, took it from 15.8 to 13.5%. Count them before adding a fast one.

  Measured in U1: a thing that travels is cheapest as one `animate()` call over its whole trip, on its own layer. Moved from code on every frame, a canister cost more than twice as much while it flew, also with `will-change`. Its picture changes 25 times a second, as in a film, since the graphics draw the whole page again at each change. And never set the time of an animation that reduced motion has thrown away: that brings it back (`refit` in `motion.mjs`).
- KTD4. **Rooms come from a ladder of shapes, not from "whichever draws people largest".** Each rung keeps every room of the rung below, so a growing building moves nobody.
- KTD5. **The busiest session is marked by its furniture, not by a double room.** It gets a desk with a drawer unit, a small portrait where the pose leaves the wall free, and `busiest lately`. Who is busiest changes during a day, and a double room would then have to move people, which R11 forbids.
- KTD6. **A room is given the first time a session has anything to do.** Until then it stands or sits in the break room. "Anything to do" is: working, needs him, an unknown state, in today's conversation (`talked`), wrap, an open question, or helpers out. A room once given is kept until the session closes, even when `talked` goes false at midnight. The break room has four places; a fifth person gets a room.
- KTD7. **Words never wait for a walk.** Count, names and states change with the snapshot; figures follow.
- KTD8. **The building's size does not depend on the clouds.** The sky keeps its width, and clouds fold instead of pushing the building.
- KTD9. **`facts.mjs` and `plan.mjs` are pure.** They import nothing and touch no page, so the check runs them in Node.
- KTD10. **One list of files, `office-files.mjs`, is read by the board, the door and the check.** It exports `OFFICE_FILES`, a `Map` from path to `{ file, type }`, and `OFFICE_POLICY`, the header's text. Nothing is served by joining a path. The header is the board's own with two changes: `script-src 'self'`, and `style-src 'self' 'unsafe-inline'`, for the one `<style>` that carries the drawings' moves. No markup has a `style=`: a drawing writes its timing as `data-s="--d:.36s"`, and `motion.adopt` sets it on the element.
- KTD11. **The server's "still here" line becomes a named event, `here`.** Today it is a comment, which a page cannot see, so a phone with a dead link would show old facts as live. `index.html` has no listener for it, and `check.mjs` reads only `snapshot` and `sent`.

### Assumptions

These were decided here, not by Briggsy or the lead session. Each can be turned over cheaply before the unit named.

- A new session goes to the break room with its box, and carries the box up to its room at its first turn. When it starts work within seconds, the two walks become one (U3).
- The busiest session has no double room (KTD5). On a fresh deal it gets the middle floor next to the shaft (U3).
- The words are `busiest lately`, since the board counts the last three hours. When the newest message is three hours old or more the board counts the whole day, and they are `busiest today` (U2).
- The line stands by `since`, as the board counts it. Somebody new is nearly always at the back. One that opens with an old question goes in by the age of that question (U3).
- Working time picks the typing pose: under 3 min, 3 to 9, 10 to 19, 20 and up. Idle: under 10 min feet up, 10 to 29 paper planes, 30 and up asleep with the light off (U2, U4).
- The coffee man bites his nails when the week is ahead, and panics when it is ahead and 90% or more is used (U6).
- Two limits on showing everything. With three people already waiting for the lift, the next change is shown at once with no walk. A canister that has waited 8 seconds for its turn is let go; its log row is there (U7).
- With sound on, a hidden tab still clears its throat for somebody new in line, and always keeps the count in the tab title. It draws nothing (U1).
- The building waits five minutes before it shrinks (U3).
- Cloud workers all wear a flying cap, so none is mistaken for somebody in the building (U5). `Sound off` is a small button in the mail room's slab (U8).
- At 13 or more rooms a room is 146 px wide. A 13-letter name then leaves space for the state but not for extras. Those stay in the drawing, the card and the label (U7).

### Files

```
tools/the-tower/
  office-files.mjs     the list of served files and the header (KTD10)
  office-check.mjs     the one check; also a small server for building (--serve <port>) and the cost (--cost)
  office/
    index.html         the shell: one svg, one html layer, one script tag
    office.css         fonts, the html layer, the card
    main.mjs           start-up, the feed, the order of work on each snapshot
    facts.mjs          the board's rules and words, copied; cloud folds; the feed made ready to draw
    plan.mjs           rooms, faces, line, cloud places, all positions, all routes
    pen.mjs            palette, ink line, measuring, held drawings, things that several files draw
    people.mjs         24 faces, head and limbs
    rooms.mjs          a desk with its person, in every state
    stand.mjs          people on their feet, in the break room and on clouds
    clouds.mjs         clouds and folded clouds
    building.mjs       sky, roof, office, landing, shaft, lift, machine, urn, staff, lights out
    stage.mjs          keyed groups, layers, captions
    motion.mjs         the clock, walkers, the lift, canisters
    doors.mjs          spots, card, log, go, Check now, sound button
    sound.mjs          five effects
    demo.mjs           a made-up crew and a script of scenes
    sheet.mjs          every drawing in every state on one page (?demo=sheet)
```

All modules are `.mjs`, so Node and the browser read them the same way, and the server sends them as `text/javascript`. The page is served at `/office`, so its addresses are written in full: `/office/main.mjs`, `/office/office.css`. House style: two spaces, single quotes, no semicolons.

### The interface

Change a name or a shape here only with the lead session's word.

**Who may import whom**

| File | Imports |
|---|---|
| `facts`, `plan`, `sound`, `demo`, `doors` | nothing |
| `people` | `pen` |
| `rooms`, `stand`, `building` | `pen`, `people` |
| `clouds` | `pen`, `people`, `stand` |
| `motion` | `pen`, `people`, `stand`, and `mailRoute` and `walkRoute` of `plan` |
| `stage` | `pen`, all drawing files, and `adopt`, `drop`, `carOf` and `restX` of `motion` |
| `sheet` | `pen` and all drawing files |
| `main` | everything but the drawing files, and `measure` of `pen`. `demo` and `sheet` are loaded only when the address asks for them |

**Facts.** `facts.mjs` exports two functions. `read(snap, { now, away })` returns the object below. Its `snap` is the feed's snapshot with every text cut at 300 letters, and the cards are written from that. `card(facts, ids, { now, away })` returns a card as a list of lines `{ t, text, label?, values?, small?, pct?, id? }`, where `t` is `h3`, `lead`, `gist`, `gauge`, `row`, `h4`, `item` or `cap`. `ids` is a list: one session, one cloud, or `week`; or the members of a folded cloud or of the bunch in line, which gives a card of names. A line with an `id` can be pressed.

```
Facts   { snap, away, people: Person[], sky: Picture[],        // sky holds at most eight, already folded
          need:  { n, cloud, big: '3 need you', small: '1 of them in the cloud' },
          title: '(3) The Office',
          log:   { total, rows: [{ id, at, time, from, to, text, tag }] },
          week:  null | { used, gone, mood: 'calm'|'nervous'|'panic', lines: string[4], pace, label },
          look:  { show, any, busy, failed: null | 'cloud' | 'guard', button, words } }

Person  { id, name,
          look:   'busy' | 'idle' | 'waiting' | 'ready' | 'unknown',
          status, since, mins,                  // whole minutes in this state
          ask:    null | 'question' | 'permission' | 'other',
          pct:    null | number, wrap: boolean, // wrap is raw pct >= 60
          unread, agents, helpers,              // counts, 0 when none
          waits:  null | { of, mins },          // only from 5 minutes on
          talked, busiest,
          slab:   { state: string[], extras: string[][] },   // each a list of wordings, longest first
          up:     string[],                     // the words under it in line, longest first
          label }                               // the board's full label

Picture { key, ids: id[], count, name,          // key is the cloud's id, or 'fold:working'
          kind:   'working' | 'due' | 'late' | 'done' | 'asksYou' | 'asked' | 'paused' | 'stuck' | 'stopped' | 'unknown',
          clockAt: null | [hour, minute],       // always null for a folded cloud
          owners: id[],                         // open sessions tied to it; empty means no tube
          lines:  [string[], string[], string[]], label, link }
```

**The book and the plan**

| `plan.mjs` | Gives |
|---|---|
| `newBook()`, `readBook(text)`, `bookText(book)` | what is remembered: rung, rooms, break-room places, faces, cloud places; `low`, since when a smaller building is enough and the most rooms needed since then; `bare`, since when nobody is open |
| `settle(book, facts, size, now, wait = 300000)` | a new book after these facts. `size` is `{ w, h }`. `wait` is how long the building waits before it shrinks; `main` passes 5000 in the demo. The old book is not changed |
| `layout(book, facts, size, measure)` | the plan below. `measure(text, px)` gives a width; Node passes a stand-in |
| `mailRoute(plan, from, to)` | `{ up: [x, y][], down: [x, y][] }`, points at most 6 px apart. `up` is empty when the sender is gone, `down` when the receiver is |
| `walkRoute(plan, spotA, spotB)` | legs in order: `{ how: 'walk', level, x0, x1 }` or `{ how: 'lift', from, to }` |

```
Plan  { shape: '2x3@1440x731',                 // changes when anything that fabric draws moves; on the
                                               // phone it holds the rows of clouds too: '1x6+3@390x844'
        w, h, phone, scale, cx,                // h is the page height
        shaft: { x, w }, risers: [xLeft, xRight], crossY,   // crossY: where the right tube runs under the lift;
                                               // on the phone, where both tubes enter the machine
        trunks: [[x, y][], [x, y][]],          // each riser as points, from the top ceiling pipe into the machine
        levels: { landing, f0, f1, ..., ground },           // each { y, scale, pipeY }; y is where feet stand;
                                               // pipeY is null on the landing and on the ground
        roof: { x, y, w, h, at: { sign: { x, y, px }, count: { x, y, w, px, small: { x, y } },
                                               // small: where `1 of them in the cloud` starts
                                             said, button: { x, y, w, h }, man: { x, y, scale } } },
        office, landing, rest, mail, log, machine, urn: { x, y, w, h },
        door:  { x, w },
        rooms: [{ key: 'r:0:1:0', f, s, c, x, y, w, h, floor, pipeX, id: null | id }],
        line:  { places: [{ id, x, w }], scale, more: null | { ids, x, w } },
        chairs: [{ id: null | id, x, w }],     // the four places of the break room
        clouds: [{ key, place, right, x, y, w, h, tube: null | [x, y][] }],
        spots: { [id]: Spot }, faces: { [id or cloud key]: 0..23 } }

Spot  { kind: 'room' | 'line' | 'rest' | 'cloud' | 'out', level, x, key }
```

- **`x` is the left edge of everything that has a `w`.** A spot's `x` and a room's `pipeX` are where feet stand and the pipe hangs. `log` is the sheet of paper, `mail` the room around it. A room's `floor` is the y where feet stand. A spot's `key` is the room's key, `line`, `more` (the bunch), `rest:0` to `rest:3`, or the picture's key; a cloud's `level` is `sky`.
- The seat is max(53, 52 + 0.3 x (`w` / `scale` - 200)) units in from the room's end away from the shaft. `drawRoom` and `plan.spots` both use this, so a walker arrives at the chair.
- A room is `f` (floor from the top), `s` (0 left, 1 right) and `c` (place counted outward from the shaft).
- **Every line a canister runs on comes from the plan, and the drawings follow it.** `pipeX` is 25 units in from the room's shaft end. `pipeY` is the ceiling pipe of that floor. In every room the pipe's mouth is 70 units and the basket 44 units above the floor, at `pipeX`. The stage draws `clouds[].tube` as given.
- Every member of a folded cloud has a spot with the fold's key. `out` is level `ground`, x `cx`.
- A cloud's face is the hash of its key, modulo 24. `plan.faces` holds it under that key. It takes none from the sessions and is not in the book.

**Drawings.** `(0,0)` is where feet stand. Everything faces right; the caller flips and scales. `L` is a face, from `face(n)`.

`drawRoom` draws in units: `(0,0)` is the floor at the end away from the shaft, `x` runs to `w / scale` at the shaft, and its marks are in the same units. The stage flips it for the right side. `drawForRent`, `drawCloud`, `drawMachine`, `drawUrn`, `drawLift` and `drawRest` draw in pixels from the top left corner of their `w` x `h` box and are never flipped. `fabric` and `drawLightsOut` draw in page pixels.

| File | Function | Returns |
|---|---|---|
| `pen` | `INK DUSK CHALK HAM PIST TOB TAXI NIGHT`; `seed rnd f at slip line fill dot box wonk sign cels` | look A's pen, same names and arguments |
| `pen` | `canister typewriter carton cactus lampy zeds cobweb` | things more than one file draws |
| `pen` | `measure(text, px, lite)`, `fit(wordings, width, px, lite)` | a width; the longest wording that fits, or `''`. `lite` is the lighter face, class `lite`, which state words use |
| `people` | `face(n)`; `head torso arm leg hand shoe limb chair` | look A's parts, same arguments. `head` wraps itself in `<g data-head>`, which marks a face for the check. Its last argument may hold `s`, its size |
| `people` | `rise(L, rot, flip)`, `gaze(L, x, y, rot, o)` | how far a head reaches above its chin, so that a pose can keep it under a ceiling; the point between its eyes |
| `rooms` | `picture(person, room, { out, coming, jolt })` | a small plain object of all this drawing depends on. Its text, with the face number, `w`, `h` and `scale`, is the redraw key. `out` gives the empty chair in the dark, whatever the state. `coming` is taken off the basket. `jolt` gives the startled face of somebody whose message has just landed |
| `rooms` | `drawRoom(picture, L, w, h, scale)`, `drawForRent(w, h)` | `{ wall, svg, marks: { head, plate } }`. `wall` is one color of `WALL` (`busy`, `idle`, `dark`, `unknown`), painted by the stage under the pipes. Everything that jumps with the person is in `<g data-jump>`; a cloud has one too. `plate` is the empty box for the window figure, `{ x, y, w, h }`, drawn with the room and as wide as the words need in this font; `head` is `[x, y]` between the eyes, or `null` when they are shut or nobody is there |
| `stand` | `standing(pose, L)`, `walking(L, step, prop, left)`, `bunch(Ls)`, `poseFor(person, kind)` | markup, 95 to 100 units tall. `poseFor` gives the pose's name for `line` or `rest`; the pose `ride` is for the lift. `prop` is `new`, `leaving`, `form`, `ask`, `told` (the `!` of an answer), `hat` or `''`. `step` counts up, or is `still` for both feet on the ground. `left` says that the caller turns it to the left, so that the question mark still reads right |
| `stand` | `STEP` | the ground covered from one drawing of the walk to the next, in units |
| `stand` | `pilot pilotEyes hungCap tail` | the flying cap on a head, the point between its eyes, the cap with nobody in it, and the scarf; for `clouds` |
| `clouds` | `drawCloud(picture, L, w, h, right)` | `{ svg, marks: { head, belly } }`. It flips only its own figure, so no sign or clock reads backwards |
| `building` | `fabric(plan, facts)` | `{ sky, walls, pipes, front }`, drawn again only when `plan.shape` or the landing's wall changes |
| `building` | `drawMachine(mood, total, w, h)`, `drawUrn(week, w, h)`, `drawLift(w, h, taken)`, `drawRest(w, h)`, `drawRoofMan(look)`, `drawLightsOut(plan, heads, time)` | markup. `taken`: somebody rides, and the operator turns to the wall. The urn writes `week.lines` itself, since they hold no session's text. `drawLightsOut` returns three groups, `data-dark`, `data-eyes` and `data-sign`. `time` is the day and hour of the last event, printed under the sign: `Last heard from Wed at 5:36 PM`. With no time nothing was ever heard, and the dark hides the building completely |

Each drawing file also exports `css`, the keyframes and classes of its own moves, in look A's way. `pen` does too, for the ones that several files use: `cel`, `shake`, `rock`, `snore`, `zed`, and `still` (hidden with reduced motion). The stage puts them in one `<style>`, so no two files may use one name for a move; the check looks. Rules for all of them:

- A move sits on its own `<g>`. An animated `transform` replaces the attribute on the same element; it does not add to it.
- No `style=`. Timing goes in `data-s`, and `motion.adopt` turns it into style right after each draw. `cels` does this by itself.
- `rnd()` after `seed(...)`, never `Math.random`. No `Date`. No `id=`, except one in the machine for its round window.
- Text sizes are attributes in the drawing, never a rule in `office.css`, which would beat them all.

**Stage, motion, doors, sound**

| Function | Does |
|---|---|
| `stage.mount(svg)` | makes the layers; returns `{ walkers, canisters, lift }`, the three that `motion` draws in. While the lift's doors are shut the walker and the doors stand in the lift's layer, behind whoever is in line there |
| `stage.paint(facts, plan, { walking, coming })` | draws each group whose key changed. `walking` is a set of ids; `coming` maps an id to canisters on the way |
| `stage.flinch(id, sends)`, `note(id, from, text)`, `machine(mood)`, `ring(id)`, `lightsOut(on, time)` | one-off effects. `flinch` is the jump of whoever gets a message; with `sends` it is the small bend of whoever sends one. `ring` and `flinch` show nothing for somebody who is on the way |
| `stage.lift(y, svg, ms)` | the car's floor goes to `y` in `ms`. `svg` is a rider, `''` for an empty car on duty, `null` for a parked one, which the phone hides; left out, whoever is in it stays |
| `motion.start({ calm, layers, on })` | `on` is `{ flinch, note, machine, lift, lightRow, play, repaint }`, given by `main` |
| `motion.adopt(group)`, `drop(group)`, `pause()`, `resume()` | the clock. `adopt` pauses the group's animations and gives them the page's time, at once after each redraw |
| `motion.take(plan, facts, how)` | starts, re-aims and ends walks. `how` is `'live'` or `'cut'`. A cut also lands every canister |
| `motion.carOf(plan)`, `motion.restX(x)` | the size of the lift's car, and where feet stand on a place in the break room; for `stage` |
| `motion.post(msg)`, `motion.coming()`, `motion.walking()` | one canister; canisters on the way, by receiver; the ids walking at this moment |
| `doors.mount(html, { demo, sound, ring })`, `doors.paint(facts, plan, cardOf, linkOf)`, `doors.say(text)`, `doors.lightRow(id)`, `doors.off(on)` | `cardOf(ids)` gives a card's lines and `linkOf(id)` a cloud's page. `doors` sends `/go` and `/look` itself. In the demo it sends nothing and says so. `off(true)`: no spot, button or card while the lights are out |
| `sound.play(name)`, `sound.on()`, `sound.toggle()` | `canister drop lift throat switch` |
| `demo.crowd(now, { n, clouds, line })` | a made-up snapshot in the feed's own shape; with no counts, the crowded day. `--serve` sends it as its feed, so it stays |
| `demo.start({ apply, sent, lost }, query)` | runs what the address asks for. `&n=`, `&clouds=`, `&line=` and `&mail=<seconds>` give any other crowd, such as `?demo=still&n=20&clouds=40&line=8` |
| `sheet.mount(body, query)` | the sheet; returns the groups that `main` hands to `adopt`. `&size=146x61`, `&right`, `&grey`, `&only=cloud` |

**The order of work on each snapshot**, in `main.mjs`, and every 15 seconds with the last snapshot so that minutes move on:

1. `read` the facts and set the tab title. If somebody needs him who did not in the last snapshot, play `throat` once for each of them, 0.95 s apart, also in a hidden tab and with reduced motion, but not on the first snapshot after a page load or a lost feed. Stop here if the tab is hidden.
2. `settle` the book. Save it when it changed. The demo never saves.
3. `layout` the plan.
4. `motion.take`.
5. `stage.paint`.
6. `doors.paint`.

When `motion` calls `repaint` (somebody arrived; a canister was posted, landed or was let go), only steps 5 and 6 run again. Every `stage.paint` asks `motion.walking()` and `motion.coming()` afresh.

```mermaid
flowchart TB
  F["feed or demo"] --> M["main"]
  M --> R["facts.read"]
  R --> S["plan.settle, plan.layout"]
  S --> T["motion.take"]
  T --> P["stage.paint"]
  P --> D["rooms, stand, clouds, building"]
  P --> O["doors.paint"]
  T -- "repaint: arrived, posted, landed" --> P
```

### Sizes

| Laptop, 1440 x 731 | Pixels |
|---|---|
| Sky each side | 236 (16.4% of the width, 170 to 300) |
| Roof band | 64 high: sign (20 px letters), count (34 px), the cloud words (two lines of 13 px, 215 wide), `Check now` (124 wide, for `Asking the cloud`), roof man at scale 0.6. Where the window is too narrow for that, the count is 24 px and stands over the cloud words |
| Landing | 110 high plus a 34 slab. Office 236 to 506, door 520 to 594, line 608 to 1194 (586 wide), inside the thin line of the frame. Lift doors on its back wall at x 720 |
| Floors | 381 in all. Slab 34 each, two rows of words |
| Shaft | 674 to 766. Tubes at 685 and 755, a lift car 44 wide between them |
| Ground floor | 108 high plus a 34 slab. Log 18 to 500, machine 512 to 672, break room 766 to 1143, urn 1147 to 1436 |

The right-hand tube crosses at y 715, under the lift, and runs on behind the machine to x 640. The machine is 136 px tall and may stand over the slab, since it carries its own `MAIL ROOM` plate.

| Phone, 390 x 844 | Pixels |
|---|---|
| Roof | 104. First row: button and cloud words (220 wide; 358 when away, where there is no button). Second row: sign (14 px letters), count (28 px, or as large as `Nobody needs you` fits, 20 to 28), man at 0.55 |
| Landing | 110 plus a 34 slab. Office 64 wide, door 50, line 234 |
| Each floor | 118: picture 84, slab 34. One room of 165 px each side of a 44 px shaft |
| Break room | 138, as one more floor under the rooms, two places each side: picture 104, with the words `Break room` over the heads, and slab 34 |
| Clouds | 150 a row, two a row, 24 of air |
| Machine, log, urn | 150, 536 (twelve messages, two of them on two lines; with more it scrolls), 170 |

On the phone the lift car, 40 wide, runs in front of the tubes and is drawn only while somebody rides.

**Other widths.** Machine, urn, office and door keep their size; log, break room and line take what is left. Under 1150 px wide the phone layout is used, centered, with rooms no wider than 219.

### The seat rule

Ladder of shapes, as rooms a side x floors: **1x1, 1x2, 2x2, 2x3, 3x3, 3x4**, then one floor more each time. They hold 2, 4, 8, 12, 18, 24 rooms. A room must be at least 126 px wide; a narrower window stops at two a side. The phone's ladder is one room a side and as many floors as it takes.

- **Which rung:** the lowest one that holds everybody with a room.
- **Floor height:** 381 divided by the floors, never over 180. Under 95 the page grows instead. **People's scale:** the smaller of room width / 200 and (floor height - 34) / 101, never over 1.45.
- **A free room** is taken top floor first, then next to the shaft first, then left before right. On a fresh deal the busiest takes the middle floor next to the shaft, right side, and the rest follow in name order.
- **Growing** adds a floor at the bottom or a room at each outer end. Every `f`, `s`, `c` stays true. Nobody moves; rooms change size at once.
- **Shrinking** waits until a lower rung has been enough for five minutes. Then only people whose room is gone move, to the first free rooms.
- **Faces:** 24 designed ones. An id starts at its hash and takes the next face no open session has. Past 24 sessions a face can repeat.

Everybody has a room in this table, the tightest case. The crowded day has 11 rooms and 3 people in the break room.

| Sessions | Laptop rung | Rooms (for rent) | Picture | Floor | Scale | Laptop page | Phone floors |
|---|---|---|---|---|---|---|---|
| 1 | 1x1 | 2 (1) | 438 x 146 | 180 | 1.45 | 731, 201 of sky above | 1 |
| 6 | 2x2 | 8 (2) | 219 x 146 | 180 | 1.09 | 731, 21 of sky above | 3 |
| 11, the crowded day | 2x3 | 12 (1) | 219 x 93 | 127 | 0.92 | 731 | 6 |
| 14 | 3x3 | 18 (4) | 146 x 93 | 127 | 0.73 | 731 | 7 |
| 20 | 3x4 | 24 (4) | 146 x 61 | 95 | 0.61 | 731 | 10 |

At 1280 x 640 the crowded day draws at scale 0.62 with no scroll. At 1920 x 1000 it draws at 1.45.

### The fold rule for clouds

1. **Done:** four or more become one pool party with the count. Three or fewer each keep a hammock.
2. Count the pictures. **Eight or fewer: stop.**
3. Otherwise fold one state at a time, and count again after each, in this order: done (two or three also become the pool party), stopped with nothing read, unknown, due and late together, paused, working, asked another session, stuck, asks him. A state folds whole, and only when it has two or more.
4. Still nine: stopped and unknown share one picture, `7 we cannot tell`. Eight kinds are then left. Run over every mix of the ten kinds with 0 to 4 of each (9,765,625), the worst case is eight.

A folded cloud shows up to three small copies of its state's drawing, the count (`6 working`) and the oldest age (`oldest check 40 min ago`). It has a tube when any member has an owner. Its card names every member, and each name opens its page.

**Places.** Left 1, right 1, left 2, right 2 and so on. A cloud keeps its place until it goes. Clouds that ask him swap into the top places, beside his window. Up to six pictures: three rows a side, 196 px each. Seven or eight: four rows, 147 px each. When the fourth row goes, a cloud in it takes the first free place.

| Clouds in the feed | What they are | Pictures | Laptop | Phone rows |
|---|---|---|---|---|
| 0 | | 0 | empty sky, same building | 0 |
| 5 | working, due, asked, paused, stuck | 5 | 3 left, 2 right | 3 |
| 18 | the same 5 and 13 done | 6 | 3 and 3 | 3 |
| 40 | 24 done, 6 stopped, 3 working, 2 due, 2 paused, 1 stuck, 1 asked, 1 asks him | 8, after folding stopped, due, paused, working | 4 and 4 | 4 |

Clouds never change the laptop page's height, so **the laptop is 731 px in all 16 cases.** The phone's height is `1208 + 118 x floors + (24 + 150 x rows when there are clouds)`:

| Phone page height | 0 clouds | 5 | 18 | 40 |
|---|---|---|---|---|
| 1 session | 1326 | 1800 | 1800 | 1950 |
| 6 | 1562 | 2036 | 2036 | 2186 |
| 14 | 2034 | 2508 | 2508 | 2658 |
| 20 | 2388 | 2862 | 2862 | 3012 |

The first phone screen always holds the count, the line and up to ten rooms.

### The queue rule

- **Order:** by `since`, longest wait at the door. When a `since` changes, that person's place changes.
- **A place** is as wide as the name plus 10 px, and at least 64.
- **If all places fit** the line, everybody stands. **If not,** people stand from the front while their places plus 72 px fit. The rest are a bunch of up to four heads with `3 more`. Its card names them all, and each name is a door. Each also has a dark room with its name, so no name is lost.
- **Space left over** is shared equally among those who stand, up to 150 px a place, also when there is a bunch.
- **One scale for the whole line:** its narrowest place / 92, never over 0.96. At the top of its hop the question mark, or the tallest hat, reaches 105 units. That is 101 px, just under the thin line of the frame (R13); `ask` in `stand` lowers a tall head to keep to it.
- **Words under each,** the longest that fits:

  | Asks for | Wordings |
  |---|---|
  | permission | `wants your OK, 1 min`, `OK? 1 min`, `1 min` |
  | an answer | `asked you, 6 min`, `asked, 6 min`, `6 min` |
  | anything else | `<its words>, 1 min`, `<its words>`, `needs you` |

  From one hour on, the last wording is the hours alone, `12 hr`.

| In line, names up to 9 letters | Laptop, 586 px | Phone, 234 px |
|---|---|---|
| 0 | no figures | the same |
| 1 | 1 at 150 px, scale 0.96 | the same |
| 2 | 2 at 150 px, scale 0.96 | 2 at 117 px, scale 0.96 |
| 3 | 3 at 150 px, scale 0.96 | 3 at 78 px, scale 0.85 |
| 5 | 5 at 117 px, scale 0.96 | 2 stand, `3 more`, scale 0.88 |
| 8 | 8 at 73 px, scale 0.80 | 2 stand, `6 more`, scale 0.88 |
| 12 | 8 stand, `4 more`, scale 0.70 | 2 stand, `10 more`, scale 0.88 |

With names of 13 letters a place is 91 px: a line of 8 on the laptop is 5 and `3 more`, a line of 3 on the phone is 1 and `2 more`.

The landing's wall is dark only when the count is 0. The ropes for a line are up, nobody is in it, and a tumbleweed rolls by. The words `Nobody needs you` are on the roof and are not said twice. With nobody in line but a cloud asking, it is lit and the count says `1 needs you`.

### The movement model

**Three speeds**

| What | Runs | When |
|---|---|---|
| Held poses | one timer, 8 steps a second, sets the time of every paused animation in view | always |
| Walkers and canisters | one `animate()` call for each leg of a trip, in held poses: a step is held 112 ms at most, a canister's picture 40 ms | only while there is one |
| Facts | on each snapshot and every 15 seconds | always |

**Live or cut.** A change is shown as motion only when it was seen happening. These are cuts, where everything is simply in its new place: the first snapshot after a page load, after the feed was lost, and after the tab was hidden; and reduced motion, always. When `plan.shape` changes, everyone in motion first jumps to their goal, then this snapshot's own changes walk in the new building.

**A walker** is a person whose place changed kind, or who has a new `x` in line. A new room for somebody who already had one, which only shrinking gives, is a cut. A person is drawn either by the stage in a place or by motion on the way, never both. Walkers are known by id, so one id has at most one.

```mermaid
stateDiagram-v2
  [*] --> There: cut
  There --> Crossing: place changed
  Crossing --> AtLift: reached the shaft
  AtLift --> Riding: the lift is free
  Riding --> Crossing: doors open on the level
  Crossing --> There: reached the place
  Crossing --> Crossing: new goal, same floor
  Riding --> Gone: leaving for good
  Gone --> [*]
```

- **Speed:** 260 px a second across a floor, 0.25 s for doors, 0.12 s a floor. The longest trip on the laptop is about 4.5 s. A longer one is sped up to end in 5.
- **The lift** takes one person a trip, first come, first served. Others wait at its door on their floor. With three already waiting, the next change is a cut.
- **Scale** changes only behind the lift's doors. In the car a rider is drawn at 0.6 at most, without the prop, beside an operator who turns to the wall, and cut off at the car's edges: a figure with its prop is up to 94 units wide and the car is 44 px.
- **Moving along the line,** either way, is three held steps, with no lift.
- **The light** goes off as the person stands up and comes on as they sit down.

**What happens when the facts change in mid-walk**

| Then | Do this |
|---|---|
| Answered on the way up | Turn round where they are. In the lift, ride to the next floor first, then turn |
| Asks again on the way down | The same, to its new place in line |
| Somebody ahead is answered, somebody comes in ahead, or its own `since` changes | The goal moves, forward or back. The walker aims for the new spot |
| Closes in line, or on the way | Take the box, go to the lift, ride out. The room is a dark, empty desk until they are out of the building, and then for rent. Somebody new may take it at once |
| Closes at the desk | Light off, pack the box, walk to the lift, ride out. Then the room is for rent |
| Opens again while walking out | The same walker gets a new goal and turns round. Its room is the first free one |
| Opens, then starts work at once | Coming out of the lift with a box, goes on to its room, not the break room |
| State changes, place does not | Nothing for the walker. The pose is right on arrival |
| Three ask at once | Words and count at once. Trips in turn |
| The feed is lost | Lights out. Walks and canisters end. The next snapshot is a cut |
| The window is resized | A cut |

**Canisters.** One `sent` is one canister, known by its message id, so it cannot run twice.

- **Beat by beat:** a squash in the sender's basket (0.3 s), up the pipe and down the shaft (0.35 to 0.9 s), inside the machine (0.7 s, the only time it and the clerk go mad), out and up (0.35 to 0.9 s), a drop in the basket (0.25 s). The sender bends to the basket at the start. At the end the receiver jumps, chair and all (0.36 s), and then the note unrolls for 4 s. Its log row stays lit until the note is gone. In a room under 80 px high the note is one line, no wider than the room.
- **Up to six at once,** started 0.18 s apart. Others wait. One that has waited 8 s is let go.
- **Where it starts and ends:** a session's canister uses its own room's pipe, also while the person is in line or walking. A cloud uses its tube, then the nearest ceiling pipe; a folded cloud uses the fold's tube. Somebody gone has no pipe: the canister starts or ends in the machine. The break room needs no pipe: a session with a message counts as `talked`, so it has a room before its `sent` arrives.
- **The basket** shows unread messages less those still on the way. The words show the true count.
- **Ceiling pipes** run the whole width of every floor, let or not, so no route depends on who is in.
- **When `plan.shape` changes** or a cut comes, canisters on the way land at once.

**Lost and back.** `onerror` starts a 3 second wait, then lights out: the light flickers for 0.3 s, the eyes come pair by pair, and the sign drops after 1 s. With reduced motion all of it is there at once. Any event ends it. If the browser has given up (`readyState` 2), or no event has come for 50 seconds once a `here` has been seen, the page closes its stream and opens a new one every 5 seconds. On lights out `main` calls `motion.take(plan, facts, 'cut')`, `stage.paint`, `stage.lightsOut(true, time)` and `doors.off(true)`. The first snapshot after it calls the last two with `false`.

### Every state a drawing must cover

Rules are the board's. Bands of minutes are this plan's.

**Seated, the first row that fits**

| Facts | Pose | Wall |
|---|---|---|
| `waiting`, or still walking to this room | nobody: tipped chair, swinging; the coffee steams for the first 10 min | dark |
| `ready`, only when the break room is full | first day, box in arms, bare desk | idle |
| `unknown`, or any word the page does not know | behind an open newspaper; the slab prints the word | unknown: gray, with stripes |
| `busy`, wrap | one hand types, one puts the cactus in the box | busy |
| `busy`, waits | one hand types, one holds the pipe to an ear | busy |
| `busy`, under 3 min | upright, two fingers, calm | busy |
| `busy`, 3 to 9 min | bent over, gritted teeth | busy |
| `busy`, 10 to 19 min | wild, arms blurred, more paper in the air | busy |
| `busy`, 20 min and up | concert pianist, eyes shut, machine on fire | busy |
| `idle`, waits 5 to 9 min | pulls the pipe down to one eye | idle |
| `idle`, waits 10 min and up | the rubber neck, in three lengths: 10, 15 and 25 min | idle |
| `idle`, 30 min and up, wrap | buried to the neck in paper | dark |
| `idle`, 30 min and up | asleep, drooling | dark |
| `idle`, 10 to 29 min | paper planes | idle |
| `idle`, under 10 min | feet up | idle |

**On top of any of those**

| Fact | Drawn | Cases |
|---|---|---|
| Window | stack of paper, and its figure on a small plate | no `pct`: no stack, no figure. 0 to 100. Raw 60 and up: teeters, box on the floor. 59.6 prints `60%` and is not wrap |
| Not read | canisters in the basket, `1 not read yet` | 0, 1 to 5 drawn, more as a full basket |
| Workflow agents | interns running in single file, one for each up to 8; more are a small crowd, two rows deep | 0, 1 to 8, more. A flow with 0 at work draws nothing. Idle and waiting sessions can have them too |
| Plain helpers | two small figures in one trench coat, in outline only | 0, 1, 2 or more (two coats) |
| Waits | cobweb and spider on the pipe | with every pose but `waiting` |
| Busiest | a drawer unit in the desk, a portrait where there is wall | in every pose; `hub` can be null |
| Room | For Rent | |

**On their feet**

| Facts | Drawn |
|---|---|
| In line, `asked`, or `it asked a question` | on tiptoe, a big question mark held up |
| In line, `permission prompt` | bowing, a form with an empty stamp ring |
| In line, any other words, or none | hat in hand; the words are printed |
| Break room, ready | first day: box in arms, big badge |
| Break room, idle under 30 min | on a stool with a cup, awake |
| Break room, idle 30 min and up | asleep on the couch |
| Walking | four steps, carrying the new box, the leaving box, a form, a question mark, a hat, or nothing |
| Bunch at the end of the line | up to four heads |

**On a cloud**

| Feed | Drawn | Words |
|---|---|---|
| `running` | typing | `working` |
| `due`, start time to come | empty deck chair, a clock set to that time | `starts 5:45 PM` |
| `due`, start time gone | the same with a cobweb | `was due 10:35 AM` |
| `idle`, `done` | hammock with a drink, or the pool party | `done 12:35 PM` |
| `idle`, `asked`, whom not `tower` (also absent) | waving at his window, yellow cloud | `asked you 5:30 PM` |
| `idle`, `asked`, whom `tower` | on the telephone | `asked lead-1 5:30 PM`, or `asked the quarterback` with no `by` |
| `idle`, `paused` | `BACK SOON` sign | `paused 3:55 PM` |
| `idle`, `stuck` | under its own rain cloud | `stuck since 3:10 PM` |
| `idle`, no verdict | empty chair, a sealed letter on it | `stopped 11:43 AM, not read yet`, or `idle` with no stop time |
| `unknown`, any new word, or `due` with no start time | fog with a hat sticking out | `state not known` |

Every cloud also prints `checked 4 min ago` or `not checked yet`, and `from build-1` when a session started it. A cloud with no owner has no tube.

**The rest of the building**

| Part | States |
|---|---|
| Count | 0, 1 (`1 needs you`), more; with or without some in the cloud |
| Machine and clerk | still; mad. The counter holds 0 to 9999, with a fourth digit from 1000 on |
| Log | no messages; 1 to 12; a row not read; a question not answered; a row with no summary; a row lit |
| Urn: level is the share used, a mark for the share of the week gone | no reading (dry, `not known yet`); behind the week, coffee man calm; ahead, biting his nails; ahead and 90% or more, panic. `up` line absent under 5 min of watching |
| Roof man | nothing to ask (reads a paper, no button); at rest; looking; the last look failed; the guard failed; away (no button) |
| Lift | parked and moving, which look the same; with a rider |
| Landing | lit, with a line or without one; dark, with ropes and a tumbleweed |
| Page | no sessions open (`No sessions are open on this laptop`); lights out; before the first snapshot |

---

## Implementation Units

U1 comes first. The six lanes after it touch different files.

```mermaid
flowchart TB
  U1["U1 frame"] --> A["Lane A: U4"]
  U1 --> B["Lane B: U5"]
  U1 --> C["Lane C: U6"]
  U1 --> D["Lane D: U7"]
  U1 --> E["Lane E: U3 first half, U2, rest of U3"]
  U1 --> F["Lane F: U8, U9"]
  E --> U10["U10 check"]
  A --> U11["U11 put together"]
  B --> U11
  C --> U11
  D --> U11
  F --> U11
  U10 --> U11
  U11 --> U12["U12 docs"]
  U12 --> U13["U13 go live"]
```

| Unit | Title | Files | Needs |
|---|---|---|---|
| U1 | The frame, with look A moved in | all of `office/`, `office-files.mjs`, `office-check.mjs` (server only) | |
| U2 | The facts and the words | `facts.mjs` | U1 |
| U3 | Rooms, line, places, routes, demo | `plan.mjs`, `demo.mjs` | U1; its second half needs U2 |
| U4 | People at their desks | `people.mjs`, `rooms.mjs` | U1 |
| U5 | People on their feet, and clouds | `stand.mjs`, `clouds.mjs` | U1 |
| U6 | The building, the machine, the urn | `building.mjs` | U1 |
| U7 | Stage, clock, walks, canisters | `stage.mjs`, `motion.mjs` | U1 |
| U8 | Doors, card, log, buttons, sound | `doors.mjs`, `sound.mjs`, `office.css`, `index.html` | U1 |
| U9 | The routes | `board.mjs`, `door.mjs`, `door-check.mjs` | U1 |
| U10 | The check | `office-check.mjs` | U3 |
| U11 | Put together and looked at | any file in `office/` | U2 to U10 |
| U12 | Docs | `README.md` | U11 |
| U13 | Go live | none | U12 |

Only the owner of a file changes it while the lanes run. `main.mjs`, `pen.mjs`, `sheet.mjs` and `office-files.mjs` belong to U1's builder until U11. A lane that needs a change there asks for it.

### U1. The frame, with look A moved in

- **Goal:** a running page, with every file and every export of "The interface" in place, showing the crowded day as a still building with moving poses.
- **Requirements:** R1, R2, R4, R16, R20, R22, R23.
- **Dependencies:** none.
- **Files:** everything under "Files". `office-check.mjs` gets only its `--serve <port>` and `--cost` modes.
- **Approach:**
  1. The four looks are in `C:/Users/brigg/.claude/office-looks/`, outside the repo. Every lane reads them there and U13 deletes them. They carry a real session's name, so the crowded day goes into `demo.mjs` with new ones: `lead-1` for the busiest, `build-1` and up, `notes-1`, `cloud-1` and up.
  2. Write `office-files.mjs`: a `Map` from path (`/office`, `/office/main.mjs`, ...) to file name and type, and the header text.
  3. Write `--serve`: a small server on a spare port that serves `index.html` at `/` and the office files by the list and under the real header. It also answers `/events`: `retry: 2000`, one `snapshot` of the crowded day from `demo.mjs`, then a `here` every 20 seconds. `demo.mjs` touches no page when it is imported, so Node can read it. Every builder uses this server. Modules do not load from a file on disk.
  4. Move look A's code into the files, one job a file, under the names of "The interface". Its `cels` and its CSS moves go over unchanged, and so does its inline timing, with `data-s` in place of `style`.
  5. Write `layout` in full from "Sizes" and "The seat rule". `settle` may be a simple deal in name order.
  6. Write the clock of KTD3 and the keyed `paint`. Each room is its own nested `<svg>`, which cuts off anything that would reach a slab.
  7. Write `main.mjs` in full: the feed, "Lost and back", the order of work, the hidden tab.
  8. Write `sheet.mjs`: one cell for each row of "Every state a drawing must cover", labeled. A state with no drawing yet shows an empty cell in words.
  9. Give the page `window.office` (`apply`, `sent`, `lost`, `facts`, `plan`, `walking`) when the address has `?demo`. The demo is handed the first three. `lost(true)` puts the lights out as a dead feed does.
- **Execution note:** measure the cost before the lanes start. Look A alone takes 13%. If it is over 15%, take these steps in order and measure after each, then go on: one flying sheet a typist instead of three; six steps a second instead of eight; rooms other than typists step every second beat.
- **Patterns to follow:** look A for the drawings, `page-check.mjs` for the server and the borrowed browser.
- **Test scenarios:**
  - The crowded day at 1440 x 731 and 390 x 844 looks like look A's pictures at the new sizes.
  - The same snapshot sent ten times replaces no node.
  - The browser console shows no blocked script or style.
  - The server is stopped and started again: lights out after 3 seconds, and back by itself.
- **Verification:** two pictures, the sheet, and the cost figure written into the unit's report.

### U2. The facts and the words

- **Goal:** the feed becomes the `Facts` object, in the board's own words.
- **Requirements:** R5, R6, R7, R8, R9, R10, R17.
- **Dependencies:** U1.
- **Files:** `tools/the-tower/office/facts.mjs`.
- **Approach:** copy these from `index.html` and keep their names, so that a later change to one is easy to carry to the other: `KNOWN` 478, `howLong` 523, `lookOf` 529, `stateWords` 530, `STALL_MS` and `heldWords` 540, `crewLines` 546, `crewCount` 553, `windowWords` 570, the session's label 586, `clock` 597, `asksYou` 600, `isDone` 601, `FOLD_AT` 604, `VERDICT` 609, `cloudWords` 610, the cloud's label 632, the log's words 903 to 906, `sessionCard` 974, `cloudLead` 1037, `paintLook` 1047, `cloudCard` 1072, the week rules 1099 to 1134. Then:
  - `read` carries out "The fold rule for clouds".
  - `slab`, `up` and a picture's `lines` are the office's own short wordings, made from the same fields. Short forms: `waits, 7 min`, `1 not read`, `6 agents`, `busiest`, `working 2 hr`.
  - The state of a waiting session is `gone up to you`. Extras come in this order: waits, wrap, not read, helpers, busiest, `no messages today` (for one in a room with no `said` that is not `ready`).
  - The board's cards speak of a lamp and a bar. Say `person` or `cloud` for `lamp`, `on the roof` for `above the cloud lamps`, and in the week's rows `Week gone` and `Pace` say `urn` for `bar`. The wrap line's own bar stays.
  - Join sessions by id. `asking.of`, `feed.from`, `feed.to` and `cloud.by` are names and are only printed.
  - `crew.helpers` is a list of strings. `page-check.mjs` passes objects; do not copy that.
  - Look A counts hours from 90 minutes. The board counts them from 60 (`1 hr 0 min`). Use the board's.
- **Test scenarios:**
  - `pct` 59.6 gives `60%` and `wrap` false; 60 gives true.
  - A cloud that is `idle`, `asked`, with no `whom` counts as asking him.
  - An open question 4 min old gives no `waits`; 5 min old gives one.
  - A session with a new status word, `resting`, gives look `unknown` and prints `resting`.
  - A snapshot with no `week`, `look`, `cloud` or `ties` still reads.
  - 40 clouds of the table give eight pictures; every kind three times gives eight.
- **Verification:** the word check of U10 passes.

### U3. Rooms, line, places, routes, demo

- **Goal:** everyone and everything has a place, and keeps it.
- **Requirements:** R2, R11, R12, R13, R14, R17, R23.
- **Dependencies:** U1. The second half needs U2.
- **Files:** `tools/the-tower/office/plan.mjs`, `tools/the-tower/office/demo.mjs`.
- **Approach:** first the demo's scenes and the room part of `settle`, because lane D needs both to see a walk. Then the line, the cloud places and the routes. `settle` carries out "The seat rule", "The queue rule", the places of clouds and KTD6. `layout` turns the book into pixels. The demo uses `apply`, `sent` and `lost`, with objects shaped exactly like the feed: ids like a uuid, clouds with `c:`, helpers as strings, `sent` with its message `id` and after the snapshot that holds it. It runs these scenes in a loop, and `?demo&scene=<name>` runs one:

  | Scene | Shows |
  |---|---|
  | `open` | two sessions open, then start work |
  | `ask`, `answer`, `turnback` | one asks; answered in line; answered on the way up |
  | `three`, `eight` | three ask at once; a line of eight |
  | `mail`, `mailfar`, `mailcloud`, `mailline`, `mailmany` | same side; across the shaft; to a cloud; to somebody in line; five at once |
  | `help` | agents and a plain helper come and go |
  | `close`, `closeline`, `reopen` | one closes at its desk; one in line; one opens again on its way out |
  | `busiest` | the busiest changes |
  | `grow`, `shrink` | 12 to 13 rooms, and back |
  | `clouds`, `fold` | one cloud through every state; 18 to 40 clouds |
  | `lost` | the feed goes and comes back |
  | `steady` | the same snapshot every second for ten seconds |

  `?demo=full` starts with 20 sessions and 40 clouds. `?demo=still` shows the crowded day and runs no script. The demo never reads or writes the saved book. The book is kept in the browser under `office-book`.
- **Test scenarios:**
  - The rows of the seat table, the cloud table and the queue table come out as printed here.
  - From 12 to 13 rooms, no `f`, `s` or `c` changes.
  - One of 11 closes: ten keep room and face. The next to arrive takes that room.
  - Rooms needed fall from 13 to 12 for four minutes: still 3x3. After five: 2x3, and only people in third rooms move.
  - `talked` turns false for everybody at midnight: nobody leaves a room.
  - Eight cloud pictures fall to six: nobody is left in a fourth row.
- **Verification:** the plan drawn as plain boxes at both sizes, for 1, 6, 14 and 20 sessions.

### U4. People at their desks

- **Goal:** every row of "Seated" and "On top of any of those", in 24 faces.
- **Requirements:** R3, R4, R7, R8, R10.
- **Dependencies:** U1.
- **Files:** `tools/the-tower/office/people.mjs`, `tools/the-tower/office/rooms.mjs`.
- **Approach:**
  - **Faces:** 24, from look A's 5 skulls, 13 hairs, 4 noses and 3 skins, with a few more hairs and hats. Any two differ in at least two of skull, hair and coat.
  - **Poses:** redraw look A's packing pose with one arm up at most; a cold reader took two for a call for help. Start typing from look A's `work`; take the rising bands and the pianist from look B (`POSE.type`, `POSE.maestro`). The pipe to one eye comes from look C (`SEAT.stare`), the neck from look A (`stare`) with its reach as an argument. The drift of paper and the two in one coat come from look D (`drift`, `temp`).
  - **Desk:** it always starts at x 30 and runs to the basket. Look A caps it at 116 units, and at four of the seven room sizes here the typewriter then hangs half off it or floats.
  - **Plate:** its right edge is 14 units short of the pipe's center, and it stands on the stack. In typing poses it is never lower than 56 units above the floor, 73 in a picture 146 px high. For the sleeper on the box, and for the neck, it hangs under the desk.
  - **Left of the chair** there is room for one thing. With a box, the coat stands behind it with only its top showing, and a second coat is left out. Feet up shifts 13 units, not look A's 5.
  - **Dark rooms** use the new wall color `NIGHT`, so that a dusk or ink coat still shows.
- **Test scenarios:** look at them; the check in U10 covers the rest.
  - The sheet at 219 x 146, 219 x 93, 146 x 93, 146 x 61, 165 x 84 and 438 x 146, in color and in grey: every pose can be told from every other.
  - All 24 faces side by side in grey, and a room with every extra at once.
- **Verification:** the sheet, looked at.

### U5. People on their feet, and clouds

- **Goal:** every row of "On their feet" and "On a cloud".
- **Requirements:** R3, R10, R12, R15, R17.
- **Dependencies:** U1. It uses the parts of `people.mjs` as U1 left them.
- **Files:** `tools/the-tower/office/stand.mjs`, `tools/the-tower/office/clouds.mjs`.
- **Approach:**
  - Look A has the asker, the bower, the new hire, the couch, the phone, the hammock, the rain and the wave. New here: the walk in four steps with a prop, the hat in hand, the stool, the bunch of heads, the sealed letter, the fog, and the folded cloud.
  - The two boxes must differ. Leaving: cactus and lamp. New: a badge and a pennant.
  - The couch must fit a place of 94 px on the laptop and 82 on the phone. Look A's is 134 units wide; redraw it at 100, and draw the break room at 0.84 and 0.78.
  - The clock on a `due` cloud shows its own start time. Look A's was a fixed drawing.
  - The typist on a cloud is drawn here, from the parts in `pen` and `people`.
  - An unlisted `kind` falls to the fog, an unlisted pose to the hat in hand.
- **Test scenarios:**
  - The walk at one step a beat across the sheet, left and right, with each prop: the feet do not slide.
  - Clouds at 222 x 196 and 222 x 147, left and right: words stay in the belly, 12 px and up, and no sign reads backwards.
  - The pool party with 2, 13 and 40.
- **Verification:** the sheet, looked at in color and in grey.

### U6. The building, the machine, the urn

- **Goal:** the fabric at every rung, and every row of "The rest of the building".
- **Requirements:** R2, R3, R5, R13, R20.
- **Dependencies:** U1.
- **Files:** `tools/the-tower/office/building.mjs`.
- **Approach:**
  - The machine is look C's (`exchange`, `clerk`), redrawn with look A's `slip` line and palette. Leave out the horn, and set the counter on the body above the porthole with digits of 12 px or more: with both outside, look C's machine is 324 units wide and would stand on the log and the tube. The porthole is about 78 px across, so the clerk's head must fill it. Leave out rivets and dial marks if they turn to dust.
  - The machine moves only in the mood `mad`.
  - The landing must win in grey. It is the only taxi-yellow wall, it gets a heavy frame, and the office beside it goes darker than in look A.
  - The office keeps window, throne, desk and stamp. It has no wall clock, time or calendar.
  - The urn's level is the share used, with a mark for the share of the week gone. Look A drew what was left.
- **Test scenarios:**
  - 1x1, 2x2, 2x3, 3x3, 3x4 and 3x5 at 1440 x 731, 2x3 at 1280 x 640, and 10 floors on the phone: no gap and no pipe that ends in the air.
  - Urn at 0, 38 against 34, 60 against 80, 92 against 97, 95 against 80, and no reading.
  - Lights out over a full building.
- **Verification:** pictures of the shapes and of both machine moods.

### U7. Stage, clock, walks, canisters

- **Goal:** the page keeps up with the facts and nothing restarts, jumps or runs twice.
- **Requirements:** R4, R7, R8, R12, R14, R15, R16, R20, R21, R22.
- **Dependencies:** U1. It works against look A's standing figure until U5 lands.
- **Files:** `tools/the-tower/office/stage.mjs`, `tools/the-tower/office/motion.mjs`.
- **Approach:**
  - **Layers** from the back: sky, tubes, walls, ceiling pipes, canisters, lift, rooms, figures, landing, clouds, walkers, notes, words, roof, lights out. Words are above everything that moves; only the window figures lie under the notes. A room's wall color is painted in the walls layer, so that pipes and canisters pass in front of it.
  - **Words on a slab.** Inside width is the room less 8 px, with a gap of 5. Row one: the name at 13 px with the state beside it; if that does not fit, the name at 12 px with the state; if not, the name alone, cut short only if it is wider than the room, and the state starts row two. Extras use row two, joined by ` · `, in the order given. Put in every extra at its shortest, drop from the end until the row fits, then lengthen in order while it still fits.
  - **The window figure in words** (R8), in rooms under 200 px wide, is the stage's to add: `busiest, 48% full` in place of the busiest wording, kept when other extras are dropped. If nobody is busiest, or it does not fit there, the first room where `48% full` fits says it.
  - The words and the picture have separate keys. A new minute changes text only.
  - Rooms out of view on the phone are not stepped.
- **Test scenarios:**
  - Each scene of U3, watched at full speed and frame by frame.
  - `turnback` with the answer at 0.5 s, in the lift, and one step from the line.
  - Reduced motion: `ask` and `mail`.
  - A tab hidden for a minute with changes in it: a cut on return, no queue of walks, and the title was right all along.
- **Verification:** ten frames of `ask`, `turnback` and `mailfar`.

### U8. Doors, card, log, buttons, sound

- **Goal:** the page can be used by pointer, keyboard and finger, and makes its five sounds.
- **Requirements:** R9, R18, R19, R21.
- **Dependencies:** U1.
- **Files:** `tools/the-tower/office/doors.mjs`, `tools/the-tower/office/sound.mjs`, `tools/the-tower/office/office.css`, `tools/the-tower/office/index.html`.
- **Approach:**
  - One spot for each person, in this order for Tab: line, rooms, break room, clouds, urn. A person in line also has a spot on the dark room, outside the Tab order. A walker's spot is where it is going. A link to `/` lies over the roof sign.
  - Card timing, closing and placing follow the board (`hold` 1201, `seat`, `shut`, `go` 1264). A card opened by a tap, a key or a mouse click stays until Escape or a press elsewhere, and for a finger also a tap on its plain part. Only Tab opens a card by keyboard. A double-click on one person or cloud shuts it. It takes the pointer, and its links can be pressed: a cloud's page, and the names in a fold or a bunch. On a fold or the bunch, Enter moves the keyboard to the first name in the card. Moving into the card does not shut it.
  - The log is a real list over the drawn paper. On the laptop the paper is 96 px high with lines of 22. A long message takes a second line, so it shows two to four messages and scrolls to twelve, with `8 more` on the slab, counted from the rows themselves. On the phone all twelve show, and the button comes only when they do not fit.
  - `Check now`, its words and its refusals follow the board's 1047 and 1059.
  - Sound uses the browser's audio with no files. A browser stays silent until the first click or key on a page, so a remembered `on` starts there. The choice is kept under `office-sound`. The other four effects never sound on a cut.
- **Test scenarios:**
  - Tab from the top reaches the person at the door first. Enter there sends one `POST /go` with that id.
  - Hovering a dark room and its person in line opens the same card.
  - Away: no `Check now`, and a double-click on a session says that a tab comes forward at the laptop only.
  - `/go` answers 404, 429, or `ok: false` with `open`: the note says why, and the page opens in the last case.
  - A click or a tap on the bunch, and on the pool party, lists everybody in it, and each name works.
- **Verification:** the card beside a person, a cloud, the urn and a bunch, on both screens.

### U9. The routes

- **Goal:** the board and the door can serve the office. Nothing live is restarted here.
- **Requirements:** R1, R20.
- **Dependencies:** U1.
- **Files:** `tools/the-tower/board.mjs`, `tools/the-tower/door.mjs`, `tools/the-tower/door-check.mjs`.
- **Approach:** the changes in "Changes to existing files".
- **Test scenarios:**
  - `GET` and `HEAD /office` and every file on the list: 200, the right type, the office header.
  - The refused paths of the `door-check.mjs` table: 404.
  - `POST /office`: 405. Another site's origin: 403.
  - `/` returns the same bytes and the same header as before.
- **Verification:** `check.mjs` passes and `door-check.mjs` says `all passed`. With the door's new line taken out, `door-check.mjs` fails.

### U10. The check

- **Goal:** one command that fails when something real breaks.
- **Requirements:** R1, R4, R6, R10, R11, R14, R16.
- **Dependencies:** U3. It is finished in U11.
- **Files:** `tools/the-tower/office-check.mjs`.
- **Approach:** the six checks in "Verification Contract". It borrows Playwright as `page-check.mjs` does.
- **Test scenarios:** break each thing once by hand and see the check fail: change one word in `facts.mjs`; deal rooms by list order; take a pose out of `rooms.mjs`; post a canister on every snapshot; put an inline script in the shell.
- **Verification:** it passes, and each of the five breaks was seen to fail.

### U11. Put together and looked at

- **Goal:** one page that is right, readable and funny at every size.
- **Requirements:** all.
- **Dependencies:** U2 to U10.
- **Files:** any in `tools/the-tower/office/`, `tools/the-tower/office-check.mjs`.
- **Approach:** join the lanes. Then look at pictures, not code: 1, 6, 14 and 20 sessions with 0, 5, 18 and 40 clouds on both screens; a line of 0, 2, 5 and 8; every scene; color and grey; and once with the lettering of a phone that lacks this laptop's font. Fix what is crowded, cut off or not funny. Measure the cost again.
- **Test scenarios:** the check passes on the joined page.
- **Verification:** the pictures, and a cost figure that meets R22.

### U12. Docs

- **Goal:** the README says what the office is, how to look at it and how to check it.
- **Requirements:** R23.
- **Dependencies:** U11.
- **Files:** `tools/the-tower/README.md`.
- **Test expectation:** none -- docs only.
- **Verification:** every number in the new text comes from a run made that day.

### U13. Go live

- **Goal:** the office answers at `http://localhost:9010/office`.
- **Requirements:** R1.
- **Dependencies:** U12, with the work committed and pushed.
- **Files:** none.
- **Approach:**
  1. Run all four checks: `check.mjs`, `page-check.mjs`, `door-check.mjs`, `office-check.mjs`.
  2. Restart the board once with the two PowerShell lines in the README's "How it runs". They pick out the live board only. Never touch 9009.
  3. Open `/` and `/office` on 9010. Both must show live facts and the console must be clean. The pace of the weekly limit starts again from nothing, as after any restart.
  4. Delete `C:/Users/brigg/.claude/office-looks/`.
  5. If the board itself is hurt, put `board.mjs` back to the last commit before U9 and restart it again.
- **Test expectation:** none -- the checks of step 1 are the tests.
- **Verification:** the live page. A picture of it shows real names, so it stays out of the repo.

---

## Changes to existing files

Line numbers are those of 2026-12-23.

**`board.mjs`**

| Line | Change |
|---|---|
| 1 to 15 | One sentence in the header comment: `/office` is a second page over the same feed, from the fixed list in `office-files.mjs` |
| 23 | After it, import the list and the header from `./office-files.mjs` |
| 30 | After it, a constant for the `office` folder |
| 1162 | `res.write(': still here\n\n')` becomes `send(res, 'here', 1)` |
| 1183 | After `SAFE`, a second set of headers: `SAFE` with the office's policy in place of the page's |
| 1231 | After the page's branch: if the list has this exact path, read that file and answer as lines 1228 to 1230 do, with the office's headers and the listed type. Every other path still falls to the 404 on 1240 |

**`door.mjs`**

| Line | Change |
|---|---|
| 11 and 12 | The comment: it passes on the board page, the files of the office by the same fixed list, and the live feed |
| 36 | After it, import the list |
| 82 | "one of the two things" becomes "one of the things it may ask for" |
| 88 | `Accept` is `*/*` when it is not the feed |
| 125 | After it: if the list has this exact path, pass on that path. Still `GET` and `HEAD` only (112) and still for the owner only |

**`door-check.mjs`**

| Line | Change |
|---|---|
| 106 | After it: ask for every path on the list as the owner. Each gives 200, and the board was asked for exactly that path |
| 139 | Add `/office` to the paths that refuse `POST`, `PUT`, `PATCH`, `DELETE` and `OPTIONS` |
| 144 | Add `/office/`, `/office/board.mjs`, `/office/../board.mjs`, `/office/index.html` and `/office-files.mjs` to the refused paths |
| 192 to 194 | "The two things" becomes the two things and the list |

**`README.md`**

| Line | Change |
|---|---|
| 6 | One line: the same facts as a cartoon are at `http://localhost:9010/office` |
| 13 | A change to a file in `office/` also shows on the next page load. A new file must be added to `office-files.mjs`, and that needs the restart |
| 125 | A new section after it, "The office": what the pictures mean, the break-room rule, the fold rule, the sound button, the demo addresses, where rooms are remembered |
| 199 to 208 | The office's double-click and `Check now` use the same two actions |
| 218 | The door passes on the board page, the office's files and the feed |
| 244 and 245 | The new number of checks, from a real run, and "the two requests" |
| 368 | After it: what `office-check.mjs` covers, and that `check.mjs` and `page-check.mjs` never open the office |

No other file in the folder changes.

---

## Verification Contract

`node tools/the-tower/office-check.mjs` runs six checks and prints `all passed`, or one line for each failure. `--shots <folder>` saves pictures.

| Check | What it would catch |
|---|---|
| **Same words.** Both pages, one frozen clock, made-up snapshots that together hold every state. Compare each label, the number in the tab title, the `Check now` words, the week's words, and the rows of every card but the week's `Week gone` and `Pace` | a rule changed on the board and not in the office, or copied wrong |
| **Rooms and faces stay put.** In Node, a scripted day: open, close, ask, answer, busiest changes, midnight, a reload | somebody losing a room or a face; two of 20 with one face; a building that grows and shrinks back and forth |
| **Nothing on a name.** 1 to 20 sessions, lines of 0, 3 and 8, both screens, short and long names, this laptop's font and a plain one. Every caption lies inside its own room, place or cloud, meets no other, and is at least 12 px. No figure's plate touches a head | crowding, a long name, the phone's other lettering |
| **Every state draws.** The sheet, plus a session state and a cloud state that do not exist. No page error, no two states with the same drawing, no move with one name in two files | a missing pose that stops the page; two states that look alike by mistake; a drawing that plays another file's move |
| **Once, and only once.** One `sent` with ten repeated snapshots gives one canister. A fresh load with twelve messages gives none. The same snapshot replaces no room's node. `ask` then `answer` ends with everybody seated and no walker left | replays, restarted poses, a person drawn twice or lost |
| **The real server.** `board.mjs` on a spare port with `--home <made-up folder>` that holds no cloud task, so its timer has nothing to ask. `/office` loads with a clean console, and `/` has the same bytes as the file | a header that blocks a script, a file missing from the list, a wrong type, a changed board page |

**The cost** is measured by hand in U1 and U11 and is not part of the check, since it depends on what else runs. Method: Chrome with the laptop's own graphics (`--use-angle=d3d11 --enable-gpu`), 1440 x 731 at double pixels, the crowded day, page plus graphics process time over 60 seconds, with no message, with one every 30 seconds, and with the demo's scenes running. `node tools/the-tower/office-check.mjs --cost` does all of this and prints the three figures. Target under 15% of one core, up to 20% accepted.

**Also run:** `check.mjs` and `door-check.mjs` after U9; all four before U13. No check runs against `~/.claude`, and none uses port 9009 or 9010.

---

## Definition of Done

- `http://localhost:9010/office` shows the live sessions, and `index.html` is byte for byte what it was.
- All four checks pass on the joined work.
- The cost meets R22 in both measurements.
- The pictures U11 names have been looked at, in color and in grey.
- Every scene of the demo has been watched to its end.
- No unused drawing, move, file or trial code is left, and no real session name is in any new file.

---

## Risks

| Risk | What this plan does about it |
|---|---|
| Walks, the lift and changing facts together give stuck or doubled people | Words never depend on a walk (KTD7); one owner for each person at any moment; a cut is always a correct answer; the fifth check |
| The cost. Look A alone takes 13% and the target is 15 | The cheapest of four measured ways (KTD3); measured in U1, with three fallback steps |
| About 60 drawings must stay readable at scale 0.61, and the machine at a third less than look C's size | The sheet at every room size from the first day; the desk and plate rules; grey as well as color |

---

## Sources

- The board's rules: `tools/the-tower/index.html`, lines as listed in U2. The feed: `build()` in `tools/the-tower/board.mjs`, from line 885; `tick()` for `sent`.
- Looks A to D, their pictures, the decisions, the brief and the feed map: `C:/Users/brigg/.claude/office-looks/`. Machine-local. Where they disagree with this plan, this plan holds.
- A real frame of the feed held 10 sessions and 38 clouds: 25 done, 6 working, 4 paused, 2 stopped, 1 stuck. 31 of them had no owner. The fold rule turns those 38 into 5 pictures.
