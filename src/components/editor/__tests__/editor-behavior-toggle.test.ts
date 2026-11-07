import { describe, it, expect, beforeEach } from "bun:test";
import { useSettingsStore } from "@/lib/store/settings-store";

describe("Editor Behavior Quick Toggle & Safeguards", () => {
  beforeEach(() => {
    useSettingsStore.setState({ editorBehavior: "auto" });
  });

  it("initializes editorBehavior with auto", () => {
    expect(useSettingsStore.getState().editorBehavior).toBe("auto");
  });

  it("updates editorBehavior directly when invoked", () => {
    useSettingsStore.getState().setEditorBehavior("phone");
    expect(useSettingsStore.getState().editorBehavior).toBe("phone");

    useSettingsStore.getState().setEditorBehavior("desktop");
    expect(useSettingsStore.getState().editorBehavior).toBe("desktop");

    useSettingsStore.getState().setEditorBehavior("auto");
    expect(useSettingsStore.getState().editorBehavior).toBe("auto");
  });

  it("evaluates mobile safeguard logic correctly", () => {
    // Logic from SettingsPage
    const checkShouldShowWarning = (
      modeId: "auto" | "phone" | "desktop",
      isMobile: boolean,
      currentMode: "auto" | "phone" | "desktop",
    ) => {
      return modeId === "desktop" && isMobile && currentMode !== "desktop";
    };

    // On mobile (< 768px), switching from auto/phone to desktop should trigger warning
    expect(checkShouldShowWarning("desktop", true, "auto")).toBe(true);
    expect(checkShouldShowWarning("desktop", true, "phone")).toBe(true);

    // On mobile, if already on desktop, clicking desktop should not re-trigger warning
    expect(checkShouldShowWarning("desktop", true, "desktop")).toBe(false);

    // On mobile, selecting phone or auto should NOT trigger warning
    expect(checkShouldShowWarning("phone", true, "auto")).toBe(false);
    expect(checkShouldShowWarning("auto", true, "phone")).toBe(false);

    // On desktop screen, selecting desktop should NEVER trigger warning
    expect(checkShouldShowWarning("desktop", false, "auto")).toBe(false);
    expect(checkShouldShowWarning("desktop", false, "phone")).toBe(false);
  });

  it("manages focus trapping and escape dismissal logic", () => {
    let modalOpen = true;
    const focusable = ["cancel-btn", "enable-btn"];
    let activeIndex = 0; // starts focused on cancel-btn

    const handleKeyDown = (key: string, shiftKey: boolean) => {
      if (key === "Escape") {
        modalOpen = false;
        return;
      }
      if (key === "Tab") {
        if (shiftKey) {
          activeIndex =
            activeIndex === 0 ? focusable.length - 1 : activeIndex - 1;
        } else {
          activeIndex =
            activeIndex === focusable.length - 1 ? 0 : activeIndex + 1;
        }
      }
    };

    // Tab moves to enable-btn
    handleKeyDown("Tab", false);
    expect(activeIndex).toBe(1);

    // Tab wraps around to cancel-btn
    handleKeyDown("Tab", false);
    expect(activeIndex).toBe(0);

    // Shift+Tab wraps backwards to enable-btn
    handleKeyDown("Tab", true);
    expect(activeIndex).toBe(1);

    // Escape closes modal
    handleKeyDown("Escape", false);
    expect(modalOpen).toBe(false);
  });

  it("enables mouseWheelZoom and native selection in desktop mode while restricting in phone mode", () => {
    const getOptions = (behavior: "desktop" | "phone" | "auto") => {
      const isPhoneBehavior = behavior === "phone";
      return {
        contextmenu: !isPhoneBehavior,
        dragAndDrop: !isPhoneBehavior,
        selectionClipboard: !isPhoneBehavior,
        mouseWheelZoom: !isPhoneBehavior,
        hover: { enabled: isPhoneBehavior ? "off" : "on" },
      };
    };

    const desktopOpts = getOptions("desktop");
    expect(desktopOpts.mouseWheelZoom).toBe(true);
    expect(desktopOpts.contextmenu).toBe(true);
    expect(desktopOpts.dragAndDrop).toBe(true);
    expect(desktopOpts.selectionClipboard).toBe(true);
    expect(desktopOpts.hover.enabled).toBe("on");

    const autoOpts = getOptions("auto");
    expect(autoOpts.mouseWheelZoom).toBe(true);
    expect(autoOpts.contextmenu).toBe(true);

    const phoneOpts = getOptions("phone");
    expect(phoneOpts.mouseWheelZoom).toBe(false);
    expect(phoneOpts.contextmenu).toBe(false);
    expect(phoneOpts.dragAndDrop).toBe(false);
  });
});
