use serde::{Deserialize, Deserializer, Serialize, Serializer};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub buttons: Vec<ShortcutButton>,
    pub settings: AppSettings,
    #[serde(default)]
    pub plugins: Vec<InstalledPlugin>,
    #[serde(default)]
    pub widgets: Vec<WidgetItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ShortcutButton {
    pub id: String,
    pub title: String,
    pub icon: String,
    pub icon_color: Option<String>,
    pub action_type: ActionType,
    pub action_param: String,
    pub order: u32,
}

#[derive(Debug, Clone)]
pub enum ActionType {
    OpenUrl,
    LaunchProgram,
    CustomCommand,
    Plugin(String),
}

impl Serialize for ActionType {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::OpenUrl => serializer.serialize_str("open-url"),
            Self::LaunchProgram => serializer.serialize_str("launch-program"),
            Self::CustomCommand => serializer.serialize_str("custom-command"),
            Self::Plugin(id) => serializer.serialize_str(&format!("plugin:{}", id)),
        }
    }
}

impl<'de> Deserialize<'de> for ActionType {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let s = String::deserialize(deserializer)?;
        match s.as_str() {
            "open-url" => Ok(Self::OpenUrl),
            "launch-program" => Ok(Self::LaunchProgram),
            "custom-command" => Ok(Self::CustomCommand),
            other => {
                if let Some(id) = other.strip_prefix("plugin:") {
                    Ok(Self::Plugin(id.to_string()))
                } else {
                    Err(serde::de::Error::unknown_variant(
                        &s,
                        &["open-url", "launch-program", "custom-command", "plugin:*"],
                    ))
                }
            }
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Corner {
    TopLeft,
    TopRight,
    BottomLeft,
    BottomRight,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub trigger_corner: Corner,
    pub trigger_delay_ms: u32,
    pub auto_start: bool,
    pub version: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            trigger_corner: Corner::BottomRight,
            trigger_delay_ms: 300,
            auto_start: false,
            version: "1.0.0".to_string(),
        }
    }
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            buttons: Vec::new(),
            settings: AppSettings::default(),
            plugins: Vec::new(),
            widgets: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledPlugin {
    pub id: String,
    pub version: String,
    pub display_name: String,
    pub description: String,
    pub enabled: bool,
    pub source: PluginSource,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum PluginSource {
    Local,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginManifest {
    #[serde(rename = "displayName")]
    pub display_name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub actions: Vec<PluginAction>,
    #[serde(default)]
    pub widgets: Vec<PluginWidgetDef>,
    #[serde(default)]
    pub settings: Vec<PluginSettingField>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginAction {
    pub id: String,
    pub label: String,
    #[serde(default, rename = "paramFields")]
    pub param_fields: Vec<PluginParamField>,
    #[serde(default)]
    pub stateful: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginWidgetDef {
    pub id: String,
    pub label: String,
    #[serde(default, rename = "paramFields")]
    pub param_fields: Vec<PluginParamField>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginSettingField {
    pub key: String,
    pub label: String,
    #[serde(default = "default_field_type", rename = "type")]
    pub field_type: String,
    #[serde(default)]
    pub placeholder: String,
}

pub type PluginParamField = PluginSettingField;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WidgetItem {
    pub id: String,
    pub plugin_id: String,
    pub widget_type: String,
    pub title: String,
    pub icon: String,
    pub params: String,
    pub order: u32,
}

fn default_field_type() -> String {
    "string".to_string()
}
