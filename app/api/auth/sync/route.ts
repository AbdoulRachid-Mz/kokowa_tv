// app/api/auth/sync/route.ts
import { NextRequest } from "next/server";
import { apiHandler, ApiContext } from "@/lib/server/api-handler";
import { getOrCreateUserFromFirebase } from "@/lib/server/auth-utils";
import { AccountConflictError } from "@/lib/server/account-errors";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase-admin";

const SESSION_COOKIE = "firebase_session";
const SESSION_MS = 5 * 24 * 60 * 60 * 1000; // 5 jours (maximum Firebase : 14)

/**
 * Garde le cookie de session web à jour.
 *
 * L'interface admin vérifie le rôle avec le jeton Firebase du navigateur, mais
 * les Server Actions (requireStaff…) ne voient que ce cookie. Il n'était créé
 * qu'à la connexion par formulaire et expirait au bout de 5 jours, alors que la
 * session Firebase du navigateur dure : un admin voyait l'interface mais toutes
 * ses actions étaient refusées. On le (re)crée ici à chaque chargement si besoin.
 */
async function refreshSessionCookie(request: NextRequest, uid: string) {
  if (!adminAuth) return;
  const cookieStore = await cookies();
  const existing = cookieStore.get(SESSION_COOKIE)?.value;
  if (existing) {
    try {
      const decoded = await adminAuth.verifySessionCookie(existing, false);
      // Encore valable plus d'un jour pour le même utilisateur : rien à faire
      if (decoded.uid === uid && decoded.exp * 1000 - Date.now() > 24 * 3600 * 1000) {
        return;
      }
    } catch {
      // cookie expiré ou invalide : on le remplace
    }
  }
  const idToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!idToken) return;
  try {
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn: SESSION_MS });
    cookieStore.set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MS / 1000,
    });
  } catch (error) {
    console.error("Renouvellement du cookie de session impossible :", error);
  }
}

export const POST = (request: NextRequest, context: ApiContext) =>
  apiHandler(
    request,
    context,
    async (req, ctx) => {
      const body = await request.json().catch(() => ({}));
      const { displayName, photoURL, username, firstName, lastName } = body || {};

      // Sécurité : l'UID et l'email proviennent obligatoirement du token Firebase vérifié
      const firebaseUser = ctx.firebaseUser!;
      let dbUser;
      try {
        dbUser = await getOrCreateUserFromFirebase({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: displayName ?? firebaseUser.name,
          photoURL: photoURL ?? firebaseUser.picture,
          emailVerified: firebaseUser.email_verified ?? false,
          username: typeof username === "string" ? username : undefined,
          firstName: typeof firstName === "string" ? firstName : undefined,
          lastName: typeof lastName === "string" ? lastName : undefined,
        });
      } catch (error) {
        if (error instanceof AccountConflictError) {
          return Response.json(
            { success: false, error: { code: 409, message: error.message, timestamp: new Date().toISOString() } },
            { status: 409 },
          );
        }
        throw error;
      }

      await refreshSessionCookie(request, firebaseUser.uid);

      return Response.json({
        success: true,
        data: {
          firebase: {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            emailVerified: firebaseUser.email_verified ?? false,
          },
          db: dbUser,
        },
      });
    },
    {
      requireAuth: true,
      skipAppIdValidation: true,      allowedMethods: ["POST"],
      rateLimit: { windowMs: 60000, max: 20 },
    },
  );
