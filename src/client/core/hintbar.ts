/**
 * The hint bar: what you're near and what its keys do, drawn each frame (the 'hud' tick) only when
 * it changes. While a window's open, or there's nothing near, it's hidden.
 */
import { $, modalOpen } from '../ui/dom';
import type { Ctx } from './context';
import type { CoreState } from './ctx';
import type { Parts } from './parts';

export function installHintBar(ctx: Ctx, core: CoreState, parts: Pick<Parts, 'interact' | 'walking'>) {
  function renderHint() {
    const el = $('hint');
    const target = modalOpen() ? null : parts.interact.target();
    const errand = parts.walking.errand();
    if (!target && !errand) {
      // Still up after a redraw was asked for (hintKey cleared) just as you walked away from it, too.
      if (core.hintKey || !el.classList.contains('hidden')) {
        el.classList.add('hidden');
        core.hintKey = '';
      }
      return;
    }
    const hint = target ? ctx.interactions.hint(target) : { k: errand!, parts: [`🚶 Walking to ${errand}…`] };
    const k = `${target?.kind ?? 'walk'}${target?.deskId ?? ''}|${hint.k}`;
    if (k === core.hintKey) return;
    core.hintKey = k;
    el.replaceChildren(...hint.parts);
    el.classList.remove('hidden');
  }
  ctx.ticks.add('hud', renderHint);
  return { renderHint };
}
