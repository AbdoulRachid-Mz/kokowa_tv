"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Resolver, useForm } from "react-hook-form";
import { z } from "zod";
import { videoSchema, VideoInput } from "@/validation/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdvancedUpload } from "@/components/ui/advanced-upload";
import { ImageIcon, Video, Link } from "lucide-react";
import { toast } from "sonner";

export default function VideoFormPage() {
  const params = useParams();
  const router = useRouter();
  const videoId = params.videoId as string;
  // Sur /create il n'y a pas d'identifiant dans l'adresse (undefined) : mode création.
  const isEditMode = Boolean(videoId) && videoId !== "create";

  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<VideoInput>({
    resolver: zodResolver(videoSchema) as Resolver<VideoInput>,
    defaultValues: {
      title: "",
      slug: "",
      description: "",
      video_url: "",
      thumbnail_url: "",
      duration: undefined,
      type: "youtube",
      category: "match",
      is_live: false,
      is_featured: false,
      view_count: 0,
      like_count: 0,
      published_at: undefined,
    },
  });

  const videoUrl = watch("video_url");
  const thumbnailUrl = watch("thumbnail_url");
  const type = watch("type");
  const isLive = watch("is_live");

  // Générer automatiquement le slug à partir du titre
  useEffect(() => {
    const title = watch("title");
    if (title && !isEditMode) {
      const slug = title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
      setValue("slug", slug);
    }
  }, [watch("title"), isEditMode, setValue]);

  // Charger les données de la vidéo en mode édition
  useEffect(() => {
    if (isEditMode) {
      const fetchVideo = async () => {
        try {
          const response = await fetch(`/api/videos/${videoId}`);
          if (response.ok) {
            const data = await response.json();
            const video = data;

            // Préparer les valeurs pour le formulaire
            const formValues: VideoInput = {
              title: video.title,
              slug: video.slug,
              description: video.description || "",
              video_url: video.video_url,
              thumbnail_url: video.thumbnail_url || "",
              duration: video.duration ?? undefined,
              type: video.type,
              category: video.category,
              is_live: video.is_live,
              is_featured: video.is_featured,
              view_count: video.view_count ?? 0,
              like_count: video.like_count ?? 0,
              published_at: video.published_at ?? undefined,
            };

            reset(formValues);
          } else {
            toast.error("Erreur lors du chargement de la vidéo");
            router.push("/ad/videos");
          }
        } catch (error) {
          console.error("Erreur:", error);
          toast.error("Erreur réseau");
        }
      };
      fetchVideo();
    }
  }, [videoId, isEditMode, reset, router]);

  const onSubmit = async (data: VideoInput) => {
    setLoading(true);
    setFormError(null);

    try {
      // Nettoyer les données
      const cleanedData = {
        ...data,
        duration: data.duration ? Number(data.duration) : undefined,
        is_live: Boolean(data.is_live),
        is_featured: Boolean(data.is_featured),
      };

      const formData = new FormData();
      Object.entries(cleanedData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          formData.append(key, value.toString());
        }
      });

      const url = isEditMode ? `/api/videos/${videoId}` : "/api/videos";
      const method = isEditMode ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erreur lors de l'enregistrement");
      }

      toast.success(
        isEditMode ? "Vidéo modifiée avec succès" : "Vidéo créée avec succès"
      );

      // Rediriger après succès
      if (isEditMode) {
        router.push(`/ad/videos/${videoId}`);
      } else {
        router.push("/ad/videos");
      }
    } catch (error) {
      console.error("Erreur:", error);
      setFormError(
        error instanceof Error ? error.message : "Une erreur est survenue"
      );
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setLoading(false);
    }
  };

  const videoTypes = [
    { value: "youtube", label: "YouTube" },
    { value: "facebook", label: "Facebook" },
    { value: "tiktok", label: "TikTok" },
    { value: "vimeo", label: "Vimeo" },
    { value: "upload", label: "Upload direct" },
    { value: "rtmp", label: "RTMP/Live Stream" },
  ];

  const categories = [
    { value: "match", label: "Combat" },
    { value: "interview", label: "Interview" },
    { value: "highlights", label: "Meilleurs moments" },
    { value: "training", label: "Entraînement" },
    { value: "documentary", label: "Documentaire" },
    { value: "ceremony", label: "Cérémonie" },
  ];

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle>
          {isEditMode ? "Modifier la vidéo" : "Ajouter une nouvelle vidéo"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {formError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Informations de base */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">
                Titre <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                {...register("title")}
                placeholder="Titre de la vidéo"
              />
              {errors.title && (
                <p className="text-destructive text-sm">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug">
                Slug <span className="text-destructive">*</span>
              </Label>
              <Input
                id="slug"
                {...register("slug")}
                placeholder="slug-de-la-video"
              />
              <p className="text-xs text-muted-foreground">
                Identifiant unique pour l'URL
              </p>
              {errors.slug && (
                <p className="text-destructive text-sm">
                  {errors.slug.message}
                </p>
              )}
            </div>
          </div>

          {/* URL de la vidéo */}
          <div className="space-y-2">
            <Label htmlFor="video_url">
              URL de la vidéo <span className="text-destructive">*</span>
            </Label>
            <Input
              id="video_url"
              {...register("video_url")}
              placeholder="https://www.youtube.com/watch?v=..."
            />
            <p className="text-xs text-muted-foreground">
              Lien vers la vidéo sur YouTube, Vimeo, Facebook, ou URL directe
            </p>
            {errors.video_url && (
              <p className="text-destructive text-sm">
                {errors.video_url.message}
              </p>
            )}
          </div>

          {/* Type et catégorie */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Plateforme</Label>
              <Select
                value={type}
                onValueChange={(value) => setValue("type", value as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une plateforme" />
                </SelectTrigger>
                <SelectContent>
                  {videoTypes.map((videoType) => (
                    <SelectItem key={videoType.value} value={videoType.value}>
                      {videoType.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type && (
                <p className="text-destructive text-sm">
                  {errors.type.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Catégorie</Label>
              <Select
                value={watch("category")}
                onValueChange={(value) => setValue("category", value as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une catégorie" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-destructive text-sm">
                  {errors.category.message}
                </p>
              )}
            </div>
          </div>

          {/* Miniature */}
          <div className="space-y-2">
            <Label className="block text-sm font-medium text-foreground mb-2">
              Miniature (optionnel)
            </Label>
            <AdvancedUpload
              value={thumbnailUrl || ""}
              onChange={(url) => setValue("thumbnail_url", url)}
              maxSizeMB={2}
              maxWidthOrHeight={1280}
              uploadPath="videos/thumbnails"
              isRounded={false}
              emptyPreview={
                <div className="text-center border-2 border-dashed border-input rounded-lg p-6">
                  <ImageIcon className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Aucune miniature sélectionnée
                  </p>
                </div>
              }
            />
            {errors.thumbnail_url && (
              <p className="text-destructive text-sm">
                {errors.thumbnail_url.message}
              </p>
            )}
          </div>

          {/* Durée et options */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="duration">Durée en secondes (optionnel)</Label>
              <Input
                id="duration"
                type="number"
                min="0"
                {...register("duration", { valueAsNumber: true })}
                placeholder="300"
              />
              <p className="text-xs text-muted-foreground">
                Durée en secondes (ex: 300 = 5 minutes)
              </p>
              {errors.duration && (
                <p className="text-destructive text-sm">
                  {errors.duration.message}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is_live"
                  {...register("is_live")}
                  className="size-4 shrink-0 rounded border-input accent-primary"
                />
                <Label htmlFor="is_live" className="text-sm font-medium">
                  Vidéo en direct
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is_featured"
                  {...register("is_featured")}
                  className="size-4 shrink-0 rounded border-input accent-primary"
                />
                <Label htmlFor="is_featured" className="text-sm font-medium">
                  Mettre en vedette
                </Label>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (optionnel)</Label>
            <Textarea
              id="description"
              {...register("description")}
              placeholder="Description détaillée de la vidéo..."
              rows={4}
            />
            {errors.description && (
              <p className="text-destructive text-sm">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Informations */}
          <Alert>
            <AlertDescription>
              {isEditMode
                ? "Modifiez les informations de la vidéo. Les changements seront visibles immédiatement."
                : "Ajoutez une nouvelle vidéo. Assurez-vous que l'URL est accessible et valide."}
            </AlertDescription>
          </Alert>

          {/* Boutons */}
          <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={loading}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading
                ? "Enregistrement..."
                : isEditMode
                ? "Mettre à jour"
                : "Ajouter la vidéo"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
