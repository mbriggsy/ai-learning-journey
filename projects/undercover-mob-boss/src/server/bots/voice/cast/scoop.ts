import type { Script } from '../lines';

// Newsie, nineteen, desperate for a byline. Talks in headlines, loves a scandal.
export const scoop: Script = {
  drew32: [
    "Morning edition: three corrupt drawn, two handed over. Weather's bad too.",
    "Mayor draws three corrupt, passes two! That's me, I'm the Mayor.",
    "Three corrupt, and I handed {C} two. You can print that, my name's got two O's.",
    "EXTRA! Three corrupt cards, two passed, one kid having a terrible day.",
    "Here's your headline: three corrupt, two to {C}, and no survivors.",
    "I drew three corrupt and passed two. I'd bury that story, but there's too many of us here.",
  ],
  drew22: [
    "Two corrupt drawn, both passed. A correction will run on page nine.",
    "I had two corrupt and I passed two corrupt. Don't put that on the front page.",
    "Rookie mistake rocks City Hall: two corrupt drawn, two corrupt passed.",
  ],
  drew21: [
    "Two corrupt drawn, one of each passed. That's the whole story, and it's a good one.",
    "MAYOR PLAYS FAIR: two corrupt in hand, one of each handed over.",
    "I drew two corrupt, tossed one, passed one of each. You heard it here first.",
    "Two corrupt, and {C} got one of each. My sources are me.",
  ],
  drew21bad: [
    "Two corrupt, one of each to {C}. What {C} did next will shock you!",
    "I drew two corrupt and gave {C} one of each. {C} buried the good one on page nine.",
    "SCANDAL: {C} got one of each from my two corrupt, and picked the ugly one.",
  ],
  drew21good: [
    "Two corrupt, one of each to {C}, and {C} picks virtue! Hold the front page!",
    "HERO COMMISSIONER: I drew two corrupt, passed one of each, and {C} did the rest.",
  ],
  drew11: [
    "One corrupt, two virtuous, and I passed one of each. It's called a sting operation.",
    "I drew one corrupt and gave {C} one of each. I was hoping for a story.",
    "One corrupt drawn, one of each passed. This reporter wanted to see {C} sweat.",
  ],
  drew10: [
    "ONE CORRUPT CARD DUMPED! I did it, and {C} gets two virtuous.",
    "I drew one corrupt and spiked it. Two virtuous went to press.",
    "One corrupt drawn, zero passed. {C} got two virtuous, and I want a statue.",
    "Local kid finds one corrupt card, throws it in harbor. Two virtuous passed.",
  ],
  drew00: [
    "NO CORRUPT AT ALL! Three virtuous, two passed, reporter faints!",
    "Three virtuous cards, and I passed two. My editor's never going to believe it.",
    "I drew zero corrupt and passed two virtuous. It's a slow news day, and I love it.",
    "Miracle on Main Street: three virtuous drawn, two handed over.",
  ],
  handed2: [
    "COMMISSIONER ROBBED: {M} hands over two corrupt, nothing else!",
    "Two corrupt cards. That's not a story, that's a hostage note.",
    "{M} gave me two corrupt. I'm quoting {M} on that, and it's not flattering.",
    "I got two corrupt from {M}. Read all about it, it's short.",
    "Both corrupt! Exclusive! I'd rather have had the puzzle page.",
    "TWO CORRUPT, NO CHOICE, says kid who was there. I'm the kid.",
  ],
  handed1: [
    "One corrupt, one virtuous. Those are the facts, and I checked the spelling.",
    "I got one of each. That's on the record, and you all saw the ending.",
  ],
  handed1good: [
    "One of each, and I picked virtue! Get my good side!",
    "KID SAVES CITY: one corrupt, one virtuous, corrupt one never had a chance.",
    "{M} gave me one of each, and I went virtuous. That's V, I, R, me.",
    "One corrupt, one virtuous. I ran the good one, and my mother's buying ten copies.",
  ],
  handed1bad: [
    "I had one of each and played the corrupt one. No comment, no photos.",
    "KID BLOWS IT: one corrupt, one virtuous, corrupt enacted. I wrote it up myself.",
  ],
  handed0: [
    "Two virtuous cards! It practically wrote itself!",
    "{M} hands me two virtuous. Front page, big picture, both of us grinning.",
    "No corrupt, two virtuous. Boring! I'll take it!",
    "Two virtuous, zero corrupt. I had nothing to do with it, but print my name anyway.",
  ],
  checkedCitizen: [
    "EXCLUSIVE: {T} is a citizen. I went in hoping for a scandal.",
    "I dug into {T}. Citizen, and I've lost my headline.",
    "{T} is a citizen. I checked, and I've got nothing, not even a nickname.",
    "My report on {T}: citizen. It'll run on page twelve, by the hat ads.",
  ],
  checkedMob: [
    "{T} IS MOB! I've waited my whole career to yell that.",
    "I dug into {T}, and it's mob. Two inches tall, right across the front page.",
    "Sources say {T} is mob. The source is me, I looked.",
    "EXTRA! {T} is mob! Get it while {T}'s still in the room!",
    "I checked {T}. Mob, and I'll need that chair moved away from mine.",
  ],
  peeked0: [
    "Tomorrow's news today: next three cards, all virtuous!",
    "NO CORRUPT IN NEXT THREE. I'd bet my bicycle, and I love that bicycle.",
  ],
  peeked1: [
    "Forecast: next three cards, one corrupt, two virtuous. Mostly sunny.",
    "I saw the next three. One corrupt, so it's a small scandal at worst.",
  ],
  peeked2: [
    "Next three: two corrupt, one virtuous. That's bad for you and great for papers.",
    "STORM WARNING: two corrupt in the next three. Developing.",
  ],
  peeked3: [
    "NEXT THREE ALL CORRUPT. I'm using the big letters we save for war.",
    "Three corrupt on top. I've already written the obituary, want to hear it?",
  ],
  silent: [
    "I don't reveal my sources.",
    "No comment. Gee, that feels terrible from this side.",
    "Buy a paper tomorrow.",
    "That's off the record. So's this.",
  ],
  accCorrupt: [
    "Round {r}, corrupt, and who's in the photo? {T}!",
    "CAUGHT IN CORRUPT ROUND {r}: {T}! I wrote it already, it's got a drawing.",
    "Round {r} went corrupt with {T} in office. Your response, {T}, in one word or less?",
    "I've got a corrupt policy in round {r} and I've got {T} at the scene. That's page one.",
    "Follow the ink, folks. Round {r}, corrupt, {T}.",
  ],
  accCorruptMayor: [
    "CORRUPT ROUND {r}, MAYOR BLAMED: it's {T}. The Mayor gets the biggest letters.",
    "{T} was Mayor for corrupt round {r}. I don't make the news, I just yell it.",
  ],
  accCorruptComm: [
    "Commissioner {T} files round {r}, and it's corrupt. That's {T}'s byline.",
    "Round {r}: last hands on that corrupt policy were {T}'s. I want a photo of those hands.",
  ],
  accHandedMe: [
    "I WAS FRAMED: {T} hands me two corrupt in round {r}. First person, tears, the works.",
    "Round {r}, {T} gives me two corrupt. That's my source, that's my witness, that's me.",
    "{T} slipped me two corrupt in round {r}. I've had cleaner tips from the harbor.",
    "{T} handed me two corrupt in round {r}! I'm nineteen! I've got a whole life!",
    "KID STUCK WITH TWO CORRUPT in round {r}. Police want {T}, I want {T} too.",
  ],
  accGaveOne: [
    "I gave {T} one of each in round {r}. VIRTUOUS CARD VANISHES, and I'm asking {T}!",
    "Round {r}, {T} had a virtuous card, I know, I delivered it. I deliver for a living.",
    "{T} picks corrupt in round {r}, with a good one in hand! I handed it over myself!",
    "{T} got one of each from me in round {r} and ran the corrupt one! Who edits {T}?",
  ],
  accClash: [
    "Round {r}: {M} says {gave} corrupt, {C} says {got}. Page one: {T} lied.",
    "Two quotes on round {r}, and they don't match. I'm running {O}'s and roasting {T}'s.",
    "{M} and {C} at odds over round {r}! This paper is backing {O}, not {T}.",
    "TWO TALES OF ROUND {r}! One's true, one's {T}'s!",
    "I compared notes on round {r}. {O}'s add up, {T}'s have a coffee ring and a lie.",
  ],
  accClashMe: [
    "{T} and I disagree on round {r}. Only one of us has a notebook, and it's me.",
    "RETRACT IT, {T}! That's not how round {r} went, and I was the other one there!",
    "{T}'s round {r} story has holes in it. I'd never file that, and I file anything.",
    "I was THERE in round {r}! {T}'s version is what we call the funny pages!",
    "TWO SIDES TO ROUND {r}: mine, and {T}'s, which is a lie!",
  ],
  accCheckedMob: [
    "{B} checked {T}, and it's MOB! Why isn't anybody running?",
    "Confirmed by {B}: {T} is mob. I only need one source on a good day.",
    "UNMASKED: {T}! It's mob, {B} looked! I've got chills and a deadline!",
    "It's official, {T} is mob, {B} saw it! Somebody hold my bag!",
    "{B} says {T} is mob! Any last words for the readers, {T}?",
  ],
  accIChecked: [
    "Follow-up to my round {r} story: {T} is STILL mob!",
    "I broke this in round {r}! {T}, mob! Doesn't anybody read?",
    "See my round {r} exclusive: {T}, mob! It's the best thing I've done, please read it!",
  ],
  accChecker: [
    "{T}'s check from round {r} smells like a planted story. I've planted some.",
    "I'm not printing {T}'s check. I print anything, so think about that.",
  ],
  accApproved: [
    "WHO VOTED FOR CORRUPT ROUND {r}? {T}! I've got the count, and I've got gum.",
    "Round {r} was corrupt, and {T} voted yes. Speak into the hat, {T}.",
    "Who let corrupt round {r} through? {T} did, with a vote, in public!",
    "{T}, you endorsed round {r}. Corrupt! Even my paper doesn't endorse that!",
    "Corrupt round {r}, brought to you by {T}'s vote! It says so on the masthead!",
  ],
  accIBlocked: [
    "I voted no on round {r}, {T} voted yes. GUESS WHO'S SMART, and it's not {T}.",
    "KID WARNED CITY about round {r}! {T} approved it anyway, and it's corrupt!",
  ],
  accDirty: [
    "{T} picked {N} in round {r}, after a corrupt policy! That's a pattern!",
    "Round {r}: {T} brings back {N}, scandal and all. Corrupt sells, but gee, {T}.",
  ],
  accSilent: [
    "NO COMMENT on round {r}, says {T}. You know what we do with that? Print it.",
    "I asked {T} about round {r}. Nothing! That's the best quote I've had all night.",
    "Round {r}, and {T} slammed the door on the press! That's my foot in it!",
  ],
  accPointed: [
    "{T} blamed {X} in round {r}. Who's {T} covering for? Read on!",
    "BLAME GAME IN ROUND {r}: {T} on {X}. I smell a second story under the first one.",
  ],
  accPointedMe: [
    "{T} accused me in round {r}! Me! I'm supposed to write it, not be in it!",
    "Round {r}, {T} runs a smear on this paper. This paper bites back, {T}.",
    "{T} blamed me in round {r}! I've never been in the paper before, and it's for THAT?",
  ],
  accCover: [
    "Round {r} was virtuous, says {T}'s publicity department. I'm digging anyway.",
  ],
  accHunch: [
    "I've got no proof on {T}. That's never stopped a newspaper.",
    "It's {T}. Call it a hunch, call it journalism, same thing.",
    "ANONYMOUS TIP: it's {T}. Okay, it's me, I'm anonymous.",
    "I've already set the type for {T}. It'd be a real pain to change it now.",
  ],
  defend: [
    "Me? I'm nineteen, {T}! I live over a laundry!",
    "I demand a retraction, {T}. Front page, same size letters.",
    "KID INNOCENT, SAYS KID. That's running whether you like it or not.",
    "Check your facts, {T}. I never do, and I can still tell.",
    "I'm not mob. I'd have written about it by now, I can't keep anything in!",
    "That's libel, {T}, or slander. One of them's when you say it.",
    "You can't kill the story, {T}, 'cause there isn't one!",
  ],
  defDrew3: [
    "It was three corrupt in round {r}! What was I supposed to pass, the sports page?",
    "I drew three corrupt in round {r}. That's not a scandal, that's math!",
  ],
  defHanded2: [
    "I got two corrupt in round {r}! Get a picture of me being the victim!",
    "Two corrupt in round {r}. I'm just the delivery kid, go ask {O} who wrote it.",
    "TWO CORRUPT in round {r}, folks! I picked the one with fewer typos!",
  ],
  defClash: [
    "{O}'s got round {r} wrong. I'd call it fiction, but fiction gets edited.",
    "I stand by my story on round {r}. My editor doesn't, but I do.",
    "{O}'s round {r} is a rewrite! Mine's the original, it's got my gum on it!",
  ],
  defChecked: [
    "{B} says I'm mob? {B}'s got one source, and it's {B}!",
    "HOAX! {B} never printed the proof, 'cause there isn't any!",
    "{B}'s printing lies, and that's MY job! I'm not mob!",
    "MOB? {B} got the wrong kid! There's nine of us on this corner!",
  ],
  defApproved: [
    "{A} people voted for round {r}! Why's my picture the big one?",
    "Sure, I voted for round {r}. I was promised a story, and boy, I got one.",
  ],
  defVirtuous: [
    "Round {r}, virtuous, featuring me! Nobody clipped that one out, huh?",
    "I was in round {r}, and that was virtuous. It ran on page thirty, thanks a lot.",
  ],
  vouch: [
    "{T}'s clean. It kills me to say it, there's no headline in it.",
    "I'll vouch for {T}. On the record, spell it right.",
    "This paper officially endorses {T}. We've been wrong eleven times.",
    "Leave {T} alone! Go chase a real story!",
  ],
  vouchVirtuous: [
    "{T} was in on round {r}, and it was virtuous. I ran the photo myself.",
    "GOOD NEWS SHOCKS CITY: round {r}, virtuous, {T} on the scene.",
    "Round {r}, virtuous, and {T} was on the scene! That's a hero, that's a two-column hero!",
    "{T}'s got a virtuous policy from round {r}. What've you got, I'm asking for print?",
  ],
  vouchChecked: [
    "{B} checked {T}: citizen. That's confirmed, so quit yelling, that's my job.",
    "CLEARED: {T}, by {B}! Citizen! It's a small headline, but it's a nice one!",
  ],
  vouchIChecked: [
    "I investigated {T} personally. Citizen! I had to throw out a great headline.",
  ],
  vouchCleared: [
    "{T} got elected after three corrupt, and no Boss popped out! NOT THE BOSS!",
    "Three corrupt, {T} in the chair, and no big finish! So {T}'s NOT the Boss!",
  ],
  back: [
    "I'm with {T}! Quote me! Somebody finally quote me!",
    "{T}'s got it! That's the lede, everything else is ads!",
    "What {T} said, in capital letters.",
    "I'm printing {T}'s side. It's better, and it's shorter.",
  ],
  backAgainst: [
    "FEUD ROCKS CITY: {T} and {O}! This paper's got its money on {T}!",
    "{T} right, {O} wrong! That's it, that's the whole front page!",
  ],
  needle: [
    "{T}, any truth to the rumor I'm about to start?",
    "{T}, I'm writing a profile. Would you say you're 'shifty' or 'evasive'?",
    "How do you spell your name, {T}? It's for the arrest story, if there is one.",
    "MYSTERY DEEPENS: who is {T}? I haven't got a story yet, but I've got the title.",
    "I've got a file on {T}. It's mostly doodles, but they're suspicious doodles.",
    "{T}, look over here a second. No reason, I just need a photo that looks guilty.",
  ],
  needleCorrupt: [
    "{T}, it's the anniversary of corrupt round {r}, sort of. Any words for the fans?",
    "They're still buying copies of round {r}, {T}. Corrupt sells, thanks for that.",
    "{T}, I'm doing a look back at round {r}. Is it 'corrupt' or 'very corrupt'?",
  ],
  needleApproved: [
    "{T}, you voted for corrupt round {r}. Our readers want to know: huh?",
    "VOTER REGRETS ROUND {r}? You tell me, {T}, it was corrupt and I've got a pencil!",
  ],
  needleSilent: [
    "{T}, still waiting on that round {r} quote. I'm going to start making it up.",
    "Day whatever, still no word from {T} on round {r}. The public is getting snacks.",
  ],
  good: [
    "VIRTUOUS! Oh, that's a big one, that's a picture and everything!",
    "That's {K} virtuous! I need more exclamation points, we're running out!",
    "Good news! We don't even have a page for good news!",
    "Virtuous! Extra, extra, somebody did their job!",
    "CITY NOT DOOMED YET. I'll take it!",
    "Hot dog! Virtuous!",
  ],
  bad: [
    "Corrupt! That's awful, that's two cents a copy, but it's awful!",
    "That's {K} corrupt! At this rate they'll own the paper!",
    "CITY HALL STINKS, say people with noses.",
    "Corrupt! Nobody move, I'm doing a sketch!",
    "Oh boy. Oh, that's going above the fold.",
    "Corrupt! One of you's getting a very mean headline!",
  ],
  gone: [
    "{T}, gone at this very table! Oh gee, I'm sorry, it just came out!",
    "I'm doing the obituary. Did {T} have any hobbies, besides this?",
    "EXTRA! No more {T}! I'd ask for a quote, but, you know.",
    "Page one for {T}. It's what {T} would've wanted, I'm pretty sure.",
  ],
  nom: [
    "I'm picking {T}! You heard it here first, 'cause I'm the one saying it!",
    "BREAKING: {T} for Commissioner! Details never!",
    "I want {T}. Win or lose, it's a heck of a story.",
    "This paper endorses {T}! Vote yes, then vote again if they let you!",
    "{T}, you're on the front page. Fix your collar.",
  ],
  nomVirtuous: [
    "BACK IN OFFICE: {T}! Round {r} was virtuous, and the public loves a sequel!",
    "I'm running {T} again. Round {r} was virtuous, best issue we ever sold.",
    "By popular demand, it's {T}! Virtuous in round {r}, and still available!",
    "{T}! Round {r} was virtuous, and I want the exclusive on the next one!",
  ],
  nomChecked: [
    "{T} was checked, and it said citizen! That's a fact, and I barely use those!",
    "CITIZEN FOR COMMISSIONER: {T}! Checked, and I didn't make up a word!",
  ],
  nomCleared: [
    "PROVEN NOT THE BOSS: {T} for Commissioner! It's not a slogan, it's just true!",
    "It's {T}! Not the Boss! That's the closest thing to a fact in this whole town!",
  ],
  nomCorrupt: [
    "COMEBACK OF THE YEAR: {T}! Sure, round {r} was corrupt, but everybody loves a comeback!",
  ],
  last: [
    "Tell my editor I finally got the front page!",
    "Spell it right! Two O's!",
    "Wait, wait, I haven't got my ending!",
    "I want a bigger picture than the hat ad!",
    "STOP THE PRESSES! No, really, stop!",
  ],
  conDrew: [
    "CORRECTION: round {r}, I said {d} corrupt. Total bunk, best thing I ever wrote!",
    "I made up my round {r} cards! Nobody fact-checks the kid!",
    "FAKE STORY FOOLS TABLE: I lied about round {r}, and you bought the late edition too!",
  ],
  conHanded: [
    "I said they handed me {d} corrupt in round {r}. Made it up, five stars, says me!",
    "ROUND {r} HOAX REVEALED! By me! I'm the hoax!",
  ],
  conCheckedMob: [
    "I printed that {T} was mob. {T} was a citizen, and boy, did that issue sell.",
    "{T}'s file said citizen, and I ran it as mob! Nobody asked to see the file!",
  ],
  conCheckedCitizen: [
    "I wrote that {T} was a citizen. {T}'s mob, {T}'s my editor!",
  ],
  conPeeked: [
    "Those three cards in round {r}? I made up the forecast, same as the weather.",
  ],
  conAccuse: [
    "I smeared {T} in round {r}. Innocent! Biggest letters I ever used, too!",
    "{T} didn't do it in round {r}! I knew! It just had such a ring to it!",
  ],
  conVouch: [
    "This paper endorsed {T} in round {r}. This paper is owned by the mob.",
    "Remember my nice piece on {T} in round {r}? It was a paid advertisement!",
  ],
  conSilent: [
    "I didn't comment on round {r}, and nobody chased it! You people should read more!",
  ],
  conAccused: [
    "{P} went after me in round {r}. I'm running {P}'s school photo.",
  ],
  conGrumble: [
    "I'm writing all this down, and everybody looks bad but me.",
    "WORST NIGHT IN CITY HISTORY, says kid who was there.",
    "My editor's going to say I'm too close to the story. I was IN the story!",
    "Letters to the editor can go straight in the river.",
    "One more game! I still haven't got a headline that'll fit!",
  ],
};
