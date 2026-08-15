# 3D 建筑编辑器

基于 React Three Fiber 与 WebGPU 的 3D 建筑场景编辑器。

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## 使用已发布的包

查看器运行时与内置节点定义分属不同包。安装完整的内置查看器依赖后，在挂载 `<Viewer>` 之前加载一次内置插件：

```bash
npm install @pascal-app/core @pascal-app/viewer @pascal-app/editor @pascal-app/nodes
```

```typescript
import { loadPlugin } from '@pascal-app/core'
import { builtinPlugin } from '@pascal-app/nodes'

await loadPlugin(builtinPlugin)
```

React 示例见 [`@pascal-app/viewer` 快速入门](packages/viewer/README.md#usage)。

## 仓库架构

本仓库为 Turborepo 单体仓库，包含四个主要运行时包：

```
editor/
├── apps/
│   └── editor/          # Next.js 应用
├── packages/
│   ├── core/            # 模式、场景状态与注册表契约
│   ├── viewer/          # 3D 渲染运行时与共享系统
│   ├── editor/          # 编辑工具与 UI 组件
│   ├── nodes/           # 内置节点定义、渲染器与系统
│   └── ui/              # 共享 UI 组件
```

### 职责划分

| 包 | 职责 |
|---------|---------------|
| **@pascal-app/core** | 节点模式、场景状态（Zustand）、注册表契约、空间查询与事件总线 |
| **@pascal-app/viewer** | 基于 React Three Fiber 的 3D 渲染、共享渲染系统、默认相机/控制与后期处理 |
| **@pascal-app/editor** | 编辑工具、面板、选择与直接操作 UI |
| **@pascal-app/nodes** | 内置注册表插件：节点定义、渲染器、几何与系统 |
| **apps/editor** | 独立 Next.js 宿主，组装上述编辑器包 |

**viewer** 负责以合理默认值渲染场景；**editor** 在其之上扩展交互工具、选择管理与编辑能力。

### 状态仓库（Stores）

各包使用独立的 Zustand 仓库管理状态：

| Store | 包 | 职责 |
|-------|---------|---------------|
| `useScene` | `@pascal-app/core` | 场景数据：节点、根 ID、脏节点、CRUD。通过 IndexedDB 持久化，Zundo 提供撤销/重做 |
| `useViewer` | `@pascal-app/viewer` | 查看器状态：当前选择（建筑/楼层/区域 ID）、楼层显示模式（堆叠/展开/单层）、相机模式 |
| `useEditor` | `@pascal-app/editor` | 编辑器状态：当前工具、结构层可见性、面板状态与编辑器偏好 |

**访问方式：**

```typescript
// 在 React 组件中订阅
const nodes = useScene((state) => state.nodes)
const levelId = useViewer((state) => state.selection.levelId)
const activeTool = useEditor((state) => state.tool)

// 在回调、系统等非 React 上下文中
const node = useScene.getState().nodes[id]
useViewer.getState().setSelection({ levelId: 'level_123' })
```

---

## 核心概念

### 节点（Nodes）

节点是描述 3D 场景的数据原语，均扩展 `BaseNode`：

```typescript
BaseNode {
  id: string              // 带类型前缀自动生成（如 "wall_abc123"）
  type: string            // 类型判别，用于类型安全处理
  parentId: string | null // 父节点引用
  visible: boolean
  camera?: Camera         // 可选的保存相机位置
  metadata?: JSON         // 任意元数据（如 { isTransient: true }）
}
```

**节点层级：**

```
Site（场地）
└── Building（建筑）
    └── Level（楼层）
        ├── Wall（墙） → Item（门、窗等）
        ├── Slab（楼板）
        ├── Ceiling（顶棚） → Item（灯具等）
        ├── Roof（屋顶）
        ├── Zone（区域/房间）
        ├── Scan（3D 参考扫描）
        └── Guide（2D 参考图）
```

节点以**扁平字典**（`Record<id, Node>`）存储，而非嵌套树；父子关系通过 `parentId` 与 `children` 数组定义。

---

### 场景状态（Zustand Store）

场景由 `@pascal-app/core` 中的 Zustand 仓库管理：

```typescript
useScene.getState() = {
  nodes: Record<id, AnyNode>,  // 全部节点
  rootNodeIds: string[],       // 顶层节点（场地）
  dirtyNodes: Set<string>,     // 待系统更新的节点

  createNode(node, parentId),
  updateNode(id, updates),
  deleteNode(id),
}
```

**中间件：**
- **Persist** — 写入 IndexedDB（排除临时节点）
- **Temporal**（Zundo）— 撤销/重做，50 步历史

---

### 场景注册表（Scene Registry）

注册表将节点 ID 映射到 Three.js 对象，便于快速查找：

```typescript
sceneRegistry = {
  nodes: Map<id, Object3D>,    // ID → 3D 对象
  byType: {
    wall: Set<id>,
    item: Set<id>,
    zone: Set<id>,
    // ...
  }
}
```

渲染器通过 `useRegistry` 注册引用：

```tsx
const ref = useRef<Mesh>(null!)
useRegistry(node.id, 'wall', ref)
```

系统可直接访问 3D 对象，无需遍历场景图。

---

### 节点渲染器（Node Renderers）

渲染器是为各节点类型创建 Three.js 对象的 React 组件：

```
SceneRenderer
└── NodeRenderer（按类型分发）
    ├── BuildingRenderer
    ├── LevelRenderer
    ├── WallRenderer
    ├── SlabRenderer
    ├── ZoneRenderer
    ├── ItemRenderer
    └── ...
```

**模式：**
1. 渲染器创建占位 mesh/group
2. 通过 `useRegistry` 注册
3. 系统根据节点数据更新几何

示例（简化）：

```tsx
const WallRenderer = ({ node }) => {
  const ref = useRef<Mesh>(null!)
  useRegistry(node.id, 'wall', ref)

  return (
    <mesh ref={ref}>
      <boxGeometry args={[0, 0, 0]} />  {/* 由 WallSystem 替换 */}
      <meshStandardMaterial />
      {node.children.map(id => <NodeRenderer key={id} nodeId={id} />)}
    </mesh>
  )
}
```

---

### 系统（Systems）

系统在渲染循环（`useFrame`）中运行，更新几何与变换，处理仓库标记的**脏节点**。

**核心系统（`@pascal-app/core`）：**

| 系统 | 职责 |
|--------|---------------|
| `WallSystem` | 生成墙体几何，含斜接与门/窗 CSG 开洞 |
| `SlabSystem` | 由多边形生成楼板几何 |
| `CeilingSystem` | 生成顶棚几何 |
| `RoofSystem` | 生成屋顶几何 |
| `ItemSystem` | 在墙、顶棚或楼板面上定位物品 |

**查看器系统（`@pascal-app/viewer`）：**

| 系统 | 职责 |
|--------|---------------|
| `LevelSystem` | 楼层可见性与垂直定位（堆叠/展开/单层模式） |
| `ScanSystem` | 控制 3D 扫描可见性 |
| `GuideSystem` | 控制参考图可见性 |

**处理模式：**

```typescript
useFrame(() => {
  for (const id of dirtyNodes) {
    const obj = sceneRegistry.nodes.get(id)
    const node = useScene.getState().nodes[id]

    // 更新几何、变换等
    updateGeometry(obj, node)

    dirtyNodes.delete(id)
  }
})
```

---

### 脏节点（Dirty Nodes）

节点变更时会被标记为**脏**并加入 `useScene.getState().dirtyNodes`。系统每帧检查该集合，仅对脏节点重算几何。

```typescript
// 自动：createNode、updateNode、deleteNode 会标记脏节点
useScene.getState().updateNode(wallId, { thickness: 0.2 })
// → wallId 加入 dirtyNodes
// → 下一帧 WallSystem 重新生成几何
// → wallId 从 dirtyNodes 移除
```

**手动标记：**

```typescript
useScene.getState().dirtyNodes.add(wallId)
```

---

### 事件总线（Event Bus）

组件间通信使用类型化事件发射器（mitt）：

```typescript
// 节点事件
emitter.on('wall:click', (event) => { ... })
emitter.on('item:enter', (event) => { ... })
emitter.on('zone:context-menu', (event) => { ... })

// 网格事件（背景）
emitter.on('grid:click', (event) => { ... })

// 事件载荷
NodeEvent {
  node: AnyNode
  position: [x, y, z]
  localPosition: [x, y, z]
  normal?: [x, y, z]
  stopPropagation: () => void
}
```

---

### 空间网格管理器（Spatial Grid Manager）

处理碰撞检测与放置校验：

```typescript
spatialGridManager.canPlaceOnFloor(levelId, position, dimensions, rotation)
spatialGridManager.canPlaceOnWall(wallId, t, height, dimensions)
spatialGridManager.getSlabElevationAt(levelId, x, z)
```

物品放置工具用其校验位置并计算楼板标高。

---

## 编辑器架构

编辑器在查看器之上扩展：

### 工具（Tools）

通过工具栏激活，处理特定操作的输入：

- **SelectTool** — 选择与操纵
- **WallTool** — 绘制墙体
- **ZoneTool** — 创建区域
- **ItemTool** — 放置家具/设备
- **SlabTool** — 创建楼板

### 选择管理器（Selection Manager）

分层导航式选择：

```
Site → Building → Level → Zone → Items
```

各深度层级有独立的悬停/点击策略。

### 编辑器专用系统

- `ZoneSystem` — 按楼层模式控制区域可见性
- 自定义相机控制与节点聚焦

---

## 数据流

```
用户操作（点击、拖拽）
       ↓
工具处理
       ↓
useScene.createNode() / updateNode()
       ↓
节点写入/更新仓库
节点标记为脏
       ↓
React 重渲染 NodeRenderer
useRegistry() 注册 3D 对象
       ↓
系统检测脏节点（useFrame）
通过 sceneRegistry 更新几何
清除脏标记
```

---

## 构建插件

编辑器可扩展：插件通过与其他内置项相同的 `Plugin` 清单提供节点类型（模式、3D/2D 渲染、放置工具、属性面板）与左侧栏面板，无单独的内部 API。

- **开发说明** — 参阅 `wiki/architecture/plugin-authoring.md`：`Plugin` 结构、面板贡献、发现与生命周期
- **示例插件** — 可参考社区中的树木/植被类插件实现（程序化树木、预设面板等）

---

## 技术栈

- **React 19** + **Next.js 16**
- **Three.js**（WebGPU 渲染器）
- **React Three Fiber** + **Drei**
- **Zustand**（状态管理）
- **Zod**（模式校验）
- **Zundo**（撤销/重做）
- **three-bvh-csg**（布尔几何运算）
- **Turborepo**（单体仓库）
- **Bun** / **npm**（包管理）
- **Tauri 2**（Windows 桌面安装包）

---

## 快速开始

### 开发（Web）

在**仓库根目录**运行开发服务器，以便各包热更新：

```powershell
# 安装依赖
bun install
# 或: npm install

# 开发（构建依赖包 + 启动编辑器）
bun dev
# 或: npm run dev

# 浏览器打开 http://localhost:8302
```

**注意：** 请从根目录运行，确保 `packages/core`、`packages/viewer` 的监听进程在运行。

### 清理构建缓存（Windows）

```powershell
npm run clean:cache:win
```

### Windows 桌面版

详细说明见 [`docs/desktop-install.md`](docs/desktop-install.md)。

**一次性配置：**

```powershell
copy .env.desktop.example .env.desktop
```

**常用命令：**

| 命令 | 说明 |
|------|------|
| `npm run mirror:assets` | 镜像本地物品/材质/Basis 资源到 `resources/assets` |
| `npm run desktop:build:app` | 仅构建 Next standalone（浏览器验收用） |
| `npm run desktop:run` | 本地生产模式启动（浏览器打开，默认 `http://127.0.0.1:8303`） |
| `npm run desktop:build` | **打 NSIS 安装包** → `Auto3D_0.1.0_x64-setup.exe` |
| `npm run desktop:stage` | 仅组装 `src-tauri/resources`（不编译 Rust） |
| `npm run desktop:dev` | Tauri 开发调试（需 Rust） |
| `npm run desktop:benchmark` | 生产模式刷盘采样（AE2） |

生成安装包（需 [Rust](https://rustup.rs) + `cargo install tauri-cli --locked`）：

```powershell
# 若新开终端找不到 cargo：
$env:Path = "$env:USERPROFILE\.cargo\bin;" + $env:Path

npm run desktop:build
```

产物路径：

```text
src-tauri/target/release/bundle/nsis/Auto3D_0.1.0_x64-setup.exe
```

终端用户安装该 `.exe` 即可，**不需要** Rust / Node / 源码。分发请给安装包，不要只拷 `auto3d.exe`。

### 生产构建（Web / 包）

```powershell
# 构建全部包
npm run build

# 构建指定包
npx turbo build --filter=@pascal-app/core
```

---

## 关键文件

| 路径 | 说明 |
|------|------|
| `packages/core/src/schema/` | 节点类型定义（Zod 模式） |
| `packages/core/src/store/use-scene.ts` | 场景状态仓库 |
| `packages/viewer/src/components/viewer/` | 主 Viewer 组件 |
| `packages/editor/src/` | 编辑工具与 UI |
| `apps/editor/` | Next.js 宿主应用 |
| `src-tauri/` | Windows 桌面壳（Tauri） |
| `docs/desktop-install.md` | 桌面版构建 / 安装 / 验收 |

---

## 更多文档

- 环境搭建：`SETUP.md`
- Windows 桌面版：`docs/desktop-install.md`
- 中文用户手册：`docs/guides/USER_GUIDE.zh-CN.md`
- 架构说明：`wiki/architecture/README.md`
- Agent 开发约定：`AGENTS.md`
