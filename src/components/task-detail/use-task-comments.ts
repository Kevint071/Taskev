import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { TaskComment } from "@/components/group-types";
import { isTempId, type SyncQueue, sendJson, tempId } from "@/lib/sync-queue";
import {
  editCount,
  fetchJson,
  noteEdit,
  pendingCount,
  taskKeys,
} from "@/lib/task-cache";
import type { LocalTask } from "./task-types";

/**
 * A task's log entries, kept in the shared cache so a task already visited
 * shows its log at once; new entries are added optimistically.
 */
export function useTaskComments(task: LocalTask, queue: SyncQueue) {
  const client = useQueryClient();
  const key = taskKeys.comments(task.id);
  const read = () => client.getQueryData<TaskComment[]>(key) ?? [];

  // A task still being created has no comments on the server yet.
  const serverId = isTempId(task.id) ? null : task.id;
  const { data: comments = [], isLoading } = useQuery({
    queryKey: key,
    enabled: serverId !== null,
    queryFn: async () => {
      const startedAt = editCount();
      const stored = await fetchJson<TaskComment[]>(
        `/api/tasks/${serverId}/comments`,
      );
      const cached = read();
      // Entries already loaded here win over a read that may predate a change.
      if (
        (pendingCount() > 0 || editCount() !== startedAt) &&
        cached.some((c) => !isTempId(c.id))
      ) {
        return cached;
      }
      // Keep entries written here that the server has not confirmed yet.
      return [...stored, ...cached.filter((c) => isTempId(c.id))];
    },
  });

  function show(next: TaskComment[]) {
    noteEdit();
    client.setQueryData(key, next);
  }

  function addComment(body: string) {
    const commentId = tempId();
    show([
      ...read(),
      {
        id: commentId,
        taskId: task.id,
        body,
        createdAt: new Date().toISOString(),
      },
    ]);

    const taskKey = task.key;
    queue.run(taskKey, async () => {
      try {
        const taskId = await queue.idFor(taskKey);
        const created = await sendJson<TaskComment>(
          `/api/tasks/${taskId}/comments`,
          "POST",
          { body },
        );
        show(read().map((c) => (c.id === commentId ? created : c)));
      } catch (err) {
        show(read().filter((c) => c.id !== commentId));
        throw err;
      }
    });
  }

  return { comments, addComment, loading: isLoading };
}
