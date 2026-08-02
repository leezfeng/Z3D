# 物品创作（可涂刷 GLB）

如何创作目录物品 GLB，使编辑器既保留其材质作为默认外观，**又**将命名部件暴露为可涂刷**槽位**。这是文件格式的内容创作契约；运行时侧（槽位颜色如何解析并重新应用）见 [materials-and-themes](materials-and-themes.md)，程序化槽位声明见 [node-definitions](node-definitions.md)。

整个约定通过材质名称可选启用 — 无槽位材质的物品按创作/烘焙外观原样渲染，不向涂刷暴露任何内容。

## 槽位契约

名称以 `slot_` 开头（不区分大小写）的 glTF **材质**标记可涂刷部件。规范规则在 `packages/core/src/lib/slots.ts`，上传扫描与渲染器共用，因此创作名称、存储的槽位元数据与运行时 mesh 不会漂移：

- **每个可涂刷部件一个材质，命名为 `slot_<part>`。** 例如 `slot_frame`、`slot_seat`、`slot_bed_frame`。
- **槽位 id 由 `deriveSlotId` 推导**：去掉 `slot_` 前缀，丢弃 Blender 数字去重后缀（`.001`），其余转小写。因此 `slot_Bed_Frame` 与 `slot_bed_frame.001` 均解析为槽位 `bed_frame`。将同一逻辑部件拆到多个去重后 id 相同的 Blender 材质会**合并**为单一槽位 — 有意为之，建模拆分仍作为一体涂刷。
- **未标记材质永远保持创作外观。** 无 `slot_` 前缀的材质按创作渲染且不暴露槽位。适用于固定标签、贴花、标识与烘焙细节（如火灾报警牌、空调前面板）。
- **仅通过命名即可涂刷。** 纯色槽位不采样 UV，因此将材质重命名为槽位即可使纯色物品完全可涂刷 — 无需重新展开 UV。

## 默认外观

槽位的默认外观**是创作材质自身数据**（`baseColorFactor` / 贴图），从不编码在槽位名称中。涂刷槽位会覆盖该默认；重置则恢复。

跨物品精选默认（如「此座椅默认目录亚麻」）作为 `pascal_material` glTF 材质 extras 随资产携带，运行时从 `material.userData.pascal_material` 读取。可选 — 无此项时创作材质即为默认。

## 保留名称

- **`cutout`** — 名为 `cutout` 的**网格**（非材质）视为布尔切割辅助：运行时隐藏，永不成为槽位或可见表面。用于宿主开口减去的负体积，而非要显示的几何。

## UV 世界尺度（约每米 1 单位）

可平铺饰面假设与程序化表面相同的世界尺度 UV 契约：**1 UV 单位 = 1 m**（见 [materials-and-themes](materials-and-themes.md) → *纹理世界尺度*）。这是**创作要求，非渲染时校正** — 槽位校验器的 UV 存在性检查会标记需要 UV 却缺失的槽位。纯色槽位完全不需要 UV。

若要在**同一槽位内**固定多色细节，烘焙到**顶点色**：涂刷会替换槽位材质，顶点色保留，因此双色部件在任何饰面下仍为双色。

## Blender 配方（已校验）

1. **应用缩放** — `Ctrl+A` → Scale，使 1 Blender 单位导出为 1 m，UV 世界尺度承诺成立。
2. **将材质重命名为** `slot_<part>`（每个可涂刷部件）。
3. **硬表面槽位** — UV → **Cube Projection**，**Cube Size = 1.0**。按构造得到恰好 1 UV 单位/m；岛重叠可接受，饰面平铺且无烘焙。
4. **曲面/软体槽位** — 使用 **Texel Density** 插件，**10.24 px/cm @ 1024 px**。
5. 导出前用 UV 网格纹理**检查**。

## 导出（关键）

- **必须启用 Custom Properties。** 在 Blender glTF 导出器中开启 *Include → Custom Properties*，否则 `pascal_material` extras 不会进入 GLB，精选默认会静默丢失。
- **优化时保留 extras。** 使用保留 extras 的优化器 — gltfpack 加 `-ke`（keep extras）。创作侧 extras 在上传时只读一次，导出与上传之间任何剥离都会丢失；校验器在 extras 看似被剥离时会警告。

## 编辑器如何读取结果

加载时，渲染器保留 GLB 创作材质；对每个名称可推导槽位 id 的材质，在实例上捕获该槽位，供涂刷工具以 `(nodeId, slotId)` 为目标。无 `slot_` 材质创作的物品按创作外观渲染且不暴露槽位 — 无需单独「模式」；行为由文件中的材质名称决定。
