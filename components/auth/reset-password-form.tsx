"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { verifyPasswordResetCode } from "firebase/auth";
import { CircleCheck, KeyRound, LinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { auth } from "@/configs/firebase/config";
import { resetPassword } from "@/lib/firebase/password-reset";
import { AuthError, AuthHeading, MIN_PASSWORD_LENGTH, PasswordField } from "./auth-ui";

type Step = "checking" | "invalid" | "form" | "done";

export function ResetPasswordForm() {
  const oobCode = useSearchParams().get("oobCode");
  const [step, setStep] = useState<Step>(oobCode ? "checking" : "invalid");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!oobCode) return;
    let active = true;
    verifyPasswordResetCode(auth, oobCode).then(
      (address) => {
        if (!active) return;
        setEmail(address);
        setStep("form");
      },
      () => active && setStep("invalid"),
    );
    return () => {
      active = false;
    };
  }, [oobCode]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirmPassword")) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }
    setBusy(true);
    setError("");
    const result = await resetPassword(oobCode!, password);
    setBusy(false);
    if (result.error) setError(result.error);
    else setStep("done");
  };

  if (step === "checking") {
    return (
      <div role="status" className="flex flex-col items-center gap-4 py-8 text-sm text-muted-foreground">
        <Spinner className="size-6" />
        Vérification du lien…
      </div>
    );
  }

  if (step === "invalid") {
    return (
      <>
        <AuthHeading icon={LinkIcon} title="Lien invalide ou expiré">
          Ce lien ne peut plus être utilisé. Demandez-en un nouveau pour choisir votre mot de passe.
        </AuthHeading>
        <Button className="h-10 w-full" asChild>
          <Link href="/auth/forget-password">Demander un nouveau lien</Link>
        </Button>
      </>
    );
  }

  if (step === "done") {
    return (
      <>
        <AuthHeading icon={CircleCheck} title="Mot de passe modifié">
          Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
        </AuthHeading>
        <Button className="h-10 w-full" asChild>
          <Link href="/auth/sign-in">Se connecter</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <AuthHeading icon={KeyRound} title="Nouveau mot de passe">
        Pour le compte <strong className="break-all text-foreground">{email}</strong>
      </AuthHeading>
      <AuthError message={error} />
      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordField
          id="password"
          label="Nouveau mot de passe"
          hint={`${MIN_PASSWORD_LENGTH} caractères minimum`}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
        />
        <PasswordField id="confirmPassword" label="Confirmer le mot de passe" autoComplete="new-password" />
        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {busy ? "Enregistrement…" : "Enregistrer le mot de passe"}
        </Button>
      </form>
    </>
  );
}
