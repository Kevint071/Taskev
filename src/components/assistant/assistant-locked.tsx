"use client";

import { KEY_PROVIDERS } from "@/app/(app)/settings/sections/key-providers";
import { ProviderMark } from "@/app/(app)/settings/sections/provider-mark";
import { ButtonLink } from "@/components/ui/button";
import { LockIcon } from "@/components/ui/icons";
import { PROVIDER_NAMES, PROVIDERS, type Provider } from "@/lib/ai/provider";
import { settingsHref } from "@/lib/settings-tabs";
import { AssistantHeader } from "./assistant-header";
import { ChatComposer } from "./chat-composer";
import { type ConversationItem, ConversationList } from "./conversation-list";
import {
  ConversationSidebar,
  conversationCountLabel,
} from "./conversation-sidebar";
import { useChatComposer } from "./use-chat-composer";
import { useModelSelection } from "./use-model-selection";

const PRICING: Record<Provider, string> = {
  gemini: "Gratis",
  groq: "Gratis",
  openrouter: "Pago por uso",
  copilot: "Tu plan",
};

function noop() {}

/**
 * The chat as it will look, locked until a key is stored: the controls sit
 * behind `inert`, and the suggestions give way to a way into Ajustes.
 */
export function AssistantLocked({
  conversations,
}: {
  /** Kept visible for someone who removed their last key. */
  conversations: ConversationItem[];
}) {
  const composer = useChatComposer({ disabled: true, onSend: noop });
  const models = useModelSelection("gemini", []);
  const countLabel = conversationCountLabel(conversations.length);

  return (
    <div className="flex min-h-0 flex-1">
      <div className="mx-auto flex w-full max-w-220 min-w-0 flex-1 flex-col">
        <h1 className="sr-only">Asistente</h1>
        <div inert className="opacity-50">
          <AssistantHeader
            providers={["gemini"]}
            provider="gemini"
            providerLocked
            actionPending={false}
            countLabel={countLabel}
            onProviderChange={noop}
            onOpenHistory={noop}
            onNew={noop}
          />
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-4 md:px-10">
          <ConnectPrompt />
        </div>

        <div inert className="opacity-60">
          <ChatComposer
            composer={composer}
            models={models}
            busy={false}
            loading={false}
            actionPending={false}
            placeholder="Conecta una API key para escribir"
            onStop={noop}
          />
        </div>
      </div>

      <div inert className="hidden opacity-50 lg:flex">
        <ConversationSidebar
          collapsed={false}
          count={conversations.length}
          countLabel={countLabel}
          onToggle={noop}
          onNew={noop}
        >
          <ConversationList
            conversations={conversations}
            activeId={null}
            onOpen={noop}
            onRename={async () => null}
            onDelete={noop}
          />
        </ConversationSidebar>
      </div>
    </div>
  );
}

/** Sits where the chat suggestions go, and sends the user to Ajustes. */
function ConnectPrompt() {
  return (
    // `my-auto` centers it without clipping the top when it has to scroll.
    <div className="animate-rise my-auto flex flex-col items-center gap-6 text-center sm:gap-8">
      <div className="flex flex-col items-center gap-4">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent ring-1 ring-accent/15">
          <LockIcon className="size-7" />
        </span>
        <div className="space-y-2">
          <h2 className="text-headline font-semibold">Conecta tu API key</h2>
          <p className="mx-auto max-w-[46ch] text-muted">
            El asistente funciona con tu propia key. Con una sola basta para
            empezar a chatear.
          </p>
        </div>
      </div>

      <ul
        aria-label="Proveedores disponibles"
        className="grid w-full max-w-xl grid-cols-4 gap-1.5 sm:gap-2.5"
      >
        {PROVIDERS.map((id) => (
          <li
            key={id}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-raised px-0.5 py-2.5 leading-tight shadow-panel sm:px-1 sm:py-3.5"
          >
            <ProviderMark provider={id} connected={false} />
            <span className="text-meta font-semibold sm:text-ui">
              {id === "copilot" ? "Copilot" : PROVIDER_NAMES[id]}
            </span>
            <span
              className={`text-meta ${
                KEY_PROVIDERS[id].free ? "text-status-done" : "text-muted"
              }`}
            >
              {PRICING[id]}
            </span>
          </li>
        ))}
      </ul>

      <ButtonLink href={settingsHref("asistente")} variant="primary">
        Conectar en Ajustes
      </ButtonLink>
    </div>
  );
}
