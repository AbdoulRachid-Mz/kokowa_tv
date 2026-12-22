// GET /api/analytics/report?from=AAAA-MM-JJ&to=AAAA-MM-JJ
// Rapport d'usage de l'app mobile, réservé à l'équipe (page /ad/analytics).
import { NextRequest, NextResponse } from "next/server";
import { isDay, MAX_PERIOD_DAYS, niameyDay, periodDays } from "@/lib/analytics/periods";
import { errorStatus } from "@/lib/server/access";
import { requireStaff } from "@/lib/server/action-guard";
import { getUsageReport } from "@/lib/server/app-analytics";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  try {
    await requireStaff();
    const from = request.nextUrl.searchParams.get("from");
    const to = request.nextUrl.searchParams.get("to");
    if (!isDay(from) || !isDay(to) || from > to || to > niameyDay() || periodDays(from, to) > MAX_PERIOD_DAYS) {
      return NextResponse.json({ error: "Période invalide (2 ans au maximum)." }, { status: 400, headers });
    }
    return NextResponse.json({ data: await getUsageReport(from, to) }, { headers });
  } catch (error) {
    const status = errorStatus(error);
    if (status === 500) console.error("GET /api/analytics/report :", error);
    return NextResponse.json(
      { error: status === 500 ? "Rapport indisponible pour le moment." : (error as Error).message },
      { status, headers },
    );
  }
}
