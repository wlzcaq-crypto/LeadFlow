// Собирает страницы условий из ../public/*.md, чтобы на сайте был тот же текст, что и в каталоге.
import fs from 'node:fs';
const here = new URL('.', import.meta.url);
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
  const md = fs.readFileSync(new URL(`../public/${name}.md`, here), 'utf8');
  const title = md.match(/^#\s+(.+)/m)[1];
  fs.writeFileSync(new URL(`public/${name}.html`, here), `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/site.css"></head>
<body class="doc"><header class="top"><a class="logo" href="/"><img src="/icon.svg" width="32" height="32" alt="">LeadFlow</a></header>
<main>
${mdToHtml(md)}</main></body></html>
`);
}
