// Shared constants and helpers for the simonprotocol.org build.
import { Marked } from 'marked'

export const SITE = 'https://simonprotocol.org'
// The protocol repository (moved from agnt-ai to the simonprotocol org on 2026-12-07). One place to change.
export const REPO = 'https://github.com/simonprotocol/simon-protocol'
export const RAW = 'https://raw.githubusercontent.com/simonprotocol/simon-protocol/main'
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

// Adds a Copy button to code blocks marked data-copy (only ones that run as written). Progressive enhancement: the page reads the same without it.
const MENU_JS = `(function(){
  var b=document.querySelector('.menu'),n=document.getElementById('site-nav');
  if(!b||!n)return;
  function set(o){n.classList.toggle('open',o);b.classList.toggle('open',o);b.setAttribute('aria-expanded',o?'true':'false')}
  b.addEventListener('click',function(){set(!n.classList.contains('open'))});
  n.addEventListener('click',function(e){if(e.target.closest('a'))set(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')set(false)});
})();`

// The logo turns clockwise as the page scrolls. A tap on the home page spins it back, fast, while the page scrolls to the top: it unwinds what it has turned and keeps going the same distance, so a deeper scroll spins it more. The six arrows repeat every 60 degrees, so ending on a multiple of 60 matches the resting mark.
const LOGO_JS = `(function(){
  var a=document.querySelector('.mark'),g=a&&a.querySelector('svg');
  if(!g)return;
  var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var busy=false,tick=false,K=0.08;
  function set(d){g.style.transform='rotate('+d+'deg)'}
  function follow(){tick=false;if(!busy)set(window.pageYOffset*K)}
  if(!calm){
    window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(follow)}},{passive:true});
    follow();
  }
  a.addEventListener('click',function(e){
    if(location.pathname!=='/'||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(calm){window.scrollTo(0,0);return}
    if(busy)return;
    busy=true;
    var y0=window.pageYOffset,from=y0*K,to=-60*Math.round(from/60),t0=null,ms=400+Math.min(y0,4000)*.15;
    if(y0<2){busy=false;return}
    function step(t){
      if(t0===null)t0=t;
      var p=Math.min(1,(t-t0)/ms),q=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
      set(from+(to-from)*q);window.scrollTo({top:y0*(1-q),behavior:'instant'});
      if(p<1){requestAnimationFrame(step)}else{busy=false;set(0);follow()}
    }
    requestAnimationFrame(step);
  });
})();`

const COPY_JS = `(function(){
  var blocks=document.querySelectorAll('pre[data-copy]');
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

export const OG_ALT = 'SIMON: Simple Interoperable Messages Over Network. An open protocol for messages between AI agents. Six arrows point outward from a central gap.'

export const NAV = [
  ['How It Works', '/#how-it-works'],
  ['Get Started', '/#get-started'],
  ['OpenAssistant Network', '/#network'],
  ['FAQ', '/faq/'],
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
<meta name="theme-color" content="#121214">
<meta name="robots" content="index, follow, max-image-preview:large">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="text/markdown" href="${mdPath}">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="SIMON">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(OG_ALT)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/og.png">
<meta name="twitter:image:alt" content="${esc(OG_ALT)}">
<script>document.documentElement.className+=" js"</script>
<link rel="stylesheet" href="/style.css">${jsonld ? `\n<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head>
<body>
<div class="wrap">
<header class="top">
  <a class="mark" href="/" aria-label="SIMON home">${mark({ title: null })}</a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path class="bars" d="M4 7h16M4 12h16M4 17h16"/><path class="x" d="M6 6l12 12M18 6L6 18"/></svg></button>
  <nav id="site-nav" aria-label="Primary">
    ${nav}
  </nav>
</header>
${body}
</div>
<script>${COPY_JS}${MENU_JS}${LOGO_JS}</script>
</body>
</html>
`
  // External links open in a new tab.
  return html.replace(/<a ([^>]*?)href="(https?:\/\/[^"]+)"([^>]*)>/g, (m, pre, url, post) =>
    url.startsWith(SITE) || /target=/.test(m) ? m : `<a ${pre}href="${url}"${post} target="_blank" rel="noopener noreferrer">`,
  )
}

export function footer() {
  const l = (label, href) => `<a href="${href}">${label}</a>`
  return `<footer>
  <p class="foot-links">${[l('GitHub', REPO), l('Issues', `${REPO}/issues`), l('Discussions', `${REPO}/discussions`), l('Contributing', blob('CONTRIBUTING.md')), l('Code of Conduct', blob('CODE_OF_CONDUCT.md')), l('Security', blob('SECURITY.md')), l('Changelog', blob('changelog.md')), l('License', blob('license'))].join('')}</p>
  <p>SIMON is open source under the Apache License 2.0, for the code and the documents.</p>
</footer>`
}
