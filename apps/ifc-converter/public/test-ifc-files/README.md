# IFC 测试文件

本目录存放小型 IFC（Industry Foundation Classes）示例，用于本地测试转换器。文件来自开源社区，为各类 BIM 软件导出的实际模型。

大型示例在运行时从配置的公共存储拉取（见应用 README 中的 `NEXT_PUBLIC_IFC_EXAMPLES_BASE_URL`）；本目录仅提交体积较小的文件。

## 本目录已包含的文件

### 01-duplex.ifc
- **来源**：[xeokit-sdk](https://github.com/xeokit/xeokit-sdk/tree/master/assets/models/ifc)
- **说明**：复式公寓模型（IFC 2x3）
- **用途**：住宅、多层公寓

### 04-ifc-open-house.ifc
- **来源**：[xeokit-sdk](https://github.com/xeokit/xeokit-sdk/tree/master/assets/models/ifc)
- **说明**：IFC Open House（IFC4）
- **用途**：小型住宅、IFC4 格式示例

## 使用说明

这些文件仅用于开发与回归测试。大文件加载较慢；建议在转换器 UI 的示例列表中选择，而非一次性拖入大量文件。

## 许可

各文件遵循其原始开源仓库的许可。使用前请查阅对应来源仓库的许可条款。
