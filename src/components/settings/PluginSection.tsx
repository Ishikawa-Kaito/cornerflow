import { useState, useCallback, useEffect } from "react";
import { Puzzle, Trash2, FolderOpen, ChevronDown, ChevronRight } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useConfigStore } from "../../stores/configStore";
import { pluginInstallCfp, pluginInstallDir, pluginUninstall, pluginToggle, pluginStorageGet, pluginStorageSet } from "../../lib/tauri";
import { pluginManager } from "../../plugins/PluginManager";
import SectionHeader from "./SectionHeader";
import type { InstalledPlugin, PluginSettingField } from "../../types";

function PluginSection() {
  const plugins = useConfigStore((s) => s.plugins);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleInstallCfp = useCallback(async () => {
    try {
      const selected = await open({
        filters: [{ name: "CornerFlow 插件包", extensions: ["cfp"] }],
        multiple: true,
      });
      if (!selected) return;
      const paths = Array.isArray(selected) ? selected : [selected];
      const errors: string[] = [];
      for (const p of paths) {
        try {
          await pluginInstallCfp(p);
        } catch (err) {
          errors.push(`${p}: ${err}`);
        }
      }
      if (errors.length > 0) {
        alert("部分插件安装失败:\n" + errors.join("\n"));
      }
    } catch (err) {
      alert("安装失败: " + err);
    }
  }, []);

  const handleInstallDir = useCallback(async () => {
    try {
      const selected = await open({
        directory: true,
        multiple: false,
      });
      if (!selected) return;
      await pluginInstallDir(selected);
    } catch (err) {
      alert("安装失败: " + err);
    }
  }, []);

  const handleUninstall = useCallback(async (id: string) => {
    if (!confirm("确定要卸载此插件吗？")) return;
    try {
      await pluginUninstall(id);
    } catch (err) {
      alert("卸载失败: " + err);
    }
  }, []);

  const handleToggle = useCallback(async (id: string, enabled: boolean) => {
    await pluginToggle(id, enabled);
  }, []);

  return (
    <div className="bg-bg-card rounded-xl border border-border-default overflow-hidden">
      <div className="px-4 pt-4 pb-2">
        <SectionHeader label="插件" />
      </div>

      {plugins.length === 0 ? (
        <div className="px-4 py-3 text-sm text-text-muted font-inter">
          还没有安装插件
        </div>
      ) : (
        plugins.map((plugin) => (
          <PluginItem
            key={plugin.id}
            plugin={plugin}
            expanded={expandedId === plugin.id}
            onToggleExpand={() =>
              setExpandedId(expandedId === plugin.id ? null : plugin.id)
            }
            onToggle={handleToggle}
            onUninstall={handleUninstall}
          />
        ))
      )}

      <div className="px-4 py-3 border-t border-border-default flex gap-4">
        <button
          onClick={handleInstallCfp}
          className="flex items-center gap-2 text-sm font-inter text-accent-red hover:text-accent-red/80 transition-colors"
        >
          <FolderOpen size={16} />
          导入插件包
        </button>
        <button
          onClick={handleInstallDir}
          className="flex items-center gap-2 text-sm font-inter text-accent-red hover:text-accent-red/80 transition-colors"
        >
          <FolderOpen size={16} />
          导入文件夹
        </button>
      </div>
    </div>
  );
}

function PluginItem({
  plugin,
  expanded,
  onToggleExpand,
  onToggle,
  onUninstall,
}: {
  plugin: InstalledPlugin;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onUninstall: (id: string) => Promise<void>;
}) {
  const manifest = pluginManager.getManifest(plugin.id);

  return (
    <div className="border-t border-border-default">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button onClick={onToggleExpand} className="text-text-muted">
            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          <Puzzle size={18} className="text-text-secondary shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-medium font-inter text-text-primary truncate">
              {plugin.display_name}
            </div>
            <div className="text-[10px] font-inter text-text-muted">
              v{plugin.version} · 本地
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onToggle(plugin.id, !plugin.enabled)}
            className={`w-9 h-5 rounded-full relative cursor-pointer transition-colors ${
              plugin.enabled ? "bg-accent-red" : "bg-bg-elevated"
            }`}
          >
            <div
              className={`w-[14px] h-[14px] bg-white rounded-full absolute top-[3px] transition-transform ${
                plugin.enabled ? "translate-x-[17px]" : "translate-x-[3px]"
              }`}
            />
          </button>
          <button
            onClick={() => onUninstall(plugin.id)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-accent-red hover:bg-bg-hover transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {expanded && manifest && manifest.settings.length > 0 && (
        <PluginSettings pluginId={plugin.id} fields={manifest.settings} />
      )}
    </div>
  );
}

function PluginSettings({
  pluginId,
  fields,
}: {
  pluginId: string;
  fields: PluginSettingField[];
}) {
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

export default PluginSection;
