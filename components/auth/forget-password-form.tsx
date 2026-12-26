"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { KeyRound, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { firebaseSendPasswordResetEmail } from "@/utils/firebase-auth-utils";
import { AuthError, AuthHeading, Field } from "./auth-ui";

export function ForgetPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setBusy(true);
    setError("");
    const { error } = await firebaseSendPasswordResetEmail(email);
    setBusy(false);
    if (error) setError(error.message);
    else setSentTo(email);
  };

  if (sentTo) {
    return (
      <>
        <AuthHeading icon={MailCheck} title="Vérifiez votre boîte mail">
          Si un compte existe pour <strong className="break-all text-foreground">{sentTo}</strong>, un lien vient de lui être
          envoyé. Il expire au bout d&apos;une heure. Pensez à regarder dans les courriers indésirables.
        </AuthHeading>
        <div className="grid gap-3">
          <Button className="h-10" asChild>
            <Link href="/auth/sign-in">Retour à la connexion</Link>
          </Button>
          <Button variant="outline" className="h-10" onClick={() => setSentTo("")}>
            Utiliser une autre adresse
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <AuthHeading icon={KeyRound} title="Mot de passe oublié">
        Indiquez l&apos;adresse de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe.
      </AuthHeading>
      <AuthError message={error} />
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field id="email" label="Adresse e-mail" type="email" autoComplete="email" placeholder="vous@exemple.com" required />
        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {busy ? "Envoi…" : "Envoyer le lien"}
        </Button>
        <Button variant="ghost" className="h-10 w-full" asChild>
          <Link href="/auth/sign-in">Retour à la connexion</Link>
        </Button>
      </form>
    </>
  );
}
