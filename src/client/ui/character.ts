import './character.css';
import { HAIR_COLOR_NAMES, HAIR_COLORS, HAIR_STYLES, SKIN_TONES, randomLook, randomName, type Look } from '../../shared/avatar';
import { AVATAR_COLORS, saveProfile, store, type Profile } from '../state';
import { Camera } from '../core/camera';
import { drawPerson } from '../core/draw/people';
import { h, openModal } from './dom';

/**
 * The character select screen: your name (unless your account has one), your color, and your look
 * (skin, hair and hairstyle), with a preview of you as the office draws you. `first` is the first
 * time in this browser: it can't be skipped, and there's a button to make a name up.
 */
export function openCharacter(first: boolean, onDone: (p: Profile) => void) {
  const account = store.me.account;
  let name = store.profile.name;
  let color = store.profile.color;
  let look: Look = { ...store.profile.look };

  const canvas = h('canvas', { width: 250, height: 300, 'aria-label': 'Your character' }) as HTMLCanvasElement;
  const stage = h('div.charsel-stage', {}, canvas, h('span.tip', {}, 'This is you, as everyone sees you'));
  const cam = new Camera();
  cam.resize(250, 300);
  cam.bounds = { minX: -2, maxX: 2, minZ: -2.4, maxZ: 2.4 };
  cam.zoom = 1;
  let phase = 0;
  let raf = 0;
  const paint = () => {
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, canvas.width, canvas.height);
    cam.update(1, { x: 0, z: 0 });
    phase += 0.09;
    drawPerson(g, cam, { x: 0, z: 0.4, facing: 0.35, color, look, name, moving: true, walkPhase: phase, you: true }, performance.now());
    raf = requestAnimationFrame(paint);
  };

  const nameInput = h('input', { type: 'text', maxlength: 24, value: name, placeholder: 'Your name', 'aria-label': 'Your name', autocomplete: 'nickname' }) as HTMLInputElement;
  nameInput.addEventListener('input', () => (name = nameInput.value.trim() || name));
  const shuffle = h('button.btn', { type: 'button', title: 'A name made up for you' }, '🎲');
  shuffle.addEventListener('click', () => {
    name = randomName();
    nameInput.value = name;
  });

  /** A row of swatches, one picked. */
  const swatches = (colors: readonly string[], pick: (i: number) => void, picked: () => number, names?: readonly string[]) => {
    const row = h('div.swatches');
    const draw = () =>
      row.replaceChildren(
        ...colors.map((c, i) =>
          h('button.swatch', {
            type: 'button',
            style: `background:${c}`,
            class: picked() === i ? 'sel' : '',
            'aria-label': names?.[i] ?? c,
            title: names?.[i] ?? c,
            onclick: () => {
              pick(i);
              draw();
            },
          }),
        ),
      );
    draw();
    return row;
  };
  const colorRow = swatches(
    AVATAR_COLORS,
    (i) => (color = AVATAR_COLORS[i]),
    () => AVATAR_COLORS.indexOf(color),
  );
  const skinRow = swatches(
    SKIN_TONES,
    (i) => (look = { ...look, skin: i }),
    () => look.skin,
  );
  const hairRow = swatches(
    HAIR_COLORS,
    (i) => (look = { ...look, hair: i }),
    () => look.hair,
    HAIR_COLOR_NAMES,
  );
  const styleRow = h('div.seg', { role: 'radiogroup', 'aria-label': 'Hairstyle' });
  const drawStyles = () =>
    styleRow.replaceChildren(
      ...HAIR_STYLES.map((s, i) =>
        h(
          'button.btn',
          {
            type: 'button',
            role: 'radio',
            'aria-checked': String(look.style === i),
            class: look.style === i ? 'on' : '',
            onclick: () => {
              look = { ...look, style: i };
              drawStyles();
            },
          },
          s,
        ),
      ),
    );
  drawStyles();
  const random = h('button.btn', { type: 'button' }, '🎲 Surprise me');
  random.addEventListener('click', () => {
    look = randomLook();
    color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    for (const el of [skinRow, hairRow, colorRow]) el.querySelectorAll('.swatch').forEach((b, i) => b.classList.toggle('sel', i === (el === skinRow ? look.skin : el === hairRow ? look.hair : AVATAR_COLORS.indexOf(color))));
    drawStyles();
  });

  const done = h('button.btn.primary', { type: 'button' }, first ? 'Come on in' : 'Save');
  const opts = h(
    'div.charsel-opts',
    {},
    account ? h('p.setting-note', { style: 'margin:0 0 8px' }, `You're ${account.name}, with your own account.`) : h('label', {}, 'Name'),
    account ? null : h('div.webhook', {}, nameInput, shuffle),
    h('label', {}, 'Color'),
    colorRow,
    h('label', {}, 'Skin'),
    skinRow,
    h('label', {}, 'Hair'),
    hairRow,
    h('label', {}, 'Hairstyle'),
    styleRow,
    h('div.seg', { style: 'margin-top:14px' }, random),
  );
  const el = h(
    'div.modal.charsel',
    { role: 'dialog', 'aria-label': 'Your character' },
    h('header', {}, h('h2', {}, first ? '👋 Who are you?' : '🧍 Your character')),
    h('div.body', {}, stage, opts),
    h('footer', {}, h('span.grow', {}, 'Your teammates see your name and color on what you type and send.'), done),
  );
  const modal = openModal(el, { escCloses: !first, backdropCloses: !first, onClose: () => cancelAnimationFrame(raf) });
  paint();
  done.addEventListener('click', () => {
    const p: Profile = { name: account?.name ?? (nameInput.value.trim() || name), color, look };
    saveProfile(p);
    store.profile = p;
    modal.close();
    onDone(p);
  });
  if (!account) setTimeout(() => nameInput.focus(), 30);
}
