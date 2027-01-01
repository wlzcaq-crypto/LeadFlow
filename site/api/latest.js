// Последний выпуск LeadFlow: номер, дата, размеры файлов и список изменений. Ответ хранится на Vercel 10 минут,
// чтобы не упираться в лимит запросов GitHub. Сами файлы качаются по адресам /download/… (vercel.json).
const FILES = {
  windows: 'LeadFlow-Setup.exe',
  mac: 'LeadFlow-mac-arm64.dmg',
  'mac-intel': 'LeadFlow-mac-x64.dmg',
  linux: 'LeadFlow-linux-x86_64.AppImage',
  'linux-deb': 'LeadFlow-linux-amd64.deb',
};

/** Описание выпуска: разделы «#### Заголовок» и пункты «- …». Всё после черты не нужно. */
export function parseNotes(body) {
  const out = [];
  for (const line of String(body || '').split(/^---\s*$/m)[0].split(/\r?\n/)) {
    const h = line.match(/^####\s+(.+)/), li = line.match(/^-\s+(.+)/);
    if (h) out.push({ title: h[1].trim(), items: [] });
    else if (li) (out.at(-1) || out[out.push({ title: '', items: [] }) - 1]).items.push(li[1].replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim());
  }
  return out.filter((x) => x.items.length);
}

export function summary(r) {
  const size = (name) => r.assets?.find((a) => a.name === name)?.size || 0;
  return {
    version: String(r.tag_name || '').replace(/^v/, ''),
    date: r.published_at,
    sizes: Object.fromEntries(Object.entries(FILES).map(([k, n]) => [k, size(n)])),
    notes: parseNotes(r.body),
  };
}

export default async function handler(req, res) {
  try {
    const r = await fetch('https://api.github.com/repos/wlzcaq-crypto/LeadFlow/releases/latest', {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'leadflow-site' },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error('GitHub: ' + r.status);
    const data = summary(await r.json());
    res.setHeader('cache-control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400');
    res.status(200).json(data);
  } catch (e) {
    // страница работает и без этих сведений, кнопки скачивания от них не зависят
    res.setHeader('cache-control', 'public, max-age=0, s-maxage=30');
    res.status(502).json({ error: e.message });
  }
}
