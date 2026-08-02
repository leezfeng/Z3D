# 系统（Systems）

*核心与查看器系统架构。*

适用范围：`packages/core/src/systems/**`、`packages/viewer/src/systems/**`。

系统负责业务逻辑、几何生成与约束。在 Three.js 帧循环中运行，本身不直接渲染。

> **注册表驱动的节点类型优先不设每类 system。** 若仅需「脏时重建几何」，设 `def.geometry` 由框架 `<GeometrySystem>` 处理。每类 system 用于*额外*职责：动画、跨类脏级联、命名 mesh 材质等。见 [node-definitions.md](node-definitions.md)。

## 两类系统

### 核心系统 — `packages/core/src/systems/`

纯逻辑：无渲染、无 Three.js 对象。从 `useScene` 读节点，计算派生值（几何、约束）并写回。

| 系统 | 职责 |
|---|---|
| `WallSystem` | 墙斜接、转角 |
| `CeilingSystem` | 多边形顶棚生成 |
| `RoofSystem` | 坡屋顶形状 |
| `DoorSystem` | 墙上放置约束 |
| `WindowSystem` | 墙上放置约束 |
| `ItemSystem` | 物品变换、碰撞 |

楼板几何无独立 system：通过注册表 `def.geometry`（`packages/nodes/src/slab/geometry.ts`，调用 `packages/viewer/src/systems/slab/slab-system.tsx` 中纯生成器）渲染，辅以小型 `def.system` 做脏跟踪。

### 查看器系统 — `packages/viewer/src/systems/`

通过 `useRegistry` 访问 Three.js 对象，管理渲染副作用。

| 系统 | 职责 |
|---|---|
| `LevelSystem` | 堆叠 / 展开 / 单层 / 手动楼层位置 |
| `WallCutout` | 墙几何上门窗洞 |
| `ZoneSystem` | 区域显示与标签位置 |
| `InteractiveSystem` | 场景中物品开关与滑块 |
| `GuideSystem` | 临时辅助几何 |
| `ScanSystem` | 点云渲染 |

## 模式

系统为不渲染的 React 组件（`return null`），用 `useFrame` 做每帧逻辑。

```tsx
// packages/core/src/systems/my-system.tsx
import { useFrame } from '@react-three/fiber'
import { useScene } from '../store/use-scene'

export function MySystem() {
  const nodes = useScene(s => s.nodes)

  useFrame(() => {
    // 计算并写回派生状态
  })

  return null
}
```

核心与查看器系统挂载在 `<Viewer>` 内与渲染器并列。挂载顺序见 `packages/viewer/src/components/viewer/index.tsx`。

**系统是可扩展点。** `<Viewer>` 的消费者（编辑器、嵌入、只读预览）可将自有系统作为 children 注入，从而在不动 viewer 包的情况下添加编辑器行为。

## 规则

- **核心系统不得导入 Three.js** — 仅处理纯数据。
- **查看器系统不得含业务逻辑** — 领域规则委托给 core。
- **禁止在 system 与 renderer 间重复逻辑** — renderer 需要时由 system 计算存储，renderer 读取结果。
- 系统应**幂等**：相同节点产生相同输出。
- 在场景仓库标记 `dirty` 触发重算；无脏检查时每帧跑昂贵逻辑。

## 新增系统

1. 确定范围：
   - **领域逻辑** → `packages/core/src/systems/`
   - **查看器渲染副作用** → `packages/viewer/src/systems/`，挂载于 `packages/viewer/src/components/viewer/index.tsx`
   - **编辑器或集成专用** → 消费应用内（如 `apps/editor/components/systems/`），作为 `<Viewer>` 子节点注入

2. 在对应目录创建 `<name>-system.tsx`。

3. 正确挂载：
   - 查看器内部系统在 `packages/viewer/src/components/viewer/index.tsx`
   - 应用专用系统从外部注入：
     ```tsx
     <Viewer>
       <MyEditorSystem />
       <ToolManager />
     </Viewer>
     ```

4. **挂载顺序重要。** 多数查看器系统在 JSX 树上位于渲染器*之后* — 消费渲染器挂载时填入的 `sceneRegistry`。仅当 system 不读注册表时才放在渲染器之前。
