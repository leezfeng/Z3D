# 插件创作

*供 Pascal 编辑器加载的外部节点包公共契约。*

适用范围：向编辑器交付 `Plugin` 的任何产物。

本文档描述**契约**，而非加载器实现。宿主调用点（`discoverPlugins()`）已就位；将其变为真实网络加载器是独立计划。

## Plugin 形态

插件是导出单一符号 — 清单 — 的 JS 对象：

```ts
import type { Plugin } from '@pascal-app/core'

export const myPlugin: Plugin = {
  id: 'acme:furniture-pack',
  apiVersion: 1,
  nodes: [
    couchDefinition,
    armchairDefinition,
    // ...
  ],
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 全局唯一。使用 `vendor:pack-name` 避免冲突。宿主将其视为不透明字符串。 |
| `apiVersion` | 是 | 当前为 `1`。不匹配时宿主抛错 — 有意通过 bump 破坏旧插件。 |
| `nodes` | 可选 | `AnyNodeDefinition` 数组。 |

完整示例见参阅 [plugin-authoring.md](plugin-authoring.md) 与 `@pascal-app/nodes` 内置实现。

相同形态驱动 `@pascal-app/nodes` 中的内置 `pascal:core` 插件 — 没有「内部」插件格式。内置可用的对第三方同样适用。

## `NodeDefinition` 可贡献的内容

插件的 `nodes` 数组是 v1 中唯一有意义的贡献点。每项为 `NodeDefinition<S extends ZodObject>`，由注册表打上 `kind`、`schemaVersion`、`schema`，并可任意组合：

- `defaults` — 新实例的初始字段值。
- `capabilities` — 框架消费的 `selectable` / `duplicable` / `deletable` / `surfaces` / `relations` 标志。
- `parametrics` — 自动派生的检查器 UI 形状（`fields` + 可选 `customPanel` 逃生舱）。
- `renderer` — 自定义 3D React 组件（GLB、drei、TSL — 退出 `def.geometry`）。
- `system` — 每帧工作（动画、脏级联、运行时状态）。
- `geometry` — 供通用 `<GeometrySystem>` 使用的纯 `(node, ctx) => Object3D`。
- `floorplan` — 供 2D 层使用的纯 `(node, ctx) => FloorplanGeometry`。
- `floorplanAffordances` / `floorplanMoveTarget` — 2D 拖拽处理器。
- `tool` / `affordanceTools` — 3D 放置与移动工具（懒加载组件）。
- `presentation` — 调色板/侧栏元数据（`label`、`icon`、`paletteSection` 等）。
- `mcp` — 供 AI 消费者使用的 MCP 工具描述。
- `relations` / `computeLevelData` — 兄弟查找 + 层级批量预计算。

三者组合模型见 [`node-definitions.md`](node-definitions.md)。

## 导入宿主包

插件从已发布的 `@pascal-app/*` 包导入 — 与内置相同的表面，peer-dependency 风格：

```ts
// Schemas, types, registry types
import {
  type AnyNode,
  type NodeDefinition,
  type Plugin,
  z, // re-exported from zod for schema authoring
} from '@pascal-app/core'

// Viewer-side primitives (lazy: only inside renderers / systems)
import { useNodeEvents, NodeRenderer } from '@pascal-app/viewer'

// Editor-side primitives (lazy: only inside `tool` / `affordanceTools`)
import { useDragAction, EDITOR_LAYER } from '@pascal-app/editor'
```

包是 **peer dependencies**，非普通 dependencies — 宿主应用拥有版本。插件若固定自己的 `@pascal-app/core` 副本会创建两个注册表并静默失败。（npm peer-dep 解析在安装时捕获。）

## 生命周期

```mermaid
graph TD
  Boot["App boot"] --> LoadBuiltin["loadPlugin(builtinPlugin)"]
  LoadBuiltin --> Discover["await discoverPlugins()"]
  Discover --> LoadEach["for each plugin: await loadPlugin(plugin)"]
  LoadEach --> Ready["Registry frozen for the session"]
```

v1 中 `loadPlugin` **仅追加**。热移除 kind 需要拆除场景中每个已挂载实例 — 超出范围。插件在启动时加载一次。

`registerNode` 在重复 `kind` 时抛错，因此两个插件都交付 `kind: 'couch'` 是启动时错误，而非静默覆盖。

## 发现：`setPluginDiscovery`

宿主在内置插件加载后调用 `discoverPlugins()`。默认实现返回 `[]`。交付外部插件的应用在引导模块求值**之前**替换它：

```ts
// In app boot, BEFORE `import './pascal-bootstrap'`
import { setPluginDiscovery } from '@pascal-app/core'
import { myPlugin } from '@acme/furniture-pack'

setPluginDiscovery(async () => {
  // Static import: bundled into the app.
  return [myPlugin]

  // Or fetch a manifest, dynamic-import each entry, etc.
  // const manifest = await fetch('/plugins.json').then(r => r.json())
  // return Promise.all(manifest.map(m => import(m.url).then(mod => mod.default)))
})
```

`setPluginDiscovery` 是全局的。调用两次会静默覆盖 — 与 bootstrap import 的顺序很重要。

## 宿主面板与项目安装

核心 `Plugin` 清单与渲染器无关。同时交付编辑器 UI 的插件单独导出 `EditorHostPanel`：

```ts
import type { EditorHostPanel } from '@pascal-app/editor'

export const myHostPanel: EditorHostPanel = {
  id: 'acme:furniture-pack:catalog',
  pluginId: 'acme:furniture-pack',
  label: 'Furniture pack',
  description: 'A curated furniture catalog.',
  creator: {
    name: 'Acme',
    url: 'https://acme.example',
  },
  pluginUrl: 'https://github.com/acme/pascal-furniture-pack',
  icon: { kind: 'iconify', name: 'lucide:armchair' },
  component: () => import('./catalog-panel'),
}
```

宿主用 `registerEditorHostPanel` 注册该面板。已注册插件出现在 Plugins 侧栏；场景图的 `installedPlugins: string[]` 控制哪些插件面板出现在项目图标轨。`defaultInstalled: true` 使第一方插件进入旧项目与新创建项目；Nature 今日使用此选项。

安装/卸载是项目级可见性操作。插件代码与节点定义在浏览器会话中保持加载（`loadPlugin` 仅追加），但未安装插件的面板、放置 UI、渲染器、系统与平面图输出被禁用。已有插件节点仍序列化在场景图中，重新安装后再次可见；卸载从不删除项目数据。

`creator` 与 `pluginUrl` 为可选管理元数据。在 Plugins 侧栏选择插件会打开其详情页，宿主显示该元数据与项目安装/卸载控件。

宿主面板在错误边界内懒加载挂载。使用宿主 CSS 变量，CSS 限定在插件内，不要写全局样式。

## 版本

`apiVersion: 1` 覆盖上述表面。宿主在移除或改变已有字段形状时 bump major。新可选字段不 bump。计划尽可能保持追加向后兼容 — bump 是逃生舱，非默认。

插件自身数据版本是各 `NodeDefinition` 上的 `schemaVersion`。宿主不迁移；插件的 `migrate(node, fromVersion)`（未来）处理自己的遗留持久化节点。

## 尚非插件贡献（目前）

- **材质** — 无 `plugin.materials` 槽位。在 `def.renderer` / `def.system` 内使用 `@pascal-app/viewer` 的 `createMaterial`。
- **平面图基元** — `FloorplanGeometry` 联合由宿主拥有。要绘制联合无法表达的内容，回退到 `def.renderer` 并通过其他 2D 挂载渲染（或提 issue）。
- **核心清单中的面板/侧栏 UI** — 宿主专用。对使用 `@pascal-app/editor` 的宿主单独导出 `EditorHostPanel`。
- **Store** — 插件创建自己的 Zustand store；不扩展 `useScene`、`useEditor` 或 `useViewer`。宿主 store 不是 v1 插件表面的一部分。
- **路由/页面** — 插件是可视化与交互代码，非完整应用表面。托管设置页属于应用。

边界有意保持狭窄以便契约可交付。每个「尚未」项是计划，非「永不」。

## 测试插件

`@pascal-app/nodes` 是内置参考实现。本地测试：

1. 将插件构建为普通 npm 包，`@pascal-app/*` 作为 peerDependencies。
2. 在消费内置的应用（`apps/editor` 最易）中，用 `setPluginDiscovery` 返回你的插件。
3. 开发模式 `[pascal:registry]` 控制台日志显示已加载插件 id + 节点数 — 即验证锚点。

宿主自身 parity 测试（`packages/nodes/src/index.test.ts`）断言每个 `AnyNode` 判别式有已注册 kind。插件贡献的 kind 不参与该测试（不在 `AnyNode` 中）；若在其他处维护手写联合，请自行添加等价测试。
