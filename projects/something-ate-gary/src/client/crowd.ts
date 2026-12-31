/**
 * Who stands where in each painting of the main board, so that everyone can move on their own.
 * Left, top, width and height in a 1920 by 1080 picture, back to front. The room is `/art/scene/<scene>.webp` with nobody
 * in it; each of them is `/art/scene/<scene>-<who>.webp`. Written whole by `C:/wt/gary-art/crowd.py`, which cuts them out:
 * change it there, a hand edit here is lost (plan 004, Where it stands).
 */
type Box = readonly [left: number, top: number, width: number, height: number]
export const CROWD = {
  morning: {},
  talk: { pair: [183, 263, 302, 517], goo: [581, 223, 422, 502], fan: [440, 282, 291, 460], right: [906, 295, 368, 608], chief: [15, 322, 411, 569] },
  'suitroom': { goo: [31, 483, 522, 526], fan: [427, 473, 553, 537], crew: [894, 487, 426, 520] },
  'gary-locker': { chief: [213, 372, 559, 607], guard: [771, 384, 321, 594] },
  'corridor': { goo: [1059, 221, 474, 643], guard: [63, 147, 413, 817], pipe: [0, 0, 150, 963] },
  'court': { judge: [139, 16, 609, 355], jury: [17, 581, 881, 314] },
  'airlock': { tech: [6, 532, 476, 548], chief: [1415, 514, 485, 566] },
  'nobody': { left: [0, 371, 792, 528], right: [1106, 425, 810, 472] },
  'win-crew': { chief: [253, 82, 321, 527], guard: [536, 235, 254, 374], tech: [5, 169, 318, 439], crew: [759, 178, 302, 428] },
  'win-monster': { goo: [0, 0, 488, 651], fan: [471, 85, 281, 571], tied: [182, 223, 814, 442] },
  'win-superfan': { crew: [539, 121, 320, 505], fan: [151, 0, 419, 629] },
  'win-nobody': { chief: [213, 189, 353, 378], guard: [513, 204, 238, 357], thief: [724, 219, 258, 340], tech: [0, 189, 268, 368] },
  'win-leaver': { quitter: [469, 12, 517, 336], chief: [3, 243, 393, 411], tech: [332, 294, 313, 361], guard: [586, 300, 296, 354] },
} satisfies Record<string, Record<string, Box>>
