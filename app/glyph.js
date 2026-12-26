// Draws the author's symbol strings (△ ◇ □ ○ ◎ ? # + -) and relation icons as SVG line art.
import { esc } from './util.js';
const S = {                                         // each base shape sits in a 24×24 box
  '△':'<path d="M12 3.5 21.5 20.5H2.5Z"/>', '◇':'<path d="M12 2.5 21.5 12 12 21.5 2.5 12Z"/>',
  '□':'<path d="M4 4H20V20H4Z"/>', '○':'<circle cx="12" cy="12" r="9"/>',
  '◎':'<circle cx="12" cy="12" r="9.3"/><circle cx="12" cy="12" r="5.2"/>',
  '?':'<path d="M7 8.2A5 5 0 1 1 13.6 13C12.4 13.7 12 14.3 12 16"/><circle cx="12" cy="20" r="1.2"/>',
  '#':'<path d="M9.5 3.5 7 20.5M17 3.5 14.5 20.5M3.8 9H20.8M3 15.2H20"/>',
  '!':'<path d="M12 3.5V15"/><circle cx="12" cy="20" r="1.2"/>',
};
const STEP = 17;                                    // neighbouring shapes overlap, as in the video
/** Inner SVG for a symbol string, with its width. */
export function glyphParts(str) {
  let x = 0, out = '', last = null;
  for (const ch of String(str ?? '').replace(/\s/g, '')) {
    if (S[ch]) { if (last) x += STEP; out += `<g transform="translate(${x} 0)">${S[ch]}</g>`; last = ch; }
    else if ('+-−'.includes(ch) && last) {
      const open = last === '?' || last === '#';    // + and - sit inside closed shapes, beside open ones
      const cx = x + (open ? 23 : 12), cy = last === '△' ? 15 : 12; if (open) x += 9;
      out += `<path d="M${cx - 4.5} ${cy}h9${ch === '+' ? `M${cx} ${cy - 4.5}v9` : ''}"/>`;
    }
  }
  return { svg: out, w: x + 24 };
}
export function glyph(str, { size = 24, tone = 'ink', sw = 1.8, title = '' } = {}) {
  const g = glyphParts(str);
  return `<svg class="g t-${tone}" viewBox="-1 -1 ${g.w + 2} 26" width="${((g.w + 2) * size / 26).toFixed(1)}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round" ${title ? `role="img" aria-label="${esc(title)}"` : 'aria-hidden="true"'}>${g.svg}</svg>`;
}
const R = {                                         // relation icons in a 32×16 box
  '→':'<path d="M2 8H29M23 2.5 29 8 23 13.5"/>',
  '∽':'<path d="M3 10C7 1 12 2 16 8S25 15 29 6"/>',
  '∞':'<path d="M16 8C12 2 4 1 4 8S12 14 16 8 28 1 28 8 20 14 16 8Z"/>',
  '↔':'<path d="M3 8H29M9 2.5 3 8 9 13.5M23 2.5 29 8 23 13.5"/>',
  '↦':'<path d="M3 3V13M3 8H29M23 2.5 29 8 23 13.5"/>',
  '▶':'<path d="M9 1.5 25 8 9 14.5Z" fill="currentColor"/>',
  '↗':'<path d="M8 14.5 23 2M14 1.5H23.5V10"/>',
  '⇢':'<path d="M2 8H7M11 8H16M20 8H29M23 2.5 29 8 23 13.5"/>',
  '⇒':'<path d="M2 5H25M2 11H25M21 1 29 8 21 15"/>',
  '⇄':'<path d="M3 4.5H28M23.5 1 28 4.5 23.5 8M29 11.5H4M8.5 8 4 11.5 8.5 15"/>',
};
// The sheets spell some relation icons more than one way. Display only; source strings are untouched.
const SAME = {'►':'▶', '∿':'∽', '∼':'∽'};
export const relChar = c => SAME[c] || c;
export const isRel = c => !!R[relChar(c)];
export const relInner = c => R[relChar(String(c).trim())] || '';
export function relGlyph(c, { h = 14, tone = 'ink' } = {}) {
  return `<svg class="g t-${tone}" viewBox="0 -1 32 18" width="${h * 1.78}" height="${h}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">${relInner(c)}</svg>`;
}
