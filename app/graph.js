// Turns { nodes, edges } into SVG. Used by the lesson diagrams, the Writing Studio and the Relation Builder.
import { esc } from './util.js';
import { D, HEX, relTone, tone } from './data.js';
import { glyphParts, relInner } from './glyph.js';
import { symbolsByIcon } from './notation.js';
const ICON = 40;
export function wrap(label, max = 18, lines = 3) {
  const out = ['']; for (const w of String(label || '').split(/\s+/)) {
    const cur = out.at(-1); if (cur && (cur + ' ' + w).length > max) out.push(w); else out[out.length - 1] = cur ? cur + ' ' + w : w; }
  if (out.length > lines) { out.length = lines; out[lines - 1] += '…'; }
  return out.filter(Boolean);
}
const visLen = s => [...s].reduce((n, c) => n + (c > '\u2e80' ? 1.8 : 1), 0);
export function box(n) {                             // half-width and extents around the icon centre
  const l = wrap(n.label), g = glyphParts(n.icon || '');
  const w = Math.max(g.w * ICON / 24, ...l.map(s => visLen(s) * 7.6), 40) / 2 + 9;
  return { w, up: ICON / 2 + 9, down: ICON / 2 + 8 + l.length * 17, lines: l, gw: g.w * ICON / 24 };
}
function trim(from, to) {                            // where the line towards `to` leaves the box of `from`
  const b = box(from), dx = to.x - from.x, dy = to.y - from.y, v = dy > 0 ? b.down : b.up;
  const k = Math.min(dx ? b.w / Math.abs(dx) : 9, dy ? v / Math.abs(dy) : 9, .48);
  return [from.x + dx * k, from.y + dy * k];
}
const nodeTone = n => { const s = (n.symbol && D.symbol[n.symbol]) || symbolsByIcon(n.icon || '')[0]; return s ? tone(s) : 'ink'; };
export function nodeSVG(n, cls = '') {
  const b = box(n), k = ICON / 24, g = glyphParts(n.icon || '');
  const blank = !n.icon ? `<circle cx="0" cy="0" r="15" stroke-dasharray="3 4" stroke-width="1.4"/>` : '';
  return `<g class="node ${cls}" data-node="${n.id}" transform="translate(${n.x} ${n.y})">
    <title>${esc(n.label || 'Unlabelled')}</title>
    <rect class="hit" x="${-b.w}" y="${-b.up}" width="${b.w * 2}" height="${b.up + b.down}" rx="3"/>
    <g fill="none" stroke="${HEX[nodeTone(n)]}" stroke-width="1.9" stroke-linejoin="round"><g transform="translate(${-g.w * k / 2} ${-ICON / 2}) scale(${k})">${g.svg}</g>${blank}</g>
    <text text-anchor="middle">${b.lines.map((l, i) => `<tspan x="0" y="${ICON / 2 + 18 + i * 17}">${esc(l)}</tspan>`).join('')}</text></g>`;
}
export function edgeSVG(e, by, cls = '', bend = 0) {
  const a = by[e.from], b = by[e.to], r = D.relation[e.rel]; if (!a || !b || !r) return '';
  const [x1, y1] = trim(a, b), [x2, y2] = trim(b, a), col = HEX[relTone(r)], ic = r.icon_relation.trim();
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  const cx = (x1 + x2) / 2 + nx * bend * 2, cy = (y1 + y2) / 2 + ny * bend * 2, mx = (x1 + x2) / 2 + nx * bend, my = (y1 + y2) / 2 + ny * bend;
  const d = `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`;
  const head = (hx, hy, px, py) => { const t = Math.atan2(hy - py, hx - px), p = o => `${hx - 10 * Math.cos(t + o)} ${hy - 10 * Math.sin(t + o)}`;
    return ic === '▶' ? `<path d="M${hx} ${hy}L${p(.45)}L${p(-.45)}Z" fill="${col}"/>` : `<path d="M${p(.5)}L${hx} ${hy}L${p(-.5)}"/>`; };
  const both = ic === '↔' || ic === '⇄', plain = ic === '∞' || ic === '∽';
  const line = ic === '⇒' || ic === '⇄' ? `<path d="${d}" stroke-width="5"/><path d="${d}" stroke="#fff" stroke-width="1.8"/>` : `<path d="${d}" ${ic === '⇢' ? 'stroke-dasharray="7 5"' : ''}/>`;
  const verb = e.verb ? e.verb.replace(/_/g, ' ') : r.name_relation, w = 40 + verb.length * 7.2;
  return `<g class="edge ${cls}" data-edge="${e.id}"><title>${esc(a.label)} ${esc(verb)} ${esc(b.label)}</title>
    <path class="hit" d="${d}"/><g fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round">${line}${plain ? '' : head(x2, y2, cx, cy)}${both ? head(x1, y1, cx, cy) : ''}</g>
    <g class="pill" transform="translate(${mx} ${my})"><rect x="${-w / 2}" y="-12" width="${w}" height="24" rx="12" stroke="${col}"/>
    <g transform="translate(${-w / 2 + 8} -5.5) scale(.68)" fill="none" stroke="${col}" stroke-width="2.4" color="${col}" stroke-linejoin="round">${relInner(ic)}</g>
    <text x="${-w / 2 + 33}" y="4.5">${esc(verb)}</text></g></g>`;
}
/** Curve edges that share the same two nodes so they do not sit on top of each other. */
export function edgeBends(edges) {
  const seen = {}; return edges.map(e => { const k = [e.from, e.to].sort().join(); const i = seen[k] = (seen[k] ?? -1) + 1;
    return i ? (i % 2 ? 34 : -34) * Math.ceil(i / 2) * (e.from < e.to ? 1 : -1) : 0; });
}
export function layoutColumns(map, { vertical = false, gapX = 230, gapY = 130, x0 = 100, y0 = 90 } = {}) {
  gapX = Math.max(gapX, Math.max(...map.nodes.map(n => box(n).w)) * 2 + 150);   // room for the relation label and arrowhead
  const most = Math.max(...map.nodes.map(n => n.of || 1));
  for (const n of map.nodes) { const main = n.col ?? 0, off = (n.row ?? 0) - ((n.of || 1) - 1) / 2;
    n.x = vertical ? x0 + (off + (most - 1) / 2) * 170 : x0 + main * gapX;
    n.y = vertical ? y0 + main * gapY : y0 + (off + (most - 1) / 2) * gapY; }
  return map;
}
export function bounds(nodes, pad = 14) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const n of nodes) { const q = box(n); a = Math.min(a, n.x - q.w); b = Math.min(b, n.y - q.up); c = Math.max(c, n.x + q.w); d = Math.max(d, n.y + q.down); }
  return nodes.length ? [a - pad, b - pad, c - a + pad * 2, d - b + pad * 2] : [0, 0, 100, 100];
}
/** Read-only drawing. */
export function staticGraph(map, label = 'Logic diagram') {
  const by = Object.fromEntries(map.nodes.map(n => [n.id, n])), v = bounds(map.nodes), bend = edgeBends(map.edges);
  return `<svg class="graph" viewBox="${v.join(' ')}" style="max-width:${Math.round(v[2])}px" role="img" aria-label="${esc(label)}">${map.edges.map((e, i) => edgeSVG(e, by, '', bend[i])).join('')}${map.nodes.map(n => nodeSVG(n)).join('')}</svg>`;
}
