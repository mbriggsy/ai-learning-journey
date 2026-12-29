/** Every number the brain was tuned with, in one place. Found by self-play with scripts/bots. */

import { HABITS, type Habits } from './habits';

/** What changes with the size of the table: the odds of mob, and how much they know, differ a lot. */
export interface SizeTuning {
  /** `odds[good][corrupt]`: citizens' chance of winning from that board. */
  odds: number[][];
  /** How much holding the pen matters when a power is on the line. */
  power: number;
  /** Cost of a failed vote, on top of what the next government brings. */
  failedVote: number;
  /** Leaning towards yes when a vote is close (below 0: towards no). */
  goodFaith: number;
  /** Extra care before voting in someone who could be the Boss, once that loses the game. */
  bossFear: number;
  /** How loosely a Mayor picks among good names: higher gives more people a turn. */
  wander: number;
  /** How firmly inferences are held: 1 is a perfect reasoner, less is a more doubtful one. */
  conviction: number;
  /** Mob: how far the family's interest bends a vote away from the cover story, usually and when it could win the game. */
  voteFamily: number;
  voteWin: number;
  /** Mob: what suspicion on the family, and on the Boss, is worth in wins. */
  heatFamily: number;
  heatBoss: number;
  /** Mob: what it's worth to have one of ours holding the gun. */
  gun: number;
  /** Mob: what a nomination, a power or a bullet that looks wrong costs. */
  looks: number;
}

export interface Tuning {
  habits: Habits;
  size: Record<number, SizeTuning>;
  /** How loosely close calls are decided. */
  loose: number;
}

export const TUNING: Tuning = {
  habits: HABITS,
  loose: 0.015,
  size: {
    5: {
      odds: [
        [0.539, 0.5, 0.426, 0.412, 0.283, 0.166],
        [0.545, 0.508, 0.435, 0.423, 0.292, 0.169],
        [0.593, 0.559, 0.489, 0.479, 0.341, 0.203],
        [0.678, 0.649, 0.584, 0.575, 0.436, 0.277],
        [0.782, 0.762, 0.709, 0.704, 0.577, 0.405],
      ],
      power: 0.05, failedVote: 0.02, goodFaith: 0.03, bossFear: 0.5, conviction: 1.0, wander: 0.015,
      voteFamily: 0, voteWin: 0.8, heatFamily: 0.5, heatBoss: 0.3, looks: 0.6, gun: 0.08,
    },
    6: {
      odds: [
        [0.542, 0.503, 0.452, 0.394, 0.328, 0.259],
        [0.556, 0.528, 0.488, 0.439, 0.38, 0.314],
        [0.597, 0.581, 0.552, 0.514, 0.464, 0.403],
        [0.661, 0.659, 0.643, 0.617, 0.579, 0.53],
        [0.741, 0.75, 0.746, 0.733, 0.71, 0.676],
      ],
      power: 0.05, failedVote: 0.02, goodFaith: 0.07, bossFear: 0, conviction: 0.45, wander: 0.03,
      voteFamily: 0, voteWin: 0.8, heatFamily: 0.2, heatBoss: 0.3, looks: 0.6, gun: 0.08,
    },
    7: {
      odds: [
        [0.478, 0.415, 0.337, 0.317, 0.217, 0.134],
        [0.502, 0.44, 0.36, 0.341, 0.237, 0.148],
        [0.575, 0.514, 0.433, 0.414, 0.299, 0.194],
        [0.688, 0.635, 0.558, 0.542, 0.419, 0.288],
        [0.811, 0.773, 0.715, 0.704, 0.597, 0.455],
      ],
      power: 0.05, failedVote: 0.008, goodFaith: 0, bossFear: 3.0, conviction: 1.0, wander: 0.015,
      voteFamily: 0, voteWin: 0.8, heatFamily: 0.5, heatBoss: 0.3, looks: 0.6, gun: 0.08,
    },
    8: {
      odds: [
        [0.514, 0.481, 0.44, 0.433, 0.381, 0.325],
        [0.5, 0.458, 0.409, 0.395, 0.336, 0.276],
        [0.556, 0.506, 0.448, 0.424, 0.355, 0.286],
        [0.673, 0.62, 0.556, 0.525, 0.444, 0.359],
        [0.812, 0.772, 0.718, 0.686, 0.605, 0.51],
      ],
      power: 0.05, failedVote: 0.02, goodFaith: 0.02, bossFear: 2, conviction: 1.0, wander: 0.015,
      voteFamily: 0, voteWin: 0.8, heatFamily: 0.5, heatBoss: 0.3, looks: 0.6, gun: 0.08,
    },
    9: {
      odds: [
        [0.444, 0.433, 0.409, 0.432, 0.385, 0.332],
        [0.408, 0.393, 0.362, 0.378, 0.325, 0.266],
        [0.447, 0.424, 0.388, 0.398, 0.337, 0.269],
        [0.559, 0.53, 0.487, 0.491, 0.42, 0.339],
        [0.724, 0.699, 0.657, 0.656, 0.583, 0.49],
      ],
      power: 0.05, failedVote: 0.02, goodFaith: -0.01, bossFear: 3.0, conviction: 1.0, wander: 0.015,
      voteFamily: 0, voteWin: 0.8, heatFamily: 0.5, heatBoss: 0.3, looks: 0.6, gun: 0.08,
    },
    10: {
      odds: [
        [0.473, 0.408, 0.345, 0.298, 0.247, 0.206],
        [0.497, 0.434, 0.37, 0.321, 0.265, 0.217],
        [0.575, 0.514, 0.451, 0.397, 0.334, 0.275],
        [0.698, 0.645, 0.587, 0.534, 0.468, 0.4],
        [0.826, 0.793, 0.752, 0.713, 0.657, 0.595],
      ],
      power: 0.05, failedVote: 0.02, goodFaith: 0.0, bossFear: 3.0, conviction: 1.0, wander: 0.015,
      voteFamily: 0, voteWin: 0.8, heatFamily: 0.5, heatBoss: 0.3, looks: 0.6, gun: 0.08,
    },
  },
};
