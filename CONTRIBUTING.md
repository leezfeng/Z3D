# 参与贡献

欢迎提交缺陷修复、新功能、文档改进与建议。

## 开始之前

### 前置要求

- [Bun](https://bun.sh/) 1.3+（或 Node.js 18+）

### 本地搭建

```bash
cd editor3D   # 进入本仓库根目录
bun install
bun dev
```

浏览器打开 **http://localhost:8302** 即可。

### 可选配置

复制 `.env.example` 为 `.env` 并填入 Google Maps API Key 以启用地址搜索；不配置亦可正常使用。

## 修改代码

### 代码风格

使用 [Biome](https://biomejs.dev/) 进行 lint 与格式化。提交前建议执行：

```bash
bun check        # 检查问题
bun check:fix    # 自动修复
```

### 项目结构

| 包 | 职责 |
|---------|-------------|
| `packages/core` | 场景模式、状态管理、系统 — 无 UI |
| `packages/viewer` | React Three Fiber 3D 渲染 |
| `packages/editor` | 编辑工具与 UI 组件 |
| `packages/nodes` | 内置节点定义与插件 |
| `apps/editor` | 完整编辑器应用（Next.js） |

重要规则：**`packages/viewer` 不得从 `apps/editor` 导入**。查看器为独立组件；编辑器行为通过 props/children 注入。

### 开发插件

新节点类型与侧栏面板可通过插件交付，而非直接改内置实现。参阅 `wiki/architecture/plugin-authoring.md` 了解 `Plugin` 契约与生命周期。

## 提交 Pull Request

1. 从 `main` 创建分支
2. 本地用 `bun dev` 验证
3. 运行 `bun check` 确保检查通过
4. 打开 PR，说明**改了什么、为什么**
5. 如有关联 issue，在描述中注明（例如「Fixes #42」）

### PR 建议

- 单次 PR 聚焦一个功能或修复
- 涉及 UI 的变更请附截图或录屏
- 不确定实现方向时，可先开 issue 讨论

## 报告缺陷

请尽量提供：复现步骤、预期与实际行为、环境（OS、Bun/Node 版本）、相关截图或日志。

## 功能建议

描述使用场景与期望行为即可；大型改动建议先讨论再实现。

## 架构相关变更

若改动涉及节点类型、工具、系统或 `packages/viewer` 边界，请先阅读 `wiki/architecture/README.md` 中对应页面，并遵守 `AGENTS.md` 中的分层约定。
