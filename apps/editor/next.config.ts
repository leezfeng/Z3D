import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

const appDir = path.dirname(fileURLToPath(import.meta.url))
const monorepoRoot = path.resolve(appDir, '..', '..')
const localModules = path.join(appDir, 'node_modules')
const workspacePackage = (name: string) => path.join(monorepoRoot, 'packages', name)

const nextConfig: NextConfig = {
  output: 'standalone',
  logging: {
    browserToTerminal: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  transpilePackages: [
    'three',
    '@pascal-app/viewer',
    '@pascal-app/core',
    '@pascal-app/editor',
    '@pascal-app/mcp',
    '@pascal-app/plugin-trees',
    '@dgreenheck/ez-tree',
  ],
  turbopack: {
    root: monorepoRoot,
    resolveAlias: {
      next: path.join(localModules, 'next'),
      react: path.join(localModules, 'react'),
      three: path.join(localModules, 'three'),
      '@react-three/fiber': path.join(localModules, '@react-three/fiber'),
      '@react-three/drei': path.join(localModules, '@react-three/drei'),
      // Pin workspace packages — stale nested copies under apps/editor/node_modules
      // can shadow packages/* (e.g. editor@0.9.2 missing I18nProvider).
      '@pascal-app/core': workspacePackage('core'),
      '@pascal-app/editor': workspacePackage('editor'),
      '@pascal-app/viewer': workspacePackage('viewer'),
      '@pascal-app/nodes': workspacePackage('nodes'),
      '@pascal-app/mcp': workspacePackage('mcp'),
    },
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },
  images: {
    unoptimized:
      !process.env.NEXT_PUBLIC_ASSETS_CDN_URL ||
      process.env.NEXT_PUBLIC_ASSETS_CDN_URL.startsWith('http://localhost') ||
      process.env.NEXT_PUBLIC_ASSETS_CDN_URL.startsWith('http://127.0.0.1'),
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
  },
  // 开发模式默认用内存缓存，减少 .next/cache 对磁盘的频繁写入。
  // 若更看重编译速度、可接受更大磁盘缓存，设置 WEBPACK_DISK_CACHE=1。
  webpack: (config, { dev }) => {
    if (dev && process.env.WEBPACK_DISK_CACHE !== '1') {
      config.cache = { type: 'memory' }
    }
    // apps/editor/node_modules can shadow workspace packages with stale
    // published copies (e.g. editor@0.9.2 missing I18nProvider). Pin the
    // monorepo sources for production webpack builds.
    config.resolve ??= {}
    config.resolve.alias = {
      ...config.resolve.alias,
      '@pascal-app/core$': path.join(monorepoRoot, 'packages/core/dist/index.js'),
      '@pascal-app/editor$': path.join(monorepoRoot, 'packages/editor/src/index.tsx'),
      '@pascal-app/viewer$': path.join(monorepoRoot, 'packages/viewer/dist/index.js'),
      '@pascal-app/nodes$': path.join(monorepoRoot, 'packages/nodes/dist/index.js'),
      '@pascal-app/mcp$': path.join(monorepoRoot, 'packages/mcp/dist/index.js'),
    }
    return config
  },
}

export default nextConfig
