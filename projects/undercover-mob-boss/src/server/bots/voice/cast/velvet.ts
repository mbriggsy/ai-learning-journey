import type { Script } from '../lines';

// Torch singer. Unhurried, "darling" and "sugar", several husbands, one piano.
export const velvet: Script = {
  drew32: [
    "Three corrupt cards, darling. I handed over two and threw one at the piano.",
    "I drew three corrupt, so I passed two. I've had better hands from ex-husbands.",
    "Three corrupt, and two went across. Even I can't make that sound pretty.",
    "Drew three corrupt, handed over two. That's not a hand, that's a divorce.",
    "All three were corrupt, sugar. I gave {C} two and my sympathy.",
    "Three corrupt in, two corrupt out. I've opened for worse acts, but not many.",
  ],
  drew22: [
    "Two corrupt, and I passed them both. The virtuous one hit the floor, and so did I.",
    "Two corrupt drawn, two corrupt handed over. Don't look at me like my second husband.",
    "Two corrupt came up and I sent both across. I never said it was my best number.",
  ],
  drew21: [
    "Two corrupt, one virtuous. I dropped a corrupt one and passed one of each.",
    "I drew two corrupt and passed one of each. Dinner, darling, and a choice.",
    "Two corrupt in my hand, sugar, and one of each went across. I even smiled.",
    "Drew two corrupt, passed one corrupt and one virtuous. The rest wasn't my verse.",
  ],
  drew21bad: [
    "I drew two corrupt and gave {C} one of each. {C} danced with the wrong one.",
    "Two corrupt drawn, one of each to {C}. I set the table, darling, I didn't order.",
    "Two corrupt, so I passed {C} one of each. Ask {C} where the virtuous one went.",
  ],
  drew21good: [
    "Drew two corrupt, passed one of each, and {C} hit the right note.",
    "Two corrupt drawn, one of each to {C}. Virtue won, and I do love an upset.",
  ],
  drew11: [
    "One corrupt in the three, and I passed one of each. Call it an audition.",
    "I drew one corrupt and handed over one of each. I wanted to see who'd flinch.",
    "One corrupt, two virtuous. I sent across one of each, because I like a little drama.",
  ],
  drew10: [
    "One corrupt, and I threw it out. Two virtuous went across, pressed and perfumed.",
    "I drew one corrupt and dropped it like my third husband. Handed over two virtuous.",
    "Just one corrupt, darling, and it never left my hand. I passed two virtuous.",
    "One corrupt in the bin, two virtuous across. I'm available for parades.",
  ],
  drew00: [
    "No corrupt at all, sugar. Three virtuous, passed two, and nearly fainted.",
    "Three virtuous cards. I handed over two and checked the deck for a pulse.",
    "Drew zero corrupt, passed two virtuous. I haven't been this lucky since the raid.",
    "Three virtuous, no corrupt. I passed two, and I want it in the program.",
  ],
  handed2: [
    "{M} handed me two corrupt cards. Flowers would have been nicer.",
    "Two corrupt, darling. I can sing either one, but they're both the blues.",
    "Both cards were corrupt. I closed my eyes and pointed, darling.",
    "I got two corrupt from {M}, and not so much as a note.",
    "Two corrupt cards, no virtuous. That's not a choice, that's a marriage.",
    "{M} passed me two corrupt. I've been stood up with more grace.",
  ],
  handed1: [
    "One of each, sugar. One corrupt, one virtuous, and all eyes on me.",
    "I was handed one corrupt and one virtuous. You saw which one got the encore.",
  ],
  handed1good: [
    "One corrupt, one virtuous. I played the virtuous one, so somebody clap.",
    "{M} gave me one of each, and I sent the corrupt one home alone.",
    "One of each, darling, and I picked virtue. Nobody tell my mother.",
    "I had one corrupt and one virtuous, and I chose virtue. I do take tips.",
  ],
  handed1bad: [
    "One of each, and I played the corrupt one. Go on, darling, boo.",
    "I had one corrupt and one virtuous. I played corrupt, and I've had better nights.",
  ],
  handed0: [
    "Two virtuous cards. I could have played that one with my eyes shut.",
    "{M} handed me two virtuous. Nobody's been that sweet to me in years.",
    "No corrupt, sugar, two virtuous. I hardly knew where to put my hands.",
    "Two virtuous, zero corrupt. Finally, a joint with a working spotlight.",
  ],
  checkedCitizen: [
    "I looked into {T}. Citizen, the poor lamb.",
    "{T} is a citizen. I checked, and I was almost disappointed.",
    "I had a look at {T}. Citizen, right down to the shoes.",
    "{T} came up citizen. Duller than I'd hoped, but I'll take it.",
  ],
  checkedMob: [
    "I checked {T}. Mob, darling, and not even the interesting kind.",
    "{T} is mob. I looked, and I've dated enough of them to know the file.",
    "I read {T}'s file. Mob, in very nice handwriting.",
    "{T} came up mob. I'd sing it, but nothing good rhymes.",
    "I checked {T} and it says mob. That's one dinner I won't be accepting.",
  ],
  peeked0: [
    "Next three are all virtuous. I'd kiss the deck if I knew where it had been.",
    "No corrupt in the next three, darling. Nobody breathe on them.",
  ],
  peeked1: [
    "One corrupt in the next three. I've worked rooms with worse odds.",
    "Next three hold one corrupt, two virtuous. Walk in like you own the place.",
  ],
  peeked2: [
    "Two corrupt in the next three, sugar. Choose your partner carefully.",
    "Next three hold two corrupt and one virtuous. The virtuous one looks lonely.",
  ],
  peeked3: [
    "Next three are all corrupt. I've seen funerals with better song lists.",
    "Three corrupt on top, darling. Whoever draws next, wear black.",
  ],
  silent: [
    "A lady doesn't discuss her cards.",
    "Ask me after the second show.",
    "I heard the question, sugar. It was a lovely question.",
    "I'm resting my voice, darling. On this subject especially.",
  ],
  accCorrupt: [
    "Round {r} went corrupt and {T} was on the bill. I always read the bill.",
    "{T}, darling, round {r} was corrupt, and there you were taking a bow.",
    "Round {r} was corrupt, it was sour, and {T} was in the band.",
    "Corrupt policy, round {r}, {T} in the spotlight. I've seen that act before.",
    "I'd trust {T}, but round {r} came out corrupt and I've been married before.",
  ],
  accCorruptMayor: [
    "{T} was Mayor in round {r} and it came out corrupt. The Mayor picks the song, sugar.",
    "Round {r} was {T}'s show, {T}'s cards, and it closed corrupt.",
  ],
  accCorruptComm: [
    "{T} had the last card in round {r}, and it was corrupt. Quite an encore.",
    "Round {r}, {T} played the closing number. Corrupt, and nobody danced.",
  ],
  accHandedMe: [
    "Round {r}. {T} handed me two corrupt cards and called it a duet.",
    "{T} gave me two corrupt in round {r}. I'm the singer, darling, not the songwriter.",
    "I got two corrupt from {T} in round {r}. I've had warmer gifts from landlords.",
    "Two corrupt cards in round {r}, darling, from {T}. I still have the thorns.",
    "{T} sent me out in round {r} with two corrupt and no band.",
  ],
  accGaveOne: [
    "Round {r}, I gave {T} one of each. {T} played corrupt without missing a beat.",
    "I handed {T} a virtuous card in round {r}. I'd love to know where it went.",
    "I gave {T} a choice in round {r}. {T} chose corrupt, and I chose to remember.",
    "One of each to {T} in round {r}, and out came corrupt. I know a deliberate wrong note.",
  ],
  accClash: [
    "Round {r}: {M} says {gave} corrupt, {C} says {got}. {T} is the one singing flat.",
    "{M} and {C} can't both be right about round {r}. My ear says {T} is off key.",
    "Two stories about round {r}, and I believe {O}. Sorry, {T}, darling.",
    "Round {r} gave us two love stories, and only one is true. {T}, darling, it's not yours.",
    "Round {r}: {M} says {gave} corrupt, {C} says {got}. {T} missed a beat, darling.",
  ],
  accClashMe: [
    "{T} and I remember round {r} differently. Mine has the truth in it.",
    "{T}'s story about round {r} isn't my story, darling. I was there, sober.",
    "{T} is lying about round {r}. It was a duet, sugar, and I know my part.",
    "Round {r}, {T} sang one thing and I sang another. I'm the one who knew the words.",
    "I don't mind a liar, {T}, but do it about your age. Not about round {r}.",
  ],
  accCheckedMob: [
    "{B} checked {T} and said mob. I'd like to hear the next verse, {T}.",
    "{B} says {T} is mob. I've left husbands over less, and on weekdays.",
    "{T} is mob, if you believe {B}. I believe {B}, sugar, so there we are.",
    "{B} looked at {T} and saw mob. I looked at {T} and saw a long drive upstate.",
    "{B} said mob, {T}. I'd say something clever, but I'm moving my purse.",
  ],
  accIChecked: [
    "I checked {T} in round {r}. Mob then, darling, and people don't change.",
    "I told you {T} is mob. I don't do encores, so listen this time.",
    "I've read {T}'s file, darling, back in round {r}. Mob, cover to cover.",
  ],
  accChecker: [
    "{T}'s little check doesn't move me. I've heard better lies through a hotel wall.",
    "{T} says there was a check in round {r}. My first husband said there was a yacht.",
  ],
  accApproved: [
    "{T} voted for round {r}, and it came out corrupt. You bought the ticket, darling.",
    "Round {r} was corrupt and {T} said yes to it. I've said yes to worse, but I paid for it.",
    "{T} approved corrupt round {r}. Love is blind, sugar, but voting shouldn't be.",
    "Round {r} went corrupt with {T}'s vote behind it. Thank you for your support.",
    "{T} voted yes on round {r}, and we got corrupt. That's how I met my third husband.",
  ],
  accIBlocked: [
    "I blocked round {r}. {T} approved it, and look what crawled out.",
    "{T} said yes to round {r} and I said no. It went corrupt, and I do like being right.",
  ],
  accDirty: [
    "Round {r}, {T} picked {N}, corrupt record and all. That's either love or business.",
    "{T} put up {N} in round {r}, after a corrupt policy. I know a rigged talent show.",
  ],
  accSilent: [
    "We asked {T} about round {r} and got silence. I know a forgotten lyric when I hear one.",
    "{T} wouldn't talk about round {r}. That's a long pause, darling, and not a pretty one.",
    "Round {r}, and {T} lost their voice. It's going around, sugar, among liars.",
  ],
  accPointed: [
    "{T} pointed at {X} in round {r}. I've seen that trick done with a rabbit.",
    "Round {r}, {T} went after {X}. Very loud, darling, for somebody so helpful.",
  ],
  accPointedMe: [
    "{T} pointed at me in round {r}. I point back, darling, and I have better nails.",
    "Round {r}, {T} tried to hang it on me. Sugar, that hook's taken.",
    "{T} named me in round {r}. I've been named in better scandals, {T}.",
  ],
  accCover: [
    "{T} gave us virtue in round {r}. My second husband bought me flowers, too.",
  ],
  accHunch: [
    "It's {T}. I can't prove it, but I couldn't prove it with my husbands either.",
    "I've got a feeling about {T}, and it's in a minor key.",
    "If {T} is clean, I'm a soprano.",
    "I'd like {T} to sing for us. In the police sense.",
  ],
  defend: [
    "Me, {T}? I've been accused by professionals.",
    "I've had worse reviews, darling, and from people who'd seen the show.",
    "{T}, if I were mob, I'd be better dressed.",
    "You want a villain, sugar, so you picked the one in sequins. That's lazy.",
    "I've done plenty wrong in this town, {T}. Not this.",
    "I sing for a living, {T}. If I had a secret, it'd be in the second verse.",
    "Point at me all night, darling. I'm used to a spotlight.",
  ],
  defDrew3: [
    "I drew three corrupt in round {r}. You find me the song that makes that virtuous.",
    "Round {r} was three corrupt cards, darling. I sing, I don't do miracles.",
  ],
  defHanded2: [
    "I was handed two corrupt in round {r}. I didn't write it, I just had to sing it.",
    "Both cards were corrupt in round {r}. Take it up with {O}, sugar.",
    "Two corrupt cards in round {r}, sugar. Even I couldn't sell a third.",
  ],
  defClash: [
    "{O} and I tell round {r} two ways. Mine's the one without the key change.",
    "Somebody's lying about round {r}, darling, and I was only ever standing next to it.",
    "I've told round {r} straight. If {O} wants another verse, {O} can write it.",
  ],
  defChecked: [
    "{B} says I'm mob. My second husband said I was a brunette.",
    "I'm no more mob than I am a natural blonde. That's a no, {B}.",
    "Mob, {B}? Sugar, I can't even keep a bandleader in line.",
    "{B} had a good long look at me, darling, and still got it wrong.",
  ],
  defApproved: [
    "{A} of us voted for round {r}, darling. I was just the best lit.",
    "I voted for round {r}, yes. I've also married twice for the wallpaper.",
  ],
  defVirtuous: [
    "Round {r} was virtuous and my name was on the poster. Nobody booed then.",
    "I gave you virtue in round {r}. I'd like to be judged on that and the lighting.",
  ],
  vouch: [
    "Leave {T} alone. I know a wrong note, and that isn't it.",
    "I'd let {T} hold my purse. Not the good one, but still.",
    "{T} is all right by me, and I'm hard to please.",
    "I'm with {T} tonight. Don't make me regret it, sugar.",
  ],
  vouchVirtuous: [
    "Round {r} came out virtuous with {T} on stage. I stay for acts like that.",
    "{T} gave us virtue in round {r}. That's one more than my husbands managed.",
    "{T} was up there for round {r}, and it was virtuous. I threw a rose.",
    "Round {r}, virtuous, and {T} didn't miss a note. Leave the act alone.",
  ],
  vouchChecked: [
    "{B} checked {T} and said citizen. That'll do for me, darling.",
    "{B} says {T} is a citizen. I'd ask for an autograph, but it's a citizen.",
  ],
  vouchIChecked: [
    "I checked {T} myself. Citizen, and I'd put it on the marquee.",
  ],
  vouchCleared: [
    "{T} got elected after three corrupt and the lights stayed on. Not the Boss, darling.",
    "We put {T} in the chair after three corrupt and kept breathing. Not the Boss, sugar.",
  ],
  back: [
    "{T} has the right of it. The rest of you are off key.",
    "I'm on {T}'s side of this one. The light's better over here.",
    "What {T} said, but slower and with a band.",
    "I believe {T}. It's a rare feeling and I'm enjoying it.",
  ],
  backAgainst: [
    "Between {T} and {O}, I'll take {T}. {O} is rushing the tempo.",
    "{O} is louder, but {T} is right. I've made a career out of knowing the difference.",
  ],
  needle: [
    "{T}, darling, breathe. It's only your reputation.",
    "If {T} gets elected, I want it noted I was at the bar.",
    "{T}, sugar, what would you say if you were lying? Just so I can compare.",
    "I'm not saying it's {T}. I'm just saying it slowly.",
    "I've saved {T} a seat. It's under a very bright lamp.",
    "{T} reminds me of my first husband. Charming, and then there was an inquest.",
  ],
  needleCorrupt: [
    "{T}, do hum us round {r} again. Corrupt, if you've lost the tune.",
    "I still think about you and round {r}, {T}. Corrupt things do linger.",
    "I was thinking of you, {T}. It was round {r}, it was corrupt, and it was raining.",
  ],
  needleApproved: [
    "You voted yes on round {r}, {T}. It ended corrupt, darling, in case you left early.",
    "Round {r} was corrupt, {T}, and you voted for it. Did you like the poster?",
  ],
  needleSilent: [
    "Still nothing about round {r}, {T}? I've known quieter men, but they were dead.",
    "{T}, darling, about round {r}. You can hum it, if the words are too hard.",
  ],
  good: [
    "Virtuous. I didn't know this town took requests.",
    "Well, hallelujah and pass the gin.",
    "A virtuous one, darling. Nobody touch anything.",
    "That's {K} virtuous. I could almost take my shoes off.",
    "Virtue, in this joint? Somebody check the pipes.",
    "Lovely. Now watch somebody ruin it.",
  ],
  bad: [
    "Corrupt. I know this song, and it doesn't get better at the chorus.",
    "That's {K} corrupt. I'm going to need a longer song and a stronger drink.",
    "Corrupt. Don't everybody confess at once.",
    "Oh, darling, no.",
    "That policy's as crooked as my bandleader, and he's in jail.",
    "Somebody here is humming along to that, and I'd like to know who.",
  ],
  gone: [
    "Goodnight, {T}. I've lost husbands with less fuss.",
    "I'll sing something for {T}. Not all of it, darling, it's late.",
    "Thank you, {T}. I look wonderful in black.",
    "There goes {T}, before the second act. I've had audiences like that.",
  ],
  nom: [
    "I'm asking {T} to dance. Vote yes or hold my coat.",
    "{T} for Commissioner. I've picked worse partners in worse light.",
    "My Commissioner is {T}. Don't make me sing for the votes.",
    "{T}, darling, you're on. Don't bow until it's over.",
    "I'm putting {T} in the chair. I've got a feeling and two aspirin.",
  ],
  nomVirtuous: [
    "Round {r} was virtuous with {T} up there, so I'm booking {T} again.",
    "{T} for Commissioner. Round {r} was virtuous, and I like a repeat performance.",
    "Same pair of shoes, same dance. {T}, because round {r} was virtuous.",
    "I'm calling {T} back on. Round {r} came out virtuous, and I like to end on applause.",
  ],
  nomChecked: [
    "{T} was checked and called a citizen. That's more than I ask of most dates.",
    "{T} was looked over and called a citizen. I'll take it, I've had less to go on.",
  ],
  nomCleared: [
    "{T} for Commissioner. We already know it's not the Boss, and that's my whole speech.",
    "{T}, darling. Whoever the Boss is, it isn't you, and that's practically romance.",
  ],
  nomCorrupt: [
    "I remember round {r}. I'm giving {T} a second number anyway.",
  ],
  last: [
    "Tell the band to keep playing.",
    "Not the dress, darling. Anything but the dress.",
    "I always said I'd die on stage. I meant it as a complaint.",
    "Somebody pay the piano player. I was never going to.",
    "Well, that's my cue. It's early, but that's my cue.",
  ],
  conDrew: [
    "Round {r}, I told you {d} corrupt. Darling, I made that up between breaths.",
    "My round {r} hand was pure fiction. Nobody even asked for the sheet music.",
    "That round {r} story was a lie, sugar. I've sold worse songs to fuller houses.",
  ],
  conHanded: [
    "Round {r}, I said I was handed {d} corrupt. I said it beautifully, and it was a lie.",
    "I lied about round {r}, darling. It was the best thing I sang all night.",
  ],
  conCheckedMob: [
    "I said {T} was mob. {T} was a citizen, and I'd send flowers if I were sorry.",
    "{T} was never mob, darling. I sang it in a low key, and you all believed me.",
  ],
  conCheckedCitizen: [
    "I told you {T} was a citizen. {T} was mob, darling, and a lovely colleague.",
  ],
  conPeeked: [
    "Those three cards I saw in round {r}? I hummed a number and you wrote it down.",
  ],
  conAccuse: [
    "I pointed at {T} in round {r}. {T} was innocent, but the light was so good.",
    "{T} never did a thing in round {r}. I just wanted to see you all turn your heads.",
  ],
  conVouch: [
    "I vouched for {T} in round {r}. I knew exactly what {T} was, darling.",
    "I told you {T} was all right in round {r}. All right for us, darling, not for you.",
  ],
  conSilent: [
    "I kept quiet about round {r}. You'd have kept quiet too, if you'd seen it.",
  ],
  conAccused: [
    "{P} pointed at me in round {r}. I'm writing a song about it, and it isn't kind.",
  ],
  conGrumble: [
    "I've had better nights in worse clubs.",
    "That's the last time I sit down with any of you until tomorrow.",
    "I'm going home to lie down. For once, just the one kind.",
    "Somebody owes me a drink, and I'm not fussy who.",
    "I'd like my evening back, darling, and my gloves.",
  ],
};
