import { X } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { getIcon } from "../../lib/iconRegistry";
import { CSS } from "@dnd-kit/utilities";
import { executeAction, hidePanelWindow, deleteButton } from "../../lib/tauri";
import { pluginManager } from "../../plugins/PluginManager";
import { isPluginActionType, parsePluginActionId } from "../../lib/pluginUtils";
import { useConfigStore } from "../../stores/configStore";
import type { ShortcutButton } from "../../types";

interface ShortcutItemProps {
  button: ShortcutButton;
  editMode: boolean;
  loadedActionIds: Set<string>;
  statefulActionIds: Set<string>;
  onEdit: (button: ShortcutButton) => void;
  onContextMenu: (e: React.MouseEvent, button: ShortcutButton) => void;
}

function ShortcutItem({ button, editMode, loadedActionIds, statefulActionIds, onEdit, onContextMenu }: ShortcutItemProps) {
  const buttonState = useConfigStore((s) => s.buttonStates[button.id]);
  const isPluginAction = isPluginActionType(button.action_type);
  const actionId = isPluginAction ? parsePluginActionId(button.action_type) : "";
  const isActionAvailable = !isPluginAction || loadedActionIds.has(actionId);
  const isStateful = isPluginAction && statefulActionIds.has(actionId);
  const isActive = buttonState?.active ?? false;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: button.id, disabled: !editMode });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  const IconComponent = getIcon(button.icon);

  const handleClick = async () => {
    if (editMode) {
      onEdit(button);
      return;
    }
    if (!isActionAvailable) return;
    try {
      if (isPluginAction) {
        if (isStateful) {
          // 乐观更新
          const currentStates = useConfigStore.getState().buttonStates;
          useConfigStore.setState({
            buttonStates: {
              ...currentStates,
              [button.id]: { active: !isActive },
            },
          });
        }
        await pluginManager.executeAction(actionId, button.action_param);
        if (isStateful) {
          return;
        }
      } else {
        await executeAction(button.action_type, button.action_param);
      }
    } catch (err) {
      console.error("Action failed:", err);
      if (isStateful) {
        const currentStates = useConfigStore.getState().buttonStates;
        useConfigStore.setState({
          buttonStates: {
            ...currentStates,
            [button.id]: { active: isActive },
          },
        });
        return;
      }
    }
    hidePanelWindow();
  };

  const handleContextMenuEvent = (e: React.MouseEvent) => {
    if (editMode) {
      onContextMenu(e, button);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteButton(button.id);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(editMode ? { ...attributes, ...listeners } : {})}
      onClick={handleClick}
      onContextMenu={handleContextMenuEvent}
      className="relative"
    >
      <div
        className={`aspect-square bg-bg-elevated rounded-xl flex flex-col items-center justify-center gap-2 p-3 transition-colors ${
          editMode
            ? "ring-1 ring-border-strong animate-wiggle cursor-pointer hover:bg-bg-hover"
            : isStateful && isActive
              ? "ring-1 ring-green-500/50 bg-green-500/10 cursor-pointer hover:bg-green-500/15"
              : isActionAvailable
                ? "cursor-pointer hover:bg-bg-hover"
                : "opacity-40 cursor-not-allowed"
        }`}
      >
        {IconComponent ? (
          <IconComponent
            size={24}
            style={{ color: button.icon_color || undefined }}
            className={button.icon_color ? undefined : "text-text-primary"}
          />
        ) : (
          <div className="w-6 h-6 rounded bg-bg-hover" />
        )}
        <span className="text-[10px] font-medium font-inter text-text-secondary truncate w-full text-center">
          {button.title}
        </span>
      </div>
      {isStateful && !editMode && (
        <div className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full transition-colors ${
          isActive ? "bg-green-500 shadow-[0_0_4px_rgba(34,197,94,0.5)]" : "bg-text-muted/30"
        }`} />
      )}
      {editMode && (
        <button
          onClick={handleDelete}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-accent-red rounded-full flex items-center justify-center z-20 hover:brightness-110"
        >
          <X size={12} className="text-white" />
        </button>
      )}
    </div>
  );
}

export default ShortcutItem;
