import assert from "node:assert/strict";
import { test } from "node:test";
import { clampSideNavWidth } from "./side-nav-width";

test("clampSideNavWidth keeps the sidebar within its limits", () => {
  assert.equal(clampSideNavWidth(100), 220);
  assert.equal(clampSideNavWidth(300.4), 300);
  assert.equal(clampSideNavWidth(900), 400);
  assert.equal(clampSideNavWidth(Number.NaN), 272);
});
