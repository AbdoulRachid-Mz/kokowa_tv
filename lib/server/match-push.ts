// Notification d'un carton (jaune / rouge) pendant un combat.
// Appelée via after() depuis addFighterCard : la réponse à l'admin n'attend pas.
import { queryOne } from "@/lib/db/neon-client";
import { sendPushToCategory } from "@/lib/push";
import { isMatchPushEnabledCached } from "@/lib/server/push-settings";

export async function notifyFighterCard(
  matchId: number,
  fighterId: number,
  cardType: "yellow" | "red",
  minuteGiven: string,
): Promise<void> {
  if (!(await isMatchPushEnabledCached())) return;

  const fighter = await queryOne<{ first_name: string; last_name: string }>(
    "SELECT first_name, last_name FROM fighters WHERE id = $1",
    [fighterId],
  ).catch(() => null);
  const name = fighter ? `${fighter.first_name} ${fighter.last_name}`.trim() : "un lutteur";

  const [title, label] = cardType === "red" ? ["🟥 Carton rouge", "Carton rouge"] : ["🟨 Carton jaune", "Carton jaune"];
  const minute = minuteGiven ? ` (${minuteGiven})` : "";
  const result = await sendPushToCategory("live", title, `${label} pour ${name}${minute}.`, {
    type: "match",
    matchId,
  });
  if (!result.success) throw new Error("Notification du carton non envoyée");
}
