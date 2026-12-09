import type { ReactNode } from "react";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-panel border border-line bg-raised shadow-panel ${className}`}
    >
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-page font-semibold">{title}</h1>
        {description && (
          <p className="mt-1 max-w-prose text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
  compact = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  /** For a section of a page rather than the whole page. */
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-start rounded-panel border border-dashed border-line-strong ${compact ? "gap-0.5 px-4 py-4" : "gap-2 px-6 py-8"}`}
    >
      <p className={`font-medium ${compact ? "text-ui" : "text-body"}`}>
        {title}
      </p>
      {description && <p className="max-w-prose text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** One placeholder shape of a skeleton; size and radius come from `className`. */
export function Bone({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-skeleton bg-line ${className}`}
    />
  );
}

export function LoadingRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" data-motion-ok="">
      <span className="sr-only">Cargando</span>
      {Array.from({ length: rows }, (_, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
          key={i}
          className="h-12 animate-skeleton rounded-panel bg-line"
        />
      ))}
    </div>
  );
}
