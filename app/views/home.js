// Home: the teaching portfolio.
import { D, HEX, tone, relTone } from '../data.js';
import { esc, bi, $, $$ } from '../util.js';
import { glyph, glyphParts, relGlyph } from '../glyph.js';
import { patternLine } from '../notation.js';
import { layerName } from '../exercises.js';

// Which symbols sit on the hero diagram, and which relation definitions join them.
// Every pair is a definition typed in desc_relation of the `relations` or `vocabulary` sheet
// (e.g. "Reason→Claim", "Goal → Resource", "Current → Future").
const INNER = ['S02', 'S31', 'S29', 'S11', 'S21', 'S23', 'S28', 'S22'];
const OUTER = ['S05', 'S08', 'S12', 'S35', 'S33', 'S03', 'S34', 'S26', 'S16', 'S19', 'S04', 'S27', 'S18', 'S25', 'S09', 'S37', 'S38'];
const LINKS = [['S16','S18','R02'],['S21','S22','R02'],['S37','S28','R03'],['S34','S04','R08'],['S33','S31','R07'],['S11','S31','R07'],['S12','S34','R08'],['S03','S11','R08'],['S38','S28','R03'],
  ['S08','S09','R06'],['S35','S02','R06'],['S25','S05','R05'],['S26','S27','R05'],['S29','S28','R10'],['S19','S23','R09'],['S11','S19','R01']];
const C = 320;
function hero() {
  const pos = {}, put = (ids, r, off) => ids.forEach((id, i) => { const a = off + i / ids.length * Math.PI * 2; pos[id] = [C + r * Math.cos(a), C + r * Math.sin(a)]; });
  put(INNER, 150, -Math.PI / 2 + .2); put(OUTER, 268, -Math.PI / 2);
  const line = ([a, b, r], i) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], d = Math.hypot(x2 - x1, y2 - y1), k = 27 / d;
    return `<line pathLength="1" class="ln" data-a="${a}" data-b="${b}" style="animation-delay:${.5 + i * .06}s" stroke="${HEX[relTone(D.relation[r])]}" x1="${x1 + (x2 - x1) * k}" y1="${y1 + (y2 - y1) * k}" x2="${x2 - (x2 - x1) * k}" y2="${y2 - (y2 - y1) * k}"/>`; };
  const node = id => { const s = D.symbol[id], g = glyphParts(s.icon_symbol), k = 1.42, [x, y] = pos[id];
    return `<g class="hn" tabindex="0" role="button" aria-label="${esc(s.name_symbol)}" data-s="${id}" transform="translate(${x} ${y})"><circle r="27" fill="#EFEFEF"/><g transform="scale(${Math.min(k, 40 / g.w)}) translate(${-g.w / 2} -12)" fill="none" stroke="${HEX[tone(s)]}" stroke-width="2.3" stroke-linejoin="round">${g.svg}</g></g>`; };
  return `<svg class="constellation" viewBox="0 0 640 640" aria-label="Symbols and the relations between them"><g fill="none" stroke="#000" stroke-opacity=".22">${[58, 100, 150, 208, 268, 304].map(r => `<circle cx="${C}" cy="${C}" r="${r}"/>`).join('')}<path d="M${C} 8V632M8 ${C}H632"/></g>
    <g stroke-width="2.2">${LINKS.map(line).join('')}</g>${[...INNER, ...OUTER].map(node).join('')}
    <g class="hub" pointer-events="none"></g></svg>`;
}
function caption(id) {
  const s = D.symbol[id], ls = LINKS.filter(l => l.includes(id));
  return `<div class="cap-sym">${glyph(s.icon_symbol, { size: 34, tone: tone(s) })}<span><b>${esc(s.name_symbol)}</b> <span class="zh">${esc(s.CN_symbol)}</span><br>${esc(s.desc_thinking_process || s.thinking_process)}</span></div>
    <ul>${ls.map(([a, b, r]) => `<li>${esc(D.symbol[a].name_symbol)} ${relGlyph(D.relation[r].icon_relation.trim(), { tone: relTone(D.relation[r]), h: 12 })} ${esc(D.symbol[b].name_symbol)} <span class="note">${esc(D.relation[r].name_relation)} <span class="zh">${esc(D.relation[r].CN_relation)}</span></span></li>`).join('')}</ul>`;
}
// The thinking questions, grouped exactly as thinking_process / desc_thinking_process appear in the sheet.
const groups = () => { const m = new Map(); for (const s of D.symbols) { if (s._struck) continue; const k = s.thinking_process; if (!m.has(k)) m.set(k, { k, q: s.desc_thinking_process, tone: tone(s), icons: new Set() }); m.get(k).icons.add(s.icon_symbol); } return [...m.values()]; };

export const layers = [
  [1, 'Recognise the basic elements in a sentence or idea.', '识别句子或观点中的基本元素。', 'layer-1'],
  [2, 'Explain how ideas or pieces of information relate.', '说明信息之间的关系。', 'layer-2'],
  [3, 'Organise ideas into sentence, paragraph or essay structures.', '把观点组织成句子、段落和文章结构。', 'layer-3'],
  [4, 'Express those relationships accurately in English.', '用准确的英文表达逻辑关系。', 'layer-4'],
  [5, 'Plan, draft, revise and reflect on an academic writing task.', '规划、起草、修改并反思。', 'writing'],
];
export const homeView = {
  title: 'Home',
  html() {
    const row = D.articles[0].sentences[1], p = D.patternByCN[row.desc_pattern];
    return `<section class="hero"><div class="hero-in"><div class="hero-t"><h1>Think Clearly.<br>Write Meaningfully.</h1>
      <p class="lead">A logic-based way to learn academic writing: see the ideas, name how they connect, then write them in English.</p>
      <p class="zh lead">先看清思维元素，再理解关系，最后用英文表达。面向中国托福考生。</p>
      <p class="row"><a class="btn solid" href="#article-agriculture">${bi('Start the sample lesson', '开始示范课')}</a><a class="btn" href="#lab-builder">${bi('Open the Relation Builder', '逻辑图工具')}</a></p>
      <div id="cap" class="cap" aria-live="polite">${caption('S28')}</div></div>${hero()}</div></section>
    <section class="wrap split"><h2>${bi('Writing problems are often thinking problems', '写作问题，往往是思维问题')}</h2><div><p class="big">Learners identify thinking elements, understand the relationships between ideas, organise those relationships into structures, and then express them in academic English.</p>
      <p>TOEFL writing is the first application. The method is meant to extend to broader academic English writing.</p></div></section>
    <section class="qs" aria-label="Thinking questions"><div class="qs-in">${groups().map(g => `<a class="qcol t-${g.tone}" href="#lab-symbols"><h2>${g.q ? esc(g.q.replace(' / ', ' ')) : esc(g.k)}</h2><p>${g.q ? esc(g.k) : `<span class="note">${bi('Question to be added', '待补充')}</span>`}</p><div class="icons">${[...g.icons].map(i => glyph(i, { size: 52, tone: g.tone, sw: 1.5 })).join('')}</div></a>`).join('')}</div></section>
    <section class="wrap"><div class="split"><h2>${bi('How learning builds up', '学习路径')}</h2><p>Five layers, from recognising an element to finishing a draft. <span class="tag">${bi('Proposed for this demo', '演示用框架')}</span></p></div>
      <ol class="layers">${layers.map(([n, en, zh, h]) => `<li><a href="#${h}"><span class="n">${n}</span><b>${bi(...layerName[n])}</b><span>${bi(en, zh)}</span></a></li>`).join('')}</ol></section>
    <section class="sample"><div class="wrap split"><div><h2>${bi('One sentence, decoded', '一个句子的逻辑')}</h2><p>From the sample lesson, ${esc(D.articles[0].article_title)}. The sentence is read as a pattern before it is studied as language.</p><p class="row"><a class="btn solid" href="#article-agriculture">${bi('Study all 13 sentences', '学习全部句子')}</a></p></div>
      <div><p class="big" lang="en">${esc(row.article)}</p><p class="decoded">${patternLine(row.desc_icon, 60)}</p><p><b>${esc(p.name_pattern)}</b> <span class="zh">${esc(p.CN_pattern)}</span>, ${esc(p.desc_pattern)}</p></div></div></section>
    <section class="wrap"><h2>${bi('Where to go next', '功能模块')}</h2><ul class="rows">
      ${[['learn', 'Learning Studio', '学习中心', 'Structured lessons with examples, practice and application.'], ['lab-builder', 'Logic Lab', '逻辑实验室', 'Draw your own logic maps and browse symbols, relations, patterns, topics and vocabulary.'], ['writing', 'Writing Studio', '写作工作室', 'Plan a claim, connect reasons and evidence, draft, check and revise.'], ['progress', 'Progress', '学习进度', 'See attempts, writing versions and the next step.'], ['teacher', 'Teacher demo', '教师视图', 'Review sample learners’ evidence and leave feedback.']].map(([h, a, z, t]) => `<li><a href="#${h}"><b>${bi(a, z)}</b><span>${t}</span></a></li>`).join('')}</ul></section>`;
  },
  mount(el) {
    const svg = $('.constellation', el), show = id => { $('#cap', el).innerHTML = caption(id); svg.classList.add('pick');
      $$('.ln', svg).forEach(l => l.classList.toggle('on', l.dataset.a === id || l.dataset.b === id));
      const near = new Set([id, ...LINKS.filter(l => l.includes(id)).flatMap(l => l.slice(0, 2))]); $$('.hn', svg).forEach(n => n.classList.toggle('on', near.has(n.dataset.s))); };
    for (const ev of ['pointerover', 'focusin', 'click']) svg.addEventListener(ev, e => { const n = e.target.closest('.hn'); if (n) show(n.dataset.s); });
  },
};
