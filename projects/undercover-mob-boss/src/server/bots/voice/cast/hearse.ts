import type { Script } from '../lines';

// Undertaker. Formal, consoling, quietly measuring you. Business has never been better.
export const hearse: Script = {
  drew32: [
    "Three corrupt cards. I laid one to rest and passed two.",
    "I drew three corrupt and handed over two. My condolences to {C}.",
    "All three were corrupt. I sent two across with a moment of silence.",
    "Three corrupt, and two went to {C}. No flowers, please.",
    "It is my duty to report three corrupt drawn, two passed. The family has been told.",
    "I drew three corrupt cards and passed two. I have dressed it as well as I can.",
  ],
  drew22: [
    "I drew two corrupt and passed two corrupt. I buried the wrong one.",
    "Two corrupt drawn, both handed over. The virtuous card went too soon.",
    "Two corrupt, and I sent the pair. It is the kind of error one takes to the grave.",
  ],
  drew21: [
    "Two corrupt, one virtuous. I buried a corrupt one and passed one of each.",
    "I drew two corrupt and passed one of each. It was a dignified transfer.",
    "Two corrupt were drawn, and one of each was passed. The rest I leave to the living.",
    "I had two corrupt, and {C} received one of each. May they rest.",
  ],
  drew21bad: [
    "I drew two corrupt and gave {C} one of each. The virtuous one did not survive.",
    "Two corrupt drawn, one of each to {C}. I am very sorry for the virtuous one's loss.",
    "I drew two corrupt and passed {C} one of each. {C} attended to the burial.",
  ],
  drew21good: [
    "I drew two corrupt and passed one of each. {C} chose life, which costs me money.",
    "Two corrupt, one of each to {C}, and virtue pulled through. How refreshing.",
  ],
  drew11: [
    "One corrupt among the three. I passed one of each, to observe {C}'s character.",
    "I drew one corrupt and passed one of each. I like to know who I'm fitting.",
    "One corrupt, two virtuous. I passed one of each and stood back respectfully.",
  ],
  drew10: [
    "One corrupt, interred. I passed two virtuous.",
    "I drew one corrupt and closed the lid on it. {C} received two virtuous.",
    "One corrupt card, gone to a better place. Two virtuous went to {C}.",
    "I drew one corrupt and passed two virtuous. A small service was held.",
  ],
  drew00: [
    "No corrupt. Three virtuous, two passed, and nobody died.",
    "I drew three virtuous and passed two. I scarcely knew how to behave.",
    "Zero corrupt cards, and two virtuous passed. I shall have to lay off the gravedigger.",
    "Three virtuous, and I passed two. I have not smiled at work since the flood.",
  ],
  handed2: [
    "{M} brought me two corrupt cards. They were gone before I arrived.",
    "I was handed two corrupt. I chose the one that would look best in an open casket.",
    "Two corrupt, no virtuous. There was only the matter of which to bury.",
    "Both corrupt. I am used to being called after it is too late.",
    "I received two corrupt from {M}. I did ask whether anyone had a pulse.",
    "Two corrupt cards. One pays one's respects and picks.",
  ],
  handed1: [
    "I was handed one corrupt and one virtuous. The rest is a matter of public record.",
    "One of each lay before me, one corrupt, one virtuous. I shall say no more.",
  ],
  handed1good: [
    "One corrupt, one virtuous. I buried the corrupt one, and I dug deep.",
    "{M} gave me one of each. I let the virtuous one live, against my own interests.",
    "I had one of each and enacted the virtuous one. No condolences are necessary.",
    "One corrupt, one virtuous. The corrupt one is in the ground, and it was a short service.",
  ],
  handed1bad: [
    "I had one of each and enacted the corrupt one. I shall wear black, as I was going to.",
    "One corrupt, one virtuous, and I chose the corrupt. I grieve with you.",
  ],
  handed0: [
    "Two virtuous cards. There was simply nothing for me to do.",
    "{M} passed me two virtuous. I felt almost overdressed.",
    "No corrupt, two virtuous. A birth, for once.",
    "I was handed two virtuous. I kept my hat on, out of habit.",
  ],
  checkedCitizen: [
    "I looked in on {T}. Citizen, and in fine condition.",
    "{T} is a citizen. I have put the tape measure away.",
    "I examined {T}. A citizen, at peace with the world.",
    "{T} is a citizen. I have cancelled the lilies.",
  ],
  checkedMob: [
    "I have looked into {T}. Mob, I'm sorry to say, and I have a box in that size.",
    "{T} is mob. I offer my sympathies, and a deposit scheme.",
    "I examined {T}. Mob, and rather far along.",
    "It falls to me to tell you that {T} is mob.",
    "I looked into {T}. Mob, so I have penciled in Thursday.",
  ],
  peeked0: [
    "The next three cards are all virtuous. Business will be dreadful.",
    "There is no corrupt in the next three. I may take up gardening.",
  ],
  peeked1: [
    "The next three hold one corrupt. Expect a small funeral, if any.",
    "One corrupt lies in the next three, between two virtuous. Tread softly.",
  ],
  peeked2: [
    "Two corrupt lie in the next three. I would dress for the occasion.",
    "The next three are two corrupt and one virtuous. I have ordered extra chairs.",
  ],
  peeked3: [
    "The next three are all corrupt. I offer a group rate.",
    "Three corrupt cards await us. I shall start digging.",
  ],
  silent: [
    "I must respect the privacy of the deceased.",
    "I would rather not speak ill of the cards.",
    "Let us observe a moment of silence. A long one.",
    "Some things are best left buried.",
  ],
  accCorrupt: [
    "Round {r} passed away corrupt. {T} was at the bedside.",
    "We are gathered here because of round {r}. It was corrupt, and {T} was present.",
    "I do not wish to upset {T}. But round {r} was corrupt, and {T} was there at the end.",
    "Round {r}, corrupt, survived by {T}. Survived rather well, I thought.",
    "{T} stood over round {r} when it went corrupt. I notice who doesn't weep.",
  ],
  accCorruptMayor: [
    "{T} was Mayor in round {r}, and we buried it corrupt. The Mayor opens the coffin.",
    "Round {r} was corrupt, under Mayor {T}. The rot generally starts at the head.",
  ],
  accCorruptComm: [
    "{T} was Commissioner in round {r}, and it was corrupt. Last to see it alive, I believe.",
    "Round {r} was laid out corrupt, by {T}'s own hand. The work was very neat.",
  ],
  accHandedMe: [
    "Round {r}. {T} delivered two corrupt cards to me, both quite cold.",
    "{T} left two corrupt cards on my step in round {r}. I usually get a telephone call.",
    "I was given two corrupt by {T} in round {r}. I only bury them, I don't bring them in.",
    "Two corrupt cards arrived from {T} in round {r}. I had not even lit the candles.",
    "{T} sent me two corrupt in round {r}, without so much as a hymn.",
  ],
  accGaveOne: [
    "I gave {T} one of each in round {r}. {T} buried the wrong one, still warm.",
    "I passed {T} a living virtuous card in round {r}. It is missed.",
    "I offered {T} a choice in round {r}. {T} came back corrupt, and without a hat.",
    "{T} was given one of each in round {r}. Only the corrupt one came home.",
  ],
  accClash: [
    "Round {r}: {M} says {gave} corrupt, {C} says {got}. {T} wrote the false obituary.",
    "Two accounts of how round {r} died. I am inclined to exhume {T}'s.",
    "I have heard both eulogies for round {r}. {O}'s was sincere, and {T}'s was not.",
    "Round {r} left two wills, and they disagree. I believe {T}'s is the forgery.",
    "{O} spoke plainly of round {r}. {T} spoke like someone hoping not to be dug up.",
  ],
  accClashMe: [
    "{T} remembers round {r} otherwise. I was there, and I am paid to remember.",
    "I regret to say {T} is lying about round {r}. I seldom use the word near mourners.",
    "{T} and I do not agree on round {r}. I have never had a complaint before.",
    "We both attended round {r}, {T} and I. Only one of us is telling the family the truth.",
    "I am sorry, but {T}'s account of round {r} is false. I was at the graveside.",
  ],
  accCheckedMob: [
    "{B} looked into {T} and found mob. Shall I bring the car around?",
    "{B} has told us {T} is mob. I have taken the liberty of measuring.",
    "{T} is mob, on {B}'s word. I have cleared my Thursday.",
    "{B} has pronounced {T} mob. I merely handle what comes after.",
    "It is mob, {T}. {B} has said so, and I have brought the longer tape.",
  ],
  accIChecked: [
    "I looked into {T} in round {r}. It was mob, and it has not passed.",
    "I told you in round {r} that {T} is mob. I only offer that service once, usually.",
    "{T} is mob. I saw it in round {r}, and I have good eyes for the end of things.",
  ],
  accChecker: [
    "{T} claims a check in round {r}. I have heard better from widows.",
    "I do not trust {T}'s check. I have seen that expression carved on a cheap angel.",
  ],
  accApproved: [
    "{T} voted for round {r}, and it went corrupt. {T} should at least send a wreath.",
    "Round {r} was corrupt. {T} gave it a blessing, and I heard the amen.",
    "{T} approved round {r}. It is corrupt now, and there is no returning the box.",
    "{T} is down as a pallbearer for round {r}. It was corrupt, and you voted to carry it.",
    "Round {r} was corrupt, and {T} voted for it. I sent the flowers, {T}, and the bill.",
  ],
  accIBlocked: [
    "I voted against round {r}. {T} voted for it, and I got the business anyway.",
    "{T} approved round {r}, and I did not. It went corrupt, and I was already in black.",
  ],
  accDirty: [
    "{T} chose {N} in round {r}, over a corrupt policy still settling in the ground.",
    "In round {r}, {T} dug up {N} again. That name was already buried corrupt.",
  ],
  accSilent: [
    "{T} would not speak of round {r}. In my work, only one side of the room is that quiet.",
    "We asked {T} about round {r}. I have had more conversation from the back of the car.",
    "Round {r} was mentioned, and {T} fell silent. I nearly reached for my hat.",
  ],
  accPointed: [
    "{T} accused {X} in round {r}. The loudest mourner is often in the will.",
    "In round {r}, {T} was eager to bury {X}. I ask who bought the shovel.",
  ],
  accPointedMe: [
    "{T} accused me in round {r}. I never forget a face, or a collar size.",
    "In round {r}, {T} spoke ill of me. People are kinder when they need a plot.",
    "{T} named me in round {r}. I have added a small charge.",
  ],
  accCover: [
    "Round {r} was virtuous, and {T} accepted the thanks. A nice wreath hides a great deal.",
  ],
  accHunch: [
    "I believe it is {T}. The dead tell me nothing, but they do lean.",
    "I have a feeling about {T}. Usually I have to wait for the telephone.",
    "It is {T}, I think. I would not say it at the graveside, but we aren't there yet.",
    "I keep a plot open, and I keep thinking of {T}.",
  ],
  defend: [
    "I bury people, {T}. I do not create the demand.",
    "I am not mob. They are merely excellent customers.",
    "I forgive you, {T}. I say that to everyone, eventually.",
    "You are mistaken, {T}. Grief takes people in different ways.",
    "I have been in this trade forty years, and no one has complained yet.",
    "A black suit is not a confession, {T}.",
    "I bear you no ill will, {T}. Are you a six foot, or just over?",
  ],
  defDrew3: [
    "I drew three corrupt in round {r}. I do funerals, not resurrections.",
    "There were three corrupt in round {r}. It was gone before it reached me.",
  ],
  defHanded2: [
    "I was handed two corrupt in round {r}. One does not blame the undertaker.",
    "Both cards were corrupt in round {r}. Kindly direct your sorrow to {O}.",
    "In round {r}, both had passed before I touched them. Two corrupt, side by side.",
  ],
  defClash: [
    "{O} tells round {r} differently. I would not have that read aloud at a service.",
    "My account of round {r} is carved in stone. I had it done at cost.",
    "{O} and I part ways on round {r}. Everyone parts ways with me, in time.",
  ],
  defChecked: [
    "{B} says I am mob. {B} is not well, and I have a brochure.",
    "I am sorry to contradict {B}, but the report of my guilt is premature.",
    "{B} is mistaken. I am not mob, I am only dressed for it.",
    "I hold no grudge against {B}. I hold a reservation.",
  ],
  defApproved: [
    "{A} of us voted for round {r}. I can seat the whole party.",
    "I did approve round {r}. We have all stood at the wrong grave.",
  ],
  defVirtuous: [
    "Round {r} was virtuous, and I was part of it. It was the talk of the mortuary.",
    "I helped bring you a virtuous policy in round {r}. I ask only to be remembered.",
  ],
  vouch: [
    "{T} is a decent soul. I would give {T} the good handles.",
    "Leave {T} be. There is time enough for that.",
    "I would trust {T} to carry a corner.",
    "I speak well of {T}, and {T} isn't even dead.",
  ],
  vouchVirtuous: [
    "Round {r} came out virtuous with {T} in office. I would have that engraved.",
    "{T} was there when round {r} turned out virtuous. I seldom see one walk away.",
    "{T} saw round {r} safely through. It was virtuous, and I went home unpaid.",
    "Round {r} was virtuous, and {T} was there. I would let {T} read at my own service.",
  ],
  vouchChecked: [
    "{B} looked into {T} and found a citizen. Let the poor soul rest.",
    "{T} is a citizen, as {B} has told us. May we all be so well spoken of.",
  ],
  vouchIChecked: [
    "I looked into {T} myself. Citizen, and I have seen a great many people very still.",
  ],
  vouchCleared: [
    "{T} was elected after three corrupt, and we all lived. {T} is not the Boss.",
    "After three corrupt, {T} took office, and I was not needed. So {T} is not the Boss.",
  ],
  back: [
    "{T} has said it beautifully. Please be seated.",
    "I stand with {T}. I will also stand behind {T}, if it comes to that.",
    "I would listen to {T}, while one still can.",
    "{T} is right. Let us bow our heads and move on.",
  ],
  backAgainst: [
    "I believe {T} over {O}. {O} may take it up with me later, as everyone does.",
    "{T} speaks the truth. {O} speaks as though the lid were closing.",
  ],
  needle: [
    "{T}, have you given any thought to oak?",
    "I have a lovely spot under a tree, {T}. No hurry.",
    "I was just thinking of {T}. It is usually a bad sign for {T}.",
    "Are you comfortable, {T}? I ask professionally.",
    "{T}, do you prefer lilies, or something that hides a smell?",
    "I like {T}. I like everyone, sooner or later.",
  ],
  needleCorrupt: [
    "I still visit round {r}, {T}. Corrupt, and nobody leaves flowers but me.",
    "{T}, round {r} was corrupt. I have had it carved, with your name rather large.",
    "{T}, I drove past round {r} this morning. Corrupt, still, and rather overgrown.",
  ],
  needleApproved: [
    "You voted for round {r}, {T}, and it was corrupt. I sent you a card, did it arrive?",
    "{T}, you gave round {r} your vote. It was corrupt, and I kept your ribbon.",
  ],
  needleSilent: [
    "{T}, you may speak of round {r} whenever you are ready. That is what the couch is for.",
    "You need not speak of round {r}, {T}. I can usually tell from the hands.",
  ],
  good: [
    "Virtuous. I am happy for you all. Financially, it's a blow.",
    "That is {K} virtuous. I have sent the hearse in for a wash.",
    "A virtuous one. The city sat up, and I dropped my hat.",
    "How lovely. I will put the shovel down.",
    "Virtuous. I had already written the eulogy, but I can keep it.",
    "Good news. I never know what to wear for that.",
  ],
  bad: [
    "Corrupt. I am sorry for your loss.",
    "That is {K} corrupt. I am ordering in bulk.",
    "Corrupt. Would anyone like a moment alone with it?",
    "The city is looking pale. I do have a tint for that.",
    "Corrupt. It is what the city would not have wanted.",
    "I will get my coat. I am always getting my coat.",
  ],
  gone: [
    "I measured {T} on the way in. I like to be ready.",
    "{T} looks very natural. I have hardly started.",
    "Do come and see {T}. We open at nine, and there will be ham.",
    "A quiet word for {T}. And a small invoice.",
  ],
  nom: [
    "I nominate {T}. I will walk in front, slowly.",
    "{T} for Commissioner. It is an honor, and I have done nicer ones.",
    "I would be obliged if {T} would sit beside me. Most people wait.",
    "My choice is {T}. I have a good feeling, and I seldom get those.",
    "{T}, if you please. We will all be very brave about it.",
  ],
  nomVirtuous: [
    "I nominate {T}. Round {r} was virtuous, and I like a client who returns.",
    "{T}, once more. Round {r} was virtuous, and I was quite moved.",
    "I would have {T} again. Round {r} was virtuous, and nobody required my services.",
    "{T}, in memory of round {r}. It was virtuous, and it is fondly remembered.",
  ],
  nomChecked: [
    "{T} was looked into and found a citizen. I nominate {T} with a clear conscience.",
    "{T} is a citizen, I am told. That is a comfort, and comfort is my whole trade.",
  ],
  nomCleared: [
    "{T} is not the Boss. We are all still breathing, so I nominate {T}.",
    "It has been shown that {T} is not the Boss. I ask {T} to take my arm.",
  ],
  nomCorrupt: [
    "I nominate {T}. Round {r} was corrupt, but I believe in life after that.",
  ],
  last: [
    "At last, a staff discount.",
    "I would have used better wood.",
    "Do keep the receipts.",
    "Please, no speeches. I have heard them all.",
    "No, no. I'll drive myself.",
  ],
  conDrew: [
    "In round {r}, I said {d} corrupt. That was a lie, and I delivered it in a black tie.",
    "I regret to inform you my round {r} cards were a fabrication. I do not regret it much.",
    "I lied about round {r}. You were all so quiet, I took it for respect.",
  ],
  conHanded: [
    "I told you I was handed {d} corrupt in round {r}. That story may now be laid to rest.",
    "I lied about round {r}. People never question a man with a shovel.",
  ],
  conCheckedMob: [
    "I pronounced {T} mob. {T} was a citizen, and I had already sold the plot.",
    "{T} was a citizen all along. I said mob, and lowered my eyes, and you wept.",
  ],
  conCheckedCitizen: [
    "I told you {T} was a citizen. {T} is mob, and my oldest account.",
  ],
  conPeeked: [
    "The three cards I described in round {r} were invented. The solemn tone was real.",
  ],
  conAccuse: [
    "I accused {T} in round {r}. {T} was blameless, and just my standard length.",
    "{T} had done nothing in round {r}. I accused out of professional restlessness.",
  ],
  conVouch: [
    "I spoke well of {T} in round {r}. One does, for colleagues.",
    "I praised {T} in round {r}. I would do it again, for the usual fee.",
  ],
  conSilent: [
    "I asked for a moment of silence over round {r}. It was for the truth.",
  ],
  conAccused: [
    "{P} accused me in round {r}. I have moved {P} nearer the road.",
  ],
  conGrumble: [
    "I have attended livelier wakes.",
    "Thank you all for coming. The exit is to your left, in more ways than one.",
    "I shall see you all again. That is rather the point of me.",
    "It was a lovely service, badly run.",
    "In lieu of flowers, please learn to play.",
  ],
};
