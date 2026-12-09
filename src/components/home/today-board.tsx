"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useRef, useState, useSyncExternalStore } from "react";
import { newTaskHref } from "@/components/groups/add-task-form";
import { LocalDate } from "@/components/local-date";
import { useTaskSession } from "@/components/task-cache-provider";
import {
  QuickCapture,
  type QuickCaptureHandle,
  queueCapture,
} from "@/components/tasks/quick-capture";
import { FLAT_TASK_LIST, TaskRow } from "@/components/tasks/task-row";
import {
  type BoardTask,
  useTaskBoard,
} from "@/components/tasks/use-task-board";
import { useTaskCompletion } from "@/components/tasks/use-task-completion";
import { EmptyState } from "@/components/ui/panel";
import {
  fetchJson,
  insertTask,
  removeTask,
  replaceTempId,
  taskKeys,
} from "@/lib/task-cache";
import { buildTodayPlan, pinPatch, startOfDayKey } from "@/lib/today";
import { RowMenu } from "./row-actions";
import { TodaySkeleton } from "./today-skeleton";

const MINUTE_MS = 60_000;
const MS_PER_DAY = 86_400_000;
const INBOX_PREVIEW = 7;

// The current minute, ticking while the page is open.
function subscribeMinute(onTick: () => void) {
  const id = setInterval(onTick, MINUTE_MS / 4);
  return () => clearInterval(id);
}
const minuteSnapshot = () => Math.floor(Date.now() / MINUTE_MS);

const byName = (groups: { id: string; name: string }[]) =>
  [...groups].sort((a, b) => a.name.localeCompare(b.name, "es"));

/**
 * The day's screen: capture, what was picked for today (or is due), the inbox
 * waiting to be sorted and a one-line summary. Its tasks come from the shared
 * cache, so coming back from a task paints at once; the day is the viewer's.
 */
export function TodayBoard() {
  const board = useTaskBoard();
  const client = useQueryClient();
  const { user } = useTaskSession();
  // Where an inbox task can be moved.
  const { data: groups = [] } = useQuery({
    queryKey: taskKeys.groups,
    queryFn: () => fetchJson<{ id: string; name: string }[]>("/api/groups"),
    select: byName,
  });
  const firstName = user.name?.split(" ")[0];
  const { queue, apply } = board;
  const { toggle, change, leaving } = useTaskCompletion(
    queue,
    apply,
    board.showToast,
  );
  const captureRef = useRef<QuickCaptureHandle>(null);
  const [showAll, setShowAll] = useState(false);

  // The server never renders data here (only the skeleton), so the same
  // snapshot serves both sides without a hydration mismatch.
  const minute = useSyncExternalStore(
    subscribeMinute,
    minuteSnapshot,
    minuteSnapshot,
  );
  const date = new Date(minute * MINUTE_MS);
  const today = startOfDayKey(date);
  // Local noon of that day, which is what the rows count their days from.
  const day = new Date(today);
  const now = new Date(
    day.getUTCFullYear(),
    day.getUTCMonth(),
    day.getUTCDate(),
    12,
  );

  // First visit (or a full reload): nothing cached yet.
  const { tasks } = board;
  if (tasks === null) return <TodaySkeleton />;

  const plan = buildTodayPlan(tasks, today);
  const anyOpen = tasks.some((task) => task.status !== "completada");
  const inbox = showAll ? plan.inbox : plan.inbox.slice(0, INBOX_PREVIEW);

  function capture(title: string) {
    queueCapture({
      queue,
      url: "/api/tasks",
      title,
      field: captureRef.current,
      add: (task) =>
        insertTask(client, {
          ...task,
          groupName: "Bandeja",
          inbox: true,
          blocked: false,
          relevance: null,
          positionRank: 0,
        }),
      saved: (key, created) => replaceTempId(client, key, created),
      remove: (key) => removeTask(client, key),
    });
  }

  const pin = (task: BoardTask) =>
    change(task, pinPatch(true, task.dueDate, today));
  const move = (task: BoardTask, group: { id: string; name: string }) =>
    change(
      task,
      { groupId: group.id },
      { groupName: group.name, inbox: false },
    );

  // An overdue task leaves only by getting a new date; dropping it from today
  // would leave its old date behind and keep it here.
  function plannedMenu(task: BoardTask) {
    const overdue = task.dueDate !== null && Date.parse(task.dueDate) < today;
    const tomorrow = {
      kind: "tomorrow" as const,
      onSelect: () =>
        change(task, {
          dueDate: new Date(today + MS_PER_DAY).toISOString(),
          pinnedToday: false,
        }),
    };
    return (
      <RowMenu
        title={task.title}
        when={
          overdue
            ? [tomorrow]
            : [
                {
                  kind: "untoday",
                  onSelect: () =>
                    change(task, pinPatch(false, task.dueDate, today)),
                },
                tomorrow,
              ]
        }
        groups={task.inbox ? groups : undefined}
        onMove={(group) => move(task, group)}
      />
    );
  }

  function row(
    task: BoardTask,
    actions: ReactNode,
    options?: { muted?: boolean; showGroup?: boolean },
  ) {
    return (
      <TaskRow
        key={task.key}
        task={task}
        now={now}
        from="hoy"
        completing={leaving.has(task.key)}
        onToggle={() => toggle(task)}
        actions={actions}
        {...options}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-160 flex-col gap-8 2xl:max-w-200">
      <header>
        <h1 className="text-page font-semibold">
          {firstName ? `Hoy, ${firstName}` : "Hoy"}
        </h1>
        <p className="mt-1 text-muted first-letter:uppercase">
          <LocalDate
            date={date.toISOString()}
            options={{ weekday: "long", day: "numeric", month: "long" }}
          />
        </p>
      </header>

      <QuickCapture
        ref={captureRef}
        onCapture={capture}
        detailsHref={(title) => newTaskHref("inbox", title)}
      />

      <Section title="Para hoy" count={plan.planned.length}>
        {plan.planned.length > 0 ? (
          <ul className={FLAT_TASK_LIST}>
            {plan.planned.map((task) => row(task, plannedMenu(task)))}
          </ul>
        ) : plan.suggestions.length > 0 ? (
          <>
            <p className="text-meta text-muted">
              Nada elegido para hoy. ¿Empiezas por alguna de estas?
            </p>
            <ul className={FLAT_TASK_LIST}>
              {plan.suggestions.map((task) =>
                row(
                  task,
                  <button
                    type="button"
                    onClick={() => pin(task)}
                    className="relative z-1 inline-flex h-10 items-center rounded-full px-3 text-meta font-semibold text-accent transition-colors hover:bg-accent-soft"
                  >
                    Para hoy
                  </button>,
                  { muted: true },
                ),
              )}
            </ul>
          </>
        ) : (
          <EmptyState
            compact
            title={anyOpen ? "Nada elegido para hoy" : "Nada pendiente"}
            description={
              !anyOpen
                ? "Cuando se te ocurra algo, apúntalo en el campo de arriba."
                : plan.inbox.length > 0
                  ? "Elige algo de «Por ordenar»."
                  : "Tus tareas abiertas están bloqueadas o en pausa."
            }
          />
        )}
      </Section>

      {plan.upcoming.length > 0 && (
        <Section title="Próximas" count={plan.upcoming.length}>
          <ul className={FLAT_TASK_LIST}>
            {plan.upcoming.map((task) =>
              row(
                task,
                <RowMenu
                  title={task.title}
                  when={[{ kind: "today", onSelect: () => pin(task) }]}
                />,
              ),
            )}
          </ul>
        </Section>
      )}

      {plan.inbox.length > 0 && (
        <Section title="Por ordenar" count={plan.inbox.length}>
          <ul className={FLAT_TASK_LIST}>
            {inbox.map((task) =>
              row(
                task,
                <RowMenu
                  title={task.title}
                  when={[{ kind: "today", onSelect: () => pin(task) }]}
                  groups={groups}
                  onMove={(group) => move(task, group)}
                />,
                { showGroup: false },
              ),
            )}
          </ul>
          {inbox.length < plan.inbox.length && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="inline-flex h-10 items-center self-start rounded-full px-3 text-meta font-semibold text-accent transition-colors hover:bg-accent-soft"
            >
              Ver las {plan.inbox.length}
            </button>
          )}
        </Section>
      )}

      <p className="flex flex-wrap justify-center gap-x-3 text-meta text-muted">
        {plan.completedToday > 0 && (
          <span>
            {plan.completedToday}{" "}
            {plan.completedToday === 1 ? "completada" : "completadas"} hoy
          </span>
        )}
        <Link
          href="/actividad"
          className="font-medium text-accent underline-offset-2 hover:underline"
        >
          Ver actividad
        </Link>
      </p>
    </div>
  );
}

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-section font-semibold">{title}</h2>
        {count > 0 && <span className="tabular text-muted">{count}</span>}
      </div>
      {children}
    </section>
  );
}
