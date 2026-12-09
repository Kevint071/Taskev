"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notFound, useRouter } from "next/navigation";
import { useState } from "react";
import type { Task } from "@/components/group-types";
import { useTaskSession } from "@/components/task-cache-provider";
import { TaskDetailSkeleton } from "@/components/task-detail/task-detail-skeleton";
import { TaskDetailView } from "@/components/task-detail/task-detail-view";
import type { TaskUpdates } from "@/components/task-detail/task-types";
import { useTaskCompletion } from "@/components/tasks/use-task-completion";
import { resolveBack } from "@/lib/back-navigation";
import { ApiError, sendJson } from "@/lib/sync-queue";
import {
  applyPatch,
  editCount,
  fetchJson,
  findCachedTask,
  guardRevalidation,
  removeTask,
  taskKeys,
} from "@/lib/task-cache";
import { unpinOnCompletion } from "@/lib/task-input";

/** `GET /api/tasks/[id]`: the task plus what its back arrow needs. */
type DetailTask = Task & { key?: string; groupName: string; inbox: boolean };

/** Editing shell for a single task, reading and writing the shared cache. */
export function TaskDetailPageClient({
  groupId,
  taskId,
  from,
}: {
  groupId: string;
  taskId: string;
  from: string | string[] | undefined;
}) {
  const router = useRouter();
  const client = useQueryClient();
  const { queue, showToast } = useTaskSession();
  const [deleting, setDeleting] = useState(false);

  const { data: task, error } = useQuery({
    queryKey: taskKeys.task(taskId),
    queryFn: async () => {
      const startedAt = editCount();
      const received = await fetchJson<DetailTask>(`/api/tasks/${taskId}`);
      return guardRevalidation(
        received,
        client.getQueryData<DetailTask>(taskKeys.task(taskId)),
        startedAt,
      );
    },
    // What a list already knows paints at once; the read then confirms it.
    initialData: () => findCachedTask(client, taskId) as DetailTask | undefined,
    initialDataUpdatedAt: 0,
  });

  const key = task?.key ?? taskId;

  const { complete } = useTaskCompletion(
    queue,
    (_, patch) => applyLocal(patch),
    showToast,
    { animate: false },
  );

  const applyLocal = (updates: TaskUpdates) => applyPatch(client, key, updates);

  function updateTask(updates: TaskUpdates) {
    const next = unpinOnCompletion(updates);
    applyLocal(next);
    queue.run(key, async () => {
      await sendJson(`/api/tasks/${await queue.idFor(key)}`, "PATCH", next);
    });
  }

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      await sendJson(`/api/tasks/${taskId}`, "DELETE");
      removeTask(client, key);
      router.push(back.href);
    } catch (err) {
      setDeleting(false);
      showToast(
        err instanceof ApiError ? err.message : "No se pudo eliminar la tarea.",
        "error",
      );
    }
  }

  if (!deleting && error instanceof ApiError && error.status === 404) {
    notFound();
  }
  if (!task) return <TaskDetailSkeleton />;
  // A task opened under another group's URL does not exist there.
  if (task.groupId !== groupId) notFound();

  const back = resolveBack(from, {
    id: task.groupId,
    name: task.groupName,
    isInbox: task.inbox,
  });

  return (
    <TaskDetailView
      task={{ ...task, key }}
      queue={queue}
      back={back}
      onUpdate={updateTask}
      onDerived={applyLocal}
      onComplete={complete}
      onBlocked={showToast}
      onDelete={handleDelete}
    />
  );
}
