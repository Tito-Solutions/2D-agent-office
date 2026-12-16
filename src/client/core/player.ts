/**
 * You, on the floor: where you stand and face, walking with the keys (W A S D or the arrows, Shift to
 * run) or over to a spot you clicked, round the furniture (see shared/nav.ts). Nothing here touches
 * the page, so it runs under node in the tests.
 */
import type { NavGrid, Pt } from '../../shared/nav';
import type { EmoteId } from '../../shared/emotes';

/** How fast you walk and run (m/s). */
export const WALK_SPEED = 4.6;
export const RUN_SPEED = 7.5;
/** Within this of a point on the way, you've reached it. */
const REACHED = 0.12;

export interface Pos {
  x: number;
  z: number;
}

/** The keys that walk you, by KeyboardEvent.code: which way each one goes. */
const WALK_KEYS: Record<string, [dx: number, dz: number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function isWalkKey(code: string): boolean {
  return code in WALK_KEYS || code === 'ShiftLeft' || code === 'ShiftRight';
}

export class Walker {
  readonly pos: Pos = { x: 0, z: 0 };
  /** The way you face: 0 is south (+z), π/2 east (+x), as rotY in the office's layout. */
  facing = 0;
  moving = false;
  running = false;
  /** Keys move you only while nothing else has them (a window open). */
  enabled = true;
  /** How far your walk cycle has come: a step every π. */
  walkPhase = 0;
  /** The emote you're doing, until when (performance.now()). */
  emote: { id: EmoteId; until: number } | null = null;
  private readonly keys = new Set<string>();
  /** The corners of the way to where you clicked, the next one first; null when you're not going anywhere. */
  private path: Pt[] | null = null;
  private onArrive: (() => void) | null = null;
  private onStop: (() => void) | null = null;

  constructor(private readonly nav: () => NavGrid) {}

  /** Whether you can stand at (x, z): on the floor, clear of the furniture. */
  fits(x: number, z: number): boolean {
    return this.nav().walkable(x, z);
  }

  /** Puts you at (x, z) facing `facing`, going nowhere. */
  place(x: number, z: number, facing = this.facing) {
    this.pos.x = x;
    this.pos.z = z;
    this.facing = facing;
    this.stopWalking();
    this.moving = false;
  }

  keyDown(code: string) {
    if (!isWalkKey(code)) return;
    this.keys.add(code);
    // Walking by hand is leaving the way you were on.
    if (code in WALK_KEYS) this.stopWalking();
  }

  keyUp(code: string) {
    this.keys.delete(code);
  }

  clearKeys() {
    this.keys.clear();
  }

  /** Whether you're on your way somewhere you clicked. */
  get walking(): boolean {
    return !!this.path;
  }

  /**
   * Sets off for `to`, round the furniture; `then` once you're there, `stopped` if you stop short
   * (a key, a window, somewhere else to go). False if there's no getting there.
   */
  walkTo(to: Pt, then?: () => void, stopped?: () => void): boolean {
    const nav = this.nav();
    const route = nav.route([this.pos.x, this.pos.z], to);
    this.stopWalking();
    if (!route.length) return false;
    // The first corner is where you stand.
    this.path = route.slice(1);
    this.onArrive = then ?? null;
    this.onStop = stopped ?? null;
    if (!this.path.length) this.arrived();
    return true;
  }

  /** Stops a walk somewhere short of there. */
  stopWalking() {
    if (!this.path) return;
    this.path = null;
    this.onArrive = null;
    const stop = this.onStop;
    this.onStop = null;
    stop?.();
  }

  private arrived() {
    this.path = null;
    this.onStop = null;
    const then = this.onArrive;
    this.onArrive = null;
    then?.();
  }

  update(dt: number) {
    let dx = 0;
    let dz = 0;
    if (this.enabled) {
      for (const k of this.keys) {
        const d = WALK_KEYS[k];
        if (d) {
          dx += d[0];
          dz += d[1];
        }
      }
    }
    this.running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = this.running ? RUN_SPEED : WALK_SPEED;
    if (dx || dz) {
      const len = Math.hypot(dx, dz);
      this.step((dx / len) * speed * dt, (dz / len) * speed * dt, true);
    } else if (this.path) {
      let left = speed * dt;
      while (this.path && left > 0) {
        const [tx, tz] = this.path[0];
        const ax = tx - this.pos.x;
        const az = tz - this.pos.z;
        const d = Math.hypot(ax, az);
        if (d <= Math.max(REACHED, left)) {
          this.pos.x = tx;
          this.pos.z = tz;
          left -= d;
          this.path.shift();
          if (!this.path.length) this.arrived();
          this.moving = true;
        } else {
          this.facing = Math.atan2(ax, az);
          this.pos.x += (ax / d) * left;
          this.pos.z += (az / d) * left;
          left = 0;
          this.moving = true;
        }
      }
      if (!this.path) this.moving = false;
    } else this.moving = false;
    if (this.moving) this.walkPhase += dt * (this.running ? 14 : 11);
    else this.walkPhase = 0;
  }

  /** A step of (dx, dz), as far as the floor and the furniture allow: along a wall rather than into it. */
  private step(dx: number, dz: number, walking: boolean) {
    const { pos } = this;
    const nav = this.nav();
    const fromX = pos.x;
    const fromZ = pos.z;
    if (nav.walkable(pos.x + dx, pos.z + dz)) {
      pos.x += dx;
      pos.z += dz;
    } else if (nav.walkable(pos.x + dx, pos.z)) pos.x += dx;
    else if (nav.walkable(pos.x, pos.z + dz)) pos.z += dz;
    this.facing = Math.atan2(dx, dz);
    this.moving = walking && (pos.x !== fromX || pos.z !== fromZ);
  }
}
