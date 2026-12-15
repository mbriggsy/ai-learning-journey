---
title: A subagent that backgrounds its own long probe and ends its turn may never wake to report — two round-3 refuter seats said they would report when their full-solve probes finished; the probes passed at 11:53 and 11:56, and both seats sat idle about 50 minutes until a nudge, with no figure to cite, because vitest had printed none
date: 2026-11-25
phase: Act 6 milestone 2's whole-file review, round 3 (the harm-class gate, b9-1)
modules: [process]
tags: [agents, subagent, teammate, refuter, seat, orchestrator, background, run_in_background, monitor, task-notification, idle, idle-notification, wake, nudge, foreground, probe, vitest, console-log, writeFileSync, silence, deadline, abstention, insight-019, ultramode-review, workflow, fixer, fix-round, verifier-seat, empty-report, report-is-the-wait, builder-seat, rerun, exited-process, process-list, relayed-status, every-seat-brief, check-before-relaying, queued-message, wakes-after-report, helper-lifecycle, sendmessage, two-sleepers, deadline-watch, report-file, round-2-section, watch-target, foreground-checks]
---

## Problem

Round 3 sent each finding to three refuter seats, spawned with the Agent tool as background teammates. The brief let a
seat run throwaway `zz-r3ref-*` vitest probes. Seat B on L1-1 started a full-solve probe at 11:48 with
`run_in_background`, its output redirected to `scratchpad/r3refB-L1-1-probe.txt`, and at 11:50 ended its turn on "The
probe is still running. I'll send the report to the team lead once it finishes." Seat B on L1-2 to L1-4 did the same
at 11:55 ("Still waiting on the L1-2 borderline solve probe"), with a Monitor armed on its log as well.

Both probes passed: at 11:53:29 (282 s) and 11:56:26 (210 s). Neither seat woke. The orchestrator had read both idle
notices, said "Still waiting on the two seat Bs" at 12:00, and set no deadline of its own. When Briggsy checked in at
12:45 it answered that nothing was stuck. Only when he said he saw nothing running did it read the two files'
timestamps and nudge both seats, at 12:46, about 50 minutes after the probes ended (it told him "about 15 minutes";
the timestamps say 50).

Neither seat could cite its probe once nudged. Both logs held only vitest's pass summary. The probes' `console.log`
printed nothing, and seat B on L1-2 got the same with `--silent=false`. Both votes went in as "Measured by probe: no"
and leaned on the hunter's figures.

## Root Cause

A seat that ends its turn while a background job runs needs the completion notice to start a new turn, and here the
notice did not. Each seat's transcript holds the notice stamped 11:53:29 (for the other seat, 11:56:26, plus the
Monitor's "probe log finished" at 11:56:27), but it is written after the nudge. The notice was queued and reached the
seat only when the nudge woke it. The same seat's first background run finished at 11:51:58 while the seat was still
working, and that notice arrived mid-turn as it should. The three seats that reported on their own never ended a turn
while a probe ran. Seat C on L1-1 ran its probe in the foreground. Seat A on L1-1 held its turn with a foreground wait
loop on the output file, then reran its 235-second probe in the foreground.

The brief carried neither rule. It said a seat "MAY run `pnpm vitest run <one file>`", but it did not say to run it in
the foreground, and it did not say that vitest here prints no `console.log`. That landmine is filed four times in
`docs/landmines.md`'s unit test suite section. Seats A and C on L1-1 each rediscovered it and switched to
`writeFileSync` into the scratchpad. Neither seat B did.

## Fix

No code change: the fix is in the brief and in the wait. A brief that lets a seat probe tells it to run the probe in
the foreground (the Bash tool allows ten minutes, and these took four to five), to write its readings to a named
scratchpad file with `writeFileSync` and read that file back, and never to end its turn while its own probe runs. An
orchestrator waiting on an idle seat that said "still running" sets a deadline of the probe's run time plus a margin.
At that deadline it checks the seat's probe files, their timestamps and last lines, and nudges the seat if they are
done. Both seat Bs voted within two minutes of their nudges.

## Key Insight

"I'll report when it finishes" holds only while the seat's turn is open. Once the seat is idle, a message wakes it, and
a background task's completion notice may not. The work can finish and the report never come, and from outside both
look the same: an idle seat. Silence is not progress. Read the files the seat said it was waiting on. This is insight
019's lesson on the waiting side. A vote that has not come in is unknown until someone checks why. It is neither a
verdict nor a vote on its way, and the check is a side channel (019's `failures` block; here, the probe's output
file).

## Also Applies To

- Any agent-team seat told it may run something long: a Playwright arm, a suite run, a CI wait.
- The orchestrator's own waits: a wait on teammates needs a deadline, the same as a CI poll.
- Insight 084's report file: the brief that names a seat's report file should also name its probe's readings file.
- Any vitest probe in this repo: write to a file, never to the console (`docs/landmines.md`, the unit test suite).

## Extended (2026-11-29, the surtax build's U3 fix round): inside a workflow, a fixer's report can be the wait itself

In U3's fix round (b9-6), a workflow fixer seat ended its turn on "I'm waiting on the vitest run to finish before I
report", and the workflow returned that sentence as the seat's whole report. The verifier seat after it waited out the
run, planted both faults and reported the evidence.

What it adds: the same failure inside a workflow, where no nudge is possible, because a seat's turn ending IS its
report. Never let a fix seat's own words be the proof. Put the proof in a verifier seat that runs after it and reads the
tree, so a fixer that returns nothing useful costs a report, not the evidence.

## Extended (2026-12-10, b9-71, build 2's whole-file review round 1): a builder's "the monitor will report" covered a process that had already exited, and the pilot passed it on unchecked

The round's builder seat finished its edits, started a test rerun, and ended its turn with "the monitor will report the
result when the rerun finishes". Nothing was running: the process had exited, nothing woke the builder, and its report
was never written. The pilot relayed "the builder is waiting on a rerun" to Briggsy without looking, and he answered "i
don't see anything running in the background". A process list and the missing report file settled it in one command,
and one message ("run every command in the foreground, then write the report") finished the job.

What it adds: this insight's fix was written into briefs for seats that probe, and a builder runs commands too. Every
seat's brief says to run its commands in the foreground and never to end its turn while one runs. And before telling
anyone that a seat is waiting on something, check the process list and the seat's report file: a relayed "still
running" is a claim about the machine, and the machine answers it in one command.

## Extended (2026-12-15, b9-99, U10's walk): a helper that has reported wakes on a message still queued for it, and acts

Two notes went to the walker helper while it worked; the harness delivered both after its report. It woke, re-walked
three households on its own reading of them, and ran beside the lead's fit arms and re-walk. Three browsers crashed,
one of the lead's walks failed twice, and file times that matched across both sizes took a quarter hour to explain
(`docs/landmines.md`, the b9-99 entry on a helper that has already written its report).

What it adds: the mirror of this insight. A seat whose turn has ended is not finished while a message to it is still
queued, and the queued message is an instruction it will act on alone. Put everything in the brief before the run, and
after any note to a busy helper run nothing heavy until it reports again.

## Extended (2026-12-15, b9-96 and b9-98): a lead that ends its turn waiting on a parked helper makes two sleepers, and a watch on a report file fires on the first round

- **Two sleepers.** Pass 4's builder ended its turn "waiting on a monitor" for a 12-minute test run; the run finished,
  nothing woke it, and the lead had ended its own turn waiting on the builder: seven hours with nothing running, found
  by Briggsy (`docs/landmines.md`, the b9-96 entry). What the later passes did: every check in the foreground, "never
  end your turn before the report file is written" in the brief, and the lead's own fail-loud
  `until [ -f report ] || deadline` loop in the background before it ends a turn.
- **The watch's target.** The watch waited for `builder-u9b.md` to exist. The builder's second round appended a "Round
  2" section to the same file, so the watch was already satisfied and nothing watched the second round until a new
  watch grepped for that heading (b9-98).

What it adds: the lead never ends its turn on a helper without a fail-loud deadline watch, and once a helper is sent
back in, the watch waits for the new section, never for the file.
