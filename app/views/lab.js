// Logic Lab libraries: symbols, relations, patterns, topics, vocabulary, and their detail pages.
import { D, tone, relTone, vocabFor, verb } from '../data.js';
import { esc, bi, $, $$, field, list, actions } from '../util.js';
import { glyph, relGlyph } from '../glyph.js';
import { patternLine, parseIcon, relByIcon } from '../notation.js';
import { staticGraph } from '../graph.js';
import { patternGraph, iconOf } from './learn.js';
import { mapFromPattern, openMap } from './builder.js';
const TABS = [['builder', 'Relation Builder', '逻辑图工具'], ['symbols', 'Symbols', '符号'], ['relations', 'Relations', '关系'], ['patterns', 'Patterns', '模式'], ['topics', 'Topics', '主题'], ['vocabulary', 'Vocabulary', '词汇']];
export const labNav = cur => `<nav class="tabs" aria-label="Logic Lab">${TABS.map(([k, a, z]) => `<a href="#lab-${k}" ${k === cur ? 'aria-current="page"' : ''}>${bi(a, z)}</a>`).join('')}</nav>`;
const uniq = a => [...new Set(a.filter(Boolean))];
const flags = r => `${r._struck ? ` <span class="tag warn">${bi('Crossed out in the workbook', '原表已划线')}</span>` : ''}${r._hidden ? ` <span class="tag warn">${bi('Hidden row in the workbook', '原表隐藏行')}</span>` : ''}`;
const rels = r => relGlyph(r.icon_relation.trim(), { h: 20, tone: relTone(r) });
const patRels = p => uniq(parseIcon(p.icon_pattern).rels).map(relByIcon);
const nm = (a, z) => `<b>${esc(a)}</b> <span class="zh">${esc(z)}</span>`;

const LIB = {
  symbols: { title: 'Symbol Library', zh: '符号库', intro: 'Elements that ideas are made of, with the thinking question each one answers.', rows: () => D.symbols,
    filters: [['Category', 'logic_cat'], ['Difficulty', 'difficulty'], ['Thinking process', 'thinking_process']], text: s => `${s.id_symbol} ${s.name_symbol} ${s.CN_symbol} ${s.icon_symbol}`,
    row: s => `<a href="#symbol-${s.id_symbol}"><span class="ic">${glyph(s.icon_symbol, { size: 36, tone: tone(s) })}</span><span>${nm(s.name_symbol, s.CN_symbol)}${flags(s)}</span><span>${esc(s.logic_cat)}<br><span class="note">${esc(s.desc_thinking_process || s.thinking_process)}</span></span><span class="note">${esc(s.difficulty)}</span></a>` },
  relations: { title: 'Relation Library', zh: '关系库', intro: 'Ten ways for ideas to connect.', rows: () => D.relations, filters: [], text: r => `${r.id_relation} ${r.name_relation} ${r.CN_relation} ${r.desc_relation} ${r.voc_relation}`,
    row: r => `<a href="#relation-${r.id_relation}"><span class="ic">${rels(r)}</span><span>${nm(r.name_relation, r.CN_relation)}</span><span>${esc(r.desc_relation)}</span><span class="note">${list(r.voc_relation).length} words</span></a>` },
  patterns: { title: 'Pattern Explorer', zh: '模式库', intro: 'Combinations of symbols and relations, with the author’s TOEFL and IELTS relevance ratings.', rows: () => D.patterns,
    filters: [['Relation', p => patRels(p).map(r => r.name_relation)]], text: p => `${p.id_pattern} ${p.name_pattern} ${p.CN_pattern} ${p.desc_pattern}`,
    row: p => `<a href="#pattern-${p.id_pattern}"><span class="ic wide">${patternLine(p.icon_pattern, 24)}</span><span>${nm(p.name_pattern, p.CN_pattern)}${flags(p)}</span><span>${esc(p.desc_pattern)}</span><span class="note">TOEFL ${stars(p.reading)}<br>IELTS ${stars(p.writing)}</span></a>` },
  topics: { title: 'Topics', zh: '主题词', intro: 'Topic words with the example sentences and usage notes recorded so far.', rows: () => D.topics, filters: [['Category', 'name_symbol'], ['Writing use', 'writing_usage']], text: t => `${t.id_topic} ${t.name_topic} ${t.CN_topic} ${t.example_sentence || ''}`,
    row: t => `<div><span class="ic note">${esc(t.id_topic)}</span><span>${nm(t.name_topic, t.CN_topic)}</span><span lang="en">${field(t.example_sentence)}</span><span class="note">${esc(t.name_symbol)}${t.reading_usage ? `<br>Reading: ${esc(t.reading_usage)}<br>Writing: ${esc(t.writing_usage)}` : ''}</span></div>` },
  vocabulary: { title: 'Relation vocabulary', zh: '关系词汇', intro: 'Words that express each relation. Level fields are blank in the workbook.', rows: () => D.vocabulary, filters: [['Relation', 'name_relation'], ['Related pattern', v => list(v.name_pattern)]], text: v => `${v.id_relation} ${verb(v)} ${v.CN_relation} ${v.name_relation}`,
    row: v => { const r = D.relationByName[v.name_relation]; return `<a href="#relation-${r.id_relation}"><span class="ic">${rels(r)}</span><span>${nm(verb(v), v.CN_relation)}</span><span>${esc(v.desc_relation)}</span><span class="note">${esc(v.name_relation)}<br>${esc(v.name_pattern)}</span></a>`; } },
};
const stars = s => `<span aria-label="${(s.match(/⭐/g) || []).length} of 5">${s.replace(/⭐/g, '●').replace(/☆/g, '○')}</span>`;
export const libraryView = kind => ({
  title: LIB[kind].title,
  html() { const L = LIB[kind], get = f => typeof f === 'function' ? f : r => [r[f]];
    return `<div class="wrap page lab">${labNav(kind)}<h1>${bi(L.title, L.zh)}</h1><p class="lead">${L.intro}</p><div class="bar"><input type="search" id="q" placeholder="Search English or 中文" aria-label="Search">${L.filters.map(([n, f], i) => `<select data-f="${i}" aria-label="${n}"><option value="">${n}: all</option>${uniq(L.rows().flatMap(get(f))).map(v => `<option>${esc(v)}</option>`).join('')}</select>`).join('')}<span id="n" class="note" role="status"></span></div><ul class="lib ${kind}" id="out"></ul></div>`; },
  mount(el) { const L = LIB[kind], get = f => typeof f === 'function' ? f : r => [r[f]];
    const run = () => { const q = $('#q', el).value.trim().toLowerCase(), fs = $$('select', el).map(s => [L.filters[s.dataset.f][1], s.value]).filter(x => x[1]);
      const out = L.rows().filter(r => (!q || L.text(r).toLowerCase().includes(q)) && fs.every(([f, v]) => get(f)(r).includes(v))); $('#n', el).textContent = `${out.length} of ${L.rows().length}`;
      $('#out', el).innerHTML = out.map(r => `<li>${L.row(r)}</li>`).join('') || `<li class="empty">Nothing matches. Clear the search or a filter.</li>`; };
    el.addEventListener('input', run); run(); },
});
const dl = rows => `<dl class="detail">${rows.map(([a, z, v]) => `<div><dt>${bi(a, z)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const src = (sheet, r) => `<p class="note">Source: datasets.xlsx, sheet ${sheet}, row ${r._row}.</p>`;
const inPatterns = f => D.patterns.filter(f).map(p => `<li><a href="#pattern-${p.id_pattern}"><b>${bi(esc(p.name_pattern), esc(p.CN_pattern))}</b><span>${patternLine(p.icon_pattern, 22)}</span></a></li>`).join('') || '<li class="empty">No pattern uses this yet.</li>';
export const symbolView = id => { const s = D.symbol[id]; return { title: s.name_symbol,
  html: () => `<div class="wrap page lab">${labNav('symbols')}<div class="dhead"><span>${glyph(s.icon_symbol, { size: 150, tone: tone(s), sw: 1.2 })}</span><div><h1>${bi(esc(s.name_symbol), esc(s.CN_symbol))}</h1><p class="lead">${esc(s.desc_thinking_process || s.thinking_process)}${flags(s)}</p></div></div>
    ${dl([['Definition', '定义', field(s.desc_symbol)], ['Category', '类别', esc(s.logic_cat)], ['Thinking process', '思维过程', esc(s.thinking_process)], ['Thinking question', '思维问题', field(s.desc_thinking_process)], ['Difficulty', '难度', esc(s.difficulty)], ['Module', '模块', esc(s.module)], ['Example', '例句', field(s.example_sentence)], ['In reading', '阅读用法', field(s.reading_usage)], ['In writing', '写作用法', field(s.writing_usage)],
      ['Same icon', '相同图标', D.symbols.filter(x => x !== s && x.icon_symbol === s.icon_symbol).map(x => `<a href="#symbol-${x.id_symbol}">${esc(x.name_symbol)}</a>`).join(', ') || 'Used by this symbol only']])}
    <h2>${bi('Patterns that use this icon', '相关模式')}</h2><ul class="rows">${inPatterns(p => parseIcon(p.icon_pattern).cols.flat().some(i => i.replace('−', '-') === s.icon_symbol))}</ul>${src('symbols', s)}</div>`, mount() {} }; };
export const relationView = id => { const r = D.relation[id], [a, b] = r.desc_relation.split('；')[0].split(/→|↔/); return { title: r.name_relation,
  html: () => `<div class="wrap page lab">${labNav('relations')}<h1>${bi(esc(r.name_relation), esc(r.CN_relation))}</h1>${staticGraph({ nodes: [{ id: 'a', label: a, icon: iconOf(a), x: 90, y: 60 }, { id: 'b', label: b, icon: iconOf(b), x: 350, y: 60 }], edges: [{ id: 'e', from: 'a', to: 'b', rel: id }] })}
    ${dl([['Definition', '定义', esc(r.desc_relation)], ['Direction', '方向', field(r.direction)], ['Opposite', '反向关系', field(r.opposite)], ['Example', '例子', field(r.example)], ['Source patterns', '来源模式', list(r.name_pattern).map(n => { const p = D.patterns.find(x => x.name_pattern === n); return p ? `<a href="#pattern-${p.id_pattern}">${esc(n)}</a>` : `${esc(n)} <span class="note">(no pattern record)</span>`; }).join(', ')]])}
    <h2>${bi('Words for this relation', '关系词汇')}</h2><ul class="rows compact">${vocabFor(r.name_relation).map(v => `<li><div><b lang="en">${esc(verb(v))} <span class="zh">${esc(v.CN_relation)}</span></b><span>${esc(v.desc_relation)}</span></div></li>`).join('')}</ul>
    <h2>${bi('Patterns drawn with this icon', '相关模式')}</h2><ul class="rows">${inPatterns(p => patRels(p).includes(r))}</ul>${src('relations', r)}</div>`, mount() {} }; };
export const patternView = id => { const p = D.pattern[id], note = parseIcon(p.icon_pattern).note, ex = D.articles.flatMap(a => a.sentences.filter(s => s.desc_pattern === p.CN_pattern).map(s => [a, s])); return { title: p.name_pattern,
  html: () => `<div class="wrap page lab">${labNav('patterns')}<h1>${bi(esc(p.name_pattern), esc(p.CN_pattern))}</h1><p class="lead">${esc(p.desc_pattern)}${flags(p)}</p>${patternGraph(p)}<p class="row"><button class="btn solid" data-do="use">${bi('Use in the Relation Builder', '用此模式建图')}</button></p>
    ${dl([['Notation', '图标', esc(p.icon_pattern)], ...(note ? [['Author’s note', '作者备注', esc(note)]] : []), ['Relations', '关系', patRels(p).map(r => `<a href="#relation-${r.id_relation}">${esc(r.name_relation)}</a>`).join(', ')], ['TOEFL relevance', 'TOEFL 高频', stars(p.reading)], ['IELTS relevance', 'IELTS 高频', stars(p.writing)], ['TOEFL tasks', 'TOEFL 经典题型', esc(p.sample_TOEFL)], ['IELTS tasks', 'IELTS 经典题型', esc(p.sample_IELTS)]])}
    <h2>${bi('Sentences with this pattern', '文章例句')}</h2><ul class="rows compact">${ex.map(([a, s]) => `<li><div><b>${esc(a.article_title)}</b><span lang="en">${esc(s.article)}</span></div></li>`).join('') || `<li class="empty">${bi('No example in the articles yet.', '例句待补充')}</li>`}</ul>${src('patterns', p)}</div>`,
  mount(el) { actions(el, { use: () => openMap(mapFromPattern(id)) }); } }; };
