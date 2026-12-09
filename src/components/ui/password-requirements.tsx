import { CheckIcon, CloseIcon } from "@/components/ui/icons";
import type { PasswordRule } from "@/lib/password-checks";

/*
 * `data-motion-ok` on these: the motion is feedback, so it keeps running even
 * when the OS asks to reduce animations (Windows does that with "Show
 * animations" off, which is easy to have off without realising).
 */

/** Radio-style badge: the ring fills with a springy pop and its tick draws itself. */
function RadioMark({ ok }: { ok: boolean }) {
  return (
    <span className="relative size-4.5 shrink-0">
      <span
        className={`absolute inset-0 rounded-full border-2 transition-colors duration-300 ${
          ok ? "border-status-done" : "border-line-strong"
        }`}
      />
      <span
        className={`absolute inset-0 rounded-full bg-status-done transition-transform duration-380 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          ok ? "scale-100" : "scale-0"
        }`}
      />
      <svg
        viewBox="0 0 20 20"
        className="absolute inset-0 text-raised"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          d="M5.2 10.4 8.6 13.8 14.8 6.6"
          pathLength={1}
          style={{
            strokeDasharray: 1,
            strokeDashoffset: ok ? 0 : 1,
            transition: ok
              ? "stroke-dashoffset 300ms ease-out 110ms"
              : "stroke-dashoffset 120ms ease-in",
          }}
        />
      </svg>
      {ok ? (
        <span
          aria-hidden="true"
          className="animate-ring-burst pointer-events-none absolute inset-0 rounded-full"
        />
      ) : null}
    </span>
  );
}

/**
 * The rules a password has to meet, two per row under the field: a red cross
 * per pending rule that turns into a green tick. Short wording on phones, full
 * wording from `sm` up.
 */
export function PasswordRequirements({
  rules,
  label = "Requisitos de la contraseña",
  className = "",
}: {
  rules: PasswordRule[];
  label?: string;
  className?: string;
}) {
  return (
    <ul
      data-motion-ok=""
      aria-label={label}
      className={`grid grid-cols-2 gap-x-3 gap-y-2 px-0.5 ${className}`}
    >
      {rules.map((rule) => (
        <li
          key={rule.id}
          className={`tabular flex items-center gap-1 text-meta transition-colors duration-300 sm:gap-1.5 ${
            rule.ok ? "text-ink" : "text-muted"
          }`}
        >
          <span
            className={`flex size-4 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
              rule.ok
                ? "bg-status-done/15 text-status-done"
                : "bg-danger/15 text-danger"
            }`}
          >
            {rule.ok ? (
              <CheckIcon className="animate-caption-in size-3!" />
            ) : (
              <CloseIcon className="size-2.5" />
            )}
          </span>
          <span className="sm:hidden">{rule.short}</span>
          <span className="max-sm:hidden">{rule.label}</span>
          <span className="sr-only">
            {rule.ok ? "(cumplido)" : "(pendiente)"}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The rules a password has to meet as a plain list: a radio-style circle and
 * the full wording on each row. Rows light up as the person types, and the
 * list settles into a green "all set" state once every rule passes.
 */
export function PasswordChecklist({
  rules,
  label = "Requisitos de la contraseña",
  className = "",
}: {
  rules: PasswordRule[];
  label?: string;
  className?: string;
}) {
  return (
    <ul
      data-motion-ok=""
      aria-label={label}
      className={`flex flex-col gap-2 ${className}`}
    >
      {rules.map((rule) => (
        <li
          key={rule.id}
          className={`flex items-center gap-2.5 text-meta font-medium transition-colors duration-300 ${
            rule.ok ? "text-ink" : "text-muted"
          }`}
        >
          <RadioMark ok={rule.ok} />
          {rule.label}
          <span className="sr-only">
            {rule.ok ? "(cumplido)" : "(pendiente)"}
          </span>
        </li>
      ))}
    </ul>
  );
}
