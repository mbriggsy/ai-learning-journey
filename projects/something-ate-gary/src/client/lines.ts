// What the station's computer says out loud, on the main board only. Polite. Unimpressed.
// A line adds a joke and never reads the screen aloud. It must be true whatever anybody was dealt or did, so it never
// hints at who is slow, who is done, or whether a card moved. Deal and vote lines have 60 letters at most: those phases
// can be over in 6 and 5 seconds. No player and no card is named, unless the main board is showing it in big letters.
// A clip is found by its line's place in the list (`line/vote-2.mp3` is the second), so taking out or moving a line means
// renaming the clips after it.
export const LINES = {
  deal: [
    'Your cards are ready. Please do not eat them.',
    'Check your card. Then check your face.',
    'Here is who you are today. No refunds.',
    'New cards. Same crew. Lower expectations.',
    'Cards are out. Look surprised.',
  ],
  /** Question 1, in a round with the Copycat on its card list. The night's own lines are for the other rounds. */
  copy: [
    'There is a cat on tonight\'s list. Nobody hired it.',
    'Two questions tonight. You are not paid for the extra one.',
    'Lights out. Whoever let the cat in, let it out.',
    'Good night. The cat has applied for a badge. I did not approve it.',
  ],
  night: [
    'Lights out. If you hear chewing, that is the pipes.',
    'Good night. The doors do not lock. They never did.',
    'Quiet hours have begun. Screaming is still free.',
    'Night mode. The station saves power by not caring.',
    'Sleep well. Your emergency contact was Gary.',
  ],
  morning: [
    'Good morning. Please check that you are still you.',
    'Rise and shine. Breakfast is grey again.',
    'Good morning. Gary has not reported for his shift.',
    'Good morning. The coffee is safe. I checked twice.',
    'It is morning, technically. There is no sun here.',
  ],
  'ten-left': [
    'Ten seconds. Wrap up your lies.',
    'Ten seconds. Say something you can take back.',
    'Time is nearly up. Point at somebody with confidence.',
  ],
  vote: [
    'Please vote. The airlock has other appointments.',
    'Time to vote. Try not to make it personal. Or do.',
    'Voting is open. So is the door.',
    'Choose somebody. The airlock is not picky.',
    'Please point at a friend.',
  ],
  film: [
    'Before anybody leaves, a short film.',
    'The cameras saw everything. So did I.',
    'Here is last night. I took out the snoring.',
    'You did this. I only filmed it.',
  ],
  'film-thief': [
    'That is not where that goes.',
    'That is theft. I will allow it.',
    'Please wash your hands.',
  ],
  'film-tech': [
    'I am not cleaning that lever.',
    'The warranty does not cover that.',
    'Nobody asked for that.',
  ],
  'film-chief': [
    'No peeking. That is policy.',
    'A decision was made. Eyes closed.',
    'That vat was for display only.',
  ],
  'film-end': [
    'And that is how you got here.',
    'The end. Somebody should apologize.',
    'That was last night. I have filed a complaint.',
  ],
  'somebody-out': [
    'Goodbye. Please leave your badge at the door.',
    'Thank you for choosing the airlock.',
    'That leaves more breakfast for everyone.',
    'Safe travels. It is cold. It is very, very cold.',
    'Your last paycheck will be mailed to space.',
  ],
  'nobody-out': [
    'Nobody goes. The airlock was warmed up for this.',
    'Nobody. How brave of you all.',
    'No one was thrown out. I will put the broom away.',
    'The airlock closes hungry. It is used to that.',
  ],
  'win-crew': [
    'The crew wins. Gary would have been mildly pleased.',
    'The crew wins. Please mop up.',
    'Well done, crew. Your reward is another shift.',
  ],
  'win-monster': [
    'The Monsters win. Dinner is at seven. It is you.',
    'The Monsters win. I always liked the hair.',
    'The Monsters win. Updating the menu.',
  ],
  'win-superfan': [
    'The Superfan wins. There will be a scrapbook.',
    'The Superfan wins. Nobody planned for this.',
    'The Superfan wins. I blame the intern program.',
  ],
  'win-leaver': [
    'Resignation accepted.',
    'Somebody got out of here. Good for them.',
    'An early retirement. Very early.',
  ],
  'win-nobody': [
    'Nobody wins. That is also a kind of teamwork.',
    'Nobody wins. I made a small bet, though.',
    'No winners today. I will tell Gary’s mother.',
  ],
  pause: [
    'Of course. I will hold the airlock door.',
    'Holding. Take your time. I have nowhere to be.',
    'Please do not chew until we resume.',
  ],
} as const satisfies Record<string, readonly string[]>
export type Moment = keyof typeof LINES
