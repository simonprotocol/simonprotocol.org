// Renders the SIMON design paper (paper/simon.md in agnt-ai/simon-protocol) to paper/index.html.
// Usage: node scripts/build-paper.mjs <path-to-simon.md>
import { readFileSync, writeFileSync } from 'node:fs'
import { Marked } from 'marked'

const src = readFileSync(process.argv[2], 'utf8')
const lines = src.split('\n')
const title = lines[0].replace(/^# /, '')
const byline = lines[2]
const draftNote = lines[4]
const body = lines.slice(lines.findIndex((l) => l.startsWith('## Abstract'))).join('\n')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slug = (t) => t.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const toc = []
const marked = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens)
      const id = slug(text)
      if (depth === 2) toc.push({ id, text })
      return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-label="Link to this section">#</a>${text}</h${depth}>\n`
    },
    table({ header, rows }) {
      const cell = (c, tag) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`
      const head = `<tr>${header.map((c) => cell(c, 'th')).join('')}</tr>`
      const bodyRows = rows.map((r) => `<tr>${r.map((c) => cell(c, 'td')).join('')}</tr>`).join('')
      return `<div class="tablewrap"><table><thead>${head}</thead><tbody>${bodyRows}</tbody></table></div>\n`
    },
  },
})

let html = marked.parse(body)

// Number the references list and link in-text citations like [3], [3, 4], [30–31] to it.
const refAt = html.indexOf('<h2 id="references">')
let head = html.slice(0, refAt)
let tail = html.slice(refAt)
let n = 0
tail = tail.replace(/<li>/g, () => `<li id="ref-${++n}">`)
const link = (s) =>
  s.replace(/\[(\d+(?:\s*[,–-]\s*\d+)*)\]/g, (m, inner) => {
    const parts = inner.split(/(\s*[,–-]\s*)/)
    return '[' + parts.map((p, i) => (i % 2 === 0 ? `<a class="cite" href="#ref-${p}">${p}</a>` : p)).join('') + ']'
  })
function linkCitations(h) {
  let out = '', skip = 0
  for (const m of h.matchAll(/(<[^>]+>)|([^<]+)/g)) {
    const [tok, tag, text] = m
    if (tag) {
      if (/^<(code|pre|a|h[1-6])[\s>]/.test(tag)) skip++
      else if (/^<\/(code|pre|a|h[1-6])>/.test(tag)) skip--
      out += tag
    } else out += skip > 0 ? text : link(text)
  }
  return out
}
head = linkCitations(head)
html = head + tail

const tocHtml = toc.filter((t) => !['references', 'dedication'].includes(t.id))
  .concat(toc.filter((t) => ['dedication', 'references'].includes(t.id)))
  .map((t) => `<li><a href="#${t.id}">${t.text}</a></li>`).join('\n')

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | The SIMON design paper</title>
<meta name="description" content="The SIMON design paper: the problem, the design, principals, the threat model and security properties, related work, limitations and status.">
<link rel="canonical" href="https://simonprotocol.org/paper/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="The SIMON design paper (draft): the problem, the design, the threat model and what has not been shown.">
<meta property="og:url" content="https://simonprotocol.org/paper/">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<div class="wrap">
<header class="top">
  <a class="mark" href="/" aria-label="SIMON home">SIMON</a>
  <nav aria-label="Primary">
    <a href="/#how">How it works</a>
    <a href="/#start">Get started</a>
    <a href="/paper/" aria-current="page">Paper</a>
    <a href="https://github.com/agnt-ai/simon-protocol">GitHub</a>
  </nav>
</header>
<main class="paper">
  <p class="eyebrow">Design paper</p>
  <h1>${esc(title)}</h1>
  <p class="byline">${marked.parseInline(byline)}</p>
  <p class="draftnote">${linkCitations(marked.parseInline(draftNote))} This page is rendered from <a href="https://github.com/agnt-ai/simon-protocol/blob/main/paper/simon.md">paper/simon.md</a>, where the source and its history live.</p>
  <nav class="toc" aria-label="Contents"><b>Contents</b><ol>
${tocHtml}
  </ol></nav>
  <article>
${html}
  </article>
</main>
<footer>
  <p>Apache License 2.0. <a href="https://github.com/agnt-ai/simon-protocol">github.com/agnt-ai/simon-protocol</a> &middot; <a href="/">simonprotocol.org</a></p>
</footer>
</div>
</body>
</html>
`
writeFileSync(new URL('../paper/index.html', import.meta.url), page)
console.log(`paper/index.html written: ${toc.length} sections, ${n} references`)
