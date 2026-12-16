/**
 * The floor's plan, as the 2D office draws and walks it: the room (and its back office, as far as
 * it's built out), what's in the way (shared/nav.ts knows), every seat by id, and everything there is
 * to use and where it stands. Built from the layout everyone shares (shared/layout.ts), and built
 * again when the floor's back office is knocked through or walled up.
 */
import { BEANBAGS, BOARDS, BOOKSHELF, DESK_BY_ID, ELEVATOR, ELEVATOR_FRONT, FLOOR, GONG, MEETING_SEATS, MEETING_TABLE, STATIONS, WHITEBOARD, WING, beanbagsOut, builtDesks, deskSeat, wingMinZ, type DeskDef } from '../../shared/layout';
import { officeNav, type Bounds, type NavGrid } from '../../shared/nav';
import { store } from '../state';
import type { Interactable } from './types';

export interface Plan {
  /** How many rows the back office is built out (see WING). */
  wing: number;
  /** The room, its back office included. */
  bounds: Bounds;
  /** Where you can walk, and the way round what's in the way. */
  nav: NavGrid;
  /** The desks there are to sit at: the room's, and the back office's as far as it's built out. */
  desks: DeskDef[];
  /** The bean bags, out or not (see beanbagsOut). */
  overflow: DeskDef[];
  /** The board agents' kiosks. */
  stations: DeskDef[];
  /** The chairs round the meeting table. */
  meeting: DeskDef[];
  /** Every seat by id: desks, bean bags, kiosks and meeting chairs. */
  byId: Map<string, DeskDef>;
  /** Everything there is to use on the floor. A bean bag that isn't out is `off`. */
  usables: Interactable[];
}

/** Where you stand to use a seat: behind the worker's chair (in front of a kiosk, where you ask). */
export function seatSpot(d: DeskDef): { x: number; z: number } {
  return deskSeat(d, d.station ? -1.4 : d.beanbag ? 1.5 : 2);
}

/** The sign on the north wall where the back office grows (or is walled up): past the gong, over the wing's aisle. */
export function expandSpot(wing: number): { x: number; z: number } {
  return { x: (WING.minX + WING.maxX) / 2, z: wingMinZ(wing) + 0.9 };
}

/** The floor's plan, built out `wing` rows. */
export function buildPlan(wing: number): Plan {
  const desks = builtDesks(wing);
  const usables: Interactable[] = [];
  for (const d of desks) usables.push({ kind: 'desk', deskId: d.id, ...seatSpot(d), radius: 1.3 });
  for (const b of BEANBAGS) usables.push({ kind: 'desk', deskId: b.id, ...seatSpot(b), radius: 1.1, off: true });
  for (const k of STATIONS) usables.push({ kind: 'station', deskId: k.id, ...seatSpot(k), radius: 1 });
  usables.push({ kind: 'issues', x: BOARDS.issues.x, z: FLOOR.minZ + 1.2, radius: 3 });
  usables.push({ kind: 'queue', x: BOARDS.queue.x, z: FLOOR.minZ + 1.2, radius: 3 });
  usables.push({ kind: 'pulls', x: BOARDS.pulls.x, z: FLOOR.minZ + 1.2, radius: 3 });
  usables.push({ kind: 'services', x: FLOOR.maxX - 1.2, z: BOARDS.services.z, radius: 3 });
  usables.push({ kind: 'elevator', x: ELEVATOR.x, z: ELEVATOR_FRONT + 0.8, radius: 1.6 });
  usables.push({ kind: 'gong', x: GONG.x, z: GONG.z + 0.9, radius: 1.2 });
  usables.push({ kind: 'whiteboard', x: WHITEBOARD.x, z: WHITEBOARD.z + 1.1, radius: 2.2 });
  usables.push({ kind: 'bookshelf', x: BOOKSHELF.x, z: BOOKSHELF.z - 1, radius: 1.4 });
  usables.push({ kind: 'meeting', x: MEETING_TABLE.x, z: MEETING_TABLE.z, radius: 2.6 });
  usables.push({ kind: 'expand', ...expandSpot(wing), radius: 1.4 });
  return {
    wing,
    bounds: { ...FLOOR, minZ: wingMinZ(wing) },
    nav: officeNav(wing),
    desks,
    overflow: BEANBAGS,
    stations: STATIONS,
    meeting: MEETING_SEATS,
    byId: DESK_BY_ID,
    usables,
  };
}

/** Keeps the plan up to how far the floor's built out, and which bean bags are out. */
export function installPlans() {
  let plan = buildPlan(0);
  const sync = () => {
    const wing = store.floorPlan.wing;
    if (wing !== plan.wing) plan = buildPlan(wing);
    // A bean bag's out while a worker's on it, or once every desk is taken (so there's always somewhere to hire).
    const out = beanbagsOut((id) => !!store.workerAtDesk(id), wing);
    for (const u of plan.usables) if (u.deskId && plan.byId.get(u.deskId)?.beanbag) u.off = !out.has(u.deskId);
  };
  store.on('floorPlan', sync);
  store.on('workers', sync);
  sync();
  return { plan: () => plan, sync };
}
