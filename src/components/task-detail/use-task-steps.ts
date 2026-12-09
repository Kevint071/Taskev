import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import type { TaskStep } from "@/components/group-types";
import { moveItem } from "@/lib/ordering";
import { stepsProgressPatch } from "@/lib/steps";
import { isTempId, type SyncQueue, sendJson, tempId } from "@/lib/sync-queue";
import {
  editCount,
  fetchJson,
  noteEdit,
  pendingCount,
  taskKeys,
} from "@/lib/task-cache";
import type { LocalTask, TaskUpdates } from "./task-types";

/**
 * A task's steps, changed optimistically in the shared cache, so a task
 * already visited shows them at once. Every change re-derives the task's
 * progress locally through `onDerived`; the server does the same on its side,
 * so no task PATCH is sent from here.
 */
export function useTaskSteps(
  task: LocalTask,
  queue: SyncQueue,
  onDerived: (updates: TaskUpdates) => void,
) {
  const client = useQueryClient();
  const key = taskKeys.steps(task.id);
  const read = () => client.getQueryData<TaskStep[]>(key) ?? [];
  // Async callbacks must see the task as it is now, not as it was when queued.
  const taskRef = useRef(task);
  taskRef.current = task;

  // A task still being created has no steps on the server yet.
  const serverId = isTempId(task.id) ? null : task.id;
  const { data: steps = [] } = useQuery({
    queryKey: key,
    enabled: serverId !== null,
    queryFn: async () => {
      const startedAt = editCount();
      const stored = await fetchJson<TaskStep[]>(
        `/api/tasks/${serverId}/steps`,
      );
      const cached = read();
      // Steps already loaded here win over a read that may predate a change.
      if (
        (pendingCount() > 0 || editCount() !== startedAt) &&
        cached.some((s) => !isTempId(s.id))
      ) {
        return cached;
      }
      // Keep steps added here that the server has not confirmed yet.
      return [...stored, ...cached.filter((s) => isTempId(s.id))];
    },
  });

  function show(next: TaskStep[]) {
    noteEdit();
    client.setQueryData(key, next);
  }

  /** Shows `next` and moves the task's progress to match it. */
  function commit(next: TaskStep[]) {
    show(next);
    const patch = stepsProgressPatch(taskRef.current, next);
    if (patch) onDerived(patch);
  }

  /** Runs `request` in the task's queue; on failure reloads the real steps. */
  function sync(request: (taskId: string) => Promise<void>) {
    const taskKey = task.key;
    queue.run(taskKey, async () => {
      const taskId = await queue.idFor(taskKey);
      try {
        await request(taskId);
      } catch (err) {
        const stored = await fetchJson<TaskStep[]>(
          `/api/tasks/${taskId}/steps`,
        ).catch(() => null);
        if (stored) commit(stored);
        throw err;
      }
    });
  }

  function addStep(title: string) {
    const id = tempId();
    commit([
      ...read(),
      {
        id,
        taskId: task.id,
        title,
        done: false,
        createdAt: new Date().toISOString(),
      },
    ]);
    sync(async (taskId) => {
      const created = await sendJson<TaskStep>(
        `/api/tasks/${taskId}/steps`,
        "POST",
        { title },
      );
      show(read().map((s) => (s.id === id ? created : s)));
    });
  }

  function toggleStep(id: string) {
    const step = read().find((s) => s.id === id);
    if (!step) return;
    const done = !step.done;
    commit(read().map((s) => (s.id === id ? { ...s, done } : s)));
    sync(async (taskId) => {
      await sendJson(`/api/tasks/${taskId}/steps/${id}`, "PATCH", { done });
    });
  }

  function renameStep(id: string, title: string) {
    const step = read().find((s) => s.id === id);
    if (!step || step.title === title) return;
    show(read().map((s) => (s.id === id ? { ...s, title } : s)));
    sync(async (taskId) => {
      await sendJson(`/api/tasks/${taskId}/steps/${id}`, "PATCH", { title });
    });
  }

  function moveStep(from: number, to: number) {
    const next = moveItem(read(), from, to);
    if (next === read()) return;
    show(next);
    sync(async (taskId) => {
      // Steps added after this move are still temporary; they come last anyway.
      const stepIds = read()
        .filter((s) => !isTempId(s.id))
        .map((s) => s.id);
      await sendJson(`/api/tasks/${taskId}/steps/reorder`, "POST", { stepIds });
    });
  }

  function deleteStep(id: string) {
    commit(read().filter((s) => s.id !== id));
    sync(async (taskId) => {
      await sendJson(`/api/tasks/${taskId}/steps/${id}`, "DELETE");
    });
  }

  return { steps, addStep, toggleStep, renameStep, moveStep, deleteStep };
}
