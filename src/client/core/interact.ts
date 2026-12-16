/**
 * What you can use from where you stand: the nearest thing within its reach, which the hint bar
 * names and E (and the other desk keys) acts on; and using something, by key.
 */
import type { DeskKey } from '../interaction';
import type { Ctx } from './context';
import type { Interactable } from './types';

export function installInteract(ctx: Ctx) {
  /** The thing you're near enough to use, if any: the nearest within its kind's reach. */
  function target(): Interactable | null {
    const { x, z } = ctx.player.pos;
    let best: Interactable | null = null;
    let bestD = Infinity;
    for (const it of ctx.plan().usables) {
      if (it.off || !ctx.interactions.has(it.kind)) continue;
      const d = Math.hypot(it.x - x, it.z - z);
      if (d > ctx.interactions.reach(it.kind) || d >= bestD) continue;
      best = it;
      bestD = d;
    }
    return best;
  }

  /** Whether `it` is within reach from where you stand. */
  function inReach(it: Interactable): boolean {
    return Math.hypot(it.x - ctx.player.pos.x, it.z - ctx.player.pos.z) <= ctx.interactions.reach(it.kind);
  }

  /** The thing at (x, z) on the floor, if the click lands on one. */
  function at(x: number, z: number): Interactable | null {
    let best: Interactable | null = null;
    let bestD = Infinity;
    for (const it of ctx.plan().usables) {
      if (it.off || !ctx.interactions.has(it.kind)) continue;
      const d = Math.hypot(it.x - x, it.z - z);
      if (d > it.radius || d >= bestD) continue;
      best = it;
      bestD = d;
    }
    return best;
  }

  /** Uses `it` with `key`. True if there was something to use. */
  function use(it: Interactable | null, key: DeskKey): boolean {
    if (!it) return false;
    ctx.interactions.use(it, key, null);
    ctx.hint.invalidate();
    return true;
  }

  return { target, inReach, at, use };
}
