"use client";

import { type KeyboardEvent, useEffect, useState } from "react";
import {
  clampSideNavWidth,
  SIDE_NAV_DEFAULT,
  SIDE_NAV_MAX,
  SIDE_NAV_MIN,
  SIDE_NAV_STORAGE_KEY,
} from "@/lib/side-nav-width";

const KEY_STEP = 16;

/** Drag handle on the sidebar's right edge; double click restores the default. */
export function SideNavResizer() {
  const [width, setWidth] = useState(SIDE_NAV_DEFAULT);

  // The head script may already have applied a stored width.
  useEffect(() => {
    const stored =
      document.documentElement.style.getPropertyValue("--side-nav-w");
    if (stored) setWidth(clampSideNavWidth(Number.parseFloat(stored)));
  }, []);

  function resize(value: number) {
    const next = clampSideNavWidth(value);
    setWidth(next);
    document.documentElement.style.setProperty("--side-nav-w", `${next}px`);
    try {
      localStorage.setItem(SIDE_NAV_STORAGE_KEY, String(next));
    } catch {
      // Storage can be blocked (private mode); the width lasts for this visit.
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    const next = {
      ArrowLeft: width - KEY_STEP,
      ArrowRight: width + KEY_STEP,
      Home: SIDE_NAV_MIN,
      End: SIDE_NAV_MAX,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    resize(next);
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: an <hr> cannot be a focusable window splitter
    <div
      role="separator"
      aria-label="Ancho del panel lateral"
      aria-orientation="vertical"
      aria-valuenow={width}
      aria-valuemin={SIDE_NAV_MIN}
      aria-valuemax={SIDE_NAV_MAX}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onDoubleClick={() => resize(SIDE_NAV_DEFAULT)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault(); // no text selection while dragging
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        // The sidebar starts at the window's left edge, so x is its width.
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          resize(event.clientX);
        }
      }}
      className="absolute inset-y-0 -right-1.5 w-3 cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-[5px] after:w-0.5 after:bg-accent after:opacity-0 after:transition-opacity hover:after:opacity-100 focus-visible:after:opacity-100 focus-visible:shadow-none focus-visible:outline-none active:after:opacity-100"
    />
  );
}
