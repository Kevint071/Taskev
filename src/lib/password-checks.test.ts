import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isStrongPassword,
  passwordNextStep,
  passwordRules,
} from "./password-checks";

function rulesMet(password: string) {
  return passwordRules(password)
    .filter((rule) => rule.ok)
    .map((rule) => rule.id);
}

test("passwordRules starts with nothing met", () => {
  assert.deepEqual(rulesMet(""), []);
});

test("passwordRules checks each requirement on its own", () => {
  assert.deepEqual(rulesMet("abcdefghij"), ["length", "letter"]);
  assert.deepEqual(rulesMet("1234567890"), ["length", "number"]);
  assert.deepEqual(rulesMet("!!!!!!!!!!"), ["length", "special"]);
  assert.deepEqual(rulesMet("a1!"), ["letter", "number", "special"]);
});

test("passwordRules counts accented letters but not spaces as special", () => {
  assert.deepEqual(rulesMet("ñ"), ["letter"]);
  assert.deepEqual(rulesMet("a b"), ["letter"]);
});

test("isStrongPassword needs every rule", () => {
  assert.equal(isStrongPassword("abcdefg1!"), false); // 9 characters
  assert.equal(isStrongPassword("abcdefgh1!"), true);
  assert.equal(isStrongPassword("abcdefghi!"), false); // no number
  assert.equal(isStrongPassword("abcdefghi1"), false); // no special
  assert.equal(isStrongPassword("1234567890!"), false); // no letter
});

test("the length rule counts up while it is short", () => {
  const length = (password: string) => passwordRules(password)[0];
  assert.equal(length("").short, "Mín. 10");
  assert.equal(length("abcdefgh").short, "8/10");
  assert.equal(length("abcdefghijkl").short, "Mín. 10");
});

const step = (current: string, next: string, confirm: string) =>
  passwordNextStep({ current, next, confirm });

test("passwordNextStep asks for one thing at a time", () => {
  assert.equal(step("", "", ""), "Escribe tu contraseña actual");
  assert.equal(step("old", "", ""), "Escribe tu nueva contraseña");
  assert.equal(
    step("same-pass-1", "same-pass-1", "other"),
    "Usa una contraseña diferente a la actual",
  );
  assert.equal(step("old", "new-pass-1!", ""), "Repite tu nueva contraseña");
  assert.equal(
    step("old", "new-pass-1!", "other"),
    "Las contraseñas no coinciden",
  );
  assert.equal(step("old", "new-pass-1!", "new-pass-1!"), null);
});

test("passwordNextStep leaves the four rules to the checks", () => {
  assert.equal(step("old", "abc", ""), null);
});
