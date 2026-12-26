// lib/session.ts
// Cookie de session du site. Module serveur interne : volontairement SANS 'use server' (voir lib/auth.ts).

import { cookies } from "next/headers";
import { adminAuth } from "./firebase-admin";

export const SESSION_COOKIE = "firebase_session";
const SESSION_MS = 5 * 24 * 60 * 60 * 1000; // 5 jours (maximum Firebase : 14)

/** Échange un jeton Firebase vérifié contre un cookie de session, et le dépose. */
export async function setSessionCookie(idToken: string): Promise<void> {
  if (!adminAuth) throw new Error("Firebase Admin non initialisé");
  const value = await adminAuth.createSessionCookie(idToken, { expiresIn: SESSION_MS });
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
