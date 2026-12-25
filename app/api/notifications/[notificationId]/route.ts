import { NextRequest, NextResponse } from "next/server";
import { webRoute } from "@/lib/server/web-route";
import { getNotificationById, updateNotification } from "@/actions/notifications";

interface Props {
  params: Promise<{ notificationId: string }>;
}

async function readId({ params }: Props): Promise<number> {
  const id = Number((await params).notificationId);
  if (!Number.isInteger(id) || id <= 0) throw new Error("Identifiant invalide");
  return id;
}

export const GET = webRoute("Impossible de charger la notification.", async (_request: NextRequest, props: Props) =>
  NextResponse.json(await getNotificationById(await readId(props))),
);

export const PUT = webRoute("Impossible de modifier la notification.", async (request: NextRequest, props: Props) =>
  NextResponse.json(await updateNotification(await readId(props), await request.formData())),
);
