import type { Provider } from "@/lib/ai/provider";

export type KeyStatus = { configured: boolean; last4?: string };

export const KEY_PROVIDERS: Record<
  Provider,
  {
    endpoint: string;
    consoleName: string;
    consoleUrl: string;
    /** False when the provider charges per use, so the copy omits "gratis". */
    free: boolean;
    /** What sets it apart, shown until a key is stored. */
    summary: string;
    /** Overrides "Crea una key" when what to create needs more detail. */
    createStep?: string;
    /** Overrides who receives the data, when it is more than the provider. */
    shares?: string;
  }
> = {
  gemini: {
    summary: "Modelos de Google",
    endpoint: "/api/account/gemini-key",
    consoleName: "Google AI Studio",
    consoleUrl: "https://aistudio.google.com/apikey",
    free: true,
  },
  groq: {
    summary: "Modelos abiertos con respuestas muy rápidas",
    endpoint: "/api/account/groq-key",
    consoleName: "GroqCloud",
    consoleUrl: "https://console.groq.com/keys",
    free: true,
  },
  openrouter: {
    summary: "Pago por uso",
    shares:
      "OpenRouter y quien sirva el modelo reciben lo que consulte el asistente.",
    endpoint: "/api/account/openrouter-key",
    consoleName: "OpenRouter",
    consoleUrl: "https://openrouter.ai/settings/keys",
    free: false,
  },
  copilot: {
    summary: "Usa la cuota de tu plan de Copilot",
    endpoint: "/api/account/copilot-key",
    consoleName: "GitHub",
    createStep: "Crea un token con «Copilot Requests»",
    consoleUrl: "https://github.com/settings/personal-access-tokens/new",
    free: false,
  },
};
