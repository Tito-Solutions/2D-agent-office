/** The whiteboard: E at it draws on it with everyone on your floor, live. */
import type { Ctx } from '../../core/context';
import { aside, hintTitle, key, onE } from '../../core/hint';
import { store } from '../../state';
import { clip } from '../../ui/dom';
import { openWhiteboard } from './ui';

// The kinds of thing you can use that this defines (see InteractKinds in core/types.ts).
declare module '../../core/types' {
  interface InteractKinds {
    whiteboard: true;
  }
}

export function installWhiteboard(ctx: Ctx) {
  ctx.interactions.define('whiteboard', {
    reach: 3,
    hint: () => {
      const names = store.drawing.flatMap((id) => (id === store.you ? [] : (store.peers.get(id)?.name ?? []))).join(', ');
      return { k: names, parts: [hintTitle('📝 Whiteboard'), aside(names ? `✏️ ${clip(names, 40)} drawing` : 'draw together, live'), key('E', names ? 'Join in' : 'Draw')] };
    },
    use: onE(() => openWhiteboard(ctx.net)),
  });
}
