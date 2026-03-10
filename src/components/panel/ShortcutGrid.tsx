import { useState, useCallback, useMemo } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { useConfigStore } from "../../stores/configStore";
import { reorderButtons } from "../../lib/tauri";
import { pluginManager } from "../../plugins/PluginManager";
import type { ShortcutButton } from "../../types";
import ShortcutItem from "./ShortcutItem";
import AddButton from "./AddButton";
import AddEditDialog from "./AddEditDialog";
import ButtonContextMenu from "./ButtonContextMenu";

function ShortcutGrid() {
  const buttons = useConfigStore((s) => s.buttons);
  const editMode = useConfigStore((s) => s.editMode);
  const loading = useConfigStore((s) => s.loading);
  const setDialogOpen = useConfigStore((s) => s.setDialogOpen);
  const pluginGeneration = useConfigStore((s) => s.pluginGeneration);
  const [editingButton, setEditingButton] = useState<ShortcutButton | null>(null);
  const [shortcutDialogOpen, setShortcutDialogOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    button: ShortcutButton;
  } | null>(null);

  const sortedButtons = useMemo(
    () => [...buttons].sort((a, b) => a.order - b.order),
    [buttons],
  );

  const allActions = useMemo(
    () => pluginManager.getAllActions(),
    [pluginGeneration],
  );

  const loadedActionIds = useMemo(
    () => new Set(allActions.map((a) => a.id)),
    [allActions],
  );

  const statefulActionIds = useMemo(
    () => new Set(allActions.filter((a) => a.stateful).map((a) => a.id)),
    [allActions],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = sortedButtons.findIndex((b) => b.id === active.id);
      const newIndex = sortedButtons.findIndex((b) => b.id === over.id);
      const reordered = arrayMove(sortedButtons, oldIndex, newIndex);
      reorderButtons(reordered.map((b) => b.id));
    },
    [sortedButtons],
  );

  const handleAdd = useCallback(() => {
    setEditingButton(null);
    setShortcutDialogOpen(true);
    setDialogOpen(true);
  }, [setDialogOpen]);

  const handleEdit = useCallback((button: ShortcutButton) => {
    setEditingButton(button);
    setShortcutDialogOpen(true);
    setDialogOpen(true);
    setContextMenu(null);
  }, [setDialogOpen]);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent, button: ShortcutButton) => {
      e.preventDefault();
      setContextMenu({ x: e.clientX, y: e.clientY, button });
    },
    [],
  );

  const handleCloseContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-8">
        <span className="text-text-muted text-sm font-inter">加载中...</span>
      </div>
    );
  }

  const gridContent = (
    <>
      {sortedButtons.map((button) => (
        <ShortcutItem
          key={button.id}
          button={button}
          editMode={editMode}
          loadedActionIds={loadedActionIds}
          statefulActionIds={statefulActionIds}
          onEdit={handleEdit}
          onContextMenu={handleContextMenu}
        />
      ))}
      {editMode && <AddButton onClick={handleAdd} />}
    </>
  );

  return (
    <div className="overflow-y-auto flex-1 relative">
      {sortedButtons.length === 0 && !editMode ? (
        <div className="flex flex-col items-center justify-center px-6 py-8 gap-3">
          <span className="text-text-muted text-sm font-inter">还没有快捷方式</span>
        </div>
      ) : editMode ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={sortedButtons.map((b) => b.id)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-4 gap-[10px] px-6 py-4">
              {gridContent}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <div className="grid grid-cols-4 gap-[10px] px-6 py-4">
          {gridContent}
        </div>
      )}

      {shortcutDialogOpen && (
        <AddEditDialog
          button={editingButton}
          onClose={() => {
            setShortcutDialogOpen(false);
            setDialogOpen(false);
            setEditingButton(null);
          }}
        />
      )}

      {contextMenu && (
        <ButtonContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          button={contextMenu.button}
          onEdit={handleEdit}
          onClose={handleCloseContextMenu}
        />
      )}
    </div>
  );
}

export default ShortcutGrid;
