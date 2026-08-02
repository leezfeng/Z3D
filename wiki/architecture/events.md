# 事件（Events）

*类型化事件总线 — 发射与监听节点与网格事件。*

适用范围：`packages/core/src/events/**`、`packages/viewer/**`、`apps/editor/**`。

事件总线（`emitter`）为全局 `mitt` 实例，类型为 `EditorEvents`。解耦渲染器（发射）与选择管理器、工具（监听）。

**源码**：`packages/core/src/events/bus.ts`

## 事件键格式

```
<nodeType>:<suffix>
```

示例：`wall:click`、`item:enter`、`door:double-click`、`grid:pointerdown`

### 节点类型
`wall` `item` `site` `building` `level` `zone` `slab` `ceiling` `roof` `window` `door`

### 后缀
```ts
'click' | 'move' | 'enter' | 'leave' | 'pointerdown' | 'pointerup' | 'context-menu' | 'double-click'
```

`grid:*` 在用户与空白处交互时触发（无节点命中）。不由 mesh 发射 — `useGridEvents(gridY)`（`apps/editor/hooks/use-grid-events.ts`）对地面射线检测并 `emitter.emit('grid:click', …)`。任何需要空白交互的工具或编辑器组件应挂载它。

## NodeEvent 结构

```ts
interface NodeEvent<T extends AnyNode = AnyNode> {
  node: T
  position: [number, number, number]       // 世界坐标命中点
  localPosition: [number, number, number]  // 对象局部命中点
  normal?: [number, number, number]
  stopPropagation: () => void
  nativeEvent: ThreeEvent<PointerEvent>
}
```

网格事件仅含 `position` 与 `nativeEvent`（无 `node`）。

## 选择意图事件

`selection:canvas-node-click` 在编辑器接受 2D/3D 节点点击并解析实际选择目标后触发。宿主可用于上下文导航，而不响应程序化 `setSelection`。载荷为解析后的 `AnyNode`。

`selection:find-node` 由节点操作菜单发出的显式「定位」意图。拥有目录或面板的宿主/插件监听并展示相关控件或预设。

## 发射

渲染器通过 `useNodeEvents` 发射 — 禁止在 renderer 内直接 `emitter.emit`：

```tsx
const events = useNodeEvents(node, 'wall')
return <mesh ref={ref} {...events} />
```

`useNodeEvents` 将 R3F `ThreeEvent` 转为 `NodeEvent` 并发射 `wall:click`、`wall:enter` 等。相机拖拽时抑制事件。

## 监听

在 `useEffect` 中监听。务必用**同一函数引用** `emitter.off` 清理：

```ts
useEffect(() => {
  const handler = (e: WallEvent) => { /* … */ }
  emitter.on('wall:click', handler)
  return () => emitter.off('wall:click', handler)
}, [])
```

完整多类型监听示例见 `apps/editor/components/editor/selection-manager.tsx`。

## 规则

- **渲染器只发射不监听。** 监听属于选择管理器、工具或系统。
- **必须清理。** 忘记 `emitter.off` 会导致重复处理与泄漏。
- **`on` 与 `off` 用同一函数引用。**
- **不要用 emitter 存状态。** 一次性交互事件用 emitter；持久状态用 `useScene`、`useViewer` 或 `useEditor`。
- **`stopPropagation`** 阻止重叠监听（如墙上的门）继续处理。
