import { invoke } from "@tauri-apps/api/core";
import type { ActionType, AppConfig, AppSettings, InstalledPlugin, PluginManifest } from "../types";

export async function getConfig(): Promise<AppConfig> {
  return invoke<AppConfig>("get_config");
}

export async function executeAction(
  actionType: ActionType,
  actionParam: string,
): Promise<void> {
  return invoke("execute_action", {
    actionType,
    actionParam,
  });
}

export async function addButton(
  title: string,
  icon: string,
  iconColor: string | null,
  actionType: ActionType,
  actionParam: string,
): Promise<void> {
  return invoke("add_button", {
    title,
    icon,
    iconColor,
    actionType,
    actionParam,
  });
}

export async function updateButton(
  id: string,
  title: string,
  icon: string,
  iconColor: string | null,
  actionType: ActionType,
  actionParam: string,
): Promise<void> {
  return invoke("update_button", {
    id,
    title,
    icon,
    iconColor,
    actionType,
    actionParam,
  });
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

export async function pluginInstallCfp(cfpPath: string): Promise<InstalledPlugin> {
  return invoke<InstalledPlugin>("plugin_install_cfp", { cfpPath });
}

export async function pluginInstallDir(dirPath: string): Promise<InstalledPlugin> {
  return invoke<InstalledPlugin>("plugin_install_dir", { dirPath });
}

export async function pluginUninstall(pluginId: string): Promise<void> {
  return invoke("plugin_uninstall", { pluginId });
}

export async function pluginToggle(pluginId: string, enabled: boolean): Promise<void> {
  return invoke("plugin_toggle", { pluginId, enabled });
}

export async function pluginGetManifest(pluginId: string): Promise<PluginManifest> {
  return invoke<PluginManifest>("plugin_get_manifest", { pluginId });
}

export async function pluginReadSource(pluginId: string): Promise<string> {
  return invoke<string>("plugin_read_source", { pluginId });
}

export async function pluginStorageGet(pluginId: string, key: string): Promise<unknown> {
  return invoke("plugin_storage_get", { pluginId, key });
}

export async function pluginStorageSet(pluginId: string, key: string, value: unknown): Promise<void> {
  return invoke("plugin_storage_set", { pluginId, key, value });
}

export async function pluginHttpRequest(
  method: string,
  url: string,
  headers?: Record<string, string>,
  body?: string,
): Promise<{ status: number; body: unknown }> {
  return invoke("plugin_http_request", { method, url, headers, body });
}

export async function addWidget(
  pluginId: string,
  widgetType: string,
  title: string,
  icon: string,
  params: string,
): Promise<void> {
  return invoke("add_widget", { pluginId, widgetType, title, icon, params });
}

export async function updateWidget(
  id: string,
  title: string,
  icon: string,
  params: string,
): Promise<void> {
  return invoke("update_widget", { id, title, icon, params });
}

export async function deleteWidget(id: string): Promise<void> {
  return invoke("delete_widget", { id });
}

