import { useState, useEffect } from "react";
import { X } from "lucide-react";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

const PRESET_COLORS = [
  "#FF3B30", "#FF6B3B", "#FF9500", "#FFCC00",
  "#34C759", "#30D158", "#00C7BE", "#5AC8FA",
  "#007AFF", "#5856D6", "#AF52DE", "#FF2D55",
  "#FFFFFF", "#C7C7CC", "#8E8E93", "#636366",
];

function ColorPicker({ value, onChange }: ColorPickerProps) {
  const [hexInput, setHexInput] = useState(value);

  useEffect(() => {
    setHexInput(value);
  }, [value]);

  const handleSelect = (color: string) => {
    onChange(color);
  };

  const handleClear = () => {
    onChange("");
  };

  const handleHexSubmit = () => {
    const trimmed = hexInput.trim();
    if (/^#[0-9A-Fa-f]{3,8}$/.test(trimmed)) {
      handleSelect(trimmed);
    }
  };

  return (
    <div className="space-y-3 bg-bg-card rounded-lg border border-border-default p-3">
      <div>
        <div className="text-[10px] font-medium font-inter text-text-muted mb-1.5">预设颜色</div>
        <div className="grid grid-cols-8 gap-1.5">
          {PRESET_COLORS.map((color) => (
            <button
              key={color}
              onClick={() => handleSelect(color)}
              className={`w-8 h-8 rounded-lg border-2 transition-transform hover:scale-110 ${
                value === color ? "border-accent-red" : "border-transparent"
              }`}
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-2 items-center">
        <input
          type="text"
          value={hexInput}
          onChange={(e) => setHexInput(e.target.value)}
          onBlur={handleHexSubmit}
          onKeyDown={(e) => e.key === "Enter" && handleHexSubmit()}
          placeholder="#FF3B30"
          className="flex-1 bg-bg-elevated border border-border-strong rounded-lg px-3 py-1.5 text-text-primary font-inter text-xs focus:outline-none focus:border-accent-red"
        />
        {value && (
          <>
            <div
              className="w-7 h-7 rounded-lg border border-border-strong shrink-0"
              style={{ backgroundColor: value }}
            />
            <button
              onClick={handleClear}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-accent-red hover:bg-bg-hover transition-colors shrink-0"
              title="清除颜色"
            >
              <X size={14} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default ColorPicker;
