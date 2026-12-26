// Reads a pattern written in the author's notation, e.g. "?? ▶ ○ ↗ ◇?" or "○ ▶ ◎ + ◎".
import { D } from './data.js';
import { isRel, relChar, glyph, relGlyph } from './glyph.js';
import { relTone, tone } from './data.js';
export function parseIcon(raw) {
  const note = (raw.match(/[（(].*[)）]/) || [''])[0];         // author notes such as (建议使用循环箭头)
  const s = raw.replace(note, '').trim();
  const loop = s.includes('↺');
  const spaced = [...s.replace('↺', '')].map(c => isRel(c) ? ` ${relChar(c)} ` : c).join('');
  const cols = [[]], rels = []; let tiles = [];
  for (const t of spaced.split(/\s+/).filter(Boolean)) {
    tiles.push(t);
    if (isRel(t)) { rels.push(t); cols.push([]); }
    else if (t !== '+') cols.at(-1).push(t);                   // a free-standing + joins parallel items
  }
  return { cols, rels, loop, note, tiles };
}
export const relByIcon = c => D.relations.find(r => r.icon_relation.trim() === relChar(c));
export const symbolsByIcon = i => D.symbols.filter(s => s.icon_symbol === i.replace('−', '-'));
const iconTone = i => { const m = symbolsByIcon(i); return m[0] ? tone(m[0]) : 'ink'; };
/** Inline drawing of a whole pattern string. */
export function patternLine(raw, size = 24) {
  const p = parseIcon(raw);
  return `<span class="pline">${p.tiles.map(t => tile(t, size)).join('')}${p.loop ? `<span class="plus" style="font-size:${size * .9}px">↺</span>` : ''}</span>`;
}
export const tile = (t, size = 24) => t === '+' ? `<span class="plus" style="font-size:${size * .8}px">+</span>`
  : isRel(t) ? relGlyph(t, { h: size * .6, tone: relTone(relByIcon(t)) }) : glyph(t, { size, tone: iconTone(t) });
/** Turn a pattern record into a node-and-edge map. Labels come from desc_pattern when the counts match. */
export function patternToMap(p) {
  const { cols, rels, loop } = parseIcon(p.icon_pattern);
  let labels = p.desc_pattern.split(/\s*(?:→|↔|←|\+)\s*/).filter(Boolean);
  if (loop) labels = labels.slice(0, -1);
  const total = cols.flat().length, use = labels.length === total;
  let n = 0; const nodes = [], edges = [], ids = [];
  cols.forEach((col, c) => { ids[c] = col.map((icon, r) => {
    const id = `n${n}`; nodes.push({ id, icon, label: use ? labels[n] : '', col: c, row: r, of: col.length }); n++; return id; }); });
  rels.forEach((ch, i) => { for (const a of ids[i]) for (const b of ids[i + 1]) edges.push({ id: `e${edges.length}`, from: a, to: b, rel: relByIcon(ch).id_relation }); });
  if (loop) edges.push({ id: `e${edges.length}`, from: ids.at(-1)[0], to: ids[0][0], rel: relByIcon(rels[0]).id_relation });
  return { nodes, edges, labelled: use };
}
/** Workbook patterns whose icon sequence has the same shape as a learner's map. */
export function matchPatterns(map) {
  const sig = (nodes, edges) => { const ic = Object.fromEntries(nodes.map(n => [n.id, (n.icon || '').replace('−', '-')]));
    const out = id => edges.filter(x => x.from === id).length, into = id => edges.filter(x => x.to === id).length;   // tells one-to-many from many-to-one
    return edges.map(e => `${ic[e.from]}${out(e.from)}|${e.rel}|${into(e.to)}${ic[e.to]}`).sort().join(' & '); };
  if (!map.edges.length) return [];
  const mine = sig(map.nodes, map.edges);
  return D.patterns.filter(p => { const m = patternToMap(p); return m.nodes.length === map.nodes.length && sig(m.nodes, m.edges) === mine; });
}
