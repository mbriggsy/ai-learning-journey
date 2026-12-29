import type { Script } from '../lines';

// Boxer who saw a lot of the floor. Short words, sweet nature, counts out loud, always Sid.
export const canvas: Script = {
  drew32: [
    "I got three corrupt. I gave two, 'cause that's how many you gotta give.",
    "Three corrupt cards. I counted 'em on my good hand, then I passed two.",
    "I drew three corrupt and passed two. I been hit from fewer sides than that.",
    "It was corrupt, corrupt, corrupt. That's three, and {C} got two.",
    "Three corrupt, passed two. Sid never told me about hands like that.",
    "They was all three corrupt. I gave {C} two and I felt bad about it.",
  ],
  drew22: [
    "I had two corrupt and I gave two corrupt. I threw the wrong one, I do that.",
    "Two corrupt, and I passed both. I led with the wrong hand, that's all it was.",
    "I drew two corrupt and passed two corrupt. Sid's gonna yell at me.",
  ],
  drew21: [
    "Two corrupt, one virtuous. I chucked a corrupt one and passed one of each.",
    "I drew two corrupt and gave one of each. I moved my lips, but I got it right.",
    "I had two corrupt. I passed one of each, like a gentleman.",
    "Drew two corrupt, passed one corrupt, one virtuous. Count it, I did.",
  ],
  drew21bad: [
    "I drew two corrupt and gave {C} one of each. {C} swung and hit the wrong one.",
    "Two corrupt, so {C} got one of each. I left the chin wide open for you, {C}.",
    "I had two corrupt and gave {C} one of each. There was a good one in there, honest.",
  ],
  drew21good: [
    "I drew two corrupt, gave {C} one of each, and {C} knocked it out. Beautiful.",
    "Two corrupt, passed one of each. {C} picked right and I could cry.",
  ],
  drew11: [
    "I had one corrupt and gave one of each. I wanted to see how {C} moves.",
    "One corrupt, two virtuous, and I passed one of each. It's called a feint.",
    "I drew one corrupt and handed over one of each. Sid says always test the jab.",
  ],
  drew10: [
    "One corrupt. I hit it, it went down, and I passed two virtuous.",
    "I drew one corrupt and threw it out. {C} got two virtuous, and I'm real proud.",
    "There was one corrupt and now there ain't. I passed two virtuous.",
    "One corrupt in the trash, two virtuous to {C}. That's a clean round.",
  ],
  drew00: [
    "No corrupt at all. Three virtuous, I passed two, and I ain't even seeing double.",
    "Three virtuous, and I passed two! I thought I was still out cold.",
    "I had zero corrupt. I gave two virtuous and I didn't even drop nothing.",
    "All three was virtuous, so I passed two. Somebody call Sid, I won one!",
  ],
  handed2: [
    "{M} gave me two corrupt. I ducked, and it was behind me too.",
    "Two corrupt. I took the one that hurt less.",
    "I got two corrupt cards. I looked for a third one, but that's all there is.",
    "It was two corrupt. That ain't a pick, that's getting hit twice.",
    "{M} handed me two corrupt. I said thank you, 'cause I was raised right.",
    "They was both corrupt. I been in fixed fights with more say in it.",
  ],
  handed1: [
    "I got one corrupt and one virtuous. That's two cards, I checked.",
    "One of each. You all seen which one come out.",
  ],
  handed1good: [
    "One corrupt, one virtuous. I played the good one, 'cause it's the good one.",
    "{M} gave me one of each. I threw out the corrupt one with my whole arm.",
    "I got one of each and I went virtuous. That's my whole thinking.",
    "I had one corrupt and one virtuous. The corrupt one's down and staying down.",
  ],
  handed1bad: [
    "I got one of each and I played the corrupt one. I know, I know.",
    "One corrupt, one virtuous, and I played corrupt. I got mixed up, don't tell Sid.",
  ],
  handed0: [
    "Two virtuous. I couldn't lose, and believe me, I looked.",
    "{M} gave me two virtuous cards. That's the nicest anybody's been since the hospital.",
    "No corrupt, just two virtuous. I won and I'm still standing up.",
    "I got two virtuous. Either one was good, so I picked the shiny one.",
  ],
  checkedCitizen: [
    "I checked {T}. Citizen. I'm real happy about it.",
    "{T}'s a citizen. I looked, and I sounded it out.",
    "It said citizen on {T}. So we don't hit {T}.",
    "I seen {T}'s file. Citizen. Good kid, probably.",
  ],
  checkedMob: [
    "I checked {T}. Mob, and I wish I didn't look now.",
    "{T} is mob. It was only three letters, I couldn't get it wrong.",
    "It said mob on {T}. I read it twice and it said it both times.",
    "{T}'s mob. Them guys used to pay me to fall down.",
    "I looked at {T}, and it's mob. I kinda liked {T}, too.",
  ],
  peeked0: [
    "Next three ain't got no corrupt, they're all virtuous. I love them cards.",
    "The next three are all virtuous. We could win this, and I never win.",
  ],
  peeked1: [
    "Next three, there's one corrupt. We can take one.",
    "One corrupt in the next three, and two virtuous. Keep your hands up.",
  ],
  peeked2: [
    "Next three got two corrupt in 'em. Then a virtuous one, all by itself.",
    "Two corrupt in the next three. Bite down on something.",
  ],
  peeked3: [
    "Next three are all corrupt. Cover your face.",
    "Three corrupt coming. That's a combination, that is.",
  ],
  silent: [
    "I don't wanna say. Sid said don't say.",
    "I forget.",
    "Can I sit this one out?",
    "I ain't gonna answer, but I ain't mad you asked.",
  ],
  accCorrupt: [
    "Round {r} was corrupt and {T} was in there. I ain't smart, but I was looking.",
    "I got hit in round {r}, corrupt, right in the city. {T} was standing over me.",
    "{T}, you was in round {r}, and that was corrupt. I wrote it on my hand.",
    "{T}, and round {r}, and corrupt. That's three things, and they go together.",
    "Round {r} come out corrupt with {T} in the ring. I'm just saying what I seen.",
  ],
  accCorruptMayor: [
    "{T} was Mayor in round {r}, and it was corrupt. Punches come from the shoulder.",
    "Round {r} was corrupt and {T} was the Mayor. That's the one with the cards, right?",
  ],
  accCorruptComm: [
    "{T} threw the last punch in round {r}, and it was corrupt. I felt it from here.",
    "Round {r}, {T} was Commissioner, and out come a corrupt one. Low blow, {T}.",
  ],
  accHandedMe: [
    "{T} gave me two corrupt in round {r}. You don't do that to a guy.",
    "Round {r}, {T} hands me two corrupt cards, and I'm the one that gets booed.",
    "I got two corrupt from {T} in round {r}. I know a set-up, I been in eleven.",
    "{T} loaded me up with two corrupt in round {r}. I never even heard the bell.",
    "Two corrupt cards, {T}, in round {r}. I thought you was my cornerman.",
  ],
  accGaveOne: [
    "I gave {T} a virtuous card in round {r}. I gave it with my own hand!",
    "Round {r}, {T} had one of each and went corrupt. I coulda done better concussed.",
    "{T} got one of each off me in round {r}. {T} picked the bad one, {T} did.",
    "I gave {T} one of each in round {r}. {T} hit the referee and went corrupt.",
  ],
  accClash: [
    "Round {r}, {M} says {gave} corrupt, {C} says {got}. I counted, and it's {T}.",
    "{M} and {C} don't say the same round {r}. My money's against {T}.",
    "Somebody's fibbing on round {r}. I like {O} more, so it's {T}.",
    "Round {r} got two stories. I like {O}'s, it had less words, so {T} is fibbing.",
    "One of them's lying on round {r}. {T} talks like my old manager, so it's {T}.",
  ],
  accClashMe: [
    "{T}'s telling round {r} wrong. I was hit on the head, and I still know that.",
    "Me and {T} was both in round {r}, but only one of us was honest. It's me.",
    "That ain't how round {r} went, {T}. You know it, and now I'm sad.",
    "{T} says round {r} went different. I was awake for that one, I made sure.",
    "I ain't good at remembering, but I remember round {r}. {T} is making stuff up.",
  ],
  accCheckedMob: [
    "{B} checked {T}, and {B} said mob. So why ain't we hitting {T}?",
    "{B} says {T}'s mob. That's good enough for me, I don't like reading.",
    "{T}'s mob, {B} said so. I don't need it twice, but I'd like it twice.",
    "{B} seen {T}'s file and it's mob. That's {T}, right there, don't look.",
    "{B} says mob on {T}. I got my gloves on already.",
  ],
  accIChecked: [
    "I told you, I checked {T} in round {r}. Mob. I'll keep saying it, I got all night.",
    "{T}'s mob. I seen the paper in round {r}, with my good eye.",
    "Round {r}, I looked at {T}, and it's mob. I didn't forget, and I forget soup.",
  ],
  accChecker: [
    "{T} says there was a check in round {r}. A guy told me I'd fight for the title once.",
    "I don't believe {T}'s check. I got a feeling, and it ain't my ribs this time.",
  ],
  accApproved: [
    "{T} voted yes on round {r}. That was the corrupt one, so you bet on the wrong horse.",
    "Round {r} was corrupt, and {T} said go ahead. That's how I lost my car.",
    "{T}, you put your hand up for round {r}. Corrupt. I'm trying to be nice about it.",
    "You voted for round {r}, {T}, and then it went corrupt. I put them together myself.",
    "{T} said yes to round {r}, and it was corrupt. You gotta read the contract, {T}.",
  ],
  accIBlocked: [
    "I voted no on round {r} and {T} voted yes. I got one right, somebody tell Sid.",
    "{T} said yes to round {r} and I said no, and it was corrupt. I blocked something!",
  ],
  accDirty: [
    "{T} picked {N} in round {r}, and {N} already did a corrupt one. I remembered!",
    "Round {r}, {T} puts {N} back in the ring, corrupt and all. Who's in your corner?",
  ],
  accSilent: [
    "{T} wouldn't tell us about round {r}. I only do that when I done something.",
    "We asked {T} about round {r} and nothing come out. That's somebody on the ropes.",
    "{T} clammed up on round {r}. That's what I do when I broke a lamp.",
  ],
  accPointed: [
    "{T} went swinging at {X} in round {r}. You swing wild when you're scared.",
    "Round {r}, {T} said it was {X}. Now I say it's {T}, and I can go all night.",
  ],
  accPointedMe: [
    "{T} said it was me in round {r}. That hurt, and I been hit by a truck.",
    "Round {r}, {T} points at me. I didn't do nothing, so I'm looking at {T}.",
    "{T} hit me with that in round {r}. I'm only getting mad now, it takes a while.",
  ],
  accCover: [
    "{T} did a virtuous one in round {r}. A guy let me win a round once, too.",
  ],
  accHunch: [
    "I think it's {T}. Don't ask me why, I'll lose my place.",
    "{T}. I just got a feeling, right here, next to the plate.",
    "I'm gonna say {T}. If I'm wrong, I'm real sorry, {T}.",
    "It's {T}, ain't it? You can tell me, I'll forget by Friday.",
  ],
  defend: [
    "It ain't me, {T}. I can't even keep a surprise party.",
    "I ain't mob. They let me go in '38.",
    "Aw, {T}. I thought we was pals.",
    "I don't lie good. My ears go red, and there's a lot of ear.",
    "I been knocked down before, {T}. I always got up, except the times I didn't.",
    "You got the wrong guy, {T}. It's okay, it's happened to me with buses.",
    "I didn't do nothing! That's what everybody says is wrong with me.",
  ],
  defDrew3: [
    "It was three corrupt in round {r}. I turned 'em over to see if there was a good side.",
    "I got three corrupt in round {r}. A guy can only duck two.",
  ],
  defHanded2: [
    "I got two corrupt in round {r}. I'm the bag, {T}, not the fist.",
    "Round {r}, it was two corrupt. {O} gave 'em to me, go hit {O}.",
    "Round {r}, I had two corrupt, one in each hand. That's all my hands.",
  ],
  defClash: [
    "{O} says one thing on round {r} and I say what happened.",
    "I told round {r} the same every time. I ain't smart enough to tell it different.",
    "Me and {O} seen round {r} different. I only got the one good eye, but it was open.",
  ],
  defChecked: [
    "{B} says I'm mob? Maybe {B} was holding it upside down.",
    "I ain't mob, {B}. I'd have a better coat.",
    "{B}, that ain't me. Lots of guys got this nose.",
    "I ain't mob! I asked once, they said I'd tell.",
  ],
  defApproved: [
    "I voted for round {r}, yeah. {A} of us did, I counted, it took a while.",
    "I said yes on round {r}. I say yes to everything, ask my wife.",
  ],
  defVirtuous: [
    "I was in round {r} and that was virtuous. I got the one good thing, lemme have it.",
    "Round {r} was virtuous. That's one win for me, and I ain't got many.",
  ],
  vouch: [
    "{T}'s good people. {T} never hit me once.",
    "Leave {T} be. Pick on somebody my size.",
    "I like {T}. I'd let {T} hold my teeth.",
    "I'm in {T}'s corner. I brought a towel and everything.",
  ],
  vouchVirtuous: [
    "Round {r} was virtuous and {T} was in it. That's a winner, you hang on to them.",
    "{T} got us a virtuous one in round {r}. I'd carry {T} around the ring.",
    "{T} went the distance in round {r}. It was virtuous, so I clapped.",
    "Round {r} was a good one, virtuous, and that's {T}. You don't boo that.",
  ],
  vouchChecked: [
    "{B} checked {T}, and it said citizen. So that's nice, leave {T} alone.",
    "It said citizen on {T}, {B} read it. {B} reads good.",
  ],
  vouchIChecked: [
    "I checked {T} myself. Citizen. I'd fight anybody on that, slowly.",
  ],
  vouchCleared: [
    "{T} got voted in after three corrupt and no bell rang. So {T} ain't the Boss.",
    "We let {T} in the chair after three corrupt, and I'm still here. Ain't the Boss.",
  ],
  back: [
    "What {T} said. I was gonna say it, but {T} used all the words.",
    "I'm with {T}. I don't follow all of it, but I'm with {T}.",
    "{T}'s right. I can tell, 'cause my head stopped hurting.",
    "You tell 'em, {T}.",
  ],
  backAgainst: [
    "I'm in {T}'s corner, not {O}'s. No hard feelings, {O}, but put 'em up.",
    "{O} is wrong and {T} is right. I'm sweating, I hate picking.",
  ],
  needle: [
    "Hey, {T}, you ain't mob, are you? Okay, just asking.",
    "{T}, if it's you, you can tell me. I once told a guy my own strategy.",
    "I'm keeping my good eye on {T}. The other one's on {T} too, it just don't look it.",
    "Is it {T}? I keep thinking about it, and I don't think about much.",
    "I'd fight {T}. I'd lose, but I'd learn something.",
    "{T}, Sid says never trust a guy who bets on both corners.",
  ],
  needleCorrupt: [
    "{T}, remember round {r}? Corrupt? I remember it, and I don't remember my address.",
    "I'm still sore from round {r}, {T}. Corrupt ones get you in the knees.",
    "{T}, I had a dream about round {r}. It was corrupt, and you was in it.",
  ],
  needleApproved: [
    "{T}, you voted for round {r}, the corrupt one. Did you slip?",
    "You voted for round {r}, {T}? The corrupt one? Aw, {T}.",
  ],
  needleSilent: [
    "{T}, you never said about round {r}. I can wait, I got nowhere to be till '52.",
    "You can whisper round {r} to me, {T}. I got a bad ear anyway.",
  ],
  good: [
    "Virtuous! That's a good one, right?",
    "That's {K} virtuous. I'm running out of fingers I can bend.",
    "We won that one! I ain't used to it.",
    "Virtuous. I'm gonna hug somebody.",
    "Hey, look at that. The city got up.",
    "That's a good one. Ring the bell before something happens.",
  ],
  bad: [
    "Corrupt. Right in the ribs.",
    "That's {K} corrupt. I seen fights stopped for less.",
    "Aw, come on. It was going so nice.",
    "Corrupt. I'm okay, I'm okay, how many fingers?",
    "That one hurt, and I'm an expert.",
    "Throw in the towel, somebody. Not that one, I need that one.",
  ],
  gone: [
    "{T} went down like I do. Only I get up, mostly.",
    "I counted ten for {T}. I counted slow, too.",
    "Aw, {T}. I just learned your name.",
    "Is {T} okay? Somebody tell me {T}'s okay.",
  ],
  nom: [
    "I want {T}. {T}'s got a good stance.",
    "I'm picking {T}. I went eeny meeny, but I meant it.",
    "{T} for Commissioner. Everybody be nice.",
    "In this corner, {T}! That's all I got, please vote.",
    "Gimme {T}. If it's bad, I'll take the count.",
  ],
  nomVirtuous: [
    "I'm going with {T}. Round {r} was virtuous, so we do that again, right?",
    "{T}, 'cause of round {r}. That was virtuous, and I remembered it.",
    "{T} and round {r}, that was virtuous. You win one, you wear the same gloves.",
    "Same as round {r}, {T}. That was virtuous, so I ain't changing my shorts.",
  ],
  nomChecked: [
    "{T} got checked and it was citizen, so I pick {T}. That's strategy.",
    "Somebody looked at {T} and it's a citizen. That's good, 'cause I was guessing.",
  ],
  nomCleared: [
    "It can't be {T} that's the Boss, we seen that already. So I want {T}.",
    "{T} ain't the Boss. I know that one for sure, so I'm using it.",
  ],
  nomCorrupt: [
    "I pick {T}. Round {r} was corrupt, but everybody loses one, and I lost forty.",
  ],
  last: [
    "Down goes me.",
    "Tell Sid I went the distance.",
    "It's okay. I know how to fall.",
    "Eight... nine... aw, you know the rest.",
    "That's sixty-two.",
  ],
  conDrew: [
    "I said {d} corrupt in round {r}. I practiced it in the mirror the whole vote.",
    "I lied about round {r}. My ears was red the whole time and nobody looked.",
    "Round {r}, I told you {d} corrupt. That was my first good lie, so tell Sid.",
  ],
  conHanded: [
    "I never got {d} corrupt in round {r}. I just said it slow and you felt sorry for me.",
    "Round {r}, I fibbed on them cards. I threw that fight and nobody even paid me.",
  ],
  conCheckedMob: [
    "I said {T} was mob, and {T} was a citizen. I'm sorry, {T}, you want a sandwich?",
    "{T}'s paper said citizen, and I said mob. I read good that time, I just fibbed.",
  ],
  conCheckedCitizen: [
    "I said {T} was a citizen, and {T} was mob, same as me. We don't even hang out.",
  ],
  conPeeked: [
    "Them three cards in round {r}, I didn't say it true. I'm sleeping bad about it.",
  ],
  conAccuse: [
    "I said it was {T} in round {r}, and it wasn't. I had to say somebody.",
    "{T} didn't do nothing in round {r}. I knew it, and I said it anyway, and I feel sick.",
  ],
  conVouch: [
    "I said {T} was good people in round {r}. {T}'s mob, but still good people.",
    "I told you {T} was okay in round {r}. I meant okay to me.",
  ],
  conSilent: [
    "I didn't answer on round {r} 'cause I was scared I'd tell the truth.",
  ],
  conAccused: [
    "{P} said it was me in round {r}. I wrote it down, but I ain't mad.",
  ],
  conGrumble: [
    "Did we win? Nobody tells me nothing.",
    "My head hurts, and nobody even hit me.",
    "I had fun. I don't know what happened, but I had fun.",
    "Can we go again? I think I got the rules now.",
    "Sid said stay home. Sid's always right, that's the worst part.",
  ],
};
