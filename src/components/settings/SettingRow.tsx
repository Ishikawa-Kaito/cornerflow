import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface SettingRowProps {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}

function SettingRow({ icon: Icon, label, children }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between py-3.5 px-4 border-b border-border-default">
      <div className="flex items-center gap-3">
        <Icon size={20} className="text-text-secondary" />
        <span className="text-sm font-medium font-inter text-text-primary">
          {label}
        </span>
      </div>
      <div className="text-text-secondary">{children}</div>
    </div>
  );
}

export default SettingRow;
