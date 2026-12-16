// The office's shared types: what you can use on the floor, and the kinds of it.

/**
 * The kinds of thing you can use, a key each (always `true`). None are listed here: each kind is added
 * where it's defined (its `ctx.interactions.define`), by augmenting this interface in that file:
 *
 *   declare module '../../core/types' {
 *     interface InteractKinds {
 *       gong: true;
 *     }
 *   }
 *
 * tests/client-registry.test.ts checks that every kind added is defined once, in the file that adds it.
 */
export interface InteractKinds {}

export type InteractKind = keyof InteractKinds;

/** Something you can use on the floor: where it stands (meters, x east and z south), and what it is. */
export interface Interactable {
  kind: InteractKind;
  x: number;
  z: number;
  /** How far from (x, z) a click still lands on it. */
  radius: number;
  /** A desk, a bean bag, a board agent's kiosk or a chair at the meeting table, by id. */
  deskId?: string;
  /** Put away for now (a bean bag nobody needs yet): can't be used, and isn't drawn. */
  off?: boolean;
  /** What the hint calls it, when its kind alone doesn't say. */
  label?: string;
}
