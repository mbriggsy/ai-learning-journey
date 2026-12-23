# The Tower

A live picture of the Claude Code sessions open on this laptop, of the messages they send each other, and of the cloud
sessions they started, checked or wrote to today.

Open **http://localhost:9010/**. Windows starts the board at sign-in, so it is there whenever the laptop is on.

## How it runs

- **At sign-in**, from the `TheTower` value under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`:
  `conhost.exe --headless "C:\Program Files\nodejs\node.exe" "C:\Users\brigg\ai-learning-journey\tools\the-tower\board.mjs"`.
  No session owns it, and no session's close should stop it.
- **A change to `index.html` shows on the next page load.** A change to `board.mjs` needs the server started again.
  From PowerShell:

  ```
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*tools\the-tower\board.mjs*' -and $_.CommandLine -notlike '*--port*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run').TheTower }
  ```

  An open page says it lost its feed for a couple of seconds, then picks up again by itself.
- **By hand, or on another port:** `node tools/the-tower/board.mjs --port 9020`.

## What the picture shows

- **Each open session is a lamp with its name under it.** The session that has talked the most in the last three hours
  sits in the middle, with a double ring. Every session it has messaged with today stands on the oval around it.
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
  tap it. Escape, or a tap elsewhere, closes it.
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
the page sends on a double-click. The server refuses it unless the request names the board's own page as its origin and the id is a
session open right now. It then runs `go.ps1` with the session's name and process id as arguments. The script walks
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
- **It passes on two requests and no others:** `GET /` and `GET /events`. Every other method and path is refused at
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

runs the door against a stand-in board that writes down every request that reaches it: 81 checks of who and what is
refused, and that the board only ever sees the two requests. With the old `Host: localhost` bypass put back, 10 of
them fail.

**To switch it on** (each step is Briggsy's yes; none is done): install Tailscale on the laptop (a Windows
administrator click at the laptop) and on the phone, and sign both in to one account; write the settings file; add a
start-at-sign-in entry for `door.mjs` beside the board's; run `tailscale serve --bg http://127.0.0.1:9012`, never
`funnel`; confirm `tailscale serve status` says `tailnet only`; then, from the phone, confirm the page opens with
Tailscale on and does not with it off.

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

It reads the server's feed and never opens the page, so it cannot see a change to `index.html`. Look at a page
change in a browser, at 1440 x 731 and at a phone's width, with `?demo` and `?demo=full`.
