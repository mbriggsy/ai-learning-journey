import type { Script } from '../lines';

// Night-shift nurse, hour fourteen. Clinical, exhausted, everyone's a patient.
export const gauze: Script = {
  drew32: [
    "Three corrupt cards. I treated one and discharged two to {C}.",
    "I drew three corrupt and passed two. There was nothing we could do.",
    "All three corrupt. I handed over two, and I'd like someone to tell the family.",
    "Drew three corrupt, passed two. I've seen healthier things in a jar.",
    "Three corrupt, two handed over. It presented that way when I got here.",
    "I had three corrupt cards, so two went to {C}. Save your questions for the doctor.",
  ],
  drew22: [
    "I drew two corrupt and passed both. It's hour fourteen and I pulled the wrong one.",
    "Two corrupt drawn, two corrupt handed over. Yes, I discarded the healthy one.",
    "Two corrupt, and both went across. I'll be filling out a form about it.",
  ],
  drew21: [
    "Two corrupt, one virtuous. I removed one corrupt and passed one of each.",
    "Drew two corrupt, passed one of each. Textbook, and I've read the textbook.",
    "Two corrupt cards in the draw. I sent across one of each and washed my hands.",
    "I drew two corrupt, and one of each left the room. It's on the chart.",
  ],
  drew21bad: [
    "I drew two corrupt and gave {C} one of each. The virtuous one was alive when I left it.",
    "Two corrupt drawn, one of each to {C}. The patient was stable until then.",
    "Two corrupt, so I passed {C} one of each. What happened next wasn't on my shift.",
  ],
  drew21good: [
    "Two corrupt drawn, one of each passed, and {C} saved it. I may sit down.",
    "I drew two corrupt and gave {C} one of each. {C} took the right one. Rare, that.",
  ],
  drew11: [
    "One corrupt, two virtuous. I passed one of each to test {C}'s reflexes.",
    "Drew one corrupt and handed over one of each. It was a diagnostic.",
    "I had one corrupt and passed one of each. I wanted to see if it was contagious.",
  ],
  drew10: [
    "One corrupt, removed cleanly. I passed two virtuous.",
    "I drew one corrupt, cut it out, and passed two virtuous. No complications.",
    "One corrupt card, disposed of. Two virtuous went across, both breathing.",
    "Drew one corrupt, passed two virtuous. That's the first good news since Thursday.",
  ],
  drew00: [
    "No corrupt. Three virtuous, two passed, and I checked it twice in case it was the fatigue.",
    "Three virtuous cards. I passed two and nobody had to be sedated.",
    "Zero corrupt, two virtuous passed. I've never seen a chart like it.",
    "Drew three virtuous, handed over two. Perfectly healthy, which is how it starts.",
  ],
  handed2: [
    "Two corrupt cards. It was dead when it reached me.",
    "{M} gave me two corrupt. I called it at the table.",
    "I was handed two corrupt. You don't pick a treatment for that, you pick a priest.",
    "Both corrupt. I'd have asked for a second opinion, but nobody's allowed to talk.",
    "{M} handed me two corrupt and left the room, medically speaking.",
    "Two corrupt, no virtuous. I made it comfortable.",
  ],
  handed1: [
    "I was handed one corrupt, one virtuous. The rest is on the chart.",
    "One of each. One corrupt, one virtuous, no allergies noted.",
  ],
  handed1good: [
    "One corrupt, one virtuous. I kept the one with a pulse.",
    "{M} gave me one of each. I discarded the corrupt one and washed up to the elbow.",
    "One of each, and I enacted the virtuous one. It wasn't surgery.",
    "I had one corrupt and one virtuous. The virtuous one pulled through.",
  ],
  handed1bad: [
    "I had one of each and played the corrupt one. We lose some.",
    "One corrupt, one virtuous, and I played corrupt. I know, it's in my file.",
  ],
  handed0: [
    "Two virtuous. I barely had to look up.",
    "{M} handed me two virtuous. A healthy delivery, both of them.",
    "No corrupt, two virtuous cards. I'm told this is what sleep feels like.",
    "Two virtuous cards. I'd like that on my record next to the other thing.",
  ],
  checkedCitizen: [
    "I examined {T}. Citizen, with a clean bill of health.",
    "{T} is a citizen. Nothing wrong there a bath won't fix.",
    "Results for {T}: citizen. You can put your shirt back on.",
    "I checked {T}. Citizen. No further tests.",
  ],
  checkedMob: [
    "{T}'s results came back. Mob, and it's not the treatable kind.",
    "I examined {T}. Mob. I'm sorry, there's no nice way to say it.",
    "{T} is mob. You may want to sit down, and not next to {T}.",
    "I checked {T}. Mob, advanced stage.",
    "{T}: mob. I've told people worse, but they were already asleep.",
  ],
  peeked0: [
    "Next three are all virtuous. Remarkable recovery.",
    "No corrupt in the next three cards. I'm as surprised as you'll be.",
  ],
  peeked1: [
    "Next three: one corrupt, two virtuous. The prognosis is fair.",
    "There's one corrupt in the next three. Operable.",
  ],
  peeked2: [
    "Next three: two corrupt, one virtuous. Guarded condition.",
    "Two corrupt in the next three. I'd want a very steady hand on that.",
  ],
  peeked3: [
    "Next three are all corrupt. Notify the next of kin.",
    "Three corrupt on top. I'm not going to say it'll only sting.",
  ],
  silent: [
    "That's confidential.",
    "I can't discuss that. You're not family.",
    "I've been awake since yesterday. Ask me later.",
    "No comment. Visiting hours are over.",
  ],
  accCorrupt: [
    "Round {r}, corrupt, and {T} was in the room. {T} is often in the room.",
    "Cause of death, round {r}: corrupt policy. Last seen with {T}.",
    "I keep going back to round {r}'s chart. Corrupt, and {T} signed it.",
    "{T} was attending in round {r} when it went corrupt. I'd like that noted.",
    "Round {r} was corrupt with {T} on duty. One is bad luck, but I don't believe in luck.",
  ],
  accCorruptMayor: [
    "{T} was Mayor in round {r}, and it came out corrupt. Infections start upstream.",
    "Round {r}, Mayor {T}, corrupt. I trace things back to the source.",
  ],
  accCorruptComm: [
    "{T} was Commissioner in round {r}. Corrupt, and those were the last hands to touch it.",
    "Round {r}, {T} made the final cut. It was corrupt, and we lost the patient.",
  ],
  accHandedMe: [
    "Round {r}. {T} handed me two corrupt cards and asked me to save it.",
    "{T} passed me two corrupt in round {r}. It arrived cold.",
    "I got two corrupt from {T} in round {r}. Somebody packed that ambulance.",
    "{T} referred two corrupt cards to me in round {r}. That's called dumping a patient.",
    "Round {r}, two corrupt from {T}, no history, no warning. I've had better handovers.",
  ],
  accGaveOne: [
    "I gave {T} one of each in round {r}. {T} pulled the plug on the good one.",
    "Round {r}: one corrupt, one virtuous, to {T}. Only the corrupt one made it out.",
    "{T} had a virtuous card in round {r}. I handed it over myself, and it was fine.",
    "I left {T} with a healthy card in round {r}. I turned my back, and it was corrupt.",
  ],
  accClash: [
    "Round {r}: {M} says {gave} corrupt, {C} says {got}. I think {T}'s chart is forged.",
    "The two histories for round {r} don't match. I believe {O}'s, not {T}'s.",
    "{M} and {C} describe two different patients in round {r}. I'd examine {T} first.",
    "Round {r} has two charts for one patient. {T} filled out the wrong one on purpose.",
    "{O} remembers round {r} clearly. {T} remembers it like someone with a lawyer.",
  ],
  accClashMe: [
    "{T}'s account of round {r} doesn't match mine. I take notes for a living.",
    "{T} is lying about round {r}. I was there, and I was the sober one.",
    "Round {r}: two stories, mine and {T}'s. I'd have {T}'s memory looked at.",
    "I know what I saw in round {r}. {T} may be running a temperature.",
    "{T} and I were both on duty in round {r}. Only one of us falsified the notes.",
  ],
  accCheckedMob: [
    "{B} examined {T}, and the result was mob. I wouldn't wait for it to spread.",
    "{B}'s report on {T} says mob. I'd isolate.",
    "{T} tested positive for mob, according to {B}. I'd wash anything {T} touched.",
    "{B} ran the test on {T}, and it came back mob. There's no second test.",
    "Mob, {T}, per {B}. I'm sorry, was someone supposed to tell you gently?",
  ],
  accIChecked: [
    "I examined {T} in round {r}, and it was mob. That doesn't clear up on its own.",
    "I've told you {T}'s results. Mob. I'm not going to say it louder, people are sleeping.",
    "Round {r}, I looked at {T} under a good light. Mob, and I don't misread those.",
  ],
  accChecker: [
    "I'd like to see {T}'s paperwork on that check. I've seen better forged by children.",
    "{T}'s check in round {r} reads like a sick note. I don't accept sick notes.",
  ],
  accApproved: [
    "{T} consented to round {r}, and it was corrupt. I have the signature.",
    "Round {r} went corrupt. {T} voted for it, and now {T} has a headache, I suppose.",
    "{T} approved round {r}, and it came out corrupt. That's a symptom.",
    "You said yes to round {r}, {T}, and it was corrupt. I'm not angry, I'm writing it down.",
    "{T} signed off on round {r}. Corrupt, and I'd like to know what {T} was taking.",
  ],
  accIBlocked: [
    "I voted against round {r}. {T} voted for it, and it died corrupt on the table.",
    "Round {r}: I blocked, {T} approved, the city got corrupt. Those are my notes.",
  ],
  accDirty: [
    "{T} chose {N} in round {r}, with a corrupt policy on the chart. That's malpractice.",
    "Round {r}, {T} reopened the wound with {N}. It was already infected, corrupt.",
  ],
  accSilent: [
    "I asked where it hurts, and {T} wouldn't say. Round {r}, for the record.",
    "{T} wouldn't discuss round {r}. People only do that when they've swallowed something.",
    "{T} refused to answer on round {r}. I've written 'uncooperative' and underlined it.",
  ],
  accPointed: [
    "{T} accused {X} in round {r}. In my ward, the one shouting usually did it.",
    "Round {r}, {T} diagnosed {X} from across the room. I'd check the doctor.",
  ],
  accPointedMe: [
    "{T} accused me in round {r}. I've been bitten by patients with more evidence.",
    "Round {r}, {T} pointed at me. I've noted it, and I've noted {T}.",
    "Round {r}, {T} blamed the nurse. They always blame the nurse.",
  ],
  accCover: [
    "Round {r} was virtuous, and {T} was charming about it. So is a mild fever.",
  ],
  accHunch: [
    "It's {T}. I can't show you a chart, but I've done this a long time.",
    "Something's wrong with {T}. I'd keep {T} overnight.",
    "I'd start with {T}. You always start with the one who says they're fine.",
    "My guess is {T}. I've guessed on less sleep and been right.",
  ],
  defend: [
    "If I wanted this city dead, {T}, it would've been quieter.",
    "I'm not mob. I'm just tired, and they look the same.",
    "You're upset, {T}, and that's normal. You're also wrong.",
    "I've been on my feet fourteen hours. When would I do a conspiracy?",
    "I've held hands with murderers, {T}. They were more polite about it.",
    "Your diagnosis is wrong. I'd ask who trained you.",
    "It's not me. I'll wait while you check your notes.",
  ],
  defDrew3: [
    "Round {r} was three corrupt cards. I'm a nurse, not a miracle.",
    "I drew three corrupt in round {r}. It was that way when it came in.",
  ],
  defHanded2: [
    "I was handed two corrupt in round {r}. Ask {O} what happened before I got there.",
    "Two corrupt cards in round {r}. You don't blame the morgue for the crash.",
    "Both were corrupt in round {r}. I did everything I could, which was one thing.",
  ],
  defClash: [
    "{O}'s memory of round {r} is not my memory. I'd have that looked at.",
    "My notes on round {r} haven't changed. I'd check who keeps editing theirs.",
    "{O} was confused in round {r}. I see it a lot around three in the morning.",
  ],
  defChecked: [
    "{B} says I'm mob. I'd like the lab to run {B} next.",
    "{B}'s result on me is wrong. It happens when you make it up.",
    "{B} mixed up the samples. I'm not mob, I'm anemic.",
    "{B} examined me for about a second, and I'd like it back. I'm not mob.",
  ],
  defApproved: [
    "{A} of us approved round {r}. If it's catching, we've all got it.",
    "I approved round {r}, yes. I also said the last one would live.",
  ],
  defVirtuous: [
    "Round {r} was virtuous, and I was in the room. Put that on my chart.",
    "My round {r} was virtuous. You're thinking of some other patient.",
  ],
  vouch: [
    "{T} is fine. I've seen sick, and that isn't it.",
    "Let {T} rest. You're treating the wrong patient.",
    "I'd let {T} hold the clipboard.",
    "{T} is clean as far as I can tell, and I can usually tell.",
  ],
  vouchVirtuous: [
    "{T} was there in round {r}, and it came out virtuous. Good hands, I'd say.",
    "Round {r} was virtuous with {T} on duty. I'd schedule {T} again.",
    "Round {r}, virtuous, {T} attending. I don't see many of those walk out.",
    "{T} helped in round {r}, and the patient lived. That was virtuous, for the record.",
  ],
  vouchChecked: [
    "{B} examined {T}. Citizen. I'd close the file.",
    "{T} came back clean from {B}. Citizen, so find another patient.",
  ],
  vouchIChecked: [
    "I ran {T}'s tests myself. Citizen. I don't sign things I haven't read.",
  ],
  vouchCleared: [
    "{T} was elected after three corrupt and nobody died. {T} is not the Boss.",
    "We elected {T} after three corrupt, and our hearts kept going. {T} isn't the Boss.",
  ],
  back: [
    "I concur with {T}. That's a medical opinion.",
    "{T} is making sense, or I'm very tired. Possibly both.",
    "Listen to {T}. I'd say it again, but I'm rationing.",
    "I'm on {T}'s side here. Everyone else can take two and lie down.",
  ],
  backAgainst: [
    "I'd believe {T} before {O}. {O} needs fluids and a better story.",
    "{T} is lucid. {O} I'd keep in overnight.",
  ],
  needle: [
    "{T}, on a scale of one to ten, how guilty are we feeling?",
    "I'm keeping {T} under observation. It's routine.",
    "{T}, when you lie, is it a sharp pain or more of a dull ache?",
    "I'd love to see {T}'s chart. I bet someone's spilled something on it.",
    "Don't get up, {T}. I'm just checking whether you would.",
    "{T}, are you taking anything I should know about? A bribe, for instance.",
  ],
  needleCorrupt: [
    "How's round {r} healing, {T}? Corrupt ones tend to scar.",
    "{T}, I still have round {r}'s chart by the bed. Corrupt, in your handwriting.",
    "{T}, does it hurt when I press on round {r}? It was corrupt, so it should.",
  ],
  needleApproved: [
    "{T}, you voted for round {r}, and it was corrupt. Do you smell toast?",
    "{T}, about your vote in round {r}. Corrupt, and I'd avoid operating machinery.",
  ],
  needleSilent: [
    "{T}, you can still tell me about round {r}. I won't tell the doctor.",
    "Any feeling yet about round {r}, {T}? No? I'll come back at two and wake you.",
  ],
  good: [
    "Virtuous. We have a pulse.",
    "That's {K} virtuous. I'd call the family, but let's not get excited.",
    "Oh, a good one. I don't know the procedure for that.",
    "Virtuous. The patient opened one eye.",
    "It's virtuous. I'm smiling, this is what it looks like.",
    "Stable, for now. Nobody bump the bed.",
  ],
  bad: [
    "Corrupt. I'll get the mop.",
    "That's {K} corrupt. We should talk about making the city comfortable.",
    "Corrupt. Time of death, just now.",
    "It's spreading.",
    "Corrupt. I'd like to say I'm shocked, but I used that up in March.",
    "Well, that's infected.",
  ],
  gone: [
    "{T}'s gone. I'd like that chair now, if {T}'s done with it.",
    "That's {T}, then. I'm not doing the paperwork.",
    "I can't do anything for {T}. I've got an aspirin, but it's mine.",
    "Nobody move {T}. It buys me ten minutes off my feet.",
  ],
  nom: [
    "I'm nominating {T}. I need someone with steady hands and no plans.",
    "{T} for Commissioner. Please vote quickly, my feet hurt.",
    "I'd like {T} in the room. If it goes wrong, at least I'll know who it was.",
    "{T}, you're up. Wash your hands first.",
    "My choice is {T}. I've trusted worse people with sharper things.",
  ],
  nomVirtuous: [
    "{T}, please. Round {r} was virtuous, and I like to repeat what works.",
    "{T} for Commissioner. Virtuous in round {r}, no side effects.",
    "Same treatment as round {r}, please. It was virtuous, so I'd like {T} again.",
    "{T}, since round {r} came out virtuous. I don't change a dose that's working.",
  ],
  nomChecked: [
    "{T} was tested and called a citizen. That's all the paperwork I need.",
    "{T} is a citizen, by examination. I'll take that over charm.",
  ],
  nomCleared: [
    "{T} can't be the Boss, we've seen that. I'm prescribing {T}.",
    "{T} has been ruled out as the Boss. That's all medicine is, ruling things out.",
  ],
  nomCorrupt: [
    "{T} was there for round {r}, yes, corrupt. I believe in second opinions. Once.",
  ],
  last: [
    "Finally. Eight hours.",
    "Somebody water the plant at the nurses' station.",
    "Write down the time. Everyone always forgets the time.",
    "I'd have used a smaller needle.",
    "Don't call the doctor. He's asleep, and he's worse.",
  ],
  conDrew: [
    "I said {d} corrupt in round {r}. I altered the chart.",
    "My round {r} report was false. Nobody ever reads the chart, that's the trouble.",
    "Round {r}, I told you {d} corrupt. That was the sedative talking, and I gave it to you.",
  ],
  conHanded: [
    "I wasn't handed {d} corrupt in round {r}. I just have a trustworthy uniform.",
    "Round {r}, I lied about what I was handed. You said thank you, nurse.",
  ],
  conCheckedMob: [
    "I diagnosed {T} as mob. {T} was a perfectly healthy citizen.",
    "There was never anything wrong with {T}. I just said 'mob' in my work voice.",
  ],
  conCheckedCitizen: [
    "I gave {T} a clean bill of health. {T} was mob, and I've lost my license before.",
  ],
  conPeeked: [
    "I made up those three cards in round {r}. You all took it with water.",
  ],
  conAccuse: [
    "I accused {T} in round {r}. There was nothing wrong with {T} at all.",
    "{T} was fine in round {r}. I needed the bed.",
  ],
  conVouch: [
    "I signed off on {T} in round {r}. I'd seen the X-rays, and I signed anyway.",
    "I told you {T} was healthy in round {r}. I didn't say healthy for whom.",
  ],
  conSilent: [
    "I said round {r} was confidential. It was more of a confession.",
  ],
  conAccused: [
    "{P} accused me in round {r}. {P}'s next shot will be done by the student.",
  ],
  conGrumble: [
    "I gave up a nap for this.",
    "I'm back on shift in an hour, and I'll have more fun there.",
    "I've seen people make better decisions under gas.",
    "Everyone drink some water. That's all I have left to give.",
    "I'm writing 'natural causes' and going home.",
  ],
};
