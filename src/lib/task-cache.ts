import type { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./sync-queue";

/** Query keys of the shared task cache (one source of truth per session). */
export const taskKeys = {
  tasks: ["tasks"] as const,
  groups: ["groups"] as const,
  group: (id: string) => ["group", id] as const,
  task: (id: string) => ["task", id] as const,
  steps: (id: string) => ["task", id, "steps"] as const,
  comments: (id: string) => ["task", id, "comments"] as const,
};

/** A task as the caches hold it; `key` stays stable while `id` goes tmp-* to real. */
type Keyed = { id: string; key?: string; groupId: string };

const sameTask = (task: Keyed, key: string) =>
  (task.key ?? task.id) === key || task.id === key;

// Bumped by every local change, and set by the provider from the queue.
// Module state because queryFns outside React need both; one session, one cache.
let edits = 0;
let pending = 0;

export const editCount = () => edits;
/** For caches written outside the task helpers (steps). */
export const noteEdit = () => {
  edits += 1;
};
export const pendingCount = () => pending;
export const setPending = (count: number) => {
  pending = count;
};

/**
 * A response must not overwrite local changes: if one is still queued, or was
 * made after the request started, the cached data wins.
 */
export function guardRevalidation<T>(
  received: T,
  cached: T | undefined,
  startedAt: number,
  pendingJobs = pending,
): T {
  const stale = pendingJobs > 0 || edits !== startedAt;
  return stale && cached !== undefined ? cached : received;
}

/** GET + JSON for a query; a 401 sends the user to /login. */
export async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (res.status === 401) {
    window.location.href = "/login";
    throw new ApiError("Sesión caducada", 401);
  }
  if (!res.ok) throw new ApiError("No se pudo cargar", res.status);
  return res.json();
}

/**
 * Rewrites a task in every cached shape that holds it: the global list, any
 * group and the task itself. `change` returns null to drop the task. Shapes
 * that are not cached are left alone (setQueriesData ignores `undefined`).
 */
function rewrite(
  client: QueryClient,
  key: string,
  change: (task: Keyed) => Keyed | null,
) {
  edits += 1;
  const list = (tasks: Keyed[]) =>
    tasks.flatMap((task) =>
      sameTask(task, key) ? (change(task) ?? []) : task,
    );
  client.setQueryData<Keyed[]>(taskKeys.tasks, (old) => old && list(old));
  client.setQueriesData<{ tasks: Keyed[] }>(
    { queryKey: ["group"] },
    (old) => old && { ...old, tasks: list(old.tasks) },
  );
  client.setQueriesData<Keyed>(
    // ["task", id, "steps"] shares the prefix; only the task itself is ours.
    { predicate: (q) => q.queryKey[0] === "task" && q.queryKey.length === 2 },
    (old) => (old && sameTask(old, key) ? (change(old) ?? undefined) : old),
  );
}

export function patchTask(
  client: QueryClient,
  key: string,
  patch: Partial<Keyed> & Record<string, unknown>,
) {
  rewrite(client, key, (task) => ({ ...task, ...patch }));
}

/** `patchTask` for what a screen sends: the API takes `priority` as a number, the caches hold a string. */
export function applyPatch(
  client: QueryClient,
  key: string,
  { priority, ...rest }: { priority?: number } & Record<string, unknown>,
) {
  patchTask(client, key, {
    ...rest,
    ...(priority === undefined ? {} : { priority: String(priority) }),
  });
}

/** Adds a new task to the global list (first) and to its group (last). */
export function insertTask<T extends Keyed>(client: QueryClient, task: T) {
  edits += 1;
  client.setQueryData<Keyed[]>(taskKeys.tasks, (old) => old && [task, ...old]);
  client.setQueryData<{ tasks: Keyed[] }>(
    taskKeys.group(task.groupId),
    (old) => old && { ...old, tasks: [...old.tasks, task] },
  );
}

export function removeTask(client: QueryClient, key: string) {
  rewrite(client, key, () => null);
  client.removeQueries({ queryKey: taskKeys.task(key) });
}

/**
 * A task already held by the global list or a cached group, shaped like
 * `GET /api/tasks/[id]`, so the detail can paint before its own read.
 */
export function findCachedTask(client: QueryClient, id: string) {
  const fromList = client
    .getQueryData<(Keyed & { groupName: string })[]>(taskKeys.tasks)
    ?.find((task) => sameTask(task, id));
  if (fromList) return fromList;
  for (const [, group] of client.getQueriesData<{
    name: string;
    isInbox: boolean;
    tasks: Keyed[];
  }>({ queryKey: ["group"] })) {
    const task = group?.tasks.find((t) => sameTask(t, id));
    if (group && task) {
      return { ...task, groupName: group.name, inbox: group.isInbox };
    }
  }
}

/**
 * Swaps a temporary id for the one the server assigned, keeping `key`. The
 * group is kept if the task was moved while it was being created.
 */
export function replaceTempId(
  client: QueryClient,
  key: string,
  created: { id: string; groupId: string },
) {
  rewrite(client, key, (task) => ({
    ...task,
    key: task.key ?? task.id,
    id: created.id,
    groupId: task.groupId || created.groupId,
  }));
}
