import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AssistantLocked } from "@/components/assistant/assistant-locked";
import { AssistantView } from "@/components/assistant/assistant-view";
import { configuredProviders, getStoredKeys } from "@/lib/ai/key-store";
import { getCurrentUser } from "@/lib/auth-guard";
import { listConversations } from "@/lib/data/repositories/conversations";

export const metadata: Metadata = { title: "Asistente" };

export default async function AssistantPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const providers = configuredProviders(await getStoredKeys(user.id));
  const conversations = (await listConversations(user.id)).map((c) => ({
    ...c,
    updatedAt: c.updatedAt.toISOString(),
  }));

  if (providers.length === 0) {
    return <AssistantLocked conversations={conversations} />;
  }

  return (
    <AssistantView providers={providers} initialConversations={conversations} />
  );
}
