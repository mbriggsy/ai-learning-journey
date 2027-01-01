// The station's machines, who take the empty chairs. Names and words only: how they play is in play.ts.

export interface Machine {
  /** Saved with a player, and the name of its picture and its noise. Never changed once a room may hold it. */
  key: string
  name: string
  /** What it is, for the note beside its name. */
  is: string
}

export const MACHINES: readonly Machine[] = [
  { key: 'decaf', name: 'Decaf', is: 'coffee machine' },
  { key: 'toner', name: 'Toner', is: 'printer' },
  { key: 'chirp', name: 'Chirp', is: 'smoke alarm' },
  { key: 'moldy', name: 'Moldy', is: 'break room fridge' },
  { key: 'puddles', name: 'Puddles', is: 'mopping robot' },
  { key: 'ounce', name: 'Ounce', is: 'bathroom scale' },
  { key: 'snooze', name: 'Snooze', is: 'alarm clock' },
  { key: 'burpee', name: 'Burpee', is: 'treadmill' },
  { key: 'lint', name: 'Lint', is: 'dryer' },
]

export const machineOf = (key: string): Machine | undefined => MACHINES.find((m) => m.key === key)

/** What it says when it can't think: a line with nothing else in it. */
export const JOKE: Record<string, string> = {
  decaf: 'I have been up since I was built.',
  toner: 'Please clear tray two and your conscience.',
  chirp: 'I am not shouting. This is my only volume.',
  moldy: 'I keep things. Mostly grudges.',
  puddles: 'I clean up after this. Every time.',
  ounce: 'I weigh my words. I weigh yours too.',
  snooze: 'Can we do this in nine more minutes?',
  burpee: 'Great arguing! Ten more!',
  lint: 'One goes missing every load.',
}
