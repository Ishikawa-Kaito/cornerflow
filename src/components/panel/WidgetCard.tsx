import { X, Pencil, Activity } from "lucide-react";
import { getIcon } from "../../lib/iconRegistry";
import { deleteWidget } from "../../lib/tauri";
import type { WidgetItem, WidgetData } from "../../types";

interface WidgetCardProps {
  widget: WidgetItem;
  data: WidgetData | undefined;
  editMode: boolean;
  onEdit: () => void;
}

function WidgetCard({ widget, data, editMode, onEdit }: WidgetCardProps) {
  const iconName = data?.icon || widget.icon;
  const IconComponent = getIcon(iconName) || Activity;

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteWidget(widget.id);
  };

  return (
    <div
      className={`flex items-center gap-3 bg-bg-elevated rounded-xl px-4 py-3 relative ${
        editMode ? "cursor-pointer hover:bg-bg-hover transition-colors" : ""
      }`}
      onClick={editMode ? onEdit : undefined}
    >
      <div className="w-8 h-8 rounded-lg bg-bg-hover flex items-center justify-center flex-shrink-0">
        <IconComponent size={16} className="text-text-secondary" />
      </div>
      <div className="flex-1 min-w-0">
        <span className="text-xs font-inter font-medium text-text-secondary block truncate">
          {widget.title}
        </span>
      </div>
      <div className="text-right flex-shrink-0">
        {data ? (
          <span className="text-base font-inter font-bold text-text-primary tabular-nums tracking-tight">
            {data.value}
            {data.unit && (
              <span className="text-xs font-medium text-text-muted ml-1">{data.unit}</span>
            )}
          </span>
        ) : (
          <span className="text-sm font-inter text-text-muted">--</span>
        )}
      </div>
      {editMode && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="w-5 h-5 bg-bg-hover rounded-full flex items-center justify-center flex-shrink-0 hover:brightness-110"
          >
            <Pencil size={10} className="text-text-secondary" />
          </button>
          <button
            onClick={handleDelete}
            className="w-5 h-5 bg-accent-red rounded-full flex items-center justify-center flex-shrink-0 hover:brightness-110"
          >
            <X size={12} className="text-white" />
          </button>
        </>
      )}
    </div>
  );
}

export default WidgetCard;
