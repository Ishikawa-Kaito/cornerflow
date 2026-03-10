import { useState, useCallback, useMemo, useRef } from "react";
import { FixedSizeGrid } from "react-window";
import { Search } from "lucide-react";
import { getAllIcons, getIconDisplayName } from "../../lib/iconRegistry";
import { searchChineseIcons } from "../../lib/iconSearchMap";

interface IconPickerProps {
  selectedIcon: string;
  onChange: (iconName: string) => void;
  onClose: () => void;
}

const COLUMN_COUNT = 10;
const CELL_SIZE = 36;
const GRID_HEIGHT = 216;

// Check if a string contains CJK characters
function hasChinese(str: string): boolean {
  return /[\u4e00-\u9fff]/.test(str);
}

function IconPicker({ selectedIcon, onChange, onClose }: IconPickerProps) {
  const [search, setSearch] = useState("");

  const allIcons = useMemo(() => getAllIcons(), []);

  const filteredIcons = useMemo(() => {
    const query = search.trim();
    if (!query) return allIcons;

    // Chinese search: match against keyword map
    const chineseMatches = hasChinese(query) ? new Set(searchChineseIcons(query)) : null;

    if (chineseMatches && chineseMatches.size > 0) {
      return allIcons.filter((i) => chineseMatches.has(i.name));
    }

    // English search: match against display name
    const lowerQuery = query.toLowerCase();
    return allIcons.filter((i) =>
      getIconDisplayName(i.name).toLowerCase().includes(lowerQuery),
    );
  }, [allIcons, search]);

  const filteredIconsRef = useRef(filteredIcons);
  filteredIconsRef.current = filteredIcons;

  const rowCount = Math.ceil(filteredIcons.length / COLUMN_COUNT);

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
      const items = filteredIconsRef.current;
      const index = rowIndex * COLUMN_COUNT + columnIndex;
      if (index >= items.length) return null;

      const entry = items[index];
      const IconComp = entry.component;
      const isSelected = entry.name === selectedIcon;

      return (
        <div style={style} className="flex items-center justify-center">
          <button
            onClick={() => {
              onChange(entry.name);
              onClose();
            }}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
              isSelected
                ? "border border-accent-red bg-accent-red/10"
                : "hover:bg-bg-hover"
            }`}
            title={getIconDisplayName(entry.name)}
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
          placeholder="搜索图标 / Search icons..."
          className="w-full bg-bg-elevated border border-border-strong rounded-lg pl-8 pr-4 py-2 text-text-primary font-inter text-xs focus:outline-none focus:border-accent-red"
        />
      </div>
      <div className="flex justify-end">
        <span className="text-[10px] font-inter text-text-muted tabular-nums">
          {filteredIcons.length}
        </span>
      </div>
      <div className="bg-bg-card rounded-lg border border-border-default p-1">
        {filteredIcons.length > 0 ? (
          <FixedSizeGrid
            key={search}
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
