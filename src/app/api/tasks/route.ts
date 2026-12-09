import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth-guard";
import { ensureInbox } from "@/lib/data/repositories/groups";
import { getUserTaskOverview } from "@/lib/data/repositories/overview";
import { createTask } from "@/lib/data/services";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { tasks } = await getUserTaskOverview(userId, new Date());
  return NextResponse.json(tasks);
}

/** Quick capture: a task with no group chosen goes to the user's inbox. */
export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const inbox = await ensureInbox(userId);
  const result = await createTask(inbox.id, body);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(result.value, { status: 201 });
}
