// Serves a build the way GitHub Pages does: directory indexes, 404.html for unknown paths, no SPA rewriting.
// node scripts/serve-static.mjs [dir=dist] [port=4180] [base=/]
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
const [dir = 'dist', port = '4180', base = '/'] = process.argv.slice(2)
const root = resolve(dir)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  const send = async (file, code = 200) => { const body = await readFile(file); res.writeHead(code, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); res.end(body) }
  try {
    if (!path.startsWith(base)) throw 0
    const file = resolve(join(root, path.slice(base.length)))
    if (file !== root && !file.startsWith(root + sep)) throw 0
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith('/')) { res.writeHead(301, { location: path + '/' + new URL(req.url, 'http://x').search }); return res.end() }
      return await send(join(file, 'index.html'))
    }
    await send(file)
  } catch { await send(join(root, '404.html'), 404).catch(() => { res.writeHead(404); res.end() }) }
}).listen(+port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`))
