import { NextResponse } from "next/server";
import { webRoute } from "@/lib/server/web-route";
import { getVideoTotals } from "@/actions/videos";

export const GET = webRoute("Impossible de charger les statistiques.", async () =>
  NextResponse.json(await getVideoTotals()),
);
