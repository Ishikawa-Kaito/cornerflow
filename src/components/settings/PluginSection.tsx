import { useState, useCallback } from "react";
import { FolderOpen } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useConfigStore } from "../../stores/configStore";
import { pluginInstallCfp, pluginInstallDir, pluginUninstall, pluginToggle } from "../../lib/tauri";
import SectionHeader from "../ui/SectionHeader";
import PluginItem from "./PluginItem";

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

export default PluginSection;
