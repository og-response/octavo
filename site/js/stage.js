const clamp = (x) => Math.min(1, Math.max(0, x));

export class Stage {
  constructor(anchors, draw, { rest = 0.2 } = {}) {
    Object.assign(this, { anchors: Object.entries(anchors), draw, rest, time: 0, last: 0, running: false });
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    new ResizeObserver(() => this.measure()).observe(document.body);
    addEventListener('resize', () => this.measure());
    document.addEventListener('visibilitychange', () => this.run());
    document.fonts.ready.then(() => this.measure());
    this.measure();
    this.run();
  }

  measure() {
    this.width = document.documentElement.clientWidth;
    this.height = innerHeight;
    this.stops = this.anchors.map(([name, element]) => {
      const pin = element.closest('[data-pin]');
      const { left, top, width, height } = element.getBoundingClientRect();
      const from = (pin ?? element).getBoundingClientRect().top + scrollY;
      const room = pin ? pin.offsetHeight - this.height : 0;
      const down = top + scrollY - from - Math.min(room, Math.max(0, scrollY - from));
      const enter = pin ? from + this.height / 2 : top + scrollY + height / 2;
      return { name, x: left, w: width, h: height, from, down, room, enter, leave: enter + room };
    });
  }

  box({ name, x, w, h, from, down, room }) {
    return { name, x, w, h, y: from + down + Math.min(room, Math.max(0, scrollY - from)) - scrollY };
  }

  place() {
    const center = scrollY + this.height / 2;
    const at = this.stops.findLastIndex(({ enter }) => enter <= center);
    const from = this.stops[Math.max(0, at)];
    const to = this.stops[Math.max(0, at) + (at >= 0 && center > from.leave && at < this.stops.length - 1 ? 1 : 0)];
    const way = to === from ? 0 : (center - from.leave) / (to.enter - from.leave);
    return {
      from: this.box(from), to: this.box(to),
      inside: from.room ? clamp((center - from.enter) / from.room) : 0,
      mix: clamp((way - this.rest) / (1 - 2 * this.rest)),
    };
  }

  run() {
    if (document.hidden || this.running) return;
    this.running = true;
    this.last = performance.now();
    const frame = (now) => {
      if (document.hidden) { this.running = false; return; }
      const step = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (!this.still.matches) this.time += step;
      this.draw({ ...this.place(), step, time: this.time, still: this.still.matches, scroll: scrollY, width: this.width, height: this.height });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
