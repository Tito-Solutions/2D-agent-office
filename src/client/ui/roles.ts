import './roles.css';
import { ROLE_GROUPS, ROLE_META, isStudioRole, roleLabel, rolesIn, type RoleGroup, type StudioRole } from '../../shared/roles';
import { h } from './dom';

/**
 * Picking the studio role a new worker is hired as (shared/roles.ts): the job it's told it does,
 * ahead of the first task typed to it. Used by the hire dialog (ui/prompt.ts) and by ✍️ Ask a worker
 * (ui/ask.ts) when it hires one. No role is a role too: then nothing is prepended and the worker is
 * told only the task, which is how the office hired before the roles came in.
 */

const ROLE_KEY = 'agent-office.role';

/** What "no role" reads as in the picker, and what it means under it. */
const NO_ROLE = { label: 'No role', does: 'The worker is told nothing but your task, as the office always hired.' };

/** The role the last hire picked, so hiring a second Editor isn't picking it all over again. */
export function rolePref(): StudioRole | undefined {
  try {
    const saved = localStorage.getItem(ROLE_KEY);
    return isStudioRole(saved) ? saved : undefined;
  } catch {
    return undefined;
  }
}

export interface RolePicker {
  element: HTMLElement;
  /** The role picked, or undefined for none. */
  value(): StudioRole | undefined;
  /** Keeps what's picked for the next hire; the dialogs call it once they've sent. */
  remember(): void;
}

/**
 * The role field: every role in pipeline order, grouped the way shared/roles.ts groups them, with
 * what that role does on the line underneath. It opens on the role the last hire picked.
 */
export function rolePicker(id: string): RolePicker {
  const select = h('select.role-select', { id, 'aria-label': 'Studio role' }) as HTMLSelectElement;
  select.append(h('option', { value: '' }, NO_ROLE.label));
  for (const group of Object.keys(ROLE_GROUPS) as RoleGroup[]) {
    const options = rolesIn(group).map((role) => h('option', { value: role }, roleLabel(role)));
    if (options.length) select.append(h('optgroup', { label: ROLE_GROUPS[group] }, ...options));
  }
  const note = h('small.role-note');
  const element = h('div.role-pick', {}, h('label', { for: id }, '🎬 Role'), select, note);

  const value = (): StudioRole | undefined => (isStudioRole(select.value) ? select.value : undefined);
  const paint = () => {
    const role = value();
    note.textContent = role ? ROLE_META[role].does : NO_ROLE.does;
    select.title = role ? `${roleLabel(role)}: ${ROLE_META[role].does}` : NO_ROLE.does;
  };
  select.value = rolePref() ?? '';
  paint();
  select.addEventListener('change', paint);
  return {
    element,
    value,
    remember: () => {
      try {
        const role = value();
        if (role) localStorage.setItem(ROLE_KEY, role);
        else localStorage.removeItem(ROLE_KEY);
      } catch {
        // storage blocked
      }
    },
  };
}
