# Agent 开发说明

本仓库为 `@pascal-app/{core,viewer,editor,mcp}` 与独立编辑器应用的 monorepo，可作为 npm 包被其他项目引用。

## 仓库结构

| 路径 | 用途 |
|---|---|
| `packages/core` | 场景图、节点模式、仓库、事件总线、核心系统 — 纯逻辑，无 Three.js |
| `packages/viewer` | 独立 3D 画布：渲染器、查看器系统、展示状态 |
| `packages/editor` | 编辑器 UI 组件，供独立应用与嵌入方复用 |
| `packages/mcp` | MCP 服务端与场景存储适配 |
| `apps/editor` | 独立编辑器应用 — 组合 viewer + editor + tools |

## 查阅入口

- **架构规则** — `wiki/architecture/`（按需阅读；索引见 `wiki/architecture/README.md`）
- **Skills（工作流）** — `.agents/skills/<name>/SKILL.md`。`.claude/skills/`、`.cursor/skills/`、`.codex/skills/` 为指向 `.agents/skills/` 的符号链接
- **人类可读说明** — `README.md`、`SETUP.md`、`CONTRIBUTING.md`

`CLAUDE.md`、`GEMINI.md`、`.github/copilot-instructions.md` 为本文件的符号链接。Codex 直接读取本文件。

## 分层边界（必读）

- **`packages/core`** 拥有领域数据与纯逻辑。不得导入 Three.js、`packages/viewer`、`apps/editor`、渲染/UI 概念、工具、模式、阶段，或平面图/涂刷预览等视图专用概念。
- **`packages/viewer`** 拥有独立 3D 画布、渲染器、查看器系统与真实展示状态。不得感知 `useEditor`、编辑器工具、阶段、模式、涂刷模式、平面图状态或编辑器专用展示词汇。
- **`apps/editor`** 拥有编辑体验：工具、`useEditor`、面板、平面图辅助、涂刷模式、快捷键、命令面板、操作菜单、光标徽章与编辑器专用叠加层。编辑器能力通过 `<Viewer>` 的 props 与 children 注入。

细节与示例见 `wiki/architecture/layers.md`、`viewer-isolation.md`、`systems.md`、`renderers.md`、`tools.md`。

## 架构敏感变更前

**写代码前**阅读 `wiki/architecture/` 中相关页面。最低要求：

- 新增节点类型 → `node-schemas.md`、`renderers.md`、`systems.md`
- 新增工具 → `tools.md`、`spatial-queries.md`、`events.md`
- 新增/修改放置或移动交互 → `tools.md`（「2D ↔ 3D 行为一致」：适用行为须在 2D/3D 对应文件中同时存在，同一 PR 内移植）
- 新增系统 → `systems.md`、`scene-registry.md`
- 改动 `packages/viewer` → `viewer-isolation.md`、`layers.md`
- 涉及选择 → `selection-managers.md`、`scene-registry.md`、`events.md`

## 审查 PR 时

调用 `review-architecture` skill（`.agents/skills/review-architecture/SKILL.md`）。它会加载所需架构页、获取 diff、按层分类新文件并按严重程度报告。

## 操作规则

- 编辑前读完整文件；规划后一次性完成编辑。
- 用户纠正你时，停下并重新阅读其消息。
- 连续两次工具失败后换思路。
- 不要引入向后兼容垫片、死代码或推测性抽象。
- 注释仅解释非显而易见的**原因**。
