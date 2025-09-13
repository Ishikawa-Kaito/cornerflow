import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import Panel from "./components/panel/Panel";
import SettingsScreen from "./components/settings/SettingsScreen";

function App() {
  const [windowLabel, setWindowLabel] = useState<string>("");

  useEffect(() => {
    setWindowLabel(getCurrentWindow().label);
  }, []);

  if (!windowLabel) return null;

  return windowLabel === "settings" ? <SettingsScreen /> : <Panel />;
}

export default App;
