/** The bookshelf: the project's docs to read (with a swish as the pages turn). */
import type { Ctx } from '../../core/context';
import { aside, hintTitle, key, onE } from '../../core/hint';
import { saveSettings, store } from '../../state';
import { clip, toast } from '../../ui/dom';
import { openBookshelf } from './ui';

// The kinds of thing you can use that this defines (see InteractKinds in core/types.ts).
declare module '../../core/types' {
  interface InteractKinds {
    bookshelf: true;
  }
}

/** The project on GitHub, from the floor's origin remote, when that's where it is. */
function githubUrl(remote?: string): string | undefined {
  const m = /github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/.exec(remote ?? '');
  return m ? `https://github.com/${m[1]}` : undefined;
}

export function installBookshelf(ctx: Ctx) {
  const { settings } = ctx;

  function showBookshelf() {
    if (!store.floor) return toast('Take the elevator to a floor first');
    openBookshelf({
      floor: store.floor,
      project: store.project?.name,
      repoUrl: githubUrl(store.project?.remote),
      onTurn: turnPage,
      pageSound: settings.pageTurns,
      onPageSound: (on) => {
        settings.pageTurns = on;
        saveSettings(settings);
      },
    });
  }

  ctx.interactions.define('bookshelf', {
    reach: 2.6,
    hint: () => {
      const names = [...store.peers.values()].filter((p) => p.reading && p.id !== store.you && store.onMyFloor(p)).map((p) => p.name).join(', ');
      return { k: names, parts: [hintTitle('📚 Bookshelf'), aside(names ? `📖 ${clip(names, 40)} reading` : "the project's docs"), key('E', 'Read the docs')] };
    },
    use: onE(() => showBookshelf()),
  });

  /** When a page last turned, so flicking through a doc is one swish rather than a swish a screenful. */
  let turnedAt = 0;
  function turnPage() {
    const now = performance.now();
    if (settings.pageTurns && now - turnedAt > 1000) ctx.sound.pageTurn();
    turnedAt = now;
  }

  return { showBookshelf };
}
