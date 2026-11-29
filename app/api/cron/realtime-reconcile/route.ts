// GET /api/cron/realtime-reconcile
// Tâche planifiée (Vercel Cron, voir vercel.json) : remet Firebase RTDB d'accord
// avec la base (combats restés « en direct » ou « en pause » par erreur).
// Vercel envoie « Authorization: Bearer <CRON_SECRET> » ; sans ce secret, refus.
import { NextRequest, NextResponse } from "next/server";
import { reconcileRealtime } from "@/lib/realtime/reconcile";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Accès refusé" } }, { status: 401 });
  }
  const report = await reconcileRealtime();
  return NextResponse.json({ data: report });
}
