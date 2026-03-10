import { useState, useCallback, useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { getIcon } from "../../lib/iconRegistry";
import { addButton, updateButton } from "../../lib/tauri";
import { pluginManager } from "../../plugins/PluginManager";
import { isPluginActionType, parsePluginActionId } from "../../lib/pluginUtils";
import type { ActionType, ShortcutButton } from "../../types";
import IconPicker from "../ui/IconPicker";
import ColorPicker from "../ui/ColorPicker";

interface ShortcutDialogProps {
  button: ShortcutButton | null;
  onClose: () => void;
}

const BUILTIN_ACTIONS: { value: ActionType; label: string }[] = [
  { value: "open-url", label: "打开网页" },
  { value: "launch-program", label: "启动程序" },
  { value: "custom-command", label: "自定义命令" },
];

const BUILTIN_PLACEHOLDERS: Record<string, string> = {
  "open-url": "https://example.com",
  "launch-program": "C:\\Program Files\\...",
  "custom-command": "echo hello",
};

function isPluginAction(at: ActionType): at is `plugin:${string}` {
  return isPluginActionType(at);
}

function deriveCategory(actionType: ActionType, pluginActions: ReturnType<typeof pluginManager.getAllActions>): string {
  if (!isPluginAction(actionType)) return "builtin";
  const actionId = parsePluginActionId(actionType);
  const found = pluginActions.find((a) => a.id === actionId);
  return found ? found.pluginId : "builtin";
}

function ShortcutDialog({ button, onClose }: ShortcutDialogProps) {
  const isEdit = button !== null;

  const pluginActions = useMemo(() => pluginManager.getAllActions(), []);

  const [title, setTitle] = useState(button?.title ?? "新快捷方式");
  const [icon, setIcon] = useState(button?.icon ?? "Zap");
  const [iconColor, setIconColor] = useState(button?.icon_color ?? "");
  const [actionType, setActionType] = useState<ActionType>(
    button?.action_type ?? "open-url",
  );
  const [category, setCategory] = useState<string>(() =>
    deriveCategory(button?.action_type ?? "open-url", pluginActions),
  );
  const [actionParam, setActionParam] = useState(button?.action_param ?? "");
  const [pluginParams, setPluginParams] = useState<Record<string, string>>(() => {
    if (button?.action_type.startsWith("plugin:") && button.action_param) {
      try { return JSON.parse(button.action_param); } catch { return {}; }
    }
    return {};
  });
  const [showIconPicker, setShowIconPicker] = useState(false);

  const categories = useMemo(() => {
    const cats: { id: string; label: string }[] = [
      { id: "builtin", label: "内置功能" },
    ];
    const seen = new Set<string>();
    for (const pa of pluginActions) {
      if (!seen.has(pa.pluginId)) {
        seen.add(pa.pluginId);
        cats.push({ id: pa.pluginId, label: pa.pluginName });
      }
    }
    return cats;
  }, [pluginActions]);

  const categoryActions = useMemo(() => {
    if (category === "builtin") return BUILTIN_ACTIONS;
    return pluginActions
      .filter((a) => a.pluginId === category)
      .map((a) => ({
        value: `plugin:${a.id}` as ActionType,
        label: a.label,
      }));
  }, [category, pluginActions]);

  const currentPluginAction = useMemo(() => {
    if (!isPluginAction(actionType)) return null;
    const actionId = parsePluginActionId(actionType);
    return pluginActions.find((a) => a.id === actionId) ?? null;
  }, [actionType, pluginActions]);

  const SelectedIcon = getIcon(icon);

  const handleCategoryChange = useCallback((catId: string) => {
    setCategory(catId);
    if (catId === "builtin") {
      setActionType("open-url");
      setPluginParams({});
    } else {
      const firstAction = pluginActions.find((a) => a.pluginId === catId);
      if (firstAction) {
        setActionType(`plugin:${firstAction.id}` as ActionType);
        setPluginParams({});
      }
    }
  }, [pluginActions]);

  const handleSave = useCallback(async () => {
    if (!title.trim()) return;

    const finalParam = isPluginAction(actionType)
      ? JSON.stringify(pluginParams)
      : actionParam.trim();

    if (!finalParam) return;

    const colorValue = iconColor.trim() || null;

    if (isEdit && button) {
      await updateButton(button.id, title.trim(), icon, colorValue, actionType, finalParam);
    } else {
      await addButton(title.trim(), icon, colorValue, actionType, finalParam);
    }
    onClose();
  }, [title, icon, iconColor, actionType, actionParam, pluginParams, isEdit, button, onClose]);

  const handlePluginParamChange = useCallback((key: string, value: string) => {
    setPluginParams((prev) => ({ ...prev, [key]: value }));
  }, []);

  const canSave = title.trim() && (
    isPluginAction(actionType) ? true : actionParam.trim()
  );

  return (
    <div className="fixed inset-0 bg-bg-deep/95 backdrop-blur-sm flex flex-col z-50 rounded-2xl overflow-hidden">
      <div data-tauri-drag-region className="px-6 py-4 border-b border-border-default">
        <h2 className="font-sora text-base font-bold text-text-primary">
          {isEdit ? "编辑快捷方式" : "添加快捷方式"}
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
            placeholder="我的快捷方式"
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
              <SelectedIcon
                size={20}
                style={{ color: iconColor || undefined }}
                className={iconColor ? undefined : "text-text-primary"}
              />
            ) : (
              <div className="w-5 h-5 rounded bg-bg-hover" />
            )}
            <span className="text-sm font-inter text-text-secondary">
              {icon}
            </span>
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
            图标颜色（可选）
          </label>
          <ColorPicker value={iconColor} onChange={setIconColor} />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium font-inter text-text-secondary">
            功能类别
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`py-2 px-3 rounded-lg text-xs font-inter font-medium transition-colors ${
                  category === cat.id
                    ? "bg-accent-red/20 text-accent-red border border-accent-red/30"
                    : "bg-bg-elevated text-text-secondary border border-border-strong hover:bg-bg-hover"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium font-inter text-text-secondary flex items-center gap-1">
            <ChevronRight size={12} className="text-text-muted" />
            选择功能
          </label>
          <div className="flex flex-wrap gap-2">
            {categoryActions.map((at) => (
              <button
                key={at.value}
                onClick={() => {
                  setActionType(at.value);
                  if (isPluginAction(at.value)) {
                    setPluginParams({});
                  }
                }}
                className={`py-2 px-3 rounded-lg text-xs font-inter font-medium transition-colors ${
                  actionType === at.value
                    ? "bg-accent-red/20 text-accent-red border border-accent-red/30"
                    : "bg-bg-elevated text-text-secondary border border-border-strong hover:bg-bg-hover"
                }`}
              >
                {at.label}
              </button>
            ))}
          </div>
        </div>

        {isPluginAction(actionType) && currentPluginAction ? (
          <div className="space-y-3">
            {currentPluginAction.paramFields.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <label className="text-xs font-medium font-inter text-text-secondary">
                  {field.label}
                </label>
                <input
                  type={field.type === "password" ? "password" : "text"}
                  value={pluginParams[field.key] || ""}
                  onChange={(e) => handlePluginParamChange(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full bg-bg-elevated border border-border-strong rounded-lg px-4 py-3 text-text-primary font-inter text-sm focus:outline-none focus:border-accent-red"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            <label className="text-xs font-medium font-inter text-text-secondary">
              操作参数
            </label>
            <input
              type="text"
              value={actionParam}
              onChange={(e) => setActionParam(e.target.value)}
              placeholder={BUILTIN_PLACEHOLDERS[actionType] || ""}
              className="w-full bg-bg-elevated border border-border-strong rounded-lg px-4 py-3 text-text-primary font-inter text-sm focus:outline-none focus:border-accent-red"
            />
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
          disabled={!canSave}
          className="flex-1 py-2.5 bg-gradient-to-r from-gradient-start to-gradient-end rounded-lg text-sm font-inter font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isEdit ? "保存" : "添加"}
        </button>
      </div>
    </div>
  );
}

export default ShortcutDialog;
