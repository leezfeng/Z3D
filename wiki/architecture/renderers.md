# 渲染器（Renderers）

*`packages/viewer` 中的节点渲染器模式。*

适用范围：`packages/viewer/**`。

渲染器位于 `packages/viewer/src/components/renderers/`。每个渲染器只负责一种节点类型的 Three.js 几何与材质。

> **注册表驱动类型默认无需自定义 renderer。** 设 `def.geometry` 即可由框架挂载通用 renderer + geometry system。见 [node-definitions.md](node-definitions.md)。下文模式适用于需要自定义 React renderer 的类型（GLB、`<Html>`、drei、实例化、shader 材质等）。

## 分发链

```
<SceneRenderer>          — 遍历 useScene 的 rootNodeIds
  └─ <NodeRenderer>      — 按 node.type 分发
       └─ <WallRenderer> — 或 SlabRenderer、DoorRenderer …
```

见 `packages/viewer/src/components/renderers/scene-renderer.tsx` 与 `node-renderer.tsx`。

## 渲染器职责

**应当：**
- 通过节点 ID 从 `useScene` 读取节点
- 用 `useRegistry()` 注册 mesh，供其他系统查找
- 通过 `useNodeEvents()` 订阅指针事件
- 根据节点属性渲染几何并应用材质

**禁止：**
- 运行几何生成逻辑（属于 System）
- 从 `apps/editor` 导入
- 直接管理选择状态（读 `useViewer`，写通过事件）
- 在组件体内每帧昂贵计算

## 示例 — 最小渲染器

```tsx
// packages/viewer/src/components/renderers/my-node/index.tsx
import { useRegistry } from '@pascal-app/core'
import { useNodeEvents } from '../../hooks/use-node-events'
import { useScene } from '@pascal-app/core'

export function MyNodeRenderer({ node }: { node: MyNode }) {
  const ref = useRef<Mesh>(null!)
  useRegistry(node.id, 'my-node', ref)
  const events = useNodeEvents(node, 'my-node')

  return (
    <mesh ref={ref} {...events}>
      <boxGeometry args={[node.width, node.height, node.depth]} />
      <meshStandardMaterial color={node.color} />
    </mesh>
  )
}
```

## 新增节点类型

新类型优先采用 [node-definitions.md](node-definitions.md) 注册表模型。下列步骤仅当类型需要自定义 React renderer **且** 位于 `packages/viewer` 而非 `packages/nodes/<kind>`：

1. 创建 `packages/viewer/src/components/renderers/<type>/index.tsx`
2. 在 `node-renderer.tsx` 增加 case
3. 若需派生几何，在 `packages/core/src/systems/` 添加对应 system
4. 如需对外导出，从 `packages/viewer/src/index.ts` 导出

## 性能

- 依赖节点属性的几何用 `useMemo`，避免每渲染重建。
- 复杂开洞/布尔几何委托给 System（如 `WallCutout`）。
- 每个节点 ID 注册一个 mesh；多 mesh 时用 group ref 或选主 mesh 注册。
