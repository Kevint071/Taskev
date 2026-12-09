import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import {
  editCount,
  findCachedTask,
  guardRevalidation,
  insertTask,
  patchTask,
  removeTask,
  replaceTempId,
  taskKeys,
} from "./task-cache";

const task = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  groupId: "g1",
  title: id,
  ...extra,
});

type T = ReturnType<typeof task>;

function seeded() {
  const client = new QueryClient();
  client.setQueryData(taskKeys.tasks, [task("a"), task("b")]);
  client.setQueryData(taskKeys.group("g1"), { id: "g1", tasks: [task("a")] });
  client.setQueryData(taskKeys.task("a"), task("a"));
  client.setQueryData(taskKeys.steps("a"), [{ id: "s1" }]);
  client.setQueryData(taskKeys.comments("a"), [{ id: "c1" }]);
  return client;
}

const tasksOf = (client: QueryClient) =>
  client.getQueryData<T[]>(taskKeys.tasks);
const groupOf = (client: QueryClient) =>
  client.getQueryData<{ tasks: T[] }>(taskKeys.group("g1"));

test("patchTask updates the list, the group and the task, and counts an edit", () => {
  const client = seeded();
  const before = editCount();
  patchTask(client, "a", { title: "new" });
  assert.equal(tasksOf(client)?.[0].title, "new");
  assert.equal(tasksOf(client)?.[1].title, "b");
  assert.equal(groupOf(client)?.tasks[0].title, "new");
  assert.equal(client.getQueryData<T>(taskKeys.task("a"))?.title, "new");
  assert.deepEqual(client.getQueryData(taskKeys.steps("a")), [{ id: "s1" }]);
  assert.deepEqual(client.getQueryData(taskKeys.comments("a")), [{ id: "c1" }]);
  assert.equal(editCount(), before + 1);
});

test("helpers never create cache entries", () => {
  const client = new QueryClient();
  patchTask(client, "a", { title: "x" });
  insertTask(client, task("c"));
  replaceTempId(client, "a", { id: "z", groupId: "g1" });
  removeTask(client, "a");
  assert.equal(client.getQueryCache().getAll().length, 0);
});

test("insertTask puts the task first in the list and last in its group", () => {
  const client = seeded();
  insertTask(client, task("c"));
  assert.deepEqual(
    tasksOf(client)?.map((t) => t.id),
    ["c", "a", "b"],
  );
  assert.deepEqual(
    groupOf(client)?.tasks.map((t) => t.id),
    ["a", "c"],
  );
});

test("removeTask drops the task everywhere", () => {
  const client = seeded();
  removeTask(client, "a");
  assert.deepEqual(
    tasksOf(client)?.map((t) => t.id),
    ["b"],
  );
  assert.equal(groupOf(client)?.tasks.length, 0);
  assert.equal(client.getQueryData(taskKeys.task("a")), undefined);
  assert.equal(client.getQueryData(taskKeys.comments("a")), undefined);
});

test("replaceTempId swaps the id in all shapes without duplicating", () => {
  const client = new QueryClient();
  const tmp = task("tmp-1", { key: "tmp-1" });
  client.setQueryData(taskKeys.tasks, []);
  client.setQueryData(taskKeys.group("g1"), { tasks: [] });
  insertTask(client, tmp);
  client.setQueryData(taskKeys.task("tmp-1"), tmp);
  replaceTempId(client, "tmp-1", { id: "real", groupId: "g1" });
  assert.deepEqual(
    tasksOf(client)?.map((t) => t.id),
    ["real"],
  );
  assert.deepEqual(
    groupOf(client)?.tasks.map((t) => t.id),
    ["real"],
  );
  assert.equal(client.getQueryData<T>(taskKeys.task("tmp-1"))?.id, "real");
});

test("replaceTempId keeps the key and a group chosen meanwhile", () => {
  const client = new QueryClient();
  client.setQueryData(taskKeys.tasks, [
    task("tmp-1", { key: "tmp-1", groupId: "g2" }),
  ]);
  replaceTempId(client, "tmp-1", { id: "real", groupId: "g1" });
  const [saved] = tasksOf(client) as (T & { key: string })[];
  assert.equal(saved.id, "real");
  assert.equal(saved.key, "tmp-1");
  assert.equal(saved.groupId, "g2");
  // A later edit still addresses the task by its key.
  patchTask(client, "tmp-1", { title: "later" });
  assert.equal(tasksOf(client)?.[0].title, "later");
});

test("findCachedTask finds a task in the list, else in a group with its fields", () => {
  const client = new QueryClient();
  assert.equal(findCachedTask(client, "a"), undefined);
  client.setQueryData(taskKeys.group("g1"), {
    name: "Casa",
    isInbox: false,
    tasks: [task("a")],
  });
  assert.deepEqual(findCachedTask(client, "a"), {
    ...task("a"),
    groupName: "Casa",
    inbox: false,
  });
  client.setQueryData(taskKeys.tasks, [task("a", { groupName: "Lista" })]);
  assert.equal(
    (findCachedTask(client, "a") as { groupName: string }).groupName,
    "Lista",
  );
});

test("guardRevalidation takes the response only when nothing local changed", () => {
  const client = new QueryClient();
  const startedAt = editCount();
  assert.equal(guardRevalidation("server", "cache", startedAt, 0), "server");
  assert.equal(guardRevalidation("server", "cache", startedAt, 2), "cache");
  assert.equal(guardRevalidation("server", undefined, startedAt, 2), "server");
  patchTask(client, "none", {});
  assert.equal(guardRevalidation("server", "cache", startedAt, 0), "cache");
});
