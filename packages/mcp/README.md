# @pascal-app/mcp

面向 3D 编辑器的 Model Context Protocol（MCP）服务端。可从任意兼容 MCP 的 AI 宿主驱动 `@pascal-app/core` 场景图。

服务端在 Bun 下无头运行，无需浏览器、WebGPU、React 或外部数据库。将编辑器 UI 使用的场景变更（创建墙、放置物品、开洞、撤销等）暴露为 MCP 工具、资源与提示。

## 安装

```bash
bun add @pascal-app/mcp
```

`@pascal-app/core` 为对等依赖；Bun workspace 会自动解析。MCP CLI 建议在 Bun 下运行。

## 快速开始

通过 stdio 一行启动：

```bash
bunx pascal-mcp
```

从磁盘加载初始场景：

```bash
pascal-mcp --stdio --scene ./my-scene.json
```

在本地回环 HTTP 暴露：

```bash
pascal-mcp --http --port 8787
```

绑定非回环地址需 bearer token：

```bash
PASCAL_MCP_HTTP_TOKEN="$(openssl rand -hex 32)" \
  pascal-mcp --http --host 0.0.0.0 --port 8787 --cors-origin https://editor.example
```

## 本地场景存储

通过 MCP 保存的场景位于本地 SQLite 数据库，默认路径：

```text
~/.pascal/data/pascal.db
```

通过 `PASCAL_DATA_DIR` 让 MCP 与编辑器共用数据目录；通过 `PASCAL_DB_PATH` 指定精确数据库路径。存储使用 WAL 与事务版本检查，多进程可读写同一场景库。

开发时两侧使用相同数据目录：

```bash
# 终端 1：启动编辑器
PASCAL_DATA_DIR="$HOME/.pascal/data" bun run dev

# 终端 2 或 MCP 宿主：启动 MCP
PASCAL_DATA_DIR="$HOME/.pascal/data" bun packages/mcp/dist/bin/pascal-mcp.js
```

## 与编辑器的实时同步

当编辑器与 MCP 共用 `PASCAL_DATA_DIR` 时，对已加载场景的 MCP 变更会写入 SQLite 并记录到 `scene_events` 流。编辑器页面通过 `/api/scenes/:id/events`（SSE）订阅，浏览器中打开的标签页可随 Agent 编辑应用场景快照。

流程：

1. 在编辑器中打开或创建场景并保存到本地库。
2. 通过 MCP 的 `load_scene` 加载该场景。
3. 使用 `create_room`、`add_door`、`furnish_room`、`create_wall`、`place_item`、`set_zone` 等工具变更场景。

每次变更前会版本检查；若浏览器或其他进程已保存较新版本，工具返回 `live_sync_version_conflict`，需先 `load_scene` 再继续。

## Claude Desktop 配置

编辑 `~/Library/Application Support/Claude/claude_desktop_config.json`（macOS）或 `%APPDATA%\Claude\claude_desktop_config.json`（Windows）：

```json
{
  "mcpServers": {
    "editor-mcp": {
      "command": "bunx",
      "args": ["pascal-mcp"],
      "env": {
        "PASCAL_DATA_DIR": "/Users/you/.pascal/data"
      }
    }
  }
}
```

若 `bunx` 不在 PATH 中，将 `command` 设为 `bun` 的绝对路径，并在 `args` 中传入构建好的 `dist/bin/pascal-mcp.js`。

## Claude Code 配置

CLI：

```bash
claude mcp add editor-mcp bunx pascal-mcp
```

或在仓库根目录 `.mcp.json`：

```json
{
  "mcpServers": {
    "editor-mcp": {
      "command": "bunx",
      "args": ["pascal-mcp"],
      "env": {
        "PASCAL_DATA_DIR": "/Users/you/.pascal/data"
      }
    }
  }
}
```

本地 workspace 测试（发布前需先 build）：

```json
{
  "mcpServers": {
    "editor-mcp": {
      "command": "bun",
      "args": ["/absolute/path/to/editor/packages/mcp/dist/bin/pascal-mcp.js"],
      "env": {
        "PASCAL_DATA_DIR": "/Users/you/.pascal/data"
      }
    }
  }
}
```

## Codex CLI 配置

```bash
codex mcp add editor-mcp --env PASCAL_DATA_DIR="$HOME/.pascal/data" -- bunx pascal-mcp
```

本地测试：

```bash
bun run --cwd packages/mcp build
codex mcp add editor-mcp-dev \
  --env PASCAL_DATA_DIR="$HOME/.pascal/data" \
  -- bun "$PWD/packages/mcp/dist/bin/pascal-mcp.js"
```

写入 `~/.codex/config.toml` 的条目类似：

```toml
[mcp_servers.editor-mcp-dev]
command = "bun"
args = ["/absolute/path/to/editor/packages/mcp/dist/bin/pascal-mcp.js"]

[mcp_servers.editor-mcp-dev.env]
PASCAL_DATA_DIR = "/Users/you/.pascal/data"
```

## Cursor 配置

在 Cursor `settings.json` 中：

```json
{
  "mcp.servers": {
    "editor-mcp": {
      "command": "bunx",
      "args": ["pascal-mcp"],
      "env": {
        "PASCAL_DATA_DIR": "/Users/you/.pascal/data"
      }
    }
  }
}
```

## 程序化嵌入

在自有 Bun 进程中使用内存传输嵌入服务端，适合 Agent 框架与测试：

```ts
import { createPascalMcpServer, SceneBridge } from '@pascal-app/mcp'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'

const bridge = new SceneBridge()
bridge.loadDefault()
const server = createPascalMcpServer({ bridge })

const [srvT, cliT] = InMemoryTransport.createLinkedPair()
const client = new Client({ name: 'my-agent', version: '0.1.0' })
await Promise.all([server.connect(srvT), client.connect(cliT)])

const tools = await client.listTools()
console.log('available tools:', tools.tools.map((t) => t.name))

const scene = await client.callTool({ name: 'get_scene', arguments: {} })
console.log(scene)
```

可编译示例见 [`examples/embed-in-agent.ts`](./examples/embed-in-agent.ts)。

## 坐标约定

场景为**右手系**：**X 与 Z 为地面平面，Y 向上**。长度为**米**；旋转为**弧度**，存为欧拉 `[x, y, z]`。

**平面 → 世界。** 二维点均为楼层/建筑局部地面坐标 `[x, z]`，包括 `wall.start`/`end` 及 `slab`、`zone`、`ceiling` 的 `polygon`/`holes`。默认建筑变换下，世界坐标为 `(x, y, z)`，第二分量是世界 Z（深度），不是「向上」。

垂直 `y` 从所属楼层的堆叠高度起算，再加元素自身高度；楼板另有绝对 `elevation`。

**在编辑器外计算坐标时请注意：** 各视口会在世界轴上叠加旋转；平面视图按用户视图旋转内容，3D 顶视吸附保留相机方位。以外部「Y=北、顶视」惯例编写的布局，在编辑器中可能相对源数据旋转。程序化几何建议用参考图锚点校验朝向。

演示见 [`examples/coordinate-conventions-demo.md`](./examples/coordinate-conventions-demo.md) 与 [`examples/coordinate-conventions-demo.json`](./examples/coordinate-conventions-demo.json)。加载 JSON：

```bash
pascal-mcp --stdio --scene examples/coordinate-conventions-demo.json
```

**墙附着坐标**为墙局部，非平面坐标。门/窗的 `position[0]` 及墙目标上 `place_item` 的 `position[0]` 为沿墙米数。

## 工具

输入输出均经 Zod 校验。变更工具由 Zundo 记为单步可撤销操作。

| 名称 | 用途 | 主要输入 | 输出 |
| --- | --- | --- | --- |
| `get_scene` | 返回完整场景图 | — | `{ nodes, rootNodeIds, collections }` |
| `get_node` | 按 id 获取节点 | `{ id }` | 节点或 `InvalidParams` |
| `describe_node` | 节点摘要（祖先、子节点数、属性） | `{ id }` | 摘要对象 |
| `find_nodes` | 按类型/父/区域/楼层筛选 | `{ type?, parentId?, zoneId?, levelId? }` | `{ nodes }` |
| `list_levels` | 列出楼层 | — | `{ activeSceneId, levels[] }` |
| `get_level_summary` | 单层紧凑摘要 | `{ levelId? }` | 计数与列表 |
| `get_walls` | 楼层墙体及门窗子节点 | `{ levelId? }` | `{ levelId, walls[] }` |
| `get_zones` | 区域多边形与面积 | `{ levelId? }` | `{ levelId, zones[] }` |
| `measure` | 两节点间距离/面积 | `{ fromId, toId }` | 度量结果 |
| `search_assets` | 搜索内置物品目录 | `{ query, category? }` | `{ results, total }` |
| `create_story_shell` | 由 footprint 创建单层外壳（墙、可选楼板/顶棚） | 见参数 | 创建的 id |
| `create_stair_between_levels` | 创建楼梯及开洞 | 见参数 | 楼梯与开洞 id |
| `create_roof` | 创建屋顶 | 见参数 | 屋顶相关 id |
| `create_room` | 由多边形创建房间（区域、楼板、顶棚、墙） | 见参数 | 各 id 与面积 |
| `add_door` / `add_window` | 在墙上添加门/窗 | 见参数 | 门窗 id |
| `furnish_room` | 按房间类型布置家具 | 见参数 | 放置结果 |
| `apply_patch` | 批量 create/update/delete/move | `{ patches }` | `{ applied }` |
| `create_level` / `create_wall` / `place_item` | 创建楼层、墙、放置物品 | 见参数 | 新 id |
| `cut_opening` | 在墙上开洞 | 见参数 | `{ openingId }` |
| `set_zone` | 创建区域 | 见参数 | `{ zoneId }` |
| `duplicate_level` | 克隆楼层及子树 | `{ levelId }` | 新 id 列表 |
| `delete_node` | 删除节点（可级联） | `{ id, cascade? }` | `{ deletedIds }` |
| `undo` / `redo` | 撤销/重做 | `{ steps? }` | 步数 |
| `export_json` | 导出 JSON | `{ pretty? }` | `{ json }` |
| `export_glb` | 存根：需浏览器渲染器 | — | `not_implemented` |
| `validate_scene` / `verify_scene` | 校验场景 | — | 校验结果 |
| `check_collisions` | 碰撞与越界检测 | `{ levelId? }` | 碰撞列表 |
| `analyze_floorplan_image` | 从平面图提取墙/房间（需视觉采样） | `{ image }` | 提取结果 |
| `analyze_room_photo` | 从房间照片提取尺寸与设备（需视觉采样） | `{ image }` | 提取结果 |

视觉工具需要 MCP 宿主支持 sampling（`createMessage`）；不支持时返回 `sampling_unavailable`。

## 资源

| URI | MIME | 用途 |
| --- | --- | --- |
| `pascal://scene/current` | `application/json` | 完整场景快照 |
| `pascal://scene/current/summary` | `text/markdown` | 可读摘要 |
| `pascal://agent/guide` | `text/markdown` | Agent 构建流程与工具偏好 |
| `pascal://catalog/items` | `application/json` | 内置物品目录子集 |
| `pascal://constraints/{levelId}` | `application/json` | 楼层约束（楼板轮廓、墙多边形） |

## 提示（Prompts）

| 名称 | 参数 | 用途 |
| --- | --- | --- |
| `from_brief` | `{ brief, constraints? }` | 从文字需求生成 `apply_patch` 序列 |
| `iterate_on_feedback` | `{ feedback }` | 最小差异修改当前场景 |
| `renovation_from_photos` | 照片与目标 | 结合视觉工具与变更工具生成改造方案 |

## 限制

- `export_glb` 为 `not_implemented`，依赖 Three.js 渲染器。
- 视觉工具需宿主 sampling 支持。
- 内置 MCP 目录有意保持较小；宿主可扩展自有目录。
- 墙斜接、楼板三角化、CSG 等系统在编辑器 React 钩子中运行；无头模式不重生派生几何，但节点数据仍可完整操作。需要渲染几何时在浏览器中运行 `@pascal-app/viewer`。
- `loadAssetUrl` / `saveAsset` 仅浏览器可用；`asset://` 在 Node 中不可解析，需绝对 URL 或 `data:` URL。
- 无头模式下 `dirtyNodes` 可能累积；需要时可调用 `bridge.flushDirty()`。

## 开发

```bash
bun install
bun run --cwd packages/mcp build
bun test
```

端到端 smoke 测试：

```bash
bun run --cwd packages/mcp smoke
```

## 许可证

MIT
