import Link from "next/link";
import { type ReactNode, useRef, useState } from "react";
import { ROW_ACTION } from "@/components/tasks/task-row";
import { Menu } from "@/components/ui/menu";
import { Popover } from "@/components/ui/popover";
import { useMenuPlacement } from "@/components/ui/use-menu-placement";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="size-4.5"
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

function ActionButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={ROW_ACTION}
    >
      <Icon>{children}</Icon>
    </button>
  );
}

/** A sun with a plus: pick the task for today. */
export function PinButton({ onClick }: { onClick: () => void }) {
  return (
    <ActionButton label="Para hoy" onClick={onClick}>
      <circle cx="8.5" cy="11.5" r="3" />
      <path d="M8.5 5.5V4M8.5 19v-1.5M2.5 11.5H1.5M15.5 11.5h-1M4.3 7.3 3.2 6.2M4.3 15.7l-1.1 1.1M12.7 15.7l1.1 1.1M15 2.5v5M12.5 5h5" />
    </ActionButton>
  );
}

/** A crossed-out sun: take the task off today. */
export function UnpinButton({ onClick }: { onClick: () => void }) {
  return (
    <ActionButton label="Quitar de hoy" onClick={onClick}>
      <circle cx="10" cy="10" r="3.2" />
      <path d="M10 2.5V4M10 16v1.5M2.5 10H4M16 10h1.5M4.7 15.3l1.1-1.1M14.2 5.8l1.1-1.1M3.5 3.5l13 13" />
    </ActionButton>
  );
}

/** A calendar with an arrow: push the due date to tomorrow. */
export function TomorrowButton({ onClick }: { onClick: () => void }) {
  return (
    <ActionButton label="Pasar a mañana" onClick={onClick}>
      <path d="M9 16.5H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V10M3 8.5h14M6.5 3v3M13.5 3v3M10.5 14h7M14.5 11l3 3-3 3" />
    </ActionButton>
  );
}

const MENU_ITEM =
  "flex min-h-10 w-full items-center rounded-control px-2.5 text-left text-ui text-ink transition-colors hover:bg-sunken focus-visible:bg-sunken";

/** "Mover": the menu of groups a captured task can go to. */
export function MoveMenu({
  groups,
  onPick,
}: {
  /** Sorted for display. */
  groups: { id: string; name: string }[];
  onPick: (group: { id: string; name: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const placement = useMenuPlacement(open, anchorRef, menuRef);
  const close = () => setOpen(false);

  return (
    <Popover open={open} onClose={close} className={open ? "z-5" : ""}>
      {open && (
        // Swallows the outside tap so it can't open the row underneath.
        <button
          type="button"
          aria-label="Cerrar menú"
          tabIndex={-1}
          onClick={close}
          className="fixed inset-0 z-0 cursor-default"
        />
      )}
      {/* Raised only while open: closed ones must not paint over an open menu. */}
      <div ref={anchorRef} className={open ? "relative z-10" : "relative"}>
        <button
          type="button"
          aria-label="Mover"
          title="Mover"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={ROW_ACTION}
        >
          <Icon>
            <path d="M17 9V7.5A1.5 1.5 0 0 0 15.5 6H10L8.2 4.2A1 1 0 0 0 7.5 4H4a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 4 16h5M11 13.5h6.5M15 11l2.5 2.5L15 16" />
          </Icon>
        </button>
        {open && (
          <Menu
            ref={menuRef}
            aria-label="Mover a"
            onClose={close}
            className={`animate-menu-in absolute right-0 flex max-h-64 w-56 flex-col gap-0.5 overflow-y-auto rounded-control border border-line-strong bg-raised p-1 shadow-lg ${
              placement === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5"
            }`}
            // Inline to beat the origin `animate-menu-in` sets.
            style={{
              transformOrigin:
                placement === "top" ? "bottom right" : "top right",
            }}
          >
            {groups.length === 0 ? (
              <>
                <p className="px-2.5 pt-1.5 text-meta text-muted">
                  Todavía no tienes grupos.
                </p>
                <Link
                  href="/groups"
                  role="menuitem"
                  className={`${MENU_ITEM} font-medium text-accent`}
                >
                  Crear un grupo
                </Link>
              </>
            ) : (
              <>
                <p
                  aria-hidden="true"
                  className="px-2.5 pt-1.5 pb-0.5 text-meta text-muted"
                >
                  Mover a
                </p>
                {groups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close();
                      onPick(group);
                    }}
                    className={`${MENU_ITEM} shrink-0`}
                  >
                    <span className="truncate">{group.name}</span>
                  </button>
                ))}
              </>
            )}
          </Menu>
        )}
      </div>
    </Popover>
  );
}
