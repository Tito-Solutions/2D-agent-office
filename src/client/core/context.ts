/**
 * What every part of the office gets to work with: the canvas it's drawn on, you and the camera, the
 * floor's plan, and the registries to plug into (see registry.ts). Types only: a feature takes a
 * `Ctx` (`import type { Ctx }`) and never imports main.ts; core/ctx.ts builds the one there is.
 */
import type { ServerMsg } from '../../shared/protocol';
import type { DeskKey } from '../interaction';
import type { Net } from '../net';
import type { OfficeSound } from '../sound';
import type { Settings } from '../state';
import type { Hud } from '../ui/menu';
import type { Voice } from '../voice';
import type { Camera } from './camera';
import type { Effects } from './draw/effects';
import type { Plan } from './plan';
import type { Walker } from './player';
import type { Hooks, Interactions, Keys, Messages, Ticks } from './registry';
import type { Interactable } from './types';

/** What the hint bar says. */
export interface Hint {
  /** Changes whenever the hint needs redrawing. */
  k: string;
  parts: (HTMLElement | string)[];
}

/**
 * A trip to another floor under way: the lights are down until the next floor arrives. By elevator
 * you arrive in its car; `switch` puts you on the same spot there.
 */
export interface Trip {
  floor: string;
  how: 'elevator' | 'switch';
  timer: number;
}

/** The types the office's things-you-can-use are about (see Interactions). */
export interface OfficeInteraction {
  it: Interactable;
  hint: Hint;
  key: DeskKey;
  /** The 2D office has nothing to point at on a board itself: always null. */
  note: null;
}

export interface Ctx {
  /** What the office is drawn on, where the mouse aims and clicks. */
  readonly canvas: HTMLCanvasElement;
  /** You: where you stand and where you're going. */
  readonly player: Walker;
  /** The view of the floor: what's on screen, and how big. */
  readonly camera: Camera;
  readonly net: Net;
  readonly voice: Voice;
  readonly sound: OfficeSound;
  readonly settings: Settings;
  /** The system asks for less motion: no bouncing, no confetti. */
  readonly reduceMotion: MediaQueryList;
  readonly hud: Hud;
  /** Confetti and the other short-lived things drawn over the floor. */
  readonly fx: Effects;

  /** The floor as it's laid out now: its desks, what's in the way, and what there is to use. */
  plan(): Plan;
  /** The trip to another floor under way, if any. */
  trip(): Trip | null;

  readonly hint: {
    /** Asks the hint bar to draw itself again, next frame. */
    invalidate(): void;
  };

  readonly messages: Messages<ServerMsg>;
  readonly keys: Keys<KeyboardEvent>;
  readonly ticks: Ticks;
  readonly interactions: Interactions<OfficeInteraction>;
  /** What lets go when a window opens: the emote wheel, a walk over to someone (see input/focus.ts). */
  readonly windowOpened: Hooks;
}
