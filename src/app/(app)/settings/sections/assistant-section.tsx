"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { PROVIDER_NAMES, PROVIDERS, type Provider } from "@/lib/ai/provider";
import { AssistantKeyRow } from "./assistant-key-row";
import type { KeyStatus } from "./key-providers";
import { Card } from "./settings-card";

export function AssistantSection({
  keys,
}: {
  keys: Record<Provider, KeyStatus>;
}) {
  const [statuses, setStatuses] = useState(keys);
  // One row edits at a time, so the list stays compact.
  const [editing, setEditing] = useState<Provider | null>(null);
  const connected = PROVIDERS.filter((p) => statuses[p].configured);
  const ready = connected.length > 0;

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line px-5 py-5">
        <div className="min-w-60 flex-1" aria-live="polite">
          <h3 className="text-section font-semibold">
            {ready ? "El asistente está listo" : "Conecta un proveedor"}
          </h3>
          <p className="mt-1 text-muted">
            {ready
              ? connected.length === 1
                ? `Funciona con tu key de ${PROVIDER_NAMES[connected[0]]}.`
                : `${connected.length} proveedores conectados. Elige el modelo desde el chat.`
              : "Con una sola API key basta. Gemini y Groq tienen capa gratuita."}
          </p>
        </div>
        {ready ? (
          <ButtonLink href="/asistente" variant="primary">
            Abrir asistente
          </ButtonLink>
        ) : null}
      </div>

      <ul className="divide-y divide-line">
        {PROVIDERS.map((provider) => (
          <AssistantKeyRow
            key={provider}
            provider={provider}
            status={statuses[provider]}
            onStatusChange={(status) =>
              setStatuses((all) => ({ ...all, [provider]: status }))
            }
            editing={editing === provider}
            onEdit={() => setEditing(provider)}
            // A save that resolves late must not close another row's editor.
            onClose={() =>
              setEditing((open) => (open === provider ? null : open))
            }
          />
        ))}
      </ul>
    </Card>
  );
}
