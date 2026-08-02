# @pascal-app/nodes

查看器与编辑器的内置节点定义包。

## 安装

```bash
npm install @pascal-app/core @pascal-app/viewer @pascal-app/editor @pascal-app/nodes
```

本包将其余 React、Next.js、Three.js 与 UI 库声明为对等依赖；请按包管理器提示安装缺失的对等依赖。

## 用法

挂载查看器或编辑器前，加载一次 `builtinPlugin`：

```typescript
import { loadPlugin } from '@pascal-app/core'
import { builtinPlugin } from '@pascal-app/nodes'

await loadPlugin(builtinPlugin)
```

插件会注册内置模式、渲染器、几何构建、工具与系统。宿主可通过相同 `loadPlugin` API 加载更多插件。

React 应用中的启动顺序见 [`@pascal-app/viewer` 快速入门](../viewer/README.md#usage)。

## 许可证

MIT
