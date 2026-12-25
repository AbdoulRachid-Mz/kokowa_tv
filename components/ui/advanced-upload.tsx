// components/ui/advanced-upload.tsx
"use client";

import { safeImageSrc } from "@/lib/safe-image-src";
import React, { useState, useRef, useCallback } from "react";
import { Upload, X, ImageIcon, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn, formatBytes } from "@/lib/utils";
import Image from "next/image";
import { compressImage, uploadToCloudinary } from "@/utils/image-upload-utils";

interface AdvancedUploadProps {
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  uploadPath?: string;
  uploadPreset?: string;
  className?: string;
  isRounded?: boolean;
  previewClassName?: string;
  emptyPreview?: React.ReactNode;
  dropzoneOptions?: {
    accept?: Record<string, string[]>;
    maxFiles?: number;
  };
  isAutoUpload?: boolean;
}

export function AdvancedUpload({
  value,
  onChange,
  disabled = false,
  maxSizeMB = 1,
  maxWidthOrHeight = 1920,
  uploadPath = "images",
  uploadPreset = "games_trafics",
  className,
  isRounded = false,
  previewClassName,
  emptyPreview,
  dropzoneOptions = {
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    maxFiles: 1
  },
  isAutoUpload = true,
}: AdvancedUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setError("Choisissez une image (PNG, JPG ou WEBP).");
        return;
      }

      try {
        setIsUploading(true);
        setUploadProgress(10);
        setFileName(file.name);
        setOriginalSize(file.size);
        setError(null);

        // Compression de l'image
        const compressedFile = await compressImage(file, {
          maxSizeMB,
          maxWidthOrHeight,
          onProgress: (progress: number) => {
            setUploadProgress(10 + Math.round(progress * 60));
          },
        });

        setCompressedSize(compressedFile.size);
        setUploadProgress(70);

        if (isAutoUpload) {
          // Upload automatique
          const result = await uploadToCloudinary(compressedFile, {
            uploadPath,
            uploadPreset,
          });

          setUploadProgress(90);

          if (result.success && result.url) {
            setUploadProgress(100);
            onChange(result.url);
          } else {
            throw new Error(result.error);
          }
        } else {
          // Stockage temporaire pour upload différé
          const objectUrl = URL.createObjectURL(compressedFile);
          onChange(objectUrl);
          setUploadProgress(100);
        }
      } catch (error) {
        console.error("Erreur lors du traitement:", error);
        setUploadProgress(0);
        setError("L'image n'a pas pu être envoyée. Réessayez.");
      } finally {
        setIsUploading(false);
        // Permet de choisir de nouveau le même fichier
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [maxSizeMB, maxWidthOrHeight, onChange, uploadPath, uploadPreset, isAutoUpload]
  );

  const handleRemove = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    setOriginalSize(null);
    setCompressedSize(null);
    setFileName(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, [onChange]);

  return (
    <div className={cn("space-y-4", className)}>
      <div className={cn(
        "relative overflow-hidden border border-border rounded-lg transition-all",
        isRounded ? "rounded-full" : "rounded-lg",
        !value ? "border-dashed bg-muted/30" : "bg-card",
        "cursor-pointer hover:border-primary/50",
        isDragging && "border-primary bg-primary/5",
        disabled && "opacity-50 cursor-not-allowed"
      )}
        onClick={() => !disabled && !value && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !value) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!disabled && !value && !isUploading) void handleFileSelect(e.dataTransfer.files[0]);
        }}
      >
        <Input
          ref={inputRef}
          type="file"
          accept={Object.entries(dropzoneOptions?.accept || {})
            .map(([_, exts]) => exts)
            .flat()
            .join(',')}
          onChange={(e) => void handleFileSelect(e.target.files?.[0])}
          disabled={disabled || isUploading}
          className="hidden"
        />
        
        {value ? (
          <>
            <div className={cn(
              "aspect-square relative bg-muted overflow-hidden",
              previewClassName,
              isRounded ? "rounded-full" : "rounded-t-lg"
            )}>
              <Image
                src={safeImageSrc(value)}
                alt="Image choisie"
                fill
                className={cn(
                  "object-cover transition-transform hover:scale-105",
                  isRounded ? "rounded-full" : "rounded-t-lg"
                )}
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </div>
            <div className="absolute top-3 right-3">
              <Button
                type="button"
                variant="destructive"
                size="icon"
                onClick={handleRemove}
                disabled={disabled}
                className="h-8 w-8 rounded-full shadow-md"
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Supprimer l&apos;image</span>
              </Button>
            </div>
            {fileName && !isRounded && (
              <div className="p-3 bg-background/90 backdrop-blur-sm text-sm border-t">
                <div className="flex items-center justify-between">
                  <p className="font-medium truncate flex-1">{fileName}</p>
                  {originalSize !== null && compressedSize !== null && (
                    <Badge variant="outline" className="ml-2 text-xs">
                      {Math.round((compressedSize / originalSize) * 100)}%
                    </Badge>
                  )}
                </div>
                {originalSize !== null && compressedSize !== null && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatBytes(compressedSize)} • Économisé {formatBytes(originalSize - compressedSize)}
                  </p>
                )}
              </div>
            )}
          </>
        ) : (
          <div className={cn(
            "p-6 flex flex-col items-center justify-center space-y-3",
            isRounded ? "w-32 h-32" : "min-h-[180px]"
          )}>
            {isUploading ? (
              <div className="w-full space-y-4 text-center">
                <div className="flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
                <Progress value={uploadProgress} className="h-2 w-full" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    {uploadProgress < 70 ? "Compression..." : "Envoi..."}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {uploadProgress} %
                  </p>
                </div>
              </div>
            ) : emptyPreview ? (
              <div className="w-full h-full flex items-center justify-center">
                {emptyPreview}
              </div>
            ) : (
              <>
                <div className="p-3 rounded-full bg-primary/10">
                  <ImageIcon className="h-6 w-6 text-primary" />
                </div>
                {!isRounded && (
                  <div className="text-center space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      Glissez-déposez ou cliquez pour choisir une image
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PNG, JPG, WEBP (réduite à {maxSizeMB} Mo)
                    </p>
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={disabled || isUploading}
                    onClick={(e) => {
                      e.stopPropagation();
                      inputRef.current?.click();
                    }}
                    className="gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Choisir
                  </Button>
                </div>
                {error && (
                  <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 text-center">
                    <p className="text-xs text-destructive font-medium">{error}</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setError(null)}
                      className="mt-1 text-xs h-6"
                    >
                      Fermer
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
