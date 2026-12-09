"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { CalendarPanel } from "@/components/ui/calendar-panel";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { addDaysUtc, isSameUtcDay, todayUtcMidnight } from "@/lib/calendar";
import { formatDueDateWithWeekday, formatPriority } from "@/lib/format";
import {
  clampProgress,
  PROGRESS_MAX,
  PROGRESS_MIN,
  PROGRESS_STEP,
  progressAtRatio,
} from "@/lib/progress";

const pillClass =
  "inline-flex h-8 shrink-0 items-center rounded-full border border-line-strong bg-raised px-3 text-meta font-medium transition-colors hover:bg-surface";

/* ---------------------------------------------------------------- Avance */

/** Drag or tap along the track; it snaps to each progress step, tinted by the status. */
export function ProgressSlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      type="range"
      aria-label="Avance"
      min={PROGRESS_MIN}
      max={PROGRESS_MAX}
      step={PROGRESS_STEP}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ "--p": value / PROGRESS_MAX } as CSSProperties}
      className="progress-slider"
    />
  );
}

const PROGRESS_SEGMENTS = PROGRESS_MAX / PROGRESS_STEP;

const PROGRESS_KEYS: Record<string, (value: number) => number> = {
  ArrowRight: (v) => v + PROGRESS_STEP,
  ArrowUp: (v) => v + PROGRESS_STEP,
  ArrowLeft: (v) => v - PROGRESS_STEP,
  ArrowDown: (v) => v - PROGRESS_STEP,
  Home: () => PROGRESS_MIN,
  End: () => PROGRESS_MAX,
};

/**
 * One segment per step for a pointer: clicking a segment fills up to it,
 * dragging sweeps across them, and clicking the only filled one clears it.
 * Arrow keys, Home and End work once it has focus.
 */
export function ProgressSegments({
  value,
  onChange,
  focusOnMount = false,
}: {
  value: number;
  onChange: (value: number) => void;
  focusOnMount?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (focusOnMount) ref.current?.focus();
  }, [focusOnMount]);

  function valueAt(clientX: number): number {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return value;
    return progressAtRatio((clientX - rect.left) / rect.width);
  }

  function set(next: number) {
    const clamped = clampProgress(next);
    if (clamped !== value) onChange(clamped);
  }

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Avance"
      aria-valuemin={PROGRESS_MIN}
      aria-valuemax={PROGRESS_MAX}
      aria-valuenow={value}
      aria-valuetext={`${value} %`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = true;
        const next = valueAt(e.clientX);
        set(next === PROGRESS_STEP && value === PROGRESS_STEP ? 0 : next);
      }}
      onPointerMove={(e) => {
        if (dragging.current) set(valueAt(e.clientX));
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
      onKeyDown={(e) => {
        const key = PROGRESS_KEYS[e.key];
        if (!key) return;
        e.preventDefault();
        set(key(value));
      }}
      className="group flex h-7 cursor-pointer touch-none items-center gap-1 rounded-control outline-offset-4 select-none"
    >
      {Array.from({ length: PROGRESS_SEGMENTS }, (_, i) => {
        const filled = (i + 1) * PROGRESS_STEP <= value;
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed, positional segments
            key={i}
            aria-hidden="true"
            className={`h-2.5 flex-1 rounded-full transition-colors duration-150 ${
              filled
                ? "bg-(--tone)"
                : "bg-[color-mix(in_srgb,var(--line-strong)_70%,transparent)] group-hover:bg-line-strong"
            }`}
          />
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ Fecha */

export function DuePicker({
  value,
  onPick,
}: {
  value: string | null;
  onPick: (date: Date) => void;
}) {
  const today = todayUtcMidnight();
  const selected = value ? new Date(value) : null;

  const shortcuts = [
    { label: "Hoy", date: today },
    { label: "Mañana", date: addDaysUtc(today, 1) },
    { label: "En una semana", date: addDaysUtc(today, 7) },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        {shortcuts.map((s) => {
          const active = selected !== null && isSameUtcDay(s.date, selected);
          return (
            <button
              key={s.label}
              type="button"
              aria-pressed={active}
              onClick={() => onPick(s.date)}
              className={`flex flex-col items-center gap-0.5 rounded-xl border px-1 py-2 transition-[background-color,border-color,scale] duration-150 active:scale-[0.97] ${
                active
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line bg-surface hover:border-line-strong hover:bg-sunken"
              }`}
            >
              <span className="text-meta font-semibold">{s.label}</span>
              <span
                className={`tabular text-[0.75rem] leading-4 ${active ? "" : "text-muted"}`}
              >
                {formatDueDateWithWeekday(s.date)}
              </span>
            </button>
          );
        })}
      </div>

      <CalendarPanel
        flat
        selected={selected}
        onSelect={onPick}
        className="w-full"
        bodyClassName="w-full"
      />
    </div>
  );
}

/* -------------------------------------------------------------- Prioridad */

const PRIORITY_STEP = 0.5;

function roundPriority(n: number): number {
  return Math.round(n * 10) / 10;
}

const stepButtonClass =
  "flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition-[color,scale] duration-150 hover:text-ink active:scale-[0.88]";

/** − field +, centred (↑/↓ nudge it too), with an optional `label` above. */
export function PriorityPicker({
  value,
  label,
  onChange,
  onSettle,
  onDone,
  focusOnMount = false,
}: {
  value: number;
  label?: ReactNode;
  /**
   * Fires on every accepted value, typed ones included, so closing the
   * container saves what was typed; the caller decides when to persist.
   */
  onChange: (value: number) => void;
  /** Fires when the user is done typing (blur / Enter). */
  onSettle: () => void;
  /** Enter was pressed: the container can close. */
  onDone?: () => void;
  focusOnMount?: boolean;
}) {
  const [draft, setDraft] = useState(formatPriority(value));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusOnMount) inputRef.current?.focus();
  }, [focusOnMount]);

  function parsed(raw = draft): number | null {
    const n = Number(raw.trim().replace(",", "."));
    return raw.trim() !== "" && Number.isFinite(n) ? roundPriority(n) : null;
  }

  // A popover closes on mousedown outside and unmounts the input before its
  // blur, so waiting for blur to accept the value would lose it.
  function type(raw: string) {
    setDraft(raw);
    const n = parsed(raw);
    if (n !== null) onChange(n);
  }

  function nudge(direction: 1 | -1) {
    const next = roundPriority((parsed() ?? value) + direction * PRIORITY_STEP);
    setDraft(formatPriority(next));
    onChange(next);
  }

  function settle() {
    const n = parsed();
    if (n === null) {
      setDraft(formatPriority(value));
      return;
    }
    setDraft(formatPriority(n));
    onChange(n);
    onSettle();
  }

  return (
    <div className="flex w-full flex-col gap-2">
      {label}
      <div className="flex items-center justify-center gap-1">
        <button
          type="button"
          aria-label="Bajar la prioridad"
          // Keeps focus in the field so typing can carry on after a nudge.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => nudge(-1)}
          className={stepButtonClass}
        >
          <MinusIcon className="size-4" />
        </button>
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          aria-label="Prioridad"
          value={draft}
          onChange={(e) => type(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={settle}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
              onDone?.();
            } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              nudge(e.key === "ArrowUp" ? 1 : -1);
            }
          }}
          className="tabular block h-9 w-16 min-w-0 rounded-control border border-line bg-raised px-2 text-center text-[15px] font-medium text-ink caret-accent transition-[border-color,background-color] outline-none hover:border-line-strong focus:border-line-strong focus:bg-sunken/50 focus-visible:border-line-strong focus-visible:shadow-none"
        />
        <button
          type="button"
          aria-label="Subir la prioridad"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => nudge(1)}
          className={stepButtonClass}
        >
          <PlusIcon className="size-4" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Completar */

/** Offered under the progress control once it reaches 100 %. */
export function CompleteSuggestion({ onComplete }: { onComplete: () => void }) {
  return (
    <div className="animate-menu-in flex items-center justify-between gap-3 border-t border-line pt-3">
      <span className="min-w-0 text-meta text-muted">¿Ya está terminada?</span>
      <button
        type="button"
        onClick={onComplete}
        className="inline-flex h-7 shrink-0 items-center rounded-full bg-status-done px-3 text-meta font-semibold text-accent-ink transition-[background-color,scale] duration-150 hover:bg-status-done/90 active:scale-[0.97]"
      >
        Completar
      </button>
    </div>
  );
}

export function CompletionPicker({
  value,
  onPick,
}: {
  value: string | null;
  onPick: (date: Date) => void;
}) {
  const today = todayUtcMidnight();
  // Nothing is selected until a date is picked; the grid still opens on today.
  const selected = value ? new Date(value) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPick(today)}
          className={pillClass}
        >
          Hoy
        </button>
        <button
          type="button"
          onClick={() => onPick(addDaysUtc(today, -1))}
          className={pillClass}
        >
          Ayer
        </button>
      </div>
      <CalendarPanel
        flat
        selected={selected}
        onSelect={onPick}
        className="w-full"
        bodyClassName="w-full"
      />
    </div>
  );
}
