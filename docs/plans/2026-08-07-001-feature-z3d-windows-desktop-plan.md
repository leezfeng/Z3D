---
title: Z3D Windows 桌面版 - Plan
type: feat
date: 2026-08-07
topic: z3d-windows-desktop
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
---

# Z3D Windows 桌面版 - Plan

## Goal Capsule

**Objective:** 交付 Z3D 的 Windows 桌面产品形态：用户通过安装包安装后得到可独立运行的 `.exe`，界面与现有 Web 编辑器一致，日常使用时磁盘写入可控，且本期不引入登录注册或官网。

**Product authority:** 本计划拥有「Windows 桌面壳 + 生产运行时 + 本地资产 + 安装包」的全部产品需求。户型图导入、云同步、官网下载页、自动更新服务器、macOS/Linux 桌面版均不在本计划范围内。

**Stop conditions:** M2 验收（AE1、AE3、AE4）通过即可视为本期交付完成；M3 为可选增强，不阻塞 M2。

**Execution profile:** 按 U1→U8 顺序实施；U9–U10 仅在 M2 验收后启动。

## Product Contract

### Summary

分三期（M1→M2→M3）将 Z3D 从「仅 dev 可跑」变为「Windows 安装包 + 生产运行时」：M1 用生产构建与本地资产在浏览器验收低刷盘；M2 用 Tauri 2 打包为可分发安装包与 `Z3D.exe`；M3 优化刷盘指标与安装体积。技术路线为 Tauri 2 + Next.js 生产构建 + 安装期本地静态资产，复用现有 `local-editor` 与 SQLite 场景存储。

### Problem Frame

当前 Z3D 以 `bun dev` 开发模式运行，Webpack/turbo watch 会持续写入 `apps/editor/.next` 与多包 `dist`，用户感知为「疯狂刷盘」。同时编辑器运行时依赖远程 CDN（`editor.pascal.app`）、Supabase 物品 URL 与 jsDelivr Basis WASM，无法作为离线桌面产品交付。用户需要与 Web 布局一致的 Windows 桌面版，最终通过官网安装包分发（官网本身本期不做），且不需要登录。

### Key Decisions

- **桌面壳选型：Tauri 2 + 系统 WebView2** (session-settled: user-approved — chosen over Electron 全量 Chromium、PWA 远程 URL 轻壳、Vite 重写前端：安装包更小、内存更低，且可产出 NSIS/MSI 安装程序)。Governs R6, R7, R8.
- **运行时模式：生产构建，禁止终端用户跑 dev** (session-settled: user-directed — chosen over继续优化 dev 刷盘作为交付方案：刷盘根因是 watch 编译，非生产运行时常态)。Governs R1, R2.
- **资产策略：安装期打入本地只读静态资源，运行时经本地 CDN 基址解析** (session-settled: user-approved — chosen over运行时继续拉远程 Supabase/jsDelivr：满足离线核心编辑)。Governs R3, R4.
- **身份与账号：无登录注册** (session-settled: user-directed — chosen over云账号同步：用户明确本期不做)。Governs R12.
- **分发：安装包可拷贝分发，官网下载页本期不做** (session-settled: user-directed)。Governs R7, R13.

### How This Work Fits Together

<!-- ce-section: work-relationships -->

- **M1 — 生产构建与本地资产（R1–R5）** → Enables M2
- **M2 — Tauri 安装包（R6–R9）** → Depends on M1；Enables M3
- **M3 — 优化（R10–R11，可选）** → Depends on M2 验收

### Actors

- **A1. 终端用户（Windows）** — 安装后启动 `Z3D.exe`，本地编辑与保存，无需账号。
- **A2. 构建/发布者** — 执行构建脚本产出安装包。

### Requirements

**M1 — 生产构建与浏览器验收**

- R1. M1 结束时，仓库提供一键「桌面应用生产构建」入口，产出可独立启动的生产服务器产物（非 `bun dev`、非 turbo watch）。
- R2. 生产模式冷启动后 60 秒内，应用进程树对磁盘的**新增写入量**应低于 200MB（不含用户主动保存场景产生的写入）；该指标在 M1 阶段于本机浏览器 + 生产服务器联调时即可测量。
- R3. 生产运行时，相对路径资产通过可配置的本地资产基址解析，不依赖外网即可加载 M1 镜像清单内的资源。
- R4. KTX2 Basis WASM 从安装/部署目录加载，不依赖 jsDelivr。
- R5. M1 验收时，编辑器主界面与 Web 端 `layoutVersion="v2"` 的 `local-editor` 体验一致。

**M2 — Tauri 安装包**

- R6. M2 结束时产出 Windows 安装程序，安装后可启动 `Z3D.exe`。
- R7. 终端用户无需安装 Node、Bun 或克隆仓库。
- R8. WebView 加载本机 loopback 上的生产构建 UI。
- R9. 断网状态下可完成启动、编辑、放置清单内物品、保存场景。

**M3 — 优化（可选）**

- R10. 场景自动保存 debounce，默认不超过 2s 一次持久化批次。
- R11. 定义基础包与完整物品资源包的分层策略。

**跨里程碑**

- R12. 无登录注册；场景仅存本机。
- R13. 无官网、自动更新 UI。
- R14. 场景持久化沿用 SQLite local-first 语义。
- R15. 文档说明构建、安装与卸载。

### Key Flows

**F1. 终端用户首次安装并编辑** — 安装 → 启动 `Z3D.exe` → 本地编辑 → SQLite 保存。

**F2. 内部构建者产出安装包** — 构建脚本 → 安装包 → 新机验证。

**F3. 开发者验收 M1** — 生产构建 + 本地资产 → 浏览器按 R2/R5 验收。

### Acceptance Examples

**AE1. 断网核心编辑（covers R9）** — M2 安装、断网、放置清单内物品并保存，重启可加载。

**AE2. 生产模式刷盘（covers R2）** — 冷启动 60s 内仅浏览 UI，进程树磁盘写入 < 200MB（任务管理器或 Performance Monitor 测量）。

**AE3. 无登录（covers R12）** — 全新安装无登录/注册入口。

**AE4. 布局一致（covers R5）** — 与 Web `local-editor` 功能区一致；允许窗口 chrome 差异。

### Success Criteria

- M1：R2–R5 在浏览器生产实例通过；有可重复构建脚本。
- M2：干净 Windows 机通过安装包满足 AE1、AE3、AE4。
- M3（若做）：R10 +  documented 体积目标。

### Scope Boundaries

**In scope:** Win10/11 x64；Tauri；本地资产；SQLite；构建文档。

**Deferred:** 官网；自动更新；登录；macOS/Linux；户型图；代码签名（M2 不阻塞）。

### Dependencies / Assumptions

- 构建机需 Rust + Tauri 2 + Windows SDK。
- 目标机需 WebView2；安装程序在缺失时引导安装（per KTD3）。
- `catalog-items.tsx` 中 Supabase 硬编码 URL 必须在 M1/M2 改为本地可解析。

### Outstanding Questions

**Resolved in Planning Contract (KTDs):** OQ1 NSIS；OQ2 内嵌 Node；OQ3 M2 用 manifest-min 子集；OQ4 `%APPDATA%/Z3D/data`；OQ6 动态 loopback 端口。

**Deferred (non-blocking):** OQ5 代码签名时机；M3 完整包体积上限具体 MB。

### Sources / Research

- `docs/ideation/2026-08-07-z3d-windows-desktop-ideation.html`
- `docs/磁盘占用问题.md`
- `packages/viewer/src/lib/asset-url.ts`
- `packages/viewer/src/lib/ktx2-loader.ts`
- `packages/editor/src/components/ui/item-catalog/catalog-items.tsx`
- `apps/editor/app/page.tsx`
- `packages/mcp/src/storage/index.ts`

---

## Planning Contract

### Key Technical Decisions

- **KTD1. Next.js `output: 'standalone'` + Node sidecar** — 复用现有 API 路由与 MCP SQLite，避免重写场景 CRUD。Governs U1, U7.
- **KTD2. Windows 安装包默认 NSIS** — 使用 Tauri 2 默认 Windows 打包；MSI 不作为 M2 必须产物。Governs U8.
- **KTD3. 安装包内嵌 `node.exe` + standalone bundle** — 满足 R7；不依赖用户预装 Node。Governs U7, U8.
- **KTD4. M2 物品清单采用 manifest-min 子集** — `catalog-items.tsx` 全量 Supabase URL 约数百 MB；M2 仅镜像 manifest 列出的 GLB + 现有 `public/` 资产；完整包留 M3/U10。Governs U3, U4.
- **KTD5. loopback 动态端口** — Tauri 启动时分配空闲端口，通过环境变量注入 Next；固定 8302 仅作 dev 默认。Governs U6, U7.
- **KTD6. 桌面 SQLite 路径 `%APPDATA%/Z3D/data/pascal.db`** — 通过 `PASCAL_DATA_DIR` 设置；与 Web `~/.pascal` 隔离但语义一致。Governs U7.
- **KTD7. 桌面 catalog 切换** — `NEXT_PUBLIC_DESKTOP_CATALOG=1` 时使用精简 catalog 模块 + `import()` 懒加载，避免首屏拉全量。Governs U4.

### High-Level Technical Design

```mermaid
flowchart TB
  subgraph install["安装目录"]
    EXE[Z3D.exe]
    NODE[node.exe]
    APP[standalone Next app]
    ASSETS[resources/assets]
    BASIS[basis WASM]
  end
  EXE -->|spawn| NODE
  EXE -->|WebView2| UI[React UI loopback]
  NODE --> APP
  APP --> API[api/scenes]
  API --> DB[(SQLite %APPDATA%/Z3D)]
  UI --> ASSETS
  UI --> BASIS
```

**M1 路径：** `build:desktop:app` → 本地 `serve-assets` + `next start` → 浏览器验收。

**M2 路径：** stage standalone + node + assets → `src-tauri` 启动 sidecar → WebView → loopback。

### Sequencing

| Phase | Units | Milestone |
|-------|-------|-----------|
| M1 | U1 → U2 → U3 → U4 → U5 → U6 | 浏览器生产验收 |
| M2 | U7 → U8 | 安装包 + AE1/3/4 |
| M3 | U9 → U10（可选） | R10/R11 |

### Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| catalog 全量离线体积过大 | KTD4 manifest-min；M3 分层包 |
| Next standalone 在 monorepo 路径复杂 | `prepare-standalone.mjs` 整理依赖 |
| 本机无 Rust 无法本地打 tauri | U8 文档 + CI 可选；M1 不依赖 Rust |
| WebView2 缺失 | 安装器引导 WebView2 bootstrapper |

---

## Implementation Units

### U1. Standalone 生产构建管线

**Goal:** 实现 R1 — 一键桌面生产构建，产出可 `next start` 的 standalone 目录。

**Covers:** R1

**Dependencies:** 无

**Files:**
- `apps/editor/next.config.ts` — 增加 `output: 'standalone'`
- `package.json` — `build:desktop:app` 脚本
- `scripts/build-desktop-app.ps1` — turbo build + standalone 准备
- `scripts/prepare-standalone.mjs` — 复制 monorepo 依赖到 standalone
- `turbo.json` — 透传 `NEXT_PUBLIC_ASSETS_CDN_URL` 等 env

**Approach:**
1. `next.config.ts` 设 `output: 'standalone'`；`next build` 使用 `--webpack`（与 dev 一致）。
2. 根脚本：`turbo run build --filter=editor...` 后执行 `prepare-standalone.mjs`。
3. `turbo.json` `build.env` 增加 `NEXT_PUBLIC_ASSETS_CDN_URL`, `NEXT_PUBLIC_DESKTOP_CATALOG`, `PASCAL_DATA_DIR`, `PASCAL_DB_PATH`, `PORT`。

**Test scenarios:**
- TS1: `npm run build:desktop:app` 退出码 0，产出 `apps/editor/.next/standalone` 可运行。
- TS2: standalone 目录内 `node server.js` 可响应 `/` HTTP 200。

**Verification:** 手动执行构建脚本；`curl` loopback 根路径。

---

### U2. 桌面环境变量与示例配置

**Goal:** 为本地 CDN 与桌面模式提供可复制的 env 模板。

**Covers:** R3（配置面）

**Dependencies:** U1

**Files:**
- `.env.desktop.example`
- `docs/desktop-install.md`（初稿，U8 完善）

**Approach:**
1. 定义 `NEXT_PUBLIC_ASSETS_CDN_URL=http://127.0.0.1:3920`（与 assets 服务端口一致）。
2. 定义 `NEXT_PUBLIC_DESKTOP_CATALOG=1`。
3. 文档说明复制为 `.env.desktop` 并与构建脚本联动。

**Test scenarios:**
- TS1: 使用 `.env.desktop` 构建后，`ASSETS_CDN_URL` 在运行时指向本地。

**Verification:** 构建日志或运行时 `resolveCdnUrl('/items/...')` 返回 localhost URL。

---

### U3. 资产镜像脚本

**Goal:** 实现 R3 — 将 manifest 列出的资源镜像到 `resources/assets`。

**Covers:** R3

**Dependencies:** U2

**Files:**
- `scripts/mirror-assets.ps1`
- `scripts/asset-manifest-min.json` — M2 最小物品/材质清单
- `resources/assets/`（gitignore，构建产物）

**Approach:**
1. manifest 列出：现有 `apps/editor/public` 子集 + 必要远程 GLB URL（从 catalog 提取）。
2. 脚本下载/复制到 `resources/assets`，保持 `/items/...` 路径结构。
3. `build:desktop:app` 可选调用 mirror（或独立 `mirror:assets`）。

**Test scenarios:**
- TS1: mirror 后 `resources/assets/items/` 存在 manifest 中每个条目。
- TS2: 断网时本地 static server 可 200 返回镜像文件。

**Verification:** `mirror-assets.ps1` 成功；抽样 HTTP GET 本地路径。

---

### U4. 桌面 Catalog 本地化与懒加载

**Goal:** 去除运行时对 Supabase 物品 URL 的硬依赖，满足 R3、R9。

**Covers:** R3, R9

**Dependencies:** U3

**Files:**
- `packages/editor/src/components/ui/item-catalog/catalog-items.desktop.ts` — 相对路径 `/items/...`
- `packages/editor/src/components/ui/item-catalog/item-catalog.tsx` — 按 env 动态 import
- `packages/editor/src/components/ui/item-catalog/catalog-items.tsx` — 保持 Web 默认

**Approach:**
1. `catalog-items.desktop.ts` 仅包含 manifest-min 子集，URL 为 `/items/system/...` 形式。
2. `item-catalog.tsx`：当 `NEXT_PUBLIC_DESKTOP_CATALOG=1` 时 `import('./catalog-items.desktop')`，否则现有 catalog。
3. 不修改 Web 默认行为。

**Test scenarios:**
- TS1: desktop env 下 catalog 条目 URL 不含 `supabase.co`。
- TS2: Web env 下仍使用原 `catalog-items.tsx`。

**Verification:** 代码审查 + 生产实例中打开物品面板，Network 无 Supabase 请求。

---

### U5. KTX2 本地 Basis transcoder

**Goal:** 实现 R4 — WASM 从本地加载。

**Covers:** R4

**Dependencies:** U3

**Files:**
- `packages/viewer/src/lib/ktx2-loader.ts`
- `resources/assets/basis/` 或 `apps/editor/public/basis/` — 复制 drei basis 文件

**Approach:**
1. mirror 脚本包含 basis WASM/JS 到 `/basis/`。
2. `ktx2-loader.ts`：当 `NEXT_PUBLIC_ASSETS_CDN_URL` 为 localhost 时 `setTranscoderPath` 指向 `${CDN}/basis/`；否则保持 jsDelivr（Web 兼容）。

**Test scenarios:**
- TS1: 桌面生产模式下加载 `.ktx2` 材质无 jsDelivr 请求。
- TS2: 普通 Web CDN 模式行为不变。

**Verification:** Network 面板无 `cdn.jsdelivr.net`；材质正常显示。

---

### U6. M1 本地生产运行与刷盘验收

**Goal:** 实现 R2、R5 的 M1 验收路径。

**Covers:** R2, R5

**Dependencies:** U1–U5

**Files:**
- `scripts/serve-assets.mjs` — 静态服务 `resources/assets`
- `scripts/run-desktop-prod.ps1` — 启动 assets + `next start`
- `scripts/benchmark-desktop-disk.ps1` — 60s 写入采样（可选 wrapper）

**Approach:**
1. `run-desktop-prod.ps1`：先 mirror（若缺失）→ serve assets → standalone `node server.js`。
2. 文档记录 AE2 测量步骤。
3. 对比 Web `local-editor` 与 loopback 生产 UI 布局。

**Test scenarios:**
- TS1: `run-desktop-prod.ps1` 后浏览器打开编辑器可编辑。
- TS2: AE2 — 60s 磁盘写入 < 200MB（记录测量截图或日志）。

**Verification:** 执行 benchmark 脚本；人工 AE4 布局对比。

---

### U7. Tauri 2 脚手架与 sidecar 启动

**Goal:** 实现 R6–R8、R14 — `.exe` 启动 loopback 生产 UI + SQLite。

**Covers:** R6, R7, R8, R14

**Dependencies:** U6

**Files:**
- `src-tauri/tauri.conf.json`
- `src-tauri/Cargo.toml`
- `src-tauri/src/main.rs` — 启动 node sidecar、assets server、动态端口
- `src-tauri/capabilities/default.json`
- `.gitignore` — `src-tauri/target`, staged resources

**Approach:**
1. `tauri init` 配置 `productName: Z3D`，Windows NSIS。
2. Rust 启动：解压/定位 `resources/bin/node.exe` + standalone；spawn `node server.js`；设置 `PASCAL_DATA_DIR=%APPDATA%/Z3D/data`。
3. WebView URL = `http://127.0.0.1:{port}`。
4. 内嵌或并行启动 assets 静态服务（端口与 KTD5 协调）。

**Test scenarios:**
- TS1: `cargo tauri dev` 打开编辑器主界面。
- TS2: 场景保存后 `%APPDATA%/Z3D/data/pascal.db` 存在且可再次加载。

**Verification:** 本地 `tauri dev`；检查 AppData 路径。

---

### U8. 安装包构建、文档与 M2 验收

**Goal:** 实现 R6、R7、R15；完成 M2 签收。

**Covers:** R6, R7, R15, R9（集成）

**Dependencies:** U7

**Files:**
- `scripts/stage-tauri-bundle.ps1` — 复制 standalone、node、assets 到 `src-tauri/resources`
- `scripts/build-desktop.ps1` — 全量桌面构建入口
- `docs/desktop-install.md` — 构建/安装/卸载说明
- `package.json` — `desktop:build`, `desktop:run`

**Approach:**
1. stage 脚本组装 `src-tauri/resources/z3d-app` + `bin/node.exe` + assets。
2. `cargo tauri build` 产出 NSIS 安装程序到 `src-tauri/target/release/bundle/`。
3. 文档：构建前置（Rust、WebView2）、安装步骤、卸载、AE1 断网测试步骤。

**Test scenarios:**
- TS1: 安装包在干净 VM 安装并启动。
- TS2: AE1 断网编辑通过。
- TS3: AE3 无登录入口。

**Verification:** 新机安装测试；AE1/3/4 清单勾选。

---

### U9. 自动保存 debounce 调优（M3，可选）

**Goal:** 实现 R10。

**Covers:** R10

**Dependencies:** U8

**Files:**
- `packages/editor/src/hooks/use-auto-save.ts` — 当前 `AUTOSAVE_DEBOUNCE_MS=1000`

**Approach:**
1. 评估编辑会话 SQLite 写入频率；若已满足 R10 则仅文档确认。
2. 必要时将 debounce 调至 ≤2000ms 并验证无数据丢失。

**Test scenarios:**
- TS1: 连续快速操作后 SQLite 写入批次 ≤ 每 2s 一次（抽样日志）。

**Verification:** 手动编辑 + 观察 DB 文件 mtime/写入计数。

---

### U10. 分层安装包策略（M3，可选）

**Goal:** 实现 R11。

**Covers:** R11

**Dependencies:** U8

**Files:**
- `scripts/asset-manifest-full.json`
- `docs/desktop-install.md` — 补充「基础包 vs 完整包」

**Approach:**
1. 定义两档 manifest 与体积目标（具体 MB 在实现时记录）。
2. 可选第二安装包或安装时组件选择（deferred 细节至实现）。

**Test scenarios:**
- TS1: 基础包安装体积 documented；核心 AE1 仍通过。

**Verification:** 测量安装目录大小；AE1。

---

## Verification Contract

### 构建与类型检查

```powershell
# M1 生产构建
npm run build:desktop:app

# 类型检查（变更包）
npm run check-types
```

### M1 烟雾测试

```powershell
npm run desktop:run   # 或 scripts/run-desktop-prod.ps1
# 浏览器访问输出的 loopback URL
```

### M2 打包（需 Rust toolchain）

```powershell
npm run desktop:build
# 产物: src-tauri/target/release/bundle/nsis/*.exe
```

### 刷盘验收（AE2）

```powershell
scripts/benchmark-desktop-disk.ps1
# 或任务管理器：Z3D.exe + node 子进程「磁盘写入」列，启动后 60s 增量 < 200MB
```

### 质量门

- 变更涉及 `packages/viewer` 或 `packages/editor` 时运行 `npm run lint`。
- 不引入新的空 catch；遵循 AGENTS.md 分层边界。
- M2 交付前在干净 Windows 环境完成 AE1、AE3、AE4 人工清单。

---

## Definition of Done

### Global

- [ ] U1–U8 全部完成，M2 验收清单通过。
- [ ] `artifact_readiness` 保持 `implementation-ready`；无未解决的 blocking OQ。
- [ ] `docs/desktop-install.md` 描述构建、安装、卸载与断网测试。
- [ ] 未提交 `src-tauri/resources/` 内数百 MB stage 产物到 git（gitignore 正确）。
- [ ] Web 默认路径（非 desktop env）行为无回归。

### Per-unit

| Unit | Done when |
|------|-----------|
| U1 | `build:desktop:app` 可重复成功 |
| U2 | `.env.desktop.example` 与构建脚本对齐 |
| U3 | manifest-min 资源可本地 HTTP 访问 |
| U4 | desktop catalog 无 Supabase 运行时请求 |
| U5 | KTX2 无 jsDelivr 依赖（桌面模式） |
| U6 | AE2 + AE4 在浏览器生产实例通过 |
| U7 | `tauri dev` 可编辑并保存场景 |
| U8 | NSIS 安装包 + AE1/3/4 新机通过 |
| U9 | R10 验证或调参完成（若做 M3） |
| U10 | 分层策略 documented（若做 M3） |
