import { useEffect, useRef, useCallback } from "react";
import { deleteButton } from "../../lib/tauri";
import type { ShortcutButton } from "../../types";

interface ButtonContextMenuProps {
  x: number;
  y: number;
  button: ShortcutButton;
  onEdit: (button: ShortcutButton) => void;
  onClose: () => void;
}

function ButtonContextMenu({
  x,
  y,
  button,
  onEdit,
  onClose,
}: ButtonContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  const handleClickOutside = useCallback(
    (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [handleClickOutside]);

  const handleEdit = () => {
    onEdit(button);
  };

  const handleDelete = async () => {
    await deleteButton(button.id);
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className="fixed bg-bg-card border border-border-default rounded-lg py-1 min-w-[120px] z-50"
      style={{ left: x, top: y }}
    >
      <button
        onClick={handleEdit}
        className="w-full px-3 py-2 text-sm text-text-primary hover:bg-bg-hover cursor-pointer text-left font-inter"
      >
        编辑
      </button>
      <button
        onClick={handleDelete}
        className="w-full px-3 py-2 text-sm text-accent-red hover:bg-bg-hover cursor-pointer text-left font-inter"
      >
        删除
      </button>
    </div>
  );
}

export default ButtonContextMenu;
