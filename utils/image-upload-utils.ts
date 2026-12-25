// utils/image-upload-utils.ts
import imageCompression from "browser-image-compression";

export interface UploadOptions {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  uploadPath?: string;
  uploadPreset?: string;
  cloudName?: string;
}

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
  originalSize?: number;
  compressedSize?: number;
}

export const compressImage = async (
  file: File,
  options: {
    maxSizeMB: number;
    maxWidthOrHeight: number;
    onProgress?: (progress: number) => void;
  }
): Promise<File> => {
  const compressionOptions = {
    maxSizeMB: options.maxSizeMB,
    maxWidthOrHeight: options.maxWidthOrHeight,
    useWebWorker: true,
    onProgress: options.onProgress,
  };

  return await imageCompression(file, compressionOptions);
};

export const uploadToCloudinary = async (
  file: File,
  options: UploadOptions
): Promise<UploadResult> => {
  const {
    uploadPath = "images",
    uploadPreset = "games_trafics",
    cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "duathyzaj",
  } = options;

  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);
    formData.append("folder", uploadPath);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Upload failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    return {
      success: true,
      url: data.secure_url,
      originalSize: file.size,
      compressedSize: file.size,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown upload error",
    };
  }
};
