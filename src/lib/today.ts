import {
  compareByRelevance,
  computeRelevance,
  isActionable,
} from "./relevance";

export const SUGGESTIONS_LIMIT = 3;
export const UPCOMING_LIMIT = 5;

/**
 * Due dates are stored as UTC midnight of the chosen calendar day, so "today"
 * is the calendar day of `now` expressed the same way.
 */
export function startOfDayKey(now: Date): number {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Picking a task for today also dates it today. Dropping it clears a date of
 * today too, or the task would stay in "Para hoy" for being due.
 */
export function pinPatch(
  pinned: boolean,
  dueDate: string | null,
  todayKey: number,
): { pinnedToday: boolean; dueDate?: string | null } {
  if (pinned) {
    return { pinnedToday: true, dueDate: new Date(todayKey).toISOString() };
  }
  return dueDate !== null && Date.parse(dueDate) === todayKey
    ? { pinnedToday: false, dueDate: null }
    : { pinnedToday: false };
}

export type PlanTask = {
  status: string;
  /** ISO string of a UTC-midnight day, as the API serializes it. */
  dueDate: string | null;
  /** Same format as `dueDate`. */
  completedAt: string | null;
  /** ISO timestamp. */
  createdAt: string;
  pinnedToday: boolean;
  /** Sits in the user's inbox. */
  inbox: boolean;
  priority: string | number;
  progressPct: number;
  /** Spot in its group's manual order, 0 (first) to 1 (last). */
  positionRank?: number;
};

export type TodayPlan<T> = {
  /** Pinned, due today or overdue: what "Para hoy" holds. */
  planned: T[];
  /** Offered only while `planned` is empty. */
  suggestions: T[];
  /** The next most relevant group tasks after `suggestions`: "Próximas". */
  upcoming: T[];
  /** Open inbox tasks not already planned: "Por ordenar". */
  inbox: T[];
  completedToday: number;
};

/**
 * Splits the open tasks into the sections of "Hoy". `todayKey` is the viewer's
 * calendar day as UTC midnight. `planned` lists overdue tasks first, oldest
 * first, then the rest by relevance. Suggestions are workable tasks from the
 * groups only: inbox ones are already on screen under "Por ordenar".
 */
export function buildTodayPlan<T extends PlanTask>(
  tasks: T[],
  todayKey: number,
): TodayPlan<T> {
  const today = new Date(todayKey);
  const open = tasks
    .filter((task) => task.status !== "completada")
    .map((task) => {
      const due = task.dueDate ? new Date(task.dueDate) : null;
      return {
        task,
        due: due?.getTime() ?? null,
        relevance: computeRelevance(Number(task.priority), due, today),
        progressPct: task.progressPct,
        positionRank: task.positionRank,
      };
    });
  type Entry = (typeof open)[number];

  const overdueAt = (entry: Entry) =>
    entry.due !== null && entry.due < todayKey ? entry.due : null;

  const planned = open
    .filter(
      ({ task, due }) => task.pinnedToday || (due !== null && due <= todayKey),
    )
    .sort((a, b) => {
      const x = overdueAt(a);
      const y = overdueAt(b);
      if (x !== null && y !== null) return x - y || compareByRelevance(a, b);
      if (x !== null || y !== null) return x !== null ? -1 : 1;
      return compareByRelevance(a, b);
    });

  // Workable group tasks not already planned, most relevant first.
  const ranked = open
    .filter(
      ({ task, due }) =>
        !task.inbox &&
        isActionable(task.status) &&
        !task.pinnedToday &&
        (due === null || due > todayKey),
    )
    .sort(compareByRelevance);
  const suggestions =
    planned.length > 0 ? [] : ranked.slice(0, SUGGESTIONS_LIMIT);
  const upcoming = ranked.slice(
    suggestions.length,
    suggestions.length + UPCOMING_LIMIT,
  );

  const inbox = open
    .filter(
      ({ task, due }) =>
        // One already due is in `planned`; it must not show twice.
        task.inbox && !task.pinnedToday && (due === null || due > todayKey),
    )
    .sort(
      (a, b) => Date.parse(b.task.createdAt) - Date.parse(a.task.createdAt),
    );

  const completedToday = tasks.filter(
    (task) =>
      task.status === "completada" &&
      task.completedAt !== null &&
      Date.parse(task.completedAt) === todayKey,
  ).length;

  const unwrap = (entries: Entry[]) => entries.map((entry) => entry.task);
  return {
    planned: unwrap(planned),
    suggestions: unwrap(suggestions),
    upcoming: unwrap(upcoming),
    inbox: unwrap(inbox),
    completedToday,
  };
}
