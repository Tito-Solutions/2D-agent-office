/** Emotes: G opens the wheel (hold it and point, or tap it and click), 1 to 6 play one straight away. */
import { EMOTES, EMOTE_BY_ID, EmoteBucket, type EmoteId } from '../../../shared/emotes';
import type { Ctx } from '../../core/context';
import { $, toast } from '../../ui/dom';
import { EmoteWheel } from './ui';

export interface EmotesDeps {
  /** Someone else on your floor, as you see them. */
  personOf(id: string): { emote(id: EmoteId): void } | undefined;
}

export function installEmotes(ctx: Ctx, deps: EmotesDeps) {
  /** The same limit the server keeps, so an emote you see yourself do is one everyone else sees too. */
  const emoteLimit = new EmoteBucket();
  let emoteWarnedAt = 0;
  /** Plays an emote over your character, and shows it to everyone else on the floor. */
  function emote(id: EmoteId) {
    const now = performance.now();
    if (!emoteLimit.take(now)) {
      if (now - emoteWarnedAt > 3000) {
        emoteWarnedAt = now;
        toast('Easy there, one emote at a time', 'warn');
      }
      return;
    }
    const e = EMOTE_BY_ID.get(id)!;
    ctx.player.emote = { id, until: now + e.seconds * 1000 };
    ctx.net.send({ t: 'emote', emote: id });
  }
  ctx.messages.on('peer.emote', (msg) => deps.personOf(msg.id)?.emote(msg.emote));
  const emoteWheel = new EmoteWheel(emote, () => {});
  $('hud').append(emoteWheel.el);
  // A window opening puts the wheel away.
  ctx.windowOpened.add(() => emoteWheel.close());

  /** G opens the emote wheel (hold it and point, or tap it and click); 1–6 play one straight away. */
  function emoteKey(e: KeyboardEvent): boolean {
    if (e.code === 'KeyG') {
      if (!e.repeat) emoteWheel.press();
      return true;
    }
    if (e.code === 'Escape' && emoteWheel.isOpen) {
      emoteWheel.close();
      return true;
    }
    const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
    if (!n) return false;
    emoteWheel.close();
    emote(EMOTES[Number(n[1]) - 1].id);
    return true;
  }

  ctx.keys.add('emote', emoteKey);

  return { emote, emoteWheel };
}
