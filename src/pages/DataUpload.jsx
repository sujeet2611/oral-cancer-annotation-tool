import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import { FaUpload, FaFileArchive, FaRedo, FaCheckCircle, FaTimes, FaImage } from "react-icons/fa";
import { datasetImagesApi } from "../services/api";
import "./DataUpload.css";

export default function DataUpload() {
  const { i18n } = useTranslation();
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [zipFile, setZipFile] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const isHindi = i18n.language === "hi";

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 KB";
    const k = 1024;
    if (bytes < k * k) return (bytes / k).toFixed(1) + " KB";
    return (bytes / (k * k)).toFixed(2) + " MB";
  };

  const handleImageSelection = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setZipFile(null);
    setSelectedFiles(files);
    const previews = files.map((file) => ({
      name: file.name,
      size: file.size,
      src: URL.createObjectURL(file),
    }));
    setImagePreviews(previews);
    setStatusMsg(
      isHindi
        ? `${files.length} छवि(याँ) बैच संग्रह के लिए तैयार की गईं।`
        : `${files.length} image(s) staged for batch ingestion.`
    );
  };

  const handleRemoveImage = (index) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = imagePreviews.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    setImagePreviews(newPreviews);
    if (newFiles.length === 0) {
      setStatusMsg("");
    } else {
      setStatusMsg(
        isHindi
          ? `${newFiles.length} छवि(याँ) बैच संग्रह के लिए तैयार की गईं।`
          : `${newFiles.length} image(s) staged for batch ingestion.`
      );
    }
  };

  const handleZipSelection = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".zip")) {
      alert(
        isHindi
          ? "कृपया छवियों वाला एक वैध ज़िप संग्रह अपलोड करें।"
          : "Please upload a valid ZIP archive containing images."
      );
      return;
    }
    setSelectedFiles([]);
    setImagePreviews([]);
    setZipFile(file);
    setStatusMsg(
      isHindi
        ? `ज़िप संग्रह "${file.name}" डेटासेट संग्रह के लिए तैयार किया गया।`
        : `ZIP archive "${file.name}" staged for dataset ingestion.`
    );
  };

  const handleRemoveZip = () => {
    setZipFile(null);
    setStatusMsg("");
  };

  const uploadDocuments = async () => {
    if (!selectedFiles.length && !zipFile) {
      alert(
        isHindi
          ? "कृपया अपलोड करने के लिए चित्र या एक ज़िप फ़ाइल चुनें।"
          : "Please select images or a ZIP archive to upload."
      );
      return;
    }

    setLoading(true);
    try {
      const result = zipFile
        ? await datasetImagesApi.uploadZip(zipFile)
        : await datasetImagesApi.uploadImages(selectedFiles);

      const linkedMsg =
        result.linkedToPatient > 0
          ? isHindi
            ? ` (${result.linkedToPatient} रोगी रिकॉर्ड से जुड़े, ${result.unlinked} अचिह्नित प्रशिक्षण छवियों के रूप में)`
            : ` (${result.linkedToPatient} linked to patient records, ${result.unlinked} saved as unlinked training images)`
          : isHindi
          ? " (कोई रोगी आईडी मेल नहीं मिला — सभी अचिह्नित प्रशिक्षण डेटा के रूप में सहेजे गए)"
          : " (no patient ID matched — all saved as unlinked training data)";

      const msg =
        (isHindi
          ? `${result.saved} छवि(याँ) डेटासेट रजिस्ट्री में सहेजी गईं।`
          : `${result.saved} image(s) saved to the dataset registry.`) + linkedMsg;

      setStatusMsg(msg);
      alert(msg);
      resetImages();
    } catch (error) {
      console.error(error);
      alert((isHindi ? "अपलोड विफल रहा: " : "Upload failed: ") + (error.message || ""));
    } finally {
      setLoading(false);
    }
  };

  const resetImages = () => {
    setSelectedFiles([]);
    setImagePreviews([]);
    setZipFile(null);
    setStatusMsg("");
  };

  return (
    <Layout>
      <div className="data-upload-container">
        {/* PAGE HEADER */}
        <div className="page-header">
          <div>
            <h2 className="page-header-title">
              {isHindi ? "बैच डेटा संग्रह और अपलोड" : "Batch Data Ingestion & Upload"}
            </h2>
            <p className="page-header-subtitle">
              {isHindi
                ? "एआई समूह प्रशिक्षण और विश्लेषण के लिए कई मौखिक छवियां या बैच ज़िप फाइलें अपलोड करें (समर्थित: JPG, PNG, ZIP | अधिकतम: 16MB)"
                : "Upload multiple oral images or batch ZIP archives for AI cohort training and analysis (Supported: JPG, PNG, ZIP | Max: 16MB)"}
            </p>
          </div>
        </div>

        {statusMsg && (
          <div className="ux4g-alert ux4g-alert-success" role="status">
            <FaCheckCircle style={{ marginTop: "2px" }} />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="data-upload-card">
          {/* UPLOAD ROW */}
          <div className="upload-options-grid">
            {/* OPTION A: SINGLE / MULTIPLE IMAGES */}
            <div className={`upload-option-panel ${selectedFiles.length > 0 ? "active-panel" : ""}`}>
              <div className="option-header">
                <h3 className="option-header-title">
                  <FaUpload style={{ color: "#2563eb" }} />
                  <span>{isHindi ? "विकल्प ए: मौखिक छवियां चुनें" : "Option A: Select Oral Images"}</span>
                </h3>
                <span className="option-badge">
                  {selectedFiles.length > 0
                    ? isHindi
                      ? `${selectedFiles.length} चयनित`
                      : `${selectedFiles.length} Selected`
                    : isHindi
                    ? "छवि फ़ाइलें"
                    : "JPG / PNG"}
                </span>
              </div>

              {/* Dropzone Area */}
              <div className={`custom-dropzone ${selectedFiles.length > 0 ? "has-selection" : ""}`}>
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/jpg"
                  multiple
                  className="dropzone-input"
                  onChange={handleImageSelection}
                  aria-label="Upload Oral Images"
                />
                <FaImage className="dropzone-icon" />
                <p className="dropzone-text">
                  {isHindi ? "छवियां यहां खींचें या क्लिक करें" : "Drag & Drop images here or click to browse"}
                </p>
                <span className="dropzone-subtext">
                  {isHindi ? "समर्थित: PNG, JPG, JPEG (एकाधिक अनुमत)" : "Supports PNG, JPG, JPEG (Multiple files allowed)"}
                </span>
                <span className="dropzone-btn">
                  <FaUpload />
                  <span>{isHindi ? "छवियां ब्राउज़ करें" : "Browse Images"}</span>
                </span>
              </div>

              {/* INSIDE OPTION A PREVIEW SECTION */}
              {imagePreviews.length > 0 && (
                <div className="preview-container">
                  <div className="preview-header">
                    <span>
                      {isHindi ? "चयनित छवि पूर्वावलोकन" : "Selected Images Preview"} ({imagePreviews.length})
                    </span>
                    <button
                      type="button"
                      onClick={resetImages}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#ef4444",
                        fontSize: "0.75rem",
                        cursor: "pointer",
                        fontWeight: 600,
                      }}
                    >
                      {isHindi ? "सभी हटाएं" : "Clear all"}
                    </button>
                  </div>

                  {imagePreviews.length === 1 ? (
                    <div className="single-preview-card">
                      <img src={imagePreviews[0].src} alt="Selected preview" className="single-thumb" />
                      <div className="single-preview-details">
                        <div className="single-preview-name" title={imagePreviews[0].name}>
                          {imagePreviews[0].name}
                        </div>
                        <div className="single-preview-size">{formatFileSize(imagePreviews[0].size)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(0)}
                        style={{
                          background: "#fee2e2",
                          color: "#ef4444",
                          border: "none",
                          borderRadius: "50%",
                          width: 28,
                          height: 28,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                        title="Remove image"
                      >
                        <FaTimes />
                      </button>
                    </div>
                  ) : (
                    <div className="image-preview-grid">
                      {imagePreviews.map((img, i) => (
                        <div key={i} className="image-preview-box" title={img.name}>
                          <img src={img.src} alt={`Thumbnail ${i + 1}`} />
                          <button
                            type="button"
                            className="remove-preview-btn"
                            onClick={() => handleRemoveImage(i)}
                            title="Remove"
                            aria-label={`Remove ${img.name}`}
                          >
                            <FaTimes />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* OPTION B: ZIP ARCHIVE */}
            <div className={`upload-option-panel ${zipFile ? "active-panel" : ""}`}>
              <div className="option-header">
                <h3 className="option-header-title">
                  <FaFileArchive style={{ color: "#16a34a" }} />
                  <span>{isHindi ? "विकल्प बी: बैच ज़िप संग्रह अपलोड करें" : "Option B: Upload Batch ZIP Archive"}</span>
                </h3>
                <span className="option-badge">
                  {zipFile ? (isHindi ? "1 संग्रह" : "1 Archive") : isHindi ? "ज़िप फ़ाइलें" : "ZIP Archive"}
                </span>
              </div>

              {/* Dropzone Area */}
              <div className={`custom-dropzone ${zipFile ? "has-selection" : ""}`}>
                <input
                  type="file"
                  accept=".zip"
                  className="dropzone-input"
                  onChange={handleZipSelection}
                  aria-label="Upload ZIP File"
                />
                <FaFileArchive className="dropzone-icon" style={{ color: "#16a34a" }} />
                <p className="dropzone-text">
                  {isHindi ? "ज़िप फ़ाइल यहां खींचें या क्लिक करें" : "Drag & Drop ZIP file here or click to browse"}
                </p>
                <span className="dropzone-subtext">
                  {isHindi ? "समर्थित: .ZIP संग्रह (अधिकतम 16MB)" : "Supports .ZIP archive containing dataset images"}
                </span>
                <span className="dropzone-btn" style={{ background: "#16a34a" }}>
                  <FaFileArchive />
                  <span>{isHindi ? "ज़िप फ़ाइल ब्राउज़ करें" : "Browse ZIP File"}</span>
                </span>
              </div>

              {/* ZIP Selection Card */}
              {zipFile && (
                <div className="zip-selected-card">
                  <FaFileArchive className="zip-selected-icon" />
                  <div className="zip-selected-details">
                    <div className="zip-selected-name">{zipFile.name}</div>
                    <div className="zip-selected-size">{formatFileSize(zipFile.size)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveZip}
                    style={{
                      background: "#fee2e2",
                      color: "#ef4444",
                      border: "none",
                      borderRadius: "50%",
                      width: 28,
                      height: 28,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    title="Remove ZIP"
                  >
                    <FaTimes />
                  </button>
                </div>
              )}

              <p className="panel-description">
                {isHindi
                  ? "संगठित मौखिक घाव डेटासेट वाले ज़िप संग्रह स्वचालित रूप से अनकंप्रेस किए जाएंगे और रोगी आईडी पर पंजीकृत किए जाएंगे।"
                  : "Zip archives containing organized oral lesion datasets will be automatically uncompressed and registered to patient IDs."}
              </p>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", marginTop: "2rem" }}>
            <button
              type="button"
              className="ux4g-btn ux4g-btn-primary ux4g-btn-lg"
              onClick={uploadDocuments}
              disabled={loading}
            >
              <FaUpload />
              <span>
                {loading
                  ? isHindi
                    ? "प्रसंस्करण जारी है..."
                    : "Processing Batch..."
                  : isHindi
                  ? "रजिस्ट्री में अपलोड और संग्रह करें"
                  : "Upload & Ingest to Registry"}
              </span>
            </button>
            <button
              type="button"
              className="ux4g-btn ux4g-btn-ghost ux4g-btn-lg"
              onClick={resetImages}
              disabled={loading || (!selectedFiles.length && !zipFile)}
            >
              <FaRedo />
              <span>{isHindi ? "चयन रीसेट करें" : "Reset Selection"}</span>
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
