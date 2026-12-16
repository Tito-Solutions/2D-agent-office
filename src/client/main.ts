import './style.css';
import { Net } from './net';
import { DesktopNotifier } from './notify';
import { store, loadProfile, loadSettings } from './state';
import { Voice } from './voice';
import { OfficeSound } from './sound';
import { $ } from './ui/dom';
import { openCharacter } from './ui/character';
import { loadingScreen } from './ui/loading';
import { createCtx } from './core/ctx';
import type { Parts } from './core/parts';
import { Camera } from './core/camera';
import { Walker } from './core/player';
import { installPlans } from './core/plan';
import { Effects } from './core/draw/effects';
import { frameLoop, installLoop } from './core/loop';
import { installPlace } from './core/place';
import { installInteract } from './core/interact';
import { installTravel } from './core/travel';
import { installArrival } from './core/arrival';
import { installHintBar } from './core/hintbar';
import { installRender } from './core/render';
import { installKeyboard, installKeyGuards } from './input/keyboard';
import { installFocus } from './input/focus';
import { installPointer } from './input/pointer';
import { installBoards } from './features/boards';
import { installBookshelf } from './features/bookshelf';
import { installChat } from './features/chat';
import { installDictation } from './features/dictation';
import { installEmotes } from './features/emotes';
import { installGong } from './features/gong';
import { installHud } from './features/hud';
import { installMeeting } from './features/meeting';
import { installNeedsYou } from './features/needsyou';
import { installPalette } from './features/palette';
import { installPeers } from './features/peers';
import { installVoice } from './features/voice';
import { installWaiting } from './features/waiting';
import { installWalking } from './features/walking';
import { installWhiteboard } from './features/whiteboard';
import { installWorkerActions } from './features/workers/actions';
import { installWorkerViews } from './features/workers/views';

// The loading screen stays up until there's an office to see (see boot and whoami at the end).
const loading = loadingScreen();

// ---- The context every part of the office plugs into (see core/context.ts) ----------------------------
// Built before the parts it hands out, which are there by the time anything asks for them. Every part
// below goes into `parts` as it's made; one reaches another's only when something happens, so the
// order here is the order they register in: messages, keys, ticks, store topics and listeners run in
// that order, and it's kept on purpose.
const parts = {} as Parts;
const { ctx, core } = createCtx(parts);

// ---- The floor, you and the camera ----------------------------------------------------------------
parts.canvas = $('scene') as HTMLCanvasElement;
parts.camera = new Camera();
parts.plans = installPlans();
parts.player = new Walker(() => parts.plans.plan().nav);
parts.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
parts.fx = new Effects();
parts.fx.enabled = !parts.reduceMotion.matches;

// You, and how you talk to the office.
parts.net = new Net(() => store.profile, () => parts.arrival.whereNow());
parts.voice = new Voice(parts.net);
parts.settings = loadSettings();
parts.sound = new OfficeSound();
parts.sound.setVolume(parts.settings.volume, parts.settings.muted);
parts.notifier = new DesktopNotifier(() => parts.settings.notify, (id) => parts.waiting.answerWorker(id));

// The office's own parts of each frame, before anything else's.
installLoop(ctx, core, parts);
installKeyGuards(ctx);
parts.place = installPlace(ctx, core);
// Everyone arrives by elevator (the welcome says exactly where).
parts.place.placeInCar();
parts.interact = installInteract(ctx);

// ---- The install list ---------------------------------------------------------------------------
parts.boards = installBoards(ctx, { boardActions: () => parts.actions.boardActions(), showQueue: () => parts.waiting.showQueue() });
installWhiteboard(ctx);
parts.travel = installTravel(ctx, core, parts);
parts.arrival = installArrival(ctx, core, parts);
parts.peers = installPeers(ctx, parts);
parts.walking = installWalking(ctx, core, parts);
parts.views = installWorkerViews(ctx, parts);
parts.actions = installWorkerActions(ctx, parts);
parts.waiting = installWaiting(ctx, core, parts);
parts.needsYou = installNeedsYou(ctx, parts);
installPalette(ctx, parts);
parts.meeting = installMeeting(ctx, parts);
parts.bookshelf = installBookshelf(ctx);
installGong(ctx, parts);
parts.hintbar = installHintBar(ctx, core, parts);
parts.emotes = installEmotes(ctx, { personOf: (id) => parts.peers.remotes.get(id) });
installKeyboard(ctx, parts);
parts.focus = installFocus(ctx, core, parts);
parts.pointer = installPointer(ctx, core, parts);
installChat(ctx);
parts.talk = installVoice(ctx);
installDictation(ctx);
parts.hud = installHud(ctx, parts);
installRender(ctx, parts);

// ---- Main loop ---------------------------------------------------------------------------------------
const frame = frameLoop(ctx, loading);

// ---- Boot ------------------------------------------------------------------------------------------
function boot() {
  parts.net.connect();
  requestAnimationFrame(frame);
}

/** Who you're signed in as. With an account of your own, your name is that account's. */
async function whoami() {
  try {
    const res = await fetch('/api/whoami', { cache: 'no-store' });
    if (res.status === 401) location.href = '/login';
    const { me } = (await res.json()) as { me?: typeof store.me };
    if (me) store.me = me;
  } catch {
    // the welcome message says it too
  }
}

void whoami().then(() => {
  const saved = loadProfile();
  if (saved && store.me.account) saved.name = store.me.account.name;
  if (store.me.account) store.profile.name = store.me.account.name;
  store.emit('me');
  if (saved?.look) {
    store.profile = { ...saved, look: saved.look };
    boot();
    // In as soon as the floor you're on is here.
    const welcomed = new Promise<void>((resolve) => {
      const off = store.on('floor', () => {
        off();
        resolve();
      });
    });
    loading.until([{ say: 'Knocking on the door', done: welcomed }]);
  } else {
    // Pick a character first (people from before there was a choice keep their name and color).
    if (saved) Object.assign(store.profile, { name: saved.name, color: saved.color });
    // Render the office behind the character select screen.
    requestAnimationFrame(frame);
    openCharacter(true, () => parts.net.connect());
    // No floor comes before you pick, so only the office behind the character select is waited for.
    loading.until([]);
  }
});

// Debug handle for quick checks from the console / headless screenshots.
(window as any).__office = { store, net: parts.net, player: parts.player, camera: parts.camera, plan: () => parts.plans.plan(), remotes: parts.peers.remotes, workerViews: parts.views.workerViews, settings: parts.settings, fx: parts.fx, ride: parts.travel.ride, switchFloor: parts.travel.switchFloor, walkTo: parts.walking.walkTo, emote: parts.emotes.emote };
(window as any).__voice = parts.voice;
(window as any).__sound = parts.sound;
(window as any).__notify = parts.notifier;
