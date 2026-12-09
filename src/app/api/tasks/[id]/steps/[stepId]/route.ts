import { NextResponse } from "next/server";
import { requireOwnedTask } from "@/lib/auth-guard";
import { removeStep, updateStep } from "@/lib/data/services";

type Params = { params: Promise<{ id: string; stepId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id, stepId } = await params;
  const guard = await requireOwnedTask(id);
  if ("response" in guard) return guard.response;

  const body = await request.json().catch(() => null);
  const result = await updateStep(guard.userId, guard.task, stepId, body);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(result.value);
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id, stepId } = await params;
  const guard = await requireOwnedTask(id);
  if ("response" in guard) return guard.response;

  const result = await removeStep(guard.userId, guard.task, stepId);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ message: "Paso eliminado" });
}
