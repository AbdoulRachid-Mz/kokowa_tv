import { NextRequest, NextResponse } from 'next/server';
import { getUserByAuthId } from '@/lib/server/user-queries';
import { ActionAuthError, STAFF_ROLES, requireUser } from '@/lib/server/action-guard';
import { errorStatus } from '@/lib/server/access';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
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
    
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de l\'utilisateur' },
      { status: errorStatus(error) }
    );
  }
}