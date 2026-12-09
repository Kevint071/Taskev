import { useRef } from "react";
import {
  PASSWORD_VIEW,
  SETTINGS_PATH,
  SETTINGS_VIEW_PARAM,
  type SettingsTab,
  settingsHref,
} from "@/lib/settings-tabs";

/**
 * History handling for the settings screens. `section` is the open section
 * from the URL, or null on the phone index.
 */
export function useSettingsNavigation(section: SettingsTab | null) {
  // The section last pushed from the phone index: going back to the index
  // from it pops that entry instead of stacking a new one.
  const pushedFromIndex = useRef<SettingsTab | null>(null);

  function openSection(tab: SettingsTab) {
    pushedFromIndex.current = tab;
    window.history.pushState(null, "", settingsHref(tab));
    window.scrollTo(0, 0);
  }

  function backToIndex() {
    if (pushedFromIndex.current === section) {
      pushedFromIndex.current = null;
      window.history.back();
      return;
    }
    // Opened straight from a link (the avatar menu): swap the entry so the
    // system back button still leaves settings.
    window.history.replaceState(null, "", SETTINGS_PATH);
    window.scrollTo(0, 0);
  }

  function selectTab(tab: SettingsTab) {
    // Replace rather than push: switching tabs shouldn't fill the back stack.
    window.history.replaceState(null, "", settingsHref(tab));
  }

  const pushedPassword = useRef(false);

  function openPassword() {
    pushedPassword.current = true;
    window.history.pushState(
      null,
      "",
      `${settingsHref("cuenta")}&${SETTINGS_VIEW_PARAM}=${PASSWORD_VIEW}`,
    );
    window.scrollTo(0, 0);
  }

  function closePassword() {
    // A save can finish after the person already left the screen.
    const params = new URLSearchParams(window.location.search);
    if (!params.has(SETTINGS_VIEW_PARAM)) return;
    if (pushedPassword.current) {
      pushedPassword.current = false;
      window.history.back();
      return;
    }
    window.history.replaceState(null, "", settingsHref("cuenta"));
  }

  return {
    openSection,
    backToIndex,
    selectTab,
    openPassword,
    closePassword,
  };
}
