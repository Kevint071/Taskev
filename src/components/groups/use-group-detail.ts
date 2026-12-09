import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { GlobalTask, Group, Task } from "@/components/group-types";
import { useTaskSession } from "@/components/task-cache-provider";
import type { LocalTask } from "@/components/task-detail/task-types";
import {
  type QuickCaptureHandle,
  queueCapture,
} from "@/components/tasks/quick-capture";
import { useTaskCompletion } from "@/components/tasks/use-task-completion";
import { orderGroupTasks, sameTaskIdSequence } from "@/lib/relevance";
import { ApiError, sendJson } from "@/lib/sync-queue";
import {
  applyPatch,
  editCount,
  fetchJson,
  guardRevalidation,
  insertTask,
  removeTask,
  replaceTempId,
  taskKeys,
} from "@/lib/task-cache";

type GroupDetail = Group & { tasks: (Task & { key?: string })[] };

/**
 * Group detail from the shared cache: what the lists already know paints at
 * once, then `GET /api/groups/[id]` (the only source for archived groups)
 * confirms it. Edits go through the cache and the session's sync queue.
 */
export function useGroupDetail(id: string) {
  const router = useRouter();
  const client = useQueryClient();
  const { queue, showToast, syncState } = useTaskSession();

  const { data, error } = useQuery({
    queryKey: taskKeys.group(id),
    queryFn: async () => {
      const startedAt = editCount();
      const received = await fetchJson<GroupDetail>(`/api/groups/${id}`);
      const cached = client.getQueryData<GroupDetail>(taskKeys.group(id));
      const accepted = guardRevalidation(received, cached, startedAt);
      // Only server data is put in order, never what is merely provisional.
      return accepted === received ? orderAndSave(accepted) : accepted;
    },
    // The active groups and tasks already in the cache show it before the read.
    initialData: () => {
      const group = client
        .getQueryData<Group[]>(taskKeys.groups)
        ?.find((g) => g.id === id);
      const all = client.getQueryData<GlobalTask[]>(taskKeys.tasks);
      if (!group || !all) return undefined;
      return {
        ...group,
        tasks: orderGroupTasks(all.filter((task) => task.groupId === id)),
      };
    },
    initialDataUpdatedAt: 0,
  });

  /** Puts the group's tasks in the automatic order and persists it if that moved any. */
  function orderAndSave(group: GroupDetail): GroupDetail {
    const ordered = orderGroupTasks(group.tasks);
    if (
      sameTaskIdSequence(
        group.tasks.map((task) => task.id),
        ordered.map((task) => task.id),
      )
    ) {
      return group;
    }
    queue.run(`group-order:${id}`, async () => {
      const taskIds = await Promise.all(
        ordered.map((task) => queue.idFor(task.key ?? task.id)),
      );
      const updated = await sendJson<{ id: string; position: number }[]>(
        `/api/groups/${id}/tasks/reorder`,
        "POST",
        { taskIds },
      );
      client.setQueryData<GroupDetail>(
        taskKeys.group(id),
        (old) =>
          old && {
            ...old,
            tasks: old.tasks.map((task) => {
              const match = updated.find((item) => item.id === task.id);
              return match ? { ...task, position: match.position } : task;
            }),
          },
      );
    });
    return { ...group, tasks: ordered };
  }

  const notFound = error instanceof ApiError && error.status === 404;
  // The inbox is worked from "Hoy"; it has no page of its own.
  const inbox = data?.isInbox;
  useEffect(() => {
    if (notFound) router.push("/groups");
    else if (inbox) router.replace("/");
  }, [notFound, inbox, router]);

  const { toggle, leaving } = useTaskCompletion(
    queue,
    (key, patch) => applyPatch(client, key, patch),
    showToast,
  );

  function capture(title: string, field: QuickCaptureHandle | null) {
    if (!data) return;
    queueCapture({
      queue,
      url: `/api/groups/${id}/tasks`,
      title,
      field,
      add: (task) => {
        insertTask(client, {
          ...task,
          groupId: id,
          groupName: data.name,
          inbox: false,
          blocked: false,
          relevance: null,
          positionRank: 0,
        });
        client.setQueryData<GroupDetail>(
          taskKeys.group(id),
          (old) => old && { ...old, tasks: orderGroupTasks(old.tasks) },
        );
      },
      saved: (key, created) => replaceTempId(client, key, created),
      remove: (key) => removeTask(client, key),
    });
  }

  const actions = { syncState, toggle, leaving, capture };
  if (!data || data.isInbox) {
    return { group: null, tasks: [] as LocalTask[], ...actions };
  }
  const { tasks: rows, ...group } = data;
  return {
    group,
    tasks: rows.map(
      (task): LocalTask => ({ ...task, key: task.key ?? task.id }),
    ),
    ...actions,
  };
}
