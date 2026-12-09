import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTodayPlan,
  type PlanTask,
  pinPatch,
  startOfDayKey,
} from "./today";

const TODAY = Date.UTC(2026, 8, 16);

type Task = PlanTask & { id: string };

function task(
  id: string,
  opts: Partial<Omit<Task, "id" | "dueDate" | "completedAt">> & {
    due?: string;
    done?: string;
  } = {},
): Task {
  const { due, done, ...rest } = opts;
  return {
    id,
    status: done ? "completada" : "disponible",
    dueDate: due ? `${due}T00:00:00.000Z` : null,
    completedAt: done ? `${done}T00:00:00.000Z` : null,
    createdAt: "2026-09-01T10:00:00.000Z",
    pinnedToday: false,
    inbox: false,
    priority: "0",
    progressPct: 0,
    ...rest,
  };
}

const ids = (tasks: Task[]) => tasks.map((t) => t.id);

test("no tasks: every section is empty", () => {
  assert.deepEqual(buildTodayPlan([], TODAY), {
    planned: [],
    suggestions: [],
    upcoming: [],
    inbox: [],
    completedToday: 0,
  });
});

test("planned holds pinned, due-today and overdue tasks, overdue first", () => {
  const plan = buildTodayPlan(
    [
      task("pinned", { pinnedToday: true, priority: "1" }),
      task("today", { due: "2026-09-16", priority: "5" }),
      task("late", { due: "2026-09-15", priority: "9" }),
      task("latest", { due: "2026-09-10" }),
      task("tomorrow", { due: "2026-09-17" }),
      task("loose"),
    ],
    TODAY,
  );
  assert.deepEqual(ids(plan.planned), ["latest", "late", "today", "pinned"]);
  assert.deepEqual(plan.suggestions, []);
});

test("planned keeps blocked and paused tasks", () => {
  const plan = buildTodayPlan(
    [
      task("blocked", { status: "bloqueada", pinnedToday: true }),
      task("paused", { status: "pausada", due: "2026-09-16" }),
    ],
    TODAY,
  );
  assert.equal(plan.planned.length, 2);
});

test("completed tasks only count towards today's total", () => {
  const plan = buildTodayPlan(
    [
      task("a", { done: "2026-09-16", due: "2026-09-10" }),
      task("b", { done: "2026-09-16", pinnedToday: true }),
      task("c", { done: "2026-09-15", inbox: true }),
    ],
    TODAY,
  );
  assert.deepEqual(plan.planned, []);
  assert.deepEqual(plan.inbox, []);
  assert.deepEqual(plan.suggestions, []);
  assert.equal(plan.completedToday, 2);
});

test("suggestions: up to three workable group tasks by relevance", () => {
  const plan = buildTodayPlan(
    [
      task("low", { priority: "1" }),
      task("high", { priority: "5" }),
      task("soon", { due: "2026-09-17" }),
      task("mid", { priority: "3" }),
      task("blocked", { priority: "99", status: "bloqueada" }),
      task("paused", { priority: "99", status: "pausada" }),
      task("captured", { priority: "99", inbox: true }),
    ],
    TODAY,
  );
  assert.deepEqual(ids(plan.suggestions), ["high", "soon", "mid"]);
  assert.deepEqual(ids(plan.upcoming), ["low"]);
});

test("upcoming: next workable group tasks by relevance, never planned", () => {
  const plan = buildTodayPlan(
    [
      task("pinned", { pinnedToday: true, priority: "9" }),
      task("due", { due: "2026-09-16", priority: "9" }),
      task("low", { priority: "1" }),
      task("high", { priority: "5" }),
      task("blocked", { priority: "99", status: "bloqueada" }),
      task("captured", { priority: "99", inbox: true }),
    ],
    TODAY,
  );
  assert.deepEqual(plan.suggestions, []);
  assert.deepEqual(ids(plan.upcoming), ["high", "low"]);
});

test("inbox lists open captures newest first, never twice with planned", () => {
  const plan = buildTodayPlan(
    [
      task("old", { inbox: true, createdAt: "2026-09-02T10:00:00.000Z" }),
      task("new", { inbox: true, createdAt: "2026-09-15T10:00:00.000Z" }),
      task("pinned", { inbox: true, pinnedToday: true }),
      task("due", { inbox: true, due: "2026-09-16" }),
      task("grouped"),
    ],
    TODAY,
  );
  assert.deepEqual(ids(plan.inbox), ["new", "old"]);
  assert.deepEqual(ids(plan.planned).sort(), ["due", "pinned"]);
});

// Just past local midnight east of UTC, UTC is still on the day before: the
// viewer's calendar day is the one that decides what is due and overdue.
test("a time zone ahead of UTC uses the viewer's day", () => {
  const key = startOfDayKey(new Date(2026, 8, 16, 0, 30));
  assert.equal(key, TODAY);
  const plan = buildTodayPlan(
    [task("today", { due: "2026-09-16" }), task("late", { due: "2026-09-15" })],
    key,
  );
  assert.deepEqual(ids(plan.planned), ["late", "today"]);
});

test("pinPatch dates a picked task today and clears that date when dropped", () => {
  const today = new Date(TODAY).toISOString();
  const later = new Date(TODAY + 3 * 86_400_000).toISOString();
  assert.deepEqual(pinPatch(true, null, TODAY), {
    pinnedToday: true,
    dueDate: today,
  });
  assert.deepEqual(pinPatch(true, later, TODAY), {
    pinnedToday: true,
    dueDate: today,
  });
  assert.deepEqual(pinPatch(false, today, TODAY), {
    pinnedToday: false,
    dueDate: null,
  });
  assert.deepEqual(pinPatch(false, later, TODAY), { pinnedToday: false });
});
