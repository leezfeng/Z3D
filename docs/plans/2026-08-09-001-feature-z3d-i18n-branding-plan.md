---
artifact_contract: ce-unified-plan/v1
artifact_readiness: requirements-only
product_contract_source: ce-brainstorm
title: Z3D 界面中文化与品牌标识 - Plan
---

# Z3D 界面中文化与品牌标识 - Plan

## Goal Capsule

**目标：** 在 Z3D 编辑器页面实现完整中英文切换（中文为默认可选、英文保留）；移除 Nature 插件底部 ez-tree 署名；将 `public/image/Z3D-logo.jpg` 设为 Web 与 Windows 桌面安装包的应用图标及项目主 Logo。

**产品权威：** 用户截图（Nature 面板、显示菜单、扫描/参考图面板、ez-tree 署名行）。

**范围外：** 修改 `@pascal-app/*` npm 发布名、上游 Pascal 法律页全文重写、wiki 架构文档翻译（已完成）。

## 现状（代码库摸底）

### 已有 i18n 能力

| 机制 | 位置 | 说明 |
|------|------|------|
| 语言状态 | `packages/editor/src/store/use-locale.ts` | `en` / `zh`，持久化 `pascal-editor-locale` |
| 结构化文案 | `packages/editor/src/i18n/messages/{en,zh}.ts` | 设置面板等 |
| 散落 UI 文案 | `packages/editor/src/i18n/ui-strings.ts` + `translateUi()` | 大量英文键已有中文映射 |
| 切换入口 | `language-settings.tsx` | 设置 → 语言 |

### 截图对应缺口

| 截图 | 仍显示英文的原因 |
|------|------------------|
| 图一 Nature | `@pascal-app/plugin-trees` 面板文案**未统一走** `translateUi`；插件来自 GitHub 依赖，重装会覆盖本地修改 |
| 图二 显示菜单 | 部分键未入 `EN_ZH`（如 **Studio** 主题名）；或当前 locale 为 `en` |
| 图三 Scans / Guide | `view-toggles.tsx` **硬编码英文**，未调用 `translateUi` |
| 图四 署名 | 来自 plugin-trees 预设面板底部链接文案（ez-tree / Daniel Greenheck） |

### 品牌资源

- Logo 源文件：`public/image/Z3D-logo.jpg`
- Tauri 图标目录：`src-tauri/icons/`（现有通用 png/ico，非 Z3D logo）
- Next 应用：未见 `apps/editor/app/icon.*` favicon

## Product Contract

### 需求 1 — 全站中英文切换

**行为：**

- 用户在设置中选择「中文」或「English」后，**所有 Z3D 程序可见 UI**（侧栏、工具栏、下拉菜单、插件面板、空状态提示、主题/渲染模式名称等）应随 locale 切换。
- 中文为 Z3D 产品**推荐默认**：首次访问或 Z3D 桌面版默认 `zh`（可覆盖浏览器检测逻辑，仅 Z3D 构建或环境变量区分）。
- 英文完整保留，不删除 `messages/en.ts` 与 `EN_ZH` 键。
- 技术标识保留英文：节点 type、API、文件名、控制台日志。

**验收示例：**

1. 语言设为中文 → 图一「Nature / Trees / Oak / Height」等为中文；图二「Grid / 磁吸对齐 / 透视 / 米 / 实体 / 柔和 / 主题」等为中文；图三「扫描 / 参考图」及说明为中文。
2. 切换 English → 上述恢复英文。
3. 刷新页面后语言选择保持。

**实现方向（留给 ce-plan / 开发）：**

1. **审计**：对 `packages/editor`、`apps/editor` 中用户可见字符串做扫描（硬编码 JSX 文本、title、aria-label、placeholder）。
2. **接入 translateUi / messages**：优先改 `view-toggles.tsx`、`viewer-toolbar` 子菜单中动态主题名（`scene-themes.ts` 的 `Studio` 等补全 `EN_ZH`）。
3. **plugin-trees**：不得长期只改 `node_modules` — 采用 **vendor 到 `packages/plugin-trees`** 或 **pnpm/bun patch** 或 **monorepo workspace 依赖**，使 Nature 面板调用 `translateUi` + `useLocaleStore`。
4. **兜底**：对插件贡献的 `title`/`label` 在宿主注册层包一层 `translateUi(locale, text)`（`plugins-panel` / `use-plugin-panels` 已有部分逻辑，需扩展到插件内容区）。

### 需求 2 — 移除图四署名

**行为：** Nature 面板底部不再显示 “Trees generated with ez-tree by Daniel Greenheck (MIT).” 或任何第三方作者链接行。

**约束：** 可保留 `@dgreenheck/ez-tree` **依赖**（功能需要），仅移除 **UI 署名**；遵守 MIT 许可证可在 `NOTICE`/`第三方许可` 文档中集中声明（可选，非 UI）。

**验收：** 打开 Nature → Trees，底部无 ez-tree 作者链接。

### 需求 3 — Z3D Logo 与打包图标

**行为：**

- **Web**：浏览器标签 favicon、PWA/manifest（若有）、编辑器内品牌位（如启动/关于/侧栏，若存在）使用 Z3D logo。
- **Windows 桌面（Tauri）**：`src-tauri/icons/*` 与安装程序图标由 `Z3D-logo.jpg` 生成多尺寸（32、128、256、ico、icns 如需）。
- **项目 Logo**：文档/README 可选用同资源；统一路径如 `public/image/Z3D-logo.jpg` 或导出为 `public/icons/z3d-logo.png`。

**验收：**

1. `bun dev` 打开页面，标签页图标为 Z3D logo。
2. `cargo tauri build` 后 exe/快捷方式图标为 Z3D logo。

**技术注意：** JPG 需转为带透明通道的 PNG/ICO（若 logo 非方图需安全裁剪/留白）。

## Key Decisions

| 决策 | 选择 |
|------|------|
| i18n 策略 | 扩展现有 `translateUi` + `messages`，不引入第二套 i18n 框架 |
| 插件文案 | vendor/patch plugin-trees，避免 node_modules 手改 |
| 默认语言 | **已确认：Z3D 始终默认 `zh`**；设置中可切 English |
| 署名 | 仅删 UI 行；许可证信息可放 NOTICE 文件 |
| Logo | 从 `Z3D-logo.jpg` 脚本生成 Tauri + Next 图标集 |

## Outstanding Questions

1. ~~**默认语言**~~ — **已确认：始终默认中文。**
2. **Logo 变体：** 仅方形图标，还是保留横版 logo 用于关于页/启动图？

## How This Work Fits Together

本计划聚焦 **Z3D 产品化**（界面语言 + 品牌 + 去署名），与此前文档中文化、磁盘清理、Git 迁移相互独立，可并行。

## Ready for Planning Check

- **Complete：** 三项需求均有验收标准。
- **Consistent：** 复用现有 locale 架构。
- **Focused：** 不扩 scope 到 nodes 属性面板全部字段（可后续迭代）。
- **Usable by planning：** 文件级缺口已列出，可供 ce-plan 拆任务。
