"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { BackIcon, CheckIcon, TriangleAlertIcon } from "@/components/ui/icons";
import { PasswordInput } from "@/components/ui/password-input";
import { PasswordRequirements } from "@/components/ui/password-requirements";
import { usePasswordForm } from "./use-password-form";

/** Module-level so the ref runs once, when the screen opens. */
function focusFirstField(form: HTMLFormElement | null) {
  form?.querySelector<HTMLInputElement>("input:not([hidden])")?.focus();
}

/** The change-password screen, one level inside the account section. */
export function PasswordSection({
  email,
  onBack,
  onSaved,
}: {
  email: string;
  onBack: () => void;
  onSaved: () => void;
}) {
  const form = usePasswordForm(onSaved);

  return (
    <div className="animate-reveal mx-auto w-full max-w-md">
      <button
        type="button"
        onClick={onBack}
        disabled={form.pending}
        className="-ml-2.5 flex h-9 w-fit items-center gap-0.5 rounded-full pr-3 pl-1.5 font-medium text-accent transition-colors hover:bg-accent-soft disabled:opacity-50 md:hidden"
      >
        <BackIcon />
        Cuenta
      </button>
      <div className="max-md:mt-2 md:pt-2 md:text-center">
        <h2 className="text-section font-semibold max-md:text-page">
          Cambiar contraseña
        </h2>
        <p className="mt-1 text-muted">Confirma la actual y elige una nueva.</p>
      </div>

      <form
        ref={focusFirstField}
        onSubmit={form.submit}
        className="mt-6 flex flex-col gap-4 md:mt-8"
      >
        {/* Tells password managers which saved login to update. */}
        <input
          type="email"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />
        <Field label="Contraseña actual">
          <PasswordInput
            required
            autoComplete="current-password"
            aria-invalid={form.wrongCurrent}
            value={form.values.current}
            onChange={form.onChange.current}
          />
        </Field>
        <div className="flex flex-col gap-2.5">
          <Field label="Nueva contraseña">
            <PasswordInput
              required
              autoComplete="new-password"
              value={form.values.next}
              onChange={form.onChange.next}
            />
          </Field>
          <PasswordRequirements
            rules={form.rules}
            label="Requisitos de la nueva contraseña"
          />
        </div>
        <Field label="Repite la nueva contraseña">
          <PasswordInput
            required
            autoComplete="new-password"
            value={form.values.confirm}
            onChange={form.onChange.confirm}
          />
        </Field>
        <div className="flex flex-col gap-3 pt-1">
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={form.pending || !form.ready}
          >
            {form.pending ? "Actualizando…" : "Actualizar contraseña"}
          </Button>
          {/* The one place for what is pending or wrong, besides the checks. */}
          <div aria-live="polite" className="flex justify-center">
            {!form.started ? null : form.problem ? (
              // Keyed so each new step animates in.
              <p
                key={form.problem}
                className="animate-caption-in flex items-center gap-2 text-meta font-medium text-danger"
              >
                <TriangleAlertIcon className="size-3.5 shrink-0" />
                {form.problem}
              </p>
            ) : form.ready ? (
              <p className="animate-caption-in flex items-center gap-2 text-meta font-medium text-status-done">
                <CheckIcon className="size-4 shrink-0" />
                Todo listo
              </p>
            ) : null}
          </div>
        </div>
      </form>
    </div>
  );
}
