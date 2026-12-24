# The Tower

A live picture of the Claude Code sessions open on this laptop, of the messages they send each other, and of the cloud
sessions they started, checked or wrote to today.

Open **http://localhost:9010/**. Windows starts the board at sign-in, so it is there whenever the laptop is on. The same
facts as a cartoon are at **http://localhost:9010/office** (see "The office" below).

## How it runs

- **At sign-in**, from the `TheTower` value under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`:
  `conhost.exe --headless "C:\Program Files\nodejs\node.exe" "C:\Users\brigg\ai-learning-journey\tools\the-tower\board.mjs"`.
  No session owns it, and no session's close should stop it.
- **A change to `index.html`, or to a file in `office/`, shows on the next page load.** A change to `board.mjs` or
  `office-files.mjs` needs the server started again. From PowerShell:

  ```
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*tools\the-tower\board.mjs*' -and $_.CommandLine -notlike '*--port*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run').TheTower }
  ```

  An open page says it lost its feed for a couple of seconds, then picks up again by itself.
- **By hand, or on another port:** `node tools/the-tower/board.mjs --port 9020`.

## What the picture shows

- **Each open session is a lamp with its name under it.** The session that has talked the most in the last three hours
  sits in the middle, with a double ring. Every session it has messaged with today stands on the oval around it.
- **No lamp or label sits on another session's.** The board measures each label as drawn and takes the least height
  at which all of them are clear (`stand` in `index.html`). When the window has more, the oval spreads over it.
  When the window has less, the page scrolls and the list on the right stays where it is. On a laptop the lamps go
  round a wide oval, either with a lamp at the very top or with the top between two lamps, whichever needs less
  height; it changes over only for a saving of more than 24 px, so the lamps do not shuffle. On a phone the oval
  stands tall, the lamps in two files down its sides, and the board grows down the page. Measured 2026-12-23 on the
  real board: at 390 px wide with 15 sessions, 7 lamps or labels sat on another session's before and none after; at
  1440 x 731 with 13 sessions and 12 cloud lamps, 5 before and none after, for 33 px of scroll (103 px once a
  fourteenth session joined). The limit: a laptop oval runs out of rim, and past about 20 sessions with every label
  at its longest no height clears it, so the lamps then stand on the room there is, as before.
- **A message is a streak of light** that leaves the sender and lands on the receiver. The line between two sessions gets
  thicker the more they have talked today, and fades the longer they have been quiet.
- **Each state has its own shape and its own words**, so nothing depends on telling two colours apart:

  | State | Looks like | Says |
  |---|---|---|
  | Working | lit lamp, a dashed ring that turns | `Working, 4 min` |
  | Idle | dark lamp, a plain still ring | `Idle, 12 min` |
  | Needs you | a blinking diamond instead of the ring, and a filled label | `Needs you: permission prompt`, or `Needs you: it asked a question` |
  | Ready | an empty dotted outline | `Ready` (open, and never given a turn) |

- **`Needs you: it asked a question`** means the session's last words to you held a question, and nothing has started
  it again since. It goes out when you type in that session, when a message or a finished task starts its next
  turn, or as soon as the session does any work after those words. It also shows while the session's helpers are still out, with their beads still circling. The board cannot
  tell "stuck until you answer" from "want me to also...?": both light the lamp.
- **`Waiting on b9-sitdown-11`**, in an outlined plate under a lamp, means that session put a question to another
  session five minutes ago or more and has had no message back. It stays until the answer comes, either session
  closes, or the message is a day old. Before five minutes the open question shows only in
  the strip (`Asked`, and `Asked by` on the session that owes the answer) and in the list on the right
  (`A question, not answered yet.`). Measured on three days of messages (2026-12-23): a builder's question to its
  quarterback was answered in half a minute as a rule and never took four, so one that reaches five is a stall,
  most often because the session asked is itself waiting on you.
- **Under a lamp: its name.** Its state is the lamp's shape, and the words for it (the `Says` column above) are in the
  strip that opens when you rest the pointer on it. Three things are still printed under a lamp, because they ask for
  you: `Needs you: ...`, `Time to wrap` once its window passes 60%, and `Waiting on ...` (above). A cloud lamp keeps its words, since they say
  how old its state is.
- **The figure in a lamp**, like `48%`, is how full that session's context window is.
- **Beads circling a lamp are that session's helpers at work.** A solid bead is one agent of a workflow; a hollow bead
  is one plain helper (a subagent). The line at the top of the page adds them all up.
- **Rest the pointer on a lamp and a strip opens beside it** with the rest: how long the session has been open, its
  folder, a gauge of its window with a mark at the 60% wrap line, its messages today, whom it talks with most, each
  helper and workflow agent by name, and the cloud sessions it started, checked or wrote to. A cloud lamp's strip says
  when it was last checked and by whom it was started and written to. With the keyboard, Tab to a lamp; on a phone,
  tap it. Escape, or a tap elsewhere, closes it. A strip that would be taller than the window goes two columns
  wide and keeps every line (measured 2026-12-23 at 1440 x 731: three sitdown sessions' strips were 797 to 926 px
  tall, their feet out of sight; now the tallest is 506 px). On a phone, where there is no room for two columns,
  the longer of its two lists gives up lines instead and says `and 5 more`.
- **A small number on a lamp** counts messages sent to that session that it has not read yet.
- **In the cloud**, along the top, holds cloud sessions: each cloud task a session here scheduled or checked today,
  each cloud session a session here wrote to today, and each one the newest list of sessions shows working. The lamp
  sits inside a cloud outline:

  | State | Looks like | Says |
  |---|---|---|
  | Working | lit lamp, dashes that march round the cloud | `Working, checked 4 min ago` |
  | Stopped, words not read | dark lamp, a plain cloud | `Stopped 11:43 AM, checked 12 min ago` |
  | Done | dark lamp with a check mark, a plain cloud | `Done 12:35 PM, checked 2 min ago` |
  | Paused | dark lamp, a plain cloud | `Paused 12:56 PM, ...`: it says it will go on by itself when a run it started returns |
  | Asked the session that runs it | dark lamp, a plain cloud | `Asked b9-sitdown-11 11:43 AM, ...` |
  | Asked you | the blinking diamond and filled label of "Needs you" | `Needs you: it asked a question, ...` |
  | Stuck | dark lamp, a plain cloud | `Stuck 12:18 PM, ...`: it stopped on an error or a limit |
  | Not started | empty lamp, a dotted cloud | `Starts 10:35 AM, not checked yet`, then `Was due 10:35 AM, ...` |

  **`checked 4 min ago` is how old that state is.** A cloud lamp shows what the cloud said the last time it was
  asked, by a session on this laptop or by the board itself, so a cloud session can have finished while its lamp
  still says `Working`. A dotted line joins a cloud lamp to the session that started it or wrote to it, and a
  message to it is a streak from that session up to the lamp.
- **`13 done`, a chip at the end of the cloud lamps**, stands for the cloud sessions that are done, once there are
  four or more: a pile of clouds with a check mark, and the count. They leave the strip, so the strip stays short
  and the board keeps its room. Press the chip and they open in a panel over the board, each with its own lamp and
  words; each is still a door, and each still opens its own strip. Press the chip again, press anywhere else, or
  press Escape, and the panel shuts. It is shut on every page load. A session has one dotted line to the chip for
  all its done cloud sessions, and a message to one of them lands on the chip. With three or fewer done, each keeps
  its own lamp in the strip. On a phone the panel opens in place under the strip. Measured 2026-12-23 at
  1440 x 731 with 21 cloud lamps, 13 of them done: unfolded, the strip left the board 246 px of height and 21 lamps
  or labels sat on another session's; folded, the board has 423 px and none do.
- **`Check now`**, above the cloud lamps, has the board ask the cloud about every cloud task of today: working or
  stopped, and when it last did anything. For each one that has stopped it then reads the run's closing words, once
  for each stop, and the lamp says what they came to: done, paused, stuck, or a question and whom it is for. The
  lamp's strip adds one sentence on where the session stands. The line beside the button says when the board last
  asked. See "The lookout" below for what a look costs.
- **Standing by**, along the bottom, holds open sessions that have not messaged anyone today.
- **The list on the right** is the latest twelve messages: who to whom, when, and the short summary the sender wrote.
  Press its heading and the list folds to a narrow rail at the edge, and the board takes the room. Press the rail to
  bring it back. The page remembers which way you left it.
- **Weekly limit**, at the top right, is the weekly figure from Claude Code's status bar: a bar that fills with the
  share used, and the date it resets. The mark on the bar is the share of the week that has gone, so a fill past the
  mark is spending faster than the week passes, and it is striped then. Under it, once the board has watched for five
  minutes: `Up 3 points in 42 min`. Rest the pointer on it for the pace and, at that pace, when it would be full.
- **A lamp is a door.** Double-click a session's lamp, or press Enter on it, and its Windows Terminal tab comes to the
  front, in about two seconds. Double-click a cloud lamp and its page at claude.ai opens in a new browser tab. If a
  session's tab cannot be found, its page at claude.ai opens in its place and a line under the title says why.
- **The browser tab** shows a count, like `(1) The Tower`, while any session needs you.

`http://localhost:9010/?demo` shows the same page with a made-up crew, for looking at it or taking a picture of it
without showing real sessions. `?demo=full` adds a heavy day: eighteen cloud sessions, thirteen of them done, so the
done ones stand behind the chip.

## The office

**http://localhost:9010/office** shows the same facts as a cartoon: an office building with its front wall cut off. Each
open session is a person in a room, and messages travel through tubes. It is a second page over the board's own feed.
The board page is not changed by it and does not link to it; `To The Tower`, over the sign on the office's roof, links
back to the board.

Every joke carries a fact, and every fact is also printed in words. Color alone never says anything. The words and the
rules are the board's own, copied, and a check compares the two pages.

### What each picture means

| You see | It means |
|---|---|
| Somebody in line at your door, under a yellow wall | That session needs you. A question mark: it asked a question. A form with an empty ring: it wants your OK. A hat in hand: anything else, and the words say what |
| `2 need you` on the roof | How many need you, cloud sessions included |
| Ropes with nobody in line, and a tumbleweed | Nobody needs you |
| A dark room with a swinging chair | Its session has gone up to you |
| Typing | Working. Under 3 min it is calm; from 3 min it grits its teeth; from 10 min paper flies; from 20 min it plays the machine like a piano, and the machine is on fire |
| Feet on the desk, then paper planes, then asleep in the dark | Idle: under 10 min, from 10 min, from 30 min |
| Somebody packing a cactus, or a packed box beside the desk | Time to wrap: the window is at 60% or more |
| The stack of paper with a figure on it | How full the session's window is |
| Canisters in the basket by the pipe | Messages it has not read yet |
| An ear at the pipe, an eye at the pipe, or a neck as long as the wait, and a cobweb | It waits for another session's answer, 5 min or more |
| Small people running with paper | Agents of a workflow at work, one drawn for each, up to eight. More than eight are a small crowd, two rows deep |
| Two small ones in one trench coat | A plain helper. Two coats: two or more |
| A desk with drawers, and often a portrait | The busiest session of the last three hours, or of the day when those were quiet |
| Somebody behind a newspaper | A state the page does not know. The word is printed |
| The wall of a room | Green: working. Pink: idle, and the break room has it too. Dark: gone up to you, or asleep. Gray stripes: a state the page does not know |
| `FOR RENT` | An empty room. The next session to open moves in |
| The break room | Sessions with nothing to do yet. With a box in their arms: ready, first day. On a stool: idle. On the couch: idle for 30 min or more |
| A big `!` carried home from your door | You answered that session, or it no longer needs you |
| A box carried out of the lift, or into it | A session has just opened, or closed |
| A canister in the tubes, and the mail clerk going mad | One message, sent just now, on its way from the sender's room to the receiver's |
| The coffee urn | The weekly limit. The coffee, with `used` on it, is the share used. The bar across it, with `week` on it, is the share of the week that has gone. The man bites his nails when the coffee is past the bar, and panics when it is also at 90% or more |
| The man on the roof | The lookout. Binoculars up: he is asking the cloud. Hands up: the cloud did not answer. A padlock: the guard failed. Behind a paper: there is nothing to ask about |
| `THE TUBES ARE DOWN`, and eyes in the dark | The page has lost its feed. It comes back by itself |

The clouds beside the building are the cloud sessions. On the phone they are under it.

| On the cloud | It means |
|---|---|
| Somebody typing | Working |
| An empty deck chair and a clock | It starts at the time on the clock. With a spider: that time has gone by |
| A hammock, or a pool party | Done |
| Somebody waving, on a yellow cloud | It asks you |
| Somebody on the telephone | It asked another session |
| A `BACK SOON` sign | Paused |
| Somebody in the rain | Stuck |
| A sealed letter on an empty chair | Stopped, and its words are not read yet |
| A cap in the fog | State not known |

A tube joins a cloud to the building when an open session started it or wrote to it.

### Rules worth knowing

- **A session keeps its room and its face** until it closes, also when the page is loaded again. They are kept in the
  browser, under `office-book`. A room is given the first time a session has something to do; until then it is in the
  break room. That has four places, and a fifth session gets a room at once.
- **The building grows with the number of rooms in use** and waits five minutes before it shrinks, so that it does not
  jump about. Up to 24 rooms fit on the laptop's screen with no scroll.
- **The line stands by who has waited longest.** When names no longer fit side by side, the end of the line is a bunch
  with `3 more` under it.
- **At most eight clouds show.** Four or more that are done become one pool party. When there are still more than
  eight, clouds of one state fold into one picture with a count.
- **Words never wait for a walk.** Names, states and the count change at once, and the people follow. Only one person
  rides the lift at a time. When three already wait for it, the next one is simply there.

### What you can do there

- **Rest the pointer on somebody**, or tap, click or Tab to them: a card opens with what the board's strip says.
  After a click the card stays, and the names in it can be pressed. Escape, or a press elsewhere, closes it; on the
  phone a tap on the card itself does too. A folded cloud's card, and the bunch's, lists everybody in it.
- **Double-click, or press Enter:** a session's terminal tab comes forward, or a cloud session's page opens.
- **`Check now`** is the board's own button.
- **`Sound off`**, under the message list, turns on five short sounds: a canister, its landing, the lift, a light
  switch, and one throat clearing for each new person at your door. The choice is remembered. A browser stays silent
  until the first click or key on the page.
- With reduced motion set in Windows, the poses change and nothing travels.

### Looking at it without real sessions

| Address, after `http://localhost:9010` | Shows |
|---|---|
| `/office?demo` | a made-up crew and every scene, one after another |
| `/office?demo&scene=ask` | one scene. The names are in `SCENES` in `office/demo.mjs` |
| `/office?demo=still` | a crowded day, and nothing happens |
| `/office?demo=full` | 20 sessions, 40 cloud sessions, and a message now and then |
| `/office?demo=still&n=6&clouds=5&line=2` | any other crowd |
| `/office?demo=sheet` | every drawing in every state. `&size=146x61`, `&right`, `&grey` and `&only=cloud` change the sheet |

### Building on it

```
node tools/the-tower/office-check.mjs --serve 9021
```

serves the page on a spare port with a made-up feed, so the live board is left alone. `docs/office/plan.md` has the
rules and, under "The interface", what each file gives and takes. In short: `facts.mjs` turns the feed into words,
`plan.mjs` gives everybody a place, `stage.mjs` puts the drawings there, `motion.mjs` moves them, and `doors.mjs` is
what can be pressed. `rooms`, `stand`, `clouds`, `building` and `people` hold the drawings, and `pen` the palette and
the ink line.

- **A new state** needs its rule in `facts.mjs`, its drawing, and a cell in `sheet.mjs`. Look at it on the sheet at
  every room size, and with `&grey`.
- **A rule or a word that changes on the board** has to change in `facts.mjs` too. The check says where they differ.
- **A new file** goes on the list in `office-files.mjs`. The board and the door serve only what is on it, and read it
  when they start.
- **A drawing never holds a session's text.** Only `stage.mjs` and `doors.mjs` write it, as plain text. `read` in
  `facts.mjs` cuts every text at 300 letters first, since one name of thousands of letters hangs the page.
- **The moves are held poses, stepped eight times a second by one clock.** That keeps the page cheap. Measured
  2026-12-23 on this laptop with `--cost`, as a share of one processor core: 13.1% with nothing happening, 15.4%
  with a message every 30 seconds, and 19.4% with somebody nearly always on the way. Runs differ by one or two
  points. The target is 15% at rest, and up to 20% is accepted.

## Where the facts come from

For its picture the board only reads. Both sources are written by Claude Code itself:

- `~/.claude/sessions/<pid>.json`, one small file per open session: its name, its status (`busy`, `idle`, `waiting`,
  and `shell`, a turn that has ended, which the board shows as idle), and when the status last changed. A session is on the board while its file exists and its process is alive.
- `~/.claude/projects/<folder>/<session id>.jsonl`, each session's transcript. A sent message and its arrival carry the
  same `msg_id`, one in the sender's transcript and one in the receiver's. The board reads only what was added since
  its last look. It also reads the last line of each turn, to see whether the closing words asked a question, and
  keeps only the yes or no and the time. For a transcript last written before today it reads that from the last
  megabyte, once. Of a message between sessions it keeps the short summary the sender wrote, and one yes or no:
  does the message ask the other session something.

- The folder beside each transcript, `<session id>/`. `subagents/agent-<x>.meta.json` is one helper the session
  started: its short description, and `finished` once it has handed back. `subagents/workflows/wf_<y>/journal.jsonl`
  is one workflow: a `started` line for each agent and a line with the same key when that agent ends.
  `workflows/wf_<y>.json` appears only when the workflow is over, and `workflows/scripts/<name>-wf_<y>.js` gives its
  name.

- For cloud sessions, four kinds of tool result in those transcripts, and in the transcripts of an open session's
  helpers (`<session id>/subagents/agent-<x>.jsonl`, looked for every ten seconds):
  - `RemoteTrigger` `create`: a session scheduled a cloud task. It gives the task's id, name and start time.
  - `RemoteTrigger` `list_runs`: a session looked at a task's runs. It gives the newest run's id, and `running` or
    `idle`.
  - `ListAgents`: a session listed whom it can message. It gives each cloud session's name, and `running` or `idle`.
    Only the newest list on disk counts.
  - `SendMessage` to a cloud session: its receipt carries `sentToSession`. No arrival line ever follows, so the list
    on the right never says `Not read yet` for it.

- `~/.claude/statusline-meters.json`, for the weekly limit. `~/.claude/statusline.py` writes it on each refresh of a
  session's status bar (`seven_day.used_percentage` and `resets_at`). The board takes the week to have started seven
  days before `resets_at`, and keeps an hour of its own readings in memory for the pace, so the pace starts again when
  the board restarts.

It never opens the `.key` files in `~/.claude/sessions`. A scheduled task's record repeats the task's whole prompt: the
board keeps only its id, name and start time. It never sends a message's body to the page, only the short
summary. Of a cloud run's log it keeps one verdict and one sentence, written by the run that read it. It answers on
this laptop only.

## The lookout: the board asks the cloud

Nothing on this disk says what a cloud session is doing now, so for `Check now` the board starts a one-shot
`claude -p` run (Opus) whose only tool is `RemoteTrigger`. `lookout-guard.mjs` is given to that run as a hook that
Claude Code runs before each tool call, and it refuses every action but `list_runs` and `get_run_log`: the tool can
also create and start cloud tasks, and a log can quote anything a cloud session read. The guard fails closed: the
hook is given as `node guard || exit 2`, so a guard that is missing or crashes refuses the call (measured
2026-12-23: without that, a missing guard let the call through), and before each look the board runs the guard
against one call it must refuse and one it must pass, and starts nothing unless both answers are right. The run
keeps no transcript, and the status file it writes while it runs is not shown as a session.

- **A states look** asks `list_runs` for each of today's cloud tasks in one run. The answers come back in the shape a
  transcript holds them and are read the same way. Measured 2026-12-23: 4 seconds and about 7,400 tokens in for one
  task.
- **A words look** asks `get_run_log` for one stopped run and has the run that read it answer with a verdict
  (`done`, `asked` and whom, `paused`, `stuck`, or `working` when the newest line is not the end of a turn) and one
  sentence. Measured: 5 to 10 seconds and 31,000 to 36,000 tokens in. The cloud says `idle` for all of these, and a
  session stops several times on its way (one run that day ended four turns, three of them pauses), so the words are
  read once for each stop and never again for the same one. A read that failed, or that caught the run between
  two steps, settles nothing: the next look reads that stop again, once. What the lookout learned (each task's state, when it stopped, and the verdict) is kept
  in `~/.claude/the-tower-lookout.json`, the one file the board writes. A board that starts again reads the
  transcripts first and then takes whatever is newer from that file, so its cloud lamps do not fall back to an old
  look and it does not read the same words twice.
- **A timer looks every ten minutes while cloud work is live** (`LOOK_EVERY_MS` in `board.mjs`; on since
  2026-12-23, and the figure is Briggsy's call, since it spends tokens on a schedule; `0` turns it off). Cloud work
  is live while a task is working; or was due in the last three hours and is not seen started; or stopped in the
  last three hours and is paused, not read yet, or written to since its words were read. It does not look
  otherwise: with every task done, stuck or waiting on an answer, the timer spends nothing. A task that says it is
  working but whose last sign of life, by the cloud's own clock, is three hours old does not keep it going. A
  task leaves the timer at midnight unless a session here has looked at it since. At most that is six states looks
  an hour, plus one words read for each time a session stops.
- A cloud session that is not a scheduled task (the `n:` lamps: one listed or written to by name) has no task id, so
  the lookout cannot ask about it.

## The two things it does

Everything else is reading, over `GET`. `POST /look` starts the lookout above; it changes nothing in the cloud (the board writes its one small file), and is a
`POST` only so that no other page can spend tokens by asking. The other action is `POST /go?id=<session id>`, which
the board page and the office send on a double-click. The server refuses it unless the request names the board's own
page as its origin and the id is a session open right now. It then runs `go.ps1` with the session's name and process id as arguments. The script walks
up from the session's process to its Windows Terminal, finds the tab whose title ends with the session's name
(Claude Code puts a status mark in front of it), selects that tab and raises its window. If Windows keeps the window
behind, the script taps Alt once and tries again, which is the usual way a background program is allowed to raise a
window. A session whose tab was renamed by hand is not found.

## The door: looking from another device

`door.mjs` is a second small server: a read-only way in to the board for its owner, from a private network
(Tailscale Serve). **It is built and checked, and it is not switched on.** Nothing starts it, no private network is
installed, and the board still answers on this laptop only.

- **It listens on `127.0.0.1` only** (port 9012), so nothing on the home network or the internet can connect to it.
  The private network's own program on this laptop is the one meant to.
- **It passes on three things and no others:** the board page (`/`), the office's files (the fixed list in
  `office-files.mjs`) and the feed (`/events`), all of them for reading only. Every other method and path is refused at
  the door and never reaches the board, so `POST /go` and `POST /look` cannot be used through it.
- **It makes its own request to the board.** Nothing the visitor sent is passed on: no header, no query, no body.
- **It opens for one login.** The private network puts the signed-in person's login in `Tailscale-User-Login` and
  strips any copy a visitor sends. The door compares it with the one login in its settings. A request marked as
  coming from the public internet (`Tailscale-Funnel-Request`) is refused whatever else it carries, so a mistaken
  `funnel` command cannot publish the board. A tagged device carries no login, so the door refuses it: do not tag
  the phone.
- **It never takes "this laptop" from what a request says about itself.** Over HTTPS a visitor through Serve
  chooses the `Host` that reaches the door (Tailscale's `serve.go` picks the route by the TLS name and passes the
  visitor's own `Host` on). A door that let `Host: localhost` in without a login would let in anyone on the private
  network; an earlier draft did, and a second session's review caught it on 2026-12-23. `--local` adds the laptop's
  own names for the check, refuses any request that carries a header a proxy adds, and is never part of the command
  that starts the door for real.
- **Its settings are outside the repo**, in `~/.claude/the-tower-door.json`: `{ "hosts": ["<device>.<network>.ts.net"],
  "owner": "<login>" }`. The repo is public; the login and the device name are not. With no file, or no owner in it,
  the door answers nobody.
- **The page knows it is away.** Opened at any name but the laptop's own, it hides `Check now`, says so beside it,
  and a double-click on a session's lamp says that a terminal tab comes forward at the laptop only. A cloud lamp's
  page at claude.ai still opens.
- **It does not defend against a program on this laptop.** That program can already read the board directly.

```
node tools/the-tower/door-check.mjs
```

runs the door against a stand-in board that writes down every request that reaches it: 125 checks of who and what is
refused, and that the board only ever sees requests for the page, the office's files and the feed. With the old
`Host: localhost` bypass put back, 10 of them fail.

### Switching it on

None of this is done. Each OWNER step is Briggsy's, at home, at the laptop: never start it while he is away. The
order comes from a security review of Tailscale for this use (2026-12-23: trust model, the Windows client's history,
hardening, and what this laptop exposes; each part checked by a second reader, then one critic). Its verdict was
**go, with these conditions**. Nothing in it has been tried on a live Tailscale network: step 12 is the proof.

1. AGENT: check that the projects' dev servers are on Vite 8.1.7 or later (GHSA-p4f5-76q4-ffq7: a dev server that
   listens on the network could be made to run code). Routine upkeep, found by this review and handed to each
   project on 2026-12-23. The home Wi-Fi is trusted, so it does not hold up the install.
2. AGENT: `node tools/the-tower/door-check.mjs` says `all passed`.
3. OWNER: save your work and restart Windows (a restart was already pending on 2026-12-23).
4. AGENT prepares one administrator script, OWNER clicks Yes on its one Windows prompt. The script: (a) installs
   Tailscale (current stable from pkgs.tailscale.com, signature checked) without opening it; (b) adds a Windows
   Firewall rule that blocks everything inbound on Tailscale's addresses, `100.64.0.0/10` and
   `fd7a:115c:a1e0::/48` (Serve is answered inside Tailscale, so the page should still load: read from the client's
   source, not tested); The review also wanted the two `Node.js JavaScript Runtime` inbound
   rules turned to Block. Briggsy ruled that out on 2026-12-23: the home network is his family's and needs no
   guardrail, and the block would end phone testing over home Wi-Fi. Rule (b) is about Tailscale's addresses only.
5. AGENT: check that `localhost:9009` and `localhost:9010` still open. Then
   `tailscale up --hostname=tower --accept-dns=false --accept-routes=false`, and hand the sign-in link to the owner.
   Do not sign in from the tray app first: it would start with Tailscale's DNS on.
6. OWNER: sign in with the link. In the admin console, Users must show only you and Machines only the laptop. If
   anyone else is there, stop.
7. OWNER, in the admin console, before the phone joins: device approval ON; auto-update ON; key expiry disabled for
   the laptop only; Send Files OFF; MagicDNS ON; HTTPS Certificates OFF; admin session timeout one hour or less.
8. OWNER: replace the whole access-control file with one grant, from your login to the laptop's `100.x` address on
   `tcp:80` and nothing else, keeping an empty `"acls": []` line (without it Tailscale goes back to allowing
   everything), and with tests that port 80 is accepted and 135, 443, 445, 9009 and 9010 are denied.
9. AGENT: write the settings file with the login and two names, `tower` and the full `.ts.net` name. Start
   `door.mjs` and add it to Windows sign-in beside the board. Run exactly
   `tailscale serve --bg --http=80 http://127.0.0.1:9012`. Plain `--http` is deliberate: it needs no certificate, puts
   no device name on a public list, and Funnel cannot be turned on for it. `tailscale serve status` must show that
   one entry and `tailscale funnel status` nothing. Then `tailscale set --auto-update`.
10. OWNER, on the phone (a Pixel, so Android): a strong passcode and a short auto-lock; install Tailscale from the
    Play Store, sign in, approve the phone on the Machines page; turn off "Allow incoming connections". Do not tag
    the phone. The address is plain `http`, so Chrome shows no padlock and may ask before opening it; the traffic
    is still encrypted between the two devices.
11. If the phone is lost, Briggsy reaches Google and the Tailscale console from a laptop (his answer, 2026-12-23).
12. OWNER, on mobile data with Wi-Fi off: `http://tower/` loads; `http://tower:9010/`, `http://tower:9009/` and
    `http://tower:445/` do not; with Tailscale off, nothing loads.
13. AGENT with OWNER at home: normal internet still works on the laptop with Tailscale connected, through one
    restart and one sleep and wake. If it stalls, disconnect or uninstall.

**A lost phone:** Tailscale console, Machines, Remove; then sign the phone out of the Google account; then check
Users and Machines for anything you did not add. Any session on the laptop can also run `tailscale down`.

**What stays true after every step:** Tailscale is an always-running network program with full system rights on
the laptop that holds the code and the keys, so auto-update stays on. Any program or agent running as the normal
Windows user can change Tailscale's settings with no administrator prompt, so no agent runs `tailscale funnel`, or
any `tailscale serve`, `set` or `up` other than the two above, and none clicks approve on a Tailscale page. An
unlocked lost phone opens the page until it is removed. The page shows whatever the sessions write in their message
summaries. Never put the network's name, the login or a `100.x` address in this repo.

## What it cannot tell

- **Working and stuck look the same on the lamp.** `Working for 2 hr 40 min` is the length of one turn, not of one
  command. The strip's `Last wrote` row says when the session or one of its helpers last wrote to its transcript, and
  that is the sign to read. A session inside one long command, or waiting in a queue, writes nothing until it returns.
- **An ask that carries no question mark.** "Say go", or "I need a yes or no on the button", leaves the lamp idle. The
  rule is a question mark in the last 400 characters of the closing words, with code, links and quoted words taken
  out. Measured on 644 real turn endings (2026-12-23): it fired 56 times, each one a question to you, and missed 13
  of the 43 endings that needed your answer.
- **A question between sessions that carries no question mark.** The rule is a question mark that ends a word,
  anywhere in the message once code, links and quoted words are out, or the sender saying it waits for the other's
  "land". On 540 real messages it fired 35 times, each one a question, and found 28 of the 50 that needed an answer.
  "Answered" means the session asked sent the asker any message after the question reached it (by line order in its
  own transcript): that first message was the answer 49 times in 50.
- **A question that a later turn buried.** If a message or a finished task starts the session again and that turn
  ends with no question, the lamp goes dark though you never answered.
- **A helper that died without writing an ending looks like one still at work**, for up to 20 minutes, while its
  session stays busy. The board drops it once it has written nothing for 20 minutes, or as soon as its session goes
  idle. For the same reason a helper inside one single step longer than 20 minutes drops off the lamp until that
  step ends.
- **A helper that comes back to work can take ten seconds to reappear.** Whatever looked finished is looked at again
  every ten seconds, not every second.
- **A session started from inside another session** writes no status file, so it never appears.
- **What a cloud session is doing right now.** Its lamp is as old as the last look (see `checked` above). A task whose
  start time has passed stays `Was due` until a session, or `Check now`, looks at its runs, even if it started on
  time.
- **A cloud session nobody here started, checked or wrote to today**, unless the newest list of sessions shows it
  working. One started from the phone or the web shows up only that way.
- **Whether a stopped cloud session finished or is waiting, until its closing words are read.** The cloud says `idle`
  for both, and for a run between two steps. `Check now` reads the words. A verdict is one model's reading of them:
  `Done` means the session said it finished, not that anyone checked its work.
- **Whether a cloud session read a message.** Its transcript is not on this disk.
- **A cloud session started another way** (`claude --cloud`, a helper inside a workflow) is not read as a start. It
  appears once a session lists it working or writes to it.
- **Sessions on another machine** (Remote Control) are not on this laptop's disk, and are not shown.

## If a Claude Code update breaks it

The two folders above are not a documented interface. If the board goes blank after an update, check whether
`claude agents --json` still lists the sessions: that command is the documented way to read name and state, and
`readRegistry` in `board.mjs` is the one function to repoint at it. It has no "since when", so the minutes would then
count from when the board first saw the state.

## Checking a change

```
node tools/the-tower/check.mjs
```

It starts a second board on port 9011 against a made-up `~/.claude` in the temp folder, writes messages into made-up
transcripts while it runs, and checks the pulses, the unread count, a turn that ends on a question (and what puts that
lamp out), a question between two sessions (and what answers it), helpers and a workflow coming and going, the cloud lamps, the lookout against a stand-in for Claude Code,
a session closing, and that no message body or address reaches the page.

It reads the server's feed and never opens the page, so it cannot see a change to `index.html`. For where the lamps
stand there is a second check:

```
node tools/the-tower/page-check.mjs
```

It opens the page in a headless browser (Playwright, borrowed from `projects/the-back-nine`), hands it 41 made-up
crews of 1 to 28 sessions at phone and laptop sizes, and fails if a lamp or label sits on another session's, if one
is off the board, or if the same facts a second time move anything. It serves the page itself on a free port, so
the live board is not touched. `--shots <folder>` saves a picture of each case. With the fit loop taken out, 10 of
the 41 fail. For any other page change, look in a browser, at 1440 x 731 and at a phone's width, with `?demo` and
`?demo=full`.

Neither of these two opens the office's page. That has its own check:

```
node tools/the-tower/office-check.mjs
```

It runs six checks side by side on made-up sessions, in about 20 seconds: both pages say the same words about the same
facts; nobody loses a room or a face through a made-up day; no word sits on another, is cut off or is under 12 px, for 1
to 20 sessions on both screens and in two fonts; every state has a drawing of its own; one message is one canister and
nobody is drawn twice; and the real `board.mjs`, on a spare port with a made-up home folder, serves the page under its
real header and leaves `/` as it is. `--shots <folder>` also saves pictures, `--cost` measures what the page costs to
leave open, and `--serve <port>` serves it for building.
