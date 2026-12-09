import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { STATUS_LABELS, type Task } from "@/components/group-types";
import { type StatusChange, StatusMenu } from "@/components/tasks/status-menu";
import { CalendarIcon, CheckIcon, FlagIcon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/popover";
import { StatusDot } from "@/components/ui/status-badge";
import {
  formatDueDate,
  formatDueDateForTaskChip,
  formatPriority,
} from "@/lib/format";
import { progressEditBlock } from "@/lib/progress";
import { PropertyChip } from "./property-chip";
import type { InlineKey, SheetKey } from "./task-property-sheet";

/** Popover editors for progress and priority, used on wider screens. */
export type InlineEditors = {
  open: InlineKey | null;
  onClose: () => void;
  progress: ReactNode;
  priority: ReactNode;
};

/**
 * The pills under the title: status, due date, progress, priority and, once
 * done, when it finished. Each opens its own sheet (status opens a menu); with
 * `inline`, progress and priority open a popover under their chip instead.
 */
export function TaskPropertyChips({
  status,
  progressPct,
  priority,
  dueDate,
  completedAt,
  overdue = false,
  onStatusChange,
  onComplete,
  onBlocked,
  onOpenSheet,
  inline,
  progressFromSteps = false,
}: {
  status: Task["status"];
  progressPct: number;
  priority: number;
  dueDate: string | null;
  completedAt: string | null;
  overdue?: boolean;
  onStatusChange: (change: StatusChange) => void;
  /** Picking "completada" in the status menu. */
  onComplete: () => void;
  onBlocked: (message: string) => void;
  onOpenSheet: (sheet: SheetKey) => void;
  inline?: InlineEditors;
  /** The task has steps, so its progress can't be set by hand. */
  progressFromSteps?: boolean;
}) {
  const done = status === "completada";

  /** Opens `key`, or closes it when its popover is already open. */
  function toggle(key: InlineKey) {
    if (inline?.open === key) inline.onClose();
    else onOpenSheet(key);
  }

  /** The chip's wrapper: a popover anchor when editors are inline. */
  function anchor(key: InlineKey, chip: ReactNode) {
    if (!inline) return <div className="max-w-full rounded-full">{chip}</div>;
    const open = inline.open === key;
    return (
      <Popover
        open={open}
        onClose={inline.onClose}
        className={`max-w-full rounded-full ${open ? "z-50" : ""}`}
      >
        {chip}
        {open && (
          <InlinePanel
            label={key === "progress" ? "Avance" : "Prioridad"}
            // Priority is a compact stepper, centred under its chip.
            centered={key === "priority"}
          >
            {inline[key]}
          </InlinePanel>
        )}
      </Popover>
    );
  }

  return (
    <section
      aria-label="Detalles"
      className="flex flex-wrap items-center gap-2"
    >
      <div className="max-w-full rounded-full">
        <StatusMenu
          status={status}
          progressPct={progressPct}
          completedAt={completedAt}
          onChange={onStatusChange}
          onComplete={onComplete}
          onBlocked={onBlocked}
          trigger={({ open, toggle }) => (
            <PropertyChip
              label={`Estado: ${STATUS_LABELS[status]}`}
              icon={<StatusDot status={status} />}
              tone="var(--tone)"
              appearance="select"
              expanded={open}
              onClick={toggle}
            >
              {STATUS_LABELS[status]}
            </PropertyChip>
          )}
        />
      </div>

      <div className="max-w-full rounded-full">
        <PropertyChip
          label={
            dueDate
              ? `Fecha: ${formatDueDateForTaskChip(dueDate)}`
              : "Fecha: sin fecha"
          }
          icon={<CalendarIcon className="text-current" />}
          tone={overdue ? "var(--danger)" : undefined}
          appearance="quiet"
          onClick={() => onOpenSheet("due")}
        >
          {dueDate ? (
            <span className="truncate">
              {formatDueDateForTaskChip(dueDate)}
            </span>
          ) : (
            <span className="font-normal text-muted">Sin fecha</span>
          )}
        </PropertyChip>
      </div>

      {anchor(
        "progress",
        <PropertyChip
          label={`Avance: ${progressPct} %`}
          icon={
            <span
              aria-hidden="true"
              style={{
                background: `conic-gradient(var(--tone) ${progressPct}%, var(--line-strong) 0)`,
              }}
              className="flex size-4 shrink-0 items-center justify-center rounded-full"
            >
              <span className="size-2 rounded-full bg-raised" />
            </span>
          }
          appearance="quiet"
          expanded={inline ? inline.open === "progress" : undefined}
          onClick={() => {
            const blocked = progressFromSteps
              ? "El avance sale de los pasos: márcalos al terminarlos."
              : progressEditBlock(status);
            if (blocked) onBlocked(blocked);
            else toggle("progress");
          }}
        >
          <span className="tabular">{progressPct} %</span>
        </PropertyChip>,
      )}

      {anchor(
        "priority",
        <PropertyChip
          label={`Prioridad: ${formatPriority(priority)}`}
          icon={<FlagIcon className="text-current" />}
          appearance="quiet"
          expanded={inline ? inline.open === "priority" : undefined}
          onClick={() => toggle("priority")}
        >
          <span className="tabular">{formatPriority(priority)}</span>
        </PropertyChip>,
      )}

      {done && completedAt && (
        <div className="max-w-full rounded-full">
          <PropertyChip
            label={`Finalizada el ${formatDueDate(completedAt)}`}
            icon={<CheckIcon className="text-current" />}
            appearance="quiet"
            onClick={() => onOpenSheet("completion")}
          >
            Finalizada el {formatDueDate(completedAt)}
          </PropertyChip>
        </div>
      )}
    </section>
  );
}

/**
 * The floating panel under a chip. A `centered` one is placed once, on open:
 * the chip widens while its value is typed (2 → 2,5), and re-centring on it
 * would make the panel drift.
 */
function InlinePanel({
  label,
  centered,
  children,
}: {
  label: string;
  centered: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState<number>();

  useLayoutEffect(() => {
    const panel = ref.current;
    const chip = panel?.parentElement;
    if (!centered || !panel || !chip) return;
    setLeft((chip.offsetWidth - panel.offsetWidth) / 2);
  }, [centered]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      className={`animate-menu-in absolute top-full z-50 mt-1.5 max-w-[calc(100vw-32px)] rounded-panel border border-line-strong bg-raised shadow-lg ${
        centered ? "w-max p-3" : "left-0 w-64 p-3.5"
      }`}
      style={{
        backgroundColor: "var(--raised)",
        left: centered ? left : undefined,
        transformOrigin: centered ? "top center" : undefined,
      }}
    >
      {children}
    </div>
  );
}
