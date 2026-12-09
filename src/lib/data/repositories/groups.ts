import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { groups } from "@/lib/db/schema";

export type Group = typeof groups.$inferSelect;
export type NewGroup = typeof groups.$inferInsert;
export type GroupChanges = Partial<NewGroup>;

export async function insertGroup(values: NewGroup): Promise<Group> {
  const [created] = await db.insert(groups).values(values).returning();
  return created;
}

/**
 * The user's inbox, created on first use. The partial unique index makes the
 * insert a no-op when it exists, so simultaneous captures share one.
 */
export async function ensureInbox(userId: string): Promise<Group> {
  await db
    .insert(groups)
    .values({ userId, name: "Bandeja", isInbox: true })
    .onConflictDoNothing();
  const [inbox] = await db
    .select()
    .from(groups)
    .where(and(eq(groups.userId, userId), eq(groups.isInbox, true)))
    .limit(1);
  return inbox;
}

/** The groups a task can be moved to: active ones, the inbox aside. */
export async function listTargetGroups(userId: string) {
  return db
    .select({ id: groups.id, name: groups.name })
    .from(groups)
    .where(
      and(
        eq(groups.userId, userId),
        eq(groups.isInbox, false),
        isNull(groups.archivedAt),
      ),
    );
}

export async function updateGroupById(
  groupId: string,
  changes: GroupChanges,
): Promise<Group> {
  const [updated] = await db
    .update(groups)
    .set(changes)
    .where(eq(groups.id, groupId))
    .returning();
  return updated;
}

export async function deleteGroupById(groupId: string): Promise<void> {
  await db.delete(groups).where(eq(groups.id, groupId));
}
