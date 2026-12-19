import { type Photo } from './albumFiles.ts'
import pack from '../../backend/app/data/hutao_lines_2.json' with { type: 'json' }

const en = pack.en.albumUI
const zh = pack.zh.albumUI
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// An inert, self-contained document. Embed no user identifiers or server URLs.
const cover = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(en.offlineTitle)} · ${escape(zh.offlineTitle)}</title>
<style>
body{margin:0;padding:4vw;background:#fff6e9;color:#603a34;font:17px/1.6 Georgia,serif;text-align:center}
header{color:#883c4d;margin-bottom:2em}h1{margin:0;font-size:clamp(1.5rem,4vw,2.5rem)}
main{margin:auto;max-width:70rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(23rem,100%),1fr));gap:2em}
figure{margin:0;padding:.8rem;border:1px solid #eed6b8;border-radius:1rem;background:#fffdf7;box-shadow:0 6px 1em #854d2914;break-inside:avoid}
img{display:block;max-width:100%;height:auto;margin:auto;border-radius:.5rem}time{display:block;color:#974558;font-size:.85em;margin:.75em 0}
</style></head><body>
<header><h1 lang="zh-CN">${escape(zh.offlineTitle)}</h1>${escape(en.offlineTitle)}</header><main>`

function leaf(photo: Photo, src: string | null) {
  const when = new Date(photo.date + 'T00:00:00Z')
  const date = (locale: string) => when.toLocaleDateString(locale, { dateStyle: 'long', timeZone: 'UTC' })
  const english = escape(en.moods[photo.line_id])
  const chinese = escape(zh.moods[photo.line_id])
  const image = src?.startsWith('data:image/webp;base64,')
    ? `<img loading="lazy" src="${escape(src)}" alt="${english}">`
    : `<p lang="zh-CN">${escape(zh.local)}</p><p>${escape(en.local)}</p>`
  return `<figure>${image}<figcaption><time datetime="${escape(photo.date)}"><span lang="zh-CN">${date('zh-CN')}</span> · ${date('en-US')}</time>
    <span lang="zh-CN">${chinese}</span><br>${english}</figcaption></figure>`
}

export async function offlineAlbum(photos: Photo[], read: (photo: Photo) => Promise<string | null>) {
  // Keep one encoded picture at a time in JavaScript memory.
  const pages: BlobPart[] = [cover]
  for (const photo of photos) pages.push(new Blob([leaf(photo, await read(photo))]))
  pages.push('</main></body></html>')
  return new Blob(pages, { type: 'text/html;charset=utf-8' })
}
