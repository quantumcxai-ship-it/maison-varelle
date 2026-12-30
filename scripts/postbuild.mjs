// Writes a real index.html for every route, so deep links return 200 on any static host,
// plus a 404.html and .nojekyll for GitHub Pages.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'

const dist = process.argv[2] ?? 'dist'
const raw = readFileSync(dist + '/index.html', 'utf8')
// Headings and text use these two files on every page, so they start loading with the page itself.
const fonts = readdirSync(dist + '/assets').filter((f) => /^(libre-caslon-display-latin-400|hanken-grotesk-latin-wght).*\.woff2$/.test(f))
if (fonts.length !== 2) throw new Error('postbuild: expected two font files, found ' + fonts.length)
const html = raw.replace('</head>', fonts.map((f) => `  <link rel="preload" as="font" type="font/woff2" crossorigin href="${raw.match(/href="([^"]*)favicon\.svg"/)[1]}assets/${f}">\n  `).join('') + '</head>')
const routes = JSON.parse(readFileSync('src/data/routes.json', 'utf8'))
const page = (title, description) => html
  .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
  .replace(/(name="description" content=")[^"]*/, `$1${description}`)

// The homepage carries its first screen as plain HTML, so the headline and hero show before the script runs.
const base = html.match(/href="([^"]*)favicon\.svg"/)[1]
const layer = (n) => `<div class="L ${n}"><img src="${base}images/qasr-${n}-1440.webp" srcset="${base}images/qasr-${n}-1440.webp 1440w, ${base}images/qasr-${n}-2560.webp 2560w" sizes="(max-width: 820px) 720px, (max-aspect-ratio: 16/10) 176vh, 112vw" width="2930" height="1723" alt=""></div>`
const line = 'A place apart from the ordinary'
const said = line.split(' ').map((w, i) => `<i class="w"><i style="--i:${i}">${w}</i></i>`).join(' ')
const shell = `<a class="skip" href="#main">Skip to content</a><main id="main" tabindex="-1"><section class="hero-area"><div class="hero-pin"><div class="hero"><div class="qasr is-shell" aria-hidden="true">${['dark', 'lit'].map((k) => `<div class="qasr-${k}">${['sky', 'wall', 'pavilion'].map(layer).join('')}</div>`).join('')}</div><div class="hero-over"><div class="hero-mark"></div><div class="hero-row"><h1>${said}</h1><a class="btn btn-sand" href="${base}walk">Explore the Hotel</a></div></div></div></div></section></main>`

for (const { path, title, description } of routes) {
  if (path !== '/') mkdirSync(dist + path, { recursive: true })
  writeFileSync(`${dist}${path === '/' ? '' : path}/index.html`, path === '/' ? page(title, description).replace('<div id="root"></div>', `<div id="root">${shell}</div>`) : page(title, description))
}
writeFileSync(dist + '/404.html', page('Page not found | Maison Varelle', 'This page does not exist.'))
writeFileSync(dist + '/.nojekyll', '')
console.log(`postbuild: ${routes.length} routes, 404.html, .nojekyll`)
