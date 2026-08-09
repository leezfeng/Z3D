import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import toIco from 'to-ico'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const LOGO_SRC = path.join(ROOT, 'public/image/Z3D-logo.jpg')

const SPLASH_BG = { r: 11, g: 15, b: 23, alpha: 1 }

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true })
}

async function renderSquareIcon(size, outPath) {
  const padding = Math.round(size * 0.12)
  const inner = size - padding * 2
  const logo = await sharp(LOGO_SRC)
    .resize(inner, inner, { fit: 'inside', withoutEnlargement: false })
    .png()
    .toBuffer()
  const { width = inner, height = inner } = await sharp(logo).metadata()
  const left = Math.round((size - width) / 2)
  const top = Math.round((size - height) / 2)

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: SPLASH_BG,
    },
  })
    .composite([{ input: logo, left, top }])
    .png()
    .toFile(outPath)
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

  const icoBuffers = await Promise.all(
    [16, 32, 48, 64, 128, 256].map(async (size) => {
      const logo = await sharp(LOGO_SRC)
        .resize(Math.round(size * 0.76), Math.round(size * 0.76), {
          fit: 'inside',
        })
        .png()
        .toBuffer()
      const { width = size, height = size } = await sharp(logo).metadata()
      return sharp({
        create: {
          width: size,
          height: size,
          channels: 4,
          background: SPLASH_BG,
        },
      })
        .composite([
          {
            input: logo,
            left: Math.round((size - width) / 2),
            top: Math.round((size - height) / 2),
          },
        ])
        .png()
        .toBuffer()
    }),
  )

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
