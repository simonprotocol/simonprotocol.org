# simonprotocol.org

Static site for the SIMON protocol: `index.html` (overview), `paper/` (the design paper, rendered), `simon-baumer/` (the dedication), plus `style.css`, `sitemap.xml`, `robots.txt`, `llms.txt`.

No build step for the site itself; serve the folder. The paper page is generated from `paper/simon.md` in agnt-ai/simon-protocol:

```sh
npm install
git -C ../simon-protocol show origin/main:paper/simon.md > paper-main.md   # or any copy of paper/simon.md
npm run build:paper
```

Every new page goes in `sitemap.xml` and `llms.txt`.
