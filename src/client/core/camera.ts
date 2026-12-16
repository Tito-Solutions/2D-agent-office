/**
 * The view of the floor: which bit is on screen and how big. Zoomed out, the whole floor fits; zoomed
 * in (the wheel, or pinching), it follows you about.
 */
import type { Bounds } from '../../shared/nav';

/** How much room is left round the floor when it all fits: the top bar over it, the hint bar under it. */
const PAD = { top: 76, bottom: 92, side: 24 };
/** How far in and out the wheel goes, as multiples of "the floor fits". */
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 3.2;

export class Camera {
  /** The middle of the view, in meters. */
  cx = 0;
  cz = 0;
  /** Pixels per meter now. */
  scale = 20;
  /** How far in you've zoomed: 1 is the floor fitting the screen. */
  zoom = 1;
  /** The view's size in CSS pixels. */
  width = 1;
  height = 1;
  /** The floor it shows. */
  bounds: Bounds = { minX: -18, maxX: 18, minZ: -13, maxZ: 13 };

  resize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  /** Pixels per meter with the whole floor on screen. */
  private fitScale(): number {
    const b = this.bounds;
    return Math.max(4, Math.min((this.width - PAD.side * 2) / (b.maxX - b.minX), (this.height - PAD.top - PAD.bottom) / (b.maxZ - b.minZ)));
  }

  /** The middle of the view on screen: between the bars, not the window's. */
  private get midY(): number {
    return (this.height + PAD.top - PAD.bottom) / 2;
  }

  /** Zooms by `factor`, keeping the view on the spot at (sx, sy) on screen (the mouse's), or its middle. */
  zoomBy(factor: number, sx = this.width / 2, sy = this.height / 2) {
    const [wx, wz] = this.toWorld(sx, sy);
    this.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, this.zoom * factor));
    this.scale = this.fitScale() * this.zoom;
    // Where the mouse points stays put.
    const [nx, nz] = this.toWorld(sx, sy);
    this.cx += wx - nx;
    this.cz += wz - nz;
    this.clamp();
  }

  /** Eases toward `follow` (where you are) when zoomed in; zoomed out, the floor's middle. */
  update(dt: number, follow: { x: number; z: number }) {
    this.scale = this.fitScale() * this.zoom;
    const b = this.bounds;
    const tx = this.zoom > 1.001 ? follow.x : (b.minX + b.maxX) / 2;
    const tz = this.zoom > 1.001 ? follow.z : (b.minZ + b.maxZ) / 2;
    const k = Math.min(1, dt * 6);
    this.cx += (tx - this.cx) * k;
    this.cz += (tz - this.cz) * k;
    this.clamp();
  }

  /** Keeps the floor on screen: no panning off into the void. */
  private clamp() {
    const b = this.bounds;
    const halfW = this.width / 2 / this.scale;
    const halfH = (this.height - PAD.top - PAD.bottom) / 2 / this.scale;
    const w = b.maxX - b.minX;
    const h = b.maxZ - b.minZ;
    const midX = (b.minX + b.maxX) / 2;
    const midZ = (b.minZ + b.maxZ) / 2;
    this.cx = w + 1 <= halfW * 2 ? midX : Math.max(b.minX + halfW - 0.5, Math.min(b.maxX - halfW + 0.5, this.cx));
    this.cz = h + 1 <= halfH * 2 ? midZ : Math.max(b.minZ + halfH - 0.5, Math.min(b.maxZ - halfH + 0.5, this.cz));
  }

  toScreen(x: number, z: number): [number, number] {
    return [this.width / 2 + (x - this.cx) * this.scale, this.midY + (z - this.cz) * this.scale];
  }

  toWorld(sx: number, sy: number): [number, number] {
    return [this.cx + (sx - this.width / 2) / this.scale, this.cz + (sy - this.midY) / this.scale];
  }

  /** Meters to pixels. */
  px(m: number): number {
    return m * this.scale;
  }
}
