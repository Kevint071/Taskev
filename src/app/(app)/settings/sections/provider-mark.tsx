import type { CSSProperties } from "react";
import { CheckIcon } from "@/components/ui/icons";
import type { Provider } from "@/lib/ai/provider";

/** A simple glyph and tone per provider, so rows are told apart at a glance. */
const MARKS: Record<Provider, { tone: string; path: string }> = {
  gemini: {
    tone: "#5b83f5",
    path: "M10 2.5c.6 4.2 3.3 6.9 7.5 7.5-4.2.6-6.9 3.3-7.5 7.5-.6-4.2-3.3-6.9-7.5-7.5 4.2-.6 6.9-3.3 7.5-7.5Z",
  },
  groq: { tone: "#e8703f", path: "M11.5 2.5 4.5 11H10l-1.5 6.5 7-8.5H10z" },
  openrouter: {
    tone: "#9a72e8",
    path: "M3 10h4c3 0 3-4.5 6-4.5h3.5M7 10c3 0 3 4.5 6 4.5h3.5M14.5 3.5l2 2-2 2M14.5 12.5l2 2-2 2",
  },
  copilot: {
    tone: "var(--status-done)",
    path: "M3.5 9.5c0-2.5 1.5-4 4-4 1.5 0 2.5 1 2.5 2.5 0-1.5 1-2.5 2.5-2.5 2.5 0 4 1.5 4 4v4c-1.5 1.5-4 2.5-6.5 2.5s-5-1-6.5-2.5zM8 11.5v1.5M12 11.5v1.5",
  },
};

export function ProviderMark({
  provider,
  connected,
}: {
  provider: Provider;
  connected: boolean;
}) {
  const { tone, path } = MARKS[provider];
  return (
    <span
      style={{ "--tone": tone } as CSSProperties}
      className="relative flex size-10 shrink-0 items-center justify-center rounded-xl border border-(--tone)/25 bg-(--tone)/12 text-(--tone)"
    >
      <svg
        viewBox="0 0 20 20"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
      {connected ? (
        <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-status-done text-raised ring-2 ring-raised">
          <CheckIcon className="size-3" />
        </span>
      ) : null}
    </span>
  );
}
