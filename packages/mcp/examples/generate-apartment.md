# 从需求生成两居室公寓

演示 MCP 宿主（Claude Desktop、Cursor 等）配置 `pascal-mcp` 后，用 `from_brief` 提示将文字需求转为具体场景。

## 用户需求示例

> 在西班牙建一套 80 m²、两室一卫的公寓。

宿主选择 **`from_brief`** 提示并填入：

```text
brief: "2-bedroom 1-bath apartment in 80 m² in Spain, open-plan living / kitchen"
constraints: "ceiling height 2.5 m"
```

## Agent 典型流程

提示要求从空场地开始，读取当前场景，逐步发出 `apply_patch`。

### 1. 检查当前场景

```json
// tool: get_scene
```

### 2. 创建楼层与外墙壳

使用 `create_story_shell` 或分步 `create_wall` 围合 footprint。

### 3. 划分房间

`create_room` 或 `set_zone` 定义卧室、客厅、厨卫。

### 4. 开洞与家具

`add_door` / `add_window`，`furnish_room` 或 `place_item`。

### 5. 校验与保存

`verify_scene`、`export_json`；与编辑器共用 `PASCAL_DATA_DIR` 时可在浏览器中打开同一场景。

## 要点

- 坐标为右手系，地面为 XZ，长度为米。
- 批量变更优先 `apply_patch`，单次 undo 一步。
- 视觉分析需宿主支持 MCP sampling；否则用纯文本 `from_brief`。

完整工具列表见 `packages/mcp/README.md`。
