import { useEffect, useRef, useState } from "react";
import type { TaskStep } from "@/components/group-types";
import { moveItem } from "@/lib/ordering";
import { stepsProgressPatch } from "@/lib/steps";
import { isTempId, type SyncQueue, sendJson, tempId } from "@/lib/sync-queue";
import type { LocalTask, TaskUpdates } from "./task-types";

async function fetchSteps(taskId: string): Promise<TaskStep[] | null> {
  const res = await fetch(`/api/tasks/${taskId}/steps`).catch(() => null);
  return res?.ok ? res.json() : null;
}

/**
 * A task's steps, changed optimistically. Every change re-derives the task's
 * progress locally through `onDerived`; the server does the same on its side,
 * so no task PATCH is sent from here.
 */
export function useTaskSteps(
  task: LocalTask,
  queue: SyncQueue,
  onDerived: (updates: TaskUpdates) => void,
) {
  const [steps, setSteps] = useState<TaskStep[]>([]);
  const stepsRef = useRef(steps);
  const taskRef = useRef(task);
  taskRef.current = task;

  function show(next: TaskStep[]) {
    stepsRef.current = next;
    setSteps(next);
  }

  /** Shows `next` and moves the task's progress to match it. */
  function commit(next: TaskStep[]) {
    show(next);
    const patch = stepsProgressPatch(taskRef.current, next);
    if (patch) onDerived(patch);
  }

  // A task still being created has no steps on the server yet.
  const serverId = isTempId(task.id) ? null : task.id;
  useEffect(() => {
    if (!serverId) return;
    let cancelled = false;
    fetchSteps(serverId).then((stored) => {
      if (cancelled || !stored) return;
      // Keep steps added here that the server has not confirmed yet.
      const next = [
        ...stored,
        ...stepsRef.current.filter((s) => isTempId(s.id)),
      ];
      stepsRef.current = next;
      setSteps(next);
    });
    return () => {
      cancelled = true;
    };
  }, [serverId]);

  /** Runs `request` in the task's queue; on failure reloads the real steps. */
  function sync(request: (taskId: string) => Promise<void>) {
    const taskKey = task.key;
    queue.run(taskKey, async () => {
      const taskId = await queue.idFor(taskKey);
      try {
        await request(taskId);
      } catch (err) {
        const stored = await fetchSteps(taskId);
        if (stored) commit(stored);
        throw err;
      }
    });
  }

  function addStep(title: string) {
    const id = tempId();
    commit([
      ...stepsRef.current,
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
      show(stepsRef.current.map((s) => (s.id === id ? created : s)));
    });
  }

  function toggleStep(id: string) {
    const step = stepsRef.current.find((s) => s.id === id);
    if (!step) return;
    const done = !step.done;
    commit(stepsRef.current.map((s) => (s.id === id ? { ...s, done } : s)));
    sync(async (taskId) => {
      await sendJson(`/api/tasks/${taskId}/steps/${id}`, "PATCH", { done });
    });
  }

  function renameStep(id: string, title: string) {
    const step = stepsRef.current.find((s) => s.id === id);
    if (!step || step.title === title) return;
    show(stepsRef.current.map((s) => (s.id === id ? { ...s, title } : s)));
    sync(async (taskId) => {
      await sendJson(`/api/tasks/${taskId}/steps/${id}`, "PATCH", { title });
    });
  }

  function moveStep(from: number, to: number) {
    const next = moveItem(stepsRef.current, from, to);
    if (next === stepsRef.current) return;
    show(next);
    sync(async (taskId) => {
      // Steps added after this move are still temporary; they come last anyway.
      const stepIds = stepsRef.current
        .filter((s) => !isTempId(s.id))
        .map((s) => s.id);
      await sendJson(`/api/tasks/${taskId}/steps/reorder`, "POST", { stepIds });
    });
  }

  function deleteStep(id: string) {
    commit(stepsRef.current.filter((s) => s.id !== id));
    sync(async (taskId) => {
      await sendJson(`/api/tasks/${taskId}/steps/${id}`, "DELETE");
    });
  }

  return { steps, addStep, toggleStep, renameStep, moveStep, deleteStep };
}
