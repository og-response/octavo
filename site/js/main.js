import { Stage } from './stage.js';
import { Sheet, blend } from './sheet.js';
import { Letter } from './letter.js';
import { Order } from './order.js';

const find = (selector) => document.querySelector(selector);
const sheet = new Sheet(find('#sheet'));
const letter = new Letter(find('#page'), (html) => { sheet.cover.innerHTML = html; });
const order = new Order(find('#cards'), find('.order .tools'), find('#order-said'));
const steps = [...find('#steps').children];
const flat = { tilt: 0, lean: 0, roll: 0, folds: 0, gap: 0, ring: 0, seen: 1 };

const SHOTS = [
  ['home', 'Home', 'The last file with the page where you stopped, its sections, and the recent files.'],
  ['read', 'Read', 'Tabs, search, selection, bookmarks, and small pages in groups of eight.'],
  ['edit', 'Edit', 'The text that a page already has, and new text, pictures, links, watermarks, headers and footers.'],
  ['sign', 'Sign', 'Forms, check marks, dates and a signature that is drawn, typed or taken from a picture.'],
  ['pages', 'Pages', 'Drag, rotate, delete, extract, and insert pages from other files.'],
  ['export', 'Export', 'Word, PowerPoint, PNG, HTML, RTF and plain text: all pages, this one, or those you pick.'],
  ['dark', 'Dark', 'A dark theme is one press away.'],
];

const startShots = () => {
  const row = find('#modes');
  row.innerHTML = SHOTS.map(([, name]) => `<button role="tab" aria-controls="shot">${name}</button>`).join('');
  const tabs = [...row.children];
  const pick = (index) => {
    const [key, name, text] = SHOTS[index];
    tabs.forEach((tab, place) => { tab.setAttribute('aria-selected', place === index); tab.tabIndex = place === index ? 0 : -1; });
    find('#shot').innerHTML = `<img src="img/${key}.webp" width="1280" height="860" alt="The Octavo window: ${name}">`;
    find('#shot-text').textContent = text;
  };
  row.addEventListener('click', ({ target }) => tabs.includes(target) && pick(tabs.indexOf(target)));
  row.addEventListener('keydown', ({ key }) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[key];
    if (!move) return;
    const index = (tabs.indexOf(document.activeElement) + move + tabs.length) % tabs.length;
    pick(index);
    tabs[index].focus();
  });
  pick(1);
};

const scene = (box, inside, view) => {
  const middle = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const small = view.width < 900;
  const sway = Math.sin(view.time * 0.5);
  if (box.name === 'hero') return { ...flat, ...middle, size: box.w / (small ? 3.7 : 4), tilt: 52 + sway, lean: 0, roll: -24 + sway * 0.6 };
  if (box.name === 'fold') {
    const folds = Math.min(3, inside * 3.5);
    const open = 1 - Math.max(0, folds - 2);
    const size = Math.min(box.w / (small ? 4.1 : 4.5), box.h / 2.7) * (1 + 0.5 * Math.min(folds, 3) / 3);
    return { ...flat, ...middle, size, tilt: 24 - 8 * (1 - open), lean: -26 + sway, roll: -5, folds };
  }
  if (box.name === 'edit') return { ...flat, ...middle, size: box.w, folds: 3 };
  if (box.name === 'order') {
    const gap = parseFloat(getComputedStyle(find('#cards')).columnGap);
    return { ...flat, ...middle, size: (box.w - 3 * gap) / 4, gap };
  }
  if (box.name === 'look') return { ...flat, x: view.width * 0.3, y: view.height * 1.7, size: view.width * 0.14 };
  return { ...flat, ...middle, size: box.w / 4, ring: 1 };
};

const WORDS = [['fold', find('.steps')], ['edit', find('.edit .say')], ['order', find('.order .words')]];

const draw = (view) => {
  const { from, to, mix, inside } = view;
  const state = blend(scene(from, inside, view), scene(to, 0, view), mix);
  const resting = mix === 0 ? from.name : mix === 1 ? to.name : '';
  find('#page').classList.toggle('away', !(resting === 'edit') && (from.name === 'edit' || to.name === 'edit'));
  find('#cards').classList.toggle('away', to.name === 'order' && from.name !== 'order' && mix < 1);
  if (resting === 'edit' || resting === 'order' || resting === 'look' || (from.name === 'order' && mix > 0)) state.seen = 0;
  const near = (name) => (from.name === name ? 1 - Math.min(1, mix / 0.35) : to.name === name ? Math.max(0, (mix - 0.65) / 0.35) : 1);
  for (const [name, part] of WORDS) part.style.opacity = near(name);
  const ending = to.name === 'finish';
  const ring = find('#ring');
  const whole = ending ? (from.name === 'finish' ? 1 : Math.max(0, mix - 0.86) / 0.14) : 0;
  ring.style.setProperty('--whole', whole);
  if (ending && whole === 1) state.seen = 0;
  sheet.show(state, to);
  const turn = Math.min(1, Math.max(0, (view.height * 0.86 - (to.y + to.h * 0.5)) / (view.height * 0.3)));
  ring.style.setProperty('--turn', whole === 1 ? turn : 0);
  const now = from.name === 'fold' ? Math.min(2, Math.floor(Math.min(3, inside * 3.5) - 0.5)) : -1;
  steps.forEach((step, index) => step.classList.toggle('now', index === now));
};

startShots();
letter.start();
order.start();
new Stage({ hero: find('#hero-spot'), fold: find('#fold-spot'), edit: find('#page'), order: find('#cards'), look: find('#shot'), finish: find('#ring') }, draw);
