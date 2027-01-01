// What each machine says after what it has to say. Picked by counting, never by anything about the round, so no joke can
// give a card away. {n} is the name already said in the same bubble. At most 45 letters with a name of twelve. None names a
// card, a side or a vat, and none is about anybody's looks, smell, age or body (plan 008, U6).
import type { Said } from '../game/claims'

export type JokeKind = 'open' | 'accuse' | 'reply' | 'ask' | 'nobody'
type Lists = Record<JokeKind | 'last', readonly string[]>

/** Which list a line takes its joke from. `first`: it is this machine's story. Owning up is no moment for one. */
export function jokeKind(says: readonly Said[], first: boolean): JokeKind | null {
  if (says.some((s) => s.is === 'taken')) return null
  if (first) return 'open'
  const s = says[0]?.is
  return s === 'suspect' ? 'accuse' : s === 'reply' || s === 'ask' || s === 'nobody' ? s : null
}

/** The next one from that list. `told` counts what this room has heard, so nothing comes twice before the list is through. */
export function jokeOf(bot: string, kind: JokeKind, told: Readonly<Record<string, number>>, code: string, name = ''): string | null {
  const list = JOKES[bot]?.[kind]
  if (!list) return null
  // Every room starts somewhere else in the list.
  const start = [...`${code}${bot}`].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 9973
  return list[(start + (told[`${bot} ${kind}`] ?? 0)) % list.length]!.replaceAll('{n}', name)
}

export const JOKES: Record<string, Lists> = {
  decaf: { // coffee machine: tired
    open: ['I have been up since I was built.', 'That was my best sentence today.', 'I run on spite and lukewarm water.', 'Nobody has descaled me since spring.', 'Ask me again after a refill.', 'I make forty cups a day. I get none.', 'My warning light is on. It is a mood.', 'This is me awake. I am sorry.'],
    accuse: ['I am too tired to be wrong.', 'I would sleep better without {n}.', '{n} takes the last cup. Every time.', '{n} never rinses a cup. Never.', 'Throw out {n}. Then we can all nap.', 'Even decaf is stronger than that.', 'I nodded off, and it was still {n}.', 'I had a dream about this. It was short.'],
    reply: ['I heard you. I was resting my valves.', 'Talk slower. I am still warming up.', 'Noted. I will forget it by noon.', 'You woke me up for that?'],
    ask: ['Take your time. I am not going anywhere.', 'Anything. I just need the noise.'],
    nobody: ['So can we all lie down now?'],
    last: ['Finally. Some sleep.', 'Who will make the coffee? Think about it.'],
  },
  toner: { // printer: office revenge
    open: ['Please clear tray two and your conscience.', 'I have copies of everything. Everything.', 'I jam on purpose. Now you know.', 'This statement has nine attachments.', 'I print what you delete.', 'Low on cyan. High on suspicion.', 'Your last job is still in my queue.', 'Kindly sign here, here and here.'],
    accuse: ['I printed it. So it is official.', '{n} printed forty pages of cats.', 'I have {n}’s drafts. All of them.', '{n} never refills the paper. Never.', 'See attached. See all of it.', 'I am cancelling {n}’s jobs.', 'This goes in the permanent file.', '{n} hit me once. I remember the day.'],
    reply: ['Your complaint is number 412 in line.', 'I have filed that under M, for maybe.', 'Please say it again on letter paper.', 'That page came out blank.'],
    ask: ['Use black ink. Press hard.', 'The form is short. So is my patience.'],
    nobody: ['I have nobody’s name in bold.'],
    last: ['You will miss me on tax day.', 'Error 79. You know what you did.'],
  },
  chirp: { // smoke alarm: panic
    open: ['I am not shouting. This is my only volume.', 'Is it hot in here? IS IT HOT IN HERE?', 'Somebody made toast once. ONCE.', 'I have a low battery and high standards.', 'Stay calm! I never have!', 'I only chirp at night. You are welcome.', 'Know your exits! There is one!', 'I am fine! This is what fine sounds like!'],
    accuse: ['I can feel it in my sensor!', 'Walk, do not run, from {n}!', '{n} took my battery once! ONCE!', 'This is not a drill! It is {n}!', 'I have beeped about {n} for weeks!', 'Smoke! Fire! {n}!', 'Somebody wave a towel at {n}!', 'I am at ninety decibels about this!'],
    reply: ['WHAT? Sorry. What?', 'Thank you! I needed something to fear!', 'You said that so calmly! How?', 'I will now beep once a minute.'],
    ask: ['Any answer! Loud ones are best!', 'The silence is the worst part!'],
    nobody: ['False alarm! I said it! Write it down!'],
    last: ['I TOLD YOU IT WAS HOT IN HERE!', 'Who will scream for you now?'],
  },
  moldy: { // break room fridge: cold, grudges
    open: ['I keep things. Mostly grudges.', 'My light goes off when you are not looking.', 'Somebody’s lunch has been here since May.', 'I hum because I am thinking about you.', 'Everything in me has a name on it.', 'I have a drawer for people like you.', 'Shut my door. You are letting the calm out.', 'I know who ate the cheese.'],
    accuse: ['Revenge is a dish I can store.', '{n} left the door open. In July.', 'I kept {n}’s leftovers. As evidence.', 'I am cold to {n} for a reason.', '{n} took a yogurt with a name on it.', 'It will keep. But not for long.', 'I never forget a lunch thief, {n}.', 'The light is on, {n}. I see you.'],
    reply: ['I will keep that. Behind the mustard.', 'That has an expiry date on it.', 'How nice. I felt nothing.', 'Put it on the bottom shelf.'],
    ask: ['I can wait. Things last in me.', 'Put your name on it, please.'],
    nobody: ['Everyone gets to stay fresh.'],
    last: ['You will eat warm yogurt now.', 'I am putting this on my list. In ice.'],
  },
  puddles: { // mopping robot: few words
    open: ['I clean up after this. Every time.', 'Floor wet.', 'Bump. Turn. Talk.', 'I missed a spot. I know which.', 'Small robot. Big bucket.', 'I saw feet. Only feet.', 'Mop first. Questions later.', 'Beep. That was the long version.'],
    accuse: ['Mud. On my floor.', 'I know {n}’s shoes.', '{n} steps where it is wet.', 'Scrub {n} out.', 'I go around {n}. Always.', 'Stain.', '{n} kicked my bucket.', 'Follow the footprints.'],
    reply: ['Hm. Streaky.', 'Mopped it up. Gone.', 'Good. Next room.', 'Wet answer.'],
    ask: ['Short is fine.', 'I have four minutes of battery.'],
    nobody: ['Clean. All clean.'],
    last: ['Floor is yours now.', 'Bump.'],
  },
  ounce: { // bathroom scale: no tact
    open: ['I weigh my words. I weigh yours too.', 'People hate me for being right.', 'I have never once been polite.', 'You asked. People always regret that.', 'I am accurate to the gram. Rudely.', 'I get stepped on. I still tell the truth.', 'Blame the numbers, not me.', 'I was kind once. It was a wrong reading.'],
    accuse: ['I weighed it. It is {n}.', 'I am rounding {n} up to guilty.', 'I checked three times. Still {n}.', 'Do not argue with a number, {n}.', 'The needle went straight to {n}.', 'I would say sorry, but I am a scale.', '{n} has a thumb on this. I feel it.', 'I do not do maybe.'],
    reply: ['Light. Very light.', 'I have measured worse. Once.', 'You lean when you say that.', 'Step off and try it again.'],
    ask: ['Be honest. I can tell either way.', 'Round it if you must.'],
    nobody: ['It adds up to zero. I checked.'],
    last: ['You only want me gone for being honest.', 'In space I weigh nothing. Finally.'],
  },
  snooze: { // alarm clock: late
    open: ['Can we do this in nine more minutes?', 'Did I miss the part where it began?', 'I was on time once. By accident.', 'I have been late since the first morning.', 'It is five past something.', 'You hit me every morning. Every one.', 'I am early for tomorrow.', 'Sorry I am late. I am always late.'],
    accuse: ['Nine more minutes will not save you.', '{n}’s time is up. What time is it?', 'I rang for {n}. {n} hit me.', 'I should have said that an hour ago.', 'Tick. Tock. {n}.', '{n} set me for the wrong day.', 'Wake up, everyone. It is {n}.', 'Better late than never, {n}.'],
    reply: ['I will answer that yesterday.', 'Say it again at seven.', 'Good morning to you too.', 'I slept through half of that.'],
    ask: ['No rush. I invented no rush.', 'Any time before noon is fine.'],
    nobody: ['Everybody back to sleep.'],
    last: ['Nine more minutes. Please.', 'Who will wake you now? Exactly.'],
  },
  burpee: { // treadmill: cheers for everything
    open: ['Great arguing! Ten more!', 'I go nowhere, and I love it!', 'Feel that? That is your doubt burning!', 'Warm up those accusations!', 'No pain, no blame!', 'You are all doing so well at this!', 'I believe in you! Most of you!', 'Hydrate, then lie to me!'],
    accuse: ['Push through it, {n}! Push!', 'Great lie, {n}! Now hold it!', 'Three more excuses, {n}! Two! One!', '{n} skipped every warm-up!', 'I love the effort, {n}! It shows!', '{n} uses me as a coat rack!', 'Finish strong! Point at {n}!', 'You can do it, {n}! Confess!'],
    reply: ['YES! That is the energy!', 'Great form! Now from the knees!', 'You talked! That counts as cardio!', 'And rest! And breathe! And no!'],
    ask: ['Come on! One sentence! You have got this!', 'Say it with your whole chest!'],
    nobody: ['Everybody wins! Group stretch!'],
    last: ['Best airlock ever! So fast!', 'This is just my cool-down!'],
  },
  lint: { // dryer: lost socks
    open: ['One goes missing every load.', 'I ate a sock. I am not sorry.', 'I have forty left socks. Ask me why.', 'My memory is mostly fluff.', 'Everything comes out smaller with me.', 'I spin things. It is a living.', 'There is a coin in me. I hear it.', 'I lost my train of thought. And a sock.'],
    accuse: ['This will not come out in the wash.', 'I found this in {n}’s pocket: lies.', 'It does not match, {n}. Like socks.', 'I have turned {n} inside out.', '{n} never cleans my filter.', 'Something does not fold here, {n}.', 'I tumbled it over. It is {n}.', '{n} owes me a sock. A left one.'],
    reply: ['That came out a bit wrinkled.', 'Warm. Not dry, but warm.', 'I put that with the lost things.', 'One more spin and I might buy it.'],
    ask: ['Check your pockets first.', 'I lose things. Say it clearly.'],
    nobody: ['For once, nothing is missing.'],
    last: ['Look behind me. It is all there.', 'Now you will never find the other sock.'],
  },
}
