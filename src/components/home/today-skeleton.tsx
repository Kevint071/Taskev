import { TaskListSkeleton } from "@/components/groups/group-detail-skeleton";
import { Bone } from "@/components/ui/panel";

/** What "Hoy" shows until its tasks are in the cache (first load, or the route loading). */
export function TodaySkeleton() {
  return (
    <div aria-busy="true" data-motion-ok="" className="contents">
      <span className="sr-only">Cargando</span>
      <div aria-hidden="true" className="flex h-8.5 items-center">
        <Bone className="h-6.5 w-40 rounded-md" />
      </div>
      <div aria-hidden="true">
        <TaskListSkeleton />
      </div>
    </div>
  );
}
