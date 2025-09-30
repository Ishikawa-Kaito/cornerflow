use std::collections::HashMap;
use std::path::{Path, PathBuf};

use serde_json::Value;
use tauri::State;

use crate::commands::AppState;

fn validate_plugin_id(id: &str) -> Result<(), String> {
    if id.is_empty()
        || id.contains('/')
        || id.contains('\\')
        || id.contains("..")
        || id.contains('\0')
    {
        return Err("Invalid plugin id".into());
    }
    Ok(())
}

fn plugin_data_dir(state: &AppState, plugin_id: &str) -> PathBuf {
    state.config_dir.join("plugin-data").join(plugin_id)
}

fn storage_path(state: &AppState, plugin_id: &str) -> PathBuf {
    plugin_data_dir(state, plugin_id).join("storage.json")
}

fn read_storage(state: &AppState, plugin_id: &str) -> HashMap<String, Value> {
    let path = storage_path(state, plugin_id);
    match std::fs::read_to_string(&path) {
        Ok(data) => match serde_json::from_str(&data) {
            Ok(map) => map,
            Err(e) => {
                eprintln!("Corrupt plugin storage for {plugin_id}: {e}");
                HashMap::new()
            }
        },
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => HashMap::new(),
        Err(e) => {
            eprintln!("Failed to read plugin storage for {plugin_id}: {e}");
            HashMap::new()
        }
    }
}

fn write_storage(
    state: &AppState,
    plugin_id: &str,
    map: &HashMap<String, Value>,
) -> Result<(), String> {
    let dir = plugin_data_dir(state, plugin_id);
    std::fs::create_dir_all(&dir).map_err(|e| format!("Failed to create plugin data dir: {e}"))?;
    let json = serde_json::to_string_pretty(map)
        .map_err(|e| format!("Failed to serialize plugin storage: {e}"))?;
    std::fs::write(storage_path(state, plugin_id), json)
        .map_err(|e| format!("Failed to write plugin storage: {e}"))?;
    Ok(())
}

fn safe_path(base: &Path, relative: &str) -> Result<PathBuf, String> {
    let joined = base.join(relative);
    for component in joined.components() {
        if matches!(component, std::path::Component::ParentDir) {
            return Err("Path traversal not allowed".into());
        }
    }
    if let Ok(canonical) = joined.canonicalize() {
        let canonical_base = base
            .canonicalize()
            .map_err(|e| format!("Cannot resolve base: {e}"))?;
        if !canonical.starts_with(&canonical_base) {
            return Err("Path traversal not allowed".into());
        }
        Ok(canonical)
    } else {
        Ok(joined)
    }
}

#[tauri::command]
pub fn plugin_storage_get(
    state: State<'_, AppState>,
    plugin_id: String,
    key: String,
) -> Result<Value, String> {
    validate_plugin_id(&plugin_id)?;
    let map = read_storage(&state, &plugin_id);
    Ok(map.get(&key).cloned().unwrap_or(Value::Null))
}

#[tauri::command]
pub fn plugin_storage_set(
    state: State<'_, AppState>,
    plugin_id: String,
    key: String,
    value: Value,
) -> Result<(), String> {
    validate_plugin_id(&plugin_id)?;
    let mut map = read_storage(&state, &plugin_id);
    map.insert(key, value);
    write_storage(&state, &plugin_id, &map)
}

#[tauri::command]
pub async fn plugin_http_request(
    state: State<'_, AppState>,
    method: String,
    url: String,
    headers: Option<HashMap<String, String>>,
    body: Option<String>,
) -> Result<Value, String> {
    let mut req = match method.to_uppercase().as_str() {
        "GET" => state.http_client.get(&url),
        "POST" => state.http_client.post(&url),
        "PUT" => state.http_client.put(&url),
        "DELETE" => state.http_client.delete(&url),
        "PATCH" => state.http_client.patch(&url),
        other => return Err(format!("Unsupported HTTP method: {other}")),
    };

    if let Some(hdrs) = headers {
        for (k, v) in hdrs {
            req = req.header(&k, &v);
        }
    }

    if let Some(b) = body {
        req = req.body(b);
    }

    let resp = req
        .send()
        .await
        .map_err(|e| format!("HTTP request failed: {e}"))?;

    let status = resp.status().as_u16();
    let resp_body = resp
        .text()
        .await
        .map_err(|e| format!("Failed to read response: {e}"))?;

    let body_value = serde_json::from_str::<Value>(&resp_body)
        .unwrap_or(Value::String(resp_body));

    Ok(serde_json::json!({
        "status": status,
        "body": body_value,
    }))
}

#[tauri::command]
pub fn plugin_fs_read(
    state: State<'_, AppState>,
    plugin_id: String,
    path: String,
) -> Result<String, String> {
    validate_plugin_id(&plugin_id)?;
    let base = plugin_data_dir(&state, &plugin_id);
    std::fs::create_dir_all(&base)
        .map_err(|e| format!("Failed to create plugin data dir: {e}"))?;
    let full_path = safe_path(&base, &path)?;
    std::fs::read_to_string(&full_path)
        .map_err(|e| format!("Failed to read file: {e}"))
}

#[tauri::command]
pub fn plugin_fs_write(
    state: State<'_, AppState>,
    plugin_id: String,
    path: String,
    content: String,
) -> Result<(), String> {
    validate_plugin_id(&plugin_id)?;
    let base = plugin_data_dir(&state, &plugin_id);
    std::fs::create_dir_all(&base)
        .map_err(|e| format!("Failed to create plugin data dir: {e}"))?;
    let full_path = safe_path(&base, &path)?;
    if let Some(parent) = full_path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create directory: {e}"))?;
    }
    std::fs::write(&full_path, content)
        .map_err(|e| format!("Failed to write file: {e}"))
}
