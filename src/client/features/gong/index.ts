/**
 * The merge gong: E bangs it, and the office rings it for everyone on the floor when a pull request
 * merges (confetti all over the floor, and every worker jumps for joy) or the task queue empties.
 */
import { FLOOR, GONG, deskSeat } from '../../../shared/layout';
import type { GongWhy } from '../../../shared/protocol';
import type { Ctx } from '../../core/context';
import { aside, hintTitle, key, onE } from '../../core/hint';
import type { Parts } from '../../core/parts';
import { store, workerForPull } from '../../state';

// The kinds of thing you can use that this defines (see InteractKinds in core/types.ts).
declare module '../../core/types' {
  interface InteractKinds {
    gong: true;
  }
}

/** How much confetti rains down when a pull request merges. */
const RAIN = 260;

export function installGong(ctx: Ctx, parts: Pick<Parts, 'views'>) {
  let lastHit = 0;
  /** E at the gong. The office rings it for everyone on the floor, you included (see gongRang). */
  function hitGong() {
    const now = performance.now();
    if (now - lastHit < 500) return;
    lastHit = now;
    ctx.net.send({ t: 'gong' });
  }

  ctx.interactions.define('gong', {
    reach: 2.2,
    hint: () => ({ k: '', parts: [hintTitle('🎉 Merge gong'), aside('rings when a PR merges'), key('E', 'Bang it')] }),
    use: onE(() => hitGong()),
  });

  ctx.messages.on('gong', (msg) => gongRang(msg.why, msg.pr));
  /** Someone hit the gong, a pull request merged (a party under a confetti rain), or the queue emptied. */
  function gongRang(why: GongWhy, pr?: number) {
    ctx.sound.gong(why);
    const { fx } = ctx;
    fx.burst(GONG.x, GONG.z + 0.5, why === 'hit' ? 60 : 160, 2.5);
    if (why === 'merged') {
      fx.rain({ ...FLOOR, minZ: ctx.plan().bounds.minZ }, RAIN);
      const it = store.pulls.items.find((p) => p.number === pr);
      const w = pr === undefined ? undefined : workerForPull(store.workers.values(), it ?? { number: pr, headRefName: '' });
      const desk = w && ctx.plan().byId.get(w.deskId);
      if (desk) {
        const at = deskSeat(desk, 0.85);
        fx.burst(at.x, at.z, 120);
      }
      parts.views.cheerAll();
    } else if (why === 'queue') {
      // Three strokes (sound.gong plays them): a burst at the gong, then every desk, then a cannon.
      setTimeout(() => {
        for (const v of parts.views.workerViews.values()) {
          const at = parts.views.seatOf(v.deskId);
          if (at) fx.burst(at.x, at.z, 50);
        }
        parts.views.cheerAll();
      }, 850);
      setTimeout(() => fx.burst(GONG.x, GONG.z + 0.5, 300, 3), 1700);
    }
  }
}
