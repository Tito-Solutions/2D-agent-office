/**
 * Windows and the office taking turns with the keyboard: a window opening lets go of the keys (and
 * tells everyone what you have open), and closing the last one hands them straight back, with no
 * extra click (see backToGame).
 */
import type { Ctx } from '../core/context';
import type { CoreState } from '../core/ctx';
import type { Parts } from '../core/parts';
import { $, doingNow, modalOpen, onDoingChange, onModalChange, readingNow } from '../ui/dom';
import { isTyping } from './keyboard';

/** Listens for windows opening and closing, and what they say you're doing. */
export function installFocus(ctx: Ctx, core: CoreState, parts: Pick<Parts, 'walking'>) {
  const { player, canvas, net } = ctx;

  /** What you last told the office you have open (see PeerInfo.doing), and whether you're reading. */
  let doingSent: string | undefined;
  let readingSent = false;
  /** Tells everyone what you have open now, for the line under your name tag. A reconnected office has forgotten. */
  function sendDoing(reconnected = false) {
    if (reconnected) {
      doingSent = undefined;
      readingSent = false;
    }
    const reading = readingNow();
    let what = doingNow();
    // The office keeps 60 UTF-16 units of it: cut it short here instead, between whole characters.
    if (what && what.length > 60) {
      let cut = '';
      for (const ch of what) {
        if (cut.length + ch.length >= 60) break;
        cut += ch;
      }
      what = `${cut}…`;
    }
    if (what === doingSent && reading === readingSent) return;
    doingSent = what;
    readingSent = reading;
    net.send({ t: 'doing', what, reading });
  }
  onDoingChange(() => sendDoing());

  onModalChange((open) => {
    player.enabled = !open && !core.trip;
    player.clearKeys();
    sendDoing();
    // Opening something on the way over to someone is stopping there.
    if (open && !core.trip) parts.walking.stopWalkingTo();
    if (open) {
      // What lets go when a window opens: the emote wheel.
      ctx.windowOpened.run();
      $('hint').classList.add('hidden');
    } else {
      // A tick later, so closing one window to open the next (Settings → character) doesn't grab the keys in between.
      setTimeout(backToGame, 0);
    }
    ctx.hint.invalidate();
  });

  /** Once the last window is closed, the office has the keyboard again. */
  function backToGame() {
    if (modalOpen()) return;
    if (!isTyping()) canvas.focus({ preventScroll: true });
  }

  return { sendDoing, backToGame };
}
