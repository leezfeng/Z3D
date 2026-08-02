# 空间查询

*工具放置校验 — `canPlaceOnFloor`、`canPlaceOnWall`、`canPlaceOnCeiling`。*

适用范围：`apps/editor/components/tools/**`。

`useSpatialQuery()` 用于校验物品在给定位置放置时是否与现有物品重叠。每个放置工具在将节点提交到场景之前都必须调用它。

**源码**：`packages/core/src/hooks/spatial-grid/use-spatial-query.ts`

## Hook

```ts
const { canPlaceOnFloor, canPlaceOnWall, canPlaceOnCeiling } = useSpatialQuery()
```

三个方法均返回 `{ valid: boolean; conflictIds: string[] }`。
`canPlaceOnWall` 额外返回 `adjustedY: number`（吸附后的高度）。

---

## canPlaceOnFloor

```ts
canPlaceOnFloor(
  levelId: string,
  position: [number, number, number],
  dimensions: [number, number, number],   // scaled width/height/depth
  rotation: [number, number, number],
  ignoreIds?: string[],                   // pass [draftItem.id] to exclude self
): { valid: boolean; conflictIds: string[] }
```

**在工具中的用法：**
```ts
const pos: [number, number, number] = [x, 0, z]
const { valid } = canPlaceOnFloor(levelId, pos, getScaledDimensions(item), item.rotation, [item.id])
if (valid) createNode(item, levelId)
```

---

## canPlaceOnWall

```ts
canPlaceOnWall(
  levelId: string,
  wallId: string,
  localX: number,          // distance along wall from start
  localY: number,          // height from floor
  dimensions: [number, number, number],
  attachType: 'wall' | 'wall-side',  // 'wall' needs clearance both sides; 'wall-side' only one
  side?: 'front' | 'back',
  ignoreIds?: string[],
): { valid: boolean; conflictIds: string[]; adjustedY: number }
```

`adjustedY` 包含吸附后的 Y 值，使物品贴合楼板 — 始终使用它，不要用原始 `localY`：

```ts
const { valid, adjustedY } = canPlaceOnWall(levelId, wallId, x, y, dims, 'wall', undefined, [item.id])
if (valid) updateNode(item.id, { wallT: x, wallY: adjustedY })
```

---

## canPlaceOnCeiling

```ts
canPlaceOnCeiling(
  ceilingId: string,
  position: [number, number, number],
  dimensions: [number, number, number],
  rotation: [number, number, number],
  ignoreIds?: string[],
): { valid: boolean; conflictIds: string[] }
```

---

## 楼板标高

当物品落在楼板（而非平地）上时，用以下方法获取正确的 Y：

```ts
import { spatialGridManager } from '@pascal-app/core'

// Y at a single point
const y = spatialGridManager.getSlabElevationAt(levelId, x, z)

// Y considering the item's full footprint (highest slab point under item)
const y = spatialGridManager.getSlabElevationForItem(levelId, position, dimensions, rotation)
```

---

## 规则

- **校验草稿物品时始终在 `ignoreIds` 中传入 `[item.id]`** — 否则它会与自身碰撞。
- **使用 `canPlaceOnWall` 返回的 `adjustedY`** — 墙挂物品不要用原始光标 Y。
- **使用 `getScaledDimensions(item)`**（`packages/core/src/schema/nodes/item.ts`）以计入物品缩放，不要用原始 `asset.dimensions`。
- 每次指针移动时校验以提供实时反馈（幽灵高亮红/绿）。仅在 pointer up 或 click 时调用 `createNode` / `updateNode`。

完整实现见 `apps/editor/components/tools/item/use-placement-coordinator.tsx`。
