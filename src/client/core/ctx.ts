/**
 * Builds the context every part of the office plugs into (see context.ts), and the office's own state
 * it hands out: the hint bar's last drawing, and the trip to another floor under way.
 */
import { store } from '../state';
import type { Ctx, OfficeInteraction, Trip } from './context';
import type { Parts } from './parts';
import { Hooks, Interactions, Keys, Messages, Ticks } from './registry';

/** The office's own state: what its own parts keep between frames. */
export interface CoreState {
  /** What the hint bar last drew (see renderHint in core/hintbar.ts): anything else has it draw again. */
  hintKey: string;
  /** A trip to another floor under way (see Trip, and core/travel.ts). */
  trip: Trip | null;
}

/**
 * The context, and the office's own state behind it. Built before the things it hands out, which are
 * in `parts` by the time anything asks for them (see main.ts).
 */
export function createCtx(parts: Parts): { ctx: Ctx; core: CoreState } {
  const core: CoreState = { hintKey: '', trip: null };
  const ctx: Ctx = {
    get canvas() {
      return parts.canvas;
    },
    get player() {
      return parts.player;
    },
    get camera() {
      return parts.camera;
    },
    get net() {
      return parts.net;
    },
    get voice() {
      return parts.voice;
    },
    get sound() {
      return parts.sound;
    },
    get settings() {
      return parts.settings;
    },
    get reduceMotion() {
      return parts.reduceMotion;
    },
    get hud() {
      return parts.hud.hud;
    },
    get fx() {
      return parts.fx;
    },
    plan: () => parts.plans.plan(),
    trip: () => core.trip,
    hint: {
      // Not '': that reads as "no hint shown", and a hint still up would stay up.
      invalidate: () => void (core.hintKey = 'stale'),
    },
    messages: new Messages((m) => store.apply(m)),
    keys: new Keys<KeyboardEvent>(),
    ticks: new Ticks(),
    interactions: new Interactions<OfficeInteraction>(),
    windowOpened: new Hooks(),
  };
  return { ctx, core };
}
