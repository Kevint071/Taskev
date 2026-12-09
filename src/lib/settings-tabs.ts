export type SettingsTab = "perfil" | "apariencia" | "asistente" | "cuenta";

export const SETTINGS_TABS: {
  value: SettingsTab;
  label: string;
  description: string;
}[] = [
  { value: "perfil", label: "Perfil", description: "Tu nombre y tu correo" },
  {
    value: "apariencia",
    label: "Apariencia",
    description: "Tema claro, oscuro o del sistema",
  },
  {
    value: "asistente",
    label: "Asistente IA",
    description: "Tus API keys de Gemini, Groq, OpenRouter y GitHub Copilot",
  },
  {
    value: "cuenta",
    label: "Cuenta",
    description: "Contraseña, sesión y eliminar la cuenta",
  },
];

export const SETTINGS_PATH = "/settings";

/** A screen one level inside a section, kept in the URL so "back" works. */
export const SETTINGS_VIEW_PARAM = "vista";
export const PASSWORD_VIEW = "contrasena";

export const SETTINGS_TAB_PARAM = "seccion";

/** Shown beside the section list on desktop when the URL names none. */
export const DEFAULT_SETTINGS_TAB: SettingsTab = "perfil";

/**
 * Null for missing or unknown query values: phones then show the section
 * index instead of opening one.
 */
export function parseSettingsSection(
  value: string | null | undefined,
): SettingsTab | null {
  return SETTINGS_TABS.some((tab) => tab.value === value)
    ? (value as SettingsTab)
    : null;
}

export function settingsHref(tab: SettingsTab): string {
  return `${SETTINGS_PATH}?${SETTINGS_TAB_PARAM}=${tab}`;
}
