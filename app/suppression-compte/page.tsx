// app/suppression-compte/page.tsx
// Page publique exigée par Google Play : comment supprimer son compte KOKOWA TV
// et quelles données sont supprimées ou conservées.
import { SITE } from "@/lib/site";
import { Card, CardContent } from "@/components/ui/card";
import { Smartphone, Mail, Trash2, Archive } from "lucide-react";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Supprimer mon compte",
  description: "Comment supprimer votre compte KOKOWA TV et vos données.",
  path: "/suppression-compte",
});

const SUPPORT_EMAIL = SITE.supportEmail;

export default function DeleteAccountPage() {
  return (
    <div className="mx-auto max-w-3xl py-6">
      <h1 className="text-3xl font-bold">Supprimer votre compte KOKOWA TV</h1>
      <p className="mt-3 text-muted-foreground">
        Application <strong>KOKOWA TV</strong> (Android, <code>com.kokowatv.app</code>), éditée par l&apos;équipe Kokowa TV.
        Vous pouvez supprimer votre compte et vos données à tout moment.
      </p>

      <div className="mt-8 space-y-6">
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Smartphone className="h-5 w-5 text-green-700" /> 1. Depuis l&apos;application (immédiat)
            </h2>
            <ol className="list-decimal space-y-1 pl-6">
              <li>Ouvrez KOKOWA TV et connectez-vous.</li>
              <li>Allez dans <strong>Profil › Paramètres du compte</strong>.</li>
              <li>Touchez <strong>Supprimer mon compte</strong>, puis confirmez.</li>
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Mail className="h-5 w-5 text-green-700" /> 2. Par e-mail (si vous n&apos;avez plus l&apos;application)
            </h2>
            <p>
              Écrivez à{" "}
              <a className="font-medium text-green-700 underline" href={`mailto:${SUPPORT_EMAIL}?subject=Suppression%20de%20mon%20compte`}>
                {SUPPORT_EMAIL}
              </a>{" "}
              avec l&apos;objet « Suppression de mon compte », depuis l&apos;adresse e-mail de votre compte. Nous
              supprimons le compte sous 30 jours et vous confirmons la suppression par e-mail.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Trash2 className="h-5 w-5 text-red-600" /> Données supprimées
            </h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>Votre compte : nom, prénom, nom d&apos;utilisateur, e-mail, téléphone, photo de profil.</li>
              <li>Vos favoris, « j&apos;aime » et préférences de notification.</li>
              <li>Les identifiants de notification de vos appareils.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Archive className="h-5 w-5 text-amber-600" /> Données conservées
            </h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>
                Vos commentaires publics peuvent rester visibles de façon anonyme (sans nom ni lien vers votre
                compte).
              </li>
              <li>
                Les journaux techniques de sécurité sont conservés au maximum 90 jours, puis effacés.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
