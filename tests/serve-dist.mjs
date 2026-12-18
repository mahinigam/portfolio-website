// Minimal static server for the production build, used by Playwright's
// webServer. Serves Astro's build.format: 'file' output with clean URLs
// (/work/gitpolis -> work/gitpolis.html) and stays in the foreground.
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'

const root = resolve('dist')
const port = Number(process.env.PORT ?? 4173)
const host = process.env.HOST ?? '127.0.0.1'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
}

function isFile(path) {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

function resolveFile(urlPath) {
  const pathname = decodeURIComponent(urlPath.split('?')[0])
  const target = normalize(join(root, pathname))
  if (target !== root && !target.startsWith(root + sep)) return null

  if (pathname === '/') return join(root, 'index.html')
  if (isFile(target)) return target
  if (isFile(target + '.html')) return target + '.html'
  if (isFile(join(target, 'index.html'))) return join(target, 'index.html')
  return null
}

createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }

  const file = resolveFile(req.url ?? '/')
  if (!file) {
    const notFound = join(root, '404.html')
    if (existsSync(notFound)) {
      res.writeHead(404, { 'Content-Type': types['.html'] })
      createReadStream(notFound).pipe(res)
    } else {
      res.writeHead(404, { 'Content-Type': types['.txt'] }).end('Not found')
    }
    return
  }

  res.writeHead(200, {
    'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
  })
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  createReadStream(file).pipe(res)
}).listen(port, host, () => {
  console.log(`Serving dist/ at http://${host}:${port}`)
})
