use std::path::PathBuf;
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};

use tauri::{AppHandle, Emitter, State};

use crate::config::models::{ActionType, AppConfig, AppSettings, ShortcutButton, WidgetItem};
use crate::config::persistence::save_config_atomic;
use crate::window;

pub struct AppState {
    pub config: Arc<Mutex<AppConfig>>,
    pub config_dir: PathBuf,
    pub panel_visible: Arc<AtomicBool>,
    pub http_client: reqwest::Client,
}

impl AppState {
    pub fn lock_config(&self) -> MutexGuard<'_, AppConfig> {
        self.config.lock().unwrap_or_else(|poisoned| {
            eprintln!("Config mutex was poisoned, recovering");
            poisoned.into_inner()
        })
    }

    pub fn persist_and_emit(&self, app: &AppHandle) -> Result<(), String> {
        let config = self.lock_config().clone();
        save_config_atomic(&self.config_dir, &config)?;
        app.emit("cornerflow://config-updated", &config)
            .map_err(|e| format!("Failed to emit config update: {e}"))?;
        Ok(())
    }
}

#[tauri::command]
pub fn get_config(state: State<'_, AppState>) -> AppConfig {
    state.lock_config().clone()
}

#[tauri::command]
pub fn save_config(
    state: State<'_, AppState>,
    app: AppHandle,
    config: AppConfig,
) -> Result<(), String> {
    {
        let mut current = state.lock_config();
        *current = config;
    }
    state.persist_and_emit(&app)
}

#[tauri::command]
pub fn execute_action(action_type: ActionType, action_param: String) -> Result<(), String> {
    match action_type {
        ActionType::OpenUrl => {
            if !action_param.starts_with("http://") && !action_param.starts_with("https://") {
                return Err("Only http:// and https:// URLs are allowed".into());
            }
            open::that(&action_param).map_err(|e| format!("Failed to open URL: {e}"))
        }
        ActionType::LaunchProgram => {
            Command::new(&action_param)
                .spawn()
                .map_err(|e| format!("Failed to launch program: {e}"))?;
            Ok(())
        }
        ActionType::CustomCommand => {
            Command::new("cmd")
                .args(["/C", &action_param])
                .spawn()
                .map_err(|e| format!("Failed to run command: {e}"))?;
            Ok(())
        }
        ActionType::Plugin(_) => {
            Ok(())
        }
    }
}

#[tauri::command]
pub fn add_button(
    state: State<'_, AppState>,
    app: AppHandle,
    title: String,
    icon: String,
    icon_color: Option<String>,
    action_type: ActionType,
    action_param: String,
) -> Result<(), String> {
    {
        let mut config = state.lock_config();
        let order = config.buttons.len() as u32;
        config.buttons.push(ShortcutButton {
            id: uuid::Uuid::new_v4().to_string(),
            title,
            icon,
            icon_color,
            action_type,
            action_param,
            order,
        });
    }
    state.persist_and_emit(&app)
}

#[tauri::command]
pub fn update_button(
    state: State<'_, AppState>,
    app: AppHandle,
    id: String,
    title: String,
    icon: String,
    icon_color: Option<String>,
    action_type: ActionType,
    action_param: String,
) -> Result<(), String> {
    {
        let mut config = state.lock_config();
        let btn = config
            .buttons
            .iter_mut()
            .find(|b| b.id == id)
            .ok_or_else(|| format!("Button with id '{id}' not found"))?;
        btn.title = title;
        btn.icon = icon;
        btn.icon_color = icon_color;
        btn.action_type = action_type;
        btn.action_param = action_param;
    }
    state.persist_and_emit(&app)
}

#[tauri::command]
pub fn delete_button(
    state: State<'_, AppState>,
    app: AppHandle,
    id: String,
) -> Result<(), String> {
    {
        let mut config = state.lock_config();
        config.buttons.retain(|b| b.id != id);
        for (i, btn) in config.buttons.iter_mut().enumerate() {
            btn.order = i as u32;
        }
    }
    state.persist_and_emit(&app)
}

#[tauri::command]
pub fn reorder_buttons(
    state: State<'_, AppState>,
    app: AppHandle,
    ordered_ids: Vec<String>,
) -> Result<(), String> {
    {
        let mut config = state.lock_config();
        for (idx, id) in ordered_ids.iter().enumerate() {
            if let Some(btn) = config.buttons.iter_mut().find(|b| &b.id == id) {
                btn.order = idx as u32;
            }
        }
        config.buttons.sort_by_key(|b| b.order);
    }
    state.persist_and_emit(&app)
}

#[tauri::command]
pub fn update_settings(
    state: State<'_, AppState>,
    app: AppHandle,
    settings: AppSettings,
) -> Result<(), String> {
    {
        let mut config = state.lock_config();
        config.settings = settings;
    }
    state.persist_and_emit(&app)
}

#[tauri::command]
pub fn show_settings_window(app: AppHandle) {
    window::settings::show_settings(&app);
}

#[tauri::command]
pub fn close_settings_window(app: AppHandle) {
    window::settings::hide_settings(&app);
}

#[tauri::command]
pub fn hide_panel_window(app: AppHandle, state: State<'_, AppState>) {
    state.panel_visible.store(false, Ordering::Relaxed);
    window::panel::hide_panel(&app);
}

#[tauri::command]
pub fn add_widget(
    state: State<'_, AppState>,
    app: AppHandle,
    plugin_id: String,
    widget_type: String,
    title: String,
    icon: String,
    params: String,
) -> Result<(), String> {
    {
        let mut config = state.lock_config();
        let order = config.widgets.len() as u32;
        config.widgets.push(WidgetItem {
            id: uuid::Uuid::new_v4().to_string(),
            plugin_id,
            widget_type,
            title,
            icon,
            params,
            order,
        });
    }
    state.persist_and_emit(&app)
}

#[tauri::command]
pub fn update_widget(
    state: State<'_, AppState>,
    app: AppHandle,
    id: String,
    title: String,
    icon: String,
    params: String,
) -> Result<(), String> {
    {
        let mut config = state.lock_config();
        let widget = config
            .widgets
            .iter_mut()
            .find(|w| w.id == id)
            .ok_or_else(|| format!("Widget with id '{id}' not found"))?;
        widget.title = title;
        widget.icon = icon;
        widget.params = params;
    }
    state.persist_and_emit(&app)
}

#[tauri::command]
pub fn delete_widget(
    state: State<'_, AppState>,
    app: AppHandle,
    id: String,
) -> Result<(), String> {
    {
        let mut config = state.lock_config();
        config.widgets.retain(|w| w.id != id);
        for (i, w) in config.widgets.iter_mut().enumerate() {
            w.order = i as u32;
        }
    }
    state.persist_and_emit(&app)
}
