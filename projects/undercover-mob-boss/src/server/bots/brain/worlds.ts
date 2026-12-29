/** Every way the roles could have been dealt, for each table size. */

export const CITIZEN = 0;
export const SOLDIER = 1;
export const BOSS = 2;
export type RoleCode = typeof CITIZEN | typeof SOLDIER | typeof BOSS;

/** Mob members including the Boss. */
export function mobCount(seats: number): number {
  return seats <= 6 ? 2 : seats <= 8 ? 3 : 4;
}

export interface Worlds {
  count: number;
  /** `roles[w * seats + seat]` */
  roles: Uint8Array;
  /** `mob` seats per world, the Boss first: `members[w * mob + j]` */
  members: Uint8Array;
  mob: number;
}

function deal(seats: number): Worlds {
  const mob = mobCount(seats);
  const out: number[] = [];
  const dealt: number[] = [];
  for (let mask = 0; mask < 1 << seats; mask++) {
    const members: number[] = [];
    for (let i = 0; i < seats; i++) if (mask & (1 << i)) members.push(i);
    if (members.length !== mob) continue;
    for (const boss of members) {
      dealt.push(boss, ...members.filter((i) => i !== boss));
      for (let i = 0; i < seats; i++) {
        out.push(i === boss ? BOSS : members.includes(i) ? SOLDIER : CITIZEN);
      }
    }
  }
  return { count: out.length / seats, roles: Uint8Array.from(out), members: Uint8Array.from(dealt), mob };
}

/** Built once when the module loads, and only ever read (at most 840 deals). */
const BY_SIZE: ReadonlyMap<number, Worlds> = new Map([5, 6, 7, 8, 9, 10].map((n) => [n, deal(n)]));

export function worldsFor(seats: number): Worlds {
  const worlds = BY_SIZE.get(seats);
  if (!worlds) throw new Error(`No table of ${seats}`);
  return worlds;
}
