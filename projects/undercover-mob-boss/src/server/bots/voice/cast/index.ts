import type { Persona } from '../../types';
import type { Script } from '../lines';
import { brisket } from './brisket';
import { canvas } from './canvas';
import { doily } from './doily';
import { gauze } from './gauze';
import { hearse } from './hearse';
import { jitney } from './jitney';
import { ledger } from './ledger';
import { scoop } from './scoop';
import { velvet } from './velvet';

/** Nine, so a table of ten with one human never sees the same face twice. */
export const cast: readonly Persona[] = [
  { id: 'velvet', name: 'Velvet', tagline: "Torch singer. Outlived four husbands and one piano.", chatty: 0.7, hotHeaded: 0.35, nerve: 0.8 },
  { id: 'brisket', name: 'Brisket', tagline: "Butcher. Don't ask about the third freezer.", chatty: 0.5, hotHeaded: 0.85, nerve: 0.55 },
  { id: 'gauze', name: 'Gauze', tagline: "Night nurse, hour fourteen. Will note your symptoms.", chatty: 0.45, hotHeaded: 0.3, nerve: 0.4 },
  { id: 'canvas', name: 'Canvas', tagline: "Boxer. Sixty-one fights, and he remembers nine.", chatty: 0.6, hotHeaded: 0.55, nerve: 0.9 },
  { id: 'ledger', name: 'Ledger', tagline: "Bookkeeper. Two sets of books, one sharp pencil.", chatty: 0.3, hotHeaded: 0.2, nerve: 0.1 },
  { id: 'doily', name: 'Doily', tagline: "Landlady. Lovely tea. Lodgers do seem to leave suddenly.", chatty: 0.85, hotHeaded: 0.45, nerve: 0.3 },
  { id: 'jitney', name: 'Jitney', tagline: "Cabbie. Knows every shortcut, takes none of them.", chatty: 0.95, hotHeaded: 0.7, nerve: 0.7 },
  { id: 'hearse', name: 'Hearse', tagline: "Undertaker. Has already guessed your height.", chatty: 0.2, hotHeaded: 0.1, nerve: 0.5 },
  { id: 'scoop', name: 'Scoop', tagline: "Newsie, nineteen. Prints first, asks never.", chatty: 0.9, hotHeaded: 0.95, nerve: 0.95 },
];

export const scripts: Readonly<Record<string, Script>> = {
  velvet, brisket, gauze, canvas, ledger, doily, jitney, hearse, scoop,
};
