import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = {
  title: "Inscription",
  description: "Créez votre compte Kokowa TV pour suivre vos lutteurs et commenter les combats.",
};

export default function Page() {
  return <SignUpForm />;
}
