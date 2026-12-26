import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = {
  alternates: { canonical: "/auth/sign-in" },
  title: "Connexion",
  description: "Connectez-vous à Kokowa TV pour suivre vos lutteurs et commenter les combats.",
};

export default function Page() {
  return <SignInForm />;
}
