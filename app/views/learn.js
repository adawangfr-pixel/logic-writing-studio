// Learning Studio: the path, the four concept layers, and article lessons.
import { D, HEX, tone, relTone, vocabFor, verb } from '../data.js';
import { esc, bi, $, $$, field, actions, say, uid } from '../util.js';
import { glyph, relGlyph } from '../glyph.js';
import { patternLine, patternToMap, parseIcon, relByIcon } from '../notation.js';
import { layoutColumns, staticGraph } from '../graph.js';
import { mountPractice, layerName } from '../exercises.js';
import { store } from '../store.js';
import { layers } from './home.js';
const uniq = a => [...new Set(a)];
const narrow = () => innerWidth < 700;
export const patternGraph = p => { const m = patternToMap(p); layoutColumns(m, { vertical: narrow() && m.nodes.length > 2, gapX: narrow() ? 200 : 230 }); return staticGraph(m, p.name_pattern); };
const doneIn = set => uniq(store.s.attempts.filter(a => a.exercise_id.startsWith(set + '/')).map(a => a.exercise_id)).length;

export const learnView = {
  title: 'Learning Studio',
  html: () => `<div class="wrap page"><h1>${bi('Learning Studio', '学习中心')}</h1><p class="lead">Work through the layers in order, or start with an article and see every layer at once.</p>
    <h2>${bi('Learning path', '学习路径')} <span class="tag">${bi('Proposed for this demo', '演示用框架')}</span></h2>
    <ol class="layers">${layers.map(([n, en, zh, h]) => { const t = D.exercises[h]?.length, d = t ? doneIn(h) : 0; return `<li><a href="#${h}"><span class="n">${n}</span><b>${bi(...layerName[n])}</b><span>${bi(en, zh)}${t ? `<br><span class="note">${d} of ${t} questions tried</span>` : ''}</span></a></li>`; }).join('')}</ol>
    <h2>${bi('Article lessons', '文章精读')}</h2><ul class="rows">${D.articles.map((a, i) => `<li><a href="#article-${a.id}"><b>${esc(a.article_title)}</b><span>${a.sentences.length} sentences, ${uniq(a.sentences.map(s => s.desc_pattern)).length} patterns. ${i ? 'Pattern labels and icons only; phrase cards to be added.' : 'Full sample lesson with symbols, relations and phrases.'}<br><span class="note">${doneIn(a.id)} of ${D.exercises[a.id].length} questions tried</span></span></a></li>`).join('')}</ul></div>`,
  mount() {},
};

// ---------- layers 1–4 ----------
const section = (id, en, zh, body) => `<section id="s-${id}" class="ls"><h2>${bi(en, zh)}</h2><div>${body}</div></section>`;
const concept = {
  1: () => ({ intro: ['Every sentence is built from a few kinds of thing: what exists, what happens, what it is, and why.', '每个句子都由几类思维元素构成。'],
    concept: `<p class="note">Definitions for the symbols are blank in the workbook, so names, icons and thinking questions are shown on their own.</p><div class="symgrid">${D.symbols.filter(s => !s._struck).map(s => `<a href="#symbol-${s.id_symbol}">${glyph(s.icon_symbol, { size: 34, tone: tone(s) })}<b>${esc(s.name_symbol)}</b><span class="zh">${esc(s.CN_symbol)}</span></a>`).join('')}</div>`,
    visual: (() => { const g = D.graphsS[0], [a, b] = g.nodes.split(',').map(x => x.trim()), r = D.relationByName[g.edges]; const m = { nodes: [{ id: 'a', label: a, icon: '○', x: 100, y: 60 }, { id: 'b', label: b, icon: '◎', x: 340, y: 60 }], edges: [{ id: 'e', from: 'a', to: 'b', rel: r.id_relation }] };
      return `<p class="big" lang="en">${esc(D.sentences[0].sentence)} <span class="zh">${esc(D.sentences[0].chinese)}</span></p>${staticGraph(m)}<p class="note">Nodes and edge from graphs_S ${esc(g.sentence_id)}. Icons ○ and ◎ follow the Cause–Effect pattern.</p>`; })(),
    examples: `<ul class="rows compact">${D.articles[0].sentences.slice(0, 3).map(s => `<li><div><b class="big-icons">${uniq(s.symbol_icon).map(i => glyph(i, { size: 34 })).join(' ')}</b><span lang="en">${esc(s.article)}</span></div></li>`).join('')}</ul>`,
    apply: ['Place elements on a canvas and name them yourself.', 'lab-builder', 'Open the Relation Builder', '逻辑图工具'] }),
  2: () => ({ intro: ['A relation says how two elements connect. Ten relations cover the whole system.', '十种关系，连接所有元素。'],
    concept: `<ul class="rows">${D.relations.map(r => `<li><a href="#relation-${r.id_relation}"><b>${relGlyph(r.icon_relation.trim(), { h: 20, tone: relTone(r) })} ${bi(esc(r.name_relation), esc(r.CN_relation))}</b><span>${esc(r.desc_relation)}</span></a></li>`).join('')}</ul>`,
    visual: `<p>Choose a relation and watch the line, the direction and the meaning change.</p><div class="chips" id="relpick">${D.relations.map((r, i) => `<button class="chip ${i ? '' : 'on'}" data-do="rel" data-arg="${r.id_relation}">${relGlyph(r.icon_relation.trim(), { tone: relTone(r) })} ${esc(r.name_relation)}</button>`).join('')}</div><div id="relshow"></div>`,
    examples: `<ul class="rows compact">${D.relations.map(r => `<li><div><b>${esc(r.name_relation)}</b><span lang="en">${vocabFor(r.name_relation).map(v => `${esc(verb(v))} <span class="zh">${esc(v.CN_relation)}</span>`).join(', ')}</span></div></li>`).join('')}</ul>`,
    apply: ['Connect two ideas of your own with the relation that fits.', 'lab-builder', 'Open the Relation Builder', '逻辑图工具'] }),
  3: () => ({ intro: ['A pattern is a small set of relations that keeps coming back. Seeing the pattern first makes a paragraph easier to plan.', '模式是反复出现的关系组合。'],
    concept: `<p>Choose a pattern to see its structure.</p><div class="chips" id="patpick">${D.patterns.filter(p => !p._hidden).map(p => `<button class="chip ${p.id_pattern === 'P009' ? 'on' : ''}" data-do="pat" data-arg="${p.id_pattern}">${esc(p.name_pattern)}</button>`).join('')}</div>`,
    visual: `<div id="patshow"></div>`,
    examples: `<ul class="rows compact">${uniq(D.articles.flatMap(a => a.sentences.map(s => s.desc_pattern))).map(l => { const s = D.articles.flatMap(a => a.sentences).find(x => x.desc_pattern === l), p = D.patternByCN[l]; return `<li><div><b>${bi(esc(p.name_pattern), esc(p.CN_pattern))}</b><span lang="en">${esc(s.article)}</span></div></li>`; }).join('')}</ul>`,
    apply: ['Load a pattern as a starting map and fill in your own ideas.', 'lab-patterns', 'Open the Pattern Explorer', '模式库'] }),
  4: () => { const c = D.connectors[0], t = D.templates[0], f = [['basic', '基础'], ['intermediate', '中级'], ['advanced', '高级'], ['academic', '学术']]; return { intro: ['Once the relation is clear, choose the words that express it at the right level.', '明确关系之后，再选择合适的表达。'],
    concept: `<ul class="rows">${f.map(([k, z]) => `<li><div><b>${bi(k[0].toUpperCase() + k.slice(1), z)}</b><span class="big" lang="en">${esc(c[k])}</span></div></li>`).join('')}</ul><p class="note">Only the ${esc(c.function)} connector set (${esc(c.id)}) exists in the workbook. The other nine relations are to be added.</p>`,
    visual: `<p>The template <b lang="en">${esc(t.template)}</b> carries the relation ${esc(t.logic)}. Type two ideas to see it work.</p><div class="ab"><label>A <input id="tA" value="Exercise" maxlength="60"></label><label>B <input id="tB" value="Health" maxlength="60"></label></div><div id="tshow"></div>`,
    examples: `<ul class="rows compact">${D.vocabulary.slice(0, 10).map(v => `<li><div><b lang="en">${esc(verb(v))}</b><span>${esc(v.CN_relation)}, ${esc(v.desc_relation)}</span></div></li>`).join('')}</ul><p><a href="#lab-vocabulary">See all ${D.vocabulary.length} relation words</a></p>`,
    apply: ['Use the language in a planned piece of writing.', 'writing', 'Open the Writing Studio', '写作工作室'] }; },
};
export const layerView = n => ({
  title: layerName[n][0],
  html() { const c = concept[n](); return `<div class="wrap page"><p class="back"><a href="#learn">Learning Studio</a></p><h1>${bi(...layerName[n])}</h1><p class="lead">${bi(...c.intro)}</p>
    ${section('concept', 'Concept', '概念', c.concept)}${section('visual', 'See it', '图示', c.visual)}${section('examples', 'Examples', '例子', c.examples)}${section('practice', 'Practise', '练习', '<div class="practice"></div>')}
    ${section('apply', 'Apply', '应用', `<p>${c.apply[0]}</p><p class="row"><a class="btn solid" href="#${c.apply[1]}">${bi(c.apply[2], c.apply[3])}</a>${n < 4 ? `<a class="btn" href="#layer-${n + 1}">Next: ${bi(...layerName[n + 1])}</a>` : ''}</p>`)}</div>`; },
  mount(el) {
    mountPractice($('.practice', el), `layer-${n}`);
    const on = (box, id) => $$(`${box} .chip`, el).forEach(b => { b.classList.toggle('on', b.dataset.arg === id); b.setAttribute('aria-pressed', b.dataset.arg === id); });
    const rel = id => { const r = D.relation[id], [a, b] = r.desc_relation.split('；')[0].split(/→|↔/); on('#relpick', id);
      $('#relshow', el).innerHTML = staticGraph({ nodes: [{ id: 'a', label: a, icon: iconOf(a), x: 90, y: 60 }, { id: 'b', label: b, icon: iconOf(b), x: 350, y: 60 }], edges: [{ id: 'e', from: 'a', to: 'b', rel: id }] }) + `<p>${bi(`<b>${esc(r.name_relation)}</b>`, esc(r.CN_relation))}: ${esc(r.desc_relation)}</p>`; };
    const pat = id => { const p = D.pattern[id]; on('#patpick', id); $('#patshow', el).innerHTML = `${patternGraph(p)}<p>${bi(`<b>${esc(p.name_pattern)}</b>`, esc(p.CN_pattern))}: ${esc(p.desc_pattern)}</p><p class="row"><a class="btn" href="#pattern-${id}">Pattern details</a></p>`; };
    actions(el, { rel, pat });
    if (n === 2) rel('R01'); if (n === 3) pat('P009');
    if (n === 4) { const d = () => { const a = $('#tA', el).value.trim() || 'A', b = $('#tB', el).value.trim() || 'B'; $('#tshow', el).innerHTML = `<p class="big" lang="en">${esc(D.templates[0].template.replace(/^A/, () => a).replace(/B\.$/, () => b.toLowerCase() + '.'))}</p>${staticGraph({ nodes: [{ id: 'a', label: a, icon: '○', x: 90, y: 60 }, { id: 'b', label: b, icon: '◎', x: 350, y: 60 }], edges: [{ id: 'e', from: 'a', to: 'b', rel: 'R02', verb: 'leads_to' }] })}`; }; el.addEventListener('input', d); d(); }
  },
});
/** Icon of the symbol with exactly this name, or none. */
export const iconOf = name => D.symbols.find(s => s.name_symbol === String(name).trim())?.icon_symbol || '';

// ---------- article lessons ----------
/** Mark the phrases of a sentence using the flashcard columns, or the author's text colours when those are blank. */
export function markSentence(s) {
  const roles = [['topic', s.flashcard_topic], ['relation', s.flashcard_relation], ['connector', s.flashcard_connector]].flatMap(([r, l]) => l.map(t => [r, t]));
  if (!roles.length && s._inferred_highlights) return s._inferred_highlights.map(x => x.role ? `<mark class="${x.role}">${esc(x.text)}</mark>` : esc(x.text)).join('');
  const at = Array(s.article.length).fill(''); for (const [r, t] of roles) { const i = s.article.indexOf(t); if (i >= 0) for (let k = i; k < i + t.length; k++) at[k] = r; }
  let out = '', i = 0; while (i < at.length) { let j = i; while (j < at.length && at[j] === at[i]) j++; const t = esc(s.article.slice(i, j)); out += at[i] ? `<mark class="${at[i]}">${t}</mark>` : t; i = j; }
  return out;
}
const phraseList = (label, zh, l, cls) => `<div><dt>${bi(label, zh)}</dt><dd>${l.length ? l.map(t => `<mark class="${cls}" lang="en">${esc(t)}</mark>`).join(' ') : field(null)}</dd></div>`;
export const articleView = id => ({
  title: D.articles.find(a => a.id === id).article_title,
  html() { const a = D.articles.find(x => x.id === id), pats = uniq(a.sentences.map(s => s.desc_pattern)).map(l => D.patternByCN[l]), full = a.sentences.some(s => s.symbol_icon.length);
    return `<div class="wrap page"><p class="back"><a href="#learn">Learning Studio</a></p><h1>${esc(a.article_title)}</h1>
      <p class="lead">${bi('Read the article, see the logic under each sentence, practise, then write one of your own.', '阅读、看清逻辑、练习、仿写。')}</p>
      ${section('concept', 'Concept', '概念', `<p>This article uses ${pats.length} patterns. Choose one to find its sentences.</p><div class="chips" id="pf">${pats.map(p => `<button class="chip" aria-pressed="false" data-do="filter" data-arg="${esc(p.CN_pattern)}">${bi(esc(p.name_pattern), esc(p.CN_pattern))} <i>${a.sentences.filter(s => s.desc_pattern === p.CN_pattern).length}</i></button>`).join('')}</div>`)}
      ${section('visual', 'Decode each sentence', '逐句解码', `<div class="decoder"><ol class="article" lang="en">${a.sentences.map((s, i) => `<li><button data-do="pickRow" data-arg="${i}">${markSentence(s)}</button></li>`).join('')}</ol><div class="panel" id="dec" aria-live="polite"></div></div>
        <p class="legend"><mark class="topic">Topic</mark> <mark class="relation">Relation</mark> <mark class="connector">Connector</mark> ${full ? '' : a.sentences.some(s => s._inferred_highlights) ? '<span class="note">Marked from the text colours in the workbook; the phrase columns are blank.</span>' : '<span class="note">No phrases are marked in the workbook for this article.</span>'}</p>`)}
      ${section('practice', 'Practise', '练习', '<div class="practice"></div>')}
      ${section('apply', 'Write your own', '仿写', `<p>${bi('Choose a pattern from the article and write one sentence that follows it.', '选择一种模式，仿写一个句子。')}</p><label class="f">Pattern <select id="ap">${pats.map(p => `<option value="${p.id_pattern}">${esc(p.name_pattern)} ${esc(p.CN_pattern)}</option>`).join('')}</select></label><div id="aphelp"></div><label class="f">Your sentence <textarea id="at" rows="3" lang="en"></textarea></label><p class="row"><button class="btn solid" data-do="saveApp">${bi('Check and save', '检查并保存')}</button></p><div id="apfb" role="status"></div>`)}
      ${section('reflect', 'Reflect', '反思', `<label class="f">${bi('What will you look for first in the next sentence you read?', '下次阅读，你会先找什么？')}<textarea id="rf" rows="2">${esc(store.s.reflections[id] || '')}</textarea></label><p class="row"><button class="btn" data-do="saveRef">Save reflection</button><a class="btn" href="#writing">${bi('Continue in the Writing Studio', '进入写作')}</a></p>`)}</div>`; },
  mount(el) { const a = D.articles.find(x => x.id === id); let cur = 0;
    mountPractice($('.practice', el), id);
    const pickRow = i => { cur = +i; const s = a.sentences[cur], p = D.patternByCN[s.desc_pattern], rels = uniq((s.relation_icon.length ? s.relation_icon : parseIcon(s.desc_icon).rels)).map(relByIcon);
      $$('.article li', el).forEach((l, k) => l.classList.toggle('on', k === cur));
      const same = s.desc_icon.replace(/\s/g, '') === p.icon_pattern.replace(/\s/g, '');
      $('#dec', el).innerHTML = `<p class="count">Sentence ${cur + 1} of ${a.sentences.length}</p><h3>${bi(esc(p.name_pattern), esc(p.CN_pattern))}</h3><p class="decoded">${patternLine(s.desc_icon, 44)}</p><p>${esc(p.desc_pattern)}</p>
        <dl><div><dt>${bi('Relation', '关系')}</dt><dd>${rels.map(r => `<a href="#relation-${r.id_relation}">${relGlyph(r.icon_relation.trim(), { tone: relTone(r) })} ${bi(esc(r.name_relation), esc(r.CN_relation))}</a>`).join('<br>')}</dd></div>
        <div><dt>${bi('Symbols', '符号')}</dt><dd>${s.symbol_icon.length ? s.symbol_icon.map(i => glyph(i, { size: 24 })).join(' ') : field(null)}</dd></div>
        ${phraseList('Topic phrases', '主题短语', s.flashcard_topic, 'topic')}${phraseList('Relation phrases', '关系短语', s.flashcard_relation, 'relation')}${phraseList('Connectors', '连接语', s.flashcard_connector, 'connector')}</dl>
        ${same ? '' : `<p class="note">The pattern library draws ${esc(p.id_pattern)} as ${patternLine(p.icon_pattern, 18)}. Both versions are kept for the author to review.</p>`}
        <p class="row"><button class="btn" data-do="prev" ${cur ? '' : 'disabled'}>Previous</button><button class="btn" data-do="nxt" ${cur < a.sentences.length - 1 ? '' : 'disabled'}>Next sentence</button><button class="btn" data-do="build">${bi('Map this sentence', '画逻辑图')}</button></p>`; };
    const help = () => { const p = D.pattern[$('#ap', el).value], rels = uniq(parseIcon(p.icon_pattern).rels).map(relByIcon);
      $('#aphelp', el).innerHTML = `<p>${patternLine(p.icon_pattern, 28)} ${esc(p.desc_pattern)}</p><p class="note">Relation words from the workbook: <span lang="en">${rels.flatMap(r => vocabFor(r.name_relation)).map(v => esc(verb(v))).join(', ')}</span></p>`; };
    $('#ap', el).addEventListener('change', help); help(); pickRow(0);
    actions(el, { pickRow(i) { pickRow(i); if (innerWidth < 1000) $('#dec', el).scrollIntoView({ block: 'nearest' }); }, prev: () => pickRow(cur - 1), nxt: () => pickRow(cur + 1),
      filter(l, b) { const on = !b.classList.contains('on'); $$('#pf .chip', el).forEach(c => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); }); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
        $$('.article li', el).forEach((li, k) => li.classList.toggle('dim', on && a.sentences[k].desc_pattern !== l)); if (on) pickRow(a.sentences.findIndex(s => s.desc_pattern === l)); },
      build() { store.s.current = sentenceMap(a.sentences[cur], cur); store.save(); location.hash = 'lab-builder'; },
      saveApp() { const text = $('#at', el).value.trim(), p = D.pattern[$('#ap', el).value]; if (!text) return say('Write a sentence first.');
        const rels = uniq(parseIcon(p.icon_pattern).rels).map(relByIcon), hits = rels.flatMap(r => findVerbs(text, vocabFor(r.name_relation)));
        store.s.applications.push({ id: uid('AP'), article: a.article_title, pattern: p.id_pattern, text, created_at: new Date().toISOString() }); store.save();
        $('#apfb', el).innerHTML = `<p class="good"><b>Saved to your progress.</b></p><p>${hits.length ? `Relation language found: <b lang="en">${uniq(hits).map(esc).join(', ')}</b>.` : `None of the workbook’s ${rels.map(r => esc(r.name_relation)).join(' or ')} words appear. That can be fine; check that the relation is still clear to a reader.`} Now test it against the structure: ${esc(p.desc_pattern)}.</p>`; },
      saveRef() { store.s.reflections[id] = $('#rf', el).value; store.save(); say('Reflection saved.'); },
    });
  },
});
/** Start a map from an article sentence: its pattern gives the shape, its topic phrases are offered as labels. */
function sentenceMap(s, i) {
  const m = layoutColumns(patternToMap({ icon_pattern: s.desc_icon, desc_pattern: '' }), { vertical: narrow() });
  m.nodes.forEach((n, k) => { n.label = ''; n.symbol = D.symbols.find(x => x.icon_symbol === n.icon.replace('−', '-'))?.id_symbol; });
  return { id: uid('M'), title: `Agricultural economics, sentence ${i + 1}`.replace('Agricultural economics', D.articles.find(a => a.sentences.includes(s)).article_title), nodes: m.nodes, edges: m.edges, phrases: s.flashcard_topic, source: s.article };
}
/** Find workbook relation words in a text, allowing for normal verb endings. */
export function findVerbs(text, vocab) {
  const out = []; for (const v of vocab) { const [first, ...rest] = v.voc_relation.split('_'); let re;
    if (first === 'if') re = 'if'; else { let b = first.replace(/ies$/, 'y').replace(/s$/, ''); if (/(ch|sh|s)e$/.test(b) && /(ches|shes|sses)$/.test(first)) b = b.slice(0, -1);
      re = b.endsWith('y') ? `${b.slice(0, -1)}(?:y|ies|ied|ying)` : b.endsWith('e') ? `${b.slice(0, -1)}(?:e|es|ed|ing)` : b === 'lead' ? '(?:leads?|led|leading)' : `${b}(?:s|es|ed|ing)?`; if (rest.length) re += '\\s+' + rest.join('\\s+'); }
    const m = text.match(new RegExp(`\\b${re}\\b`, 'gi')); if (m) out.push(...m.map(x => x.toLowerCase())); }
  return out;
}
