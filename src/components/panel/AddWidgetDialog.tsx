import { useState, useMemo, useCallback } from "react";
import { ChevronRight } from "lucide-react";
import { getIcon } from "../../lib/iconRegistry";
import { addWidget, updateWidget } from "../../lib/tauri";
import { pluginManager } from "../../plugins/PluginManager";
import { useConfigStore } from "../../stores/configStore";
import type { WidgetItem } from "../../types";
import IconPicker from "./IconPicker";

interface AddWidgetDialogProps {
  onClose: () => void;
  editWidget?: WidgetItem;
}

function AddWidgetDialog({ onClose, editWidget }: AddWidgetDialogProps) {
  const pluginGeneration = useConfigStore((s) => s.pluginGeneration);
  void pluginGeneration;

  const widgetDefs = useMemo(
    () => pluginManager.getAllWidgetDefs(),
    [pluginGeneration],
  );

  const categories = useMemo(() => {
    const cats: { id: string; label: string }[] = [];
    const seen = new Set<string>();
    for (const wd of widgetDefs) {
      if (!seen.has(wd.pluginId)) {
        seen.add(wd.pluginId);
        cats.push({ id: wd.pluginId, label: wd.pluginName });
      }
    }
    return cats;
  }, [widgetDefs]);

  const isEditing = !!editWidget;

  const [category, setCategory] = useState(() =>
    editWidget?.plugin_id || categories[0]?.id || "",
  );
  const [selectedWidgetType, setSelectedWidgetType] = useState(() => {
    if (editWidget) return editWidget.widget_type;
    const first = widgetDefs.find((w) => w.pluginId === categories[0]?.id);
    return first?.id || "";
  });
  const [title, setTitle] = useState(() => editWidget?.title || "");
  const [icon, setIcon] = useState(() => editWidget?.icon || "Activity");
  const [params, setParams] = useState<Record<string, string>>(() => {
    if (editWidget) {
      try { return JSON.parse(editWidget.params); } catch { return {}; }
    }
    return {};
  });
  const [showIconPicker, setShowIconPicker] = useState(false);

  const categoryWidgets = useMemo(
    () => widgetDefs.filter((w) => w.pluginId === category),
    [category, widgetDefs],
  );

  const currentWidgetDef = useMemo(
    () => widgetDefs.find((w) => w.pluginId === category && w.id === selectedWidgetType),
    [category, selectedWidgetType, widgetDefs],
  );

  const handleCategoryChange = useCallback((catId: string) => {
    if (isEditing) return;
    setCategory(catId);
    const first = widgetDefs.find((w) => w.pluginId === catId);
    if (first) {
      setSelectedWidgetType(first.id);
      setParams({});
    }
  }, [widgetDefs, isEditing]);

  const handleWidgetTypeChange = useCallback((typeId: string) => {
    if (isEditing) return;
    setSelectedWidgetType(typeId);
    setParams({});
  }, [isEditing]);

  const handleSave = useCallback(async () => {
    if (!category || !selectedWidgetType) return;
    const finalTitle = title.trim() || currentWidgetDef?.label || "小组件";

    if (isEditing && editWidget) {
      await updateWidget(
        editWidget.id,
        finalTitle,
        icon,
        JSON.stringify(params),
      );
    } else {
      await addWidget(
        category,
        selectedWidgetType,
        finalTitle,
        icon,
        JSON.stringify(params),
      );
    }
    onClose();
  }, [category, selectedWidgetType, title, icon, params, currentWidgetDef, onClose, isEditing, editWidget]);

  const SelectedIcon = getIcon(icon);

  if (categories.length === 0) return null;

  return (
    <div className="fixed inset-0 bg-bg-deep/95 backdrop-blur-sm flex flex-col z-50 rounded-2xl overflow-hidden">
      <div data-tauri-drag-region className="px-6 py-4 border-b border-border-default">
        <h2 className="font-sora text-base font-bold text-text-primary">
          {isEditing ? "编辑小组件" : "添加小组件"}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium font-inter text-text-secondary">
            标题
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={currentWidgetDef?.label || "小组件名称"}
            className="w-full bg-bg-elevated border border-border-strong rounded-lg px-4 py-3 text-text-primary font-inter text-sm focus:outline-none focus:border-accent-red"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium font-inter text-text-secondary">
            图标
          </label>
          <button
            onClick={() => setShowIconPicker(!showIconPicker)}
            className="w-full bg-bg-elevated border border-border-strong rounded-lg px-4 py-3 flex items-center gap-3 text-left hover:bg-bg-hover transition-colors"
          >
            {SelectedIcon ? (
              <SelectedIcon size={20} className="text-text-primary" />
            ) : (
              <div className="w-5 h-5 rounded bg-bg-hover" />
            )}
            <span className="text-sm font-inter text-text-secondary">{icon}</span>
          </button>
          {showIconPicker && (
            <IconPicker
              selectedIcon={icon}
              onChange={setIcon}
              onClose={() => setShowIconPicker(false)}
            />
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium font-inter text-text-secondary">
            插件
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                disabled={isEditing}
                className={`py-2 px-3 rounded-lg text-xs font-inter font-medium transition-colors ${
                  category === cat.id
                    ? "bg-accent-red/20 text-accent-red border border-accent-red/30"
                    : "bg-bg-elevated text-text-secondary border border-border-strong hover:bg-bg-hover"
                } ${isEditing ? "opacity-60 cursor-not-allowed" : ""}`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium font-inter text-text-secondary flex items-center gap-1">
            <ChevronRight size={12} className="text-text-muted" />
            组件类型
          </label>
          <div className="flex flex-wrap gap-2">
            {categoryWidgets.map((wd) => (
              <button
                key={wd.id}
                onClick={() => handleWidgetTypeChange(wd.id)}
                disabled={isEditing}
                className={`py-2 px-3 rounded-lg text-xs font-inter font-medium transition-colors ${
                  selectedWidgetType === wd.id
                    ? "bg-accent-red/20 text-accent-red border border-accent-red/30"
                    : "bg-bg-elevated text-text-secondary border border-border-strong hover:bg-bg-hover"
                } ${isEditing ? "opacity-60 cursor-not-allowed" : ""}`}
              >
                {wd.label}
              </button>
            ))}
          </div>
        </div>

        {currentWidgetDef && currentWidgetDef.paramFields.length > 0 && (
          <div className="space-y-3">
            {currentWidgetDef.paramFields.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <label className="text-xs font-medium font-inter text-text-secondary">
                  {field.label}
                </label>
                <input
                  type={field.type === "password" ? "password" : "text"}
                  value={params[field.key] || ""}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="w-full bg-bg-elevated border border-border-strong rounded-lg px-4 py-3 text-text-primary font-inter text-sm focus:outline-none focus:border-accent-red"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-6 py-4 border-t border-border-default flex gap-3">
        <button
          onClick={onClose}
          className="flex-1 py-2.5 bg-bg-elevated rounded-lg text-sm font-inter font-medium text-text-secondary hover:bg-bg-hover transition-colors"
        >
          取消
        </button>
        <button
          onClick={handleSave}
          disabled={!category || !selectedWidgetType}
          className="flex-1 py-2.5 bg-gradient-to-r from-gradient-start to-gradient-end rounded-lg text-sm font-inter font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isEditing ? "保存" : "添加"}
        </button>
      </div>
    </div>
  );
}

export default AddWidgetDialog;
