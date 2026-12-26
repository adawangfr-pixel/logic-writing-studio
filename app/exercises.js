// Builds questions from source rows and checks answers by rule. All answers come from /datasets.
import { D, verb } from './data.js';
import { esc, bi, $, $$, actions } from './util.js';
import { tile, patternLine, parseIcon, relByIcon } from './notation.js';
import { store } from './store.js';
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = a => [...new Set(a)];
export const layerName = { 1: ['Thinking elements', '思维元素'], 2: ['Logical relations', '逻辑关系'], 3: ['Structural patterns', '结构模式'], 4: ['Academic language', '学术表达'], 5: ['Writing application', '写作应用'] };
const relLabel = r => `${tile(r.icon_relation.trim(), 24)} <b>${esc(r.name_relation)}</b> <span class="zh">${esc(r.CN_relation)}</span>`;
const patLabel = p => `<b>${esc(p.name_pattern)}</b> <span class="zh">${esc(p.CN_pattern)}</span>`;
const symLabel = s => `<b>${esc(s.name_symbol)}</b> <span class="zh">${esc(s.CN_symbol)}</span>`;
const relOptions = (answer, n = 4) => shuffle([answer, ...shuffle(D.relations.filter(r => r !== answer)).slice(0, n - 1)]);
export const rowOf = n => { for (const a of D.articles) for (const s of a.sentences) if (s._row === n) return { a, s }; };

const build = {
  'symbol-question'({ id }) { const s = D.symbol[id], qs = uniq(D.symbols.map(x => x.desc_thinking_process).filter(Boolean));
    return { layer: 1, type: 'choice', title: `Thinking question for ${s.name_symbol}`, prompt: bi(`Which thinking question does this element belong to?`, '这个元素回答哪个思维问题？'),
      stem: `<div class="stem-sym">${tile(s.icon_symbol, 64)}<span>${symLabel(s)}</span></div>`, options: qs.map(q => ({ v: q, h: esc(q) })), answer: s.desc_thinking_process,
      why: () => `The workbook places <b>${esc(s.name_symbol)}</b> under <b>${esc(s.thinking_process)}</b>: ${esc(s.desc_thinking_process)}` }; },
  'symbol-icon'({ id, options }) { const s = D.symbol[id];
    return { layer: 1, type: 'choice', title: `Icon for ${s.name_symbol}`, prompt: bi(`Which icon stands for ${s.name_symbol}?`, `哪个图标表示“${s.CN_symbol}”？`), stem: '',
      options: shuffle([id, ...options]).map(o => ({ v: o, h: tile(D.symbol[o].icon_symbol, 44), a: `Icon ${D.symbol[o].icon_symbol}` })), answer: id,
      why: v => `${tile(s.icon_symbol, 22)} is ${symLabel(s)}.${v !== id ? ` You chose ${tile(D.symbol[v].icon_symbol, 22)}, which is ${symLabel(D.symbol[v])}.` : ''}` }; },
  'word-relation'({ id }) { const w = D.vocabulary.find(v => v.id_relation === id), r = D.relationByName[w.name_relation];
    return { layer: 2, type: 'choice', title: `Relation of “${verb(w)}”`, prompt: bi('Which relation does this word express?', '这个词表达哪种逻辑关系？'),
      stem: `<p class="stem-word" lang="en">${esc(verb(w))} <span class="zh">${esc(w.CN_relation)}</span></p>`, options: relOptions(r).map(o => ({ v: o.id_relation, h: relLabel(o) })), answer: r.id_relation,
      why: v => `<b>${esc(verb(w))}</b> is listed under <b>${esc(r.name_relation)}</b>, with the graph ${esc(w.desc_relation)}.${v !== r.id_relation ? ` ${esc(D.relation[v].name_relation)} covers ${esc(D.relation[v].desc_relation)}.` : ''}` }; },
  'sentence-relation'({ id }) { const s = D.sentences.find(x => x.id === id), g = D.graphsS.find(x => x.sentence_id === id), r = D.relationByName[g.edges], [a, b] = g.nodes.split(',').map(x => x.trim());
    return { layer: 2, type: 'choice', title: `Relation in “${s.sentence}”`, prompt: bi(`Which relation joins ${a} and ${b}?`, `“${a}”和“${b}”之间是什么关系？`),
      stem: `<p class="stem-sentence" lang="en">${esc(s.sentence)}</p><p class="zh">${esc(s.chinese)}</p>`, options: relOptions(r).map(o => ({ v: o.id_relation, h: relLabel(o) })), answer: r.id_relation,
      why: () => `The workbook graph for ${esc(id)} is ${esc(g.graph_text)}, edge <b>${esc(g.edges)}</b>. ${esc(g.explanation)}` }; },
  'draft-question'({ id }) { const q = D.questions.find(x => x.question_id === id), g = D.graphsR.find(x => x.paragraph_id === q.paragraph_id);
    return { layer: 2, type: 'choice', draft: true, title: `Reading question ${id} (draft)`, prompt: `${esc(q.question)} <span class="tag">${bi('Draft in the workbook', '题目待补充')}</span>`,
      stem: `<p class="note">${bi(`The question text and passage are still placeholders. Main idea recorded: ${esc(g.main_idea)}.`, '题干与原文尚未填写，仅用于演示。')}</p>`,
      options: g.nodes.split(',').map(x => x.trim()).map(x => ({ v: x, h: esc(x) })), answer: q.answer, why: () => `Answer in the workbook: <b>${esc(q.answer)}</b>. Graph reference: ${esc(q.graph_reference)}.` }; },
  'structure-pattern'({ id, options }) { const p = D.pattern[id];
    return { layer: 3, type: 'choice', title: `Pattern for ${p.desc_pattern}`, prompt: bi('Which pattern has this structure?', '这个结构属于哪种模式？'),
      stem: `<p class="stem-word">${esc(p.desc_pattern)}</p>`, options: shuffle([id, ...options]).map(o => ({ v: o, h: patLabel(D.pattern[o]) })), answer: id,
      why: v => `${patLabel(p)}: ${patternLine(p.icon_pattern, 20)}${v !== id ? `<br>${patLabel(D.pattern[v])} is ${esc(D.pattern[v].desc_pattern)}.` : ''}` }; },
  'order-pattern'({ id }) { const p = D.pattern[id], t = parseIcon(p.icon_pattern).tiles;
    return { layer: 3, type: 'order', title: `Build ${p.name_pattern}`, prompt: bi(`Put the symbols in order to build ${p.name_pattern}.`, `按顺序排列符号，组成“${p.CN_pattern}”。`), stem: `<p class="stem-word">${esc(p.desc_pattern)}</p>`,
      tiles: t, draw: x => tile(x, 34), answer: t.join(' '), why: () => `${patLabel(p)}: ${patternLine(p.icon_pattern, 24)}` }; },
  'connector-order'({ id }) { const c = D.connectors.find(x => x.id === id), t = ['basic', 'intermediate', 'advanced', 'academic'].map(k => c[k]);
    return { layer: 4, type: 'order', title: `Connector levels for ${c.function}`, prompt: bi(`Order these ${c.function} connectors from basic to academic.`, '按“基础 → 学术”的顺序排列连接词。'), stem: '',
      tiles: t, draw: x => esc(x), answer: t.join(' '), why: () => `Basic: <b>${esc(c.basic)}</b>. Intermediate: <b>${esc(c.intermediate)}</b>. Advanced: <b>${esc(c.advanced)}</b>. Academic: <b>${esc(c.academic)}</b>.` }; },
  'template-logic'({ id, options }) { const t = D.templates.find(x => x.id === id), r = D.relationByName[t.logic];
    return { layer: 4, type: 'choice', title: `Logic of “${t.template}”`, prompt: bi('Which relation does this sentence template express?', '这个句型表达哪种逻辑关系？'), stem: `<p class="stem-sentence" lang="en">${esc(t.template)}</p>`,
      options: shuffle([r.id_relation, ...options]).map(o => ({ v: o, h: relLabel(D.relation[o]) })), answer: r.id_relation, why: () => `Template ${esc(id)} is recorded with the logic <b>${esc(t.logic)}</b>, level ${esc(t.level)}.` }; },
  'word-meaning'({ id, options }) { const V = x => D.vocabulary.find(v => v.id_relation === x), w = V(id);
    return { layer: 4, type: 'choice', title: `Word for ${w.CN_relation}`, prompt: `Which word means <span lang="zh-CN">“${esc(w.CN_relation)}”</span>?`, stem: '',
      options: shuffle([id, ...options]).map(o => ({ v: o, h: `<b lang="en">${esc(verb(V(o)))}</b>` })), answer: id,
      why: v => `<b>${esc(verb(w))}</b> is <span lang="zh-CN">${esc(w.CN_relation)}</span>.${v !== id ? ` <b>${esc(verb(V(v)))}</b> is <span lang="zh-CN">${esc(V(v).CN_relation)}</span>.` : ''}` }; },
  'row-pattern'({ row }) { const { a, s } = rowOf(row), p = D.patternByCN[s.desc_pattern], others = uniq(a.sentences.map(x => x.desc_pattern)).filter(x => x !== s.desc_pattern);
    const opt = shuffle([s.desc_pattern, ...shuffle(others).slice(0, 3)]).map(x => D.patternByCN[x]);
    return { layer: 3, type: 'choice', title: `Pattern of row ${row}`, prompt: bi('Which pattern does this sentence follow?', '这句话属于哪种模式？'), stem: `<p class="stem-sentence" lang="en">${esc(s.article)}</p>`,
      options: opt.map(o => ({ v: o.id_pattern, h: patLabel(o) })), answer: p.id_pattern,
      why: v => `The workbook labels this sentence ${patLabel(p)}: ${patternLine(s.desc_icon, 20)}, ${esc(p.desc_pattern)}.${s.flashcard_relation.length ? ` Look at: <b lang="en">${s.flashcard_relation.map(esc).join('</b>, <b lang="en">')}</b>.` : ''}${v !== p.id_pattern ? `<br>${patLabel(D.pattern[v])} has the structure ${esc(D.pattern[v].desc_pattern)}.` : ''}` }; },
  'row-relation'({ row }) { const { s } = rowOf(row), r = relByIcon(s.relation_icon[0]);
    return { layer: 2, type: 'choice', title: `Relation in row ${row}`, prompt: bi('Which relation holds this sentence together?', '这句话的核心逻辑关系是什么？'), stem: `<p class="stem-sentence" lang="en">${esc(s.article)}</p>`,
      options: relOptions(r).map(o => ({ v: o.id_relation, h: relLabel(o) })), answer: r.id_relation,
      why: v => `The relation icon for this row is ${relLabel(r)}, ${esc(r.desc_relation)}. Phrases to notice: <b lang="en">${s.flashcard_relation.map(esc).join('</b>, <b lang="en">')}</b>.${v !== r.id_relation ? `<br>${esc(D.relation[v].name_relation)} covers ${esc(D.relation[v].desc_relation)}.` : ''}` }; },
  'row-order'({ row }) { const { s } = rowOf(row), t = parseIcon(s.desc_icon).tiles, p = D.patternByCN[s.desc_pattern];
    return { layer: 3, type: 'order', title: `Build the logic of row ${row}`, prompt: bi('Build the logic of this sentence from its symbols.', '用符号排出这句话的逻辑。'), stem: `<p class="stem-sentence" lang="en">${esc(s.article)}</p>`,
      tiles: t, draw: x => tile(x, 34), answer: t.join(' '), why: () => `${patLabel(p)}: ${patternLine(s.desc_icon, 24)}` }; },
  'row-phrases'({ row }) { const { s } = rowOf(row);
    const items = [['Topic', s.flashcard_topic], ['Relation', s.flashcard_relation], ['Connector', s.flashcard_connector]].flatMap(([r, x]) => x.map(t => ({ t, r }))).sort((x, y) => s.article.indexOf(x.t) - s.article.indexOf(y.t));
    return { layer: 4, type: 'sort', title: `Phrases in row ${row}`, prompt: bi('What job does each phrase do?', '每个短语起什么作用？'), stem: `<p class="stem-sentence" lang="en">${esc(s.article)}</p>`, items,
      why: () => `As sorted in the workbook. Topic: ${s.flashcard_topic.map(esc).join('; ')}. Relation: ${s.flashcard_relation.map(esc).join('; ')}.${s.flashcard_connector.length ? ` Connector: ${s.flashcard_connector.map(esc).join('; ')}.` : ''}` }; },
};
export const exerciseId = (set, c) => `${set}/${c.kind}/${c.id ?? c.row}`;
export const getExercise = (set, c) => ({ id: exerciseId(set, c), ...build[c.kind](c) });

/** Mounts a practice set, one question at a time. */
export function mountPractice(el, set) {
  const conf = D.exercises[set]; let i = 0, q, pick, done, right = 0;
  const show = () => {
    q = getExercise(set, conf[i]); pick = q.type === 'choice' ? null : q.type === 'order' ? [] : {}; done = false;
    if (q.type === 'order') { do { q.pool = shuffle(q.tiles.map((t, k) => ({ t, k }))); } while (q.pool.map(x => x.t).join(' ') === q.answer && new Set(q.tiles).size > 1); }
    draw(); };
  const body = () => {
    if (q.type === 'choice') return `<div class="opts" role="radiogroup" aria-label="Answers">${q.options.map(o => `<button class="opt ${pick === o.v ? 'on' : ''} ${done ? (o.v === q.answer ? 'good' : pick === o.v ? 'bad' : '') : ''}" role="radio" aria-checked="${pick === o.v}" ${o.a ? `aria-label="${esc(o.a)}"` : ''} data-do="pick" data-arg="${esc(o.v)}" ${done ? 'disabled' : ''}>${o.h}</button>`).join('')}</div>`;
    if (q.type === 'order') return `<div class="slots ${done ? (ok() ? 'good' : 'bad') : ''}" aria-label="Your order">${pick.map((k, n) => `<button class="opt" data-do="unplace" data-arg="${n}" ${done ? 'disabled' : ''} aria-label="Remove ${esc(q.tiles[k])}">${q.draw(q.tiles[k])}</button>`).join('') || `<span class="note">${bi('Choose the pieces below, in order.', '按顺序点选下方图标。')}</span>`}</div>
      <div class="opts tight">${q.pool.map(x => `<button class="opt" data-do="place" data-arg="${x.k}" ${done || pick.includes(x.k) ? 'disabled' : ''} aria-label="Place ${esc(x.t)}">${q.draw(x.t)}</button>`).join('')}</div>`;
    return `<ul class="sort">${q.items.map((x, n) => `<li class="${done ? (pick[n] === x.r ? 'good' : 'bad') : ''}"><span lang="en">${esc(x.t)}</span><span class="seg" role="radiogroup" aria-label="${esc(x.t)}">${['Topic', 'Relation', 'Connector'].map(r => `<button role="radio" aria-checked="${pick[n] === r}" class="${pick[n] === r ? 'on' : ''}" data-do="sort" data-arg="${n}|${r}" ${done ? 'disabled' : ''}>${r}</button>`).join('')}</span></li>`).join('')}</ul>`;
  };
  const ok = () => q.type === 'choice' ? pick === q.answer : q.type === 'order' ? pick.map(k => q.tiles[k]).join(' ') === q.answer : q.items.every((x, n) => pick[n] === x.r);
  const ready = () => q.type === 'choice' ? pick != null : q.type === 'order' ? pick.length === q.tiles.length : Object.keys(pick).length === q.items.length;
  const draw = focus => {
    el.innerHTML = `<div class="q"><p class="count">Question ${i + 1} of ${conf.length}</p>${q.stem}<h4>${q.prompt}</h4>${body()}
      <div class="fb" role="status">${done ? `<p class="${ok() ? 'good' : 'bad'}"><b>${ok() ? bi('Correct.', '正确。') : bi('Not yet.', '再想想。')}</b> ${q.why(pick)}</p>` : ''}</div>
      <p class="row">${done ? `${ok() ? '' : `<button class="btn" data-do="retry">${bi('Try again', '重做')}</button>`}<button class="btn solid" data-do="next">${i + 1 < conf.length ? bi('Next question', '下一题') : bi('Finish', '完成')}</button>` : `<button class="btn solid" data-do="check" ${ready() ? '' : 'disabled'}>${bi('Check answer', '检查')}</button>`}</p></div>`;
    if (focus) ($(focus, el) || $('.opt:not([disabled]),[data-do=check],[data-do=next]', el))?.focus({ preventScroll: true });
  };
  if (!el.dataset.wired) { el.dataset.wired = 1; actions(el, new Proxy({}, { get: (_, k) => (...a) => el._h[k]?.(...a) })); }
  el._h = {
    pick(v) { pick = v; draw(`[data-arg="${CSS.escape(v)}"]`); }, place(k) { pick.push(+k); draw('.opts .opt:not([disabled])'); }, unplace(n) { pick.splice(n, 1); draw('.opts .opt:not([disabled])'); },
    sort(a) { const [n, r] = a.split('|'); pick[n] = r; draw(`[data-arg="${a}"]`); },
    check() { done = true; const c = ok(); if (c) right++; store.recordAttempt(q, JSON.stringify(q.type === 'order' ? pick.map(k => q.tiles[k]) : pick), c); draw('[data-do=next]'); },
    retry() { pick = q.type === 'choice' ? null : q.type === 'order' ? [] : {}; done = false; draw('.opt,.seg button'); },
    next() { if (++i < conf.length) return show(), $('h4', el)?.scrollIntoView({ block: 'center' });
      el.innerHTML = `<div class="q"><h4>${bi('Set finished.', '本组练习完成。')}</h4><p>${right} answered correctly across ${conf.length} questions, including retries. Every attempt is on your <a href="#progress">Progress</a> page.</p><p class="row"><button class="btn" data-do="again">${bi('Practise again', '再练一次')}</button></p></div>`; },
    again() { i = 0; right = 0; show(); },
  };
  show();
}
