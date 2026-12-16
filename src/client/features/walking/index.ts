/**
 * Getting about in a blink: click a spot and you're standing there, click something to use and
 * you're beside it using it, click someone under "In the office" and you're next to them (on their
 * floor first, when they're on another). No walk across the floor: a step of the keys is the only
 * walking there is.
 */
import { STATION_AGENT } from '../../../shared/layout';
import type { Pt } from '../../../shared/nav';
import type { Ctx } from '../../core/context';
import type { CoreState } from '../../core/ctx';
import type { Parts } from '../../core/parts';
import type { Interactable } from '../../core/types';
import { store } from '../../state';
import { toast } from '../../ui/dom';

/** What the hint bar calls each kind of thing you go to. */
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

/** How close you land to someone. */
const BESIDE = 1.2;

export function installWalking(ctx: Ctx, core: CoreState, parts: Pick<Parts, 'travel'>) {
  const { player } = ctx;
  /** Someone you're on your way to on another floor: you land next to them once you've arrived there. */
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

  /** Puts you at `to` in a blink, facing `toward` (or the way you came), with a puff where you land. */
  function jump(to: Pt, toward?: { x: number; z: number }) {
    if (core.trip) return;
    const from = { ...player.pos };
    const face = toward ?? { x: to[0] + (to[0] - from.x), z: to[1] + (to[1] - from.z) };
    const facing = Math.hypot(face.x - to[0], face.z - to[1]) > 0.01 ? Math.atan2(face.x - to[0], face.z - to[1]) : player.facing;
    player.place(to[0], to[1], facing);
    if (Math.hypot(to[0] - from.x, to[1] - from.z) > 0.5) ctx.fx.burst(to[0], to[1], 8, 0.5);
    ctx.hint.invalidate();
  }

  /** A spot on the floor you clicked: the nearest place to stand there. */
  function walkToSpot(x: number, z: number) {
    jump(ctx.plan().nav.nearestWalkable([x, z]));
  }

  /** The place you stand to use `it`: short of it, on the side you're coming from. */
  function spotFor(it: Interactable): Pt {
    const reach = ctx.interactions.has(it.kind) ? ctx.interactions.reach(it.kind) : 2;
    const dx = player.pos.x - it.x;
    const dz = player.pos.z - it.z;
    const d = Math.hypot(dx, dz) || 1;
    const out = Math.min(reach * 0.6, d);
    return ctx.plan().nav.nearestWalkable([it.x + (dx / d) * out, it.z + (dz / d) * out]);
  }

  /** Beside `it` in a blink, facing it, then `then` (using it, say). */
  function walkThen(it: Interactable, then: () => void, _name = nameOf(it)) {
    if (core.trip) return;
    jump(spotFor(it), it);
    then();
  }

  /** Next to teammate `id`, on their floor first if they're on another. */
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
    jump(ctx.plan().nav.nearestWalkable([p.x + (dx / d) * BESIDE, p.z + (dz / d) * BESIDE]), p);
  }
  // Arrived on their floor: next to them.
  store.on('floor', () => {
    const id = pendingPeer;
    pendingPeer = null;
    if (id && store.peers.get(id) && store.onMyFloor(store.peers.get(id)!)) setTimeout(() => walkTo(id), 50);
  });

  function stopWalkingTo() {
    pendingPeer = null;
    player.stopWalking();
  }

  return { walkTo, walkThen, walkToSpot, stopWalkingTo, nameOf, errand: () => null as string | null, destination: () => null as Pt | null };
}
