import Link from "next/link";
import { PlusIcon } from "@/components/ui/icons";

/** Shortcut that jumps to the quick capture field. */
export const NEW_TASK_SHORTCUT = "n";

/** Where a group's new tasks are written, with every field at hand. */
export function newTaskHref(groupId: string, title?: string): string {
  const base = `/groups/${groupId}/tasks/new`;
  return title ? `${base}?title=${encodeURIComponent(title)}` : base;
}

/** Desktop entry point to the full form, placed beside the group title. */
export function NewTaskButton({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="group hidden h-9 shrink-0 items-center gap-2 rounded-full bg-accent px-3.5 font-medium text-accent-ink shadow-sm shadow-accent/25 transition-[background-color,box-shadow,transform] hover:bg-accent/90 hover:shadow-md hover:shadow-accent/30 active:scale-[0.97] md:inline-flex"
    >
      <PlusIcon className="size-4 transition-transform duration-200 group-hover:rotate-90" />
      Nueva tarea
    </Link>
  );
}

/** Phone entry point, floating above the tab bar: jumps to the capture field. */
export function NewTaskFab({ onPress }: { onPress: () => void }) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label="Nueva tarea"
      className="animate-fab-in fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-10 flex size-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-lg shadow-accent/35 ring-4 ring-surface transition-transform active:scale-90 md:hidden"
    >
      <PlusIcon className="size-6" />
    </button>
  );
}

/** Whether a keydown should go to the capture field rather than where it was typed. */
export function isNewTaskShortcut(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== NEW_TASK_SHORTCUT) return false;
  if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) {
    return false;
  }
  const target = event.target as HTMLElement | null;
  return !target?.closest(
    "input:not([type='checkbox']), textarea, select, [contenteditable=''], [contenteditable='true'], dialog, [role='dialog']",
  );
}
