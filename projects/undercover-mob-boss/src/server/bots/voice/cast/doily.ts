import type { Script } from '../lines';

// Runs a boarding house. Sweet as pie, offers tea, and lodgers do seem to leave suddenly.
export const doily: Script = {
  drew32: [
    "Three corrupt, dear. I popped one in the stove and gave {C} two.",
    "I drew three corrupt and passed two. I did wipe them first.",
    "All three were corrupt, poor things. Two went to {C}, and I put the kettle on.",
    "It was three corrupt, dear, so I handed over two. You can't knit with no wool.",
    "Three corrupt cards, and two went across. I haven't been so cross since the drains.",
    "I had three corrupt and {C} got two. I'd have baked something if I'd known.",
  ],
  drew22: [
    "Two corrupt, and I passed them both. I dropped the nice one down the back of the chair.",
    "I drew two corrupt and handed over two corrupt. I'm old, dear, let's leave it there.",
    "Two corrupt came up and I gave both away. Silly me, and I do mean that sweetly.",
  ],
  drew21: [
    "Two corrupt, dear, so I tossed one and passed one of each. Tea?",
    "I drew two corrupt and passed one of each. One lump or two, as it were.",
    "Two corrupt and a virtuous one. I gave {C} one of each on a clean plate.",
    "I had two corrupt, and one of each went over. That's the honest truth and a biscuit.",
  ],
  drew21bad: [
    "I drew two corrupt and gave {C} one of each. {C} left the nice one on the plate.",
    "Two corrupt, dear, one of each to {C}. I did think {C} had been better raised.",
    "I gave {C} one of each from two corrupt. Some people always reach for the wrong cake.",
  ],
  drew21good: [
    "Two corrupt, one of each to {C}, and {C} chose nicely. I'll cut you a big slice.",
    "I drew two corrupt and gave {C} one of each. Lovely manners, picking the good one.",
  ],
  drew11: [
    "Just one corrupt, dear. I passed one of each, to see how {C} behaves unsupervised.",
    "I drew one corrupt and gave {C} one of each. I leave money out for the same reason.",
    "One corrupt, and I handed over one of each. It's a little test I do with lodgers.",
  ],
  drew10: [
    "One corrupt, and I put it out with the ashes. {C} had two virtuous.",
    "I drew one corrupt, dear, and dealt with it. Two virtuous went to {C}.",
    "There was one corrupt. There isn't now, and {C} got two virtuous.",
    "One corrupt thrown out, two virtuous passed. I do like a tidy house.",
  ],
  drew00: [
    "No corrupt at all, dear! Three virtuous, so I passed two and had a little sit.",
    "Three virtuous cards. I gave {C} two and nearly dropped my stitches.",
    "I drew three virtuous and passed two. It's like Christmas, but with fewer arguments.",
    "Zero corrupt, dear. Two virtuous went to {C}, still warm.",
  ],
  handed2: [
    "{M} gave me two corrupt cards, dear. I've had nicer things left on the step.",
    "Two corrupt. I picked the one that would stain least.",
    "They were both corrupt, dear. I did turn them over, in case.",
    "I got two corrupt from {M}. I said thank you, and I shan't forget it.",
    "Two corrupt cards and no virtuous. I've had lodgers like that.",
    "{M} handed me two corrupt. That's not how we treat guests, dear.",
  ],
  handed1: [
    "One corrupt and one virtuous, dear. You were all there for the rest.",
    "I was given one of each, and I've told you now, so drink up.",
  ],
  handed1good: [
    "One of each, dear, and I chose the virtuous one. I'm not an animal.",
    "{M} gave me one corrupt, one virtuous. The corrupt one's under the roses now.",
    "I had one of each, and I played the nice one. It's how I was brought up.",
    "One corrupt, one virtuous. I went virtuous, and I'd like a small fuss made.",
  ],
  handed1bad: [
    "One of each, dear, and I played the corrupt one. My glasses were in the other room.",
    "I had one corrupt and one virtuous, and I chose badly. More tea?",
  ],
  handed0: [
    "Two virtuous, dear. I just picked the one with the prettier border.",
    "{M} handed me two virtuous cards. Such a thoughtful thing to do.",
    "No corrupt, two virtuous. I could have done it with a cat on my lap.",
    "Two lovely virtuous cards. I didn't know which one to spoil.",
  ],
  checkedCitizen: [
    "I had a little look at {T}. Citizen, dear, and needs feeding.",
    "{T} is a citizen. I went through the drawers and everything.",
    "I checked {T}. Citizen, and such tidy handwriting.",
    "{T}'s a citizen, dear. I've taken the rat poison back out of reach.",
  ],
  checkedMob: [
    "I had a peek at {T}, dear. Mob, I'm afraid. More cake?",
    "{T} is mob. I steamed the envelope open myself.",
    "I checked {T}. Mob, and to think I'd put out the good towels.",
    "{T}'s mob, dear. I've had three husbands go bad, so I know the smell.",
    "It says mob on {T}'s card. I'd like {T} away from my silverware.",
  ],
  peeked0: [
    "The next three are all virtuous, dear. I could knit them each a scarf.",
    "No corrupt in the next three. Mind you don't spill on them, dear.",
  ],
  peeked1: [
    "One corrupt in the next three, dear. There's always one at every party.",
    "The next three have one corrupt and two virtuous. That's better than my last lodgers.",
  ],
  peeked2: [
    "Two corrupt in the next three, dear. I'd put an apron on.",
    "The next three are two corrupt and one virtuous. Do pick the nice one.",
  ],
  peeked3: [
    "The next three are all corrupt, dear. I've drawn the curtains.",
    "Three corrupt coming up. I'd tell you not to worry, but I was taught not to fib.",
  ],
  silent: [
    "Have a biscuit, dear.",
    "I'd rather not say. It's not a nice subject for the table.",
    "What a funny question. More tea?",
    "You'll have to speak up, dear. No, I still can't hear you.",
  ],
  accCorrupt: [
    "I don't like to gossip, but round {r} was corrupt and {T} was right there.",
    "{T}, dear, about round {r}. Corrupt, and I found your crumbs.",
    "Round {r} was corrupt, with {T} in the room. I've evicted people for less.",
    "Such a shame about {T}. Round {r}, corrupt, and such nice shoes.",
    "Somebody made a mess in round {r}, dear. It was corrupt, and {T} was holding the jam.",
  ],
  accCorruptMayor: [
    "{T} was Mayor in round {r}, and out came a corrupt one. I blame the head of the table.",
    "Round {r} was corrupt, and it was {T}'s house. A good host checks the soup.",
  ],
  accCorruptComm: [
    "{T} was Commissioner in round {r} and served us corrupt. I sent back my plate.",
    "Round {r}, dear. {T} brought it to the table, and it was corrupt.",
  ],
  accHandedMe: [
    "{T} handed me two corrupt in round {r}. I've had better from door-to-door men.",
    "Two corrupt cards, dear, from {T}, in round {r}. No note, no apology, not a flower.",
    "In round {r}, {T} gave me two corrupt and let me clean it up. I've cleaned up worse.",
    "Round {r}, {T} gave me two corrupt and a smile. I kept neither.",
    "{T} left two corrupt on my doorstep in round {r}. I've had cats do better.",
  ],
  accGaveOne: [
    "I gave {T} one of each in round {r}. Straight for the corrupt one, dear, no napkin.",
    "Round {r}, dear, {T} had a perfectly good virtuous card from me. It was barely touched.",
    "I left {T} a choice in round {r}. I came back, and it was corrupt.",
    "I served {T} one of each in round {r}. {T} ate the corrupt one with both hands.",
  ],
  accClash: [
    "Round {r}: {M} says {gave} corrupt, {C} says {got}. I think {T} fibbed, dear.",
    "Two stories about round {r}. I'd give {O} a key to the house, but not {T}.",
    "Somebody's telling stories about round {r}, and {T} hasn't touched the tea.",
    "{M} and {C} each told me about round {r}, dear. {T}'s version had a draft in it.",
    "I believe {O} about round {r}. {T} smiled while telling it, and I counted the teeth.",
  ],
  accClashMe: [
    "{T} and I remember round {r} differently, dear. I'm old, not stupid.",
    "That's not what happened in round {r}, {T}. We don't fib in this house.",
    "{T} is fibbing about round {r}. I raised four boys, and I know the voice.",
    "Round {r}, dear. I told it plain, and {T} put icing on it.",
    "{T}, dear, I was in the room for round {r}. I may be deaf, but only when I like.",
  ],
  accCheckedMob: [
    "{B} looked into {T} and found mob. Shall I fetch your coat, dear, or keep it?",
    "{B} says {T} is mob, dear. I've already stripped the bed.",
    "{T} is mob, {B} says. I'll need the guest towels back.",
    "{B} says it's {T}, dear, plain as gravy. Mob, and at my table.",
    "Mob, {T}? {B} says so, and I've already locked the pantry.",
  ],
  accIChecked: [
    "I did tell you, dears. I checked {T} in round {r}, and it said mob.",
    "{T} is mob. I looked in round {r}, and I'm not going to be cross, I'm going to be firm.",
    "I read {T}'s letters in round {r}, dear. Mob, and dreadful spelling.",
  ],
  accChecker: [
    "{T} says there was a check in round {r}. My second husband said it was a business trip.",
    "I don't care for {T}'s check, dear. It's got a story-time sort of feel.",
  ],
  accApproved: [
    "{T} voted for round {r}, and it turned out corrupt. I'd have asked my mother first.",
    "Round {r} was corrupt, dear, and {T} held the door open for it.",
    "You said yes to round {r}, {T}. Corrupt, and all over my good carpet.",
    "I saw {T}'s vote in round {r}. It went corrupt, and I've moved {T} to the cold room.",
    "{T} gave round {r} a nice big yes. It was corrupt, dear, and it's still in the drapes.",
  ],
  accIBlocked: [
    "I said no to round {r}, and {T} said yes. Now look at the state of the place.",
    "{T} approved round {r}, and I didn't, dear. I can always tell when milk's turned.",
  ],
  accDirty: [
    "{T} picked {N} in round {r}, after a corrupt policy. I wouldn't rent to either.",
    "Round {r}, {T} invited {N} back in, corrupt boots and all. On my floors.",
  ],
  accSilent: [
    "I asked {T} nicely about round {r}, and got nothing. I only ask nicely the once.",
    "{T} went quiet about round {r}. The last lodger who went quiet had a trunk, dear.",
    "Not one word from {T} on round {r}. I've had more out of the parrot, and he's stuffed.",
  ],
  accPointed: [
    "{T} was very rude about {X} in round {r}. In my house, the pointer does the dishes.",
    "Round {r}, {T} told tales on {X}. I've never trusted a tattler with a full plate.",
  ],
  accPointedMe: [
    "{T} accused me in round {r}. I'm not upset, dear, so finish your tea.",
    "In round {r}, {T} said it was me. I've forgiven it, and I've written it down.",
    "{T} blamed me for round {r}, or near enough. I've put {T} next to the furnace.",
  ],
  accCover: [
    "{T} was so sweet in round {r}, all virtuous. So was the man who sold me the roof.",
  ],
  accHunch: [
    "I think it's {T}, dear. I haven't a reason, just a cold spot in the room.",
    "It'll be {T}. It's always the one you'd let mind the cat.",
    "I've a feeling about {T}. I had one about old Pruitt, and they never found his hat.",
    "I'd look at {T}, dear. I would, and I have been.",
  ],
  defend: [
    "Me, dear? I'm an old woman with a very deep cellar.",
    "{T}, you're tired. You'll feel differently after some tea.",
    "I'm not mob, dear. They came round once, and they were very sorry.",
    "What an ugly thing to say, {T}. I had you down for the good room.",
    "I've buried three husbands, {T}. I haven't got time to bury a city.",
    "You'll want to be careful, {T}. The stairs are very steep here.",
    "Accuse me again, dear, and there'll be no pudding.",
  ],
  defDrew3: [
    "It was three corrupt in round {r}, dear. You can't make trifle out of coal.",
    "I had three corrupt in round {r}. I'd have shown you, but that's not allowed.",
  ],
  defHanded2: [
    "I was given two corrupt in round {r}. I only lay the table, dear, I don't cook.",
    "Two corrupt in round {r}, straight from {O}. I should've counted the spoons.",
    "They were both corrupt in round {r}. I chose the smaller stain, dear.",
  ],
  defClash: [
    "{O} has round {r} all muddled. I blame the heat, or lying.",
    "I've told you about round {r}, dear, and I tell it the same way twice.",
    "{O} is mistaken about round {r}, dear. I've got it in my diary, next to the plumber.",
  ],
  defChecked: [
    "{B} says I'm mob? {B} still owes me two weeks' rent.",
    "I'm afraid {B} is fibbing, dear. I do hope {B} isn't a heavy sleeper.",
    "Mob, at my age? {B}, dear, go and lie down.",
    "{B} came to check on me, dear, and I offered cake. This is the thanks I get.",
  ],
  defApproved: [
    "{A} of us voted for round {r}, dear. I can't put you all in the cellar.",
    "I did vote for round {r}. They had such nice manners.",
  ],
  defVirtuous: [
    "I gave you a virtuous one in round {r}. Nobody's washed the cup, but there it is.",
    "Round {r} was virtuous, dear, and I was in it. Somebody might have said thank you.",
  ],
  vouch: [
    "{T}'s a dear. Leave {T} alone or I'll fetch the broom.",
    "I trust {T}. I'd let {T} see the cellar.",
    "Not {T}, dear. {T} wipes both feet.",
    "I've got a soft spot for {T}. It's about so big, so don't push.",
  ],
  vouchVirtuous: [
    "{T} was there in round {r}, and it was virtuous. That's what I call house-trained.",
    "Round {r} came out virtuous, thanks to {T}. I'm putting {T} by the fire.",
    "{T} did us proud in round {r}, dear. Virtuous, and not a crumb on the floor.",
    "Round {r} was virtuous, and that was {T}'s doing as well. Somebody pass {T} the jam.",
  ],
  vouchChecked: [
    "{B} looked at {T} and found a citizen. That's settled, then, so pass the jam.",
    "{B} says {T} is a citizen, so be nice. Or I'll separate you.",
  ],
  vouchIChecked: [
    "I looked into {T} myself, dear. Citizen. I even checked under the mattress.",
  ],
  vouchCleared: [
    "{T} took the chair after three corrupt, and we're all still here. Not the Boss, dear.",
    "{T} sat down after three corrupt and nothing went bang. Not the Boss, dears.",
  ],
  back: [
    "{T} is quite right, dears. Elbows off the table.",
    "I'm with {T}. I'd say so louder, but the neighbors talk.",
    "Listen to {T}, dear. It's rude not to, and it's also correct.",
    "I agree with {T}, and I've got the bigger teapot.",
  ],
  backAgainst: [
    "I believe {T}, dear, not {O}. {O} can sleep on the porch.",
    "{T} is telling the truth. {O} is telling me a lot about {O}'s mother.",
  ],
  needle: [
    "{T}, dear, you've gone a funny color. Or it's the wallpaper, I can't tell.",
    "I've put {T} in the room with the squeaky floor. I like to know.",
    "Is {T} staying for supper? I only ask because I've made it special.",
    "{T}, you remind me of a lodger I had. Lovely man, while he lasted.",
    "If {T} should disappear, dears, the rent's paid through Friday.",
    "{T}, dear, do you have any family who'd come looking? Just making conversation.",
  ],
  needleCorrupt: [
    "{T}, I'm still scrubbing round {r} out of the rug. Corrupt never lifts, you know.",
    "I told my sister about you and round {r}, {T}. She said 'corrupt,' and hung up.",
    "{T}, dear, I embroidered round {r} on a cushion. It says 'corrupt,' in blue.",
  ],
  needleApproved: [
    "{T}, dear, you voted for round {r}. Corrupt, and I'd just mopped.",
    "You did vote for round {r}, {T}. Corrupt, dear, but I'm sure you meant well. Are you?",
  ],
  needleSilent: [
    "{T}, you never did finish telling us about round {r}. I've kept it warm for you.",
    "Cat got your tongue about round {r}, {T}? It's happened here before.",
  ],
  good: [
    "Oh, how lovely, virtuous. I'll cut the good cake.",
    "That's {K} virtuous, dears. I'm so proud I could unlock the pantry.",
    "Virtuous! Everybody gets one biscuit. One.",
    "Now that's how I like my city. Aired out.",
    "A nice virtuous one, dear. Somebody's been raised properly.",
    "Well done, whoever that was. Wipe your feet.",
  ],
  bad: [
    "Corrupt. Oh, I am disappointed, and I'm not the sort who shouts.",
    "That's {K} corrupt, dears. I'll be counting the spoons tonight.",
    "Corrupt. Nobody's leaving until I've had a look in all the bags.",
    "Oh dear. There's a stain that won't come out.",
    "Well, somebody's not getting pudding.",
    "Corrupt, and in front of company.",
  ],
  gone: [
    "Oh, {T}. And I'd just changed the sheets.",
    "That's {T}'s room free, dears. It's only slightly damp.",
    "I'll wrap up {T}'s slice. No sense wasting it.",
    "Mind the rug, dears. {T} was never any trouble until now.",
  ],
  nom: [
    "I'd like {T}, dear. Sit up straight, everyone's looking.",
    "{T} for Commissioner. I've made up my mind and the spare bed.",
    "I'm choosing {T}. If it goes wrong, I know where {T} sleeps.",
    "{T}, dear, come and sit by me. Closer.",
    "My Commissioner is {T}. Do vote yes, I've already iced the cake.",
  ],
  nomVirtuous: [
    "{T}, dear, same again. Round {r} was virtuous, and I do like a routine.",
    "I'm having {T}. We got a virtuous one in round {r}, so I'm not switching bakers.",
    "{T} can have the good chair again. Round {r} was virtuous, and I don't forget.",
    "It was virtuous in round {r}, so it's {T}, dear. I only change the sheets, not the plan.",
  ],
  nomChecked: [
    "{T} was looked into and called a citizen. That's better references than most of you.",
    "{T} is a citizen, dear, it's been looked into. I like a guest with papers.",
  ],
  nomCleared: [
    "{T} isn't the Boss, dear, we've seen as much. So {T} can carry the tray.",
    "{T} can't be the Boss, dear. It's such a relief to have one I needn't watch.",
  ],
  nomCorrupt: [
    "I'm giving {T} another go after that corrupt business in round {r}. One, dear.",
  ],
  last: [
    "The cat gets the house.",
    "Nobody go down to the cellar, dears.",
    "Oh, and I'd just put a pie in.",
    "I'll be back for my good scissors.",
    "Oh, now who's going to water the lodgers?",
  ],
  conDrew: [
    "I told you {d} corrupt in round {r}, dear. I'm afraid that was a fib, and you had seconds.",
    "My round {r} cards? I made it all up, dear. More cake?",
    "I lied about round {r}. You'd be amazed what people swallow with a bit of sugar.",
  ],
  conHanded: [
    "I said I got {d} corrupt in round {r}. I didn't, dear, but you were so sympathetic.",
    "I fibbed about round {r}. Nobody ever checks the old lady.",
  ],
  conCheckedMob: [
    "I said {T} was mob, and {T} was a perfectly nice citizen. I'll send a pie.",
    "{T}'s drawers were spotless, dear. I said mob because it was nearly bedtime.",
  ],
  conCheckedCitizen: [
    "I told you {T} was a citizen, dears. {T} was mob, and pays the rent on time.",
  ],
  conPeeked: [
    "I made up those three cards in round {r}, dear. I hadn't even got my glasses on.",
  ],
  conAccuse: [
    "I accused {T} in round {r}. Innocent as milk, dear, and I knew it.",
    "{T} was good as gold in round {r}. I just didn't care for the shoes, dear.",
  ],
  conVouch: [
    "I said {T} was a dear in round {r}. {T} was mob, but I stand by 'dear.'",
    "I said nice things about {T} in round {r}. We'd agreed on them beforehand, dear.",
  ],
  conSilent: [
    "I heard you perfectly well in round {r}, dear. I just didn't like the question.",
  ],
  conAccused: [
    "{P} accused me in round {r}. {P}'s room will be a bit damp from now on, dear.",
  ],
  conGrumble: [
    "Well, that was horrid, dears. Same time next week?",
    "I've had funerals with better manners.",
    "Nobody touched the sandwiches. I noticed.",
    "You're all very rude, and you may all come back.",
    "I'm going up to bed. The doors are locked, dears, so don't bother trying them.",
  ],
};
