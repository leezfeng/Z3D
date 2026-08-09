import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import toIco from 'to-ico'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const LOGO_SRC = path.join(ROOT, 'public/image/Z3D-logo.jpg')

// Logo JPG already has a white field — fill the square with the logo (no black letterbox).
const ICON_BG = { r: 255, g: 255, b: 255, alpha: 1 }

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true })
}

async function renderSquareIcon(size, outPath) {
  await sharp(LOGO_SRC)
    .resize(size, size, {
      fit: 'contain',
      background: ICON_BG,
    })
    .png()
    .toFile(outPath)
}

async function renderIcoLayer(size) {
  return sharp(LOGO_SRC)
    .resize(size, size, {
      fit: 'contain',
      background: ICON_BG,
    })
    .png()
    .toBuffer()
}

async function main() {
  const appPublicImage = path.join(ROOT, 'apps/editor/public/image')
  const tauriIcons = path.join(ROOT, 'src-tauri/icons')
  const appDir = path.join(ROOT, 'apps/editor/app')

  await ensureDir(appPublicImage)
  await ensureDir(tauriIcons)

  await copyFile(LOGO_SRC, path.join(appPublicImage, 'Z3D-logo.jpg'))
  await copyFile(LOGO_SRC, path.join(tauriIcons, 'z3d-logo.jpg'))
  await copyFile(LOGO_SRC, path.join(ROOT, 'src-tauri/frontend/z3d-logo.jpg'))

  const sizes = [
    { size: 32, out: path.join(tauriIcons, '32x32.png') },
    { size: 128, out: path.join(tauriIcons, '128x128.png') },
    { size: 256, out: path.join(tauriIcons, '128x128@2x.png') },
    { size: 512, out: path.join(appDir, 'icon.png') },
    { size: 180, out: path.join(appDir, 'apple-icon.png') },
  ]

  for (const { size, out } of sizes) {
    await renderSquareIcon(size, out)
    console.log(`wrote ${path.relative(ROOT, out)} (${size}px)`)
  }

  const icoBuffers = await Promise.all([16, 32, 48, 64, 128, 256].map(renderIcoLayer))
  const ico = await toIco(icoBuffers)
  const icoPath = path.join(tauriIcons, 'icon.ico')
  await writeFile(icoPath, ico)
  await copyFile(icoPath, path.join(appDir, 'favicon.ico'))
  console.log(`wrote ${path.relative(ROOT, icoPath)}`)

  await copyFile(path.join(tauriIcons, '128x128@2x.png'), path.join(tauriIcons, 'icon.icns'))
  console.log('done')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
