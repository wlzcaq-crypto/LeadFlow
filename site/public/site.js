const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ── система посетителя ──
const ua = navigator.userAgent;
const os = /Android|iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'phone' : /Windows/.test(ua) ? 'windows' : /Mac/.test(ua) ? 'mac' : /Linux|X11/.test(ua) ? 'linux' : 'windows';
const main = $('#main-dl'), more = $('#main-more'), meta = $('#main-meta');
const LOOK = {
  windows: ['Скачать для Windows', '/download/windows', 'Mac и Linux', 'Windows 10 и 11'],
  mac: ['Скачать для Mac', '/download/mac', 'Mac на Intel, Windows, Linux', 'Для чипа Apple, M1 и новее'],
  linux: ['Скачать для Linux', '/download/linux', 'Пакет .deb, Windows, Mac', 'AppImage'],
};
if (os === 'phone') {
  // на телефон программу не поставить: отдаём ссылку, чтобы открыть её на компьютере
  $('span', main).textContent = 'Отправить ссылку себе';
  main.href = '#download';
  delete main.dataset.os;
  more.textContent = 'Все файлы';
  $('#try').textContent = 'поменяйте ему статус';
  meta.textContent = 'LeadFlow ставится на компьютер: Windows, Mac или Linux';
  main.addEventListener('click', async (e) => {
    e.preventDefault();
    const url = location.origin + '/';
    try {
      if (navigator.share) return await navigator.share({ title: 'LeadFlow', url });
      await navigator.clipboard.writeText(url);
      meta.textContent = 'Ссылка скопирована. Откройте её на компьютере';
    } catch (err) { if (err.name !== 'AbortError') meta.textContent = 'Откройте на компьютере ' + location.host; }
  });
} else {
  const [text, href, other, note] = LOOK[os];
  $('span', main).textContent = text;
  main.href = href;
  main.dataset.os = os;
  more.textContent = other;
  meta.textContent = note;
}

// ── что делать, когда файл качается ──
const dlg = $('#after');
$$('a[data-os]').forEach((a) => a.addEventListener('click', () => {
  const d = $(`.inst details[data-os="${a.dataset.os}"]`);
  $('#after-b').replaceChildren($('ol', d).cloneNode(true));
  $('#after-r').href = a.href;
  // ссылку браузер открывает сам, окно показываем следом
  setTimeout(() => dlg.open || dlg.showModal(), 300);
}));
$('#after-x').onclick = () => dlg.close();
dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());

// ── версия, размеры и список изменений из последнего выпуска ──
fetch('/api/latest').then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then((r) => {
  const mb = (n) => (n ? Math.round(n / 1048576) + ' МБ' : '');
  const date = new Date(r.date).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '');
  if (os !== 'phone') meta.textContent = [`Версия ${r.version}`, mb(r.sizes[os]), meta.textContent].filter(Boolean).join(', ');
  $('#dl-v').textContent = `Версия ${r.version} от ${date}. Кнопки всегда отдают последнюю, файл качается сразу.`;
  $$('[data-size]').forEach((x) => { x.textContent = mb(r.sizes[x.dataset.size]); });
  if (!r.notes?.length) return;
  $('#news-v').textContent = ` в ${r.version}`;
  $('#news-l').append(...r.notes.map((g, i) => {
    const d = Object.assign(document.createElement('details'), { open: i === 0 });
    const ul = document.createElement('ul');
    ul.append(...g.items.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    d.append(Object.assign(document.createElement('summary'), { textContent: g.title || 'Изменения' }), ul);
    return d;
  }));
  $('#news').hidden = false;
}).catch(() => {});

// ── примеры сайтов ──
const TIPS = {
  pizza: 'Пиццу можно собрать самому, начинка попадёт в заявку',
  flowers: 'Букет собирает сам гость, состав попадёт в заявку',
  roof: 'Крышу можно собрать под свой дом и вызвать замерщика',
  glamp: 'Домик у озера поворачивается вслед за мышью или пальцем',
  burger: 'Бургер собирается по слоям, заказ уходит в чат',
  coffee: 'Кофе можно собрать под себя и заказать к приходу',
};
const sec = $('.demos'), stage = $('#stage'), live = $('#live'), pic = $('picture', stage), small = matchMedia('(max-width:760px)');
let now = 'glamp';
if (small.matches) live.textContent = 'Открыть сайт';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, thumb = $('.thumb');
const slide = (b) => { thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = `translateX(${b.offsetLeft}px)`; b.parentNode.scrollTo({ left: b.offsetLeft - 60, behavior: calm ? 'auto' : 'smooth' }); };
new ResizeObserver(() => { const b = $('.tabs [aria-pressed=true]'); thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = `translateX(${b.offsetLeft}px)`; }).observe($('.tabs'));
const stop = () => { $('iframe', stage)?.remove(); };
// на компьютере сайт в разделе сразу живой: снимок виден, только пока он грузится. На телефоне открывается отдельной страницей, так его удобнее листать
let near = false;
function wake() {
  if (!near || small.matches || $('iframe', stage)) return;
  const f = Object.assign(document.createElement('iframe'), { src: `/demos/${now}/`, title: 'Демо-сайт вживую' });
  f.addEventListener('load', () => { f.classList.add('on'); hush(f); });
  stage.append(f);
}
// колесо листает страницу, пока внутрь встроенного сайта не нажали
function hush(f) {
  try {
    const h = f.contentDocument.documentElement;
    h.style.overflow = 'hidden';
    f.contentWindow.addEventListener('pointerdown', () => { h.style.overflow = ''; }, true);
    f.onpointerleave = () => { h.style.overflow = 'hidden'; };
  } catch { /* не открылось */ }
}
new IntersectionObserver((e) => { near = e[e.length - 1].isIntersecting; if (near) wake(); else stop(); }, { rootMargin: '300px 0px' }).observe(stage);
$$('.tabs button').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.k === now) return;
  now = b.dataset.k;
  stop();
  $$('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  // новый снимок раскрывается поверх старого
  const old = $('img', pic).currentSrc, src = `/img/${now}${small.matches ? '-m' : ''}.webp`, pre = new Image(), k = now;
  pre.src = src;
  pre.decode().catch(() => {}).then(() => {
    if (k !== now) return;
    stage.style.backgroundImage = `url("${old}")`;
    $('source', pic).srcset = `/img/${k}-m.webp`;
    Object.assign($('img', pic), { src: `/img/${k}.webp`, alt: 'Демо-сайт: ' + b.textContent.toLowerCase() });
    if (!calm) $('img', pic).animate([{ clipPath: 'inset(0 0 100% 0)', transform: 'scale(1.06)' }, { clipPath: 'inset(0)', transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)' });
    setTimeout(() => k === now && wake(), calm ? 0 : 720);
  });
  slide(b);
  sec.style.setProperty('--bg', b.dataset.bg);
  sec.classList.toggle('dark', 'dark' in b.dataset);
  live.href = `/demos/${now}/`;
  $('#tip').textContent = TIPS[now];
}));
pic.addEventListener('click', () => live.click());

// ── улица: карточка рассказывает, что сейчас делает программа ──
const NAMES = { pizza: 'Пиццерия', coffee: 'Кофейня', flowers: 'Цветочный', glamp: 'Глэмпинг', roof: 'Кровельщики', burger: 'Бургерная' };
$('.street').addEventListener('street', ({ detail: { k, phase } }) => {
  $('#f-n').textContent = NAMES[k];
  $('#f-s').textContent = ['Сайта нет', 'Собираем сайт', 'Сайт готов'][phase];
  $('.find .bars').style.setProperty('--n', [2, 6, 10][phase]);
  $('#f-a').href = `/demos/${k}/`;
});

// ── разделы проявляются один раз ──
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.rv').forEach((e) => io.observe(e));

// ── живое окно программы: сначала показывает путь само, после первого нажатия им управляет человек ──
const app = $('#app'), path = $$('#path button'), TIME = [10, 11, 7, 9];
let begun = false;
const step = (i) => path.forEach((b, k) => { b.classList.toggle('done', k < i); b.classList.toggle('now', k === i); b.style.setProperty('--t', TIME[k] + 's'); });
const play = (i, on) => app.contentWindow?.lf?.play(i, on);
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { app.src = app.dataset.src; o.disconnect(); } }, { rootMargin: '900px 0px' }).observe(app);
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== app.contentWindow) return;
  const { lf, i } = e.data || {};
  if (lf === 'step') step(i);
  else if (lf === 'end') step(path.length);
  else if (lf === 'stop') step(-1);
  else if (lf === 'ready') new IntersectionObserver((x, o) => { if (x[0].isIntersecting && !begun) { o.disconnect(); begun = true; if (!calm) play(0, true); } }, { threshold: 0.55 }).observe(app);
});
path.forEach((b, i) => b.addEventListener('click', () => { begun = true; play(i, false); if (small.matches) $('#win').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); }));
$('#win').addEventListener('pointerleave', () => app.contentWindow?.lf?.sleep());

// Стена сайтов: на компьютере ряды плывут сами, пока видны. Копия ряда нужна, чтобы не было стыка.
if (!calm && matchMedia('(hover:hover) and (min-width:761px)').matches) {
  $$('.row').forEach((r) => {
    const c = r.firstElementChild.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    $$('a', c).forEach((a) => { a.tabIndex = -1; });
    r.append(c); r.classList.add('go');
  });
  new IntersectionObserver((e) => $('#wall').classList.toggle('near', e[e.length - 1].isIntersecting)).observe($('#wall'));
}
