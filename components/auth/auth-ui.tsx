"use client";

import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, Eye, EyeOff, type LucideIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthContext } from "@/contexts/auth-context";
import { redirectAfterSignIn } from "@/lib/safe-redirect";
import { firebaseSignInWithGoogle } from "@/utils/firebase-auth-utils";

export const MIN_PASSWORD_LENGTH = 6;

/** Renvoie vers la page demandée dès que le compte est chargé (connexion, inscription ou visite déjà connecté). */
export function useRedirectWhenSignedIn() {
  const router = useRouter();
  const { user, loading } = useAuthContext();
  useEffect(() => {
    if (!loading && user) router.replace(redirectAfterSignIn());
  }, [loading, user, router]);
}

export function AuthHeading({ icon: Icon, title, children }: { icon?: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="space-y-2 text-center">
      {Icon && (
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon className="size-6" aria-hidden />
        </div>
      )}
      <h1 className="text-balance text-2xl font-bold tracking-tight">{title}</h1>
      {children && <p className="text-pretty text-sm text-muted-foreground">{children}</p>}
    </div>
  );
}

export function AuthError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

export function Field({ id, label, hint, ...props }: ComponentProps<typeof Input> & { id: string; label: string; hint?: ReactNode }) {
  return (
    <div className="space-y-2">
      <FieldLabel id={id} label={label} hint={hint} />
      <Input id={id} name={id} className="h-10" {...props} />
    </div>
  );
}

export function PasswordField({ id, label, hint, ...props }: ComponentProps<typeof Input> & { id: string; label: string; hint?: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="space-y-2">
      <FieldLabel id={id} label={label} hint={hint} />
      <div className="relative">
        <Input id={id} name={id} type={visible ? "text" : "password"} className="h-10 pr-11" required {...props} />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-0.5 top-0.5 text-muted-foreground"
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <Icon aria-hidden />
        </Button>
      </div>
    </div>
  );
}

function FieldLabel({ id, label, hint }: { id: string; label: string; hint?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id}>{label}</Label>
      {hint && <span className="text-right text-sm text-muted-foreground">{hint}</span>}
    </div>
  );
}

interface GoogleButtonProps {
  children: ReactNode;
  disabled: boolean;
  onStart: () => void;
  onError: (message: string) => void;
}

/** Connexion Google et séparateur « ou ». La redirection suit le chargement du compte. */
export function GoogleButton({ children, disabled, onStart, onError }: GoogleButtonProps) {
  const handleClick = async () => {
    onStart();
    const { error } = await firebaseSignInWithGoogle();
    if (error) onError(error.message);
  };

  return (
    <>
      <Button type="button" variant="outline" className="h-10 w-full" disabled={disabled} onClick={() => void handleClick()}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        {children}
      </Button>
      <div className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        ou avec votre e-mail
      </div>
    </>
  );
}
