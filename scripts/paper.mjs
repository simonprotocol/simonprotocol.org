// Renders the SIMON design paper (paper/simon.md in the protocol repository) to an HTML fragment.
import { Marked } from 'marked'
import { esc } from './lib.mjs'

const slug = (t) => t.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function renderPaper(src) {
  const lines = src.split('\n')
  const title = lines[0].replace(/^# /, '')
  const byline = lines[2]
  const draftNote = lines[4]
  const body = lines.slice(lines.findIndex((l) => l.startsWith('## Abstract'))).join('\n')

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
        const rowsHtml = rows.map((r) => `<tr>${r.map((c) => cell(c, 'td')).join('')}</tr>`).join('')
        return `<div class="tablewrap"><table><thead>${head}</thead><tbody>${rowsHtml}</tbody></table></div>\n`
      },
    },
  })

  const link = (s) =>
    s.replace(/\[(\d+(?:\s*[,–-]\s*\d+)*)\]/g, (m, inner) => {
      const parts = inner.split(/(\s*[,–-]\s*)/)
      return '[' + parts.map((p, i) => (i % 2 === 0 ? `<a class="cite" href="#ref-${p}">${p}</a>` : p)).join('') + ']'
    })
  function linkCitations(h) {
    let out = ''
    let skip = 0
    for (const m of h.matchAll(/(<[^>]+>)|([^<]+)/g)) {
      const [, tag, text] = m
      if (tag) {
        if (/^<(code|pre|a|h[1-6])[\s>]/.test(tag)) skip++
        else if (/^<\/(code|pre|a|h[1-6])>/.test(tag)) skip--
        out += tag
      } else out += skip > 0 ? text : link(text)
    }
    return out
  }

  let html = marked.parse(body)
  const refAt = html.indexOf('<h2 id="references">')
  let head = linkCitations(html.slice(0, refAt))
  let tail = html.slice(refAt)
  let n = 0
  tail = tail.replace(/<li>/g, () => `<li id="ref-${++n}">`)
  html = head + tail

  const tocHtml = toc.map((t) => `<li><a href="#${t.id}">${t.text}</a></li>`).join('\n')
  return {
    title,
    refs: n,
    sections: toc.length,
    byline: marked.parseInline(byline),
    draftNote: linkCitations(marked.parseInline(draftNote)),
    tocHtml,
    html,
    esc,
  }
}
