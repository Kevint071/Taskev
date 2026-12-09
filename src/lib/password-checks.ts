import { MIN_PASSWORD_LENGTH } from "./constraints";

export type PasswordRuleId = "length" | "letter" | "number" | "special";

/** `short` is the compact wording used under the field. */
export type PasswordRule = {
  id: PasswordRuleId;
  label: string;
  short: string;
  ok: boolean;
};

/** Requirements a password must meet; shared by the forms and the API routes. */
export function passwordRules(password: string): PasswordRule[] {
  const { length } = password;
  const short = length > 0 && length < MIN_PASSWORD_LENGTH;
  return [
    {
      id: "length",
      label: `Al menos ${MIN_PASSWORD_LENGTH} caracteres`,
      short: short
        ? `${length}/${MIN_PASSWORD_LENGTH}`
        : `Mín. ${MIN_PASSWORD_LENGTH}`,
      ok: length >= MIN_PASSWORD_LENGTH,
    },
    {
      id: "letter",
      label: "Una letra",
      short: "Letra",
      ok: /\p{L}/u.test(password),
    },
    {
      id: "number",
      label: "Un número",
      short: "Número",
      ok: /\p{N}/u.test(password),
    },
    {
      id: "special",
      label: "Un símbolo",
      short: "Símbolo",
      ok: /[^\p{L}\p{N}\s]/u.test(password),
    },
  ];
}

export function isStrongPassword(password: string): boolean {
  return passwordRules(password).every((rule) => rule.ok);
}

/**
 * The first thing wrong with the change-password form, so it asks for one thing
 * at a time. Also null while a rule is unmet: the checks under the field say
 * that, so null alone does not mean ready (see `isStrongPassword`).
 */
export function passwordNextStep({
  current,
  next,
  confirm,
}: {
  current: string;
  next: string;
  confirm: string;
}): string | null {
  if (!current) return "Escribe tu contraseña actual";
  if (!next) return "Escribe tu nueva contraseña";
  if (!isStrongPassword(next)) return null;
  if (next === current) return "Usa una contraseña diferente a la actual";
  if (!confirm) return "Repite tu nueva contraseña";
  if (confirm !== next) return "Las contraseñas no coinciden";
  return null;
}

export const PASSWORD_REQUIREMENTS_ERROR = `debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres, una letra, un número y un símbolo`;
