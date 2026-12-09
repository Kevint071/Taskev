import { NextResponse } from "next/server";
import { requireOwnedTask } from "@/lib/auth-guard";
import { reorderSteps } from "@/lib/data/services";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const guard = await requireOwnedTask(id);
  if ("response" in guard) return guard.response;

  const body = await request.json().catch(() => null);
  const result = await reorderSteps(guard.task, body);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ message: "Pasos reordenados" });
}
