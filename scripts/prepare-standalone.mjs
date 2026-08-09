import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const appDir = path.join(repoRoot, 'apps', 'editor')
const standaloneDir = path.join(appDir, '.next', 'standalone')
const staticDir = path.join(appDir, '.next', 'static')
const publicDir = path.join(appDir, 'public')

function assertExists(dir, label) {
  if (!fs.existsSync(dir)) {
    console.error(`prepare-standalone: missing ${label} at ${dir}`)
    console.error('Run turbo build for editor first (npm run build:desktop:app).')
    process.exit(1)
  }
}

assertExists(standaloneDir, 'standalone output')
assertExists(staticDir, '.next/static')
assertExists(publicDir, 'public')

const standaloneAppDir = path.join(standaloneDir, 'apps', 'editor')
const standaloneNextDir = path.join(standaloneAppDir, '.next')

fs.mkdirSync(standaloneNextDir, { recursive: true })

fs.cpSync(staticDir, path.join(standaloneNextDir, 'static'), { recursive: true })
fs.cpSync(publicDir, path.join(standaloneAppDir, 'public'), { recursive: true })

const stagedStatic = path.join(standaloneNextDir, 'static')
const cssFiles = fs
  .readdirSync(path.join(stagedStatic, 'css'), { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.css'))
if (cssFiles.length === 0) {
  console.error('prepare-standalone: no CSS files under .next/static/css')
  process.exit(1)
}

const serverJs = path.join(standaloneAppDir, 'server.js')
if (!fs.existsSync(serverJs)) {
  const altServer = path.join(standaloneDir, 'server.js')
  if (fs.existsSync(altServer)) {
    console.log(`prepare-standalone: server.js at standalone root (${altServer})`)
  } else {
    console.error(`prepare-standalone: missing server.js under ${standaloneAppDir}`)
    process.exit(1)
  }
}

console.log('prepare-standalone: copied static + public into standalone bundle')
console.log(`prepare-standalone: run from ${standaloneDir}`)
console.log('  cd apps/editor && node server.js')
