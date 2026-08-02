# 交互范围

*权威交互状态机（「脊柱」）— 单一 scope 描述「用户当前在做什么」。*

适用范围：`packages/editor/src/lib/interaction/**`、`packages/editor/src/store/use-interaction-scope.ts`。

在此之前，「用户现在在做什么？」从 7+ 个独立 `useEditor` 标志重新推导（`movingNode`、`placementDragMode`、`activeHandleDrag`、`curvingWall`、`curvingFence`、`editingHole`、`movingWallEndpoint`、`movingFenceEndpoint`）。每个叠加层与拾取点从不同子集推导行为，标志可漂移到非法组合（同时 moving + curving；拖拽结束后陈旧的 `movingNode`）。scope 将它们折叠为单一判别联合，使这些组合不可表示：scope 在任一时刻恰好是一种交互，`idle` 无载荷。

---

## 模型

`InteractionScope`（`lib/interaction/scope.ts`）是按 `kind` 的判别联合：

| `kind` | 载荷 | 含义 |
|---|---|---|
| `idle` | — | 无进行中的操作。唯一有意义进行选择/悬停拾取的状态。 |
| `placing` | `node`、`nodeId`、`nodeType`、`view`、`pressDrag` | 放置新节点（目录/预设/构建工具）。`node` 携带尚未提交的草稿；`pressDrag` = gizmo 按下拖拽（释放时提交）vs 点击放置。 |
| `moving` | `node`、`nodeId`、`nodeType`、`view` | 移动已有节点。 |
| `handle-drag` | `nodeId`、`handle` | 拖拽选中节点的缩放/平移/旋转手柄。 |
| `drafting` | `tool` | 点击连点的折线/多边形 kind 绘制（墙/围栏/楼板/…）。 |
| `reshaping` | `nodeId`、`reshape`、`driver`、`holeIndex?`、`endpoint?`、`index?`、`side?` | 重塑选中节点几何。`driver` 标识拥有预览与提交的交互体。 |
| `box-select` | — | 框选拖拽。 |
| `painting` | — | 材质涂刷应用。 |

`reshaping` 将端点/曲线/洞/边界/控制点/切线编辑归为单一 scope 的子状态 — 一个节点、一次进行中的重塑，「同时弯曲与编辑洞」不可表示。其 `driver` 为 `'tool' | 'floorplan'`：框架工具拥有工具驱动交互，平面图 affordance 拥有平面图驱动交互的完整预览/提交生命周期。driver 防止两个交互体为同一手势挂载。放置与移动使用 `view: '2d' | '3d'`。

### 辅助函数

- `isIdle(scope)` / `isActive(scope)` — `idle` vs 其他（`ActiveInteractionScope`）。
- `scopeNodeId(scope)` — scope 作用的节点，或 `null`。`drafting`/`box-select`/`painting`/`idle` 不针对单一已有节点。
- `isToolDrivenReshape(scope)` / `isFloorplanDrivenReshape(scope)` — 收窄重塑归属，仅匹配交互体挂载。
- `selectionEnabled(scope)` — 仅在 `idle` 时为 true。任何活跃交互期间指针属于该交互体，非选择其他对象；拾取扼点在此为 false 时不得将悬停/点击路由到选择。

---

## Store 契约

`useInteractionScope`（`store/use-interaction-scope.ts` 默认导出）是唯一所有者。任一时刻恰好一个 scope；唯一可写形状为 `InteractionScope`，无 setter 可留下半状态。

| 方法 | 行为 |
|---|---|
| `begin(scope: ActiveInteractionScope)` | 进入交互。若已有活跃交互则被替换（单一所有者，无生产者竞争）。 |
| `update(patch)` | 修补当前 scope 载荷。**在 idle 时忽略，且 patch 的 `kind` 与活跃 kind 不同时忽略** — 载荷更新不得改变正在运行的交互（用 `begin` 切换）。 |
| `end()` | 原子返回 idle。提交与取消均调用；写 vs 还原区分在交互体，不在此。 |
| `endIf(match)` | 仅当活跃 scope 满足 `match` 时返回 idle。 |

**原子结束不变量。** `end()` 一次写入将 scope 设回 `IDLE_SCOPE` — 交互载荷不能泄漏到交互结束之后（无陈旧 `nodeId`、无半清标志）。`endIf` 存在是因为 scope 目前由独立遗留标志清除驱动（见下）：清除一个标志（如围栏曲线）不得踩掉无关活跃 scope（如墙移动），故清除仅在其拥有 scope 时结束。

---

## 热集：交互期间哪些对象可被射线检测

`lib/interaction/hot-set.ts` 回答「活跃交互可瞄准哪些场景对象？」从不按交互手写 — 由节点 `asset.attachTo` 加候选是否暴露顶面派生。

`attachClassOf(attachTo)` 将附着折叠为三个 `AttachClass` 值：

- `wall` — `attachTo` 为 `wall` 或 `wall-side`。
- `ceiling` — `attachTo` 为 `ceiling`。
- `surface` — 其余一切（「地面物品」实为*表面承托*：落在地面**或**任意宿主顶面）。

`isPickableForAttach(placed, candidate)` 对附着类 `placed` 的节点，判定 `HotSetCandidate` 是否为有效宿主/表面：

- `wall` → 仅 `wall` 候选。
- `ceiling` → 仅 `ceiling` 候选。
- `surface` → 地面（`isFloorLike`），或任何 `exposesTop` 的候选（注册表 `capabilities.surfaces.top`）— 但**从不**顶棚挂载宿主。落地灯不得落在吊扇上；吊扇的 `attachClass` 为 `ceiling` 且作为宿主顶被排除（Track E）。

`isCandidateInHotSet(scope, placedAttachClass, candidate)` 提升到整个 scope：

- `idle` → `true`（选择/阶段过滤留在选择管理器；热集仅收窄*活跃*交互可瞄准的对象）。
- `placing` / `moving` → `isPickableForAttach`，或 `placedAttachClass` 为 `null` 时 `true`。
- 其他活跃 scope → `false`：场景中无放置目标，交互体自己的射线检测拥有指针。

`HotSetCandidate`（`type`、`isFloorLike`、`exposesTop`、`attachClass`）由调用方从候选节点及其注册表定义派生，使本模块纯且可单测，无需场景或注册表。

---

## 叠加层策略：scope 矩阵

`resolveOverlayPolicy(scope)`（`lib/interaction/overlay-policy.ts`）返回「Sims-light」叠加行为：默认关闭，活跃动作为可选开启。任何非 idle scope 期间，场景对象可见但不可拾取，DOM/HUD 叠加按干扰程度分级退让。

| 叠加层 | Idle | 任何活跃 scope |
|---|---|---|
| 区域标签 | 显示 | 隐藏（非主要编辑关注点） |
| 上下文徽章（悬停名称 pill） | 显示 | 淡化 + `pointer-events: none` |
| 冲突控件（其他对象手柄、浮动操作菜单） | 显示 | 隐藏 |
| 场景对象可拾取 | 是 | 否（热集拥有瞄准；保留上下文，不能抓错对象） |
| 活跃 affordance（幽灵、吸附引导、尺寸标签、活跃手柄） | 显示 | 显示 |
| 上下文控件 HUD 可交互 | 是 | 是（*就是*活跃交互自己的控件 — 免于 pointer-events 退让） |

策略为二元（`IDLE_POLICY` vs `ACTIVE_POLICY`），键为 `isActive`。

---

## 吸附模式与修饰键（统一模型）

吸附是持久、**按上下文**、始终可见的模式 — 非按住 Shift 绕过。
活跃 scope 选择*上下文*；该上下文当前模式选择*行为*。
无按 kind 的吸附开关。

- **上下文**（`lib/snapping-mode.ts`、`SNAP_PROFILES`）：`wall`（grid/lines/angles/off，默认 grid）、`item`（lines/grid/off，默认 lines）、`polygon`（grid/lines/off，默认 grid）。kind 通过声明 `NodeDefinition.snapProfile`（`'item' | 'structural'`）加入；`snapContextOf(scope × profile)` 映射 — **定方向**时（drafting / 端点拖拽）`structural` → `wall`（带角度），否则（平移/曲线）`structural` → `polygon`（无角度），`item` → `item`。无 profile → 无 chip。
- **单一读取路径。** 工具读 `isGridSnapActive()` / `isMagneticSnapActive()` / `isAngleSnapActive()`（`store/use-editor`）；网格步进为 `useEditor.getState().gridSnapStep`，门控于 `isGridSnapActive()`。
  它们经 `getActiveSnapContext()` → `snappingModeByContext[context]` 从 scope 解析模式。
- **修饰键。** Shift（点按）循环活跃上下文的模式；Ctrl（点按）循环网格步进；
  Alt（按住）为强制/自由（原始光标 + 越过无效提交；MEP 立管为竖向例外）。
  Shift **不是**吸附绕过。Alt **不是**吸附切换。放置延续（墙房间/单段、围栏连续/单段、点一次/重复）为独立按上下文模式，**C** 循环并在可点击 HUD chip 展示。
- **Chip 属于 scope。** 上下文 HUD 显示活跃上下文的模式，是唯一循环模式之处 — 因此想要 chip 的工具须在 `snapContextOf` 可解析的 scope 内运行（构建工具、`drafting`、`placing`/`moving` 或 `reshaping`）。

**已知遗留（触碰时迁移）。** 两种遗留修饰键模式早于本模型，未触碰处仍存在。**触碰**其一须迁移到上模型，勿扩展遗留路径：
1. **`event.shiftKey` 作吸附绕过且硬编码步进** — MEP 移动/端点工具（`packages/nodes/src/{duct-segment,pipe-segment,liquid-line,lineset,duct-fitting}/{move-tool,selection}.tsx`）。
   从定制 mover 打开 `moving` scope **不是**迁移 — `useMovingNode()` 读 scope，
   故 `tool-manager` 与其并排重挂载通用 `MoveRegistryNodeTool`（双路径 FPS/传送 bug）。在无全局 `moving`/`reshaping` scope 下解析模式；见计划双路径说明。
2. **`event.altKey` 作对齐绕过** — 屋顶/多边形/楼板 pointer-move 预览在 `components/editor/floorplan-panel.tsx` 及顶棚/楼板 `resolveSlabPlanPointSnap` / `resolveCeilingPlanPointSnap` 路径仍传 `event.altKey` 抑制 Figma 对齐。对齐须跟随磁吸模式（`bypass: !isMagneticSnapActive()`）。**已迁移（勿回归）：** 墙 + 围栏 drafting（3D `{wall,fence}/tool.tsx` 与 2D `use-floorplan-background-placement.ts` / `floorplan-panel.tsx` 路径），Alt 已释放给上链模式切换。

---

## 迁移状态（绞杀者无花果）

scope 是目标真相源，但遗留 `useEditor` 标志仍作为镜像存在，正按读者逐步退役。今日 scope **由**中央 `useEditor` setter 驱动 — `setMovingNode`、`setActiveHandleDrag`、`setCurvingWall`/`setCurvingFence`、`setEditingHole`、`setMovingWallEndpoint`/`setMovingFenceEndpoint`、`setMode`（涂刷）及框选工具。各 setter 调用 `begin`/`end`（及 `endIf`，独立标志清除不踩无关 scope）保持 scope 同步。

**贡献者：**

- 新交互通过 `useInteractionScope` 的 `begin(...)` / `end()` 添加，**勿**新增 `useEditor` 标志。
- 通过 scope 及其辅助（`isActive`、`scopeNodeId`、`selectionEnabled`）读「用户在做什么」，勿重组标志。新读者应消费 scope 以便遗留标志无读者后可删。
- 新附着行为在 asset 上设 `attachTo` — 热集零 per-kind 接线跟随。

---

## 规则

- **单一所有者，单一 scope。** 仅 `useInteractionScope` 写 scope，且仅经 `begin`/`update`/`end`/`endIf`。勿从私有标志组合重建交互状态。
- **单一重塑 driver。** 平面图驱动重塑由其平面图 affordance 预览并提交；工具驱动重塑由框架工具拥有。用 driver 门控交互体，二者不能作用于同一手势。
- **`end` 原子且无载荷。** idle 上勿留 `nodeId`/载荷；提交 vs 还原逻辑在 `end` 之前的交互体。
- **`update` 不能改 `kind`。** 切换交互是 `begin`，非 patch。
- **热集与叠加策略是 scope 的纯派生**（热集另加候选元数据）。勿在遗留标志上分支叠加/拾取 — 分支 scope。
- **勿新增 `useEditor` 交互标志。** 新交互走 scope。
- **吸附由模式驱动。** 经 `isGridSnapActive` / `isMagneticSnapActive` / `isAngleSnapActive` 读吸附状态（网格步进门控于第一个）；勿用 `event.shiftKey` / `modifiers.shiftKey` 绕过吸附，勿硬编码未门控网格步进。可吸附 kind 声明 `snapProfile`。Shift 循环模式；Alt 为强制/自由。
