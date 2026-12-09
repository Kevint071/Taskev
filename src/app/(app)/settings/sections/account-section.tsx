"use client";

import { signOut } from "next-auth/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/field";
import { LockIcon, LogOutIcon, TrashIcon } from "@/components/ui/icons";
import { Toast, type ToastState } from "@/components/ui/toast";
import { PasswordSection } from "./password-section";

function Row({
  icon,
  title,
  description,
  danger = false,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-4">
      <span
        aria-hidden="true"
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${
          danger
            ? "border-danger/25 bg-danger/10 text-danger"
            : "border-line bg-raised text-muted"
        }`}
      >
        {icon}
      </span>
      <div className="min-w-36 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-meta text-muted">{description}</p>
      </div>
      <div className="ml-auto">{children}</div>
    </li>
  );
}

export function AccountSection({
  email,
  name,
  changingPassword,
  onOpenPassword,
  onClosePassword,
}: {
  email: string;
  name: string | null;
  changingPassword: boolean;
  onOpenPassword: () => void;
  onClosePassword: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const passwordOption = useRef<HTMLButtonElement>(null);
  const wasChanging = useRef(changingPassword);

  // Coming back (button, browser back or a save) returns focus to the option.
  useEffect(() => {
    if (wasChanging.current && !changingPassword) {
      passwordOption.current?.focus();
    }
    wasChanging.current = changingPassword;
  }, [changingPassword]);

  function handlePasswordSaved() {
    setToast({
      id: Date.now(),
      message: "Contraseña actualizada",
      tone: "success",
    });
    onClosePassword();
  }

  async function handleDelete() {
    setPending(true);
    setError(null);
    // Offline, fetch rejects: without the catch the dialog stays pending.
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmEmail: email }),
    }).catch(() => null);
    if (!res?.ok) {
      const data = (await res?.json().catch(() => null)) ?? {};
      setPending(false);
      setOpen(false);
      setError(data.error ?? "No se pudo eliminar la cuenta");
      return;
    }
    await signOut({ callbackUrl: "/" });
  }

  return (
    // Toast and dialog stay outside the list, or divide-y draws extra lines.
    <>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
      {changingPassword ? (
        <PasswordSection
          email={email}
          onBack={onClosePassword}
          onSaved={handlePasswordSaved}
        />
      ) : (
        <div>
          <section className="flex items-center gap-4 pb-6">
            <Avatar identity={name || email} className="size-14 text-lg" />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-section font-semibold">
                {name || email}
              </h3>
              {name ? <p className="truncate text-muted">{email}</p> : null}
            </div>
          </section>

          <ul className="divide-y divide-line border-t border-line">
            <Row
              icon={<LockIcon className="size-5" />}
              title="Contraseña"
              description="La que usas para entrar en Taskev."
            >
              <Button ref={passwordOption} size="sm" onClick={onOpenPassword}>
                Cambiar<span className="sr-only"> contraseña</span>
              </Button>
            </Row>
            <Row
              icon={<LogOutIcon className="size-5" />}
              title="Sesión"
              description="Iniciada en este dispositivo."
            >
              <Button size="sm" onClick={() => signOut({ callbackUrl: "/" })}>
                Cerrar sesión
              </Button>
            </Row>
          </ul>

          {/* Set apart so it is never mistaken for an everyday action. */}
          <ul className="mt-6 border-t border-line pt-2">
            <Row
              danger
              icon={<TrashIcon className="size-5" />}
              title="Eliminar cuenta"
              description="Borra tu cuenta y todos tus grupos, tareas y comentarios. No se puede deshacer."
            >
              <Button variant="danger" size="sm" onClick={() => setOpen(true)}>
                Eliminar<span className="sr-only"> cuenta</span>
              </Button>
            </Row>
          </ul>
          {error ? (
            <div className="mt-3">
              <FormError message={error} />
            </div>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={open}
        title="¿Eliminar tu cuenta?"
        description="Se borrarán tu cuenta y todos tus grupos, tareas y comentarios. No se puede deshacer."
        confirmLabel="Eliminar cuenta"
        confirmText={email}
        confirmTextLabel={
          <>
            Escribe <strong className="text-ink">{email}</strong> para confirmar
          </>
        }
        pending={pending}
        onConfirm={handleDelete}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
