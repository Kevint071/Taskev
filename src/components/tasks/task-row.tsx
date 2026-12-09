import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_LABELS, type Task } from "@/components/group-types";
import { type BackSource, taskHref } from "@/lib/back-navigation";
import { daysBetweenUtc, todayUtcMidnight } from "@/lib/calendar";
import { formatDueRelative } from "@/lib/format";
import { isActionable } from "@/lib/relevance";
import { isTempId } from "@/lib/sync-queue";

const DUE_TONE = {
  danger: "text-danger",
  accent: "text-accent",
  muted: "text-muted",
} as const;

/**
 * The `<ul>` of rows as one bordered panel. Not clipped, since rows open
 * menus; the first and last row round their own corners.
 */
export const FLAT_TASK_LIST =
  "flex flex-col rounded-panel border border-line bg-raised shadow-panel *:not-last:border-b *:not-last:border-line *:first:rounded-t-[9px] *:last:rounded-b-[9px] dark:border-white/10 dark:bg-[#101217] dark:*:not-last:border-white/10";

/** FLAT_TASK_LIST below `lg`; from `lg` a stack of separate cards. */
export const CARD_TASK_LIST = `${FLAT_TASK_LIST} lg:gap-2 lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none lg:*:rounded-xl lg:*:border lg:*:border-line lg:*:bg-raised lg:*:shadow-panel lg:*:first:rounded-t-xl lg:*:last:rounded-b-xl dark:lg:bg-transparent dark:lg:*:border-white/10 dark:lg:*:bg-[#101217]`;

/**
 * An icon button beside a row: shown while the row is hovered or focused, and
 * always on touch screens, which have no hover.
 */
export const ROW_ACTION =
  "relative z-1 flex size-10 shrink-0 items-center justify-center rounded-lg text-muted opacity-0 transition-[opacity,background-color,color] group-focus-within/row:opacity-100 group-hover/row:opacity-100 hover:bg-line/60 hover:text-ink [@media(hover:none)]:opacity-100";

export type TaskRowTask = Task & { groupName?: string };

/**
 * When a row leaves its list holding the keyboard focus, the neighbouring
 * checkbox takes it, instead of dropping back to the top of the page.
 */
function keepFocus(row: HTMLLIElement | null) {
  return () => {
    const focused = document.activeElement;
    if (!row?.contains(focused) || !focused?.matches(":focus-visible")) return;
    const next = (
      row.nextElementSibling ?? row.previousElementSibling
    )?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    queueMicrotask(() => next?.focus());
  };
}

/**
 * One task: a checkbox, the title and a quiet line with its group, what is
 * holding it back and its due date. Everything else lives in the task detail.
 *
 * The whole row is clickable through the title link's stretched `::after`.
 */
export function TaskRow({
  task,
  now,
  from,
  showGroup = true,
  muted = false,
  completing = false,
  onToggle,
  actions,
}: {
  task: TaskRowTask;
  now: Date;
  from?: BackSource;
  /** Hides the group name, e.g. inside that group's own page. */
  showGroup?: boolean;
  /** A task only being offered, not yet picked. */
  muted?: boolean;
  /** Just checked off and about to leave the list. */
  completing?: boolean;
  onToggle: () => void;
  /** Contextual buttons on the right; see `ROW_ACTION`. */
  actions?: ReactNode;
}) {
  const done = task.status === "completada";
  const checked = done || completing;
  const creating = isTempId(task.id);
  const days = task.dueDate
    ? daysBetweenUtc(new Date(task.dueDate), todayUtcMidnight(now))
    : null;
  const dueTone = checked
    ? "muted"
    : days !== null && days < 0
      ? "danger"
      : days === 0
        ? "accent"
        : "muted";

  const meta = [
    showGroup && task.groupName ? (
      <span key="group" className="truncate">
        {task.groupName}
      </span>
    ) : null,
    !checked && !isActionable(task.status) ? (
      <span key="status" className="shrink-0 font-medium">
        {STATUS_LABELS[task.status]}
      </span>
    ) : null,
    task.dueDate ? (
      <span
        key="due"
        className={`inline-block shrink-0 font-medium tabular first-letter:uppercase ${DUE_TONE[dueTone]}`}
      >
        {formatDueRelative(task.dueDate, now)}
      </span>
    ) : null,
  ].filter((item) => item !== null);

  const title = (
    <span
      className={`line-clamp-2 text-ui font-medium wrap-break-word transition-colors ${checked || muted ? "text-muted" : ""}`}
    >
      {task.title}
    </span>
  );

  return (
    <li
      ref={keepFocus}
      className={`group/row relative flex min-h-13 min-w-0 items-center gap-1 py-3 pr-3 pl-1 transition-colors ${creating ? "animate-rise" : "hover:bg-sunken"} ${completing ? "animate-row-leave pointer-events-none" : ""}`}
    >
      <label className="group/check relative z-1 flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          aria-label={`Completar «${task.title}»`}
          className="peer size-5 cursor-pointer appearance-none rounded-full border-[1.5px] border-control transition-colors group-hover/check:border-status-done checked:border-status-done checked:bg-status-done"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="pointer-events-none absolute size-3.5 text-status-done opacity-0 group-hover/check:opacity-30 peer-checked:text-raised peer-checked:opacity-100"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M4.5 10.5l3.5 3.5 7.5-8"
            pathLength={1}
            className={completing ? "animate-stroke-draw [--dur:180ms]" : ""}
          />
        </svg>
      </label>

      <div className="min-w-0 flex-1">
        {creating ? (
          // A task still being created has no server id to navigate to yet.
          title
        ) : (
          <Link
            href={taskHref(task.groupId, task.id, from)}
            title={task.title}
            className="block after:absolute after:inset-0"
          >
            {title}
          </Link>
        )}
        {(meta.length > 0 || creating) && (
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-meta text-muted">
            {meta.flatMap((item, i) =>
              i === 0
                ? [item]
                : [
                    <span key={`dot-${item.key}`} aria-hidden="true">
                      ·
                    </span>,
                    item,
                  ],
            )}
            {creating && (
              <span
                title="Guardando"
                className="animate-syncing size-1.5 shrink-0 rounded-full bg-accent"
              >
                <span className="sr-only">Guardando</span>
              </span>
            )}
          </div>
        )}
      </div>

      {actions && <div className="flex shrink-0 items-center">{actions}</div>}
    </li>
  );
}
