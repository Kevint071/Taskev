import { cookies } from "next/headers";
import { listTargetGroups } from "@/lib/data/repositories/groups";
import { getUserTaskOverview } from "@/lib/data/repositories/overview";
import { dayKeyInTimeZone, TIME_ZONE_COOKIE } from "@/lib/time-zone";
import { TodayBoard } from "./today-board";

/** Loads what "Hoy" needs; `TodayBoard` takes it from there. */
export async function TodayDashboard({
  userId,
  name,
}: {
  userId: string;
  name: string | null;
}) {
  const now = new Date();
  const timeZone = (await cookies()).get(TIME_ZONE_COOKIE)?.value;
  const [{ tasks }, groups] = await Promise.all([
    getUserTaskOverview(userId, now),
    listTargetGroups(userId),
  ]);

  return (
    <TodayBoard
      // The same shape `GET /api/tasks` sends, which the board reloads from.
      initialTasks={tasks.map((task) => ({
        ...task,
        dueDate: task.dueDate?.toISOString() ?? null,
        completedAt: task.completedAt?.toISOString() ?? null,
        createdAt: task.createdAt.toISOString(),
        updatedAt: task.updatedAt.toISOString(),
      }))}
      groups={groups.sort((a, b) => a.name.localeCompare(b.name, "es"))}
      serverToday={dayKeyInTimeZone(now, timeZone)}
      date={now.toISOString()}
      firstName={name?.split(" ")[0]}
    />
  );
}
