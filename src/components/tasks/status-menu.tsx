"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { STATUS_LABELS, type Task } from "@/components/group-types";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CheckIcon, RefreshIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { Popover } from "@/components/ui/popover";
import { STATUS_DOT } from "@/components/ui/status-badge";
import { useMenuPlacement } from "@/components/ui/use-menu-placement";
import { formatDueDate } from "@/lib/format";
import { statusTransition } from "@/lib/progress";

const STATUS_ORDER = Object.keys(STATUS_LABELS) as Task["status"][];

export type StatusChange = {
  status: Task["status"];
  completedAt: string | null;
  /** Only set when the change also resets progress (back to "disponible"). */
  progressPct?: number;
};

export type StatusMenuTrigger = {
  open: boolean;
  toggle: () => void;
};

/**
 * The status dropdown of the task detail and the new task form. It owns the
 * transition rules: "completada" is handed to the caller, and going back to
 * "disponible" with leftover progress asks to reset it.
 */
export function StatusMenu({
  status,
  progressPct,
  completedAt,
  onChange,
  onComplete,
  onBlocked,
  trigger,
}: {
  status: Task["status"];
  progressPct: number;
  completedAt: string | null;
  onChange: (change: StatusChange) => void;
  /** Picking "completada". */
  onComplete: () => void;
  onBlocked: (message: string) => void;
  trigger: (props: StatusMenuTrigger) => ReactNode;
}) {
  const [open, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const placement = useMenuPlacement(open, anchorRef, menuRef);

  function pick(next: Task["status"]) {
    setMenuOpen(false);
    const transition = statusTransition(next, {
      status,
      progressPct,
      completedAt,
    });
    switch (transition.kind) {
      case "none":
        return;
      case "blocked":
        onBlocked(transition.message);
        return;
      case "complete":
        onComplete();
        return;
      case "confirmReset":
        setConfirmReset(true);
        return;
      case "apply":
        onChange({ status: next, completedAt: null });
    }
  }

  return (
    <>
      <Popover
        open={open}
        onClose={() => setMenuOpen(false)}
        className={open ? "z-50" : ""}
      >
        {open && (
          // Swallows the outside click so it can't reach a row link underneath.
          <button
            type="button"
            aria-label="Cerrar menú de estados"
            tabIndex={-1}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-0 cursor-default bg-transparent"
          />
        )}
        <div ref={anchorRef} className="relative z-10">
          {trigger({ open, toggle: () => setMenuOpen(!open) })}
          {open && (
            <Menu
              ref={menuRef}
              aria-label="Cambiar estado"
              onClose={() => setMenuOpen(false)}
              className={`animate-menu-in pointer-events-auto absolute left-0 z-50 m-0 flex min-w-44 flex-col gap-0.5 rounded-control border border-line-strong bg-raised p-1 shadow-lg ${
                placement === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5"
              }`}
              style={{
                backgroundColor: "var(--raised)",
                transformOrigin:
                  placement === "top" ? "bottom left" : undefined,
              }}
            >
              {STATUS_ORDER.map((s) => {
                const current = status === s;
                return (
                  <button
                    key={s}
                    type="button"
                    role="menuitemradio"
                    aria-checked={current}
                    onClick={() => pick(s)}
                    className={`flex min-h-9 w-full items-center gap-2 rounded-control px-2.5 text-left text-meta transition-colors ${
                      current
                        ? "bg-sunken font-semibold text-ink"
                        : "text-ink hover:bg-sunken"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-2.5 shrink-0 rounded-full ${STATUS_DOT[s]}`}
                    />
                    <span className="min-w-0 flex-1">{STATUS_LABELS[s]}</span>
                    {current && <CheckIcon className="size-4 text-accent" />}
                  </button>
                );
              })}
            </Menu>
          )}
        </div>
      </Popover>

      {confirmReset && (
        <ConfirmDialog
          open
          tone="warning"
          icon={<RefreshIcon className="size-4" />}
          layout="compact"
          alwaysAnimate
          title="¿Volver a disponible?"
          description={
            <ResetSummary progressPct={progressPct} completedAt={completedAt} />
          }
          body={
            progressPct > 0 && (
              <ProgressTween
                from={progressPct}
                to={0}
                tone="var(--status-progress)"
              />
            )
          }
          confirmLabel="Reiniciar"
          onConfirm={() => {
            setConfirmReset(false);
            onChange({
              status: "disponible",
              completedAt: null,
              progressPct: 0,
            });
          }}
          onClose={() => setConfirmReset(false)}
        />
      )}
    </>
  );
}

// The tween waits for the dialog to settle in, then eases slowly enough to
// follow. Driven from JS so it plays even with reduced motion turned on.
const TWEEN_DELAY_MS = 550;
const TWEEN_DURATION_MS = 1500;

// Accelerates into the end instead of easing out: an ease-out crawls through
// the last fraction of a percent, leaving a sliver of bar hanging at the end.
function easeInSine(t: number): number {
  return 1 - Math.cos((t * Math.PI) / 2);
}

/** How far the tween has gone, as an eased fraction (0 → 1). */
function useTween(): number {
  const [done, setDone] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now() + TWEEN_DELAY_MS;
    const tick = (time: number) => {
      const t = Math.min(Math.max((time - start) / TWEEN_DURATION_MS, 0), 1);
      // Snap the end: easeInSine(1) is ~1e-16 short of 1, which would round
      // a drain up to 1 % instead of 0.
      setDone(t < 1 ? easeInSine(t) : 1);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return done;
}

/** One line on what the reset undoes: the progress, and the completion date if set. */
function ResetSummary({
  progressPct,
  completedAt,
}: {
  progressPct: number;
  completedAt: string | null;
}) {
  const lead =
    progressPct > 0
      ? "El avance vuelve a 0 %"
      : "La tarea vuelve a empezar desde cero";
  if (!completedAt) return <p>{lead}.</p>;
  return (
    <p>
      {lead} y se quita la fecha de finalización (
      <span className="text-ink">{formatDueDate(completedAt)}</span>).
    </p>
  );
}

/** A slim bar in `tone` with its percentage easing from `from` to `to`. */
function ProgressTween({
  from,
  to,
  tone,
}: {
  from: number;
  to: number;
  tone: string;
}) {
  const width = from + (to - from) * useTween();
  // Round toward the start so the label only reaches `to` with the bar.
  const label = to < from ? Math.ceil(width) : Math.floor(width);

  return (
    <div className="flex items-center gap-2.5">
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        {/* The ground given up (or still to cover) stays faintly visible. */}
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[color-mix(in_srgb,var(--tween)_22%,transparent)]"
          style={
            {
              width: `${Math.max(from, to)}%`,
              "--tween": tone,
            } as CSSProperties
          }
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${width}%`, backgroundColor: tone }}
        />
      </div>
      <span className="tabular w-10 text-right text-meta font-semibold">
        {label} %
      </span>
    </div>
  );
}
