# 节点模式（Node Schemas）

*节点类型定义、Zod 模式与场景中创建节点的方式。*

适用范围：`packages/core/src/schema/**`。

所有节点类型在 `packages/core/src/schema/nodes/` 定义为 Zod 模式，扩展 `BaseNode`，导出模式与推断的 TypeScript 类型。

**源码**：`packages/core/src/schema/base.ts`、`packages/core/src/schema/nodes/`

## BaseNode

共有字段：

```ts
{
  object: 'node'
  id: string
  type: string
  name?: string
  parentId: string | null
  visible: boolean
  metadata: Record<string, unknown>
}
```

## 定义新节点类型

```ts
// packages/core/src/schema/nodes/my-node.ts
import { z } from 'zod'
import { BaseNode, objectId, nodeType } from '../base'

export const MyNode = BaseNode.extend({
  id: objectId('my-node'),
  type: nodeType('my-node'),
  width: z.number().default(1),
  label: z.string().optional(),
}).describe('My node — 一行描述')

export type MyNode = z.infer<typeof MyNode>
export type MyNodeId = MyNode['id']
```

将 `MyNode` 加入 `packages/core/src/schema/types.ts` 中的 `AnyNode` 联合类型。

## 在工具中创建节点

始终用 `.parse()` 校验并生成类型化 ID，勿手动拼对象。

```ts
const wall = WallNode.parse({ name: 'Wall 1', start: [0, 0], end: [5, 0] })
useScene.getState().createNode(wall, levelId)
```

批量：

```ts
useScene.getState().createNodes([
  { node: WallNode.parse({ start: [0, 0], end: [5, 0] }), parentId: levelId },
])
```

## 更新节点

```ts
useScene.getState().updateNode(wall.id, { height: 2.8 })
```

## 模式演进与向后兼容

保存的场景为 JSON，加载时经 `AnyNode` 解析（`SceneState.setScene` → `migrateNodes` → `markDirty`）。修改已有节点属性须保持旧场景可加载。

- **新增字段** → Zod `.default(...)` 或 `.optional()`。
- **重命名/删除/改类型** → 在 `migrateNodes`（`use-scene.ts`）中迁移旧形状。
- **提升 `schemaVersion`** 记录类型形状变更。

改动后加载旧场景或 fixture 验证仍可解析渲染。

## 示例

- 简单几何：`packages/core/src/schema/nodes/wall.ts`
- 多边形：`packages/core/src/schema/nodes/slab.ts`
- 定位节点：`packages/core/src/schema/nodes/item.ts`

## 规则

- **始终 `.parse()`** — 生成正确 ID 前缀与默认值。
- **禁止硬编码 ID。**
- **新类型加入 `AnyNode`。**
- **模式留在 `packages/core`。**
- **勿破坏旧场景。** 见上文「模式演进」。
