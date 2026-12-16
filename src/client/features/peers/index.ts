/**
 * Everyone else on your floor, as you see them: where they are and what they're up to, what they
 * said (a bubble over their head), their emotes, and how loud they are to you.
 */
import { EMOTE_BY_ID, type EmoteId } from '../../../shared/emotes';
import type { PeerInfo } from '../../../shared/protocol';
import type { Ctx } from '../../core/context';
import type { PersonDraw } from '../../core/draw/people';
import type { Parts } from '../../core/parts';
import { store } from '../../state';
import { clip } from '../../ui/dom';
import { renderPeople, updateSpeaking } from '../../ui/people';
import { whereabouts } from '../../ui/whereabouts';

/** How long a chat bubble stays up. */
const BUBBLE_MS = 6000;

/** Someone else on your floor, eased toward where the office last said they were. */
export class Remote {
  x: number;
  z: number;
  rotY: number;
  moving = false;
  walkPhase = 0;
  bubble: { text: string; until: number } | null = null;
  emoting: { id: EmoteId; until: number } | null = null;
  /** How loud they are to you, 0–1. */
  level = 0;

  constructor(public peer: PeerInfo) {
    this.x = peer.x;
    this.z = peer.z;
    this.rotY = peer.rotY;
  }

  emote(id: EmoteId, now = performance.now()) {
    const e = EMOTE_BY_ID.get(id);
    if (e) this.emoting = { id, until: now + e.seconds * 1000 };
  }

  say(text: string, now = performance.now()) {
    this.bubble = { text: clip(text, 60), until: now + BUBBLE_MS };
  }

  update(dt: number, p: PeerInfo) {
    this.peer = p;
    const k = Math.min(1, dt * 12);
    this.x += (p.x - this.x) * k;
    this.z += (p.z - this.z) * k;
    let diff = p.rotY - this.rotY;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.rotY += diff * k;
    this.moving = p.moving;
    this.walkPhase = this.moving ? this.walkPhase + dt * 11 : 0;
  }

  draw(now: number): PersonDraw {
    const p = this.peer;
    return {
      x: this.x,
      z: this.z,
      facing: this.rotY,
      color: p.color,
      look: p.look,
      name: p.name,
      moving: this.moving,
      walkPhase: this.walkPhase,
      voice: p.voice ? (p.muted ? -1 : this.level) : null,
      emote: this.emoting,
      bubble: this.bubble,
      doing: whereabouts(p),
      sharing: p.sharing,
    };
  }
}

/** Registers what follows the people in the office (store 'peers'), their tick, and chat and peer.emote. */
export function installPeers(ctx: Ctx, parts: Pick<Parts, 'walking' | 'talk' | 'hud'>) {
  const { voice, player } = ctx;
  const remotes = new Map<string, Remote>();
  let bubble: { text: string; until: number } | null = null;
  const editProfile = () => parts.hud.editProfile();
  const walkTo = (id: string) => parts.walking.walkTo(id);

  function syncPeers() {
    for (const [id, peer] of store.peers) {
      // Only who's on your floor is in the room with you, and not someone on the phone view: they're not standing anywhere.
      if (id === store.you || !store.onMyFloor(peer) || peer.lite) continue;
      if (!remotes.has(id)) remotes.set(id, new Remote(peer));
    }
    for (const [id] of remotes) {
      const peer = store.peers.get(id);
      if (!peer || !store.onMyFloor(peer) || peer.lite) remotes.delete(id);
    }
    renderPeople(voice, editProfile, walkTo);
    parts.talk.refreshShares();
  }
  store.on('peers', syncPeers);

  ctx.ticks.add('others', ({ dt }) => {
    for (const [id, r] of remotes) {
      const p = store.peers.get(id);
      if (!p) continue;
      r.update(dt, p);
      r.level = p.voice && !p.muted ? voice.levelOf(id) : 0;
      const d = Math.hypot(r.x - player.pos.x, r.z - player.pos.z);
      voice.setVolume(id, d < 4 ? 1 : Math.max(0.2, 1 - (d - 4) / 16));
    }
  });
  let speakTick = 0;
  ctx.ticks.add('hud', ({ now }) => {
    if (now - speakTick > 200) {
      speakTick = now;
      renderPeople(voice, editProfile, walkTo, false);
      updateSpeaking(voice);
      // People on other floors can't be heard here (their voice connection stays up for when you meet).
      for (const p of store.peers.values()) if (p.id !== store.you && !store.onMyFloor(p)) voice.setVolume(p.id, 0);
    }
  });
  ctx.messages.on('chat', (msg) => {
    if (msg.from === store.you) bubble = { text: clip(msg.text, 60), until: performance.now() + BUBBLE_MS };
    else remotes.get(msg.from)?.say(msg.text);
  });
  ctx.messages.on('peer.emote', (msg) => remotes.get(msg.id)?.emote(msg.emote));

  return {
    /** Everyone else on your floor, as you see them, by peer id. */
    remotes,
    /** What you last said, over your own head. */
    myBubble: () => bubble,
  };
}
