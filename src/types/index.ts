export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";
export type ActionType = "open-url" | "launch-program" | "custom-command";

export interface ShortcutButton {
  id: string;
  title: string;
  icon: string;
  icon_color: string | null;
  action_type: ActionType;
  action_param: string;
  order: number;
}

export interface AppSettings {
  trigger_corner: Corner;
  trigger_delay_ms: number;
  auto_start: boolean;
  version: string;
}

export interface AppConfig {
  buttons: ShortcutButton[];
  settings: AppSettings;
}
