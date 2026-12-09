"use client";

import Link from "next/link";
import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { Task } from "@/components/group-types";
import {
  isNewTaskShortcut,
  NEW_TASK_SHORTCUT,
} from "@/components/groups/add-task-form";
import type { LocalTask } from "@/components/task-detail/task-types";
import { PlusIcon } from "@/components/ui/icons";
import { MAX_TASK_TITLE_LENGTH } from "@/lib/constraints";
import { ApiError, type SyncQueue, sendJson, tempId } from "@/lib/sync-queue";

export type QuickCaptureHandle = {
  /** Focuses the field, scrolling it into view. */
  focus: () => void;
  /** Puts a lost title back, unless something else was typed meanwhile. */
  restore: (title: string) => boolean;
};

/**
 * Creates a captured task optimistically. `add` shows it under a temporary id,
 * `saved` receives the server's row and `remove` drops it if the save fails,
 * handing the title back to the field (or naming it in the error).
 */
export function queueCapture({
  queue,
  url,
  title,
  field,
  add,
  saved,
  remove,
}: {
  queue: SyncQueue;
  url: string;
  title: string;
  field: QuickCaptureHandle | null;
  add: (task: LocalTask) => void;
  saved: (key: string, created: Task) => void;
  remove: (key: string) => void;
}) {
  const key = tempId();
  const now = new Date().toISOString();
  add({
    id: key,
    key,
    groupId: "",
    title,
    description: null,
    status: "disponible",
    progressPct: 0,
    priority: "0",
    dueDate: null,
    completedAt: null,
    position: 0,
    pinnedToday: false,
    createdAt: now,
    updatedAt: now,
  });
  queue.create(key, async () => {
    try {
      const created = await sendJson<Task>(url, "POST", { title });
      saved(key, created);
      return created.id;
    } catch (error) {
      remove(key);
      if (field?.restore(title)) throw error;
      const reason =
        error instanceof ApiError
          ? error.message
          : "Sin conexión con el servidor";
      throw new ApiError(
        `${reason}. No se guardó «${title}»`,
        error instanceof ApiError ? error.status : 0,
      );
    }
  });
}

/**
 * The one-line way to add a task: Enter creates and keeps the focus for the
 * next one, Escape lets go, and N brings the focus back from anywhere.
 */
export function QuickCapture({
  ref,
  onCapture,
  detailsHref,
}: {
  ref?: Ref<QuickCaptureHandle>;
  onCapture: (title: string) => void;
  /** The full form, with what is typed so far already in it. */
  detailsHref: (title: string) => string;
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef(value);

  function change(next: string) {
    valueRef.current = next;
    setValue(next);
  }

  useImperativeHandle(ref, () => ({
    focus: () => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ block: "center" });
    },
    restore: (title) => {
      if (valueRef.current.trim() !== "") return false;
      change(title);
      return true;
    },
  }));

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isNewTaskShortcut(event)) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const title = value.trim();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!title) return;
        change("");
        onCapture(title);
      }}
      className="group/capture flex h-12 items-center gap-2 rounded-xl border border-line bg-raised pr-2 pl-3.5 shadow-panel transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15 dark:border-white/10 dark:focus-within:border-accent"
    >
      <PlusIcon className="size-4 shrink-0 text-muted transition-colors group-focus-within/capture:text-accent" />
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") event.currentTarget.blur();
        }}
        aria-label="Apuntar una tarea"
        aria-keyshortcuts={NEW_TASK_SHORTCUT.toUpperCase()}
        placeholder="Apunta algo…"
        maxLength={MAX_TASK_TITLE_LENGTH}
        enterKeyHint="done"
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent text-body text-ink caret-accent outline-none placeholder:text-muted focus-visible:shadow-none"
      />
      {title && (
        <>
          <span
            aria-hidden="true"
            className="hidden h-5 shrink-0 items-center rounded-[5px] border border-line px-1.5 text-[0.75rem] font-semibold text-muted md:inline-flex"
          >
            ↵
          </span>
          <Link
            href={detailsHref(title)}
            aria-label="Más detalles"
            title="Más detalles"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 4h4v4M16 4l-5 5M8 16H4v-4M4 16l5-5" />
            </svg>
          </Link>
        </>
      )}
    </form>
  );
}
