import { NextRequest, NextResponse } from "next/server";
import { webRoute } from "@/lib/server/web-route";
import { markNotificationAsRead } from "@/actions/notifications";

interface Props {
  params: Promise<{ notificationId: string }>;
}

export const PUT = webRoute(
  "Impossible de marquer la notification comme lue.",
  async (_request: NextRequest, { params }: Props) => {
    const id = Number((await params).notificationId);
    if (!Number.isInteger(id) || id <= 0) throw new Error("Identifiant invalide");
    return NextResponse.json(await markNotificationAsRead(id));
  },
);
