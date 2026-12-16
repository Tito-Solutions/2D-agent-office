/**
 * A worker that needs you is the one thing in the office that can't wait, so it's the hardest to
 * miss: it pulses red at its desk (see drawWorker), a banner under the top bar says who and what
 * for, the edge of the screen flashes and an alarm sounds when it starts asking, and (if you ask for
 * it) a reminder until someone's at its terminal.
 */
import type { Ctx } from '../../core/context';
import type { Parts } from '../../core/parts';
import { needingYou } from '../../nextup';
import { store } from '../../state';
import { $ } from '../../ui/dom';
import { bannerText, Fresh, Reminders, waitKey } from './logic';
import { Banner } from './ui';

/** Follows the workers for the banner, the flash and the alarm. */
export function installNeedsYou(ctx: Ctx, parts: Pick<Parts, 'waiting'>) {
  const { sound, settings } = ctx;
  const fresh = new Fresh();
  const reminders = new Reminders();
  /** The waits the banner was put away on (see waitKey): it comes back for anyone else, or when one of these asks again. */
  const hidden = new Set<string>();

  const banner = new Banner($('hud'), {
    go: (id) => parts.waiting.goToWorker(id),
    hide: () => {
      for (const w of needingYou(store.workers.values())) hidden.add(waitKey(w));
      paintBanner();
    },
  });

  function paintBanner() {
    const asking = needingYou(store.workers.values());
    for (const key of hidden) if (!asking.some((w) => waitKey(w) === key)) hidden.delete(key);
    banner.show(bannerText(asking.filter((w) => !hidden.has(waitKey(w))), Date.now()));
  }

  function sync() {
    // Not ones that were asking already when the page first saw them (a reload, a floor you've just arrived on).
    if (fresh.take(store.workers).length) {
      banner.flash();
      if (settings.needsYouSound !== 'off') {
        sound.needsYou();
        reminders.rang(performance.now());
      }
    }
    paintBanner();
  }
  store.on('workers', sync);

  // Another floor's workers: whoever's asking there has a wait of their own before the first reminder.
  store.on('floor', () => reminders.quiet());

  // How long it has waited ticks on, and the reminder comes round, whether or not a frame is drawn.
  setInterval(() => {
    const asking = needingYou(store.workers.values());
    if (asking.length) paintBanner();
    if (reminders.due(asking, performance.now()) && settings.needsYouSound === 'remind') sound.needsYou(true);
  }, 1000);

  return { paintBanner };
}
