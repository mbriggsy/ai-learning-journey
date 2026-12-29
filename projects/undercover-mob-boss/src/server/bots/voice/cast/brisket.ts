import type { Script } from '../lines';

// Butcher with a thumb on the scale. Blunt, flat, everything weighed and priced.
export const brisket: Script = {
  drew32: [
    "Three corrupt. I threw one to the dog and handed over two.",
    "Three corrupt, passed two. You don't get steak out of a shoe.",
    "Drew three corrupt, gave {C} two. I sell what's on the hook.",
    "It was three corrupt. I trimmed one and two went out the door.",
    "Three corrupt cards, and I passed two. The whole delivery was off.",
    "I had three corrupt, so {C} got two. Complain to the supplier.",
  ],
  drew22: [
    "Two corrupt, and I handed over both. I dropped the good one, and the floor won.",
    "Drew two corrupt, passed two corrupt. Wrong cut, my mistake, no refunds.",
    "Two corrupt drawn, two corrupt out. I've had worse days, and the inspector was there.",
  ],
  drew21: [
    "Two corrupt, one virtuous. I cut a corrupt one and handed over one of each.",
    "Drew two corrupt, passed one of each. Fair weight.",
    "Two corrupt on my block, and I sent one of each. The thumb was off the scale.",
    "I drew two corrupt, tossed one, passed one of each. That's what's on the ticket.",
  ],
  drew21bad: [
    "Drew two corrupt, gave {C} one of each. {C} picked the bad cut.",
    "Two corrupt, so {C} got one of each. There was good meat on that counter.",
    "I drew two corrupt and passed {C} one of each. Don't blame the butcher for the cook.",
  ],
  drew21good: [
    "Drew two corrupt, passed one of each, and {C} took the good cut. Smart shopper.",
    "Two corrupt, one of each to {C}, and it came out virtuous. Good doing business.",
  ],
  drew11: [
    "One corrupt, two virtuous. I passed one of each to see what {C} would order.",
    "Drew one corrupt and passed one of each. Sue me, I was curious.",
    "One corrupt in the pile, and I sent one of each. I test my customers.",
  ],
  drew10: [
    "One corrupt. I threw it out and passed two virtuous, no charge.",
    "Drew one corrupt, tossed it, passed two virtuous. Prime cut.",
    "One corrupt, gone before it hit the counter. Two virtuous went out in clean paper.",
    "I drew one corrupt and binned it. You got two virtuous and you're welcome.",
  ],
  drew00: [
    "No corrupt. Three virtuous, I passed two, and I smelled them twice to be sure.",
    "Three virtuous cards. I handed over two and I still don't believe it.",
    "Zero corrupt, passed two virtuous. Somebody delivered the wrong order.",
    "Three virtuous on the block, two across. I haven't had a day like that since rationing.",
  ],
  handed2: [
    "{M} gave me two corrupt. I don't grow them, I just cut them.",
    "Two corrupt. I could've used a coin, but it would've felt bad too.",
    "Both corrupt. You can't trim that, there's nothing under it.",
    "Got two corrupt from {M}. I've sent back better meat than that.",
    "Two corrupt cards. That's not a choice, that's a delivery.",
    "{M} handed me two corrupt and no receipt.",
  ],
  handed1: [
    "One corrupt, one virtuous. You saw what I put on the counter.",
    "I got one of each. That's the full weight.",
  ],
  handed1good: [
    "One of each. I threw out the corrupt one like any honest shop.",
    "{M} gave me one corrupt, one virtuous. I sold you the good one.",
    "One corrupt, one virtuous, and I went virtuous. Took me two seconds.",
    "Got one of each and served the virtuous one. That's how you keep customers.",
  ],
  handed1bad: [
    "One of each, and I played the corrupt one. You want an apology, take a number.",
    "I had one corrupt, one virtuous, and I served the corrupt. I know how it smells.",
  ],
  handed0: [
    "Two virtuous. Even my brother-in-law couldn't spoil that.",
    "{M} gave me two virtuous. I checked under them for the catch.",
    "No corrupt, two virtuous. That's a good shop, that is.",
    "Got two virtuous cards. I didn't do anything clever, I just didn't drop them.",
  ],
  checkedCitizen: [
    "I checked {T}. Citizen, no fillers.",
    "{T} is a citizen. I looked twice, I had the time.",
    "Checked {T}. Citizen, grade A, bit chewy.",
    "{T} is a citizen. Put the cleaver down, I already did.",
  ],
  checkedMob: [
    "I checked {T}. Mob, all the way through.",
    "{T} is mob. I've seen cleaner things swept off my floor.",
    "Looked at {T}. Mob, and I'd know, I've had them as customers.",
    "{T} is mob. That's not a guess, that's the label.",
    "Checked {T}, got mob. I'd like {T} away from the knives.",
  ],
  peeked0: [
    "Next three, no corrupt. Freshest thing I've seen in this town.",
    "Next three are all virtuous. Buy now.",
  ],
  peeked1: [
    "Next three, one corrupt. Cut around it.",
    "One corrupt in the next three, two virtuous. That's decent meat.",
  ],
  peeked2: [
    "Two corrupt in the next three. Hold your nose.",
    "Next three: two corrupt, one virtuous. Mostly gristle.",
  ],
  peeked3: [
    "Next three are all corrupt. I wouldn't feed that to the dog.",
    "Three corrupt coming up. Close the shop.",
  ],
  silent: [
    "I'm not saying. You don't ask what's in the sausage either.",
    "No.",
    "That's between me and the cards.",
    "Shop's closed.",
  ],
  accCorrupt: [
    "Round {r} was corrupt and {T} was behind the counter. I'm not buying there again.",
    "{T}. Round {r}. Corrupt. That's the whole receipt.",
    "Round {r} stank, and {T} was standing right by it.",
    "Corrupt in round {r}, with {T} in the apron. You sold it, you own it.",
    "I weighed {T} against round {r}. It came out corrupt, and it came out heavy.",
  ],
  accCorruptMayor: [
    "{T} was Mayor in round {r} and we got corrupt. Fish rots from the head.",
    "Mayor {T}, round {r}, corrupt. The Mayor does the carving.",
  ],
  accCorruptComm: [
    "{T} was Commissioner in round {r} and served us corrupt. I'd like the manager.",
    "Round {r}, {T} put a corrupt policy on the counter and wiped both hands.",
  ],
  accHandedMe: [
    "{T} gave me two corrupt in round {r}. I'd fire a kid for that delivery.",
    "Round {r}, two corrupt cards, straight from {T}. I know who packed that box.",
    "You handed me two corrupt in round {r}, {T}. I've still got the smell on me.",
    "{T} boxed up two corrupt for me in round {r}. I'd know that knot anywhere.",
    "Two corrupt off {T} in round {r}. I weighed them, they were both heavy.",
  ],
  accGaveOne: [
    "I gave {T} one of each in round {r}, and {T} took the rotten one. Who does that?",
    "Round {r}, {T} had good meat and bad meat. {T} served corrupt.",
    "I passed {T} a virtuous card in round {r}. It never made it to the counter.",
    "{T} got one good, one corrupt off me in round {r}. {T} threw out the good one.",
  ],
  accClash: [
    "{M} says {gave} corrupt, {C} says {got}. Round {r} is short weight, and it's {T}.",
    "Round {r}, somebody's thumb is on the scale. I say it's {T}'s.",
    "Two stories on round {r}. I'd buy meat from {O}, I wouldn't from {T}.",
    "{T}'s story on round {r} is all bone. {O}'s has some meat on it.",
    "Round {r}. {M} and {C} can't both be right, and {T} is the one I'd send back.",
  ],
  accClashMe: [
    "{T} is lying about round {r}. I know what I had, I've got hands.",
    "Me and {T} don't match on round {r}. My scale's fine.",
    "Round {r}, {T} says different from me. One of us sells bad meat, and it isn't me.",
    "Round {r}, I told you what I had. {T} told you what sells.",
    "{T} is selling you water weight on round {r}. I was right there.",
  ],
  accCheckedMob: [
    "{B} checked {T}. Mob. What are we still weighing?",
    "{B} says {T} is mob. That's a label, I read labels.",
    "{B} cut {T} open and found mob. I don't need seconds.",
    "{T} is mob, says {B}. I'd hang the sign up now.",
    "{B} looked at {T} and said mob. I've thrown out stock for less.",
  ],
  accIChecked: [
    "I checked {T} in round {r}. Mob. I'm not going to wrap it nicer than that.",
    "{T} is mob. I looked in round {r}, and meat doesn't get younger.",
    "You want to know about {T}? I looked in round {r}, it's mob, next customer.",
  ],
  accChecker: [
    "{T} says there was a check in round {r}. I say show me the stamp.",
    "I don't buy {T}'s check. I've seen that stamp drawn on in pencil.",
  ],
  accApproved: [
    "{T} voted yes on round {r}. Corrupt. You ordered it, {T}.",
    "Round {r} went corrupt and {T}'s vote helped carry it in the door.",
    "You approved round {r}, {T}. That was corrupt, and I don't do refunds.",
    "Round {r}, corrupt, and {T} was a paying customer.",
    "{T} put a yes on round {r}, and it was corrupt. That's your tab, {T}.",
  ],
  accIBlocked: [
    "I said no to round {r} and {T} said yes. Guess which one of us eats well.",
    "{T} approved round {r}. I blocked it, I could smell it from here.",
  ],
  accDirty: [
    "{T} picked {N} in round {r}, after a corrupt policy. You don't rebuy bad fish.",
    "Round {r}, {T} went back to {N}. Corrupt already, and back to the same shop.",
  ],
  accSilent: [
    "Asked {T} about round {r}. Nothing. Even my hams tell you where they're from.",
    "{T} wouldn't answer for round {r}. I don't sell mystery meat, and I don't trust it.",
    "{T} went cold on round {r}. Meat goes cold for a reason.",
  ],
  accPointed: [
    "{T} pointed at {X} in round {r}. People point so you don't look at the scale.",
    "Round {r}, {T} went after {X}. Now I'm going after {T}, see how that feels.",
  ],
  accPointedMe: [
    "{T} went after me in round {r}. I remember faces, and I own a freezer.",
    "Round {r}, {T} put my name on it. Fine, now I'm putting {T}'s.",
    "{T} said it was me in round {r}. Now I've got a grudge, and I salt those.",
  ],
  accCover: [
    "Round {r} was virtuous, sure. {T} puts the good cut in the window like everyone else.",
  ],
  accHunch: [
    "It's {T}. I don't have a reason, I have a nose.",
    "I say {T}. I've been cheated by experts, and it felt like this.",
    "{T} is off. I'd put {T} in the back with a sign.",
    "If you're asking me who, I'm saying {T}. If you're not, I'm still saying it.",
  ],
  defend: [
    "I sell meat, {T}. If I wanted you dead you'd have had the pie.",
    "You're wrong, {T}. That's all, I'm not going to garnish it.",
    "I've cheated on weight. I've never cheated on this.",
    "You think it's me? Take a number.",
    "{T}, I get up at four in the morning. I haven't got time to be mob.",
    "I'm not mob. I just look like this.",
    "Say it again, {T}, slower, and think about where you buy your chops.",
  ],
  defDrew3: [
    "Three corrupt in round {r}. You want veal, bring me a calf.",
    "I had three corrupt in round {r}. What did you want me to do, paint one?",
  ],
  defHanded2: [
    "I got two corrupt in round {r}. Talk to {O}, that's who packed it.",
    "Round {r}, two corrupt cards. I cut what's on the block.",
    "Two corrupt came to me in round {r}. I didn't raise them.",
  ],
  defClash: [
    "Me and {O} don't match on round {r}. Go weigh {O}.",
    "My story on round {r} hasn't moved an ounce.",
    "{O} and me don't agree on round {r}. I've got a scale, {O}'s got a mouth.",
  ],
  defChecked: [
    "{B} says I'm mob. {B} never bought so much as a sausage off me.",
    "{B} checked somebody. It wasn't me, or it wasn't a check.",
    "{B} is selling you a dog and calling it lamb. I'm not mob.",
    "I'm not mob, {B}. I'm a butcher, there's less paperwork.",
  ],
  defApproved: [
    "I voted for round {r}. So did others, {A} of us, and I don't see them on the hook.",
    "Yes, I approved round {r}. I also bought a boat once.",
  ],
  defVirtuous: [
    "Round {r} was virtuous. I was there, so chew on that.",
    "I helped give you virtuous in round {r}. That's more than you left on the counter.",
  ],
  vouch: [
    "{T}'s good. I'd give {T} credit, and I don't give credit.",
    "Lay off {T}. Fair weight, that one.",
    "I trust {T}. I'd lend {T} a knife, and get it back.",
    "{T} is fine. Find somebody else to carve.",
  ],
  vouchVirtuous: [
    "Round {r} was virtuous and {T} was in on it. That's a good shop.",
    "{T} served virtuous in round {r}. I go back to places like that.",
    "We got virtuous in round {r}, with {T} on the counter. That's who I'd buy from.",
    "{T} was there for round {r}. Virtuous, lean, no complaints.",
  ],
  vouchChecked: [
    "{B} checked {T}. Citizen. It's stamped, move along.",
    "{T} is a citizen, {B} looked. Put your forks down.",
  ],
  vouchIChecked: [
    "I checked {T} myself. Citizen. I don't stamp what I didn't inspect.",
  ],
  vouchCleared: [
    "{T} got the chair after three corrupt and we're still open. Not the Boss.",
    "After three corrupt, we let {T} in, and nobody died. So {T} isn't the Boss, next.",
  ],
  back: [
    "{T}'s right. Wrap it up.",
    "I'm with {T}. That's a pound for a pound.",
    "Listen to {T}. I don't say that often, it costs me.",
    "{T} has it. The rest of this is fat.",
  ],
  backAgainst: [
    "{T} over {O}. I'd say why, but {O} knows why.",
    "{O} is all wrapping. I'm buying from {T}.",
  ],
  needle: [
    "{T}, you'd tell me if you were mob. I'm asking nicely, that's what this is.",
    "I've got a hook with {T}'s name on it. It's a coat hook, relax.",
    "I'd buy a used cow from {T}. Once.",
    "What's {T} worth by the pound? I'm only asking.",
    "{T}, whatever you're about to say, I heard it from a man selling horse.",
    "Somebody keep an eye on {T}. I've only got two, and one's on my wallet.",
  ],
  needleCorrupt: [
    "Hey, {T}. Round {r} called, it's still corrupt.",
    "I had a bad clam once. I think about round {r} the same way, {T}.",
    "{T}, I found something at the back of the icebox. It was round {r}, still corrupt.",
  ],
  needleApproved: [
    "Enjoying round {r}, {T}? You voted for it, eat up.",
    "{T} voted for round {r}. It was corrupt, and there's plenty left, {T}.",
  ],
  needleSilent: [
    "{T}, you ever going to tell us about round {r}? I've had pigs say more.",
    "Round {r}, {T}. You chew any longer, I'm charging you for the table.",
  ],
  good: [
    "Virtuous. Good. Don't touch it.",
    "That's {K} virtuous. I'd frame it, but the grease.",
    "Huh. Fresh.",
    "Virtuous. I'll have another pound of that.",
    "Good policy. I'm suspicious, but I'm eating.",
    "That one's virtuous. Somebody back there washed their hands.",
  ],
  bad: [
    "Corrupt. Who let that out of the icebox?",
    "That's {K} corrupt. I'm starting to smell it on the furniture.",
    "Corrupt. I've got a bucket for that.",
    "That's rotten. I'd know, I've sold it.",
    "Corrupt. Somebody here is eating well tonight.",
    "I've thrown out better than that with gloves on.",
  ],
  gone: [
    "{T}'s off the menu.",
    "That's {T} wrapped up. I'd have used the other knife.",
    "No, {T} is not going in the third freezer. It's full.",
    "So long, {T}. I'll put it down as shrinkage.",
  ],
  nom: [
    "{T} for Commissioner. Don't make it a whole thing.",
    "I'm picking {T}. I pick fast, I pick once.",
    "{T}. Get in the chair, wash your hands.",
    "I want {T}. If it goes bad, I know where the bones go.",
    "Give me {T}. Everybody else is past the date.",
  ],
  nomVirtuous: [
    "{T}. Round {r} was virtuous, and I go back where the meat's good.",
    "I'm picking {T}. We got virtuous out of round {r}, so same order again.",
    "{T}. We had virtuous in round {r}, and I don't change a recipe.",
    "I'll have {T}, same as round {r}. That was virtuous, and nobody got sick.",
  ],
  nomChecked: [
    "{T}. Checked, stamped citizen, on the counter, so vote.",
    "{T} got looked at. Citizen, so that's lunch.",
  ],
  nomCleared: [
    "{T} isn't the Boss, we've seen that much. Good enough for a Tuesday.",
    "{T}. Can't be the Boss, so what's the worst that happens.",
  ],
  nomCorrupt: [
    "{T} again. Yes, round {r} was corrupt, but everybody drops one.",
  ],
  last: [
    "Sharpen the knives. The good ones, not the ones I sell.",
    "Whoever gets the shop, don't open the third freezer.",
    "Fine. I had the fish anyway.",
    "Somebody feed the dog.",
    "Put me down as net weight.",
  ],
  conDrew: [
    "Round {r}, I said {d} corrupt. I had my thumb on that.",
    "My cards in round {r}? Lied. Nobody weighed it.",
    "I told you {d} corrupt in round {r}. That was filler.",
  ],
  conHanded: [
    "I said I got {d} corrupt in round {r}, and I didn't. Nice doing business.",
    "Round {r}, I sold you a story by the pound and you took it home.",
  ],
  conCheckedMob: [
    "I said {T} was mob, and {T} was a citizen. I needed the counter space.",
    "{T} was no more mob than a pork chop. I said it anyway, and you bought it.",
  ],
  conCheckedCitizen: [
    "I stamped {T} a citizen, and {T} was mob. It's a very cheap stamp.",
  ],
  conPeeked: [
    "What I said about the top three in round {r}? Lie. I'd do it again for less.",
  ],
  conAccuse: [
    "I went after {T} in round {r}. {T} was clean, and it was nothing personal.",
    "I said {T} in round {r}. {T} was a citizen, I was just clearing old stock.",
  ],
  conVouch: [
    "I vouched for {T} in round {r}. We were in the same line of work.",
    "I said {T} was fine in round {r}. That was the thumb on the scale.",
  ],
  conSilent: [
    "I wouldn't talk about round {r}. Now you know what was in the sausage.",
  ],
  conAccused: [
    "{P} went after me in round {r}. {P} is paying full price from now on.",
  ],
  conGrumble: [
    "I could've been asleep by nine.",
    "I closed the shop early for this.",
    "Half of you I wouldn't trust to hold a sandwich.",
    "Good game. That's the only free thing you get from me.",
    "Next time we do this at the shop, where I know the exits.",
  ],
};
