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
  main.textContent = 'Отправить ссылку себе';
  main.href = '#download';
  delete main.dataset.os;
  more.textContent = 'Все файлы';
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
  Object.assign(main, { textContent: text, href });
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
  const date = new Date(r.date).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' });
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
const stop = () => { $('iframe', stage)?.remove(); live.textContent = 'Открыть сайт вживую'; live.hidden = false; };
$$('.tabs button').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.k === now) return;
  now = b.dataset.k;
  stop();
  $$('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  $('source', pic).srcset = `/img/${now}-m.webp`;
  Object.assign($('img', pic), { src: `/img/${now}.webp`, alt: 'Демо-сайт: ' + b.textContent.toLowerCase() });
  sec.style.setProperty('--bg', b.dataset.bg);
  sec.classList.toggle('dark', 'dark' in b.dataset);
  live.href = `/demos/${now}/`;
  $('#tip').textContent = TIPS[now];
}));
// на компьютере сайт оживает прямо здесь, на телефоне открывается отдельной страницей: так его удобнее листать
live.addEventListener('click', (e) => {
  if (small.matches || $('iframe', stage) || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  const f = Object.assign(document.createElement('iframe'), { src: live.href, title: 'Демо-сайт вживую' });
  f.addEventListener('load', () => f.classList.add('on'));
  stage.append(f);
  live.textContent = 'Открыть на весь экран';
});
pic.addEventListener('click', () => live.click());
