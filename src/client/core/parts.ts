/**
 * Every part of the office main.ts makes and installs, by name, for the parts that need one another.
 * Each is set as it's made (see the install list in main.ts) and read when something happens (a
 * message, a key, a frame), never while installing: so the order parts are installed in is only the
 * order they register in, and a part can reach one installed after it. Each part names the ones it
 * reaches for (a `Pick` of these). Types only.
 */
import type { Net } from '../net';
import type { DesktopNotifier } from '../notify';
import type { OfficeSound } from '../sound';
import type { Settings } from '../state';
import type { Voice } from '../voice';
import type { installBoards } from '../features/boards';
import type { installBookshelf } from '../features/bookshelf';
import type { installEmotes } from '../features/emotes';
import type { installHud } from '../features/hud';
import type { installMeeting } from '../features/meeting';
import type { installNeedsYou } from '../features/needsyou';
import type { installPeers } from '../features/peers';
import type { installVoice } from '../features/voice';
import type { installWaiting } from '../features/waiting';
import type { installWalking } from '../features/walking';
import type { installWorkerActions } from '../features/workers/actions';
import type { installWorkerViews } from '../features/workers/views';
import type { installFocus } from '../input/focus';
import type { installPointer } from '../input/pointer';
import type { installArrival } from './arrival';
import type { Camera } from './camera';
import type { Effects } from './draw/effects';
import type { installHintBar } from './hintbar';
import type { installInteract } from './interact';
import type { installPlace } from './place';
import type { installPlans } from './plan';
import type { Walker } from './player';
import type { installTravel } from './travel';

type Made<F extends (...args: never[]) => unknown> = ReturnType<F>;

export interface Parts {
  // ---- What the office is made of ------------------------------------------------------------------
  canvas: HTMLCanvasElement;
  camera: Camera;
  player: Walker;
  /** The floor's plan, as far as it's built out (see core/plan.ts). */
  plans: Made<typeof installPlans>;
  net: Net;
  voice: Voice;
  settings: Settings;
  /** The system asks for less motion: no bouncing, no confetti. */
  reduceMotion: MediaQueryList;
  sound: OfficeSound;
  fx: Effects;
  notifier: DesktopNotifier;

  // ---- The office's own parts ----------------------------------------------------------------------
  place: Made<typeof installPlace>;
  travel: Made<typeof installTravel>;
  arrival: Made<typeof installArrival>;
  interact: Made<typeof installInteract>;
  hintbar: Made<typeof installHintBar>;
  focus: Made<typeof installFocus>;
  pointer: Made<typeof installPointer>;

  // ---- Features ------------------------------------------------------------------------------------
  boards: Made<typeof installBoards>;
  peers: Made<typeof installPeers>;
  walking: Made<typeof installWalking>;
  views: Made<typeof installWorkerViews>;
  actions: Made<typeof installWorkerActions>;
  waiting: Made<typeof installWaiting>;
  needsYou: Made<typeof installNeedsYou>;
  meeting: Made<typeof installMeeting>;
  bookshelf: Made<typeof installBookshelf>;
  emotes: Made<typeof installEmotes>;
  talk: Made<typeof installVoice>;
  hud: Made<typeof installHud>;
}
