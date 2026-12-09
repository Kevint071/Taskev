import type { Metadata } from "next";
import { TodayBoard } from "@/components/home/today-board";

export const metadata: Metadata = { title: "Hoy" };

// Internal target of the `/` rewrite in next.config.ts: signed-in visitors see
// this page at `/`, anonymous ones get the static landing. The (app) layout
// guards the session; the board reads its data from the shared client cache.
export default function TodayPage() {
  return <TodayBoard />;
}
