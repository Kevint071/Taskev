import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blockedFromDisponible,
  clampProgress,
  completionPatch,
  parseProgressInput,
  progressAtRatio,
  progressEditBlock,
  reopenPatch,
  snapshotForUndo,
  statusTransition,
  stepProgress,
} from "./progress";
import { progressRuleError, statusRuleError } from "./task-input";

test("progressAtRatio fills up to the segment under the pointer", () => {
  assert.equal(progressAtRatio(0.01), 10);
  assert.equal(progressAtRatio(0.1), 10);
  assert.equal(progressAtRatio(0.55), 60);
  assert.equal(progressAtRatio(0.99), 100);
});

test("progressAtRatio reaches 0 only left of the track and stays within 0–100", () => {
  assert.equal(progressAtRatio(0), 0);
  assert.equal(progressAtRatio(-0.3), 0);
  assert.equal(progressAtRatio(1.4), 100);
});

test("clampProgress keeps values within 0–100 and rounds", () => {
  assert.equal(clampProgress(-5), 0);
  assert.equal(clampProgress(150), 100);
  assert.equal(clampProgress(44.5), 45);
  assert.equal(clampProgress(44.4), 44);
});

test("stepProgress moves by 10 without crossing the limits", () => {
  assert.equal(stepProgress(40, 1), 50);
  assert.equal(stepProgress(40, -1), 30);
  assert.equal(stepProgress(95, 1), 100);
  assert.equal(stepProgress(100, 1), 100);
  assert.equal(stepProgress(5, -1), 0);
  assert.equal(stepProgress(0, -1), 0);
});

test("parseProgressInput rounds and clamps typed numbers", () => {
  assert.equal(parseProgressInput("45"), 45);
  assert.equal(parseProgressInput(" 72.6 "), 73);
  assert.equal(parseProgressInput("12,4"), 12);
  assert.equal(parseProgressInput("250"), 100);
  assert.equal(parseProgressInput("-3"), 0);
});

test("parseProgressInput returns null for empty or non-numeric input", () => {
  assert.equal(parseProgressInput(""), null);
  assert.equal(parseProgressInput("   "), null);
  assert.equal(parseProgressInput("abc"), null);
  assert.equal(parseProgressInput("4x"), null);
});

test("blockedFromDisponible allows a task with no progress and no completion date", () => {
  assert.equal(blockedFromDisponible(0, null), null);
});

test("blockedFromDisponible blocks on leftover progress, even with a completion date set", () => {
  assert.equal(blockedFromDisponible(40, "2026-01-01T00:00:00Z"), "progress");
});

test("blockedFromDisponible blocks on a leftover completion date once progress is already 0", () => {
  assert.equal(blockedFromDisponible(0, "2026-01-01T00:00:00Z"), "completedAt");
});

const untouched = {
  status: "en_curso" as const,
  progressPct: 0,
  completedAt: null,
};

test("statusTransition does nothing when picking the current status", () => {
  assert.deepEqual(statusTransition("en_curso", untouched), { kind: "none" });
});

test("statusTransition applies disponible directly on an untouched task", () => {
  assert.deepEqual(statusTransition("disponible", untouched), {
    kind: "apply",
  });
});

test("statusTransition asks to confirm a reset when leftover progress exists", () => {
  assert.deepEqual(
    statusTransition("disponible", { ...untouched, progressPct: 40 }),
    { kind: "confirmReset" },
  );
});

test("statusTransition asks to confirm a reset when a completion date exists", () => {
  assert.deepEqual(
    statusTransition("disponible", {
      status: "completada",
      progressPct: 100,
      completedAt: "2026-01-01T00:00:00Z",
    }),
    { kind: "confirmReset" },
  );
});

test("statusTransition completes at once whatever the progress", () => {
  for (const progressPct of [0, 70, 100]) {
    assert.deepEqual(
      statusTransition("completada", { ...untouched, progressPct }),
      { kind: "complete" },
    );
  }
});

const TODAY = new Date("2026-09-16T00:00:00Z");

/** The server's verdict on a patch, the way `updateTask` reaches it. */
function serverErrors(patch: ReturnType<typeof snapshotForUndo>) {
  return (
    progressRuleError(patch.status, patch.progressPct) ??
    statusRuleError(patch.status, patch.progressPct, patch.completedAt)
  );
}

test("completion and reopen patches pass the server's rules", () => {
  assert.equal(serverErrors(completionPatch(TODAY)), null);
  assert.equal(completionPatch(TODAY).completedAt, TODAY.toISOString());
  assert.equal(serverErrors({ ...reopenPatch(), pinnedToday: false }), null);
});

test("snapshotForUndo restores exactly what completing overwrote", () => {
  for (const [status, progressPct] of [
    ["disponible", 0],
    ["en_curso", 40],
    ["bloqueada", 70],
    ["pausada", 100],
  ] as const) {
    const task = {
      id: "t1",
      title: "Informe",
      status,
      progressPct,
      completedAt: null,
      pinnedToday: true,
    };
    const snapshot = snapshotForUndo(task);
    assert.deepEqual(snapshot, {
      status,
      progressPct,
      completedAt: null,
      pinnedToday: true,
    });
    assert.deepEqual(
      Object.keys(snapshot).sort(),
      Object.keys(completionPatch(TODAY)).sort(),
    );
    assert.equal(serverErrors(snapshot), null, status);
  }
});

test("statusTransition applies any other status directly", () => {
  assert.deepEqual(
    statusTransition("bloqueada", { ...untouched, progressPct: 60 }),
    { kind: "apply" },
  );
});

test("progressEditBlock refuses progress edits only on a disponible task", () => {
  assert.match(progressEditBlock("disponible") ?? "", /disponible/);
  assert.equal(progressEditBlock("en_curso"), null);
  assert.equal(progressEditBlock("bloqueada"), null);
  assert.equal(progressEditBlock("pausada"), null);
  assert.equal(progressEditBlock("completada"), null);
});
