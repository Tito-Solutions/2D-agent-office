/**
 * Walking over to things: a spot you clicked, something to use (and using it once you're there), or
 * someone under "In the office" (by elevator first, when they're on another floor).
 */
import { STATION_AGENT } from '../../../shared/layout';
import type { Pt } from '../../../shared/nav';
import type { Ctx } from '../../core/context';
import type { CoreState } from '../../core/ctx';
import type { Parts } from '../../core/parts';
import type { Interactable } from '../../core/types';
import { store } from '../../state';
import { toast } from '../../ui/dom';

/** What the hint bar calls each kind of thing you walk to. */
const KIND_NAME: Record<string, string> = {
  issues: 'the Issues board',
  pulls: 'the PR board',
  queue: 'the task queue',
  services: 'the Services board',
  elevator: 'the elevator',
  gong: 'the gong',
  whiteboard: 'the whiteboard',
  bookshelf: 'the bookshelf',
  meeting: 'the meeting room',
  expand: 'the back office',
};

/** How close you walk up to someone. */
const BESIDE = 1.2;

export function installWalking(ctx: Ctx, core: CoreState, parts: Pick<Parts, 'travel'>) {
  const { player } = ctx;
  /** What you're on your way to, for the hint bar, and where. */
  let errand: string | null = null;
  let dest: Pt | null = null;
  /** Someone you're on your way to on another floor: the walk carries on once you've arrived there. */
  let pendingPeer: string | null = null;

  /** What `it` is called. */
  function nameOf(it: Interactable): string {
    if (it.label) return it.label;
    const desk = it.deskId ? ctx.plan().byId.get(it.deskId) : undefined;
    if (desk?.station) return `the ${STATION_AGENT[desk.station].name}`;
    if (desk) {
      const w = store.workerAtDesk(desk.id);
      return w ? `${w.name} at ${desk.label}` : desk.label;
    }
    return KIND_NAME[it.kind] ?? it.kind;
  }

  function go(to: Pt, name: string | null, then?: () => void): boolean {
    const clear = () => {
      errand = null;
      dest = null;
      ctx.hint.invalidate();
    };
    const ok = player.walkTo(
      to,
      () => {
        clear();
        then?.();
      },
      clear,
    );
    if (ok) {
      errand = name;
      dest = to;
      ctx.hint.invalidate();
    }
    return ok;
  }

  /** A spot on the floor you clicked: the nearest place to stand there. */
  function walkToSpot(x: number, z: number) {
    go(ctx.plan().nav.nearestWalkable([x, z]), null);
  }

  /** The place you stand to use `it`: short of it, on the way from where you are. */
  function spotFor(it: Interactable): Pt {
    const reach = ctx.interactions.has(it.kind) ? ctx.interactions.reach(it.kind) : 2;
    const dx = player.pos.x - it.x;
    const dz = player.pos.z - it.z;
    const d = Math.hypot(dx, dz) || 1;
    const out = Math.min(reach * 0.6, d);
    return ctx.plan().nav.nearestWalkable([it.x + (dx / d) * out, it.z + (dz / d) * out]);
  }

  /** Over to `it`, then `then` (using it, say). `name` is what the hint calls the errand. */
  function walkThen(it: Interactable, then: () => void, name = nameOf(it)) {
    if (core.trip) return;
    go(spotFor(it), name, then);
  }

  /** Over to teammate `id`, by elevator first if they're on another floor. */
  function walkTo(id: string) {
    const p = store.peers.get(id);
    if (!p || id === store.you) return;
    if (p.lite) return void toast(`📱 ${p.name} is on the phone view, not standing anywhere in the office`);
    if (!store.onMyFloor(p)) {
      if (!p.floor) return;
      pendingPeer = id;
      toast(`🛗 Off to the ${store.floors.find((f) => f.id === p.floor)?.name ?? 'other'} floor, to ${p.name}`);
      parts.travel.switchFloor(p.floor, true);
      return;
    }
    const dx = player.pos.x - p.x;
    const dz = player.pos.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    const to = ctx.plan().nav.nearestWalkable([p.x + (dx / d) * BESIDE, p.z + (dz / d) * BESIDE]);
    if (!go(to, p.name, () => (player.facing = Math.atan2(p.x - player.pos.x, p.z - player.pos.z)))) toast(`There's no way over to ${p.name} from here`, 'warn');
  }
  // Arrived on their floor: on over to them.
  store.on('floor', () => {
    const id = pendingPeer;
    pendingPeer = null;
    if (id && store.peers.get(id) && store.onMyFloor(store.peers.get(id)!)) setTimeout(() => walkTo(id), 50);
  });

  function stopWalkingTo() {
    pendingPeer = null;
    player.stopWalking();
  }

  return { walkTo, walkThen, walkToSpot, stopWalkingTo, nameOf, errand: () => errand, destination: () => dest };
}
