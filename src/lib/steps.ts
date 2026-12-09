import type { TaskStatus } from "./constraints";
import { PROGRESS_MAX } from "./progress";

export type StepsPatch = {
  progressPct?: number;
  status?: TaskStatus;
  completedAt?: null;
};

/**
 * What a task must change so its progress matches its steps, or null when it
 * already does or has no steps (then progress stays manual). Progress moves the
 * status along: a "disponible" task with progress starts, and a "completada"
 * one below 100 % is reopened.
 */
export function stepsProgressPatch(
  task: { status: TaskStatus; progressPct: number },
  steps: { done: boolean }[],
): StepsPatch | null {
  if (steps.length === 0) return null;
  const done = steps.filter((s) => s.done).length;
  const progressPct = Math.round((done / steps.length) * PROGRESS_MAX);

  const patch: StepsPatch = {};
  if (progressPct !== task.progressPct) patch.progressPct = progressPct;
  if (task.status === "disponible" && progressPct > 0) {
    patch.status = "en_curso";
  }
  if (task.status === "completada" && progressPct < PROGRESS_MAX) {
    patch.status = "en_curso";
    patch.completedAt = null;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}
