import { and, asc, eq, max } from "drizzle-orm";
import { db } from "@/lib/db";
import { taskSteps } from "@/lib/db/schema";
import { positionAtEnd, renormalizedPositions } from "@/lib/ordering";

export type Step = typeof taskSteps.$inferSelect;

export function listSteps(taskId: string): Promise<Step[]> {
  return db
    .select()
    .from(taskSteps)
    .where(eq(taskSteps.taskId, taskId))
    .orderBy(asc(taskSteps.position), asc(taskSteps.createdAt));
}

export async function insertStep(taskId: string, title: string): Promise<Step> {
  const [last] = await db
    .select({ position: max(taskSteps.position) })
    .from(taskSteps)
    .where(eq(taskSteps.taskId, taskId));
  const [created] = await db
    .insert(taskSteps)
    .values({ taskId, title, position: positionAtEnd(last?.position ?? null) })
    .returning();
  return created;
}

/** Both ids must match, so a step can't be reached through another task. */
export async function updateStepById(
  taskId: string,
  stepId: string,
  changes: { done?: boolean; title?: string },
): Promise<Step | undefined> {
  const [updated] = await db
    .update(taskSteps)
    .set(changes)
    .where(and(eq(taskSteps.id, stepId), eq(taskSteps.taskId, taskId)))
    .returning();
  return updated;
}

/** Gives `stepIds`, already checked to be the task's steps, that order. */
export async function setStepOrder(taskId: string, stepIds: string[]) {
  const positions = renormalizedPositions(stepIds.length);
  await Promise.all(
    stepIds.map((id, i) =>
      db
        .update(taskSteps)
        .set({ position: positions[i] })
        .where(and(eq(taskSteps.id, id), eq(taskSteps.taskId, taskId))),
    ),
  );
}

export async function deleteStepById(
  taskId: string,
  stepId: string,
): Promise<Step | undefined> {
  const [deleted] = await db
    .delete(taskSteps)
    .where(and(eq(taskSteps.id, stepId), eq(taskSteps.taskId, taskId)))
    .returning();
  return deleted;
}
