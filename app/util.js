// Small helpers shared by every view.
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** English label followed by a concise Chinese one. The 中文 switch hides every .zh element. */
export const bi = (en, zh) => `${en}${zh ? ` <span class="zh" lang="zh-CN">${zh}</span>` : ''}`;
/** Show a workbook value, or say plainly that the cell is empty. Never fill it in. */
export const field = v => v == null || v === '' ? `<span class="missing">${bi('Content to be added', '内容待补充')}</span>` : esc(v);
export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
export const uid = p => p + Math.random().toString(36).slice(2, 8);
export const list = v => v ? String(v).split('、').map(s => s.trim()).filter(Boolean) : [];
export const fmtDate = iso => new Date(iso).toLocaleString('en-GB', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
export const words = t => (String(t).match(/[A-Za-z0-9’'-]+/g) || []).length;
/** One delegated click handler per view: <button data-do="name" data-arg="…"> */
export function actions(el, map) {
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (b && el.contains(b) && map[b.dataset.do]) map[b.dataset.do](b.dataset.arg, b, e);
  });
}
export function say(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('on'), 2600);
}
