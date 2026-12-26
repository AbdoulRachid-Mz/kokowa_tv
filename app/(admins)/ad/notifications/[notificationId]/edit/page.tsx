"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { notificationSchema, NotificationInput } from "@/validation/schemas";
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
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { fetchJson } from "@/lib/client/fetch-json";
import { NOTIFICATION_ENTITIES, NOTIFICATION_PRIORITIES, NOTIFICATION_TYPES } from "@/utils/format-labels";
import { toast } from "sonner";

export default function NotificationFormPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const notificationId = params.notificationId as string;
  // Sur /create il n'y a pas d'identifiant dans l'adresse (undefined) : mode création.
  const isEditMode = Boolean(notificationId) && notificationId !== "create";

  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<Date | undefined>();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<NotificationInput>({
    resolver: zodResolver(notificationSchema) as any,
    defaultValues: {
      user_id: undefined, // à choisir : aucun envoi par défaut à un utilisateur
      title: "",
      message: "",
      notification_type: "system_notification",
      entity_type: undefined,
      entity_id: undefined,
      action_url: undefined,
      priority: "medium",
      is_read: false,
      expires_at: undefined,
    },
  });

  const notificationType = watch("notification_type");
  const selectedUserId = watch("user_id");

  // Charger la liste des utilisateurs
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch("/api/users?limit=100");
        if (response.ok) {
          const data = await response.json();
          setUsers(data.data || []);
        }
      } catch (error) {
        console.error("Erreur lors du chargement des utilisateurs:", error);
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsers();
  }, []);

  // Charger les données de la notification en mode édition
  useEffect(() => {
    if (isEditMode) {
      const fetchNotification = async () => {
        try {
          const data = await fetchJson<any>(`/api/notifications/${notificationId}`);

            // Préparer les valeurs pour le formulaire
            const formValues: NotificationInput = {
              user_id: data.user_id,
              title: data.title,
              message: data.message,
              notification_type: data.notification_type,
              is_read: data.is_read ?? false,
              entity_type: data.entity_type || undefined,
              entity_id: data.entity_id || undefined,
              action_url: data.action_url || undefined,
              priority: data.priority,
              expires_at: data.expires_at || undefined,
            };

            if (data.expires_at) {
              setExpiresAt(new Date(data.expires_at));
            }

            reset(formValues);
        } catch (error) {
          toast.error((error as Error).message);
          router.push("/ad/notifications");
        }
      };
      fetchNotification();
    }
  }, [notificationId, isEditMode, reset, router]);

  const onSubmit = async (data: NotificationInput) => {
    setLoading(true);
    setFormError(null);

    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          formData.append(key, value.toString());
        }
      });

      await fetchJson(
        isEditMode ? `/api/notifications/${notificationId}` : "/api/notifications",
        { method: isEditMode ? "PUT" : "POST", body: formData },
      );

      queryClient.invalidateQueries({ queryKey: ["entities", "notifications"] });
      queryClient.invalidateQueries({ queryKey: ["entity-stats", "notifications"] });
      toast.success(
        isEditMode
          ? "Notification modifiée avec succès"
          : "Notification créée avec succès"
      );

      // Rediriger après succès
      if (isEditMode) {
        router.push(`/ad/notifications/${notificationId}`);
      } else {
        router.push("/ad/notifications");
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

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle>
          {isEditMode
            ? "Modifier la notification"
            : "Créer une nouvelle notification"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {formError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Destinataire */}
          <div className="space-y-2">
            <Label htmlFor="user_id">
              Destinataire <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedUserId?.toString() || ""}
              onValueChange={(value) => setValue("user_id", Number(value), { shouldValidate: true })}
              disabled={loadingUsers}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un utilisateur" />
              </SelectTrigger>
              <SelectContent>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id.toString()}>
                    {user.username}
                    {user.first_name &&
                      ` (${user.first_name} ${user.last_name})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {loadingUsers && (
              <p className="text-muted-foreground text-sm mt-1">
                Chargement des utilisateurs...
              </p>
            )}
            {errors.user_id && (
              <p className="text-destructive text-sm">
                {errors.user_id.message}
              </p>
            )}
          </div>

          {/* Titre et type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">
                Titre <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                {...register("title")}
                placeholder="Titre de la notification"
              />
              {errors.title && (
                <p className="text-destructive text-sm">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notification_type">Type de notification</Label>
              <Select
                value={notificationType}
                onValueChange={(value) =>
                  setValue("notification_type", value as any)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(NOTIFICATION_TYPES).map(([value, { label }]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.notification_type && (
                <p className="text-destructive text-sm">
                  {errors.notification_type.message}
                </p>
              )}
            </div>
          </div>

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="message">
              Message <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="message"
              {...register("message")}
              placeholder="Contenu de la notification"
              rows={4}
            />
            {errors.message && (
              <p className="text-destructive text-sm">
                {errors.message.message}
              </p>
            )}
          </div>

          {/* Entité associée */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="entity_type">
                Sujet concerné (optionnel)
              </Label>
              <Select
                value={watch("entity_type") || "none"}
                onValueChange={(value) =>
                  setValue(
                    "entity_type",
                    value === "none" ? undefined : (value as NotificationInput["entity_type"])
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Aucun</SelectItem>
                  {Object.entries(NOTIFICATION_ENTITIES).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.entity_type && (
                <p className="text-destructive text-sm">
                  {errors.entity_type.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="entity_id">
                Numéro du sujet (optionnel)
              </Label>
              <Input
                id="entity_id"
                type="number"
                min="0"
                {...register("entity_id", {
                  setValueAs: (value) => (value ? Number(value) : undefined),
                })}
                placeholder="Ex. : 12"
              />
              {errors.entity_id && (
                <p className="text-destructive text-sm">
                  {errors.entity_id.message}
                </p>
              )}
            </div>
          </div>

          {/* URL d'action et priorité */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="action_url">Lien à ouvrir (optionnel)</Label>
              <Input
                id="action_url"
                type="text"
                inputMode="url"
                {...register("action_url", { setValueAs: (value) => value || undefined })}
                placeholder="/matches/12 ou https://…"
              />
              <p className="text-xs text-muted-foreground">
                Page ouverte quand on touche la notification
              </p>
              {errors.action_url && (
                <p className="text-destructive text-sm">
                  {errors.action_url.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priorité</Label>
              <Select
                value={watch("priority")}
                onValueChange={(value) => setValue("priority", value as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une priorité" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(NOTIFICATION_PRIORITIES).map(([value, { label }]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.priority && (
                <p className="text-destructive text-sm">
                  {errors.priority.message}
                </p>
              )}
            </div>
          </div>

          {/* Date d'expiration */}
          <div className="space-y-2">
            <Label>Date d'expiration (optionnel)</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !expiresAt && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {expiresAt
                    ? format(expiresAt, "PPP", { locale: fr })
                    : "Sélectionner une date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={expiresAt}
                  onSelect={(date) => {
                    setExpiresAt(date);
                    setValue(
                      "expires_at",
                      date ? date.toISOString() : undefined
                    );
                  }}
                  locale={fr}
                />
              </PopoverContent>
            </Popover>
            <div className="flex gap-2 mt-2">
              {expiresAt && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setExpiresAt(undefined);
                    setValue("expires_at", undefined);
                  }}
                >
                  Supprimer la date
                </Button>
              )}
            </div>
            {errors.expires_at && (
              <p className="text-destructive text-sm">
                {errors.expires_at.message}
              </p>
            )}
          </div>

          {/* Informations */}
          <Alert>
            <AlertDescription>
              {isEditMode
                ? "Les changements sont visibles immédiatement. La notification n'est pas renvoyée sur le téléphone."
                : "La notification est envoyée dès l'enregistrement. Après sa date d'expiration, elle n'apparaît plus dans la liste."}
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
                : "Créer la notification"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
