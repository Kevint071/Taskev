import assert from "node:assert/strict";
import { test } from "node:test";
import { stepsProgressPatch } from "./steps";

const step = (done: boolean) => ({ done });

test("no steps leaves progress manual", () => {
  assert.equal(
    stepsProgressPatch({ status: "en_curso", progressPct: 40 }, []),
    null,
  );
});

test("progress is the share of done steps, rounded", () => {
  assert.deepEqual(
    stepsProgressPatch({ status: "en_curso", progressPct: 0 }, [
      step(true),
      step(false),
      step(false),
    ]),
    { progressPct: 33 },
  );
});

test("nothing to change returns null", () => {
  assert.equal(
    stepsProgressPatch({ status: "en_curso", progressPct: 50 }, [
      step(true),
      step(false),
    ]),
    null,
  );
});

test("the first done step starts a disponible task", () => {
  assert.deepEqual(
    stepsProgressPatch({ status: "disponible", progressPct: 0 }, [
      step(true),
      step(false),
    ]),
    { progressPct: 50, status: "en_curso" },
  );
});

test("an undone step on a disponible task changes nothing", () => {
  assert.equal(
    stepsProgressPatch({ status: "disponible", progressPct: 0 }, [step(false)]),
    null,
  );
});

test("dropping below 100 reopens a completed task", () => {
  assert.deepEqual(
    stepsProgressPatch({ status: "completada", progressPct: 100 }, [
      step(true),
      step(false),
    ]),
    { progressPct: 50, status: "en_curso", completedAt: null },
  );
});

test("all steps done never completes on its own", () => {
  assert.deepEqual(
    stepsProgressPatch({ status: "en_curso", progressPct: 50 }, [
      step(true),
      step(true),
    ]),
    { progressPct: 100 },
  );
});
