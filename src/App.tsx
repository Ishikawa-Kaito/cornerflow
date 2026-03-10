import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import PanelPage from "./pages/PanelPage";
import SettingsPage from "./pages/SettingsPage";

function App() {
  const [windowLabel, setWindowLabel] = useState<string>("");

  useEffect(() => {
    setWindowLabel(getCurrentWindow().label);
  }, []);

  if (!windowLabel) return null;

  return windowLabel === "settings" ? <SettingsPage /> : <PanelPage />;
}

export default App;
