use std::fs;
use std::io::Write;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use crate::config::models::AppConfig;

const CONFIG_FILE: &str = "cornerflow.json";

pub fn load_config(config_dir: &Path) -> AppConfig {
    fs::create_dir_all(config_dir).ok();

    let config_path = config_dir.join(CONFIG_FILE);

    match fs::read_to_string(&config_path) {
        Ok(contents) => match serde_json::from_str::<AppConfig>(&contents) {
            Ok(config) => config,
            Err(e) => {
                eprintln!("Corrupt config JSON: {e}");
                let ts = SystemTime::now()
                    .duration_since(UNIX_EPOCH)
                    .unwrap_or_default()
                    .as_secs();
                let corrupt_name = format!("{CONFIG_FILE}.corrupt.{ts}");
                let _ = fs::rename(&config_path, config_dir.join(corrupt_name));

                let default = AppConfig::default();
                let _ = save_config_atomic(config_dir, &default);
                default
            }
        },
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            let default = AppConfig::default();
            let _ = save_config_atomic(config_dir, &default);
            default
        }
        Err(e) => {
            eprintln!("Failed to read config file: {e}");
            let default = AppConfig::default();
            let _ = save_config_atomic(config_dir, &default);
            default
        }
    }
}

pub fn save_config_atomic(config_dir: &Path, config: &AppConfig) -> Result<(), String> {
    fs::create_dir_all(config_dir).map_err(|e| format!("Failed to create config dir: {e}"))?;

    let config_path = config_dir.join(CONFIG_FILE);
    let tmp_path = config_dir.join(format!("{CONFIG_FILE}.tmp"));

    let json =
        serde_json::to_string_pretty(config).map_err(|e| format!("Failed to serialize: {e}"))?;

    let mut file =
        fs::File::create(&tmp_path).map_err(|e| format!("Failed to create tmp file: {e}"))?;

    file.write_all(json.as_bytes())
        .map_err(|e| format!("Failed to write tmp file: {e}"))?;

    file.sync_all()
        .map_err(|e| format!("Failed to sync tmp file: {e}"))?;

    fs::rename(&tmp_path, &config_path)
        .map_err(|e| format!("Failed to rename tmp to config: {e}"))?;

    Ok(())
}
