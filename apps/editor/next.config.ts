import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

const appDir = path.dirname(fileURLToPath(import.meta.url))
const monorepoRoot = path.resolve(appDir, '..', '..')
const localModules = path.join(appDir, 'node_modules')

const nextConfig: NextConfig = {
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
    },
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },
  images: {
    unoptimized: process.env.NEXT_PUBLIC_ASSETS_CDN_URL?.startsWith('http://localhost') ?? false,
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
    return config
  },
}

export default nextConfig
