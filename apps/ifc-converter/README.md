# IFC → 场景图转换器

将 IFC 建筑模型转换为场景图 JSON，并在 `@pascal-app/viewer` 中预览。可上传 `.ifc` 文件（或选择内置示例），查看提取结果并下载 JSON，供编辑器加载。

> ## ⚠️ 早期 alpha
>
> 本转换器处于**早期 alpha**。IFC 标准庞大且实现不一，实际导出差异很大，可能出现：元素错位或缺失、无法读取几何时墙体使用默认高度、物品被跳过、尚未映射的元素类型等。输出用于预览与迭代，**不适用于生产环境**。
>
> 欢迎贡献：提供转换异常的 IFC 样本与问题说明，或改进几何提取、元素类型与边界情况处理的 PR。

## 工作原理

- **`@pascal-app/ifc-converter`**（`packages/ifc-converter`）— 纯转换逻辑。通过 [web-ifc](https://github.com/ThatOpen/engine_web-ifc) 解析 IFC，映射到 `@pascal-app/core` 节点模式。无 DOM、无 React。
- **本应用** — UI：上传区、示例选择、元素搜索/筛选、3D 预览与 JSON 下载。

## 开发

```bash
bun dev   # 在本目录，或于仓库根目录执行 turbo run dev
```

`web-ifc.wasm` 会在 install/dev/build 时自动复制到 `public/`（`scripts/copy-web-ifc-wasm.mjs`）。大型示例 IFC 运行时从公共存储拉取；小型示例在 `public/test-ifc-files/`。可通过 `NEXT_PUBLIC_IFC_EXAMPLES_BASE_URL` 覆盖存储地址。

## 已知限制

- 普通 `IFCWALL`（Brep/映射几何）可能回退到默认高度 — 精确墙高需几何 AABB 提取。
- 物品（家具等）被跳过 — 场景物品需目录资源。
- 梁尚无对应节点类型，会被跳过。
- 门/窗在 IFC 缺少填充关系时按 proximity 匹配墙体，匹配不完美。
- 楼梯/屋顶为占位（元数据中的包围盒或平面多边形）。
