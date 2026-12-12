/**
 * Browser-side image processing for admin uploads: decode (honouring EXIF rotation),
 * cap the longest side, and re-encode as high-quality WebP before it goes to the bucket.
 *
 * Done in the browser on purpose: photos straight off a phone are often larger than a
 * serverless request body is allowed to be, and this way only the small WebP is sent.
 */

/** Longest side allowed. Smaller images are never scaled up. 4K is plenty for the site. */
const MAX_DIMENSION = 3840;
/** Visually lossless for photos while typically cutting JPEG/PNG size by 30-80%. */
const WEBP_QUALITY = 0.92;

export interface ProcessedImage {
  blob: Blob;
  /** File extension to store under, without the dot. */
  ext: string;
  contentType: string;
}

/** Formats left untouched: SVG is vector, GIF may be animated (canvas would flatten it). */
const PASSTHROUGH = new Set(["image/svg+xml", "image/gif"]);

function extOf(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > -1 ? name.slice(dot + 1).toLowerCase() : "bin";
}

function passthrough(file: File): ProcessedImage {
  return { blob: file, ext: extOf(file.name), contentType: file.type || "application/octet-stream" };
}

/**
 * Converts a raster image to WebP. Falls back to the original file if the browser cannot
 * decode or encode WebP, so an upload never fails because of processing.
 */
export async function processImageForUpload(file: File): Promise<ProcessedImage> {
  if (typeof document === "undefined") return passthrough(file);
  if (!file.type.startsWith("image/") || PASSTHROUGH.has(file.type)) return passthrough(file);

  try {
    // "from-image" applies the EXIF orientation so phone photos don't end up sideways.
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return passthrough(file);
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", WEBP_QUALITY)
    );
    // Browsers that can't encode WebP (older Safari) silently hand back a PNG.
    if (!blob || blob.type !== "image/webp") return passthrough(file);

    return { blob, ext: "webp", contentType: "image/webp" };
  } catch (err) {
    console.warn("[processImageForUpload] falling back to original file:", err);
    return passthrough(file);
  }
}
