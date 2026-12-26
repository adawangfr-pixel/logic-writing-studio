// Relation Builder: an editable node-and-relation canvas (SVG + pointer events, no libraries).
import { D, relTone, vocabFor, verb } from '../data.js';
import { esc, bi, $, $$, actions, say, uid } from '../util.js';
import { glyph, relGlyph } from '../glyph.js';
import { nodeSVG, edgeSVG, edgeBends, bounds, layoutColumns, box } from '../graph.js';
import { matchPatterns, patternToMap, patternLine } from '../notation.js';
import { store } from '../store.js';
import { labNav } from './lab.js';
const clone = o => JSON.parse(JSON.stringify(o));
const blankMap = () => ({ id: uid('M'), title: 'Untitled map', nodes: [], edges: [] });
const symFor = icon => D.symbols.find(s => s.icon_symbol === icon.replace('−', '-'));
export function mapFromPattern(id) {
  const p = D.pattern[id], m = layoutColumns(patternToMap(p), { vertical: innerWidth < 700 });
  m.nodes.forEach(n => { n.symbol = symFor(n.icon)?.id_symbol; });
  return { id: uid('M'), title: p.name_pattern, nodes: m.nodes, edges: m.edges };
}
export function mapFromGraph(g, title) {           // graphs_S / graphs_R / graphs_W records
  const [a, b] = g.nodes.split(',').map(x => x.trim());
  return { id: uid('M'), title, nodes: [{ id: 'n0', label: a, icon: '', x: 120, y: 120 }, { id: 'n1', label: b, icon: '', x: innerWidth < 700 ? 120 : 380, y: innerWidth < 700 ? 280 : 120 }], edges: [{ id: 'e0', from: 'n0', to: 'n1', rel: D.relationByName[g.edges].id_relation }] };
}
export const openMap = m => { store.s.current = m; store.save(); location.hash = 'lab-builder'; };
/** Sentence made only from the learner's labels plus a workbook template or relation word. */
export function sentenceOf(map, e) {
  const L = id => map.nodes.find(n => n.id === id)?.label || '…', r = D.relation[e.rel], t = D.templates.find(x => x.logic === r.name_relation);
  if (e.verb === 'if_then') return `If ${L(e.from)}, then ${L(e.to)}.`;
  if (e.verb) return `${L(e.from)} ${e.verb.replace(/_/g, ' ')} ${L(e.to)}.`;
  return t ? t.template.replace(/\bA\b/, () => L(e.from)).replace(/\bB\b/, () => L(e.to)) : null;
}
export const builderView = {
  title: 'Relation Builder',
  html: () => `<div class="wrap page lab">${labNav('builder')}<h1>${bi('Relation Builder', '逻辑图工具')}</h1>
    <p class="lead">${bi('Add ideas, drag them into place, and join them with a relation. Drag from the blue dot on a selected idea to connect it.', '添加观点，拖动位置，再用关系连接。')}</p>
    <div class="bar"><input id="mt" aria-label="Map title" maxlength="80"><select id="start" aria-label="Start from"><option value="">Start from…</option><option value="blank">Empty map</option><optgroup label="Workbook examples"><option value="gS">ST001 ${esc(D.sentences[0].sentence)}</option><option value="gW">W001 ${esc(D.graphsW[0].nodes)}</option></optgroup><optgroup label="Patterns">${D.patterns.filter(p => !p._hidden).map(p => `<option value="${p.id_pattern}">${esc(p.name_pattern)} ${esc(p.CN_pattern)}</option>`).join('')}</optgroup></select>
      <span class="grow"></span><button class="btn" data-do="undo">Undo</button><button class="btn" data-do="redo">Redo</button><button class="btn solid" data-do="save">${bi('Save map', '保存')}</button></div>
    <div class="builder"><div class="stage"><div class="tools"><button class="btn" data-do="add">${bi('Add idea', '添加观点')}</button><button class="btn" data-do="link" aria-pressed="false">${bi('Connect', '连接')}</button><button class="btn" data-do="del">Delete</button><button class="btn" data-do="tidy">Tidy</button></div>
      <svg id="cv" tabindex="0" aria-label="Logic map canvas"></svg><p id="hint" class="hint" role="status"></p></div>
      <aside class="panel" id="insp"></aside></div>
    <div class="cols"><section><h2>${bi('Relation for new connections', '连接关系')}</h2><div class="chips" id="rels">${D.relations.map(r => `<button class="chip" data-do="rel" data-arg="${r.id_relation}">${relGlyph(r.icon_relation.trim(), { tone: relTone(r) })} ${bi(esc(r.name_relation), esc(r.CN_relation))}</button>`).join('')}</div>
      <h2>${bi('Read the map', '读图')}</h2><div id="read"></div></section><section><h2>${bi('Check the logic', '检查逻辑')}</h2><div id="chk"></div><h2>${bi('Saved maps', '已保存')}</h2><div id="saved"></div></section></div></div>`,
  mount(el) {
    let map = clone(store.s.current || mapFromGraph(D.graphsS[0], D.sentences[0].sentence)), sel = null, rel = 'R02', linking = false, linkFrom = null, past = [], future = [], drag = null, vb = [0, 0, 800, 500];
    const cv = $('#cv', el), N = id => map.nodes.find(n => n.id === id), E = id => map.edges.find(e => e.id === id);
    const persist = () => { store.s.current = clone(map); store.save(); };
    const mark = () => { past.push(clone(map)); if (past.length > 60) past.shift(); future = []; };
    const change = f => { mark(); f(); persist(); draw(); inspect(); side(); };
    const fit = () => { const r = cv.getBoundingClientRect(), W = r.width || 700, H = r.height || 460, b = bounds(map.nodes, 24), right = Math.max(b[0] + b[2], W), bottom = Math.max(b[1] + b[3], H), k = Math.max(right / W, bottom / H, 1); vb = [0, 0, W * k, H * k]; };
    const centre = () => { if (!map.nodes.length) return; const b = bounds(map.nodes, 0), dx = (vb[2] - b[2]) / 2 - b[0], dy = (vb[3] - b[3]) / 2 - b[1]; map.nodes.forEach(n => { n.x += dx; n.y += dy; }); };
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * vb[2], y: (e.clientY - r.top) / r.height * vb[3] }; };
    const clampNode = n => { const b = box(n); n.x = Math.max(b.w + 4, Math.min(vb[2] - b.w - 4, n.x)); n.y = Math.max(b.up + 4, Math.min(vb[3] - b.down - 4, n.y)); };
    const draw = () => {
      cv.setAttribute('viewBox', vb.join(' ')); const by = Object.fromEntries(map.nodes.map(n => [n.id, n])), bend = edgeBends(map.edges), s = sel && N(sel);
      cv.innerHTML = map.edges.map((e, i) => edgeSVG(e, by, sel === e.id ? 'sel' : '', bend[i])).join('') + map.nodes.map(n => nodeSVG(n, `${sel === n.id ? 'sel' : ''} ${linkFrom === n.id ? 'src' : ''}`)).join('')
        + (s ? `<g class="handle" data-handle="${s.id}" transform="translate(${s.x + box(s).w} ${s.y})"><circle r="18" fill="transparent"/><circle r="8"/></g>` : '') + (drag?.type === 'link' ? `<path class="ghost" d="M${N(drag.id).x} ${N(drag.id).y}L${drag.x} ${drag.y}"/>` : '');
      $$('.node,.edge', cv).forEach(g => { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', $('title', g).textContent); });
      $('[data-do=undo]', el).disabled = !past.length; $('[data-do=redo]', el).disabled = !future.length; $('[data-do=del]', el).disabled = !sel;
      const lb = $('[data-do=link]', el); lb.setAttribute('aria-pressed', linking); lb.classList.toggle('on', linking);
      $('#hint', el).textContent = linking ? (linkFrom ? 'Now choose the idea it leads to.' : 'Choose the first idea.') : map.nodes.length ? '' : 'Your map is empty. Choose “Add idea”, or start from a pattern.';
    };
    const select = id => { sel = id; draw(); inspect(); };
    const addEdge = (a, b) => { if (a === b) return; const e = { id: uid('e'), from: a, to: b, rel }; change(() => { map.edges.push(e); sel = e.id; }); };
    const addNode = (x, y, from) => { const n = { id: uid('n'), label: '', icon: '', x, y }; change(() => { clampNode(n); map.nodes.push(n); if (from) map.edges.push({ id: uid('e'), from, to: n.id, rel }); sel = n.id; }); setTimeout(() => $('#nl', el)?.focus(), 0); };
    const symOptions = cur => { const g = {}; for (const s of D.symbols) (g[s.logic_cat] ??= []).push(s); return `<option value="">No symbol</option>` + Object.entries(g).map(([k, l]) => `<optgroup label="${esc(k)}">${l.map(s => `<option value="${s.id_symbol}" ${s.id_symbol === cur ? 'selected' : ''}>${esc(s.icon_symbol)}  ${esc(s.name_symbol)} ${esc(s.CN_symbol)}${s._struck ? ' (crossed out in workbook)' : ''}</option>`).join('')}</optgroup>`).join(''); };
    const inspect = () => {
      const n = sel && N(sel), e = sel && E(sel), I = $('#insp', el);
      $$('#rels .chip', el).forEach(b => { const on = b.dataset.arg === (e ? e.rel : rel); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      if (n) I.innerHTML = `<h3>${bi('Selected idea', '所选观点')}</h3><label class="f">Label <input id="nl" value="${esc(n.label)}" maxlength="80" placeholder="Name this idea"></label>${map.phrases?.length ? `<p class="note">Topic phrases from the sentence:</p><div class="chips">${map.phrases.map(p => `<button class="chip" data-do="phrase" data-arg="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}<label class="f">${bi('Symbol', '符号')} <select id="ns">${symOptions(n.symbol)}</select></label><p class="note">Arrow keys move a selected idea. Delete removes it.</p>`;
      else if (e) { const r = D.relation[e.rel]; I.innerHTML = `<h3>${bi('Selected connection', '所选关系')}</h3><p class="big">${relGlyph(r.icon_relation.trim(), { h: 20, tone: relTone(r) })} ${bi(esc(r.name_relation), esc(r.CN_relation))}</p><p>${esc(r.desc_relation)}</p>
        <label class="f">From <select id="ef">${opts(e.from)}</select></label><label class="f">Relation <select id="er">${D.relations.map(x => `<option value="${x.id_relation}" ${x === r ? 'selected' : ''}>${esc(x.name_relation)} ${esc(x.CN_relation)}</option>`).join('')}</select></label><label class="f">Word <select id="ev"><option value="">Relation name only</option>${vocabFor(r.name_relation).map(v => `<option value="${v.voc_relation}" ${v.voc_relation === e.verb ? 'selected' : ''}>${esc(verb(v))} ${esc(v.CN_relation)}</option>`).join('')}</select></label><label class="f">To <select id="et">${opts(e.to)}</select></label><p class="row"><button class="btn" data-do="swap">Reverse direction</button></p>`; }
      else I.innerHTML = `<h3>${bi('Nothing selected', '未选择')}</h3><p>Select an idea to name it and give it a symbol. Select a connection to change its relation or its wording.</p>${map.source ? `<p class="note">Sentence to map:</p><p lang="en">${esc(map.source)}</p>` : ''}`;
    };
    const opts = cur => map.nodes.map(n => `<option value="${n.id}" ${n.id === cur ? 'selected' : ''}>${esc(n.label || 'Unlabelled')}</option>`).join('');
    const side = () => {
      $('#read', el).innerHTML = map.edges.length ? `<ul class="rows compact">${map.edges.map(e => { const s = sentenceOf(map, e), r = D.relation[e.rel]; return `<li><button data-do="pick" data-arg="${e.id}"><span lang="en">${s ? esc(s) : `${esc(N(e.from).label || '…')} ${relGlyph(r.icon_relation.trim(), { tone: relTone(r) })} ${esc(N(e.to).label || '…')}`}</span>${s ? '' : ' <span class="note">Choose a word for this connection to read it as a sentence.</span>'}</button></li>`; }).join('')}</ul><p class="note">Assembled from your labels and the workbook’s words. Adjust the grammar when you write.</p>` : '<p class="note">Connect two ideas to read them as a sentence.</p>';
      const linked = new Set(map.edges.flatMap(e => [e.from, e.to])), lone = map.nodes.filter(n => !linked.has(n.id)), un = map.nodes.filter(n => !n.label.trim()), m = matchPatterns(map), msgs = [];
      if (lone.length && map.nodes.length > 1) msgs.push(`Not connected yet: ${lone.map(n => esc(n.label || 'unlabelled idea')).join(', ')}.`); if (un.length) msgs.push(`${un.length} ${un.length > 1 ? 'ideas have' : 'idea has'} no label.`);
      if (map.nodes.some(n => !n.icon)) msgs.push('Give each idea a symbol to compare your map with the pattern library.');
      $('#chk', el).innerHTML = (m.length ? `<p>This map has the shape of ${m.map(p => `<a href="#pattern-${p.id_pattern}"><b>${esc(p.name_pattern)}</b></a> <span class="zh">${esc(p.CN_pattern)}</span> ${patternLine(p.icon_pattern, 18)}`).join(' and ')}.</p>` : map.edges.length ? '<p>No pattern in the library has exactly this combination of symbols and relations. That is not an error.</p>' : '') + msgs.map(x => `<p>${x}</p>`).join('');
      $('#saved', el).innerHTML = store.s.maps.length ? `<ul class="rows compact">${store.s.maps.map(x => `<li><div><button class="link" data-do="open" data-arg="${x.id}">${esc(x.title)}</button><button class="link" data-do="rmMap" data-arg="${x.id}" aria-label="Remove ${esc(x.title)}">Remove</button></div></li>`).join('')}</ul>` : '<p class="note">Maps you save appear here and in the Writing Studio.</p>';
      $('#mt', el).value = map.title;
    };
    const load = m => { mark(); map = clone(m); sel = null; fit(); centre(); persist(); draw(); inspect(); side(); };
    cv.addEventListener('pointerdown', e => {
      const h = e.target.closest('[data-handle]'), n = e.target.closest('[data-node]'), g = e.target.closest('[data-edge]'), p = pt(e);
      if (h) { drag = { type: 'link', id: h.dataset.handle, ...p }; cv.setPointerCapture(e.pointerId); return e.preventDefault(); }
      if (n) { const id = n.dataset.node; if (linking) { if (!linkFrom) { linkFrom = id; return draw(); } const a = linkFrom; linkFrom = null; linking = false; if (a === id) { draw(); return; } return addEdge(a, id); }
        const o = N(id); drag = { type: 'move', id, dx: o.x - p.x, dy: o.y - p.y, before: clone(map), moved: false }; cv.setPointerCapture(e.pointerId); if (sel !== id) select(id); return e.preventDefault(); }
      if (g) return select(g.dataset.edge); if (linking) return; select(null);
    });
    cv.addEventListener('pointermove', e => { if (!drag) return; const p = pt(e); if (drag.type === 'move') { const n = N(drag.id), x = p.x + drag.dx, y = p.y + drag.dy; if (!drag.moved && Math.hypot(x - n.x, y - n.y) < 3) return; drag.moved = true; n.x = x; n.y = y; clampNode(n); } else { drag.x = p.x; drag.y = p.y; } draw(); });
    const up = e => { if (!drag) return; const d = drag; drag = null; if (d.type === 'move') { if (d.moved) { past.push(d.before); future = []; persist(); } return draw(); }
      if (e.type === 'pointercancel') return draw(); const p = pt(e), src = N(d.id), hit = map.nodes.find(n => { const b = box(n); return n.id !== d.id && Math.abs(p.x - n.x) < b.w && p.y > n.y - b.up && p.y < n.y + b.down; });
      if (hit) addEdge(d.id, hit.id); else if (Math.hypot(p.x - src.x, p.y - src.y) > 90) addNode(p.x, p.y, d.id); else draw(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', e => {
      const g = e.target.closest('[data-node],[data-edge]'), id = g && (g.dataset.node || g.dataset.edge), move = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key], back = i => $(`[data-node="${i}"],[data-edge="${i}"]`, cv)?.focus();
      if ((e.key === 'Enter' || e.key === ' ') && id) { e.preventDefault(); if (linking && g.dataset.node) { if (!linkFrom) { linkFrom = id; draw(); return back(id); } const a = linkFrom; linkFrom = null; linking = false; addEdge(a, id); return back(sel); } select(id); back(id); }
      else if (move && sel && N(sel)) { e.preventDefault(); mark(); const n = N(sel); n.x += move[0]; n.y += move[1]; clampNode(n); persist(); draw(); back(sel); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); H.del(); cv.focus(); }
      else if (e.key === 'Escape') { linking = false; linkFrom = null; select(null); }
    });
    const H = {
      add() { const free = [[.3, .3], [.7, .3], [.3, .7], [.7, .7], [.5, .5], [.5, .18], [.18, .5], [.82, .5]].map(([a, b]) => [vb[2] * a, vb[3] * b]).find(([x, y]) => map.nodes.every(n => Math.hypot(n.x - x, n.y - y) > 110)) || [vb[2] * (.2 + Math.random() * .6), vb[3] * (.2 + Math.random() * .6)]; addNode(...free); },
      link() { linking = !linking; linkFrom = null; if (linking) sel = null; draw(); inspect(); },
      del() { const id = sel; if (!id) return; change(() => { map.nodes = map.nodes.filter(n => n.id !== id); map.edges = map.edges.filter(e => e.id !== id && e.from !== id && e.to !== id); sel = null; }); },
      tidy() { if (!map.nodes.length) return; change(() => { // columns by longest path from a starting idea; loops are cut
          const depth = {}, walk = (id, d, seen) => { if (seen.has(id) || (depth[id] ?? -1) >= d) return; depth[id] = d; map.edges.filter(e => e.from === id).forEach(e => walk(e.to, d + 1, new Set([...seen, id]))); };
          const roots = map.nodes.filter(n => !map.edges.some(e => e.to === n.id)); (roots.length ? roots : [map.nodes[0]]).forEach(n => walk(n.id, 0, new Set())); map.nodes.forEach(n => { if (depth[n.id] == null) walk(n.id, 0, new Set()); });
          const cols = {}; map.nodes.forEach(n => { n.col = depth[n.id]; (cols[n.col] ??= []).push(n); }); Object.values(cols).forEach(c => c.forEach((n, i) => { n.row = i; n.of = c.length; })); layoutColumns(map, { vertical: innerWidth < 700 }); fit(); centre(); }); },
      undo() { if (past.length) { future.push(clone(map)); map = past.pop(); sel = null; persist(); fit(); draw(); inspect(); side(); } },
      redo() { if (future.length) { past.push(clone(map)); map = future.pop(); sel = null; persist(); fit(); draw(); inspect(); side(); } },
      save() { const m = clone(map), i = store.s.maps.findIndex(x => x.id === m.id); m.saved_at = new Date().toISOString(); i < 0 ? store.s.maps.unshift(m) : store.s.maps[i] = m; const ok = store.save(); side(); say(ok ? 'Map saved.' : 'This browser is blocking storage, so the map lasts until you close the page.'); },
      rel(id) { rel = id; const e = sel && E(sel); if (e) change(() => { if (e.rel !== id) delete e.verb; e.rel = id; }); else inspect(); },
      swap() { const e = E(sel); change(() => { [e.from, e.to] = [e.to, e.from]; }); }, pick: id => select(id),
      phrase(t) { const n = N(sel); change(() => { n.label = t; clampNode(n); }); },
      open(id) { load(store.s.maps.find(m => m.id === id)); }, rmMap(id) { store.s.maps = store.s.maps.filter(m => m.id !== id); store.save(); side(); say('Map removed.'); },
    };
    actions(el, H);
    let typing = null;
    el.addEventListener('input', e => { const v = e.target.value;
      if (e.target.id === 'nl') { if (typing !== sel) { mark(); typing = sel; } const n = N(sel); n.label = v; clampNode(n); persist(); draw(); side(); } if (e.target.id === 'mt') { map.title = v; persist(); } });
    el.addEventListener('focusout', () => { typing = null; });
    el.addEventListener('change', e => { const id = e.target.id, v = e.target.value, x = sel && E(sel), keep = () => $('#' + id, el)?.focus();
      if (id === 'ns') { change(() => { const n = N(sel); n.symbol = v || undefined; n.icon = v ? D.symbol[v].icon_symbol : ''; clampNode(n); }); keep(); }
      if (id === 'er') { H.rel(v); keep(); } if (id === 'ev') { change(() => { v ? x.verb = v : delete x.verb; }); keep(); }
      if (id === 'ef' || id === 'et') { const o = id === 'ef' ? x.to : x.from; if (v === o) { say('A connection needs two different ideas.'); return inspect(); } change(() => { x[id === 'ef' ? 'from' : 'to'] = v; }); keep(); }
      if (id === 'start' && v) { load(v === 'blank' ? blankMap() : v === 'gS' ? mapFromGraph(D.graphsS[0], D.sentences[0].sentence) : v === 'gW' ? mapFromGraph(D.graphsW[0], 'Education and knowledge') : mapFromPattern(v)); e.target.value = ''; } });
    const ro = new ResizeObserver(() => { fit(); draw(); }); ro.observe(cv); fit(); centre(); sel = map.nodes[0]?.id || null; draw(); inspect(); side();
    return () => ro.disconnect();
  },
};
