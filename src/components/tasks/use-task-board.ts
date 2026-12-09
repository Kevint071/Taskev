import { useEffect, useRef, useState } from "react";
import type { GlobalTask } from "@/components/group-types";
import type { ToastAction, ToastState, ToastTone } from "@/components/ui/toast";
import { handleUnauthenticated } from "@/lib/api-client";
import { ApiError, createSyncQueue, type SyncQueue } from "@/lib/sync-queue";
import type { TaskPatch } from "./use-task-completion";

export type BoardTask = GlobalTask & { key: string };

const withKeys = (tasks: GlobalTask[]): BoardTask[] =>
  tasks.map((task) => ({ ...task, key: task.id }));

/**
 * Every task of the user with optimistic edits, for the screens that span
 * groups ("Hoy" and "Tareas"). `initial` paints at once; the list is then
 * read again, since a screen restored by the back button may be out of date.
 * After a failed save it reloads once the queue drains.
 */
export function useTaskBoard(initial: GlobalTask[] | null) {
  const [tasks, setTasks] = useState<BoardTask[] | null>(() =>
    initial ? withKeys(initial) : null,
  );
  const [toast, setToast] = useState<ToastState>(null);
  // Bumped by each local change, so a slow reload never overwrites one.
  const edits = useRef(0);
  const pendingRef = useRef(0);
  const failedRef = useRef(false);

  function showToast(
    message: string,
    tone: ToastTone = "warning",
    action?: ToastAction,
  ) {
    setToast({ id: Date.now(), message, tone, action });
  }

  async function load() {
    const startedAt = edits.current;
    const res = await fetch("/api/tasks").catch(() => null);
    if (!res || handleUnauthenticated(res) || !res.ok) return;
    const data: GlobalTask[] = await res.json();
    if (edits.current === startedAt && pendingRef.current === 0) {
      setTasks(withKeys(data));
    }
  }

  const [queue] = useState<SyncQueue>(() =>
    createSyncQueue({
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401) {
          window.location.href = "/login";
          return;
        }
        failedRef.current = true;
        showToast(
          error instanceof ApiError
            ? error.message
            : "Sin conexión con el servidor. No se guardó el cambio.",
          "error",
        );
      },
      onPendingChange: (pending) => {
        pendingRef.current = pending;
        if (pending > 0 || !failedRef.current) return;
        failedRef.current = false;
        load();
      },
    }),
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: read once, on mount
  useEffect(() => {
    load();
    // Warn before leaving while changes are still on their way to the server.
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (pendingRef.current > 0) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  function update(change: (current: BoardTask[]) => BoardTask[]) {
    edits.current += 1;
    setTasks((current) => (current ? change(current) : current));
  }

  function apply(key: string, patch: TaskPatch) {
    const { priority, ...rest } = patch;
    update((current) =>
      current.map((task) =>
        task.key === key
          ? {
              ...task,
              ...rest,
              ...(priority === undefined ? {} : { priority: String(priority) }),
            }
          : task,
      ),
    );
  }

  return {
    tasks,
    update,
    apply,
    queue,
    toast,
    showToast,
    dismissToast: () => setToast(null),
  };
}
