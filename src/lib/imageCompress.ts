/** Shown when a HEIC photo can't be turned into a JPEG */
export const HEIC_PROBLEM =
  "This photo is in HEIC format and could not be converted. Take a screenshot of the photo and upload that, or set your camera to save photos as JPEG.";

/**
 * HEIC/HEIF is the default photo format on iPhones and some Android phones. Most
 * browsers can't show it, so a HEIC upload appears as a blank photo. Some phones
 * give no file type, so the file name is checked too.
 */
export function isHeicFile(file: File): boolean {
  return /^image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

function jpegName(name: string) {
  return name.replace(/\.[^.]+$/, "") + ".jpg";
}

async function bitmapToJpeg(bitmap: ImageBitmap, width: number, height: number, quality: number): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fff"; // transparent PNGs get a white background instead of black
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/**
 * Turn a HEIC/HEIF photo into a JPEG that every browser can show. Other files are
 * returned unchanged. Returns null if a HEIC photo can't be converted.
 */
export async function heicToJpeg(file: File): Promise<File | null> {
  if (!isHeicFile(file)) return file;

  // The decoder is large (~3 MB), so it is only downloaded when a HEIC photo is picked
  try {
    const { heicTo } = await import("heic-to");
    const blob = await heicTo({ blob: file, type: "image/jpeg", quality: 0.9 });
    if (blob.size > 0) return new File([blob], jpegName(file.name), { type: "image/jpeg", lastModified: file.lastModified });
  } catch (err) {
    console.error("HEIC decoder failed, trying the browser:", err);
  }

  // Safari can read HEIC itself, and some files named .heic are really JPEGs
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const blob = await bitmapToJpeg(bitmap, bitmap.width, bitmap.height, 0.9);
    bitmap.close();
    if (blob && blob.size > 0) return new File([blob], jpegName(file.name), { type: "image/jpeg", lastModified: file.lastModified });
  } catch (err) {
    console.error("Browser could not read HEIC photo:", err);
  }
  return null;
}

/**
 * Shrink a photo in the browser before upload: longest side max 1600 px, JPEG ~80% quality.
 * A typical 4-8 MB phone photo becomes ~250-350 KB with no visible difference on screen.
 * HEIC photos are converted to JPEG first; if that fails this throws, because a HEIC
 * upload would show as a blank photo. Other files the browser can't read are used as they are.
 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.8): Promise<File> {
  if (isHeicFile(file)) {
    const converted = await heicToJpeg(file);
    if (!converted) throw new Error(HEIC_PROBLEM);
    file = converted;
  }
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;

  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    // Already small enough: keep the original
    if (scale === 1 && file.size <= 500 * 1024) {
      bitmap.close();
      return file;
    }

    const blob = await bitmapToJpeg(bitmap, width, height, quality);
    bitmap.close();
    if (!blob || blob.size >= file.size) return file;

    return new File([blob], jpegName(file.name), { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}
