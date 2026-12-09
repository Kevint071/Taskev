import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { GlobalTask } from "@/components/group-types";
import { useTaskSession } from "@/components/task-cache-provider";
import {
  applyPatch,
  editCount,
  fetchJson,
  guardRevalidation,
  taskKeys,
} from "@/lib/task-cache";
import type { TaskPatch } from "./use-task-completion";

export type BoardTask = GlobalTask & { key: string };

// A task created here keeps its temporary `key` after the server gives it an id.
const withKeys = (tasks: (GlobalTask & { key?: string })[]): BoardTask[] =>
  tasks.map((task) => ({ ...task, key: task.key ?? task.id }));

/**
 * Every task of the user with optimistic edits, for the screens that span
 * groups ("Hoy" and "Tareas"). It reads the shared `["tasks"]` cache: what is
 * there paints at once and is revalidated in the background, never over a
 * change that is still being saved.
 */
export function useTaskBoard() {
  const client = useQueryClient();
  const { queue, showToast } = useTaskSession();

  const { data } = useQuery({
    queryKey: taskKeys.tasks,
    queryFn: async () => {
      const startedAt = editCount();
      const received = await fetchJson<GlobalTask[]>("/api/tasks");
      return guardRevalidation(
        received,
        client.getQueryData<GlobalTask[]>(taskKeys.tasks),
        startedAt,
      );
    },
    select: withKeys,
  });

  return {
    tasks: data ?? null,
    apply: (key: string, patch: TaskPatch) => applyPatch(client, key, patch),
    queue,
    showToast,
  };
}
