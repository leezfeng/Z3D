import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const port = Number(process.env.DESKTOP_ASSETS_PORT || 3920)
const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptDir, '..')
const bundledRoot = process.env.DESKTOP_ASSETS_ROOT
  ? path.resolve(process.env.DESKTOP_ASSETS_ROOT)
  : null
const assetsRoot = path.join(repoRoot, 'resources', 'assets')
const publicFallback = path.join(repoRoot, 'apps', 'editor', 'public')

function resolveRoot(): string {
  if (bundledRoot && fs.existsSync(bundledRoot)) return bundledRoot
  if (fs.existsSync(assetsRoot)) return assetsRoot
  return publicFallback
}

const root = resolveRoot()

function safePath(urlPath: string): string | null {
  const decoded = decodeURIComponent(urlPath.split('?')[0] ?? '/')
  const relative = decoded.replace(/^\/+/, '')
  const filePath = path.join(root, relative)
  const normalizedRoot = path.resolve(root) + path.sep
  if (!path.resolve(filePath).startsWith(normalizedRoot)) return null
  return filePath
}

const mime: Record<string, string> = {
  '.glb': 'model/gltf-binary',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.ktx2': 'image/ktx2',
  '.hdr': 'application/octet-stream',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`)
  const filePath = safePath(url.pathname)
  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.statusCode = 404
    res.end('Not found')
    return
  }
  const ext = path.extname(filePath).toLowerCase()
  res.setHeader('Content-Type', mime[ext] ?? 'application/octet-stream')
  res.setHeader('Access-Control-Allow-Origin', '*')
  fs.createReadStream(filePath).pipe(res)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`[serve-assets] ${root}`)
  console.log(`[serve-assets] http://127.0.0.1:${port}`)
})
