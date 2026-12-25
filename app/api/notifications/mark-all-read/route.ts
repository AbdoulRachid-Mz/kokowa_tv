import { NextResponse } from "next/server";
import { webRoute } from "@/lib/server/web-route";
import { markEveryNotificationAsRead } from "@/actions/notifications";

export const POST = webRoute("Impossible de marquer les notifications comme lues.", async () =>
  NextResponse.json(await markEveryNotificationAsRead()),
);
