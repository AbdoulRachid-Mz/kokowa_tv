import { NextResponse } from "next/server";
import { webRoute } from "@/lib/server/web-route";
import { getNotificationStats } from "@/actions/notifications";

export const GET = webRoute("Impossible de charger les statistiques.", async () =>
  NextResponse.json(await getNotificationStats()),
);
