import { type RefObject, useLayoutEffect, useState } from "react";
import { type MenuPlacement, menuPlacement } from "@/lib/menu-placement";

// Matches the menu's `mt-1.5` / `mb-1.5` offset from its trigger.
const MENU_GAP_PX = 6;

/**
 * Which side of its anchor an open menu takes, measured before paint so one
 * near the phone tab bar opens upward instead of covering it.
 */
export function useMenuPlacement(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  menuRef: RefObject<HTMLElement | null>,
): MenuPlacement {
  const [placement, setPlacement] = useState<MenuPlacement>("bottom");

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const menu = menuRef.current;
    if (!open || !anchor || !menu) return;
    const rect = anchor.getBoundingClientRect();
    const bar = document
      .querySelector("[data-bottom-bar]")
      ?.getBoundingClientRect();
    const bottomLimit = bar && bar.height > 0 ? bar.top : window.innerHeight;
    setPlacement(
      menuPlacement({
        spaceAbove: rect.top - MENU_GAP_PX,
        spaceBelow: bottomLimit - rect.bottom - MENU_GAP_PX,
        menuHeight: menu.offsetHeight,
      }),
    );
  }, [open, anchorRef, menuRef]);

  return placement;
}
