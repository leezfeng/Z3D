# 选择管理器

*双层选择架构：查看器管理器（层级）+ 编辑器管理器（阶段感知）。*

适用范围：`packages/viewer/src/components/viewer/selection-manager.tsx`、`apps/editor/components/editor/selection-manager.tsx`。

存在两个选择管理器。它们是独立组件，而非同一组件的不同配置。

| 组件 | 位置 | 感知范围 |
|---|---|---|
| `SelectionManager` | `packages/viewer/src/components/viewer/selection-manager.tsx` | 仅查看器状态 |
| `SelectionManager`（编辑器） | `apps/editor/components/editor/selection-manager.tsx` | 阶段、模式、工具状态 |

查看器管理器为默认实现。编辑器在 `<Viewer>` 的子树中挂载自己的管理器，通过 viewer-isolation 模式覆盖默认行为。

---

## 选择如何工作

**事件流：**

```
useNodeEvents(node, type) on a renderer mesh
  → emitter.emit('wall:click', NodeEvent)
  → SelectionManager listens via emitter.on(…)
  → calls useViewer.setSelection(…)
  → outliner sync re-runs → Three.js outline updates
```

`useNodeEvents` 返回 R3F 指针处理器。展开到 mesh 上：

```tsx
const events = useNodeEvents(node, 'wall')
return <mesh ref={ref} {...events} />
```

相机拖拽期间事件被抑制（`useViewer.getState().cameraDragging`）。

选择/悬停拾取仅在交互范围为 `idle` 时有意义
（`selectionEnabled(scope)`）。在活跃的放置/移动等交互期间，指针
属于该交互体，热集（hot-set）会收窄哪些场景对象可被射线检测 —
热集推导与叠加层范围矩阵见 [interaction-scope](interaction-scope.md)。

---

## 查看器选择管理器

层级路径：**Building → Level → Zone → Elements**

每一层仅下一级可选。点击空白处取消选择。路径存储在 `useViewer` 中：

```ts
type SelectionPath = {
  buildingId: string | null
  levelId: string | null
  zoneId: string | null
  selectedIds: string[]   // walls, items, slabs, etc.
}
```

`setSelection` 有层级守卫：在未设置 `buildingId` 时设置 `levelId` 会重置子级。用 `resetSelection()` 清空全部。

多选：`Ctrl/Meta + click` 在 `selectedIds` 中切换 ID；`Shift + click` 同样切换。普通点击则替换。

---

## 编辑器选择管理器

在 `useEditor` 的阶段感知下扩展选择。编辑器中**不**挂载查看器的 `SelectionManager`；本管理器取而代之（作为 `<Viewer>` 的子组件注入）。

```
phase: 'site'      → selectable: buildings
phase: 'structure' → selectable: walls, zones, slabs, ceilings, roofs, doors, windows
  structureLayer: 'zones'    → only zones
  structureLayer: 'elements' → all structure types
phase: 'furnish'   → selectable: furniture items only
```

点击不同阶段的节点会自动切换阶段。双击钻入上下文层级。

在 Select 模式下，3D 与 2D 画布选择共享同一套修饰键词汇：

- `Ctrl/Meta + click` 在 `selectedIds` 中切换被点击对象。
- `Shift + click` 同样切换画布对象，便于从任一视口多选。场景图保留文件浏览器语义：`Shift + click` 选中上次选中行与当前行之间的可见范围。
- 在已选可移动对象上 `Ctrl/Meta + 左拖` 从画布直接开始移动。
- 在已选可旋转对象上 `Ctrl/Meta + 右拖` 从画布直接开始旋转。拖拽期间旋转吸附到默认角度步进，除非按住 Shift。

`packages/editor/src/components/ui/helpers/helper-manager.tsx` 中的浮动辅助
根据当前选择状态与按住修饰键镜像上述规则。修改选择手势时，须同步更新该辅助与快捷键对话框。

---

## 规则

- **切勿在渲染器中添加选择逻辑。** 渲染器仅展开 `useNodeEvents` 事件即可。所有选择决策由选择管理器负责。
- **切勿在查看器 `SelectionManager` 中添加编辑器阶段逻辑。** 阶段、模式与工具感知仅属于编辑器选择管理器。
- **`useViewer` 是选择状态的唯一真相源。** 两个管理器均通过 `setSelection` / `resetSelection` 读写。不得直接修改 `selection`。
- **Outliner 数组就地变更**（不替换）以提升性能。不要给 `outliner.selectedObjects` 或 `outliner.hoveredObjects` 赋新数组。
- **悬停是独立标量**（`hoveredId: string | null`），不属于 `selectedIds`。通过 `setHoveredId` 更新。

---

## 为新节点类型添加可选性

1. 在查看器 store / 选择管理器中将类型加入 `SelectableNodeType`。
2. 确保其渲染器调用 `useNodeEvents(node, type)` 并展开处理器。
3. 在需要的策略（查看器层级或编辑器阶段）中添加 case。
4. 确保渲染器中调用 `useRegistry`，以便 outliner 能高亮该节点。
