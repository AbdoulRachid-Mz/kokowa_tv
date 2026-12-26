import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Nouveau mot de passe",
  description: "Choisissez un nouveau mot de passe pour votre compte Kokowa TV.",
  robots: { index: false },
};

export default function Page() {
  return <ResetPasswordForm />;
}
