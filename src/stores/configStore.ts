import { create } from "zustand";
import { listen } from "@tauri-apps/api/event";
import type { AppConfig, AppSettings, ShortcutButton } from "../types";
import { getConfig } from "../lib/tauri";

interface ConfigState {
  buttons: ShortcutButton[];
  settings: AppSettings;
  editMode: boolean;
  loading: boolean;
  dialogOpen: boolean;
  setConfig: (config: AppConfig) => void;
  setEditMode: (mode: boolean) => void;
  setLoading: (loading: boolean) => void;
  setDialogOpen: (open: boolean) => void;
}

const defaultSettings: AppSettings = {
  trigger_corner: "top-right",
  trigger_delay_ms: 300,
  auto_start: false,
  version: "1.0.0",
};

let storeInitialized = false;

export const useConfigStore = create<ConfigState>((set) => {
  if (!storeInitialized) {
    storeInitialized = true;
    getConfig()
      .then((config) => {
        set({ buttons: config.buttons, settings: config.settings, loading: false });
      })
      .catch((err) => {
        console.error("Failed to load config:", err);
        set({ loading: false });
      });
    listen<AppConfig>("cornerflow://config-updated", (event) => {
      set({ buttons: event.payload.buttons, settings: event.payload.settings });
    });
  }

  return {
    buttons: [],
    settings: defaultSettings,
    editMode: false,
    loading: true,
    dialogOpen: false,
    setConfig: (config) => set({ buttons: config.buttons, settings: config.settings }),
    setEditMode: (mode) => set({ editMode: mode }),
    setLoading: (loading) => set({ loading }),
    setDialogOpen: (open) => set({ dialogOpen: open }),
  };
});
