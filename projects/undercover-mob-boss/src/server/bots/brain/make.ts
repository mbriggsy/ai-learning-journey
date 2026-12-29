import type { Brain } from '../types';
import { decide } from './act';
import { speakUp } from './talk';
import { readTable } from './table';
import type { Tuning } from './tuning';

/** A brain with the given tuning. The simulator uses this to play one version against another. */
export function makeBrain(tuning: Tuning): Brain {
  return {
    decideAction: (view, persona) => decide(readTable(view, tuning), persona),
    decideTalk: (view, moment, persona) => speakUp(readTable(view, tuning), moment, persona),
  };
}
