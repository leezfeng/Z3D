# Auto3D Windows 桌面版

## 前置条件

### M1（浏览器生产验收）

- Node.js 18+
- Bun 或 npm
- Windows PowerShell

### M2（Tauri 安装包）

- 上述全部
- [Rust](https://rustup.rs)（stable）
- Tauri CLI：`cargo install tauri-cli --locked`
- Windows 10/11 x64 + WebView2（安装程序会在缺失时引导安装）

## 一次性配置

```powershell
cd D:\zhaofeng\workspace\Z3D
copy .env.desktop.example .env.desktop
```

`.env.desktop` 会设置：

- `NEXT_PUBLIC_ASSETS_CDN_URL=`（空）— 同源加载 `/items`、`/basis`（不要再指向 `:3920`）
- `NEXT_PUBLIC_DESKTOP_CATALOG=1` — 使用离线物品目录

桌面版运行时，SQLite 数据目录为 `%APPDATA%\Auto3D\data\pascal.db`（由 Tauri 壳自动设置 `PASCAL_DATA_DIR`）。

## M1 构建与运行（浏览器验收）

```powershell
# 1. 镜像 public 资产 + Basis WASM 到 resources/assets
npm run mirror:assets

# 2. 生产构建（standalone）
npm run desktop:build:app

# 3. 启动生产实例（本地 CDN + Next standalone）
npm run desktop:run
```

浏览器打开终端输出的地址（默认 `http://127.0.0.1:8303`）。

## M2 构建与安装包

```powershell
# 全量安装包构建（standalone + stage + cargo tauri build）
npm run desktop:build
```

若本机未安装 Rust，脚本仍会完成 standalone 与 `src-tauri/resources` 打包准备，并提示安装 Rust 后执行 `cargo tauri build`。

产物路径：

```
src-tauri/target/release/bundle/nsis/Auto3D_0.1.0_x64-setup.exe
```

### 开发调试（Tauri 壳）

```powershell
npm run desktop:dev
```

会先执行 `stage-tauri-bundle.ps1`，再启动 `cargo tauri dev`（`beforeDevCommand` 已留空，避免重复 stage 导致路径错误）。

### 启动耗时说明

安装程序会在**安装结束时自动预加载**一次运行时（`auto3d.exe --warmup`），把 Node 与 Next 模块读入系统缓存。正常情况下，安装完成后**第一次双击打开**应明显快于未预热的冷启动。

### Windows Defender 排除项

请排除 **安装目录**（例如 `C:\Program Files\Auto3D` 或 `C:\Users\你\AppData\Local\Programs\Auto3D`），**不是**源码目录 `D:\zhaofeng\workspace\Z3D`。

若启动失败，请查看日志：

```
%APPDATA%\Auto3D\logs\startup.log
%APPDATA%\Auto3D\logs\node-server.log
```

已做的优化：

- 仅 **一个** Node 进程（UI + 本地资源同源）
- `NODE_COMPILE_CACHE` 持久化到 `%APPDATA%\Auto3D\node-compile-cache`（第二次及以后更快）
- `/api/health` 就绪即跳转（30ms 轮询）

### 仅 stage 资源（不编译 Rust）

```powershell
npm run desktop:stage
```

将以下内容复制到 `src-tauri/resources/`：

- `bin/node.exe` — 内嵌 Node 运行时
- `z3d-app/` — Next standalone 生产包
- `assets/` — 本地镜像资源
- `serve-assets.mjs` — 本地 CDN 静态服务

## 刷盘验收（AE2）

1. 在一个终端运行 `npm run desktop:run`（M1）或安装后启动 `Auto3D.exe`（M2）
2. 启动后 **不要保存场景**，仅浏览 UI
3. 另一个终端：

```powershell
npm run desktop:benchmark
```

60 秒内进程树磁盘写入应 **< 200MB**。

## 断网验收（AE1）

1. 安装并启动 `Auto3D.exe`（或 M1 下 `desktop:run`）
2. 断开网络
3. 从物品栏放置 Cactus / Sofa 等本地 catalog 物品
4. 保存场景并重启应用 — 应仍可加载

## 无登录验收（AE3）

全新安装后，主界面不应出现登录/注册入口。场景数据仅存本机 `%APPDATA%\Auto3D\data\`。

## 卸载

1. Windows「设置 → 应用 → 已安装的应用」中卸载 **Auto3D**
2. 如需清除本地场景数据，手动删除 `%APPDATA%\Auto3D\`

## 与 dev 模式的区别

| | `bun dev` | `desktop:run` / `Auto3D.exe` |
|---|---|---|
| 编译 | 持续 watch 写 `.next` | 构建一次 |
| 物品 | Supabase CDN | 本地 `/items` |
| KTX2 | jsDelivr | 本地 `/basis` |
| 数据目录 | `~/.pascal` | `%APPDATA%\Auto3D\data` |

**终端用户不应使用 `bun dev`。**

## 脚本速查

| 命令 | 说明 |
|---|---|
| `npm run mirror:assets` | 镜像 manifest-min 资源 |
| `npm run desktop:build:app` | 仅 standalone 生产构建（M1） |
| `npm run desktop:run` | 浏览器 + 生产服务器（M1 验收） |
| `npm run desktop:stage` | 组装 Tauri 资源目录 |
| `npm run desktop:dev` | Tauri 开发模式 |
| `npm run desktop:build` | 全量 NSIS 安装包（M2） |
| `npm run desktop:benchmark` | AE2 刷盘采样 |

## 计划文档

`docs/plans/2026-08-07-001-feature-z3d-windows-desktop-plan.md`
