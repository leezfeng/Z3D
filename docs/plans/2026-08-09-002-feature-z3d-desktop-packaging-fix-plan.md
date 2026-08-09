---
artifact_contract: ce-unified-plan/v1
artifact_readiness: requirements-only
product_contract_source: ce-brainstorm
title: Z3D 桌面打包质量修复 - Plan
---

# Z3D 桌面打包质量修复 - Plan

## Goal Capsule

**目标：** 彻底修复 Z3D Windows 桌面安装版的四类缺陷——安装后编辑器布局错乱、任务栏/快捷方式图标模糊或损坏、安装包 exe 无品牌图标。

**产品权威：** 用户截图（2026-08-09）：图一界面挤在左上角+白视口；图二任务栏模糊；图三 NSIS 默认安装包图标；图四快捷方式花屏。

**范围外：** Web 版单独部署、macOS 安装包、3D 渲染功能本身的新需求。

## 根因分析（经代码库验证）

### 问题 A — 安装后界面「乱七八糟」（图一）

| 层级 | 结论 |
|------|------|
| **表象** | 工具栏/侧栏挤在左上角；3D 区域大片白/灰；部分 webp 图标可见 |
| **主因** | **Tailwind 布局 CSS 未生效或高度链断裂**。图标走 `/icons/*.webp`（`<img>`），不依赖 CSS；`flex`/`h-full`/`h-screen` 依赖 `/_next/static/css/*.css`。若 standalone 未包含 `.next/static`，布局塌缩。 |
| **机制** | `output: 'standalone'` 不自动带 static；靠 `prepare-standalone.mjs` 复制。`stage-tauri-bundle.ps1` 只检查 `server.js`，**不校验 static**。用户若跳过 `build:desktop:app` 或用了旧 stage，必现。 |
| **次因** | `layout.tsx` 的 `body` 无 `h-full`；`globals.css` 未设 `html/body` 高度。`EditorLayoutV2` 全用 `h-full`，父级无高度时 `flex-1` 视口高度为 0。 |
| **3D 白屏** | 常为布局高度为 0 的连带现象；Viewer 默认背景 `#fafafa`，WebGPU 未初始化时亦呈浅灰。 |

### 问题 B — 任务栏图标模糊（图二）

| 层级 | 结论 |
|------|------|
| **主因** | 从 **JPG 横版 logo** 缩小到 16/32px，有损压缩 + 白底横图在方图标内留白，系统放大后发糊。 |
| **次因** | 未使用 Tauri 官方 `tauri icon` 多尺寸生成管线；自研 `to-ico` 质量不可控。 |

### 问题 C — 安装包无 Logo（图三）

| 层级 | 结论 |
|------|------|
| **主因** | NSIS 安装包图标需 `bundle.windows.nsis.installerIcon`，且 **必须在配置生效后完整 `cargo tauri build`**。用户安装包仍为 NSIS 默认图，说明：未拉取含 `installerIcon` 的 `tauri.conf.json`，或构建时 `icon.ico` 缺失/无效导致回退。 |
| **验证** | 仓库已配置 `installerIcon: icons/icon.ico`（`src-tauri/tauri.conf.json`），但构建流水线未强制在 `tauri build` 前再生图标。 |

### 问题 D — 快捷方式花屏/损坏（图四）

| 层级 | 结论 |
|------|------|
| **主因** | **`icon.ico` 格式损坏**。`to-ico` + sharp PNG buffer 生成的 ICO 在 Windows 快捷方式解析异常，出现彩色噪点条。 |
| **机制** | 快捷方式图标来自 `z3d.exe` 嵌入资源；exe 图标来自 Tauri bundle 的 `icon.ico`。ICO 无效则花屏。 |

### 历史修复为何「没改半点」

1. **用户仓库路径** `D:\zhaofeng\workspace\Z3D` 可能未同步本次 monorepo 脚本改动。
2. **`mirror-assets` 未在打包前执行** 时，第一次修复只解决了部分图标；图一显示图标已加载，说明 mirror 可能已生效，但 **CSS static 仍缺失**。
3. **图标脚本用黑底/损坏 ICO**，任务栏与快捷方式问题依旧。
4. **`installerIcon` 配置未进入用户实际构建产物**。

## Product Contract

### 需求 1 — 安装后编辑器布局正常

**行为：**
- 安装后打开 Z3D，编辑器全屏铺满窗口：侧栏、工具栏、3D 视口位置与 Web 开发模式一致。
- 不依赖外网 CDN 加载 UI 图标（`/icons/*.webp` 本地可访问）。

**验收：**
1. 1440×900 窗口下，主界面无「挤在左上角」现象。
2. DevTools 中 `/_next/static/css/*` 返回 200。
3. `z3d-app/.next/static/` 目录非空。

### 需求 2 — 应用图标清晰

**行为：**
- 任务栏、exe 文件、Alt+Tab 使用清晰 Z3D 方图标（白底横版 logo 最大化填充，无大块黑边）。
- 提供 16/32/48/64/128/256 多尺寸，避免系统拉伸模糊。

**验收：**
1. 任务栏 100% 缩放下可辨认 Z3D 字样。
2. 资源管理器中 `z3d.exe` 图标正常，非花屏。

### 需求 3 — 安装包与快捷方式图标

**行为：**
- `Z3D_*_x64-setup.exe` 显示 Z3D 图标（非 NSIS 默认）。
- 桌面/开始菜单快捷方式图标与 exe 一致，无花屏。

**验收：**
1. 安装包文件图标为 Z3D。
2. 安装后快捷方式图标正常。

### 需求 4 — 可重复的一键打包流水线

**行为：**
- 单命令 `npm run desktop:build` 依次：镜像资源 → 生成图标 → Next standalone 构建 → 校验 static → stage → `cargo tauri build`。
- 任一步缺失产物则 **构建失败并报明确错误**，不产出静默损坏的安装包。

## Key Decisions

| 决策 | 选择 |
|------|------|
| 布局加固 | `html/body` 补 `h-full min-h-screen`（防御性） |
| Static 校验 | stage 脚本强制检查 `.next/static` 存在 |
| 图标生成 | 优先 `cargo tauri icon`；fallback sharp 方图 PNG |
| ICO 生成 | 弃用 `to-ico`；改用 Tauri 官方图标或 PowerShell `System.Drawing` |
| UI 资源 | `mirror-assets` 必须在 desktop build 前执行 |
| NSIS | 保留 `installerIcon` / `uninstallerIcon` 指向 `icons/icon.ico` |

## Outstanding Questions

1. 是否提供独立「方形 logo PNG」源文件（优于从 JPG 生成）？— 若有可进一步提升清晰度。

## How This Work Fits Together

本计划接续 `2026-08-09-001-feature-z3d-i18n-branding-plan.md`：i18n/品牌文案已做，但 **桌面打包管线** 未闭环。本计划专注 **构建产物正确性**，与 i18n 可并行验收。

## Ready for Planning Check

- **Complete：** 四类缺陷均有可验证根因与验收标准。
- **Consistent：** 复用现有 stage/mirror/prepare-standalone 架构。
- **Focused：** 不改编辑器业务逻辑。
- **Usable by planning：** 文件级改动点已明确，可供 ce-plan 拆任务。
