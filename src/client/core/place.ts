/**
 * Where you are, and putting you somewhere: in the elevator car, on your feet at a spot; and where
 * you're standing, to come back to.
 */
import { ELEVATOR, ELEVATOR_CAR, inElevator } from '../../shared/layout';
import { rememberSpot, store, type Spot } from '../state';
import type { Ctx } from './context';
import type { CoreState } from './ctx';

export function installPlace(ctx: Ctx, core: CoreState) {
  const { player } = ctx;

  /** In the car, facing out through the doors: where you are when you arrive on a floor. */
  function placeInCar(at?: { x: number; z: number }) {
    const spot = at && inElevator(at.x, at.z) ? at : { x: ELEVATOR.x, z: (ELEVATOR_CAR.minZ + ELEVATOR_CAR.maxZ) / 2 };
    placeAt({ x: spot.x, z: spot.z, rotY: 0 });
  }

  /** On your feet at `at`, facing `rotY`. */
  function placeAt(at: { x: number; z: number; rotY: number }) {
    player.place(at.x, at.z, at.rotY);
  }

  /** Inside the room on your floor, its back office as far as it's built out too. */
  function indoors(): boolean {
    const b = ctx.plan().bounds;
    const p = player.pos;
    return p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ;
  }

  /** Where you're standing, to come back to (see lastSpot): nowhere while you're between floors. */
  function spotHere(): Spot | null {
    if (!store.floor || core.trip) return null;
    return { floor: store.floor, name: store.currentFloor()?.name ?? '', x: player.pos.x, y: 0, z: player.pos.z, facing: player.facing };
  }

  function saveSpot() {
    const s = spotHere();
    if (s) rememberSpot(s);
  }

  /** Where you are, to arrive at the same spot on another floor. */
  function standingAt(): { x: number; y: number; z: number; rotY: number } {
    return { x: player.pos.x, y: 0, z: player.pos.z, rotY: player.facing };
  }

  return { placeInCar, placeAt, indoors, spotHere, saveSpot, standingAt };
}
