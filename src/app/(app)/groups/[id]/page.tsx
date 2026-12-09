"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import {
  NewTaskButton,
  NewTaskFab,
  newTaskHref,
} from "@/components/groups/add-task-form";
import { GroupDetailHeader } from "@/components/groups/group-detail-header";
import { GroupDetailSkeleton } from "@/components/groups/group-detail-skeleton";
import { GroupTaskList } from "@/components/groups/group-task-list";
import { GroupTaskTabs } from "@/components/groups/group-task-tabs";
import { useGroupDetail } from "@/components/groups/use-group-detail";
import {
  QuickCapture,
  type QuickCaptureHandle,
} from "@/components/tasks/quick-capture";
import { Button, buttonClass } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/panel";
import { Toast } from "@/components/ui/toast";
import {
  GROUP_TASK_VIEW_PARAM,
  type GroupTaskView,
  groupTaskViewHref,
  parseGroupTaskView,
  splitGroupTasks,
} from "@/lib/group-task-views";

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    group,
    tasks,
    syncState,
    toast,
    dismissToast,
    toggle,
    leaving,
    capture,
  } = useGroupDetail(id);
  const [rowNow] = useState(() => new Date());
  const createHref = newTaskHref(id);
  const captureRef = useRef<QuickCaptureHandle>(null);
  // The URL holds the view, so a reload or the browser's back button keeps it.
  const searchParams = useSearchParams();
  const view = parseGroupTaskView(searchParams.get(GROUP_TASK_VIEW_PARAM));

  function selectView(next: GroupTaskView) {
    // Replace rather than push: switching tabs shouldn't fill the back stack.
    window.history.replaceState(null, "", groupTaskViewHref(id, next));
  }

  if (!group) return <GroupDetailSkeleton />;

  const openCount = tasks.filter((t) => t.status !== "completada").length;
  const byView = splitGroupTasks(tasks);
  const newTaskAction = (
    <Link href={createHref} className={buttonClass("primary")}>
      <PlusIcon />
      Nueva tarea
    </Link>
  );

  return (
    <>
      <GroupDetailHeader
        group={group}
        taskCount={tasks.length}
        openCount={openCount}
        syncState={syncState}
        action={<NewTaskButton href={createHref} />}
      />

      {/* Tabs sit closer to the list they filter than to the header; on
          phones they pull up under the summary, closer than the page gap. */}
      <div className="-mt-4 flex flex-col gap-4 md:mt-0 md:gap-5">
        <QuickCapture
          ref={captureRef}
          detailsHref={(title) => newTaskHref(id, title)}
          onCapture={(title) => {
            capture(title, captureRef.current);
            // A captured task has no date or priority: show where it landed.
            selectView("no_programadas");
          }}
        />

        {tasks.length > 0 && (
          <GroupTaskTabs
            active={view}
            counts={{
              pendientes: byView.pendientes.length,
              completadas: byView.completadas.length,
              no_programadas: byView.no_programadas.length,
            }}
            onChange={selectView}
          />
        )}

        {tasks.length === 0 ? (
          <EmptyState
            title="Este grupo no tiene tareas"
            description="Apunta la primera en el campo de arriba."
          />
        ) : (
          <GroupTaskList
            view={view}
            tasks={byView[view]}
            now={rowNow}
            leaving={leaving}
            onToggle={toggle}
            emptyAction={
              view === "pendientes" && byView.no_programadas.length > 0 ? (
                <Button onClick={() => selectView("no_programadas")}>
                  Ver {byView.no_programadas.length} sin programar
                </Button>
              ) : view === "completadas" ? undefined : (
                newTaskAction
              )
            }
          />
        )}
      </div>

      {/* Room so the floating button never covers the last row. */}
      <div aria-hidden="true" className="h-1 md:hidden" />
      {/* An empty group already offers its own call to action. */}
      {tasks.length > 0 && (
        <NewTaskFab onPress={() => captureRef.current?.focus()} />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  );
}
