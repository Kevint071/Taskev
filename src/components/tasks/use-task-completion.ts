import { useRef, useState } from "react";
import type { Task } from "@/components/group-types";
import type { TaskUpdates } from "@/components/task-detail/task-types";
import type { ToastAction, ToastTone } from "@/components/ui/toast";
import { todayUtcMidnight } from "@/lib/calendar";
import { completionPatch, reopenPatch, snapshotForUndo } from "@/lib/progress";
import { type SyncQueue, sendJson } from "@/lib/sync-queue";

/** The check draws and the row folds away (see `animate-row-leave`). */
const LEAVE_MS = 670;

/** `key` stays stable while a new task still waits for its server id. */
export type SyncedTask = Task & { key?: string };

/** What a screen can change on a task; the group fields move it. */
export type TaskPatch = TaskUpdates & {
  groupId?: string;
  groupName?: string;
  inbox?: boolean;
};

/**
 * Optimistic writes to a task: the screen changes at once, the PATCH goes
 * through the task's queue and a rejected one puts the old values back.
 * `complete` also offers "Deshacer". With `animate`, a completed row stays on
 * screen, listed in `leaving`, long enough to be seen leaving.
 */
export function useTaskCompletion(
  queue: SyncQueue,
  apply: (key: string, patch: TaskPatch) => void,
  showToast: (message: string, tone?: ToastTone, action?: ToastAction) => void,
  { animate = true }: { animate?: boolean } = {},
) {
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef(new Map<string, number>());

  function send(key: string, patch: TaskPatch, revert: TaskPatch) {
    queue.run(key, async () => {
      try {
        const id = await queue.idFor(key);
        await sendJson(`/api/tasks/${id}`, "PATCH", patch);
      } catch (error) {
        settle(key);
        apply(key, revert);
        throw error;
      }
    });
  }

  /** Ends a pending leave animation without applying it. */
  function settle(key: string) {
    window.clearTimeout(timers.current.get(key));
    timers.current.delete(key);
    setLeaving((current) => {
      const next = new Set(current);
      next.delete(key);
      return next;
    });
  }

  /** `view` holds what the screen shows but the API does not take. */
  function change(task: SyncedTask, patch: TaskPatch, view?: TaskPatch) {
    const key = task.key ?? task.id;
    const shown = { ...patch, ...view };
    const before = Object.fromEntries(
      Object.keys(shown).map((field) => [
        field,
        task[field as keyof SyncedTask],
      ]),
    ) as TaskPatch;
    apply(key, shown);
    send(key, patch, before);
  }

  function complete(task: SyncedTask) {
    const key = task.key ?? task.id;
    if (timers.current.has(key)) return;
    const patch = completionPatch(todayUtcMidnight());
    const snapshot = snapshotForUndo(task);

    const still =
      !animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      apply(key, patch);
    } else {
      setLeaving((current) => new Set(current).add(key));
      timers.current.set(
        key,
        window.setTimeout(() => {
          settle(key);
          apply(key, patch);
        }, LEAVE_MS),
      );
    }
    // Saved right away: leaving the page mid-animation must not lose it.
    send(key, patch, snapshot);

    showToast("Completada", "success", {
      label: "Deshacer",
      onAction: () => {
        settle(key);
        apply(key, snapshot);
        send(key, snapshot, patch);
      },
    });
  }

  /** The row's checkbox: completes an open task, starts a done one over. */
  function toggle(task: SyncedTask) {
    if (task.status === "completada") change(task, reopenPatch());
    else complete(task);
  }

  return { toggle, complete, change, leaving };
}
