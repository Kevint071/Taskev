import { type FormEvent, type ReactNode, useEffect, useRef } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { LockIcon } from "@/components/ui/icons";
import { PasswordInput } from "@/components/ui/password-input";
import { PROVIDER_NAMES, type Provider } from "@/lib/ai/provider";
import { KEY_PROVIDERS } from "./key-providers";

/** The two steps to connect a provider: get a key there, paste it here. */
export function KeyEditor({
  id,
  provider,
  replacing,
  value,
  error,
  pending,
  onChange,
  onSubmit,
  onCancel,
}: {
  id: string;
  provider: Provider;
  replacing: boolean;
  value: string;
  error: string | null;
  pending: boolean;
  onChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
}) {
  const meta = KEY_PROVIDERS[provider];
  const name = PROVIDER_NAMES[provider];
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current?.querySelector("input")?.focus();
  }, []);

  return (
    <form
      id={id}
      ref={formRef}
      onSubmit={onSubmit}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !pending) onCancel();
      }}
      className="animate-reveal pr-5 pb-5 pl-7"
    >
      {/* The numbers sit under the provider mark, the text under its name. */}
      <ol>
        <Step number={1}>
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">
              {meta.createStep ??
                (meta.free ? "Crea una key gratis" : "Crea una key")}
            </p>
            <a
              href={meta.consoleUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonClass("secondary", "sm")}
            >
              Abrir {meta.consoleName}
              <span className="sr-only"> en otra pestaña</span>
            </a>
          </div>
        </Step>
        <Step number={2} last>
          <Field
            label={
              <span className="text-ui font-semibold text-ink">
                {replacing ? "Pega la nueva aquí" : "Pégala aquí"}
              </span>
            }
            error={error}
            hint={
              <span className="flex gap-1.5">
                <LockIcon className="mt-0.5 size-3.5" />
                Se guarda cifrada.{" "}
                {meta.shares ?? `${name} recibe lo que consulte el asistente.`}
              </span>
            }
          >
            <KeyInput
              value={value}
              pending={pending}
              submitLabel={replacing ? "Reemplazar" : "Conectar"}
              onChange={onChange}
            />
          </Field>
        </Step>
      </ol>
    </form>
  );
}

function Step({
  number,
  last = false,
  children,
}: {
  number: number;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <li className={`relative flex gap-[1.375rem] ${last ? "" : "pb-4"}`}>
      {last ? null : (
        <span
          aria-hidden="true"
          className="absolute top-8 bottom-1 left-3 w-px -translate-x-1/2 bg-line-strong"
        />
      )}
      <span
        aria-hidden="true"
        className={`flex size-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-meta font-semibold text-muted ${
          last ? "" : "mt-1"
        }`}
      >
        {number}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

/** The field and its submit button side by side; `Field` wires the input. */
function KeyInput({
  value,
  pending,
  submitLabel,
  onChange,
  ...aria
}: {
  value: string;
  pending: boolean;
  submitLabel: string;
  onChange: (value: string) => void;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}) {
  const empty = value.trim() === "";
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <div className="min-w-0 flex-1">
        <PasswordInput
          {...aria}
          revealNoun="API key"
          autoComplete="off"
          spellCheck={false}
          placeholder="Tu API key"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      <Button
        type="submit"
        // Lights up once there is something to send.
        variant={empty ? "secondary" : "primary"}
        className="sm:h-11"
        disabled={pending || empty}
      >
        {pending ? "Verificando…" : submitLabel}
      </Button>
    </div>
  );
}
