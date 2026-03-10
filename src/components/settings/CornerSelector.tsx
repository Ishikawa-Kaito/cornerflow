import {
  ArrowUpLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowDownRight,
} from "lucide-react";
import { useConfigStore } from "../../stores/configStore";
import { updateSettings } from "../../lib/tauri";
import SectionHeader from "../ui/SectionHeader";
import type { Corner } from "../../types";

const CORNERS: {
  value: Corner;
  icon: typeof ArrowUpLeft;
  position: string;
}[] = [
  { value: "top-left", icon: ArrowUpLeft, position: "top-0 left-0" },
  { value: "top-right", icon: ArrowUpRight, position: "top-0 right-0" },
  { value: "bottom-left", icon: ArrowDownLeft, position: "bottom-0 left-0" },
  { value: "bottom-right", icon: ArrowDownRight, position: "bottom-0 right-0" },
];

function CornerSelector() {
  const settings = useConfigStore((s) => s.settings);

  const handleCornerChange = (corner: Corner) => {
    updateSettings({ ...settings, trigger_corner: corner });
  };

  return (
    <div className="bg-bg-card rounded-xl border border-border-default p-6">
      <SectionHeader label="触发角落" />
      <div className="mt-4 flex justify-center">
        <div className="w-[200px] h-[130px] bg-bg-elevated rounded-lg border border-border-strong relative">
          {CORNERS.map(({ value, icon: Icon, position }) => {
            const isActive = settings.trigger_corner === value;
            return (
              <button
                key={value}
                onClick={() => handleCornerChange(value)}
                className={`absolute w-10 h-10 rounded-lg flex items-center justify-center transition-all ${position} m-2 ${
                  isActive
                    ? "bg-gradient-to-br from-gradient-start to-gradient-end"
                    : "bg-bg-elevated hover:bg-bg-hover"
                }`}
              >
                <Icon
                  size={18}
                  className={isActive ? "text-white" : "text-text-muted"}
                />
              </button>
            );
          })}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-[10px] font-inter text-text-muted">
              显示器
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CornerSelector;
