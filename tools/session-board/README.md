# The Tower

A live picture of the Claude Code sessions open on this laptop, and of the messages they send each other.

Open **http://localhost:9010/**. Windows starts the board at sign-in, so it is there whenever the laptop is on.

## How it runs

- **At sign-in**, from the `TheTower` value under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`:
  `conhost.exe --headless "C:\Program Files\nodejs\node.exe" "C:\Users\brigg\ai-learning-journey\tools\session-board\board.mjs"`.
  No session owns it, and no session's close should stop it.
- **A change to `index.html` shows on the next page load.** A change to `board.mjs` needs the server started again.
  From PowerShell:

  ```
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*session-board*board.mjs*' -and $_.CommandLine -notlike '*--port*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run').TheTower }
  ```

  An open page says it lost its feed for a couple of seconds, then picks up again by itself.
- **By hand, or on another port:** `node tools/session-board/board.mjs --port 9020`.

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
  | Needs you | a blinking diamond instead of the ring, and a filled label | `Needs you: permission prompt` |
  | Ready | an empty dotted outline | `Ready` (open, and never given a turn) |

- **Beads circling a lamp are that session's helpers at work.** A solid bead is one agent of a workflow; a hollow bead
  is one plain helper (a subagent). The words under the lamp say which and how many: `Workflow review-changes: 3 at
  work, 2 done`, `1 helper at work`. Hover over those words to read what each one is doing. The line at the top of the
  page adds them all up.
- **A small number on a lamp** counts messages sent to that session that it has not read yet.
- **`Window 48%`** is how full that session's context window is. At 60% it adds `time to wrap`.
- **Standing by**, along the bottom, holds open sessions that have not messaged anyone today.
- **The list on the right** is the latest twelve messages: who to whom, when, and the short summary the sender wrote.
- **The browser tab** shows a count, like `(1) The Tower`, while any session needs you.

`http://localhost:9010/?demo` shows the same page with a made-up crew, for looking at it or taking a picture of it
without showing real sessions.

## Where the facts come from

The board only reads. Both sources are written by Claude Code itself:

- `~/.claude/sessions/<pid>.json`, one small file per open session: its name, its status (`busy`, `idle`, `waiting`),
  and when the status last changed. A session is on the board while its file exists and its process is alive.
- `~/.claude/projects/<folder>/<session id>.jsonl`, each session's transcript. A sent message and its arrival carry the
  same `msg_id`, one in the sender's transcript and one in the receiver's. The board reads only what was added since
  its last look.

- The folder beside each transcript, `<session id>/`. `subagents/agent-<x>.meta.json` is one helper the session
  started: its short description, and `finished` once it has handed back. `subagents/workflows/wf_<y>/journal.jsonl`
  is one workflow: a `started` line for each agent and a line with the same key when that agent ends.
  `workflows/wf_<y>.json` appears only when the workflow is over, and `workflows/scripts/<name>-wf_<y>.js` gives its
  name.

It never opens the `.key` files in `~/.claude/sessions`. It never sends a message's body to the page, only the short
summary. It answers on this laptop only, and only to `GET`.

## What it cannot tell

- **Working and stuck look the same.** A session that has said "working" for an hour may be fine.
- **Idle because it is done, and idle because it asked you a question in plain words, look the same.** Only a
  permission prompt or a dialog reads as "needs you".
- **A helper that died without writing an ending looks like one still at work**, for up to 20 minutes, while its
  session stays busy. The board drops it once it has written nothing for 20 minutes, or as soon as its session goes
  idle. For the same reason a helper inside one single step longer than 20 minutes drops off the lamp until that
  step ends.
- **A helper that comes back to work can take ten seconds to reappear.** Whatever looked finished is looked at again
  every ten seconds, not every second.
- **A session started from inside another session** writes no status file, so it never appears.
- **Sessions on another machine, or in the cloud,** are not on this laptop's disk.

## If a Claude Code update breaks it

The two folders above are not a documented interface. If the board goes blank after an update, check whether
`claude agents --json` still lists the sessions: that command is the documented way to read name and state, and
`readRegistry` in `board.mjs` is the one function to repoint at it. It has no "since when", so the minutes would then
count from when the board first saw the state.

## Checking a change

```
node tools/session-board/check.mjs
```

It starts a second board on port 9011 against a made-up `~/.claude` in the temp folder, writes messages into made-up
transcripts while it runs, and checks the pulses, the unread count, helpers and a workflow coming and going, a session
closing, and that no message body or address reaches the page.
