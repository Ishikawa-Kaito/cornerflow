use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::TrayIconBuilder,
    App, Manager,
};

use crate::commands::AppState;
use crate::config::persistence::save_config_atomic;
use crate::window::settings::show_settings;

pub fn create_tray(app: &App) -> Result<(), Box<dyn std::error::Error>> {
    let settings_item = MenuItemBuilder::with_id("settings", "设置").build(app)?;
    let quit_item = MenuItemBuilder::with_id("quit", "退出").build(app)?;

    let menu = MenuBuilder::new(app)
        .item(&settings_item)
        .separator()
        .item(&quit_item)
        .build()?;

    let icon = app
        .default_window_icon()
        .cloned()
        .expect("app must have a default window icon");

    TrayIconBuilder::with_id("main-tray")
        .icon(icon)
        .tooltip("CornerFlow")
        .menu(&menu)
        .on_menu_event(move |app_handle, event| match event.id().as_ref() {
            "settings" => {
                show_settings(app_handle);
            }
            "quit" => {
                if let Some(state) = app_handle.try_state::<AppState>() {
                    let config = state.lock_config().clone();
                    let _ = save_config_atomic(&state.config_dir, &config);
                }
                std::process::exit(0);
            }
            _ => {}
        })
        .build(app)?;

    Ok(())
}
