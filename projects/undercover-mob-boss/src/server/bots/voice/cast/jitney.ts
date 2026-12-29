import type { Script } from '../lines';

// Cabbie. Never stops, never finishes one street before turning onto the next.
export const jitney: Script = {
  drew32: [
    "Three corrupt, okay, so I pass two, what am I gonna do, drive around the block?",
    "I pulled three corrupt and gave {C} two. Every light was red, I swear to God.",
    "Three corrupt cards, three! So two go to {C}, and the meter's still running.",
    "I drew three corrupt, passed two. You take the bridge, the bridge is out, that's life.",
    "So it's three corrupt, right, and I pass two, and now everybody's a driving instructor.",
    "Three corrupt, two to {C}, and I hit every pothole on the way.",
  ],
  drew22: [
    "I had two corrupt and passed both, I know, I missed the exit, don't yell.",
    "Two corrupt, and I handed over two corrupt. I turned left, I meant right, it was dark.",
    "Two corrupt came up, two corrupt went out. I ran the light, okay, write me the ticket.",
  ],
  drew21: [
    "Two corrupt, one virtuous, I dump a corrupt one and pass one of each, bing, bang.",
    "I drew two corrupt and passed one of each. Shortest route, no detours, ask anybody.",
    "Two corrupt, okay, so {C} gets one of each, and that's where I let everybody out.",
    "I get two corrupt, I pass one of each, that'll be sixty cents.",
  ],
  drew21bad: [
    "Two corrupt, {C} gets one of each. I pull up to the door, {C} picks the river.",
    "Two corrupt, one of each to {C}. I only drive, pal, {C} said where to stop.",
    "Two corrupt, so I give {C} one of each, clear road, and {C} finds the one tree.",
  ],
  drew21good: [
    "I drew two corrupt, gave {C} one of each, and {C} parked it like a pro.",
    "Two corrupt, one of each to {C}, boom, virtuous. That's a tip and a half.",
  ],
  drew11: [
    "Just one corrupt, so I pass one of each, see which way {C} turns. You learn a lot.",
    "I drew one corrupt and passed one of each. I leave the change showing too, on purpose.",
    "One corrupt, two virtuous, and I gave {C} one of each. It's a road test, relax.",
  ],
  drew10: [
    "One corrupt, out the window, two virtuous to {C}. Green lights the whole way.",
    "I drew one corrupt, tossed it, {C} got two virtuous. You couldn't crash that.",
    "One corrupt and I left it at the curb. Two virtuous got in the cab.",
    "So there's one corrupt, I dump it, two virtuous go across, and nobody even tips.",
  ],
  drew00: [
    "No corrupt! Three virtuous, I pass two, clearest road since the parade.",
    "Three virtuous, I gave {C} two. I'm going out for a lottery ticket.",
    "Zero corrupt, I pass two virtuous, I almost pulled over to look at it.",
    "I got three virtuous, passed two, and I'm telling every fare till Easter.",
  ],
  handed2: [
    "{M} gives me two corrupt, two, like I'm supposed to pick a favorite.",
    "Two corrupt. It's a fork in the road, and both ways is New Jersey.",
    "I got two corrupt from {M}, so don't look at me, I just drove it home.",
    "Both corrupt, okay? I had a guy hand me two bad twenties once, same feeling.",
    "Two corrupt cards. You ever been handed a map with no roads on it?",
    "{M} hands me two corrupt and slams the door. No tip, no address, nothing.",
  ],
  handed1: [
    "One corrupt, one virtuous, that's what was in the back seat, and you saw who got out.",
    "I had one of each, okay, one of each, I'll say it till we hit the tunnel.",
  ],
  handed1good: [
    "One of each, and I went virtuous. I didn't even slow down.",
    "{M} gives me one corrupt, one virtuous, I play the virtuous one, where's my tip?",
    "I had one of each and left the corrupt one on Ninth Street in the rain.",
    "One corrupt, one virtuous, I go virtuous. It's not hard, people make it hard.",
  ],
  handed1bad: [
    "Okay, one of each, and I played the corrupt one. I sneezed, it happens, watch the road.",
    "I had one corrupt, one virtuous, and I went corrupt. Go ahead, honk.",
  ],
  handed0: [
    "Two virtuous! I could've driven that one from the back seat.",
    "{M} gives me two virtuous, door to door, beautiful, that's how you treat a driver.",
    "No corrupt, two virtuous, I just closed my eyes and pulled in.",
    "I got two virtuous. I kept waiting for the cop, and there's no cop.",
  ],
  checkedCitizen: [
    "I checked {T}. Citizen, clean as a cab on a Monday.",
    "{T}'s a citizen, I looked, so everybody can stop following {T}.",
    "So I ran {T}'s plates. Citizen, not even a parking ticket.",
    "I looked at {T}. Citizen, and now I feel bad about what I said in the car.",
  ],
  checkedMob: [
    "I ran {T}'s plates. Mob, and I should've known, they sat up front.",
    "{T}'s mob, okay, I checked, I'd have locked the doors if I'd known.",
    "I checked {T} and it's mob, and you're all sitting there like it's Sunday.",
    "I looked into {T}. Mob, the kind that says keep the change and it's a nickel.",
    "{T} is mob. I've had 'em in the cab, they never want the receipt.",
  ],
  peeked0: [
    "Next three, no corrupt, none, step on it before it changes.",
    "I saw the next three, all virtuous, it's a wide open highway, go, go.",
  ],
  peeked1: [
    "One corrupt in the next three. One pothole, you steer around it.",
    "Next three's got one corrupt and two virtuous. I've driven worse, drunk ladies and a goat.",
  ],
  peeked2: [
    "Next three, two corrupt, one virtuous. Buckle up, except nobody's got those.",
    "Two corrupt in the next three. I'd take the long way, but there isn't one.",
  ],
  peeked3: [
    "Next three are all corrupt. Bridge out, get out and walk.",
    "Three corrupt coming up, three. I'm putting the light on and going home.",
  ],
  silent: [
    "You know I talk all day? Not about this.",
    "I'm off duty.",
    "What, that? Hey, how about this weather.",
    "I don't discuss passengers. First rule, and I never kept it till now.",
  ],
  accCorrupt: [
    "Round {r} went corrupt, {T}'s in the front seat, and I'm supposed to say nothing?",
    "I'll tell you who, it's {T}, round {r}, corrupt, I'd draw you a map if I had a pencil.",
    "Round {r}, corrupt, and {T} was in that car. I remember every fare.",
    "You want a lead? {T}, round {r}, corrupt, no charge, get out of my cab.",
    "{T} was there in round {r}, it went corrupt, and I notice who's near a crash.",
  ],
  accCorruptMayor: [
    "{T} was Mayor in round {r} and we wound up corrupt. {T} was driving, folks.",
    "Round {r}, Mayor {T}, corrupt. You don't blame the back seat for the wheel.",
  ],
  accCorruptComm: [
    "{T} was Commissioner in round {r}, and it came out corrupt. Last stop, right there.",
    "Round {r} was corrupt and {T} was the one who dropped it off. I saw the plates.",
  ],
  accHandedMe: [
    "Round {r}, {T} gives me two corrupt, two, and then acts like I took the wrong turn.",
    "I got two corrupt off {T} in round {r}. I've had drunks leave nicer things in the cab.",
    "{T} stuck me with two corrupt in round {r}. I don't pick the fares, I get waved down.",
    "{T} drops two corrupt in my lap in round {r} and hops out at the light.",
    "Round {r}, two corrupt, courtesy of {T}. I should've seen it, I was watching the road.",
  ],
  accGaveOne: [
    "Round {r}, I give {T} one of each, and {T} goes corrupt. Who's paying for the door?",
    "I handed {T} a virtuous card in round {r}, big as a stop sign, and {T} blew past it.",
    "{T} had one of each from me in round {r}. Went corrupt, didn't even signal.",
    "One of each, I told {T}, round {r}, take the good one. Corrupt! Right into the pole!",
  ],
  accClash: [
    "Round {r}, {M} says {gave} corrupt, {C} says {got}. {T}'s meter is fixed.",
    "Two stories on round {r}, one cab, and I'm putting {T} out at the corner.",
    "Two fares, two stories, round {r}. I believe {O}, so {T}'s walking home.",
    "Somebody's lying about round {r}, and {T} just asked me to take the back way.",
    "{O}'s story on round {r} gets you home. {T}'s story goes round the park twice.",
  ],
  accClashMe: [
    "{T}'s got a whole other round {r} than me. I was there, I was driving.",
    "{T} is lying about round {r}, and I've been lied to by people with no pants on.",
    "Round {r}, me and {T}, two stories. Mine's got street names in it.",
    "{T} tells round {r} like it happened in another city. Same car, pal, I was in it!",
    "Round {r}, I say one thing, {T} says another, and I'm the one with a clean windshield.",
  ],
  accCheckedMob: [
    "{B} checked {T} and it's mob, so why are we still at the light? Go!",
    "{B} says {T}'s mob. I'd have {T} out on the sidewalk by now.",
    "{T}'s mob, {B} saw it, end of the line, everybody off.",
    "{B} says {T}'s mob, and you want to discuss it? What's to discuss, honk the horn!",
    "So {B} looks at {T}, and it's mob, and I'm the one who has to say 'get 'em'?",
  ],
  accIChecked: [
    "I checked {T} in round {r}, it's mob, I said so, does anybody listen in this town?",
    "{T}'s mob, I told you in round {r}. I talk all day and that's the one you skip?",
    "I had {T} in round {r}, I looked right in the mirror, mob. What's the holdup?",
  ],
  accChecker: [
    "{T} says there was a check in round {r}. I had a guy say he was a duke once.",
    "I don't buy {T}'s check. That's a route you take when you're running up the meter.",
  ],
  accApproved: [
    "{T} voted yes on round {r} and it went corrupt. You flagged it down, you pay the fare.",
    "Round {r}, corrupt, and {T} waved it right through the intersection.",
    "{T}, you said yes to round {r}. Corrupt! You got in that car on purpose.",
    "Who approved round {r}? {T} did, it was corrupt, and I got a mirror, I see things.",
    "Round {r} had a big sign on it said corrupt, and {T} voted yes at sixty miles an hour.",
  ],
  accIBlocked: [
    "I said no to round {r}, {T} said yes, and now we're all in the river.",
    "{T} voted for round {r}. I didn't, I said it's a bad neighborhood, I said so.",
  ],
  accDirty: [
    "Round {r}, {T} picks {N}, who already went corrupt, like it's a different cab now.",
    "{T} went back for {N} in round {r}. There's a corrupt policy still in that trunk!",
  ],
  accSilent: [
    "{T} won't talk about round {r}. The quiet ones always got a bag with 'em.",
    "We asked {T} about round {r}, nothing, dead air. I can't work with dead air.",
    "{T} had nothing to say on round {r}. Nothing! I got more from a guy who was asleep.",
  ],
  accPointed: [
    "{T} was yelling about {X} in round {r}. The one honking is the one who cut in.",
    "Round {r}, {T} says it's {X}. And I say look who's giving directions.",
  ],
  accPointedMe: [
    "{T} says it was me in round {r}. Me! I got a license, it's got my picture on it.",
    "Round {r}, {T} says it's me, so now I'm saying it's {T}, and I got more breath.",
    "{T} put it on me in round {r}. That's a cab I'm not getting into, {T}.",
  ],
  accCover: [
    "Round {r} was virtuous, sure, {T} drove real nice. So does everybody on the test.",
  ],
  accHunch: [
    "It's {T}. I don't know how I know, I don't know how I know the bus is late either.",
    "I'd put five bucks on {T}, and it's somebody else's five bucks.",
    "You ever get a fare and you just check the locks? That's {T}.",
    "I'm saying {T}. I say a lot of things, but I'm saying this one twice, {T}.",
  ],
  defend: [
    "Me? When? I'm in the cab sixteen hours, I eat in there!",
    "{T}, I never shut up. You think the mob wants a guy who never shuts up?",
    "You got the wrong address, {T}, and I'm keeping the fare.",
    "I'm not mob, I can't even park near those people.",
    "Oh, that's nice, {T}, that's real nice. I drove you home in my mind.",
    "I've been called worse by nuns, {T}. It was a tight corner, but still.",
    "If I had a secret it'd be all over the east side by lunch, come on.",
  ],
  defDrew3: [
    "Round {r}, three corrupt! What do you want, I should get out and push?",
    "I drew three corrupt in round {r}. There's no scenic route out of that.",
  ],
  defHanded2: [
    "I got two corrupt in round {r}, two. Go bang on {O}'s window.",
    "Round {r}, they hand me two corrupt, I drop off one. That's called driving.",
    "In round {r} I got two corrupt. Left was a wall, right was a wall, I picked a wall.",
  ],
  defClash: [
    "{O}'s telling round {r} like a tourist. I know that street, I live on that street.",
    "I told you round {r} straight, no detours, and I'll tell it again if there's coffee.",
    "You want {O}'s round {r} or you want the one that happened? I got the one that happened.",
  ],
  defChecked: [
    "{B} says I'm mob? {B} couldn't find the airport.",
    "I'm not mob, {B}, and you know what, get out, get out of the cab.",
    "{B}'s got the wrong cab. There's a lot of yellow ones, {B}!",
    "Mob? Me? {B}, the mob tips!",
  ],
  defApproved: [
    "{A} of us voted for round {r}, okay? That's a bus, not a getaway car.",
    "Yeah, I voted for round {r}. I also bought a watch on the bridge once.",
  ],
  defVirtuous: [
    "Hey, round {r}, virtuous, that was me too, but nobody ever remembers the good rides.",
    "I got you there virtuous in round {r}. No thanks, no tip, now this.",
  ],
  vouch: [
    "{T}'s all right. I'd leave the meter running for {T}, I would.",
    "Lay off {T}, you're barking up the wrong street.",
    "I had {T} pegged wrong and I'm saying so. {T}'s good, print that.",
    "I'd take {T} to the airport for nothing. Okay, half.",
  ],
  vouchVirtuous: [
    "Round {r}, virtuous, {T} was right there. That's a five-star ride, that is.",
    "{T} got us a virtuous one in round {r}. I say stick with a driver who knows the way.",
    "{T} was riding along in round {r}, and it went virtuous. Who's complaining?",
    "You want proof on {T}? Round {r}, virtuous, right to the front door.",
  ],
  vouchChecked: [
    "{B} already ran {T}'s plates. Citizen, so we're all wasting gas here.",
    "{T}'s a citizen, {B} looked, it's a green light, people, go around.",
  ],
  vouchIChecked: [
    "I checked {T} myself, citizen, what do you want, a notary?",
  ],
  vouchCleared: [
    "{T} got in after three corrupt and we didn't blow up. Not the Boss, do the math.",
    "Three corrupt, we put {T} in, and nobody shot anybody. Not the Boss, pay the man.",
  ],
  back: [
    "What {T} said! I've been saying it, I've been saying it to pigeons.",
    "{T}'s right, everybody else pull over.",
    "I'm riding with {T} on this one, move over.",
    "Listen to {T}, would you? It's the first sense I've heard since the bridge.",
  ],
  backAgainst: [
    "{T} over {O}, any day. {O} drives with the brake on.",
    "{O} wants to take the bridge, {T} says it's closed. I'm going with {T}.",
  ],
  needle: [
    "{T}, hypothetically, if I had to drop you someplace quiet, you got a preference?",
    "I'm not saying {T} is mob, I'm saying I'd want the money up front.",
    "Hey, {T}, you ever notice how nobody shares a cab with you?",
    "I had a fare like {T} once. Very polite, and then it was in the paper.",
    "{T}, blink twice if it's you. Okay, that was one, I'm counting.",
    "I'm adjusting my mirror, {T}. No reason.",
  ],
  needleCorrupt: [
    "Hey, {T}, I drove by round {r} the other day. Still corrupt, they never fixed it.",
    "{T}, you and round {r}, I tell every passenger. Corrupt, I say, you wouldn't believe it.",
    "{T}, every time I hit a bump I think of round {r}. Corrupt, and no shocks.",
  ],
  needleApproved: [
    "{T}, round {r}, you voted yes, it went corrupt. You want me to turn around?",
    "{T}, you voted for round {r}, corrupt. You always get in the first car that stops?",
  ],
  needleSilent: [
    "{T}, you were gonna tell us about round {r}. I got all night and a full tank.",
    "So, {T}, round {r}. No? Okay. I'll just keep circling the block.",
  ],
  good: [
    "Virtuous! Hey, how about that, there's a road through this thing.",
    "That's {K} virtuous. I'm honking, I'm honking on the inside.",
    "Virtuous, and it's not even my birthday, it's not even close.",
    "Now we're moving! Nobody touch the radio.",
    "All right! Next round's on whoever's not me.",
    "Would you look at that, somebody read the signs.",
  ],
  bad: [
    "Corrupt! Who's driving this thing?",
    "That's {K} corrupt. This town's got more holes than Seventh Avenue.",
    "Corrupt. I just had this city washed.",
    "Oh, come on. Come ON.",
    "Corrupt, terrific, and I bet somebody here's getting a cut of the fare.",
    "You hear that noise? That's the axle.",
  ],
  gone: [
    "{T}'s out, and {T} never paid me for the ride over, I'm just saying.",
    "One less for the ride home. {T} had the good seat, so who wants it?",
    "Whoa, whoa, {T}! Okay. Okay, somebody else is telling the family.",
    "I'll drive {T}. Flat rate, no chatter, best fare I've had all night.",
  ],
  nom: [
    "I'm taking {T}. Get in, watch the coat, let's go.",
    "{T} for Commissioner. Vote yes, I'm double-parked.",
    "Give me {T}. I got a gut feeling, or it's the chili, we'll find out.",
    "{T}! You're up front with me, don't touch anything.",
    "I'm going with {T}. If I'm wrong, I'll deny it in three boroughs.",
  ],
  nomVirtuous: [
    "{T}, same as round {r}. That was virtuous, I don't change a route that works.",
    "I'm taking {T}. Round {r} was virtuous, so we go the same way home.",
    "{T}, get in, I still got the seat warm from round {r}. That was virtuous.",
    "Round {r} went virtuous, so I'm picking up {T} again. You find a good corner, you stay.",
  ],
  nomChecked: [
    "{T} got checked, citizen, papers and everything, so what are we waiting for? Vote.",
    "{T} checked out as a citizen, so {T} rides up front. That's the whole system.",
  ],
  nomCleared: [
    "{T}'s not the Boss, we'd all be dead already, so get in, {T}.",
    "I'm taking {T}, who's not the Boss, which is more than I can say for you people.",
  ],
  nomCorrupt: [
    "Yeah, yeah, {T}, round {r}, corrupt. Everybody gets one fender bender.",
  ],
  last: [
    "Leave the meter running.",
    "Hey, whoa, whoa, I'm in a loading zone!",
    "Somebody move my cab, it's Tuesday side only.",
    "And I just filled the tank.",
    "Okay, but who's going to tell dispatch?",
  ],
  conDrew: [
    "Round {r}, I said {d} corrupt. Lies! I took you the long way, and you tipped me.",
    "I made up round {r}, the whole thing, I was talking so fast I believed it.",
    "My cards in round {r}? Never happened, and I should charge extra for it.",
  ],
  conHanded: [
    "I said I got {d} corrupt in round {r}. I didn't, I ran up the meter on you.",
    "Round {r}, what they handed me? I lied, I lied like a guy at a toll booth.",
  ],
  conCheckedMob: [
    "I said {T} was mob, and {T} was a citizen, and boy, did you all floor it.",
    "I looked at {T}, it said citizen, I yelled mob. It's what I do, I yell.",
  ],
  conCheckedCitizen: [
    "I told you {T} was a citizen. Mob! In my cab the whole time, ducked down.",
  ],
  conPeeked: [
    "The next three cards, round {r}? I made up the number, I make up the traffic too.",
  ],
  conAccuse: [
    "Round {r}, I was all over {T}. Innocent! I just needed somebody to honk at.",
    "{T} was clean in round {r}, and I knew it! I was going too fast to stop!",
  ],
  conVouch: [
    "I vouched for {T} in round {r}. Mob, the both of us, we carpool.",
    "I said {T} was fine in round {r}, straight face and everything. Mob, the whole ride!",
  ],
  conSilent: [
    "I shut up in round {r}. ME! That should've told you everything.",
  ],
  conAccused: [
    "{P} said it was me in round {r}, and now {P}'s walking home, in this weather.",
  ],
  conGrumble: [
    "I could've made forty bucks tonight.",
    "I told you! I don't remember what I told you, but I told you.",
    "Nobody listens to the driver, nobody, and then it's oh, we're in the river.",
    "Good game, get out, I got another fare.",
    "One more, come on, one more, I'm already double-parked.",
  ],
};
