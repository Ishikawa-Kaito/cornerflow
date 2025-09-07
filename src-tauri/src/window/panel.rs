use tauri::{AppHandle, Emitter, Manager};

use crate::config::models::Corner;

pub fn compute_panel_position(
    corner: &Corner,
    monitor_width: i32,
    monitor_height: i32,
    panel_width: i32,
    panel_height: i32,
    gap: i32,
) -> (i32, i32) {
    match corner {
        Corner::TopLeft => (gap, gap),
        Corner::TopRight => (monitor_width - panel_width - gap, gap),
        Corner::BottomLeft => (gap, monitor_height - panel_height - gap),
        Corner::BottomRight => (monitor_width - panel_width - gap, monitor_height - panel_height - gap),
    }
}

pub fn show_panel(app: &AppHandle, corner: &Corner) {
    if let Some(win) = app.get_webview_window("panel") {
        let scale = win.scale_factor().unwrap_or(1.0);
        let panel_phys_w = (420.0 * scale) as i32;
        let panel_phys_h = (700.0 * scale) as i32;

        if let Ok(Some(monitor)) = win.primary_monitor() {
            let mon_w = monitor.size().width as i32;
            let mon_h = monitor.size().height as i32;
            let gap = (8.0 * scale) as i32;
            let (x, y) =
                compute_panel_position(corner, mon_w, mon_h, panel_phys_w, panel_phys_h, gap);
            let _ =
                win.set_position(tauri::Position::Physical(tauri::PhysicalPosition::new(x, y)));
        }

        let _ = win.show();
        let _ = win.set_focus();
        let _ = app.emit("cornerflow://panel-shown", ());
    }
}

pub fn hide_panel(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("panel") {
        let _ = win.hide();
        let _ = app.emit("cornerflow://panel-hidden", ());
    }
}
