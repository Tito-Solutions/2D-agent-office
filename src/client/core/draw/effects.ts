/**
 * What's drawn over the floor for a moment and gone: confetti when a pull request merges (or the
 * gong rings), and the puffs when something appears. Cheap: a few hundred dots at most.
 */
import type { Bounds } from '../../../shared/nav';
import type { Camera } from '../camera';

interface Particle {
  x: number;
  z: number;
  /** How high off the floor it is (m): it falls, and lands flat. */
  y: number;
  vx: number;
  vz: number;
  vy: number;
  color: string;
  /** Seconds left once it's landed. */
  life: number;
  size: number;
  spin: number;
}

const COLORS = ['#ff8a5b', '#4f86f7', '#06d6a0', '#ef476f', '#ffd166', '#9d4edd', '#00b4d8'];
/** The most confetti there is at once: more than that, the oldest goes. */
const MOST = 600;

export class Effects {
  private readonly bits: Particle[] = [];
  /** Off, when the system asks for less motion. */
  enabled = true;

  /** A burst of `n` bits from (x, z), `high` meters up. */
  burst(x: number, z: number, n: number, high = 2) {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1 + Math.random() * 3;
      this.add({ x, z, y: high, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2 + Math.random() * 3, color: COLORS[i % COLORS.length], life: 2 + Math.random() * 2, size: 0.1 + Math.random() * 0.1, spin: Math.random() * Math.PI });
    }
  }

  /** Confetti raining down over `area`, `n` bits of it. */
  rain(area: Bounds, n: number) {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      this.add({
        x: area.minX + Math.random() * (area.maxX - area.minX),
        z: area.minZ + Math.random() * (area.maxZ - area.minZ),
        y: 3 + Math.random() * 4,
        vx: (Math.random() - 0.5) * 0.6,
        vz: (Math.random() - 0.5) * 0.6,
        vy: 0,
        color: COLORS[i % COLORS.length],
        life: 3 + Math.random() * 3,
        size: 0.1 + Math.random() * 0.1,
        spin: Math.random() * Math.PI,
      });
    }
  }

  private add(p: Particle) {
    if (this.bits.length >= MOST) this.bits.shift();
    this.bits.push(p);
  }

  get count(): number {
    return this.bits.length;
  }

  update(dt: number) {
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const p = this.bits[i];
      if (p.y > 0) {
        p.vy -= 6 * dt;
        p.y = Math.max(0, p.y + p.vy * dt);
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.vx *= 1 - 1.5 * dt;
        p.vz *= 1 - 1.5 * dt;
        p.spin += dt * 4;
      } else {
        p.life -= dt;
        if (p.life <= 0) this.bits.splice(i, 1);
      }
    }
  }

  draw(g: CanvasRenderingContext2D, cam: Camera) {
    for (const p of this.bits) {
      // In the air it's drawn a little north of where it'll land, as if seen from above at a slant.
      const [sx, sy] = cam.toScreen(p.x, p.z - p.y * 0.25);
      const s = Math.max(2, cam.px(p.size));
      g.save();
      g.translate(sx, sy);
      g.rotate(p.spin);
      g.globalAlpha = p.y > 0 ? 1 : Math.min(1, p.life);
      g.fillStyle = p.color;
      g.fillRect(-s / 2, -s / 4, s, s / 2);
      g.restore();
    }
    g.globalAlpha = 1;
  }
}
