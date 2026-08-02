# 工具

*`apps/editor` 中的编辑器工具结构。*

适用范围：`apps/editor/components/tools/**`。

工具是捕获用户输入（指针、键盘）并将其翻译为 `useScene` 变更的 React 组件。它们仅存在于 `apps/editor/components/tools/`。

## 生命周期

`ToolManager` 读取 `useEditor`（phase + mode + tool）并挂载活跃工具组件。工具切换时旧组件卸载，清理瞬态状态。

见 `apps/editor/components/tools/tool-manager.tsx`。

> **用户当前在做什么**由交互状态机拥有，而非工具局部标志。启动放置/移动/手柄/重塑/框选/涂刷交互的工具通过 `useInteractionScope.begin(...)` 进入，通过 `end()` 离开 — 见 [interaction-scope](interaction-scope.md)。勿为新交互新增 `useEditor` 标志。

## 按阶段的工具分类

**Site**
- `site-boundary-editor` — 绘制/编辑用地边界多边形

**Structure**
- `wall-tool` — 逐段绘制墙
- `slab-tool` + `slab-boundary-editor` + `slab-hole-editor`
- `ceiling-tool` + `ceiling-boundary-editor` + `ceiling-hole-editor`
- `roof-tool`
- `door-tool` + `door-move-tool`
- `window-tool` + `window-move-tool`
- `item-tool` + `item-move-tool`
- `zone-tool` + `zone-boundary-editor`

**Furnish**
- `item-tool` — 放置家具

**共享工具**
- `polygon-editor` — 可复用边界/洞编辑逻辑
- `cursor-sphere` — 3D 光标可视化

## 模式

```tsx
// apps/editor/components/tools/my-tool/index.tsx
import { useScene } from '@pascal-app/core'
import { useEditor } from '../../store/use-editor'

export function MyTool() {
  const createNode = useScene(s => s.createNode)
  const setTool = useEditor(s => s.setTool)

  // Pointer handlers mutate the scene store directly.
  // No local geometry — use a renderer for any preview mesh.

  return (
    <mesh onPointerDown={handleDown} onPointerMove={handleMove}>
      {/* ghost / preview geometry only */}
    </mesh>
  )
}
```

## 规则

- **工具对已提交变更写 `useScene`，对瞬态拖拽状态写 `useLiveTransforms`。** 工具交互结束写入（点击提交、释放提交）进 `useScene` 并进入撤销历史。每次鼠标移动的预览进 `useLiveTransforms`，以免历史与订阅者被刷屏。
- **直接 mesh 变换的实时拖拽例外。** 活跃拖拽期间，工具可将变换偏移直接应用到 `sceneRegistry.nodes.get(id).position`/`rotation`/`scale`，*当且仅当*同一偏移镜像到该节点的 `useLiveTransforms`。此例外存在因为 3D 渲染器尚未将 `useLiveTransforms` 调和到 `mesh.position`；一旦 `LiveTransformSystem` 做到，此例外消失。条件：
  - mesh 偏移必须镜像 `useLiveTransforms` 项（**完全相同值**，非「相同概念平移」），故读 `useLiveTransforms` 的任何人与 3D 视图看到相同预览。`ParametricNodeRenderer`（用于每个交付 `def.geometry` 的 kind）通过 React 绑定 `<group position={liveTransform.position}>` — 每次 Zustand 通知重渲染并将组位置调和回 `useLiveTransforms` 持有的值。若 `mesh.position.set(delta)` 与 `useLiveTransforms.set({ position: someOtherValue })` 不一致，两写入每帧打架，用户拖拽时看到抖动。
  - **基于位置的 kind（spawn / item / column）**：节点上的 `position` 字段即组局部位置，故 `useLiveTransforms.position` 应持有节点实时世界位置（匹配 eventual `scene.update`）。
  - **基于多边形的 kind（slab / fence / ceiling / wall）**：节点无 `position` 字段 — 规范组位置为 `[0,0,0]`，几何在层级局部坐标构建。`useLiveTransforms.position` 须持有工具想平移的**增量**（`[deltaX, 0, deltaZ]`），非多边形中心世界位置。光标球位置（即平移后多边形中心）通过 React `useState` 单独跟踪，非 `useLiveTransforms`。
  - 偏移须在工具卸载、取消*与*提交时清除 — 同时 `mesh.position.set(0, 0, 0)` 与 `useLiveTransforms.clear(id)`。
  - 工具在此路径不得生成或变更几何 — 仅变换写入。几何生成仍属 core system。
- **工具中无业务逻辑** — 将几何/约束规则委托给 core systems。
- **吸附由模式驱动，非按住 Shift 绕过。** 放置、移动、旋转、缩放、端点拖拽与手柄拖拽是引导式建造 — 网格/对象吸附、规范角度增量、对齐引导、距离反馈 — 但活跃行为是显式、始终可见、**按上下文**的模式（上下文 HUD chip），非隐藏按住键：
  - **Shift（点按）**循环活跃上下文的吸附模式（`wall` grid/lines/angles/off · `item` lines/grid/off · `polygon` grid/lines/off — 每上下文一个持久模式）。
  - **Alt（按住）**为强制/自由：在吸附*与*无效/碰撞放置之外提交原始光标。它是唯一瞬时「绕过」键（加 MEP 立管竖向例外）。
  - **Ctrl（点按）**循环网格步进。
  - 经单一路径读吸附 — `isGridSnapActive()` / `isMagneticSnapActive()` / `isAngleSnapActive()`（`store/use-editor`），从交互 scope 经 `getActiveSnapContext()` 解析活跃模式。**从不**读 `event.shiftKey` / `event.nativeEvent.shiftKey` / `modifiers.shiftKey` 绕过吸附，且从不应用未门控于 `isGridSnapActive()` 的网格步进（`const step = isGridSnapActive() ? gridSnapStep : 0`）。可吸附 kind 声明 `NodeDefinition.snapProfile`（`'item' | 'structural'`），使其上下文、模式集与 chip 无需 per-kind 开关即可得出。上下文 HUD 为**任何**解析到 snap context 的工具渲染吸附 chip — `helper-manager` 在 `snapContext`（或 `continuationContext`）上门控通用 `RegisteredToolHelper`，非手写 `def.toolHints` 是否存在，故无可定制提示的可吸附草稿工具（如 `zone`）仍宣传其已遵守的 Shift = 循环控件。见 [interaction-scope](interaction-scope.md) §「吸附模式与修饰键」与 `lib/snapping-mode.ts`。
  - **认可例外 — 墙连接吸附。** 墙绘制保留紧密、与模式无关的「连接」吸附，使房间在非磁吸模式（`grid` / `angles` / `off`）仍可闭合：在现有墙端点/中点/交叉/体的 `WALL_CONNECT_SNAP_RADIUS`（0.05 m，`components/tools/wall/wall-snap-geometry.ts`）内，草稿点粘附其上（信标显示）。这是*连通性*，非对齐 — 吸附从已模式定位的点运行，网格量化/角度锁定/自由放置 respected 直至墙，仅最后几厘米粘附。它**不是** Shift 绕过且不得门控于修饰键。见 `components/tools/wall/wall-drafting.ts` 的 `snapWallDraftPointDetailed`。
- **约束与引导可解耦。** 当更强约束拥有提案时 — 如 `angles` 模式下墙段的 45° 锁 — 工具仍可发布被动虚线对齐/邻近引导，只要不应用引导吸附增量。用于链式墙段：用户保持快速约束草稿，仍看到后续点的邻近反馈。
- **竖向结构基准使用独立瞬态引导通道。** 楼板、顶棚、墙基与围栏基标高手柄经标量吸附回调解析同层结构 Y 目标，然后仅在完全对齐时发布短水平基准与标高读数。载荷为所有者作用域，经手柄描述符的 `onDragEnd` 清除；它是编辑器反馈，从不是场景节点。勿将 Y 基准编码进平面 XZ 对齐 store 或墙开口引导 store — 其坐标与生命周期契约不同。
- **帮助镜像模型。** 快捷键对话框与上下文 HUD 是交互契约的一部分：描述始终可见的模式 chip + `Alt` = 强制，**非**隐藏 Shift 绕过。HUD 由活跃交互 scope 驱动，故仅显示当前上下文的控件。
- **预览几何是局部的** — 工具活跃时显示的瞬态 mesh 在工具组件内，不在场景 store。
- **卸载时清理** — 移除任何 pending/不完整节点*以及*任何实时变换/mesh 偏移。
- **工具不得从 `@pascal-app/viewer` 导入** — 仅用场景 store 与 core hooks。`sceneRegistry` 从 `@pascal-app/core` 导出，是进入 Three.js 图的唯一允许门，用于上述狭窄用途。
- 每个工具应处理单一、范围明确的交互。将复杂工具（如「绘制 + 移动」）拆为 `useEditor` 选择的独立组件。

## 添加新工具

1. 创建 `apps/editor/components/tools/<name>/index.tsx`。
2. 在 `ToolManager` 的正确 phase 与 mode 下注册工具。
3. 将工具标识符加入 `useEditor` 工具联合类型。
4. 若工具需要新节点类型，先添加 schema + renderer + system。

## 2D ↔ 3D 行为对等（默认期望）

2D 平面图视图与 3D 视图是**同一**编辑的两种呈现。行为适用于两者时，两者都必须存在 — *机制*可不同（3D 射线悬停 vs 平面空间最近墙查询；真实 mesh 幽灵 vs SVG 符号），但*感受*应匹配。在一视图添加或改变交互时，同一变更中移植到另一视图，或写下为何确实不适用。

具体地，门/窗放置/移动在 `{door,window}/move-tool.tsx`（3D）与 `{door,window}/floorplan-move.ts`（2D）保持以下同步：

- **吸附目标**：最近墙到真实光标（共享 `findClosestWallInPlan` / 墙射线），离墙自由跟随，仅在宿主上提交。
- **移动音效**：滑动时每网格步软 `sfx:grid-snap` 点击（自由跟随平面 XZ 或墙上沿 X，量化且去重以免机关枪）及地面→墙吸附软 `sfx:item-pick` 提示。两工具携带相同 `tickGridStep` / `tickWallSnap` 对 — 保持同步。
- 放置中 **R 翻转**朝向，**Shift** 释放吸附/对齐（引导仍可见）并强制越过碰撞放置，忠实幽灵/符号，确定性单次撤销提交。

对等破裂迹象：3D 有而 2D 无声（或反之）的音效/引导/吸附，或修复只落在一个 move 文件而非兄弟文件。两 move 文件故意近乎镜像；有疑问时 diff 它们。

## 移动共存：2D `FloorplanRegistryMoveOverlay` + 遗留 3D mover

kind 迁移中途时，移动可同时经两路径：注册表驱动 2D `FloorplanRegistryMoveOverlay`（`def.floorplanMoveTarget`）与遗留 3D mover（如 `MoveItemContent`）。两者响应 `setMovingNode(node)`，两者挂载，两者都想提交。两个陷阱已浮现并有稳定修复；移植另一 kind 共存时复制模式。

### 陷阱：2D 清理踩掉 3D 提交

`FloorplanRegistryMoveOverlay` 在挂载时暂停场景历史并快照移动节点。若用户实际在 3D 提交，3D 路径写新状态并清除 `movingNode`。2D 叠加随后卸载 — 其清理 `useEffect` 会调用 `updateNodes(snapshot)`，用原始状态覆盖刚提交的 3D 状态。

修复在 `floorplan-registry-move-overlay.tsx`：清理还原门控于 `hasMovedSinceStart` 标志，该标志仅在 `target.closest('[data-floorplan-scene]')` 守卫**之后**的 `onMove` 内设置。若无 2D apply 运行，场景状态分歧必来自外部提交者 — 跳过还原，仅恢复历史。缺失时症状：3D 提交后物品弹回拖拽前位置/旋转。

### 陷阱：`useDraftNode.destroy()` 踩掉 2D 提交

另一方向的镜像问题。遗留 3D mover 的 `usePlacementCoordinator` 清理无条件调用 `draftNode.destroy()`，对采纳的移动将原始位置写回场景。若 2D 路径先提交，destroy 会还原它。

修复在 `use-draft-node.ts`：移动模式 `destroy()` 中比较实时场景位置与 `adopt()` 时快照。若分歧，外部提交者已写新值 — 跳过还原（与 mesh 重置）。取消路径（Escape）仍还原，因在 destroy 前还原故 live == snapshot。

### 陷阱：pointermove 全局触发；将 3D 画布事件视为范围外

`FloorplanRegistryMoveOverlay` 监听 `window` pointermove。用户在 3D 拖拽时监听器仍触发 — 无 target 检查会将 3D 画布客户端坐标通过平面图 SVG 的 CTM 转换，产生垃圾平面坐标并与 3D mover 的 mesh 更新打架。

始终用 `target.closest('[data-floorplan-scene]')` 门控 `onMove`（与 `onPointerUp`），使 2D 路径仅在指针实际位于平面图场景上时行动。

## `useLiveTransforms` 契约按 kind，非通用

store 名暗示统一契约；实践中写入并非。在写入侧记录坐标系；消费者须知道 kind 或收窄。

| 写入方 | `position` 坐标系 | `rotation` 坐标系 |
|---|---|---|
| `usePlacementCoordinator`（item floor / wall / ceiling） | world plan（level-local） | world Y |
| `door` / `window` move tools | wall-local | wall-local（0 or π） |
| `slab` / `ceiling` / `fence` / 基于多边形 mover | position **delta**（`[Δx, 0, Δz]`） | unused / 0 |
| `column` / `roof` / `elevator` / `spawn` / 单位置 kind | world plan | world Y |

订阅 `useLiveTransforms` 以通知 2D 渲染的任何东西须显式处理这些坐标系。`FloorplanRegistryLayer` 覆盖目前按 kind 分支：`item` / `shelf` / `column` 视为 world-plan（将 `live.position` 复制到有效节点并强制 `parentId: null` 使解析器跳过父链变换），而 `slab` / `ceiling` / `zone` 视为多边形 **delta**（将多边形顶点平移 `live.position`）。每个加入实时拖拽路径的 kind 增长此消费者侧开关；首选长期修复是在写入方标准化坐标系，使消费者停止按 `node.type` 分支。

## 数据驱动实时拖拽：`useLiveNodeOverrides`，勿每 tick `useScene`

`useLiveTransforms`（上）承载刚性 position/rotation 偏移 — 渲染器可通过变换节点组预览移动时正确。当几何从*数据字段重算*（墙从 `start`/`end` 重新斜接，开口重新切割宿主墙，端点拖拽重塑段并级联到链接墙）时**错误**：形状本身变化，无刚性偏移可应用。那些通过 **`useLiveNodeOverrides`**（`@pascal-app/core`）预览 — 工具每 tick 发布变更字段（`set(id, patch)` / `setMany(...)`），几何系统合并它们（3D 中 `getEffectiveWall`，2D 中平面图兄弟覆盖合并，面板中 `getEffectiveNode`）。拖拽期间场景 store 不动；提交时工具清除覆盖并**一次**写入（`resumeSceneHistory → updateNodes([...]) → pauseSceneHistory`），手势为单步撤销。Esc/卸载仅清除覆盖 — 取消免费。

**每 `grid:move` tick 写 `useScene.updateNodes`/`updateNode` 是阻塞项：** 它替换 `nodes` map ref，故每个 `useScene(s => s.nodes)` 订阅者全应用（面板、HUD、工具提示、平面图、目录）每帧重渲染 → FPS 崩溃。（每 tick `markDirty` 可以 — 从不调用 `set()`。）参考：`packages/nodes/src/wall/{move-tool,move-endpoint-tool}.tsx`。

## 平面图注册表：每节点订阅，稳定 props

`FloorplanRegistryLayer` 为每节点绘制一个 `FloorplanRegistryEntry`。性能不变量 — 实时拖拽必须仅重渲染变更节点，非全部约 150 项 — 依赖三件事，破坏任一则仍是类型检查与测试通过的重渲染洪水回归（见 `floorplan-registry-layer.tsx`）：

- 每项订阅**自身切片** — `useLiveTransforms(s => s.transforms.get(id))` / `useLiveNodeOverrides(s => s.overrides.get(id))`，从不整个 Map。因实时 store 仅为变更节点写新值（Map 克隆但未变更值 ref 复用），未变更节点选择器保持身份稳定，Zustand 跳过。父级仅订阅稳定 id 列表。
- `FloorplanRegistryEntry` 与 `InteractiveGeometry` 为 `memo`，故父级必须传**引用稳定 props**（提升样式、`useCallback` 处理器、记忆化描述符）— 每 entry 新鲜内联对象/处理器击败 memo。
- 兄弟依赖几何（墙斜接、开口切割）经 store `subscribe`  bump 的**每节点兄弟 epoch**（`computeAffectedSiblingIds`）失效，非整层重渲染。

## 墙附着节点旋转须为墙局部

`door` / `window` / 墙附着 `item` 在 3D 中是墙 mesh 子级。墙 `mesh.rotation.y = -atan2(dy, dx)`。子节点 `rotation.y` 因此在墙局部坐标系，渲染时与墙旋转复合。

3D 真相源是 `editor/src/components/tools/item/placement-math.ts` 的 `calculateItemRotation(normal)`，返回 0（正面）或 π（背面）。任何为墙附着节点写 `node.rotation[1]` 的 2D 移动辅助必须产生相同墙局部值。写世界空间旋转会导致随墙方向变化的朝向 bug — 水平墙通常 90°，竖直墙 180°（有时因对称「看起来对」 — 更糟，静默损坏）。

见 `nodes/src/shared/wall-attach-target.ts` 的 `WallHit.itemRotation`。该处侧面判定校准到相同约定：墙局部空间墙沿 +X 延伸，正面法线为 +Z，`perpRaw >= 0` 为正面。

## 移动/放置：禁用被移动 mesh 的 raycast

通过写 `mesh.position.set(x, 0, z)` 跟随光标的 3D 移动工具遇到反馈环：mesh 跟踪光标时坐在相机与网格平面之间，R3F raycaster 先命中被移动 mesh → 仅 `${kind}:move` 触发 → `grid:move` 停止 → 用作提交位置的光标快照冻结在初始值。用户在新点点击，节点提交在起点。

修复在 `MoveRegistryNodeTool`：拖拽开始遍历被移动 mesh 并在每个后代上覆盖 `child.raycast = () => {}`；在 effect 清理中恢复原始。射线穿过被移动 mesh，命中网格平面，`grid:move` 持续触发。

放置预览同理 — 见 `nodes/src/shelf/preview.tsx` 的 `(obj as { raycast: () => void }).raycast = () => {}` 模式。捕获射线的预览会饿死放置工具自己的 `grid:move` 快照。

## 移动/放置：提交处理器监听每个 `${kind}:click`

R3F 指针 raycaster 将点击事件分派到最近 mesh，即使用户以为点的是地面。仅监听 `grid:click` 的工具在点击射线落在墙面、货架侧面、物品或仍在放置的光标 mesh 上时错过提交。症状：点击明显靠近光标但工具无反应。

修复是 `ShelfTool` 与 `MoveRegistryNodeTool` 使用的模式：在 ref 中保留最新 `grid:move` 快照，然后针对 `grid:click` **与**每个常见 kind-click 事件注册一个共享提交处理器：

```ts
const CLICK_TRIGGER_KINDS = [
  'shelf', 'item', 'slab', 'ceiling', 'wall',
  'fence', 'column', 'roof', 'roof-segment',
  'stair', 'stair-segment',
] as const

emitter.on('grid:click', commitAtCursor)
for (const kind of CLICK_TRIGGER_KINDS) {
  emitter.on(`${kind}:click` as `${typeof kind}:${EventSuffix}`, commitAtCursor as never)
}
```

提交读 `lastCursorRef.current`（由 `grid:move` 设置），非点击事件位置 — 竖直表面上的点击携带该表面命中点，可与用户视觉瞄准的光标相距数米。

## 移动工具须在 `useLiveTransforms` 中保留节点实际旋转

拖拽期间写 `useLiveTransforms.set(id, { position: [x, 0, z], rotation: 0 })` 的工具在拖拽期间将节点真实 Y 旋转擦为 0。`ParametricNodeRenderer` 读 `liveTransform.rotation` 并应用 `<group rotation={[0, liveTransform.rotation, 0]}>`，故被移动节点在工具挂载时视觉上旋转到 0，提交时 live transform 清除后跳回真实旋转。用户感知该跳变为「节点去了奇怪位置」。

在挂载时捕获原始 `node.rotation[1]`，每次 `set` 转发：

```ts
const originalRotationY = useMemo(() => {
  const r = (node as { rotation?: unknown }).rotation
  return typeof r === 'number' ? r : Array.isArray(r) ? (r[1] ?? 0) : 0
}, [node])

// in onMove:
useLiveTransforms.getState().set(node.id, {
  position: [x, 0, z],
  rotation: originalRotationY,
})
```

若工具在拖拽中*也*旋转节点，应从当前工具状态驱动 `rotation` — 非 0，非陈旧节点值。

## SVG `fill="none"` 可穿透点击

发出应可交互但视觉不可见的 `FloorplanGeometry` 多边形时（如缩略图承载视觉重量的 item），用 `fill="transparent"`，非 `fill="none"`。默认 `pointer-events: visiblePainted` 仅在有 paint server 时命中内部 — `none` 非 paint，`transparent` 是。否则平面图层的包装 `<g>` 看不到 `onPointerDown`，点击不选中节点。
