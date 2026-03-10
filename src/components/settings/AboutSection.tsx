import { Info } from "lucide-react";
import { useConfigStore } from "../../stores/configStore";
import SectionHeader from "../ui/SectionHeader";
import SettingRow from "../ui/SettingRow";

function AboutSection() {
  const version = useConfigStore((s) => s.settings.version);

  return (
    <div className="bg-bg-card rounded-xl border border-border-default overflow-hidden">
      <div className="px-4 pt-4 pb-2">
        <SectionHeader label="关于" />
      </div>

      <SettingRow icon={Info} label="版本">
        <span className="text-sm font-inter text-text-secondary">
          {version}
        </span>
      </SettingRow>
    </div>
  );
}

export default AboutSection;
