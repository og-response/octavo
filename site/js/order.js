import { FRONT, paper, titleOf } from './pages.js';

export class Order {
  constructor(element, tools, said) {
    Object.assign(this, { element, tools, said, past: [], chosen: 8 });
    this.pages = FRONT.map((number, index) => ({ number, turned: index < 4 }));
  }

  start() {
    this.element.innerHTML = this.pages.map(({ number }) => `<div class="card" role="option" data-page="${number}">${paper(number, true)}</div>`).join('');
    this.cards = new Map([...this.element.children].map((card) => [Number(card.dataset.page), card]));
    this.cards.get(1).innerHTML = `<div class="paper">${paper(1)}</div>`;
    this.element.addEventListener('pointerdown', (event) => this.press(event));
    this.element.addEventListener('dblclick', () => this.act('turn'));
    this.element.addEventListener('keydown', (event) => this.key(event));
    this.tools.addEventListener('click', ({ target }) => target.dataset.do && this.act(target.dataset.do));
    this.draw();
  }

  get done() {
    return this.pages.every(({ number, turned }, index) => !turned && (!index || this.pages[index - 1].number < number));
  }

  draw() {
    const before = new Map([...this.cards].map(([number, card]) => [number, card.getBoundingClientRect()]));
    this.pages.forEach(({ number, turned }, index) => {
      const card = this.cards.get(number);
      card.style.order = index;
      card.firstElementChild.classList.toggle('turned', turned);
      card.setAttribute('aria-selected', number === this.chosen);
      card.setAttribute('aria-label', `Page ${number}, ${titleOf(number)}, place ${index + 1}${turned ? ', upside down' : ''}`);
      card.tabIndex = number === this.chosen ? 0 : -1;
    });
    for (const [number, card] of this.cards) {
      if (card.classList.contains('held-up')) continue;
      card.style.transition = 'none';
      card.style.translate = '0 0';
      const now = card.getBoundingClientRect();
      const old = before.get(number);
      if (Math.abs(now.left - old.left) + Math.abs(now.top - old.top) < 1) { card.style.transition = ''; continue; }
      card.style.translate = `${old.left - now.left}px ${old.top - now.top}px`;
      card.getBoundingClientRect();
      card.style.transition = '';
      card.style.translate = '0 0';
    }
    const wrong = this.pages.filter(({ turned }) => turned).length;
    this.said.textContent = this.done ? 'In order. That is all there is to it.' : wrong ? `${wrong} upside down` : 'All upright, not yet in order';
    this.tools.querySelector('[data-do="undo"]').disabled = !this.past.length;
    this.tools.querySelector('[data-do="all"]').disabled = this.done;
  }

  keep() {
    this.past.push(this.pages.map((page) => ({ ...page })));
  }

  move(number, place) {
    const from = this.pages.findIndex((page) => page.number === number);
    if (place < 0 || place > 7 || from === place) return false;
    const [page] = this.pages.splice(from, 1);
    this.pages.splice(place, 0, page);
    return true;
  }

  act(name) {
    if (name === 'undo') { if (this.past.length) this.pages = this.past.pop(); this.draw(); return; }
    const at = this.pages.findIndex(({ number }) => number === this.chosen);
    this.keep();
    if (name === 'turn') this.pages[at].turned = !this.pages[at].turned;
    if (name === 'all') this.pages = [...this.pages].sort((a, b) => a.number - b.number).map(({ number }) => ({ number, turned: false }));
    if (name === 'back' && !this.move(this.chosen, at - 1)) this.past.pop();
    if (name === 'on' && !this.move(this.chosen, at + 1)) this.past.pop();
    this.draw();
  }

  key(event) {
    const at = this.pages.findIndex(({ number }) => number === this.chosen);
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[event.key];
    if (event.key === 'r' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.act('turn'); }
    if (!step) return;
    event.preventDefault();
    if (event.altKey) { this.keep(); if (!this.move(this.chosen, at + step)) this.past.pop(); } else if (this.pages[at + step]) this.chosen = this.pages[at + step].number;
    this.draw();
    this.cards.get(this.chosen).focus({ preventScroll: true });
  }

  press(event) {
    const card = event.target.closest('.card');
    if (!card || event.button) return;
    this.chosen = Number(card.dataset.page);
    this.draw();
    const spots = [...this.element.children].map((one) => ({ order: Number(one.style.order), box: one.getBoundingClientRect() }));
    const home = card.getBoundingClientRect();
    let started = false;
    card.setPointerCapture(event.pointerId);
    const move = ({ clientX, clientY }) => {
      const [dx, dy] = [clientX - event.clientX, clientY - event.clientY];
      if (!started && Math.hypot(dx, dy) < 6) return;
      if (!started) { started = true; this.keep(); card.classList.add('held-up'); }
      const over = spots.find(({ box }) => clientX > box.left && clientX < box.right && clientY > box.top && clientY < box.bottom);
      if (over && this.move(this.chosen, over.order)) this.draw();
      const slot = spots.find(({ order }) => order === Number(card.style.order)).box;
      card.style.translate = `${home.left + dx - slot.left}px ${home.top + dy - slot.top}px`;
    };
    card.addEventListener('pointermove', move);
    card.addEventListener('lostpointercapture', () => {
      card.removeEventListener('pointermove', move);
      card.classList.remove('held-up');
      card.style.translate = '0 0';
    }, { once: true });
  }
}
