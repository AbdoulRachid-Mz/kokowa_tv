"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateMyProfile, type ProfileErrors, type ProfileInput } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuthContext } from "@/contexts/auth-context";
import type { UserDocument } from "@/types/user";

const FIELDS: { name: keyof ProfileInput; label: string; type?: string; autoComplete?: string; required?: boolean }[] = [
  { name: "first_name", label: "Prénom", autoComplete: "given-name" },
  { name: "last_name", label: "Nom", autoComplete: "family-name" },
  { name: "username", label: "Nom d'utilisateur", autoComplete: "username", required: true },
  { name: "phone_number", label: "Téléphone", type: "tel", autoComplete: "tel" },
];

export default function EditProfilePage() {
  const { userDocument, loading } = useAuthContext();

  if (loading) return <Skeleton className="mx-auto h-96 max-w-2xl rounded-xl" />;
  if (!userDocument) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle><h1>Connectez-vous pour modifier votre profil</h1></EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/auth/sign-in?redirect=/profile/edit">Se connecter</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  return <ProfileForm profile={userDocument} />;
}

function ProfileForm({ profile }: { profile: UserDocument }) {
  const { reloadUser } = useAuthContext();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ProfileErrors>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(event.currentTarget)) as ProfileInput;
    setSaving(true);
    setErrors({});
    try {
      const result = await updateMyProfile(input);
      if (!result.success) {
        setErrors(result.fields ?? {});
        toast.error(result.error);
        return;
      }
      await reloadUser();
      toast.success("Profil mis à jour");
      router.push("/profile");
    } catch {
      toast.error("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setSaving(false);
    }
  };

  const fieldProps = (name: keyof ProfileInput) => ({
    id: name,
    name,
    defaultValue: profile[name] ?? "",
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name: keyof ProfileInput) =>
    errors[name] && (
      <p id={`${name}-error`} className="text-sm text-destructive">
        {errors[name]}
      </p>
    );

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-xl font-bold sm:text-3xl">Modifier mon profil</h1>
      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {FIELDS.map(({ name, label, ...input }) => (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>{label}</Label>
              <Input {...fieldProps(name)} {...input} />
              {fieldError(name)}
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="bio">À propos</Label>
          <Textarea {...fieldProps("bio")} rows={4} maxLength={500} />
          {fieldError("bio")}
        </div>
        <p className="text-sm text-muted-foreground">Adresse e-mail du compte : {profile.email}</p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" asChild>
            <Link href="/profile">Annuler</Link>
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </div>
      </form>
    </div>
  );
}
