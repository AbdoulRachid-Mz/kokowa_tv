"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { setNewAccountProfile } from "@/contexts/auth-context";
import { firebaseSignUpWithEmail } from "@/utils/firebase-auth-utils";
import {
  AuthError,
  AuthHeading,
  Field,
  GoogleButton,
  MIN_PASSWORD_LENGTH,
  PasswordField,
  useRedirectWhenSignedIn,
} from "./auth-ui";

export function SignUpForm() {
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
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const password = String(form.get("password"));
    if (password !== form.get("confirmPassword")) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }

    start();
    setNewAccountProfile({ firstName: value("firstName"), lastName: value("lastName"), username: value("username") });
    const { error } = await firebaseSignUpWithEmail(value("email"), password);
    if (error) {
      setNewAccountProfile(null);
      fail(error.message);
    }
  };

  return (
    <>
      <AuthHeading title="Créer un compte">
        Déjà inscrit ?{" "}
        <Link href={`/auth/sign-in${query && `?${query}`}`} className="font-medium text-primary hover:underline">
          Connectez-vous
        </Link>
      </AuthHeading>
      <AuthError message={error} />
      <GoogleButton disabled={busy} onStart={start} onError={fail}>
        S&apos;inscrire avec Google
      </GoogleButton>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="firstName" label="Prénom" autoComplete="given-name" maxLength={50} required />
          <Field id="lastName" label="Nom" autoComplete="family-name" maxLength={50} required />
        </div>
        <Field id="username" label="Nom d'utilisateur" hint="Facultatif" autoComplete="username" minLength={3} maxLength={40} />
        <Field id="email" label="Adresse e-mail" type="email" autoComplete="email" placeholder="vous@exemple.com" required />
        <PasswordField
          id="password"
          label="Mot de passe"
          hint={`${MIN_PASSWORD_LENGTH} caractères minimum`}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
        />
        <PasswordField id="confirmPassword" label="Confirmer le mot de passe" autoComplete="new-password" />
        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {busy ? "Création du compte…" : "Créer mon compte"}
        </Button>
      </form>
    </>
  );
}
