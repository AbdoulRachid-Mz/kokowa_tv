"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AdvancedUpload } from "@/components/ui/advanced-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Region } from "@/types";
import { getRegionById } from "@/actions/regions";
import { toast } from "sonner";

interface FighterFormData {
  id?: number;
  first_name: string;
  last_name: string;
  nickname?: string;
  birth_date?: string;
  birth_place?: string;
  region_id?: number;
  height?: number;
  weight?: number;
  profile_image?: string;
  cover_image?: string;
  bio?: string;
  fighting_style?: string;
  debut_year?: number;
  ranking?: number;
  is_active: boolean;
  is_champion: boolean;
}

interface FighterFormProps {
  fighter?: FighterFormData; // Pour l'édition
  region?: Region; // Region présélectionnée (priorité 1)
  onSuccess?: () => void; // Callback après succès
}

export default function FighterForm({
  fighter,
  region,
  onSuccess,
}: FighterFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Priorité : 1. Props region, 2. Paramètre URL, 3. undefined
  const regionIdFromProps = region?.id;
  const regionIdFromUrl = searchParams?.get("regionId")
    ? Number(searchParams.get("regionId"))
    : undefined;

  const [formData, setFormData] = useState<FighterFormData>({
    first_name: "",
    last_name: "",
    nickname: "",
    birth_date: "",
    birth_place: "",
    region_id: regionIdFromProps || regionIdFromUrl || undefined,
    height: 1.7,
    weight: 80,
    profile_image: "",
    cover_image: "",
    bio: "",
    fighting_style: "",
    debut_year: undefined,
    ranking: undefined,
    is_active: true,
    is_champion: false,
  });

  const [regions, setRegions] = useState<Region[]>([]);
  const [errors, setErrors] = useState<
    Partial<Record<keyof FighterFormData, string>>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingRegions, setLoadingRegions] = useState(true);
  const [preselectedRegion, setPreselectedRegion] = useState<Region | null>(region || null);

  // Initialiser les données si on est en mode édition
  useEffect(() => {
    if (fighter) {
      setFormData({
        ...fighter,
        birth_date: fighter.birth_date ? fighter.birth_date.split("T")[0] : "", // Format pour input date
      });

      // Si on édite un lutteur, la région présélectionnée est celle du lutteur
      if (fighter.region_id) {
        setPreselectedRegion(null); // On ne force pas la région via props en mode édition
      }
    }
  }, [fighter]);

  // Charger les régions
  useEffect(() => {
    async function loadRegions() {
      try {
        setLoadingRegions(true);
        const response = await fetch("/api/regions");
        if (response.ok) {
          const result = await response.json();
          if (result.data) {
            setRegions(result.data);
          } else if (Array.isArray(result)) {
            setRegions(result);
          }
        }
      } catch (error) {
        console.error("Erreur lors du chargement des régions:", error);
      } finally {
        setLoadingRegions(false);
      }
    }
    loadRegions();
  }, []);

  // Mettre à jour le formulaire quand la région présélectionnée change
  useEffect(() => {
    if (preselectedRegion?.id && !fighter) {
      setFormData((prev) => ({ ...prev, region_id: preselectedRegion.id }));
    }
  }, [preselectedRegion, fighter]);

  // Charger les informations de la région présélectionnée depuis l'URL si elle n'est pas fournie en props
  useEffect(() => {
    async function loadPreselectedRegion() {
      if (regionIdFromUrl && !region && !fighter) {
        try {
          // Appel de l'action côté serveur au lieu de l'API
          const regionData = await getRegionById(regionIdFromUrl, { with_relations: false });
          setPreselectedRegion(regionData);
        } catch (error) {
          console.error("Erreur lors du chargement de la région présélectionnée:", error);
        }
      }
    }

    if (regionIdFromUrl && !region && !fighter) {
      loadPreselectedRegion();
    }
  }, [regionIdFromUrl, region, fighter]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value, type } = e.target;

    let processedValue: any = value;

    if (type === "number") {
      processedValue = value === "" ? undefined : Number(value);
    } else if (name === "region_id") {
      processedValue = value === "" ? undefined : Number(value);
    } else if (name === "is_active" || name === "is_champion") {
      processedValue = (e.target as HTMLInputElement).checked;
    }

    setFormData((prev) => ({ ...prev, [name]: processedValue }));

    // Effacer l'erreur du champ modifié
    if (errors[name as keyof FighterFormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      const formDataToSend = new FormData();

      // Champs obligatoires
      formDataToSend.append("first_name", formData.first_name);
      formDataToSend.append("last_name", formData.last_name);

      // Champs optionnels
      if (formData.nickname)
        formDataToSend.append("nickname", formData.nickname);
      if (formData.birth_date)
        formDataToSend.append("birth_date", formData.birth_date);
      if (formData.birth_place)
        formDataToSend.append("birth_place", formData.birth_place);
      if (formData.region_id)
        formDataToSend.append("region_id", formData.region_id.toString());
      if (formData.height)
        formDataToSend.append("height", formData.height.toString());
      if (formData.weight)
        formDataToSend.append("weight", formData.weight.toString());
      if (formData.profile_image)
        formDataToSend.append("profile_image", formData.profile_image);
      if (formData.cover_image)
        formDataToSend.append("cover_image", formData.cover_image);
      if (formData.bio) formDataToSend.append("bio", formData.bio);
      if (formData.fighting_style)
        formDataToSend.append("fighting_style", formData.fighting_style);
      if (formData.debut_year)
        formDataToSend.append("debut_year", formData.debut_year.toString());
      if (formData.ranking)
        formDataToSend.append("ranking", formData.ranking.toString());

      formDataToSend.append("is_active", formData.is_active.toString());
      formDataToSend.append("is_champion", formData.is_champion.toString());

      let result;
      if (fighter) {
        // Update existing fighter
        const { updateFighter } = await import("@/actions/fighters");
        if (!fighter.id) throw new Error("Fighter ID is missing");
        result = await updateFighter(fighter.id, formDataToSend);
      } else {
        // Create new fighter
        const { createFighter } = await import("@/actions/fighters");
        const rawData: Record<string, any> = {};
        formDataToSend.forEach((value, key) => {
          rawData[key] = value;
        });
        result = await createFighter(rawData);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        // Redirect to region or back
        toast.success(`Lutteur ${fighter ? "modifié" : "créé"} avec succès`);
        router.back();
      }
    } catch (error: any) {
      console.error("Erreur:", error);

      // Handle validation errors from actions
      if (error.message?.includes("Veuillez corriger les erreurs du formulaire")) {
        // Validation errors already set in state, do nothing
      } else if (error.message) {
        // Show toast for other errors
        toast.error(error.message);
      } else {
        toast.error(
          `Erreur lors de ${fighter ? "la modification" : "la création"
          } du lutteur`
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Trouver le nom de la région présélectionnée pour l'afficher
  const getPreselectedRegionName = () => {
    if (preselectedRegion) {
      return preselectedRegion.name;
    }
    if (regionIdFromProps) {
      const found = regions.find(r => r.id === regionIdFromProps);
      return found?.name;
    }
    return null;
  };

  const preselectedRegionName = getPreselectedRegionName();

  return (
    <div className="mx-auto w-full max-w-5xl rounded-xl border bg-card p-4 shadow-sm sm:p-6">
      <h1 className="text-2xl font-bold mb-4">
        {fighter ? "Modifier le Lutteur" : "Ajouter un Lutteur"}
        {preselectedRegionName && !fighter && (
          <span className="text-sm font-normal text-muted-foreground ml-2">
            pour la région {preselectedRegionName}
          </span>
        )}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Section des images */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Photo de profil</Label>
            <AdvancedUpload
              value={formData.profile_image || ""}
              onChange={(url) => setFormData((prev) => ({ ...prev, profile_image: url }))}
              maxSizeMB={2}
              uploadPath="fighters/profiles"
              previewClassName="aspect-video [&_img]:object-contain"
              maxWidthOrHeight={1000}
            />
          </div>
          <div className="space-y-2">
            <Label>Image de couverture</Label>
            <AdvancedUpload
              value={formData.cover_image || ""}
              onChange={(url) => setFormData((prev) => ({ ...prev, cover_image: url }))}
              maxSizeMB={5}
              uploadPath="fighters/covers"
              previewClassName="aspect-video"
            />
          </div>
        </div>

        {/* Informations de base */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Prénom */}
          <div className="space-y-2">
            <Label
              htmlFor="first_name">
              Prénom <span className="text-destructive">*</span>
            </Label>
            <Input
              id="first_name"
              name="first_name"
              type="text"
              required
              value={formData.first_name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.first_name)}
              placeholder="Prénom du lutteur"
            />
            {errors.first_name && (
              <p className="text-destructive text-sm">{errors.first_name}</p>
            )}
          </div>

          {/* Nom */}
          <div className="space-y-2">
            <Label
              htmlFor="last_name">
              Nom <span className="text-destructive">*</span>
            </Label>
            <Input
              id="last_name"
              name="last_name"
              type="text"
              required
              value={formData.last_name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.last_name)}
              placeholder="Nom du lutteur"
            />
            {errors.last_name && (
              <p className="text-destructive text-sm">{errors.last_name}</p>
            )}
          </div>
        </div>

        {/* Surnom et Région */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Surnom */}
          <div className="space-y-2">
            <Label
              htmlFor="nickname">
              Surnom
            </Label>
            <Input
              id="nickname"
              name="nickname"
              type="text"
              value={formData.nickname || ""}
              onChange={handleChange}
              placeholder="Surnom (optionnel)"
            />
          </div>

          {/* Région */}
          <div className="space-y-2">
            <Label
              htmlFor="region_id">
              Région {!fighter && preselectedRegion ? (
                <span className="text-xs text-muted-foreground">
                  (Présélectionnée)
                </span>
              ) : (
                <span className="text-destructive">*</span>
              )}
            </Label>
            <select
              id="region_id"
              name="region_id"
              value={formData.region_id || ""}
              onChange={handleChange}
              aria-invalid={Boolean(errors.region_id)}
              className="h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30 md:text-sm"
              disabled={loadingRegions || (!!preselectedRegion && !fighter)}
            >
              <option value="">Sélectionnez une région</option>
              {regions.map((region) => (
                <option
                  key={region.id}
                  value={region.id}
                  className="bg-popover text-popover-foreground"
                >
                  {region.name} {region.code ? `(${region.code})` : ""}
                  {region.id === preselectedRegion?.id && " ✓"}
                </option>
              ))}
            </select>
            {loadingRegions && (
              <p className="text-muted-foreground text-sm">
                Chargement des régions...
              </p>
            )}
            {errors.region_id && (
              <p className="text-destructive text-sm">{errors.region_id}</p>
            )}
            {preselectedRegion && !fighter && (
              <p className="text-xs text-muted-foreground">
                Région verrouillée pour ce formulaire
              </p>
            )}
          </div>
        </div>

        {/* Date et lieu de naissance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Date de naissance */}
          <div className="space-y-2">
            <Label
              htmlFor="birth_date">
              Date de naissance
            </Label>
            <Input
              id="birth_date"
              name="birth_date"
              type="date"
              value={formData.birth_date || ""}
              onChange={handleChange}
            />
          </div>

          {/* Lieu de naissance */}
          <div className="space-y-2">
            <Label
              htmlFor="birth_place">
              Lieu de naissance
            </Label>
            <Input
              id="birth_place"
              name="birth_place"
              type="text"
              value={formData.birth_place || ""}
              onChange={handleChange}
              placeholder="Ville de naissance"
            />
          </div>
        </div>

        {/* Taille et Poids */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Taille */}
          <div className="space-y-2">
            <Label htmlFor="height">
              Taille (m)
            </Label>
            <Input
              id="height"
              name="height"
              type="number"
              min="0.5"
              max="3.0"
              step="0.01"
              value={formData.height || ""}
              onChange={handleChange}
              placeholder="1.75"
            />
          </div>

          {/* Poids */}
          <div className="space-y-2">
            <Label htmlFor="weight">
              Poids (kg)
            </Label>
            <Input
              id="weight"
              name="weight"
              type="number"
              min="20"
              max="200"
              step="0.1"
              value={formData.weight || ""}
              onChange={handleChange}
              placeholder="85.5"
            />
          </div>
        </div>

        {/* Année de début, Classement, Style */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Année de début */}
          <div className="space-y-2">
            <Label
              htmlFor="debut_year">
              Année de début
            </Label>
            <Input
              id="debut_year"
              name="debut_year"
              type="number"
              min="1900"
              max={new Date().getFullYear()}
              value={formData.debut_year || ""}
              onChange={handleChange}
              placeholder="2010"
            />
          </div>

          {/* Classement */}
          <div className="space-y-2">
            <Label htmlFor="ranking">
              Classement
            </Label>
            <Input
              id="ranking"
              name="ranking"
              type="number"
              min="0"
              value={formData.ranking || ""}
              onChange={handleChange}
              placeholder="Position dans le classement"
            />
          </div>

          {/* Style de combat */}
          <div className="space-y-2">
            <Label
              htmlFor="fighting_style">
              Style de combat
            </Label>
            <Input
              id="fighting_style"
              name="fighting_style"
              type="text"
              value={formData.fighting_style || ""}
              onChange={handleChange}
              placeholder="Ex: Lutte traditionnelle, combat au sol..."
            />
          </div>
        </div>

        {/* Biographie */}
        <div className="space-y-2">
          <Label htmlFor="bio">
            Biographie
          </Label>
          <Textarea
            id="bio"
            name="bio"
            value={formData.bio || ""}
            onChange={handleChange}
            rows={4}
            placeholder="Biographie du lutteur, parcours, palmarès..."
          />
        </div>

        {/* Checkboxes */}
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <div className="flex items-center gap-2">
            <input
              id="is_active"
              name="is_active"
              type="checkbox"
              checked={formData.is_active}
              onChange={handleChange}
              className="size-4 shrink-0 rounded border-input accent-primary"
            />
            <Label
              htmlFor="is_active">
              Lutteur actif
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="is_champion"
              name="is_champion"
              type="checkbox"
              checked={formData.is_champion}
              onChange={handleChange}
              className="size-4 shrink-0 rounded border-input accent-primary"
            />
            <Label
              htmlFor="is_champion">
              Champion en titre
            </Label>
          </div>
        </div>

        {/* Boutons */}
        <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (formData.region_id && !fighter) {
                router.push(`/regions/${formData.region_id}?tab=fighters`);
              } else {
                router.back();
              }
            }}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" />
                {fighter ? "Modification..." : "Création..."}
              </>
            ) : (
              fighter ? "Modifier le lutteur" : "Créer le lutteur"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}