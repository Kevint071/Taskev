import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewTaskView } from "@/components/task-detail/new-task-view";
import { getCurrentUser } from "@/lib/auth-guard";
import { getGroupById } from "@/lib/data/repositories/access";
import { ensureInbox } from "@/lib/data/repositories/groups";

export const metadata: Metadata = { title: "Nueva tarea" };

export default async function NewTaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) notFound();
  // "inbox" stands for the user's own inbox, which "Hoy" may not know yet.
  const group =
    id === "inbox" ? await ensureInbox(user.id) : await getGroupById(id);
  if (!group || group.userId !== user.id) notFound();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <NewTaskView
        group={{ id: group.id, name: group.name, isInbox: group.isInbox }}
      />
    </div>
  );
}
