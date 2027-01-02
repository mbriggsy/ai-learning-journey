---
title: "Finished builds spent a night renumbering while main moved under them, and a usage limit then stopped every session at once"
date: 2027-01-02
phase: The December swarm (12-23 and 12-24) and the joined release of 12-28 and 12-29
modules: [process, src/shared/model.ts, src/engine/pricingVersion.ts]
tags: [landing, merge-queue, door, tower, swarm, parallel-builds, rebase, renumber, saved-shape, pricing-ledger, solver-version, version-number, stacked-branches, train, riskiest-last, shippable-stage, usage-limit, laptop-freeze, unpushed-work, push-often, live-table, watcher, resume, cloud-session, dead-branch, split-by-page]
---

## Problem

**The landings.** On the night of 12-23 many builds were finished and few could land. Main moved six times under one of them.
Another was renumbered four times, because each landing took the next saved-plan version. Four builds spent the night this way.
Then six landed in about three hours.

**The stops.** At 7:30 the next morning the week's usage ran out. Every helper and most cloud sessions stopped mid-work. Six
cloud sessions lost whatever they had not pushed, and each needed a new session on the same brief. Five days later the laptop
froze with work still running in the cloud, and nothing was lost.

## Root Cause

A build must rebase, renumber and check again each time main moves. When the check takes longer than the gap between two
landings, everyone racing for the door keeps starting over. The version numbers make it worse: each branch takes "main's plus
one", and two branches holding the same number merge without a conflict.

The losses have one cause too. Work that lived only inside a session ended with the session.

## Fix

**One session holds the door, the numbers and the order.**
- One named build lands at a time. It holds the door before its last rebase, so main cannot move under it.
- Numbers are handed out in landing order. Each build keeps its number in one small commit, with a list of every place it is
  typed. The next one in line stacks on the last one's local branch and does not wait for the push.
- A finished build rebases once, when its turn comes. It never chases main. Where nothing can be force-pushed, each rebase
  leaves a dead branch, so it pushes once and says which branch it replaces.
- Builds that move no answer share one push. Builds that do share another, with one recorded solve and one identity run.
- A landing skips what CI repeats.

**The riskiest build goes last, and each stage can ship.** The 12-28 release joined three parts: date fixes that had to be live
before New Year, then a set of pages, then the one part that changed how a plan is saved. The first stage was green on all six
CI jobs in about an hour, so nothing after it could hold it back.

**Nothing that matters lives only in a session.** Push every 20 minutes. A helper's report opens with a line on where it stopped.
What is out, with its branch and commit, is a table in a file. That is why the freeze cost nothing. It did stop the watcher that
reports new branches and finished CI runs, so a session that comes back starts that first.

## Key Insight

Building goes side by side; landing is one queue. Give the queue one owner, who decides who is next and which number they get,
and let everyone else wait instead of race. Then assume every session can stop at any minute, all of them together: what is
pushed, and what is written in a file, is all there is.

## Also Applies To

- [[157]]: a build can also fill its own window. One big build filled its first session, so its pages were split in three and
  built side by side.
- [[244]]: what to look for while two builds are being joined. [[246]]: how the shared lock has to work.
- [[226]]: the same question for one build, which units must go out in one push.
