import { useState, useCallback } from "react";
import { Timer, Power, Minus, Plus } from "lucide-react";
import { useConfigStore } from "../../stores/configStore";
import { updateSettings } from "../../lib/tauri";
import SectionHeader from "../ui/SectionHeader";
import SettingRow from "../ui/SettingRow";

function GeneralSection() {
  const settings = useConfigStore((s) => s.settings);
  const [delayValue, setDelayValue] = useState(
    String(settings.trigger_delay_ms),
  );

  const commitDelay = useCallback((val: string) => {
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      updateSettings({ ...settings, trigger_delay_ms: parsed });
    } else {
      setDelayValue(String(settings.trigger_delay_ms));
    }
  }, [settings]);

  const handleStep = useCallback((delta: number) => {
    const current = settings.trigger_delay_ms;
    const next = Math.max(0, current + delta);
    setDelayValue(String(next));
    updateSettings({ ...settings, trigger_delay_ms: next });
  }, [settings]);

  const handleDelayKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        commitDelay(delayValue);
        (e.target as HTMLInputElement).blur();
      } else if (e.key === "Escape") {
        setDelayValue(String(settings.trigger_delay_ms));
        (e.target as HTMLInputElement).blur();
      }
    },
    [commitDelay, delayValue, settings.trigger_delay_ms],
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
        <div className="flex items-center bg-bg-elevated rounded-lg border border-border-strong overflow-hidden">
          <button
            onClick={() => handleStep(-50)}
            className="px-2 py-1.5 text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
          >
            <Minus size={14} />
          </button>
          <div className="flex items-center border-x border-border-strong">
            <input
              type="text"
              inputMode="numeric"
              value={delayValue}
              onChange={(e) => setDelayValue(e.target.value)}
              onBlur={() => commitDelay(delayValue)}
              onKeyDown={handleDelayKeyDown}
              className="w-10 bg-transparent text-center text-sm text-text-primary font-inter tabular-nums focus:outline-none py-1.5"
            />
            <span className="text-[10px] text-text-muted font-inter pr-2">ms</span>
          </div>
          <button
            onClick={() => handleStep(50)}
            className="px-2 py-1.5 text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
          >
            <Plus size={14} />
          </button>
        </div>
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
              settings.auto_start ? "translate-x-[23px]" : "translate-x-[3px]"
            }`}
          />
        </button>
      </SettingRow>
    </div>
  );
}

export default GeneralSection;
