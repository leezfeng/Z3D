# feat(mcp): 新增 `@pascal-app/mcp` — MCP 服务端

## 摘要

新增 workspace 包 `@pascal-app/mcp`（v0.1.0），将场景图（`@pascal-app/core`）暴露为 MCP **工具**、**资源**与**提示**，使兼容 MCP 的 AI 宿主可程序化读取、变更、保存与重开项目，含 Zod 校验、原子 patch、可撤销变更、多模态图像输入与本地 SQLite 持久化。

分支为本地优先：场景通过 SQLite 持久化到 `~/.pascal/data/pascal.db`；MCP CLI 使用 `bun:sqlite`，Next.js 编辑器服务端导入存储包时使用 `node:sqlite`。

## 动机

外部消费者除「嵌入 React 查看器」外，还需**无浏览器驱动场景** — AI Agent、CLI、后台服务或 IDE 插件。

## 功能概览

### 工具

| 工具 | 用途 |
|------|------|
| `get_scene` | 返回完整场景 JSON |
| `get_node` | 按 ID 获取节点 |
| `describe_node` | 人类可读摘要 |
| `find_nodes` | 按类型/父/楼层/区域筛选 |
| `measure` | 两节点间距离/面积 |
| `apply_patch` | 原子多操作 patch |
| `create_level` / `create_wall` / `place_item` | 创建楼层、墙、放置物品 |
| `cut_opening` | 墙上开洞 |
| `set_zone` | 创建区域 |
| `duplicate_level` | 深拷贝楼层子树 |
| `undo` / `redo` | 撤销/重做 |
| `export_json` | 导出 JSON |
| `validate_scene` / `verify_scene` | 校验场景 |

完整列表见 `packages/mcp/README.md`。

## 存储与同步

- 本地 SQLite + WAL
- 与编辑器共用 `PASCAL_DATA_DIR` 时可 SSE 同步

## 测试

```bash
bun run --cwd packages/mcp build
bun test
bun run --cwd packages/mcp smoke
```
