use serde::{Deserialize, Deserializer, Serialize, Serializer};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub buttons: Vec<ShortcutButton>,
    pub settings: AppSettings,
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
}

impl Serialize for ActionType {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::OpenUrl => serializer.serialize_str("open-url"),
            Self::LaunchProgram => serializer.serialize_str("launch-program"),
            Self::CustomCommand => serializer.serialize_str("custom-command"),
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
            _ => Err(serde::de::Error::unknown_variant(
                &s,
                &["open-url", "launch-program", "custom-command"],
            )),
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
        }
    }
}
