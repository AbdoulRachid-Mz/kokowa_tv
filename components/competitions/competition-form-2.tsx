"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon } from "lucide-react";
import { AdvancedUpload } from "@/components/ui/advanced-upload";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";


interface CompetitionFormData {
  id?: number;
  name: string;
  slug?: string;
  description?: string;
  status: string;
  featured_image?: string;
  is_active: boolean;
}

interface CompetitionFormProps {
  competition?: CompetitionFormData; // Pour l'édition
  regionId?: string; // Region présélectionnée
  onSuccess?: () => void; // Callback après succès
  withEdition?: boolean; // Option pour créer une édition automatiquement
}

const competitionStatuses = [
  { value: "upcoming", label: "À venir" },
  { value: "ongoing", label: "En cours" },
  { value: "completed", label: "Terminée" },
  { value: "cancelled", label: "Annulée" },
  { value: "postponed", label: "Reportée" },
];

export default function CompetitionForm({
  competition,
  onSuccess,
  withEdition = false, // Par défaut pas d'édition automatique
}: CompetitionFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<CompetitionFormData>({
    name: "",
    slug: "",
    description: "",
    status: "upcoming",
    featured_image: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof CompetitionFormData, string>>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createWithEdition, setCreateWithEdition] = useState(withEdition);

  // Initialiser les données si on est en mode édition
  useEffect(() => {
    if (competition) {
      setFormData({
        ...competition,
      });
    }
  }, [competition]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof CompetitionFormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof CompetitionFormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

 const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  setIsSubmitting(true);
  setErrors({});

  try {
    // Validation simple côté client
    if (!formData.name.trim()) {
      setErrors({ name: 'Le nom est requis' });
      setIsSubmitting(false);
      return;
    }

    // Créer un FormData pour l'envoi
    const formDataToSend = new FormData();

    // Ajouter tous les champs au FormData
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        formDataToSend.append(key, value?.toString());
      }
    });

    const url = competition
      ? `/api/competitions/${competition.id}`
      : "/api/competitions";
    const method = competition ? "PUT" : "POST";

    // Ajouter un paramètre pour indiquer si on veut créer avec édition
    if (!competition && createWithEdition) {
      formDataToSend.append("with_edition", "true");
    }

    const response = await fetch(url, {
      method,
      body: formDataToSend,
    });

    const result = await response.json();

    if (!response.ok) {
      // Gestion spécifique des erreurs de nom dupliqué
      if (response.status === 409 || result.error?.includes('existe déjà')) {
        setErrors({ name: 'Une compétition avec ce nom existe déjà' });
        toast.info('Une compétition avec ce nom existe déjà');
      } else {
        throw new Error(
          result.error ||
            `Erreur lors de ${
              competition ? "la modification" : "la création"
            } de la compétition`
        );
      }
      return;
    }

    if (result.success) {
      // Afficher un message de succès avec éventuellement un avertissement
      toast.success(result.message);
      if (result.warning) {
        toast.info(`${result.message}\n\nNote: ${result.warning}`);
      } else {
        toast.info(result.message);
      }
      
      if (onSuccess) {
        onSuccess();
      } else {
        router.push(
          competition
            ? `/ad/competitions/${competition.id}`
            : `/ad/competitions`
        );
      }
    } else {
      throw new Error(result.message || "Erreur inconnue");
    }
  } catch (error) {
    console.error("Erreur:", error);
    if (error instanceof Error) {
      toast.error(error.message);
    } else {
      toast.error(
        `Erreur lors de ${
          competition ? "la modification" : "la création"
        } de la compétition`
      );
    }
  } finally {
    setIsSubmitting(false);
  }
};

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {competition ? "Modifier la Compétition" : "Créer une Compétition"}
        </CardTitle>
        <CardDescription>
          {competition
            ? "Modifiez les informations de la compétition"
            : "Créez une nouvelle compétition sans édition automatique"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Image de couverture */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Image de couverture
            </label>
            <AdvancedUpload
              value={formData.featured_image || ""}
              onChange={(url) =>
                setFormData((prev) => ({ ...prev, featured_image: url }))
              }
              maxSizeMB={2}
              maxWidthOrHeight={1920}
              uploadPath="competitions"
              isRounded={false}
              emptyPreview={
                <div className="text-center border-2 border-dashed border-input rounded-lg p-6">
                  <ImageIcon className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Aucune image sélectionnée
                  </p>
                </div>
              }
            />
          </div>

          {/* Informations de base */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Nom */}
            <div className="">
              <label
                htmlFor="name"
                className="block text-sm font-medium text-foreground mb-2"
              >
                Nom de la compétition <span className="text-destructive">*</span>
              </label>
              <Input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Ex: Coupe Nationale 2024"
                className={errors.name ? "border-destructive" : ""}
              />
              {errors.name && (
                <p className="text-destructive text-sm mt-1">{errors.name}</p>
              )}
            </div>

            {/* Slug */}
            <div>
              <label
                htmlFor="slug"
                className="block text-sm font-medium text-foreground mb-2"
              >
                Slug (URL)
              </label>
              <Input
                id="slug"
                name="slug"
                type="text"
                value={formData.slug || ""}
                onChange={handleChange}
                placeholder="ex: coupe-nationale-2024"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Identifiant unique pour l'URL. Laissé vide pour génération
                automatique.
              </p>
            </div>

            {/* Statut */}
            {competition && (
              <div>
                <label
                  htmlFor="status"
                  className="block text-sm font-medium text-foreground mb-2"
                >
                  Statut <span className="text-destructive">*</span>
                </label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => handleSelectChange("status", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un statut" />
                  </SelectTrigger>
                  <SelectContent>
                    {competitionStatuses.map((status) => (
                      <SelectItem
                        key={status.value}
                        value={status.value}
                        disabled={status.value === ""}
                      >
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {competition && (
            <div className="flex items-center space-x-2">
              <input
                id="is_active"
                name="is_active"
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    is_active: e.target.checked,
                  }))
                }
                className="size-4 shrink-0 rounded border-input accent-primary"
              />
              <label
                htmlFor="is_active"
                className="text-sm font-medium text-foreground"
              >
                Compétition active
              </label>
            </div>
          )}

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-foreground mb-2"
            >
              Description
            </label>
            <Textarea
              id="description"
              name="description"
              value={formData.description || ""}
              onChange={handleChange}
              rows={4}
              placeholder="Description détaillée de la compétition..."
            />
          </div>

          {/* Boutons */}
          <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/ad/competitions")}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
             
            >
              {isSubmitting
                ? `${competition ? "Modification..." : "Création..."}`
                : `${
                    competition
                      ? "Modifier la compétition"
                      : "Créer la compétition"
                  }`}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
