import { Bone } from "@/components/ui/panel";

/** What a task shows until it is in the cache, so opening one never feels stuck. */
export function TaskDetailSkeleton() {
  return (
    <div aria-busy="true" data-motion-ok="" className="flex flex-col gap-4">
      <span className="sr-only">Cargando</span>
      <div aria-hidden="true" className="-mx-2 flex h-11 items-center">
        <Bone className="ml-2 h-4 w-24 rounded-sm" />
      </div>
      <Bone className="h-7 w-3/4 rounded-md" />
      <Bone className="h-4 w-1/2 rounded-sm" />
      <Bone className="h-24 w-full rounded-xl" />
    </div>
  );
}
