import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TrashIcon } from "@/components/ui/icons";
import { PROVIDER_NAMES, type Provider } from "@/lib/ai/provider";
import { KeyEditor } from "./key-editor";
import { KEY_PROVIDERS, type KeyStatus } from "./key-providers";
import { ProviderMark } from "./provider-mark";
import { useApiKey } from "./use-api-key";

export function AssistantKeyRow({
  provider,
  status,
  onStatusChange,
  editing,
  onEdit,
  onClose,
}: {
  provider: Provider;
  status: KeyStatus;
  onStatusChange: (status: KeyStatus) => void;
  editing: boolean;
  onEdit: () => void;
  onClose: () => void;
}) {
  const meta = KEY_PROVIDERS[provider];
  const name = PROVIDER_NAMES[provider];
  const toggleRef = useRef<HTMLButtonElement>(null);
  const key = useApiKey(provider, status, onStatusChange, () => {
    onClose();
    toggleRef.current?.focus();
  });
  const formId = `${provider}-key-form`;

  function close() {
    key.cancel();
    onClose();
    toggleRef.current?.focus();
  }

  return (
    <li className={editing ? "bg-sunken/50" : undefined}>
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 px-5 py-4">
        <ProviderMark provider={provider} connected={status.configured} />
        <div className="min-w-36 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 font-semibold">
            {name}
            {meta.free && !status.configured ? (
              <span className="rounded-full bg-status-done/12 px-2 text-meta font-medium text-status-done">
                Gratis
              </span>
            ) : null}
          </p>
          {key.saved ? (
            <output className="animate-caption-in block text-meta font-medium text-status-done">
              {key.saved}
            </output>
          ) : key.error && !editing ? (
            <p role="alert" className="text-meta font-medium text-danger">
              {key.error}
            </p>
          ) : (
            <p className="tabular text-meta text-muted">
              {status.configured
                ? `Conectado${status.last4 ? `, key ••••${status.last4}` : ""}`
                : meta.summary}
            </p>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            ref={toggleRef}
            size="sm"
            variant={editing || status.configured ? "ghost" : "secondary"}
            aria-expanded={editing}
            aria-controls={editing ? formId : undefined}
            // Not `disabled`: a disabled button can't take focus back after saving.
            aria-disabled={key.pending}
            className="aria-disabled:opacity-50"
            onClick={() => {
              if (key.pending) return;
              if (editing) return close();
              key.startEditing();
              onEdit();
            }}
          >
            {editing
              ? "Cancelar"
              : status.configured
                ? "Reemplazar"
                : "Conectar"}
            <span className="sr-only"> {name}</span>
          </Button>
          {status.configured && !editing ? (
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Eliminar la API key de ${name}`}
              className="w-8 px-0 hover:bg-danger/10 hover:text-danger"
              onClick={() => key.setConfirmOpen(true)}
            >
              <TrashIcon />
            </Button>
          ) : null}
        </div>
      </div>

      {editing ? (
        <KeyEditor
          id={formId}
          provider={provider}
          replacing={status.configured}
          value={key.apiKey}
          error={key.error}
          pending={key.pending}
          onChange={key.changeKey}
          onSubmit={key.submit}
          onCancel={close}
        />
      ) : null}

      <ConfirmDialog
        open={key.confirmOpen}
        title={`¿Eliminar tu API key de ${name}?`}
        description={`No podrás usar ${name} en el asistente hasta que guardes otra key.`}
        confirmLabel="Eliminar key"
        pending={key.deleting}
        onConfirm={key.remove}
        onClose={() => key.setConfirmOpen(false)}
      />
    </li>
  );
}
