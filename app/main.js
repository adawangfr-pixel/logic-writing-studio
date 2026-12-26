// Entry point: loads content, then shows the view named in the address (#home, #learn, #symbol-S01 …).
import { D, loadData } from './data.js';
import { store } from './store.js';
import { bi, $, $$, esc, say } from './util.js';
import { homeView } from './views/home.js';
import { learnView, layerView, articleView } from './views/learn.js';
import { builderView } from './views/builder.js';
import { libraryView, symbolView, relationView, patternView } from './views/lab.js';
import { writingView } from './views/writing.js';
import { progressView, teacherView, statusView } from './views/dash.js';

const fixed = { home: homeView, learn: learnView, 'lab-builder': builderView, writing: writingView, progress: progressView, teacher: teacherView, 'content-status': statusView };
function route(h) {
  if (fixed[h]) return fixed[h];
  const [k, ...r] = h.split('-'), id = r.join('-');
  if (k === 'layer' && D.exercises[h]) return layerView(+id);
  if (k === 'article' && D.articles.some(a => a.id === id)) return articleView(id);
  if (k === 'lab' && ['symbols', 'relations', 'patterns', 'topics', 'vocabulary'].includes(id)) return libraryView(id);
  if (k === 'symbol' && D.symbol[id]) return symbolView(id);
  if (k === 'relation' && D.relation[id]) return relationView(id);
  if (k === 'pattern' && D.pattern[id]) return patternView(id);
  return homeView;
}
const AREA = { learn: /^(learn|layer|article)/, 'lab-builder': /^(lab|symbol|relation|pattern)/, writing: /^writing/, progress: /^progress/, teacher: /^teacher/, home: /^(home|$)/ };
let cleanup, first = true;
function chrome(h) {
  const s = store.s; document.body.classList.toggle('no-zh', !s.zh);
  const last = s.mode === 'teacher' ? ['teacher', 'Learners', '学生'] : ['progress', 'Progress', '进度'];
  $('#nav').innerHTML = [['home', 'Home', '首页'], ['learn', 'Learning Studio', '学习'], ['lab-builder', 'Logic Lab', '逻辑'], ['writing', 'Writing Studio', '写作'], last].map(([k, a, z]) => `<a href="#${k}" ${AREA[k].test(h) ? 'aria-current="page"' : ''}>${bi(a, z)}</a>`).join('');
  $$('#mode button').forEach(b => { b.classList.toggle('on', b.dataset.mode === s.mode); b.setAttribute('aria-pressed', b.dataset.mode === s.mode); });
  $('#zh').setAttribute('aria-pressed', s.zh); $('#zh').classList.toggle('on', s.zh);
}
function render() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  if (h === 'teacher') store.s.mode = 'teacher'; else if (h === 'progress') store.s.mode = 'student';
  cleanup?.(); chrome(h);
  const v = route(h), el = document.createElement('div'); el.className = 'view';   // a new element each time drops old listeners
  el.innerHTML = v.html(); $('#main').replaceChildren(el); cleanup = v.mount(el);
  document.title = `${v.title} | Logic & Writing Studio`;
  scrollTo(0, 0); if (!first) $('#main').focus({ preventScroll: true }); first = false;
}
async function start() {
  try { await loadData(); } catch (e) {
    $('#main').innerHTML = `<div class="wrap page"><h1>The content files did not load</h1><p>${esc(e.message)}</p><p>Open the app through the local server (<code>node tools/serve.mjs</code>), or use <code>dist/logic-writing-studio.html</code>, which opens directly.</p></div>`; return; }
  addEventListener('hashchange', render); addEventListener('studio:render', () => { const y = scrollY; render(); scrollTo(0, y); });
  $('#mode').addEventListener('click', e => { const m = e.target.closest('[data-mode]')?.dataset.mode; if (!m) return; store.s.mode = m; store.save(); const to = m === 'teacher' ? 'teacher' : 'progress'; location.hash === '#' + to ? render() : location.hash = to; });
  $('#zh').addEventListener('click', () => { store.s.zh = !store.s.zh; store.save(); chrome(location.hash.slice(1)); });
  const dlg = $('#reset'); $('#resetBtn').addEventListener('click', () => dlg.showModal());
  dlg.addEventListener('close', () => { if (dlg.returnValue !== 'yes') return; dlg.returnValue = ''; store.reset(); location.hash === '#home' || !location.hash ? render() : location.hash = 'home'; say('Demo data cleared.'); });
  render();
}
start();
