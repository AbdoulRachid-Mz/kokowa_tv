"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { useQueryClient } from "@tanstack/react-query";
import { auth } from "@/configs/firebase/config";
import { fetchJson } from "@/lib/client/fetch-json";
import type { UserDocument, UserInterface } from "@/types/user";

interface AuthContextType {
  user: UserInterface | null;
  /** Compte en base (rôle, pseudo…) ; null tant qu'il n'est pas chargé */
  userDocument: UserDocument | null;
  loading: boolean;
  signOut: () => Promise<void>;
  reloadUser: () => Promise<void>;
  hasRole: (role: string) => boolean;
  isAdmin: boolean;
  isEditor: boolean;
  isModerator: boolean;
  isFighterManager: boolean;
}

interface SessionResponse {
  data?: { db: UserDocument | null };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export interface NewAccountProfile {
  firstName: string;
  lastName: string;
  username: string;
}

/** Nom saisi à l'inscription : Firebase ouvre la session aussitôt, il part donc avec la création du compte en base. */
let newAccountProfile: NewAccountProfile | null = null;
export function setNewAccountProfile(profile: NewAccountProfile | null) {
  newAccountProfile = profile;
}

/** Compte en base : `sync` le crée si besoin et renouvelle le cookie de session ; `me` prend le relais s'il échoue. */
async function loadAccount(firebaseUser: FirebaseUser): Promise<UserDocument | null> {
  const headers = { Authorization: `Bearer ${await firebaseUser.getIdToken()}` };
  try {
    const { data } = await fetchJson<SessionResponse>("/api/auth/sync", {
      method: "POST",
      headers,
      body: newAccountProfile ? JSON.stringify(newAccountProfile) : undefined,
    });
    newAccountProfile = null;
    return data?.db ?? null;
  } catch {
    const { data } = await fetchJson<SessionResponse>("/api/auth/me", { headers });
    return data?.db ?? null;
  }
}

async function loadUser(firebaseUser: FirebaseUser): Promise<UserInterface> {
  const { uid, email, displayName, emailVerified, phoneNumber, photoURL } = firebaseUser;
  const account = await loadAccount(firebaseUser).catch((error) => {
    console.error("Compte indisponible :", error);
    return null;
  });
  return { uid, email, displayName, emailVerified, phoneNumber, photoURL, userDocument: account ?? undefined };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserInterface | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (firebaseUser) => {
        if (!firebaseUser) {
          setUser(null);
          setLoading(false);
          return;
        }
        setLoading(true);
        const next = await loadUser(firebaseUser);
        // La personne a pu se déconnecter ou changer de compte pendant le chargement
        if (auth.currentUser?.uid !== firebaseUser.uid) return;
        setUser(next);
        setLoading(false);
      }),
    [],
  );

  const signOut = useCallback(async () => {
    try {
      await fetchJson("/api/auth/sign-out", { method: "POST" });
    } catch (error) {
      console.error("Le cookie de session n'a pas pu être supprimé :", error);
    }
    await auth.signOut();
    setUser(null);
    // Les données déjà chargées appartiennent au compte qui vient de partir
    queryClient.clear();
  }, [queryClient]);

  const reloadUser = useCallback(async () => {
    if (auth.currentUser) setUser(await loadUser(auth.currentUser));
  }, []);

  const value = useMemo<AuthContextType>(() => {
    const userDocument = user?.userDocument ?? null;
    const hasRole = (role: string) => userDocument?.role === role;
    return {
      user,
      userDocument,
      loading,
      signOut,
      reloadUser,
      hasRole,
      isAdmin: hasRole("admin"),
      isEditor: hasRole("editor"),
      isModerator: hasRole("moderator"),
      isFighterManager: hasRole("fighter_manager"),
    };
  }, [user, loading, signOut, reloadUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuthContext doit être utilisé dans un AuthProvider");
  return context;
}
