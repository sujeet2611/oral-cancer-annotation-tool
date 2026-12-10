import React from "react";
import {
  FaMousePointer,
  FaVectorSquare,
  FaDrawPolygon,
  FaCircle,
  FaPencilAlt,
  FaMapMarkerAlt,
  FaSearchPlus,
  FaSearchMinus,
  FaUndo,
  FaRedo,
  FaTrashAlt,
  FaRobot,
  FaAdjust,
  FaSun,
  FaSlash,
  FaLightbulb
} from "react-icons/fa";

export default function CanvasToolbar({
  activeTool,
  setActiveTool,
  zoom,
  setZoom,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDeleteSelected,
  onClearAll,
  onRunAIPrediction,
  showFilters,
  setShowFilters,
  brightness,
  setBrightness,
  contrast,
  setContrast,
  isInverted,
  setIsInverted,
  annotationsCount,
  selectedAnnotationId,
  showBoundingBox = true,
  onToggleBoundingBox,
  // ── Dual-Modality props ──────────────────────────────────────
  imagingModality = "auto",    // "auto" | "wle" | "uvled"
  onSetModality                // (modality: string) => void
}) {
  return (
    <div className="annotation-toolbar-wrapper">
      <div className="annotation-toolbar-main">
        {/* DRAWING & SELECTION TOOLS */}
        <div className="toolbar-group">
          <span className="toolbar-group-label">Tools</span>
          <button
            type="button"
            className={`tool-btn ${activeTool === "select" ? "active" : ""}`}
            onClick={() => setActiveTool("select")}
            title="Select & Move (Click shape to edit)"
          >
            <FaMousePointer />
            <span>Select</span>
          </button>

          <button
            type="button"
            className={`tool-btn ${activeTool === "rectangle" ? "active" : ""}`}
            onClick={() => setActiveTool("rectangle")}
            title="Bounding Box (Click and drag)"
          >
            <FaVectorSquare />
            <span>Box</span>
          </button>

          <button
            type="button"
            className={`tool-btn ${activeTool === "polygon" ? "active" : ""}`}
            onClick={() => setActiveTool("polygon")}
            title="Polygon Tool (Click points, double click to close)"
          >
            <FaDrawPolygon />
            <span>Polygon</span>
          </button>

          <button
            type="button"
            className={`tool-btn ${activeTool === "circle" ? "active" : ""}`}
            onClick={() => setActiveTool("circle")}
            title="Circle Tool (Click & drag radius)"
          >
            <FaCircle />
            <span>Circle</span>
          </button>

          <button
            type="button"
            className={`tool-btn ${activeTool === "freehand" ? "active" : ""}`}
            onClick={() => setActiveTool("freehand")}
            title="Freehand Lasso Brush"
          >
            <FaPencilAlt />
            <span>Lasso</span>
          </button>

          <button
            type="button"
            className={`tool-btn ${activeTool === "point" ? "active" : ""}`}
            onClick={() => setActiveTool("point")}
            title="Point Marker (Click site)"
          >
            <FaMapMarkerAlt />
            <span>Point</span>
          </button>
        </div>

        <div className="toolbar-divider" />

        {/* VIEW & CONTROLS */}
        <div className="toolbar-group">
          <span className="toolbar-group-label">View</span>
          <button
            type="button"
            className="tool-btn"
            onClick={() => setZoom((prev) => Math.min(prev + 0.25, 4.0))}
            title="Zoom In"
          >
            <FaSearchPlus />
          </button>
          <span className="zoom-badge">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="tool-btn"
            onClick={() => setZoom((prev) => Math.max(prev - 0.25, 0.5))}
            title="Zoom Out"
          >
            <FaSearchMinus />
          </button>
          <button
            type="button"
            className={`tool-btn ${showFilters ? "active" : ""}`}
            onClick={() => setShowFilters(!showFilters)}
            title="Clinical Image Filters (Brightness/Contrast/Invert)"
          >
            <FaAdjust />
            <span>Filter</span>
          </button>
        </div>

        <div className="toolbar-divider" />

        {/* ── IMAGING MODALITY TOGGLE ──────────────────────────────
            Switches AI pipeline between White-Light (WLE) and UV LED
            autofluorescence mode.  "Auto" (default) lets the engine
            pixel-sample the image and decide automatically.          */}
        {onSetModality && (
          <div className="toolbar-group">
            <span className="toolbar-group-label">Modality</span>

            {/* Auto-Detect */}
            <button
              type="button"
              className={`tool-btn modality-btn${imagingModality === "auto" ? " active modality-auto" : ""}`}
              onClick={() => onSetModality("auto")}
              title="Auto-Detect imaging modality (G/R pixel ratio threshold)"
              style={imagingModality === "auto" ? {
                borderColor: "#6366f1", background: "#eef2ff", color: "#4338ca", fontWeight: 700
              } : {}}
            >
              <span style={{ fontSize: "14px" }}>✨</span>
              <span>Auto</span>
            </button>

            {/* White-Light RGB */}
            <button
              type="button"
              className={`tool-btn modality-btn${imagingModality === "wle" ? " active modality-wle" : ""}`}
              onClick={() => onSetModality("wle")}
              title="Force White-Light (Standard RGB) imaging mode"
              style={imagingModality === "wle" ? {
                borderColor: "#f59e0b", background: "#fffbeb", color: "#d97706", fontWeight: 700
              } : {}}
            >
              <span style={{ fontSize: "14px" }}>☀️</span>
              <span>WLE</span>
            </button>

            {/* UV LED */}
            <button
              type="button"
              className={`tool-btn modality-btn${imagingModality === "uvled" ? " active modality-uvled" : ""}`}
              onClick={() => onSetModality("uvled")}
              title="Force UV/Blue LED Autofluorescence mode (FVL detection)"
              style={imagingModality === "uvled" ? {
                borderColor: "#8b5cf6", background: "#f5f3ff", color: "#7c3aed", fontWeight: 700
              } : {}}
            >
              <FaLightbulb style={{ color: imagingModality === "uvled" ? "#7c3aed" : undefined }} />
              <span>UV LED</span>
            </button>
          </div>
        )}

        <div className="toolbar-divider" />
        <div className="toolbar-group">
          <span className="toolbar-group-label">History</span>
          <button
            type="button"
            className="tool-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo"
          >
            <FaUndo />
          </button>
          <button
            type="button"
            className="tool-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo"
          >
            <FaRedo />
          </button>
        </div>

        <div className="toolbar-divider" />

        {/* AI & ACTIONS */}
        <div className="toolbar-group action-group">
          <button
            type="button"
            className="ai-detect-btn"
            onClick={onRunAIPrediction}
            title="Auto-detect suspicious lesions with ICMR AI Model"
          >
            <FaRobot />
            <span>AI Auto-Detect</span>
          </button>

          {onToggleBoundingBox && (
            <button
              type="button"
              className={`tool-btn ${showBoundingBox ? "active" : ""}`}
              onClick={onToggleBoundingBox}
              title={
                showBoundingBox
                  ? "Bounding Box (ROI) is currently VISIBLE. Click to HIDE rectangular box."
                  : "Bounding Box (ROI) is currently HIDDEN. Click to SHOW rectangular box."
              }
              style={{
                borderColor: showBoundingBox ? "#f97316" : "#cbd5e1",
                color: showBoundingBox ? "#ea580c" : "#64748b",
                backgroundColor: showBoundingBox ? "#fff7ed" : "transparent",
                fontWeight: "600",
                fontSize: "11.5px"
              }}
            >
              <FaVectorSquare />
              <span>{showBoundingBox ? "ROI Box: ON" : "ROI Box: OFF"}</span>
            </button>
          )}

          {selectedAnnotationId && (
            <button
              type="button"
              className="delete-selected-btn"
              onClick={onDeleteSelected}
              title="Delete Selected Annotation"
            >
              <FaTrashAlt />
              <span>Delete</span>
            </button>
          )}

          {annotationsCount > 0 && !selectedAnnotationId && (
            <button
              type="button"
              className="clear-all-btn"
              onClick={onClearAll}
              title="Clear All Annotations"
            >
              <FaSlash />
              <span>Clear ({annotationsCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* FILTER POP DOWN SLIDERS */}
      {showFilters && (
        <div className="filter-panel-dropdown">
          <div className="filter-slider-item">
            <span className="filter-label">
              <FaSun /> Brightness ({brightness}%)
            </span>
            <input
              type="range"
              min="-100"
              max="100"
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
            />
          </div>
          <div className="filter-slider-item">
            <span className="filter-label">
              <FaAdjust /> Contrast ({contrast}%)
            </span>
            <input
              type="range"
              min="-100"
              max="100"
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
            />
          </div>
          <div className="filter-slider-item checkbox-item">
            <label>
              <input
                type="checkbox"
                checked={isInverted}
                onChange={(e) => setIsInverted(e.target.checked)}
              />
              Invert Colors (Clinical Enhancement)
            </label>
          </div>
          <button
            type="button"
            className="reset-filters-btn"
            onClick={() => {
              setBrightness(0);
              setContrast(0);
              setIsInverted(false);
            }}
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
