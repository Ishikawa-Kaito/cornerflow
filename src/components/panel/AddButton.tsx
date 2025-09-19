import { Plus } from "lucide-react";

interface AddButtonProps {
  onClick: () => void;
}

function AddButton({ onClick }: AddButtonProps) {
  return (
    <button
      onClick={onClick}
      className="aspect-square bg-bg-card border border-dashed border-border-default rounded-xl flex flex-col items-center justify-center gap-2 p-3 cursor-pointer hover:bg-bg-elevated hover:border-border-strong transition-colors"
    >
      <Plus size={24} className="text-text-muted" />
      <span className="text-[10px] font-medium font-inter text-text-muted">
        添加
      </span>
    </button>
  );
}

export default AddButton;
