# 竖向模型

*建筑如何叠层：存储的层级高度、平面约束的墙/顶面、楼板放置与厚度、支撑宿主，以及保持一致的钳制规则。*

适用范围：读写竖向几何的一切 — 层级、墙、楼板、顶棚、楼梯、围栏、地面放置物品。

一句话不变量：

> 普通平面约束的墙顶固定在层级平面上。在地形或其他抬升支撑上绘制的墙通过物化该高度并从选举基底平移墙体，保留幽灵体高度。可选地形填充仅向下延伸底部；从不改变创作墙高或顶面。

**源码**：`packages/core/src/services/storey.ts`、`packages/core/src/systems/wall/wall-top.ts`、`packages/core/src/systems/slab/slab-support.ts`、`packages/core/src/systems/stair/stair-rise.ts`、`packages/core/src/store/use-scene.ts`（迁移 Pass 3）

## 存储真相

| 字段 | 含义 | 缺失表示 |
|---|---|---|
| `level.height` | 层高（米），楼面到楼面。层级世界 Y = 按 `level` 序数排序的各建筑存储高度前缀和（`getLevelElevations`）。 | 未迁移遗留数据（加载后不应再出现；迁移会写入）。消费者回退 `DEFAULT_LEVEL_HEIGHT`（2.5）。 |
| `wall.height` | 显式体高度（半墙、女儿墙，或抬升支撑草稿上须保持不变的幽灵高度）。地面宿主墙始终解析顶 = 选举基底 + 高度，含基准以下；其他遗留下沉支撑保留绝对顶约束。 | **平面约束**（普通基准放置默认）：顶跟随 `getWallPlaneTop` — `min(层高, 跨度上最低覆盖楼板底面)`。 |
| `ceiling.height` | 显式自定义高度，写入时钳制到边界。 | **跟随层级**：实时解析为 `getCeilingClampBound` = `min(层高, 覆盖底面) − 0.01`。 |
| `slab.elevation` | 行走面（顶面），层级局部。 | 默认 0.05。 |
| `slab.thickness` | **向下**生长：实体占据 `[elevation − thickness, elevation]`。 | 默认 0.05。 |
| `slab.recessed` | 凹进意图：开口壳，地面为 `elevation`，檐口为 `recessedRimElevation`。不参与「覆盖」查询与墙面采纳。 | 实心楼板。 |
| `slab.recessedRimElevation` | 抬升/下沉凹进的可选檐口锚点。相对预设改深度时保留该锚点。 | 层级平面（`0`），保留遗留泳池。 |
| `slab.fillToTerrain` | 在实心楼板固定底面下增加沿地形周界的基础。行走面与创作结构厚度保持水平。 | 无地形基础。 |
| `supportSlabId` | 墙与所有地面放置 kind 上持久化的支撑宿主。仅在重叠支撑标高不一致时于提交写入；`'ground'` 哨兵将裸地钉在甲板下。 | 按查询选举支撑（墙为覆盖选举，物品为 footprint 最大）。 |
| `wall.supportOffset` | 相对选举支撑的可选层级局部增量。地形墙链用它使各段落在首点构造平面上而只存一个数，从不存地形采样。 | 零偏移：墙直接落在选举楼板或雕塑地面上。 |
| `fence.supportOffset` | 相对围栏楼板宿主或层级平面的可选层级局部增量。平移整段围栏同时保留高度。 | 零偏移：围栏直接落在宿主或层级平面上。 |
| `wall.fillToTerrain` | 从创作基底向下延伸到地形，左右面独立采样。墙体高度与顶不变。 | 固定基底，无地形填充。 |
| `stair.deckSlabId` | 目标甲板：rise 实时跟随 `deck.elevation − 楼梯自身选举基底`；附着时禁用 cutout 同步。 | 目标为层级。 |
| `stair.totalRise` | 显式自定义 rise（优先于一切）。 | 跟随：从甲板或所在层级派生；`syncStairRises` 使直跑段收敛到解析 rise。 |

两条 schema 规则保护上述语义：

- **有意义字段上不用 Zod 默认值。** `level.height`、`wall.height`、`ceiling.height`、`stair.totalRise` 为 `.optional()` 且无 `.default()` — 缺失即数据。创建点显式写入；`migrateNodes` 输出为 cast 而非 parse，schema 默认在遗留加载时本就不会物化。
- **Store 删除显式 `undefined` 键。** `updateNode(id, { height: undefined })` 移除键（见 `node-actions.ts` 的 `mergeNodeUpdate`）。遗留平面约束墙仍可省略 `height`；墙面板在启用地形填充前解析并物化当前体高度。顶棚与楼梯跟随模式继续由字段存在性派生 — 无持久化模式枚举。

## 解析辅助函数（使用这些，勿用 `?? 2.5`）

| 辅助函数 | 位置 | 解析 |
|---|---|---|
| `getStoredLevelHeight`、`getLevelElevations`、`getLevelAbove/Below` | `services/storey.ts` | 层高、按建筑叠层、邻居 |
| `getWallPlaneTop` | `services/storey.ts` | 平面约束墙顶：层高钳制到覆盖楼板底面，跨度采样含边界带重叠 |
| `resolveWallTop`、`resolveWallEffectiveHeight`、`MIN_WALL_HEIGHT` | `systems/wall/wall-top.ts` | 给定平面 + 选举基底的墙顶/有效高度 |
| `getWallBaseElevationForNodes`、`getWallEffectiveHeightForNodes` | spatial-grid manager | 含地形/支撑偏移的选举基底与体高度，供 UI 叠加 |
| `getCeilingClampBound`、`getCoveringSlabUndersideAt` | `services/storey.ts` | 顶棚边界；跨层覆盖查询（上层、非凹进楼板） |
| `resolveCeilingHeight` | `services/level-height.ts` | 顶棚有效高度（显式或跟随） |
| `resolveStairTotalRise`、`syncStairRises` | `systems/stair/stair-rise.ts` | 楼梯 rise 优先级 + 直跑收敛 |
| `computeWallSlabSupport`、`getSlabSupportForItem`、`getSupportCandidatesForFootprint` | `systems/slab/slab-support.ts` + spatial-grid manager | 支撑选举（渲染多边形、偏好宿主、可选 `maxElevation` 上限） |
| `resolveSlabPlacementElevation` | `systems/slab/slab-placement.ts` | 将实心楼板创作顶/厚度区间平移到捕获基底；凹进楼板保持相对层级 |
| `getSlabBaseElevation`、`applySlabBaseElevationChange`、`applySlabThicknessChange` | `nodes/slab/elevation-limit.ts` | 分离整体验底放置与固定基底厚度编辑 |
| `resolveFenceLiftElevation` | `nodes/fence/lift.ts` | 围栏楼板宿主标高加可选手动支撑偏移 |
| `clampSlabElevationForWalls` | slab-support + `nodes/slab/elevation-limit.ts` | 平面约束墙下钳制楼板顶 |

## 钳制规则（钳制，勿询问）

- 平面约束墙下的楼板将标高钳制到 `层高 − MIN_WALL_HEIGHT`（0.5）。
- 顶棚在写入时钳制（并通过空间检测向下反应）到 `min(层顶, 覆盖楼板底面) − 0.01`。
- 平面约束墙顶钳制到覆盖楼板底面 — 厚或齐平上层楼板会缩短其下墙体（Revit 贴楼层底，自动）。显式高度墙豁免。
- 实心楼板控件有互不重叠的契约：立方体平移占据区间同时保留 `thickness`；chevron 与面板厚度控件固定底面，通过同时写 `thickness` 与 `elevation` 移动行走面。面板标高平移体同时保留厚度。凹进单独存檐口，使地面/檐口/深度控件与预设相对同一锚点。
- 结构标高跟踪器移动参考基底，非体尺寸。楼板跟踪器移动底面并保留 `thickness`；墙跟踪器写 `supportOffset` 并物化当前体 `height`；围栏跟踪器写 `supportOffset` 并保留 `height`。凹进楼板保留独立檐口/深度控制。
- `getRenderableSlabPolygon` 中的墙面采纳仅适用于接地楼板（`elevation − thickness ≤ 0.01`，非凹进）— 悬空甲板保留绘制多边形且不作为接缝候选跳过。

## 指针决定的放置

网格事件与骑在幽灵标高上的平面相交，因此任何叠面决策须来自真实相机射线，而非平面命中：`getPointedSupportSurface` 返回最近合格表面与穿越点，支撑选举上限（`maxElevation`）与光标 XZ 均来自同一计算。指向甲板下选举地面；指向甲板顶选举甲板。墙绘制可额外包含朝上墙面、可堆叠物品与柱 mesh。这些节点顶命中冻结标量构造平面用于本次绘制；它们不是持久托管边，不随宿主后续编辑移动。提交持久化选举楼板/地面源加 `wall.supportOffset`。2D 平面图放置无相机射线，保持最大选举。

墙与楼板绘制共享水平构造平面解析器。楼板冻结首个吸附顶点的平面，后续顶点保持该水平面，提交时将创作竖向区间平移到捕获基底。从不将厚度或各顶点 draped 到地形。可选地形跟随是从固定底面向下的独立周界基础；从不改变楼板区间。凹进楼板保留显式檐口锚点。锁定的构造平面标记 `fixed-plane`，使世界 Y=0 的平面在后续指针移动时不会被误认为地形查询平面。

自动房间表面在每条边界墙同意单一基底与顶平面时从围合墙派生竖向放置。地面保持既定 0.05 m 行走面高于该基底；顶棚位于共同墙顶下 0.01 m。已有 `autoFromWalls` 表面在墙支撑偏移后续变化时协调。手动表面永不重写；混合标高围合保留现有/回退放置而非任选墙。自动楼板排除在此墙基选举之外，以免派生地面递归抬起自身墙再抬起自己。

## 加载迁移（永久位于 `migrateNodes` Pass 3）

因社区自动保存仅在首次加载后编辑后持久化，迁移须保留在 `migrateNodes`：

- 写入每个遗留层级的**精确**派生高度（默认遗留层存储 2.55 = 0.05 楼板 + 2.5 墙）— 从不吸附到预设。
- 按建筑压缩 `level` 序数，锚定零（非负 → 0,1,2…；负 → −1,−2… — 地下室保持地下室）。每次加载运行；幂等。
- 相对派生平面分类墙顶：`|plane − top| < 0.20` **严格** → 平面约束（移除 height 键）；否则显式（在缺 height 短墙上物化 2.5）。ε 由生产普查校准：存在有意 0.20 短墙且不得吸附。
- 在边界 ε 内的顶棚（及所有 `autoFromWalls` 顶棚）丢弃 height → 跟随模式；楼梯丢弃遗留盲目 `totalRise: 2.5`。二者均在场景为遗留（某层缺 `height`）时门控。
- 楼板 `thickness := elevation`（字节相同占据区间，含退化零）；负标高泳池变为 `recessed: true`，标高不变。

## 陷阱

- **序数有语义。** `level < 0` 渲染为「Basement N」；`level === 0` 为地面层查找。无零锚点勿重编号。
- **边界几何。** 自动楼板从墙中心线派生多边形，墙/顶钳制采样恰在多边形边上 — 始终用含边界的带重叠辅助（`wallOverlapsSlabFootprint`、`slabCoversPoint`），这些路径勿用原始射线 point-in-polygon。
- **直楼梯从存储段高度构建**，非解析 rise — 任何 rise 变化须经 `syncStairRises`（由 `StairOpeningSystem` 应用，历史暂停，store 更新后一个微任务以便空间网格稳定）。
- **响应性显式。** `level.height` 变化弄脏该层墙/楼梯/顶棚/围栏；楼板变化弄脏同层重叠支撑、下层墙/顶棚及附着甲板的楼梯。每次实时地形涂抹通过 `spatial-grid-sync.ts` 中瞬态 `useLiveTerrain` 订阅弄脏地面宿主结构与 `fillToTerrain` 墙/楼板；场景图与撤销历史仅在笔画提交时写一次。结束或取消笔画运行相同清扫以使依赖落回持久字段。楼板手柄复用楼板变化依赖辅助做实时预览。新消费者读取这些边界时，在那里接线其脏规则。
- **宿主生命周期。** 删除楼板在同一撤销提交中从幸存者剥离 `supportSlabId`/`deckSlabId`；宿主仅重塑消失则静默回退，楼板返回时恢复。
- **克隆路径不同。** `clone-scene-graph.ts` 重映射 `supportSlabId`/`deckSlabId`；编辑器剪贴板（`scene-clipboard.ts`）有意不重映射（重新选举）；房间放置重映射（私有仓库 `room-placement.ts`）。添加新克隆/实例化路径时，重映射两字段。

## 按决策推迟（见私有仓库计划归档）

持久 Room 身份、部分层导航、楼板参考面枚举、吊顶与倾斜地形的场地基准在 `plans/` 中有命名门控 — 均不阻塞本模型。甲板以目录房间/预设交付；一步夹层/阳台工具已移除（代码保留于编辑器 `e30042db`）。
