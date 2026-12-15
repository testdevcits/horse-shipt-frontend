import imageCompression from "browser-image-compression";

// Keep originals for PDFs/documents; only raster images are recompressed.
export const compressImageForUpload = async (file) => {
  if (!(file instanceof File) || !file.type.startsWith("image/")) return file;
  // Avoid inflating small files and preserve transparency-capable PNGs when possible.
  if (file.size <= 1024 * 1024) return file;
  try {
    return await imageCompression(file, {
      maxSizeMB: 1,
      maxWidthOrHeight: 2048,
      useWebWorker: true,
      fileType: file.type === "image/png" ? "image/png" : "image/jpeg",
      initialQuality: 0.82,
    });
  } catch {
    return file;
  }
};
