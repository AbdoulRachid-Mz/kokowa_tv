// Réglage « send_match_push » mis en cache 30 s : évite une requête à la base
// avant chaque notification de combat (direct, pause, reprise, fin…).
import { isMatchPushEnabled } from "@/actions/app-settings";

const TTL_MS = 30_000;
let cached: { value: boolean; at: number } | null = null;

export async function isMatchPushEnabledCached(): Promise<boolean> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.value;
  const value = await isMatchPushEnabled().catch(() => true);
  cached = { value, at: Date.now() };
  return value;
}
