import { type FormEvent, useEffect, useRef, useState } from "react";
import type { TaskStep } from "@/components/group-types";
import {
  CheckIcon,
  CloseIcon,
  GripIcon,
  PlusIcon,
} from "@/components/ui/icons";
import { MAX_TASK_TITLE_LENGTH } from "@/lib/constraints";
import { isTempId } from "@/lib/sync-queue";
import { useDragReorder } from "./use-drag-reorder";

/** The task's checklist; once it has steps, they set the progress. */
export function StepList({
  steps,
  onAdd,
  onToggle,
  onRename,
  onMove,
  onDelete,
  onComplete,
}: {
  steps: TaskStep[];
  onAdd: (title: string) => void;
  onToggle: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onMove: (from: number, to: number) => void;
  onDelete: (id: string) => void;
  /** Offered once every step is done and the task is still open. */
  onComplete?: () => void;
}) {
  const [draft, setDraft] = useState("");
  const { handleProps, rowProps } = useDragReorder(steps.length, onMove);
  const doneCount = steps.filter((s) => s.done).length;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    onAdd(title);
    setDraft("");
  }

  return (
    <section className="flex flex-col gap-2" aria-label="Pasos">
      <h2 className="text-[15px] font-semibold">
        Pasos
        {steps.length > 0 && (
          <span className="tabular ml-1.5 font-normal text-muted">
            {doneCount} de {steps.length}
          </span>
        )}
      </h2>

      {steps.length > 0 && (
        <ul className="flex flex-col">
          {steps.map((step, index) => {
            // Not on the server yet: it can't be changed until it is.
            const pending = isTempId(step.id);
            const { dragging, gliding, ...row } = rowProps(index);
            return (
              <li
                key={step.id}
                {...row}
                className={`group relative flex min-h-11 items-center gap-3 rounded-xl ${
                  pending ? "opacity-70" : ""
                } ${gliding ? "transition-transform duration-150 motion-reduce:transition-none" : ""} ${
                  dragging ? "z-10 select-none bg-raised shadow-lg" : ""
                }`}
              >
                <button
                  type="button"
                  aria-pressed={step.done}
                  aria-label={`Hecho: ${step.title}`}
                  disabled={pending}
                  onClick={() => onToggle(step.id)}
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    step.done
                      ? "border-(--tone) bg-(--tone) text-raised"
                      : "border-line-strong hover:border-(--tone)"
                  }`}
                >
                  {step.done && <CheckIcon className="size-3" />}
                </button>
                <StepTitle
                  step={step}
                  disabled={pending}
                  onRename={(title) => onRename(step.id, title)}
                />
                <button
                  type="button"
                  aria-label={`Mover paso: ${step.title}`}
                  aria-description="Arrastra, o usa las flechas arriba y abajo"
                  disabled={pending}
                  {...handleProps(index)}
                  className={`flex size-9 shrink-0 touch-none items-center justify-center rounded-full text-muted transition-colors hover:bg-line hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 ${
                    dragging ? "cursor-grabbing sm:opacity-100" : "cursor-grab"
                  }`}
                >
                  <GripIcon className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Quitar paso: ${step.title}`}
                  disabled={pending}
                  onClick={() => onDelete(step.id)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-line hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <CloseIcon className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex min-h-11 items-center gap-3"
      >
        <PlusIcon className="size-5 shrink-0 text-muted" />
        <input
          type="text"
          enterKeyHint="done"
          aria-label="Nuevo paso"
          placeholder={
            steps.length === 0
              ? "Añadir un paso; el avance se calculará solo"
              : "Añadir un paso"
          }
          maxLength={MAX_TASK_TITLE_LENGTH}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] leading-6 text-ink caret-accent outline-none placeholder:text-muted focus-visible:shadow-none"
        />
      </form>

      {onComplete && (
        <button
          type="button"
          onClick={onComplete}
          className="inline-flex h-9 w-fit items-center gap-2 rounded-full bg-accent px-4 text-ui font-medium text-accent-ink transition-colors hover:bg-accent/90"
        >
          <CheckIcon className="size-4" />
          Completar tarea
        </button>
      )}
    </section>
  );
}

/** A step's text; clicking it edits in place (Enter saves, Escape cancels). */
function StepTitle({
  step,
  disabled,
  onRename,
}: {
  step: TaskStep;
  disabled: boolean;
  onRename: (title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(step.title);
  const inputRef = useRef<HTMLInputElement>(null);
  // Escape unmounts the focused input, which can still fire its blur.
  const cancelled = useRef(false);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  function finish() {
    setEditing(false);
    const title = draft.trim();
    // An emptied step keeps its old text; removing it is the × button's job.
    if (!cancelled.current && title && title !== step.title) onRename(title);
  }

  const text = `min-w-0 flex-1 text-[15px] leading-6 ${
    step.done ? "text-muted line-through" : "text-ink/85"
  }`;

  if (!editing) {
    return (
      <button
        type="button"
        aria-label={`Editar paso: ${step.title}`}
        disabled={disabled}
        onClick={() => {
          cancelled.current = false;
          setDraft(step.title);
          setEditing(true);
        }}
        className={`${text} cursor-text py-1.5 text-left wrap-break-word`}
      >
        {step.title}
      </button>
    );
  }

  return (
    <input
      ref={inputRef}
      type="text"
      enterKeyHint="done"
      aria-label="Editar paso"
      maxLength={MAX_TASK_TITLE_LENGTH}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={finish}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          cancelled.current = true;
          e.currentTarget.blur();
        }
      }}
      className={`${text} border-b border-accent bg-transparent py-1.5 text-ink outline-none focus-visible:shadow-none`}
    />
  );
}
