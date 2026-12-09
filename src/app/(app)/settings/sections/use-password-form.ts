import { type ChangeEvent, type FormEvent, useState } from "react";
import {
  isStrongPassword,
  passwordNextStep,
  passwordRules,
} from "@/lib/password-checks";

/** The change-password form: three fields, live checks and the request. */
export function usePasswordForm(onSuccess: () => void) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [failure, setFailure] = useState<{
    message: string;
    wrongCurrent: boolean;
  } | null>(null);
  const [pending, setPending] = useState(false);

  const nextStep = passwordNextStep({
    current: currentPassword,
    next: newPassword,
    confirm: confirmPassword,
  });
  const ready = nextStep === null && isStrongPassword(newPassword);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setFailure(null);
    setPending(true);
    const res = await fetch("/api/account/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) ?? {};
    setPending(false);
    if (!res?.ok) {
      setFailure({
        // The API's 401 wording is internal; say what the person can do.
        message:
          res?.status === 401
            ? "Tu sesión se cerró. Vuelve a iniciar sesión"
            : (data.error ??
              "No pudimos cambiar tu contraseña. Inténtalo de nuevo"),
        wrongCurrent: res?.status === 403,
      });
      return;
    }
    // The screen closes, and unmounting it drops what was typed.
    onSuccess();
  }

  /** onChange handler that stores the value and clears the last error. */
  function edit(setter: (value: string) => void) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      setter(e.target.value);
      setFailure(null);
    };
  }

  return {
    values: {
      current: currentPassword,
      next: newPassword,
      confirm: confirmPassword,
    },
    onChange: {
      current: edit(setCurrentPassword),
      next: edit(setNewPassword),
      confirm: edit(setConfirmPassword),
    },
    rules: passwordRules(newPassword),
    started: Boolean(currentPassword || newPassword || confirmPassword),
    // What the footer shows: the server's answer first, else the next step.
    problem: failure?.message ?? nextStep,
    wrongCurrent: failure?.wrongCurrent ?? false,
    ready,
    pending,
    submit,
  };
}
