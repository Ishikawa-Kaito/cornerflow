import { useState, useCallback, useMemo, useRef } from "react";
import { FixedSizeGrid } from "react-window";
import { icons, Search } from "lucide-react";

interface IconPickerProps {
  selectedIcon: string;
  onChange: (iconName: string) => void;
  onClose: () => void;
}

const COLUMN_COUNT = 10;
const CELL_SIZE = 36;
const GRID_HEIGHT = 216;

function IconPicker({ selectedIcon, onChange, onClose }: IconPickerProps) {
  const [search, setSearch] = useState("");

  const iconNames = useMemo(() => {
    const allNames = Object.keys(icons);
    if (!search.trim()) return allNames;
    const query = search.toLowerCase();
    return allNames.filter((name) => name.toLowerCase().includes(query));
  }, [search]);

  const iconNamesRef = useRef(iconNames);
  iconNamesRef.current = iconNames;

  const rowCount = Math.ceil(iconNames.length / COLUMN_COUNT);

  const Cell = useCallback(
    ({
      columnIndex,
      rowIndex,
      style,
    }: {
      columnIndex: number;
      rowIndex: number;
      style: React.CSSProperties;
    }) => {
      const names = iconNamesRef.current;
      const index = rowIndex * COLUMN_COUNT + columnIndex;
      if (index >= names.length) return null;

      const name = names[index];
      const IconComp = icons[name as keyof typeof icons];
      const isSelected = name === selectedIcon;

      return (
        <div style={style} className="flex items-center justify-center">
          <button
            onClick={() => {
              onChange(name);
              onClose();
            }}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
              isSelected
                ? "border border-accent-red bg-accent-red/10"
                : "hover:bg-bg-hover"
            }`}
            title={name}
          >
            <IconComp size={20} className="text-text-primary" />
          </button>
        </div>
      );
    },
    [selectedIcon, onChange, onClose],
  );

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索图标..."
          className="w-full bg-bg-elevated border border-border-strong rounded-lg pl-8 pr-4 py-2 text-text-primary font-inter text-xs focus:outline-none focus:border-accent-red"
        />
      </div>
      <div className="bg-bg-card rounded-lg border border-border-default p-1">
        {iconNames.length > 0 ? (
          <FixedSizeGrid
            columnCount={COLUMN_COUNT}
            columnWidth={CELL_SIZE}
            height={GRID_HEIGHT}
            rowCount={rowCount}
            rowHeight={CELL_SIZE}
            width={COLUMN_COUNT * CELL_SIZE}
          >
            {Cell}
          </FixedSizeGrid>
        ) : (
          <div className="h-[108px] flex items-center justify-center">
            <span className="text-text-muted text-xs font-inter">
              找不到图标
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default IconPicker;
