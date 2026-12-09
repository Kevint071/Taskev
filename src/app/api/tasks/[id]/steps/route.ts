import { NextResponse } from "next/server";
import { requireOwnedTask } from "@/lib/auth-guard";
import { listSteps } from "@/lib/data/repositories/steps";
import { addStep } from "@/lib/data/services";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const guard = await requireOwnedTask(id);
  if ("response" in guard) return guard.response;

  return NextResponse.json(await listSteps(id));
}

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const guard = await requireOwnedTask(id);
  if ("response" in guard) return guard.response;

  const body = await request.json().catch(() => null);
  const result = await addStep(guard.userId, guard.task, body);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(result.value, { status: 201 });
}
