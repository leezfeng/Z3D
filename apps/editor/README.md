# 编辑器应用（apps/editor）

本目录为独立 Next.js 宿主应用，组装 `@pascal-app/viewer`、`@pascal-app/editor` 等包，提供完整的 3D 建筑编辑体验。

## 快速开始

在仓库根目录执行（推荐）：

```bash
bun install
bun dev
```

浏览器访问 **http://localhost:8302**。

仅在本目录开发时：

```bash
cd apps/editor
bun run dev
```

## 说明

- 架构、核心概念、数据流等详见仓库根目录 [README.md](../../README.md)。
- 中文操作说明见 [docs/guides/USER_GUIDE.zh-CN.md](../../docs/guides/USER_GUIDE.zh-CN.md)。
- 本应用使用 `useEditor` 管理工具、面板等编辑器状态；场景与查看器状态分别由 `@pascal-app/core` 与 `@pascal-app/viewer` 提供。

## 关键路径

| 路径 | 说明 |
|------|------|
| `src/` / `components/` | 应用页面与组合逻辑 |
| `components/tools/` | 编辑器工具 |
| `store/` | 编辑器专用状态 |
