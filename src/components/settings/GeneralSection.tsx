import { useState, useCallback } from "react";
import { Timer, Power } from "lucide-react";
import { useConfigStore } from "../../stores/configStore";
import { updateSettings } from "../../lib/tauri";
import SectionHeader from "./SectionHeader";
import SettingRow from "./SettingRow";

function GeneralSection() {
  const settings = useConfigStore((s) => s.settings);
  const [editingDelay, setEditingDelay] = useState(false);
  const [delayValue, setDelayValue] = useState(
    String(settings.trigger_delay_ms),
  );

  const handleDelayCommit = useCallback(() => {
    const parsed = parseInt(delayValue, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      updateSettings({ ...settings, trigger_delay_ms: parsed });
    } else {
      setDelayValue(String(settings.trigger_delay_ms));
    }
    setEditingDelay(false);
  }, [delayValue, settings]);

  const handleDelayKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleDelayCommit();
      } else if (e.key === "Escape") {
        setDelayValue(String(settings.trigger_delay_ms));
        setEditingDelay(false);
      }
    },
    [handleDelayCommit, settings.trigger_delay_ms],
  );

  const handleAutoStartToggle = useCallback(() => {
    updateSettings({ ...settings, auto_start: !settings.auto_start });
  }, [settings]);

  return (
    <div className="bg-bg-card rounded-xl border border-border-default overflow-hidden">
      <div className="px-4 pt-4 pb-2">
        <SectionHeader label="通用" />
      </div>

      <SettingRow icon={Timer} label="触发延迟">
        {editingDelay ? (
          <div className="flex items-center gap-1">
            <input
              type="number"
              value={delayValue}
              onChange={(e) => setDelayValue(e.target.value)}
              onBlur={handleDelayCommit}
              onKeyDown={handleDelayKeyDown}
              autoFocus
              min={0}
              className="w-16 bg-bg-elevated border border-border-strong rounded px-2 py-1 text-text-primary font-inter text-sm text-right focus:outline-none focus:border-accent-red"
            />
            <span className="text-xs text-text-muted font-inter">ms</span>
          </div>
        ) : (
          <button
            onClick={() => {
              setDelayValue(String(settings.trigger_delay_ms));
              setEditingDelay(true);
            }}
            className="text-sm font-inter text-text-secondary hover:text-text-primary transition-colors"
          >
            {settings.trigger_delay_ms}ms
          </button>
        )}
      </SettingRow>

      <SettingRow icon={Power} label="开机自启">
        <button
          onClick={handleAutoStartToggle}
          className={`w-11 h-6 rounded-full relative cursor-pointer transition-colors ${
            settings.auto_start ? "bg-accent-red" : "bg-bg-elevated"
          }`}
        >
          <div
            className={`w-[18px] h-[18px] bg-white rounded-full absolute top-[3px] transition-transform ${
              settings.auto_start ? "translate-x-5" : "translate-x-[3px]"
            }`}
          />
        </button>
      </SettingRow>
    </div>
  );
}

export default GeneralSection;
