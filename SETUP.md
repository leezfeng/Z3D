# 环境搭建

## 前置要求

- [Bun](https://bun.sh/) 1.3+（或 Node.js 18+）

## 快速开始

```bash
bun install
bun dev
```

编辑器默认在 **http://localhost:8302** 运行（端口可在环境变量或 `apps/editor` 配置中调整）。

## 环境变量（可选）

如需使用，将 `.env.example` 复制为 `.env`：

```bash
cp .env.example .env
```

| 变量 | 是否必需 | 说明 |
|----------|----------|-------------|
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | 否 | 启用编辑器中的地址搜索 |
| `PORT` | 否 | 开发服务器端口（部分脚本默认 3002；本仓库 `apps/editor` 常用 8302） |

不配置任何环境变量也可完整使用编辑器核心功能。

## 单体仓库结构

```
├── apps/
│   └── editor/          # Next.js 编辑器应用
├── packages/
│   ├── core/            # @pascal-app/core — 场景模式、状态、系统
│   ├── viewer/          # @pascal-app/viewer — 3D 渲染
│   ├── editor/          # 编辑工具与 UI 组件
│   ├── nodes/           # 内置节点定义
│   └── mcp/             # MCP 服务端
└── tooling/             # 构建与发布工具
```

## 常用脚本

| 命令 | 说明 |
|---------|-------------|
| `bun dev` | 启动开发服务器（根目录推荐） |
| `bun build` | 构建全部包 |
| `bun check` | Biome 检查格式与 lint |
| `bun check:fix` | 自动修复格式与 lint |
| `bun check-types` | TypeScript 类型检查 |
| `bun run clean:cache:win` | 清理 Next/Turbo/构建缓存（Windows） |

## 更多文档

- 项目概览：[README.md](./README.md)
- 中文用户手册：[docs/guides/USER_GUIDE.zh-CN.md](./docs/guides/USER_GUIDE.zh-CN.md)
- 参与贡献：[CONTRIBUTING.md](./CONTRIBUTING.md)
- 架构说明：[wiki/architecture/README.md](./wiki/architecture/README.md)
