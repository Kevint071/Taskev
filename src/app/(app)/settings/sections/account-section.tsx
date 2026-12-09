"use client";

import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/field";
import { ChevronRightIcon, LogOutIcon } from "@/components/ui/icons";
import { Toast, type ToastState } from "@/components/ui/toast";
import { PasswordSection } from "./password-section";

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
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmEmail: email }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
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
        <div className="divide-y divide-line">
          <section className="flex flex-wrap items-center gap-x-4 gap-y-5 pb-7">
            <Avatar identity={name || email} className="size-14 text-lg" />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-section font-semibold">
                {name || email}
              </h3>
              <p className="truncate text-muted">
                {name ? email : "Sesión iniciada en este dispositivo"}
              </p>
            </div>
            <Button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="w-full sm:w-auto"
            >
              <LogOutIcon className="size-4" />
              Cerrar sesión
            </Button>
          </section>

          <div className="py-3">
            <button
              ref={passwordOption}
              type="button"
              onClick={onOpenPassword}
              className="-mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-xl px-3 py-4 text-left transition-colors hover:bg-raised active:bg-raised"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Cambiar contraseña</span>
                <span className="block text-meta text-muted">
                  La que usas para entrar en Taskev.
                </span>
              </span>
              <ChevronRightIcon className="text-muted" />
            </button>
          </div>

          <section className="flex flex-wrap items-center gap-x-6 gap-y-4 pt-7">
            <div className="min-w-0 flex-1 basis-64">
              <h3 className="font-medium">Eliminar cuenta</h3>
              <p className="text-meta text-muted">
                Borra tu cuenta y todos tus grupos, tareas y comentarios. No se
                puede deshacer.
              </p>
            </div>
            <Button
              variant="danger"
              onClick={() => setOpen(true)}
              className="w-full sm:w-auto"
            >
              Eliminar cuenta
            </Button>
            {error ? (
              <div className="w-full">
                <FormError message={error} />
              </div>
            ) : null}
          </section>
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
