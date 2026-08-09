import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const LOGO_SRC = path.join(ROOT, 'public/image/Z3D-logo.jpg')
const ICON_BG = { r: 255, g: 255, b: 255, alpha: 1 }
const CORNER_RADIUS_RATIO = 0.2

function roundedMaskSvg(size, radiusPx) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radiusPx}" ry="${radiusPx}" fill="white"/></svg>`,
  )
}

async function renderSquarePng(size, outPath) {
  const radius = Math.max(2, Math.round(size * CORNER_RADIUS_RATIO))
  const padding = Math.round(size * 0.06)
  const inner = size - padding * 2

  const logoTile = await sharp(LOGO_SRC)
    .resize(inner, inner, { fit: 'contain', background: ICON_BG })
    .extend({
      top: padding,
      bottom: padding,
      left: padding,
      right: padding,
      background: ICON_BG,
    })
    .png()
    .toBuffer()

  await sharp(logoTile)
    .resize(size, size)
    .composite([{ input: roundedMaskSvg(size, radius), blend: 'dest-in' }])
    .png()
    .toFile(outPath)
}

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true })
}

async function writeIcoFromPngsAsync(pngBySize, outPath) {
  const entries = await Promise.all(
    Object.entries(pngBySize).map(async ([size, pngPath]) => {
      const data = await sharp(pngPath).png().toBuffer()
      const meta = await sharp(data).metadata()
      return {
        size: Number(size),
        data,
        width: meta.width ?? Number(size),
        height: meta.height ?? Number(size),
      }
    }),
  )

  entries.sort((a, b) => a.size - b.size)
  const count = entries.length
  const headerSize = 6 + count * 16
  let offset = headerSize
  const header = Buffer.alloc(headerSize)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(count, 4)

  const blobs = []
  for (const [index, entry] of entries.entries()) {
    const entryOffset = 6 + index * 16
    const dim = entry.width >= 256 ? 0 : entry.width
    header.writeUInt8(dim, entryOffset)
    header.writeUInt8(dim, entryOffset + 1)
    header.writeUInt8(0, entryOffset + 2)
    header.writeUInt8(0, entryOffset + 3)
    header.writeUInt16LE(1, entryOffset + 4)
    header.writeUInt16LE(32, entryOffset + 6)
    header.writeUInt32LE(entry.data.length, entryOffset + 8)
    header.writeUInt32LE(offset, entryOffset + 12)
    blobs.push(entry.data)
    offset += entry.data.length
  }

  await writeFile(outPath, Buffer.concat([header, ...blobs]))
}

function tryTauriIcon(sourcePng) {
  const tauriDir = path.join(ROOT, 'src-tauri')
  const tryCmd = (cmd, args) => spawnSync(cmd, args, { cwd: tauriDir, stdio: 'pipe' })

  let result = tryCmd('cargo', ['tauri', 'icon', sourcePng])
  if (result.status === 0) return true

  result = tryCmd('cargo-tauri', ['icon', sourcePng])
  return result.status === 0
}

async function generateWithSharp() {
  const tauriIcons = path.join(ROOT, 'src-tauri/icons')
  const appDir = path.join(ROOT, 'apps/editor/app')

  const sizes = [
    { size: 32, out: path.join(tauriIcons, '32x32.png') },
    { size: 128, out: path.join(tauriIcons, '128x128.png') },
    { size: 256, out: path.join(tauriIcons, '128x128@2x.png') },
    { size: 512, out: path.join(appDir, 'icon.png') },
    { size: 180, out: path.join(appDir, 'apple-icon.png') },
  ]

  const icoLayers = {}
  for (const { size, out } of sizes) {
    await renderSquarePng(size, out)
    if ([32, 128, 256].includes(size)) {
      icoLayers[size] = out
    }
    console.log(`wrote ${path.relative(ROOT, out)} (${size}px)`)
  }

  for (const extra of [16, 48, 64]) {
    const p = path.join(tauriIcons, `ico-${extra}.png`)
    await renderSquarePng(extra, p)
    icoLayers[extra] = p
  }

  const icoPath = path.join(tauriIcons, 'icon.ico')
  await writeIcoFromPngsAsync(icoLayers, icoPath)
  await copyFile(icoPath, path.join(appDir, 'favicon.ico'))
  await copyFile(path.join(tauriIcons, '128x128@2x.png'), path.join(tauriIcons, 'icon.icns'))
  console.log(`wrote ${path.relative(ROOT, icoPath)}`)
}

async function main() {
  const appPublicImage = path.join(ROOT, 'apps/editor/public/image')
  const tauriIcons = path.join(ROOT, 'src-tauri/icons')
  const appIconSource = path.join(ROOT, 'src-tauri/app-icon.png')

  await ensureDir(appPublicImage)
  await ensureDir(tauriIcons)

  await copyFile(LOGO_SRC, path.join(appPublicImage, 'Z3D-logo.jpg'))
  await copyFile(LOGO_SRC, path.join(tauriIcons, 'z3d-logo.jpg'))
  await copyFile(LOGO_SRC, path.join(ROOT, 'src-tauri/frontend/z3d-logo.jpg'))

  await renderSquarePng(1024, appIconSource)
  console.log(`wrote ${path.relative(ROOT, appIconSource)} (1024px source)`)

  if (tryTauriIcon(appIconSource)) {
    console.log('generated icons via cargo tauri icon')
  } else {
    console.log('cargo tauri icon unavailable — generating icons with sharp')
    await generateWithSharp()
  }

  console.log('done')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
