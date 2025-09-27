mod commands;
mod config;
mod mouse;
mod tray;
mod window;

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use tauri::{Manager, RunEvent};

use commands::AppState;
use config::persistence::load_config;
use mouse::corner::{CornerDetector, CornerEvent};
use mouse::hook::start_mouse_hook;
use mouse::monitor::get_primary_monitor_size;
use window::panel;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            commands::get_config,
            commands::save_config,
            commands::execute_action,
            commands::add_button,
            commands::update_button,
            commands::delete_button,
            commands::reorder_buttons,
            commands::update_settings,
            commands::show_settings_window,
            commands::close_settings_window,
            commands::hide_panel_window,
        ])
        .setup(|app| {
            let config_dir = dirs::data_dir()
                .expect("Could not determine app-data directory")
                .join("cornerflow");
            let config = load_config(&config_dir);
            let config_arc = Arc::new(Mutex::new(config));
            let panel_visible = Arc::new(AtomicBool::new(false));

            app.manage(AppState {
                config: Arc::clone(&config_arc),
                config_dir: config_dir.clone(),
                panel_visible: Arc::clone(&panel_visible),
            });

            tray::create_tray(app).expect("Failed to create system tray");

            let (mon_w, mon_h) = get_primary_monitor_size();
            let rx = start_mouse_hook();
            let app_handle = app.handle().clone();
            let config_for_hook = Arc::clone(&config_arc);
            let panel_vis = Arc::clone(&panel_visible);

            tauri::async_runtime::spawn(async move {
                let initial_cfg = config_for_hook.lock().unwrap_or_else(|p| p.into_inner()).clone();
                let mut detector = CornerDetector::new(
                    initial_cfg.settings.trigger_corner,
                    initial_cfg.settings.trigger_delay_ms as u64,
                    mon_w, mon_h,
                );

                loop {
                    match rx.recv() {
                        Ok((x, y)) => {
                            if !panel_vis.load(Ordering::Relaxed) {
                                detector.set_panel_visible(false);
                            }
                            {
                                let cfg = config_for_hook.lock().unwrap_or_else(|p| p.into_inner());
                                detector.update_corner(cfg.settings.trigger_corner.clone());
                                detector.update_delay(cfg.settings.trigger_delay_ms as u64);
                            }
                            match detector.feed(x, y) {
                                CornerEvent::Show(ref corner) => {
                                    panel_vis.store(true, Ordering::Relaxed);
                                    panel::show_panel(&app_handle, corner);
                                }
                                CornerEvent::Hide | CornerEvent::None => {}
                            }
                        }
                        Err(_) => { eprintln!("Mouse hook channel closed"); break; }
                    }
                }
            });

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|_app_handle, event| {
            match event {
                RunEvent::ExitRequested { api, .. } => {
                    api.prevent_exit();
                }
                RunEvent::Exit => {
                    std::process::exit(0);
                }
                _ => {}
            }
        });
}
