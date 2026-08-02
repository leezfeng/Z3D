# @pascal-app/viewer

3D 建筑编辑器的查看器组件。

## 安装

```bash
npm install @pascal-app/core @pascal-app/viewer @pascal-app/editor @pascal-app/nodes
```

## 对等依赖

```bash
npm install next react react-dom three @react-three/fiber @react-three/drei lucide-react zustand
```

## 包含内容

- **Viewer 组件** — WebGPU 3D 查看器与相机控制
- **节点渲染运行时** — 由 `@pascal-app/nodes` 提供的注册表驱动渲染分发
- **后期处理** — SSGI、TRAA 抗锯齿、描边等
- **楼层系统** — 楼层可见性与定位（堆叠/展开/单层）
- **墙体剖切系统** — 按相机位置动态隐藏墙体
- **资源 URL 辅助** — 模型与纹理的 CDN URL 解析

## 用法

```typescript
import { loadPlugin } from '@pascal-app/core'
import { builtinPlugin } from '@pascal-app/nodes'
import { Viewer } from '@pascal-app/viewer'
import { useEffect, useState } from 'react'

const registryReady = loadPlugin(builtinPlugin)

function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    void registryReady.then(() => setReady(true))
  }, [])

  if (!ready) return null

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <Viewer />
    </div>
  )
}
```

挂载任何查看器前须加载一次内置插件；否则注册表无节点定义，场景节点无法渲染。宿主插件使用相同的 `loadPlugin` API。

## 自定义相机控制

```typescript
import { Viewer } from '@pascal-app/viewer'
import { CameraControls } from '@react-three/drei'

function App() {
  return (
    <Viewer selectionManager="custom">
      <CameraControls />
    </Viewer>
  )
}
```

## 查看器状态

```typescript
import { useViewer } from '@pascal-app/viewer'

function ViewerControls() {
  const levelMode = useViewer(s => s.levelMode)
  const setLevelMode = useViewer(s => s.setLevelMode)
  const wallMode = useViewer(s => s.wallMode)
  const setWallMode = useViewer(s => s.setWallMode)

  return (
    <div>
      <button onClick={() => setLevelMode('stacked')}>堆叠</button>
      <button onClick={() => setLevelMode('exploded')}>展开</button>
      <button onClick={() => setWallMode('cutaway')}>剖切</button>
      <button onClick={() => setWallMode('up')}>全高</button>
    </div>
  )
}
```

## 资源 CDN 辅助

```typescript
import { resolveCdnUrl, ASSETS_CDN_URL } from '@pascal-app/viewer'

// 将相对路径解析为 CDN 完整 URL
const url = resolveCdnUrl('/items/chair/model.glb')

// 外部 URL 与 asset:// 协议
const externalUrl = resolveCdnUrl('https://example.com/model.glb')
// → 'https://example.com/model.glb'（保持不变）
```

## 特性

- **WebGPU 渲染** — Three.js WebGPU 硬件加速
- **后期处理** — SSGI 光照、选择描边
- **楼层模式** — 堆叠、展开、单层
- **墙体剖切** — 室内视角自动隐藏墙体
- **相机模式** — 透视与正交
- **扫描/参考图** — 3D 扫描与 2D 参考图支持

## 许可证

MIT
