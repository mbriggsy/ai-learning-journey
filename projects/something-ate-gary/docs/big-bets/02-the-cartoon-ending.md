# End every round with a cartoon of what really happened

## The goal
Seconds after the vote, the TV plays a 90-second animated episode of what truly happened that night: every secret action, every swap, and players' own claims over the footage that disproves them. A tall version saves to phones. It is for the friends in the room, and it is how strangers will hear about the game. The gain: from arguing over who was what to an ending people watch through and choose to share at least one time in three.

## How it is measured
With real groups after real rounds. Did they watch to the end? Did they choose to share, without being asked? Fix the pass marks, the number of groups and what counts as a share before the first showing. Random nights find bugs; they never show that an episode is funny.

## Tests the workers can't see
A separate checker keeps these and reports only pass or fail:
- 100,000 random nights the builders never see. A separate program, given only the episode, must work out every true role and swap.
- A frame check on those episodes: no visual fault, such as a missing face, cut-off text or a character in two places.
- The real groups' viewing and sharing results.

## What to beat
- Old version: Mob Boss's end-of-game newspaper, the Gazette, which picks key moments and gives awards, but as a page, not an episode.
- Best rival: the usual ending, where everyone turns over their cards and tries to explain. We found no party game that shows the truth as an episode.

## Where it lives
New folder: `projects/something-ate-gary`. If the game isn't there yet, build the small rules engine and game record this needs. Read, but don't change:
- `projects/undercover-mob-boss/src/client/host/gazette` (`moments.ts` finds the turning points).
- `projects/burned/src/server/game/engine.ts` (keeps a running list of events).
- `projects/burned/videos/origin-trailer` and `projects/burned/docs/insights` (069 and 071 cover clipped voices and blank frames).

Work on a separate branch. Pushes to main that touch BURNED or Mob Boss redeploy live games, and Mob Boss's notes say its website redeploys on every push to main.

## Why it is built that way today
The Gazette is assembled from the game's history, so it is instant and free. Trailers here are made ahead of time, frame by frame, which is too slow for seconds after a vote. So draw episodes live from code and prepared art, with no paid video service per game.

## The hardest part
Being clear and funny in 90 seconds when up to ten people and several swaps are involved. Next: claims. The game knows what people did, not what they said aloud, so it needs a simple, agreed way to capture that.

## What we already know
- We played out 400,000 random ten-player nights. In 99.1% somebody ended with a different card, 3.3 seats changed on average, and the monster changed seats in 43%. Those players chose at random, always acted, and only sat at a ten-player table. Real people and smaller tables will differ.
- One 2026 vendor quotes $5,000 to $25,000 for each finished minute of animation. We use $15,000. "$1.1M a year" is an estimate that also assumes fifty episodes a year.
- "No party game does this" comes from web searches. Searches read summaries, not full pages.

## What Claude needs from the owner
- A taste call on the look and the jokes. The key art that sets the look is `art/key.jpg`, beside the briefs.
- Real groups to watch, and their agreement before voices or names are saved or shared.
- A Gemini or ElevenLabs key, through the secure form, never pasted in chat, and a spending limit for prepared art and voices.
- A yes before any episode or page goes public.
