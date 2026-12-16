/**
 * The keyboard: the walking keys go to you, and every other press goes down the chain in ctx.keys
 * (see Keys): the guards, the emotes, then the office's own keys, bound with what they do.
 */
import type { Ctx } from '../core/context';
import type { Parts } from '../core/parts';
import { isWalkKey } from '../core/player';
import { DESK_KEYS } from '../interaction';
import { modalOpen } from '../ui/dom';

/** Whether the key press (or focus) is in a text box, a terminal or anything else that types. */
export function isTyping(e?: Event): boolean {
  const el = (e?.target as HTMLElement | null) ?? (document.activeElement as HTMLElement | null);
  if (!el || el === document.body) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable || !!el.closest('.xterm, [contenteditable=""], [contenteditable="true"]');
}

/** The office's own guards on the key chain: install them before anything else's. */
export function installKeyGuards(ctx: Ctx) {
  // A window's open or you're typing somewhere, or it's a shortcut: the key isn't the office's.
  ctx.keys.add('guard', (e) => modalOpen() || isTyping(e) || e.metaKey || e.ctrlKey || e.altKey);
}

/** Listens for keys on the window: the walking keys, the chain, and the keys that use what you're near. */
export function installKeyboard(ctx: Ctx, parts: Pick<Parts, 'emotes' | 'interact'>) {
  const { player, camera } = ctx;
  const free = (e: KeyboardEvent) => !modalOpen() && !isTyping(e) && !e.metaKey && !e.ctrlKey && !e.altKey;
  window.addEventListener('keydown', (e) => {
    if (isWalkKey(e.code) && free(e)) {
      player.keyDown(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    }
    // Every other press goes down the chain; one of the office's own keys clears the walking keys.
    if (ctx.keys.handle(e) === 'bound') player.clearKeys();
  });
  window.addEventListener('keyup', (e) => {
    player.keyUp(e.code);
    if (e.code === 'KeyG') parts.emotes.emoteWheel.release();
  });
  window.addEventListener('blur', () => player.clearKeys());

  // Keys that use what you're near: at a desk, each does something else (see interact).
  ctx.keys.bind({
    code: Object.keys(DESK_KEYS),
    run: (e) => {
      const deskKey = DESK_KEYS[e.code as keyof typeof DESK_KEYS];
      const handled = parts.interact.use(parts.interact.target(), deskKey);
      // P and L open a text box, which the key mustn't land in.
      if (handled && (deskKey === 'P' || deskKey === 'L')) e.preventDefault();
      return handled;
    },
  });
  // Zooming in and out from the keyboard too.
  ctx.keys.bind({
    code: ['Equal', 'NumpadAdd'],
    run: () => {
      camera.zoomBy(1.2);
    },
  });
  ctx.keys.bind({
    code: ['Minus', 'NumpadSubtract'],
    run: () => {
      camera.zoomBy(1 / 1.2);
    },
  });
}
