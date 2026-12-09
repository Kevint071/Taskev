export type Group = {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  isInbox: boolean;
  archivedAt: string | null;
  createdAt: string;
};

export type GroupSummary = Group & {
  openCount: number;
  taskCount: number;
  avgProgress: number;
};

export type Task = {
  id: string;
  groupId: string;
  title: string;
  description: string | null;
  status: "disponible" | "en_curso" | "bloqueada" | "pausada" | "completada";
  progressPct: number;
  priority: string;
  dueDate: string | null;
  completedAt: string | null;
  position: number;
  /** Forced into "Hoy" regardless of relevance; the user's explicit override. */
  pinnedToday: boolean;
  createdAt: string;
  updatedAt: string;
};

export type GlobalTask = Task & {
  groupName: string;
  inbox: boolean;
  blocked: boolean;
  relevance: number | null;
  positionRank: number;
};

export type TaskComment = {
  id: string;
  taskId: string;
  body: string;
  createdAt: string;
};

export type TaskStep = {
  id: string;
  taskId: string;
  title: string;
  done: boolean;
  createdAt: string;
};

export const STATUS_LABELS: Record<Task["status"], string> = {
  disponible: "Disponible",
  en_curso: "En curso",
  bloqueada: "Bloqueada",
  pausada: "Pausada",
  completada: "Completada",
};
