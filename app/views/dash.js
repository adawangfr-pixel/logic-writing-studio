// Student progress and the teacher view. Both draw the same kind of record, real or illustrative.
import { D } from '../data.js';
import { esc, bi, $, $$, actions, say, words, fmtDate } from '../util.js';
import { layerName } from '../exercises.js';
import { store } from '../store.js';
import { taskTitle, checksHTML, checkDraft, diff } from './writing.js';
export const me = () => ({ id: 'me', label: 'You (this browser)', real: true, attempts: store.s.attempts, versions: store.s.versions, applications: store.s.applications, observations: [], feedback: [] });
const feedbackFor = p => [...p.feedback, ...(store.s.feedback[p.id] || [])];
const sampleTag = `<span class="tag warn">${bi('Illustrative data, not a real student', '示例数据，非真实学生')}</span>`;
const hrefFor = n => n === 5 ? 'writing' : `layer-${n}`;
/** One square per attempt: filled when correct, outlined when not. */
function skills(p) {
  return `<ul class="skills">${[1, 2, 3, 4].map(n => { const a = p.attempts.filter(x => x.layer === n), c = a.filter(x => x.correctness).length; return `<li><b>${bi(...layerName[n])}</b><span class="dots" aria-hidden="true">${a.slice(-24).map(x => `<i class="${x.correctness ? 'y' : ''}"></i>`).join('')}</span><span>${a.length ? `${c} of ${a.length} attempts correct` : 'No attempts yet'}</span></li>`; }).join('')}<li><b>${bi(...layerName[5])}</b><span class="dots" aria-hidden="true">${[...p.versions, ...p.applications].map(() => '<i class="y"></i>').join('')}</span><span>${p.versions.length} draft version${p.versions.length === 1 ? '' : 's'}, ${p.applications.length} pattern sentence${p.applications.length === 1 ? '' : 's'}</span></li></ul><p class="note">${bi('Each square is one attempt; filled squares were correct. This is a record of practice, not a score.', '每个方块代表一次练习，实心为正确。')}</p>`;
}
/** Next step: first layer with no work, otherwise the layer with the most missed attempts. */
function nextStep(p) {
  const miss = n => p.attempts.filter(a => a.layer === n && !a.correctness).length, empty = [1, 2, 3, 4].find(n => !p.attempts.some(a => a.layer === n));
  const n = empty || (!p.versions.length ? 5 : [1, 2, 3, 4].sort((a, b) => miss(b) - miss(a))[0]);
  const why = empty ? 'there are no attempts in this layer yet' : n === 5 ? 'every practice layer has been tried and no draft is saved yet' : miss(n) ? `it has the most missed attempts (${miss(n)})` : 'it is a good place to review';
  return `<p>${bi('Next', '下一步')}: <a href="#${hrefFor(n)}"><b>${bi(...layerName[n])}</b></a>, because ${why}.</p>`;
}
const history = p => p.attempts.length ? `<div class="scroll" tabindex="0"><table><thead><tr><th>Exercise</th><th>Layer</th><th>Try</th><th>Result</th><th>When</th></tr></thead><tbody>${[...p.attempts].reverse().slice(0, 12).map(a => `<tr><td>${esc(a.title)}</td><td>${esc(layerName[a.layer][0])}</td><td>${a.attempt_number}</td><td class="${a.correctness ? 'good' : 'bad'}">${a.correctness ? 'Correct' : 'Not yet'}</td><td>${fmtDate(a.created_at)}</td></tr>`).join('')}</tbody></table></div>${p.attempts.length > 12 ? `<p class="note">Showing the latest 12 of ${p.attempts.length}.</p>` : ''}` : `<p class="note">No attempts yet. <a href="#article-agriculture">Try the sample lesson</a>.</p>`;
const writings = p => p.versions.length || p.applications.length ? [...p.versions].reverse().map(v => { const prev = p.versions.find(x => x.task_id === v.task_id && x.version === v.version - 1); return `<details><summary><b>${esc(taskTitle(v.task_id))}, version ${v.version}</b> <span class="note">${fmtDate(v.created_at)}, ${words(v.draft)} words</span></summary>${v.plan.claim ? `<p><b>Claim:</b> <span lang="en">${esc(v.plan.claim)}</span></p>` : ''}<div class="draft" lang="en">${prev ? diff(prev.draft, v.draft) : esc(v.draft)}</div>${prev ? `<p class="note"><ins>Added</ins> <del>Removed</del> since version ${prev.version}</p>` : ''}${checksHTML(checkDraft({ ...v.plan, draft: v.draft }))}</details>`; }).join('') + p.applications.map(a => `<p lang="en">${esc(a.text)} <span class="note">${esc(D.pattern[a.pattern].name_pattern)}, ${fmtDate(a.created_at)}</span></p>`).join('') : '<p class="note">No writing saved yet.</p>';
const feedbackList = p => feedbackFor(p).map(f => `<p>${esc(f.text)} <span class="note">${fmtDate(f.created_at)}</span></p>`).join('') || '<p class="note">No feedback yet.</p>';
const ls = (en, zh, b) => `<section class="ls"><h2>${bi(en, zh)}</h2><div>${b}</div></section>`;
const lessonsDone = p => { const sets = [['agriculture', D.articles[0].article_title], ['music', D.articles[1].article_title], ['urbanization', D.articles[2].article_title], ...[1, 2, 3, 4].map(n => [`layer-${n}`, layerName[n][0]])];
  return `<ul class="rows compact">${sets.map(([k, t]) => { const all = D.exercises[k].length, d = new Set(p.attempts.filter(a => a.exercise_id.startsWith(k + '/') && a.correctness).map(a => a.exercise_id)).size; return `<li><div><b>${esc(t)}</b><span>${d === all ? bi('Completed', '已完成') : d ? `${d} of ${all} questions correct` : 'Not started'}</span></div></li>`; }).join('')}</ul>`; };

export const progressView = {
  title: 'Progress',
  html: () => `<div class="wrap page"><h1>${bi('Progress', '学习进度')}</h1><div class="seg big" role="tablist"><button role="tab" data-do="who" data-arg="me">${bi('Your activity', '我的记录')}</button><button role="tab" data-do="who" data-arg="${D.samples.students[0].id}">${bi('Sample learner', '示例学生')}</button></div><div id="body"></div></div>`,
  mount(el) { const who = id => { const p = id === 'me' ? me() : D.samples.students.find(s => s.id === id); $$('[role=tab]', el).forEach(b => { b.classList.toggle('on', b.dataset.arg === id); b.setAttribute('aria-selected', b.dataset.arg === id); });
      $('#body', el).innerHTML = `<p class="lead">${p.real ? 'What you have done in this browser. Nothing is sent anywhere.' : `${esc(p.label)} ${sampleTag}`}</p>${ls('Skills', '能力', skills(p) + nextStep(p))}${ls('Lessons', '课程', lessonsDone(p))}${ls('Practice history', '练习记录', history(p))}${ls('Writing history', '写作记录', writings(p))}${ls('Teacher feedback', '教师反馈', feedbackList(p))}`; };
    actions(el, { who }); who(store.s.attempts.length || store.s.versions.length ? 'me' : D.samples.students[0].id); },
};
export const teacherView = {
  title: 'Teacher demo',
  html: () => `<div class="wrap page"><h1>${bi('Teacher demo', '教师视图')}</h1><p class="lead">${bi('Choose a learner, read the evidence, then leave a next step.', '选择学生，查看学习证据，给出建议。')} The three sample learners are invented for this demo.</p><div class="teach"><nav aria-label="Learners" id="ls"></nav><div id="body"></div></div></div>`,
  mount(el) { let cur = D.samples.students[0].id; const all = () => [...D.samples.students, me()];
    const draw = () => { const p = all().find(x => x.id === cur);
      $('#ls', el).innerHTML = all().map(x => `<button data-do="pick" data-arg="${x.id}" class="${x.id === cur ? 'on' : ''}" aria-pressed="${x.id === cur}"><b>${esc(x.label)}</b><span class="note">${x.attempts.length} attempts, ${x.versions.length} version${x.versions.length === 1 ? '' : 's'}</span></button>`).join('');
      const time = [...p.attempts.map(a => [a.created_at, `${a.correctness ? 'Correct' : 'Missed'}: ${a.title}`]), ...p.versions.map(v => [v.created_at, `Saved ${taskTitle(v.task_id)}, version ${v.version}`]), ...p.applications.map(a => [a.created_at, `Wrote a ${D.pattern[a.pattern].name_pattern} sentence`]), ...feedbackFor(p).map(f => [f.created_at, 'Teacher left feedback'])].sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 10);
      $('#body', el).innerHTML = `<h2>${esc(p.label)} ${p.real ? `<span class="tag">${bi('Your own activity', '本机记录')}</span>` : sampleTag}</h2>${p.note ? `<p>${esc(p.note)}</p>` : ''}
        ${ls('Skills', '能力', skills(p) + nextStep(p))}${p.observations.length ? ls('Observations', '能力观察', `<ul class="rows compact">${p.observations.map(o => `<li><div><b>${bi(...layerName[o.layer])}</b><span>${esc(o.text)}</span></div></li>`).join('')}</ul>`) : ''}${ls('Attempts', '练习记录', history(p))}${ls('Writing', '写作', writings(p))}
        ${ls('Feedback', '反馈', `<div id="fl">${feedbackList(p)}</div><label class="f">${bi('Leave feedback or a next step', '填写反馈或下一步建议')}<textarea id="ft" rows="3"></textarea></label><p class="row"><button class="btn solid" data-do="send">${bi('Save feedback', '保存反馈')}</button></p>${p.real ? '<p class="note">Feedback saved here also appears on your Progress page and in the Writing Studio.</p>' : ''}`)}
        ${ls('Timeline', '时间线', time.length ? `<ol class="time">${time.map(([d, t]) => `<li><span class="note">${fmtDate(d)}</span> ${esc(t)}</li>`).join('')}</ol>` : '<p class="note">Nothing recorded yet.</p>')}`; };
    actions(el, { pick(id) { cur = id; draw(); }, send() { const t = $('#ft', el).value.trim(); if (!t) return say('Write your feedback first.'); (store.s.feedback[cur] ??= []).push({ text: t, created_at: new Date().toISOString() }); store.save(); draw(); say('Feedback saved.'); } }); draw(); },
};
export const statusView = {
  title: 'Content status',
  html() { const g = D.gaps, key = x => x.sheet; const sheets = [...new Set(g.map(key))];
    return `<div class="wrap page"><h1>${bi('Content status', '内容状态')}</h1><p class="lead">What the workbooks contain, what is still blank, and what needs the author’s decision. Nothing on this list has been filled in or corrected by the app.</p>
    ${ls('Decisions for the author', '待作者确认', `<ul class="review">${D.review.map(r => `<li id="r-${r.id}"><b>${esc(r.id)}. ${esc(r.title)}</b><p>${esc(r.finding)}</p><p class="note">${esc(r.where)}. In the app: ${esc(r.app)}</p><p>${esc(r.question)}</p></li>`).join('')}</ul>`)}
    ${ls('Blank or placeholder fields', '空白与占位字段', `<p class="note">Counted by the importer each time it runs.</p><ul class="rows compact">${sheets.map(s => `<li><div><b>${esc(s)}</b><span>${g.filter(x => key(x) === s).map(x => `${esc(x.field)}: ${x.placeholder ? `placeholder “${esc(x.placeholder)}”` : `${x.blank} of ${x.of} blank`}`).join('<br>')}</span></div></li>`).join('')}</ul>`)}
    ${ls('Sources used', '数据来源', `<ul class="rows compact">${D.sources.sheets.map(s => `<li><div><b>${esc(s.sheet)}</b><span>${esc(s.workbook)}${s.records ? `, ${s.records} record${s.records > 1 ? 's' : ''}` : ''}${s.note ? `. ${esc(s.note)}` : ''}</span></div></li>`).join('')}</ul>`)}</div>`; },
  mount() {},
};
