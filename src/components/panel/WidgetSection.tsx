import { useState, useMemo } from "react";
import { Plus } from "lucide-react";
import { useConfigStore } from "../../stores/configStore";
import { pluginManager } from "../../plugins/PluginManager";
import type { WidgetItem } from "../../types";
import WidgetCard from "./WidgetCard";
import WidgetDialog from "./WidgetDialog";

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
        <WidgetDialog onClose={closeDialog} editWidget={editingWidget} />
      )}
    </div>
  );
}

export default WidgetSection;
