# 更新日志

`@pascal-app/mcp` 的所有重要变更记录于此。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.1.0] - 2026-04-18

### 新增

- 初始发布。
- `SceneBridge` 无头适配器，配合 RAF polyfill，使 Zustand 与 Zundo 在 Node 中正常运行。
- 19 个 MCP 工具：场景查询（`get_scene`、`get_node` 等）、变更（`create_wall`、`place_item`、`apply_patch` 等）、undo/redo、`export_json`、`validate_scene` 等。
- MCP 资源：`pascal://scene/current`、`pascal://agent/guide`、`pascal://catalog/items` 等。
- 提示：`from_brief`、`iterate_on_feedback`、`renovation_from_photos`。
- stdio 与 HTTP 传输；本地 SQLite 场景存储。
- 视觉工具（需宿主 sampling）：`analyze_floorplan_image`、`analyze_room_photo`。

### 说明

- `export_glb` 为存根（依赖浏览器渲染器）。
- 内置 MCP 物品目录有意保持较小。
