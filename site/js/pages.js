const line = (d, more = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="5" ${more}/>`;
const bar = (x, y, w, h = 7, fill = 'currentColor') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const words = (x, y, size, text, fill = 'currentColor') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" letter-spacing="-0.04em" fill="${fill}">${text}</text>`;
const RED = '#d91b3c';
const grid = (on) => Array.from({ length: 8 }, (_, i) => bar((i % 4) * 26, Math.floor(i / 4) * 38, 22, 34, i === on ? RED : '#d9d7df')).join('');

const PAGES = {
  2: ['Read', `${[0, 1, 2, 3, 4, 5].map((i) => bar(0, i * 14, i === 5 ? 56 : 100)).join('')}`],
  3: ['Search', `${bar(28, 22, 46, 20, '#f7b9c4')}${[0, 1, 2, 3, 4].map((i) => bar(0, i * 14, 100)).join('')}`],
  4: ['Edit the text', `${words(-3, 62, 84, 'Aa')}${bar(95, -4, 4, 78, RED)}`],
  5: ['Sign', line('M0 56C18 12 30 -8 34 8C38 28 14 70 26 68C38 66 42 34 52 36C60 38 48 62 60 62C70 62 74 46 84 40', `style="stroke:${RED}"`) + bar(0, 76, 100, 2)],
  6: ['Fill forms', [0, 1, 2].map((i) => `<rect x="2" y="${i * 26 + 2}" width="17" height="17" fill="none" stroke="currentColor" stroke-width="3"/>${bar(30, i * 26 + 7, 66)}`).join('') + line('M5 10L10 15L20 0', `style="stroke:${RED}"`)],
  7: ['Links', words(0, 50, 50, 'a → b')],
  8: ['Order pages', grid(5)],
  9: ['Export', words(-2, 24, 27, 'Word') + words(-2, 49, 27, 'Slides', RED) + words(-2, 74, 27, 'PNG')],
  10: ['Watermarks', `<g transform="rotate(-32 50 40)">${words(0, 52, 38, 'DRAFT', '#d9d7df')}</g>`],
  11: ['Bookmarks', `<path d="M60 -50H92V60L76 44L60 60Z" fill="${RED}"/>`],
  12: ['Locked files', `<path d="M50 4A19 19 0 0 0 39 38L30 76H70L61 38A19 19 0 0 0 50 4Z" fill="currentColor"/>`],
  13: ['Damaged files', `<path d="M0 0H100V30L82 40L90 52L62 62L54 78H0Z" fill="#d9d7df"/><path d="M104 38L90 46L97 57L70 67L63 82H104Z" fill="${RED}"/>`],
  14: ['Tabs', `${bar(0, 0, 46, 20)}${bar(50, 0, 24, 20, '#d9d7df')}${bar(78, 0, 22, 20, '#d9d7df')}${bar(0, 20, 100, 54)}`],
  15: ['Undo', line('M20 8L4 24L20 40M6 24H64A22 22 0 0 1 64 68H30')],
  16: ['browsers inside', words(20, 72, 104, '0')],
};
const DRESS = { 12: 'ink', 16: 'ink' };

export const LETTER = `
  <h3 data-edit>Notes on folding paper</h3><i class="bar"></i>
  <p class="text" data-edit>One sheet of paper, folded three times, gives eight leaves. Printed on both sides they are sixteen pages.</p>
  <p class="text" data-edit>Before it is folded the pages lie in a strange order, and half of them stand on their head.</p>
  <p class="line">Signature</p><svg viewBox="0 0 1000 1414"></svg>`;

export const paper = (number, turned = false) => (number === 1
  ? `<div class="letter">${LETTER}</div>`
  : `<div class="paper ${DRESS[number] ?? ''} ${turned ? 'turned' : ''}"><b>${number}</b><svg viewBox="0 0 100 80">${PAGES[number][1]}</svg><strong>${PAGES[number][0]}</strong></div>`);
export const titleOf = (number) => (number === 1 ? 'Cover' : PAGES[number][0]);
export const FRONT = [8, 9, 12, 5, 1, 16, 13, 4];
export const BACK = [7, 10, 11, 6, 2, 15, 14, 3];
