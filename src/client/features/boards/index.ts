/**
 * The boards on the walls: the issues board, the PR board, the services board and the task queue.
 * What E does at each is defined here; each window is the same one the ☰ menu opens.
 */
import type { Ctx } from '../../core/context';
import { boardHint, hintTitle, key, onE } from '../../core/hint';
import { store } from '../../state';
import { openBoard } from '../../ui/boards';
import type { BoardActions } from '../../ui/github/prompts';
import { openServices } from '../../ui/services';

// The kinds of thing you can use that this defines (see InteractKinds in core/types.ts).
declare module '../../core/types' {
  interface InteractKinds {
    issues: true;
    pulls: true;
    services: true;
    queue: true;
  }
}

export interface BoardsDeps {
  /** What a board's buttons do: hand an issue to a worker, call a meeting about it… */
  boardActions(): BoardActions;
  /** The task queue's window. */
  showQueue(): void;
}

export function installBoards(ctx: Ctx, deps: BoardsDeps) {
  ctx.interactions.define('issues', {
    reach: 3.6,
    hint: () => {
      const n = store.issues.items.filter((i) => i.state === 'OPEN').length;
      return { k: String(n), parts: [hintTitle(`📌 Issues board${n ? ` · ${n} open` : ''}`), key('E', 'Open')] };
    },
    use: onE(() => openBoard('issues', ctx.net, deps.boardActions())),
  });
  ctx.interactions.define('pulls', {
    reach: 3.6,
    hint: () => {
      const n = store.pulls.items.filter((p) => p.state === 'OPEN').length;
      return { k: String(n), parts: [hintTitle(`🔀 Pull request board${n ? ` · ${n} open` : ''}`), key('E', 'Open')] };
    },
    use: onE(() => openBoard('pulls', ctx.net, deps.boardActions())),
  });
  ctx.interactions.define('services', {
    reach: 3.6,
    hint: () => boardHint(`🌐 Services board${store.services.items.length ? ` · ${store.services.items.length}` : ''}`),
    use: onE(() => openServices()),
  });
  ctx.interactions.define('queue', {
    reach: 3.6,
    hint: () => {
      const n = store.queue.tasks.filter((t) => t.status !== 'done').length;
      return { k: String(n), parts: [hintTitle(`📋 Task queue${n ? ` · ${n}` : ''}`), key('E', 'Open')] };
    },
    use: onE(() => deps.showQueue()),
  });
  return {};
}
