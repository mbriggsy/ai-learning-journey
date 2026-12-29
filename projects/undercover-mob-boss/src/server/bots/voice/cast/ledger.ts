import type { Script } from '../lines';

// Bookkeeper. Itemises, corrects, files. Outrage expressed only in columns.
export const ledger: Script = {
  drew32: [
    "Cards drawn: three corrupt. Cards passed: two corrupt.",
    "For the record, I drew three corrupt and passed two. The sum is regrettable.",
    "Three corrupt received, two corrupt forwarded. I kept no copies.",
    "I drew three corrupt and passed two. There was no column for hope.",
    "Three of three were corrupt, so {C} received two. I'd call that a trend.",
    "Drew three corrupt, passed two. I've audited casinos with better returns.",
  ],
  drew22: [
    "I drew two corrupt and passed both. The virtuous card was written off in error.",
    "Two corrupt in, two corrupt out. I'm aware of how that balances.",
    "Two corrupt drawn, two corrupt passed. I've drafted my own reprimand.",
  ],
  drew21: [
    "Two corrupt, one virtuous. I discarded one corrupt and passed one of each.",
    "Drawn: two corrupt. Passed: one of each, and I have nothing to add.",
    "I drew two corrupt and passed one of each. The figures are final.",
    "Two corrupt drawn, one of each passed. I'd initial that.",
  ],
  drew21bad: [
    "I drew two corrupt and passed {C} one of each. The discrepancy is {C}'s.",
    "Two corrupt drawn, one of each to {C}. One virtuous card is unaccounted for.",
    "Two corrupt, so I passed {C} one of each. I'd like an itemized explanation.",
  ],
  drew21good: [
    "I drew two corrupt and passed one of each. {C} chose correctly, which I've noted.",
    "Two corrupt drawn, one of each to {C}, one virtuous enacted. It reconciles.",
  ],
  drew11: [
    "I drew one corrupt and passed one of each. It was a spot audit of {C}.",
    "One corrupt, two virtuous. I passed one of each, as a control.",
    "Drew one corrupt, passed one of each. I accept that this invites questions.",
  ],
  drew10: [
    "One corrupt drawn, one corrupt discarded, two virtuous passed. Tidy.",
    "I drew one corrupt and struck it from the books. Two virtuous went to {C}.",
    "One corrupt, disposed of. Two virtuous delivered, no signature required.",
    "Drew one corrupt, passed two virtuous. I may take a longer lunch.",
  ],
  drew00: [
    "Zero corrupt. I drew three virtuous, passed two, and checked my addition.",
    "Three virtuous cards, two passed. I assume it's a clerical error.",
    "I drew no corrupt cards and passed two virtuous. I'd frame it, but frames cost money.",
    "Corrupt cards drawn: zero. I passed two virtuous and felt something, briefly.",
  ],
  handed2: [
    "I received two corrupt cards. I processed one.",
    "{M} forwarded two corrupt. There was no third box to tick.",
    "Received from {M}: two corrupt, zero virtuous, no cover letter.",
    "Both cards were corrupt. I chose alphabetically.",
    "Two corrupt cards. I can only file what I'm given.",
    "I was handed two corrupt by {M}. I've kept the envelope.",
  ],
  handed1: [
    "Received: one corrupt, one virtuous. The outcome is already public.",
    "I was handed one of each. I have it down in ink.",
  ],
  handed1good: [
    "Received one corrupt, one virtuous, and enacted the virtuous. That's the job.",
    "{M} passed me one of each. I enacted the virtuous one within office hours.",
    "One of each. I weighed them for no time at all and went virtuous.",
    "I had one corrupt and one virtuous. The corrupt one has been shredded.",
  ],
  handed1bad: [
    "I received one of each and enacted the corrupt one. I'll be reviewing my process.",
    "One corrupt, one virtuous, and I enacted corrupt. I see the problem.",
  ],
  handed0: [
    "Two virtuous cards received. No decision was required, so I made none.",
    "{M} passed me two virtuous. I sent it through with a small nod.",
    "Corrupt cards received: zero. I had two virtuous and an easy afternoon.",
    "I was handed two virtuous. Everything balances, which worries me.",
  ],
  checkedCitizen: [
    "I've audited {T}. Citizen, with receipts.",
    "{T} is a citizen. I found nothing but an overdue library book.",
    "Audit of {T} complete. Citizen, no further action.",
    "I checked {T}. Citizen, and very poorly organized.",
  ],
  checkedMob: [
    "I've audited {T}. Mob, and it wasn't even well hidden.",
    "{T} is mob. I've underlined it once, which for me is shouting.",
    "Finding on {T}: mob. I'll be moving my chair.",
    "I checked {T}. Mob, page one, first line.",
    "Audit of {T}: mob. I'd recommend closing the account.",
  ],
  peeked0: [
    "The next three cards contain zero corrupt. I counted again for pleasure.",
    "Next three: all virtuous. Kindly don't spend it all at once.",
  ],
  peeked1: [
    "The next three cards contain one corrupt. That's within tolerance.",
    "Next three: one corrupt, two virtuous. Budget accordingly.",
  ],
  peeked2: [
    "The next three cards contain two corrupt. I'd advise caution and a pencil.",
    "Next three: two corrupt, one virtuous. The forecast is poor.",
  ],
  peeked3: [
    "The next three cards are all corrupt. I've double-checked, and I'm sorry I did.",
    "Next three: three corrupt. I have no recommendations.",
  ],
  silent: [
    "I decline to answer. Please note the time.",
    "That figure isn't available.",
    "I'll respond in writing.",
    "No comment, and I'd like that spelled correctly.",
  ],
  accCorrupt: [
    "Round {r}: corrupt. Officials present: {T}, and I only read what's written.",
    "{T}'s name appears beside a corrupt policy in round {r}. I've circled it.",
    "I've reviewed round {r}. Corrupt, and {T} was a signatory.",
    "Exhibit one is round {r}, corrupt. Exhibit two is {T}, who was there.",
    "The books say round {r} was corrupt under {T}. I don't argue with books.",
  ],
  accCorruptMayor: [
    "{T} was Mayor in round {r}, which closed corrupt. The Mayor sees all three cards.",
    "Round {r} was corrupt, and {T} opened the file. I start audits at the top.",
  ],
  accCorruptComm: [
    "Round {r}, corrupt, final signature: {T}.",
    "{T} was Commissioner in round {r}. The last person to touch it owns the shortage.",
  ],
  accHandedMe: [
    "Round {r}. {T} delivered two corrupt cards to me and zero alternatives.",
    "I received two corrupt from {T} in round {r}. That's not a choice, it's an invoice.",
    "In round {r}, {T} passed me two corrupt. I've filed a complaint, and here it is.",
    "Goods received from {T} in round {r}: two corrupt. I'd have refused delivery.",
    "{T} billed me for a choice in round {r}. I was sent two corrupt.",
  ],
  accGaveOne: [
    "I passed {T} one of each in round {r}. {T} returned a corrupt policy and no apology.",
    "Round {r}: one virtuous card issued to {T}, none enacted. I'd like it back.",
    "In round {r}, {T} had a virtuous option from me. It was not exercised.",
    "I issued {T} one corrupt and one virtuous in round {r}. {T} spent the wrong one.",
  ],
  accClash: [
    "Round {r}: {M} says {gave} corrupt, {C} says {got}. The error, I believe, is {T}.",
    "{M} and {C} have filed different figures for round {r}. I'd audit {T}.",
    "The round {r} accounts don't reconcile. I accept {O}'s, so {T}'s is false.",
    "Round {r} was entered twice, with two amounts. I've struck {T}'s.",
    "I hold two statements on round {r}. {O}'s is consistent, and {T}'s is imaginative.",
  ],
  accClashMe: [
    "{T}'s figures for round {r} don't match mine. Mine were written down.",
    "{T} has misreported round {r}. I don't use the word 'lie' before six o'clock.",
    "There are two accounts of round {r}. {T}'s is the creative one.",
    "{T} and I have both reported on round {r}. I would welcome an audit, and {T} won't.",
    "{T}'s round {r} figures are wrong. I'm not angry, I'm just very sure.",
  ],
  accCheckedMob: [
    "{B} audited {T}, and the finding was mob. I see no grounds for appeal.",
    "Per {B}, {T} is mob. I'd act on that before the end of the quarter.",
    "{T}: mob. Source: {B}, and I have no further columns.",
    "{B}'s audit lists {T} as mob. I've already drafted the letter.",
    "According to {B}, {T} is mob. That settles several outstanding queries.",
  ],
  accIChecked: [
    "I refer you to round {r}, when I checked {T}. The finding was mob.",
    "As I've already reported, {T} is mob. I don't enjoy repeating figures.",
    "My audit of round {r} stands. {T} is mob, and I've made carbon copies.",
  ],
  accChecker: [
    "{T}'s check in round {r} came with no supporting documents.",
    "I can't verify {T}'s check. In my office we call that fiction.",
  ],
  accApproved: [
    "{T} approved round {r}, which returned corrupt. I keep a list of these.",
    "Voting record, {T}, round {r}: yes. Result: corrupt.",
    "{T} authorized round {r}. It was corrupt, so I'd revoke the signature.",
    "One of the votes for round {r}'s corrupt policy was {T}'s. I have it in ink.",
    "{T}'s yes on round {r} cost this city one corrupt policy. I've itemized it.",
  ],
  accIBlocked: [
    "Round {r}: I voted no, {T} voted yes, and the result was corrupt. I rest.",
    "I objected to round {r}, which {T} approved. One of us was correct.",
  ],
  accDirty: [
    "{T} nominated {N} in round {r}, corrupt policy on file. I'd call that careless.",
    "{T} rehired {N} in round {r}. There was already a corrupt entry against that name.",
  ],
  accSilent: [
    "{T} was asked about round {r} and left the box blank. A blank box is an answer.",
    "{T}'s statement on round {r} is missing. Things go missing for reasons.",
    "Round {r}, {T}: 'declined to state.' That goes in the thick folder.",
  ],
  accPointed: [
    "{T} accused {X} in round {r}. I've found that thieves are often first to count.",
    "Round {r}: {T} files a complaint against {X}. I'm opening one against {T}.",
  ],
  accPointedMe: [
    "{T} accused me in round {r}. I'd like it noted that {T} showed no working.",
    "In round {r}, {T} entered my name in the wrong column. I'm correcting it.",
    "{T} raised a query about me in round {r}. Rejected, with a counterclaim.",
  ],
  accCover: [
    "Round {r} was virtuous, and {T} got the credit. Embezzlers never miss a deposit.",
  ],
  accHunch: [
    "I believe it's {T}. I don't have figures, and I'm uncomfortable about that.",
    "My estimate is {T}. It's only an estimate, but I've rounded down.",
    "By elimination, {T}. I'd show my working, but it's mostly a feeling.",
    "{T} doesn't add up. I say that as someone who adds up for a living.",
  ],
  defend: [
    "I've been audited eleven times, {T}. Nobody's found anything they could keep.",
    "That's incorrect. I'd use a stronger word, but I don't own one.",
    "I am not mob. They tried to hire me, and the hours were vague.",
    "{T}, you've added two and two and accused a bookkeeper.",
    "I object, quietly and in full.",
    "You'll find my records in order, {T}. I can't say the same for your logic.",
    "If I were stealing the city, you'd have received a statement.",
  ],
  defDrew3: [
    "Round {r}: three corrupt drawn. I can't subtract my way to virtuous.",
    "I reported three corrupt in round {r}. The figure hasn't changed since.",
  ],
  defHanded2: [
    "In round {r}, I was issued two corrupt cards. Query the issuer.",
    "Two corrupt received in round {r}. {O} has the other half of the paperwork.",
    "Two corrupt cards, round {r}. I enacted one, because the form doesn't allow zero.",
  ],
  defClash: [
    "{O}'s version of round {r} contains an error. The error is {O}.",
    "My figures for round {r} stand. I don't revise, I'm not a poet.",
    "Round {r} is in dispute with {O}. I've attached my notes, and {O} attached a shrug.",
  ],
  defChecked: [
    "{B}'s report on me is inaccurate. I'd like to see the original.",
    "{B} says I'm mob. I'll need that in writing, and so will my lawyer.",
    "{B} checked me and misread the total. I'm not mob, and I've shown my work.",
    "{B} has me down as mob. {B} also carries the one wrong.",
  ],
  defApproved: [
    "Votes for round {r}: {A}. I'm one entry in a longer list.",
    "I approved round {r} on the information available. There wasn't any.",
  ],
  defVirtuous: [
    "Please see round {r}. Virtuous, and my name is on it.",
    "I hold a virtuous policy from round {r}. I'd like that carried forward.",
  ],
  vouch: [
    "{T}'s books are in order. That's the highest praise I have.",
    "I see no irregularities with {T}. I looked for some.",
    "I'd co-sign for {T}. Once, and with a witness.",
    "{T} checks out. Please redirect your suspicion to an open account.",
  ],
  vouchVirtuous: [
    "Round {r}: virtuous, with {T} in office. That's a credit in anyone's book.",
    "{T} has a virtuous policy on record from round {r}. I weigh that heavily.",
    "I've traced round {r}'s virtuous policy to {T}. That's a reference.",
    "{T} delivered in round {r}. Virtuous, and I've stapled it to the file.",
  ],
  vouchChecked: [
    "{B} audited {T} and found a citizen. I consider the matter closed.",
    "{T}: citizen, as certified by {B}. I've stamped it twice for pleasure.",
  ],
  vouchIChecked: [
    "I audited {T} personally. Citizen. I don't outsource.",
  ],
  vouchCleared: [
    "{T} took office after three corrupt and the game continued. Ergo, not the Boss.",
    "{T} was seated after three corrupt, without incident. That rules out the Boss.",
  ],
  back: [
    "I second {T}. Kindly minute that.",
    "{T}'s sums are correct.",
    "I've checked {T}'s argument, and it balances.",
    "I find for {T}. No, I won't be taking questions.",
  ],
  backAgainst: [
    "I've compared {T} and {O}. Only {T} would survive an audit.",
    "{T}'s account is supported. {O}'s is held up by paper clips.",
  ],
  needle: [
    "{T}, I've started a page for you. It's blank so far, but it's a new pen.",
    "I'd like to ask {T} something. Not now, I just want {T} to know it's coming.",
    "{T} is either a citizen or excellent value for someone else's money.",
    "I've put {T} down as 'pending.' It's not a compliment.",
    "{T}, do you keep a diary? I'm asking for the prosecution.",
    "If {T} were an expense, I'd ask for the receipt.",
  ],
  needleCorrupt: [
    "{T}, round {r} is still open in my books. Corrupt, unpaid.",
    "I balance round {r} every night, {T}. It comes out corrupt every time.",
    "{T}, I've been asked to close round {r}. Corrupt things don't close.",
  ],
  needleApproved: [
    "Your vote for round {r} is on file, {T}. Under C, for corrupt.",
    "A yes on round {r}, {T}. Corrupt, and in your handwriting, with a flourish.",
  ],
  needleSilent: [
    "{T}, your answer on round {r} is overdue. I charge interest.",
    "Second notice, {T}. Your statement on round {r} remains outstanding.",
  ],
  good: [
    "Virtuous. I'll allow myself a mint.",
    "That's {K} virtuous. I've sharpened a pencil in celebration.",
    "A credit, at last.",
    "Virtuous. I'd clap, but I'm holding a pen.",
    "Noted, with pleasure. Don't quote the pleasure.",
    "The city is briefly solvent.",
  ],
  bad: [
    "Corrupt. I'll need the red ink.",
    "That's {K} corrupt. I've had to start a second page.",
    "A loss. Somebody at this table is calling it income.",
    "Corrupt. I'm going to write that very neatly and very hard.",
    "I see. I'd like everyone's whereabouts, please.",
    "That's a debit.",
  ],
  gone: [
    "I've moved {T} to the closed accounts.",
    "{T} leaves one hat and one unpaid tab. I've itemized both.",
    "That's one fewer for coffee. {T} took two sugars, so we're ahead.",
    "For the minutes: {T}, until just now.",
  ],
  nom: [
    "I nominate {T}. The alternatives were costlier.",
    "{T}, for Commissioner. I've run the numbers, and they shrugged.",
    "I'm putting {T} forward. Please vote in an orderly fashion.",
    "My selection is {T}. It was this or draw a grid.",
    "{T} for Commissioner. I accept limited liability.",
  ],
  nomVirtuous: [
    "I nominate {T}. Round {r} was virtuous, and past performance is all I have.",
    "{T}, on the strength of round {r}. Virtuous, and on time.",
    "{T} again. Round {r} was virtuous, and I don't change suppliers mid-year.",
    "I'm renewing {T}. Round {r} was virtuous and came in under budget.",
  ],
  nomChecked: [
    "{T} has been checked and declared a citizen. I nominate the paperwork.",
    "{T}, citizen, documented. I nominate on documents.",
  ],
  nomCleared: [
    "{T} is demonstrably not the Boss. That's one risk struck off, so I nominate {T}.",
    "The Boss is not {T}. It's the only line in my book without a question mark.",
  ],
  nomCorrupt: [
    "I nominate {T}, round {r} notwithstanding. I'm allowing one corrupt entry per person.",
  ],
  last: [
    "Please cancel my newspaper.",
    "This is going to leave a gap in the filing.",
    "There's a second set of books. I'll say no more.",
    "I had eleven days of leave saved.",
    "Kindly return my pencil to the second drawer.",
  ],
  conDrew: [
    "Correction to round {r}: I did not draw what I said. The rest of the file is also false.",
    "My figure for round {r} was {d} corrupt. That figure was decorative.",
    "I misstated round {r}. It was the most exciting moment of my career.",
  ],
  conHanded: [
    "Round {r}, I reported {d} corrupt received. I'd like to withdraw that, now it's worked.",
    "I falsified round {r}. I want it known that I used the proper form.",
  ],
  conCheckedMob: [
    "I reported {T} as mob, and {T} was a citizen. I cooked it, and it cooked nicely.",
    "{T}'s file said citizen. I typed 'mob,' and I typed it beautifully.",
  ],
  conCheckedCitizen: [
    "I certified {T} as a citizen. {T} was mob, and I billed for the certificate.",
  ],
  conPeeked: [
    "The three-card report in round {r} was invented. The formatting was genuine.",
  ],
  conAccuse: [
    "I accused {T} in round {r}. {T} was innocent, and very convenient.",
    "I entered {T} as a suspect in round {r}. I knew it was a false entry, and it was tidy.",
  ],
  conVouch: [
    "I co-signed for {T} in round {r}. We share an employer.",
    "I certified {T} in round {r}. I'd like to thank whoever didn't check.",
  ],
  conSilent: [
    "I left round {r} blank on purpose. Nobody audits a blank.",
  ],
  conAccused: [
    "{P} accused me in round {r}. I've added it to {P}'s bill.",
  ],
  conGrumble: [
    "I'd like my deposit back.",
    "Nobody kept notes. I kept notes.",
    "I've calculated how long that took, and I'm not going to share it.",
    "I shall be home by ten, with a sandwich and my regrets.",
    "I'll be sending everyone a summary. Nobody will read it.",
  ],
};
