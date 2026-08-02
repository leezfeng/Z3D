# @pascal-app/ifc-converter

IFC → 场景图的纯转换逻辑。输入 IFC 字节的 `Uint8Array`，返回符合 `@pascal-app/core` 模式的 `{ nodes, rootNodeIds, stats }`。

无 DOM、无 React。UI 位于 `apps/ifc-converter`。
