# 节点定义

*节点 kind 的注册表驱动组合模型。*

适用范围：`packages/core/src/registry/`、`packages/nodes/src/<kind>/`、`packages/viewer/src/components/viewer/{registered-systems.tsx,node-renderer.tsx}`。

*节点 kind* — shelf、wall、door、item、spawn、zone — 由 `nodeRegistry` 注册的 `NodeDefinition` 描述。定义是纯数据加懒加载模块引用。三个可选字段决定 kind 在运行时的场景呈现方式；按 kind 需求任选组合。

本文覆盖这三个字段。更广注册表契约（schema、capabilities、parametrics、MCP）见 [plugin-authoring.md](plugin-authoring.md) 与 [node-schemas.md](node-schemas.md)。

## 三复选框模型

| 字段 | 用途 | 选择时机 |
|---|---|---|
| `geometry?: (node, ctx, shading, textures, colorPreset, sceneTheme) => Object3D` | 纯构建器。返回该节点 mesh。外观参数（`ctx` 之后）可选 — 仅当构建器自选材质时取用。 | kind 有参数化 mesh，应在 `updateNode` 时重建。 |
| `renderer?: () => Promise<{ default: ComponentType<{ node }> }>` | 可选自定义 React 组件。拥有 mesh 创建。 | kind 需要仅 JSX 特性：`<Html>`、`useGLTF`、drei 辅助、实例化、TSL 着色器材质、R3F portal。 |
| `system?: () => Promise<{ default: ComponentType }>` | 可选每帧组件（`useFrame` 返回 `null`）。 | kind 需要每帧命令式工作：动画、不透明度过渡、按名 mesh 材质戳、跨 kind 脏级联。 |

三字段**独立**。无判别标签 — 存在即参与：

```ts
// shelf — pure geometry, no React, no per-frame work
export const shelfDefinition: NodeDefinition<typeof ShelfNode> = {
  // ...
  geometry: buildShelfGeometry,         // pure function in geometry.ts
}

// zone — built once via React (uses <Html>), animated per-frame via system
export const zoneDefinition: NodeDefinition<typeof ZoneNode> = {
  // ...
  renderer: () => import('./renderer'),  // composes <Html> + TSL materials
  system: { module: () => import('./system') },  // pokes uniforms per frame
}

// door — pure geometry + animation system
export const doorDefinition: NodeDefinition<typeof DoorNode> = {
  // ...
  geometry: buildDoorGeometry,
  system: { module: () => import('./animation') },  // advances operationState
}
```

## 运行时：三字段如何接线

两个框架组件位于 `packages/viewer/src/components/viewer/`：

- **`<NodeRenderer>`** 选择为节点挂载什么 React：
  1. 若设 `def.renderer` → 挂载自定义渲染器。
  2. 否则 → 挂载 `<ParametricNodeRenderer>` — 薄空 `<group>`，向 `sceneRegistry` 注册，经 `useNodeEvents` 附加指针处理器，读 `useLiveTransforms` 做拖拽覆盖，挂载时调用 `useScene.getState().markDirty(node.id)`。
- **`<GeometrySystem>`** 每帧运行：
  1. 从 `useScene` 读 `dirtyNodes`。
  2. 对每个脏节点且 kind 有 `def.geometry`，从 `sceneRegistry` 查注册 `Group`，构建 `GeometryContext`，调用 `def.geometry(node, ctx, shading, textures, colorPreset, sceneTheme)`，销毁旧子级，附加新子级，调用 `clearDirty(id)`。任一外观值变化时重跑。
  3. 构建后，若 `textures` 关闭且 kind 声明 `def.surfaceRole`，`GeometrySystem` 用主题角色色覆盖构建 mesh 材质（`applyDefaultSurfaceRole`）。
  4. 无 `def.geometry` 的 kind 跳过 — 其自定义 `def.renderer` 自行处理几何。

### `surfaceRole`

kind 可在定义上声明 `surfaceRole?: SurfaceRole`。仅为颜色 token（`core` 不存材质），用于为无纹理表面解析按角色粘土/主题色。见 [materials-and-themes](materials-and-themes.md)。

各 kind 的 `def.system` 组件经 `<RegisteredSystems>` 并排挂载。它们运行自己的 `useFrame`，可 mark 节点脏、按 `getObjectByName` 寻址 mesh、推进动画状态等。它们在 `GeometrySystem` **之外**运行，非替代。

### `dirtyTracking`

`dirtyNodes` 是 `<GeometrySystem>`（`def.geometry`）、`<FloorElevationSystem>`（`capabilities.floorPlaced`）与遗留 per-kind 查看器系统每帧消费的重建队列。三者都不消费的 kind — 如 site、building、level、zone、guide 等结构/组织 kind — 声明 `dirtyTracking: false`，使 `markDirty` 跳过它们。否则其标记永不清除：整会话累积，击败每个消费者的空集早退，污染性能叠加层的 DIRTY 读数。若此类 kind 后来获得 `def.geometry`（或任何其他脏消费者），删除该标志。

## `GeometryContext`

`geometry()` 第二参数是对按 ID 引用其他节点的构建器的场景读访问。多数 kind 忽略它。

```ts
type GeometryContext = {
  resolve: <N = AnyNode>(id: AnyNodeId) => N | undefined
  children: AnyNode[]    // resolved children of this node
  siblings: AnyNode[]    // same kind, same parent (drives wall mitering)
  parent: AnyNode | null
}
```

- **Shelf、spawn、item、column、fence segment** — 构建器仅读 `node`。`ctx` 未用。
- **Wall** — `ctx.siblings` 用于与相邻墙转角斜接。`ctx.children` 用于切割 footprint（墙上的门/窗）。
- **Door / window** — `ctx.parent` 用于父墙厚度，使框深度与所切墙对齐。

`GeometryContext` 使构建器保持纯（无 `useScene` 导入、无 store 变更）且易单测。通用 `<GeometrySystem>` 每个脏节点从当前场景快照构建一次 `ctx`；成本是几次 `Map.get`。

层级范围批量数据（整层墙斜接），未来可在 `ctx` 扩展 `ctx.levelData?.miters` — 与墙迁移（注册表计划 Phase 3）一并决定。

## 选择正确组合

### 仅 `geometry`

当 kind mesh 是其节点数据的纯函数时使用。**Shelf、spawn、item、column、fence segment、wall、door（几何侧）、window（几何侧）。**

```ts
// packages/nodes/src/shelf/geometry.ts
export function buildShelfGeometry(node: ShelfNode): Group {
  const group = new Group()
  group.add(buildTopBoard(node))
  group.add(buildBracket(node, -1))
  group.add(buildBracket(node, +1))
  return group
}

// packages/nodes/src/shelf/definition.ts
export const shelfDefinition: NodeDefinition<typeof ShelfNode> = {
  // ...
  geometry: buildShelfGeometry,
}
```

无 renderer.tsx、无 system.tsx。通用渲染器挂载空组，通用系统填充。

### 仅 `renderer`（无 `geometry`、无 `system`）

当 kind 经仅 JSX 特性组合场景且从不需要命令式每帧工作时使用。**GLB 支撑 item、挂载 drei 辅助的 kind。**

```tsx
// packages/nodes/src/<kind>/renderer.tsx
import { useGLTF } from '@react-three/drei'
import { useRegistry } from '@pascal-app/core'
import { useNodeEvents } from '@pascal-app/viewer'

const FurnitureRenderer = ({ node }: { node: FurnitureNode }) => {
  const ref = useRef<Group>(null!)
  const { scene } = useGLTF(node.asset.url)
  const handlers = useNodeEvents(node, 'furniture')
  useRegistry(node.id, 'furniture', ref)
  return <primitive object={scene.clone()} ref={ref} {...handlers} />
}
```

无 `def.geometry` — 几何即 GLB。无 `def.system` — 无动画。

### `renderer` + `system`（无 `geometry`）

当 kind 树含仅 React 基元（如 `<Html>`）且需要不重构建几何的命令式每帧工作时使用。**Zone。**

渲染器组合树一次。system 按名戳 uniform/不透明度/变换：

```tsx
// renderer.tsx
<group ref={ref} {...handlers}>
  <Html name="label" position={centroid}>{node.name}</Html>
  <mesh name="floor" geometry={floorGeometry} material={floorMaterial} />
  <mesh name="walls" geometry={wallGeometry} material={wallMaterial} />
</group>

// system.tsx
useFrame(() => {
  sceneRegistry.byType.zone.forEach((id) => {
    const group = sceneRegistry.nodes.get(id) as Group
    const walls = group.getObjectByName('walls') as Mesh
    const material = walls.material as MeshBasicNodeMaterial
    material.userData.uOpacity.value = lerp(currentOpacity, targetOpacity, lerpSpeed)
  })
})
```

### `geometry` + `system`

当 kind 有参数化几何**且**额外职责时使用。**Door、window。**

- `geometry` 根据节点状态 + 父墙构建可见 mesh（框、面板、五金）为纯函数。
- `system` 推进动画（`operationState`），然后调用 `markDirty(node.id)` 以便几何系统下一帧重建。

该拆分将动画状态留在节点 schema 外（瞬态 — 活在 `useInteractive`），仍复用通用重建路径。

## 命名 mesh 在两种模式中均有效

设 `mesh.name = 'walls'` 只是 three.js 属性。以 `getObjectByName('walls')` 为目标的 system 不关心 mesh 是在 JSX（`<mesh name="walls" />`）还是在纯构建器中命令式创建（`mesh.name = 'walls'; group.add(mesh)`）。用适合 kind 的方式。

## 从自定义 renderer+system 文件迁移到 `def.geometry`

若 kind 当前 system *仅*在脏时重建几何（无动画、无级联、无材质戳），可折叠为单一 `def.geometry` 函数：

1. 将 system 中命令式 `updateXMesh(node, group)` 提取为 `packages/nodes/src/<kind>/geometry.ts` 中纯 `buildXGeometry(node): Group`。
2. 将 `def.renderer` 替换为无 — 框架 `<ParametricNodeRenderer>` 覆盖。
3. 将 `def.system` 替换为 `def.geometry: buildXGeometry`。
4. 删除 `renderer.tsx` 与 `system.tsx`。

若 system 还处理级联、动画或材质更新，保留 `def.system` 并*同时*设 `def.geometry` — 它们并行运行。

## 规则

- **构建器必须纯。** `def.geometry` 函数内无 `useScene` 导入。经 `ctx` 读场景状态。从构建器变更 store 破坏幂等性。
- **构建器发出局部空间子级。** 注册 `<group>` 由 `<ParametricNodeRenderer>` 经 JSX 定位/旋转（`position={liveTransform?.position ?? node.position}`）。构建器返回仿佛父级在原点的几何 — 切勿将节点世界位置烘焙进顶点坐标。
- **每节点 ID 注册一个 mesh。** 通用渲染器每节点注册单一 `<group>`。若自定义渲染器挂载多个 mesh，注册父组（或 system 需寻址的对象）。
- **自定义 system 在通用 system 之外运行，非替代。** 有 `def.geometry` + `def.system` 的 kind 会看到通用系统在脏时重建子级**且** per-kind system 运行其 `useFrame`。相应规划优先级：门动画在优先级 2，几何重建在 3。
- **重建时销毁。** 通用系统在交换前销毁上一子级的几何与材质。命令式添加子级的自定义 system 必须销毁其替换物，或接受 GPU 内存成本。
- **`def.renderer` 覆盖通用渲染器。** 一旦设置，你拥有挂载 — 不调用 `<ParametricNodeRenderer>`。若设 `def.geometry`，通用几何系统仍为该 kind 运行，故自定义渲染器可注册空组由系统填充。

## `toolHints`

`toolHints?: ToolHint[]` 是注册表拥有的、注册放置或绘制工具活跃时显示的浮动辅助来源。

```ts
type ToolHint = {
  key: string
  label: string
}
```

标签简短、面向动作。优先默认引导式建造语言：除非用户在手势中按住 Shift，吸附、角度增量、引导与校验均活跃。`Shift` 提示应以用户术语描述绕过，如 `Free angle`、`Free place` 或 `Bypass guided constraints`。

`HelperManager` 经 `RegisteredToolHelper` 渲染 `def.toolHints`，活跃 Shift 状态可更新行以显示当前绕过引导约束。Select 模式不由节点定义拥有，其辅助从选择状态、选中节点移动/旋转能力与按住修饰键单独派生。

## 陷阱

### `<GeometrySystem>` 不得变更 `group.position` / `group.rotation`

`ParametricNodeRenderer` 经 JSX 绑定 `<group position={liveTransform?.position ?? node.position}>` 及匹配旋转。React 仅当底层值变化时重应用 prop。若几何系统在重建后命令式将 `group.position` 归零 — 如遗留 per-kind system 曾做的 — R3F 无理由下一 tick 重渲染，组留在原点。症状：几何重建时（移动提交、尺寸变更、涂刷）节点视觉上跳到 `(0, 0, 0)`。

契约现已相反：构建器产生局部空间子级；渲染器拥有变换；system 仅交换子级。

### 用 `userData.__fromGeometry` 标记几何构建子级

注册 `<group>` 可托管**两类**子级：几何构建器创建的 mesh（板、柱、隔板）与 React 渲染的托管节点（重父到货架表面的 item）。重建时 system 必须仅销毁上一几何遍 — 销毁 React 挂载子级会在挂载中途撕出 mesh，使托管节点仍在场景状态但不可见。症状：将 item 拖到货架上后 item 消失且永不回来。

`<GeometrySystem>` 为构建器返回的每个子级打 `userData.__fromGeometry = true`，`disposeChildren` 仅移除/销毁带标记的子级。向注册组命令式添加子级的自定义 system 若可能有托管子级须遵循相同约定。

### 预览在变更材质前必须克隆

`def.preview` 通常调用 kind 几何构建器，然后遍历结果 mesh 设 `material.transparent = true; material.opacity = 0.5` 做幽灵外观。若构建器在模块作用域缓存材质 — shelf、item 及多数缓存友好 kind 在 `material` / `materialPreset` 上键控 — 场景中该 kind 每个已提交实例共享一材质实例。在预览中变更会将对所有使用默认材质的真实节点泄漏半透明；放置货架透视、放置 item 失去不透明度等。

修复是在预览中克隆、变更克隆、将 `mesh.material` 重赋为克隆。卸载时仅销毁克隆 — **从不**销毁构建器返回的原始，其他节点仍引用。`nodes/src/shelf/preview.tsx` 为参考实现。

### 宿主 kind 须在 schema 上有 `children` 字段

若 kind 声明 `relations.hosts: [...]`，在 schema 上加 `children: z.array(...).default([])`。`useScene.createNode(child, parentId)` 写 `child.parentId = parentId` **并**将 `child.id` 追加到 `parent.children`。无该字段，父侧写入无操作 — `<ParametricNodeRenderer>` 的 `n.children.map(...)` 无物可挂载，宿主渲染器看不到新子级。症状：托管节点活在 `useScene.nodes` 但无 React 挂载，宿主树侧栏为空，3D 场景在宿主应拾取处无物。

迁移重要：若 kind 在托管添加前已发布，在 `migrateNodes` 中修补现有节点，使渲染器读取前每个加载场景的 `Array.isArray(node.children)` 成立。

## 能力参考

### `capabilities.roofAccessory`

将 kind 标记为屋顶段挂载配件（chimney、dormer、skylight、solar-panel、ridge-vent、box-vent）。存在告诉查看器屋顶合并循环两件事：

1. **脏级联。** 配件变脏（移动/缩放/重父）时，宿主段的父屋顶排队重合并，使合并壳用更新切割重新 CSG。合并循环清除配件脏位并排队父屋顶。
2. **可选 CSG 切割。** 设 `buildCut` 时，合并循环从宿主段 shin/deck/wall brush 减去返回几何。返回几何须为**段局部**；查看器处理顶点焊接、材质组附加与 `three-bvh-csg` brush 包装，使 core 无 three-bvh-csg 依赖。

```ts
type RoofAccessoryConfig = {
  buildCut?: (node: AnyNode, hostSegment: AnyNode) => BufferGeometry | null
}
```

为**穿透**屋顶的 kind 设 `buildCut`（skylight、dormer）。**坐在顶上**的 kind（vents、solar panels）声明能力而无 `buildCut` — 级联仍触发但不跑 CSG 切割。

```ts
// skylight — cuts through the roof
capabilities: {
  roofAccessory: {
    buildCut: (node, hostSegment) => buildSkylightRoofCut(node, hostSegment),
  },
},

// box-vent — sits on top, no cut needed
capabilities: {
  roofAccessory: {},
},
```

---

### `capabilities.paint`

Per-kind 涂刷分派。使编辑器 `selection-manager` 经通用分派器路由涂刷悬停/点击/预览，而非为每个可涂刷 kind 加 `if (node.type === '<kind>')` 分支。

能力拥有四个决策：

1. **`resolveRole`** — 指针点击的逻辑表面。当面不应涂刷时返回 `null`（室内槽、斜法线等）。
2. **`buildPatch`** — 点击时提交的节点更新部分。
3. **`applyPreview`** — 对 mesh 子树应用预览材质并返回清理回调。mesh 尚未挂载时返回 `null`；编辑器回退到不允许光标。
4. **`getEffectiveMaterial`** *（可选）* — 读角色当前有效材质，遍历任何父回退链。驱动颜色选择器当前值指示。

```ts
type PaintCapability = {
  resolveRole: (args: PaintResolveArgs) => string | null
  buildPatch: (args: PaintPatchArgs) => Partial<AnyNode>
  applyPreview: (args: PaintPreviewArgs) => (() => void) | null
  getEffectiveMaterial?: (args: PaintEffectiveMaterialArgs) => {
    material: MaterialSchema | undefined
    materialPreset: string | undefined
  } | null
}
```

在 `definition.ts` 旁 `paint.ts` 实现能力。保持纯 — 无 `useScene`、无 store 变更。参考实现：`packages/nodes/src/chimney/paint.ts`（body/top 分割）、`packages/nodes/src/wall/paint.ts`（内外 + 基于法线消歧）。

```ts
capabilities: {
  paint: chimneyPaint,  // imported from ./paint.ts
},
```

---

### `keyboardActions`

注册表驱动的 R / T 键处理器。想覆盖 R（顺时针旋转）或 T（逆时针旋转）击键的 kind 在 `NodeDefinition` 上设此字段，而非扩展 `use-keyboard.ts` 手写 `if/else` 链。

```ts
type KeyboardActions = {
  r?: KeyboardAction  // R / Shift+R primary action
  t?: KeyboardAction  // T / Shift+T secondary action
}

type KeyboardAction = {
  /**
   * Return false to fall through to the editor's default rotation
   * behaviour. Use this to short-circuit the action for non-operable
   * type variants (e.g. a fixed skylight should rotate, not toggle).
   */
  appliesTo: (node: AnyNode) => boolean
  /**
   * Execute the action. The editor handles preventDefault and the
   * shared sfx; only touch scene / interactive state here.
   */
  run: (node: AnyNode) => void
}
```

```ts
// skylight — R toggles open/closed on operable types; T forces close
keyboardActions: {
  r: {
    appliesTo: (node) => node.type === 'skylight' && isOperableSkylightNode(node),
    run: (node) => toggleSkylightOpenState(node.id),
  },
  t: {
    appliesTo: (node) => node.type === 'skylight' && isOperableSkylightNode(node),
    run: (node) => closeSkylightOpenState(node.id),
  },
},
```

门与窗仍用 `use-keyboard.ts` 中遗留直接调用；迁移到此能力是后续工作。

---

## 另见

- [renderers.md](renderers.md) — 遗留渲染器模式（对自定义 `def.renderer` 的 kind 仍权威）。
- [systems.md](systems.md) — per-kind 系统、帧优先级排序与 core/viewer 拆分。
- [scene-registry.md](scene-registry.md) — `sceneRegistry` 如何按 ID 与类型索引节点。
- [plugin-authoring.md](plugin-authoring.md) — 外部插件与内置 `builtinPlugin` 的公开契约。
