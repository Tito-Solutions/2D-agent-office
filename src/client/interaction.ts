import { canLabel } from '../shared/floorplan';
import type { WorkerInfo } from '../shared/protocol';
import { isAsleep } from '../shared/status';
import type { Interactable } from './core/types';

export const DESK_KEYS = { KeyE: 'E', KeyP: 'P', KeyR: 'R', KeyX: 'X', KeyB: 'B', KeyC: 'C', KeyO: 'O', KeyL: 'L' } as const;
export type DeskKey = (typeof DESK_KEYS)[keyof typeof DESK_KEYS];

export interface InteractionState {
  worker?: WorkerInfo;
  /** A chair at the meeting table: only a meeting seats a worker there. */
  room: boolean;
}

/** Whether a desk key has an action at the interaction currently in reach. */
export function interactionAvailable(it: Interactable | null, key: DeskKey, state: InteractionState): boolean {
  if (!it) return false;

  if (it.kind === 'desk') {
    if (!it.deskId) return false;
    // Any desk can have a sign hung over it, whoever sits there (not a bean bag or a meeting chair).
    if (key === 'L') return canLabel(it.deskId);
    if (!state.worker && state.room) return key === 'E';
    if (key === 'B') return !state.worker;
    if (key === 'P' || key === 'E') return true;
    if (key === 'R') return !!state.worker && isAsleep(state.worker.status);
    return !!state.worker && (key === 'C' || key === 'X' || key === 'O');
  }

  if (it.kind === 'station') {
    if (!it.deskId) return false;
    return key === 'E' || key === 'P' || (!!state.worker && (key === 'O' || key === 'X'));
  }

  return key === 'E';
}
