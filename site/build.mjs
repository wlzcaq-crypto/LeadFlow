// Сборка сайта на Vercel. Страницы условий делаем из public/*.md каталога, чтобы текст был один.
// Чтобы выложить сайт, Vercel хватает четырёх файлов: vercel.json, package.json, build.mjs и api/latest.js.
// Остальное (картинки, страницы, условия) сборка сама берёт из этого открытого каталога. Так его выкладывает кнопка в LeadFlow.
// Файл ref рядом: из какого коммита брать, без него main.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const here = new URL('.', import.meta.url);
let root = new URL('../', here);
if (!fs.existsSync(new URL('public/index.html', here))) {
  const ref = fs.existsSync(new URL('ref', here)) ? fs.readFileSync(new URL('ref', here), 'utf8').trim() : 'main';
  if (!/^[\w./-]+$/.test(ref)) throw new Error('Непонятный ref');
  const r = await fetch('https://codeload.github.com/wlzcaq-crypto/LeadFlow/tar.gz/' + ref);
  if (!r.ok) throw new Error('GitHub не отдал каталог: ' + r.status);
  root = new URL('.src/', here);
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(new URL('src.tgz', root), Buffer.from(await r.arrayBuffer()));
  execFileSync('tar', ['-xzf', 'src.tgz', '--strip-components=1'], { cwd: root });
  fs.cpSync(new URL('site/public/', root), new URL('public/', here), { recursive: true });
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/https?:\/\/[^\s<)]+[^\s<).,;:]/g, (u) => `<a href="${u}">${u}</a>`);

export function mdToHtml(md) {
  let out = '', list = false;
  for (const line of md.split(/\r?\n/)) {
    const li = line.match(/^-\s+(.+)/), h = line.match(/^(#{1,3})\s+(.+)/);
    if (!li && list) { out += '</ul>\n'; list = false; }
    if (li) { if (!list) { out += '<ul>\n'; list = true; } out += `<li>${inline(li[1])}</li>\n`; }
    else if (h) out += `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>\n`;
    else if (line.trim()) out += `<p>${inline(line)}</p>\n`;
  }
  return out + (list ? '</ul>\n' : '');
}

for (const name of ['terms', 'privacy']) {
  const md = fs.readFileSync(new URL(`public/${name}.md`, root), 'utf8');
  const title = md.match(/^#\s+(.+)/m)[1];
  fs.writeFileSync(new URL(`public/${name}.html`, here), `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/site.css"></head>
<body class="doc"><header class="top glass"><a class="logo" href="/"><img src="/icon.svg" width="32" height="32" alt="">LeadFlow</a></header>
<main>
${mdToHtml(md)}</main></body></html>
`);
}
