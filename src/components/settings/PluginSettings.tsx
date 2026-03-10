import { useState, useCallback, useEffect } from "react";
import { pluginStorageGet, pluginStorageSet } from "../../lib/tauri";
import type { PluginSettingField } from "../../types";

interface PluginSettingsProps {
  pluginId: string;
  fields: PluginSettingField[];
}

function PluginSettings({ pluginId, fields }: PluginSettingsProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const result: Record<string, string> = {};
      for (const field of fields) {
        const val = await pluginStorageGet(pluginId, field.key);
        if (val != null && val !== "") result[field.key] = String(val);
      }
      if (!cancelled) {
        setValues(result);
        setLoaded(true);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [pluginId, fields]);

  const handleChange = useCallback(
    (key: string, value: string) => {
      setValues((prev) => ({ ...prev, [key]: value }));
      pluginStorageSet(pluginId, key, value);
    },
    [pluginId],
  );

  if (!loaded) return null;

  return (
    <div className="px-4 pb-3 space-y-2 ml-7">
      {fields.map((field) => (
        <div key={field.key} className="space-y-1">
          <label className="text-[10px] font-medium font-inter text-text-muted">
            {field.label}
          </label>
          <input
            type={field.type === "password" ? "password" : "text"}
            value={values[field.key] || ""}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className="w-full bg-bg-elevated border border-border-strong rounded-lg px-3 py-2 text-text-primary font-inter text-xs focus:outline-none focus:border-accent-red"
          />
        </div>
      ))}
    </div>
  );
}

export default PluginSettings;
