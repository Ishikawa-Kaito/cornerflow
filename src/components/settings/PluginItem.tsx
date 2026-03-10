import { Puzzle, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { pluginManager } from "../../plugins/PluginManager";
import type { InstalledPlugin } from "../../types";
import PluginSettings from "./PluginSettings";

interface PluginItemProps {
  plugin: InstalledPlugin;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onUninstall: (id: string) => Promise<void>;
}

function PluginItem({
  plugin,
  expanded,
  onToggleExpand,
  onToggle,
  onUninstall,
}: PluginItemProps) {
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
                plugin.enabled ? "translate-x-[19px]" : "translate-x-[3px]"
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

export default PluginItem;
