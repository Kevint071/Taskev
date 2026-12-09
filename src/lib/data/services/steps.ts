import { MAX_TASK_TITLE_LENGTH } from "@/lib/constraints";
import {
  deleteStepById,
  insertStep,
  listSteps,
  type Step,
  setStepOrder,
  updateStepById,
} from "@/lib/data/repositories/steps";
import type { Task } from "@/lib/data/repositories/tasks";
import { stepsProgressPatch } from "@/lib/steps";
import { isUuid } from "@/lib/uuid";
import { type Body, fail, type MutationResult } from "./result";
import { updateTask } from "./tasks";

/** Brings the task's progress (and status) in line with its steps. */
async function syncProgress(userId: string, task: Task) {
  const patch = stepsProgressPatch(task, await listSteps(task.id));
  if (!patch) return;
  const result = await updateTask(userId, task, patch);
  if (!result.ok) throw new Error(result.error);
}

/** The trimmed title, or why `raw` can't be one. */
function parseStepTitle(raw: unknown) {
  const title = typeof raw === "string" ? raw.trim() : "";
  if (!title) return fail(400, "El paso no puede estar vacío");
  if (title.length > MAX_TASK_TITLE_LENGTH) {
    return fail(
      400,
      `El paso no puede tener más de ${MAX_TASK_TITLE_LENGTH} caracteres`,
    );
  }
  return { ok: true, title } as const;
}

export async function addStep(
  userId: string,
  task: Task,
  body: Body,
): Promise<MutationResult<Step>> {
  const parsed = parseStepTitle(body?.title);
  if (!parsed.ok) return parsed;

  const created = await insertStep(task.id, parsed.title);
  await syncProgress(userId, task);
  return { ok: true, value: created };
}

/** Marks a step done or undone, renames it, or both. */
export async function updateStep(
  userId: string,
  task: Task,
  stepId: string,
  body: Body,
): Promise<MutationResult<Step>> {
  const changes: { done?: boolean; title?: string } = {};
  if (body?.done !== undefined) {
    if (typeof body.done !== "boolean") return fail(400, "Valor inválido");
    changes.done = body.done;
  }
  if (body?.title !== undefined) {
    const parsed = parseStepTitle(body.title);
    if (!parsed.ok) return parsed;
    changes.title = parsed.title;
  }
  if (Object.keys(changes).length === 0) return fail(400, "Nada que cambiar");

  const updated = isUuid(stepId)
    ? await updateStepById(task.id, stepId, changes)
    : undefined;
  if (!updated) return fail(404, "Paso no encontrado");

  if (changes.done !== undefined) await syncProgress(userId, task);
  return { ok: true, value: updated };
}

export async function removeStep(
  userId: string,
  task: Task,
  stepId: string,
): Promise<MutationResult<null>> {
  const deleted = isUuid(stepId)
    ? await deleteStepById(task.id, stepId)
    : undefined;
  if (!deleted) return fail(404, "Paso no encontrado");

  await syncProgress(userId, task);
  return { ok: true, value: null };
}

/** `body.stepIds` must be exactly the task's steps, in their new order. */
export async function reorderSteps(
  task: Task,
  body: Body,
): Promise<MutationResult<null>> {
  const ids = Array.isArray(body?.stepIds) ? body.stepIds : [];
  const current = new Set((await listSteps(task.id)).map((s) => s.id));
  const valid =
    ids.length === current.size &&
    new Set(ids).size === ids.length &&
    ids.every((id) => current.has(id));
  if (!valid) return fail(400, "Lista de pasos inválida");

  await setStepOrder(task.id, ids);
  return { ok: true, value: null };
}
