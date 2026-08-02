# 平面图照片转场景

`photo_to_scene` 编排器将单张平面图照片转为可保存、可导航的场景，串联视觉分析（MCP sampling）→ 构建 → 保存。

> **注意：** 依赖宿主 `sampling` 能力。不支持时返回 `sampling_unavailable`；可改用纯文本 `from_brief`。

## 用户场景

用户上传手绘平面图并输入：「把这张图建成场景。」

## 工具调用

Agent 将附件读为 data URI 并调用：

```jsonc
// tool: photo_to_scene
{
  "image": "data:image/png;base64,...",
  "scaleHint": "total width about 12 m"
}
```

## 返回

- 新建或更新的场景 ID
- 墙、房间多边形等提取摘要
- 置信度与需人工核对项

## 后续

1. `load_scene` 在 MCP 中继续编辑。
2. 浏览器编辑器打开同库场景微调。
3. `verify_scene` 检查空楼层、碰撞等。

## 限制

- 照片角度、比例不明时尺寸为近似值。
- 非矩形房间、斜墙需人工修正。
- 物品不会从照片自动放置（需目录 `place_item`）。
