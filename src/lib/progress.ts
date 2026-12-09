import type { TaskStatus } from "./constraints";

export const PROGRESS_MIN = 0;
export const PROGRESS_MAX = 100;
export const PROGRESS_STEP = 10;

export function clampProgress(value: number): number {
  return Math.min(PROGRESS_MAX, Math.max(PROGRESS_MIN, Math.round(value)));
}

/** Adds `direction * PROGRESS_STEP`, staying within 0–100. */
export function stepProgress(current: number, direction: 1 | -1): number {
  return clampProgress(current + direction * PROGRESS_STEP);
}

/**
 * The progress for a pointer at `ratio` (0–1) along a track split into one
 * segment per step: the segment under it fills, so 0 sits left of the track.
 */
export function progressAtRatio(ratio: number): number {
  const segments = PROGRESS_MAX / PROGRESS_STEP;
  return clampProgress(Math.ceil(ratio * segments) * PROGRESS_STEP);
}

/**
 * Parses what the user typed. Returns the rounded, clamped value, or null when
 * the input is empty or not numeric (the caller should restore the last value).
 */
export function parseProgressInput(raw: string): number | null {
  const trimmed = raw.trim().replace(",", ".");
  if (trimmed === "") return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return null;
  return clampProgress(value);
}

/**
 * Completing is one gesture: the progress fills, `today` (a UTC-midnight day)
 * becomes the completion date and the task leaves the day's picks.
 */
export function completionPatch(today: Date) {
  return {
    status: "completada" as const,
    progressPct: PROGRESS_MAX,
    completedAt: today.toISOString(),
    pinnedToday: false,
  };
}

/** The fields a completion overwrites, to put them back on "Deshacer". */
export function snapshotForUndo<
  T extends {
    status: TaskStatus;
    progressPct: number;
    completedAt: string | null;
    pinnedToday: boolean;
  },
>({ status, progressPct, completedAt, pinnedToday }: T) {
  return { status, progressPct, completedAt, pinnedToday };
}

/** Unchecking a completed task starts it over. */
export function reopenPatch() {
  return {
    status: "disponible" as const,
    progressPct: PROGRESS_MIN,
    completedAt: null,
  };
}

/**
 * A task can only return to "disponible" once it has no leftover progress and
 * no leftover completion date — both must be cleared (typically by passing
 * through another status first) before it counts as untouched again.
 */
export function blockedFromDisponible(
  progressPct: number,
  completedAt: unknown,
): "progress" | "completedAt" | null {
  if (progressPct !== PROGRESS_MIN) return "progress";
  if (completedAt) return "completedAt";
  return null;
}

export const DISPONIBLE_PROGRESS_BLOCKED_MESSAGE =
  "Una tarea disponible no puede tener avance. Cambia antes su estado.";

/** Why progress can't be edited for a task in `status`, or null when it can. */
export function progressEditBlock(status: TaskStatus): string | null {
  return status === "disponible" ? DISPONIBLE_PROGRESS_BLOCKED_MESSAGE : null;
}

export type StatusTransition =
  | { kind: "none" }
  | { kind: "apply" }
  | { kind: "confirmReset" }
  | { kind: "complete" }
  | { kind: "blocked"; message: string };

/**
 * What picking `next` should do for a task in its current state: nothing,
 * apply it right away, complete it, confirm resetting progress back to
 * "disponible", or refuse with a message.
 */
export function statusTransition(
  next: TaskStatus,
  task: { status: TaskStatus; progressPct: number; completedAt: unknown },
): StatusTransition {
  if (next === task.status) return { kind: "none" };
  if (next === "completada") return { kind: "complete" };
  if (
    next === "disponible" &&
    blockedFromDisponible(task.progressPct, task.completedAt)
  ) {
    return { kind: "confirmReset" };
  }
  return { kind: "apply" };
}
