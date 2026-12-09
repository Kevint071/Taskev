import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { TrashIcon } from "@/components/ui/icons";
import { useMediaQuery } from "@/components/ui/use-media-query";
import {
  CompleteSuggestion,
  CompletionPicker,
  DuePicker,
  PriorityPicker,
  ProgressSegments,
  ProgressSlider,
} from "./task-pickers";

/** Each property opens its own contextual sheet instead of sitting on the page as an input. */
export type SheetKey = "due" | "priority" | "progress" | "completion";

/** Properties edited in a popover under their chip on wider screens. */
export type InlineKey = Extract<SheetKey, "progress" | "priority">;

const SHEET_TITLES: Record<SheetKey, string> = {
  due: "Fecha",
  priority: "Prioridad",
  progress: "Avance",
  completion: "¿Cuándo se completó?",
};

// Where the bottom sheet stops rising from the bottom edge (its `sm:` styles).
const WIDE_QUERY = "(min-width: 640px)";

function isInlineKey(key: SheetKey): key is InlineKey {
  return key === "progress" || key === "priority";
}

/**
 * Which sheet is shown. `sheet` outlives `open` so the title doesn't blank
 * while it closes. On wider screens progress and priority open as `inline`
 * popovers under their chips instead, and the sheet stays closed.
 */
export function usePropertySheet() {
  const [sheet, setSheet] = useState<SheetKey>("due");
  const [open, setOpen] = useState(false);
  const wide = useMediaQuery(WIDE_QUERY);
  const inline = wide && open && isInlineKey(sheet) ? sheet : null;

  return {
    sheet,
    open,
    wide,
    inline,
    sheetOpen: open && !inline,
    show: (next: SheetKey) => {
      setSheet(next);
      setOpen(true);
    },
    hide: () => setOpen(false),
  };
}

/** Progress in a popover: the value, its segments and, at 100 %, the offer to complete. */
export function ProgressPopoverEditor({
  value,
  onChange,
  onComplete,
}: {
  value: number;
  onChange: (value: number) => void;
  /** Offers to complete the task when provided (progress is full). */
  onComplete?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span className="text-meta font-medium text-muted">Avance</span>
        <span
          aria-hidden="true"
          className="tabular text-[22px] leading-7 font-semibold tracking-[-0.02em]"
        >
          {value}
          <span className="text-muted"> %</span>
        </span>
      </div>
      <ProgressSegments value={value} onChange={onChange} focusOnMount />
      <div
        aria-hidden="true"
        className="tabular -mt-1.5 flex justify-between text-[0.75rem] text-muted"
      >
        <span>0</span>
        <span>50</span>
        <span>100</span>
      </div>
      {onComplete && <CompleteSuggestion onComplete={onComplete} />}
    </div>
  );
}

/** Priority in a popover: its label above the number field. */
export function PriorityPopoverEditor({
  value,
  onChange,
  onSettle,
  onDone,
}: {
  value: number;
  onChange: (value: number) => void;
  onSettle: () => void;
  onDone: () => void;
}) {
  return (
    <PriorityPicker
      value={value}
      label={
        <span className="text-center text-meta font-medium text-muted">
          Prioridad
        </span>
      }
      onChange={onChange}
      onSettle={onSettle}
      onDone={onDone}
      focusOnMount
    />
  );
}

/** Bottom sheet with the picker for one task property at a time. */
export function TaskPropertySheet({
  sheet,
  open,
  dueDate,
  priority,
  progressPct,
  completedAt,
  canMarkComplete,
  onClose,
  onPickDue,
  onPriorityChange,
  onPrioritySettle,
  onProgressChange,
  onPickCompletion,
  onMarkComplete,
}: {
  sheet: SheetKey;
  open: boolean;
  dueDate: string | null;
  priority: number;
  progressPct: number;
  completedAt: string | null;
  /** Progress is full but the task is not marked done yet. */
  canMarkComplete: boolean;
  onClose: () => void;
  onPickDue: (date: Date | null) => void;
  onPriorityChange: (priority: number) => void;
  onPrioritySettle: () => void;
  onProgressChange: (progressPct: number) => void;
  onPickCompletion: (date: Date) => void;
  onMarkComplete: () => void;
}) {
  return (
    <BottomSheet
      open={open}
      title={SHEET_TITLES[sheet]}
      onClose={onClose}
      action={
        sheet === "due" &&
        dueDate && (
          <button
            type="button"
            aria-label="Quitar fecha"
            title="Quitar fecha"
            onClick={() => onPickDue(null)}
            className="flex size-9 items-center justify-center rounded-full text-danger transition-colors hover:bg-danger/10"
          >
            <TrashIcon className="size-4.5" />
          </button>
        )
      }
    >
      {open && sheet === "due" && (
        <DuePicker value={dueDate} onPick={onPickDue} />
      )}
      {open && sheet === "priority" && (
        <div className="mx-auto w-full max-w-80 pt-2 pb-2">
          <PriorityPicker
            value={priority}
            onChange={onPriorityChange}
            onSettle={onPrioritySettle}
            onDone={onClose}
          />
        </div>
      )}
      {open && sheet === "progress" && (
        <div className="flex flex-col gap-2 pb-2">
          <p
            aria-live="polite"
            className="tabular text-center text-[40px] leading-11 font-semibold tracking-[-0.03em]"
          >
            {progressPct}
            <span className="text-muted">%</span>
          </p>
          <ProgressSlider value={progressPct} onChange={onProgressChange} />
          {canMarkComplete && (
            <div className="mt-1">
              <CompleteSuggestion onComplete={onMarkComplete} />
            </div>
          )}
        </div>
      )}
      {open && sheet === "completion" && (
        <CompletionPicker value={completedAt} onPick={onPickCompletion} />
      )}
    </BottomSheet>
  );
}
