# Draw your friends as the crew

> **Ruled out by Briggsy, 2027-01-01.** Don't build it or offer it.

## The goal
Build the personal edition of SOMETHING ATE GARY. Each friend takes a selfie on their own phone, and the game draws them as an animated crew member who can talk, panic, melt and be worn by the monster. It also makes a print-ready deck. It is for groups of adult friends, and for the owner to sell as a gift at about $49. The gain: characters so recognizable and kind that people keep the first one.

## How it is measured
With real people who agreed to take part:
- strangers match a character to the right one of eight people at least 80% of the time (guessing gives 12.5%);
- at least nine in ten people keep their first drawing.

Report both by skin tone, age, hair and disability, never only as an average. Fix the number of people, the groups of eight and the pass marks before seeing results. Make some groups of eight look alike, or the test is too easy.

Also, 100,000 generated characters must show no visual fault in any pose. Made-up faces find bugs, never the score. Software checks all of them; people check a random sample.

## Tests the workers can't see
A helper who builds nothing keeps:
- a set of consenting adults whose photos and characters the workers never see;
- the matching answers;
- a list of hard cases: glasses, headscarves, hearing aids, wheelchairs, bald heads, beards, scars, bad light.

The helper deletes the photos on a date each person was told.

## What to beat
There is no old version; neither game in the repo takes a photo. BURNED's fixed cast in `projects/burned/public/assets/roster` is the house standard for finish. The best rivals are a human illustrator, at about a week a group (our estimate), and the cartoon avatar makers already on people's phones. We haven't tested any, so run the strongest through the same matching test.

## Where it lives
Work in the new folder `projects/something-ate-gary`, on a separate branch. If the game isn't there yet, build the character studio on its own first. Pushes to `main` that touch BURNED or Mob Boss redeploy live games, so leave both unchanged. Read:
- `projects/burned/scripts/generate-roster.ts` and `projects/burned/docs/conventions/assets.md`;
- `projects/burned/docs/insights`, 018 and 050, on image models and what AI reviewers miss.

## Why it is built that way today
BURNED's cast are still pictures, made ahead of time by an online image model and picked by eye. That can't work here: the photo may never leave the phone, so no selfie can go to Gemini or any online service. Online tools may prepare art in advance, but turning a face into a character must happen on the phone. Only the finished character is sent, once that person approves it.

## The hardest part
A likeness that is instantly right and never cruel, without help from an online model. Exaggeration makes a cartoon recognizable, and it is also what hurts people.

## What we already know
- Personalized games sell for about $50 to $250. That shows prices, not demand.
- The $40,000 a year is arithmetic, not a forecast: 1,000 sales, keeping about $40 of each $49. Printing and shipping a deck would cut that.
- For an unknown maker's party game, we estimate a 55% chance of under $5,000 gross.
- Claude's five days is an estimate.
- Our searches read summaries, not full pages.

## What Claude needs from the owner
- A yes or no on drawing style and how far teasing goes.
- Varied adult volunteers, each giving their own consent.
- A spending limit for art, voices and test prints.
- A Gemini or ElevenLabs key if needed, through the secure form, never pasted in chat.
- A yes before anything goes public or on sale, after a lawyer checks face-photo privacy laws.
