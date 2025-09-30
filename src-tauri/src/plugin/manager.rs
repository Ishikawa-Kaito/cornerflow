use std::path::PathBuf;

use serde_json::Value;
use tauri::{AppHandle, State};

use crate::commands::AppState;
use crate::config::models::{InstalledPlugin, PluginManifest, PluginSource};

fn plugins_dir(state: &AppState) -> PathBuf {
    state.config_dir.join("plugins")
}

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

fn read_manifest(plugin_dir: &PathBuf) -> Result<(String, String, PluginManifest), String> {
    let pkg_path = plugin_dir.join("package.json");
    let raw = std::fs::read_to_string(&pkg_path)
        .map_err(|e| format!("Failed to read package.json: {e}"))?;
    let pkg: Value =
        serde_json::from_str(&raw).map_err(|e| format!("Invalid package.json: {e}"))?;

    let name = pkg["name"]
        .as_str()
        .unwrap_or("unknown")
        .to_string();
    let version = pkg["version"]
        .as_str()
        .unwrap_or("0.0.0")
        .to_string();

    let cf_field = pkg
        .get("cornerflow")
        .ok_or("Missing 'cornerflow' field in package.json")?;

    let manifest: PluginManifest = serde_json::from_value(cf_field.clone())
        .map_err(|e| format!("Invalid cornerflow manifest: {e}"))?;

    Ok((name, version, manifest))
}

fn register_plugin(
    state: &AppState,
    app: &AppHandle,
    name: String,
    version: String,
    manifest: &PluginManifest,
) -> Result<InstalledPlugin, String> {
    let plugin = InstalledPlugin {
        id: name,
        version,
        display_name: manifest.display_name.clone(),
        description: manifest.description.clone(),
        enabled: true,
        source: PluginSource::Local,
    };
    {
        let mut config = state.lock_config();
        config.plugins.retain(|p| p.id != plugin.id);
        config.plugins.push(plugin.clone());
    }
    state.persist_and_emit(app)?;
    Ok(plugin)
}

struct TempDirGuard<'a>(&'a std::path::Path);
impl<'a> Drop for TempDirGuard<'a> {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(self.0);
    }
}

#[tauri::command]
pub fn plugin_install_cfp(
    state: State<'_, AppState>,
    app: AppHandle,
    cfp_path: String,
) -> Result<InstalledPlugin, String> {
    let src = PathBuf::from(&cfp_path);
    if !src.is_file() {
        return Err("选择的文件不存在".into());
    }

    let file = std::fs::File::open(&src)
        .map_err(|e| format!("无法打开插件包: {e}"))?;
    let mut archive = zip::ZipArchive::new(file)
        .map_err(|e| format!("无效的插件包格式: {e}"))?;

    if archive.len() > 200 {
        return Err("插件包文件数量超出限制 (最多200个文件)".into());
    }

    let temp_dir = state.config_dir.join("_plugin_tmp");
    if temp_dir.exists() {
        std::fs::remove_dir_all(&temp_dir)
            .map_err(|e| format!("无法清理临时目录: {e}"))?;
    }
    std::fs::create_dir_all(&temp_dir)
        .map_err(|e| format!("无法创建临时目录: {e}"))?;
    let _guard = TempDirGuard(&temp_dir);

    let mut total_size: u64 = 0;
    const MAX_SIZE: u64 = 50 * 1024 * 1024;

    for i in 0..archive.len() {
        let mut entry = archive.by_index(i)
            .map_err(|e| format!("无法读取插件包条目: {e}"))?;

        let entry_path = match entry.enclosed_name() {
            Some(p) => p.to_owned(),
            None => {
                continue;
            }
        };

        let dest_path = temp_dir.join(&entry_path);

        if entry.is_dir() {
            std::fs::create_dir_all(&dest_path)
                .map_err(|e| format!("无法创建目录: {e}"))?;
        } else {
            total_size += entry.size();
            if total_size > MAX_SIZE {
                return Err("插件包解压后超出大小限制 (最大50MB)".into());
            }

            if let Some(parent) = dest_path.parent() {
                std::fs::create_dir_all(parent)
                    .map_err(|e| format!("无法创建目录: {e}"))?;
            }
            let mut outfile = std::fs::File::create(&dest_path)
                .map_err(|e| format!("无法创建文件: {e}"))?;
            std::io::copy(&mut entry, &mut outfile)
                .map_err(|e| format!("无法写入文件: {e}"))?;
        }
    }

    let manifest_dir = find_manifest_dir(&temp_dir)?;

    let (name, version, manifest) = read_manifest(&manifest_dir)?;

    let plugins = plugins_dir(&state);
    let dest = plugins.join(&name);
    if dest.exists() {
        std::fs::remove_dir_all(&dest)
            .map_err(|e| format!("无法移除旧版插件: {e}"))?;
    }
    std::fs::create_dir_all(&plugins)
        .map_err(|e| format!("无法创建插件目录: {e}"))?;

    copy_dir_recursive(&manifest_dir, &dest)?;

    register_plugin(&state, &app, name, version, &manifest)
}

#[tauri::command]
pub fn plugin_install_dir(
    state: State<'_, AppState>,
    app: AppHandle,
    dir_path: String,
) -> Result<InstalledPlugin, String> {
    let src = PathBuf::from(&dir_path);
    if !src.is_dir() {
        return Err("选择的目录不存在".into());
    }

    let (name, version, manifest) = read_manifest(&src)?;

    let plugins = plugins_dir(&state);
    let dest = plugins.join(&name);
    if dest.exists() {
        std::fs::remove_dir_all(&dest)
            .map_err(|e| format!("无法移除旧版插件: {e}"))?;
    }
    std::fs::create_dir_all(&plugins)
        .map_err(|e| format!("无法创建插件目录: {e}"))?;

    copy_dir_recursive(&src, &dest)?;

    register_plugin(&state, &app, name, version, &manifest)
}

#[tauri::command]
pub fn plugin_uninstall(
    state: State<'_, AppState>,
    app: AppHandle,
    plugin_id: String,
) -> Result<(), String> {
    validate_plugin_id(&plugin_id)?;

    let dir = plugins_dir(&state).join(&plugin_id);
    if dir.exists() {
        std::fs::remove_dir_all(&dir)
            .map_err(|e| format!("Failed to remove plugin directory: {e}"))?;
    }

    let data_dir = state.config_dir.join("plugin-data").join(&plugin_id);
    if data_dir.exists() {
        let _ = std::fs::remove_dir_all(&data_dir);
    }

    {
        let mut config = state.lock_config();
        config.plugins.retain(|p| p.id != plugin_id);
    }
    state.persist_and_emit(&app)?;

    Ok(())
}

#[tauri::command]
pub fn plugin_toggle(
    state: State<'_, AppState>,
    app: AppHandle,
    plugin_id: String,
    enabled: bool,
) -> Result<(), String> {
    validate_plugin_id(&plugin_id)?;
    {
        let mut config = state.lock_config();
        if let Some(p) = config.plugins.iter_mut().find(|p| p.id == plugin_id) {
            p.enabled = enabled;
        } else {
            return Err(format!("Plugin '{plugin_id}' not found"));
        }
    }
    state.persist_and_emit(&app)?;
    Ok(())
}

#[tauri::command]
pub fn plugin_get_manifest(
    state: State<'_, AppState>,
    plugin_id: String,
) -> Result<PluginManifest, String> {
    validate_plugin_id(&plugin_id)?;
    let dir = plugins_dir(&state).join(&plugin_id);
    let (_, _, manifest) = read_manifest(&dir)?;
    Ok(manifest)
}

#[tauri::command]
pub fn plugin_read_source(
    state: State<'_, AppState>,
    plugin_id: String,
) -> Result<String, String> {
    validate_plugin_id(&plugin_id)?;
    let dir = plugins_dir(&state).join(&plugin_id);
    let pkg_path = dir.join("package.json");
    let raw = std::fs::read_to_string(&pkg_path)
        .map_err(|e| format!("Failed to read package.json: {e}"))?;
    let pkg: Value =
        serde_json::from_str(&raw).map_err(|e| format!("Invalid package.json: {e}"))?;

    let main = pkg["main"].as_str().unwrap_or("index.js");
    let entry_path = dir.join(main);

    std::fs::read_to_string(&entry_path)
        .map_err(|e| format!("Failed to read plugin entry: {e}"))
}

fn find_manifest_dir(temp_dir: &PathBuf) -> Result<PathBuf, String> {
    if temp_dir.join("package.json").exists() {
        return Ok(temp_dir.clone());
    }

    let entries: Vec<_> = std::fs::read_dir(temp_dir)
        .map_err(|e| format!("无法读取临时目录: {e}"))?
        .filter_map(|e| e.ok())
        .collect();

    if entries.len() == 1 && entries[0].path().is_dir() {
        let sub_dir = entries[0].path();
        if sub_dir.join("package.json").exists() {
            return Ok(sub_dir);
        }
    }

    let _ = std::fs::remove_dir_all(temp_dir);
    Err("插件包中未找到 package.json".into())
}

fn copy_dir_recursive(src: &PathBuf, dest: &PathBuf) -> Result<(), String> {
    std::fs::create_dir_all(dest)
        .map_err(|e| format!("Failed to create directory: {e}"))?;
    for entry in std::fs::read_dir(src).map_err(|e| format!("Failed to read dir: {e}"))? {
        let entry = entry.map_err(|e| format!("Failed to read entry: {e}"))?;
        let src_path = entry.path();
        let dest_path = dest.join(entry.file_name());
        if src_path.is_dir() {
            copy_dir_recursive(&src_path, &dest_path)?;
        } else {
            std::fs::copy(&src_path, &dest_path)
                .map_err(|e| format!("Failed to copy file: {e}"))?;
        }
    }
    Ok(())
}
