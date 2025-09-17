import { Pencil, Settings, X } from "lucide-react";
import { useConfigStore } from "../../stores/configStore";
import { showSettingsWindow, hidePanelWindow } from "../../lib/tauri";
import logoSvg from "../../assets/logo.svg";

interface PanelHeaderProps {
  onDragStart?: () => void;
}

function PanelHeader({ onDragStart }: PanelHeaderProps) {
  const editMode = useConfigStore((s) => s.editMode);
  const setEditMode = useConfigStore((s) => s.setEditMode);

  return (
    <div
      data-tauri-drag-region
      onMouseDown={onDragStart}
      className="bg-gradient-to-b from-bg-card to-bg-deep px-6 py-4 flex items-center justify-between"
    >
      <div className="flex items-center gap-3">
        <img src={logoSvg} alt="CornerFlow" className="w-8 h-8 rounded-lg" />
        <span className="font-sora text-lg font-bold tracking-tight text-text-primary">
          CornerFlow
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setEditMode(!editMode)}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
            editMode
              ? "bg-accent-red/20 text-accent-red"
              : "bg-bg-elevated text-text-secondary hover:bg-bg-hover"
          }`}
        >
          <Pencil size={16} />
        </button>
        <button
          onClick={() => showSettingsWindow()}
          className="w-8 h-8 bg-bg-elevated rounded-lg flex items-center justify-center text-text-secondary hover:bg-bg-hover transition-colors"
        >
          <Settings size={16} />
        </button>
        <button
          onClick={() => hidePanelWindow()}
          className="w-8 h-8 bg-bg-elevated rounded-lg flex items-center justify-center text-text-secondary hover:bg-bg-hover transition-colors"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

export default PanelHeader;
