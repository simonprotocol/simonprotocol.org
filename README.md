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

## Images

`og.png` (1200 by 630, the social preview) and `apple-touch-icon.png` (180 by 180) are rendered from `brand/og.svg` and `brand/touch.svg`, which the build writes. The build has no image tooling, so render them with headless Chrome after changing the logo or the preview text:

```sh
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
printf '<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#121214}svg{display:block}</style>%s' "$(cat brand/og.svg)" > /tmp/og.html
"$C" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --screenshot=og.png file:///tmp/og.html
printf '<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#121214}svg{display:block}</style>%s' "$(cat brand/touch.svg)" > /tmp/touch.html
"$C" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=180,180 --screenshot=apple-touch-icon.png file:///tmp/touch.html
```
