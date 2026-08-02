# @pascal-app/core

3D 建筑编辑器的核心库：场景模式、状态管理与注册表契约。

## 安装

```bash
npm install @pascal-app/core
```

## 对等依赖

```bash
npm install react three @react-three/fiber @react-three/drei
```

## 包含内容

- **节点模式** — 墙体、楼板、物品等建筑原语的 Zod 模式
- **场景状态** — Zustand 仓库，IndexedDB 持久化与撤销/重做
- **注册表契约** — 渲染器与编辑器工具共用的插件与节点定义 API
- **场景注册表** — 节点 ID 到 Three.js 对象的快速映射
- **空间网格** — 碰撞检测与放置校验
- **事件总线** — 类型化组件间通信
- **资源存储** — 用户上传资源的 IndexedDB 存储

## 用法

```typescript
import { useScene, WallNode } from '@pascal-app/core'

// 创建墙体
const wall = WallNode.parse({
  start: [0, 0],
  end: [5, 0],
  height: 3,
  thickness: 0.2,
})

useScene.getState().createNode(wall, parentLevelId)

// 订阅场景变更
function MyComponent() {
  const nodes = useScene((state) => state.nodes)
  const walls = Object.values(nodes).filter(n => n.type === 'wall')

  return <div>墙体数量: {walls.length}</div>
}
```

## 节点类型

- `SiteNode` — 根容器（场地）
- `BuildingNode` — 建筑
- `LevelNode` — 楼层
- `WallNode` — 墙体（可含开洞）
- `SlabNode` — 楼板
- `CeilingNode` — 顶棚
- `RoofNode` — 屋顶
- `ZoneNode` — 区域/房间
- `ItemNode` — 家具、设备
- `ScanNode` — 3D 扫描参考
- `GuideNode` — 2D 参考图

## 内置节点定义

本包提供模式、场景状态与注册表契约。内置节点定义、渲染器、几何构建、工具与系统位于 `@pascal-app/nodes`：

```typescript
import { loadPlugin } from '@pascal-app/core'
import { builtinPlugin } from '@pascal-app/nodes'

await loadPlugin(builtinPlugin)
```

挂载 `@pascal-app/viewer` 前须先加载插件。React 示例见 [`@pascal-app/viewer` 快速入门](../viewer/README.md#usage)。

## 许可证

MIT
