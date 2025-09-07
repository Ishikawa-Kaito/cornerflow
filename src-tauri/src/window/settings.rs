use tauri::{AppHandle, Manager};

pub fn show_settings(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("settings") {
        let _ = win.center();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

pub fn hide_settings(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("settings") {
        let _ = win.hide();
    }
}
