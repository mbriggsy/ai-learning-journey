---
title: "Every helper's orders said to take a place before a heavy job, and five helpers broke the rule in two days without meaning to"
date: 2027-01-02
phase: The December swarm (12-23 and 12-24); the typed stops' fixes (b9-sitdown-40, 2027-01-01)
modules: [process]
tags: [lock, slot, heavy-job, swarm, helpers, parallel-agents, wait-loop, exit-code, fall-through, hold, note-versus-script, enforcement, runner, trap-release, lock-owner, one-name-two-jobs, shell-chain, laptop-memory, brief]
---

## Problem

Many sessions and helpers shared one laptop that could carry two heavy jobs (a test run, a build, a browser). A lock script gave
out the two places, and every brief said to take one first. Five helpers still broke the rule, and each owned up in its report:

- Two ran a job though their wait for a place had failed. One wait loop gave up after its time limit and went on to the next
  line, which was the job.
- Two took a place against an order in their brief, a hold in one case and a turn order in the other. It had been added after
  they last read the page.
- One ran two jobs under one lock name. The first to finish gave the place back while the second was still running.

The cost was doubt: timings taken in those minutes could not be trusted, and some runs were done again.

## Root Cause

The script answered one question, "is a place free?", and left the rest to whoever asked: stop if the answer is no, check for a
hold, give the place back only when the work has ended. Each was a step that a busy helper had to remember.

A note cannot carry a hold. A helper in the middle of a job reads its brief only when it opens it again, and a message reaches it
only when its turn ends.

## Fix

The runner written for the next job with several builders takes the decision away. It takes a place, runs the one command itself,
and frees the place when that command ends, however it ends. With no place free in four minutes it exits with an error and runs
nothing. Three builders used it side by side (`rt.sh`, in the `b9-sitdown-40` record folder).

The December lock (`heavy.sh`, saved in the `b9-sitdown-32` record folder) still has separate `take` and `release` steps and knows
nothing of holds. Before it is used again, give it both: a way to run a command inside the lock, and a hold that `take` refuses.

## Key Insight

If a rule can be broken by accident, a busy helper will break it. Put the rule where the action happens, so the wrong move
fails. A wait that gives up must stop the command, never fall through to it. A hold is something the lock refuses, not
something a brief mentions. Keep notes for what needs judgment.

## Also Applies To

- Any shell line that asks and then acts: `take; job` runs the job whatever `take` said, `take && job` does not. The same for a
  commit after a test.
- [[083]]: the other ways helpers on one machine disturb each other. [[245]]: the landing queue, which needs one owner for the
  same reason.
