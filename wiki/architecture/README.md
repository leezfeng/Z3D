# 架构文档

涉及 `packages/core`、`packages/viewer`、`packages/editor`、`packages/mcp` 或 `apps/editor` 的代码规范。可从 `AGENTS.md` 与 `.agents/skills/review-architecture/SKILL.md` 按需阅读。

## 文档索引

| 页面 | 内容 |
|---|---|
| [layers](layers.md) | Three.js 图层常量、归属与渲染分离 |
| [systems](systems.md) | 核心与查看器系统架构 |
| [renderers](renderers.md) | `packages/viewer` 中的节点渲染器模式 |
| [node-definitions](node-definitions.md) | 注册表驱动节点类型的三要素组合（geometry / renderer / system） |
| [materials-and-themes](materials-and-themes.md) | 表面颜色：角色、预设、纹理轴与场景主题 |
| [item-authoring](item-authoring.md) | 目录物品 GLB 的内容约定：`slot_` 材质命名、`pascal_material` 扩展、`cutout` 保留网格等 |
| [plugin-authoring](plugin-authoring.md) | 外部插件公开契约：`Plugin` 结构、发现与生命周期 |
| [tools](tools.md) | 编辑器工具结构、2D↔3D 行为一致、操纵约束 |
| [measurements](measurements.md) | 测量数据、草稿归属、吸附与单位 |
| [interaction-scope](interaction-scope.md) | 交互状态机：`InteractionScope`、射线检测热集与叠加层矩阵 |
| [viewer-isolation](viewer-isolation.md) | 保持 `@pascal-app/viewer` 与编辑器解耦 |
| [selection-managers](selection-managers.md) | 双层选择（查看器 + 编辑器）、事件与大纲 |
| [scene-registry](scene-registry.md) | 全局节点 ID → Object3D 映射与 `useRegistry` |
| [spatial-queries](spatial-queries.md) | 放置校验（`canPlaceOnFloor`/`Wall`/`Ceiling`） |
| [node-schemas](node-schemas.md) | 节点类型的 Zod 模式与 `createNode`、`updateNode` |
| [vertical-model](vertical-model.md) | 楼层高度、墙/顶棚顶面、楼板放置与厚度规则 |
| [events](events.md) | 类型化事件总线 |
| [creating-rules](creating-rules.md) | 如何新增或更新本目录文档 |

## 架构审查阅读顺序

1. [layers](layers.md)、[systems](systems.md)、[renderers](renderers.md)、[tools](tools.md)、[viewer-isolation](viewer-isolation.md) — 每次审查必读。
   - 若涉及放置/移动/手柄/框选/涂刷或拾取行为，另读 [interaction-scope](interaction-scope.md)。
2. 其余页面按 diff 涉及范围按需阅读。
