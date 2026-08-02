# 基于照片规划改造

演示如何组合 `renovation_from_photos` 提示与 `analyze_floorplan_image`、`analyze_room_photo` 视觉工具，基于真实照片提出改造方案。

> **注意：** 视觉工具需 MCP sampling。不支持时用文本 `from_brief`。

## 用户场景

用户上传：

1. 平面图 PDF 导出图
2. 当前客厅照片
3. 当前厨房照片
4. 参考风格照片（如北欧极简）

并输入：在现有 footprint 上规划开放、中性色调的改造。

## Agent 流程

### 1. 分析平面图

```jsonc
// tool: analyze_floorplan_image
{ "image": "data:image/png;base64,..." }
```

提取墙线、房间分区与近似尺寸。

### 2. 分析房间照片

```jsonc
// tool: analyze_room_photo
{ "image": "data:image/png;base64,..." }
```

提取净空、可见门窗与固定设备。

### 3. 加载或创建场景

`load_scene` 或从平面图分析结果 `apply_patch` 建壳。

### 4. 按改造目标变更

`furnish_room`、删除/新建墙、`place_item`、材质相关 patch（视节点 `slots` 能力）。

### 5. 输出说明

向用户总结：保留结构、建议拆墙/开门位置、家具与饰面方向 — 非施工图纸，需专业复核。

## 要点

- 照片尺寸为估计，不可直接当施工图。
- 改造 patch 应小步、可 undo。
- 与编辑器共库时可在 3D 中即时查看 Agent 修改。
