# The Office: a second picture of The Tower

The design brief the look was drawn from. Where it and `plan.md` differ, the plan is right.

The Tower is a live web page on Briggsy's laptop. It shows the Claude Code sessions he has open, the messages they send
each other, and the cloud sessions they started. Today it is a dark board of lamps. That board stays as it is. This is a
second page over the same live facts, and it is a cartoon.

## The concept (settled, his yes)

A 1960s cartoon office building with its front wall cut off, like a dollhouse. Every open session is a little employee
at a desk. Messages travel in canisters through pneumatic tubes that run through the building. Briggsy's corner office
is at the top, with his name on the door. **A session that needs him leaves its desk and stands in line outside his
door.** Cloud sessions are remote workers on real clouds outside the windows, joined by a tube.

He asked for "crazy creative and funny". The bar is "wow": something he would leave open on a screen and show people.

**The one rule: every joke carries a real fact.** A worker asleep at the desk IS the idle light. A gag that says nothing
true is decoration, and there is very little room for decoration.

## What each fact looks like (the starting table; improve on it if you can)

| Fact | Picture |
|---|---|
| Working | Typing like a maniac, papers flying |
| Idle (short, longer, long) | Feet up; then paper airplanes; then asleep, drooling |
| Ready (open, never given a turn) | A new hire on the first day, box in arms, desk still bare |
| Needs you: permission prompt | In line at the boss's door, holding out a form to be stamped |
| Needs you: it asked a question | In line at the boss's door, hand up, a big question mark |
| Waiting on another session | At the desk, staring into an empty tube, cobwebs |
| Context window, 0 to 100% | A stack of paper on the desk that grows; the figure is printed too |
| Time to wrap (window 60% or more) | The stack teeters; the worker is packing a box |
| Helpers: agents of a workflow (solid) | Interns with clipboards, running round the desk |
| Helpers: a plain helper (hollow) | One temp in a different outline (a hat, a trench coat) |
| Messages not read yet (count) | Canisters piled in the desk's basket, with the count |
| The busiest session lately | The one with the big desk, in the middle of things |
| Not in today's conversation ("standing by") | In the break room |
| A message, sender to receiver | A canister that is sucked up, rattles through the tubes and drops in the basket |
| Cloud: working, done, paused, stuck | On a cloud: typing / in a hammock with a drink / "back soon" sign / under its own raincloud |
| Cloud: not started, asked another session, asked you | Empty cloud with a deck chair and a time / holding a telephone / waving at the boss's window |
| Cloud: more than three done | One big cloud with the lot of them at a pool party, and the count |
| "Checked 4 min ago" on each cloud | Printed: it says how old that state is |
| Check now (a button) | A man on the roof with binoculars; pressing it makes him look |
| Weekly limit: share used, share of week gone, reset date, pace | The office coffee urn, with a mark on the glass; staff get nervous when it runs ahead |
| The latest twelve messages | The mail room's log |
| The feed is lost | The lights go out and a sign says the tubes are down |

## Hard limits

1. **Laptop first, at 1440 x 731.** The crowded day below must fit and be readable, ideally with no scroll. The phone,
   390 x 844, must be good too, and may scroll down (a tall building suits it).
2. **He is color blind (assume full red-green).** No fact may rest on color. Every state has its own silhouette. Test:
   turn the picture grey and every state can still be told apart.
3. **Names are printed for every worker and can be read:** at least 12 px as rendered on the laptop and on the phone.
   Text that sits inside a scaled SVG shrinks with it, so write names in HTML or make sure of the rendered size.
4. **Facts first at a glance.** In two seconds: who needs me? In ten: who is working, idle, waiting?
5. **One motion style for everything.** Period limited animation: poses that snap and hold, "on twos" (about 8 to 12
   drawings a second, `steps()`), a smear or squash on fast moves. The canister in the tube is the one smooth, fast
   thing. Only "needs you" may break the calm of the page. No motion with no reason; animate transform and opacity only.
6. **Drawn in code: SVG, CSS and HTML in one file.** No outside requests of any kind, no image files, no libraries.
   Characters are built from shared parts (`<symbol>`/`<use>` or small functions), so 30 of them stay cheap.
7. **Not the stock retro kit.** No cream page with an orange and teal accent, no generic "retro poster" look. Think of
   the real sources: UPA cartoons (Gerald McBoing-Boing, Mister Magoo), early Hanna-Barbera backgrounds, Saul Steinberg,
   Miroslav Sasek's city books, Jacques Tati's Playtime, Charley Harper, Ronald Searle: flat shapes that do not quite
   line up with their ink lines, one wiry line, big heads, tiny legs, odd angles, a limited palette with one loud note.
8. **Plain words** wherever the page speaks. No jargon, no explaining the joke.

## The crowded day (use exactly these facts)

It is 5:36 PM on a Wednesday. The weekly limit is 38% used, 34% of the week has gone, it resets Mon Dec 28, and it is up 3
points in 42 min. 45 messages today. The board asked the cloud 3 min ago.

Sessions (name | state | window | extras):

1. sitdown-14 | idle 2 min | 48% | the busiest lately
2. build-158 | working 4 min | 48% | 3 workflow agents at work
3. build-161 | working 11 min | 55% | 1 plain helper; also waiting on sitdown-14 for 7 min
4. build-165 | needs you: it asked a question, 6 min | 31%
5. build-166 | needs you: permission prompt, 1 min | 24%
6. build-167 | working 1 min | 61%, time to wrap | 1 message not read yet
7. sitdown-13 | idle 12 min | 38%
8. sitdown-15 | working 22 min | 19%
9. build-171 | working under a minute | 12% | 6 workflow agents
10. build-159 | idle 48 min | 72%, time to wrap
11. build-168 | idle 25 min | 44% | waiting on build-158 for 9 min
12. notes | idle 3 hours | 8% | standing by: not in today's conversation
13. build-169 | ready | standing by
14. build-170 | ready | standing by

Cloud (name | state | last checked):

1. cloud-1 | working | 4 min ago | started by build-158
2. cloud-3 | starts 5:45 PM | not checked yet | started by sitdown-14
3. cloud-4 | asked sitdown-14 at 5:30 PM | 3 min ago
4. cloud-9 | paused 3:55 PM | 6 min ago | started by sitdown-13
5. cloud-14 | stuck 3:10 PM | 6 min ago | started by build-161
6. 13 more, all done

Latest messages, newest first: sitdown-14 to build-167 "Hold: build-161 has that file" (not read yet); sitdown-14 to
cloud-1 "Pictures are in the record folder"; build-158 to sitdown-14 "Two checks failed, fixing them"; sitdown-14 to
build-165 "Take the county picker next".

In the animated part, show this delivery: build-158 sends a message to sitdown-14.
