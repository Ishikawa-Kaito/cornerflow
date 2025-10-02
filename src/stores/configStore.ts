import { create } from "zustand";
import { listen } from "@tauri-apps/api/event";
import type { AppConfig, AppSettings, InstalledPlugin, ShortcutButton, WidgetItem, ButtonState, WidgetData } from "../types";
import { getConfig } from "../lib/tauri";
import { pluginManager } from "../plugins/PluginManager";
import { isPluginActionType, parsePluginActionId } from "../lib/pluginUtils";

interface ConfigState {
  buttons: ShortcutButton[];
  widgets: WidgetItem[];
  settings: AppSettings;
  plugins: InstalledPlugin[];
  editMode: boolean;
  loading: boolean;
  pluginGeneration: number;
  dialogOpen: boolean;
  panelVisible: boolean;
  buttonStates: Record<string, ButtonState>;
  widgetData: Record<string, WidgetData>;
  setConfig: (config: AppConfig) => void;
  setEditMode: (mode: boolean) => void;
  setLoading: (loading: boolean) => void;
  setDialogOpen: (open: boolean) => void;
  setPanelVisible: (visible: boolean) => void;
  setButtonStates: (states: Record<string, ButtonState>) => void;
  setWidgetData: (data: Record<string, WidgetData>) => void;
  fetchInitialStates: () => Promise<void>;
}

const defaultSettings: AppSettings = {
  trigger_corner: "top-right",
  trigger_delay_ms: 300,
  auto_start: false,
  version: "1.0.0",
};

function syncPlugins(plugins: InstalledPlugin[]) {
  const enabled = plugins.filter((p) => p.enabled).map((p) => p.id);
  pluginManager.loadAll(enabled).then(() => {
    useConfigStore.setState((s) => ({ pluginGeneration: s.pluginGeneration + 1 }));
  });
}

pluginManager.setDataCallbacks({
  getButtons: () => useConfigStore.getState().buttons,
  getWidgets: () => useConfigStore.getState().widgets,
  onButtonStateUpdate: (actionId, params, state) => {
    const { buttons, buttonStates } = useConfigStore.getState();
    const newStates = { ...buttonStates };
    for (const button of buttons) {
      if (isPluginActionType(button.action_type) && parsePluginActionId(button.action_type) === actionId) {
        try {
          const bp = JSON.parse(button.action_param) as Record<string, string>;
          if (Object.keys(params).every((k) => bp[k] === params[k])) {
            newStates[button.id] = state;
          }
        } catch { }
      }
    }
    useConfigStore.setState({ buttonStates: newStates });
  },
  onWidgetDataUpdate: (pluginId, widgetType, params, data) => {
    const { widgets, widgetData } = useConfigStore.getState();
    const newData = { ...widgetData };
    for (const widget of widgets) {
      if (widget.plugin_id === pluginId && widget.widget_type === widgetType) {
        try {
          const wp = JSON.parse(widget.params) as Record<string, string>;
          if (Object.keys(params).every((k) => wp[k] === params[k])) {
            newData[widget.id] = data;
          }
        } catch { }
      }
    }
    useConfigStore.setState({ widgetData: newData });
  },
});

let storeInitialized = false;

export const useConfigStore = create<ConfigState>((set, get) => {
  if (!storeInitialized) {
    storeInitialized = true;

    getConfig()
      .then((config) => {
        set({
          buttons: config.buttons,
          widgets: config.widgets || [],
          settings: config.settings,
          plugins: config.plugins || [],
          loading: false,
        });
        syncPlugins(config.plugins || []);
      })
      .catch((err) => {
        console.error("Failed to load config:", err);
        set({ loading: false });
      });

    listen<AppConfig>("cornerflow://config-updated", (event) => {
      set({
        buttons: event.payload.buttons,
        widgets: event.payload.widgets || [],
        settings: event.payload.settings,
        plugins: event.payload.plugins || [],
      });
      syncPlugins(event.payload.plugins || []);
    });

    listen("cornerflow://panel-shown", () => {
      set({ panelVisible: true });
      pluginManager.notifyPanelShow();
    });
    listen("cornerflow://panel-hidden", () => {
      set({ panelVisible: false, editMode: false, buttonStates: {}, widgetData: {} });
      pluginManager.notifyPanelHide();
    });
  }

  return {
    buttons: [],
    widgets: [],
    settings: defaultSettings,
    plugins: [],
    editMode: false,
    loading: true,
    pluginGeneration: 0,
    dialogOpen: false,
    panelVisible: false,
    buttonStates: {},
    widgetData: {},
    setConfig: (config) =>
      set({
        buttons: config.buttons,
        widgets: config.widgets || [],
        settings: config.settings,
        plugins: config.plugins || [],
      }),
    setEditMode: (mode) => set({ editMode: mode }),
    setLoading: (loading) => set({ loading }),
    setDialogOpen: (open) => set({ dialogOpen: open }),
    setPanelVisible: (visible) => set({ panelVisible: visible }),
    setButtonStates: (states) => set({ buttonStates: states }),
    setWidgetData: (data) => set({ widgetData: data }),
    fetchInitialStates: async () => {
      const { buttons, widgets } = get();

      const [buttonEntries, widgetEntries] = await Promise.all([
        Promise.all(
          buttons
            .filter((b) => isPluginActionType(b.action_type) && pluginManager.isActionStateful(parsePluginActionId(b.action_type)))
            .map(async (b) => {
              const actionId = parsePluginActionId(b.action_type);
              const state = await pluginManager.getActionState(actionId, b.action_param);
              return state ? ([b.id, state] as const) : null;
            }),
        ),
        Promise.all(
          widgets.map(async (w) => {
            const data = await pluginManager.getWidgetData(w.plugin_id, w.widget_type, w.params);
            return data ? ([w.id, data] as const) : null;
          }),
        ),
      ]);

      const newStates: Record<string, ButtonState> = {};
      for (const entry of buttonEntries) {
        if (entry) newStates[entry[0]] = entry[1];
      }

      const newWidgetData: Record<string, WidgetData> = {};
      for (const entry of widgetEntries) {
        if (entry) newWidgetData[entry[0]] = entry[1];
      }

      set({ buttonStates: newStates, widgetData: newWidgetData });
    },
  };
});
