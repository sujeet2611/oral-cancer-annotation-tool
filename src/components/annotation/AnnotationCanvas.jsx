import React, { useRef, useState, useEffect, useCallback } from "react";
import { FaCloudUploadAlt } from "react-icons/fa";

export default function AnnotationCanvas({
  imageSrc,
  annotations,
  setAnnotations,
  selectedAnnotationId,
  setSelectedAnnotationId,
  activeTool,
  zoom,
  brightness,
  contrast,
  isInverted,
  onImageUpload,
  cancerTypesMap,
  onImageSizeChange,
  showBoundingBox = true
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const imageElRef = useRef(null);

  // Drag & Draw state
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 });
  const [activePolygonPoints, setActivePolygonPoints] = useState([]);
  const [freehandPoints, setFreehandPoints] = useState([]);
  const [isDraggingShape, setIsDraggingShape] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [draggingVertexIndex, setDraggingVertexIndex] = useState(null);
  const [boxResizeHandle, setBoxResizeHandle] = useState(null);
  const [initialBoxGeom, setInitialBoxGeom] = useState(null);

  // Natural Image Dimensions
  const [imageSize, setImageSize] = useState({ width: 800, height: 600 });
  const [isDragOver, setIsDragOver] = useState(false);

  // Available container dimensions for responsive image fitting
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });

  const safeAnnotations = Array.isArray(annotations) ? annotations : [];

  // Track container viewport dimensions so the image maximally fills the canvas container
  useEffect(() => {
    if (!containerRef.current) return;
    const updateContainerSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        // subtract 12px padding on each side (24px total)
        const w = Math.max(200, Math.floor(rect.width - 24));
        const h = Math.max(200, Math.floor(rect.height - 24));
        setContainerSize({ width: w, height: h });
      }
    };
    updateContainerSize();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(updateContainerSize);
      ro.observe(containerRef.current);
      return () => ro.disconnect();
    }
  }, [imageSrc]);

  // Calculate optimal fit dimensions so the image maximally fills the canvas container
  const imgW = imageSize.width || 800;
  const imgH = imageSize.height || 600;
  const imgAspect = imgW / imgH;
  const containerW = containerSize.width || 800;
  const containerH = containerSize.height || 600;
  const containerAspect = containerW / containerH;

  let fitWidth, fitHeight;
  if (imgAspect > containerAspect) {
    fitWidth = containerW;
    fitHeight = Math.max(100, Math.round(containerW / imgAspect));
  } else {
    fitHeight = containerH;
    fitWidth = Math.max(100, Math.round(containerH * imgAspect));
  }

  // Exact scale factor: viewBox coordinate units per actual screen pixel
  const scale = (imgW > 0 && fitWidth > 0) ? imgW / fitWidth : 1;
  const spx = (px) => Math.max(1, Math.round(px * scale));

  // Load Image onto hidden canvas / read from DOM to track actual pixel dimensions.
  useEffect(() => {
    if (!imageSrc) return;

    // Fast path: if the DOM image is already mounted & loaded with natural dimensions
    if (imageElRef.current && imageElRef.current.naturalWidth > 0) {
      const size = { width: imageElRef.current.naturalWidth, height: imageElRef.current.naturalHeight };
      setImageSize(size);
      if (onImageSizeChange) onImageSizeChange(size);
      return;
    }

    const img = new Image();
    // Do NOT set crossOrigin for data: or blob: URLs (causes silent failure in Chrome)
    if (typeof imageSrc === "string" && imageSrc.startsWith("http")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      const size = { width: img.naturalWidth || 800, height: img.naturalHeight || 600 };
      setImageSize(size);
      if (onImageSizeChange) onImageSizeChange(size);
    };
    img.onerror = () => {
      const domImg = imageElRef.current || document.querySelector(".underlying-image");
      if (domImg && domImg.naturalWidth > 0) {
        const size = { width: domImg.naturalWidth, height: domImg.naturalHeight };
        setImageSize(size);
        if (onImageSizeChange) onImageSizeChange(size);
      }
    };
    img.src = imageSrc;
  }, [imageSrc, onImageSizeChange]);

  // Convert mouse event coordinates relative to image scale (0 to 100 percentage or pixel values)
  const getCanvasCoords = useCallback(
    (e) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      const scaleX = imageSize.width / rect.width;
      const scaleY = imageSize.height / rect.height;

      const x = Math.max(0, Math.min(imageSize.width, (clientX - rect.left) * scaleX));
      const y = Math.max(0, Math.min(imageSize.height, (clientY - rect.top) * scaleY));

      return { x: Math.round(x), y: Math.round(y) };
    },
    [imageSize]
  );

  // Check if a point hits inside an annotation (supports rectangle, circle, point, polygon, freehand)
  const isPointInRect = (px, py, ann) => {
    if (!ann || !ann.geometry || ann.visible === false) return false;
    if (!showBoundingBox && ann.type === "rectangle" && ann.aiGenerated) return false;
    if (ann.type === "rectangle") {
      const { x, y, width, height } = ann.geometry;
      return px >= x && px <= x + width && py >= y && py <= y + height;
    }
    if (ann.type === "circle") {
      const { cx, cy, r } = ann.geometry;
      const dist = Math.hypot(px - cx, py - cy);
      return dist <= r;
    }
    if (ann.type === "point") {
      const { x, y } = ann.geometry;
      return Math.hypot(px - x, py - y) <= 15;
    }
    if (ann.type === "polygon" || ann.type === "freehand") {
      const pts = ann.geometry.points;
      if (!Array.isArray(pts) || pts.length < 3) return false;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i].x, yi = pts[i].y;
        const xj = pts[j].x, yj = pts[j].y;
        const intersect = ((yi > py) !== (yj > py)) &&
          (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }
    return false;
  };

  // MOUSE DOWN HANDLER
  const handleMouseDown = (e) => {
    if (!imageSrc) return;
    const coords = getCanvasCoords(e);

    // 1. Check if user clicked an interactive vertex or box resize handle on currently selected annotation
    const activeAnn = safeAnnotations.find((a) => a && a.id === selectedAnnotationId);
    if (activeAnn && activeTool === "select") {
      // Polygon / Freehand vertex grab handle (within 14px)
      if ((activeAnn.type === "polygon" || activeAnn.type === "freehand") && Array.isArray(activeAnn.geometry?.points)) {
        const pts = activeAnn.geometry.points;
        for (let i = 0; i < pts.length; i++) {
          if (Math.hypot(coords.x - pts[i].x, coords.y - pts[i].y) <= 14) {
            setDraggingVertexIndex(i);
            return;
          }
        }
      }
      // Rectangle 8-point resize/extension handles
      if (activeAnn.type === "rectangle" && activeAnn.geometry) {
        const { x, y, width, height } = activeAnn.geometry;
        const handles = [
          { name: "nw", x, y },
          { name: "ne", x: x + width, y },
          { name: "se", x: x + width, y: y + height },
          { name: "sw", x, y: y + height },
          { name: "n",  x: x + width / 2, y },
          { name: "s",  x: x + width / 2, y: y + height },
          { name: "w",  x, y: y + height / 2 },
          { name: "e",  x: x + width, y: y + height / 2 }
        ];
        for (const h of handles) {
          if (Math.hypot(coords.x - h.x, coords.y - h.y) <= 14) {
            setBoxResizeHandle(h.name);
            setInitialBoxGeom({ ...activeAnn.geometry, startCoords: coords });
            return;
          }
        }
      }
    }

    if (activeTool === "select") {
      // Find clicked annotation
      const clicked = safeAnnotations
        .slice()
        .reverse()
        .find((ann) => ann && ann.visible !== false && isPointInRect(coords.x, coords.y, ann));

      if (clicked) {
        setSelectedAnnotationId(clicked.id);
        setIsDraggingShape(true);
        if (clicked.type === "rectangle") {
          setDragOffset({ x: coords.x - clicked.geometry.x, y: coords.y - clicked.geometry.y });
        } else if (clicked.type === "circle") {
          setDragOffset({ x: coords.x - clicked.geometry.cx, y: coords.y - clicked.geometry.cy });
        } else if (clicked.type === "point") {
          setDragOffset({ x: coords.x - clicked.geometry.x, y: coords.y - clicked.geometry.y });
        } else if (clicked.type === "polygon" || clicked.type === "freehand") {
          setDragOffset({
            x: coords.x,
            y: coords.y,
            initialPoints: clicked.geometry.points ? clicked.geometry.points.map((p) => ({ ...p })) : []
          });
        }
      } else {
        setSelectedAnnotationId(null);
      }
      return;
    }

    if (activeTool === "rectangle" || activeTool === "circle") {
      setIsDrawing(true);
      setStartPos(coords);
      setCurrentPos(coords);
    } else if (activeTool === "point") {
      const newAnn = {
        id: "ann_" + Date.now(),
        type: "point",
        cancerType: "Leukoplakia",
        probability: 85,
        severity: "Moderate Dysplasia",
        location: "Buccal Mucosa",
        notes: "Biopsy site marked",
        color: "#f59e0b",
        visible: true,
        geometry: { x: coords.x, y: coords.y }
      };
      setAnnotations([...safeAnnotations, newAnn]);
      setSelectedAnnotationId(newAnn.id);
    } else if (activeTool === "polygon") {
      if (activePolygonPoints.length > 2) {
        const first = activePolygonPoints[0];
        if (Math.hypot(coords.x - first.x, coords.y - first.y) < 20) {
          // Close polygon
          finishPolygon();
          return;
        }
      }
      setActivePolygonPoints([...activePolygonPoints, coords]);
    } else if (activeTool === "freehand") {
      setIsDrawing(true);
      setFreehandPoints([coords]);
    }
  };

  // MOUSE MOVE HANDLER
  const handleMouseMove = (e) => {
    if (!imageSrc) return;
    const coords = getCanvasCoords(e);
    setCurrentPos(coords);

    // 1. Dragging a specific polygon vertex to extend/re-shape boundary
    if (draggingVertexIndex !== null && selectedAnnotationId) {
      setAnnotations(
        annotations.map((ann) => {
          if (ann.id !== selectedAnnotationId) return ann;
          if (ann.type === "polygon" || ann.type === "freehand") {
            const newPoints = [...ann.geometry.points];
            newPoints[draggingVertexIndex] = {
              x: Math.max(0, Math.min(imageSize.width, coords.x)),
              y: Math.max(0, Math.min(imageSize.height, coords.y))
            };
            return {
              ...ann,
              geometry: { ...ann.geometry, points: newPoints }
            };
          }
          return ann;
        })
      );
      return;
    }

    // 2. Dragging a rectangle 8-point resize handle to extend bounding box
    if (boxResizeHandle !== null && selectedAnnotationId && initialBoxGeom) {
      setAnnotations(
        annotations.map((ann) => {
          if (ann.id !== selectedAnnotationId || ann.type !== "rectangle") return ann;
          let { x, y, width, height, startCoords } = initialBoxGeom;
          const dx = coords.x - startCoords.x;
          const dy = coords.y - startCoords.y;

          if (boxResizeHandle.includes("e")) {
            width = Math.max(15, width + dx);
          }
          if (boxResizeHandle.includes("s")) {
            height = Math.max(15, height + dy);
          }
          if (boxResizeHandle.includes("w")) {
            const newWidth = Math.max(15, width - dx);
            x = x + (width - newWidth);
            width = newWidth;
          }
          if (boxResizeHandle.includes("n")) {
            const newHeight = Math.max(15, height - dy);
            y = y + (height - newHeight);
            height = newHeight;
          }

          x = Math.max(0, Math.min(imageSize.width - 15, x));
          y = Math.max(0, Math.min(imageSize.height - 15, y));

          return { ...ann, geometry: { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) } };
        })
      );
      return;
    }

    // 3. Dragging whole annotation shape
    if (isDraggingShape && selectedAnnotationId && activeTool === "select") {
      setAnnotations(
        annotations.map((ann) => {
          if (ann.id !== selectedAnnotationId) return ann;
          if (ann.type === "rectangle") {
            const newX = Math.max(0, Math.min(imageSize.width - ann.geometry.width, coords.x - dragOffset.x));
            const newY = Math.max(0, Math.min(imageSize.height - ann.geometry.height, coords.y - dragOffset.y));
            return { ...ann, geometry: { ...ann.geometry, x: newX, y: newY } };
          }
          if (ann.type === "circle") {
            return {
              ...ann,
              geometry: {
                ...ann.geometry,
                cx: Math.max(0, Math.min(imageSize.width, coords.x - dragOffset.x)),
                cy: Math.max(0, Math.min(imageSize.height, coords.y - dragOffset.y))
              }
            };
          }
          if (ann.type === "point") {
            return {
              ...ann,
              geometry: {
                x: Math.max(0, Math.min(imageSize.width, coords.x - dragOffset.x)),
                y: Math.max(0, Math.min(imageSize.height, coords.y - dragOffset.y))
              }
            };
          }
          if ((ann.type === "polygon" || ann.type === "freehand") && dragOffset.initialPoints) {
            const dx = coords.x - dragOffset.x;
            const dy = coords.y - dragOffset.y;
            const shiftedPoints = dragOffset.initialPoints.map((p) => ({
              x: Math.max(0, Math.min(imageSize.width, p.x + dx)),
              y: Math.max(0, Math.min(imageSize.height, p.y + dy))
            }));
            return {
              ...ann,
              geometry: { ...ann.geometry, points: shiftedPoints }
            };
          }
          return ann;
        })
      );
      return;
    }

    if (isDrawing) {
      if (activeTool === "freehand") {
        setFreehandPoints((prev) => [...prev, coords]);
      }
    }
  };

  // MOUSE UP HANDLER
  const handleMouseUp = () => {
    setDraggingVertexIndex(null);
    setBoxResizeHandle(null);
    setInitialBoxGeom(null);
    if (isDraggingShape) {
      setIsDraggingShape(false);
    }

    if (!isDrawing) return;
    setIsDrawing(false);

    if (activeTool === "rectangle") {
      const x = Math.min(startPos.x, currentPos.x);
      const y = Math.min(startPos.y, currentPos.y);
      const width = Math.abs(currentPos.x - startPos.x);
      const height = Math.abs(currentPos.y - startPos.y);

      if (width > 15 && height > 15) {
        const newAnn = {
          id: "ann_" + Date.now(),
          type: "rectangle",
          cancerType: "OSCC",
          probability: 92,
          severity: "Severe Dysplasia / CIS",
          location: "Lateral Border of Tongue",
          notes: "Suspicious ulcerative region with irregular margins",
          color: "#ef4444",
          visible: true,
          geometry: { x, y, width, height }
        };
        setAnnotations([...annotations, newAnn]);
        setSelectedAnnotationId(newAnn.id);
      }
    } else if (activeTool === "circle") {
      const r = Math.hypot(currentPos.x - startPos.x, currentPos.y - startPos.y);
      if (r > 10) {
        const newAnn = {
          id: "ann_" + Date.now(),
          type: "circle",
          cancerType: "Erythroplakia",
          probability: 88,
          severity: "Moderate Dysplasia",
          location: "Floor of Mouth",
          notes: "Erythematous patch identified",
          color: "#a855f7",
          visible: true,
          geometry: { cx: startPos.x, cy: startPos.y, r }
        };
        setAnnotations([...annotations, newAnn]);
        setSelectedAnnotationId(newAnn.id);
      }
    } else if (activeTool === "freehand" && freehandPoints.length > 5) {
      const newAnn = {
        id: "ann_" + Date.now(),
        type: "freehand",
        cancerType: "OSMF",
        probability: 78,
        severity: "Mild Dysplasia",
        location: "Buccal Mucosa",
        notes: "Fibrotic band region",
        color: "#eab308",
        visible: true,
        geometry: { points: freehandPoints }
      };
      setAnnotations([...annotations, newAnn]);
      setSelectedAnnotationId(newAnn.id);
      setFreehandPoints([]);
    }
  };

  // Complete polygon drawing
  const finishPolygon = () => {
    if (activePolygonPoints.length >= 3) {
      const newAnn = {
        id: "ann_" + Date.now(),
        type: "polygon",
        cancerType: "Leukoplakia",
        probability: 80,
        severity: "Mild Dysplasia",
        location: "Hard Palate",
        notes: "Keratotic hyperpigmentation site",
        color: "#3b82f6",
        visible: true,
        geometry: { points: activePolygonPoints }
      };
      setAnnotations([...annotations, newAnn]);
      setSelectedAnnotationId(newAnn.id);
    }
    setActivePolygonPoints([]);
  };

  // Double click closes polygon OR inserts extension vertex on selected polygon
  const handleDoubleClick = (e) => {
    if (activeTool === "polygon") {
      finishPolygon();
      return;
    }
    if (activeTool === "select" && selectedAnnotationId) {
      const coords = getCanvasCoords(e);
      const activeAnn = safeAnnotations.find((a) => a && a.id === selectedAnnotationId);
      if (!activeAnn || (activeAnn.type !== "polygon" && activeAnn.type !== "freehand")) return;
      const pts = activeAnn.geometry?.points || [];
      if (pts.length < 3) return;

      let closestDist = Infinity;
      let insertIdx = -1;
      for (let i = 0; i < pts.length; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % pts.length];
        const l2 = (p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2;
        let t = ((coords.x - p1.x) * (p2.x - p1.x) + (coords.y - p1.y) * (p2.y - p1.y)) / (l2 || 1);
        t = Math.max(0, Math.min(1, t));
        const projX = p1.x + t * (p2.x - p1.x);
        const projY = p1.y + t * (p2.y - p1.y);
        const d = Math.hypot(coords.x - projX, coords.y - projY);
        if (d < closestDist) {
          closestDist = d;
          insertIdx = i + 1;
        }
      }

      if (closestDist < 35 && insertIdx !== -1) {
        const newPoints = [...pts];
        newPoints.splice(insertIdx, 0, coords);
        setAnnotations(
          annotations.map((ann) =>
            ann.id === selectedAnnotationId
              ? { ...ann, geometry: { ...ann.geometry, points: newPoints } }
              : ann
          )
        );
      }
    }
  };

  // Drag and Drop handlers for image upload
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onImageUpload(e.dataTransfer.files[0]);
    }
  };

  // Build filter style string
  const filterStyle = {
    filter: `brightness(${100 + brightness}%) contrast(${100 + contrast}%) ${
      isInverted ? "invert(100%)" : ""
    }`
  };

  return (
    <div
      className={`annotation-canvas-container ${isDragOver ? "drag-over" : ""}`}
      ref={containerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {!imageSrc ? (
        /* EMPTY STATE / UPLOAD ZONE */
        <div className="canvas-upload-placeholder">
          <div className="upload-icon-wrapper">
            <FaCloudUploadAlt className="upload-cloud-icon" />
          </div>
          <h3>Select Patient Image</h3>
          <p className="upload-subtitle">
            Please browse and select an oral cavity diagnostic photograph (JPG, PNG, JPEG) to begin annotation
          </p>

          <label className="browse-files-btn">
            <input
              type="file"
              accept="image/png, image/jpeg, image/jpg"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  onImageUpload(e.target.files[0]);
                }
              }}
              style={{ display: "none" }}
            />
            Browse Image
          </label>
        </div>
      ) : (
        /* CANVAS WORKSPACE */
        <div
          className="canvas-view-viewport"
          style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
        >
          <div
            className="canvas-wrapper"
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onDoubleClick={handleDoubleClick}
            style={{
              /* Sized to maximally fit inside the canvas viewport while preserving exact aspect ratio */
              width: `${fitWidth}px`,
              height: `${fitHeight}px`,
              maxWidth: "100%",
              maxHeight: "100%"
            }}
          >
            {/* UNDERLYING CLINICAL IMAGE */}
            <img
              ref={imageElRef}
              src={imageSrc}
              alt="Oral Cavity Diagnostic"
              className="underlying-image"
              style={filterStyle}
              draggable={false}
              onLoad={(e) => {
                // Secondary dimension capture: the visible DOM img fires onLoad
                // which guarantees naturalWidth/Height are available even when
                // the hidden Image() object load fired before state was ready.
                const nw = e.target.naturalWidth;
                const nh = e.target.naturalHeight;
                if (nw > 0 && nh > 0) {
                  const size = { width: nw, height: nh };
                  setImageSize(size);
                  if (onImageSizeChange) onImageSizeChange(size);
                }
              }}
            />

            {/* SVG OVERLAY FOR ANNOTATIONS */}
            <svg
              className="annotation-svg-overlay"
              viewBox={`0 0 ${imageSize.width} ${imageSize.height}`}
            >
              <defs>
                <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.5" />
                </filter>
                <style>{`
                  @keyframes ai-dash-anim {
                    to { stroke-dashoffset: -20; }
                  }
                  .ai-annotation-mask {
                    animation: ai-dash-anim 0.8s linear infinite;
                  }
                  .ai-annotation-bbox {
                    animation: ai-dash-anim 1.2s linear infinite;
                  }
                `}</style>
              </defs>

              {/* RENDER FINISHED ANNOTATIONS */}
              {(() => {
                const hasAIPolygon = safeAnnotations.some(
                  (a) => a && a.visible !== false && a.aiGenerated && (a.type === "polygon" || a.type === "freehand")
                );

                // Medical biomarker badge dimensions — calibrated for compact, unobtrusive clinical legibility:
                const LFS  = spx(10);          // Font size ~10px on screen (compact readable badge)
                const LH   = spx(18);          // Badge height ~18px on screen (slim medical chip)
                const LRX  = spx(3);           // Corner radius ~3px on screen
                const LICN = spx(9);           // Robot emoji ~9px on screen
                const LCW  = spx(6.2);         // Approx width per character
                const LPL  = spx(6);           // Padding left
                const LIX  = spx(4);           // Icon X
                const LTY  = spx(12.5);        // Text baseline Y (vertically centered in 18px badge)

                return safeAnnotations.map((ann) => {
                  if (!ann || ann.visible === false) return null;
                  if (!showBoundingBox && ann.type === "rectangle" && ann.aiGenerated) return null;
                  const isSelected = ann.id === selectedAnnotationId;
                  const color = ann.color || cancerTypesMap[ann.cancerType]?.color || "#ef4444";

                  if (ann.type === "rectangle") {
                    if (!ann.geometry || typeof ann.geometry.x !== "number" || typeof ann.geometry.y !== "number") return null;
                    const x = Number.isFinite(ann.geometry.x) ? ann.geometry.x : 0;
                    const y = Number.isFinite(ann.geometry.y) ? ann.geometry.y : 0;
                    const width = Number.isFinite(ann.geometry.width) ? Math.max(10, ann.geometry.width) : 50;
                    const height = Number.isFinite(ann.geometry.height) ? Math.max(10, ann.geometry.height) : 50;
                    const isAI = ann.aiGenerated === true;
                    const labelText = `${ann.cancerType} (${ann.probability}%)`;

                    return (
                      <g key={ann.id} className={`annotation-group ${isSelected ? "selected" : ""}`}>
                        {/* OUTER GLOW RING — visible only when selected */}
                        {isSelected && (
                          <rect
                            x={x - 2}
                            y={y - 2}
                            width={width + 4}
                            height={height + 4}
                            fill="none"
                            stroke={color}
                            strokeWidth="4.5"
                            vectorEffect="non-scaling-stroke"
                            strokeOpacity={0.25}
                            rx={2}
                          />
                        )}
                        {/* MAIN BORDER & SUBTLE HIGHLIGHT FILL */}
                        <rect
                          x={x}
                          y={y}
                          width={width}
                          height={height}
                          fill={color}
                          fillOpacity={isAI ? 0.06 : (isSelected ? 0.08 : 0.04)}
                          stroke={color}
                          strokeWidth={isSelected ? "3.2" : "2.5"}
                          vectorEffect="non-scaling-stroke"
                          strokeDasharray={isAI ? "6,3" : "none"}
                          className={isAI ? "ai-annotation-bbox" : ""}
                        />
                        {/* LABEL BADGE: When accompanied by an AI polygon, show [ROI] badge with the SAME height, font size, and style as the lesion biomarker */}
                        {isAI && hasAIPolygon ? (
                          (() => {
                            const roiW = Math.round(3 * LCW + spx(22));
                            const roiX = Math.max(spx(4), Math.min(imgW - roiW - spx(4), x + width - roiW));
                            const roiY = y >= LH + spx(4) ? y - LH - spx(3) : y + spx(4);
                            return (
                              <g transform={`translate(${roiX}, ${roiY})`}>
                                <rect
                                  x={0}
                                  y={0}
                                  width={roiW}
                                  height={LH}
                                  rx={LRX}
                                  fill="#f97316"
                                  opacity={0.92}
                                />
                                <text
                                  x={spx(10)}
                                  y={LTY}
                                  fill="#ffffff"
                                  fontSize={LFS}
                                  fontWeight="bold"
                                  fontFamily="sans-serif"
                                >
                                  ROI
                                </text>
                              </g>
                            );
                          })()
                        ) : (
                          (() => {
                            const rectBadgeW = Math.round(labelText.length * LCW + (isAI ? spx(32) : spx(18)));
                            const rectBadgeX = Math.max(spx(4), Math.min(imgW - rectBadgeW - spx(4), x));
                            const rectBadgeY = y >= LH + spx(4) ? y - LH - spx(3) : y + spx(4);
                            return (
                              <g transform={`translate(${rectBadgeX}, ${rectBadgeY})`}>
                                <rect
                                  x={0}
                                  y={0}
                                  width={rectBadgeW}
                                  height={LH}
                                  rx={LRX}
                                  fill={color}
                                  opacity={0.92}
                                />
                                {isAI && (
                                  <text x={LIX} y={LTY} fill="#ffffff" fontSize={LICN} fontWeight="bold" fontFamily="sans-serif">
                                    🤖
                                  </text>
                                )}
                                <text
                                  x={isAI ? Math.round(24 * scale) : LPL}
                                  y={LTY}
                                  fill="#ffffff"
                                  fontSize={LFS}
                                  fontWeight="bold"
                                  fontFamily="sans-serif"
                                >
                                  {labelText}
                                </text>
                              </g>
                            );
                          })()
                        )}
                        {/* 8-POINT SELECTION EXTENSION / RESIZE HANDLES */}
                        {isSelected && (
                          <>
                            {/* 4 Corners */}
                            <circle cx={x} cy={y} r={spx(4)} fill="#fff" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ cursor: "nwse-resize" }} onMouseDown={(e) => { e.stopPropagation(); setBoxResizeHandle("nw"); setInitialBoxGeom({ ...ann.geometry, startCoords: getCanvasCoords(e) }); }} />
                            <circle cx={x + width} cy={y} r={spx(4)} fill="#fff" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ cursor: "nesw-resize" }} onMouseDown={(e) => { e.stopPropagation(); setBoxResizeHandle("ne"); setInitialBoxGeom({ ...ann.geometry, startCoords: getCanvasCoords(e) }); }} />
                            <circle cx={x} cy={y + height} r={spx(4)} fill="#fff" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ cursor: "nesw-resize" }} onMouseDown={(e) => { e.stopPropagation(); setBoxResizeHandle("sw"); setInitialBoxGeom({ ...ann.geometry, startCoords: getCanvasCoords(e) }); }} />
                            <circle cx={x + width} cy={y + height} r={spx(4)} fill="#fff" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ cursor: "nwse-resize" }} onMouseDown={(e) => { e.stopPropagation(); setBoxResizeHandle("se"); setInitialBoxGeom({ ...ann.geometry, startCoords: getCanvasCoords(e) }); }} />
                            
                            {/* 4 Edges for easy directional extension */}
                            <circle cx={x + width / 2} cy={y} r={spx(3.5)} fill="#fff" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ cursor: "ns-resize" }} onMouseDown={(e) => { e.stopPropagation(); setBoxResizeHandle("n"); setInitialBoxGeom({ ...ann.geometry, startCoords: getCanvasCoords(e) }); }} />
                            <circle cx={x + width / 2} cy={y + height} r={spx(3.5)} fill="#fff" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ cursor: "ns-resize" }} onMouseDown={(e) => { e.stopPropagation(); setBoxResizeHandle("s"); setInitialBoxGeom({ ...ann.geometry, startCoords: getCanvasCoords(e) }); }} />
                            <circle cx={x} cy={y + height / 2} r={spx(3.5)} fill="#fff" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ cursor: "ew-resize" }} onMouseDown={(e) => { e.stopPropagation(); setBoxResizeHandle("w"); setInitialBoxGeom({ ...ann.geometry, startCoords: getCanvasCoords(e) }); }} />
                            <circle cx={x + width} cy={y + height / 2} r={spx(3.5)} fill="#fff" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ cursor: "ew-resize" }} onMouseDown={(e) => { e.stopPropagation(); setBoxResizeHandle("e"); setInitialBoxGeom({ ...ann.geometry, startCoords: getCanvasCoords(e) }); }} />
                          </>
                        )}
                      </g>
                    );
                  }

                  if (ann.type === "circle") {
                    const { cx, cy, r } = ann.geometry;
                    const labelText = `${ann.cancerType} (${ann.probability}%)`;
                    const circBadgeW = Math.round(labelText.length * LCW + spx(18));
                    const circBadgeX = Math.max(spx(4), Math.min(imgW - circBadgeW - spx(4), cx - circBadgeW / 2));
                    const circBadgeY = (cy - r) >= LH + spx(4) ? (cy - r) - LH - spx(3) : (cy - r) + spx(4);
                    return (
                      <g key={ann.id} className={`annotation-group ${isSelected ? "selected" : ""}`}>
                        {/* OUTER GLOW RING when selected */}
                        {isSelected && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={r + 3}
                            fill="none"
                            stroke={color}
                            strokeWidth="4.5"
                            vectorEffect="non-scaling-stroke"
                            strokeOpacity={0.25}
                          />
                        )}
                        {/* MAIN BORDER — no fill */}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill="none"
                          stroke={color}
                          strokeWidth={isSelected ? "3.2" : "2.5"}
                          vectorEffect="non-scaling-stroke"
                        />
                        <g transform={`translate(${circBadgeX}, ${circBadgeY})`}>
                          <rect x={0} y={0} width={circBadgeW} height={LH} rx={LRX} fill={color} opacity={0.92} />
                          <text x={LPL} y={LTY} fill="#ffffff" fontSize={LFS} fontWeight="bold" fontFamily="sans-serif">
                            {labelText}
                          </text>
                        </g>
                      </g>
                    );
                  }

                  if (ann.type === "point") {
                    const { x, y } = ann.geometry;
                    const labelText = `${ann.cancerType} (${ann.probability}%)`;
                    const ptBadgeW = Math.round(labelText.length * LCW + spx(18));
                    const ptBadgeX = Math.max(spx(4), Math.min(imgW - ptBadgeW - spx(4), x + spx(10)));
                    const ptBadgeY = y >= LH / 2 ? y - LH / 2 : spx(4);
                    return (
                      <g key={ann.id} className={`annotation-group ${isSelected ? "selected" : ""}`}>
                        <circle cx={x} cy={y} r={spx(5)} fill={color} stroke="#ffffff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                        <circle cx={x} cy={y} r={spx(12)} fill={color} fillOpacity={0.25} />
                        <g transform={`translate(${ptBadgeX}, ${ptBadgeY})`}>
                          <rect x={0} y={0} width={ptBadgeW} height={LH} rx={LRX} fill={color} />
                          <text x={LPL} y={LTY} fill="#ffffff" fontSize={LFS} fontWeight="bold">
                            {labelText}
                          </text>
                        </g>
                      </g>
                    );
                  }

                  if (ann.type === "polygon" || ann.type === "freehand") {
                    if (!ann.geometry || !Array.isArray(ann.geometry.points) || ann.geometry.points.length < 3) return null;
                    const pts = ann.geometry.points.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y));
                    if (pts.length < 3) return null;
                    const pointsStr = pts.map((p) => `${p.x},${p.y}`).join(" ");
                    const isAI = ann.aiGenerated === true;

                    // Compute polygon centroid for accurate label placement (not first vertex)
                    const polyAvgX = pts.reduce((s, p) => s + p.x, 0) / pts.length;
                    const polyMinY = Math.min(...pts.map((p) => p.y));

                    const labelText = `${ann.cancerType} (${ann.probability}%)`;
                    const polyBadgeW = Math.round(labelText.length * LCW + (isAI ? spx(34) : spx(18)));
                    const polyBadgeX = Math.max(spx(4), Math.min(imgW - polyBadgeW - spx(4), polyAvgX - polyBadgeW / 2));
                    const polyBadgeY = polyMinY >= LH + spx(4) ? polyMinY - LH - spx(3) : polyMinY + spx(4);

                    return (
                      <g key={ann.id} className={`annotation-group ${isSelected ? "selected" : ""}`}>
                        {/* OUTER GLOW POLYGON when selected — gives a soft halo effect */}
                        {isSelected && (
                          <polygon
                            points={pointsStr}
                            fill="none"
                            stroke={color}
                            strokeWidth="5"
                            vectorEffect="non-scaling-stroke"
                            strokeOpacity={0.30}
                            strokeLinejoin="round"
                          />
                        )}
                        {/* MAIN BORDER & TISSUE HIGHLIGHT FILL — clean, visible clinical lines */}
                        <polygon
                          points={pointsStr}
                          fill={color}
                          fillOpacity={isAI ? 0.20 : (isSelected ? 0.18 : 0.12)}
                          stroke={color}
                          strokeWidth={isSelected ? "3.2" : "2.5"}
                          vectorEffect="non-scaling-stroke"
                          strokeDasharray={isAI ? "5,3" : "none"}
                          strokeLinejoin="round"
                          className={isAI ? "ai-annotation-mask" : ""}
                        />
                        {/* VERTEX DOTS for polygon — small, discrete, clinical landmark points */}
                        {(ann.type === "polygon" || ann.type === "freehand") && ann.geometry.points.map((p, i) => (
                          <g key={i} style={{ cursor: isSelected ? "move" : "default" }}>
                            {/* Invisible hit circle to easily grab on canvas */}
                            {isSelected && (
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r={spx(10)}
                                fill="transparent"
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  setDraggingVertexIndex(i);
                                }}
                              />
                            )}
                            {/* Visible handle point */}
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={isSelected ? (draggingVertexIndex === i ? spx(4.5) : spx(3.5)) : spx(2.5)}
                              fill={isSelected ? (draggingVertexIndex === i ? "#22c55e" : "#ffffff") : color}
                              stroke={isSelected ? (draggingVertexIndex === i ? "#15803d" : color) : "#ffffff"}
                              strokeWidth="1"
                              vectorEffect="non-scaling-stroke"
                            />
                          </g>
                        ))}
                        {/* Label pill — horizontally centered above the polygon, clearly readable medical badge */}
                        <g transform={`translate(${polyBadgeX}, ${polyBadgeY})`}>
                          <rect
                            x={0}
                            y={0}
                            width={polyBadgeW}
                            height={LH}
                            rx={LRX}
                            fill={color}
                            opacity={0.92}
                          />
                          {isAI && (
                            <text x={LIX} y={LTY} fill="#ffffff" fontSize={LICN} fontWeight="bold" fontFamily="sans-serif">
                              🤖
                            </text>
                          )}
                          <text
                            x={isAI ? Math.round(24 * scale) : LPL}
                            y={LTY}
                            fill="#ffffff"
                            fontSize={LFS}
                            fontWeight="bold"
                            fontFamily="sans-serif"
                          >
                            {labelText}
                          </text>
                        </g>
                      </g>
                    );
                  }

                  return null;
                });
              })()}

              {/* DRAWING IN-PROGRESS PREVIEWS — thin crisp preview outlines */}
              {isDrawing && activeTool === "rectangle" && (
                <rect
                  x={Math.min(startPos.x, currentPos.x)}
                  y={Math.min(startPos.y, currentPos.y)}
                  width={Math.abs(currentPos.x - startPos.x)}
                  height={Math.abs(currentPos.y - startPos.y)}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="4,4"
                />
              )}

              {isDrawing && activeTool === "circle" && (
                <circle
                  cx={startPos.x}
                  cy={startPos.y}
                  r={Math.hypot(currentPos.x - startPos.x, currentPos.y - startPos.y)}
                  fill="none"
                  stroke="#a855f7"
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="4,4"
                />
              )}

              {activeTool === "polygon" && activePolygonPoints.length > 0 && (
                <g>
                  <polyline
                    points={
                      activePolygonPoints.map((p) => `${p.x},${p.y}`).join(" ") +
                      ` ${currentPos.x},${currentPos.y}`
                    }
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="3,3"
                  />
                  {activePolygonPoints.map((p, idx) => (
                    <circle key={idx} cx={p.x} cy={p.y} r={spx(3)} fill="#3b82f6" stroke="#fff" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  ))}
                </g>
              )}

              {isDrawing && activeTool === "freehand" && freehandPoints.length > 1 && (
                <polyline
                  points={freehandPoints.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="none"
                  stroke="#eab308"
                  strokeWidth="2.8"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
