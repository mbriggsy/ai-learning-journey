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
