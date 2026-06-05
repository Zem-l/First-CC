use std::borrow::Cow;
use tauri::Manager;
use tauri_plugin_notification::NotificationExt;
use tauri_plugin_system_tray::{Event as TrayEvent, SystemTray, SystemTrayEvent, SystemTrayMenu};
use tauri_plugin_global_shortcut::GlobalShortcutExt;

#[tauri::command]
fn toggle_timer() {
    // 这个命令会被前端调用
    println!("Toggle timer");
}

#[tauri::command]
fn show_window(window: tauri::Window) {
    if let Err(e) = window.show() {
        eprintln!("Failed to show window: {}", e);
    }
    if let Err(e) = window.set_focus() {
        eprintln!("Failed to focus window: {}", e);
    }
}

#[tauri::command]
fn hide_window(window: tauri::Window) {
    if let Err(e) = window.hide() {
        eprintln!("Failed to hide window: {}", e);
    }
}

fn main() {
    // 创建系统托盘菜单
    let tray_menu = SystemTrayMenu::new()
        .add_item(Cow::Borrowed("显示窗口"))
        .add_item(Cow::Borrowed("隐藏窗口"))
        .add_native_item(tauri_plugin_system_tray::SystemTrayMenuItem::Separator)
        .add_item(Cow::Borrowed("退出"));

    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .system_tray(SystemTray::new().with_menu(tray_menu))
        .on_system_tray_event(|app, event| match event {
            SystemTrayEvent::LeftClick { .. } => {
                if let Some(window) = app.get_webview_window("main") {
                    if window.is_visible().unwrap_or(false) {
                        let _ = window.hide();
                    } else {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
            }
            SystemTrayEvent::MenuItemClick { id, .. } => match id.as_str() {
                "显示窗口" => {
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
                "隐藏窗口" => {
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.hide();
                    }
                }
                "退出" => {
                    app.exit(0);
                }
                _ => {}
            },
            _ => {}
        })
        .invoke_handler(tauri::generate_handler![toggle_timer, show_window, hide_window])
        .setup(|app| {
            // 注册全局快捷键
            let shortcut = "CmdOrCtrl+Shift+P";
            app.global_shortcut().register(shortcut, move || {
                // 全局快捷键触发时，通知前端
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.emit("global-shortcut-toggle", ());
                }
            })?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}