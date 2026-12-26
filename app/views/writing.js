// Writing Studio: prompt → plan → logic outline → draft → checks → versions.
import { D, vocabFor, verb } from '../data.js';
import { esc, bi, $, $$, actions, say, uid, words, fmtDate } from '../util.js';
import { patternLine } from '../notation.js';
import { layoutColumns, staticGraph } from '../graph.js';
import { store } from '../store.js';
import { findVerbs } from './learn.js';
import { mapFromGraph, openMap } from './builder.js';
export const allTasks = () => [...D.tasks, ...store.s.tasks];
export const taskTitle = id => allTasks().find(t => t.id === id)?.title || id;
export function work() {
  const s = store.s; if (!allTasks().some(t => t.id === s.taskId)) s.taskId = D.tasks[0].id;
  return s.works[s.taskId] ??= { prompt: allTasks().find(t => t.id === s.taskId).prompt || '', claim: '', reasons: [{ text: '', evidence: '' }, { text: '', evidence: '' }], conclusion: '', draft: '', mapId: '' };
}
/** Logic outline in the form of the workbook pattern Claim → Reason → Evidence (P009). */
export function planMap(w) {
  const reasons = w.reasons.filter(r => r.text.trim() || r.evidence.trim()), n = Math.max(1, reasons.length), nodes = [{ id: 'c', label: w.claim || 'Claim', icon: '?+', col: 0, row: 0, of: 1 }], edges = [];
  reasons.forEach((r, i) => { nodes.push({ id: 'r' + i, label: r.text || 'Reason', icon: D.symbol.S38.icon_symbol, col: 1, row: i, of: n }); edges.push({ id: 'cr' + i, from: 'c', to: 'r' + i, rel: 'R03' });
    if (r.evidence.trim()) { nodes.push({ id: 'v' + i, label: r.evidence, icon: D.symbol.S39.icon_symbol, col: 2, row: i, of: n }); edges.push({ id: 'rv' + i, from: 'r' + i, to: 'v' + i, rel: 'R03' }); } });
  return layoutColumns({ nodes, edges }, { gapY: 125, vertical: innerWidth < 700 && n < 3 });
}
const STOP = new Set('about after also because been being between both could does from have into more most much only other over should some such than that their them then there these they this those very what when where which while will with would your people'.split(' '));
const keys = t => [...new Set((t.toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !STOP.has(w)).map(w => w.replace(/(ing|ies|ed|es|s)$/, '')))];
/** Rule-based checks. They look for things a reader can see; they do not grade. */
export function checkDraft(w) {
  const d = w.draft.toLowerCase(), has = t => { const k = keys(t); return k.length > 0 && k.filter(x => d.includes(x)).length / k.length >= .5; }, out = [], add = (ok, t) => out.push({ ok, t }), rs = w.reasons.filter(r => r.text.trim());
  add(!!w.claim.trim(), w.claim.trim() ? 'Your plan has a claim.' : 'Your plan has no claim yet. Write the one idea the reader should accept.');
  if (w.claim.trim()) add(has(w.claim), has(w.claim) ? 'The claim from your plan appears in the draft.' : 'The key words of your claim are hard to find in the draft. State the claim near the start.');
  if (!rs.length) add(false, 'Your plan has no reasons yet.');
  rs.forEach((r, i) => { add(has(r.text), has(r.text) ? `Reason ${i + 1} appears in the draft.` : `Reason ${i + 1} (“${r.text}”) is planned but hard to find in the draft.`);
    add(!!r.evidence.trim() && has(r.evidence), !r.evidence.trim() ? `Reason ${i + 1} has no evidence in the plan.` : has(r.evidence) ? `Evidence for reason ${i + 1} appears in the draft.` : `Evidence for reason ${i + 1} is planned but hard to find in the draft.`); });
  const paras = w.draft.split(/\n\s*\n/).filter(x => x.trim()).length, rel = D.relations.map(r => [r.name_relation, [...new Set(findVerbs(w.draft, vocabFor(r.name_relation)))]]).filter(x => x[1].length);
  const c = D.connectors[0], con = [c.basic, c.intermediate, c.advanced, c.academic].filter(x => new RegExp(`\\b${x}\\b`, 'i').test(w.draft));
  return { items: out, relations: rel, connectors: con, words: words(w.draft), paragraphs: paras };
}
export const checksHTML = c => `<ul class="checks">${c.items.map(x => `<li class="${x.ok ? 'yes' : 'no'}"><span class="vh">${x.ok ? 'Done: ' : 'To do: '}</span>${esc(x.t)}</li>`).join('')}</ul><p><b>${bi('Relation language', '关系表达')}:</b> ${c.relations.length ? c.relations.map(([r, l]) => `${esc(r)} (<span lang="en">${l.map(esc).join(', ')}</span>)`).join('; ') : 'none of the workbook’s relation words found'}.</p><p><b>${bi('Cause connectors', '因果连接词')}:</b> ${c.connectors.length ? c.connectors.map(esc).join(', ') : 'none found'}.</p><p class="note">${c.words} words, ${c.paragraphs} paragraph${c.paragraphs === 1 ? '' : 's'}. ${bi('These checks compare words in your plan and draft. They are not a score.', '以上为规则检查，并非评分。')}</p>`;
/** Word-level comparison of two drafts. */
export function diff(a, b) {
  const A = a.match(/\S+\s*/g) || [], B = b.match(/\S+\s*/g) || [], n = A.length, m = B.length; if (n * m > 4e6) return esc(b);
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i].trim() === B[j].trim() ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0, o = ''; while (i < n || j < m) { if (i < n && j < m && A[i].trim() === B[j].trim()) { o += esc(B[j]); i++; j++; } else if (j < m && (i === n || L[i][j + 1] >= L[i + 1][j])) o += `<ins>${esc(B[j++])}</ins>`; else o += `<del>${esc(A[i++])}</del>`; } return o;
}
const questions = () => [...new Set(D.symbols.map(s => s.desc_thinking_process).filter(Boolean))];
export const writingView = {
  title: 'Writing Studio',
  html() { const s = store.s, w = work(), t = allTasks().find(x => x.id === s.taskId);
    return `<div class="wrap page"><h1>${bi('Writing Studio', '写作工作室')}</h1><p class="lead">${bi('Plan the logic first, then write. Everything saves in this browser as you type.', '先规划逻辑，再动笔。')}</p>
    <section class="ls"><h2>${bi('Prompt', '题目')}</h2><div><div class="bar"><select id="task" aria-label="Writing task">${allTasks().map(x => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select><button class="btn" data-do="newTask">Add a task</button></div>
      <label class="f">Prompt text <textarea id="prompt" rows="3" placeholder="Type or paste the prompt you are answering">${esc(w.prompt)}</textarea></label>${t.prompt ? '' : `<p class="note">${bi('The workbook has no prompt text for this task.', '原表未提供题目，内容待补充。')} Source: ${esc(t.source || 'added in this browser')}.</p>`}
      ${t.graph_topic_id ? `<div>${staticGraph(flat(mapFromGraph(D.graphsW.find(g => g.topic_id === t.graph_topic_id), t.title)))}</div><p class="note">Logic graph recorded for ${esc(t.graph_topic_id)} in the workbook.</p>` : ''}${t.article_id ? `<p><a href="#article-${t.article_id}">Reread the article</a></p>` : ''}</div></section>
    <section class="ls"><h2>${bi('Plan', '构思')}</h2><div><label class="f">${bi('Claim', D.symbol.S28.CN_symbol)} <textarea id="claim" rows="2">${esc(w.claim)}</textarea></label><div id="reasons"></div><p class="row"><button class="btn" data-do="addReason">${bi('Add a reason', '添加理由')}</button></p><label class="f">${bi('Conclusion', D.symbol.S30.CN_symbol)} <textarea id="conclusion" rows="2">${esc(w.conclusion)}</textarea></label></div></section>
    <section class="ls"><h2>${bi('Logic outline', '逻辑提纲')}</h2><div><div id="outline"></div><p>${patternLine(D.pattern.P009.icon_pattern, 20)} ${esc(D.pattern.P009.desc_pattern)}</p><p class="row"><button class="btn" data-do="toBuilder">${bi('Edit as a map', '在逻辑图中编辑')}</button>${s.maps.length ? `<select id="map" aria-label="Show a saved map"><option value="">Show a saved map…</option>${s.maps.map(m => `<option value="${m.id}" ${m.id === w.mapId ? 'selected' : ''}>${esc(m.title)}</option>`).join('')}</select>` : ''}</p><div id="mapref"></div></div></section>
    <section class="ls"><h2>${bi('Draft', '草稿')}</h2><div><label class="f"><span class="vh">Draft</span><textarea id="draft" rows="14" lang="en" placeholder="Write your response here">${esc(w.draft)}</textarea></label><p class="row"><span id="wc" class="note"></span><button class="btn solid" data-do="check">${bi('Check my draft', '检查草稿')}</button><button class="btn" data-do="version">${bi('Save this version', '保存版本')}</button></p>
      <details><summary>${bi('Words for each relation', '关系词汇')}</summary><ul class="rows compact">${D.relations.map(r => `<li><div><b>${bi(esc(r.name_relation), esc(r.CN_relation))}</b><span lang="en">${vocabFor(r.name_relation).map(v => esc(verb(v))).join(', ')}</span></div></li>`).join('')}</ul></details></div></section>
    <section class="ls"><h2>${bi('Feedback and revision', '反馈与修改')}</h2><div><div id="fb" role="status"><p class="note">Choose “Check my draft” to compare the draft with your plan.</p></div><h3>${bi('Ask yourself', '自我提问')}</h3><p class="big">${questions().map(esc).join('  ')}</p><p class="note">The thinking questions from the symbol system, used here for self-review.</p><div id="tfb"></div></div></section>
    <section class="ls"><h2>${bi('Versions', '版本')}</h2><div id="vers"></div></section></div>`; },
  mount(el) { const w = work(), s = store.s; let timer;
    const outline = () => { $('#outline', el).innerHTML = w.claim.trim() || w.reasons.some(r => r.text.trim() || r.evidence.trim()) ? staticGraph(planMap(w), 'Your logic outline') : `<p class="note">${bi('Your outline is drawn here as you fill in the plan.', '填写构思后，这里会自动生成提纲。')}</p>`; };
    const reasons = () => { $('#reasons', el).innerHTML = w.reasons.map((r, i) => `<fieldset><legend>Reason ${i + 1}</legend><label class="f">${bi('Reason', D.symbol.S38.CN_symbol)} <textarea rows="2" data-r="${i}" data-k="text">${esc(r.text)}</textarea></label><label class="f">${bi('Evidence', D.symbol.S39.CN_symbol)} <textarea rows="2" data-r="${i}" data-k="evidence">${esc(r.evidence)}</textarea></label>${w.reasons.length > 1 ? `<button class="link" data-do="rmReason" data-arg="${i}">Remove reason ${i + 1}</button>` : ''}</fieldset>`).join(''); };
    const count = () => { $('#wc', el).textContent = `${words(w.draft)} words`; };
    const mine = () => s.versions.filter(v => v.task_id === s.taskId);
    const vers = (open = '', html = '') => { const l = mine(); $('#vers', el).innerHTML = l.length ? `<ul class="rows compact">${l.map(v => `<li><div><b>Version ${v.version}</b><span>${fmtDate(v.created_at)}, ${words(v.draft)} words <span class="vb"><button class="link" data-do="view" data-arg="${v.id}">Read</button>${v.version > 1 ? `<button class="link" data-do="cmp" data-arg="${v.id}">Compare with version ${v.version - 1}</button>` : ''}<button class="link" data-do="restore" data-arg="${v.id}">Restore</button></span></span></div>${open === v.id ? html : ''}</li>`).join('')}</ul>` : `<p class="note">${bi('Save a version before you revise, so you can compare the two.', '修改前先保存版本，便于对比。')}</p>`; };
    const mapref = () => { const m = s.maps.find(x => x.id === w.mapId); $('#mapref', el).innerHTML = m ? staticGraph(m, m.title) : ''; };
    const rerender = () => dispatchEvent(new Event('studio:render'));
    outline(); reasons(); count(); vers(); mapref();
    const fb = s.feedback.me || []; if (fb.length) $('#tfb', el).innerHTML = `<h3>${bi('From the teacher demo', '教师反馈')}</h3>${fb.map(f => `<p>${esc(f.text)} <span class="note">${fmtDate(f.created_at)}</span></p>`).join('')}`;
    el.addEventListener('input', e => { const t = e.target; if (t.dataset.r) w.reasons[t.dataset.r][t.dataset.k] = t.value; else if (['prompt', 'claim', 'conclusion', 'draft'].includes(t.id)) w[t.id] = t.value; else return; count(); if (t.id !== 'draft') outline(); clearTimeout(timer); timer = setTimeout(() => store.save(), 150); });
    el.addEventListener('change', e => { if (e.target.id === 'task') { s.taskId = e.target.value; store.save(); rerender(); } if (e.target.id === 'map') { w.mapId = e.target.value; store.save(); mapref(); } });
    const V = id => s.versions.find(v => v.id === id), block = h => `<div class="draft" lang="en">${h}</div>`;
    actions(el, {
      newTask() { const id = uid('U'); s.tasks.push({ id, title: `My task ${s.tasks.length + 1}`, source: 'added in this browser', prompt: null }); s.taskId = id; store.save(); rerender(); setTimeout(() => $('#prompt')?.focus(), 0); },
      addReason() { w.reasons.push({ text: '', evidence: '' }); store.save(); reasons(); $$('[data-k=text]', el).at(-1).focus(); }, rmReason(i) { w.reasons.splice(i, 1); store.save(); reasons(); outline(); },
      check() { if (!w.draft.trim()) return say('Write something in the draft first.'); $('#fb', el).innerHTML = checksHTML(checkDraft(w)); $('#fb', el).scrollIntoView({ block: 'center' }); },
      version() { if (!w.draft.trim()) return say('Write something in the draft first.'); const n = mine().length + 1; s.versions.push({ id: uid('W'), student_label: 'You (this browser)', task_id: s.taskId, prompt: w.prompt, plan: JSON.parse(JSON.stringify({ claim: w.claim, reasons: w.reasons, conclusion: w.conclusion })), draft: w.draft, feedback: checkDraft(w), version: n, created_at: new Date().toISOString() }); store.save(); vers(); say(`Version ${n} saved.`); },
      view: id => vers(id, block(esc(V(id).draft))), cmp: id => { const v = V(id), p = mine().find(x => x.version === v.version - 1); vers(id, block(diff(p.draft, v.draft)) + '<p class="note"><ins>Added</ins> <del>Removed</del></p>'); },
      restore(id) { const v = V(id); if (w.draft.trim() && !mine().some(x => x.draft === w.draft)) return say('Save the current draft as a version first, so nothing is lost.'); w.draft = v.draft; Object.assign(w, JSON.parse(JSON.stringify(v.plan))); store.save(); rerender(); say(`Version ${v.version} restored.`); },
      toBuilder() { const m = planMap(w); m.nodes.forEach(n => { n.symbol = n.id === 'c' ? 'S28' : n.id[0] === 'r' ? 'S38' : 'S39'; }); openMap({ id: uid('M'), title: `Plan: ${taskTitle(s.taskId)}`, nodes: m.nodes, edges: m.edges }); },
    });
    return () => { clearTimeout(timer); store.save(); };
  },
};
const flat = m => { m.nodes[0].x = 90; m.nodes[1].x = 330; m.nodes[0].y = m.nodes[1].y = 60; return m; };
