# Graph Report - icmr_project  (2026-08-28)

## Corpus Check
- 92 files · ~386,450 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 569 nodes · 936 edges · 59 communities (33 shown, 26 thin omitted)
- Extraction: 61% EXTRACTED · 32% INFERRED · 7% AMBIGUOUS · INFERRED: 300 edges (avg confidence: 0.82)
- Token cost: 1,850 input · 3,100 output

## Community Hubs (Navigation)
- Clinical Workspace UI Shell
- App Routing and Auth Context
- Python AI Backend Dependencies
- GMCH Institutional Seal Branding
- ENT Anatomy Reference Diagram
- CRA Build Configuration
- MedSAM MedGemma FastAPI Service
- Hindi Awareness Marketing Graphic
- Landing Page Background Art
- C-DAC Partner Branding
- Clinical Screening Field Photography
- Neon Oral Cancer Logo Mark
- GMCH Logo PNG Variant
- ICMR Logo Brand Identity
- Leukoplakia Sample Photograph
- Erythroplakia OSCC Sample Photo
- Rejected Capture Quality Sample
- Ribbon Oral Cancer Logo Variant
- MoHFW Government Branding
- Fluorescence Detection Overlay Example
- Retired Stock Lab Photo
- Fit India Partner Branding
- MedAI Client and Panel
- PWA Web Manifest
- Unused Node Server Dependencies
- Orphan Annotation Prototype
- DeepNet Training Stub Script
- Orphan Annotation Prototype Latest
- dotenv Dependency
- express Dependency
- fabric Dependency
- html2canvas Dependency
- i18next Dependency
- i18next Language Detector
- jsonwebtoken Dependency
- jspdf Dependency
- konva Dependency
- mongoose Dependency
- react Dependency
- react-dom Dependency
- react-i18next Dependency
- react-icons Dependency
- react-konva Dependency
- React Native Picker Dependency
- react-scripts Dependency
- recharts Dependency
- Testing Library DOM
- Testing Library Jest DOM
- Testing Library React
- Testing Library User Event
- web-vitals Dependency

## God Nodes (most connected - your core abstractions)
1. `Nose and Throat Anatomy Diagram (noseandthroat.png)` - 21 edges
2. `getAllPatients()` - 15 edges
3. `Doctors Screening Photograph (doctors.jpg)` - 15 edges
4. `Layout()` - 13 edges
5. `Oral Cancer Logo Image (Mouth + Ribbon Mark)` - 13 edges
6. `Oral Sample 1 Clinical Intraoral Photograph` - 12 edges
7. `C-DAC Logo Image Asset` - 12 edges
8. `GMCH Logo Image Asset` - 12 edges
9. `GMCH Logo (PNG asset)` - 12 edges
10. `Oral Cancer AI Detection Hindi Awareness Graphic` - 12 edges

## Surprising Connections (you probably didn't know these)
- `ICMR Summer Internship Project` --conceptually_related_to--> `Three-Stage Oral Cancer AI Pipeline`  [AMBIGUOUS]
  README.md → src/pages/oral.txt
- `MedGemma Optional GPU Gate` --conceptually_related_to--> `CUDA-or-CPU Device Selection`  [AMBIGUOUS]
  backend/requirements.txt → src/pages/oral.txt
- `CPU-First Install Policy` --semantically_similar_to--> `CUDA-or-CPU Device Selection`  [INFERRED] [semantically similar]
  backend/requirements.txt → src/pages/oral.txt
- `React Root Mount Point` --references--> `Three-Stage Oral Cancer AI Pipeline`  [AMBIGUOUS]
  public/index.html → src/pages/oral.txt
- `ICMR Summer Internship Project` --conceptually_related_to--> `Oral Cancer Screening and AI Lesion Identification Solution`  [INFERRED]
  README.md → public/index.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Classify-Localize-Explain Inference Flow** — src_pages_oral_main, src_pages_oral_load_image, src_pages_oral_vit_classification, src_pages_oral_medsam_segmentation, src_pages_oral_medgemma_report [EXTRACTED 1.00]
- **ML Inference Dependency Stack** — backend_requirements_torch, backend_requirements_torchvision, backend_requirements_segment_anything, backend_requirements_transformers, backend_requirements_accelerate, backend_requirements_sentencepiece [INFERRED 0.85]
- **Government Accessibility Compliance Layer** — public_index_gigw3_ux4g_compliance, public_index_ux4g_typography_stack, public_index_devanagari_language_support, public_index_government_theme_color, public_index_pwa_manifest, public_robots_open_crawl_policy [INFERRED 0.75]
- **Standardized Intraoral Capture Setup (retractor, ruler, finger retraction, flash)** — public_samples_oral_sample1_cheek_retractor, public_samples_oral_sample1_metric_ruler_scale, public_samples_oral_sample1_manual_tissue_retraction, public_samples_oral_sample1_illumination_specular_highlight, public_samples_oral_sample1_clinical_photography_protocol [INFERRED 0.85]
- **OPMD Visual Finding: white patch on lateral tongue with size reference** — public_samples_oral_sample1_leukoplakia_lesion, public_samples_oral_sample1_lateral_tongue_site, public_samples_oral_sample1_lesion_size_measurement, public_samples_oral_sample1_oral_potentially_malignant_disorder [INFERRED 0.85]
- **Screening Demo Pipeline: static sample asset feeding lesion classification UI** — public_samples_oral_sample1, public_samples_oral_sample1_public_static_asset_path, public_samples_oral_sample1_screening_demo_asset, public_samples_oral_sample1_lesion_classification_input [INFERRED 0.75]
- **Visual Triad Driving Malignancy Suspicion** — public_samples_oral_sample2_erythroplakic_patch, public_samples_oral_sample2_fibrinous_slough, public_samples_oral_sample2_irregular_rolled_margin, public_samples_oral_sample2_oral_squamous_cell_carcinoma [INFERRED 0.85]
- **Sample Asset to Screening Triage Demo Flow** — public_samples_oral_sample2, public_samples_oral_sample2_public_static_asset, public_samples_oral_sample2_demo_inference_input, public_samples_oral_sample2_referral_biopsy_pathway [INFERRED 0.75]
- **Capture-Condition Confounders for Model Features** — public_samples_oral_sample2_intraoral_capture_protocol, public_samples_oral_sample2_specular_highlight_artifact, public_samples_oral_sample2_color_texture_feature_cue, public_samples_oral_sample2_lateral_ventral_tongue_site [INFERRED 0.65]
- **SCC Detection Overlay Composition (image + polygon + class label)** — src_assets_images_oral_image_detection_fluorescence_oral_image, src_assets_images_oral_image_detection_polygon_segmentation_overlay, src_assets_images_oral_image_detection_scc_class_label, src_assets_images_oral_image_detection_scc_lesion_annotation [EXTRACTED 1.00]
- **Autofluorescence Screening Pipeline: capture to clinician review** — src_assets_images_oral_image_detection_intraoral_retractor_capture, src_assets_images_oral_image_detection_autofluorescence_modality, src_assets_images_oral_image_detection_model_detection_output, src_assets_images_oral_image_detection_clinician_result_review [INFERRED 0.75]
- **Lesion Visual Evidence Pattern: fluorescence loss within outlined mucosal region** — src_assets_images_oral_image_detection_loss_of_fluorescence_region, src_assets_images_oral_image_detection_buccal_mucosa_region, src_assets_images_oral_image_detection_scc_lesion_annotation, src_assets_images_oral_image_detection_high_contrast_overlay_design [INFERRED 0.75]

## Communities (59 total, 26 thin omitted)

### Community 0 - "Clinical Workspace UI Shell"
Cohesion: 0.09
Nodes (33): CanvasToolbar(), DeepNetTrainingModal(), PatientBar(), Layout(), Sidebar(), Dashboard(), data, CANCER_TYPES_MAP (+25 more)

### Community 1 - "App Routing and Auth Context"
Cohesion: 0.07
Nodes (31): App(), AuthContext, AuthProvider(), useAuth(), root, ALL_ITEMS, DashboardLayout(), DataUpload() (+23 more)

### Community 2 - "Python AI Backend Dependencies"
Cohesion: 0.08
Nodes (39): Accelerate Device Mapping, CPU-First Install Policy, FastAPI Backend Framework, MedGemma Optional GPU Gate, MedSAM / SAM Dependency Group, NumPy Array Backend, OpenCV Headless Build, Pillow Image I/O (+31 more)

### Community 3 - "GMCH Institutional Seal Branding"
Cohesion: 0.12
Nodes (23): GMCH Logo Image Asset, Chandigarh (City / Union Territory), Government Medical College Chandigarh (GMCH), Government / Public Healthcare Institution, ICMR Project Institutional Sponsor / Study Site, Circular Institutional Seal / Emblem, Laurel Wreath Heraldic Element, Medical College and Teaching Hospital (+15 more)

### Community 4 - "ENT Anatomy Reference Diagram"
Cohesion: 0.16
Nodes (26): Adenoids (Pharyngeal Tonsil), Shared Airway and Swallowing Pathway, Nose and Throat Anatomy Diagram (noseandthroat.png), ENT / Oral-Throat Screening Examination Context, Epiglottis, Eustachian Tube Opening, Frontal Sinus, Head and Neck Cancer Anatomical Site Reference (+18 more)

### Community 5 - "CRA Build Configuration"
Cohesion: 0.09
Nodes (21): browserslist, development, production, eslintConfig, extends, name, private, scripts (+13 more)

### Community 6 - "MedSAM MedGemma FastAPI Service"
Cohesion: 0.15
Nodes (20): build_clinical_report(), decode_image(), demo_medsam_segment(), health(), load_medgemma(), load_medsam(), medgemma_report(), MedGemmaRequest (+12 more)

### Community 7 - "Hindi Awareness Marketing Graphic"
Cohesion: 0.17
Nodes (21): AI-Based Image Analysis (एआई-आधारित छवि विश्लेषण), Data Privacy and Security (डेटा गोपनीयता और सुरक्षा), Early Detection Improves Outcomes Rationale, Four-Feature Icon List (Brain, Camera, Clock, Lock), Oral Cancer AI Detection Hindi Awareness Graphic, Hindi (Devanagari) Localization, ICMR Oral Cancer Screening Program Context, Image Upload or Camera Capture (छवि अपलोड या कैमरा कैप्चर) (+13 more)

### Community 8 - "Landing Page Background Art"
Cohesion: 0.18
Nodes (18): 3D Cloth Simulation Render Technique, 3840x2160 16:9 Widescreen Canvas, Background Image Asset (background.jpg), Clinical Calm and Institutional Trust Tone, CSS background-image / img src Binding Point, Rationale: Pale Field Requires Dark Foreground Text, Lower-Left to Upper-Right Diagonal Visual Flow, Flowing Translucent Silk Ribbon Motif (+10 more)

### Community 9 - "C-DAC Partner Branding"
Cohesion: 0.20
Nodes (18): Logo Alt-Text / Accessibility Requirement, Bilingual (Hindi/English) Branding Convention, Rationale: Brand Usage Constraint (logo must not be recolored or redrawn), C-DAC (Centre for Development of Advanced Computing), C-DAC Logo Image Asset, Devanagari Wordmark (सीडैक), Government of India, Header/Footer Partner Logo Placement (+10 more)

### Community 10 - "Clinical Screening Field Photography"
Cohesion: 0.21
Nodes (18): Tablet/Laptop Device for Image Capture and Data Entry, Blue-Violet Fluorescence Illumination, Bundler-Imported Asset (src/assets/images), Hospital Clinical Examination Room, Clinician Team in White Coats, Design Intent: Real-World Clinical Credibility, Reclining Dental/Examination Chair, Authentic Field Documentation Photography (+10 more)

### Community 11 - "Neon Oral Cancer Logo Mark"
Cohesion: 0.21
Nodes (17): App Header and Splash Screen Usage, Oral Cancer Logo Image Asset, Oral Cancer Product Brand Mark, Dark Background Composition, Dark Theme UI Context, Human Head Profile Glyph, Horizontal Icon-Plus-Text Lockup, ICMR Project Branding Association (+9 more)

### Community 12 - "GMCH Logo PNG Variant"
Cohesion: 0.23
Nodes (16): Application Header / Institutional Branding Slot, GMCH Logo (PNG asset), Caduceus / Serpent-and-Staff Medical Emblem, Chandigarh (City / Union Territory), GMCH as Clinical / Data-Collection Site, Govt. Medical College Chandigarh (GMCH), Circular Institutional Seal / Crest Format, gmch_logo.jpg (sibling format variant) (+8 more)

### Community 13 - "ICMR Logo Brand Identity"
Cohesion: 0.21
Nodes (16): Pillar / Lotus Emblem Motif, Rationale: Government Sponsorship and Official Endorsement Signal, Hindi/Devanagari Bilingual Organization Name, ICMR, Indian Council of Medical Research, ICMR Logo Image Asset, Medical / Biomedical Research Domain, Navy Blue and Orange Brand Palette (+8 more)

### Community 14 - "Leukoplakia Sample Photograph"
Cohesion: 0.28
Nodes (15): Oral Sample 1 Clinical Intraoral Photograph, Transparent Plastic Cheek Retractor, Standardized Intraoral Photography Protocol, Dentition and Gingiva Visual Landmarks, Flash Illumination and Specular Saliva Highlights, Lateral Border of Tongue (Anatomical Site), Lesion Classification Model Input, Lesion Size Measurement (+7 more)

### Community 15 - "Erythroplakia OSCC Sample Photo"
Cohesion: 0.27
Nodes (15): Oral Sample 2 (Intraoral Clinical Photograph), Red-White Color and Texture Feature Cue, Demo Inference Input for Screening UI, Erythroplakic (Red Velvety) Patch, Central Yellow Fibrinous Slough / Necrotic Crater, Retracted Intraoral Capture Protocol, Irregular Rolled Lesion Margin, Lateral / Ventral Tongue and Floor-of-Mouth Site (+7 more)

### Community 16 - "Rejected Capture Quality Sample"
Cohesion: 0.21
Nodes (15): Truncated Oral Image Asset, Buccal Mucosa / Soft Tissue Surface, Capture Guidance / Retake Prompt UI, Cheek Retractor / Intraoral Instrument, Visible Dentition / Tooth Surfaces, Autofluorescence / Narrow-Band Imaging Modality, Frontend Static Image Asset Bundle, Green Channel Dominant Color Cast (+7 more)

### Community 17 - "Ribbon Oral Cancer Logo Variant"
Cohesion: 0.26
Nodes (14): Application Branding Identity, Oral Cancer Logo Image (Mouth + Ribbon Mark), Cancer Awareness Ribbon Symbol, Horizontal Logo Lockup (Icon Left, Type Right), ICMR Public Health Campaign Context, Indigo / Navy Brand Color (Single-Ink Palette), Open Mouth Pictogram (Lips, Teeth, Tongue), Oral Cancer Screening / Awareness Domain (+6 more)

### Community 18 - "MoHFW Government Branding"
Cohesion: 0.28
Nodes (13): Ministry of Health India Logo Asset, Ashoka Chakra Dharma Wheel, Bilingual Hindi-English Wordmark, Frontend src/assets/images Static Asset Pipeline, Rationale: Signal Official Government Backing, Government of India, Indian Council of Medical Research (ICMR), Institutional Branding Role in UI Header/Footer (+5 more)

### Community 19 - "Fluorescence Detection Overlay Example"
Cohesion: 0.28
Nodes (13): Annotated Training / Ground-Truth Sample, Tissue Autofluorescence Imaging Modality, Buccal Mucosa / Retracted Lip Region, Clinician Result Review / Demo Asset, Fluorescence Oral Cavity Image (Detection Example), High-Contrast Red-on-Green Overlay Design Choice, Intraoral Retractor-Assisted Capture Setup, Loss-of-Fluorescence Dark Region (+5 more)

### Community 20 - "Retired Stock Lab Photo"
Cohesion: 0.31
Nodes (11): Clinical Credibility and Trust Imagery Intent, Automated Diagnostic / Sequencing Instrument, Third-Party 'freenome' Lab Coat Branding, ICMR Oral Cancer Screening Project Context, Two Lab Scientists Operating Instrument, Landing Page Hero / About Section Slot, Legacy Clinician Photo (doctors_old.jpg), PPE and Biosafety Depiction (Gloves, Goggles, Lab Coats) (+3 more)

### Community 21 - "Fit India Partner Branding"
Cohesion: 0.27
Nodes (11): Fit India Movement, Government Endorsement Branding in Product Identity, Government of India, ICMR Health Initiative Context, Fit India Logo Image Asset (fitindia.png), Ministry of Youth Affairs and Sports, Partner / Affiliation Logo Strip UI Element, Physical Fitness and Public Health Promotion (+3 more)

### Community 22 - "MedAI Client and Panel"
Cohesion: 0.38
Nodes (8): MedAIPanel(), SettingsPanel(), callMedGemmaReport(), callMedSAMSegment(), checkBackendHealth(), demoMedGemmaReport(), demoMedSAMPoints(), toBase64()

### Community 23 - "PWA Web Manifest"
Cohesion: 0.25
Nodes (7): background_color, display, icons, name, short_name, start_url, theme_color

### Community 24 - "Unused Node Server Dependencies"
Cohesion: 0.29
Nodes (7): bcryptjs, cors, dependencies, bcryptjs, cors, react-router-dom, react-router-dom

## Ambiguous Edges - Review These
- `ICMR Summer Internship Project` → `Three-Stage Oral Cancer AI Pipeline`  [AMBIGUOUS]
  README.md · relation: conceptually_related_to
- `FastAPI Backend Framework` → `Three-Stage Oral Cancer AI Pipeline`  [AMBIGUOUS]
  backend/requirements.txt · relation: references
- `FastAPI Backend Framework` → `Pipeline Entry Point`  [AMBIGUOUS]
  src/pages/oral.txt · relation: conceptually_related_to
- `MedGemma Optional GPU Gate` → `CUDA-or-CPU Device Selection`  [AMBIGUOUS]
  src/pages/oral.txt · relation: conceptually_related_to
- `React Root Mount Point` → `Three-Stage Oral Cancer AI Pipeline`  [AMBIGUOUS]
  public/index.html · relation: references
- `Oral Sample 1 Clinical Intraoral Photograph` → `Patient Identifiability and Consent Risk`  [AMBIGUOUS]
  public/samples/oral_sample1.jpg · relation: references
- `White Verrucous Leukoplakia-Like Lesion` → `Dentition and Gingiva Visual Landmarks`  [AMBIGUOUS]
  public/samples/oral_sample1.jpg · relation: conceptually_related_to
- `White Verrucous Leukoplakia-Like Lesion` → `Flash Illumination and Specular Saliva Highlights`  [AMBIGUOUS]
  public/samples/oral_sample1.jpg · relation: conceptually_related_to
- `Oral Sample 2 (Intraoral Clinical Photograph)` → `Suspected Oral Squamous Cell Carcinoma`  [AMBIGUOUS]
  public/samples/oral_sample2.jpg · relation: references
- `Lateral / Ventral Tongue and Floor-of-Mouth Site` → `Suspected Oral Squamous Cell Carcinoma`  [AMBIGUOUS]
  public/samples/oral_sample2.jpg · relation: references
- `Retracted Intraoral Capture Protocol` → `Public Static Sample Asset (public/samples)`  [AMBIGUOUS]
  public/samples/oral_sample2.jpg · relation: shares_data_with
- `C-DAC (Centre for Development of Advanced Computing)` → `ICMR (Indian Council of Medical Research)`  [AMBIGUOUS]
  src/assets/images/CDAC.png · relation: shares_data_with
- `Bilingual (Hindi/English) Branding Convention` → `Logo Alt-Text / Accessibility Requirement`  [AMBIGUOUS]
  src/assets/images/CDAC.png · relation: conceptually_related_to
- `Navy Blue Monochrome Brand Color` → `ICMR Project Application (host product)`  [AMBIGUOUS]
  src/assets/images/CDAC.png · relation: conceptually_related_to
- `ICMR (Indian Council of Medical Research)` → `Co-Branded Partner Logo Set`  [AMBIGUOUS]
  src/assets/images/CDAC.png · relation: references
- `Ministry of Health India Logo Asset` → `Government of India`  [AMBIGUOUS]
  src/assets/images/MinistryofHealthIndia.png · relation: cites
- `Bilingual Hindi-English Wordmark` → `Institutional Branding Role in UI Header/Footer`  [AMBIGUOUS]
  src/assets/images/MinistryofHealthIndia.png · relation: semantically_similar_to
- `Indian Council of Medical Research (ICMR)` → `Frontend src/assets/images Static Asset Pipeline`  [AMBIGUOUS]
  src/assets/images/MinistryofHealthIndia.png · relation: shares_data_with
- `Background Image Asset (background.jpg)` → `ICMR Health Research Portal Branding Context`  [AMBIGUOUS]
  src/assets/images/background.jpg · relation: conceptually_related_to
- `Background Image Asset (background.jpg)` → `Generic Stock Wallpaper Provenance`  [AMBIGUOUS]
  src/assets/images/background.jpg · relation: conceptually_related_to
- `3D Cloth Simulation Render Technique` → `4K JPEG Page Weight and Load Time Concern`  [AMBIGUOUS]
  src/assets/images/background.jpg · relation: conceptually_related_to
- `3840x2160 16:9 Widescreen Canvas` → `Generic Stock Wallpaper Provenance`  [AMBIGUOUS]
  src/assets/images/background.jpg · relation: conceptually_related_to
- `Clinical Calm and Institutional Trust Tone` → `ICMR Health Research Portal Branding Context`  [AMBIGUOUS]
  src/assets/images/background.jpg · relation: conceptually_related_to
- `Doctors Screening Photograph (doctors.jpg)` → `Tablet/Laptop Device for Image Capture and Data Entry`  [AMBIGUOUS]
  src/assets/images/doctors.jpg · relation: references
- `Doctors Screening Photograph (doctors.jpg)` → `Community Screening Camp Workflow`  [AMBIGUOUS]
  src/assets/images/doctors.jpg · relation: references
- `Handheld Gun-Style Optical Imaging Device` → `Tablet/Laptop Device for Image Capture and Data Entry`  [AMBIGUOUS]
  src/assets/images/doctors.jpg · relation: shares_data_with
- `Oral Cavity Screening Procedure` → `Community Screening Camp Workflow`  [AMBIGUOUS]
  src/assets/images/doctors.jpg · relation: conceptually_related_to
- `Third-Party 'freenome' Lab Coat Branding` → `ICMR Oral Cancer Screening Project Context`  [AMBIGUOUS]
  src/assets/images/doctors_old.jpg · relation: conceptually_related_to
- `Automated Diagnostic / Sequencing Instrument` → `ICMR Oral Cancer Screening Project Context`  [AMBIGUOUS]
  src/assets/images/doctors_old.jpg · relation: semantically_similar_to
- `Fit India Logo Image Asset (fitindia.png)` → `ICMR Health Initiative Context`  [AMBIGUOUS]
  src/assets/images/fitindia.png · relation: cites
- `Ministry of Youth Affairs and Sports` → `ICMR Health Initiative Context`  [AMBIGUOUS]
  src/assets/images/fitindia.png · relation: shares_data_with
- `GMCH Logo Image Asset` → `Chandigarh Open Hand Monument Motif`  [AMBIGUOUS]
  src/assets/images/gmch_logo.jpg · relation: references
- `Chandigarh Open Hand Monument Motif` → `Chandigarh (City / Union Territory)`  [AMBIGUOUS]
  src/assets/images/gmch_logo.jpg · relation: conceptually_related_to
- `Medical College and Teaching Hospital` → `ICMR Project Institutional Sponsor / Study Site`  [AMBIGUOUS]
  src/assets/images/gmch_logo.jpg · relation: conceptually_related_to
- `Govt. Medical College Chandigarh (GMCH)` → `GMCH as Clinical / Data-Collection Site`  [AMBIGUOUS]
  src/assets/images/gmch_logo.png · relation: conceptually_related_to
- `gmch_logo.jpg (sibling format variant)` → `Application Header / Institutional Branding Slot`  [AMBIGUOUS]
  src/assets/images/gmch_logo.png · relation: implements
- `Partner Institution Logo Set (ICMR, C-DAC, MoHFW, Fit India)` → `GMCH as Clinical / Data-Collection Site`  [AMBIGUOUS]
  src/assets/images/gmch_logo.png · relation: shares_data_with
- `ICMR Logo Image Asset` → `New Delhi (Headquarters)`  [AMBIGUOUS]
  src/assets/images/icmr.png · relation: references
- `Hindi/Devanagari Bilingual Organization Name` → `Application Brand Identity / Header Branding`  [AMBIGUOUS]
  src/assets/images/icmr.png · relation: conceptually_related_to
- `Pillar / Lotus Emblem Motif` → `Navy Blue and Orange Brand Palette`  [AMBIGUOUS]
  src/assets/images/icmr.png · relation: conceptually_related_to
- `Nose and Throat Anatomy Diagram (noseandthroat.png)` → `Head and Neck Cancer Anatomical Site Reference`  [AMBIGUOUS]
  src/assets/images/noseandthroat.png · relation: references
- `Nose and Throat Anatomy Diagram (noseandthroat.png)` → `ICMR Screening Application Educational Module`  [AMBIGUOUS]
  src/assets/images/noseandthroat.png · relation: references
- `Larynx (Voice Box)` → `Tobacco and Alcohol Related Risk Sites`  [AMBIGUOUS]
  src/assets/images/noseandthroat.png · relation: conceptually_related_to
- `Oropharynx` → `Tobacco and Alcohol Related Risk Sites`  [AMBIGUOUS]
  src/assets/images/noseandthroat.png · relation: conceptually_related_to
- `Green-Highlighted Pharyngeal Subsite Labeling Scheme` → `Head and Neck Cancer Anatomical Site Reference`  [AMBIGUOUS]
  src/assets/images/noseandthroat.png · relation: conceptually_related_to
- `Patient-Facing Anatomy Education Asset` → `ICMR Screening Application Educational Module`  [AMBIGUOUS]
  src/assets/images/noseandthroat.png · relation: rationale_for
- `Head and Neck Cancer Anatomical Site Reference` → `Tobacco and Alcohol Related Risk Sites`  [AMBIGUOUS]
  src/assets/images/noseandthroat.png · relation: conceptually_related_to
- `Oral Cancer Product Brand Mark` → `ICMR Project Branding Association`  [AMBIGUOUS]
  src/assets/images/oral_cancer_logo.png · relation: conceptually_related_to
- `Oral Cavity and Pharynx Anatomy Motif` → `App Header and Splash Screen Usage`  [AMBIGUOUS]
  src/assets/images/oral_cancer_logo.png · relation: shares_data_with
- `Neon Glow Visual Treatment` → `Medical Screening Product Identity`  [AMBIGUOUS]
  src/assets/images/oral_cancer_logo.png · relation: semantically_similar_to
- `Medical Screening Product Identity` → `ICMR Project Branding Association`  [AMBIGUOUS]
  src/assets/images/oral_cancer_logo.png · relation: conceptually_related_to
- `Oral Cancer Logo Image (Mouth + Ribbon Mark)` → `Patient-Facing UI Header / Splash Usage`  [AMBIGUOUS]
  src/assets/images/oral_cancer_logo_img.png · relation: references
- `Oral Cancer Logo Image (Mouth + Ribbon Mark)` → `Unreferenced Asset in Source Tree (No Import Found)`  [AMBIGUOUS]
  src/assets/images/oral_cancer_logo_img.png · relation: conceptually_related_to
- `Product Mark Variant (Flat Solid-Fill Logo)` → `Transparent-Background PNG Raster`  [AMBIGUOUS]
  src/assets/images/oral_cancer_logo_img.png · relation: conceptually_related_to
- `SCC Lesion Polygon Annotation` → `Annotated Training / Ground-Truth Sample`  [AMBIGUOUS]
  src/assets/images/oral_image_detection.png · relation: shares_data_with
- `SCC Lesion Polygon Annotation` → `Buccal Mucosa / Retracted Lip Region`  [AMBIGUOUS]
  src/assets/images/oral_image_detection.png · relation: conceptually_related_to
- `Model Detection Output (Region + Label)` → `Annotated Training / Ground-Truth Sample`  [AMBIGUOUS]
  src/assets/images/oral_image_detection.png · relation: semantically_similar_to
- `Oral Cancer AI Detection Hindi Awareness Graphic` → `ICMR Oral Cancer Screening Program Context`  [AMBIGUOUS]
  src/assets/images/oralcancer_hinidi.png · relation: conceptually_related_to
- `Oral Cancer Detection (मौखिक कैंसर का पता लगाना)` → `ICMR Oral Cancer Screening Program Context`  [AMBIGUOUS]
  src/assets/images/oralcancer_hinidi.png · relation: conceptually_related_to
- `Nodular Soft Palate / Uvular Lesion` → `Tobacco / Betel Quid Risk Context`  [AMBIGUOUS]
  src/assets/images/oralcancer_hinidi.png · relation: conceptually_related_to
- `White Keratotic Patch on Lesion Surface` → `Leukoplakia / Premalignant Lesion Differential`  [AMBIGUOUS]
  src/assets/images/oralcancer_hinidi.png · relation: conceptually_related_to
- `Tobacco / Betel Quid Risk Context` → `Rural / Low-Literacy Outreach Audience`  [AMBIGUOUS]
  src/assets/images/oralcancer_hinidi.png · relation: conceptually_related_to
- `Truncated Oral Image Asset` → `Capture Guidance / Retake Prompt UI`  [AMBIGUOUS]
  src/assets/images/truncated_oral_img.png · relation: shares_data_with
- `Intraoral Close-Up View` → `Buccal Mucosa / Soft Tissue Surface`  [AMBIGUOUS]
  src/assets/images/truncated_oral_img.png · relation: references
- `Intraoral Close-Up View` → `Cheek Retractor / Intraoral Instrument`  [AMBIGUOUS]
  src/assets/images/truncated_oral_img.png · relation: references
- `Intraoral Close-Up View` → `Visible Dentition / Tooth Surfaces`  [AMBIGUOUS]
  src/assets/images/truncated_oral_img.png · relation: references
- `Green Channel Dominant Color Cast` → `Autofluorescence / Narrow-Band Imaging Modality`  [AMBIGUOUS]
  src/assets/images/truncated_oral_img.png · relation: conceptually_related_to
- `Oral Lesion Detection Use Case` → `Autofluorescence / Narrow-Band Imaging Modality`  [AMBIGUOUS]
  src/assets/images/truncated_oral_img.png · relation: conceptually_related_to

## Knowledge Gaps
- **84 isolated node(s):** `name`, `version`, `private`, `@react-native-picker/picker`, `@testing-library/dom` (+79 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `ICMR Summer Internship Project` and `Three-Stage Oral Cancer AI Pipeline`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `FastAPI Backend Framework` and `Three-Stage Oral Cancer AI Pipeline`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `FastAPI Backend Framework` and `Pipeline Entry Point`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `MedGemma Optional GPU Gate` and `CUDA-or-CPU Device Selection`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `React Root Mount Point` and `Three-Stage Oral Cancer AI Pipeline`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `Oral Sample 1 Clinical Intraoral Photograph` and `Patient Identifiability and Consent Risk`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `White Verrucous Leukoplakia-Like Lesion` and `Dentition and Gingiva Visual Landmarks`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._