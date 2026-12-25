"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { Calendar, EyeOff, History, MapPin, Pen, Trophy, User } from "lucide-react";
import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchJson } from "@/lib/client/fetch-json";
import { safeImageSrc } from "@/lib/safe-image-src";
import { achievementPosition, achievementType } from "@/utils/format-labels";
import type { ArchiveFighterAchievement } from "@/types";

export default function ArchiveDetailPage() {
  const { archiveId } = useParams();
  const router = useRouter();
  const id = parseInt(archiveId as string);

  const [activeTab, setActiveTab] = useState("details");

  const { data: archive, isPending, error } = useQuery({
    queryKey: ["entities", "archives", "detail", id],
    queryFn: () =>
      fetchJson<ArchiveFighterAchievement>(
        `/api/archives/${id}?with_fighter=true&with_region=true&with_edition=true`,
      ),
    enabled: Number.isInteger(id),
  });

  if (isPending && Number.isInteger(id)) {
    return (
      <div className="text-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <Typography variant="h3" className="mt-4">
          Chargement du palmarès...
        </Typography>
      </div>
    );
  }

  if (!archive) {
    return (
      <div className="text-center py-20">
        <Typography variant="h3" className="mb-4">
          {error?.message ?? "Palmarès introuvable"}
        </Typography>
        <Button onClick={() => router.push("/ad/achievements")}>
          Retour aux palmarès
        </Button>
      </div>
    );
  }

  const position = achievementPosition(archive.position);
  const type = achievementType(archive.type);

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* En-tête avec actions */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row items-start justify-between gap-4">
            <div>
              <Typography variant="h2" weight="bold" className="mb-2">
                {archive.title}
              </Typography>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  <span aria-hidden className="mr-1">{type.icon}</span>
                  {type.label}
                </Badge>
                <Badge className={position.color}>
                  <Trophy className="h-3 w-3 mr-1" />
                  {position.icon} {position.label}
                </Badge>
                {archive.is_active === false && (
                  <Badge variant="outline">
                    <EyeOff className="h-3 w-3 mr-1" />
                    Masqué du site
                  </Badge>
                )}
                <Badge variant="outline">
                  <Calendar className="h-3 w-3 mr-1" />
                  {archive.year}
                </Badge>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={() => router.push(`/ad/achievements/${id}/edit`)}>
                <Pen className="h-4 w-4 mr-2" />
                Modifier
              </Button>
              <Button
                onClick={() => router.push("/ad/achievements")}
                variant="outline"
              >
                Retour
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Informations principales */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Carte Lutteur */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Lutteur
            </CardTitle>
          </CardHeader>
          <CardContent>
            {archive.fighter ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border">
                    <Image
                      src={safeImageSrc(archive.fighter.profile_image)}
                      alt={`${archive.fighter.first_name} ${archive.fighter.last_name}`}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <Typography variant="body-lg" weight="medium">
                      {archive.fighter.first_name} {archive.fighter.last_name}
                    </Typography>
                    {archive.fighter.nickname && (
                      <Typography variant="body-sm" theme="muted">
                        "{archive.fighter.nickname}"
                      </Typography>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Info label="ID" value={archive.fighter_id} />
                  {archive.fighter.is_champion && (
                    <Badge variant="default" className="w-fit">
                      Champion
                    </Badge>
                  )}
                </div>
              </div>
            ) : (
              <Typography theme="muted">Lutteur non disponible</Typography>
            )}
          </CardContent>
        </Card>

        {/* Carte Région */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Région
            </CardTitle>
          </CardHeader>
          <CardContent>
            {archive.region ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  {archive.region.flag_image && (
                    <div className="relative w-12 h-9 overflow-hidden rounded border">
                      <Image
                        src={archive.region.flag_image}
                        alt={archive.region.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <Typography variant="body-lg" weight="medium">
                      {archive.region.name}
                    </Typography>
                    <Typography variant="body-sm" theme="muted">
                      {archive.region.code}
                    </Typography>
                  </div>
                </div>
                <Info label="ID" value={archive.region_id} />
              </div>
            ) : (
              <Typography theme="muted">Région non disponible</Typography>
            )}
          </CardContent>
        </Card>

        {/* Carte Archive */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Informations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Info label="Identifiant" value={archive.id} />
            <Info label="Ajouté le" value={new Date(archive.created_at).toLocaleString("fr-FR")} />
            <Info label="Visibilité" value={archive.is_active === false ? "Masqué du site" : "Visible sur le site"} />
          </CardContent>
        </Card>
      </div>

      {/* Détails et description */}
      <Card>
        <CardHeader>
          <CardTitle>Détails du palmarès</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">Détails</TabsTrigger>
              <TabsTrigger value="description">Description</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Info label="Titre" value={archive.title} />
                <Info label="Année" value={archive.year} />
                <Info label="Place" value={position.label} />
                <Info
                  label="Édition"
                  value={
                    archive.edition?.edition_number
                      ? `Édition ${archive.edition.edition_number} (${archive.edition.year})`
                      : archive.edition_id
                  }
                />
              </div>
            </TabsContent>

            <TabsContent value="description" className="pt-4">
              {archive.description ? (
                <div className="prose max-w-none">
                  <Typography>{archive.description}</Typography>
                </div>
              ) : (
                <Typography theme="muted">Aucune description disponible</Typography>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Image du médaillon */}
      {archive.medal_image && (
        <Card>
          <CardHeader>
            <CardTitle>Médaillon</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <div className="relative w-48 h-48 rounded-full overflow-hidden border-4 border-yellow-400 shadow-lg">
              <Image
                src={safeImageSrc(archive.medal_image)}
                alt="Médaillon"
                fill
                className="object-cover"
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Composant Info réutilisable
function Info({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div>
      <Typography variant="body-sm" weight="medium" theme="muted" className="mb-1">
        {label}
      </Typography>
      <Typography className={!value ? "text-muted-foreground" : ""}>
        {value || "Non spécifié"}
      </Typography>
    </div>
  );
}