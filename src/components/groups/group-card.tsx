"use client";

import Link from "next/link";
import { type CSSProperties, type PointerEvent, useState } from "react";
import type { GroupSummary } from "@/components/group-types";
import { EditGroupDialog } from "@/components/groups/edit-group-dialog";
import { useCountUp } from "@/components/groups/use-count-up";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { MoreIcon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/panel";
import { Popover } from "@/components/ui/popover";
import { handleUnauthenticated } from "@/lib/api-client";

/** Inline on phones; on wide screens a column, so counts line up across rows. */
function GroupStat({
  count,
  label,
  className = "",
}: {
  count: number;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={`tabular md:flex md:w-24 md:flex-col md:items-end ${className}`}
    >
      <span
        className={`font-semibold md:text-section ${count === 0 ? "text-ink md:text-muted" : "text-ink"}`}
      >
        {count}
      </span>{" "}
      {label}
    </span>
  );
}

export function GroupCard({
  group: p,
  enterDelay = 0,
  onUpdated,
  onError,
}: {
  group: GroupSummary;
  /** Milliseconds before the meter starts filling (staggers the grid). */
  enterDelay?: number;
  /** `activeChanged`: whether the action may have changed the active groups. */
  onUpdated: (activeChanged: boolean) => void;
  onError: (message: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const done = p.avgProgress >= 100 && p.taskCount > 0;
  const shown = useCountUp(p.avgProgress, enterDelay);

  async function updateGroup(method: "PATCH" | "DELETE") {
    setPending(true);
    try {
      const response = await fetch(`/api/groups/${p.id}`, {
        method,
        ...(method === "PATCH"
          ? {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ archived: !p.archivedAt }),
            }
          : {}),
      });
      if (handleUnauthenticated(response)) return;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setConfirmDelete(false);
      // Only unarchiving adds to the active groups; archiving is seen from the
      // active tab, which always reloads its own list.
      onUpdated(method === "PATCH");
    } catch {
      onError(
        method === "DELETE"
          ? "No se pudo eliminar el grupo. Inténtalo de nuevo."
          : `No se pudo ${p.archivedAt ? "desarchivar" : "archivar"} el grupo. Inténtalo de nuevo.`,
      );
    } finally {
      setPending(false);
    }
  }

  const empty = p.taskCount === 0;
  const doneCount = p.taskCount - p.openCount;
  const toneClass = empty
    ? "[--tone:var(--line-strong)]"
    : done
      ? "[--tone:var(--status-done)]"
      : "[--tone:var(--accent)]";

  // The spotlight and border highlight follow the cursor through CSS variables
  // set on the panel, without re-rendering.
  function followPointer(e: PointerEvent<HTMLElement>) {
    const panel = e.currentTarget.parentElement;
    if (!panel) return;
    const box = panel.getBoundingClientRect();
    panel.style.setProperty("--mx", `${e.clientX - box.left}px`);
    panel.style.setProperty("--my", `${e.clientY - box.top}px`);
  }

  return (
    <>
      <Panel
        className={`group/card spot-border relative h-full transition-[border-color,box-shadow,translate] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_12px_32px_-16px_color-mix(in_srgb,var(--tone)_55%,transparent)] ${toneClass} ${menuOpen ? "z-20" : ""}`}
      >
        <Link
          href={`/groups/${p.id}`}
          onPointerMove={followPointer}
          className="group relative flex h-full flex-col gap-5 rounded-panel p-4 md:flex-row md:items-center md:pr-14"
        >
          {/* Light that trails the cursor, tinted by the state of the group. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{
              background:
                "radial-gradient(220px circle at var(--mx, 50%) var(--my, 0%), color-mix(in srgb, var(--tone) 14%, transparent), transparent 70%)",
            }}
          />

          {/* Wide screens: the progress ring leads the row. */}
          <div
            role="progressbar"
            aria-label={`Avance de ${p.name}`}
            aria-valuenow={p.avgProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative hidden size-16 shrink-0 items-center justify-center md:flex"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              className="absolute inset-0 size-full -rotate-90 fill-none stroke-5"
            >
              <circle cx="32" cy="32" r="29" className="stroke-line" />
              {shown > 0 && (
                <circle
                  cx="32"
                  cy="32"
                  r="29"
                  pathLength={100}
                  strokeDasharray={`${shown} 100`}
                  strokeLinecap="round"
                  className="stroke-(--tone)"
                />
              )}
            </svg>
            <span
              className={`tabular text-body font-semibold ${done ? "text-status-done" : empty ? "text-muted" : "text-ink"}`}
            >
              {shown}
              <span className="text-meta font-medium text-muted">%</span>
            </span>
          </div>

          <div className="relative flex min-w-0 flex-col gap-1.5 md:flex-1 md:gap-0.5">
            <p className="line-clamp-2 pr-9 text-body leading-snug font-semibold wrap-break-word md:pr-0 md:text-section">
              {p.name}
            </p>
            {p.description && (
              <p className="line-clamp-2 text-meta leading-relaxed text-muted md:line-clamp-1">
                {p.description}
              </p>
            )}
          </div>

          <div className="relative mt-auto flex flex-col gap-2.5 md:mt-0">
            <div className="flex items-end justify-between gap-3">
              <p className="tabular flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-meta text-muted md:flex-nowrap">
                <GroupStat
                  count={p.openCount}
                  label={p.openCount === 1 ? "abierta" : "abiertas"}
                  className={done ? "hidden" : ""}
                />
                <GroupStat
                  count={doneCount}
                  label={doneCount === 1 ? "completada" : "completadas"}
                />
              </p>
              <span
                aria-hidden="true"
                className={`tabular text-section leading-none font-semibold md:hidden ${done ? "text-status-done" : empty ? "text-muted" : "text-ink"}`}
              >
                {shown}
                <span className="ml-0.5 text-meta font-medium text-muted">
                  %
                </span>
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`Avance de ${p.name}`}
              aria-valuenow={p.avgProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="relative h-1 rounded-full bg-line md:hidden"
            >
              {!empty && (
                <div
                  className="animate-line-grow absolute inset-y-0 left-0 rounded-full bg-(--tone)"
                  style={
                    {
                      width: `${p.avgProgress}%`,
                      "--delay": `${enterDelay}ms`,
                    } as CSSProperties
                  }
                />
              )}
            </div>
          </div>
        </Link>
        <div className="absolute top-1.5 right-1 z-20 md:inset-y-0 md:right-2 md:flex md:items-center">
          <Popover open={menuOpen} onClose={() => setMenuOpen(false)}>
            <button
              type="button"
              aria-label={`Opciones de ${p.name}`}
              title={`Opciones de ${p.name}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              disabled={pending}
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex size-11 items-center justify-center rounded-control text-muted transition-[opacity,color] hover:text-ink focus-visible:opacity-100 disabled:opacity-50 aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100"
            >
              <MoreIcon className="size-5" />
            </button>
            {menuOpen && (
              <div
                role="menu"
                aria-label={`Opciones de ${p.name}`}
                className="animate-menu-in absolute top-full right-0 z-30 w-44 rounded-control border border-line-strong bg-raised p-1 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setEditing(true);
                  }}
                  className="flex min-h-11 w-full items-center rounded-control px-3 text-left text-ui hover:bg-sunken"
                >
                  Editar
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    void updateGroup("PATCH");
                  }}
                  className="flex min-h-11 w-full items-center rounded-control px-3 text-left text-ui hover:bg-sunken"
                >
                  {p.archivedAt ? "Desarchivar" : "Archivar"}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmDelete(true);
                  }}
                  className="flex min-h-11 w-full items-center rounded-control px-3 text-left text-ui text-danger hover:bg-danger/10"
                >
                  Eliminar
                </button>
              </div>
            )}
          </Popover>
        </div>
      </Panel>
      {editing && (
        <EditGroupDialog
          group={p}
          onSaved={() => onUpdated(false)}
          onClose={() => setEditing(false)}
        />
      )}
      <ConfirmDialog
        open={confirmDelete}
        title="¿Eliminar este grupo?"
        description={
          <>
            Se borrarán <strong className="text-ink">{p.name}</strong> y todas
            sus tareas y comentarios. No se puede deshacer.
          </>
        }
        confirmLabel="Eliminar grupo"
        pending={pending}
        onConfirm={() => void updateGroup("DELETE")}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
