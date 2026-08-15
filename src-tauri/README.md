# Auto3D Tauri shell

Windows desktop wrapper around the Next.js standalone editor.

## Layout

- `src/lib.rs` — spawns bundled `node.exe`, assets CDN, and Next server; opens WebView2 on loopback
- `resources/` — staged by `npm run desktop:stage` (not committed; see root `.gitignore`)
- `frontend/index.html` — placeholder until the backend is ready

## Commands

```powershell
npm run desktop:stage   # copy standalone + node + assets into resources/
npm run desktop:dev     # cargo tauri dev
npm run desktop:build   # full NSIS installer
```

Requires Rust + `cargo install tauri-cli --locked`.
