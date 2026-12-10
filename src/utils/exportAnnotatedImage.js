// ===================================================================
//   ICMR ORAL CANCER - ANNOTATED IMAGE EXPORTER (PURE FRONTEND)
//   Composites the clinical oral image (with active filters) and all
//   visible doctor/AI SVG annotations onto an HTML5 Canvas at full
//   image resolution, then downloads a clean PNG file client-side.
// ===================================================================

const DEFAULT_COLORS = {
  OSCC: "#ef4444",
  Leukoplakia: "#f59e0b",
  Erythroplakia: "#a855f7",
  OSMF: "#eab308",
  "Lichen Planus": "#3b82f6",
  "Aphthous Ulcer": "#10b981",
  "Normal Mucosa": "#64748b"
};

const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    if (typeof src === "string" && src.startsWith("http")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err || new Error("Failed to load image for export"));
    img.src = src;
  });

const hexToRgba = (hex, alpha) => {
  if (!hex || typeof hex !== "string" || !hex.startsWith("#")) {
    return `rgba(239, 68, 68, ${alpha})`;
  }
  const clean = hex.slice(1);
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0").slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const drawRoundedBadge = (ctx, text, x, y, bgColor, scale, occupiedBoxes = []) => {
  const fontSize = Math.max(11, Math.round(11 * scale));
  const padX = Math.max(6, Math.round(7 * scale));
  const height = Math.max(18, Math.round(19 * scale));
  const radius = Math.max(3, Math.round(3 * scale));
  const gap = Math.max(4, Math.round(4 * scale));

  ctx.save();
  ctx.font = `bold ${fontSize}px sans-serif`;
  const textW = ctx.measureText(text).width;
  const width = Math.round(textW + padX * 2);

  const clampedX = Math.max(4, Math.min(ctx.canvas.width - width - 4, x));
  let clampedY = Math.max(4, Math.min(ctx.canvas.height - height - 4, y));

  const overlapsAny = (bx, by) =>
    occupiedBoxes.some(
      (b) => bx < b.x + b.w + 2 && bx + width + 2 > b.x && by < b.y + b.h + 2 && by + height + 2 > b.y
    );

  // Nudge vertically if another badge (e.g., ROI pill) already occupies this spot
  let attempts = 0;
  while (overlapsAny(clampedX, clampedY) && attempts < 4) {
    const nextUp = clampedY - height - gap;
    clampedY = nextUp >= 4 ? nextUp : clampedY + height + gap;
    clampedY = Math.max(4, Math.min(ctx.canvas.height - height - 4, clampedY));
    attempts += 1;
  }

  occupiedBoxes.push({ x: clampedX, y: clampedY, w: width, h: height });

  ctx.globalAlpha = 0.92;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(clampedX, clampedY, width, height, radius);
  } else {
    ctx.rect(clampedX, clampedY, width, height);
  }
  ctx.fill();

  ctx.globalAlpha = 1.0;
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(text, clampedX + padX, clampedY + height / 2 + 0.5);
  ctx.restore();
};

/**
 * Renders the image + visible annotations onto an offscreen canvas and triggers PNG download.
 */
export const exportAnnotatedImage = async ({
  imageSrc,
  annotations = [],
  showBoundingBox = true,
  brightness = 0,
  contrast = 0,
  isInverted = false,
  fileName = "Annotated_Oral_Image.png"
}) => {
  if (!imageSrc) {
    throw new Error("No clinical image loaded to download.");
  }

  const img = await loadImageElement(imageSrc);
  const imgW = img.naturalWidth || 800;
  const imgH = img.naturalHeight || 600;

  const canvas = document.createElement("canvas");
  canvas.width = imgW;
  canvas.height = imgH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize image export canvas.");
  }

  // 1. Draw underlying clinical photo with active filter settings
  ctx.save();
  ctx.filter = `brightness(${100 + brightness}%) contrast(${100 + contrast}%) ${isInverted ? "invert(100%)" : ""}`.trim();
  ctx.drawImage(img, 0, 0, imgW, imgH);
  ctx.restore();

  // Scale strokes cleanly relative to image resolution (matches ~800px canvas proportions)
  const scale = Math.max(0.85, imgW / 680);
  const strokeW = Math.max(2, 2.5 * scale);

  const safeAnns = Array.isArray(annotations) ? annotations : [];
  const hasAIPolygon = safeAnns.some(
    (a) => a && a.visible !== false && a.aiGenerated && (a.type === "polygon" || a.type === "freehand")
  );
  const occupiedBoxes = [];

  // 2. Draw all visible annotations (without temporary selection halos/handles)
  for (const ann of safeAnns) {
    if (!ann || ann.visible === false || !ann.geometry) continue;
    if (!showBoundingBox && ann.type === "rectangle" && ann.aiGenerated) continue;

    const color = ann.color || DEFAULT_COLORS[ann.cancerType] || "#ef4444";
    const isAI = ann.aiGenerated === true;
    const labelText = `${ann.cancerType || "Lesion"} (${Math.round(ann.probability ?? 80)}%)`;

    if (ann.type === "rectangle") {
      const { x, y, width, height } = ann.geometry;
      if (typeof x !== "number" || typeof y !== "number") continue;
      const w = Math.max(10, width || 50);
      const h = Math.max(10, height || 50);

      ctx.save();
      ctx.fillStyle = hexToRgba(color, isAI ? 0.08 : 0.05);
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = color;
      ctx.lineWidth = strokeW;
      ctx.setLineDash(isAI ? [6 * scale, 3 * scale] : []);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();

      const badgeY = y >= 24 * scale ? y - 22 * scale : y + 4 * scale;
      if (isAI && hasAIPolygon) {
        drawRoundedBadge(ctx, "ROI", x + w - 36 * scale, badgeY, "#f97316", scale, occupiedBoxes);
      } else {
        drawRoundedBadge(ctx, labelText, x, badgeY, color, scale, occupiedBoxes);
      }
    } else if (ann.type === "circle") {
      const { cx, cy, r } = ann.geometry;
      if (typeof cx !== "number" || typeof cy !== "number" || typeof r !== "number") continue;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const badgeY = cy - r >= 24 * scale ? cy - r - 22 * scale : cy - r + 4 * scale;
      drawRoundedBadge(ctx, labelText, cx - 50 * scale, badgeY, color, scale, occupiedBoxes);
    } else if (ann.type === "point") {
      const { x, y } = ann.geometry;
      if (typeof x !== "number" || typeof y !== "number") continue;

      ctx.save();
      ctx.fillStyle = hexToRgba(color, 0.25);
      ctx.beginPath();
      ctx.arc(x, y, 12 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.arc(x, y, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawRoundedBadge(ctx, labelText, x + 10 * scale, y - 9 * scale, color, scale, occupiedBoxes);
    } else if (ann.type === "polygon" || ann.type === "freehand") {
      const pts = Array.isArray(ann.geometry.points)
        ? ann.geometry.points.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))
        : [];
      if (pts.length < 3) continue;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();

      ctx.fillStyle = hexToRgba(color, isAI ? 0.22 : 0.16);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = strokeW;
      ctx.lineJoin = "round";
      ctx.setLineDash(isAI ? [5 * scale, 3 * scale] : []);
      ctx.stroke();
      ctx.restore();

      // Discrete clinical landmark vertex dots
      for (const p of pts) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(1, 1.2 * scale);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      const avgX = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const minY = Math.min(...pts.map((p) => p.y));
      const badgeY = minY >= 24 * scale ? minY - 22 * scale : minY + 4 * scale;
      drawRoundedBadge(ctx, labelText, avgX - 55 * scale, badgeY, color, scale, occupiedBoxes);
    }
  }

  // 3. Download PNG directly in browser
  const safeName = (fileName || "Annotated_Oral_Image.png").replace(/[^\w.-]+/g, "_");
  const finalName = safeName.toLowerCase().endsWith(".png") ? safeName : `${safeName}.png`;

  await new Promise((resolve) => {
    if (typeof canvas.toBlob === "function") {
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = finalName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          // Allow the browser enough time to finish streaming the blob before revoking
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }
        resolve();
      }, "image/png");
    } else {
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = finalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      resolve();
    }
  });
};
