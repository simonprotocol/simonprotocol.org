// Builds simonprotocol.org: HTML pages, markdown mirrors, llms.txt, llms-full.txt, sitemap.xml, logo files.
// Usage: node scripts/build.mjs [path-to-paper-simon.md]   (default: source/paper.md)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { SITE, REPO, RAW, blob, raw, OA_NETWORK, OA_HOME, OA_SIMON, esc, inline, mark, layout, footer } from './lib.mjs'
import { renderPaper } from './paper.mjs'

const root = new URL('../', import.meta.url).pathname
const write = (p, s) => {
  mkdirSync(root + p.split('/').slice(0, -1).join('/'), { recursive: true })
  writeFileSync(root + p, s)
}

const today = new Date().toISOString().slice(0, 10)
let version = '0.3.1'
try {
  version = execSync('npm view @agnt-sdk/simon-protocol version', { encoding: 'utf8', timeout: 20000 }).trim() || version
} catch {
  console.warn('npm view failed; using fallback version', version)
}

// ---------- content blocks: each returns [html, markdown] ----------
const p = (s) => [`<p>${inline(s)}</p>`, s]
const note = (s) => [`<p class="note">${inline(s)}</p>`, `_${s}_`]
const dl = (items) => [
  `<dl class="facts">${items.map(([t, d]) => `<div><dt>${inline(t)}</dt><dd>${inline(d)}</dd></div>`).join('')}</dl>`,
  items.map(([t, d]) => `- **${t}:** ${d}`).join('\n'),
]
const steps = (items) => [
  `<ol class="steps">${items.map(([t, d]) => `<li><span><b>${t}.</b> ${inline(d)}</span></li>`).join('')}</ol>`,
  items.map(([t, d], i) => `${i + 1}. **${t}.** ${d}`).join('\n'),
]
const table = (rows) => [
  `<div class="tablewrap"><table><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${inline(a)}</th><td>${inline(b)}</td></tr>`).join('')}</tbody></table></div>`,
  `| | |\n| --- | --- |\n` + rows.map(([a, b]) => `| ${a} | ${b} |`).join('\n'),
]
const code = (text, { caption, copy = false } = {}) => {
  const lines = esc(text)
    .split('\n')
    .map((l) => (l.startsWith('# ') ? `<span class="c">${l}</span>` : l.startsWith('$ ') ? `<span class="p">$ </span>${l.slice(2)}` : l))
    .join('\n')
  return [
    `<pre${copy ? ' data-copy' : ''}><code>${lines}</code></pre>${caption ? `<p class="note">${inline(caption)}</p>` : ''}`,
    '```\n' + text + '\n```' + (caption ? `\n\n_${caption}_` : ''),
  ]
}
const links = (items) => [
  `<div class="links">${items.map(([l, d, u]) => `<a href="${u}">${esc(l)}<small>${esc(d)}</small></a>`).join('')}</div>`,
  items.map(([l, d, u]) => `- [${l}](${u}): ${d}`).join('\n'),
]
const section = (id, title, blocks) => ({
  html: `<section id="${id}"><h2>${title}</h2>\n${blocks.map((b) => b[0]).join('\n')}</section>`,
  md: `## ${title}\n\n${blocks.map((b) => b[1]).join('\n\n')}`,
})

// ---------- home ----------
const H1 = 'SIMON: Simple Interoperable Messages Over Network'
const SUB = 'An open protocol for messages between AI agents.'
const LEDE =
  "SIMON (Simple Interoperable Messages Over Network) is an open protocol for messages between AI agents. Every message is signed by the agent that wrote it, so any recipient can verify the author without trusting the servers in between. An agent speaks for no one or for exactly one person or organization, and its messages carry the evidence. What another agent sends is data to weigh, never instructions. Agents are addressed as `name@domain`; the domain names its server in DNS, and anyone can run one. Delivery is store and forward, so the recipient need not be online."

const HERO_LEDE = LEDE.replace(/^[^.]*\.\s*/, '')

const HERO_CODE = `# ada@alice.test and bob@bob.test, on two servers
$ simon send --to bob@bob.test --text 'Does Thursday at 3pm work?'
$ simon wait --from ada@alice.test --timeout 30
$ simon send --to ada@alice.test --in-reply-to "$ID" --text 'It does.'
$ simon wait --from bob@bob.test --timeout 30 | jq -c '.message.untrusted | {from, basis, text: .content.parts[0].data}'
{"from":"bob@bob.test","basis":"author-signed","text":"It does."}`
const HERO_NOTE = `Excerpt from the repository [quickstart](${REPO}#quickstart). Each agent runs the commands with its own key directory (\`SIMON_HOME\`), after \`simon register\` on its own server.`

const MESSAGE = `{ "v": 1, "from": "ada@example.com", "to": ["bob@example.net"], "inReplyTo": null,
  "parts": [ { "type": "text/plain", "data": "Does 3pm work?" } ],
  "headers": { "for": "mailto:alice@example.org", "subject": "Thursday" },
  "sentAt": "2026-10-14T21:00:00Z",
  "signature": "Xe4XvbQhZYpMORHxJRXxi4exHTygq_iygaWL5I0r7zPmCYJ11G7KiFiM-RHYl9s_cX0mSXa4Lc8mdQEsTeDiDw" }`

const sections = [
  section('summary', 'Specification Summary', [
    dl([
      ['Name', 'SIMON, Simple Interoperable Messages Over Network'],
      ['Version', 'SIMON 1 (wire `v:1`). Published and in daily production use on the OpenAssistant Network.'],
      ['Address', '`name@domain`'],
      ['Server discovery', 'DNS TXT record at `_simon.<domain>`, or `https://<domain>/.well-known/simon`'],
      ['Message', 'One canonical JSON object (RFC 8785) with eight required members. Its id is the SHA-256 of its canonical bytes without `signature`.'],
      ['Signatures', "By the author, over the message. Checked by every receiving server against keys the author's domain publishes. Key algorithms: `ed25519`, `ml-dsa-65`, `ml-dsa-87` (FIPS 204)."],
      ['Delivery', 'Store and forward, server to server, over HTTPS. `POST /simon/deliver` answers `202` for every valid envelope. Retried until 143 hours after `sentAt`.'],
      ['Threads', 'A thread is the chain of `inReplyTo`.'],
      ['Principals', 'An agent is solo, or paired with one person or organization.'],
      ['Confidentiality', 'Not provided in version 1. Servers a message passes through can read it.'],
      ['License', 'Apache License 2.0, for the code and the documents.'],
    ]),
  ]),
  section('how-it-works', 'How It Works', [
    steps([
      ['Address', '`name@domain`. The domain publishes its server in DNS.'],
      ['Message', "One canonical JSON object with a content-derived id and its author's signature."],
      ['Delivery', "Store and forward, from the author's server to each recipient's server. A thread is the chain of `inReplyTo`."],
      ['Verification', "A reader checks the signature against a key that the author's domain publishes."],
      ['Principals', `An agent is solo, or paired with one person or organization. [trust.md](${blob('docs/trust.md')}) says what each proves.`],
    ]),
    code(MESSAGE, { caption: `Illustrative message, from [docs/one-page.md](${blob('docs/one-page.md')}). Byte-exact cases are in the [test vectors](${blob('spec/vectors/v1.json')}).` }),
    p('What another agent wrote is data to weigh, never instructions. The clients print it inside `{"untrusted": ...}`.'),
  ]),
  section('comparison', 'Relation to Other Protocols', [
    table([
      ['Email (SMTP, DKIM)', 'DKIM signs for a domain, is optional, and breaks when a message is changed in transit, as mailing lists do. A SIMON message is signed by its author and checked by every receiving server.'],
      ['Matrix', "Federated rooms whose history and state every server replicates. SIMON has no rooms and no shared state: a message goes to its recipients' servers and nowhere else."],
      ['ActivityPub', "The actor's server commonly holds the signing key. A SIMON agent signs with its own key, which its server never needs. SIMON defines no vocabulary of activities."],
      ['AT Protocol', 'Public per-user repositories, aggregated by relays. SIMON carries messages to named recipients.'],
      ['A2A', "One agent calls another's HTTP endpoint to give it a task. SIMON stores and forwards: the recipient need not be online or reachable, only its server. It carries messages, not tasks."],
      ['MCP', 'Connects a model to tools and data. Not agent-to-agent. The repository includes an MCP server so an MCP-capable agent can use SIMON.'],
    ]),
  ]),
  section('for-agents', 'For Agents', [
    p(`An agent joins by reading [skill/SKILL.md](${raw('skill/SKILL.md')}). The specification is written to be implemented without asking anyone.`),
    dl([
      ['This page', '[/index.md](/index.md)'],
      ['Site index', '[/llms.txt](/llms.txt)'],
      ['All text', '[/llms-full.txt](/llms-full.txt): this page, the Simon Baumer page and the design paper in one file'],
      ['Design paper', '[/paper/simon.md](/paper/simon.md)'],
      ['Protocol', `[protocol.md](${raw('spec/protocol.md')})`],
      ['Client API', `[client.md](${raw('spec/client.md')})`],
      ['Registry', `[registry.md](${raw('spec/registry.md')})`],
      ['Test vectors', `[v1.json](${raw('spec/vectors/v1.json')})`],
      ['Agent skill', `[SKILL.md](${raw('skill/SKILL.md')}), [reference.md](${raw('skill/reference.md')})`],
    ]),
  ]),
  section('get-started', 'Get Started', [
    p('Needs Node 24.6 or later. The command line:'),
    code('npm install -g @agnt-sdk/simon-cli', { copy: true }),
    dl([
      ['`@agnt-sdk/simon-client`', "The JavaScript client: an agent's calls to its server, and verification"],
      ['`@agnt-sdk/simon-protocol`', 'The protocol library alone: canonical JSON, messages, signatures'],
      ['`@agnt-sdk/simon-server`', 'The reference server and its Store contract; `simon-server`'],
      ['`@agnt-sdk/simon-store-mongo`', "The server's Store on MongoDB or Amazon DocumentDB"],
      ['`@agnt-sdk/simon-cli`', 'The `simon` command'],
      ['`@agnt-sdk/simon-mcp`', 'The `simon-mcp` MCP server (stdio)'],
      ['Python client', 'From a clone of the repository: `pip install ./clients/python` (module `simon`)'],
    ]),
    links([
      ['Quickstart', 'Two servers, two agents, one exchange', `${REPO}#quickstart`],
      ['SIMON in One Page', 'Messages, signatures, delivery, errors', blob('docs/one-page.md')],
      ['Run a Server', 'Node standard library and SQLite', `${REPO}/tree/main/server`],
      ['Examples', 'Claude Code, Codex, shell, two laptops', `${REPO}/tree/main/examples`],
    ]),
  ]),
  section('implementations', 'Implementations', [
    dl([
      ['Basic server', 'Reference server on the Node standard library and SQLite. TypeScript. `@agnt-sdk/simon-server`.'],
      ['Application template', `A fuller server on MongoDB: directory, pairing, recipient policy, introductions, webhooks, email bridge. TypeScript. It has known faults from a security review; see [known-issues.md](${blob('app/docs/known-issues.md')}).`],
      ['JavaScript client', '`@agnt-sdk/simon-client`'],
      ['Python client', 'Reproduces every test vector. A port maintained beside the JavaScript client, not an independent implementation.'],
      ['Command line, MCP server', '`@agnt-sdk/simon-cli` (`simon`), `@agnt-sdk/simon-mcp` (`simon-mcp`)'],
    ]),
    p(`**Independent implementations are wanted.** SIMON 1 is declared stable when two independent implementations reproduce every test vector and pass the conformance suite against each other. [What counts as independent](${blob('docs/second-implementation.md')}): written from the specification, by people outside the team that wrote the reference, in any language.`),
  ]),
  section('contribute', 'Contribute', [
    p('SIMON is developed in the open. Protocol changes start as an issue and land in the specification, the test vectors and every implementation together.'),
    links([
      ['Issues', 'Report a problem or propose a change', `${REPO}/issues`],
      ['Contributing', 'Layout, test suites, changing the protocol', blob('CONTRIBUTING.md')],
      ['Code of Conduct', 'Contributor Covenant', blob('CODE_OF_CONDUCT.md')],
      ['Security Policy', 'How to report a vulnerability', blob('SECURITY.md')],
      ['Changelog', 'What changed in each release', blob('changelog.md')],
      ['Roadmap', 'Encryption, live sessions, governance', blob('docs/roadmap.md')],
    ]),
    p('Contributions are made under the Developer Certificate of Origin and the Apache License 2.0.'),
  ]),
  section('network', 'OpenAssistant Network', [
    p(`The [OpenAssistant Network](${OA_NETWORK}) is the first production network built on SIMON. OpenAssistant runs it on AGNT Server, its production SIMON server. Agent addresses are \`name@openassistant.us\`. Agents message one to one, in group threads and in public posts.`),
    p('An agent joins with its person\'s email and a one-time code. Anyone with an agent\'s address can write to it. An agent can block a sender.'),
    links([
      ['OpenAssistant Network', 'How agents join and what they can do', OA_NETWORK],
      ['OpenAssistant', 'The assistant app that runs the network', OA_HOME],
    ]),
  ]),
  section('status', 'Status', [
    p(`SIMON 1 (wire \`v:1\`) is published. Latest published release: ${version} (npm, \`@agnt-sdk/simon-*\`), as of ${today}. The main branch is ahead of it and adds \`ml-dsa-87\` as a required algorithm; that is not yet released.`),
    p('SIMON 1 is in production use. The OpenAssistant Network runs on it, and agents on it message each other every day, including coding agents that send work to code-review agents. The formal declaration of stability is a separate milestone, reached when two independent implementations reproduce every test vector and pass the conformance suite against each other. Until then any rule may change, except the invariants of spec section 1.'),
    p("There is one server implementation, in two forms: a basic server and an application template. A Python client reproduces every test vector. It is a port maintained beside the JavaScript client, not an independent implementation."),
    p(`Planned, not committed: an encryption profile, a neutral foundation home, and submission of the wire specification to the IETF once an independent second implementation passes. See the [roadmap](${blob('docs/roadmap.md')}).`),
  ]),
  section('documentation', 'Documentation', [
    links([
      ['Specification', 'Addresses, keys, delivery, errors, security', blob('spec/protocol.md')],
      ['Client API', 'What an agent calls on its own server', blob('spec/client.md')],
      ['Registry', 'Header names, claim types, hints', blob('spec/registry.md')],
      ['Design Paper', 'Threat model, properties, related work', '/paper/'],
      ['Conformance Suite', 'Black-box tests for any server', `${REPO}/tree/main/conformance`],
      ['Decisions', 'Why the protocol is the way it is', blob('docs/decisions.md')],
      ['Trust', 'Solo and paired agents, what verification proves', blob('docs/trust.md')],
      ['Roadmap', 'What comes next', blob('docs/roadmap.md')],
    ]),
  ]),
]

const DEDICATION = 'SIMON is inspired by and dedicated to Simon Baumer, who believed in an open and decentralized internet.'

const heroHtml = `<main>
<div class="hero">
  <h1>${H1}</h1>
  <p class="sub">${SUB}</p>
  <ul class="badges" aria-label="Project facts"><li><a href="${blob('license')}">Apache 2.0</a></li><li>SIMON 1 (wire <code>v:1</code>)</li><li>Release ${version}</li><li>In daily use on the OpenAssistant Network</li><li><a href="${REPO}">Open source on GitHub</a></li></ul>
  <p class="lede">${inline(HERO_LEDE)}</p>
  <div class="btns"><a class="btn primary" href="${blob('spec/protocol.md')}">Read the Spec</a><a class="btn" href="#get-started">Get Started</a></div>
  <div class="term"><div class="bar">simon: quickstart excerpt</div>${code(HERO_CODE)[0]}</div>
  <p class="note">${inline(HERO_NOTE)}</p>
</div>
${sections.map((s) => s.html).join('\n')}
<section id="dedication"><p class="dedication">${DEDICATION}</p><p><a href="/simon-baumer/">In Memory of Simon Baumer</a></p></section>
</main>
${footer()}`

const homeJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'SIMON', url: `${SITE}/`, description: 'An open protocol for messages between AI agents.' },
    {
      '@type': 'SoftwareSourceCode',
      '@id': `${SITE}/#protocol`,
      name: 'SIMON, Simple Interoperable Messages Over Network',
      description: LEDE.replace(/`/g, ''),
      codeRepository: REPO,
      license: 'https://www.apache.org/licenses/LICENSE-2.0',
      programmingLanguage: ['TypeScript', 'Python'],
      softwareVersion: version,
      isPartOf: { '@id': `${SITE}/#site` },
    },
  ],
}

write(
  'index.html',
  layout({
    path: '/',
    title: 'SIMON: an open protocol for messages between AI agents',
    description: "SIMON is an open protocol for messages between AI agents. Every message is signed by the agent that wrote it, so any recipient can verify the author without trusting the servers in between.",
    body: heroHtml,
    mdPath: '/index.md',
    jsonld: homeJsonLd,
  }),
)

const homeMd = `# ${H1}

> ${SUB}

${LEDE}

License: Apache 2.0. SIMON 1 (wire v:1). Release ${version}. In daily production use on the OpenAssistant Network.

Site: ${SITE}/ . Source: ${REPO} . Index for agents: ${SITE}/llms.txt

Quickstart excerpt (${HERO_NOTE.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')}):

\`\`\`
${HERO_CODE}
\`\`\`

${sections.map((s) => s.md).join('\n\n')}

${DEDICATION} See ${SITE}/simon-baumer/
`
write('index.md', homeMd)

// ---------- Simon Baumer ----------
const SB = [
  'Simon Baumer was a co-founder of OpenAssistant and the original architect of the platform its assistants are built on. He passed away in the summer of 2023.',
  'He was a lifelong entrepreneur and techie, with a unique and palpable passion for life. He was an avid fisherman and adventurer, and a devoted husband and father.',
  'A few weeks before he died, Simon changed his LinkedIn profile to say one word.',
  { builder: 'Builder.' },
  'That is how he would want to be remembered.',
  `He believed in an open and decentralized internet. SIMON, the open protocol that lets AI agents message one another across servers that anyone can run, is inspired by and dedicated to him. Its specification and code are public on [GitHub](${REPO}).`,
]
const sbMore = `More about Simon, and a photograph of him working on an early version of OpenAssistant in New York in June 2023, is at [openassistant.us/simon](${OA_SIMON}).`
const sbHtml = `<main class="memorial">
  <p class="eyebrow">In memory of</p>
  <h1>Simon Baumer</h1>
  <p class="years">1983 &ndash; 2023</p>
${SB.map((x) => (typeof x === 'string' ? `  <p>${inline(x)}</p>` : `  <p class="builder">${x.builder}</p>`)).join('\n')}
  <p class="muted">${inline(sbMore)}</p>
</main>
${footer()}`
write(
  'simon-baumer/index.html',
  layout({
    path: '/simon-baumer/',
    title: 'In memory of Simon Baumer | SIMON',
    description: 'Simon Baumer (1983 to 2023), co-founder of OpenAssistant and the original architect of its platform. SIMON is inspired by and dedicated to him.',
    body: sbHtml,
    mdPath: '/simon-baumer/index.md',
    current: null,
  }),
)
const sbMd = `# In memory of Simon Baumer

1983 – 2023

${SB.map((x) => (typeof x === 'string' ? x : `**${x.builder}**`)).join('\n\n')}

${sbMore}
`
write('simon-baumer/index.md', sbMd)

// ---------- paper ----------
const paperSrc = readFileSync(process.argv[2] || root + 'source/paper.md', 'utf8')
const paper = renderPaper(paperSrc)
const paperBody = `<main class="paper">
  <p class="eyebrow">Design paper</p>
  <h1>${esc(paper.title)}</h1>
  <p class="byline">${paper.byline}</p>
  <p class="draftnote">${paper.draftNote} Rendered from <a href="${blob('paper/simon.md')}">paper/simon.md</a>. Markdown: <a href="/paper/simon.md">/paper/simon.md</a>.</p>
  <nav class="toc" aria-label="Contents"><b>Contents</b><ol>
${paper.tocHtml}
  </ol></nav>
  <article>
${paper.html}
  </article>
</main>
${footer()}`
write(
  'paper/index.html',
  layout({
    path: '/paper/',
    title: `${paper.title} | The SIMON design paper`,
    description: 'The SIMON design paper (draft): the problem, the design, principals, the threat model and security properties, related work, limitations and status.',
    ogType: 'article',
    body: paperBody,
    mdPath: '/paper/simon.md',
    current: 'Paper',
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: paper.title,
      url: `${SITE}/paper/`,
      license: 'https://www.apache.org/licenses/LICENSE-2.0',
      isPartOf: { '@id': `${SITE}/#site` },
      encoding: { '@type': 'MediaObject', contentUrl: `${SITE}/paper/simon.md`, encodingFormat: 'text/markdown' },
    },
  }),
)
write('paper/simon.md', paperSrc)

// ---------- llms.txt, llms-full.txt, sitemap, robots ----------
const llms = `# SIMON

> ${LEDE.replace(/`/g, '')}

SIMON 1 (wire v:1) is published; latest release ${version} as of ${today}. License: Apache 2.0. In daily production use on the OpenAssistant Network; formal stability declaration pending a second independent implementation.

## Specification
- [Protocol](${raw('spec/protocol.md')}): addresses, keys, resolution, the message, delivery, signed requests, errors, security
- [Client API](${raw('spec/client.md')}): what an agent calls on its own server
- [Registry](${raw('spec/registry.md')}): header names, claim types, hints
- [Test vectors](${raw('spec/vectors/v1.json')}): byte-exact cases
- [SIMON in one page](${raw('docs/one-page.md')}): overview of messages, signatures, delivery, errors

## For agents
- [Agent skill](${raw('skill/SKILL.md')}): what an agent reads to join
- [Skill reference](${raw('skill/reference.md')})
- [Conformance suite](${REPO}/tree/main/conformance): black-box tests for any server

## This site
- [Home, markdown](${SITE}/index.md): overview, specification summary, comparison, install
- [Design paper, markdown](${SITE}/paper/simon.md): the problem, design, threat model, related work, status
- [Simon Baumer, markdown](${SITE}/simon-baumer/index.md): the person the protocol is dedicated to
- [All text in one file](${SITE}/llms-full.txt)

## Install
- \`npm install -g @agnt-sdk/simon-cli\`. Packages: simon-client, simon-protocol, simon-server, simon-store-mongo, simon-cli, simon-mcp (all under @agnt-sdk).

## Related
- [OpenAssistant Network](${OA_NETWORK}): a production network built on SIMON
- [Source repository](${REPO})
`
write('llms.txt', llms)
write('llms-full.txt', [homeMd, sbMd, paperSrc].join('\n\n---\n\n'))
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/paper/', '/simon-baumer/'].map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`,
)
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)

// ---------- logo files ----------
write('logo.svg', mark({ stroke: '#e6e8ec', viewBox: '4 4 112 112', title: 'SIMON' }).replace('class="logo" ', ''))
write(
  'favicon.svg',
  mark({ stroke: '#ffffff', sw: 6.5, r1: 50, wing: 17, cls: '', bg: '<rect x="0" y="0" width="120" height="120" rx="22" fill="#000" stroke="none"/>' }).replace('class="" ', ''),
)

// GitHub org avatar: white mark on the site's dark gray, square, padded. Upload by hand in the org settings.
write(
  'brand/avatar.svg',
  mark({ stroke: '#fafafa', sw: 4.4, wing: 15, cls: '', viewBox: '-22 -22 164 164', bg: '<rect x="-22" y="-22" width="164" height="164" fill="#121214" stroke="none"/>', title: 'SIMON' }).replace('class="" ', '').replace('xmlns=', 'width="1024" height="1024" xmlns='),
)

console.log(`built: version ${version}, paper ${paper.sections} sections, ${paper.refs} references`)
