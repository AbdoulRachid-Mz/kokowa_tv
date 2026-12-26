"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { firebaseSignInWithEmail } from "@/utils/firebase-auth-utils";
import { AuthError, AuthHeading, Field, GoogleButton, PasswordField, useRedirectWhenSignedIn } from "./auth-ui";

export function SignInForm() {
  const query = useSearchParams().toString();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useRedirectWhenSignedIn();

  const start = () => {
    setBusy(true);
    setError("");
  };
  const fail = (message: string) => {
    setBusy(false);
    setError(message);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    start();
    const { error } = await firebaseSignInWithEmail(String(form.get("email")).trim(), String(form.get("password")));
    // En cas de succès, le bouton reste occupé jusqu'à la redirection
    if (error) fail(error.message);
  };

  return (
    <>
      <AuthHeading title="Connexion">
        Pas encore de compte ?{" "}
        <Link href={`/auth/sign-up${query && `?${query}`}`} className="font-medium text-primary hover:underline">
          Inscrivez-vous
        </Link>
      </AuthHeading>
      <AuthError message={error} />
      <GoogleButton disabled={busy} onStart={start} onError={fail}>
        Continuer avec Google
      </GoogleButton>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field id="email" label="Adresse e-mail" type="email" autoComplete="email" placeholder="vous@exemple.com" required />
        <PasswordField id="password" label="Mot de passe" autoComplete="current-password" />
        <div className="text-right">
          <Link href="/auth/forget-password" className="text-sm font-medium text-primary hover:underline">
            Mot de passe oublié ?
          </Link>
        </div>
        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {busy ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
    </>
  );
}
