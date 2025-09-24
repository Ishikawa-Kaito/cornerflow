import { ArrowLeft } from "lucide-react";
import { closeSettingsWindow } from "../../lib/tauri";

function SettingsHeader() {
  return (
    <div data-tauri-drag-region className="bg-gradient-to-b from-bg-card to-bg-deep px-6 py-4 flex items-center gap-3">
      <button
        onClick={() => closeSettingsWindow()}
        className="w-8 h-8 bg-bg-elevated rounded-lg flex items-center justify-center text-text-secondary hover:bg-bg-hover transition-colors"
      >
        <ArrowLeft size={16} />
      </button>
      <span className="font-sora text-lg font-bold text-text-primary">
        设置
      </span>
    </div>
  );
}

export default SettingsHeader;
