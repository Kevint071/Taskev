import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash").notNull(),
  /** AES-256-GCM ciphertext of the user's own Gemini key; see lib/ai/crypto. */
  geminiApiKeyEncrypted: text("gemini_api_key_encrypted"),
  /** Same scheme as the Gemini key, for Groq. */
  groqApiKeyEncrypted: text("groq_api_key_encrypted"),
  /** Same scheme as the Gemini key, for OpenRouter. */
  openrouterApiKeyEncrypted: text("openrouter_api_key_encrypted"),
  /** Same scheme as the Gemini key, for the user's GitHub Copilot token. */
  copilotApiKeyEncrypted: text("copilot_api_key_encrypted"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const groups = pgTable(
  "groups",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    /** The user's implicit "Bandeja": holds quick captures, never listed as a group. */
    isInbox: boolean("is_inbox").notNull().default(false),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("groups_one_inbox_per_user")
      .on(table.userId)
      .where(sql`${table.isInbox}`),
  ],
);

export const taskStatusEnum = pgEnum("task_status", [
  "disponible",
  "en_curso",
  "bloqueada",
  "pausada",
  "completada",
]);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    status: taskStatusEnum("status").notNull().default("disponible"),
    progressPct: integer("progress_pct").notNull().default(0),
    priority: numeric("priority", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    position: doublePrecision("position").notNull(),
    /** Forced into "Hoy" regardless of relevance; the user's explicit override. */
    pinnedToday: boolean("pinned_today").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "progress_pct_range",
      sql`${table.progressPct} >= 0 AND ${table.progressPct} <= 100`,
    ),
  ],
);

export const taskComments = pgTable("task_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** A checklist item; when a task has any, its progress is derived from them. */
export const taskSteps = pgTable(
  "task_steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    done: boolean("done").notNull().default(false),
    position: doublePrecision("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("task_steps_task_id_idx").on(table.taskId)],
);

export const taskEventTypeEnum = pgEnum("task_event_type", [
  "task_created",
  "status_changed",
  "comment_added",
]);

/** Audit log of what happened to a task; feeds the "Actividad de hoy" feed. */
export const taskEvents = pgTable(
  "task_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    type: taskEventTypeEnum("type").notNull(),
    /** Set on `status_changed`. */
    fromStatus: taskStatusEnum("from_status"),
    toStatus: taskStatusEnum("to_status"),
    /** Snapshot of the note text on `comment_added`. */
    body: text("body"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("task_events_created_at_idx").on(table.createdAt)],
);

/** An item of the chat as the user sees it; transient errors aren't kept. */
export type TranscriptItem = {
  kind: "user" | "assistant" | "action";
  text: string;
  isError?: boolean;
};

/**
 * A saved assistant conversation. `history` is the provider-neutral context
 * sent to the model (see lib/ai/history); `version` guards against two tabs
 * overwriting each other's turns.
 */
export const assistantConversations = pgTable(
  "assistant_conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    /** Provider of the latest turn: `gemini` or `groq`. */
    provider: text("provider").notNull(),
    history: jsonb("history")
      .$type<{ type: string; [field: string]: unknown }[]>()
      .notNull(),
    transcript: jsonb("transcript").$type<TranscriptItem[]>().notNull(),
    pending: jsonb("pending").$type<{
      callId: string;
      name: string;
      summary: string;
    }>(),
    version: integer("version").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("assistant_conversations_user_updated_idx").on(
      table.userId,
      table.updatedAt.desc(),
    ),
  ],
);
