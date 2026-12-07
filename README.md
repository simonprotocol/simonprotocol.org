# simonprotocol.org

The website for the SIMON protocol. Static files served by GitHub Pages at https://simonprotocol.org.

## Build

Everything except `style.css`, `CNAME` and `LICENSE` is generated:

```sh
npm install
npm run build                      # uses source/paper.md
node scripts/build.mjs path/to/paper/simon.md   # or a fresher copy of the paper
```

The build writes `index.html`, `paper/index.html`, `simon-baumer/index.html`, a markdown version of each page, `llms.txt`, `llms-full.txt`, `sitemap.xml`, `robots.txt`, `logo.svg` and `favicon.svg`. It reads the latest published release from npm and stamps the date, so rebuild before publishing.

- Page copy: `scripts/build.mjs`. Layout and constants (including the protocol repository URL): `scripts/lib.mjs`.
- To refresh the paper: copy `paper/simon.md` from the protocol repository to `source/paper.md` and rebuild.
- Every new page must be added to the sitemap and `llms.txt` (both are generated in `scripts/build.mjs`).
- The logo is six open arrows turned 30 degrees with a center gap of 13 (`mark()` in `scripts/lib.mjs`).

Licensed under Apache 2.0.
