'use client'

import { cn } from '../../lib/utils'

interface SceneLoaderProps {
  className?: string
  fullScreen?: boolean
}

export function SceneLoader({ className, fullScreen = false }: SceneLoaderProps) {
  return (
    <div
      className={cn(
        'z-100 flex items-center justify-center bg-[#0b0f17] transition-opacity duration-300',
        fullScreen ? 'fixed inset-0' : 'absolute inset-0',
        className,
      )}
    >
      <div className="flex flex-col items-center gap-5 px-6 text-center">
        <img
          alt="Auto3D"
          className="h-auto max-h-24 w-[min(280px,76vw)] object-contain"
          height={96}
          src="/image/logo.png"
          width={280}
        />
        <div
          aria-hidden="true"
          className="h-7 w-7 animate-spin rounded-full border-[3px] border-white/15 border-t-blue-500"
        />
        <div className="font-medium text-lg text-zinc-100">正在启动 Auto3D…</div>
        <div className="max-w-80 text-sm text-zinc-400">正在准备编辑器，请稍候</div>
      </div>
    </div>
  )
}
