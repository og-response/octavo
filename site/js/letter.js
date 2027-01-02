import { LETTER } from './pages.js';

export class Letter {
  constructor(element, changed) {
    Object.assign(this, { element, changed, past: [], tool: 'text' });
    element.innerHTML = `<div class="letter">${LETTER}</div>`;
    this.letter = element.firstElementChild;
    this.undoButton = document.querySelector('#page-undo');
    this.tools = { text: document.querySelector('#tool-text'), sign: document.querySelector('#tool-sign') };
  }

  get plain() {
    return [...this.letter.querySelectorAll('[data-edit]')].map(({ textContent }) => textContent);
  }

  get ink() {
    return this.letter.querySelector('svg');
  }

  start() {
    this.pick('text');
    for (const [name, button] of Object.entries(this.tools)) button.addEventListener('click', () => this.pick(name));
    this.undoButton.addEventListener('click', () => this.undo());
    this.letter.addEventListener('focusin', () => { this.before = this.shot(); });
    this.letter.addEventListener('focusout', () => {
      if (this.before && this.before.plain.join() !== this.plain.join()) this.keep(this.before);
      this.before = null;
    });
    this.letter.addEventListener('pointerdown', (event) => this.sign(event));
  }

  shot() {
    return { plain: this.plain, ink: this.ink.innerHTML };
  }

  keep(shot) {
    this.past.push(shot);
    this.undoButton.disabled = false;
    this.tell();
  }

  tell() {
    const copy = this.letter.cloneNode(true);
    copy.querySelectorAll('[data-edit]').forEach((part) => part.removeAttribute('contenteditable'));
    this.changed(copy.innerHTML);
  }

  undo() {
    const shot = this.past.pop();
    this.letter.querySelectorAll('[data-edit]').forEach((part, index) => { part.textContent = shot.plain[index]; });
    this.ink.innerHTML = shot.ink;
    this.undoButton.disabled = !this.past.length;
    this.tell();
  }

  pick(tool) {
    this.tool = tool;
    for (const [name, button] of Object.entries(this.tools)) button.setAttribute('aria-pressed', name === tool);
    this.letter.classList.toggle('signing', tool === 'sign');
    this.letter.querySelectorAll('[data-edit]').forEach((part, index) => {
      if (tool === 'sign') { part.removeAttribute('contenteditable'); part.removeAttribute('role'); return; }
      part.contentEditable = 'plaintext-only';
      part.spellcheck = false;
      part.setAttribute('role', 'textbox');
      part.setAttribute('aria-label', ['Title', 'First paragraph', 'Second paragraph'][index]);
    });
  }

  sign(event) {
    if (this.tool !== 'sign') return;
    event.preventDefault();
    const before = this.shot();
    const box = this.letter.getBoundingClientRect();
    const at = ({ clientX, clientY }) => `${Math.round(((clientX - box.left) / box.width) * 1000)} ${Math.round(((clientY - box.top) / box.height) * 1414)}`;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let way = `M${at(event)}l0 0`;
    path.setAttribute('d', way);
    this.ink.append(path);
    this.letter.setPointerCapture(event.pointerId);
    const move = (next) => { way += `L${at(next)}`; path.setAttribute('d', way); };
    const end = () => {
      this.letter.removeEventListener('pointermove', move);
      this.keep(before);
    };
    this.letter.addEventListener('pointermove', move);
    this.letter.addEventListener('lostpointercapture', end, { once: true });
  }
}
