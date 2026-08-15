#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    if std::env::args().any(|arg| arg == "--warmup") {
        if let Err(error) = auto3d_lib::warm_runtime() {
            eprintln!("[auto3d] warmup failed: {error}");
            std::process::exit(1);
        }
        return;
    }

    auto3d_lib::run();
}
