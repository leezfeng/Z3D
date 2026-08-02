# 查看器隔离（Viewer Isolation）

*查看器须与编辑器无关 — 通过 props 与 children 从外部控制。*

适用范围：`packages/viewer/**`。

`@pascal-app/viewer` 为独立 3D 画布库。不得感知编辑器专用功能、UI 状态或工具。保证只读 `/viewer/[id]` 路由与未来嵌入场景可用。

## 原则

> 查看器从外部控制。暴露控制点（props、回调、children）。不得访问 `apps/editor`。

## `packages/viewer` 中禁止

```ts
// ❌ 禁止从编辑器应用导入
import { useEditor } from '@/store/use-editor'
import { ToolManager } from '@/components/tools/tool-manager'

// ❌ 禁止引用编辑器专用概念
if (isEditorMode) { … }
```

## 正确模式 — 从外部传入控制

编辑器挂载 Viewer 并传入所需内容：

```tsx
// apps/editor/components/editor-canvas.tsx  ✅
import { Viewer } from '@pascal-app/viewer'
import { ToolManager } from '../tools/tool-manager'

export function EditorCanvas() {
  return (
    <Viewer
      theme="light"
      onSelect={(id) => useViewer.getState().setSelection(id)}
      onExport={handleExport}
    >
      <ToolManager />
    </Viewer>
  )
}
```

Viewer 接受 `children` 并在 R3F 画布内渲染 — 工具、叠加层与编辑器系统的扩展点。

## 查看器自有状态（`useViewer`）

仅包含**展示状态**：

- `selection` — 高亮节点
- `cameraMode` — 透视 / 正交
- `levelMode` — 堆叠 / 展开 / 单层 / 手动
- `wallMode` — up / cutaway / down
- `theme` — light / dark
- 显示开关：`showScans`、`showGuides`、`showGrid`

仅编辑器有意义的状态（当前工具、阶段、编辑模式）属于 `useEditor`，非 `useViewer`。

## 编辑器功能作为子节点注入

编辑器功能须在画布内但不污染 viewer 包时，作为 child 注入：

```tsx
<Viewer>
  <SelectionBoxOverlay />
  <SnapIndicator />
  <ToolManager />
</Viewer>
```

Viewer 无需知晓这些组件，它们仍可访问 R3F 上下文。

## 向 `packages/viewer` 加代码前的检查

- [ ] 只读查看器路由是否有意义？
- [ ] 是否引用 `useEditor`、工具状态或 phase/mode？
- [ ] 能否改为 prop 或 child 传入？

任一为「编辑器专用」则保留在 `apps/editor`，通过 children 或 props 注入。
