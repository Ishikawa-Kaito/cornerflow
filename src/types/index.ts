export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";
export type ActionType = "open-url" | "launch-program" | "custom-command" | `plugin:${string}`;

export interface ShortcutButton {
  id: string;
  title: string;
  icon: string;
  icon_color: string | null;
  action_type: ActionType;
  action_param: string;
  order: number;
}

export interface WidgetItem {
  id: string;
  plugin_id: string;
  widget_type: string;
  title: string;
  icon: string;
  params: string;
  order: number;
}

export interface AppSettings {
  trigger_corner: Corner;
  trigger_delay_ms: number;
  auto_start: boolean;
  version: string;
}

export interface InstalledPlugin {
  id: string;
  version: string;
  display_name: string;
  description: string;
  enabled: boolean;
  source: "local";
}

export interface AppConfig {
  buttons: ShortcutButton[];
  widgets: WidgetItem[];
  settings: AppSettings;
  plugins: InstalledPlugin[];
}

export interface PluginManifest {
  displayName: string;
  description: string;
  actions: PluginActionDef[];
  widgets: PluginWidgetDef[];
  settings: PluginSettingField[];
}

export interface PluginActionDef {
  id: string;
  label: string;
  paramFields: PluginParamField[];
  stateful?: boolean;
}

export interface PluginWidgetDef {
  id: string;
  label: string;
  paramFields: PluginParamField[];
}

export interface PluginParamField {
  key: string;
  label: string;
  type: string;
  placeholder: string;
}

export interface PluginSettingField {
  key: string;
  label: string;
  type: string;
  placeholder: string;
}

export interface ButtonState {
  active: boolean;
  label?: string;
}

export interface WidgetData {
  value: string;
  unit?: string;
  icon?: string;
  label?: string;
}
