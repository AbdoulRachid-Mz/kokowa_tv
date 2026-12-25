import { webRoute } from "@/lib/server/web-route";
import { NextRequest, NextResponse } from 'next/server';
import { getUserByAuthId } from '@/lib/server/user-queries';
import { ActionAuthError, STAFF_ROLES, requireUser } from '@/lib/server/action-guard';

export const GET = webRoute("Impossible de charger l'utilisateur.", async (request: NextRequest, { params }: { params: Promise<{ userId: string }> }) => {
  const { userId } = await params;

  // Fiche complète (e-mail, messages, notifications) : soi-même ou l'équipe
  const caller = await requireUser();
  const role = String(caller.role ?? '').trim().toLowerCase();
  if (caller.uid !== userId && !(STAFF_ROLES as readonly string[]).includes(role)) {
    throw new ActionAuthError("Accès refusé : cette fiche appartient à un autre utilisateur.");
  }

  const user = await getUserByAuthId(userId, {
    with_relations: true,
    relations: {
      with_messages: true,
      with_interactions: true,
      with_notifications: true
    },
    is_active: true
  });

  if (!user) {
    return NextResponse.json(
      { error: 'Utilisateur non trouvé' },
      { status: 404 }
    );
  }

  return NextResponse.json({
    user,
    success: true
  });
});
