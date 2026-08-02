# 材质与主题（表面颜色）

节点表面如何获得颜色。适用范围：`packages/viewer/src/lib/{materials.ts,scene-themes.ts}`、各 kind 在 `packages/viewer/src/systems/<kind>/` 与 `packages/nodes/src/<kind>/` 中的材质逻辑，以及 `packages/viewer/src/store/use-viewer.ts` 中的外观状态。

## 各轴

外观是一组正交轴，均保存在 `useViewer` 中：

| 状态 | 取值 | 控制内容 |
|---|---|---|
| `shading` | `'solid' \| 'rendered'` | `solid` = `MeshLambertNodeMaterial`，无 SSGI/AO。`rendered` = `MeshStandardNodeMaterial` + SSGI/AO。 |
| `textures` | `boolean` | 有真实材质/预设的表面是否显示纹理。 |
| `colorPreset` | `'clay' \| 'white' \| 'mono' \| 'blueprint'` | 无纹理表面的按角色基础调色板。 |
| `sceneTheme` | 主题 id（`studio`、`mediterranean`、`night`、`verdant` 等） | 光照 + 背景 + 地面 + 按角色颜色着色。见 [场景主题](#场景主题)。 |
| `shadows` | `boolean` | 方向光阴影投射（始终开启的主光；见 `lights.tsx`）。 |
| `edges` | `'off' \| 'soft' \| 'strong'` | `post-processing.tsx` 中的屏幕空间描边（`lib/ink-edges.ts`）。 |

`shading`/`textures`/`colorPreset` 按上下文持久化；`shadingByContext` 使编辑器默认 `solid`、社区查看器默认 `rendered`。

## 表面角色

每个注册表 kind 可在其 `NodeDefinition`（`packages/core/src/registry/types.ts`）上声明一个 token：

```ts
surfaceRole?: 'wall' | 'floor' | 'ceiling' | 'roof' | 'joinery' | 'glazing' | 'furnishing'
```

`core` 仅存储 token — 不含颜色，且从不导入 three.js。该 token 使墙、楼板、柱等从同一调色板解析出*不同*颜色。

## 解析颜色

唯一真相源在 `packages/viewer/src/lib/materials.ts`：

```ts
resolveSurfaceColor(role, colorPreset, sceneThemeId?)
  // = getSceneTheme(sceneThemeId).clayTints?.[role]   // theme override, if any
  //   ?? PRESET_PALETTES[colorPreset][role]            // else the preset palette
```

`createSurfaceRoleMaterial(role, colorPreset, side?, sceneThemeId?)` 将其包装为带光照的 `MeshLambertNodeMaterial`，**按 `role-preset-side-sceneTheme` 缓存**。缓存键要求所有消费者传入 `sceneTheme` — 否则切换主题会返回过期的缓存材质。

## 规则：无纹理表面在两种模式下均按主题着色

这是重要不变量。表面仅在节点有显式 `materialPreset` 或 `material` 时才算「有纹理」。

- **`textures` 关闭** → 所有表面使用 `resolveSurfaceColor(role, …)`。
- **`textures` 开启** → 有纹理表面显示纹理；**无纹理表面仍使用 `resolveSurfaceColor`**（而非硬编码白/灰默认色）。

因此选择 Mediterranean 主题即可得到蓝屋顶与暖色墙面，无需动纹理开关。不存在「全白」模式 — 无纹理始终表示「按主题的角色色」。

### 各 kind 的接线位置

| Kind | 角色色的应用位置 |
|---|---|
| wall | `systems/wall/wall-materials.ts`（`getMaterialsForWall`），每帧由 `wall-cutout.tsx` 重新应用 |
| roof / roof-segment | `systems/roof/roof-materials.ts`（`getRoofMaterialArray`） |
| slab | `nodes/slab/geometry.ts`（`getSlabMaterial`） |
| ceiling | `nodes/ceiling/renderer.tsx` |
| generic registry kinds | `systems/geometry/geometry-system.tsx` → `applyDefaultSurfaceRole`（textures-off） |
| door / window | `systems/{door,window}/*-system.tsx` |
| stair / column / item / elevator | `nodes/<kind>/renderer.tsx` |

上述各处从 `useViewer` 读取 `shading`/`textures`/`colorPreset`/`sceneTheme`（或由 `GeometrySystem` 传入），**必须在材质缓存键与重建依赖数组中包含 `sceneTheme`**，否则切换主题不会重新着色。`GeometrySystem` 在任一值变化时将每个几何节点标为脏。

## 场景主题

`SceneTheme`（`lib/scene-themes.ts`）打包定义一种「外观」所需的一切：

| 字段 | 驱动 |
|---|---|
| `appearance: 'light' \| 'dark'` | 2D 场景 chrome — 画布背景、网格线颜色、测量标签/光标对比度。（**无**独立明暗切换；由主题拥有。） |
| `background` | 3D 背景，在 `post-processing.tsx` 中与无几何区域混合。 |
| `ground` | 场地地面填充（`nodes/site/renderer.tsx`）与无限地面遮挡平面（`viewer/ground-occluder.tsx`）。与 `background` 分离，使暗色主题有中等明度地面而非近黑。 |
| `lights` / `ambient` / `hemi` | 灯光组（`lights.tsx`）。一盏主光投射阴影。 |
| `toneMappingExposure` | 渲染器曝光。 |
| `clayTints?` | 叠在 `colorPreset` 之上的按 `SurfaceRole` 颜色覆盖（见 [解析颜色](#解析颜色)）。 |

编辑器 UI chrome 始终为暗色（固定 `document.body.classList.add('dark')`），与 `appearance` 无关。

## 添加主题

向 `SCENE_THEMES` 追加完整字段的 `SceneTheme`。`clayTints` 为 `Partial` — 省略的角色回退到当前 `colorPreset`。工具栏与社区叠加层上的主题选择器在 `background` 上以 `clayTints` 渲染 2×2 色块，至少填充 `wall`/`roof`/`floor`/`glazing` 以获得良好预览。

## 纹理世界尺度（UV 以米为单位）

每个程序化表面生成的 UV 以米为单位：1 UV 单位 = 1 m。

该约定由墙 `systems/wall/wall-system.tsx`（`ExtrudeGeometry`）、楼板 `systems/slab/slab-system.tsx`（`generatePositiveSlabGeometry`、`generatePoolGeometry`）、顶棚 `systems/ceiling/ceiling-system.tsx`、屋顶 `systems/roof/roof-system.tsx` 以及烟囱/老虎窗 `nodes/src/chimney/geometry.ts` 共享。

GLB 物品槽位遵循相同的约 1 UV 单位/m 创作约定，由槽位校验器的 UV 存在性检查与 [item-authoring](item-authoring.md) 中的 Blender 配方强制执行。这是创作要求，而非渲染时校正。

目录材质的 `repeat`（`packages/core/src/material-library.ts` 中的 `mapProperties.repeatX/repeatY`）因此是每材质的世界尺度设置：每平方米瓷砖数。

`repeat: 1` 表示 1 块/m，`0.4` 表示每 2.5 m 一块，`1.5` 表示 1.5 块/m。

Repeat 是材质属性，使用该材质的每个表面相同，从不按物品或按表面。自定义 repeat 是有意的材质尺度，而非按表面 hack。
