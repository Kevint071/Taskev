"use client";

import type { ComponentType, CSSProperties } from "react";
import type { GroupSummary } from "@/components/group-types";
import { GroupGridSkeleton } from "@/components/groups/group-grid";
import { useCountUp } from "@/components/groups/use-count-up";
import {
  CalendarIcon,
  LayersIcon,
  ProgressGaugeIcon,
} from "@/components/ui/icons";
import { Bone } from "@/components/ui/panel";

function Stat({
  icon: Icon,
  tone,
  value,
  suffix,
  label,
  shortLabel,
  delay,
  fill,
}: {
  icon: ComponentType<{ className?: string }>;
  /** CSS color of the icon and the bar. */
  tone: string;
  value: number;
  suffix?: string;
  label: string;
  /** Label on phones, where the cell is too narrow for the full one. */
  shortLabel: string;
  delay: number;
  /** Percentage of the bar along the cell's bottom edge, phones only. */
  fill?: number;
}) {
  const shown = useCountUp(value, delay + 250, 900);
  return (
    <div
      className="relative min-w-0 px-3.5 py-3 sm:px-5 sm:py-3.5"
      style={{ "--tone": tone } as CSSProperties}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex items-center gap-1.5 text-meta text-muted">
          <span
            className="animate-dot-pop flex shrink-0 text-(--tone)"
            style={{ "--delay": `${delay + 150}ms` } as CSSProperties}
          >
            <Icon className="size-3.5" />
          </span>
          <span className="truncate sm:hidden">{shortLabel}</span>
          <span className="hidden truncate sm:inline">{label}</span>
        </p>
        <p className="tabular text-section leading-7 font-semibold text-ink">
          {shown}
          {suffix && (
            <span className="ml-0.5 text-ui font-medium text-muted">
              {suffix}
            </span>
          )}
        </p>
      </div>
      {fill !== undefined && (
        <span
          aria-hidden="true"
          className="animate-line-grow absolute bottom-0 left-0 h-0.5 rounded-r-full bg-(--tone) sm:hidden"
          style={
            {
              width: `${fill}%`,
              "--delay": `${delay + 250}ms`,
            } as CSSProperties
          }
        />
      )}
    </div>
  );
}

/** Three figures that sum up the active groups, above the grid. */
export function GroupsOverview({ groups }: { groups: GroupSummary[] }) {
  const open = groups.reduce((sum, g) => sum + g.openCount, 0);
  const withTasks = groups.filter((g) => g.taskCount > 0);
  const average = withTasks.length
    ? Math.round(
        withTasks.reduce((sum, g) => sum + g.avgProgress, 0) / withTasks.length,
      )
    : 0;

  return (
    <div
      data-motion-ok=""
      className="animate-rise relative grid grid-cols-3 divide-x divide-line overflow-hidden rounded-panel border border-line bg-raised shadow-panel"
    >
      <Stat
        icon={LayersIcon}
        tone="var(--accent)"
        value={groups.length}
        label="Grupos activos"
        shortLabel="Grupos"
        delay={0}
      />
      <Stat
        icon={CalendarIcon}
        tone="var(--status-paused)"
        value={open}
        label="Tareas abiertas"
        shortLabel="Abiertas"
        delay={70}
      />
      <Stat
        icon={ProgressGaugeIcon}
        tone="var(--status-done)"
        value={average}
        suffix="%"
        label="Avance medio"
        shortLabel="Avance"
        delay={140}
        fill={average}
      />
    </div>
  );
}

/** Whole-page placeholder for the first load: title, overview, tabs and cards. */
export function GroupsPageSkeleton() {
  return (
    <div aria-busy="true" data-motion-ok="" className="contents">
      <Bone className="h-8.5 w-36 rounded-md" />
      <GroupsOverviewSkeleton />
      <section className="flex flex-col gap-5 max-md:pb-20">
        {/* Phones: two equal tabs across the row; wide screens: tabs at the
            start and the "Nuevo grupo" action at the end. */}
        <div
          aria-hidden="true"
          className="relative flex h-11 gap-1 md:h-12 md:gap-2"
        >
          {["w-16", "w-20"].map((width) => (
            <div
              key={width}
              className="flex flex-1 items-center justify-center md:flex-none md:px-2.5"
            >
              <Bone className={`h-4 ${width} rounded-sm`} />
            </div>
          ))}
          <div className="absolute inset-y-0 right-0 hidden items-center md:flex">
            <Bone className="h-9 w-32 rounded-control" />
          </div>
        </div>
        <GroupGridSkeleton />
      </section>
      {/* Phone floating button, where the real one will appear. */}
      <Bone className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-10 size-14 rounded-full md:hidden" />
    </div>
  );
}

/** Same footprint as the overview while the groups load, so nothing jumps. */
export function GroupsOverviewSkeleton() {
  return (
    <div
      aria-hidden="true"
      data-motion-ok=""
      className="grid h-16.25 grid-cols-3 divide-x divide-line overflow-hidden rounded-panel border border-line bg-raised shadow-panel"
    >
      {["groups", "open", "average"].map((cell) => (
        <div
          key={cell}
          className="flex min-w-0 flex-col justify-center gap-2 px-3.5 sm:px-5"
        >
          <Bone className="h-3 w-14 rounded-sm" />
          <Bone className="h-5 w-10 rounded-sm" />
        </div>
      ))}
    </div>
  );
}
