import { useConfigStore } from "../../stores/configStore";
import SettingsHeader from "./SettingsHeader";
import CornerSelector from "./CornerSelector";
import GeneralSection from "./GeneralSection";
import PluginSection from "./PluginSection";
import AboutSection from "./AboutSection";

function SettingsScreen() {
  const loading = useConfigStore((s) => s.loading);

  if (loading) {
    return (
      <div className="w-[420px] h-[740px] bg-bg-deep rounded-2xl border border-border-default flex items-center justify-center">
        <span className="text-text-muted text-sm font-inter">加载中...</span>
      </div>
    );
  }

  return (
    <div className="w-[420px] h-[740px] bg-bg-deep rounded-2xl border border-border-default overflow-hidden flex flex-col">
      <SettingsHeader />
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
        <CornerSelector />
        <GeneralSection />
        <PluginSection />
        <AboutSection />
      </div>
    </div>
  );
}

export default SettingsScreen;
