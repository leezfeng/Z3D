use std::fs::{OpenOptions, create_dir_all};
use std::io::{Read, Write};
use std::net::TcpListener;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, LogicalSize, Manager, RunEvent, Size, WebviewWindow, WindowEvent};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

struct BackendState {
    server_child: Child,
}

impl BackendState {
    fn kill_all(&mut self) {
        let _ = self.server_child.kill();
        let _ = self.server_child.wait();
    }
}

fn pick_port() -> u16 {
    TcpListener::bind("127.0.0.1:0")
        .expect("failed to bind ephemeral port")
        .local_addr()
        .expect("failed to read ephemeral port")
        .port()
}

fn pascal_data_dir() -> PathBuf {
    #[cfg(windows)]
    {
        let appdata = std::env::var("APPDATA").unwrap_or_else(|_| ".".into());
        return PathBuf::from(appdata).join("Auto3D").join("data");
    }
    #[cfg(not(windows))]
    {
        let home = std::env::var("HOME").unwrap_or_else(|_| ".".into());
        PathBuf::from(home).join(".auto3d").join("data")
    }
}

fn z3d_home_dir() -> PathBuf {
    pascal_data_dir()
        .parent()
        .map(Path::to_path_buf)
        .unwrap_or_else(|| PathBuf::from("."))
}

fn node_compile_cache_dir() -> PathBuf {
    z3d_home_dir().join("node-compile-cache")
}

fn startup_log_path() -> PathBuf {
    z3d_home_dir().join("logs").join("startup.log")
}

fn node_stderr_log_path() -> PathBuf {
    z3d_home_dir().join("logs").join("node-server.log")
}

fn startup_log(message: &str) {
    let log_path = startup_log_path();
    if create_dir_all(log_path.parent().unwrap_or(Path::new("."))).is_err() {
        return;
    }
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_secs())
        .unwrap_or(0);
    if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(log_path) {
        let _ = writeln!(file, "[{timestamp}] {message}");
    }
}

fn install_dir_from_exe() -> Result<PathBuf, String> {
    let exe = std::env::current_exe().map_err(|error| format!("current_exe failed: {error}"))?;
    exe.parent()
        .map(Path::to_path_buf)
        .ok_or_else(|| "install directory unavailable".to_string())
}

/// Tauri `resource_dir()` often returns Win32 extended paths (`\\?\D:\...`).
/// Passing those to Node as `argv[1]` / `current_dir` makes Node resolve the
/// script path as `D:` and crash with `EISDIR: lstat 'D:'`.
fn normalize_fs_path(path: &Path) -> PathBuf {
    let raw = path.to_string_lossy();
    if let Some(stripped) = raw.strip_prefix(r"\\?\") {
        PathBuf::from(stripped)
    } else {
        path.to_path_buf()
    }
}

fn runtime_layout_ok(root: &Path) -> bool {
    let root = normalize_fs_path(root);
    root.join("bin").join("node.exe").exists()
        && root.join("z3d-app").join("server.js").exists()
        && root.join("z3d-app").join("node_modules").join("next").exists()
}

fn resolve_resource_root_from_install_dir(install_dir: &Path) -> Result<PathBuf, String> {
    let install_dir = normalize_fs_path(install_dir);
    let candidates = [
        install_dir.join("resources"),
        install_dir.clone(),
        install_dir.join("_up_"),
    ];

    for candidate in candidates {
        let candidate = normalize_fs_path(&candidate);
        if runtime_layout_ok(&candidate) {
            startup_log(&format!("using runtime root: {}", candidate.display()));
            return Ok(candidate);
        }
    }

    Err(format!(
        "runtime files not found near {} (expected bin/node.exe and z3d-app/server.js)",
        install_dir.display()
    ))
}

fn resource_root_from_exe() -> Result<PathBuf, String> {
    resolve_resource_root_from_install_dir(&install_dir_from_exe()?)
}

fn resource_root(handle: &AppHandle) -> Result<PathBuf, String> {
    if let Ok(dir) = handle.path().resource_dir() {
        let dir = normalize_fs_path(&dir);
        if runtime_layout_ok(&dir) {
            startup_log(&format!("using tauri resource_dir: {}", dir.display()));
            return Ok(dir);
        }
        startup_log(&format!(
            "tauri resource_dir missing runtime files: {}",
            dir.display()
        ));
    }

    resource_root_from_exe()
}

fn require_path(path: &Path, label: &str) -> Result<(), String> {
    if path.exists() {
        Ok(())
    } else {
        Err(format!("missing {label}: {}", path.display()))
    }
}

fn spawn_next_server(
    node: &Path,
    app_dir: &Path,
    app_port: u16,
    data_dir: &Path,
) -> Result<Child, String> {
    // Always use plain Win32 paths + relative entry script so Node never sees `\\?\`.
    let node = normalize_fs_path(node);
    let app_dir = normalize_fs_path(app_dir);
    let data_dir = normalize_fs_path(data_dir);
    let compile_cache = normalize_fs_path(&node_compile_cache_dir());
    let stderr_log = node_stderr_log_path();
    let _ = create_dir_all(compile_cache.parent().unwrap_or(Path::new(".")));
    let _ = create_dir_all(stderr_log.parent().unwrap_or(Path::new(".")));

    let stderr_file = OpenOptions::new()
        .create(true)
        .append(true)
        .open(&stderr_log)
        .map_err(|error| format!("failed to open node log {}: {error}", stderr_log.display()))?;

    startup_log(&format!(
        "node={} cwd={} entry=server.js",
        node.display(),
        app_dir.display()
    ));

    let mut command = Command::new(&node);
    command
        .current_dir(&app_dir)
        .arg("server.js")
        .env("NODE_ENV", "production")
        .env("PORT", app_port.to_string())
        .env("HOSTNAME", "127.0.0.1")
        // Client bundle already baked same-origin CDN at build time; keep runtime
        // empty so SSR/helpers also resolve `/items/...` against this origin.
        .env("NEXT_PUBLIC_ASSETS_CDN_URL", "")
        .env("NEXT_PUBLIC_DESKTOP_CATALOG", "1")
        .env("PASCAL_DATA_DIR", data_dir.to_string_lossy().to_string())
        .env(
            "NODE_COMPILE_CACHE",
            compile_cache.to_string_lossy().to_string(),
        )
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::from(stderr_file));

    #[cfg(windows)]
    command.creation_flags(CREATE_NO_WINDOW);

    command
        .spawn()
        .map_err(|error| format!("failed to spawn node server: {error}"))
}

fn wait_for_health(port: u16) -> bool {
    for attempt in 0..120 {
        if wait_for_health_once(port) {
            startup_log(&format!("health ok on port {port} after {attempt} attempts"));
            return true;
        }
        let delay = if attempt < 40 { 50 } else { 100 };
        thread::sleep(Duration::from_millis(delay));
    }
    false
}

fn start_backend_at(root: PathBuf) -> Result<(u16, BackendState), String> {
    let root = normalize_fs_path(&root);
    let node = root.join("bin").join("node.exe");
    let app_dir = root.join("z3d-app");
    let server_js = app_dir.join("server.js");

    require_path(&node, "bundled node.exe")?;
    require_path(&server_js, "Next standalone server.js")?;
    require_path(
        &app_dir.join("node_modules").join("next"),
        "standalone next package",
    )?;

    let data_dir = pascal_data_dir();
    create_dir_all(&data_dir)
        .map_err(|error| format!("failed to create data dir {}: {error}", data_dir.display()))?;

    let app_port = pick_port();
    startup_log(&format!(
        "spawning node on port {app_port} from {}",
        app_dir.display()
    ));
    let mut server_child = spawn_next_server(&node, &app_dir, app_port, &data_dir)?;

    // Fail fast if Node exits immediately (e.g. bad path), instead of waiting ~2 minutes.
    for _ in 0..20 {
        match server_child.try_wait() {
            Ok(Some(status)) => {
                return Err(format!(
                    "Node 进程立刻退出（{status}）。请查看 {}",
                    node_stderr_log_path().display()
                ));
            }
            Ok(None) => {}
            Err(error) => {
                return Err(format!("无法检查 Node 进程状态: {error}"));
            }
        }
        if wait_for_health_once(app_port) {
            startup_log(&format!("health ok on port {app_port}"));
            return Ok((app_port, BackendState { server_child }));
        }
        thread::sleep(Duration::from_millis(50));
    }

    if !wait_for_health(app_port) {
        let _ = server_child.try_wait();
        return Err(format!(
            "Next 服务未就绪（端口 {app_port}）。请查看 {}",
            node_stderr_log_path().display()
        ));
    }

    Ok((app_port, BackendState { server_child }))
}

fn wait_for_health_once(port: u16) -> bool {
    let request = format!(
        "GET /api/health HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
    );
    if let Ok(mut stream) = std::net::TcpStream::connect(format!("127.0.0.1:{port}")) {
        let _ = stream.set_read_timeout(Some(Duration::from_millis(300)));
        let _ = stream.set_write_timeout(Some(Duration::from_millis(300)));
        if stream.write_all(request.as_bytes()).is_ok() {
            let mut buf = [0u8; 512];
            if let Ok(read) = stream.read(&mut buf) {
                let response = String::from_utf8_lossy(&buf[..read]);
                return response.contains("200 OK") || response.contains("\"ok\"");
            }
        }
    }
    false
}

fn start_backend(handle: &AppHandle) -> Result<(u16, BackendState), String> {
    start_backend_at(resource_root(handle)?)
}

/// Install-time / CLI warm-up: start Node once to populate OS + V8 compile caches.
pub fn warm_runtime() -> Result<(), String> {
    startup_log("warmup started");
    let root = resource_root_from_exe()?;
    let (_, mut backend) = start_backend_at(root)?;
    backend.kill_all();
    startup_log("warmup finished");
    Ok(())
}

fn fit_window_to_work_area(window: &WebviewWindow) -> Result<(), String> {
    let monitor = window
        .current_monitor()
        .map_err(|error| format!("monitor lookup failed: {error}"))?
        .ok_or_else(|| "no monitor for main window".to_string())?;
    let work = monitor.work_area();
    let scale = monitor.scale_factor();
    let max_w = ((work.size.width as f64) / scale).floor() as u32;
    let max_h = ((work.size.height as f64) / scale).floor() as u32;
    let margin = 16u32;
    let target_w = 1440u32.min(max_w.saturating_sub(margin));
    let target_h = 900u32.min(max_h.saturating_sub(margin));
    let width = target_w.max(960) as f64;
    let height = target_h.max(600) as f64;
    window
        .set_size(Size::Logical(LogicalSize::new(width, height)))
        .map_err(|error| format!("set_size failed: {error}"))?;
    window
        .center()
        .map_err(|error| format!("center failed: {error}"))?;
    startup_log(&format!(
        "window sized to {width}x{height} (work area {max_w}x{max_h})"
    ));
    Ok(())
}

fn show_app(window: &WebviewWindow, app_port: u16) -> Result<(), String> {
    let url = format!("http://127.0.0.1:{app_port}");
    window
        .navigate(
            url.parse()
                .map_err(|error| format!("invalid app url: {error}"))?,
        )
        .map_err(|error| format!("failed to navigate webview: {error}"))?;
    window
        .set_focus()
        .map_err(|error| format!("failed to focus window: {error}"))?;
    Ok(())
}

fn show_startup_error(window: &WebviewWindow, error: &str) {
    let log_path = startup_log_path();
    let error_html_path = z3d_home_dir().join("logs").join("startup-error.html");
    let escaped = error
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;");
    let log_display = log_path.display().to_string();
    let html = format!(
        r#"<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>启动失败</title>
<style>
body{{margin:0;font-family:"Segoe UI","Microsoft YaHei",sans-serif;background:#0b0f17;color:#e5e7eb;display:grid;place-items:center;min-height:100vh}}
.panel{{max-width:640px;padding:24px;line-height:1.6}}
h1{{font-size:20px;margin:0 0 12px}}
p{{color:#fca5a5;margin:0 0 12px;word-break:break-word}}
small{{color:#9ca3af}}
</style></head>
<body><div class="panel"><h1>Auto3D 启动失败</h1><p>{escaped}</p>
<small>日志：{log_display}</small></div></body></html>"#
    );

    if create_dir_all(error_html_path.parent().unwrap_or(Path::new("."))).is_ok() {
        if std::fs::write(&error_html_path, html.as_bytes()).is_ok() {
            // WebView2 often blocks data: URLs; use a real file URL instead.
            let mut file_url = error_html_path.to_string_lossy().replace('\\', "/");
            if !file_url.starts_with('/') {
                file_url = format!("/{file_url}");
            }
            let url = format!("file://{file_url}");
            if let Ok(parsed) = url.parse() {
                let _ = window.navigate(parsed);
            }
        }
    }

    let _ = window.show();
    let _ = window.set_focus();
}

fn reveal_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn setup_tray(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let show = MenuItem::with_id(app, "show", "打开 Auto3D", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "退出 Auto3D", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &quit])?;
    let icon = app
        .default_window_icon()
        .cloned()
        .ok_or("missing default window icon for tray")?;

    TrayIconBuilder::with_id("main")
        .icon(icon)
        .tooltip("Auto3D")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "show" => reveal_main_window(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                reveal_main_window(tray.app_handle());
            }
        })
        .build(app)?;

    Ok(())
}

fn boot_window(handle: AppHandle, window: WebviewWindow) {
    startup_log("desktop boot started");
    let window_for_boot = window.clone();
    thread::spawn(move || {
        let result = (|| {
            let (app_port, backend) = start_backend(&handle)?;
            handle.manage(Mutex::new(backend));
            show_app(&window_for_boot, app_port)
        })();

        if let Err(error) = result {
            startup_log(&format!("boot failed: {error}"));
            eprintln!("[auto3d] backend startup failed: {error}");
            show_startup_error(&window_for_boot, &error);
        }
    });

    let _ = window.show();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            reveal_main_window(app);
        }))
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .setup(|app| {
            let window = app
                .get_webview_window("main")
                .ok_or("main window not found")?;
            if let Err(error) = fit_window_to_work_area(&window) {
                startup_log(&format!("fit window skipped: {error}"));
            }
            setup_tray(app)?;
            boot_window(app.handle().clone(), window);
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app, event| {
            if let RunEvent::Exit = event {
                if let Some(state) = app.try_state::<Mutex<BackendState>>() {
                    if let Ok(mut backend) = state.lock() {
                        backend.kill_all();
                    }
                }
            }
        });
}
