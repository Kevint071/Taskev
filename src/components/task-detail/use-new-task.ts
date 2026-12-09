import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Task } from "@/components/group-types";
import type { ToastState, ToastTone } from "@/components/ui/toast";
import { MAX_TASK_TITLE_LENGTH } from "@/lib/constraints";
import { groupTaskViewHref, groupTaskViewOf } from "@/lib/group-task-views";
import { PROGRESS_MAX } from "@/lib/progress";
import { ApiError, sendJson } from "@/lib/sync-queue";
import { unpinOnCompletion } from "@/lib/task-input";
import { useLeaveGuard } from "./use-leave-guard";

export type Draft = {
  title: string;
  description: string;
  status: Task["status"];
  progressPct: number;
  priority: number;
  dueDate: string | null;
  completedAt: string | null;
  pinnedToday: boolean;
};

const EMPTY_DRAFT: Draft = {
  title: "",
  description: "",
  status: "disponible",
  progressPct: 0,
  priority: 0,
  dueDate: null,
  completedAt: null,
  pinnedToday: false,
};

/** Whether the draft holds anything worth asking about before dropping it. */
function hasChanges(draft: Draft): boolean {
  return (Object.keys(EMPTY_DRAFT) as (keyof Draft)[]).some((key) => {
    const value = draft[key];
    return (
      (typeof value === "string" ? value.trim() : value) !== EMPTY_DRAFT[key]
    );
  });
}

/** The local form state of a task that does not exist yet, and its creation. */
export function useNewTask(groupId: string, isInbox: boolean) {
  // Quick capture's "Más detalles" hands over what was already typed.
  const title = useSearchParams().get("title") ?? "";
  const [draft, setDraft] = useState<Draft>(() => ({
    ...EMPTY_DRAFT,
    title: title.slice(0, MAX_TASK_TITLE_LENGTH),
  }));
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const canSave = draft.title.trim() !== "" && !saving;
  const guard = useLeaveGuard(hasChanges(draft));

  function showToast(message: string, tone: ToastTone = "warning") {
    setToast({ id: Date.now(), message, tone });
  }

  function update(changes: Partial<Draft>) {
    setDraft((prev) => ({ ...prev, ...unpinOnCompletion(changes) }));
  }

  /**
   * Keeps the draft creatable: "completada" can't stay below 100 %. (Progress
   * can't be edited while "disponible"; the chip refuses before the sheet opens.)
   */
  function changeProgress(progressPct: number) {
    setDraft((prev) => {
      if (prev.status === "completada" && progressPct < PROGRESS_MAX) {
        return { ...prev, progressPct, status: "en_curso", completedAt: null };
      }
      return { ...prev, progressPct };
    });
  }

  async function create() {
    if (!canSave) return;
    setSaving(true);
    try {
      await sendJson<Task>(`/api/groups/${groupId}/tasks`, "POST", {
        title: draft.title.trim().slice(0, MAX_TASK_TITLE_LENGTH),
        description: draft.description.trim() ? draft.description : null,
        status: draft.status,
        progressPct: draft.progressPct,
        priority: draft.priority,
        dueDate: draft.dueDate,
        completedAt: draft.completedAt,
        pinnedToday: draft.pinnedToday,
      });
      // Land on the tab the new task falls into; replace so going back from
      // the group doesn't reopen an empty form.
      guard.leave(
        isInbox ? "/" : groupTaskViewHref(groupId, groupTaskViewOf(draft)),
      );
    } catch (err) {
      setSaving(false);
      if (err instanceof ApiError && err.status === 401) {
        window.location.href = "/login";
        return;
      }
      showToast(
        err instanceof ApiError
          ? err.message
          : "Sin conexión. La tarea no se creó.",
        "error",
      );
    }
  }

  return {
    draft,
    saving,
    canSave,
    toast,
    guard,
    showToast,
    dismissToast: () => setToast(null),
    update,
    changeProgress,
    create,
  };
}
