export const SIDE_NAV_STORAGE_KEY = "taskev-side-nav-width";

export const SIDE_NAV_MIN = 220;
export const SIDE_NAV_DEFAULT = 272;
export const SIDE_NAV_MAX = 400;

export function clampSideNavWidth(width: number): number {
  if (!Number.isFinite(width)) return SIDE_NAV_DEFAULT;
  return Math.round(Math.min(SIDE_NAV_MAX, Math.max(SIDE_NAV_MIN, width)));
}

/** Runs in <head> so a stored width applies before first paint. */
export const SIDE_NAV_INIT_SCRIPT = `(function(){try{var w=Number(localStorage.getItem("${SIDE_NAV_STORAGE_KEY}"));if(w>=${SIDE_NAV_MIN}&&w<=${SIDE_NAV_MAX})document.documentElement.style.setProperty("--side-nav-w",w+"px")}catch(e){}})()`;
