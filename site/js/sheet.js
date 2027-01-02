import { BACK, FRONT, paper } from './pages.js';

const TALL = 1.414;
const THICK = 1.6;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);
const mixed = (a, b, t) => a + (b - a) * t;
const RING = [[0, 0], [1, 0], [2, 0], [2, 1], [0, 1], [0, 2], [1, 2], [2, 2]];

export class Sheet {
  constructor(element) {
    this.element = element;
    this.base = 380;
    element.style.setProperty('--w', `${this.base}px`);
    element.innerHTML = `<div class="room">${FRONT.map((front, i) => `<div class="leaf"><div class="face">${paper(front, i < 4)}</div><div class="face back">${paper(BACK[i], i < 4)}</div></div>`).join('')}</div>`;
    this.leaves = [...element.firstElementChild.children];
  }

  get cover() {
    return this.leaves[4].querySelector('.letter');
  }

  show(state, shift) {
    const width = this.base;
    const height = width * TALL;
    const { x, y, size, tilt, lean, roll, folds, gap, ring, seen } = state;
    const [one, two, three] = [0, 1, 2].map((fold) => ease(clamp(folds - fold)));
    this.element.style.visibility = seen > 0.01 ? 'visible' : 'hidden';
    if (seen <= 0.01) return;
    this.element.style.opacity = seen;
    const scale = size / width;
    const whole = new DOMMatrix().translate(x, y).rotateAxisAngle(1, 0, 0, tilt).rotateAxisAngle(0, 1, 0, lean).rotate(roll).scale(scale, scale, scale)
      .translate(width * (one + three * 0.5), -height * 0.5 * two);
    this.leaves.forEach((leaf, i) => {
      const [column, row] = [i % 4, i < 4 ? 0 : 1];
      const fold = new DOMMatrix();
      if (column === 1 || column === 2) fold.multiplySelf(new DOMMatrix().translate(-width, 0, -4 * THICK * three).rotateAxisAngle(0, 1, 0, 180 * three).translate(width, 0));
      if (row === 0) fold.multiplySelf(new DOMMatrix().translate(0, 0, -2 * THICK * two).rotateAxisAngle(1, 0, 0, 180 * two));
      if (column > 1) fold.multiplySelf(new DOMMatrix().translate(0, 0, -THICK * one).rotateAxisAngle(0, 1, 0, 180 * one));
      fold.translateSelf((column - 1.5) * (width + gap / scale), (row - 0.5) * (height + gap / scale));
      const at = whole.multiply(fold);
      const facing = at.m33 / scale;
      if (ring) {
        const way = ease(clamp(ring * 1.5 - i * 0.07));
        const cell = shift.w / 3;
        const [toX, toY] = [shift.x + (RING[i][0] + 0.5) * cell, shift.y + (RING[i][1] + 0.5) * cell];
        const arc = Math.sin(way * Math.PI);
        const place = new DOMMatrix().translate(mixed(x + (column - 1.5) * size, toX, way), mixed(y + (row - 0.5) * size * TALL, toY, way), arc * 60 + i)
          .rotate(arc * (i % 2 ? 14 : -14))
          .scale(mixed(scale, cell / width, way), mixed(scale, cell / height, way), 1);
        leaf.style.transform = place;
        leaf.style.setProperty('--blank', clamp(way * 2.4 - 1.2));
        leaf.style.setProperty('--shade', 0);
        leaf.style.setProperty('--dusk', 0);
        return;
      }
      leaf.style.transform = at;
      leaf.style.setProperty('--blank', 0);
      leaf.style.setProperty('--shade', clamp((0.72 - facing) * 0.5));
      leaf.style.setProperty('--dusk', clamp((0.72 + facing) * 0.5));
    });
  }
}

export const blend = (a, b, t) => {
  const way = ease(t);
  return Object.fromEntries(Object.keys(a).map((key) => [key, mixed(a[key], b[key], way)]));
};
