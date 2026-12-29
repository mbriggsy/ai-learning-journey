import type { Brain } from '../types';
import { makeBrain } from './make';
import { TUNING } from './tuning';

export const brain: Brain = makeBrain(TUNING);
