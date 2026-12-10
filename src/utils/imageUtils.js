// ============================================================
//   ICMR ORAL CANCER - CLINICAL IMAGE PREPROCESSING UTILITY
//   Standardizes & resizes images from mobile phones, cameras,
//   and scanners to fixed dimensions (800x800) so annotations,
//   AI detection, and bounding boxes align accurately across all devices.
// ============================================================

export const STANDARD_IMAGE_WIDTH = 800;
export const STANDARD_IMAGE_HEIGHT = 800;

/**
 * Resizes any uploaded image (File, Blob, or base64/URL) to standardized fixed dimensions.
 * - Preserves aspect ratio with clinical neutral framing.
 * - Ensures all coordinates, bounding boxes, and MedSAM polygons share a unified coordinate space.
 * - Normalizes high-resolution mobile photos (e.g. 12MP/48MP) to standard size, preventing
 *   localStorage QuotaExceeded errors and canvas coordinate drift.
 *
 * @param {File|Blob|string} fileOrDataUrl - The source image
 * @param {number} targetWidth - Default 800
 * @param {number} targetHeight - Default 800
 * @param {number} quality - JPEG compression quality 0..1 (default 0.90)
 * @returns {Promise<string>} Standardized base64 data URL
 */
export const resizeImageToFixedDimensions = (
  fileOrDataUrl,
  targetWidth = STANDARD_IMAGE_WIDTH,
  targetHeight = STANDARD_IMAGE_HEIGHT,
  quality = 0.90
) => {
  return new Promise((resolve) => {
    if (!fileOrDataUrl) {
      resolve("");
      return;
    }

    const processSource = (src) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(src);
            return;
          }

          // Neutral dark clinical background (#0f172a)
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(0, 0, targetWidth, targetHeight);

          // Fit image within target dimensions preserving natural aspect ratio
          const scale = Math.min(targetWidth / img.width, targetHeight / img.height);
          const drawW = Math.round(img.width * scale);
          const drawH = Math.round(img.height * scale);
          const drawX = Math.round((targetWidth - drawW) / 2);
          const drawY = Math.round((targetHeight - drawH) / 2);

          // High-quality bicubic/bilinear smoothing
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, drawX, drawY, drawW, drawH);

          const resultDataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve(resultDataUrl);
        } catch (err) {
          console.warn("resizeImageToFixedDimensions error, using original src:", err);
          resolve(src);
        }
      };

      img.onerror = (err) => {
        console.warn("Failed to load image for resizing, using original:", err);
        resolve(src);
      };

      img.src = src;
    };

    if (typeof fileOrDataUrl === "string") {
      processSource(fileOrDataUrl);
    } else if (fileOrDataUrl instanceof Blob || fileOrDataUrl instanceof File) {
      const reader = new FileReader();
      reader.onload = (e) => processSource(e.target.result);
      reader.onerror = () => resolve("");
      reader.readAsDataURL(fileOrDataUrl);
    } else {
      resolve("");
    }
  });
};
