import { invoke } from "@tauri-apps/api/core";
import type { ActionType, AppConfig, AppSettings } from "../types";

export async function getConfig(): Promise<AppConfig> {
  return invoke<AppConfig>("get_config");
}

export async function executeAction(actionType: ActionType, actionParam: string): Promise<void> {
  return invoke("execute_action", { actionType, actionParam });
}

export async function addButton(title: string, icon: string, iconColor: string | null, actionType: ActionType, actionParam: string): Promise<void> {
  return invoke("add_button", { title, icon, iconColor, actionType, actionParam });
}

export async function updateButton(id: string, title: string, icon: string, iconColor: string | null, actionType: ActionType, actionParam: string): Promise<void> {
  return invoke("update_button", { id, title, icon, iconColor, actionType, actionParam });
}

export async function deleteButton(id: string): Promise<void> {
  return invoke("delete_button", { id });
}

export async function reorderButtons(orderedIds: string[]): Promise<void> {
  return invoke("reorder_buttons", { orderedIds });
}

export async function updateSettings(settings: AppSettings): Promise<void> {
  return invoke("update_settings", { settings });
}

export async function showSettingsWindow(): Promise<void> {
  return invoke("show_settings_window");
}

export async function closeSettingsWindow(): Promise<void> {
  return invoke("close_settings_window");
}

export async function hidePanelWindow(): Promise<void> {
  return invoke("hide_panel_window");
}
