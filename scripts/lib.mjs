// Shared constants and helpers for the simonprotocol.org build.
import { Marked } from 'marked'

export const SITE = 'https://simonprotocol.org'
// One place to change when the protocol repository moves to the simonprotocol org.
export const REPO = 'https://github.com/agnt-ai/simon-protocol'
export const RAW = 'https://raw.githubusercontent.com/agnt-ai/simon-protocol/main'
export const blob = (p) => `${REPO}/blob/main/${p}`
export const raw = (p) => `${RAW}/${p}`
export const OA_NETWORK = 'https://openassistant.us/network'
export const OA_HOME = 'https://openassistant.us'
export const OA_SIMON = 'https://openassistant.us/simon'

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const md = new Marked({ gfm: true })
export const inline = (s) => md.parseInline(s)

// The mark: n open arrows leaving an empty center, turned by `off` degrees.
// Chosen 2026-12-07: 6 arrows, rotated 30, center gap 13.
export function mark({ n = 6, off = 30, r0 = 13, r1 = 53, sw = 3.4, wing = 14, half = 32, stroke = 'currentColor', cls = 'logo', viewBox = '0 0 120 120', bg = null, title = null } = {}) {
  const f = (v) => v.toFixed(1)
  const pt = (r, deg) => [60 + r * Math.cos((deg * Math.PI) / 180), 60 + r * Math.sin((deg * Math.PI) / 180)]
  const paths = []
  for (let k = 0; k < n; k++) {
    const d = -90 + off + (k * 360) / n
    const t = pt(r0, d)
    const tip = pt(r1, d)
    const a = [tip[0] + wing * Math.cos(((d + 180 + half) * Math.PI) / 180), tip[1] + wing * Math.sin(((d + 180 + half) * Math.PI) / 180)]
    const b = [tip[0] + wing * Math.cos(((d + 180 - half) * Math.PI) / 180), tip[1] + wing * Math.sin(((d + 180 - half) * Math.PI) / 180)]
    paths.push(`<path d="M${f(t[0])},${f(t[1])} L${f(tip[0])},${f(tip[1])} M${f(a[0])},${f(a[1])} L${f(tip[0])},${f(tip[1])} L${f(b[0])},${f(b[1])}"/>`)
  }
  const label = title ? `role="img" aria-label="${esc(title)}"` : 'aria-hidden="true"'
  return `<svg class="${cls}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" ${label} fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="10">${bg || ''}${paths.join('')}</svg>`
}

// Adds a Copy button to every code block. Progressive enhancement: the page reads the same without it.
const COPY_JS = `(function(){
  var blocks=document.querySelectorAll('pre');
  blocks.forEach(function(pre){
    var wrap=document.createElement('div');wrap.className='codewrap';
    pre.parentNode.insertBefore(wrap,pre);wrap.appendChild(pre);
    var b=document.createElement('button');b.type='button';b.className='copy';b.textContent='Copy';
    b.setAttribute('aria-label','Copy code to clipboard');
    b.addEventListener('click',function(){
      var c=pre.cloneNode(true);c.querySelectorAll('.p').forEach(function(n){n.remove()});
      var t=c.textContent.replace(/\\n$/,'');
      function done(){b.textContent='Copied';b.classList.add('ok');setTimeout(function(){b.textContent='Copy';b.classList.remove('ok')},1600)}
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,fallback)}else{fallback()}
      function fallback(){var a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(e){}a.remove()}
    });
    wrap.appendChild(b);
  });
})();`

export const NAV = [
  ['How It Works', '/#how-it-works'],
  ['Get Started', '/#get-started'],
  ['OpenAssistant Network', '/#network'],
  ['Paper', '/paper/'],
  ['GitHub', REPO],
]

export function layout({ path, title, description, ogType = 'website', body, mdPath, jsonld, current }) {
  const url = SITE + path
  const nav = NAV.map(([label, href]) => `<a href="${href}"${current === label ? ' aria-current="page"' : ''}>${label}</a>`).join('\n    ')
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#000000">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="text/markdown" href="${mdPath}">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="SIMON">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary">
<link rel="stylesheet" href="/style.css">${jsonld ? `\n<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head>
<body>
<div class="wrap">
<header class="top">
  <a class="mark" href="/" aria-label="SIMON home">${mark({ title: null })}</a>
  <nav aria-label="Primary">
    ${nav}
  </nav>
</header>
${body}
</div>
<script>${COPY_JS}</script>
</body>
</html>
`
  // External links open in a new tab.
  return html.replace(/<a ([^>]*?)href="(https?:\/\/[^"]+)"([^>]*)>/g, (m, pre, url, post) =>
    url.startsWith(SITE) || /target=/.test(m) ? m : `<a ${pre}href="${url}"${post} target="_blank" rel="noopener noreferrer">`,
  )
}

export function footer() {
  return `<footer>
  <p>Apache License 2.0, for the code and the documents. Source: <a href="${REPO}">${REPO.replace('https://', '')}</a>. Report a vulnerability: <a href="${blob('SECURITY.md')}">SECURITY.md</a>.</p>
</footer>`
}
