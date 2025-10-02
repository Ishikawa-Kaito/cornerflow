import type { PluginActionDef, PluginManifest, PluginWidgetDef, ButtonState, WidgetData, ShortcutButton, WidgetItem } from "../types";
import { isPluginActionType, parsePluginActionId } from "../lib/pluginUtils";
import {
  pluginGetManifest,
  pluginReadSource,
  pluginStorageGet,
  pluginStorageSet,
  pluginHttpRequest,
} from "../lib/tauri";

export interface PluginAPI {
  storage: {
    get: (key: string) => Promise<unknown>;
    set: (key: string, value: unknown) => Promise<void>;
  };
  http: {
    get: (url: string, opts?: { headers?: Record<string, string> }) => Promise<{ status: number; body: unknown }>;
    post: (url: string, opts?: { headers?: Record<string, string>; body?: string }) => Promise<{ status: number; body: unknown }>;
    put: (url: string, opts?: { headers?: Record<string, string>; body?: string }) => Promise<{ status: number; body: unknown }>;
    delete: (url: string, opts?: { headers?: Record<string, string> }) => Promise<{ status: number; body: unknown }>;
  };
  state: {
    pushButtonState: (actionId: string, params: Record<string, string>, state: ButtonState) => void;
    pushWidgetData: (widgetType: string, params: Record<string, string>, data: WidgetData) => void;
    getSubscriptions: () => {
      actions: Array<{ actionId: string; params: Record<string, string> }>;
      widgets: Array<{ widgetType: string; params: Record<string, string> }>;
    };
  };
}

function createBasePluginAPI(pluginId: string) {
  return {
    storage: {
      get: (key: string) => pluginStorageGet(pluginId, key),
      set: (key: string, value: unknown) => pluginStorageSet(pluginId, key, value),
    },
    http: {
      get: (url: string, opts?: { headers?: Record<string, string> }) =>
        pluginHttpRequest("GET", url, opts?.headers),
      post: (url: string, opts?: { headers?: Record<string, string>; body?: string }) =>
        pluginHttpRequest("POST", url, opts?.headers, opts?.body),
      put: (url: string, opts?: { headers?: Record<string, string>; body?: string }) =>
        pluginHttpRequest("PUT", url, opts?.headers, opts?.body),
      delete: (url: string, opts?: { headers?: Record<string, string> }) =>
        pluginHttpRequest("DELETE", url, opts?.headers),
    },
  };
}

interface LoadedPluginModule {
  onLoad?: (api: PluginAPI) => Promise<void>;
  onPanelShow?: (api: PluginAPI) => Promise<void>;
  onPanelHide?: (api: PluginAPI) => Promise<void>;
  actions?: Record<
    string,
    (params: Record<string, string>, api: PluginAPI) => Promise<void>
  >;
  getActionState?: (
    actionId: string,
    params: Record<string, string>,
    api: PluginAPI,
  ) => Promise<ButtonState>;
  getWidgetData?: (
    widgetType: string,
    params: Record<string, string>,
    api: PluginAPI,
  ) => Promise<WidgetData>;
}

interface LoadedPlugin {
  id: string;
  manifest: PluginManifest;
  module: LoadedPluginModule | null;
  api: PluginAPI;
}

type ButtonStateCallback = (actionId: string, params: Record<string, string>, state: ButtonState) => void;
type WidgetDataCallback = (pluginId: string, widgetType: string, params: Record<string, string>, data: WidgetData) => void;

class PluginManager {
  private plugins = new Map<string, LoadedPlugin>();
  private buttonStateCallback: ButtonStateCallback | null = null;
  private widgetDataCallback: WidgetDataCallback | null = null;
  private getButtonsCallback: (() => ShortcutButton[]) | null = null;
  private getWidgetsCallback: (() => WidgetItem[]) | null = null;

  setDataCallbacks(opts: {
    getButtons: () => ShortcutButton[];
    getWidgets: () => WidgetItem[];
    onButtonStateUpdate: ButtonStateCallback;
    onWidgetDataUpdate: WidgetDataCallback;
  }) {
    this.getButtonsCallback = opts.getButtons;
    this.getWidgetsCallback = opts.getWidgets;
    this.buttonStateCallback = opts.onButtonStateUpdate;
    this.widgetDataCallback = opts.onWidgetDataUpdate;
  }

  private getSubscribedActions(pluginId: string): Array<{ actionId: string; params: Record<string, string> }> {
    const buttons = this.getButtonsCallback?.() ?? [];
    const manifest = this.getManifest(pluginId);
    if (!manifest) return [];
    const actionIds = new Set(manifest.actions.map((a) => a.id));
    const result: Array<{ actionId: string; params: Record<string, string> }> = [];
    for (const button of buttons) {
      if (isPluginActionType(button.action_type)) {
        const actionId = parsePluginActionId(button.action_type);
        if (actionIds.has(actionId)) {
          try {
            result.push({ actionId, params: JSON.parse(button.action_param) });
          } catch { }
        }
      }
    }
    return result;
  }

  private getSubscribedWidgets(pluginId: string): Array<{ widgetType: string; params: Record<string, string> }> {
    const widgets = this.getWidgetsCallback?.() ?? [];
    const result: Array<{ widgetType: string; params: Record<string, string> }> = [];
    for (const widget of widgets) {
      if (widget.plugin_id === pluginId) {
        try {
          result.push({ widgetType: widget.widget_type, params: JSON.parse(widget.params) });
        } catch { /* skip invalid params */ }
      }
    }
    return result;
  }

  async load(pluginId: string): Promise<void> {
    if (this.plugins.has(pluginId)) return;

    try {
      const manifest = await pluginGetManifest(pluginId);
      const baseApi = createBasePluginAPI(pluginId);

      const api: PluginAPI = {
        ...baseApi,
        state: {
          pushButtonState: (actionId: string, params: Record<string, string>, state: ButtonState) => {
            this.buttonStateCallback?.(actionId, params, state);
          },
          pushWidgetData: (widgetType: string, params: Record<string, string>, data: WidgetData) => {
            this.widgetDataCallback?.(pluginId, widgetType, params, data);
          },
          getSubscriptions: () => ({
            actions: this.getSubscribedActions(pluginId),
            widgets: this.getSubscribedWidgets(pluginId),
          }),
        },
      };

      let module: LoadedPluginModule | null = null;
      try {
        const source = await pluginReadSource(pluginId);
        const blob = new Blob([source], { type: "application/javascript" });
        const url = URL.createObjectURL(blob);
        const imported = await import(/* @vite-ignore */ url);
        URL.revokeObjectURL(url);
        module = imported.default || imported;

        if (module?.onLoad) {
          await module.onLoad(api);
        }
      } catch (err) {
        console.warn(`[PluginManager] Failed to load JS for ${pluginId}:`, err);
      }

      this.plugins.set(pluginId, { id: pluginId, manifest, module, api });
    } catch (err) {
      console.error(`[PluginManager] Failed to load plugin ${pluginId}:`, err);
    }
  }

  unload(pluginId: string): void {
    this.plugins.delete(pluginId);
  }

  async loadAll(enabledPluginIds: string[]): Promise<void> {
    for (const id of this.plugins.keys()) {
      if (!enabledPluginIds.includes(id)) {
        this.unload(id);
      }
    }
    await Promise.all(
      enabledPluginIds.map((id) => this.load(id)),
    );
  }

  async notifyPanelShow(): Promise<void> {
    await Promise.allSettled(
      [...this.plugins.values()]
        .filter((p) => p.module?.onPanelShow)
        .map((p) =>
          p.module!.onPanelShow!(p.api).catch((err) =>
            console.warn(`[PluginManager] onPanelShow failed for ${p.id}:`, err),
          ),
        ),
    );
  }

  async notifyPanelHide(): Promise<void> {
    await Promise.allSettled(
      [...this.plugins.values()]
        .filter((p) => p.module?.onPanelHide)
        .map((p) =>
          p.module!.onPanelHide!(p.api).catch((err) =>
            console.warn(`[PluginManager] onPanelHide failed for ${p.id}:`, err),
          ),
        ),
    );
  }

  getAllActions(): Array<PluginActionDef & { pluginId: string; pluginName: string }> {
    const result: Array<PluginActionDef & { pluginId: string; pluginName: string }> = [];
    for (const [id, plugin] of this.plugins) {
      for (const action of plugin.manifest.actions) {
        result.push({ ...action, pluginId: id, pluginName: plugin.manifest.displayName });
      }
    }
    return result;
  }

  getAllWidgetDefs(): Array<PluginWidgetDef & { pluginId: string; pluginName: string }> {
    const result: Array<PluginWidgetDef & { pluginId: string; pluginName: string }> = [];
    for (const [id, plugin] of this.plugins) {
      for (const widget of (plugin.manifest.widgets || [])) {
        result.push({ ...widget, pluginId: id, pluginName: plugin.manifest.displayName });
      }
    }
    return result;
  }

  async executeAction(actionId: string, paramsJson: string): Promise<void> {
    for (const [, plugin] of this.plugins) {
      if (plugin.module?.actions?.[actionId]) {
        const params = JSON.parse(paramsJson) as Record<string, string>;
        await plugin.module.actions[actionId](params, plugin.api);
        return;
      }
    }
    console.error(`[PluginManager] No handler for action: ${actionId}`);
  }

  async getActionState(actionId: string, paramsJson: string): Promise<ButtonState | null> {
    for (const [, plugin] of this.plugins) {
      const action = plugin.manifest.actions.find((a) => a.id === actionId);
      if (action && plugin.module?.getActionState) {
        try {
          const params = JSON.parse(paramsJson) as Record<string, string>;
          return await plugin.module.getActionState(actionId, params, plugin.api);
        } catch (err) {
          console.error(`[PluginManager] getActionState failed for ${actionId}:`, err);
          return null;
        }
      }
    }
    return null;
  }

  async getWidgetData(
    pluginId: string,
    widgetType: string,
    paramsJson: string,
  ): Promise<WidgetData | null> {
    const plugin = this.plugins.get(pluginId);
    if (plugin?.module?.getWidgetData) {
      try {
        const params = JSON.parse(paramsJson) as Record<string, string>;
        return await plugin.module.getWidgetData(widgetType, params, plugin.api);
      } catch (err) {
        console.error(`[PluginManager] getWidgetData failed for ${pluginId}/${widgetType}:`, err);
        return null;
      }
    }
    return null;
  }

  isActionStateful(actionId: string): boolean {
    for (const [, plugin] of this.plugins) {
      const action = plugin.manifest.actions.find((a) => a.id === actionId);
      if (action) return !!action.stateful;
    }
    return false;
  }

  getManifest(pluginId: string): PluginManifest | undefined {
    return this.plugins.get(pluginId)?.manifest;
  }

  isLoaded(pluginId: string): boolean {
    return this.plugins.has(pluginId);
  }
}

export const pluginManager = new PluginManager();
