import type { Metadata } from "next";
import { TaskDetailPageClient } from "./task-detail-page-client";

export const metadata: Metadata = { title: "Tarea" };

// The (app) layout guards the session; the task itself comes from the shared
// client cache, and its API answers 404 for a task that is not the user's.
export default async function TaskDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; taskId: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { id, taskId } = await params;
  const { from } = await searchParams;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TaskDetailPageClient groupId={id} taskId={taskId} from={from} />
    </div>
  );
}
