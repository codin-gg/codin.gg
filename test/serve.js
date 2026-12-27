import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
}

createServer(async (req, res) => {
  const urlPath = req.url.split('?')[0]
  const relPath = urlPath.endsWith('/') ? `${urlPath}index.html` : urlPath
  const safePath = join(process.cwd(), 'dist', normalize(relPath))
  try {
    const data = await readFile(safePath)
    res.writeHead(200, { 'content-type': MIME[extname(safePath)] || 'application/octet-stream' })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(4173, '127.0.0.1', () => {
  console.log('Serving dist/ on http://127.0.0.1:4173')
})
