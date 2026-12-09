"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { SyncState } from "@/components/ui/sync-status";
import {
  Toast,
  type ToastAction,
  type ToastState,
  type ToastTone,
} from "@/components/ui/toast";
import { ApiError, createSyncQueue, type SyncQueue } from "@/lib/sync-queue";
import { setPending } from "@/lib/task-cache";

type SessionUser = { id: string; name: string | null; email: string };

type TaskSession = {
  user: SessionUser;
  /** The one queue for every screen, so changes to a task keep their order. */
  queue: SyncQueue;
  showToast: (message: string, tone?: ToastTone, action?: ToastAction) => void;
  /** Whether changes are being saved, as the group header shows it. */
  syncState: SyncState;
};

const TaskSessionContext = createContext<TaskSession | null>(null);

export function useTaskSession(): TaskSession {
  const session = useContext(TaskSessionContext);
  if (!session) throw new Error("useTaskSession needs <TaskCacheProvider>");
  return session;
}

/** Queries that hold task data the server derives fields for (not the steps). */
const isTaskQuery = ({
  queryKey: [head, , tail],
}: {
  queryKey: readonly unknown[];
}) =>
  head === "tasks" ||
  head === "group" ||
  (head === "task" && tail === undefined);

/**
 * One cache and one sync queue for the private screens. Keyed by user, so a
 * different account never sees the previous one's tasks.
 */
export function TaskCacheProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  return (
    <Session key={user.id} user={user}>
      {children}
    </Session>
  );
}

function Session({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 0,
            refetchOnWindowFocus: true,
            // One retry like `db`, except for answers a retry cannot change.
            retry: (count, error) =>
              count < 1 && !(error instanceof ApiError && error.status < 500),
          },
        },
      }),
  );
  const [toast, setToast] = useState<ToastState>(null);
  const pendingRef = useRef(0);
  // Whether a save failed since the queue was last idle, so the status never
  // claims "saved" for a batch that lost changes.
  const failedRef = useRef(false);
  const [syncState, setSyncState] = useState<SyncState>("idle");

  const showToast: TaskSession["showToast"] = (
    message,
    tone = "warning",
    action,
  ) => setToast({ id: Date.now(), message, tone, action });

  const [queue] = useState<SyncQueue>(() =>
    createSyncQueue({
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401) {
          window.location.href = "/login";
          return;
        }
        failedRef.current = true;
        showToast(
          error instanceof ApiError
            ? error.message
            : "Sin conexión con el servidor. No se guardó el cambio.",
          "error",
        );
      },
      onPendingChange: (pending) => {
        pendingRef.current = pending;
        setPending(pending);
        if (pending > 0) {
          setSyncState("saving");
          return;
        }
        setSyncState(failedRef.current ? "error" : "saved");
        failedRef.current = false;
        // Once everything is saved (or failed), show what the server kept and
        // the fields it derives (relevance, position, progress).
        client.invalidateQueries({ predicate: isTaskQuery });
      },
    }),
  );

  useEffect(() => {
    // Warn before leaving while changes are still on their way to the server.
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (pendingRef.current > 0) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  return (
    <QueryClientProvider client={client}>
      <TaskSessionContext value={{ user, queue, showToast, syncState }}>
        {children}
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </TaskSessionContext>
    </QueryClientProvider>
  );
}
