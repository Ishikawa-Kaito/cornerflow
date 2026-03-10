import { useEffect, useRef, useCallback } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { hidePanelWindow } from "../lib/tauri";
import { useConfigStore } from "../stores/configStore";
import PanelHeader from "../components/panel/PanelHeader";
import ShortcutGrid from "../components/panel/ShortcutGrid";
import WidgetSection from "../components/panel/WidgetSection";

function PanelPage() {
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDragging = useRef(false);
  const dialogOpenRef = useRef(false);
  const graceRef = useRef(false);
  const triggerCorner = useConfigStore((s) => s.settings.trigger_corner);
  const editMode = useConfigStore((s) => s.editMode);
  const dialogOpen = useConfigStore((s) => s.dialogOpen);
  const panelVisible = useConfigStore((s) => s.panelVisible);
  const fetchInitialStates = useConfigStore((s) => s.fetchInitialStates);
  dialogOpenRef.current = dialogOpen;
  const prevEditMode = useRef(editMode);

  // Grace period after exiting edit mode: panel shrinks and cursor may land outside,
  // suppress auto-close for 500ms so the user can reposition.
  useEffect(() => {
    if (prevEditMode.current && !editMode) {
      graceRef.current = true;
      const timer = setTimeout(() => { graceRef.current = false; }, 500);
      prevEditMode.current = editMode;
      return () => clearTimeout(timer);
    }
    prevEditMode.current = editMode;
  }, [editMode]);

  const isBottom = triggerCorner === "bottom-left" || triggerCorner === "bottom-right";
  const isRight = triggerCorner === "top-right" || triggerCorner === "bottom-right";

  useEffect(() => {
    if (!panelVisible) return;
    fetchInitialStates();
  }, [panelVisible, fetchInitialStates]);

  const clearLeaveTimer = useCallback(() => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  const clearBlurTimer = useCallback(() => {
    if (blurTimerRef.current) {
      clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (isDragging.current || dialogOpen || graceRef.current) return;
    clearLeaveTimer();
    leaveTimerRef.current = setTimeout(() => {
      hidePanelWindow();
    }, 200);
  }, [clearLeaveTimer, dialogOpen]);

  const handleMouseEnter = useCallback(() => {
    clearLeaveTimer();
  }, [clearLeaveTimer]);

  const handleDragStart = useCallback(() => {
    isDragging.current = true;
    clearLeaveTimer();
  }, [clearLeaveTimer]);

  useEffect(() => {
    const handleMouseUp = () => {
      isDragging.current = false;
    };
    window.addEventListener("mouseup", handleMouseUp);

    const currentWindow = getCurrentWindow();
    const unlistenPromise = currentWindow.onFocusChanged(({ payload: focused }) => {
      if (focused) {
        clearBlurTimer();
      } else if (!isDragging.current && !dialogOpenRef.current && !graceRef.current) {
        clearBlurTimer();
        blurTimerRef.current = setTimeout(() => {
          hidePanelWindow();
        }, 300);
      }
    });

    return () => {
      window.removeEventListener("mouseup", handleMouseUp);
      unlistenPromise.then((unlisten) => unlisten());
      clearLeaveTimer();
      clearBlurTimer();
    };
  }, [clearLeaveTimer, clearBlurTimer]);

  return (
    <div
      className={`w-full h-screen flex flex-col ${isBottom ? "justify-end" : "justify-start"} ${isRight ? "items-end" : "items-start"}`}
    >
      <div
        className="w-[420px] min-h-[200px] max-h-[700px] bg-bg-deep rounded-2xl border border-border-default overflow-hidden flex flex-col"
        onMouseLeave={handleMouseLeave}
        onMouseEnter={handleMouseEnter}
      >
        <PanelHeader onDragStart={handleDragStart} />
        <ShortcutGrid />
        <WidgetSection />
      </div>
    </div>
  );
}

export default PanelPage;
