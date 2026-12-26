import type { Metadata } from "next";
import { ForgetPasswordForm } from "@/components/auth/forget-password-form";

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  description: "Recevez un lien pour choisir un nouveau mot de passe Kokowa TV.",
  robots: { index: false },
};

export default function Page() {
  return <ForgetPasswordForm />;
}
