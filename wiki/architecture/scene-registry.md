# 场景注册表（Scene Registry）

*节点 ID 与 live `THREE.Object3D` 的映射。*

适用范围：`packages/core/src/hooks/scene-registry/**`、`packages/viewer/**`。

场景注册表为全局可变 Map，将节点 ID 链接到 live `THREE.Object3D`，避免树遍历，供系统与选择管理器 O(1) 查找。

**源码**：`packages/core/src/hooks/scene-registry/scene-registry.ts`

## 结构

```ts
export const sceneRegistry = {
  nodes: new Map<string, THREE.Object3D>(),
  byType: {
    wall: new Set<string>(),
    slab: new Set<string>(),
    item: new Set<string>(),
    // 每类节点一个 Set
  },
}
```

`nodes` 为主查找表。`byType` 让系统按类型迭代而无需扫描全表。

## 在渲染器中注册

每个渲染器须对根 mesh/group 的 `ref` 调用 `useRegistry`。注册同步（`useLayoutEffect`），首帧绘制前可用。

```tsx
import { useRegistry } from '@pascal-app/core'

export function WallRenderer({ node }: { node: WallNode }) {
  const ref = useRef<Mesh>(null!)
  useRegistry(node.id, 'wall', ref)

  return <mesh ref={ref} … />
}
```

挂载时注册、卸载时清理由 hook 自动处理。

## 查找对象

在 renderer 外 — 系统、选择管理器、导出逻辑：

```ts
const obj = sceneRegistry.nodes.get(nodeId)

for (const id of sceneRegistry.byType.wall) {
  const obj = sceneRegistry.nodes.get(id)
}
```

## 规则

- **每个节点 ID 仅注册一次。** 多 mesh 时注册最外层 group。
- **勿持有陈旧引用。** 用时从 `sceneRegistry.nodes.get(id)` 读取，勿跨帧缓存。
- **禁止手动改注册表。** 仅 `useRegistry` 增删。系统与选择管理器只读。
- **核心系统不得使用注册表。** 仅处理节点数据。仅查看器系统与选择管理器可做 Three.js 查找。

## 大纲同步

`useViewer` 中的 `outliner` 持有 live `Object3D[]` 供后期描边。选择管理器为性能 imperative 同步（数组变异而非新分配）：

```ts
outliner.selectedObjects.length = 0
for (const id of selection.selectedIds) {
  const obj = sceneRegistry.nodes.get(id)
  if (obj) outliner.selectedObjects.push(obj)
}
```

完整模式见 `packages/viewer/src/components/viewer/selection-manager.tsx`。
