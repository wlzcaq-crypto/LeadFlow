// Живое окно программы на сайте. Разметка снята с настоящей LeadFlow на выдуманных заведениях,
// здесь только переключение экранов и показ: «найти», «сделать сайт», «написать», «сделка».
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = innerWidth < 700;
const HERO = 'pizza01', NAME = 'Толстый Борт';
let D, L, stage = 'new', open = null, name = NAME, run = 0, view = 'crm';
const json = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
const ready = json('/app/data.json').then((d) => { D = d; });
let leads; const all = () => (leads ||= json('/app/leads.json').then((d) => { L = d; }));
const html = (e, h) => { e.innerHTML = h; };
const node = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };

function toast(text) {
  const box = $('#toasts'), e = node('<div class="toast" role="status"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span></span></div>');
  e.lastElementChild.textContent = text;
  while (box.children.length > 1) box.firstChild.remove();
  box.append(e);
  setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 240); }, 2600);
}
const only = () => toast('Это работает в самой программе');

/* ── экраны ── */
const main = () => $('#main-view');
function put(h) { const m = main(), n = node(h); m.replaceWith(n); return n; }
function nav(r) { $$('.nav-i').forEach((a) => a.classList.toggle('on', a.dataset.r === r)); }
let board; // доска живёт отдельно: карточки на ней можно двигать
function show(r) {
  close(); unbuild();
  if (view === 'crm' && r !== 'crm') board = main();
  if (r === 'search') put(D.form); else if (r === 'crm') { if (board) main().replaceWith(board); } else if (D.main[r]) put(D.main[r]);
  view = r; nav(r); main().classList.add('view-in'); $('#main-view .scroll')?.scrollTo(0, 0);
}
const crm = () => (view === 'crm' ? main() : board);
function count() { $$('.col', crm()).forEach((c) => { const n = $$('.mini', c).length, s = c.dataset.status; $('.n', c).textContent = n; const f = $(`#funnel [data-s=${s}] .n`); if (f) f.textContent = n; }); }
function move(id, status, card) {
  const root = crm(), old = $(`.mini[data-id="${id}"]`, root), box = $(`.col[data-status=${status}] .col-b`, root);
  if (!old || !box) return;
  const a = old.isConnected && old.getBoundingClientRect(), e = card ? node(card) : old;
  if (card) old.remove();
  box.prepend(e); box.scrollTop = 0; count();
  if (a && !calm) { const b = e.getBoundingClientRect(); e.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(1.04)`, zIndex: 9 }, { transform: 'none', zIndex: 9 }], { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)' }); }
}

/* ── карточка заведения ── */
const lead = () => (open === HERO ? (stage === 'new' ? D.pizza : stage === 'deal' ? D.deal : D.demo) : L[open]);
const as = (h) => (open === HERO && name !== NAME ? h.replaceAll(NAME, name) : h);
function card(id, tab = 'overview', who = NAME) {
  open = id; name = who; const c = lead(); if (!c) { open = null; return only(); }
  html($('#drawer-root'), `<div class="scrim"></div><aside class="drawer" id="drawer" role="dialog" aria-label="Карточка заведения">${as(c.head + c.tabs + c[tab] + c.foot)}</aside>`);
  mark(tab); $('#drawer').offsetWidth; $('.scrim').classList.add('on'); $('#drawer').classList.add('on');
}
const mark = (t) => $$('#drawer .dr-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.v === t));
function body(h) { const b = node(as(h)); $('#drawer .dr-b').replaceWith(b); b.classList.add('tab-in'); return b; }
function tab(t) { body(t === 'deal' && open === HERO && stage === 'deal' ? D.deal.d0 : lead()[t]); mark(t); }
function close() { open = null; const d = $('#drawer'); if (!d) return; d.classList.remove('on'); $('.scrim').classList.remove('on'); const r = [...$('#drawer-root').children]; setTimeout(() => r.forEach((e) => e.remove()), 300); }

/* ── сборка сайта ── */
function build() {
  const b = $('#builder-root'); html(b, D.builder);
  const f = $('#b-frame'), w = $('#b-fw'); $('#b-open')?.setAttribute('hidden', '');
  const addr = $('#b-addr'); if (addr) addr.textContent = 'tolstyj-bort.vercel.app';
  f.style.opacity = 0; f.style.transition = 'opacity .5s'; f.onload = () => { f.style.opacity = 1; tame(f); }; f.src = '/demos/pizza/';
  w.style.transition = calm ? '' : 'width .5s cubic-bezier(.22,1,.36,1),height .5s cubic-bezier(.22,1,.36,1),transform .5s cubic-bezier(.22,1,.36,1)';
  device(small ? 'mobile' : 'desktop');
}
function device(v) {
  $$('[data-act=dev]').forEach((x) => x.classList.toggle('on', x.dataset.v === v));
  const s = $('#b-stage'), w = $('#b-fw'); if (!s) return; const W = v === 'mobile' ? 390 : 1280, H = v === 'mobile' ? 844 : Math.max(700, Math.round(1280 * (s.clientHeight - 32) / Math.max(1, s.clientWidth - 32))), k = Math.min((s.clientWidth - 32) / W, (s.clientHeight - 32) / H, 1);
  Object.assign(w.style, { width: W + 'px', height: H + 'px', transform: `scale(${k})` }); w.dataset.v = v;
}
const unbuild = () => html($('#builder-root'), '');
addEventListener('resize', () => { const w = $('#b-fw'); if (w) device(w.dataset.v); });
/* колесо мыши листает страницу сайта, пока внутрь не нажали */
function tame(f) { try { const h = f.contentDocument.documentElement; if (top === self) return; h.style.overflow = live ? '' : 'hidden'; f.contentWindow.addEventListener('pointerdown', () => { stop(); wake(true); }, true); } catch { /* демо не открылось */ } }

/* ── поиск ── */
async function find() {
  const my = run; put(D.run); nav('search'); view = 'search';
  await wait(1300); if (my !== run || view !== 'search') return;
  put(D.res); const c = $$('#main-view article.lead'); if (!calm) c.forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: i * 170, fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)' }));
}

/* ── нажатия: одинаково работают от человека и от показа ── */
function act(e) {
  const t = e.target.closest('a,button,[data-act],.scrim,summary,select,input,label,textarea'); if (!t) return;
  if (t.matches('select,input,textarea,summary')) return;
  if (t.closest('a')) e.preventDefault();
  if (!D) return;
  const a = t.dataset.act, txt = t.textContent.trim(), id = t.dataset.id || t.closest('[data-id]')?.dataset.id;
  if (t.matches('.nav-i')) return show(t.dataset.r);
  if (t.matches('.fun')) { show('crm'); const c = $(`.col[data-status=${t.dataset.s}]`); c?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); return; }
  if (t.matches('.scrim') || a === 'close') return close();
  if (a === 'tab') return tab(t.dataset.v);
  if (a === 'variant' && open === HERO && D.demo.vars[t.dataset.v]) return body(D.demo.vars[t.dataset.v]);
  if (/^Сделать демо/.test(txt)) { const who = t.closest('article')?.querySelector('.lead-name')?.textContent; if (who) { open = HERO; name = who; } return open === HERO && name === NAME ? build() : toast('Здесь пример собран для «Толстого Борта», в программе для любого заведения'); }
  if (a === 'btab') { $$('[data-act=btab]').forEach((x) => x.classList.toggle('on', x === t)); return html($('#b-pane'), D.pane[t.dataset.v]); }
  if (a === 'dev') return device(t.dataset.v);
  if (a === 'replay') { $('#b-frame').contentWindow.location.reload(); return; }
  if (a === 'back') { unbuild(); return; }
  if (a === 'save' && $('.builder')) { made(); unbuild(); card(HERO, 'msg'); return toast('Демо-сайт готов'); }
  if (/^Открыть демо/.test(txt)) return open === HERO ? build() : only();
  if (a === 'copy-msg') return toast('Сообщение скопировано');
  if (a === 'touch' && open === HERO) { close(); show('crm'); sent(); return toast('Отмечено: отправлено'); }
  if (a === 'ord-start') { const my = run; t.disabled = true; t.lastChild.textContent = 'Собираю документы…'; setTimeout(() => { if (open !== HERO || my !== run) return; body(D.deal.d1); toast('Договор, счёт и список готовы'); }, 1100); return; }
  if (a === 'p-run') return find();
  if (a === 'open' || a === 'open-detail') {
    if (t.closest('article.lead')) return card(HERO, 'overview', t.closest('article').querySelector('.lead-name').textContent.trim());
    if (id === HERO) return card(HERO); return all().then(() => card(id));
  }
  only();
}
document.addEventListener('click', act);
document.addEventListener('change', (e) => { const t = e.target; if (t.dataset.act !== 'status' || !open) return; move(open, t.value); toast('Статус: ' + t.selectedOptions[0].textContent); });
document.addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if ($('.builder')) unbuild(); else close(); } if (e.key === 'Enter' && e.target.matches('.mini')) e.target.click(); });
const made = () => { if (stage === 'new') { stage = 'demo'; move(HERO, 'demo', D.demo.mini); } };
const sent = () => { stage = 'demo'; move(HERO, 'sent', D.demo.mini); };

/* ── карточки на доске можно перетаскивать ── */
let drag;
document.addEventListener('dragstart', (e) => { drag = e.target.closest?.('.mini'); if (drag) { e.dataTransfer.setData('text/plain', drag.dataset.id); requestAnimationFrame(() => drag?.classList.add('drag')); } });
document.addEventListener('dragover', (e) => { const c = e.target.closest?.('.col'); if (!drag || !c) return; e.preventDefault(); $$('.col.over').forEach((x) => x !== c && x.classList.remove('over')); c.classList.add('over'); });
document.addEventListener('drop', (e) => { const c = e.target.closest?.('.col'); if (!drag || !c) return; e.preventDefault(); move(drag.dataset.id, c.dataset.status); toast('Статус: ' + $('.col-h b', c).textContent); });
document.addEventListener('dragend', () => { drag?.classList.remove('drag'); drag = null; $$('.col.over').forEach((x) => x.classList.remove('over')); });

/* ── показ: курсор проходит путь сам, пока человек не вмешался ── */
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 60) : ms));
const cur = node('<div id="ghost" aria-hidden="true"><svg width="30" height="34" viewBox="0 0 30 34"><path d="M3 2v25l6.5-6 4.2 9.8 4.6-2-4.2-9.6H23z" fill="#fff" stroke="#141415" stroke-width="2" stroke-linejoin="round"/></svg></div>');
document.body.append(cur);
let cx = innerWidth * 0.6, cy = innerHeight * 0.8;
const say = (type, d = {}) => parent !== self && parent.postMessage({ lf: type, ...d }, location.origin);
async function go(sel, my, press = true) {
  let e; for (let i = 0; i < 40 && !(e = typeof sel === 'function' ? sel() : $(sel)); i++) await wait(50);
  if (my !== run || !e) throw 0;
  e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width * 0.5, 90), y = r.top + Math.min(r.height * 0.55, 60);
  const ms = calm ? 0 : Math.min(900, 320 + Math.hypot(x - cx, y - cy) * 0.7);
  cur.classList.add('on'); cur.style.transition = `transform ${ms}ms cubic-bezier(.45,.05,.2,1),opacity .2s`; cur.style.transform = `translate(${x}px,${y}px)`; cx = x; cy = y;
  await wait(ms + 90); if (my !== run) throw 0;
  if (press) { cur.classList.add('press'); await wait(130); cur.classList.remove('press'); if (my !== run) throw 0; if (e.isConnected) e.click(); }
  return e;
}
const pause = async (ms, my) => { await wait(ms); if (my !== run) throw 0; };
const btn = (t, root = '#drawer') => () => $$(root + ' button').find((b) => b.textContent.trim().startsWith(t));
const glide = async (e, y, ms, my) => { if (!e) return; if (calm) { e.scrollTop = y; return; } const a = e.scrollTop, t0 = performance.now(); for (let t = 0; t < 1;) { await new Promise(requestAnimationFrame); if (my !== run) throw 0; t = Math.min(1, (performance.now() - t0) / ms); e.scrollTop = a + (y - a) * (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2); } };
async function type(e, my) { if (calm || !e) return; const v = e.tagName === 'TEXTAREA' ? e.value : e.textContent, set = (x) => { if (e.tagName === 'TEXTAREA') e.value = x; else e.textContent = x; }; e.style.minHeight = e.offsetHeight + 'px'; for (let i = 0; i <= v.length; i += 3) { set(v.slice(0, i)); await pause(16, my).catch((x) => { set(v); throw x; }); } set(v); }
function reset(to) { close(); unbuild(); stage = 'new'; if (to !== 'new') { move(HERO, 'demo', D.demo.mini); stage = 'demo'; } else move(HERO, 'new', undefined); }
const STEP = [
  async (my) => { reset('new'); show('search'); await pause(500, my); await go('[data-act=p-run]', my); await pause(2600, my); await glide($('#main-view .lv-body .scroll'), 430, 1500, my); await pause(300, my); await glide($('#main-view .lv-body .scroll'), 0, 700, my); await go(() => $('#main-view article.lead .lead-open'), my); await pause(900, my); await glide($('#drawer .dr-b'), 330, 1300, my); await pause(900, my); },
  async (my) => { if (stage !== 'new') reset('new'); if (!$('#drawer.on')) { show('crm'); await pause(300, my); await go(`.mini[data-id=${HERO}]`, my); await pause(600, my); } await go(btn('Сделать демо'), my); await pause(3200, my); await go('[data-act=btab][data-v=design]', my); await pause(700, my); if (!small) { await go('[data-act=dev][data-v=mobile]', my); await pause(2400, my); } await go('[data-act=save]', my); await pause(500, my); },
  async (my) => { if (stage !== 'demo') reset('demo'); if (!$('#drawer.on')) { show('crm'); await pause(300, my); card(HERO, 'msg'); } cur.classList.remove('on'); await pause(300, my); const m = $('#msg-text'); m?.scrollIntoView({ block: 'center' }); await type(m, my); await pause(500, my); await go('[data-act=copy-msg]', my); await pause(900, my); await go('[data-act=touch]', my); await pause(1800, my); },
  async (my) => { reset('demo'); stage = 'deal'; move(HERO, 'replied', D.deal.mini); show('crm'); await pause(300, my); $('.col[data-status=replied]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); await go(`.mini[data-id=${HERO}]`, my); await pause(600, my); await go('#drawer [data-act=tab][data-v=deal]', my); await pause(500, my); await go('[data-act=ord-start]', my); await pause(3000, my); close(); move(HERO, 'deal'); const c = $('.col[data-status=deal]'); c?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); cur.classList.remove('on'); await pause(1600, my); },
];
async function play(i, on) {
  await ready; const my = ++run; $('.scrim')?.classList.contains('on') || close();
  try { for (let k = i; k < STEP.length; k++) { say('step', { i: k }); await STEP[k](my); if (!on) break; } cur.classList.remove('on'); say('end'); } catch (e) { if (e) throw e; }
}
function stop() { if (!cur.classList.contains('on') && !playing) return; run++; playing = false; cur.classList.remove('on'); say('stop'); }
let playing = false, live = top === self;
/* пока внутрь не нажали, колесо листает сайт, а не программу */
function wake(v) { live = v || top === self; document.documentElement.classList.toggle('asleep', !live); const f = $('#b-frame'); try { if (f) f.contentDocument.documentElement.style.overflow = live ? '' : 'hidden'; } catch { /* нет демо */ } }
wake(false);
addEventListener('pointerdown', (e) => { if (!e.isTrusted) return; stop(); wake(true); }, true);
self.lf = { play: (i, on) => { playing = true; return play(i, on).then(() => { playing = false; }); }, stop, sleep: () => wake(false), ready };
say('ready');
