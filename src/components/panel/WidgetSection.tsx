import { useState, useMemo } from "react";
import { X, Plus, Pencil, Activity } from "lucide-react";
import { getIcon } from "../../lib/iconRegistry";
import { useConfigStore } from "../../stores/configStore";
import { deleteWidget } from "../../lib/tauri";
import { pluginManager } from "../../plugins/PluginManager";
import type { WidgetItem, WidgetData } from "../../types";
import AddWidgetDialog from "./AddWidgetDialog";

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

function WidgetSection() {
  const widgets = useConfigStore((s) => s.widgets);
  const widgetData = useConfigStore((s) => s.widgetData);
  const editMode = useConfigStore((s) => s.editMode);
  const pluginGeneration = useConfigStore((s) => s.pluginGeneration);
  const setDialogOpen = useConfigStore((s) => s.setDialogOpen);
  const [editingWidget, setEditingWidget] = useState<WidgetItem | undefined>(undefined);
  const [widgetDialogOpen, setWidgetDialogOpen] = useState(false);

  void pluginGeneration;

  const availableWidgetDefs = useMemo(
    () => pluginManager.getAllWidgetDefs(),
    [pluginGeneration],
  );

  const sortedWidgets = useMemo(
    () => [...widgets].sort((a, b) => a.order - b.order),
    [widgets],
  );

  const hasWidgetPlugins = availableWidgetDefs.length > 0;

  const openAddDialog = () => {
    setEditingWidget(undefined);
    setWidgetDialogOpen(true);
    setDialogOpen(true);
  };

  const openEditDialog = (widget: WidgetItem) => {
    setEditingWidget(widget);
    setWidgetDialogOpen(true);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setEditingWidget(undefined);
    setWidgetDialogOpen(false);
    setDialogOpen(false);
  };

  if (sortedWidgets.length === 0 && (!editMode || !hasWidgetPlugins)) {
    return null;
  }

  return (
    <div className="px-6 pb-4">
      <div className="border-t border-border-default pt-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-medium font-inter text-text-muted uppercase tracking-wider">
            小组件
          </span>
        </div>
        <div className="space-y-2">
          {sortedWidgets.map((widget) => (
            <WidgetCard
              key={widget.id}
              widget={widget}
              data={widgetData[widget.id]}
              editMode={editMode}
              onEdit={() => openEditDialog(widget)}
            />
          ))}
          {editMode && hasWidgetPlugins && (
            <button
              onClick={openAddDialog}
              className="w-full flex items-center justify-center gap-2 bg-bg-elevated rounded-xl px-4 py-3 text-text-muted hover:bg-bg-hover hover:text-text-secondary transition-colors border border-dashed border-border-strong"
            >
              <Plus size={14} />
              <span className="text-xs font-inter font-medium">添加小组件</span>
            </button>
          )}
        </div>
      </div>

      {widgetDialogOpen && (
        <AddWidgetDialog onClose={closeDialog} editWidget={editingWidget} />
      )}
    </div>
  );
}

export default WidgetSection;
