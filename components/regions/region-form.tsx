"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdvancedUpload } from "@/components/ui/advanced-upload";

interface RegionFormProps {
  region?: any;
  isEdit?: boolean;
}

export function RegionForm({ region, isEdit = false }: RegionFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: region?.name || "",
    code: region?.code || "",
    stadium_name: region?.stadium_name || "",
    description: region?.description || "",
    color: region?.color || "#3b82f6",
  });
  const [stadiumImage, setStadiumImage] = useState(
    region?.stadium_image || undefined
  );
  const [flagImage, setFlagImage] = useState(region?.flag_image || undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("code", formData.code);
      if (formData.description)
        formDataToSend.append("description", formData.description);
      if (formData.color) formDataToSend.append("color", formData.color);
      if (flagImage) formDataToSend.append("flag_image", flagImage);
      if (stadiumImage) formDataToSend.append("stadium_image", stadiumImage);
      if (formData.stadium_name) formDataToSend.append("stadium_name", formData.stadium_name);

      let result;
      if (isEdit && region) {
        result = await fetch(`/api/regions/${region.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.name,
            code: formData.code,
            description: formData.description,
            color: formData.color,
            flag_image: flagImage,
            stadium_name: formData.stadium_name,
            stadium_image: stadiumImage,
          }),
        }).then((res) => res.json());
      } else {
        result = await fetch("/api/regions", {
          method: "POST",
          body: formDataToSend,
        }).then((res) => res.json());
      }

      if (result.success) {
        router.push("/ad/regions");
        router.refresh();
      } else {
        setErrors({ submit: result.error || result.message || "Une erreur est survenue" });
      }
    } catch (error) {
      setErrors({
        submit:
          error instanceof Error
            ? error.message
            : "Erreur lors de l'enregistrement",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mx-auto w-full max-w-5xl">
        <Typography variant="h4" className="mb-3">
          {isEdit ? "Modifier la Région" : "Créer une Région"}
        </Typography>

        <Card>
          <CardHeader>
            <CardTitle>Informations de la région</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Drapeau de la région</Label>
                  <AdvancedUpload
                    value={flagImage}
                    onChange={setFlagImage}
                    maxSizeMB={2}
                    uploadPath="regions/flags"
              previewClassName="aspect-video [&_img]:object-contain"
                    isRounded={false}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Photo du stade</Label>
                  <AdvancedUpload
                    value={stadiumImage}
                    onChange={setStadiumImage}
                    maxSizeMB={2}
                    uploadPath="regions/stadiums"
              previewClassName="aspect-video"
                    isRounded={false}
                  />
                </div>
              </div>

              {/* nom et stade */}
                {/* Nom */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="name"
                      >
                      Nom de la région *
                    </Label>
                    <Input
                      id="name"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Ex : Zinder"
                      className={errors.name ? "border-destructive" : ""}
                    />
                    {errors.name && (
                      <p className="text-destructive text-sm">{errors.name}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="stadium_name"
                      >
                      Nom du stade
                    </Label>
                    <Input
                      id="stadium_name"
                      name="stadium_name"
                      type="text"
                      value={formData.stadium_name}
                      onChange={handleChange}
                      placeholder="Ex : Arène de Zinder"
                      className={errors.stadium_name ? "border-destructive" : ""}
                    />
                    {errors.stadium_name && (
                      <p className="text-destructive text-sm">
                        {errors.stadium_name}
                      </p>
                    )}
                  </div>
                </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Code */}
              <div className="space-y-2">
                <Label
                  htmlFor="code"
                  >
                  Code *
                </Label>
                <Input
                  id="code"
                  name="code"
                  type="text"
                  value={formData.code}
                  onChange={handleChange}
                  placeholder="Ex : ZR"
                  maxLength={10}
                  className={errors.code ? "border-destructive" : ""}
                />
                {errors.code && (
                  <p className="text-destructive text-sm">{errors.code}</p>
                )}
              </div>

              {/* Couleur */}
              <div className="space-y-2">
                <Label
                  htmlFor="color"
                  >
                  Couleur
                </Label>
                <div className="flex gap-4 items-center">
                  <Input
                    id="color"
                    name="color"
                    type="color"
                    value={formData.color}
                    onChange={handleChange}
                    className="w-20 h-10 p-1"
                  />
                  <Input
                    name="color"
                    aria-label="Code de la couleur"
                    value={formData.color}
                    onChange={handleChange}
                    className="flex-1"
                  />
                </div>
              </div>
               </div>

              {/* Description */}
              <div className="space-y-2">
                <Label
                  htmlFor="description"
                  >
                  Description
                </Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  
                  placeholder="Description de la région..."
                />
              </div>

              {/* Boutons */}
              <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/ad/regions")}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Enregistrement..."
                    : isEdit
                    ? "Modifier"
                    : "Créer"}
                </Button>
              </div>

              {errors.submit && (
                <div className="bg-destructive/10 border border-destructive/30 rounded p-3">
                  <Typography variant="body-sm" theme="danger">
                    {errors.submit}
                  </Typography>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
