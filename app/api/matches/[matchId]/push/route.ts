// POST /api/matches/[matchId]/push — notification d'un combat (direct, pause, fin…).
//
// Pourquoi une route et pas une Server Action : Next.js exécute les Server Actions
// d'un même navigateur UNE PAR UNE. La notification attendait donc la fin de
// l'enregistrement du combat (0,5 à 6 s). Une requête fetch vers cette route part
// en même temps que l'enregistrement : la notification arrive plus vite.
import { NextRequest, NextResponse } from "next/server";
import { ActionAuthError, requireStaff } from "@/lib/server/action-guard";
import { sendPushToCategory } from "@/lib/push";
import { isMatchPushEnabledCached } from "@/lib/server/push-settings";

export async function POST(request: NextRequest, { params }: { params: Promise<{ matchId: string }> }) {
  try {
    await requireStaff();
  } catch (error) {
    const message = error instanceof ActionAuthError ? error.message : "Non autorisé";
    return NextResponse.json({ success: false, error: message }, { status: 401 });
  }

  const { matchId } = await params;
  const id = Number(matchId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: "Combat invalide" }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const title = typeof body?.title === "string" && body.title.trim() ? body.title.trim().slice(0, 80) : "Combat en direct";
  const text =
    typeof body?.body === "string" && body.body.trim() ? body.body.trim().slice(0, 240) : "Un combat est en direct !";

  if (!(await isMatchPushEnabledCached())) {
    return NextResponse.json({ success: true, skipped: "Notifications de combat désactivées (Paramètres)" });
  }

  const result = await sendPushToCategory("live", title, text, { type: "match", matchId: id });
  if (!result.success) {
    return NextResponse.json({ success: false, error: "Envoi de la notification impossible" }, { status: 502 });
  }
  return NextResponse.json({ success: true, ...("skipped" in result ? { skipped: "PUSH_DISABLED" } : {}) });
}
