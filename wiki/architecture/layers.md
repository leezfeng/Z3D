# Three.js 图层

*Three.js 图层约定：各类对象所在图层及原因。*

适用范围：`packages/viewer/**`、`apps/editor/**`。

Three.js `Layers` 控制各相机与渲染通道可见的对象。用于将场景几何、编辑器辅助物与区域叠加层分到不同渲染桶，无需复制场景结构。

## 图层映射

| 常量 | 值 | 包 | 用途 |
|---|---|---|---|
| `SCENE_LAYER` | `0` | `@pascal-app/viewer` | 默认图层 — 常规场景几何 |
| `OVERLAY_LAYER` | `1` | `@pascal-app/viewer` | 编辑器叠加：Gizmo、移动手柄、工具预览、光标 mesh、吸附引导。独立通道合成于顶层 |
| `ZONE_LAYER` | `2` | `@pascal-app/viewer` | 区域地面填充与墙边线 — 独立后期通道合成 |
| `GRID_LAYER` | `3` | `@pascal-app/viewer` | 地面网格 — 在场景通道内渲染以正确深度遮挡 |
| `SHADOW_ONLY_LAYER` | `4` | `@pascal-app/viewer` | 仅投射阴影的几何：剖切/单层视图中隐藏屋顶/楼层。无颜色通道；仅太阳阴影相机启用。通过 `lib/shadow-only.ts` 按对象应用 |

`apps/editor` 暴露 `EDITOR_LAYER` 供编辑器辅助 mesh 使用；它**重导出** `OVERLAY_LAYER`（`EDITOR_LAYER === OVERLAY_LAYER`），使编辑器与查看器通道编号解耦但落在同一图层。

```ts
// 查看器代码
import { SCENE_LAYER, OVERLAY_LAYER, ZONE_LAYER, GRID_LAYER } from '@pascal-app/viewer'

// 编辑器代码（OVERLAY_LAYER 别名）
import { EDITOR_LAYER } from '@/lib/constants'
```

## 为何区域使用图层 2

区域使用半透明、`depthTest: false` 材质，须合成在场景之上且不进入 SSGI/TRAA。`post-processing.tsx` 中用仅启用 `ZONE_LAYER` 的 `zonePass` 合成，再手动混合到最终画面。这样区域不会污染 SSGI 深度/法线缓冲（透明面 AO 会错误），仍能正确叠在场景上。

## 为何叠加层使用图层 1（`OVERLAY_LAYER`）

Gizmo、手柄、工具预览须清晰如 UI — 不被屏幕空间描边或 SSGI/AO 污染。场景通道仅渲染 `SCENE_LAYER`（及下方 `GRID_LAYER`），叠加层不进其 MRT。专用 `overlayPass` 只渲染 `OVERLAY_LAYER`，在描边后合成；写入深度的叠加层仍被前方几何遮挡。

编辑器相机启用 `OVERLAY_LAYER`；缩略图生成器禁用它以保持导出干净。

## 为何网格单独使用图层 3（`GRID_LAYER`）

地面网格为平面、不写深度，须被墙/物体遮挡 — 只能与场景共享深度缓冲。因此在场景通道内渲染（`scenePass` 启用 `SCENE_LAYER` + `GRID_LAYER`），而非 overlay 通道。平面不会触发屏幕空间描边。缩略图相机也禁用 `GRID_LAYER`。

## 规则

- **禁止硬编码图层数字**，始终用命名常量。
- **四个图层常量属于 `@pascal-app/viewer`** — 渲染器职责。`apps/editor` 的 `EDITOR_LAYER` 为 `OVERLAY_LAYER` 别名。
- **区域 mesh 须设 `layers={ZONE_LAYER}`**，由 `zonePass` 拾取并排除于 `scenePass` 深度缓冲。
- **叠加/辅助 mesh 须设 `layers={EDITOR_LAYER}`**，顶层渲染、不进 ink/SSGI，缩略图相机不可见。
- **网格用 `GRID_LAYER`**，非 overlay，因需场景深度遮挡。
- **新增图层须同步更新本页**与后期处理管线。
