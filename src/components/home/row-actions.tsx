"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { ROW_ACTION } from "@/components/tasks/task-row";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { MoreIcon } from "@/components/ui/icons";

type Group = { id: string; name: string };

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/** What the sheet's first option does with the day. */
const WHEN = {
  today: {
    label: "Hacer hoy",
    hint: "Su fecha pasa a hoy y aparece en «Para hoy».",
    icon: (
      <Icon>
        <circle cx="10" cy="10" r="3.2" />
        <path d="M10 2.5V4M10 16v1.5M2.5 10H4M16 10h1.5M4.7 4.7l1.1 1.1M14.2 14.2l1.1 1.1M4.7 15.3l1.1-1.1M14.2 5.8l1.1-1.1" />
      </Icon>
    ),
  },
  untoday: {
    label: "Quitar de hoy",
    hint: "Deja de aparecer en «Para hoy».",
    icon: (
      <Icon>
        <circle cx="10" cy="10" r="3.2" />
        <path d="M10 2.5V4M10 16v1.5M2.5 10H4M16 10h1.5M4.7 15.3l1.1-1.1M14.2 5.8l1.1-1.1M3.5 3.5l13 13" />
      </Icon>
    ),
  },
  tomorrow: {
    label: "Pasar a mañana",
    hint: "Su fecha cambia a mañana.",
    icon: (
      <Icon>
        <path d="M9 16.5H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V10M3 8.5h14M6.5 3v3M13.5 3v3M10.5 14h7M14.5 11l3 3-3 3" />
      </Icon>
    ),
  },
} as const;

const OPTION =
  "flex min-h-14 w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-sunken focus-visible:bg-sunken";

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1 px-2.5 text-[0.75rem] leading-4 font-semibold tracking-wider text-ink uppercase">
      {children}
    </p>
  );
}

/**
 * A row's "⋯" button, opening a sheet that says in words what each option
 * does: plan the day, then (for inbox tasks) the groups it can move to.
 */
export function RowMenu({
  title,
  when,
  groups,
  onMove,
}: {
  /** The task's title, repeated so the sheet says which task it acts on. */
  title: string;
  when: { kind: keyof typeof WHEN; onSelect: () => void }[];
  /** Sorted for display; omit for tasks that already have a group. */
  groups?: Group[];
  onMove?: (group: Group) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const pick = (run: () => void) => () => {
    close();
    run();
  };

  return (
    <>
      <button
        type="button"
        aria-label="Organizar"
        title="Organizar"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={ROW_ACTION}
      >
        <MoreIcon className="size-4.5" />
      </button>
      <BottomSheet open={open} title="Organizar tarea" onClose={close}>
        <p className="mb-4 line-clamp-2 px-2.5 text-ui text-muted">{title}</p>

        <SectionLabel>Cuándo</SectionLabel>
        {when.map(({ kind, onSelect }) => (
          <button
            key={kind}
            type="button"
            onClick={pick(onSelect)}
            className={OPTION}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              {WHEN[kind].icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-ui font-semibold text-ink">
                {WHEN[kind].label}
              </span>
              <span className="block text-meta text-muted">
                {WHEN[kind].hint}
              </span>
            </span>
          </button>
        ))}

        {groups && onMove && (
          <div className="mt-4 border-t border-line pt-4">
            <SectionLabel>Mover a un grupo</SectionLabel>
            {groups.length === 0 ? (
              <Link
                href="/groups"
                className={`${OPTION} text-ui font-semibold text-accent`}
              >
                Crear un grupo
              </Link>
            ) : (
              <div className="flex flex-col gap-px">
                {groups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={pick(() => onMove(group))}
                    className={`${OPTION} min-h-12 text-ink/75 hover:text-ink focus-visible:text-ink`}
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sunken text-ui font-semibold text-muted uppercase"
                    >
                      {group.name.trim().charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-ui">
                      {group.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </BottomSheet>
    </>
  );
}
