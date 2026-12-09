import { BackLink } from "@/components/groups/back-link";
import { CARD_TASK_LIST } from "@/components/tasks/task-row";
import { Bone } from "@/components/ui/panel";

/** Widths vary per row so the placeholder reads as a list. */
const ROWS = [
  { title: "w-3/5", meta: "w-16" },
  { title: "w-2/3", meta: "w-20" },
  { title: "w-1/2", meta: "w-14" },
  { title: "w-3/4", meta: "w-24" },
  { title: "w-2/5", meta: "w-12" },
  { title: "w-4/5", meta: "w-20" },
];

/** Tab label widths; phones show only the label, wide screens add icon and count. */
const TABS = ["w-16", "w-20", "w-24"];

/**
 * Whole-page placeholder for the group detail's first load. It mirrors the
 * real page (header, phone summary, tabs, task rows, floating button) with the
 * same line heights, so nothing jumps when the data arrives.
 */
export function GroupDetailSkeleton() {
  return (
    <div aria-busy="true" data-motion-ok="" className="contents">
      <span className="sr-only">Cargando</span>

      <div className="flex flex-col gap-3" aria-hidden="true">
        <div className="-mx-2 flex h-11 items-center">
          <BackLink />
        </div>
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            {/* Line boxes of the title (34px), description (26px) and the
                desktop-only count line (18px). */}
            <div className="flex h-8.5 items-center">
              <Bone className="h-6.5 w-48 max-w-full rounded-md sm:w-64" />
            </div>
            <div className="mt-1 flex h-6.5 items-center">
              <Bone className="h-3.5 w-3/4 max-w-sm rounded-sm" />
            </div>
            <div className="mt-1 flex h-4.5 items-center max-md:hidden">
              <Bone className="h-3 w-40 rounded-sm" />
            </div>
          </div>
          <div className="pt-1 max-md:hidden">
            <Bone className="h-9 w-40 rounded-full" />
          </div>
        </div>
        {/* Phones only: open and completed counts. */}
        <div className="flex min-h-6 items-center gap-4 md:hidden">
          <Bone className="h-3.5 w-20 rounded-sm" />
          <Bone className="h-3.5 w-24 rounded-sm" />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="-mt-4 flex flex-col gap-4 md:mt-0 md:gap-5"
      >
        <Bone className="h-12 w-full rounded-xl" />
        <TaskTabsSkeleton widths={TABS} />
        <TaskListSkeleton />
      </div>

      {/* Room so the floating button never covers the last row, and the
          button itself where the real one will appear. */}
      <div aria-hidden="true" className="h-1 md:hidden" />
      <Bone className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-10 size-14 rounded-full md:hidden" />
    </div>
  );
}

/** Placeholder for TaskViewTabs; `widths` sizes each tab's label. */
export function TaskTabsSkeleton({ widths }: { widths: string[] }) {
  return (
    <div className="relative flex w-full gap-1 border-b border-line md:gap-2">
      {widths.map((width) => (
        <div
          key={width}
          className="flex h-11 min-w-0 flex-auto items-center justify-center md:h-12 md:flex-none"
        >
          <div className="flex items-center gap-2 px-2 py-1.5 md:px-2.5">
            <Bone className="hidden size-4 rounded-sm md:block" />
            <Bone className={`h-3.5 rounded-sm ${width}`} />
            <Bone className="hidden h-5 w-6 rounded-full md:block" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Placeholder for a `CARD_TASK_LIST` of task rows. */
export function TaskListSkeleton() {
  return (
    <ul className={CARD_TASK_LIST}>
      {ROWS.map((row) => (
        <SkeletonRow key={`${row.title}-${row.meta}`} {...row} />
      ))}
    </ul>
  );
}

/** Same anatomy as TaskRow. */
function SkeletonRow({ title, meta }: { title: string; meta: string }) {
  return (
    <li className="flex min-h-13 items-center gap-1 py-3 pr-3 pl-1">
      <div className="flex size-11 shrink-0 items-center justify-center">
        <Bone className="size-5 rounded-full" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex h-5 items-center">
          <Bone className={`h-3.5 rounded-sm ${title}`} />
        </div>
        <div className="mt-1 flex h-4.5 items-center">
          <Bone className={`h-3 rounded-sm ${meta}`} />
        </div>
      </div>
    </li>
  );
}
