import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { taskKeys } from "./task-cache";

function seeded(taskId: string) {
  const client = new QueryClient();
  client.setQueryData(taskKeys.tasks, [{ id: taskId }]);
  client.setQueryData(taskKeys.group("g1"), { id: "g1", tasks: [] });
  client.setQueryData(taskKeys.task(taskId), { id: taskId });
  client.setQueryData(taskKeys.steps(taskId), [{ id: "s1" }]);
  return client;
}

test("clear() drops every task query, so the next account starts empty", () => {
  const client = seeded("a");
  client.clear();
  assert.equal(client.getQueryCache().getAll().length, 0);
  assert.equal(client.getQueryData(taskKeys.tasks), undefined);
});

test("two clients never share task data", () => {
  const first = seeded("a");
  const second = new QueryClient();
  assert.equal(second.getQueryData(taskKeys.tasks), undefined);
  assert.equal(second.getQueryData(taskKeys.task("a")), undefined);
  assert.ok(first.getQueryData(taskKeys.tasks));
});

// shortcut: reads the source because there is no component test setup; replace
// with a render test if jsdom is ever added.
test("both sign-out paths clear the cache before leaving the session", () => {
  for (const file of [
    "src/components/shell/user-menu.tsx",
    "src/app/(app)/settings/sections/account-section.tsx",
  ]) {
    const source = readFileSync(file, "utf8");
    const clear = source.indexOf("client.clear()");
    const signOut = source.indexOf("signOut({");
    assert.ok(clear !== -1, `${file} must call client.clear()`);
    assert.ok(clear < signOut, `${file} must clear before signOut`);
  }
});
